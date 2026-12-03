import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useInRouterContext } from "react-router-dom";
import { Squircle } from "@squircle-js/react";
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconMenu2,
  IconX,
  IconArrowsRightLeft,
  IconUserPlus,
  IconLogout,
  IconCheck,
  IconUserCog,
  IconDotsVertical,
  IconApps,
  IconPencil,
  IconChevronDown,
} from "@tabler/icons-react";
import Title from "../ui/Title";
import Center from "./Center";
import { useLanguage } from "../../utils/useLanguage";
import { formatUserTitle, getInitials } from "../../utils/userIdentity";
import PresenceDot, { PRESENCE_STATUSES, presenceLabelKey, type ManualPresence, type PresenceStatus } from "../../presence/PresenceDot";
import { usePresence, type PresenceApi } from "../../presence/PresenceProvider";
import NotificationBell from "../../notifications/NotificationBell";

// ---------------------------------------------
// Types
// ---------------------------------------------
export interface TabDef {
  name: string;
  icon?: React.ElementType;
  iconFilled?: React.ElementType;
  page?: string;
  alert?: boolean;
  notActive?: boolean;
  loading?: boolean;
  onClick?: (e?: React.MouseEvent) => void;
  /** Counter shown at the right of the label (e.g. unread messages). Hidden when 0 or when the sidebar is collapsed. */
  badge?: number;
  /** Sub-menu shown under this entry while `expanded` is true (one level only). The parent keeps its own `page`/`onClick`
   *  (typically a toggle); children are plain tabs. Hidden while the sidebar is collapsed to icons. */
  children?: TabDef[];
  /** Controlled state of the sub-menu: the app decides when it is open (e.g. on click of the parent). */
  expanded?: boolean;
  /** Makes the sub-menu entries re-orderable (drag and drop, or Alt+Up / Alt+Down on a focused entry). Called with the
   *  indexes of the entry in `children` before and after the move; the app owns the order. An entry with
   *  `reorderable: false` can neither be moved nor be dropped on. */
  onReorderChildren?: (from: number, to: number) => void;
  /** Child entries only: `false` pins the entry (e.g. a trailing "New folder" action). @default true */
  reorderable?: boolean;
  /** Child entries only: makes the entry a drop target for items dragged from the app (e.g. a mail onto a folder). `dropType` is the
   *  (lowercase) MIME type the app sets with `dataTransfer.setData`; only drags carrying it are accepted, and `onDropData` receives
   *  its value when dropped. Independent from `reorderable`. */
  dropType?: string;
  onDropData?: (data: string) => void;
}

export interface SpecificTabsDef {
  groupName: string;
  role: string;
  tabs: TabDef[];
}

export interface AccountSwitcherAccount {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  initials?: string;
  /** Whether this is the currently active account */
  active?: boolean;
}

export interface AccountSwitcherProps {
  /** Accounts to list (usually: every account signed in on this device) */
  accounts: AccountSwitcherAccount[];
  /** Shows a loader in place of the list while accounts are being fetched */
  loading?: boolean;
  /** Called when the user picks an account to switch to */
  onSwitch: (id: string) => void;
  /** Called when the user removes an account from the list (e.g. sign it out) */
  onRemove?: (id: string) => void;
  /** Called when the user wants to add another account */
  onAdd?: () => void;
  /** Account id currently being switched to, shows a spinner on that row */
  switchingId?: string | null;
  /** Account id currently being removed, disables that row's remove button */
  removingId?: string | null;
  labels?: {
    title?: string;
    active?: string;
    add?: string;
  };
}

export interface UserMenuProps {
  /** Called when the user picks "Changer de compte". Omit to hide that row. */
  onSwitchAccount?: () => void;
  /** Called when the user picks "Se déconnecter". Omit to hide that row. */
  onLogout?: () => void;
  /** Called when the user picks "Gérer mon compte" (usually a redirect to Volcanium Compte). Omit to hide that row. */
  onManageAccount?: () => void;
  labels?: {
    switchAccount?: string;
    logout?: string;
    manageAccount?: string;
  };
}

export interface AppSwitcherApp {
  id: string;
  name: string;
  /** Where the app lives. Rendered as a real link (`<a href>`): middle click, Ctrl/Cmd + click and dragging it to a tab bar open it elsewhere. */
  url?: string;
  /** Logo URL. Falls back to the initial of the app name when missing or when it fails to load. */
  logoUrl?: string;
  /** Marks the app currently open (highlighted, not clickable). */
  active?: boolean;
}

export interface AppSwitcherProps {
  /** Apps the user has access to. */
  apps: AppSwitcherApp[];
  /** Overrides the default navigation for a plain left click (modified clicks and middle click still follow the link). */
  onSelect?: (app: AppSwitcherApp) => void;
  loading?: boolean;
  labels?: { title?: string; button?: string };
  /** Makes the apps re-orderable: a small pencil in the panel header turns on the re-ordering mode (drag and drop; Alt + arrow keys on a focused app also works).
   *  Outside that mode the apps are plain links (dragging gives the link, not a re-order). Called once, with the ids in their new order,
   *  when the move ends; the host persists it and passes `apps` back in that order. */
  onReorder?: (ids: string[]) => void;
}

