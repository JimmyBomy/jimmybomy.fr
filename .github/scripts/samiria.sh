#!/usr/bin/env bash
# Samiria (samiria.jimmybomy.fr) sur le VPS. Même schéma que caboche.sh.
# Usage : samiria.sh diagnostic | installer | mettre-a-jour
# Le dépôt JimmyBomy/samiria est privé : le VPS le lit avec une clé de déploiement en lecture seule.
set -euo pipefail
MODE="${1:-diagnostic}"

NODE_DIR=/opt/node22
HOME_DIR=/srv/samiria
APP=$HOME_DIR/app
KEY=$HOME_DIR/.ssh/id_ed25519
SITE=/etc/nginx/sites-available/samiria.jimmybomy.fr
PORT=3471

diagnostic() {
  echo "=== Node ==="; [ -x "$NODE_DIR/bin/node" ] && "$NODE_DIR/bin/node" -v || echo "pas de Node 22 dans $NODE_DIR"
  echo "=== Port $PORT ==="; ss -ltnp | grep ":$PORT " || echo "libre"
  echo "=== Service samiria ==="; systemctl status samiria --no-pager 2>&1 | head -5 || true
  echo "=== Clé de déploiement ==="; [ -f "$KEY.pub" ] && cat "$KEY.pub" || echo "pas encore créée"
  echo "=== DNS ==="; getent hosts samiria.jimmybomy.fr || echo "samiria.jimmybomy.fr ne résout pas encore"
  echo "=== Disque et mémoire ==="; df -h / | tail -1; free -m | head -2
  echo "=== HTTPS local ==="; curl -sk --resolve samiria.jimmybomy.fr:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://samiria.jimmybomy.fr/ || true
  # Dépôt public : seulement les arrêts/démarrages et les erreurs, textes entre guillemets masqués.
  echo "=== Journal (arrêts et erreurs, 4 h) ==="
  journalctl -u samiria --since "-4h" --no-pager -o short-iso 2>/dev/null \
    | grep -E 'Error|error|    at |exited|Failed|Started|Stopping|Stopped|status=|killed|oom|heap' \
    | sed -E "s/\"[^\"]*\"/\"…\"/g; s/'[^']*'/'…'/g" | tail -n 60 || true
  echo "=== Processus node (CPU, mémoire) ==="; ps -o pid,etime,%cpu,%mem,rss,cmd -C node 2>/dev/null | cut -c1-120 || true
  echo "=== Unité systemd ==="; systemctl show samiria -p MemoryMax -p MemoryCurrent -p WatchdogUSec -p NRestarts -p RuntimeMaxUSec 2>/dev/null || true
  echo "=== Temps de réponse (local, via nginx) ==="
  for u in / /api/version '/socket.io/?EIO=4&transport=polling'; do
    curl -sk --max-time 8 --resolve samiria.jimmybomy.fr:443:127.0.0.1 -o /dev/null -w "$u %{http_code} %{time_total}s\n" "https://samiria.jimmybomy.fr$u" || echo "$u : pas de réponse en 8 s"
  done
  js=$(curl -sk --max-time 8 --resolve samiria.jimmybomy.fr:443:127.0.0.1 https://samiria.jimmybomy.fr/ | grep -o '/[a-z/]*main-[a-z0-9]*\.js' | head -1)
  [ -n "$js" ] && curl -sk --max-time 8 --resolve samiria.jimmybomy.fr:443:127.0.0.1 -o /dev/null -w "$js %{http_code} %{size_download}o %{time_total}s\n" "https://samiria.jimmybomy.fr$js" || echo "pas de main.js trouvé"
  echo "=== Direct sur le port $PORT ==="; curl -s --max-time 8 -o /dev/null -w "%{http_code} %{time_total}s\n" "http://127.0.0.1:$PORT/" || echo "pas de réponse en 8 s"
  echo "=== nginx ==="; nginx -t 2>&1 | tail -2; systemctl is-active nginx
  echo "=== OOM noyau ==="; journalctl -k --since "-4h" --no-pager 2>/dev/null | grep -i -E 'out of memory|oom-kill' | tail -n 5 || true
}

node22() {
  if [ -x "$NODE_DIR/bin/node" ] && "$NODE_DIR/bin/node" -v | grep -q '^v22\.'; then
    echo "Node déjà là : $("$NODE_DIR/bin/node" -v)"; return
  fi
  local base=https://nodejs.org/dist/latest-v22.x tmp file
  tmp=$(mktemp -d)
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  file=$(grep -oE 'node-v22\.[0-9.]+-linux-x64\.tar\.xz' "$tmp/SHASUMS256.txt" | head -1)
  curl -fsSL "$base/$file" -o "$tmp/$file"
  (cd "$tmp" && grep " $file\$" SHASUMS256.txt | sha256sum -c -)
  rm -rf "$NODE_DIR"; mkdir -p "$NODE_DIR"
  tar -xJf "$tmp/$file" -C "$NODE_DIR" --strip-components=1
  rm -rf "$tmp"
  echo "Node installé : $("$NODE_DIR/bin/node" -v)"
}

cle() {
  id samiria >/dev/null 2>&1 || useradd --system --home-dir "$HOME_DIR" --create-home --shell /usr/sbin/nologin samiria
  install -d -m 700 -o samiria -g samiria "$HOME_DIR/.ssh"
  if [ ! -f "$KEY" ]; then
    runuser -u samiria -- ssh-keygen -q -t ed25519 -N '' -C 'vps samiria' -f "$KEY"
  fi
  if ! grep -q '^github.com ' "$HOME_DIR/.ssh/known_hosts" 2>/dev/null; then
    ssh-keyscan -t ed25519 github.com 2>/dev/null | runuser -u samiria -- tee -a "$HOME_DIR/.ssh/known_hosts" >/dev/null
  fi
}

# Met la config nginx du jeu à jour ; si nginx la refuse, l'ancienne est remise telle quelle.
nginx_maj() {
  [ -f "$APP/deploy/nginx-samiria.conf" ] || return 0
  if cmp -s "$APP/deploy/nginx-samiria.conf" "$SITE"; then echo "nginx : config déjà à jour"; return 0; fi
  cp -a "$SITE" "$SITE.avant" 2>/dev/null || true
  install -m 644 "$APP/deploy/nginx-samiria.conf" "$SITE"
  if nginx -t 2>&1 | tail -2; [ "${PIPESTATUS[0]}" -eq 0 ]; then
    systemctl reload nginx && echo "nginx : config mise à jour et rechargée"
  else
    [ -f "$SITE.avant" ] && mv -f "$SITE.avant" "$SITE"
    echo "::warning::nginx refuse la nouvelle config : l'ancienne est remise, rien n'est rechargé"
  fi
}

installer() {
  if ss -ltn | grep -q ":$PORT " && ! systemctl is-active -q samiria; then
    echo "::error::le port $PORT est déjà pris par autre chose"; exit 1
  fi
  node22
  cle
  if [ ! -d "$APP/.git" ]; then
    if ! runuser -u samiria -- git clone git@github.com:JimmyBomy/samiria.git "$APP"; then
      echo "::warning::GitHub refuse la clé du VPS. Ajoute cette clé dans JimmyBomy/samiria > Settings > Deploy keys (lecture seule), puis relance « installer » :"
      cat "$KEY.pub"
      exit 1
    fi
  fi

  # Certificat d'origine (Cloudflare présente le vrai certificat aux joueurs), comme pour Caboche.
  if [ ! -f /etc/ssl/certs/samiria-selfsigned.crt ]; then
    openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
      -subj "/CN=samiria.jimmybomy.fr" -addext "subjectAltName=DNS:samiria.jimmybomy.fr" \
      -keyout /etc/ssl/private/samiria-selfsigned.key -out /etc/ssl/certs/samiria-selfsigned.crt
    chmod 600 /etc/ssl/private/samiria-selfsigned.key
  fi

  install -m 644 "$APP/deploy/samiria.service" /etc/systemd/system/samiria.service
  systemctl daemon-reload
  systemctl enable samiria
  "$APP/deploy/mettre-a-jour.sh"

  install -m 644 "$APP/deploy/nginx-samiria.conf" "$SITE"
  ln -sf "$SITE" /etc/nginx/sites-enabled/samiria.jimmybomy.fr
  if nginx -t; then
    systemctl reload nginx
  else
    rm -f /etc/nginx/sites-enabled/samiria.jimmybomy.fr
    echo "::error::nginx refuse la config : site samiria retiré, rien d'autre n'a changé"; exit 1
  fi
  verifier
}

verifier() {
  echo "=== Service ==="; systemctl is-active samiria; systemctl show samiria -p NRestarts
  echo "=== Via nginx (HTTPS local) ==="
  curl -sk --resolve samiria.jimmybomy.fr:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://samiria.jimmybomy.fr/
  curl -sk --resolve samiria.jimmybomy.fr:443:127.0.0.1 'https://samiria.jimmybomy.fr/socket.io/?EIO=4&transport=polling' | head -c 120; echo
  echo "=== jimmybomy.fr et caboche toujours là ==="
  curl -sk --resolve jimmybomy.fr:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://jimmybomy.fr/
  curl -sk --resolve caboche.jimmybomy.fr:443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://caboche.jimmybomy.fr/
}

case "$MODE" in
  diagnostic) diagnostic ;;
  installer) installer ;;
  mettre-a-jour) node22; "$APP/deploy/mettre-a-jour.sh"; nginx_maj; verifier ;;
  *) echo "::error::mode inconnu : $MODE"; exit 1 ;;
esac
