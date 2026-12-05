import { describe, expect, it, vi } from "vitest";
import { fetchAiAssistantPreference, readCachedAiPreference, writeCachedAiPreference, type AiStorage } from "./aiPreference";

const reply = (ok: boolean, body: unknown) => ({ ok, json: async () => body }) as unknown as Response;
const memory = (): AiStorage & { data: Record<string, string> } => {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => (k in data ? data[k]! : null), setItem: (k, v) => { data[k] = v; } };
};

describe("fetchAiAssistantPreference", () => {
  it("appelle Compte avec les cookies, sans double barre", async () => {
    const f = vi.fn().mockResolvedValue(reply(true, { enabled: true }));
    expect(await fetchAiAssistantPreference("https://compte.example.com/", f as unknown as typeof fetch)).toBe(true);
    expect(f).toHaveBeenCalledWith("https://compte.example.com/user/preferences/ai-assistant", expect.objectContaining({ credentials: "include" }));
  });
  it("enabled:false masque", async () => {
    const f = vi.fn().mockResolvedValue(reply(true, { enabled: false }));
    expect(await fetchAiAssistantPreference("https://c", f as unknown as typeof fetch)).toBe(false);
  });
  it("401, erreur reseau ou corps inattendu : active par defaut", async () => {
    expect(await fetchAiAssistantPreference("https://c", vi.fn().mockResolvedValue(reply(false, {})) as unknown as typeof fetch)).toBe(true);
    expect(await fetchAiAssistantPreference("https://c", vi.fn().mockRejectedValue(new Error("réseau")) as unknown as typeof fetch)).toBe(true);
    expect(await fetchAiAssistantPreference("https://c", vi.fn().mockResolvedValue(reply(true, null)) as unknown as typeof fetch)).toBe(true);
    expect(await fetchAiAssistantPreference("https://c", vi.fn().mockResolvedValue(reply(true, { enabled: "non" })) as unknown as typeof fetch)).toBe(true);
  });
});

describe("cache de session", () => {
  it("memorise et relit le dernier etat", () => {
    const s = memory();
    expect(readCachedAiPreference(s)).toBeNull();
    writeCachedAiPreference(s, false);
    expect(readCachedAiPreference(s)).toBe(false);
    writeCachedAiPreference(s, true);
    expect(readCachedAiPreference(s)).toBe(true);
  });
  it("stockage absent ou qui jette : sans effet", () => {
    expect(readCachedAiPreference(undefined)).toBeNull();
    const broken: AiStorage = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
    expect(readCachedAiPreference(broken)).toBeNull();
    expect(() => writeCachedAiPreference(broken, true)).not.toThrow();
  });
});