export interface SidebarProps {
  /** If true, sidebar is expanded. If false, collapsed. */
  isOpen?: boolean;
  /** Callback when the sidebar toggle button is clicked */
  onToggle?: (open: boolean) => void;
  /** Title of the app or section */
  title?: string;
  /** Subtitle of the app */
  subtitle?: string;
  /** Array of main navigation tabs */
  tabs: TabDef[];
  /** Array of specific grouped tabs based on role */
  specificTabs?: SpecificTabsDef[];
  /** Array of bottom tabs (like Logout) */
  bottomTabs?: TabDef[];
  /** The currently active path to highlight the correct tab */
  activePath?: string;
  /** User information to display in the card */
  user?: {
    name: string;
    /** Free text under the name (e.g. an email, an account type). Ignored when `title` or `organization` is set. */
    roleName?: string;
    role?: string;
    /** Absolute URL of the profile picture. Falls back to the initials when missing or when it fails to load. */
    avatarUrl?: string;
    /** Overrides the initials computed from `name` (two letters: first + last word). */
    initials?: string;
    /** Job title. With `organization` it is shown as "Title - Organization", cut with "…" when too long. */
    title?: string;
    /** Organization name of a business account. */
    organization?: string;
  };
  /** Enables the account switcher: shows a "switch" button on the user card that
   *  opens a compact side panel listing accounts. Omit to hide the button entirely.
   *  Ignored if `onSwitchAccountClick` is also provided. */
  accountSwitcher?: AccountSwitcherProps;
  /** Shows the same "switch" button on the user card, but calls this instead of
   *  opening the built-in panel - for apps that just need a simple link out
   *  (e.g. to another service's own account switcher) without the full panel. */
  onSwitchAccountClick?: () => void;
  /** Turns the whole user card into a menu trigger: clicking it (instead of only the small
   *  switch-account icon) opens a small popover with "Changer de compte" / "Se déconnecter" /
   *  "Gérer mon compte" rows - for apps whose own logout button shouldn't sit in the main nav
   *  (everything except Volcanium Compte itself, which keeps its own bottomTabs logout button).
   *  Takes precedence over `accountSwitcher` / `onSwitchAccountClick` when provided. */
  userMenu?: UserMenuProps;
  /** Shows an app-switcher button next to the app name: opens a panel listing the apps the user can access
   *  (logo + name), and clicking one navigates to it. Omit to hide the button entirely. */
  appSwitcher?: AppSwitcherProps;
  /** Whether to show the "Panel powered by volcanium studio" branding at the bottom of the sidebar. Defaults to true. */
  showBranding?: boolean;
  /** Replaces the branding line ("Panel powered by volcanium studio") by a custom label, e.g. "Volcanium".
   *  A string becomes a plain link to https://volcanium.eu (new tab); any other node is rendered as is, with no clickable wrapper (the app owns its links). */
  brandingLabel?: React.ReactNode;
  /** Legal links shown at the bottom of the sidebar (e.g. terms, privacy, legal notice), identical in every app: small muted centered text that wraps,
   *  then "Volcanium" (link to https://volcanium.eu, new tab) underneath. Each item is a real `<a>`; only the hovered one is underlined.
   *  Absolute links to another site open in a new tab (`newTab` forces or forbids it). Hidden while the sidebar is collapsed, like the branding line. */
  legalLinks?: SidebarLegalLink[];
  /** Accessible name of the legal links navigation. Defaults to the translated "Legal information". */
  legalAriaLabel?: string;
  /** Content shown right under the user card, at the card's width (e.g. a mailbox selector). Hidden while the sidebar is collapsed to icons. */
  belowUser?: React.ReactNode;
  /** Mobile (< 640 px) : masque le bouton hamburger flottant (l'app ouvre le tiroir elle-même via `isOpen` / `onToggle`, par exemple depuis une barre d'onglets) et retire la réserve de place qu'il occupait en haut du contenu. @default false */
  hideMobileTrigger?: boolean;
  /** Content to display next to the sidebar (via children) */
  children?: React.ReactNode;
}

const ICON_BOX = "w-10 h-10";

// ---------------------------------------------
// Sub-components
// ---------------------------------------------

function Header({ openFnc, open, title, subtitle }: any) {
  const { t } = useLanguage();
  return (
    <header className="flex flex-row items-center gap-3 flex-1 min-w-0 h-10">
      <Squircle cornerRadius={7} cornerSmoothing={1} asChild>
        <button
          type="button"
          onClick={openFnc}
          aria-label={open ? t("collapse_menu") : t("expand_menu")}
          className={clsx(
            ICON_BOX,
            "shrink-0 hidden sm:flex items-center justify-center text-vc-secondary/70 hover:text-vc-secondary hover:bg-vc-veil active:scale-95 transition-all duration-200 cursor-pointer",
          )}
        >
          {open ? (
            <IconLayoutSidebarLeftCollapse size={19} stroke={1.75} />
          ) : (
            <IconLayoutSidebarLeftExpand size={19} stroke={1.75} />
          )}
        </button>
      </Squircle>
      {/* Always mounted, flex-1 + min-w-0 — same pattern as the nav labels: it's the
          header row's own width (driven by the panel's width transition) that
          naturally shrinks this to nothing, so it fades in sync instead of
          vanishing the instant `open` flips. No "truncate" here either, since its
          ellipsis would recompute every frame while shrinking and flicker. */}
      <div
        className={clsx(
          "flex flex-col items-start min-w-0 flex-1 overflow-hidden transition-opacity duration-300 ease-in-out",
          open ? "opacity-100 delay-150" : "opacity-0",
        )}
      >
        <Title
          variant="brand"
          level="md"
          className="leading-tight whitespace-nowrap overflow-hidden w-full"
        >
          {title}
        </Title>
        <Title
          variant="brand"
          level="sm"
          className="text-vc-main! whitespace-nowrap overflow-hidden w-full"
        >
          {subtitle}
        </Title>
      </div>
    </header>
  );
}

