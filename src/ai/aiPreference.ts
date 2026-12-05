import { useEffect, useState } from "react";
import { useCompteAccess } from "../presence/PresenceProvider";
import { useAi } from "./AiProvider";

/**
 * Preference personnelle « assistant IA flottant » (contrat fige, implemente par Volcanium Compte) :
 * `GET {compteUrl}/user/preferences/ai-assistant` avec les cookies -> `{ enabled: boolean }`.
 * `enabled:false` masque le chatbot ; toute erreur (reseau, 401, forme inattendue) vaut « active » (defaut).
 */

const STORAGE_KEY = "volcanium-ai-assistant";

export interface AiStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const trim = (u: string) => u.replace(/\/+$/, "");

/** Lit la preference aupres de Compte ; ne rejette jamais (erreur = `true`). */
export async function fetchAiAssistantPreference(compteUrl: string, fetchFn: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await fetchFn(`${trim(compteUrl)}/user/preferences/ai-assistant`, { credentials: "include", headers: { Accept: "application/json" } });
    if (!res.ok) return true;
    const body = (await res.json()) as { enabled?: unknown } | null;
    return !(body && typeof body === "object" && body.enabled === false);
  } catch {
    return true;
  }
}

/** Dernier etat connu (par onglet), ou `null` s'il n'y en a pas : evite le clignotement a la navigation. */
export function readCachedAiPreference(storage: AiStorage | undefined): boolean | null {
  try {
    const v = storage?.getItem(STORAGE_KEY);
    return v === "1" ? true : v === "0" ? false : null;
  } catch {
    return null;
  }
}

export function writeCachedAiPreference(storage: AiStorage | undefined, enabled: boolean): void {
  try {
    storage?.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    /* stockage indisponible : pas grave */
  }
}

const session = (): AiStorage | undefined => {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : undefined;
  } catch {
    return undefined;
  }
};

// Une seule requete en vol par adresse de Compte, meme si plusieurs composants lisent la preference.
const inflight = new Map<string, Promise<boolean>>();
function load(base: string): Promise<boolean> {
  let p = inflight.get(base);
  if (!p) {
    p = fetchAiAssistantPreference(base).then((v) => { writeCachedAiPreference(session(), v); return v; }).finally(() => { inflight.delete(base); });
    inflight.set(base, p);
  }
  return p;
}

export interface AiAssistantPreference {
  /** `true` par defaut (aucune adresse de Compte, erreur, pas encore de reponse). */
  enabled: boolean;
  /** `true` tant que la reponse de Compte n'est pas arrivee ET qu'aucun etat n'est memorise. */
  loading: boolean;
}

/**
 * Preference personnelle de l'assistant IA flottant. L'adresse de Compte vient de `AiProvider compteUrl`, a defaut de `PresenceProvider`.
 * Sans adresse : `{ enabled: true, loading: false }`.
 */
export function useAiAssistantPreference(): AiAssistantPreference {
  const { compteUrl } = useAi();
  const access = useCompteAccess();
  const base = compteUrl ? trim(compteUrl) : access?.base ? trim(access.base) : "";
  const [state, setState] = useState<{ base: string; enabled: boolean; loading: boolean }>(() => {
    const cached = base ? readCachedAiPreference(session()) : null;
    return { base, enabled: cached ?? true, loading: !!base && cached === null };
  });

  useEffect(() => {
    if (!base) { setState({ base, enabled: true, loading: false }); return undefined; }
    let alive = true;
    // Etat memorise : affiche tout de suite, la reponse de Compte le corrige ensuite.
    const cached = readCachedAiPreference(session());
    setState((s) => (s.base === base && !s.loading ? s : { base, enabled: cached ?? true, loading: cached === null }));
    void load(base).then((v) => { if (alive) setState({ base, enabled: v, loading: false }); });
    return () => { alive = false; };
  }, [base]);

  return { enabled: state.enabled, loading: state.loading };
}
