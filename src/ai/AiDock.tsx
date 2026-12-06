import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { IconExternalLink, IconSparkles, IconX } from "@tabler/icons-react";
import IconButton from "../components/ui/IconButton";
import Notice from "../components/ui/Notice";
import { useAi } from "./AiProvider";
import { buildContextMessage, buildPrefill, embedUrl, hubOrigin, hubUrl, parseChanged, parseFill, prefillDelays } from "./aiFrame";
import { AI_ALLOW_ATTR, dockTabKeyDown, topModal } from "./aiAllow";
import { COMPACT_QUERY, offsetVars, overflowAfterUnlock, viewportBox, type AiDockOffset, type ViewportBox } from "./aiLayout";
import { applyFill, FIELDS_DEBOUNCE_MS, fieldsKey, listAiTargets, snapshotFields, subscribeAiTargets } from "./aiTargets";
import { listenAiOpen, type OpenAiAssistantOptions } from "./aiOpen";
import { useAiAssistantPreference } from "./aiPreference";
import { useCurrentAiContext, type AiPageContext } from "./pageContext";
import { AiSelectionAsk } from "./AiSelectionAsk";

export interface AiDockProps {
  /** Nom accessible du bouton flottant (traduit par l'app), ex. « Demander à l'IA ». */
  label: string;
  /** Titre du panneau (traduit par l'app), ex. « Volcanium IA ». Sert aussi de titre à l'iframe si `frameTitle` est absent. */
  title: string;
  /** Libellé du bouton de fermeture (traduit par l'app). */
  closeLabel: string;
  /** Libellé du lien « Ouvrir dans Volcanium IA » (nouvel onglet), affiché dans l'en-tête et quand l'iframe est refusée. */
  openHubLabel: string;
  /** Message affiché quand l'iframe ne charge pas (refus `frame-ancestors`, hub injoignable). */
  failedLabel: string;
  /** Titre accessible de l'iframe. @default title */
  frameTitle?: string;
  /** Texte de la carte « L'IA a modifié des données. » (sans `onChanged`). La carte n'apparaît que si `changedLabel` ET `reloadLabel` sont fournis. */
  changedLabel?: string;
  /** Bouton de la carte : recharge la page (`window.location.reload()`), ex. « Actualiser ». */
  reloadLabel?: string;
  /**
   * Un outil d'écriture du hub vient de réussir (signal seulement : relire les données depuis l'API de l'app, rien à déduire du message).
   * Fourni, il remplace la carte « Actualiser ».
   */
  onChanged?: (e: { app: string; tool: string }) => void;
  /** Affiche aussi la bulle « Demander à l'IA » sur les sélections de texte (`AiSelectionAsk`). @default false */
  selectionAsk?: boolean;
  /** Texte de la bulle de sélection. @default label */
  selectionAskLabel?: string;
  /** Classes ajoutées au bouton flottant (ajustements de position simples). */
  className?: string;
  /**
   * Décalage du bouton (et du panneau sur grand écran) par rapport aux bords, ex. `{ bottom: "4.5rem" }` au-dessus d'une barre d'onglets.
   * Pose les variables CSS `--vc-ai-dock-bottom` / `--vc-ai-dock-right` (réglables aussi depuis une feuille de style). La zone sûre reste un plancher.
   * @default { bottom: "1rem", right: "1rem" }
   */
  offset?: AiDockOffset;
  /** Refermer le panneau après un remplissage par l'IA (`volcanium-ia:fill`) pour qu'on voie le champ rempli. @default true sur mobile (panneau plein écran), false sinon */
  closeOnFill?: boolean;
}

/** Délai sans événement `load` de l'iframe avant de conclure qu'elle est refusée. */
const LOAD_TIMEOUT_MS = 15000;

/** Marge du bouton et du panneau par rapport au bord, sans passer sous l'encoche ni la barre d'accueil. */
const EDGE_BOTTOM = "bottom-[max(var(--vc-ai-dock-bottom,1rem),env(safe-area-inset-bottom,0px))]";
const EDGE_RIGHT = "right-[max(var(--vc-ai-dock-right,1rem),env(safe-area-inset-right,0px))]";
/** Couche du bouton et du panneau : au-dessus des modales de la lib (50) et de l'aperçu de fichiers (1000), sous les notifications (1200). Voir `AI_DOCK_Z`. */
const DOCK_Z = "z-1100";

