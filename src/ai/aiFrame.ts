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
