/**
 * Passage du focus clavier entre une modale (piege de focus, `aria-modal`) et le chatbot flottant, qui reste au-dessus d'elle.
 * Tout element du dock porte `data-vc-ai-allow` ; le piege de focus de `Modal` / `FilePreviewModal` l'inclut dans son cycle de Tab,
 * et le dock renvoie le focus a la modale quand Tab sort de ses bords. Les fonctions de decision sont pures (testees seules).
 */

/** Attribut des zones atteignables au clavier meme au-dessus d'une modale (le dock). */
export const AI_ALLOW_ATTR = "data-vc-ai-allow";

export const FOCUSABLE_SELECTOR = 'button, [href], input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])';

const visible = (el: HTMLElement) => !el.hasAttribute("disabled") && el.getClientRects().length > 0;

/** Element (ou ancetre) marque `data-vc-ai-allow` : un evenement clavier qui en vient ne doit pas agir sur la modale (Echap, Entree). */
export function isFromAiAllow(target: EventTarget | null): boolean {
  return !!target && typeof (target as Element).closest === "function" && !!(target as Element).closest(`[${AI_ALLOW_ATTR}]`);
}

/** Elements focalisables et visibles du dock (vide si le dock n'est pas monte). */
export function aiAllowFocusables(doc: Document = document): HTMLElement[] {
  const out: HTMLElement[] = [];
  doc.querySelectorAll<HTMLElement>(`[${AI_ALLOW_ATTR}]`).forEach((zone) => {
    if (zone.matches(FOCUSABLE_SELECTOR)) out.push(zone);
    zone.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR).forEach((el) => out.push(el));
  });
  return out.filter(visible);
}

/** Modale la plus haute (la derniere dans le DOM) hors dock. */
export function topModal(doc: Document = document): HTMLElement | null {
  const all = doc.querySelectorAll<HTMLElement>(`[aria-modal="true"]:not([${AI_ALLOW_ATTR}]):not([${AI_ALLOW_ATTR}] *)`);
  return all.length ? all[all.length - 1] : null;
}

/**
 * Cible du focus quand Tab (ou Maj+Tab) depart d'un bord de la liste `own`, en tenant compte de la liste `other` du camp voisin.
 * `null` : `active` n'est pas au bord, le navigateur gere. Sans voisin : on reboucle dans `own` (piege classique).
 */
export function edgeTarget<T>(own: T[], other: T[], active: T | null, shift: boolean): T | null {
  if (own.length === 0) return null;
  const first = own[0];
  const last = own[own.length - 1];
  if (!shift && active === last) return other.length ? other[0] : first;
  if (shift && active === first) return other.length ? other[other.length - 1] : last;
  return null;
}

/** Cote dock : Tab sort du dock vers la modale ouverte. A brancher sur `onKeyDown` du conteneur `data-vc-ai-allow`. */
export function dockTabKeyDown(e: { key: string; shiftKey: boolean; preventDefault: () => void }, doc: Document = document): void {
  if (e.key !== "Tab") return;
  const modal = topModal(doc);
  if (!modal) return;
  const own = aiAllowFocusables(doc);
  const modalFocusables = Array.from(modal.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(visible);
  const active = doc.activeElement as HTMLElement | null;
  // Le focus est dans l'iframe : le parent ne voit pas la touche, mais `activeElement` vaut l'iframe elle-meme.
  const to = edgeTarget(own, modalFocusables, active, e.shiftKey);
  if (to && modalFocusables.length) { e.preventDefault(); to.focus(); }
}