// Logo d'une app : l'image telle quelle (les logos sont déjà des tuiles arrondies : ni anneau ni fond autour) ; à défaut, ou si l'image ne charge pas,
// l'initiale de l'app dans une tuile encadrée.
function AppLogo({ app }: { app: AppSwitcherApp }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (app.logoUrl && failedUrl !== app.logoUrl) {
    return (
      <img
        src={app.logoUrl}
        alt=""
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailedUrl(app.logoUrl ?? null)}
        className="w-12 h-12 shrink-0 object-contain"
      />
    );
  }
  return (
    <span className="w-12 h-12 shrink-0 rounded-xl ring-1 ring-vc-line bg-vc-back flex items-center justify-center text-lg font-bold text-vc-main">
      {app.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function AppSwitcherPanel({
  anchorRef,
  apps,
  loading,
  onSelect,
  labels,
  onReorder,
  onClose,
}: AppSwitcherProps & { anchorRef: React.RefObject<HTMLElement | null>; onClose: () => void }) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  // Re-ordering: while an app is dragged the grid shows the order it would have; it is committed (onReorder) on drop.
  const [editing, setEditing] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [preview, setPreview] = useState<string[] | null>(null);
  const ids = preview ?? apps.map((a) => a.id);
  const shown = ids.map((id) => apps.find((a) => a.id === id)).filter((a): a is AppSwitcherApp => !!a);
  const moveId = (list: string[], id: string, to: number) => {
    const from = list.indexOf(id);
    if (from < 0 || to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    next.splice(from, 1);
    next.splice(to, 0, id);
    return next;
  };
  const endDrag = (commit: boolean) => {
    const next = preview;
    setDragId(null);
    setPreview(null);
    if (commit && next && next.join("|") !== apps.map((a) => a.id).join("|")) onReorder?.(next);
  };

  // Same technique as AccountSwitcherPanel: the sidebar clips its overflow, so the panel is portaled to <body>
  // and pinned next to the header row.
  useLayoutEffect(() => {
    const PANEL_WIDTH = 288;
    const updatePosition = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const left = Math.min(rect.right + 16, window.innerWidth - PANEL_WIDTH - 12);
      const top = Math.min(rect.top - 4, window.innerHeight - 12);
      setCoords({ top, left: Math.max(12, left) });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        !anchorRef.current?.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!coords) return null;

  return createPortal(
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      style={{ position: "fixed", top: coords.top, left: coords.left }}
      className="z-[999] w-72 max-w-[85vw] max-sm:max-h-[calc(100dvh-1.5rem)] max-sm:overflow-y-auto rounded-2xl border border-vc-line bg-vc-container shadow-xl p-2 flex flex-col gap-1"
    >
      <div className="flex items-center justify-between gap-2 px-2 pt-1.5 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-vc-secondary/50">{labels?.title ?? t("apps")}</p>
        {onReorder && !loading && (
          <button
            type="button"
            onClick={() => { setEditing((v) => !v); setDragId(null); setPreview(null); }}
            aria-pressed={editing}
            aria-label={editing ? t("apps_reorder_done") : t("apps_reorder")}
            title={editing ? t("apps_reorder_done") : t("apps_reorder")}
            className={clsx(
              "shrink-0 w-6 h-6 flex items-center justify-center rounded-md text-vc-secondary/60 hover:text-vc-secondary hover:bg-vc-veil transition-colors cursor-pointer",
              editing && "bg-vc-veil text-vc-main",
            )}
          >
            {editing ? <IconCheck size={14} stroke={2} /> : <IconPencil size={14} stroke={1.75} />}
          </button>
        )}
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-5 h-5 border-2 border-vc-main border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        // Grille façon « applications Google » : 3 logos par rangée, nom plus petit sous le logo.
        <div className="grid grid-cols-3 gap-1 max-h-80 overflow-y-auto vc-scroll-hover">
          {shown.map((app) => {
            const reorder = Boolean(onReorder) && editing;
            return (
              // A real link: middle click / Ctrl-Cmd click / dragging to a tab bar work natively. In re-ordering mode (pencil) the href is dropped so the drag only moves the app.
              <a
                key={app.id}
                href={reorder ? undefined : app.url}
                role={reorder || !app.url ? "button" : undefined}
                tabIndex={reorder || !app.url ? 0 : undefined}
                // An active (current) app stays draggable: a disabled control would swallow the drag.
                aria-disabled={app.active || undefined}
                draggable={reorder ? true : undefined}
                onDragStart={reorder ? (e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", app.id); setDragId(app.id); setPreview(apps.map((a) => a.id)); } : undefined}
                onDragOver={reorder && dragId ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setPreview((p) => { const list = p ?? apps.map((a) => a.id); return moveId(list, dragId, list.indexOf(app.id)); }); } : undefined}
                onDrop={reorder && dragId ? (e) => { e.preventDefault(); endDrag(true); } : undefined}
                onDragEnd={reorder ? () => endDrag(false) : undefined}
                onKeyDown={(e) => {
                  if (reorder && onReorder && e.altKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
                    const list = apps.map((a) => a.id);
                    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" ? -3 : 3;
                    const next = moveId(list, app.id, list.indexOf(app.id) + step);
                    if (next === list) return;
                    e.preventDefault();
                    onReorder(next);
                    return;
                  }
                  // Without href (re-ordering mode, or no url) Enter / Space must still act like a button.
                  if (!reorder && !app.url && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (!app.active) { onClose(); onSelect?.(app); } }
                }}
                onClick={(e) => {
                  if (reorder) return void e.preventDefault();
                  // Ctrl / Cmd / Shift / Alt + click: let the browser open the link where the user asked.
                  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                  if (app.active) return void e.preventDefault();
                  if (onSelect) { e.preventDefault(); onClose(); onSelect(app); return; }
                  if (!app.url) return void e.preventDefault();
                  onClose(); // the link itself navigates
                }}
                title={app.name}
                aria-current={app.active ? "true" : undefined}
                className={clsx(
                  "flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 max-sm:min-h-11 text-center no-underline text-inherit transition-colors",
                  app.active ? "bg-vc-veil-strong" : "cursor-pointer hover:bg-vc-veil",
                  reorder && "cursor-grab ring-1 ring-dashed ring-vc-line-strong",
                  dragId === app.id && "opacity-50",
                )}
              >
                <AppLogo app={app} />
                <p className={clsx("w-full text-[11px] leading-tight truncate", app.active ? "font-semibold text-vc-main" : "font-medium")}>{app.name}</p>
              </a>
            );
          })}
        </div>
      )}
    </motion.div>,
    document.body,
  );
}

function SwitcherAvatar({ account }: { account: AccountSwitcherAccount }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (account.avatarUrl && failedUrl !== account.avatarUrl) {
    return (
      <img
        src={account.avatarUrl}
        alt={account.name}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(account.avatarUrl ?? null)}
        className="w-full h-full object-cover"
      />
    );
  }
  return <span className="text-xs font-bold text-vc-main">{account.initials || getInitials(account.name)}</span>;
}

function UserCard({
  name,
  roleName,
  avatarUrl,
  initials,
  onToggleSwitcher,
  switcherActive,
  menuMode = false,
  status,
  className,
  open = true,
  onClick,
  ...props
}: any) {
  const { t } = useLanguage();
  // A picture that fails to load (blocked, deleted, unreachable) must not leave a broken image: show the initials instead.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;
  return (
    <Squircle cornerRadius={9} cornerSmoothing={1} asChild>
      <div
        {...props}
        onClick={onClick}
        className={clsx(
          "group flex flex-row items-center gap-4 h-14 transition-[width,padding-left,background-color] duration-300 ease-in-out overflow-hidden",
          open
            ? clsx("w-full pl-3 bg-vc-veil hover:bg-vc-veil-strong", onClick && "cursor-pointer")
            : "w-10 pl-0 bg-transparent cursor-pointer",
          className,
        )}
      >
        {/* Fixed-size slot, always centered inside it — but unlike justify-content,
            padding-left DOES animate smoothly, so the avatar genuinely slides over to
            make room when opening and slides back to dead-center when collapsed,
            instead of jumping. */}
        <div className={clsx(ICON_BOX, "flex items-center justify-center shrink-0")}>
          <div className="relative h-9 w-9">
            {showImage ? (
              <img
                src={avatarUrl}
                alt="Photo de profil"
                referrerPolicy="no-referrer"
                onError={() => setFailedUrl(avatarUrl)}
                className="h-9 w-9 rounded-full ring-1 ring-vc-line bg-vc-back object-cover"
              />
            ) : (
              <div className="h-9 w-9 rounded-full ring-1 ring-vc-line bg-vc-veil-strong flex items-center justify-center text-sm font-bold text-vc-main">
                {initials || getInitials(name)}
              </div>
            )}
            {status && <PresenceDot status={status} size={12} corner />}
          </div>
        </div>
        <div
          className={clsx(
            "flex flex-col min-w-0 flex-1 transition-opacity duration-300 ease-in-out pr-1",
            open ? "opacity-100 delay-150" : "opacity-0",
          )}
        >
          <h2 className="text-[14.5px] font-medium leading-tight truncate w-40">
            {name || "Nom"}
          </h2>
          <h3 className="text-vc-secondary/50 truncate text-xs mt-0.5">
            {roleName}
          </h3>
        </div>
        {onToggleSwitcher && open && (
          <button
            type="button"
            aria-label={menuMode ? t("open_account_menu") : t("switch_account")}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSwitcher();
            }}
            className={clsx(
              "shrink-0 mr-2.5 w-7 h-7 flex items-center justify-center rounded-lg transition-all duration-200",
              switcherActive
                ? "bg-vc-veil-strong text-vc-main opacity-100"
                : clsx(
                    "text-vc-secondary/70 hover:text-vc-main hover:bg-vc-veil-strong",
                    // Le trigger du menu (3 points) reste visible en permanence -
                    // c'est le seul indice que la carte entiere est cliquable,
                    // contrairement a l'icone switch (au clic dedie, deja
                    // affordant via le curseur de la carte).
                    menuMode ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                  ),
            )}
          >
            {menuMode ? (
              <IconDotsVertical size={16} stroke={1.75} />
            ) : (
              <IconArrowsRightLeft size={16} stroke={1.75} />
            )}
          </button>
        )}
      </div>
    </Squircle>
  );
}

