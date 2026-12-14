// Plany i pakiety monet. Wartości są wspólne dla serwera (limity) i ekranów.

export const PLAN_BY_ID = {
  free: {
    id: "free",
    name: "Darmowy",
    price: 0,
    cadence: "",
    tagline: "Jeden utwór, żeby spróbować",
    songs: 1,
    maxDuration: 60,
    features: [
      "1 utwór z tekstem i wokalem",
      "Długość do 1 minuty",
      "Wszystkie języki i gatunki",
      "Teledyski po zakupie monet",
    ],
  },
  studio: {
    id: "studio",
    name: "Studio",
    price: 29,
    cadence: "/mies.",
    tagline: "Dla regularnego tworzenia",
    songs: 30,
    maxDuration: 210,
    features: [
      "30 utworów miesięcznie",
      "Długość do 3,5 minuty",
      "Nowe wersje i poprawki bez limitu",
      "Teledyski za monety",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 59,
    cadence: "/mies.",
    tagline: "Dla wydających regularnie",
    songs: 100,
    maxDuration: 420,
    features: [
      "100 utworów miesięcznie",
      "Długość do 7 minut",
      "Nowe wersje i poprawki bez limitu",
      "Teledyski za monety",
    ],
  },
  label: {
    id: "label",
    name: "Label",
    price: 129,
    cadence: "/mies.",
    tagline: "Bez limitu utworów",
    songs: null,
    maxDuration: 900,
    features: [
      "Bez limitu utworów",
      "Długość do 15 minut",
      "Nowe wersje i poprawki bez limitu",
      "Teledyski za monety",
    ],
  },
};

export const SUBSCRIPTIONS = ["studio", "pro", "label"].map((id) => PLAN_BY_ID[id]);

export const COIN_PACKS = [
  { id: "coins-10", coins: 10, price: 19 },
  { id: "coins-30", coins: 30, price: 49 },
  { id: "coins-70", coins: 70, price: 99 },
  { id: "coins-150", coins: 150, price: 199 },
  { id: "coins-400", coins: 400, price: 449 },
];

export const planLabel = (planId) => PLAN_BY_ID[planId]?.name || PLAN_BY_ID.free.name;

export const durationLabel = (seconds) => {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.round((seconds / 60) * 10) / 10;
  return `${String(minutes).replace(".", ",")} min`;
};