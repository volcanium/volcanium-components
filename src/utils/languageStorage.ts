// Memorisation de la langue (« fr » | « en » | « es ») : comme le theme, un COOKIE sur le domaine parent (`.volcanium.eu`) pour que le choix
// fait dans une app s'applique a toutes les autres, puis le localStorage. A defaut de choix, la langue du navigateur est detectee.
import { themeCookieDomain } from "./themeStorage";

/** Langues dont la librairie fournit les textes. */
export const SUPPORTED_LANGUAGES = ["fr", "en", "es"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/** Langue quand ni choix ni navigateur ne donnent rien d'exploitable. */
export const DEFAULT_LANGUAGE: SupportedLanguage = "fr";
/** Nom du cookie partage (et cle du localStorage). */
export const LANGUAGE_COOKIE = "volcanium-lang";
/** Nom de chaque langue dans sa propre langue (pour le selecteur). */
export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = { fr: "Français", en: "English", es: "Español" };

const ONE_YEAR = 60 * 60 * 24 * 365;

/** « fr-CA », « EN_us », « es » -> « fr », « en », « es » ; `undefined` si la langue n'est pas prise en charge. */
export function normalizeLanguage(value: unknown): SupportedLanguage | undefined {
  if (typeof value !== "string") return undefined;
  const code = value.trim().toLowerCase().split(/[-_]/)[0];
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code) ? (code as SupportedLanguage) : undefined;
}

/** Premiere langue prise en charge parmi les preferences du navigateur (dans l'ordre), ou `undefined`. */
export function pickSupportedLanguage(preferred: readonly string[] | undefined | null): SupportedLanguage | undefined {
  for (const candidate of preferred ?? []) {
    const lang = normalizeLanguage(candidate);
    if (lang) return lang;
  }
  return undefined;
}

/** Langue du navigateur (`navigator.languages`, puis `navigator.language`), ou `undefined`. */
export function detectBrowserLanguage(): SupportedLanguage | undefined {
  if (typeof navigator === "undefined") return undefined;
  const list = navigator.languages?.length ? navigator.languages : [navigator.language];
  return pickSupportedLanguage(list);
}

/** Valeur du cookie dans une chaine `document.cookie`, ou `undefined`. */
export function parseLanguageCookie(cookieString: string, name = LANGUAGE_COOKIE): SupportedLanguage | undefined {
  for (const part of cookieString.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) {
      let v = rest.join("=");
      try { v = decodeURIComponent(v); } catch { /* valeur mal encodee : on la laisse telle quelle */ }
      return normalizeLanguage(v);
    }
  }
  return undefined;
}

/** Texte a ecrire dans `document.cookie` pour memoriser la langue (tous les sous-domaines, un an, `Secure` en https). */
export function serializeLanguageCookie(lang: SupportedLanguage, location: { hostname: string; protocol: string }, name = LANGUAGE_COOKIE, domain?: string | false): string {
  const d = domain === false ? undefined : domain ?? themeCookieDomain(location.hostname);
  return `${name}=${lang}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${d ? `; Domain=${d}` : ""}${location.protocol === "https:" ? "; Secure" : ""}`;
}

/** Langue choisie par la personne : le cookie partage d'abord, puis le localStorage. `undefined` si elle n'a rien choisi. */
export function readSharedLanguage(): SupportedLanguage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const fromCookie = parseLanguageCookie(document.cookie);
    if (fromCookie) return fromCookie;
  } catch { /* cookies indisponibles */ }
  try {
    return normalizeLanguage(window.localStorage.getItem(LANGUAGE_COOKIE));
  } catch { /* stockage indisponible (navigation privee...) */ }
  return undefined;
}

/** Memorise la langue dans le cookie partage ET le localStorage ; l'un ou l'autre peut echouer sans consequence. */
export function writeSharedLanguage(lang: SupportedLanguage, domain?: string | false): void {
  if (typeof window === "undefined") return;
  try { document.cookie = serializeLanguageCookie(lang, window.location, LANGUAGE_COOKIE, domain); } catch { /* cookies refuses */ }
  try { window.localStorage.setItem(LANGUAGE_COOKIE, lang); } catch { /* stockage indisponible */ }
}

/** Langue de depart : choix memorise, sinon navigateur, sinon francais. */
export function resolveInitialLanguage(): SupportedLanguage {
  return readSharedLanguage() ?? detectBrowserLanguage() ?? DEFAULT_LANGUAGE;
}
