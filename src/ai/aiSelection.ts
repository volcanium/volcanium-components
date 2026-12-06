/** Logique pure de la bulle « Demander à l'IA » sur une selection de texte (testee seule). */

export const MIN_SELECTION = 3;
export const MAX_SELECTION = 4000;
/** Longueur maximale du texte cite dans la consigne (au-dela : tronque avec « … »). */
export const MAX_QUOTE = 2000;

/** Retire les espaces superflus : espaces multiples (dont insecables) en un, lignes rognees, pas plus d'une ligne vide. */
export function normalizeSelection(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t  ]+/g, " ")
    .split("\n").map((l) => l.trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Texte exploitable d'une selection, ou `null` si trop court (< 3) ou trop long (> 4000) apres nettoyage. */
export function extractSelection(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = normalizeSelection(raw);
  return t.length >= MIN_SELECTION && t.length <= MAX_SELECTION ? t : null;
}

/** Consigne a pre-remplir : le texte cite (tronque si besoin), puis deux retours pour que la personne ecrive sa demande. */
export function buildSelectionPrompt(text: string): string {
  const t = normalizeSelection(text);
  const quote = t.length > MAX_QUOTE ? `${t.slice(0, MAX_QUOTE).trimEnd()}…` : t;
  return `Sur ce texte :\n« ${quote} »\n\n`;
}

/** Forme minimale d'un element DOM (testable sans DOM). */
export interface ElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  readOnly?: boolean;
  closest?: (selector: string) => ElementLike | null;
  getAttribute?: (name: string) => string | null;
}

/** Attribut a poser sur une zone ou la bulle ne doit jamais apparaitre. */
export const IGNORE_ATTRIBUTE = "data-vc-ai-ignore";

const FIELD_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** Un champ de saisie modifiable (ou une zone contenteditable) : la bulle n'y apparait pas ; en lecture seule, oui. */
export function isEditableTarget(el: ElementLike | null | undefined): boolean {
  if (!el) return false;
  const tag = (el.tagName ?? "").toUpperCase();
  if (FIELD_TAGS.has(tag)) return !el.readOnly || tag === "SELECT";
  if (el.isContentEditable) return true;
  const ce = el.closest?.("[contenteditable]") ?? null;
  if (ce && ce.isContentEditable !== false) {
    const v = ce.getAttribute?.("contenteditable");
    return v !== "false";
  }
  return false;
}

/** La selection se trouve dans une zone exclue (chatbot, bulle elle-meme, `data-vc-ai-ignore`). */
export function isIgnoredZone(el: ElementLike | null | undefined): boolean {
  return !!el?.closest?.(`[${IGNORE_ATTRIBUTE}]`);
}

/** Decide si la bulle peut s'afficher pour une selection dont le noeud d'ancrage est `anchor` et le champ actif `active`. */
export function canAskOnTarget(anchor: ElementLike | null | undefined, active: ElementLike | null | undefined): boolean {
  if (!anchor) return false;
  if (isIgnoredZone(anchor) || isIgnoredZone(active)) return false;
  if (isEditableTarget(anchor)) return false;
  // Selection dans un champ : l'element actif est le champ (l'ancre est alors son conteneur).
  if (active && isEditableTarget(active)) return false;
  return true;
}

export interface Rect { top: number; bottom: number; left: number; right: number }
export interface Size { width: number; height: number }

export const BUBBLE_GAP = 8;
export const VIEWPORT_MARGIN = 8;

/**
 * Position (coordonnees fenetre, `position: fixed`) de la bulle : centree sur la selection, sous elle (clavier/souris) ou au-dessus (tactile,
 * pour laisser le menu natif), retournee de l'autre cote s'il n'y a pas la place, toujours dans l'ecran.
 */
export function placeBubble(sel: Rect, size: Size, viewport: Size, touch: boolean): { top: number; left: number; placement: "above" | "below" } {
  const aboveTop = sel.top - size.height - BUBBLE_GAP;
  const belowTop = sel.bottom + BUBBLE_GAP;
  const fitsAbove = aboveTop >= VIEWPORT_MARGIN;
  const fitsBelow = belowTop + size.height <= viewport.height - VIEWPORT_MARGIN;
  const preferAbove = touch;
  const placement: "above" | "below" = preferAbove ? (fitsAbove || !fitsBelow ? "above" : "below") : (fitsBelow || !fitsAbove ? "below" : "above");
  let top = placement === "above" ? aboveTop : belowTop;
  top = Math.min(Math.max(top, VIEWPORT_MARGIN), Math.max(VIEWPORT_MARGIN, viewport.height - size.height - VIEWPORT_MARGIN));
  let left = (sel.left + sel.right) / 2 - size.width / 2;
  left = Math.min(Math.max(left, VIEWPORT_MARGIN), Math.max(VIEWPORT_MARGIN, viewport.width - size.width - VIEWPORT_MARGIN));
  return { top, left, placement };
}

/** La selection a bouge de plus de `threshold` px (defilement fort) ou est sortie de l'ecran : on masque la bulle. */
export function scrolledTooFar(initialTop: number, current: Rect, viewportHeight: number, threshold = 80): boolean {
  if (current.bottom < 0 || current.top > viewportHeight) return true;
  return Math.abs(current.top - initialTop) > threshold;
}
