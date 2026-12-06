import { describe, expect, it } from "vitest";
import { MAX_QUOTE, buildSelectionPrompt, canAskOnTarget, extractSelection, normalizeSelection, placeBubble, scrolledTooFar, type ElementLike } from "./aiSelection";

const el = (o: Partial<ElementLike> & { within?: Record<string, ElementLike> } = {}): ElementLike => ({
  tagName: o.tagName ?? "P",
  isContentEditable: o.isContentEditable ?? false,
  readOnly: o.readOnly,
  getAttribute: o.getAttribute,
  closest: (sel) => (o.within && o.within[sel]) || null,
});

describe("texte", () => {
  it("nettoie les espaces", () => {
    expect(normalizeSelection("  a \t  b  \r\n\r\n\r\n\r\n  c ")).toBe("a b\n\nc");
  });
  it("bornes 3..4000", () => {
    expect(extractSelection(null)).toBeNull();
    expect(extractSelection("  ab  ")).toBeNull();
    expect(extractSelection(" abc ")).toBe("abc");
    expect(extractSelection("x".repeat(4000))).toHaveLength(4000);
    expect(extractSelection("x".repeat(4001))).toBeNull();
  });
  it("consigne : citation entre guillemets francais, deux retours finaux", () => {
    expect(buildSelectionPrompt("  Bonjour   le monde ")).toBe("Sur ce texte :\n« Bonjour le monde »\n\n");
  });
  it("consigne : texte long tronque avec ellipse", () => {
    const p = buildSelectionPrompt("y".repeat(MAX_QUOTE + 500));
    expect(p).toContain("…");
    expect(p.length).toBeLessThan(MAX_QUOTE + 40);
  });
});

describe("cibles", () => {
  it("texte normal : oui", () => expect(canAskOnTarget(el(), el({ tagName: "BODY" }))).toBe(true));
  it("input / textarea modifiables : non ; lecture seule : oui", () => {
    expect(canAskOnTarget(el(), el({ tagName: "INPUT" }))).toBe(false);
    expect(canAskOnTarget(el({ tagName: "TEXTAREA" }), null)).toBe(false);
    expect(canAskOnTarget(el(), el({ tagName: "TEXTAREA", readOnly: true }))).toBe(true);
  });
  it("contenteditable : non", () => {
    expect(canAskOnTarget(el({ isContentEditable: true }), null)).toBe(false);
    const editor = el({ isContentEditable: true, getAttribute: () => "true" });
    expect(canAskOnTarget(el({ within: { "[contenteditable]": editor } }), null)).toBe(false);
    expect(canAskOnTarget(el(), el({ isContentEditable: true }))).toBe(false);
  });
  it("zone exclue (chatbot, bulle, data-vc-ai-ignore) : non", () => {
    expect(canAskOnTarget(el({ within: { "[data-vc-ai-ignore]": el() } }), null)).toBe(false);
  });
  it("sans noeud d'ancrage : non", () => expect(canAskOnTarget(null, null)).toBe(false));
});

describe("position", () => {
  const vp = { width: 800, height: 600 };
  const size = { width: 140, height: 40 };
  it("souris : sous la selection, centree", () => {
    const p = placeBubble({ top: 100, bottom: 120, left: 200, right: 300 }, size, vp, false);
    expect(p).toEqual({ top: 128, left: 180, placement: "below" });
  });
  it("souris : retournee au-dessus faute de place en bas", () => {
    const p = placeBubble({ top: 540, bottom: 570, left: 200, right: 300 }, size, vp, false);
    expect(p.placement).toBe("above");
    expect(p.top).toBe(540 - 40 - 8);
  });
  it("tactile : au-dessus, sinon dessous", () => {
    expect(placeBubble({ top: 200, bottom: 220, left: 200, right: 300 }, size, vp, true).placement).toBe("above");
    expect(placeBubble({ top: 10, bottom: 30, left: 200, right: 300 }, size, vp, true).placement).toBe("below");
  });
  it("jamais hors ecran", () => {
    const a = placeBubble({ top: 100, bottom: 120, left: -50, right: -10 }, size, vp, false);
    expect(a.left).toBe(8);
    const b = placeBubble({ top: 100, bottom: 120, left: 790, right: 900 }, size, vp, false);
    expect(b.left).toBe(800 - 140 - 8);
    const c = placeBubble({ top: 0, bottom: 590, left: 0, right: 100 }, size, vp, false);
    expect(c.top).toBeGreaterThanOrEqual(8);
    expect(c.top + 40).toBeLessThanOrEqual(592);
  });
});

describe("defilement", () => {
  it("masque au defilement marque ou hors ecran", () => {
    const r = (top: number) => ({ top, bottom: top + 20, left: 0, right: 10 });
    expect(scrolledTooFar(100, r(110), 600)).toBe(false);
    expect(scrolledTooFar(100, r(10), 600)).toBe(true);
    expect(scrolledTooFar(100, r(-30), 600)).toBe(true);
    expect(scrolledTooFar(100, r(700), 600)).toBe(true);
  });
});
