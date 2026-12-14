import { PLAN_BY_ID } from "@/lib/plan-data";

// Konto i limity czytamy jako aplikacja (poza uprawnieniami użytkownika), bo
// użytkownik nie może sam zmienić swojego planu ani liczby monet.
export const loadAccount = async (base44, user) => {
  const service = base44.asServiceRole;
  const page = await service.entities.Account.filter({ user_id: user.id }, { limit: 1 });
  const existing = (page.items || [])[0];
  if (existing) return existing;
  return service.entities.Account.create({ user_id: user.id, plan: "free", coins: 0, songs_used: 0 });
};

/** Wylicza, na co stać dzwoniącego. Właściciel (admin) ma pełny dostęp. */
export const planFor = (user, account) => {
  const isAdmin = user?.role === "admin";
  const tier = PLAN_BY_ID[account?.plan] || PLAN_BY_ID.free;
  const songsUsed = account?.songs_used || 0;
  const coins = account?.coins || 0;
  const songLimit = isAdmin || tier.songs === null ? null : tier.songs;

  return {
    planId: isAdmin ? "admin" : tier.id,
    planName: isAdmin ? "Właściciel" : tier.name,
    isAdmin,
    songLimit,
    songsUsed,
    songsLeft: songLimit === null ? null : Math.max(songLimit - songsUsed, 0),
    maxDuration: isAdmin ? 900 : tier.maxDuration,
    coins,
    canCreateSong: isAdmin || songLimit === null || songsUsed < songLimit,
    canRegenerate: isAdmin || tier.id !== "free",
    canGenerateVideo: isAdmin || coins > 0,
  };
};