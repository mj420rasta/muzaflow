import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  ElevenLabsError,
  addElevenLabsVoice,
  assertElevenLabsKey,
  deleteElevenLabsVoice,
  generateVocalTrack,
} from "@/lib/elevenlabs.server";

const MAX_SAMPLES = 10;

const errorText = (error) =>
  error instanceof ElevenLabsError
    ? error.message
    : "Nie udało się połączyć z ElevenLabs. Spróbuj ponownie.";

// Profil musi należeć do dzwoniącego — identyfikator klonu bierzemy tylko z niego.
const loadOwnedProfile = async (base44, user, profileId) => {
  const page = await base44.asServiceRole.entities.VoiceProfile.filter(
    { id: profileId, created_by_id: user.id },
    { limit: 1 },
  );
  const profile = (page.items || [])[0];
  if (!profile) throw new Error("PROFIL_NIE_ISTNIEJE");
  return profile;
};

const profileSamples = (profile) => {
  const uris = (Array.isArray(profile.samples) ? profile.samples : []).filter(Boolean);
  if (!uris.length && profile.sample_uri) uris.push(profile.sample_uri);
  return uris.slice(0, MAX_SAMPLES);
};

// Tylko pliki z prywatnego katalogu dzwoniącego użytkownika mogą być podpisane
// i pobrane — samples to pole wypełniane przez klienta, więc nie ufamy im.
const OWNED_PRIVATE_URI =
  /^mp\/private\/[A-Za-z0-9_-]{1,64}\/app-users\/([A-Za-z0-9_-]{1,64})\/[A-Za-z0-9._-]{1,200}$/;

const ownedSampleUris = (profile, userId) =>
  profileSamples(profile).filter((uri) => {
    const match = OWNED_PRIVATE_URI.exec(String(uri));
    return !!match && match[1] === userId;
  });

const downloadSamples = async (service, uris) => {
  const files = [];
  for (const uri of uris) {
    const { signed_url } = await service.integrations.Core.CreateFileSignedUrl({ file_uri: uri });
    const response = await fetch(signed_url);
    if (!response.ok) continue;
    const blob = await response.blob();
    const ext = (uri.split(".").pop() || "webm").split("?")[0].slice(0, 5);
    files.push({ blob, filename: `probka.${ext}` });
  }
  return files;
};

export const cloneVoiceElevenLabs = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ profileId: z.string().max(100), consent: z.boolean() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const service = base44.asServiceRole;
    if (!data.consent) {
      return { ok: false, error: "Potwierdź, że masz prawo do sklonowania tego głosu." };
    }
    const profile = await loadOwnedProfile(base44, context.user, data.profileId);
    const uris = ownedSampleUris(profile, context.user.id);
    if (!uris.length) {
      return { ok: false, error: "Dodaj co najmniej jedną próbkę głosu, żeby sklonować głos." };
    }

    await base44.entities.VoiceProfile.update(profile.id, {
      elevenlabs_status: "cloning",
      elevenlabs_error: "",
      elevenlabs_consent: true,
    });

    try {
      assertElevenLabsKey();
      const files = await downloadSamples(service, uris);
      if (!files.length) throw new ElevenLabsError("Nie udało się pobrać próbek głosu.", 0);
      const description = [profile.gender, profile.description].filter(Boolean).join(". ").slice(0, 500);
      const result = await addElevenLabsVoice({ name: profile.name, description, files });
      if (!result?.voice_id) throw new ElevenLabsError("ElevenLabs nie zwrócił identyfikatora głosu.", 0);
      if (result.requires_verification) {
        await deleteElevenLabsVoice(result.voice_id).catch(() => null);
        throw new ElevenLabsError(
          "Ten głos wymaga weryfikacji w ElevenLabs — użyj próbek własnego głosu albo nagraj dłuższe nagranie.",
          0,
        );
      }
      const previous = profile.elevenlabs_voice_id;
      await base44.entities.VoiceProfile.update(profile.id, {
        elevenlabs_voice_id: result.voice_id,
        elevenlabs_status: "ready",
        elevenlabs_error: "",
        elevenlabs_consent: true,
      });
      if (previous && previous !== result.voice_id) {
        await deleteElevenLabsVoice(previous).catch(() => null);
      }
      return { ok: true, voiceId: result.voice_id };
    } catch (error) {
      const message = errorText(error);
      await base44.entities.VoiceProfile.update(profile.id, {
        elevenlabs_status: "failed",
        elevenlabs_error: message.slice(0, 300),
      });
      return { ok: false, error: message };
    }
  });

export const removeVoiceClone = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ profileId: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = await loadOwnedProfile(base44, context.user, data.profileId);
    if (profile.elevenlabs_voice_id) {
      try {
        await deleteElevenLabsVoice(profile.elevenlabs_voice_id);
      } catch (error) {
        if (!(error instanceof ElevenLabsError) || error.status !== 404) {
          return { ok: false, error: errorText(error) };
        }
      }
    }
    await base44.entities.VoiceProfile.update(profile.id, {
      elevenlabs_voice_id: "",
      elevenlabs_status: "none",
      elevenlabs_error: "",
    });
    return { ok: true };
  });

export const deleteVoiceProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ profileId: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = await loadOwnedProfile(base44, context.user, data.profileId);
    let cloneRemoved = false;
    if (profile.elevenlabs_voice_id) {
      try {
        await deleteElevenLabsVoice(profile.elevenlabs_voice_id);
        cloneRemoved = true;
      } catch {
        cloneRemoved = false;
      }
    }
    await base44.entities.VoiceProfile.delete(profile.id);
    return { ok: true, cloneRemoved };
  });

export const generateVocal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(100) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const song = await base44.entities.SongProject.get(data.id);
    if (!song.voice_profile_id) throw new Error("BRAK_PROFILU_GLOSU");
    const status = await generateVocalTrack(base44, context.user, song);
    if (status === null) throw new Error("BRAK_KLONU_ELEVENLABS");
    return base44.entities.SongProject.get(data.id);
  });