import { IconSparkles } from "@tabler/icons-react";
import IconButton from "../components/ui/IconButton";
import { useAi } from "./AiProvider";
import { encodeAiContext, useCurrentAiContext } from "./pageContext";

export interface AiLauncherProps {
  /** Libelle accessible (traduit par l'app), ex. « Demander à l'IA ». */
  label: string;
  className?: string;
}

/**
 * Bouton « Demander a l'IA » : ouvre Volcanium IA dans son propre onglet (reutilise s'il est deja ouvert), avec ce que la page
 * affiche (`useAiPageContext`). INVISIBLE si l'IA n'est pas active ou sans adresse : aucun bouton grise.
 */
export function AiLauncher({ label, className }: AiLauncherProps) {
  const { enabled, appUrl } = useAi();
  const ctx = useCurrentAiContext();
  if (!enabled || !appUrl) return null;
  const open = () => {
    const base = appUrl.replace(/\/+$/, "");
    window.open(ctx ? `${base}/#ctx=${encodeAiContext(ctx)}` : base, "volcanium-ia");
  };
  return (
    <IconButton label={label} onClick={open} {...(className ? { className } : {})}>
      <IconSparkles size={18} aria-hidden />
    </IconButton>
  );
}
