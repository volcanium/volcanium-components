import { useVolcaniumConfig } from "../components/config/VolcaniumProvider";
import { normalizeLanguage } from "./languageStorage";

export type TranslationKey =
  | "rte_toolbar"
  | "rte_bold"
  | "rte_italic"
  | "rte_underline"
  | "rte_bullet_list"
  | "rte_ordered_list"
  | "rte_link"
  | "rte_link_label"
  | "rte_link_placeholder"
  | "rte_undo"
  | "rte_redo"
  | "not_provided"
  | "account"
  | "cancel"
  | "confirm"
  | "close"
  | "profile_company"
  | "profile_pronouns"
  | "profile_location"
  | "profile_website"
  | "profile_bio"
  | "report_action"
  | "report_title"
  | "report_reason_harassment"
  | "report_reason_impersonation"
  | "report_reason_inappropriate"
  | "report_reason_privacy"
  | "report_reason_other"
  | "report_details"
  | "report_send"
  | "report_sent"
  | "report_failed"
  | "report_limit"
  | "select_placeholder"
  | "select_search_placeholder"
  | "select_loading"
  | "select_no_results"
  | "feature_not_available"
  | "feature_in_development"
  | "table_search_placeholder"
  | "table_no_results"
  | "table_confirmation"
  | "table_delete_confirm_one"
  | "table_delete_confirm_many"
  | "table_selected_one"
  | "table_selected_many"
  | "table_open"
  | "table_delete_selection"
  | "table_copy_selection"
  | "table_paste_selection"
  | "table_reload"
  | "table_undo"
  | "table_redo"
  | "table_edit_cell"
  | "table_previous_page"
  | "table_next_page"
  | "table_results"
  | "table_page"
  | "table_generic_error"
  | "table_network_error"
  | "table_unexpected_error"
  | "table_internal_error"
  | "table_show_filters"
  | "table_hide_filters"
  | "table_filter"
  | "table_filter_reset"
  | "table_filter_all"
  | "table_filter_yes"
  | "table_filter_no"
  | "table_filter_placeholder"
  | "table_add"
  | "stepper_empty_cursus"
  | "stepper_empty_roadmap"
  | "stepper_done"
  | "action_failed"
  | "save_failed"
  | "validate"
  | "click_to_edit"
  | "hint_enter_validate"
  | "hint_ctrl_enter_validate"
  | "hint_escape_cancel"
  | "switch_to_dark"
  | "switch_to_light"
  | "language"
  | "switch_language"
  | "hide_password"
  | "show_password"
  | "collapse_menu"
  | "expand_menu"
  | "open_menu"
  | "open_account_menu"
  | "switch_account"
  | "manage_account"
  | "logout"
  | "accounts"
  | "apps"
  | "switch_app"
  | "apps_reorder"
  | "apps_reorder_done"
  | "add_account"
  | "remove_account"
  | "previous_month"
  | "next_month"
  | "open_calendar"
  | "time_placeholder"
  | "open_time_list"
  | "date_invalid"
  | "time_invalid"
  | "legal_links"
  | "file_download"
  | "file_open_original"
  | "file_previous"
  | "file_next"
  | "file_no_preview"
  | "file_no_preview_hint"
  | "file_counter"
  | "file_preview"
  | "file_remove"
  | "multiselect_remove"
  | "confirm_retype"
  | "presence_label"
  | "presence_online"
  | "presence_offline"
  | "presence_idle"
  | "presence_in_call"
  | "presence_dnd"
  | "notif_answer"
  | "notif_decline"
  | "notif_messages"
  | "notif_open"
  | "notif_reply"
  | "notif_dismiss"
  | "notif_bell"
  | "notif_history_title"
  | "notif_history_empty"
  | "notif_mark_all"
  | "notif_clear"
  | "notif_unread"
  | "notif_just_now"
  | "notif_body_call_incoming"
  | "notif_body_call_incoming_audio"
  | "undo";