function NavButton({
  open,
  children,
  label,
  alert,
  badge,
  active = false,
  loading,
  onClick,
  page,
  ...props
}: any) {
  const inRouterContext = useInRouterContext();
  const className = clsx(
    "flex items-center h-10 rounded-lg cursor-pointer overflow-hidden transition-[width,background-color] duration-300 hover:scale-100!",
    open ? "w-full" : ICON_BOX,
    active
      ? "bg-vc-main text-vc-on-main"
      : "bg-transparent text-vc-secondary/85 hover:bg-vc-veil hover:text-vc-secondary font-normal",
  );

  const inner = (
    <>
      {/* Fixed-size slot: the icon never moves, regardless of open state */}
      <div className={clsx(ICON_BOX, "flex items-center justify-center shrink-0")}>
        {children}
      </div>
      {/* Always flex-1 + min-w-0: it's the button's own width transition (above) that
          naturally shrinks this to nothing as it collapses. No text-overflow ellipsis
          here on purpose — "truncate" recomputes the "…" every frame as the width
          shrinks, which flashes. Plain overflow-hidden just gets covered cleanly by
          the same edge that's already animating, in sync with the fade. */}
      <span
        className={clsx(
          "whitespace-nowrap overflow-hidden text-left min-w-0 flex-1 pr-3 transition-opacity duration-300 ease-in-out",
          open ? "opacity-100 delay-150" : "opacity-0",
        )}
      >
        {label}
      </span>
      {open && typeof badge === "number" && badge > 0 && (
        <span className={clsx("mr-3 min-w-5 rounded-full px-1.5 text-center text-xs font-semibold", active ? "bg-vc-on-main/20" : "bg-vc-main/15 text-vc-main")}>
          {badge > 99 ? "99+" : badge}
        </span>
      )}
      {alert && (
        <span className="mr-3 flex items-center justify-center w-2 h-2 shrink-0">
          <span className="w-1.5 h-1.5 bg-vc-main rounded-full ring-2 ring-vc-main/30 animate-pulse" />
        </span>
      )}
    </>
  );

  const content = (
    <Squircle cornerRadius={7} cornerSmoothing={1} asChild>
      {page ? (
        inRouterContext ? (
          <Link to={page} className={className} onClick={onClick} {...props}>
            {inner}
          </Link>
        ) : (
          <a href={page} className={className} onClick={onClick} {...props}>
            {inner}
          </a>
        )
      ) : (
        <button
          className={className}
          onClick={onClick}
          disabled={loading}
          {...props}
        >
          {inner}
        </button>
      )}
    </Squircle>
  );

  return content;
}

