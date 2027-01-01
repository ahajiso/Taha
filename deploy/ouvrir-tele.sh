#!/usr/bin/env bash
# Ouvre l'écran télé au réseau de la maison et note l'adresse du Mac, pour le bouton « Envoyer à la télé ».
# À relancer si l'adresse du Mac change. Une adresse peut être imposée : bash deploy/ouvrir-tele.sh 192.168.1.20
set -euo pipefail
cd "$(dirname "$0")/.."
ip="${1:-}"
if [[ -z "$ip" ]]; then
  main="$(route -n get default 2>/dev/null | awk '/interface:/ {print $2}' || true)"
  for card in $main en0 en1; do
    [[ "$card" == en* ]] || continue
    ip="$(ipconfig getifaddr "$card" 2>/dev/null || true)"
    [[ -z "$ip" ]] || break
  done
fi
[[ "$ip" =~ ^[0-9]+(\.[0-9]+){3}$ ]] || { printf 'Adresse du Mac introuvable. Relancez avec son adresse : bash deploy/ouvrir-tele.sh 192.168.1.20\n' >&2; exit 1; }
touch .env
port="$(sed -n 's/^TAHA_TV_PORT=//p' .env | tail -1)"
address="http://$ip:${port:-8788}"
new="$(mktemp .env.XXXXXX)"
trap 'rm -f "$new"' EXIT
{ grep -v '^TAHA_TV_BIND=\|^TAHA_TV_ADRESSE=' .env || true; } > "$new"
# Une dernière ligne sans retour à la ligne ne doit pas se coller à la suivante.
[[ ! -s "$new" || -z "$(tail -c 1 "$new")" ]] || printf '\n' >> "$new"
printf 'TAHA_TV_BIND=0.0.0.0\nTAHA_TV_ADRESSE=%s\n' "$address" >> "$new"
cat "$new" > .env
printf 'Écran télé réglé sur %s\n' "$address"
[[ "${TAHA_SANS_RELANCE:-}" == 1 ]] || docker compose -f compose.yaml up -d --build --wait
