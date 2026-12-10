import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { IconArrowBackUp, IconX } from "@tabler/icons-react";
import { useLanguage } from "../../utils/useLanguage";

// Barre « Annuler » apres une action rapide (element termine, supprime, deplace) : en bas, centree, une seule a la fois.
// Meme surface que les toasts (`bg-vc-container` + filet), donc juste dans les deux themes.

export interface UndoToastProps {
  /** Ce qui vient de se passer, ex. « 1 tâche déplacée : lundi 14 déc. ». */
  message: string;
  /** Annuler l'action. */
  onUndo: () => void;
  /** Fermer sans annuler (l'action est confirmée). */
  onClose: () => void;
  /** Libellé du bouton (défaut : « Annuler » traduit). */
  undoLabel?: string;
  /** Ctrl/Cmd+Z déclenche `onUndo` hors des champs de saisie (défaut : true). */
  shortcut?: boolean;
}

export default function UndoToast({ message, onUndo, onClose, undoLabel, shortcut = true }: UndoToastProps) {
  const { t } = useLanguage();
  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z") return;
      if ((e.target as HTMLElement | null)?.closest("input,textarea,select,[contenteditable=''],[contenteditable='true']")) return;
      e.preventDefault();
      onUndo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onUndo, shortcut]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.14 }}
      className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-xl border border-vc-line-strong bg-vc-container py-1.5 pl-4 pr-1.5 text-sm text-vc-text shadow-2xl font-vc-main"
    >
      <span className="min-w-0 truncate">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-vc-main hover:bg-vc-veil"
      >
        <IconArrowBackUp size={15} aria-hidden />
        {undoLabel ?? t("undo")}
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label={t("close")}
        className="shrink-0 cursor-pointer rounded-lg p-1 text-vc-text/40 hover:bg-vc-veil hover:text-vc-text max-sm:p-2"
      >
        <IconX size={14} />
      </button>
    </motion.div>
  );
}

export interface UndoEntry {
  message: string;
  undo: () => void | Promise<void>;
  /** Appelé quand l'action devient définitive (délai écoulé, fermeture, autre action, page quittée). */
  onExpire?: () => void | Promise<void>;
}

export interface UseUndoToast {
  /** Affiche la barre ; une barre déjà visible est remplacée et son action confirmée. */
  show: (entry: UndoEntry) => void;
  /** À placer une fois dans la page (rendu dans `document.body`). */
  element: ReactNode;
}

/** Gère une barre « Annuler » : une seule à la fois, confirmée au bout de `timeoutMs`. */
export function useUndoToast(timeoutMs = 6000, options: { bottomClassName?: string } = {}): UseUndoToast {
  const [entry, setEntry] = useState<(UndoEntry & { key: number }) | null>(null);
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = useRef<UndoEntry | null>(null);
  const take = (): UndoEntry | null => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const e = current.current;
    current.current = null;
    setEntry(null);
    return e;
  };
  const settle = useCallback(() => { const e = take(); if (e?.onExpire) void e.onExpire(); }, []);
  const undo = useCallback(() => { const e = take(); if (e) void e.undo(); }, []);
  const show = useCallback((e: UndoEntry) => {
    settle();
    current.current = e;
    seq.current += 1;
    setEntry({ ...e, key: seq.current });
    timer.current = setTimeout(settle, timeoutMs);
  }, [settle, timeoutMs]);
  // Quitter la page confirme l'action en attente.
  useEffect(() => () => settle(), [settle]);

  const element = typeof document === "undefined" ? null : createPortal(
    <div className={`pointer-events-none fixed inset-x-0 z-1100 flex justify-center px-3 ${options.bottomClassName ?? "bottom-5 max-sm:bottom-24"}`}>
      {/* `wait` : la barre suivante n'apparait qu'apres la sortie de la precedente (jamais deux cote a cote). */}
      <AnimatePresence mode="wait">
        {entry && <UndoToast key={entry.key} message={entry.message} onUndo={undo} onClose={settle} />}
      </AnimatePresence>
    </div>,
    document.body,
  );
  return { show, element };
}
