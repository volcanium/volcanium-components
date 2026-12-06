import { encodeAiContext, type AiPageContext } from "./pageContext";

/**
 * Protocole de l'iframe de Volcanium IA (interne/ia/docs/04-integration-apps.md) : adresses, origine et filtrage des messages.
 * Fonctions pures, sans React : partagees par `AiDock` et testees seules.
 */

export const AI_CONTEXT_MESSAGE = "volcanium-ia:context";
export const AI_CHANGED_MESSAGE = "volcanium-ia:changed";

const base = (appUrl: string) => appUrl.replace(/\/+$/, "");
const fragment = (ctx: AiPageContext | null) => (ctx ? `#ctx=${encodeAiContext(ctx)}` : "");

/** Adresse de l'iframe (mode integre). Le fragment ne part jamais vers un serveur ; sans contexte, pas de fragment. */
export const embedUrl = (appUrl: string, ctx: AiPageContext | null) => `${base(appUrl)}/?embed=1${fragment(ctx)}`;

/** Adresse du hub complet (lien « Ouvrir dans Volcanium IA », nouvel onglet). */
export const hubUrl = (appUrl: string, ctx: AiPageContext | null) => `${base(appUrl)}/${fragment(ctx)}`;

/** Origine du hub, ou `null` si l'adresse n'est pas une URL http(s) valide (alors le chatbot n'est pas propose). */
export function hubOrigin(appUrl: string | undefined): string | null {
  if (!appUrl) return null;
  try {
    const u = new URL(appUrl);
    return u.protocol === "https:" || u.protocol === "http:" ? u.origin : null;
  } catch {
    return null;
  }
}

export interface HubChanged {
  app: string;
  tool: string;
}

/**
 * Message `volcanium-ia:changed` d'un outil d'ecriture reussi, SI ET SEULEMENT SI il vient de l'origine du hub ET de la fenetre de NOTRE iframe.
 * Tout le reste (autre origine, autre fenetre, forme inattendue, `ok` absent) est ignore.
 */
export function parseChanged(
  event: { origin: string; source: unknown; data: unknown },
  origin: string | null,
  frameWindow: unknown,
): HubChanged | null {
  if (!origin || !frameWindow || event.origin !== origin || event.source !== frameWindow) return null;
  const d = event.data as { type?: unknown; app?: unknown; tool?: unknown; ok?: unknown } | null;
  if (!d || typeof d !== "object" || d.type !== AI_CHANGED_MESSAGE || d.ok !== true) return null;
  return { app: typeof d.app === "string" ? d.app : "", tool: typeof d.tool === "string" ? d.tool : "" };
}

export const AI_PREFILL_MESSAGE = "volcanium-ia:prefill";

/** Longueur maximale d'une consigne pre-remplie (garde-fou : le champ du hub n'a pas a recevoir un document entier). */
export const MAX_PREFILL_LENGTH = 8000;

export interface AiPrefill {
  text: string;
  send?: boolean;
  newChat?: boolean;
}

/** Message `volcanium-ia:prefill` envoye a l'iframe : remplit le champ de saisie (et envoie si `send`). */
export function buildPrefill(p: AiPrefill): { type: string; text: string; send?: boolean; newChat?: boolean } {
  return {
    type: AI_PREFILL_MESSAGE,
    text: p.text.slice(0, MAX_PREFILL_LENGTH),
    ...(p.send ? { send: true } : {}),
    ...(p.newChat ? { newChat: true } : {}),
  };
}

/**
 * Delais (ms) d'envoi du pre-remplissage apres confirmation de chargement de l'iframe. Le hub n'accuse pas reception : on laisse son
 * application monter apres `load` (iframe neuve), et on ne repete l'envoi que s'il est sans danger (champ remplace, jamais `send`).
 */
export function prefillDelays(freshFrame: boolean, send: boolean): number[] {
  if (!freshFrame) return [0];
  return send ? [500] : [350, 1200];
}
