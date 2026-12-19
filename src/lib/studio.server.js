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
  "Indie pop": "indie pop, jangly guitars, bright synths, catchy hook, 112 BPM",
  "Hip-hop": "hip-hop beat, deep 808 bass, tight drums, 90 BPM",
  "Rap i hip-hop": "rap beat, deep 808 bass, punchy drums, dark keys, 88 BPM",
  Rap: "rap instrumental, punchy drums, dark keys, 88 BPM",
  Trap: "trap beat, booming 808 bass, rapid hi-hat rolls, dark atmospheric synths, 140 BPM",
  Drill: "UK drill beat, sliding 808 bass, syncopated hi-hats, dark minor melody, 142 BPM",
  Rock: "rock band, distorted guitars, live drums, 130 BPM",
  "Alternatywny rock": "alternative rock, driving guitars, tight live drums, raw energy, 126 BPM",
  Punk: "punk rock, fast distorted power chords, pounding drums, shout-along chorus, 172 BPM",
  Hardcore: "hardcore, aggressive fast riffs, blast beats, raw intense vocal, 190 BPM",
  "Post-rock": "post-rock, layered reverb guitars, slow crescendo, cinematic climax",
  Elektronika: "electronic production, analog synths, driving pulse, 124 BPM",
  EDM: "festival EDM, big synth leads, build-ups and drops, four-on-the-floor kick, 128 BPM",
  House: "house music, groovy four-on-the-floor beat, warm piano chords, deep bassline, 124 BPM",
  Techno: "techno, driving hypnotic kick, acid synth lines, industrial textures, 132 BPM",
  "Drum & Bass": "drum and bass, fast breakbeats, heavy sub bass, atmospheric pads, 174 BPM",
  Dubstep: "dubstep, wobbling bass drops, half-time drums, gritty synths, 140 BPM",
  Synthwave: "retro synthwave, analog arpeggios, gated drums, neon nostalgia, 100 BPM",
  "R&B / Soul": "soulful R&B, warm chords, laid-back groove, 92 BPM",
  Funk: "funk, slap bass, tight horn section, syncopated groove, 106 BPM",
  Disco: "disco, four-on-the-floor beat, string stabs, funky guitar, 118 BPM",
  Blues: "blues, electric guitar licks, shuffle rhythm, gritty vocal, 84 BPM",
  "Lo-fi": "lo-fi hip-hop, dusty drums, vinyl texture, 78 BPM",
  Ambient: "ambient soundscape, slow evolving pads, no drums, spacious reverb",
  Filmowa: "cinematic orchestral, strings and piano, emotional build",
  "Muzyka klasyczna": "classical orchestral, strings, piano, dynamic arrangement",
  Ballada: "emotional ballad, piano and strings, slow tempo, intimate vocal, 72 BPM",
  Akustyczna: "acoustic singer-songwriter, strummed guitar, soft harmonies, 90 BPM",
  Country: "country production, acoustic guitar, pedal steel, 96 BPM",
  Metal: "metal, downtuned guitars, double kick, aggressive mix",
  Reggae: "reggae, offbeat skank guitar, deep bass groove, one-drop drums, 76 BPM",
  Reggaeton: "reggaeton rhythm, dembow beat, latin percussion, 96 BPM",
  Latino: "latin pop, acoustic guitar, tropical percussion, danceable rhythm, 100 BPM",
  Afrobeats: "afrobeats, afro percussion, bouncy rhythm, bright guitar, 104 BPM",
  "Muzyka świata": "world music, traditional instruments, global fusion, organic percussion",
  "K-Pop": "K-pop, polished production, punchy synths, layered harmonies, 120 BPM",
  "J-Pop": "J-pop, bright anime-style arrangement, catchy melody, energetic band, 150 BPM",
  Świąteczna: "festive Christmas song, bells and sleigh bells, warm choir, cheerful arrangement, 100 BPM",
  "Muzyka z gry": "video game soundtrack, chiptune synths, heroic melody, driving rhythm",
  Folk: "acoustic folk, fingerpicked guitar, intimate room sound",
  Jazz: "jazz combo, upright bass, brushed drums, live feel",
  Swing: "swing jazz, big band horns, walking bass, brushed drums, 140 BPM",
};

/** The prompt the music model receives: style, language, voice and lyrics. */
export const buildSongPrompt = (song) => {
  const parts = [];
  const baseStyle = song.style || DEFAULT_STYLES[song.genre] || "modern production, clear mix";
  parts.push(`A ${song.genre || "pop"} song. ${baseStyle}. Mood: ${song.mood || "emotional"}.`);
  if (song.custom_prompt) parts.push(`Custom production notes: ${song.custom_prompt}.`);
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