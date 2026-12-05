import { IconSparkles } from "@tabler/icons-react";
import IconButton from "../components/ui/IconButton";
import { useAi } from "./AiProvider";
import { hubUrl } from "./aiFrame";
import { useCurrentAiContext } from "./pageContext";

export interface AiLauncherProps {
  /** Libelle accessible (traduit par l'app), ex. « Demander à l'IA ». */
  label: string;
  className?: string;
}

/**
 * Bouton « Demander a l'IA » : ouvre Volcanium IA dans son propre onglet (reutilise s'il est deja ouvert), avec ce que la page
 * affiche (`useAiPageContext`). INVISIBLE si l'IA n'est pas active ou sans adresse : aucun bouton grise.
 *
 * Depuis la 3.34.0, le mode STANDARD de l'IA dans les apps est le chatbot flottant `AiDock` (monte une fois dans la mise en page).
 * `AiLauncher` reste pour un usage ponctuel dans une page precise ; il ne respecte pas la preference personnelle de l'assistant flottant.
 */
export function AiLauncher({ label, className }: AiLauncherProps) {
  const { enabled, appUrl } = useAi();
  const ctx = useCurrentAiContext();
  if (!enabled || !appUrl) return null;
  const open = () => window.open(hubUrl(appUrl, ctx), "volcanium-ia");
  return (
    <IconButton label={label} onClick={open} {...(className ? { className } : {})}>
      <IconSparkles size={18} aria-hidden />
    </IconButton>
  );
}
