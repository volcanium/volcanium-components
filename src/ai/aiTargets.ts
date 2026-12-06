import { useEffect, useRef } from "react";

/**
 * Champs « inscriptibles par l'IA » : une app declare un champ (corps d'un mail, saisie d'une conversation) tant qu'il est monte.
 * `AiDock` en envoie un instantane borne au hub (`volcanium-ia:context`) et ecrit dedans sur `volcanium-ia:fill`.
 * Jamais d'envoi ni de soumission : seul `setText` de l'app est appele.
 */

export interface AiTarget {
  /** Identifiant stable, ex. `mail-compose-body`, `chat-input`. */
  id: string;
  /** Nom lisible du champ, montre a l'IA (« Corps du message »). */
  label: string;
  /** Texte actuel du champ. */
  getText: () => string;
  /** Ecrit dans le champ (l'app decide du focus, de la mise a jour de son etat). */
  setText: (text: string, mode: "replace" | "append") => void;
  /** Type du champ. `"password"` : jamais lu ni ecrit par l'IA (le champ n'est pas enregistre). */
  type?: string;
}

export interface AiField { id: string; label: string; text: string }

/** Texte d'un champ envoye a l'IA : tronque a 4000 caracteres. */
export const MAX_FIELD_TEXT = 4000;
/** Nombre maximal de champs dans un instantane. */
export const MAX_FIELDS = 3;
/** Texte maximal d'un remplissage (`volcanium-ia:fill`). */
export const MAX_FILL_TEXT = 20000;
/** Evenement navigateur emis apres un remplissage reussi (`detail: { target }`). */
export const AI_FILLED_EVENT = "volcanium-ia:filled";
/** Ré-envoi de l'instantane quand le texte change (anti-rebond). */
export const FIELDS_DEBOUNCE_MS = 800;

/** Identifiants qui designent un secret : refuses meme sans `type`. */
const SECRET_ID = /password|passwd|passcode|mot[-_ ]?de[-_ ]?passe|(^|[^a-z])(pwd|mdp|pass)([^a-z]|$)/i;
const isSecret = (t: Pick<AiTarget, "id" | "type">) => String(t.type ?? "").toLowerCase() === "password" || SECRET_ID.test(t.id);

const targets = new Map<string, AiTarget>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/**
 * Enregistre un champ ; retourne la fonction de desenregistrement. Un meme `id` enregistre deux fois : le dernier gagne,
 * et l'ancien desenregistrement ne retire pas le nouveau. Un champ mot de passe (ou sans id) est ignore (desenregistrement sans effet).
 */
export function registerAiTarget(target: AiTarget): () => void {
  if (!target || typeof target.id !== "string" || !target.id || isSecret(target)) return () => {};
  const mine = target;
  targets.set(mine.id, mine);
  notify();
  return () => {
    if (targets.get(mine.id) === mine) { targets.delete(mine.id); notify(); }
  };
}

export const getAiTarget = (id: string): AiTarget | undefined => targets.get(id);
export const listAiTargets = (): AiTarget[] => Array.from(targets.values());
/** Appele a chaque (des)enregistrement ; retourne la fonction de desabonnement. */
export function subscribeAiTargets(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}
/** Pour les tests. */
export const clearAiTargets = () => { targets.clear(); notify(); };

/** Instantane borne : 3 champs au plus (ordre d'enregistrement), texte tronque, champs secrets ou en erreur ecartes. */
export function snapshotFields(list: AiTarget[]): AiField[] {
  const out: AiField[] = [];
  for (const t of list) {
    if (out.length >= MAX_FIELDS) break;
    if (isSecret(t)) continue;
    let text: unknown;
    try { text = t.getText(); } catch { continue; }
    out.push({ id: t.id, label: String(t.label ?? "").slice(0, 200), text: typeof text === "string" ? text.slice(0, MAX_FIELD_TEXT) : "" });
  }
  return out;
}

/** Cle de comparaison d'un instantane (changement de texte, de champ ou de libelle). */
export const fieldsKey = (fields: AiField[]): string => JSON.stringify(fields);

export interface AiFill { target: string; text: string; mode: "replace" | "append" }

/**
 * Applique un remplissage au champ enregistre. Retourne `false` (sans effet) si l'id est inconnu ; `true` sinon,
 * et emet `volcanium-ia:filled`. N'envoie rien, ne soumet rien.
 */
export function applyFill(fill: AiFill, emit?: (target: string) => void, find: (id: string) => AiTarget | undefined = getAiTarget): boolean {
  const t = find(fill.target);
  if (!t || isSecret(t)) return false;
  try { t.setText(fill.text.slice(0, MAX_FILL_TEXT), fill.mode); } catch { return false; }
  (emit ?? defaultEmit)(fill.target);
  return true;
}

function defaultEmit(target: string) {
  if (typeof window !== "undefined" && typeof CustomEvent === "function") window.dispatchEvent(new CustomEvent(AI_FILLED_EVENT, { detail: { target } }));
}

/** Declare un champ inscriptible par l'IA tant que le composant est monte (les fonctions peuvent changer a chaque rendu : la derniere est utilisee). */
export function useAiTarget(target: AiTarget): void {
  const live = useRef(target);
  live.current = target;
  const { id, label, type } = target;
  useEffect(() => registerAiTarget({
    id, label, type,
    getText: () => live.current.getText(),
    setText: (text, mode) => live.current.setText(text, mode),
  }), [id, label, type]);
}
