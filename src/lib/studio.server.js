import OpenAI from "openai";

// One gateway client per call: the AI gateway connection is short-lived and the
// music endpoint can run for minutes, so it gets a longer timeout than video.
const gatewayClient = (base44, timeout) => {
  const { baseURL, token, headers } = base44.asServiceRole.aiGateway.connection();
  return new OpenAI({ baseURL, apiKey: token, defaultHeaders: headers, maxRetries: 0, timeout });
};

export const musicGateway = (base44, seconds = 60) =>
  gatewayClient(base44, Math.min(Math.max(300_000, seconds * 4_000), 900_000));

export const videoGateway = (base44) => gatewayClient(base44, 120_000).videos;

const LANGUAGE_NAMES = {
  pl: "Polish",
  en: "English",
  es: "Spanish",
  de: "German",
  fr: "French",
  it: "Italian",
  pt: "Portuguese",
  uk: "Ukrainian",
  tr: "Turkish",
  ja: "Japanese",
  ko: "Korean",
  hi: "Hindi",
  ar: "Arabic",
};

export const languageName = (code) => LANGUAGE_NAMES[code] || "Polish";

export const LYRICS_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Krótki tytuł utworu w języku tekstu" },
    lyrics: { type: "string", description: "Tekst piosenki z tagami sekcji" },
    style: { type: "string", description: "Opis brzmienia po angielsku" },
  },
  required: ["title", "lyrics", "style"],
};

const DEFAULT_STYLES = {
  Pop: "modern pop production, polished mix, radio-ready, 110 BPM",
  "Hip-hop": "hip-hop beat, deep 808 bass, tight drums, 90 BPM",
  "Rap i hip-hop": "rap beat, deep 808 bass, punchy drums, dark keys, 88 BPM",
  Rap: "rap instrumental, punchy drums, dark keys, 88 BPM",
  Rock: "rock band, distorted guitars, live drums, 130 BPM",
  Elektronika: "electronic production, analog synths, driving pulse, 124 BPM",
  "R&B / Soul": "soulful R&B, warm chords, laid-back groove, 92 BPM",
  "Lo-fi": "lo-fi hip-hop, dusty drums, vinyl texture, 78 BPM",
  Filmowa: "cinematic orchestral, strings and piano, emotional build",
  Country: "country production, acoustic guitar, pedal steel, 96 BPM",
  Metal: "metal, downtuned guitars, double kick, aggressive mix",
  Reggaeton: "reggaeton rhythm, dembow beat, latin percussion, 96 BPM",
  Folk: "acoustic folk, fingerpicked guitar, intimate room sound",
  Jazz: "jazz combo, upright bass, brushed drums, live feel",
};

/** The prompt the music model receives: style, language, voice and lyrics. */
export const buildSongPrompt = (song) => {
  const parts = [];
  const baseStyle = song.style || DEFAULT_STYLES[song.genre] || "modern production, clear mix";
  parts.push(`A ${song.genre || "pop"} song. ${baseStyle}. Mood: ${song.mood || "emotional"}.`);
  parts.push(`Vocals and lyrics in ${languageName(song.language)}.`);

  if (song.instrumental) {
    parts.push("Instrumental only — no vocals, no singing, no lyrics.");
  } else {
    if (song.voice_note) parts.push(`Lead vocal: ${song.voice_note}.`);
    if (song.lyrics) parts.push(`Lyrics:\n${song.lyrics}`);
  }
  return parts.join(" ").slice(0, 4000);
};

/** Template look + the scene's own description, as the video model reads it. */
export const buildScenePrompt = (basePrompt, description) =>
  [basePrompt, description].filter(Boolean).join(". ").slice(0, 1800);