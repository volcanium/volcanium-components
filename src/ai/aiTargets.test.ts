import { afterEach, describe, expect, it, vi } from "vitest";
import { applyFill, clearAiTargets, fieldsKey, getAiTarget, listAiTargets, MAX_FIELD_TEXT, MAX_FIELDS, MAX_FILL_TEXT, registerAiTarget, snapshotFields, subscribeAiTargets, type AiTarget } from "./aiTargets";

const mk = (id: string, text = "", extra: Partial<AiTarget> = {}): AiTarget => ({ id, label: id, getText: () => text, setText: vi.fn(), ...extra });
afterEach(() => clearAiTargets());

describe("registre", () => {
  it("enregistre et desenregistre", () => {
    const off = registerAiTarget(mk("a"));
    expect(listAiTargets().map((t) => t.id)).toEqual(["a"]);
    off();
    expect(listAiTargets()).toEqual([]);
  });
  it("meme id : le dernier gagne, l'ancien desenregistrement ne retire pas le nouveau", () => {
    const offOld = registerAiTarget(mk("a", "vieux"));
    registerAiTarget(mk("a", "neuf"));
    offOld();
    expect(getAiTarget("a")?.getText()).toBe("neuf");
  });
  it("ignore un champ mot de passe ou sans id", () => {
    registerAiTarget(mk("pw", "x", { type: "password" }));
    registerAiTarget(mk("login-password", "x"));
    registerAiTarget(mk("", "x"));
    expect(listAiTargets()).toEqual([]);
    registerAiTarget(mk("compass-note", "x"));
    expect(listAiTargets()).toHaveLength(1);
  });
  it("previent les abonnes", () => {
    const cb = vi.fn();
    const un = subscribeAiTargets(cb);
    const off = registerAiTarget(mk("a"));
    off();
    un();
    registerAiTarget(mk("b"));
    expect(cb).toHaveBeenCalledTimes(2);
  });
});

describe("snapshotFields", () => {
  it("tronque a 4000 caracteres", () => {
    const f = snapshotFields([mk("a", "x".repeat(MAX_FIELD_TEXT + 500))]);
    expect(f[0].text).toHaveLength(MAX_FIELD_TEXT);
  });
  it("3 champs au plus, dans l'ordre", () => {
    const f = snapshotFields(["a", "b", "c", "d", "e"].map((i) => mk(i, i)));
    expect(f.map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(f).toHaveLength(MAX_FIELDS);
  });
  it("ecarte un champ secret ou dont getText echoue, sans le compter", () => {
    const boom = mk("boom", "", { getText: () => { throw new Error("x"); } });
    const f = snapshotFields([mk("p", "secret", { type: "password" }), boom, mk("ok", "salut")]);
    expect(f).toEqual([{ id: "ok", label: "ok", text: "salut" }]);
  });
  it("texte non chaine : vide ; cle stable", () => {
    const t = mk("a", "", { getText: () => 42 as unknown as string });
    expect(snapshotFields([t])[0].text).toBe("");
    expect(fieldsKey(snapshotFields([mk("a", "1")]))).toBe(fieldsKey(snapshotFields([mk("a", "1")])));
    expect(fieldsKey(snapshotFields([mk("a", "1")]))).not.toBe(fieldsKey(snapshotFields([mk("a", "2")])));
  });
});

describe("applyFill", () => {
  it("appelle setText du champ, borne le texte, emet l'evenement", () => {
    const t = mk("a");
    registerAiTarget(t);
    const emit = vi.fn();
    expect(applyFill({ target: "a", text: "y".repeat(MAX_FILL_TEXT + 10), mode: "append" }, emit)).toBe(true);
    expect(t.setText).toHaveBeenCalledWith("y".repeat(MAX_FILL_TEXT), "append");
    expect(emit).toHaveBeenCalledWith("a");
  });
  it("id inconnu : ignore, aucun evenement", () => {
    const emit = vi.fn();
    expect(applyFill({ target: "nope", text: "x", mode: "replace" }, emit)).toBe(false);
    expect(emit).not.toHaveBeenCalled();
  });
  it("setText qui leve : false, aucun evenement", () => {
    registerAiTarget(mk("a", "", { setText: () => { throw new Error("x"); } }));
    const emit = vi.fn();
    expect(applyFill({ target: "a", text: "x", mode: "replace" }, emit)).toBe(false);
    expect(emit).not.toHaveBeenCalled();
  });
});
