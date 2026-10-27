#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p deploy/secrets
if [[ -e deploy/secrets/database-password ]]; then
  test -s deploy/secrets/database-password || { printf 'Le fichier PostgreSQL existant est vide ; vérifiez-le avant de continuer.\n' >&2; exit 1; }
  printf 'Configuration PostgreSQL existante conservée.\n'
else
  (set -o noclobber; openssl rand -hex 32 > deploy/secrets/database-password)
  printf 'Mot de passe interne PostgreSQL généré.\n'
fi