/** Vrai en mode compact (téléphone, ou paysage bas tactile) : le panneau passe en plein écran. */
function useCompact(): boolean {
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(COMPACT_QUERY).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mq = window.matchMedia(COMPACT_QUERY);
    const on = () => setCompact(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return compact;
}

/**
 * Chatbot flottant « Volcanium IA » : mode standard de l'IA dans les apps (remplace le lanceur en onglet).
 * Un bouton rond en bas à droite ouvre un panneau ancré (~400×600 px sur grand écran, plein écran sur téléphone) qui contient le panel du hub
 * en iframe (`?embed=1`). Le chatbot connaît la page grâce à `useAiPageContext` et le hub garde seul l'authentification, les droits et les cartes Autoriser / Refuser.
 *
 * INVISIBLE (rien dans le DOM) si l'IA n'est pas active (`useAi().enabled`), sans adresse du hub, ou si la personne l'a désactivé dans ses préférences
 * (`useAiAssistantPreference`) ; il reste caché tant que cette préférence n'est pas connue (pas de scintillement).
 * À monter une seule fois dans la mise en page connectée de l'app. L'iframe est créée à la première ouverture puis gardée masquée : la conversation survit.
 */
export function AiDock({ label, title, closeLabel, openHubLabel, failedLabel, frameTitle, changedLabel, reloadLabel, onChanged, selectionAsk, selectionAskLabel, className, offset, closeOnFill }: AiDockProps) {
  const { enabled, appUrl } = useAi();
  const pref = useAiAssistantPreference();
  const pageCtx = useCurrentAiContext();
  // Contexte impose par `openAiAssistant({ context })` : prime sur celui de la page tant que le panneau reste lie a cette demande (jusqu'a sa fermeture).
  const [override, setOverride] = useState<AiPageContext | null>(null);
  const ctx = override ?? pageCtx;
  const origin = hubOrigin(appUrl);
  const active = enabled && !!appUrl && !!origin && pref.enabled && !pref.loading;

  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState<string | null>(null); // figee a la premiere ouverture : un changement de page ne recharge pas l'iframe
  const [failed, setFailed] = useState(false);
  const [changed, setChanged] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const loaded = useRef(false);
  const wasOpen = useRef(false);
  const compact = useCompact();
  const [box, setBox] = useState<ViewportBox | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const pushed = useRef(false);
  const closeRef = useRef<() => void>(() => {});
  const live = useRef({ onChanged, ctx, origin, closeOnFill, compact });
  live.current = { onChanged, ctx, origin, closeOnFill, compact };
  const pendingTimers = useRef<number[]>([]);
  const overrideRef = useRef<AiPageContext | null>(null);
  const panelId = useMemo(() => `vc-ai-dock-${Math.random().toString(36).slice(2, 8)}`, []);

  const close = useCallback(() => {
    setOpen(false);
    // Fin du lien avec la demande : retour au contexte de la page.
    overrideRef.current = null;
    setOverride(null);
    // Entree d'historique poussee a l'ouverture mobile : on la retire (le retour du navigateur, lui, l'a deja retiree).
    if (pushed.current) {
      pushed.current = false;
      const st = window.history.state as { vcAiDock?: string } | null;
      if (st && st.vcAiDock === panelId) window.history.back();
    }
  }, [panelId]);
  closeRef.current = close;
  const openPanel = () => {
    opener.current = document.activeElement as HTMLElement | null;
    if (!src && appUrl) setSrc(embedUrl(appUrl, ctx));
    setOpen(true);
  };

  // Le focus passe au panneau a l'ouverture (Echap y fonctionne), puis revient a l'element qui l'avait (sinon au bouton) a la fermeture.
  useEffect(() => {
    if (open) { wasOpen.current = true; panel.current?.focus({ preventScroll: true }); }
    else if (wasOpen.current) {
      wasOpen.current = false;
      const o = opener.current;
      opener.current = null;
      if (o && o !== document.body && o.isConnected) o.focus(); else button.current?.focus();
    }
  }, [open]);

  // Mobile : le bouton / geste « retour » ferme le panneau (une entree d'historique par ouverture).
  useEffect(() => {
    if (!open || !compact) return undefined;
    try {
      const cur = window.history.state;
      window.history.pushState({ ...(cur && typeof cur === "object" ? cur : {}), vcAiDock: panelId }, "");
      pushed.current = true;
    } catch { return undefined; }
    const onPop = () => {
      if (!pushed.current) return;
      pushed.current = false;
      setOpen(false);
      overrideRef.current = null;
      setOverride(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open, compact, panelId]);

  // Mobile : l'arriere-plan ne defile pas ; le panneau suit le viewport visuel (clavier virtuel, barre d'adresse).
  useEffect(() => {
    if (!open || !compact) { setBox(null); return undefined; }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const vv = window.visualViewport;
    const update = () => setBox((b) => {
      const n = viewportBox(vv, window.innerHeight);
      return b && b.height === n.height && b.top === n.top && b.keyboard === n.keyboard ? b : n;
    });
    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      document.body.style.overflow = overflowAfterUnlock(prev, !!topModal());
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [open, compact]);

  // Messages du hub : seulement ceux de son origine ET de NOTRE iframe.
  useEffect(() => {
    if (!active) return undefined;
    const onMessage = (e: MessageEvent) => {
      const win = frame.current?.contentWindow ?? null;
      // L'IA ecrit dans un champ declare (jamais d'envoi) ; sur mobile on referme pour montrer le champ rempli.
      const f = parseFill(e, live.current.origin, win);
      if (f) {
        if (applyFill(f) && (live.current.closeOnFill ?? live.current.compact)) closeRef.current();
        return;
      }
      const m = parseChanged(e, live.current.origin, win);
      if (!m) return;
      if (live.current.onChanged) live.current.onChanged(m);
      else setChanged(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [active]);

  const sendContext = useCallback(() => {
    const o = live.current.origin;
    if (!o) return;
    try { frame.current?.contentWindow?.postMessage(buildContextMessage(live.current.ctx, snapshotFields(listAiTargets())), o); } catch { /* iframe fermee */ }
  }, []);

  const sendPrefill = useCallback((p: OpenAiAssistantOptions) => {
    const o = live.current.origin;
    if (!o || !p.prompt) return;
    try { frame.current?.contentWindow?.postMessage(buildPrefill({ text: p.prompt, send: p.send, newChat: p.newChat }), o); } catch { /* iframe fermee */ }
  }, []);
  const clearPending = useCallback(() => { pendingTimers.current.forEach((t) => window.clearTimeout(t)); pendingTimers.current = []; }, []);
  // Demande en attente de l'iframe (creee a l'instant ou en cours de chargement) : envoyee des que `load` est confirme.
  const pendingPrefill = useRef<{ opts: OpenAiAssistantOptions; fresh: boolean } | null>(null);
  const flushPrefill = useCallback(() => {
    const p = pendingPrefill.current;
    if (!p) return;
    pendingPrefill.current = null;
    clearPending();
    for (const d of prefillDelays(p.fresh, !!p.opts.send)) {
      pendingTimers.current.push(window.setTimeout(() => sendPrefill(p.opts), d));
    }
  }, [clearPending, sendPrefill]);
  useEffect(() => clearPending, [clearPending]);

  // Panneau ouvert : instantane a jour a l'ouverture, puis ré-envoye (anti-rebond) quand le texte d'un champ declare change.
  useEffect(() => {
    if (!active || !open) return undefined;
    if (loaded.current) sendContext();
    let last = fieldsKey(snapshotFields(listAiTargets()));
    let timer: number | undefined;
    const check = () => {
      const k = fieldsKey(snapshotFields(listAiTargets()));
      if (k === last) return;
      last = k;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { if (loaded.current) sendContext(); }, FIELDS_DEBOUNCE_MS);
    };
    const unsub = subscribeAiTargets(check);
    const poll = window.setInterval(check, 400); // champs non controles (editeur riche) : pas de rendu a ecouter
    return () => { unsub(); window.clearInterval(poll); window.clearTimeout(timer); };
  }, [active, open, sendContext]);

  // `openAiAssistant()` : ouvre le panneau, impose le contexte fourni, puis pre-remplit quand l'iframe est prete.
  const hasSrc = useRef(false);
  hasSrc.current = !!src;
  useEffect(() => {
    if (!active || !appUrl) return undefined;
    return listenAiOpen((opts) => {
      if (!wasOpen.current) opener.current = document.activeElement as HTMLElement | null;
      if (opts.context) { overrideRef.current = opts.context; live.current = { ...live.current, ctx: opts.context }; setOverride(opts.context); }
      const effective = overrideRef.current ?? pageCtx;
      const fresh = !hasSrc.current;
      if (fresh) { hasSrc.current = true; loaded.current = false; setSrc(embedUrl(appUrl, effective)); }
      setOpen(true);
      if (opts.prompt) {
        pendingPrefill.current = { opts, fresh: fresh || !loaded.current };
        if (!fresh && loaded.current) { sendContext(); flushPrefill(); }
      } else if (loaded.current) sendContext();
    });
  }, [active, appUrl, pageCtx, sendContext, flushPrefill]);

  // La page change : on previent l'iframe deja chargee (sinon son adresse initiale porte deja le contexte ; `onLoad` rattrape l'intervalle).
  useEffect(() => {
    if (active && loaded.current) sendContext();
  }, [active, ctx, sendContext]);

  // Iframe refusee : l'evenement `load` ne vient jamais.
  useEffect(() => {
    if (!src) return undefined;
    loaded.current = false; setFailed(false);
    const timer = window.setTimeout(() => { if (!loaded.current) setFailed(true); }, LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [src]);

  if (!active || !appUrl || typeof document === "undefined") return null;

  const reload = () => window.location.reload();
  return createPortal(
    <div {...{ [AI_ALLOW_ATTR]: "" }} style={offsetVars(offset)} onKeyDown={dockTabKeyDown} className="font-vc-main text-vc-text">
      {!open && changed && !onChanged && changedLabel && reloadLabel && (
        <div
          role="status"
          className={clsx("fixed flex max-w-[min(20rem,calc(100vw-2rem))] items-center gap-2 rounded-lg border border-vc-line-strong bg-vc-container py-2 pl-3 pr-1 text-sm shadow-lg bottom-[calc(max(var(--vc-ai-dock-bottom,1rem),env(safe-area-inset-bottom,0px))+3.5rem)]", DOCK_Z, EDGE_RIGHT)}
        >
          <span className="min-w-0">{changedLabel}</span>
          <button
            type="button" onClick={reload}
            className="shrink-0 cursor-pointer rounded-md px-2 py-1.5 font-medium text-vc-main hover:bg-vc-veil-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vc-main/60"
          >
            {reloadLabel}
          </button>
          <IconButton label={closeLabel} onClick={() => setChanged(false)}><IconX size={14} aria-hidden /></IconButton>
        </div>
      )}
      {!open && (
        <button
          ref={button} type="button" aria-label={label} title={label}
          aria-expanded={false} aria-controls={src ? panelId : undefined} aria-haspopup="dialog"
          onClick={openPanel}
          className={clsx(
            "fixed inline-flex size-11 touch-manipulation cursor-pointer items-center justify-center rounded-full border border-vc-line-strong bg-vc-container text-vc-main shadow-lg motion-safe:transition-colors hover:bg-vc-veil-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vc-main/60",
            DOCK_Z, EDGE_BOTTOM, EDGE_RIGHT, className,
          )}
        >
          <IconSparkles size={22} aria-hidden />
        </button>
      )}
      {src && (
        <div
          ref={panel} id={panelId} data-vc-ai-ignore="" role="dialog" aria-modal={compact ? true : undefined} aria-label={title} tabIndex={-1} data-open={open} data-compact={compact}
          onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }}
          style={compact && box ? { top: box.top, height: box.height, paddingBottom: box.keyboard ? 0 : undefined } : undefined}
          className={clsx(
            "fixed flex min-h-0 flex-col overflow-hidden bg-vc-back outline-none data-[open=false]:hidden",
            DOCK_Z,
            compact
              ? "inset-x-0 top-0 h-dvh overscroll-contain pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]"
              : clsx(EDGE_BOTTOM, EDGE_RIGHT, "h-[min(600px,calc(100dvh-2rem))] w-[400px] max-w-[calc(100vw-2rem)] rounded-xl border border-vc-line-strong shadow-2xl"),
          )}
        >
          <div className={clsx("flex shrink-0 items-center gap-2 border-b border-vc-line px-3", compact ? "h-14" : "h-12")}>
            <IconSparkles size={18} className="shrink-0 text-vc-main" aria-hidden />
            <h2 className="min-w-0 flex-1 truncate text-sm font-medium">{title}</h2>
            <a
              href={hubUrl(appUrl, ctx)} target="_blank" rel="noopener" aria-label={openHubLabel} title={openHubLabel}
              className={clsx("inline-flex items-center justify-center rounded-md text-vc-text/70 transition-colors hover:bg-vc-veil-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vc-main/50", compact ? "size-11" : "size-8")}
            >
              <IconExternalLink size={16} aria-hidden />
            </a>
            <IconButton label={closeLabel} onClick={close} className={compact ? "size-11! max-sm:size-11!" : undefined}><IconX size={compact ? 20 : 16} aria-hidden /></IconButton>
          </div>
          {failed && (
            <div className="shrink-0 p-3">
              <Notice tone="warning" dense>
                {failedLabel} <a className="underline" href={hubUrl(appUrl, ctx)} target="_blank" rel="noopener">{openHubLabel}</a>
              </Notice>
            </div>
          )}
          <iframe
            ref={frame} src={src} title={frameTitle ?? title} referrerPolicy="origin"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="min-h-0 w-full flex-1 border-0 bg-vc-back"
            onLoad={() => { loaded.current = true; setFailed(false); sendContext(); flushPrefill(); }}
            onError={() => setFailed(true)}
          />
        </div>
      )}
      {selectionAsk && <AiSelectionAsk label={selectionAskLabel ?? label} />}
    </div>,
    document.body,
  );
}
