import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { loadAccount, planFor } from "@/lib/plan.server";
import { generateVocalTrack } from "@/lib/elevenlabs.server";
import {
  LYRICS_SCHEMA,
  buildScenePrompt,
  buildSongPrompt,
  languageName,
  musicGateway,
  videoGateway,
} from "@/lib/studio.server";

const VIDEO_MODEL = "seedance_2_fast";

// Tylko pliki z prywatnego magazynu aplikacji (UploadPrivateFile) mogą trafić
// do modelu wideo — żadnych zewnętrznych adresów (ochrona przed SSRF).
const PRIVATE_FILE_URI =
  /^mp\/private\/[A-Za-z0-9_-]{1,64}\/app-users\/([A-Za-z0-9_-]{1,64})\/[A-Za-z0-9._-]{1,200}$/;
// Plik musi leżeć w prywatnym katalogu dzwoniącego użytkownika.
const ownedFile = (uri, userId) => {
  const match = PRIVATE_FILE_URI.exec(String(uri || ""));
  return !!match && match[1] === userId;
};
// Identyfikator zadania wideo trafia do ścieżki URL AI gatewaya — tylko bezpieczne znaki.
const JOB_ID = /^[A-Za-z0-9_-]{1,64}$/;

const SCENE_KEYS = [
  "id",
  "kind",
  "description",
  "image_uri",
  "video_uri",
  "video_url",
  "job_id",
  "prompt",
  "status",
  "error",
];

const cleanScene = (scene) => {
  const out = {};
  for (const key of SCENE_KEYS) {
    const value = scene?.[key];
    if (value === undefined || value === null) continue;
    const limit = key === "description" || key === "prompt" ? 1200 : 500;
    out[key] = String(value).slice(0, limit);
  }
  if (out.job_id && !JOB_ID.test(out.job_id)) throw new Error("NIEPRAWIDLOWA_SCENA");
  if (out.image_uri && !PRIVATE_FILE_URI.test(out.image_uri)) throw new Error("NIEPRAWIDLOWA_SCENA");
  if (out.video_uri && !PRIVATE_FILE_URI.test(out.video_uri)) throw new Error("NIEPRAWIDLOWA_SCENA");
  return out;
};

const lyricsPrompt = (data, transcript) => {
  const lines = [
    "Jesteś doświadczonym tekściarzem i producentem muzycznym. Tworzysz materiał, który użytkownik chce wydać.",
    `Język tekstu i wokalu: ${languageName(data.language)}.`,
    `Gatunek: ${data.genre}. Nastrój: ${data.mood}.`,
  ];

  if (data.instrumental) {
    lines.push("Utwór ma być instrumentalny — pole lyrics zostaw jako pusty string.");
  }
  if (data.brief) lines.push(`Pomysł użytkownika: ${data.brief}`);
  if (data.theme) lines.push(`Motyw, na którym się skupiasz: ${data.theme}.`);
  if (data.customPrompt) {
    lines.push(`Własne wskazówki brzmienia od użytkownika — uwzględnij je w polu style: ${data.customPrompt}`);
  }
  if (data.imageUri) lines.push("Utwór jest inspirowany załączonym zdjęciem — oddaj jego nastrój i szczegóły.");
  if (transcript) lines.push(`Użytkownik zanucił melodię. Transkrypcja nagrania: ${transcript}`);
  if (data.ownLyrics) {
    lines.push(
      "Użytkownik podał własny tekst — zachowaj jego sens i większość sformułowań, popraw tylko literówki i rytm. Nie pisz tekstu od nowa.",
      `Tekst użytkownika:\n${data.ownLyrics}`,
    );
  } else if (!data.instrumental) {
    lines.push("Napisz nowy tekst piosenki.");
  }

  lines.push(
    "Zwróć: title (maks. 5 słów), lyrics (16–28 linii z tagami [Verse 1], [Chorus], [Verse 2], [Bridge], [Outro]) oraz style — zwięzły opis brzmienia po angielsku, maks. 200 znaków: instrumentacja, tempo, produkcja, typ wokalu.",
    "Nie używaj nazw prawdziwych artystów ani fragmentów istniejących utworów.",
  );

  return lines.join("\n");
};

