import { describe, expect, it } from "vitest";
import { buildPrefill, MAX_PREFILL_LENGTH, prefillDelays } from "./aiFrame";
import { isAiAssistantMounted, listenAiOpen, openAiAssistant, type OpenAiAssistantOptions } from "./aiOpen";

describe("openAiAssistant", () => {
  it("sans dock monte : false, aucune erreur", () => {
    const t = new EventTarget();
    expect(isAiAssistantMounted()).toBe(false);
    expect(openAiAssistant({ prompt: "x" }, t)).toBe(false);
    expect(openAiAssistant({}, null)).toBe(false);
  });
  it("avec un dock : true et options transmises", () => {
    const t = new EventTarget();
    const got: OpenAiAssistantOptions[] = [];
    const off = listenAiOpen((o) => got.push(o), t);
    expect(isAiAssistantMounted()).toBe(true);
    const ctx = { app: "mail", kind: "draft", id: "d1", title: "Brouillon" };
    expect(openAiAssistant({ prompt: "Avis ?", send: true, newChat: true, context: ctx }, t)).toBe(true);
    expect(got).toEqual([{ prompt: "Avis ?", send: true, newChat: true, context: ctx }]);
    off(); off();
    expect(isAiAssistantMounted()).toBe(false);
    expect(openAiAssistant({}, t)).toBe(false);
    expect(got).toHaveLength(1);
  });
  it("un dock desinscrit ne repond plus meme si un autre reste", () => {
    const a = new EventTarget(), b = new EventTarget();
    const offA = listenAiOpen(() => undefined, a);
    const offB = listenAiOpen(() => undefined, b);
    offA();
    expect(openAiAssistant({}, a)).toBe(false);
    expect(openAiAssistant({}, b)).toBe(true);
    offB();
  });
});

describe("prefill", () => {
  it("message : champs facultatifs seulement s'ils sont vrais, texte borne", () => {
    expect(buildPrefill({ text: "a" })).toEqual({ type: "volcanium-ia:prefill", text: "a" });
    expect(buildPrefill({ text: "a", send: true, newChat: true })).toEqual({ type: "volcanium-ia:prefill", text: "a", send: true, newChat: true });
    expect(buildPrefill({ text: "x".repeat(MAX_PREFILL_LENGTH + 5) }).text).toHaveLength(MAX_PREFILL_LENGTH);
  });
  it("delais : immediat si l'iframe est prete, un seul envoi si `send`", () => {
    expect(prefillDelays(false, true)).toEqual([0]);
    expect(prefillDelays(true, true)).toHaveLength(1);
    expect(prefillDelays(true, false).length).toBeGreaterThan(1);
  });
});
