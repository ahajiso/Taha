#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
backup_dir=${1:-"$HOME/Documents/Sauvegardes-Taha"}
mkdir -p "$backup_dir"
backup_file="$backup_dir/taha-$(date -u +%Y%m%dT%H%M%SZ).dump"
backup_temp=$(mktemp "$backup_dir/.taha-backup.XXXXXX")
trap 'rm -f "$backup_temp"' EXIT
compose=(docker compose -f compose.yaml -f deploy/compose.proxy.yaml)
backup_database=$("${compose[@]}" exec -T taha-api node -p 'process.env.PGDATABASE')
"${compose[@]}" exec -T taha-db pg_dump -U taha --dbname="$backup_database" --format=custom > "$backup_temp"
# pg_restore verifies that PostgreSQL can read the archive before retaining it.
"${compose[@]}" exec -T taha-db pg_restore --list < "$backup_temp" > /dev/null
ln "$backup_temp" "$backup_file"
printf 'Sauvegarde créée : %s\n' "$backup_file"
