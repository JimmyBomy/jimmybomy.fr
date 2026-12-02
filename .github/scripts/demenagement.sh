#!/usr/bin/env bash
# Déménagement vers le nouveau VPS. Lancé en root (bash -s -- <mode> <certificat base64>).
#   inventaire : LECTURE SEULE sur l'ancien serveur. Tout ce qui tourne, chiffré (journaux publics).
#   etat       : LECTURE SEULE sur le nouveau serveur. Système, disque, SSH.
set -u
export LC_ALL=C
MODE=${1:-inventaire}

chiffre() {   # stdin -> bloc chiffré pour le certificat passé en base64
  local CERT; CERT=$(mktemp); printf '%s' "$1" | base64 -d > "$CERT"
  echo "-----DEBUT-ENQUETE-----"
  gzip -c | openssl smime -encrypt -aes256 -binary -outform PEM "$CERT"
  echo "-----FIN-ENQUETE-----"
  rm -f "$CERT"
}

inventaire() {
  {
    echo "=== Système ==="; . /etc/os-release; echo "$PRETTY_NAME"; uname -r; nproc; free -m; df -h -x tmpfs -x devtmpfs
    echo; echo "=== Paquets installés à la main ==="; apt-mark showmanual 2>/dev/null | tr '\n' ' '; echo
    echo; echo "=== Ports en écoute ==="; ss -ltnupH
    echo; echo "=== Services actifs ==="; systemctl list-units --type=service --state=running --no-legend --no-pager
    echo; echo "=== Services activés (hors base) ==="; systemctl list-unit-files --state=enabled --no-legend --no-pager
    echo; echo "=== Unités locales (/etc/systemd/system) ==="
    for f in /etc/systemd/system/*.service; do [ -f "$f" ] && { echo "--- $f"; grep -E '^(Description|User|WorkingDirectory|ExecStart|Environment)=' "$f" | sed -E 's/(PASS|SECRET|TOKEN|KEY)=[^ ]*/\1=***/g'; }; done
    echo; echo "=== Tâches planifiées ==="
    for u in $(cut -d: -f1 /etc/passwd); do c=$(crontab -l -u "$u" 2>/dev/null | grep -v '^#' | grep .); [ -n "$c" ] && echo "[$u]" && echo "$c"; done
    ls -la /etc/cron.d; grep -Hv '^#' /etc/cron.d/* 2>/dev/null | grep -v ':$'
    systemctl list-timers --all --no-pager
    echo; echo "=== nginx -T ==="; nginx -T 2>&1
    echo; echo "=== Apache ==="; command -v apache2 && { apache2 -v; systemctl is-active apache2; ls -la /etc/apache2/sites-enabled; apache2ctl -S 2>&1; } || echo "pas d'apache"
    echo; echo "=== PHP ==="; php -v 2>&1 | head -1; php -m 2>/dev/null | tr '\n' ' '; echo; ls /etc/php/*/fpm/pool.d/ 2>/dev/null; systemctl list-units 'php*' --no-legend --no-pager
    grep -hE '^(upload_max_filesize|post_max_size|memory_limit|max_execution_time|date.timezone)' /etc/php/*/fpm/php.ini 2>/dev/null
    ls -la /etc/php/*/fpm/conf.d/ 2>/dev/null | grep -v -- '-> ' | tail -n +1
    echo; echo "=== MySQL / MariaDB ==="; mysql --version 2>&1
    mysql -N -e "SELECT table_schema, ROUND(SUM(data_length+index_length)/1048576,2) AS mo, COUNT(*) FROM information_schema.tables GROUP BY table_schema;" 2>&1
    mysql -N -e "SELECT user, host, plugin FROM mysql.user;" 2>&1
    mysql -N -e "SELECT grantee, table_schema, GROUP_CONCAT(privilege_type) FROM information_schema.schema_privileges GROUP BY grantee, table_schema;" 2>&1
    ls -la /etc/mysql/conf.d /etc/mysql/mariadb.conf.d 2>/dev/null
    echo; echo "=== /etc/portfolio (noms seulement) ==="; ls -la /etc/portfolio 2>&1
    echo; echo "=== Certificats ==="; command -v certbot && certbot certificates 2>/dev/null | grep -E 'Certificate Name|Domains|Expiry'; ls /etc/letsencrypt/renewal 2>/dev/null; ls -la /etc/ssl/cloudflare* /etc/nginx/ssl 2>/dev/null
    echo; echo "=== Dossiers et tailles ==="
    du -sh /var/www/* /srv/* /opt/* /home/* /root 2>/dev/null
    for d in /var/www/* /srv/*/app /srv/* /home/*/* /opt/*; do [ -d "$d/.git" ] && echo "git: $d -> $(git -C "$d" remote get-url origin 2>/dev/null | sed -E 's#//[^@]*@#//#') $(git -C "$d" rev-parse --abbrev-ref HEAD 2>/dev/null) $(git -C "$d" status --porcelain 2>/dev/null | wc -l) modifs"; done
    echo; echo "=== Fichiers hors git dans /var/www/jimmybomy.fr ==="
    git -C /var/www/jimmybomy.fr status --porcelain --ignored 2>/dev/null | head -n 80
    echo; echo "=== Fichiers .env et données (noms) ==="
    find /var/www /srv /home /opt -xdev \( -name node_modules -o -name .git \) -prune -o \( -name '.env*' -o -name '*.sqlite*' -o -name '*.db' -o -name 'data' -type d \) -print 2>/dev/null | head -n 60
    echo; echo "=== pm2 par utilisateur ==="
    for h in /root /home/*; do [ -d "$h/.pm2" ] || continue; u=$(stat -c %U "$h"); echo "--- $u ($h)"
      [ -f "$h/.pm2/dump.pm2" ] && grep -oE '"(name|pm_cwd|pm_exec_path|exec_interpreter)":"[^"]*"' "$h/.pm2/dump.pm2" | paste - - - - ; done
    echo; echo "=== Node ==="; ls -d /opt/node* 2>/dev/null; command -v node && node -v
    echo; echo "=== Docker ==="; command -v docker && docker ps -a 2>&1
    echo; echo "=== cloudflared ==="; command -v cloudflared && cloudflared --version; ls -la /etc/cloudflared /root/.cloudflared 2>/dev/null; grep -vE 'credentials|token' /etc/cloudflared/config.yml 2>/dev/null
    echo; echo "=== OpenVPN ==="; ls /etc/openvpn /etc/openvpn/server 2>/dev/null; systemctl list-units 'openvpn*' --no-legend --no-pager
    echo; echo "=== Comptes avec shell ==="; grep -vE 'nologin|false|sync$' /etc/passwd
    for f in /root/.ssh/authorized_keys /home/*/.ssh/authorized_keys; do [ -f "$f" ] && { echo "$f :"; ssh-keygen -lf "$f" 2>/dev/null; }; done
    echo; echo "=== SSH ==="; sshd -T 2>/dev/null | grep -iE '^(port|permitrootlogin|passwordauthentication|pubkeyauthentication) '
    echo; echo "=== Pare-feu ==="; command -v ufw && ufw status verbose; command -v nft && nft list ruleset 2>/dev/null | head -n 60; command -v fail2ban-client && fail2ban-client status
    echo; echo "=== Sauvegardes existantes ? ==="; ls -la /var/backups 2>/dev/null | head -n 30; find / -xdev -maxdepth 3 -iname '*backup*' -o -maxdepth 3 -iname '*sauvegarde*' 2>/dev/null | head -n 30
  } 2>&1 | chiffre "$1"
}

