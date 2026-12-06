import { describe, expect, it } from "vitest";
import { AI_CHANGED_MESSAGE, AI_CONTEXT_MESSAGE, AI_FILL_MESSAGE, buildContextMessage, embedUrl, hubOrigin, hubUrl, parseChanged, parseFill } from "./aiFrame";
import { MAX_FILL_TEXT } from "./aiTargets";
import { encodeAiContext } from "./pageContext";

const ctx = { app: "drive", kind: "file", id: "f1", title: "Budget" };

describe("adresses", () => {
  it("embedUrl : mode integre, contexte en fragment, sans double barre", () => {
    expect(embedUrl("https://ia.example.com/", ctx)).toBe(`https://ia.example.com/?embed=1#ctx=${encodeAiContext(ctx)}`);
  });
  it("sans contexte : aucun fragment", () => {
    expect(embedUrl("https://ia.example.com", null)).toBe("https://ia.example.com/?embed=1");
    expect(hubUrl("https://ia.example.com/", null)).toBe("https://ia.example.com/");
  });
  it("hubUrl : hub complet avec contexte", () => {
    expect(hubUrl("https://ia.example.com", ctx)).toBe(`https://ia.example.com/#ctx=${encodeAiContext(ctx)}`);
  });
});

describe("hubOrigin", () => {
  it("ne garde que http(s)", () => {
    expect(hubOrigin("https://ia.example.com/x/y")).toBe("https://ia.example.com");
    expect(hubOrigin("http://localhost:5180")).toBe("http://localhost:5180");
    expect(hubOrigin("javascript:alert(1)")).toBeNull();
    expect(hubOrigin("pas une url")).toBeNull();
    expect(hubOrigin(undefined)).toBeNull();
  });
});

describe("parseChanged", () => {
  const win = {};
  const good = { type: AI_CHANGED_MESSAGE, app: "mail", tool: "mail_send", ok: true };
  const origin = "https://ia.example.com";
  it("accepte origine ET fenetre de l'iframe", () => {
    expect(parseChanged({ origin, source: win, data: good }, origin, win)).toEqual({ app: "mail", tool: "mail_send" });
  });
  it("refuse une autre origine, une autre fenetre, ok absent, un autre type", () => {
    expect(parseChanged({ origin: "https://evil.example", source: win, data: good }, origin, win)).toBeNull();
    expect(parseChanged({ origin, source: {}, data: good }, origin, win)).toBeNull();
    expect(parseChanged({ origin, source: win, data: { ...good, ok: false } }, origin, win)).toBeNull();
    expect(parseChanged({ origin, source: win, data: { type: "autre", ok: true } }, origin, win)).toBeNull();
    expect(parseChanged({ origin, source: win, data: null }, origin, win)).toBeNull();
    expect(parseChanged({ origin, source: win, data: good }, null, win)).toBeNull();
    expect(parseChanged({ origin, source: win, data: good }, origin, null)).toBeNull();
  });
  it("app / tool absents : chaines vides", () => {
    expect(parseChanged({ origin, source: win, data: { type: AI_CHANGED_MESSAGE, ok: true } }, origin, win)).toEqual({ app: "", tool: "" });
  });
});

describe("parseFill", () => {
  const win = {};
  const origin = "https://ia.example.com";
  const good = { type: AI_FILL_MESSAGE, target: "mail-compose-body", text: "Bonjour", mode: "append" };
  it("accepte origine ET fenetre de l'iframe", () => {
    expect(parseFill({ origin, source: win, data: good }, origin, win)).toEqual({ target: "mail-compose-body", text: "Bonjour", mode: "append" });
  });
  it("mode absent : replace ; texte borne a 20000", () => {
    const r = parseFill({ origin, source: win, data: { ...good, mode: undefined, text: "z".repeat(MAX_FILL_TEXT + 5) } }, origin, win);
    expect(r?.mode).toBe("replace");
    expect(r?.text).toHaveLength(MAX_FILL_TEXT);
  });
  it("refuse autre origine, autre fenetre, mauvais type, forme invalide, mode inconnu", () => {
    expect(parseFill({ origin: "https://evil.example", source: win, data: good }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: {}, data: good }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: { ...good, type: "volcanium-ia:changed" } }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: { ...good, target: "" } }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: { ...good, target: 3 } }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: { ...good, text: 3 } }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: { ...good, mode: "send" } }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: null }, origin, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: good }, null, win)).toBeNull();
    expect(parseFill({ origin, source: win, data: good }, origin, null)).toBeNull();
  });
});

describe("buildContextMessage", () => {
  it("ctx + fields (toujours present)", () => {
    expect(buildContextMessage(ctx, [{ id: "a", label: "A", text: "t" }])).toEqual({ type: AI_CONTEXT_MESSAGE, ctx, fields: [{ id: "a", label: "A", text: "t" }] });
    expect(buildContextMessage(null, []).fields).toEqual([]);
  });
});
