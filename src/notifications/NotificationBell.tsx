import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { IconBell, IconCalendarEvent, IconFileInvoice, IconMail, IconMessage } from "@tabler/icons-react";
import Avatar from "../components/ui/Avatar";
import { useLanguage, type TranslationKey } from "../utils/useLanguage";
import { useNotificationHistoryContext } from "./NotificationProvider";

/** Une ligne de l'historique conserve par Compte (`GET /user/notifications/history`). */
export interface NotificationHistoryEntry {
  id: string;
  source: string;
  kind: string;
  title: string;
  subtitle: string | null;
  body: string | null;
  bodyKey: string | null;
  image: string | null;
  priority: "normal" | "high";
  actions: { id: string; label?: string; href?: string }[];
  createdAt: string;
  readAt: string | null;
}

interface History { items: NotificationHistoryEntry[]; unread: number }
const KIND_ICONS: Record<string, JSX.Element> = {
  message: <IconMessage size={18} aria-hidden />,
  mail: <IconMail size={18} aria-hidden />,
  invoice: <IconFileInvoice size={18} aria-hidden />,
  quote: <IconFileInvoice size={18} aria-hidden />,
  calendar: <IconCalendarEvent size={18} aria-hidden />,
};

/** « il y a 5 min », « hier », sinon la date : sans dependance. */
export function relativeTime(iso: string, now: number, lang: string, justNow: string): string {
  const diff = now - Date.parse(iso);
  if (!Number.isFinite(diff)) return "";
  if (diff < 60_000) return justNow;
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  if (diff < 3_600_000) return rtf.format(-Math.floor(diff / 60_000), "minute");
  if (diff < 86_400_000) return rtf.format(-Math.floor(diff / 3_600_000), "hour");
  if (diff < 7 * 86_400_000) return rtf.format(-Math.floor(diff / 86_400_000), "day");
  return new Date(iso).toLocaleDateString(lang, { day: "numeric", month: "short" });
}

/**
 * Cloche de notifications : compteur de non lues et liste de l'historique conserve par Volcanium Compte (30 jours), ce que la personne a manque
 * (hors ligne, « ne pas deranger »). Cliquer une ligne ouvre l'element et la marque lue. A placer dans `NotificationProvider` ; la `Sidebar` l'affiche
 * toute seule. Renvoie `null` quand le service n'est pas disponible (ancien Compte, pas de compte connecte) : rien ne casse.
 */
