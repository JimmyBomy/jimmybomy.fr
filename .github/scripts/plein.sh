#!/usr/bin/env bash
# Où part mon plein (oupartmonplein.fr) sur le VPS.
# Usage : plein.sh diagnostic | cle | installer | mettre-a-jour | restaurer | verifier
set -euo pipefail
MODE="${1:-diagnostic}"

diagnostic() {
  echo "=== Système ==="; . /etc/os-release; echo "$PRETTY_NAME"; uname -r
  echo "=== Node ==="; command -v node && node -v || echo "pas de node système"; ls -d /opt/node* 2>/dev/null || true
  echo "=== Ports en écoute ==="; ss -ltnp | sed 's/users:.*//'
  echo "=== nginx ==="; nginx -v 2>&1; ls -la /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null || true
  nginx -T 2>/dev/null | grep -nE '^\s*(# configuration file|server_name|listen|ssl_certificate|proxy_pass|return|root)\b' || true
  echo "=== Apache ==="; command -v apache2ctl >/dev/null && apache2ctl -S 2>&1 | head -30 || echo "pas d'Apache"
  echo "=== Certbot ==="; command -v certbot && certbot certificates 2>/dev/null | grep -E 'Certificate Name|Domains|Expiry' || echo "pas de certbot"
  echo "=== Pare-feu ==="; command -v ufw >/dev/null && ufw status | head -20 || echo "pas d'ufw"
  echo "=== fail2ban, cron, unattended ==="; systemctl is-active fail2ban 2>&1 || true; command -v crontab || echo "pas de cron"; systemctl is-enabled unattended-upgrades 2>&1 || true
  echo "=== Dossiers ==="; ls -la /var/www /srv 2>/dev/null || true; id plein 2>&1 || true
  echo "=== DNS ==="; getent hosts oupartmonplein.fr || true
  echo "=== Disque et mémoire ==="; df -h / | tail -1; free -m | head -2; nproc
}

case "$MODE" in
  diagnostic) diagnostic ;;
  *) echo "::error::mode pas encore prêt : $MODE"; exit 1 ;;
esac