type Dictionary = Record<TranslationKey, string>;

const dictionaries: Record<"fr" | "en" | "es", Dictionary> = {
  fr: {
    rte_toolbar: "Mise en forme",
    rte_bold: "Gras",
    rte_italic: "Italique",
    rte_underline: "Souligné",
    rte_bullet_list: "Liste à puces",
    rte_ordered_list: "Liste numérotée",
    rte_link: "Lien",
    rte_link_label: "Adresse du lien",
    rte_link_placeholder: "https://…",
    rte_undo: "Annuler",
    rte_redo: "Rétablir",
    not_provided: "Non renseigné",
    account: "Compte",
    cancel: "Annuler",
    confirm: "Confirmer",
    close: "Fermer",
    profile_company: "Entreprise",
    profile_pronouns: "Pronoms",
    profile_location: "Lieu",
    profile_website: "Site web",
    profile_bio: "À propos",
    report_action: "Signaler ce profil",
    report_title: "Signaler ce profil à la modération",
    report_reason_harassment: "Harcèlement ou menaces",
    report_reason_impersonation: "Usurpation d'identité",
    report_reason_inappropriate: "Contenu inapproprié",
    report_reason_privacy: "Données personnelles d'un tiers",
    report_reason_other: "Autre",
    report_details: "Précisions (facultatif, 1000 caractères max)",
    report_send: "Envoyer le signalement",
    report_sent: "Signalement envoyé à la modération. Merci.",
    report_failed: "Envoi impossible pour le moment. Réessayez plus tard.",
    report_limit: "Trop de signalements envoyés. Réessayez plus tard.",
    select_placeholder: "Sélectionner…",
    select_search_placeholder: "Rechercher…",
    select_loading: "Chargement…",
    select_no_results: "Aucun résultat",
    feature_not_available: "Fonctionnalité bientôt disponible",
    feature_in_development: "Cette fonctionnalité sera bientôt disponible.",
    table_search_placeholder: "Rechercher…",
    table_no_results: "Aucun résultat",
    table_confirmation: "Confirmation",
    table_delete_confirm_one: "Voulez-vous vraiment supprimer {count} ligne ?",
    table_delete_confirm_many: "Voulez-vous vraiment supprimer {count} lignes ?",
    table_selected_one: "{count} sélectionné",
    table_selected_many: "{count} sélectionnés",
    table_open: "Ouvrir",
    table_delete_selection: "Supprimer la sélection",
    table_copy_selection: "Copier la sélection",
    table_paste_selection: "Coller la sélection",
    table_reload: "Recharger",
    table_undo: "Annuler",
    table_redo: "Rétablir",
    table_edit_cell: "Modifier la cellule",
    table_previous_page: "Page précédente",
    table_next_page: "Page suivante",
    table_results: "{count} résultat{plural} — page {page} / {totalPages}",
    table_page: "page",
    table_generic_error: "Une erreur est survenue. Veuillez réessayer.",
    table_network_error: "Connexion impossible. Vérifiez votre connexion, puis réessayez.",
    table_unexpected_error: "Une erreur est survenue. Veuillez réessayer.",
    table_internal_error: "Une erreur est survenue",
    table_show_filters: "Afficher les filtres",
    table_hide_filters: "Masquer les filtres",
    table_filter: "Filtrer",
    table_filter_reset: "Réinitialiser",
    table_filter_all: "Tous",
    table_filter_yes: "Oui",
    table_filter_no: "Non",
    table_filter_placeholder: "Filtrer…",
    table_add: "Ajouter",
    stepper_empty_cursus: "Aucune étape dans le cursus.",
    stepper_empty_roadmap: "Aucune étape dans la feuille de route.",
    stepper_done: "Fait",
    action_failed: "Action impossible. Veuillez réessayer.",
    save_failed: "Enregistrement impossible. Veuillez réessayer.",
    validate: "Valider",
    click_to_edit: "Cliquez pour modifier",
    hint_enter_validate: "Entrée pour valider",
    hint_ctrl_enter_validate: "Ctrl+Entrée pour valider",
    hint_escape_cancel: "Échap pour annuler",
    switch_to_dark: "Activer le thème sombre",
    switch_to_light: "Activer le thème clair",
    language: "Langue",
    switch_language: "Changer de langue",
    hide_password: "Masquer le mot de passe",
    show_password: "Afficher le mot de passe",
    collapse_menu: "Réduire le menu",
    expand_menu: "Développer le menu",
    open_menu: "Ouvrir le menu",
    open_account_menu: "Ouvrir le menu du compte",
    switch_account: "Changer de compte",
    manage_account: "Gérer votre compte",
    logout: "Se déconnecter",
    accounts: "Comptes",
    apps: "Applications",
    switch_app: "Changer d'application",
    apps_reorder: "Réorganiser les applications",
    apps_reorder_done: "Terminer la réorganisation",
    add_account: "Ajouter un compte",
    remove_account: "Retirer ce compte",
    previous_month: "Mois précédent",
    next_month: "Mois suivant",
    open_calendar: "Ouvrir le calendrier",
    time_placeholder: "hh:mm",
    open_time_list: "Choisir l'heure",
    date_invalid: "Date invalide",
    time_invalid: "Heure invalide",
    legal_links: "Informations légales",
    file_download: "Télécharger",
    file_open_original: "Ouvrir l'original",
    file_previous: "Fichier précédent",
    file_next: "Fichier suivant",
    file_no_preview: "Pas d'aperçu",
    file_no_preview_hint: "Ce type de fichier ne peut pas être affiché ici. Téléchargez-le pour l'ouvrir.",
    file_counter: "{current} sur {total}",
    file_preview: "Aperçu de {name}",
    file_remove: "Retirer {name}",
    multiselect_remove: "Retirer {name}",
    confirm_retype: "Pour confirmer, saisissez : {text}",
    presence_label: "Statut",
    presence_online: "En ligne",
    presence_offline: "Hors ligne",
    presence_idle: "Inactif",
    presence_in_call: "En appel",
    presence_dnd: "Ne pas déranger",
    notif_answer: "Accepter",
    notif_decline: "Refuser",
    notif_messages: "Messages",
    notif_open: "Ouvrir",
    notif_reply: "Répondre",
    notif_dismiss: "Ignorer",
    notif_bell: "Notifications",
    notif_history_title: "Notifications",
    notif_history_empty: "Rien de nouveau pour l’instant.",
    notif_mark_all: "Tout marquer comme lu",
    notif_clear: "Tout effacer",
    notif_unread: "{n} non lues",
    notif_just_now: "À l’instant",
    notif_body_call_incoming: "Appel vidéo entrant…",
    notif_body_call_incoming_audio: "Appel audio entrant…",
    undo: "Annuler",
  },
  en: {
    rte_toolbar: "Formatting",
    rte_bold: "Bold",
    rte_italic: "Italic",
    rte_underline: "Underline",
    rte_bullet_list: "Bulleted list",
    rte_ordered_list: "Numbered list",
    rte_link: "Link",
    rte_link_label: "Link address",
    rte_link_placeholder: "https://…",
    rte_undo: "Undo",
    rte_redo: "Redo",
    not_provided: "Not provided",
    account: "Account",
    cancel: "Cancel",
    confirm: "Confirm",
    close: "Close",
    profile_company: "Company",
    profile_pronouns: "Pronouns",
    profile_location: "Location",
    profile_website: "Website",
    profile_bio: "About",
    report_action: "Report this profile",
    report_title: "Report this profile to moderation",
    report_reason_harassment: "Harassment or threats",
    report_reason_impersonation: "Impersonation",
    report_reason_inappropriate: "Inappropriate content",
    report_reason_privacy: "Someone else's personal data",
    report_reason_other: "Other",
    report_details: "Details (optional, 1000 characters max)",
    report_send: "Send report",
    report_sent: "Report sent to moderation. Thank you.",
    report_failed: "Could not send right now. Please try again later.",
    report_limit: "Too many reports sent. Please try again later.",
    select_placeholder: "Select...",
    select_search_placeholder: "Search...",
    select_loading: "Loading...",
    select_no_results: "No results",
    feature_not_available: "Feature not available",
    feature_in_development: "This feature is currently under development.",
    table_search_placeholder: "Search...",
    table_no_results: "No results",
    table_confirmation: "Confirmation",
    table_delete_confirm_one: "Are you sure you want to delete {count} row?",
    table_delete_confirm_many: "Are you sure you want to delete {count} rows?",
    table_selected_one: "{count} selected",
    table_selected_many: "{count} selected",
    table_open: "Open",
    table_delete_selection: "Delete selection",
    table_copy_selection: "Copy selection",
    table_paste_selection: "Paste selection",
    table_reload: "Reload",
    table_undo: "Undo",
    table_redo: "Redo",
    table_edit_cell: "Edit cell",
    table_previous_page: "Previous page",
    table_next_page: "Next page",
    table_results: "{count} result{plural} — page {page} / {totalPages}",
    table_page: "page",
    table_generic_error: "An unknown error occurred.",
    table_network_error: "Network or server error: {message}",
    table_unexpected_error: "An unexpected error occurred.",
    table_internal_error: "Internal error",
    table_show_filters: "Show filters",
    table_hide_filters: "Hide filters",
    table_filter: "Filter",
    table_filter_reset: "Reset",
    table_filter_all: "All",
    table_filter_yes: "Yes",
    table_filter_no: "No",
    table_filter_placeholder: "Filter...",
    table_add: "Add",
    stepper_empty_cursus: "No step has been added to the cursus yet.",
    stepper_empty_roadmap: "No step has been added to the roadmap yet.",
    stepper_done: "Done",
    action_failed: "Action failed",
    save_failed: "Could not save",
    validate: "Validate",
    click_to_edit: "Click to edit",
    hint_enter_validate: "Enter to validate",
    hint_ctrl_enter_validate: "Ctrl+Enter to validate",
    hint_escape_cancel: "Esc to cancel",
    switch_to_dark: "Switch to dark theme",
    switch_to_light: "Switch to light theme",
    language: "Language",
    switch_language: "Change language",
    hide_password: "Hide password",
    show_password: "Show password",
    collapse_menu: "Collapse menu",
    expand_menu: "Expand menu",
    open_menu: "Open menu",
    open_account_menu: "Open account menu",
    switch_account: "Switch account",
    manage_account: "Manage my account",
    logout: "Log out",
    accounts: "Accounts",
    apps: "Applications",
    switch_app: "Switch application",
    apps_reorder: "Reorder applications",
    apps_reorder_done: "Done reordering",
    add_account: "Add an account",
    remove_account: "Remove this account",
    previous_month: "Previous month",
    next_month: "Next month",
    open_calendar: "Open calendar",
    time_placeholder: "hh:mm",
    open_time_list: "Pick a time",
    date_invalid: "Invalid date",
    time_invalid: "Invalid time",
    legal_links: "Legal information",
    file_download: "Download",
    file_open_original: "Open original",
    file_previous: "Previous file",
    file_next: "Next file",
    file_no_preview: "No preview",
    file_no_preview_hint: "This file type can't be shown here. Download it to open it.",
    file_counter: "{current} of {total}",
    file_preview: "Preview {name}",
    file_remove: "Remove {name}",
    multiselect_remove: "Remove {name}",
    confirm_retype: "To confirm, type: {text}",
    presence_label: "Status",
    presence_online: "Online",
    presence_offline: "Offline",
    presence_idle: "Idle",
    presence_in_call: "In a call",
    presence_dnd: "Do not disturb",
    notif_answer: "Answer",
    notif_decline: "Decline",
    notif_messages: "Messages",
    notif_open: "Open",
    notif_reply: "Reply",
    notif_dismiss: "Dismiss",
    notif_bell: "Notifications",
    notif_history_title: "Notifications",
    notif_history_empty: "Nothing new right now.",
    notif_mark_all: "Mark all as read",
    notif_clear: "Clear all",
    notif_unread: "{n} unread",
    notif_just_now: "Just now",
    notif_body_call_incoming: "Incoming video call…",
    notif_body_call_incoming_audio: "Incoming audio call…",
    undo: "Undo",
  },
  es: {
    rte_toolbar: "Formato",
    rte_bold: "Negrita",
    rte_italic: "Cursiva",
    rte_underline: "Subrayado",
    rte_bullet_list: "Lista con viñetas",
    rte_ordered_list: "Lista numerada",
    rte_link: "Enlace",
    rte_link_label: "Dirección del enlace",
    rte_link_placeholder: "https://…",
    rte_undo: "Deshacer",
    rte_redo: "Rehacer",
    not_provided: "No indicado",
    account: "Cuenta",
    cancel: "Cancelar",
    confirm: "Confirmar",
    close: "Cerrar",
    profile_company: "Empresa",
    profile_pronouns: "Pronombres",
    profile_location: "Lugar",
    profile_website: "Sitio web",
    profile_bio: "Acerca de",
    report_action: "Denunciar este perfil",
    report_title: "Denunciar este perfil a moderación",
    report_reason_harassment: "Acoso o amenazas",
    report_reason_impersonation: "Suplantación de identidad",
    report_reason_inappropriate: "Contenido inapropiado",
    report_reason_privacy: "Datos personales de un tercero",
    report_reason_other: "Otro",
    report_details: "Detalles (opcional, máx. 1000 caracteres)",
    report_send: "Enviar la denuncia",
    report_sent: "Denuncia enviada a moderación. Gracias.",
    report_failed: "No se pudo enviar ahora. Inténtelo más tarde.",
    report_limit: "Demasiadas denuncias enviadas. Inténtelo más tarde.",
    select_placeholder: "Seleccionar…",
    select_search_placeholder: "Buscar…",
    select_loading: "Cargando…",
    select_no_results: "Sin resultados",
    feature_not_available: "Función próximamente disponible",
    feature_in_development: "Esta función estará disponible próximamente.",
    table_search_placeholder: "Buscar…",
    table_no_results: "Sin resultados",
    table_confirmation: "Confirmación",
    table_delete_confirm_one: "¿Seguro que quiere eliminar {count} fila?",
    table_delete_confirm_many: "¿Seguro que quiere eliminar {count} filas?",
    table_selected_one: "{count} seleccionado",
    table_selected_many: "{count} seleccionados",
    table_open: "Abrir",
    table_delete_selection: "Eliminar la selección",
    table_copy_selection: "Copiar la selección",
    table_paste_selection: "Pegar la selección",
    table_reload: "Recargar",
    table_undo: "Deshacer",
    table_redo: "Rehacer",
    table_edit_cell: "Editar la celda",
    table_previous_page: "Página anterior",
    table_next_page: "Página siguiente",
    table_results: "{count} resultado{plural} — página {page} / {totalPages}",
    table_page: "página",
    table_generic_error: "Se ha producido un error. Inténtelo de nuevo.",
    table_network_error: "No se puede conectar. Compruebe su conexión e inténtelo de nuevo.",
    table_unexpected_error: "Se ha producido un error. Inténtelo de nuevo.",
    table_internal_error: "Se ha producido un error",
    table_show_filters: "Mostrar los filtros",
    table_hide_filters: "Ocultar los filtros",
    table_filter: "Filtrar",
    table_filter_reset: "Restablecer",
    table_filter_all: "Todos",
    table_filter_yes: "Sí",
    table_filter_no: "No",
    table_filter_placeholder: "Filtrar…",
    table_add: "Añadir",
    stepper_empty_cursus: "No hay ninguna etapa en el itinerario.",
    stepper_empty_roadmap: "No hay ninguna etapa en la hoja de ruta.",
    stepper_done: "Hecho",
    action_failed: "Acción imposible. Inténtelo de nuevo.",
    save_failed: "No se pudo guardar. Inténtelo de nuevo.",
    validate: "Validar",
    click_to_edit: "Haga clic para editar",
    hint_enter_validate: "Intro para validar",
    hint_ctrl_enter_validate: "Ctrl+Intro para validar",
    hint_escape_cancel: "Esc para cancelar",
    switch_to_dark: "Activar el tema oscuro",
    switch_to_light: "Activar el tema claro",
    language: "Idioma",
    switch_language: "Cambiar de idioma",
    hide_password: "Ocultar la contraseña",
    show_password: "Mostrar la contraseña",
    collapse_menu: "Contraer el menú",
    expand_menu: "Expandir el menú",
    open_menu: "Abrir el menú",
    open_account_menu: "Abrir el menú de la cuenta",
    switch_account: "Cambiar de cuenta",
    manage_account: "Gestionar su cuenta",
    logout: "Cerrar sesión",
    accounts: "Cuentas",
    apps: "Aplicaciones",
    switch_app: "Cambiar de aplicación",
    apps_reorder: "Reorganizar las aplicaciones",
    apps_reorder_done: "Terminar la reorganización",
    add_account: "Añadir una cuenta",
    remove_account: "Quitar esta cuenta",
    previous_month: "Mes anterior",
    next_month: "Mes siguiente",
    open_calendar: "Abrir el calendario",
    time_placeholder: "hh:mm",
    open_time_list: "Elegir la hora",
    date_invalid: "Fecha no válida",
    time_invalid: "Hora no válida",
    legal_links: "Información legal",
    file_download: "Descargar",
    file_open_original: "Abrir el original",
    file_previous: "Archivo anterior",
    file_next: "Archivo siguiente",
    file_no_preview: "Sin vista previa",
    file_no_preview_hint: "Este tipo de archivo no se puede mostrar aquí. Descárguelo para abrirlo.",
    file_counter: "{current} de {total}",
    file_preview: "Vista previa de {name}",
    file_remove: "Quitar {name}",
    multiselect_remove: "Quitar {name}",
    confirm_retype: "Para confirmar, escriba: {text}",
    presence_label: "Estado",
    presence_online: "En línea",
    presence_offline: "Desconectado",
    presence_idle: "Inactivo",
    presence_in_call: "En una llamada",
    presence_dnd: "No molestar",
    notif_answer: "Contestar",
    notif_decline: "Rechazar",
    notif_messages: "Mensajes",
    notif_open: "Abrir",
    notif_reply: "Responder",
    notif_dismiss: "Cerrar",
    notif_bell: "Notificaciones",
    notif_history_title: "Notificaciones",
    notif_history_empty: "Nada nuevo por ahora.",
    notif_mark_all: "Marcar todo como leído",
    notif_clear: "Borrar todo",
    notif_unread: "{n} sin leer",
    notif_just_now: "Ahora mismo",
    notif_body_call_incoming: "Videollamada entrante…",
    notif_body_call_incoming_audio: "Llamada de audio entrante…",
    undo: "Deshacer",
  },
};

function resolveDictionary(language: string): Dictionary {
  return dictionaries[normalizeLanguage(language) ?? "en"];
}

function interpolate(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match,
  );
}

/**
 * Reads/writes the language stored in `VolcaniumProvider`. Must be used
 * within a `VolcaniumProvider` — it drives real, shared state (not a mock):
 * `setLanguage` updates the provider's context and re-renders every consumer.
 */
export function useLanguage() {
  const { language, setLanguage } = useVolcaniumConfig();
  const dictionary = resolveDictionary(language);

  const t = (key: TranslationKey, vars?: Record<string, string | number>) =>
    interpolate(dictionary[key] ?? key, vars);

  return { t, language, setLanguage };
}
