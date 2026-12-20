import { secrets } from "base44:runtime";

const API_BASE = "https://api.elevenlabs.io";
const MAX_VOCAL_CHARS = 2500;
const ELEVENLABS_SECRET_NAMES = [
  "ELEVENLABS_API_KEY",
  "ELEVEN_LABS_API_KEY",
  "10ff3e9fbc9403829105d7de6ee203ca4396f8837f3635cf84e582617de1ae58",
];

export class ElevenLabsError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ElevenLabsError";
    this.status = status;
  }
}

const apiKey = () => {
  for (const name of ELEVENLABS_SECRET_NAMES) {
    const key = secrets.get(name);
    if (typeof key === "string" && key.trim()) return key.trim();
  }

  throw new ElevenLabsError(
    "Integracja ElevenLabs nie jest skonfigurowana. Ustaw sekret ELEVENLABS_API_KEY w sekretach aplikacji.",
    0,
  );
};

export const assertElevenLabsKey = () => {
  apiKey();
};

const errorMessage = (status, body) => {
  if (status === 401) return "Klucz API ElevenLabs jest nieprawidłowy.";
  if (status === 402 || status === 403) return "Plan ElevenLabs nie pozwala na tę operację.";
  if (status === 429) return "Limit ElevenLabs został wyczerpany — spróbuj ponownie za chwilę.";
  if (status === 422) return "ElevenLabs odrzucił żądanie — sprawdź próbki i dane głosu.";
  const detail = body?.detail?.message || body?.detail || body?.message;
  if (typeof detail === "string" && detail.trim()) return `ElevenLabs: ${detail.trim().slice(0, 200)}`;
  return `ElevenLabs zwrócił błąd (${status}).`;
};

const request = async (path, init = {}) => {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "xi-api-key": apiKey(), ...(init.headers || {}) },
  });
  if (!response.ok) {
    let body = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    throw new ElevenLabsError(errorMessage(response.status, body), response.status);
  }
  return response;
};

/** Instant Voice Cloning: POST /v1/voices/add (multipart, files + name). */
export const addElevenLabsVoice = async ({ name, description, files }) => {
  const form = new FormData();
  form.append("name", name.slice(0, 100));
  if (description) form.append("description", description.slice(0, 500));
  form.append("remove_background_noise", "false");
  for (const file of files) form.append("files", file.blob, file.filename);
  const response = await request("/v1/voices/add", { method: "POST", body: form });
  return response.json();
};

/** DELETE /v1/voices/:voice_id */
export const deleteElevenLabsVoice = async (voiceId) => {
  await request(`/v1/voices/${encodeURIComponent(voiceId)}`, { method: "DELETE" });
};

/** POST /v1/text-to-speech/:voice_id — zwraca gotowy plik audio. */
export const elevenLabsSpeech = async ({ voiceId, text }) => {
  const response = await request(
    `/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
    },
  );
  return {
    bytes: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") || "audio/mpeg",
  };
};

const lyricsToText = (lyrics) =>
  String(lyrics || "")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Generuje osobną ścieżkę wokalną ElevenLabs dla utworu, jeśli jego profil
 * głosu ma klon. Identyfikator głosu pochodzi wyłącznie z profilu należącego
 * do użytkownika — nigdy od klienta.
 */
export const generateVocalTrack = async (base44, user, song) => {
  const service = base44.asServiceRole;
  if (!song?.voice_profile_id) return null;

  const page = await service.entities.VoiceProfile.filter(
    { id: song.voice_profile_id, created_by_id: user.id },
    { limit: 1 },
  );
  const profile = (page.items || [])[0];
  const voiceId = profile?.elevenlabs_voice_id;
  if (!voiceId) return null;

  const text = lyricsToText(song.lyrics).slice(0, MAX_VOCAL_CHARS);
  if (!text) {
    await base44.entities.SongProject.update(song.id, {
      vocal_status: "failed",
      vocal_error: "Utwór nie ma tekstu do wygenerowania wokalu.",
      vocal_voice_profile_id: profile.id,
    });
    return "failed";
  }

  await base44.entities.SongProject.update(song.id, {
    vocal_status: "generating",
    vocal_error: "",
    vocal_voice_profile_id: profile.id,
  });

  try {
    const { bytes, contentType } = await elevenLabsSpeech({ voiceId, text });
    const ext = contentType.includes("wav") ? "wav" : "mp3";
    const uploaded = await service.integrations.Core.UploadPrivateFile({
      file: new File([bytes], `wokal.${ext}`, { type: contentType }),
    });
    if (!uploaded?.file_uri) throw new ElevenLabsError("Nie udało się zapisać pliku wokalu.", 0);
    await base44.entities.SongProject.update(song.id, {
      vocal_uri: uploaded.file_uri,
      vocal_status: "ready",
      vocal_error: "",
      vocal_voice_profile_id: profile.id,
    });
    return "ready";
  } catch (error) {
    const message =
      error instanceof ElevenLabsError ? error.message : "Nie udało się wygenerować wokalu w ElevenLabs.";
    await base44.entities.SongProject.update(song.id, {
      vocal_status: "failed",
      vocal_error: message.slice(0, 300),
      vocal_voice_profile_id: profile.id,
    });
    return "failed";
  }
};
