import { describe, expect, it } from "vitest";
import { relativeTime } from "./NotificationBell";

const NOW = Date.parse("2026-12-03T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe("relativeTime", () => {
  it("a l'instant sous une minute", () => {
    expect(relativeTime(ago(20_000), NOW, "fr", "À l’instant")).toBe("À l’instant");
  });
  it("minutes, heures, jours", () => {
    expect(relativeTime(ago(5 * 60_000), NOW, "fr", "x")).toMatch(/5 minutes/);
    expect(relativeTime(ago(3 * 3_600_000), NOW, "fr", "x")).toMatch(/3 heures/);
    expect(relativeTime(ago(2 * 86_400_000), NOW, "en", "x")).toMatch(/2 days ago/);
  });
  it("au-dela d'une semaine : la date", () => {
    expect(relativeTime(ago(20 * 86_400_000), NOW, "en", "x")).toMatch(/Nov/);
  });
  it("date invalide : rien", () => {
    expect(relativeTime("n'importe quoi", NOW, "fr", "x")).toBe("");
  });
});