// Jedna ponowna próba, żeby chwilowy błąd modelu nie przerywał tworzenia utworu.
const askForLyrics = async (service, data, transcript) => {
  const request = {
    prompt: lyricsPrompt(data, transcript),
    file_urls: data.imageUri ? [data.imageUri] : undefined,
    response_json_schema: LYRICS_SCHEMA,
  };
  try {
    return await service.integrations.Core.InvokeLLM(request);
  } catch {
    return await service.integrations.Core.InvokeLLM(request);
  }
};

export const createSong = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      sourceType: z.enum(["opis", "tekst", "zdjecie", "zanuc"]),
      brief: z.string().max(2000).optional(),
      ownLyrics: z.string().max(6000).optional(),
      imageUri: z.string().max(500).optional(),
      humUri: z.string().max(500).optional(),
      language: z.string().max(8),
      genre: z.string().max(60),
      mood: z.string().max(60),
      theme: z.string().max(120).optional(),
      customPrompt: z.string().max(600).optional(),
      durationSeconds: z.number().min(15).max(900),
      instrumental: z.boolean(),
      voiceNote: z.string().max(400).optional(),
      voiceProfileId: z.string().max(100).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const service = base44.asServiceRole;
    const account = await loadAccount(base44, context.user);
    const limits = planFor(context.user, account);
    if (!limits.canCreateSong) throw new Error("LIMIT_UTWOROW");
    const durationSeconds = Math.min(data.durationSeconds, limits.maxDuration);

    // Najpierw piszemy tekst — nieudane generowanie nie zabiera limitu utworów.
    let transcript = "";
    if (data.humUri) {
      transcript = await service.integrations.Core.TranscribeAudio({ audio_url: data.humUri }).catch(() => "");
    }
    const draft = await askForLyrics(service, data, transcript);

    // Limit rezerwujemy atomowo dopiero przed zapisem gotowego utworu.
    const claimQuery =
      limits.songLimit === null
        ? { id: account.id }
        : {
            id: account.id,
            $or: [{ songs_used: { $lt: limits.songLimit } }, { songs_used: { $exists: false } }],
          };
    const claim = await service.entities.Account.updateMany(claimQuery, { $inc: { songs_used: 1 } });
    if (!claim?.updated) throw new Error("LIMIT_UTWOROW");

    // Profil głosu bierzemy tylko spośród profili użytkownika i tylko z klonem ElevenLabs.
    let voiceProfileId = "";
    if (data.voiceProfileId && !data.instrumental) {
      const page = await service.entities.VoiceProfile.filter(
        { id: data.voiceProfileId, created_by_id: context.user.id },
        { limit: 1 },
      );
      const profile = (page.items || [])[0];
      if (profile?.elevenlabs_voice_id) voiceProfileId = profile.id;
    }

    try {
      return await base44.entities.SongProject.create({
        title: draft?.title || "Nowy utwór",
        status: "draft",
        source_type: data.sourceType,
        brief: data.brief || "",
        own_lyrics: data.ownLyrics || "",
        source_image_uri: data.imageUri || "",
        source_audio_uri: data.humUri || "",
        language: data.language,
        genre: data.genre,
        mood: data.mood,
        duration_seconds: durationSeconds,
        instrumental: data.instrumental,
        lyrics: draft?.lyrics || "",
        style: draft?.style || "",
        custom_prompt: data.customPrompt || "",
        voice_note: data.voiceNote || "",
        voice_profile_id: voiceProfileId,
      });
    } catch (error) {
      await service.entities.Account.updateMany(
        { id: account.id, songs_used: { $gt: 0 } },
        { $inc: { songs_used: -1 } },
      );
      throw error;
    }
  });

export const composeSong = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const song = await base44.entities.SongProject.get(data.id);
    const account = await loadAccount(base44, context.user);
    const limits = planFor(context.user, account);
    if (!limits.canRegenerate && song.audio_url) {
      throw new Error("REGENERACJA_PLATNA");
    }
    const durationSeconds = Math.min(Math.round(song.duration_seconds || 60), limits.maxDuration);
    await base44.entities.SongProject.update(data.id, { status: "composing", error_message: "" });

    try {
      const client = musicGateway(base44, durationSeconds);
      const result = await client.post("/audio/music", {
        body: {
          model: "automatic",
          prompt: buildSongPrompt(song),
          duration_seconds: durationSeconds,
          instrumental: !!song.instrumental,
        },
      });

      const updated = await base44.entities.SongProject.update(data.id, {
        status: "ready",
        audio_url: result.url,
        duration_seconds: Math.min(Math.round(result.duration_seconds || durationSeconds), limits.maxDuration),
        error_message: "",
      });
      // Osobna ścieżka wokalna ElevenLabs, gdy wybrany profil ma klon.
      if (!updated.instrumental && updated.voice_profile_id) {
        await generateVocalTrack(base44, context.user, updated);
        return base44.entities.SongProject.get(data.id);
      }
      return updated;
    } catch (error) {
      await base44.entities.SongProject.update(data.id, {
        status: "failed",
        error_message: String(error?.message || error).slice(0, 300),
      });
      throw error;
    }
  });

