import { describe, expect, it } from "vitest";
import { normalizeLanguage, parseLanguageCookie, pickSupportedLanguage, serializeLanguageCookie } from "./languageStorage";

describe("languageStorage", () => {
  it("normalise les codes de langue, refuse les inconnus", () => {
    expect(normalizeLanguage("fr-CA")).toBe("fr");
    expect(normalizeLanguage("EN_us")).toBe("en");
    expect(normalizeLanguage(" es ")).toBe("es");
    expect(normalizeLanguage("de")).toBeUndefined();
    expect(normalizeLanguage("")).toBeUndefined();
    expect(normalizeLanguage(null)).toBeUndefined();
  });

  it("detecte la premiere langue prise en charge du navigateur", () => {
    expect(pickSupportedLanguage(["de-DE", "es-MX", "en"])).toBe("es");
    expect(pickSupportedLanguage(["ja", "de"])).toBeUndefined();
    expect(pickSupportedLanguage([])).toBeUndefined();
    expect(pickSupportedLanguage(undefined)).toBeUndefined();
  });

  it("lit le cookie parmi d'autres, ignore une valeur inconnue", () => {
    expect(parseLanguageCookie("a=1; volcanium-lang=es; b=2")).toBe("es");
    expect(parseLanguageCookie("volcanium-lang=de")).toBeUndefined();
    expect(parseLanguageCookie("volcanium-theme=light")).toBeUndefined();
    expect(parseLanguageCookie("")).toBeUndefined();
  });

  it("ecrit un cookie sur le domaine parent, Secure en https", () => {
    const c = serializeLanguageCookie("en", { hostname: "ia.volcanium.eu", protocol: "https:" });
    expect(c).toContain("volcanium-lang=en");
    expect(c).toContain("Domain=.volcanium.eu");
    expect(c).toContain("Secure");
    const local = serializeLanguageCookie("fr", { hostname: "localhost", protocol: "http:" });
    expect(local).not.toContain("Domain");
    expect(local).not.toContain("Secure");
  });
});
