// Shared studio vocabulary: languages, genres, video templates and the
// example projects shown on the landing screen before anything is created.

export const LANGUAGES = [
  { code: "pl", label: "Polski", flag: "🇵🇱", primary: true },
  { code: "en", label: "English", flag: "🇬🇧", primary: true },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
  { code: "uk", label: "Українська", flag: "🇺🇦" },
  { code: "tr", label: "Türkçe", flag: "🇹🇷" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "ko", label: "한국어", flag: "🇰🇷" },
  { code: "hi", label: "हिन्दी", flag: "🇮🇳" },
  { code: "ar", label: "العربية", flag: "🇸🇦" },
];

export const GENRES = [
  "Rap i hip-hop",
  "Trap",
  "Drill",
  "Pop",
  "Indie pop",
  "Elektronika",
  "EDM",
  "House",
  "Techno",
  "Drum & Bass",
  "Dubstep",
  "Synthwave",
  "Rock",
  "Alternatywny rock",
  "Punk",
  "Metal",
  "Hardcore",
  "Post-rock",
  "R&B / Soul",
  "Funk",
  "Disco",
  "Blues",
  "Jazz",
  "Swing",
  "Lo-fi",
  "Ambient",
  "Filmowa",
  "Muzyka klasyczna",
  "Ballada",
  "Akustyczna",
  "Folk",
  "Country",
  "Reggae",
  "Reggaeton",
  "Latino",
  "Afrobeats",
  "Muzyka świata",
  "K-Pop",
  "J-Pop",
  "Świąteczna",
  "Muzyka z gry",
];

export const FEATURED_GENRES = ["Rap i hip-hop", "Elektronika", "Rock"];

export const THEMES = [
  "Emocje i relacje",
  "Ambicje i pokonywanie trudności",
  "Świat i sprawy społeczne",
  "Imprezy i dobra zabawa",
];

export const DURATIONS = [
  { value: 30, label: "30 s", hint: "zajawka" },
  { value: 60, label: "1 min", hint: "krótki utwór" },
  { value: 120, label: "2 min", hint: "singiel" },
  { value: 180, label: "3 min", hint: "do wydania" },
  { value: 210, label: "3,5 min", hint: "pełny utwór" },
  { value: 300, label: "5 min", hint: "rozbudowany" },
  { value: 420, label: "7 min", hint: "longplay" },
  { value: 900, label: "15 min", hint: "projekt" },
];

export const MOODS = [
  "Radosny",
  "Melancholijny",
  "Energetyczny",
  "Romantyczny",
  "Mroczny",
  "Spokojny",
  "Epicki",
  "Nostalgiczny",
];

export const SOURCE_MODES = [
  {
    id: "opis",
    title: "Z opisu",
    description: "Napisz o czym ma być utwór. Resztę wymyślimy my.",
    hint: "np. letnia piosenka o powrocie do rodzinnego miasta",
    icon: "sparkles",
  },
  {
    id: "tekst",
    title: "Z własnego tekstu",
    description: "Wklej swoją zwrotkę albo cały tekst — dopiszemy muzykę.",
    hint: "wklej tekst piosenki",
    icon: "pen",
  },
  {
    id: "zdjecie",
    title: "Ze zdjęcia",
    description: "Wgraj zdjęcie lub obraz — opowiemy je dźwiękiem.",
    hint: "dodaj zdjęcie",
    icon: "image",
  },
  {
    id: "zanuc",
    title: "Zanuć",
    description: "Nagraj melodię głosem albo wgraj plik audio.",
    hint: "nagraj nucenie",
    icon: "mic",
  },
];

