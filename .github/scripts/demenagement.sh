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

case "$MODE" in
  inventaire) inventaire "${2:-}" ;;
  etat) etat ;;
  *) echo "mode inconnu : $MODE"; exit 1 ;;
esac