export default function NotificationBell({ className }: { className?: string }) {
  const ctx = useNotificationHistoryContext();
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<History | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const base = ctx?.base;
  const userId = ctx?.userId;
  const version = ctx?.version;

  const call = useCallback(async (path: string, init?: RequestInit) => {
    if (!base || !userId) return null;
    const sep = path.includes("?") ? "&" : "?";
    const url = `${base}/user/notifications/${path}${init?.method && init.method !== "GET" ? "" : `${sep}expect=${encodeURIComponent(userId)}`}`;
    return fetch(url, { credentials: "include", ...init, ...(init?.body ? { headers: { "Content-Type": "application/json" } } : {}) });
  }, [base, userId]);

  // Recharge a chaque evenement (petite attente : une rafale de messages = une requete).
  useEffect(() => {
    if (!base || !userId) return undefined;
    let alive = true;
    const timer = setTimeout(() => {
      void call("history?limit=50").then(async (r) => {
        if (!alive || !r) return;
        if (r.status === 404) return void setUnavailable(true); // ancien Compte : pas de cloche
        if (!r.ok) return;
        setUnavailable(false);
        setData((await r.json()) as History);
      }).catch(() => undefined);
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [call, base, userId, version]);

  const place = useCallback(() => {
    const rect = btn.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(380, window.innerWidth - 24);
    setCoords({ width, top: Math.min(rect.bottom + 8, window.innerHeight - 160), left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)) });
  }, []);
  useLayoutEffect(() => {
    if (!open) return undefined;
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, place]);
  useEffect(() => {
    if (!open) return undefined;
    const down = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  if (!ctx || unavailable) return null;
  const unread = data?.unread ?? 0;
  const lang = language || "fr";
  const now = Date.now();

  const markRead = (body: { ids?: string[]; all?: boolean }) => {
    setData((d) => d && { items: d.items.map((i) => (body.all || body.ids?.includes(i.id) ? { ...i, readAt: i.readAt ?? new Date().toISOString() } : i)), unread: body.all ? 0 : d.items.filter((i) => !i.readAt && !body.ids?.includes(i.id)).length });
    void call("history/read", { method: "POST", body: JSON.stringify({ ...body, expect: userId }) }).catch(() => undefined);
  };
  const clear = () => {
    setData({ items: [], unread: 0 });
    void call("history/clear", { method: "POST", body: JSON.stringify({ expect: userId }) }).catch(() => undefined);
  };
  const openEntry = (e: NotificationHistoryEntry) => {
    const href = (e.actions.find((a) => a.id === "open") ?? e.actions.find((a) => a.href))?.href;
    if (!e.readAt) markRead({ ids: [e.id] });
    if (href) { setOpen(false); ctx.openHref(href); }
  };
  const bodyOf = (e: NotificationHistoryEntry): string | null => {
    const key = e.bodyKey ? (`notif_body_${e.bodyKey}` as TranslationKey) : undefined;
    const translated = key ? t(key) : undefined;
    return translated && translated !== key ? translated : e.body;
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unread > 0 ? `${t("notif_bell")} (${t("notif_unread", { n: unread })})` : t("notif_bell")}
        aria-expanded={open}
        title={t("notif_bell")}
        className={clsx("relative shrink-0 w-8 h-8 max-sm:w-10 max-sm:h-10 flex items-center justify-center rounded-lg text-vc-secondary/70 hover:text-vc-secondary hover:bg-vc-veil active:scale-95 transition-all duration-200 cursor-pointer", open && "bg-vc-veil text-vc-secondary", className)}
      >
        <IconBell size={18} stroke={1.75} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-4 h-4 rounded-full bg-vc-main px-1 text-[10px] font-semibold leading-4 text-vc-on-main tabular-nums" aria-hidden>{unread > 99 ? "99+" : unread}</span>
        )}
      </button>
      {open && coords && createPortal(
        <div
          ref={panel}
          role="dialog"
          aria-label={t("notif_history_title")}
          style={{ position: "fixed", top: coords.top, left: coords.left, width: coords.width, maxHeight: `min(32rem, calc(100vh - ${coords.top + 12}px))` }}
          className="z-[110] flex flex-col overflow-hidden rounded-2xl border border-vc-line-strong bg-vc-container text-vc-text shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-vc-line px-4 py-3">
            <p className="text-sm font-semibold">{t("notif_history_title")}</p>
            <div className="flex items-center gap-3 text-xs">
              {unread > 0 && <button type="button" onClick={() => markRead({ all: true })} className="cursor-pointer text-vc-main hover:underline">{t("notif_mark_all")}</button>}
              {(data?.items.length ?? 0) > 0 && <button type="button" onClick={clear} className="cursor-pointer text-vc-text/60 hover:text-vc-text hover:underline">{t("notif_clear")}</button>}
            </div>
          </div>
          {(data?.items.length ?? 0) === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-vc-text/60">{t("notif_history_empty")}</p>
          ) : (
            <ul className="min-h-0 flex-1 overflow-y-auto vc-scroll-hover">
              {data!.items.map((e) => {
                const body = bodyOf(e);
                const canOpen = e.actions.some((a) => a.href);
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => openEntry(e)}
                      className={clsx("flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-vc-veil", canOpen ? "cursor-pointer" : "cursor-default", !e.readAt && "bg-vc-main/5")}
                    >
                      {e.image ? <Avatar name={e.title} src={e.image} size={36} /> : <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-vc-main/15 text-vc-main">{KIND_ICONS[e.kind] ?? <IconBell size={18} aria-hidden />}</span>}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={clsx("truncate text-sm", e.readAt ? "font-medium" : "font-semibold")}>{e.title}</span>
                          <span className="shrink-0 text-[11px] text-vc-text/50">{relativeTime(e.createdAt, now, lang, t("notif_just_now"))}</span>
                        </span>
                        {body && <span className="mt-0.5 line-clamp-2 break-words text-xs text-vc-text/70">{body}</span>}
                        {e.subtitle && <span className="block truncate text-xs text-vc-text/50">{e.subtitle}</span>}
                      </span>
                      {!e.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-vc-main" aria-label={t("notif_unread", { n: 1 })} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
