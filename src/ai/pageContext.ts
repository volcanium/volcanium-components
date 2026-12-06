import { useEffect, useSyncExternalStore } from "react";

/** Ce que la personne regarde dans une app : transmis a l'IA comme indication (jamais comme consigne). */
export interface AiPageContext {
  /** Cle de l'app (`mail`, `drive`…). */
  app: string;
  /** Nature de l'element (`message`, `file`, `note`, `invoice`…). */
  kind: string;
  /** Identifiant de l'element dans l'app. */
  id: string;
  /** Titre lisible (objet du mail, nom du fichier…). Tronque a 200 caracteres. */
  title: string;
  /** Detail de l'ecran (liste ouverte, filtre, selection, redaction en cours…), 500 caracteres au plus ; transmis par message, jamais dans l'URL. */
  details?: string;
  /** Texte selectionne par la personne (2000 caracteres au plus) ; transmis par message, jamais dans l'URL. */
  selection?: string;
}

let current: AiPageContext | null = null;
const listeners = new Set<() => void>();
const publish = (next: AiPageContext | null) => {
  if (next === current) return;
  current = next;
  listeners.forEach((l) => l());
};

/** Encode le contexte pour le fragment `#ctx=` (base64url du JSON). Le fragment ne part jamais vers un serveur. */
export function encodeAiContext(ctx: AiPageContext): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ app: ctx.app, kind: ctx.kind, id: ctx.id, title: ctx.title.slice(0, 200) }));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Une page declare l'element qu'elle affiche ; passer `null` (ou quitter la page) l'efface.
 * Sans effet visible : le lanceur `AiLauncher` le transmet a l'IA au clic.
 */
export function useAiPageContext(ctx: AiPageContext | null): void {
  const app = ctx?.app, kind = ctx?.kind, id = ctx?.id, title = ctx?.title;
  const details = ctx?.details?.slice(0, 500), selection = ctx?.selection?.slice(0, 2000);
  useEffect(() => {
    if (app === undefined || kind === undefined || id === undefined || title === undefined) return undefined;
    const mine: AiPageContext = { app, kind, id, title, ...(details ? { details } : {}), ...(selection ? { selection } : {}) };
    publish(mine);
    return () => { if (current === mine) publish(null); };
  }, [app, kind, id, title, details, selection]);
}

/** Contexte declare par la page courante (lu par le lanceur). */
export function useCurrentAiContext(): AiPageContext | null {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => current, () => null);
}
