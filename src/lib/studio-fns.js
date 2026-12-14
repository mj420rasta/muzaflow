import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { loadAccount, planFor } from "@/lib/plan.server";
import {
  LYRICS_SCHEMA,
  buildScenePrompt,
  buildSongPrompt,
  languageName,
  musicGateway,
  videoGateway,
} from "@/lib/studio.server";

const VIDEO_MODEL = "seedance_2_fast";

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
      durationSeconds: z.number().min(15).max(900),
      instrumental: z.boolean(),
      voiceNote: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const service = base44.asServiceRole;
    const account = await loadAccount(base44, context.user);
    const limits = planFor(context.user, account);
    if (!limits.canCreateSong) throw new Error("LIMIT_UTWOROW");
    const durationSeconds = Math.min(data.durationSeconds, limits.maxDuration);

    let transcript = "";
    if (data.humUri) {
      transcript = await service.integrations.Core.TranscribeAudio({ audio_url: data.humUri }).catch(() => "");
    }

    const draft = await service.integrations.Core.InvokeLLM({
      prompt: lyricsPrompt(data, transcript),
      file_urls: data.imageUri ? [data.imageUri] : undefined,
      response_json_schema: LYRICS_SCHEMA,
    });

    const song = await base44.entities.SongProject.create({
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
      voice_note: data.voiceNote || "",
    });
    await service.entities.Account.update(account.id, { songs_used: (account.songs_used || 0) + 1 });
    return song;
  });

export const composeSong = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const song = await base44.entities.SongProject.get(data.id);
    const account = await loadAccount(base44, context.user);
    if (!planFor(context.user, account).canRegenerate && song.audio_url) {
      throw new Error("REGENERACJA_PLATNA");
    }
    await base44.entities.SongProject.update(data.id, { status: "composing", error_message: "" });

    try {
      const client = musicGateway(base44, song.duration_seconds);
      const result = await client.post("/audio/music", {
        body: {
          model: "automatic",
          prompt: buildSongPrompt(song),
          duration_seconds: Math.round(song.duration_seconds || 60),
          instrumental: !!song.instrumental,
        },
      });

      return await base44.entities.SongProject.update(data.id, {
        status: "ready",
        audio_url: result.url,
        duration_seconds: Math.round(result.duration_seconds || song.duration_seconds || 60),
        error_message: "",
      });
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
      voiceNote: z.string().max(300).optional(),
    }),
  )
  .handler(({ data, context }) => {
    const { id, durationSeconds, voiceNote, ...rest } = data;
    const patch = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
    if (durationSeconds !== undefined) patch.duration_seconds = durationSeconds;
    if (voiceNote !== undefined) patch.voice_note = voiceNote;
    return context.getBase44().entities.SongProject.update(id, patch);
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
    const account = await loadAccount(base44, context.user);
    const limits = planFor(context.user, account);
    if (!limits.canGenerateVideo) throw new Error("TELEDYSKI_ZA_MONETY");

    const project = await base44.entities.VideoProject.get(data.id);
    const scenes = project.scenes || [];
    const index = scenes.findIndex((scene) => scene.id === data.sceneId);
    if (index === -1) throw new Error("Scene not found");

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

    const job = await videoGateway(base44).create(request);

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

    if (!limits.isAdmin) {
      await base44.asServiceRole.entities.Account.update(account.id, {
        coins: Math.max((account.coins || 0) - 1, 0),
      });
    }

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