function Nav({
  tabs,
  open = true,
  activePath,
  specificTabs = [],
  userRole,
}: any) {
  // Drag and drop of sub-menu entries (see `TabDef.onReorderChildren`): index being dragged and index hovered.
  const [drag, setDrag] = useState<{ from: number; over: number | null } | null>(null);
  // Entry hovered by an item dragged from the app (see `TabDef.dropType`).
  const [extOver, setExtOver] = useState<number | null>(null);
  const isPageActive = (btn: any) => {
    if (btn.notActive) return false;
    const normalizedPath = (activePath || "/").replace(/\/+$/, "") || "/";
    const normalizedPage = (btn.page || "/").replace(/\/+$/, "") || "/";
    return (
      normalizedPath === normalizedPage ||
      (normalizedPage !== "/" &&
        normalizedPage !== "/account" &&
        normalizedPath.startsWith(`${normalizedPage}/`))
    );
  };

  const renderIcon = (btn: any, isActive: boolean) => {
    if (btn.loading) {
      return (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
          className="w-[19px] h-[19px] shrink-0 border-2 border-current border-t-transparent rounded-full opacity-70"
        />
      );
    }
    const IconFilled = btn.iconFilled;
    const IconOutline = btn.icon;
    const Icon = isActive && IconFilled ? IconFilled : IconOutline;
    if (!Icon) return <span className="w-[19px] h-[19px] shrink-0" />;
    return <Icon className="shrink-0" size={19} stroke={isActive ? 2.25 : 1.75} />;
  };

  return (
    <div className="flex flex-col gap-1">
      {tabs.map((btn: any) => {
        const isActive = isPageActive(btn);
        const showChildren = open && btn.expanded && Array.isArray(btn.children) && btn.children.length > 0;
        return (
          <React.Fragment key={btn.page ?? btn.name}>
            <NavButton
              onClick={btn.onClick}
              loading={btn.loading}
              open={open}
              active={isActive}
              page={btn.page}
              label={btn.name}
              alert={open && btn.alert}
              badge={btn.badge}
              aria-expanded={Array.isArray(btn.children) && btn.children.length > 0 ? Boolean(btn.expanded) : undefined}
            >
              {renderIcon(btn, isActive)}
            </NavButton>
            {showChildren && (
              <div className="ml-5 flex flex-col gap-0.5 border-l border-vc-line pl-2" role="group" aria-label={btn.name}>
                {btn.children.map((child: any, index: number) => {
                  const childActive = isPageActive(child);
                  const canMove = typeof btn.onReorderChildren === "function" && child.reorderable !== false;
                  const dropTarget = (drag !== null && drag.over === index && drag.from !== index && canMove) || extOver === index;
                  const accepts = (e: React.DragEvent) => typeof child.dropType === "string" && typeof child.onDropData === "function" && Array.from(e.dataTransfer.types).includes(child.dropType);
                  return (
                    <div
                      key={child.page ?? child.name}
                      draggable={canMove}
                      onDragStart={canMove ? (e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(index)); setDrag({ from: index, over: null }); } : undefined}
                      onDragOver={(e) => {
                        if (canMove && drag) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (drag.over !== index) setDrag({ ...drag, over: index }); }
                        else if (accepts(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (extOver !== index) setExtOver(index); }
                      }}
                      onDragLeave={(e) => { if (extOver === index && !e.currentTarget.contains(e.relatedTarget as Node | null)) setExtOver(null); }}
                      onDrop={(e) => {
                        if (canMove && drag) { e.preventDefault(); if (drag.from !== index) btn.onReorderChildren(drag.from, index); setDrag(null); }
                        else if (accepts(e)) { e.preventDefault(); const data = e.dataTransfer.getData(child.dropType); setExtOver(null); child.onDropData(data); }
                      }}
                      onDragEnd={canMove ? () => setDrag(null) : undefined}
                      onKeyDown={canMove ? (e) => {
                        if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                        const to = index + (e.key === "ArrowUp" ? -1 : 1);
                        if (to < 0 || to >= btn.children.length || btn.children[to].reorderable === false) return;
                        e.preventDefault();
                        btn.onReorderChildren(index, to);
                      } : undefined}
                      className={clsx("rounded-lg", dropTarget && "ring-2 ring-vc-main/60", drag?.from === index && "opacity-50")}
                    >
                      <NavButton
                        onClick={child.onClick}
                        loading={child.loading}
                        open={open}
                        active={childActive}
                        page={child.page}
                        label={child.name}
                        alert={open && child.alert}
                        badge={child.badge}
                      >
                        {renderIcon(child, childActive)}
                      </NavButton>
                    </div>
                  );
                })}
              </div>
            )}
          </React.Fragment>
        );
      })}
      {specificTabs?.length > 0 &&
        specificTabs.map((section: any) => {
          return (
            section.role === userRole && (
              <React.Fragment key={section.groupName}>
                <Center>
                  <div className="w-[85%] h-px my-3 bg-vc-line"></div>
                </Center>
                {section.tabs.map((btn: any) => {
                  const isActive = isPageActive(btn);
                  return (
                    <NavButton
                      key={btn.page}
                      onClick={btn.onClick}
                      page={btn.page}
                      loading={btn.loading}
                      open={open}
                      active={isActive}
                      label={btn.name}
                      alert={open && btn.alert}
                    >
                      {renderIcon(btn, isActive)}
                    </NavButton>
                  );
                })}
              </React.Fragment>
            )
          );
        })}
    </div>
  );
}

