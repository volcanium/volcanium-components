import { Squircle } from "@squircle-js/react";
import { IconLanguage } from "@tabler/icons-react";
import { useVolcaniumConfig } from "../config/VolcaniumProvider";
import { useLanguage } from "../../utils/useLanguage";
import { LANGUAGE_LABELS, SUPPORTED_LANGUAGES, normalizeLanguage, type SupportedLanguage } from "../../utils/languageStorage";

export interface LanguageSwitcherProps {
  className?: string;
  /** Languages offered (default: fr, en, es). */
  languages?: readonly SupportedLanguage[];
  /**
   * Called with the chosen language, after the provider is updated. Apps that pass `config.lang` to `VolcaniumProvider` (or that own
   * their translations) use it to switch their own texts.
   */
  onChange?: (language: SupportedLanguage) => void;
}

/**
 * Language picker, the counterpart of `ThemeToggle`: a native select (keyboard, screen readers and phones for free) that sets the
 * `VolcaniumProvider` language. The choice is remembered under `volcanium-lang` and shared by every Volcanium app.
 */
export default function LanguageSwitcher({ className, languages = SUPPORTED_LANGUAGES, onChange }: LanguageSwitcherProps) {
  const { t } = useLanguage();
  const { language, setLanguage } = useVolcaniumConfig();
  const current = normalizeLanguage(language) ?? languages[0];

  return (
    <Squircle cornerRadius={7} cornerSmoothing={1} asChild>
      <label
        className={`relative flex h-9 items-center gap-1.5 border border-vc-line bg-vc-container pl-2.5 pr-2 text-vc-secondary/70 transition-colors duration-200 hover:bg-vc-veil hover:text-vc-secondary focus-within:text-vc-secondary cursor-pointer ${className || ""}`}
      >
        <IconLanguage size={17} stroke={1.75} aria-hidden="true" />
        <select
          value={current}
          aria-label={t("switch_language")}
          onChange={(e) => {
            const next = normalizeLanguage(e.target.value);
            if (!next) return;
            setLanguage(next);
            onChange?.(next);
          }}
          className="cursor-pointer appearance-none bg-transparent pr-1 text-sm text-inherit outline-none"
        >
          {languages.map((code) => (
            <option key={code} value={code} lang={code} className="bg-vc-container text-vc-secondary">
              {LANGUAGE_LABELS[code]}
            </option>
          ))}
        </select>
      </label>
    </Squircle>
  );
}
