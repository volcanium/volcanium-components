import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconSparkles } from "@tabler/icons-react";
import { useAi } from "./AiProvider";
import { hubOrigin } from "./aiFrame";
import { isAiAssistantMounted, openAiAssistant } from "./aiOpen";
import { useAiAssistantPreference } from "./aiPreference";
import { IGNORE_ATTRIBUTE, buildSelectionPrompt, canAskOnTarget, extractSelection, placeBubble, scrolledTooFar, type ElementLike } from "./aiSelection";

export interface AiSelectionAskProps {
  /** Texte de la bulle et nom accessible du bouton (traduit par l'app), ex. « Demander à l'IA ». */
  label: string;
}

interface Shown { text: string; top: number; left: number; anchorTop: number; touch: boolean }

const SETTLE_MS = 220;
const asElement = (n: Node | null): ElementLike | null => (n ? ((n.nodeType === 1 ? n : n.parentElement) as unknown as ElementLike | null) : null);

/**
 * Bulle flottante « Demander à l'IA » : quand la personne sélectionne du texte (3 à 4000 caractères) dans la page, une petite barre apparaît près de la
 * sélection ; au clic, le chatbot s'ouvre avec le texte cité dans le champ de saisie (rien n'est envoyé : la personne complète sa demande).
 * À monter UNE fois (ou via `<AiDock selectionAsk />`). Rien dans le DOM si l'IA est inactive, désactivée par la personne, ou si aucun `AiDock` n'est monté.
 * Jamais dans les champs de saisie / zones contenteditable modifiables, ni dans une zone marquée `data-vc-ai-ignore`. Disparaît à la perte de la
 * sélection, à Échap et au défilement marqué. Sur tactile, la bulle se place au-dessus de la sélection (le menu natif reste intact).
 */
export function AiSelectionAsk({ label }: AiSelectionAskProps) {
  const { enabled, appUrl } = useAi();
  const pref = useAiAssistantPreference();
  const active = enabled && !!appUrl && !!hubOrigin(appUrl) && pref.enabled && !pref.loading;

  const [shown, setShown] = useState<Shown | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const pointerDown = useRef(false);
  const touch = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const anchorTop = useRef(0);
  const rectRef = useRef({ top: 0, bottom: 0, left: 0, right: 0 });

  const hide = useCallback(() => setShown(null), []);

  useEffect(() => {
    if (!active) { setShown(null); return undefined; }
    const clearTimer = () => { if (timer.current !== undefined) { window.clearTimeout(timer.current); timer.current = undefined; } };

    const evaluate = () => {
      if (pointerDown.current) return;
      const sel = document.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !isAiAssistantMounted()) { setShown(null); return; }
      const text = extractSelection(sel.toString());
      const range = sel.getRangeAt(0);
      const container = asElement(range.commonAncestorContainer);
      if (!text || !canAskOnTarget(asElement(sel.anchorNode) ?? container, asElement(document.activeElement)) || !canAskOnTarget(container, null)) { setShown(null); return; }
      const r = range.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) { setShown(null); return; }
      anchorTop.current = r.top;
      rectRef.current = { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
      setShown({ text, top: r.top, left: r.left, anchorTop: r.top, touch: touch.current });
    };
    const schedule = () => { clearTimer(); timer.current = window.setTimeout(evaluate, SETTLE_MS); };

    const onPointerDown = (e: PointerEvent) => {
      touch.current = e.pointerType === "touch" || e.pointerType === "pen";
      if (bubble.current?.contains(e.target as Node)) return;
      pointerDown.current = true;
      setShown(null);
    };
    const onPointerUp = () => { pointerDown.current = false; schedule(); };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Escape") { clearTimer(); setShown(null); return; }
      if (e.shiftKey || e.key.startsWith("Arrow") || e.key === "a" || e.key === "A") schedule();
    };
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setShown(null); };
    const onScroll = () => {
      setShown((s) => {
        if (!s) return s;
        const sel = document.getSelection();
        if (!sel || sel.rangeCount === 0) return null;
        const r = sel.getRangeAt(0).getBoundingClientRect();
        if (scrolledTooFar(anchorTop.current, r, window.innerHeight)) return null;
        rectRef.current = { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        return { ...s, top: r.top, left: r.left };
      });
    };

    document.addEventListener("selectionchange", schedule);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerUp, true);
    document.addEventListener("pointercancel", onPointerUp, true);
    document.addEventListener("keyup", onKeyUp, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => {
      clearTimer();
      document.removeEventListener("selectionchange", schedule);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
      document.removeEventListener("pointercancel", onPointerUp, true);
      document.removeEventListener("keyup", onKeyUp, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", hide);
    };
  }, [active, hide]);

  // Position finale : mesure de la bulle, puis ancrage sous/au-dessus de la selection, toujours dans l'ecran.
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    if (!shown || !bubble.current) { setPos(null); return; }
    const b = bubble.current.getBoundingClientRect();
    const p = placeBubble(rectRef.current, { width: b.width, height: b.height }, { width: window.innerWidth, height: window.innerHeight }, shown.touch);
    setPos({ top: p.top, left: p.left });
  }, [shown]);

  if (!active || !shown || typeof document === "undefined") return null;

  const ask = () => {
    const text = shown.text;
    setShown(null);
    openAiAssistant({ prompt: buildSelectionPrompt(text), send: false });
  };

  return createPortal(
    <div
      ref={bubble} role="toolbar" aria-label={label} {...{ [IGNORE_ATTRIBUTE]: "" }}
      style={{ top: pos?.top ?? shown.top, left: pos?.left ?? shown.left, visibility: pos ? "visible" : "hidden" }}
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-50 font-vc-main text-vc-text"
    >
      <button
        type="button" onClick={ask}
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-vc-line-strong bg-vc-container px-3 py-1.5 text-sm font-medium text-vc-main shadow-lg motion-safe:transition-colors hover:bg-vc-veil-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vc-main/60 max-sm:min-h-11"
      >
        <IconSparkles size={16} aria-hidden />
        {label}
      </button>
      <span role="status" className="sr-only">{label}</span>
    </div>,
    document.body,
  );
}
