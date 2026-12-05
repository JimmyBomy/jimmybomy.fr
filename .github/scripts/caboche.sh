#!/usr/bin/env bash
# Caboche (caboche.jimmybomy.fr) sur le VPS.
# Usage : caboche.sh diagnostic | installer | mettre-a-jour
set -euo pipefail
MODE="${1:-diagnostic}"

diagnostic() {
  echo "=== Système ==="; . /etc/os-release; echo "$PRETTY_NAME"; uname -r
  echo "=== Node ==="; command -v node && node -v || echo "pas de node"; command -v npm && npm -v || true
  # Journaux des Actions publics : on ne liste pas les ports du serveur,
  # on dit seulement si celui de Caboche répond.
  echo "=== Port de Caboche ==="; ss -ltn | grep -q ':3200 ' && echo "3200 : en écoute" || echo "3200 : libre"
  echo "=== nginx ==="; nginx -v 2>&1; ls /etc/nginx/sites-enabled 2>/dev/null | grep -i caboche || echo "pas de site caboche dans sites-enabled"
  echo "=== Blocs server (listen, server_name, certificats) ==="
  nginx -T 2>/dev/null | grep -nE '^\s*(server_name|proxy_pass)\b.*caboche|proxy_pass.*:3200' || true
  echo "=== Certbot ==="; command -v certbot && certbot certificates 2>/dev/null | grep -E 'Certificate Name|Domains|Expiry' || echo "pas de certbot"
  echo "=== Dossier ==="; ls -d /var/www/caboche* /srv/caboche* 2>/dev/null || echo "pas de dossier caboche"
  echo "=== Services caboche ==="; systemctl status caboche --no-pager 2>&1 | head -5 || true
  echo "=== DNS ==="; getent hosts caboche.jimmybomy.fr || echo "caboche.jimmybomy.fr ne résout pas encore"
  echo "=== Disque et mémoire ==="; df -h / | tail -1; free -m | head -2
}

NODE_DIR=/opt/node22
APP=/srv/caboche/app
SITE=/etc/nginx/sites-available/caboche.jimmybomy.fr

node22() {
  if [ -x "$NODE_DIR/bin/node" ] && "$NODE_DIR/bin/node" -v | grep -q '^v22\.'; then
    echo "Node déjà là : $("$NODE_DIR/bin/node" -v)"; return
  fi
  # Node 22 à part dans /opt : le Node 20 du système et les autres services ne bougent pas.
  local base=https://nodejs.org/dist/latest-v22.x tmp
  tmp=$(mktemp -d)
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  local file; file=$(grep -oE 'node-v22\.[0-9.]+-linux-x64\.tar\.xz' "$tmp/SHASUMS256.txt" | head -1)
  curl -fsSL "$base/$file" -o "$tmp/$file"
  (cd "$tmp" && grep " $file\$" SHASUMS256.txt | sha256sum -c -)
  rm -rf "$NODE_DIR"; mkdir -p "$NODE_DIR"
  tar -xJf "$tmp/$file" -C "$NODE_DIR" --strip-components=1
  rm -rf "$tmp"
  echo "Node installé : $("$NODE_DIR/bin/node" -v)"
}

installer() {
  if ss -ltn | grep -q ':3200 ' && ! systemctl is-active -q caboche; then
    echo "::error::le port 3200 est déjà pris par autre chose"; exit 1
  fi
  node22
  id caboche >/dev/null 2>&1 || useradd --system --home-dir /srv/caboche --create-home --shell /usr/sbin/nologin caboche
  if [ ! -d "$APP/.git" ]; then
    runuser -u caboche -- git clone https://github.com/JimmyBomy/caboche "$APP"
  fi

  # Certificat d'origine (Cloudflare présente le vrai certificat aux joueurs), comme pour jimmybomy.fr.
  if [ ! -f /etc/ssl/certs/caboche-selfsigned.crt ]; then
    openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
      -subj "/CN=caboche.jimmybomy.fr" -addext "subjectAltName=DNS:caboche.jimmybomy.fr" \
      -keyout /etc/ssl/private/caboche-selfsigned.key -out /etc/ssl/certs/caboche-selfsigned.crt
    chmod 600 /etc/ssl/private/caboche-selfsigned.key
  fi

  install -m 644 "$APP/deploy/caboche.service" /etc/systemd/system/caboche.service
  systemctl daemon-reload
  systemctl enable caboche
  "$APP/deploy/mettre-a-jour.sh"

  install -m 644 "$APP/deploy/nginx-caboche.conf" "$SITE"
  ln -sf "$SITE" /etc/nginx/sites-enabled/caboche.jimmybomy.fr
  if nginx -t; then
    systemctl reload nginx
  else
    rm -f /etc/nginx/sites-enabled/caboche.jimmybomy.fr
    echo "::error::nginx refuse la config : site caboche retiré, rien d'autre n'a changé"; exit 1
  fi
  verifier
}

verifier() {
  echo "=== Service ==="; systemctl is-active caboche; systemctl show caboche -p NRestarts -p Environment
  echo "=== Via nginx (HTTPS local) ==="
  curl -sk --resolve caboche.jimmybomy.fr:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://caboche.jimmybomy.fr/
  curl -sk --resolve caboche.jimmybomy.fr:443:127.0.0.1 'https://caboche.jimmybomy.fr/socket.io/?EIO=4&transport=polling' | head -c 120; echo
  echo "=== jimmybomy.fr toujours là ==="
  curl -sk --resolve jimmybomy.fr:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://jimmybomy.fr/
}

case "$MODE" in
  diagnostic) diagnostic ;;
  installer) installer ;;
  mettre-a-jour) node22; "$APP/deploy/mettre-a-jour.sh"; verifier ;;
  *) echo "::error::mode inconnu : $MODE"; exit 1 ;;
esac
