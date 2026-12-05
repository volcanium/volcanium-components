import { createContext, useContext, type ReactNode } from "react";

/**
 * Volcanium IA : l'IA est INVISIBLE quand elle n'est pas active (interne/ia/docs/01-conception.md §9). Aucun bouton grise,
 * aucune entree de menu, aucun raccourci : comme si la fonction n'existait pas.
 *
 * Active = l'app `ia` figure dans le claim `org_apps` de la personne. Compte filtre deja ce claim par licence ET par personne
 * (acces restreint de l'app dans Entreprise) : c'est donc la seule source a lire. Chaque app passe ce qu'elle a recu de Compte.
 */
export const AI_APP_KEY = "ia";

export interface AiState {
  /** L'IA est utilisable par cette personne. */
  enabled: boolean;
  /** Adresse du panel de Volcanium IA (pour le lanceur et les liens « Ouvrir dans l'IA »). */
  appUrl?: string;
  /** Adresse de l'API de Compte : sert a lire la preference personnelle de l'assistant flottant (`useAiAssistantPreference`). */
  compteUrl?: string;
}

const AiContext = createContext<AiState>({ enabled: false });

export interface AiProviderProps {
  /** Claim `org_apps` de la session (absent ou inconnu = IA inactive). */
  orgApps: readonly string[] | null | undefined;
  appUrl?: string;
  /** Adresse de l'API de Volcanium Compte (facultatif ; a defaut, celle du `PresenceProvider`). */
  compteUrl?: string;
  children: ReactNode;
}

/** Calcule l'etat de l'IA a partir de `org_apps` : un claim absent ne donne JAMAIS l'IA. */
export const aiEnabled = (orgApps: readonly string[] | null | undefined): boolean => Array.isArray(orgApps) && orgApps.includes(AI_APP_KEY);

export function AiProvider({ orgApps, appUrl, compteUrl, children }: AiProviderProps) {
  return <AiContext.Provider value={{ enabled: aiEnabled(orgApps), ...(appUrl ? { appUrl } : {}), ...(compteUrl ? { compteUrl } : {}) }}>{children}</AiContext.Provider>;
}

/** Etat de l'IA pour la personne connectee. Hors d'un `AiProvider` : inactive. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAi(): AiState {
  return useContext(AiContext);
}

/** N'affiche ses enfants que si l'IA est active ; sinon RIEN (pas de place reservee, pas de version grisee). */
export function AiOnly({ children }: { children: ReactNode }) {
  return useAi().enabled ? <>{children}</> : null;
}
