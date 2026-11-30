#!/usr/bin/env bash
# Entretien du VPS, lancé en root par .github/workflows/vps-entretien.yml (bash -s -- <mode>).
#   enquete          : LECTURE SEULE. Qui consomme le réseau et la mémoire. Le détail est chiffré
#                      (certificat charge-vps-cert.pem) car les journaux de l'Action sont publics.
#   pm2-demarrage    : vérifie qu'Où part mon plein repart après un redémarrage du serveur
#                      (service activé + liste pm2 sauvegardée). Ne redémarre pas le site.
#   journal-par-site : ajoute le nom du site et le temps de réponse dans le journal nginx.
#                      Sauvegarde, nginx -t, rechargement sans coupure, retour arrière si erreur.
set -u
export LC_ALL=C
MODE=${1:-enquete}

enquete() {
  local CERT; CERT=$(mktemp)
  printf '%s' "${1:-}" | base64 -d > "$CERT"   # certificat public passé en argument (base64)
  local OUT; OUT=$(mktemp)
  {
    echo "=== Réseau : débit actuel sur 30 s ==="
    local IF; IF=$(awk -F'[: ]+' 'NR>2 && $2!="lo"{print $2, $3+$11}' /proc/net/dev | sort -k2 -nr | head -n1 | cut -d' ' -f1)
    local a b; a=$(awk -v i="$IF" -F'[: ]+' '$2==i{print $3, $11}' /proc/net/dev); sleep 30
    b=$(awk -v i="$IF" -F'[: ]+' '$2==i{print $3, $11}' /proc/net/dev)
    echo "$IF $a / $b" | awk '{printf "interface %s : reçu %.1f Mo/s, envoyé %.2f Mo/s\n", $1, ($5-$2)/30/1e6, ($6-$3)/30/1e6}'
    cat /proc/net/dev
    command -v vnstat >/dev/null && vnstat -d 2>/dev/null | tail -n 12
    echo; echo "=== Connexions TCP établies (octets reçus par connexion) ==="
    ss -tinpH state established 2>/dev/null | paste - - | head -n 200
    echo; echo "=== UDP ==="; ss -uanpH 2>/dev/null | head -n 50
    echo; echo "=== Ports en écoute ==="; ss -ltnupH
    echo; echo "=== Processus (mémoire) ==="; ps -eo pid,user,lstart,rss,pcpu,args --sort=-rss | head -n 25
    echo; echo "=== Processus python : détail ==="
    for p in $(pgrep -f python); do
      echo "--- pid $p"; tr '\0' ' ' < /proc/$p/cmdline; echo
      echo "user: $(stat -c %U /proc/$p) cwd: $(readlink /proc/$p/cwd) exe: $(readlink /proc/$p/exe)"
      ps -o lstart=,etime= -p "$p"
      grep -E 'rchar|wchar|read_bytes|write_bytes' /proc/$p/io 2>/dev/null
      echo "parent: $(ps -o ppid=,args= -p "$(ps -o ppid= -p "$p" | tr -d ' ')" 2>/dev/null)"
      systemctl status "$p" --no-pager 2>/dev/null | head -n 5
      ls -l /proc/$p/fd 2>/dev/null | grep -vE 'pipe|socket|/dev/' | head -n 20
    done
    echo; echo "=== Tâches planifiées ==="
    for u in $(cut -d: -f1 /etc/passwd); do c=$(crontab -l -u "$u" 2>/dev/null | grep -v '^#'); [ -n "$c" ] && echo "[$u]" && echo "$c"; done
    ls /etc/cron.d 2>/dev/null; grep -hv '^#' /etc/cron.d/* 2>/dev/null | grep . | head -n 30
    systemctl list-timers --all --no-pager | head -n 30
    echo; echo "=== Services actifs ==="; systemctl list-units --type=service --state=running --no-legend --no-pager
    command -v docker >/dev/null && { echo "=== docker ==="; docker ps 2>/dev/null; }
    echo; echo "=== Comptes avec shell, connexions récentes ==="
    grep -vE 'nologin|false|sync$' /etc/passwd
    last -n 25 -a 2>/dev/null; lastb -n 10 2>/dev/null | head -n 10
    for f in /root/.ssh/authorized_keys /home/*/.ssh/authorized_keys; do [ -f "$f" ] && { echo "$f :"; ssh-keygen -lf "$f" 2>/dev/null; }; done
    echo; echo "=== SSH : tentatives 7 jours ==="
    journalctl -u ssh -u sshd --since -7d --no-pager -q 2>/dev/null | grep -cE 'Failed|Invalid user'
    journalctl -u ssh -u sshd --since -7d --no-pager -q 2>/dev/null | grep -E 'Accepted' | tail -n 20
    echo; echo "=== Journal : qui écrit le plus (7 jours) ==="
    journalctl --since -7d --no-pager -q -o json --output-fields=_SYSTEMD_UNIT,SYSLOG_IDENTIFIER 2>/dev/null \
      | grep -oE '"(_SYSTEMD_UNIT|SYSLOG_IDENTIFIER)":"[^"]*"' | sort | uniq -c | sort -nr | head -n 15
    echo; echo "=== Fichiers récents dans /tmp, /var/tmp, /dev/shm ==="
    find /tmp /var/tmp /dev/shm -xdev -type f -mtime -10 -printf '%TY-%Tm-%Td %s %u %p\n' 2>/dev/null | sort -r | head -n 30
    echo; echo "=== Gros fichiers récents (> 200 Mo, 10 jours) ==="
    find / -xdev -type f -size +200M -mtime -10 -printf '%TY-%Tm-%Td %s %u %p\n' 2>/dev/null | head -n 20
  } > "$OUT" 2>&1
  echo "Enquête terminée ($(wc -l < "$OUT") lignes). Détail chiffré ci-dessous."
  echo "-----DEBUT-ENQUETE-----"
  gzip -c "$OUT" | openssl smime -encrypt -aes256 -binary -outform PEM "$CERT"
  echo "-----FIN-ENQUETE-----"
  rm -f "$OUT" "$CERT"
}

