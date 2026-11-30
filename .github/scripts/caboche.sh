#!/usr/bin/env bash
# Caboche (caboche.jimmybomy.fr) sur le VPS.
# Usage : caboche.sh diagnostic | installer | mettre-a-jour
set -euo pipefail
MODE="${1:-diagnostic}"

diagnostic() {
  echo "=== Système ==="; . /etc/os-release; echo "$PRETTY_NAME"; uname -r
  echo "=== Node ==="; command -v node && node -v || echo "pas de node"; command -v npm && npm -v || true
  echo "=== Ports en écoute ==="; ss -ltnp | sed 's/users:.*//' 
  echo "=== nginx ==="; nginx -v 2>&1; ls -la /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null || true
  echo "=== Blocs server (listen, server_name, certificats) ==="
  nginx -T 2>/dev/null | grep -nE '^\s*(# configuration file|server_name|listen|ssl_certificate|proxy_pass|include\s+/etc/letsencrypt)' || true
  echo "=== Certbot ==="; command -v certbot && certbot certificates 2>/dev/null | grep -E 'Certificate Name|Domains|Expiry' || echo "pas de certbot"
  echo "=== Dossiers ==="; ls -la /var/www /srv 2>/dev/null || true
  echo "=== Services caboche ==="; systemctl status caboche --no-pager 2>&1 | head -5 || true
  echo "=== DNS ==="; getent hosts caboche.jimmybomy.fr || echo "caboche.jimmybomy.fr ne résout pas encore"
  echo "=== Disque et mémoire ==="; df -h / | tail -1; free -m | head -2
}

case "$MODE" in
  diagnostic) diagnostic ;;
  *) echo "::error::mode inconnu : $MODE"; exit 1 ;;
esac