etat() {
  . /etc/os-release; echo "$PRETTY_NAME, noyau $(uname -r), $(nproc) vCPU"
  free -m | head -2; df -h / | tail -1
  echo "SSH : $(sshd -T 2>/dev/null | grep -iE '^(port|permitrootlogin|passwordauthentication) ' | tr '\n' ' ')"
  echo "Paquets à mettre à jour : $(apt list --upgradable 2>/dev/null | grep -c upgradable)"
  echo "Ports en écoute :"; ss -ltnH | awk '{print "  " $4}'
}

preparer() {   # sur le NOUVEAU serveur : paquets, utilisateurs, SSH sur 37882, swap. Rejouable.
  set -e
  export DEBIAN_FRONTEND=noninteractive
  timedatectl set-timezone Europe/Paris
  apt-get update -q
  apt-get -y -q -o Dpkg::Options::=--force-confold full-upgrade
  apt-get -y -q -o Dpkg::Options::=--force-confold install nginx php8.4-fpm php8.4-mysql php8.4-mbstring mariadb-server \
    certbot python3-certbot-nginx git curl rsync nftables sudo openssl sqlite3 nodejs npm cron logrotate unattended-upgrades restic htop
  for u in plein caboche samiria; do id "$u" >/dev/null 2>&1 || useradd -r -m -s /bin/bash "$u"; done
  id jimmy >/dev/null 2>&1 || useradd -m -s /bin/bash jimmy
  if [ ! -f /swapfile ]; then fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap -q /swapfile && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab; fi
  # SSH : même port que l'ancien serveur (37882). Le 22 reste ouvert jusqu'à la fin du déménagement.
  printf 'Port 22\nPort 37882\nPermitRootLogin prohibit-password\nPubkeyAuthentication yes\n' > /etc/ssh/sshd_config.d/10-jimmybomy.conf
  sshd -t && systemctl restart ssh
  # mises à jour de sécurité automatiques
  printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' > /etc/apt/apt.conf.d/20auto-upgrades
  echo "Prêt :"; etat
}

