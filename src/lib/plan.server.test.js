import { describe, expect, it } from "vitest";
import { planFor } from "./plan.server.js";

const user = { id: "user-1", role: "user" };
const admin = { id: "owner-1", role: "admin" };

describe("planFor", () => {
  it("plan darmowy: ostatnie wolne miejsce pozwala utworzyć utwór", () => {
    const plan = planFor(user, { plan: "free", songs_used: 0, coins: 0 });
    expect(plan.planId).toBe("free");
    expect(plan.songLimit).toBe(1);
    expect(plan.songsLeft).toBe(1);
    expect(plan.canCreateSong).toBe(true);
    expect(plan.canRegenerate).toBe(false);
    expect(plan.canGenerateVideo).toBe(false);
  });

  it("plan darmowy: limit wyczerpany blokuje tworzenie", () => {
    const plan = planFor(user, { plan: "free", songs_used: 1, coins: 0 });
    expect(plan.songsLeft).toBe(0);
    expect(plan.canCreateSong).toBe(false);
  });

  it("songsLeft nie schodzi poniżej zera przy przekroczeniu limitu", () => {
    const plan = planFor(user, { plan: "free", songs_used: 5, coins: 0 });
    expect(plan.songsLeft).toBe(0);
    expect(plan.canCreateSong).toBe(false);
  });

  it("plan płatny: granica limitu (limit-1 przechodzi, limit blokuje)", () => {
    const before = planFor(user, { plan: "studio", songs_used: 29, coins: 0 });
    expect(before.songLimit).toBe(30);
    expect(before.songsLeft).toBe(1);
    expect(before.canCreateSong).toBe(true);
    expect(before.canRegenerate).toBe(true);

    const atLimit = planFor(user, { plan: "studio", songs_used: 30, coins: 0 });
    expect(atLimit.songsLeft).toBe(0);
    expect(atLimit.canCreateSong).toBe(false);
  });

  it("plan bez limitu utworów nie blokuje niezależnie od zużycia", () => {
    const plan = planFor(user, { plan: "label", songs_used: 9999, coins: 0 });
    expect(plan.songLimit).toBeNull();
    expect(plan.songsLeft).toBeNull();
    expect(plan.canCreateSong).toBe(true);
  });

  it("admin ma pełny dostęp niezależnie od planu i zużycia", () => {
    const plan = planFor(admin, { plan: "free", songs_used: 999, coins: 0 });
    expect(plan.isAdmin).toBe(true);
    expect(plan.planId).toBe("admin");
    expect(plan.songLimit).toBeNull();
    expect(plan.songsLeft).toBeNull();
    expect(plan.canCreateSong).toBe(true);
    expect(plan.canRegenerate).toBe(true);
    expect(plan.canGenerateVideo).toBe(true);
    expect(plan.maxDuration).toBe(900);
  });

  it("brak konta traktowany jest jak świeży plan darmowy", () => {
    const plan = planFor(user, null);
    expect(plan.planId).toBe("free");
    expect(plan.songsUsed).toBe(0);
    expect(plan.coins).toBe(0);
    expect(plan.canCreateSong).toBe(true);
    expect(plan.canGenerateVideo).toBe(false);
  });

  it("brak użytkownika i konta nie wyrzuca błędu", () => {
    const plan = planFor(null, null);
    expect(plan.isAdmin).toBe(false);
    expect(plan.planId).toBe("free");
  });

  it("nieznany plan wraca do darmowego", () => {
    const plan = planFor(user, { plan: "nie-ma-takiego", songs_used: 0, coins: 0 });
    expect(plan.planId).toBe("free");
    expect(plan.songLimit).toBe(1);
  });

  it("dodatnie saldo monet odblokowuje generowanie wideo", () => {
    const plan = planFor(user, { plan: "free", songs_used: 0, coins: 3 });
    expect(plan.coins).toBe(3);
    expect(plan.canGenerateVideo).toBe(true);
  });
});
