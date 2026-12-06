import type { AiPageContext } from "./pageContext";

/**
 * Ouverture du chatbot par programme, sans dependance de rendu : `openAiAssistant` emet un evenement navigateur, `AiDock` l'ecoute.
 * Sans dock actif (IA inactive, preference desactivee, rien de monte) l'appel est sans effet et retourne `false`.
 */
export const AI_OPEN_EVENT = "volcanium-ia:open-request";

export interface OpenAiAssistantOptions {
  /** Texte place dans le champ de saisie du chatbot. */
  prompt?: string;
  /** Envoyer tout de suite le `prompt` (defaut : non, la personne le relit et le complete). */
  send?: boolean;
  /** Commencer une nouvelle conversation. */
  newChat?: boolean;
  /** Element regarde (ex. brouillon en cours) : prime sur le contexte de la page tant que le panneau reste lie a cette demande. */
  context?: AiPageContext;
}

export interface AiOpenDetail {
  options: OpenAiAssistantOptions;
  /** Passe a `true` par le dock qui prend la demande en charge. */
  handled: boolean;
}

let mounted = 0;
const defaultTarget = (): EventTarget | null => (typeof window !== "undefined" ? window : null);

/** Un dock actif est a l'ecoute (les fonctions qui en dependent restent invisibles sinon). */
export function isAiAssistantMounted(): boolean {
  return mounted > 0;
}

/** Appele par `AiDock` : ecoute les demandes d'ouverture. Retourne la fonction de desinscription. */
export function listenAiOpen(handler: (options: OpenAiAssistantOptions) => void, target: EventTarget | null = defaultTarget()): () => void {
  if (!target) return () => undefined;
  const fn = (e: Event) => {
    const d = (e as CustomEvent<AiOpenDetail>).detail;
    if (!d || typeof d !== "object" || !d.options) return;
    d.handled = true;
    handler(d.options);
  };
  target.addEventListener(AI_OPEN_EVENT, fn);
  mounted += 1;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    mounted -= 1;
    target.removeEventListener(AI_OPEN_EVENT, fn);
  };
}

/**
 * Ouvre le chatbot (et, si fourni, y pre-remplit `prompt`). Retourne `true` si un `AiDock` actif a pris la demande, `false` sinon
 * (jamais d'erreur : IA inactive, preference desactivee, rendu cote serveur).
 */
export function openAiAssistant(opts: OpenAiAssistantOptions = {}, target: EventTarget | null = defaultTarget()): boolean {
  if (!target || mounted === 0) return false;
  try {
    const detail: AiOpenDetail = { options: { ...opts }, handled: false };
    target.dispatchEvent(new CustomEvent<AiOpenDetail>(AI_OPEN_EVENT, { detail }));
    return detail.handled;
  } catch {
    return false;
  }
}
