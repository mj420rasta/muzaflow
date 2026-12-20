import { describe, expect, it } from "vitest";
import { ownsPrivateFile } from "./file-ownership.server.js";

// Prywatne pliki leżą w mp/private/<app_id>/app-users/<user_id>/<plik>.
// Do integracji AI dopuszczamy wyłącznie pliki z katalogu wywołującego.
const own = "mp/private/app-123/app-users/user-1/nagranie.mp3";

describe("ownsPrivateFile", () => {
  it("akceptuje własny plik użytkownika", () => {
    expect(ownsPrivateFile("user-1", own)).toBe(true);
  });

  it("odrzuca plik innego użytkownika", () => {
    expect(ownsPrivateFile("user-2", own)).toBe(false);
  });

  it("odrzuca podobny prefiks identyfikatora użytkownika", () => {
    expect(ownsPrivateFile("user", own)).toBe(false);
    expect(ownsPrivateFile("user-12", own)).toBe(false);
    expect(
      ownsPrivateFile("user-1", "mp/private/app-123/app-users/user-12/nagranie.mp3"),
    ).toBe(false);
  });

  it("odrzuca pusty i niepoprawny URI oraz brak użytkownika", () => {
    expect(ownsPrivateFile("user-1", "")).toBe(false);
    expect(ownsPrivateFile("user-1", null)).toBe(false);
    expect(ownsPrivateFile("user-1", undefined)).toBe(false);
    expect(ownsPrivateFile("user-1", 42)).toBe(false);
    expect(ownsPrivateFile("", own)).toBe(false);
    expect(ownsPrivateFile(null, own)).toBe(false);
  });

  it("odrzuca próby wyjścia z katalogu przez ../", () => {
    expect(
      ownsPrivateFile("user-1", "mp/private/app-123/app-users/user-1/../user-2/nagranie.mp3"),
    ).toBe(false);
    expect(
      ownsPrivateFile("user-1", "mp/private/app-123/app-users/../app-users/user-1/nagranie.mp3"),
    ).toBe(false);
    expect(ownsPrivateFile("user-1", "../mp/private/app-123/app-users/user-1/nagranie.mp3")).toBe(
      false,
    );
  });

  it("odrzuca ścieżki spoza prywatnego katalogu aplikacji", () => {
    expect(ownsPrivateFile("user-1", "mp/public/app-123/app-users/user-1/nagranie.mp3")).toBe(
      false,
    );
    expect(ownsPrivateFile("user-1", "/mp/private/app-123/app-users/user-1/nagranie.mp3")).toBe(
      false,
    );
    expect(ownsPrivateFile("user-1", "https://example.com/nagranie.mp3")).toBe(false);
  });

  it("odrzuca zagnieżdżone podkatalogi i brak nazwy pliku (fail-closed)", () => {
    expect(
      ownsPrivateFile("user-1", "mp/private/app-123/app-users/user-1/podkatalog/nagranie.mp3"),
    ).toBe(false);
    expect(ownsPrivateFile("user-1", "mp/private/app-123/app-users/user-1/")).toBe(false);
    expect(ownsPrivateFile("user-1", "mp/private/app-123/app-users/user-1")).toBe(false);
  });
});
