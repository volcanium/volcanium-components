#!/usr/bin/env bash
# Publie @volcanium/volcanium-components sur GitHub Packages : verifie, teste, construit, commite, tague, pousse, publie.
# Le jeton est demande EN CACHE (rien d'affiche, rien d'ecrit, jamais en argument).
# Jeton : classic, case `write:packages` (https://github.com/settings/tokens/new). A SUPPRIMER apres.
# Usage : ./scripts/publish.sh            (version lue dans package.json)
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="$(node -p "require('./package.json').version")"
TAG="v$VERSION"
BRANCH="$(git branch --show-current)"
echo "Paquet : @volcanium/volcanium-components $VERSION (branche $BRANCH, tag $TAG)"

[ "$BRANCH" = "main" ] || { echo "Branche attendue : main (tu es sur $BRANCH)."; exit 1; }
git rev-parse -q --verify "refs/tags/$TAG" >/dev/null && { echo "Le tag $TAG existe deja : change la version dans package.json."; exit 1; }
git fetch -q origin
[ "$(git rev-list --count HEAD..origin/main)" = "0" ] || { echo "origin/main a des commits que tu n'as pas : fais d'abord un pull."; exit 1; }

echo; echo "--- Changements qui partiront dans la version (hors .DS_Store) :"
git status --short | grep -v '\.DS_Store' || true
echo
read -rp "Publier $VERSION avec TOUS ces changements ? (o/N) " ok
[ "$ok" = "o" ] || { echo "Annule."; exit 1; }

echo "--- Tests"; npm test --silent
echo "--- Build"; npm run build --silent

read -rsp "Colle ton jeton GitHub (write:packages, rien ne s'affiche), puis Entree : " NODE_AUTH_TOKEN
echo
[ -n "$NODE_AUTH_TOKEN" ] || { echo "Jeton vide."; exit 1; }
export NODE_AUTH_TOKEN
RC="$(mktemp)"; trap 'rm -f "$RC"' EXIT
# La ligne ne contient pas le jeton : npm lit la variable d'environnement.
printf '%s\n' '@volcanium:registry=https://npm.pkg.github.com' '//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}' > "$RC"

echo "--- Publication (avant tout commit : si elle echoue, rien n'est pousse)"
npm publish --userconfig "$RC" --access restricted

echo "--- Commit, tag, push"
git add -A -- . ':!.DS_Store'
git commit -q -m "Version $VERSION : selecteur de langue (LanguageSwitcher, langue partagee) et Volcanium IA (AiProvider, AiLauncher, contexte de page)"
git tag "$TAG"
git push origin main
git push origin "$TAG"

echo
echo "Publie : $VERSION. Pense a SUPPRIMER le jeton : https://github.com/settings/tokens"
