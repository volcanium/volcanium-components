import { describe, expect, it } from "vitest";
import { edgeTarget } from "./aiAllow";
import { AI_DOCK_Z, NOTIFICATION_Z, offsetVars, overflowAfterUnlock, sanitizeLength, viewportBox } from "./aiLayout";

describe("offset", () => {
  it("pose les variables CSS valides", () => {
    expect(offsetVars({ bottom: "4.5rem", right: "calc(1rem + 8px)" })).toEqual({ "--vc-ai-dock-bottom": "4.5rem", "--vc-ai-dock-right": "calc(1rem + 8px)" });
    expect(offsetVars({ bottom: "var(--tabbar-h, 56px)" })).toEqual({ "--vc-ai-dock-bottom": "var(--tabbar-h, 56px)" });
  });
  it("sans offset : aucune variable (defaut CSS 1rem)", () => {
    expect(offsetVars(undefined)).toEqual({});
    expect(offsetVars({})).toEqual({});
  });
  it("refuse ce qui sortirait de la declaration", () => {
    for (const bad of ["1rem; top: 0", "url(x)}", "1rem}", "((1rem)", "1rem)", "", "   ", "a".repeat(81), "red<script>"]) expect(sanitizeLength(bad)).toBeNull();
    expect(sanitizeLength(12 as unknown)).toBeNull();
    expect(offsetVars({ bottom: "1rem; top:0", right: "2rem" })).toEqual({ "--vc-ai-dock-right": "2rem" });
  });
});

describe("couches", () => {
  it("dock au-dessus des modales et de l'apercu (1000), sous les notifications", () => {
    expect(AI_DOCK_Z).toBeGreaterThan(1000);
    expect(NOTIFICATION_Z).toBeGreaterThan(AI_DOCK_Z);
  });
});

describe("viewportBox", () => {
  it("clavier virtuel : hauteur reduite, drapeau keyboard", () => {
    expect(viewportBox({ height: 420.4, offsetTop: 0 }, 800)).toEqual({ height: 420, top: 0, keyboard: true });
  });
  it("barre d'adresse seule : pas de clavier", () => {
    expect(viewportBox({ height: 760, offsetTop: 0 }, 800).keyboard).toBe(false);
  });
  it("decalage iOS borne a >= 0 ; repli sans visualViewport", () => {
    expect(viewportBox({ height: 500, offsetTop: -3 }, 800).top).toBe(0);
    expect(viewportBox({ height: 500, offsetTop: 40.6 }, 800).top).toBe(41);
    expect(viewportBox(null, 700)).toEqual({ height: 700, top: 0, keyboard: false });
    expect(viewportBox({ height: 0, offsetTop: 0 }, 700).height).toBe(700);
  });
});

describe("verrou de defilement", () => {
  it("restitue sans jamais laisser `hidden` pose par une autre couche", () => {
    expect(overflowAfterUnlock("", false)).toBe("");
    expect(overflowAfterUnlock("hidden", false)).toBe("");
    expect(overflowAfterUnlock("auto", false)).toBe("auto");
    expect(overflowAfterUnlock("", true)).toBe("hidden");
  });
});

describe("edgeTarget (focus modale <-> dock)", () => {
  const own = ["m1", "m2", "m3"], dock = ["d1", "d2"];
  it("Tab au dernier de la modale -> premier du dock ; Maj+Tab au premier -> dernier du dock", () => {
    expect(edgeTarget(own, dock, "m3", false)).toBe("d1");
    expect(edgeTarget(own, dock, "m1", true)).toBe("d2");
  });
  it("depuis le dock : retour a la modale", () => {
    expect(edgeTarget(dock, own, "d2", false)).toBe("m1");
    expect(edgeTarget(dock, own, "d1", true)).toBe("m3");
  });
  it("hors bords : le navigateur gere ; sans dock : piege classique", () => {
    expect(edgeTarget(own, dock, "m2", false)).toBeNull();
    expect(edgeTarget(own, [], "m3", false)).toBe("m1");
    expect(edgeTarget(own, [], "m1", true)).toBe("m3");
    expect(edgeTarget([], dock, null, false)).toBeNull();
  });
});