// ---------------------------------------------
// Account switcher — compact side panel anchored to the user card, not a
// full-screen modal: it lists every account signed in on this device and
// lets the user pick one, add another, or remove one, without leaving the
// current page.
// ---------------------------------------------
function AccountSwitcherPanel({
  anchorRef,
  accounts,
  loading,
  onSwitch,
  onRemove,
  onAdd,
  switchingId,
  removingId,
  labels,
  presence,
  onClose,
}: AccountSwitcherProps & { anchorRef: React.RefObject<HTMLElement | null>; presence?: PresenceApi; onClose: () => void }) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);

  // The sidebar itself clips overflow-x (needed for the collapse animation),
  // so this panel can't just be an absolutely-positioned child of it — it
  // would be cut off. Instead it's portaled to <body> and manually pinned to
  // the user card's live position, recomputed on scroll/resize so it tracks
  // the card even if the sidebar scrolls or the viewport changes.
  useLayoutEffect(() => {
    const PANEL_WIDTH = 288; // matches w-72
    const updatePosition = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      // Detached from the sidebar (extra gap) and aligned with the top of the
      // card, not its bottom — reads as "floating next to" rather than
      // "hanging off" the card.
      const left = Math.min(rect.right + 16, window.innerWidth - PANEL_WIDTH - 12);
      const top = Math.min(rect.top - 4, window.innerHeight - 12);
      setCoords({ top, left: Math.max(12, left) });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        !anchorRef.current?.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!coords) return null;

  return createPortal(
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      style={{ position: "fixed", top: coords.top, left: coords.left }}
      className="z-[999] w-72 max-w-[85vw] max-sm:max-h-[calc(100dvh-1.5rem)] max-sm:overflow-y-auto rounded-2xl border border-vc-line bg-vc-container shadow-xl p-2 flex flex-col gap-1"
    >
      <p className="px-2 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-wide text-vc-secondary/50">
        {labels?.title ?? t("accounts")}
      </p>

      {loading && (
        <div className="flex items-center justify-center py-6">
          <div className="w-5 h-5 border-2 border-vc-main border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && (
        <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto vc-scroll-hover">
          {accounts.map((account) => {
            const isSwitching = switchingId === account.id;
            const isRemoving = removingId === account.id;
            return (
              <div
                key={account.id}
                onClick={() => !account.active && onSwitch(account.id)}
                className={clsx(
                  "group/row flex items-center gap-2.5 rounded-xl p-2 transition-colors",
                  account.active
                    ? "bg-vc-veil-strong"
                    : "cursor-pointer hover:bg-vc-veil",
                )}
              >
                <div className="w-8 h-8 rounded-full shrink-0 overflow-hidden ring-1 ring-vc-line bg-vc-back flex items-center justify-center">
                  <SwitcherAvatar account={account} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium truncate">{account.name}</p>
                  {account.email && (
                    <p className="text-[11px] text-vc-secondary/50 truncate">{account.email}</p>
                  )}
                </div>
                {isSwitching ? (
                  <div className="w-4 h-4 border-2 border-vc-main border-t-transparent rounded-full animate-spin shrink-0" />
                ) : account.active ? (
                  <IconCheck size={16} className="text-vc-main shrink-0" />
                ) : (
                  onRemove && (
                    <button
                      type="button"
                      disabled={isRemoving}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(account.id);
                      }}
                      aria-label={t("remove_account")}
                      className="shrink-0 w-6 h-6 flex items-center justify-center rounded-lg text-vc-secondary/40 opacity-0 group-hover/row:opacity-100 hover:text-vc-main hover:bg-vc-veil-strong transition-all"
                    >
                      <IconLogout size={14} />
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {onAdd && (
        <>
          <div className="h-px bg-vc-line my-1" />
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2.5 rounded-xl p-2 max-sm:min-h-11 text-left text-[13px] text-vc-secondary/85 hover:bg-vc-veil hover:text-vc-secondary transition-colors"
          >
            <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border border-dashed border-vc-line">
              <IconUserPlus size={16} className="text-vc-secondary/60" />
            </div>
            {labels?.add ?? t("add_account")}
          </button>
        </>
      )}

      {presence && (
        <>
          <div className="h-px bg-vc-line my-1" />
          <StatusMenu presence={presence} open={statusOpen} onToggle={() => setStatusOpen((v) => !v)} onClose={onClose} />
        </>
      )}
    </motion.div>,
    document.body,
  );
}

// ---------------------------------------------
// « Statut » row of the user menu: expands in place into the five statuses. "Online" is the automatic one
// (green while active, yellow when idle); the others are chosen by hand and stay until changed.
// ---------------------------------------------
function StatusMenu({ presence, open, onToggle, onClose }: { presence: PresenceApi; open: boolean; onToggle: () => void; onClose: () => void }) {
  const { t } = useLanguage();
  const current: PresenceStatus = presence.manual ?? "online";
  const shown: PresenceStatus = presence.self ?? current;
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex items-center gap-2.5 rounded-xl p-2 max-sm:min-h-11 text-left text-[13px] text-vc-secondary/85 hover:bg-vc-veil hover:text-vc-secondary transition-colors"
      >
        <div className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center bg-vc-veil">
          <PresenceDot status={shown} size={12} />
        </div>
        <span className="flex-1">{t("presence_label")}</span>
        <span className="text-[11px] text-vc-secondary/50">{t(presenceLabelKey(shown))}</span>
        <IconChevronDown size={14} className={clsx("shrink-0 text-vc-secondary/50 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div role="listbox" aria-label={t("presence_label")} className="flex flex-col gap-0.5 pl-3">
          {PRESENCE_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              role="option"
              aria-selected={current === status}
              onClick={() => {
                onClose();
                void presence.setStatus(status === "online" ? "auto" : (status as ManualPresence));
              }}
              className="flex items-center gap-2.5 rounded-xl p-2 max-sm:min-h-11 text-left text-[13px] text-vc-secondary/85 hover:bg-vc-veil hover:text-vc-secondary transition-colors"
            >
              <div className="w-7 h-7 shrink-0 flex items-center justify-center">
                <PresenceDot status={status} size={12} />
              </div>
              <span className="flex-1">{t(presenceLabelKey(status))}</span>
              {current === status && <IconCheck size={15} className="shrink-0 text-vc-main" />}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------
// User menu — small popover opened by clicking the user card itself, for
// apps that shouldn't carry their own logout button in the main nav (see
// `userMenu` on SidebarProps). Same anchored-portal mechanics as
// AccountSwitcherPanel above, kept separate since the two are mutually
// exclusive (a card is either a switcher trigger or a menu trigger).
// ---------------------------------------------
function UserMenuPanel({
  anchorRef,
  onSwitchAccount,
  onLogout,
  onManageAccount,
  labels,
  presence,
  onClose,
}: UserMenuProps & { anchorRef: React.RefObject<HTMLElement | null>; presence?: PresenceApi; onClose: () => void }) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);

  useLayoutEffect(() => {
    const PANEL_WIDTH = 240; // matches w-60
    const updatePosition = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const left = Math.min(rect.right + 16, window.innerWidth - PANEL_WIDTH - 12);
      const top = Math.min(rect.top - 4, window.innerHeight - 12);
      setCoords({ top, left: Math.max(12, left) });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        !anchorRef.current?.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!coords) return null;

  const rows = [
    onSwitchAccount && {
      key: "switch",
      label: labels?.switchAccount ?? t("switch_account"),
      icon: IconArrowsRightLeft,
      onClick: onSwitchAccount,
    },
    onManageAccount && {
      key: "manage",
      label: labels?.manageAccount ?? t("manage_account"),
      icon: IconUserCog,
      onClick: onManageAccount,
    },
    onLogout && {
      key: "logout",
      label: labels?.logout ?? t("logout"),
      icon: IconLogout,
      onClick: onLogout,
    },
  ].filter(Boolean) as { key: string; label: string; icon: React.ElementType; onClick: () => void }[];

  return createPortal(
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      style={{ position: "fixed", top: coords.top, left: coords.left }}
      className="z-[999] w-60 max-w-[85vw] max-sm:max-h-[calc(100dvh-1.5rem)] max-sm:overflow-y-auto rounded-2xl border border-vc-line bg-vc-container shadow-xl p-1.5 flex flex-col gap-0.5"
    >
      {rows.map(({ key, label, icon: Icon, onClick }) => (
        <button
          key={key}
          type="button"
          onClick={() => {
            onClose();
            onClick();
          }}
          className="flex items-center gap-2.5 rounded-xl p-2 max-sm:min-h-11 text-left text-[13px] text-vc-secondary/85 hover:bg-vc-veil hover:text-vc-secondary transition-colors"
        >
          <div className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center bg-vc-veil">
            <Icon size={15} stroke={1.75} />
          </div>
          {label}
        </button>
      ))}
      {presence && <StatusMenu presence={presence} open={statusOpen} onToggle={() => setStatusOpen((v) => !v)} onClose={onClose} />}
    </motion.div>,
    document.body,
  );
}

// ---------------------------------------------
// Sidebar Main Component
// ---------------------------------------------

export interface SidebarLegalLink {
  label: string;
  href: string;
  /** Force (`true`) or forbid (`false`) opening in a new tab. Default: new tab only for absolute links to another origin. */
  newTab?: boolean;
}

const VOLCANIUM_URL = "https://volcanium.eu";
/** Nombre maximal de liens legaux par ligne dans le pied de la sidebar. */
const LEGAL_LINKS_PER_ROW = 3;
const FOOTER_LINK = "hover:underline focus-visible:underline cursor-pointer rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-vc-main/50";

function opensInNewTab(link: SidebarLegalLink): boolean {
  if (link.newTab !== undefined) return link.newTab;
  if (!/^https?:\/\//i.test(link.href)) return false;
  try {
    return typeof window === "undefined" || new URL(link.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

export default function Sidebar({
  isOpen = true,
  onToggle,
  title = "Nom",
  subtitle = "Application",
  tabs = [],
  specificTabs = [],
  bottomTabs = [],
  activePath = "/",
  user,
  accountSwitcher,
  onSwitchAccountClick,
  userMenu,
  appSwitcher,
  showBranding = true,
  brandingLabel,
  legalLinks,
  legalAriaLabel,
  belowUser,
  hideMobileTrigger = false,
  children,
}: SidebarProps) {
  const { t } = useLanguage();
  const presence = usePresence();
  // Tablette (640 a 1023 px) : sans pilotage par l'app, la barre demarre repliee en rail pour laisser la place au contenu. Le bureau ne change pas.
  const [internalOpen, setInternalOpen] = useState(() => isOpen && !(typeof window !== "undefined" && window.matchMedia("(min-width: 640px) and (max-width: 1023px)").matches));
  const open = onToggle ? isOpen : internalOpen;
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const userCardRef = useRef<HTMLDivElement>(null);

  const toggleOpen = () => {
    const nextOpen = !open;
    if (onToggle) onToggle(nextOpen);
    else setInternalOpen(nextOpen);
  };

  // Close the drawer on navigation — but only on mobile, where it's a
  // full-screen overlay covering the destination page. On desktop `open`
  // is the user's persisted collapse preference (icon strip <-> full
  // sidebar), unrelated to which page is active, so it must stay untouched.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!open) return;
    if (typeof window === "undefined" || window.matchMedia("(min-width: 640px)").matches) {
      return;
    }
    if (onToggle) onToggle(false);
    else setInternalOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePath]);

  return (
    <main className="flex h-screen max-sm:h-dvh font-vc-main text-vc-text bg-vc-back overflow-hidden relative">
      {/* Mobile-only hamburger trigger — replaces the collapsed icon strip entirely below `sm` */}
      {!open && !hideMobileTrigger && (
        <Squircle cornerRadius={7} cornerSmoothing={1} asChild>
          <button
            type="button"
            onClick={toggleOpen}
            aria-label={t("open_menu")}
            className="sm:hidden fixed top-[max(1rem,env(safe-area-inset-top))] left-4 z-30 w-10 h-10 flex items-center justify-center bg-vc-container text-vc-secondary border border-vc-line active:scale-95 transition-transform duration-150 cursor-pointer"
          >
            <IconMenu2 size={20} stroke={1.75} />
          </button>
        </Squircle>
      )}

      {/* Mobile-only backdrop, tap to close */}
      {open && (
        <div
          onClick={toggleOpen}
          aria-hidden="true"
          className="sm:hidden fixed inset-0 bg-vc-scrim z-10"
        />
      )}

      <div
        className={clsx(
          // Mobile: a plain slide (transform), the drawer is always full-width and
          // just moves on/off screen — no width animation involved there at all.
          // Desktop: unaffected, still the icon-strip <-> full-width expand/collapse.
          "flex flex-col overflow-y-auto overflow-x-hidden vc-scroll-hover shrink-0 w-full px-3 pt-5 py-3",
          "max-sm:pt-[max(1.25rem,env(safe-area-inset-top))] max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          "fixed sm:static h-full z-20 bg-vc-back border-r border-vc-line",
          "transition-transform sm:transition-[width] duration-300 ease-in-out",
          open
            ? "translate-x-0 sm:w-72"
            : "-translate-x-full sm:translate-x-0 sm:w-16",
        )}
      >
        <div className="flex flex-col gap-5 w-full">
          <div className="relative flex flex-row items-center gap-3 w-full h-10" ref={headerRef}>
            <Header openFnc={toggleOpen} open={open} title={title} subtitle={subtitle} />
            {open && <NotificationBell />}
            {open && appSwitcher && (
              <button
                type="button"
                onClick={() => setAppsOpen((v) => !v)}
                aria-label={appSwitcher.labels?.button ?? t("switch_app")}
                title={appSwitcher.labels?.button ?? t("switch_app")}
                className={clsx(
                  "shrink-0 w-8 h-8 max-sm:w-10 max-sm:h-10 flex items-center justify-center rounded-lg text-vc-secondary/70 hover:text-vc-secondary hover:bg-vc-veil active:scale-95 transition-all duration-200 cursor-pointer",
                  appsOpen && "bg-vc-veil text-vc-secondary",
                )}
              >
                <IconApps size={18} stroke={1.75} />
              </button>
            )}
            <AnimatePresence>
              {open && appsOpen && appSwitcher && (
                <AppSwitcherPanel
                  {...appSwitcher}
                  anchorRef={headerRef}
                  onClose={() => setAppsOpen(false)}
                />
              )}
            </AnimatePresence>
            {open && (
              <button
                type="button"
                onClick={toggleOpen}
                aria-label="Fermer le menu"
                className="sm:hidden shrink-0 w-10 h-10 flex items-center justify-center text-vc-secondary/70 hover:text-vc-secondary hover:bg-vc-veil rounded-lg transition-colors duration-200 cursor-pointer"
              >
                <IconX size={19} stroke={1.75} />
              </button>
            )}
          </div>

          {user && (
            <div className="relative" ref={userCardRef}>
              <UserCard
                onClick={
                  open
                    ? userMenu
                      ? () => setUserMenuOpen((v) => !v)
                      : // Account-switcher card: with the status service available, the whole card opens the panel (accounts + "Status").
                        accountSwitcher && !onSwitchAccountClick && presence
                        ? () => setSwitcherOpen((v) => !v)
                        : undefined
                    : toggleOpen
                }
                open={open}
                onToggleSwitcher={
                  userMenu
                    ? () => setUserMenuOpen((v) => !v)
                    : onSwitchAccountClick
                      ? onSwitchAccountClick
                      : accountSwitcher
                        ? () => setSwitcherOpen((v) => !v)
                        : undefined
                }
                switcherActive={userMenu ? userMenuOpen : switcherOpen}
                menuMode={Boolean(userMenu)}
                status={presence?.self}
                name={user.name}
                roleName={
                  user.title || user.organization
                    ? formatUserTitle({ title: user.title, organization: user.organization })
                    : user.roleName
                }
                avatarUrl={user.avatarUrl}
                initials={user.initials}
              />
              <AnimatePresence>
                {switcherOpen && accountSwitcher && (
                  <AccountSwitcherPanel
                    {...accountSwitcher}
                    presence={presence}
                    anchorRef={userCardRef}
                    onClose={() => setSwitcherOpen(false)}
                  />
                )}
                {userMenuOpen && userMenu && (
                  <UserMenuPanel
                    {...userMenu}
                    presence={presence}
                    anchorRef={userCardRef}
                    onClose={() => setUserMenuOpen(false)}
                  />
                )}
              </AnimatePresence>
            </div>
          )}

          {user && belowUser && open && <div className="w-full">{belowUser}</div>}

          <div
            className={clsx(
              "w-full h-px bg-vc-line transition-opacity duration-300",
              open ? "opacity-100" : "opacity-0",
            )}
          />

          <Nav
            open={open}
            activePath={activePath}
            tabs={tabs}
            specificTabs={specificTabs}
            userRole={user?.role}
          />
        </div>

        <div className="flex flex-col gap-3 w-full mt-auto">
          {bottomTabs.length > 0 && (
            <div className="flex flex-col w-full">
              <div
                className={clsx(
                  "w-full h-px bg-vc-line mb-3 transition-opacity duration-300",
                  open ? "opacity-100" : "opacity-0",
                )}
              />
              <Nav open={open} activePath={activePath} tabs={bottomTabs} />
            </div>
          )}
          {showBranding && (() => {
            const hasLegal = !!legalLinks && legalLinks.length > 0;
            const tab = open ? undefined : -1;
            const brandLink = (label: React.ReactNode) => (
              <a href={VOLCANIUM_URL} target="_blank" rel="noopener noreferrer" tabIndex={tab} className={FOOTER_LINK}>
                {label}
              </a>
            );
            // Collapsed: the block must not keep its height (a multi-line footer would leave a gap under the last tab), hence max-h-0.
            const shell = clsx(
              "text-center transition-opacity duration-200 overflow-hidden",
              open ? "opacity-100 delay-150" : "opacity-0 max-h-0 -mt-3",
            );
            if (hasLegal) {
              return (
                <div
                  aria-hidden={open ? undefined : true}
                  className={clsx(shell, "flex flex-col items-center gap-1 text-[10px] leading-4 text-vc-text/50", open && "border-t border-vc-line pt-3")}
                >
                  <nav aria-label={legalAriaLabel ?? t("legal_links")} className="flex flex-col items-center gap-y-0.5">
                    {/* 3 liens par ligne au maximum (5 liens = 3 + 2), la meme repartition dans toutes les apps. */}
                    {Array.from({ length: Math.ceil(legalLinks!.length / LEGAL_LINKS_PER_ROW) }, (_, row) => (
                      <div key={row} className="flex items-center justify-center gap-x-3">
                        {legalLinks!.slice(row * LEGAL_LINKS_PER_ROW, (row + 1) * LEGAL_LINKS_PER_ROW).map((link, i) => {
                          const newTab = opensInNewTab(link);
                          return (
                            <a
                              key={`${link.href}-${i}`}
                              href={link.href}
                              tabIndex={tab}
                              {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                              className={FOOTER_LINK}
                            >
                              {link.label}
                            </a>
                          );
                        })}
                      </div>
                    ))}
                  </nav>
                  <span className="text-[11px] tracking-wide">{typeof brandingLabel === "string" ? brandLink(brandingLabel) : brandingLabel ?? brandLink("Volcanium")}</span>
                </div>
              );
            }
            return (
              <small className={clsx(shell, "text-[11px] tracking-wide", open && "truncate", open && brandingLabel && "border-t border-vc-line pt-3")}>
                {brandingLabel ? (
                  typeof brandingLabel === "string" ? brandLink(brandingLabel) : brandingLabel
                ) : (
                  <>
                    Propulsé par {brandLink("volcanium studio")}
                  </>
                )}
              </small>
            );
          })()}
        </div>
      </div>

      <div className={clsx("overflow-auto flex-1 sm:pt-0 sm:p-0 pb-4 w-full h-full relative", hideMobileTrigger ? "pt-0" : "pt-16")}>
        {children}
      </div>
    </main>
  );
}