export const updateSong = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(100),
      title: z.string().max(120).optional(),
      lyrics: z.string().max(6000).optional(),
      genre: z.string().max(60).optional(),
      mood: z.string().max(60).optional(),
      language: z.string().max(8).optional(),
      durationSeconds: z.number().min(15).max(900).optional(),
      instrumental: z.boolean().optional(),
      voiceNote: z.string().max(400).optional(),
      customPrompt: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { id, durationSeconds, voiceNote, customPrompt, ...rest } = data;
    const patch = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
    if (durationSeconds !== undefined) {
      const account = await loadAccount(base44, context.user);
      const limits = planFor(context.user, account);
      patch.duration_seconds = Math.min(durationSeconds, limits.maxDuration);
    }
    if (voiceNote !== undefined) patch.voice_note = voiceNote;
    if (customPrompt !== undefined) patch.custom_prompt = customPrompt;
    return base44.entities.SongProject.update(id, patch);
  });

export const createVideoProject = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      title: z.string().min(1).max(120),
      templateId: z.string().max(40),
      aspectRatio: z.enum(["16:9", "9:16", "1:1", "21:9"]),
      audioUrl: z.string().max(500).optional(),
      songProjectId: z.string().max(100).optional(),
    }),
  )
  .handler(({ data, context }) =>
    context.getBase44().entities.VideoProject.create({
      title: data.title,
      status: "draft",
      template_id: data.templateId,
      aspect_ratio: data.aspectRatio,
      audio_url: data.audioUrl || "",
      song_project_id: data.songProjectId || "",
      scene_seconds: 5,
      scenes: [],
    }),
  );

export const updateVideoProject = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(100),
      title: z.string().max(120).optional(),
      aspectRatio: z.enum(["16:9", "9:16", "1:1", "21:9"]).optional(),
      audioUrl: z.string().max(500).optional(),
      scenes: z.array(z.record(z.string(), z.unknown())).max(30).optional(),
    }),
  )
  .handler(({ data, context }) => {
    const { id, aspectRatio, audioUrl, ...rest } = data;
    const patch = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
    if (aspectRatio !== undefined) patch.aspect_ratio = aspectRatio;
    if (audioUrl !== undefined) patch.audio_url = audioUrl;
    if (data.scenes !== undefined) patch.scenes = data.scenes.map(cleanScene);
    return context.getBase44().entities.VideoProject.update(id, patch);
  });

export const generateScene = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(100),
      sceneId: z.string().max(60),
      description: z.string().min(3).max(700),
      imageUri: z.string().max(500).optional(),
      basePrompt: z.string().max(1200).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const service = base44.asServiceRole;
    const account = await loadAccount(base44, context.user);
    const limits = planFor(context.user, account);
    if (!limits.canGenerateVideo) throw new Error("TELEDYSKI_ZA_MONETY");

    if (data.imageUri && !PRIVATE_FILE_URI.test(data.imageUri)) throw new Error("NIEPRAWIDLOWY_OBRAZ");

    const project = await base44.entities.VideoProject.get(data.id);
    const scenes = project.scenes || [];
    const index = scenes.findIndex((scene) => scene.id === data.sceneId);
    if (index === -1) throw new Error("Scene not found");

    // Monetę zdejmujemy atomowo przed zleceniem płatnego generowania.
    if (!limits.isAdmin) {
      const claim = await service.entities.Account.updateMany(
        { id: account.id, coins: { $gt: 0 } },
        { $inc: { coins: -1 } },
      );
      if (!claim?.updated) throw new Error("TELEDYSKI_ZA_MONETY");
    }

    const request = {
      model: VIDEO_MODEL,
      prompt: buildScenePrompt(data.basePrompt, data.description),
      seconds: Math.round(project.scene_seconds || 5),
      aspect_ratio: project.aspect_ratio || "16:9",
      generate_audio: false,
    };
    if (data.imageUri) {
      request.input_references = [{ type: "image_url", image_url: { url: data.imageUri } }];
    }

    let job;
    try {
      job = await videoGateway(base44).create(request);
    } catch (error) {
      if (!limits.isAdmin) {
        await service.entities.Account.updateMany({ id: account.id }, { $inc: { coins: 1 } });
      }
      throw error;
    }

    const nextScenes = [...scenes];
    nextScenes[index] = {
      ...scenes[index],
      description: data.description,
      image_uri: data.imageUri || scenes[index].image_uri || "",
      prompt: request.prompt,
      job_id: job.id,
      status: "queued",
      error: "",
      video_url: "",
    };

    return base44.entities.VideoProject.update(data.id, { scenes: nextScenes, status: "generating" });
  });