export const VIDEO_TEMPLATES = [
  {
    id: "portret",
    title: "Portret studyjny",
    description: "Ciemne studio, dym i zbliżenia twarzy. Klasyka teledysków wokalnych.",
    tags: ["1 ujęcie", "16:9", "intymnie"],
    gradient: "linear-gradient(140deg,#2a1a12 0%,#7a4326 48%,#e9a468 100%)",
    prompt:
      "Cinematic music video shot in a dark recording studio, singer lit by a single warm practical light, drifting smoke, slow push-in on the face, shallow depth of field, film grain",
    aspect: "16:9",
  },
  {
    id: "neon",
    title: "Neonowa noc",
    description: "Miasto w deszczu, odbicia neonów, wolne najazdy kamery.",
    tags: ["miejskie", "16:9", "deszcz"],
    gradient: "linear-gradient(140deg,#0d1030 0%,#3b2b8a 50%,#a78bfa 100%)",
    prompt:
      "Music video in a rainy neon-lit city at night, wet asphalt reflections in magenta and violet, slow tracking shots, anamorphic flares, cinematic grade",
    aspect: "16:9",
  },
  {
    id: "vhs",
    title: "Retro VHS",
    description: "Lata 90., ziarno, analogowe przejścia i lekki rozjazd kolorów.",
    tags: ["lata 90.", "4:3", "analogowo"],
    gradient: "linear-gradient(140deg,#1b1f1a 0%,#4a5f3a 50%,#d7e08a 100%)",
    prompt:
      "1990s VHS music video aesthetic, home-video grain, chromatic aberration, date stamp, soft overexposed highlights, nostalgic summer scenes",
    aspect: "4:3",
  },
  {
    id: "lofi",
    title: "Lo-fi anime",
    description: "Rysunkowy świat: pociąg, zachód słońca, ciepłe światło.",
    tags: ["animacja", "16:9", "spokojnie"],
    gradient: "linear-gradient(140deg,#1d2433 0%,#5b6f8f 48%,#f0c9a0 100%)",
    prompt:
      "Lo-fi anime style music video, illustrated character on a night train looking at the sunset, warm lamp light, soft painterly clouds, gentle camera drift",
    aspect: "16:9",
  },
  {
    id: "koncert",
    title: "Koncert",
    description: "Scena, reflektory, publiczność i ujęcia z ręki.",
    tags: ["energia", "16:9", "tłum"],
    gradient: "linear-gradient(140deg,#1a0b16 0%,#6d1f4a 50%,#f4a3b8 100%)",
    prompt:
      "Live concert music video, singer on stage in front of a crowd, sweeping spotlights and haze, handheld camera moves, high energy, lens flares",
    aspect: "16:9",
  },
  {
    id: "kino",
    title: "Kinowy pejzaż",
    description: "Szerokie plany natury i dramatyczne światło — pod balladę.",
    tags: ["natura", "21:9", "epicko"],
    gradient: "linear-gradient(140deg,#0f1a1c 0%,#2f5a55 50%,#cfe6d8 100%)",
    prompt:
      "Cinematic landscape music video, wide shots of misty mountains and coastline at golden hour, slow drone moves, epic scale, muted filmic palette",
    aspect: "21:9",
  },
];

export const EXAMPLE_PROJECTS = [
  {
    id: "ex-1",
    title: "Powrót do miasta",
    kind: "Piosenka z wokalem",
    meta: "Polski · Pop · 1:24",
    gradient: "linear-gradient(135deg,#2a1a12,#e9a468)",
  },
  {
    id: "ex-2",
    title: "Night Drive",
    kind: "Instrumental",
    meta: "English · Elektronika · 0:58",
    gradient: "linear-gradient(135deg,#0d1030,#a78bfa)",
  },
  {
    id: "ex-3",
    title: "Teledysk: Neonowa noc",
    kind: "Teledysk · 4 sceny",
    meta: "16:9 · 8 s na scenę",
    gradient: "linear-gradient(135deg,#1a0b16,#f4a3b8)",
  },
];

export const VOICES = [
  { id: "river", name: "River", character: "Spokojny, neutralny", range: "średni" },
  { id: "honey", name: "Honey", character: "Ciepły, miękki", range: "niski" },
  { id: "sunny", name: "Sunny", character: "Jasny, pogodny", range: "wysoki" },
  { id: "storm", name: "Storm", character: "Mocny, pewny", range: "niski" },
  { id: "spark", name: "Spark", character: "Energiczny, szybki", range: "średni" },
];