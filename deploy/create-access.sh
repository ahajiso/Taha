#!/usr/bin/env bash
# Run on the Mac mini. Credentials are never passed as process arguments.
set -euo pipefail
cd "$(dirname "$0")/.."
users_file=deploy/secrets/access-users.caddy
if [[ -e "$users_file" ]]; then
  printf 'Un accès existe déjà dans %s. Il est conservé.\n' "$users_file"
  exit 1
fi
if ! command -v docker >/dev/null 2>&1; then
  printf 'Installez et démarrez Docker Desktop avant de continuer.\n' >&2
  exit 1
fi
docker info >/dev/null
printf 'Identifiant pour accéder au site : parent\n'
IFS= read -r -s -p 'Choisissez un mot de passe (12 caractères minimum) : ' access_password
printf '\n'
if (( ${#access_password} < 12 )); then
  printf 'Le mot de passe doit contenir au moins 12 caractères.\n' >&2
  exit 1
fi
IFS= read -r -s -p 'Confirmez le mot de passe : ' access_confirmation
printf '\n'
if [[ "$access_password" != "$access_confirmation" ]]; then
  printf 'Les deux saisies sont différentes.\n' >&2
  exit 1
fi
# Caddy reads a piped password from stdin and writes only its bcrypt hash to stdout.
access_hash=$(printf '%s\n' "$access_password" | docker run --rm -i --entrypoint caddy caddy:2.10.2-alpine hash-password)
unset access_password access_confirmation
if [[ "$access_hash" != \$2* ]]; then
  printf 'La génération du mot de passe a échoué. Aucun accès n’a été enregistré.\n' >&2
  exit 1
fi
umask 077
mkdir -p deploy/secrets
# Refuse to clobber a file created by another invocation in the meantime.
(set -o noclobber; printf 'parent %s\n' "$access_hash" > "$users_file")
printf 'Accès créé. Conservez votre mot de passe dans votre gestionnaire de mots de passe.\n'
printf 'Démarrage : docker compose -f compose.yaml -f deploy/compose.proxy.yaml up -d --build\n'
