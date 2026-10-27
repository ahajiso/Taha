#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash deploy/create-database-secret.sh
if [[ ! -e deploy/secrets/access-users.caddy ]]; then
  bash deploy/create-access.sh
else
  test -s deploy/secrets/access-users.caddy || { printf 'Le fichier d’accès existant est vide ; vérifiez-le avant de continuer.\n' >&2; exit 1; }
  printf 'Accès au site existant conservé.\n'
fi
