/** Mise en page du chatbot flottant : regles pures (decalage, couches, viewport visuel, verrou de defilement), testees seules. */

/**
 * Echelle des couches de la lib (z-index) :
 *   50 Modal / ConfirmModal / PromptModal / menus ; 100-110 cartes de notification et cloche (hors critiques) ;
 *   999 popovers portes (DatePicker, TimePicker, OptionsMenu, Table) ; 1000 FilePreviewModal / FullPageLoader ;
 *   1100 AiDock (bouton ET panneau : au-dessus de toutes les modales) ; 1200 notifications et toasts (au-dessus du dock).
 */
export const AI_DOCK_Z = 1100;
export const NOTIFICATION_Z = 1200;

/** Telephone (largeur < 640 px) OU paysage bas tactile (telephone a l'horizontale) : panneau plein ecran. */
export const COMPACT_QUERY = "(max-width: 639px), (max-height: 500px) and (pointer: coarse)";

export interface AiDockOffset {
  /** Distance du bord bas, ex. `"4.5rem"` pour passer au-dessus d'une barre d'onglets. La zone sure (encoche, barre d'accueil) reste un plancher. @default 1rem */
  bottom?: string;
  /** Distance du bord droit. @default 1rem */
  right?: string;
}

/** Longueur CSS simple : nombre + unite, 0, ou `calc()` / `var()` / `env()` / `max()` / `min()` / `clamp()` composes de ces caracteres. Rien qui puisse sortir de la declaration. */
const SAFE_LENGTH = /^[a-z0-9\s.,%()+\-*/]+$/i;
export function sanitizeLength(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s || s.length > 80 || !SAFE_LENGTH.test(s)) return null;
  let depth = 0;
  for (const c of s) { if (c === "(") depth++; else if (c === ")" && --depth < 0) return null; }
  return depth === 0 ? s : null;
}

/** Variables CSS a poser sur le conteneur du dock pour le decalage fourni (valeurs invalides ignorees). */
export function offsetVars(offset: AiDockOffset | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  const b = sanitizeLength(offset?.bottom);
  const r = sanitizeLength(offset?.right);
  if (b) out["--vc-ai-dock-bottom"] = b;
  if (r) out["--vc-ai-dock-right"] = r;
  return out;
}

export interface ViewportBox {
  /** Hauteur visible (au-dessus du clavier virtuel), en px. */
  height: number;
  /** Decalage du haut du viewport visuel par rapport au viewport de mise en page, en px. */
  top: number;
  /** Un clavier virtuel est tres probablement affiche. */
  keyboard: boolean;
}

/** Boite du viewport visuel a partir de `window.visualViewport` (ou `null` : repli `innerHeight`). */
export function viewportBox(vv: { height: number; offsetTop: number } | null | undefined, innerHeight: number): ViewportBox {
  if (!vv || !(vv.height > 0)) return { height: innerHeight, top: 0, keyboard: false };
  const height = Math.round(vv.height);
  const top = Math.max(0, Math.round(vv.offsetTop));
  return { height, top, keyboard: innerHeight - height > 120 };
}

/** Valeur de `body.style.overflow` a remettre quand le dock rend le defilement : jamais `hidden` s'il ne l'a pas pose, et `hidden` si une modale est encore ouverte. */
export function overflowAfterUnlock(previous: string, modalStillOpen: boolean): string {
  if (modalStillOpen) return "hidden";
  return previous === "hidden" ? "" : previous;
}