LISTE_SITES="var/www etc/portfolio etc/nginx etc/letsencrypt srv var/lib/caboche var/lib/samiria etc/samiria opt/node22 opt/node24 home/plein
  etc/php/8.4/fpm/conf.d/99-securite.ini root/.ssh/oupartmonplein_depot root/.ssh/oupartmonplein_depot.pub
  etc/systemd/system/caboche.service etc/systemd/system/samiria.service etc/systemd/system/samiria-sauvegarde.service etc/systemd/system/samiria-sauvegarde.timer etc/systemd/system/pm2-plein.service"
LISTE_JIMMY="home/jimmy usr/local/lib/node_modules usr/local/bin etc/systemd/system/pm2-jimmy.service etc/cloudflared etc/systemd/system/cloudflared.service etc/systemd/system/cloudflared-update.service etc/systemd/system/cloudflared-update.timer etc/openvpn var/spool/cron/crontabs/jimmy"

emballer() {   # sur l'ANCIEN serveur : archive tar sur la sortie standard (rien dans les journaux)
  cd /
  local L="$LISTE_SITES"; [ "${1:-}" = tout ] && L="$L $LISTE_JIMMY"
  local F=""; for x in $L; do [ -e "/$x" ] && F="$F $x"; done
  F="$F $(ls -d etc/ssl/certs/*-selfsigned.crt etc/ssl/private/*-selfsigned.key 2>/dev/null | tr '\n' ' ')"
  tar --exclude='home/*/.cache' --exclude='*/node_modules/.cache' -czf - $F
}

base_export() {   # sur l'ANCIEN serveur : base portfolio + utilisateur, sur la sortie standard
  echo "CREATE DATABASE IF NOT EXISTS portfolio CHARACTER SET utf8mb4;"
  mysql -N -e "SHOW CREATE USER 'portfolio'@'localhost'" | sed -E 's/^CREATE USER/CREATE USER IF NOT EXISTS/; s/$/;/'
  mysql -N -e "SHOW GRANTS FOR 'portfolio'@'localhost'" | sed 's/$/;/'
  echo "USE portfolio;"
  mysqldump --single-transaction --routines --triggers portfolio
}

