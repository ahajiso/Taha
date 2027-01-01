#!/usr/bin/env bash
# Prépare le bouton « Envoyer à la télé » : note dans .env l'adresse que la télé doit ouvrir, puis relance l'appli.
#   bash deploy/ouvrir-tele.sh                 la télé de la maison, sur le même réseau que le Mac
#   bash deploy/ouvrir-tele.sh 192.168.1.20    la même chose, en imposant l'adresse du Mac
#   bash deploy/ouvrir-tele.sh --internet      une télé n'importe où : lien secret, par Tailscale Funnel
#   bash deploy/ouvrir-tele.sh --fermer        plus rien sur Internet ni sur le réseau de la maison
set -euo pipefail
cd "$(dirname "$0")/.."
touch .env
value() { sed -n "s/^$1=//p" .env | tail -1; }
# Remplace les réglages de la télé (sauf les ports) par les lignes données.
settings() {
  local new
  new="$(mktemp .env.XXXXXX)"
  { grep -v '^TAHA_TV_BIND=\|^TAHA_TV_ADRESSE=\|^TAHA_TV_CLE=' .env || true; } > "$new"
  # Une dernière ligne sans retour à la ligne ne doit pas se coller à la suivante.
  [[ ! -s "$new" || -z "$(tail -c 1 "$new")" ]] || printf '\n' >> "$new"
  [[ $# == 0 ]] || printf '%s\n' "$@" >> "$new"
  cat "$new" > .env
  rm -f "$new"
}
restart() { [[ "${TAHA_SANS_RELANCE:-}" == 1 ]] || docker compose -f compose.yaml up -d --build --wait; }
tailscale_cli() {
  if command -v tailscale >/dev/null; then tailscale "$@"; else /Applications/Tailscale.app/Contents/MacOS/Tailscale "$@"; fi
}

case "${1:-}" in
--internet)
  name="$(tailscale_cli status --json | sed -n 's/.*"DNSName": *"\([^"]*\)\.".*/\1/p' | head -1)"
  [[ "$name" == *.ts.net ]] || { printf 'Nom Tailscale du Mac introuvable. Vérifiez que Tailscale est connecté.\n' >&2; exit 1; }
  # Une clé neuve à chaque fois : relancer ce script annule les anciens liens.
  key="$(openssl rand -hex 24)"
  chmod 600 .env
  settings "TAHA_TV_BIND=$(value TAHA_TV_BIND)" "TAHA_TV_ADRESSE=https://$name:10000/?cle=$key" "TAHA_TV_CLE=$key"
  restart
  port="$(value TAHA_TV_PUBLIC_PORT)"
  tailscale_cli funnel --bg --https=10000 "http://127.0.0.1:${port:-8789}"
  printf 'Écran télé ouvert sur Internet, avec un lien secret. Pour tout refermer : bash deploy/ouvrir-tele.sh --fermer\n'
  ;;
--fermer)
  tailscale_cli funnel --https=10000 off || printf 'Aucun accès Internet à fermer, ou Tailscale ne répond pas.\n' >&2
  settings
  restart
  printf 'Écran télé fermé : il ne s’ouvre plus que par l’adresse habituelle du site.\n'
  ;;
*)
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
  # Retour au réseau de la maison : le lien Internet ne doit pas rester ouvert.
  [[ -z "$(value TAHA_TV_CLE)" ]] || tailscale_cli funnel --https=10000 off
  port="$(value TAHA_TV_PORT)"
  address="http://$ip:${port:-8788}"
  settings TAHA_TV_BIND=0.0.0.0 "TAHA_TV_ADRESSE=$address"
  restart
  printf 'Écran télé réglé sur %s\n' "$address"
  ;;
esac
