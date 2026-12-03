import { useId, useRef, useState, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { IconCheck, IconSelector } from "@tabler/icons-react";
import { useLanguage } from "../../utils/useLanguage";
import OptionsMenu, { OptionsMenuOption } from "./OptionsMenu";
import Chip from "./Chip";

export type MultiSelectOption<T = unknown> = OptionsMenuOption<T>;

export interface MultiSelectProps<T = unknown> {
  options?: MultiSelectOption<T>[];
  /** Valeurs cochées. Chaque choix apparaît en pastille retirable dans le champ lui-même. */
  value?: T[];
  onChange?: (value: T[]) => void;
  placeholder?: string;
  label?: ReactNode;
  id?: string;
  className?: string;
  disabled?: boolean;
  /** Nombre maximum de choix : une fois atteint, cocher un autre choix est sans effet (décocher reste possible). */
  max?: number;
  /** Ajoute une barre de recherche au menu (liste longue). Filtre côté client par défaut, sans tenir compte des accents ni de la casse. */
  searchable?: boolean;
  /** Appelé à chaque frappe pour filtrer `options` côté serveur ; `options` est alors rendu tel quel. Sans effet sans `searchable`. */
  onSearchChange?: (query: string) => void;
  loading?: boolean;
  searchPlaceholder?: string;
  noResultsText?: ReactNode;
  /** Pilote l'ouverture du menu depuis l'extérieur. À omettre en usage normal. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Variante multi-choix de `Select` : même champ encadré, même menu (`OptionsMenu`,
 * recherche comprise), mais le menu reste ouvert pour cocher plusieurs choix, qui
 * s'affichent en pastilles `Chip` retirables à l'intérieur du champ (rien en dessous).
 * Retour arrière sur le champ retire la dernière pastille ; `max` plafonne le nombre de choix.
 *
 * Les valeurs sont comparées avec `Object.is` : pour des objets, passer les mêmes références
 * dans `options` et dans `value`.
 */
export default function MultiSelect<T = unknown>({
  options = [],
  value = [],
  onChange,
  placeholder,
  label,
  id,
  className = "",
  disabled = false,
  max = Infinity,
  searchable = false,
  onSearchChange,
  loading = false,
  searchPlaceholder,
  noResultsText,
  open: controlledOpen,
  onOpenChange,
}: MultiSelectProps<T>) {
  const { t } = useLanguage();
  const actualPlaceholder = placeholder || t("select_placeholder");

  const [internalOpen, setInternalOpen] = useState(false);
  const open = !disabled && (controlledOpen ?? internalOpen);
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const triggerRef = useRef<HTMLDivElement>(null);

  const generatedId = useId();
  const selectId = id || generatedId;
  const listboxId = `${selectId}-listbox`;
  const labelId = `${selectId}-label`;

  const isSelected = (v: T) => value.some((x) => Object.is(x, v));
  const textOf = (o: MultiSelectOption<T>) => o.searchText ?? String(o.label);

  const toggle = (v: T) => {
    if (isSelected(v)) onChange?.(value.filter((x) => !Object.is(x, v)));
    else if (value.length < max) onChange?.([...value, v]);
  };

  // `OptionsMenu` ne sait afficher qu'un seul choix actif : on lui passe donc des
  // libellés qui portent eux-mêmes la coche, et un `searchText` explicite (sinon
  // son filtre ferait `String(<ReactNode>)`).
  const menuOptions: OptionsMenuOption<T>[] = options.map((o) => ({
    value: o.value,
    searchText: textOf(o),
    label: (
      <span className="flex items-center gap-2">
        <span className={`min-w-0 flex-1 truncate ${isSelected(o.value) ? "text-vc-main" : ""}`}>{o.label}</span>
        {isSelected(o.value) && <IconCheck size={16} className="shrink-0 text-vc-main" />}
      </span>
    ),
  }));

  const selectedOptions = value
    .map((v) => options.find((o) => Object.is(o.value, v)))
    .filter((o): o is MultiSelectOption<T> => o !== undefined);

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    // La croix d'une pastille retire le choix sans ouvrir/fermer le menu.
    if ((e.target as HTMLElement).closest("button")) return;
    if (!disabled) setOpen(!open);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && value.length > 0) {
      onChange?.(value.slice(0, -1));
    }
  };

  const Wrapper = (
    <div className="relative block font-vc-main text-vc-text">
      <div
        ref={triggerRef}
        id={selectId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-labelledby={label ? labelId : undefined}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={`relative flex min-h-10 w-full min-w-52 cursor-pointer flex-wrap items-center gap-1.5 rounded-xl border bg-vc-container py-1.5 pl-3 pr-9 text-start text-vc-secondary transition-colors duration-200 hover:border-vc-text/30 focus-visible:border-vc-main/60 focus-visible:outline-none max-sm:min-h-11 max-sm:text-base ${open ? "border-vc-main/60" : "border-vc-line-strong"} ${disabled ? "cursor-not-allowed opacity-50" : ""} ${className}`}
      >
        {selectedOptions.length === 0 && <span className="text-vc-secondary/40">{actualPlaceholder}</span>}
        {selectedOptions.map((o, i) => (
          <Chip
            key={i}
            className="max-w-full text-vc-text"
            onRemove={disabled ? undefined : () => toggle(o.value)}
            removeLabel={t("multiselect_remove", { name: textOf(o) })}
          >
            <span className="min-w-0 truncate">{o.label}</span>
          </Chip>
        ))}
        <span className="absolute right-3 top-3 text-vc-secondary/50 max-sm:top-3.5">
          <IconSelector size={16} />
        </span>
      </div>
      <OptionsMenu
        triggerRef={triggerRef}
        open={open}
        onClose={() => setOpen(false)}
        options={menuOptions}
        onChange={toggle}
        searchable={searchable}
        onSearchChange={onSearchChange}
        loading={loading}
        searchPlaceholder={searchPlaceholder}
        noResultsText={noResultsText}
        listboxId={listboxId}
      />
    </div>
  );

  return label ? (
    <div className="flex flex-col gap-1">
      {Wrapper}
      <span id={labelId} className="-mt-1 mb-1 text-start text-sm text-vc-text/50">
        {label}
      </span>
    </div>
  ) : (
    Wrapper
  );
}