recevoir() {   # sur le NOUVEAU serveur : déballe l'archive puis relance les services
  set -e
  tar -C / -xzpf -
  rm -f /etc/nginx/sites-enabled/default   # site par défaut de Debian, absent de l'ancien serveur
  systemctl daemon-reload
  systemctl enable --now php8.4-fpm mariadb >/dev/null
  nginx -t && systemctl reload nginx || systemctl restart nginx
  for s in caboche samiria pm2-plein; do systemctl enable -q "$s"; systemctl restart "$s" || echo "::warning::$s ne démarre pas"; done
  # Bot, store, filtre IA, tunnel, VPN et sauvegarde Samiria : copiés mais PAS lancés avant la bascule
  # (deux bots ou deux tunnels en même temps = messages en double, trafic partagé).
  systemctl disable -q --now samiria-sauvegarde.timer pm2-jimmy cloudflared openvpn-server@jimmy 2>/dev/null || true
  if [ -f /var/spool/cron/crontabs/jimmy ]; then mkdir -p /root/demenagement; mv /var/spool/cron/crontabs/jimmy /root/demenagement/crontab-jimmy; fi
  echo "Copie reçue. Services :"
  systemctl is-active nginx php8.4-fpm mariadb caboche samiria pm2-plein | paste -sd' ' || true
}

base_import() { mysql; echo "Base importée : $(mysql -N -e 'SELECT COUNT(*) FROM information_schema.tables WHERE table_schema="portfolio"') tables."; }

pause() { systemctl stop pm2-plein; runuser -u plein -- env PATH=/opt/node24/bin:$PATH HOME=/home/plein pm2 kill >/dev/null 2>&1 || true; echo "Où part mon plein mis en pause sur le nouveau serveur jusqu'à la bascule."; }

verifier_local() {   # sur le NOUVEAU serveur : chaque site répond en local
  for h in jimmybomy.fr caboche.jimmybomy.fr samiria.jimmybomy.fr oupartmonplein.fr; do
    for u in / /mentions-legales/ /api/avis.php /api/health; do
      c=$(curl -sk -o /dev/null -m 15 -w '%{http_code}' --resolve "$h:443:127.0.0.1" "https://$h$u"); echo "$h$u -> $c"
    done
  done
}

