# Volcanium UI Components

Bibliothèque de composants React/TypeScript de Volcanium (Tailwind CSS 4). / React/TypeScript UI component library by Volcanium.

## Installation

Le paquet est publié sur GitHub Packages. Dans le projet qui le consomme, `.npmrc` :

```
@volcanium:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

`NODE_AUTH_TOKEN` : jeton GitHub avec le droit `read:packages`. Puis :

```
npm install @volcanium/volcanium-components
```

Pairs requis : `react`, `react-dom`, `react-router-dom`.

## Utilisation

```tsx
import "@volcanium/volcanium-components/src/index.css"; // après `@import "tailwindcss"`
import { VolcaniumProvider, Button } from "@volcanium/volcanium-components";

<VolcaniumProvider config={{ lang: "fr" }}>
  <Button>Valider</Button>
</VolcaniumProvider>
```

- Langue (3.33.0) : comme le thème, elle est mémorisée dans un cookie partagé `volcanium-lang` (domaine parent, repli `localStorage`, désactivable avec `languageStorage={false}`). Sans choix, la langue du navigateur est détectée (fr/en/es, français à défaut) et `<html lang>` suit. `<LanguageSwitcher />` est le pendant de `ThemeToggle` ; `useLanguage().setLanguage` mémorise aussi. Une app qui passe `config.lang` reste maîtresse de sa langue (utiliser `onChange` du sélecteur).
- `config.lang` / `config.theme` : la langue (et le thème) de l'app, suivis si elle change. Sans `config.theme`, le thème mémorisé est repris (`localStorage`, clé `volcanium-theme`, désactivable avec `themeStorageKey={false}`).
- Tous les composants lisent leurs couleurs dans des variables CSS `vc-*` : voir `CONTRIBUTING.md`.

## Développement

- `npm run storybook` : Storybook (bascule clair/sombre via `data-theme`)
- `npm run docs:dev` : site de documentation (`docs-site/`)
- `npm run build` : build `tsup` (`dist/`)

## Notifications entre apps (3.7.0, boutons-icônes et `openHref` en 3.8.0)
`<NotificationProvider compteUrl userId>` (dans `VolcaniumProvider`, à côté de `PresenceProvider`) ouvre un flux vers Volcanium Compte et affiche les notifications des autres apps : carte en haut à droite (`NotificationCard`) et sonnerie synthétisée pour les appels entrants. `useNotifications()` pour afficher soi-même. Voir `Documentation/09-notifications.md`.
Depuis 3.11.0 : petit son synthétisé (`chime`, défaut `true`) pour les notifications non-appel et non `silent` (timbres message / mail / autre, `priority: "high"` plus marqué ; un seul onglet, un son par 1,2 s, pas de re-ding pour un même `id` en moins de 5 s, rien tant que la personne n'a pas cliqué dans la page), prop `suppress(item)` pour ne ni afficher ni sonner une notification dans cette app (ex. conversation déjà ouverte), icône par défaut selon `kind`, clic sur la carte = action `open`, expiration en pause au survol/focus, libellés fr/en/es.

## Volcanium IA : chatbot flottant (3.34.0)

Le mode standard de l'IA dans les apps est `<AiDock />` : un bouton rond en bas à droite ouvre un panneau ancré (~400×600 px sur grand écran, plein écran sur téléphone) qui contient le panel du hub IA en iframe (`?embed=1`). Il remplace `AiLauncher` (qui ouvre le hub dans un onglet et reste exporté pour un usage ponctuel dans une page précise).

- Monter `<AiDock />` **une seule fois** dans la mise en page connectée, sous `AiProvider` (`orgApps`, `appUrl`, et `compteUrl` facultatif : à défaut, celui de `PresenceProvider`). Tous les libellés sont fournis par l'app (`label`, `title`, `closeLabel`, `openHubLabel`, `failedLabel`, puis `changedLabel` / `reloadLabel` pour la carte « L'IA a modifié des données. [Actualiser] »).
- Les pages déclarent ce qu'elles affichent avec `useAiPageContext({ app, kind, id, title })` ; le dock le transmet à l'iframe à chaque changement (`postMessage`, origine du hub imposée).
- `onChanged({ app, tool })` est appelé quand un outil d'écriture du hub réussit (message accepté seulement si l'origine ET la fenêtre sont celles de l'iframe) : l'app relit ses données. Sans `onChanged`, la carte propose de recharger la page.
- Invisible si l'IA n'est pas active, sans `appUrl`, ou si la personne l'a désactivé : préférence `GET {compteUrl}/user/preferences/ai-assistant` -> `{ enabled: boolean }` (cookies inclus). Caché tant que la réponse n'est pas arrivée ; `enabled:false` masque ; erreur réseau ou 401 = activé. Dernier état gardé en `sessionStorage`. Hook `useAiAssistantPreference()` -> `{ enabled, loading }`.
- L'iframe est créée à la première ouverture puis conservée (la conversation survit). Si elle ne charge pas en 15 s, un message renvoie vers « Ouvrir dans Volcanium IA ».

### Ouvrir le chatbot par programme et demander sur un texte (3.35.0)

- `openAiAssistant({ prompt?, send?, newChat?, context? }): boolean` : ouvre le panneau et pré-remplit le champ (`postMessage({ type: "volcanium-ia:prefill", text, send?, newChat? }, originHub)`). Sans dépendance de rendu (évènement navigateur écouté par `AiDock`). Retourne `false`, sans effet ni erreur, si aucun `AiDock` actif (IA inactive, préférence désactivée, non monté). `context` prime sur le contexte de la page (ex. brouillon de mail) jusqu'à la fermeture du panneau, puis `useCurrentAiContext` reprend. Iframe pas encore créée : elle l'est, et le pré-remplissage part après son `load` (une seule fois si `send`).
- `<AiSelectionAsk label />` (ou `<AiDock selectionAsk selectionAskLabel />`) : bulle « Demander à l'IA » près d'un texte sélectionné (3 à 4000 caractères) ; au clic, le chatbot s'ouvre avec `Sur ce texte :\n« … »\n\n` (non envoyé). Jamais dans les champs modifiables / contenteditable, le chatbot, ni dans une zone `data-vc-ai-ignore`. Disparaît à la perte de sélection, Échap, défilement marqué. Au-dessus de la sélection sur tactile.

### Mobile, couches et champs inscriptibles par l'IA (3.36.0)

- **Mobile** (< 640 px, ou paysage bas tactile) : bouton 44 px hors zones sûres, panneau plein écran à en-tête fixe (fermer 44 px), hauteur = `visualViewport` (le champ du hub reste au-dessus du clavier virtuel), arrière-plan verrouillé, pas de double défilement, focus rendu à l'élément d'origine, geste / bouton « retour » = ferme le panneau (une entrée d'historique par ouverture).
- **Position** : prop `offset={{ bottom?, right? }}` ou variables CSS `--vc-ai-dock-bottom` / `--vc-ai-dock-right` (défaut `1rem` ; la zone sûre reste un plancher), ex. `:root { --vc-ai-dock-bottom: 4.5rem }` au-dessus d'une barre d'onglets.
- **Couches** : Modal / menus 50, cartes de notification et cloche 100-110, popovers 999, `FilePreviewModal` / `FullPageLoader` 1000, **`AiDock` 1100** (bouton ET panneau, au-dessus de toutes les modales), **notifications et toasts 1200**. Tout élément du dock porte `data-vc-ai-allow` : `Modal` et `FilePreviewModal` l'incluent dans leur piège de focus (Tab du dernier élément de la modale -> dock, et retour), et Échap / Entrée venant du dock n'agissent pas sur la modale. Une modale d'app avec son propre piège peut utiliser `AI_ALLOW_ATTR`, `aiAllowFocusables()`.
- **Champs inscriptibles** : `useAiTarget({ id, label, getText, setText })` (ou `registerAiTarget(...)` -> fonction de désenregistrement) déclare un champ tant que le composant est monté (id stable : `mail-compose-body`, `chat-input`). `type: "password"` (ou id évoquant un mot de passe) : jamais enregistré.
  - Lib -> hub, avec le contexte : `{ type: "volcanium-ia:context", ctx, fields: [{ id, label, text }] }` (3 champs au plus, texte tronqué à 4000 caractères, ré-envoi anti-rebond 800 ms quand le texte change et que le panneau est ouvert).
  - Hub -> lib : `{ type: "volcanium-ia:fill", target, text, mode?: "replace" | "append" }` (origine du hub ET `event.source` = notre iframe ; texte borné à 20000 ; id inconnu ignoré) appelle `setText(text, mode)` puis émet `window` `CustomEvent("volcanium-ia:filled", { detail: { target } })`. Jamais d'envoi ni de soumission. `AiDock closeOnFill` (défaut : vrai sur mobile) referme le panneau pour montrer le champ rempli ; sur ordinateur il reste ouvert.

## Mobile (3.10.0)
Sous **640 px** (point de rupture `sm` de Tailwind), les composants passent en mode téléphone : cibles tactiles de 40 à 44 px, champs à 16 px (pas de zoom iOS), menus, calendrier et fenêtres qui ne sortent pas de l'écran, `dvh`, zones sûres (`env(safe-area-inset-*)`), tableaux qui défilent à l'horizontale, infobulles désactivées (pas de survol). **À partir de 640 px rien ne change.** Ajouts facultatifs : `Sidebar` `hideMobileTrigger`, `MessageItem` `actionsVisible`, `MessageItem` `renderAuthor` (photo et nom de l'auteur cliquables, ex. dans un `ProfilePopover`), `VideoTile` `deafened` / `deafenedLabel` / `actionsVisible`. Utilitaire interne `isMobileViewport()` (`src/utils/viewport.ts`). Pour que les zones sûres s'appliquent, l'app met `viewport-fit=cover` dans sa balise `viewport`.

## Changelog

### 3.37.0

- `UndoToast` et `useUndoToast(timeoutMs = 6000)` : barre « Annuler » après une action rapide (élément terminé, supprimé, déplacé), en bas et centrée, une seule à la fois. `show({ message, undo, onExpire? })` remplace la barre visible et confirme son action (`onExpire`) ; l'action est aussi confirmée au bout du délai, à la fermeture et quand la page est quittée. Ctrl/Cmd+Z annule hors des champs de saisie. Même surface que les toasts (`bg-vc-container`, filet `vc-line-strong`), juste dans les deux thèmes. Placer `element` une fois dans la page ; `bottomClassName` pour la décaler (défaut au-dessus du dock mobile). Clé de traduction `undo` (fr/en/es).

### 3.36.1

- `AiPageContext` accepte `details` (500 caractères) et `selection` (2000), transmis au hub par message (jamais dans l'URL).

### 3.36.0
- `AiDock` : mobile revu (plein écran sur `visualViewport`, verrou de défilement, retour = fermer, focus rendu, paysage), `offset` + `--vc-ai-dock-bottom` / `--vc-ai-dock-right`, `closeOnFill`. Couches : dock 1100 au-dessus des modales (`Modal`, `FilePreviewModal`), notifications et toasts 1200 ; `data-vc-ai-allow` dans les pièges de focus.
- `useAiTarget` / `registerAiTarget` : champs inscriptibles par l'IA (`volcanium-ia:context` avec `fields`, `volcanium-ia:fill`, évènement `volcanium-ia:filled`).

### 3.35.0
- `openAiAssistant` (ouverture du chatbot par programme, pré-remplissage `volcanium-ia:prefill`, contexte prioritaire), `AiSelectionAsk` (bulle « Demander à l'IA » sur sélection), `AiDock` props `selectionAsk` / `selectionAskLabel`.

### 3.34.0
- `AiDock` (chatbot flottant), `useAiAssistantPreference`, `AiProvider compteUrl?`. `AiLauncher` conservé, plus le mode standard.

### 3.23.0
- `legalLinkLabel(id, langue)`, `LEGAL_LINK_LABELS`, `LEGAL_LINK_IDS` : libellés courts uniques des liens légaux du pied de sidebar (CGU, Confidentialité, Mentions légales, Cookies, Vos droits ; fr/en/es), à utiliser dans toutes les apps.

### 3.22.1
- `Sidebar` : pied légal sur 3 liens par ligne au maximum (5 liens = 3 + 2).

### 3.22.0
- `Textarea` : pleine largeur, 3 lignes par défaut (`rows`), poignée verticale, `autoGrow` / `maxRows`, mêmes bordure/rayon/marges que `Input`, `ref` transmis.
- `DatePicker` : saisie clavier plus tolérante (`4/11/26`, `04.11.2026`, ISO), validation à Entrée / perte de focus, bordure rouge si invalide, vidage = `onChange("")`, flèche bas ouvre le calendrier. Nouveaux : `TimePicker` (heure saisissable + liste de créneaux) et `DateTimePicker`.
- Calendrier : dates et heures de l'événement via `DatePicker` / `TimePicker`, saisie directe d'une date dans le sélecteur de période.
- `Modal` : Entrée dans un `<textarea>` n'envoie plus la modale.
- `Sidebar` : prop `legalLinks` (pied de page unifié, « Volcanium » vers https://volcanium.eu), plus de lien englobant tout le pied.
- Aperçu de fichiers : `FilePreviewModal`, `FilePreviewStrip`, `MessageAttachments`, `canPreviewMime` ; `FilePicker` (`previewFiles`) et `MessageComposer` (`attachments`) affichent les fichiers en attente.


## Licence / License
MIT © 2026 [Volcanium Studio](https://volcanium.eu). Vous pouvez cloner, modifier et utiliser cette bibliothèque, y compris à des fins commerciales, à condition de **mentionner l'auteur original : Volcanium Studio et volcanium.eu** (conservez le fichier `LICENSE` ou l'avis de copyright dans vos copies). / You may clone, modify and use this library, including commercially, provided you **credit the original author: Volcanium Studio and volcanium.eu** (keep the `LICENSE` file or copyright notice in your copies).