pm2_demarrage() {
  local U=pm2-plein DUMP=/home/plein/.pm2/dump.pm2
  echo "Service $U : $(systemctl is-enabled $U 2>&1), $(systemctl is-active $U 2>&1)"
  systemctl cat $U 2>/dev/null | grep -E '^(ExecStart|PIDFile|User|Type)='
  if [ "$(systemctl is-enabled $U 2>/dev/null)" != enabled ]; then
    systemctl enable -q $U && echo "→ service activé au démarrage."
  fi
  if [ -f "$DUMP" ] && grep -q '"plein-web"' "$DUMP"; then
    echo "Liste pm2 sauvegardée : $(grep -o '"name":"[^"]*"' "$DUMP" | cut -d'"' -f4 | tr '\n' ' ')"
  else
    (cd /home/plein && timeout 60 runuser -u plein -- env PATH="/opt/node24/bin:$PATH" HOME=/home/plein pm2 save >/dev/null) \
      && echo "→ liste pm2 sauvegardée."
  fi
  echo "PID du démon pm2 : $(cat /home/plein/.pm2/pm2.pid 2>/dev/null)"
  echo "Au démarrage du serveur, systemd lance « pm2 resurrect » pour l'utilisateur plein, qui relance plein-web."
  echo "Le service apparaît « inactive » tant que pm2 a été lancé à la main ; le site tourne quand même."
}

journal_par_site() {
  local CONF=/etc/nginx/nginx.conf BAK
  if grep -q 'log_format parsite' "$CONF"; then echo "Déjà en place."; else
    grep -nE '^\s*access_log\s' "$CONF" || { echo "::error::pas de ligne access_log dans nginx.conf"; return 1; }
    BAK="$CONF.avant-journal-par-site-$(date +%F-%H%M)"; cp -a "$CONF" "$BAK"
    # Format « combined » + nom du site + temps de réponse : les outils existants le lisent toujours.
    sed -i -E '0,/^(\s*)access_log\s+\/var\/log\/nginx\/access\.log\s*;/s##\1log_format parsite '"'"'$remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent" $host $request_time'"'"';\n\1access_log /var/log/nginx/access.log parsite;#' "$CONF"
    if grep -q 'log_format parsite' "$CONF" && nginx -t 2>&1; then
      systemctl reload nginx && echo "→ journal par site en place (nginx rechargé sans coupure). Sauvegarde : $BAK"
    else
      cp -a "$BAK" "$CONF"; nginx -t >/dev/null 2>&1 && echo "::error::modification annulée, nginx.conf remis comme avant"; return 1
    fi
  fi
  echo "Journaux propres à un site (ils gardent leur format) :"
  nginx -T 2>/dev/null | grep -E '^\s*access_log\s' | sort | uniq -c
}

case "$MODE" in
  enquete) enquete "${2:-}" ;;
  pm2-demarrage) pm2_demarrage ;;
  journal-par-site) journal_par_site ;;
  *) echo "mode inconnu : $MODE"; exit 1 ;;
esac