infos() {   # LECTURE SEULE sur l'ancien serveur, chiffré
  {
    echo "=== Connexions vers le port 3000 (qui appelle le bot) ==="; ss -tnH state established '( sport = :3000 )'
    journalctl --since -2d -q --no-pager 2>/dev/null | grep -oE 'from [0-9.]+' | sort | uniq -c | sort -nr | head
    echo "=== Taille /home/jimmy ==="; du -sh /home/jimmy/* /home/jimmy/.[a-z]* 2>/dev/null | sort -h | tail -25
    for d in /home/jimmy/*/; do [ -f "$d/package.json" ] || [ -f "$d/requirements.txt" ] && { echo "--- $d"; du -sh "$d"; ls "$d" | head -30; [ -f "$d/.env" ] && cut -d= -f1 "$d/.env" | tr '\n' ' '; echo; grep -hoE 'https?://[^ "]+' "$d/.env" 2>/dev/null | sed -E 's#(token|key|secret)=[^&]*#\1=***#Ig' | head; }; done
    echo "=== pm2 jimmy ==="; runuser -u jimmy -- env HOME=/home/jimmy pm2 jlist 2>/dev/null | python3 -c 'import json,sys;[print(p["name"],p["pm2_env"].get("pm_cwd"),p["pm2_env"].get("pm_exec_path"),p["pm2_env"]["status"]) for p in json.load(sys.stdin)]'
    echo "=== Samiria : sauvegarde hors serveur ==="; grep -nE 'scp|rsync|ssh |curl|git |age|gpg|openssl|DEST|HOST' /srv/samiria/app/deploy/sauvegarde.sh | head -30
    echo "=== OpenVPN ==="; grep -vE '^(#|;)|^$' /etc/openvpn/server/jimmy.conf | grep -vE 'key|cert|ca ' ; ls -la /etc/openvpn/client /root/*.ovpn /home/jimmy/*.ovpn 2>/dev/null
    echo "=== Bot : fichiers de cron et sauvegardes ==="; ls -la /home/jimmy/jimmyxesmp-bot/backups | tail -5; du -sh /home/jimmy/jimmyxesmp-bot/backups /home/jimmy/jimmyxesmp-bot/node_modules 2>/dev/null
  } 2>&1 | chiffre "$1"
}

sauvegardes() {   # sur le NOUVEAU serveur : installe la sauvegarde de nuit et la lance une fois
  set -e
  command -v age >/dev/null || DEBIAN_FRONTEND=noninteractive apt-get install -y -q age >/dev/null
  install -m 755 /root/sauvegarde-vps.sh /usr/local/sbin/sauvegarde-vps
  cat > /etc/systemd/system/sauvegarde-vps.service <<'U'
[Unit]
Description=Sauvegarde chiffrée de nuit du VPS
After=mariadb.service
[Service]
Type=oneshot
Nice=10
IOSchedulingClass=idle
ExecStart=/usr/local/sbin/sauvegarde-vps
U
  cat > /etc/systemd/system/sauvegarde-vps.timer <<'U'
[Unit]
Description=Sauvegarde chiffrée du VPS chaque nuit à 3 h 15
[Timer]
OnCalendar=*-*-* 03:15:00 Europe/Paris
Persistent=true
[Install]
WantedBy=timers.target
U
  systemctl daemon-reload
  systemctl enable -q --now sauvegarde-vps.timer
  /usr/local/sbin/sauvegarde-vps
  systemctl list-timers sauvegarde-vps.timer --no-pager | head -2
  du -sh /home/jimmy/jimmyxe-filtre-ia/* 2>/dev/null | sort -h | tail -5
}

derniere_sauvegarde() { f=$(ls -1 /var/backups/vps/vps-*.tar.age | sort | tail -1); cat "$f"; }

arreter_ancien() {   # sur l'ANCIEN serveur : plus aucune écriture de données (nginx reste allumé)
  for u in caboche samiria pm2-plein pm2-jimmy samiria-sauvegarde.timer; do systemctl stop "$u" 2>/dev/null || true; done
  runuser -u plein -- env PATH=/opt/node24/bin:$PATH HOME=/home/plein pm2 kill >/dev/null 2>&1 || true
  runuser -u jimmy -- env HOME=/home/jimmy pm2 kill >/dev/null 2>&1 || true
  crontab -l -u jimmy > /root/crontab-jimmy.avant-demenagement 2>/dev/null && crontab -r -u jimmy || true
  echo "Ancien serveur : services arrêtés ($(systemctl is-active caboche samiria pm2-plein pm2-jimmy | paste -sd' ' || true))"
}

emballer_recent() {   # sur l'ANCIEN serveur : seulement ce qui a changé depuis la première copie
  cd /
  local F=""; for x in $LISTE_SITES $LISTE_JIMMY etc/nftables.conf etc/sysctl.d; do [ -e "/$x" ] && F="$F $x"; done
  tar --newer-mtime="$1" --exclude='*/node_modules' --exclude='*/venv' -czf - $F
}

recevoir_final() {   # sur le NOUVEAU serveur : dernières données, puis tout démarre ici
  set -e
  tar -C / -xzpf -
  mv /etc/nftables.conf /root/demenagement/nftables.ancien.conf 2>/dev/null || true   # appliqué à part (étape pare-feu)
  rm -f /etc/nginx/sites-enabled/default
  [ -f /root/demenagement/crontab-jimmy ] && crontab -u jimmy /root/demenagement/crontab-jimmy
  command -v openvpn >/dev/null || DEBIAN_FRONTEND=noninteractive apt-get install -y -q openvpn >/dev/null
  if ! /usr/bin/cloudflared --version >/dev/null 2>&1; then
    rm -f /usr/bin/cloudflared
    curl -fsSL -o /usr/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod 755 /usr/bin/cloudflared
    /usr/bin/cloudflared --version
  fi
  [ -e /usr/local/bin/cloudflared ] && ! /usr/local/bin/cloudflared --version >/dev/null 2>&1 && ln -sf /usr/bin/cloudflared /usr/local/bin/cloudflared
  sysctl --system >/dev/null 2>&1 || true
  systemctl daemon-reload
  nginx -t && systemctl reload nginx
  for u in caboche samiria pm2-plein pm2-jimmy samiria-sauvegarde.timer openvpn-server@jimmy cloudflared; do
    systemctl enable -q "$u" 2>/dev/null || true; systemctl restart "$u" || echo "::warning::$u ne démarre pas"
  done
  sleep 8
  echo "Nouveau serveur : $(systemctl is-active nginx php8.4-fpm mariadb caboche samiria pm2-plein pm2-jimmy cloudflared openvpn-server@jimmy | paste -sd' ' || true)"
  runuser -u jimmy -- env HOME=/home/jimmy pm2 jlist 2>/dev/null | python3 -c 'import json,sys;[print(" pm2:",p["name"],p["pm2_env"]["status"]) for p in json.load(sys.stdin)]' || true
}

couper_ancien() {   # sur l'ANCIEN serveur : tunnel et VPN arrêtés, rien ne redémarre au reboot. Fichiers gardés.
  for u in cloudflared openvpn-server@jimmy caboche samiria pm2-plein pm2-jimmy samiria-sauvegarde.timer; do systemctl disable -q --now "$u" 2>/dev/null || true; done
  echo "Ancien serveur en veille : $(systemctl is-active cloudflared openvpn-server@jimmy | paste -sd' ' || true) (nginx garde les sites en lecture seule)"
}

pare_feu() {   # sur le NOUVEAU serveur : comme l'ancien (80/443 seulement depuis Cloudflare), SSH 37882 seulement, mot de passe coupé
  set -e
  local IF; IF=$(ip route show default | awk '{print $5; exit}')
  sed "s/oifname \"ens18\"/oifname \"$IF\"/" /root/demenagement/nftables.ancien.conf > /etc/nftables.conf
  nft -c -f /etc/nftables.conf
  systemctl enable -q nftables && systemctl restart nftables
  printf 'Port 37882\nPermitRootLogin prohibit-password\nPasswordAuthentication no\nKbdInteractiveAuthentication no\nPubkeyAuthentication yes\n' > /etc/ssh/sshd_config.d/10-jimmybomy.conf
  sshd -t && systemctl restart ssh
  echo "Pare-feu en place (interface $IF). SSH : $(sshd -T | grep -iE '^(port|passwordauthentication) ' | tr '\n' ' ')"
}

samiria_export() {   # sur l'ANCIEN serveur (Samiria arrêté depuis la bascule) : la vraie partie à jour
  cd /var/lib/samiria
  local F=""; for x in samiria.json chat.json photos; do [ -e "$x" ] && F="$F $x"; done
  echo "Ancien : samiria.json du $(date -r samiria.json '+%F %T %Z'), $(stat -c %s samiria.json) octets" >&2
  tar -czf - $F
}

samiria_restaurer() {   # sur le NOUVEAU serveur : on arrête d'abord (l'arrêt réécrit le fichier), puis on remet
  set -e
  local T; T=$(date +%Y%m%d-%H%M%S)
  systemctl stop samiria
  tar -C /var/lib -czf "/root/samiria-avant-restauration-$T.tar.gz" samiria
  echo "Nouveau : état remplacé gardé dans /root/samiria-avant-restauration-$T.tar.gz"
  tar -C /var/lib/samiria -xzf -
  chown -R samiria:samiria /var/lib/samiria
  echo "Nouveau : samiria.json du $(date -r /var/lib/samiria/samiria.json '+%F %T %Z'), $(stat -c %s /var/lib/samiria/samiria.json) octets"
  systemctl start samiria
  sleep 5
  echo "Nouveau : samiria $(systemctl is-active samiria), HTTP local $(curl -s -o /dev/null -m 5 -w '%{http_code}' http://127.0.0.1:3471/)"
}

case "$MODE" in
  inventaire) inventaire "${2:-}" ;;
  etat) etat ;;
  preparer) preparer ;;
  emballer) emballer "${2:-}" ;;
  base-export) base_export ;;
  recevoir) recevoir "${2:-}" ;;
  base-import) base_import ;;
  verifier) verifier_local ;;
  pause) pause ;;
  infos) infos "${2:-}" ;;
  sauvegardes) sauvegardes ;;
  arreter-ancien) arreter_ancien ;;
  emballer-recent) emballer_recent "$2" ;;
  recevoir-final) recevoir_final ;;
  couper-ancien) couper_ancien ;;
  pare-feu) pare_feu ;;
  derniere-sauvegarde) derniere_sauvegarde ;;
  samiria-export) samiria_export ;;
  samiria-restaurer) samiria_restaurer ;;
  *) echo "mode inconnu : $MODE"; exit 1 ;;
esac