export const checkScene = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(100), sceneId: z.string().max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const project = await base44.entities.VideoProject.get(data.id);
    const scenes = project.scenes || [];
    const index = scenes.findIndex((scene) => scene.id === data.sceneId);
    if (index === -1) throw new Error("Scene not found");

    const scene = scenes[index];
    if (!scene.job_id || scene.status === "ready" || scene.status === "failed") return project;
    if (!JOB_ID.test(String(scene.job_id))) throw new Error("NIEPRAWIDLOWA_SCENA");

    const job = await videoGateway(base44).retrieve(scene.job_id);
    const nextScenes = [...scenes];
    const done = job.status === "completed";

    nextScenes[index] = {
      ...scene,
      status: done ? "ready" : job.status === "failed" ? "failed" : "generating",
      video_url: done ? job.url : "",
      error: job.status === "failed" ? String(job.error?.message || "Generowanie nie powiodło się").slice(0, 200) : "",
    };

    const allReady = nextScenes.every((item) => item.status === "ready" || item.status === "draft");
    return base44.entities.VideoProject.update(data.id, {
      scenes: nextScenes,
      status: allReady && nextScenes.some((item) => item.status === "ready") ? "ready" : "generating",
    });
  });

export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: z.enum(["song", "video"]), id: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    if (data.kind === "song") await base44.entities.SongProject.delete(data.id);
    else await base44.entities.VideoProject.delete(data.id);
    return { success: true };
  });

// Klon głosu: analizuje prawdziwe próbki nagrania i tworzy odcisk głosu,
// którym potem śpiewa wokal w generowanych utworach.
export const cloneVoice = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ samples: z.array(z.string().max(500)).min(1).max(3) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const samples = data.samples.filter((uri) => ownedFile(uri, context.user.id));
    if (!samples.length) throw new Error("NIEPRAWIDLOWE_PROBKI");
    const result = await service.integrations.Core.InvokeLLM({
      prompt:
        "Jesteś ekspertem od produkcji wokalnej. Posłuchaj załączonych nagrań głosu i opisz po angielsku barwę tego głosu w jednym zwięzłym akapicie (maks. 280 znaków), który posłuży jako opis wokalu w generatorze piosenek. Uwzględnij: płeć i wiek brzmienia, wysokość (niski/średni/wysoki), barwę (ciepła, jasna, chrypliwa, nosowa itp.), tempo i sposób artykulacji oraz akcent, jeśli jest słyszalny. Nie dodawaj wstępu ani cudzysłowów — tylko sam opis po angielsku.",
      file_urls: samples,
      response_json_schema: {
        type: "object",
        properties: { signature: { type: "string" } },
        required: ["signature"],
      },
    });
    const signature = String(result?.signature || "").trim().slice(0, 400);
    if (!signature) throw new Error("NIE_UDALO_SIE_ANALIZOWAC");
    return { signature };
  });

export const voicePreview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      voice: z.enum(["river", "honey", "sunny", "storm", "spark"]),
      language: z.string().max(8).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const text =
      data.language === "en"
        ? "This is a sample of my voice in the studio."
        : "To jest próbka mojego głosu w studiu.";
    return context.getBase44().asServiceRole.integrations.Core.GenerateSpeech({
      text,
      voice: data.voice,
      language_code: data.language || "pl",
    });
  });