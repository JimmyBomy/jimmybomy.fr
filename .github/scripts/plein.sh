#!/usr/bin/env bash
# Où part mon plein (oupartmonplein.fr) sur le VPS.
# Usage : plein.sh diagnostic | cle | installer | mettre-a-jour | restaurer | certificat | copie-acces | verifier
set -euo pipefail
MODE="${1:-diagnostic}"

diagnostic() {
  echo "=== Système ==="; . /etc/os-release; echo "$PRETTY_NAME"; uname -r
  echo "=== Node ==="; command -v node && node -v || echo "pas de node système"; ls -d /opt/node* 2>/dev/null || true
  # Journaux des Actions publics : seulement le port de l'appli, pas la liste.
  echo "=== Port de l'appli ==="; ss -ltn | grep -q ':3300 ' && echo "3300 : en écoute" || echo "3300 : libre"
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


NODE_DIR=/opt/node24
APP=/var/www/ou-part-mon-plein
REPO=git@github.com:JimmyBomy/ou-part-mon-plein.git
CLE_DEPOT=/root/.ssh/oupartmonplein_depot
RESTAU=/root/oupartmonplein-restauration
SITE=/etc/nginx/sites-available/oupartmonplein.fr
SNIP_CERT=/etc/nginx/snippets/oupartmonplein-certificat.conf
SNIP_CF=/etc/nginx/snippets/oupartmonplein-cloudflare.conf
PORT_APP=3300
export PATH="$NODE_DIR/bin:$PATH"

# Commandes du site sous l'utilisateur plein, depuis son dossier, avec un délai (pm2 lancé ailleurs a déjà bloqué).
en_plein() { (cd /home/plein && timeout "${DELAI:-120}" runuser -u plein -- env PATH="$PATH" HOME=/home/plein bash -c "$1"); }
git_app() { GIT_SSH_COMMAND="ssh -i $CLE_DEPOT -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new" git -C "$APP" "$@"; }

cle() {
  # 1. Clé de lecture du dépôt privé (à ajouter en « Deploy key », lecture seule, sur GitHub).
  [ -f "$CLE_DEPOT" ] || ssh-keygen -q -t ed25519 -N '' -C "vps-jimmybomy-lecture" -f "$CLE_DEPOT"
  echo "=== Clé publique à ajouter dans GitHub > ou-part-mon-plein > Settings > Deploy keys (sans écriture) ==="
  cat "$CLE_DEPOT.pub"
  # 2. Certificat jetable pour recevoir les bases : la clé privée ne quitte jamais le VPS.
  install -d -m 700 "$RESTAU"
  if [ ! -f "$RESTAU/cle.pem" ]; then
    openssl req -x509 -nodes -newkey rsa:3072 -days 7 -subj "/CN=restauration-oupartmonplein" \
      -keyout "$RESTAU/cle.pem" -out "$RESTAU/certificat.pem" 2>/dev/null
    chmod 600 "$RESTAU/cle.pem"
  fi
  echo "=== Certificat public de restauration (valable 7 jours) ==="
  cat "$RESTAU/certificat.pem"
}

node24() {
  if [ -x "$NODE_DIR/bin/node" ] && "$NODE_DIR/bin/node" -v | grep -q '^v24\.'; then
    echo "Node déjà là : $("$NODE_DIR/bin/node" -v)"; return
  fi
  # Node 24 à part dans /opt : le Node 20 du système et les autres services ne bougent pas.
  local base=https://nodejs.org/dist/latest-v24.x tmp file
  tmp=$(mktemp -d)
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  file=$(grep -oE 'node-v24\.[0-9.]+-linux-x64\.tar\.xz' "$tmp/SHASUMS256.txt" | head -1)
  curl -fsSL "$base/$file" -o "$tmp/$file"
  (cd "$tmp" && grep " $file\$" SHASUMS256.txt | sha256sum -c -)
  rm -rf "$NODE_DIR"; mkdir -p "$NODE_DIR"
  tar -xJf "$tmp/$file" -C "$NODE_DIR" --strip-components=1
  rm -rf "$tmp"
  echo "Node installé : $("$NODE_DIR/bin/node" -v)"
}

code() {
  install -d -m 700 /root/.ssh
  grep -q '^github.com ' /root/.ssh/known_hosts 2>/dev/null || ssh-keyscan -t ed25519 github.com >> /root/.ssh/known_hosts 2>/dev/null
  if [ ! -d "$APP/.git" ]; then
    install -d -m 755 "$APP"
    git -C "$APP" init -q -b main
    git -C "$APP" remote add origin "$REPO"
  fi
  git_app fetch -q --depth 1 origin main || { echo "::error::le VPS ne peut pas lire le dépôt : la clé de déploiement est-elle ajoutée sur GitHub ?"; exit 1; }
  git_app reset -q --hard origin/main
  git_app rev-parse --short HEAD > "$APP/.revision"
  echo "Code : $(cat "$APP/.revision") $(git_app log -1 --format=%s)"
  (cd "$APP" && npm ci --omit=dev --ignore-scripts --no-fund --no-audit --loglevel=error >/dev/null)
  # Code et dépendances à root (lecture seule pour plein) ; plein n'écrit que dans data/ et garde seul .env.
  find "$APP" \( -path "$APP/data" -o -path "$APP/.env" -o -path "$APP/.git" \) -prune -o -exec chown root:root {} + -exec chmod u+rwX,go+rX,go-w {} +
  install -d -o plein -g plein -m 700 "$APP/data"
  chown -R plein:plein "$APP/data"
}

env_fichier() {
  if [ -f "$APP/.env" ]; then echo ".env déjà là (inchangé)"; else
    # Nouveau .env : l'ancien est perdu avec l'ancien serveur. Rien de secret ici ; /admin reste fermé tant que
    # ADMIN_PASSWORD_HASH est vide (Jimmy le génère lui-même avec npm run admin:password -- --out).
    sed -e "s/^PORT=.*/PORT=$PORT_APP/" -e 's/^ADSENSE_CLIENT=.*/ADSENSE_CLIENT=ca-pub-5491186119621712/' \
      "$APP/.env.example" > "$APP/.env"
    echo ".env créé (port $PORT_APP, AdSense, /admin fermé)"
  fi
  chown plein:plein "$APP/.env"; chmod 600 "$APP/.env"
}

pm2_installer() {
  [ -x "$NODE_DIR/bin/pm2" ] || npm install -g --no-fund --no-audit --loglevel=error pm2 >/dev/null
  # « pm2 -v » lancé en root démarre un démon pm2 inutile pour root : on lit la version dans le paquet.
  echo "pm2 $(node -p "require('$NODE_DIR/lib/node_modules/pm2/package.json').version")"
  HOME=/root pm2 kill >/dev/null 2>&1 || true
}

pm2_demarrer() {
  if en_plein "pm2 describe plein-web >/dev/null 2>&1"; then
    en_plein "cd $APP && pm2 startOrReload ecosystem.config.cjs --update-env >/dev/null"
  else
    en_plein "cd $APP && pm2 start ecosystem.config.cjs >/dev/null"
  fi
  en_plein "pm2 save >/dev/null"
  if [ ! -f /etc/systemd/system/pm2-plein.service ]; then
    pm2 startup systemd -u plein --hp /home/plein >/dev/null
    systemctl enable -q pm2-plein
  fi
  en_plein "pm2 ls" | sed 's/│/|/g' || true
}

nginx_site() {
  if ss -ltn | grep -q ":$PORT_APP " && ! en_plein "pm2 pid plein-web" | grep -q '[0-9]'; then
    echo "::warning::le port $PORT_APP est pris par autre chose"
  fi
  if [ ! -f /etc/ssl/certs/oupartmonplein-selfsigned.crt ]; then
    openssl req -x509 -nodes -newkey rsa:2048 -days 3650 -subj "/CN=oupartmonplein.fr" \
      -addext "subjectAltName=DNS:oupartmonplein.fr,DNS:www.oupartmonplein.fr" \
      -keyout /etc/ssl/private/oupartmonplein-selfsigned.key -out /etc/ssl/certs/oupartmonplein-selfsigned.crt 2>/dev/null
    chmod 600 /etc/ssl/private/oupartmonplein-selfsigned.key
  fi
  if [ ! -f "$SNIP_CERT" ]; then
    printf 'ssl_certificate     /etc/ssl/certs/oupartmonplein-selfsigned.crt;\nssl_certificate_key /etc/ssl/private/oupartmonplein-selfsigned.key;\n' > "$SNIP_CERT"
  fi
  plages_cloudflare
  install -d -m 755 /var/www/letsencrypt
  install -m 644 "$APP/deploy/nginx-ou-part-mon-plein.conf" "$SITE"
  ln -sf "$SITE" /etc/nginx/sites-enabled/oupartmonplein.fr
  if nginx -t 2>&1; then
    systemctl reload nginx
  else
    rm -f /etc/nginx/sites-enabled/oupartmonplein.fr
    echo "::error::nginx refuse la config : site retiré, rien d'autre n'a changé"; exit 1
  fi
}

plages_cloudflare() {
  local tmp; tmp=$(mktemp)
  {
    echo "# Plages Cloudflare (mises à jour par l'Action le $(date +%F)) : vraie adresse du visiteur."
    for v in 4 6; do curl -fsS "https://www.cloudflare.com/ips-v$v" | grep -E '^[0-9a-f:.]+/[0-9]+$' | sed 's/.*/set_real_ip_from &;/'; done
    echo "real_ip_header CF-Connecting-IP;"
  } > "$tmp"
  if [ "$(grep -c set_real_ip_from "$tmp")" -ge 10 ]; then install -m 644 "$tmp" "$SNIP_CF"; fi
  rm -f "$tmp"
  [ -f "$SNIP_CF" ] || { echo "::error::plages Cloudflare introuvables"; exit 1; }
}

premier_import() {
  if [ ! -s "$APP/data/carburants.sqlite" ]; then
    echo "=== Premier import du flux ==="
    DELAI=600 en_plein "cd $APP && npm run -s fetch" | tail -5 || echo "::warning::import échoué"
  fi
}

installer() {
  id plein >/dev/null 2>&1 || useradd --system --user-group --create-home --home-dir /home/plein --shell /bin/bash plein
  node24
  pm2_installer
  code
  env_fichier
  premier_import
  pm2_demarrer
  [ -d /home/plein/.pm2/modules/pm2-logrotate ] || DELAI=300 en_plein "pm2 install pm2-logrotate >/dev/null" || echo "::warning::pm2-logrotate non installé"
  nginx_site
  verifier
}

mettre_a_jour() {
  node24
  code
  echo "=== Tests sur le serveur ==="
  DELAI=600 en_plein "cd $APP && npm test --silent >/dev/null" && echo "tests OK" || { echo "::error::tests en échec : site non rechargé"; exit 1; }
  pm2_demarrer
  install -m 644 "$APP/deploy/nginx-ou-part-mon-plein.conf" "$SITE"
  if nginx -t 2>&1; then systemctl reload nginx; else echo "::error::nginx refuse la nouvelle config"; exit 1; fi
  verifier
}

restaurer() {
  [ -f "$RESTAU/cle.pem" ] || { echo "::error::pas de clé de restauration (lancer « cle » d'abord)"; exit 1; }
  local tmp; tmp=$(mktemp -d); chmod 700 "$tmp"
  git_app fetch -q --depth 1 origin restauration || { echo "::error::branche « restauration » absente du dépôt"; exit 1; }
  for base in carburants analytics alerts; do
    git_app show "FETCH_HEAD:restauration/$base.sqlite.gz.cms" > "$tmp/$base.cms"
    openssl cms -decrypt -binary -inform DER -in "$tmp/$base.cms" -inkey "$RESTAU/cle.pem" -out "$tmp/$base.sqlite.gz"
    gunzip -f "$tmp/$base.sqlite.gz"
    node --disable-warning=ExperimentalWarning -e "
      const { DatabaseSync } = require('node:sqlite');
      const db = new DatabaseSync(process.argv[1], { readOnly: true });
      const r = db.prepare('PRAGMA integrity_check').get();
      const t = db.prepare(\"SELECT count(*) n FROM sqlite_master WHERE type='table'\").get();
      if (Object.values(r)[0] !== 'ok') { console.error('base abîmée'); process.exit(1); }
      console.log(process.argv[2] + ' : intègre, ' + t.n + ' tables');
    " "$tmp/$base.sqlite" "$base"
  done
  en_plein "pm2 stop all >/dev/null" || true
  for base in carburants analytics alerts; do
    [ -f "$APP/data/$base.sqlite" ] && mv "$APP/data/$base.sqlite" "$APP/data/$base.sqlite.avant-restauration"
    rm -f "$APP/data/$base.sqlite-wal" "$APP/data/$base.sqlite-shm"
    install -o plein -g plein -m 600 "$tmp/$base.sqlite" "$APP/data/$base.sqlite"
  done
  rm -rf "$tmp"
  echo "=== Import des prix d'aujourd'hui et historique par station ==="
  DELAI=600 en_plein "cd $APP && npm run -s fetch -- --force" | tail -3 || echo "::warning::import échoué"
  DELAI=1200 en_plein "cd $APP && npm run -s backfill:stations" | tail -3 || echo "::warning::backfill échoué"
  en_plein "pm2 start all >/dev/null"
  # La clé jetable ne sert plus : on l'efface.
  shred -u "$RESTAU/cle.pem" 2>/dev/null || rm -f "$RESTAU/cle.pem"
  echo "Clé de restauration effacée."
  verifier
}

certificat() {
  # Certificat Let's Encrypt (si Cloudflare est en mode « Full (strict) », l'auto-signé ne suffit pas).
  certbot certonly --webroot -w /var/www/letsencrypt -d oupartmonplein.fr -d www.oupartmonplein.fr \
    --non-interactive --agree-tos --register-unsafely-without-email --keep-until-expiring \
    --deploy-hook "systemctl reload nginx" | tail -5
  printf 'ssl_certificate     /etc/letsencrypt/live/oupartmonplein.fr/fullchain.pem;\nssl_certificate_key /etc/letsencrypt/live/oupartmonplein.fr/privkey.pem;\n' > "$SNIP_CERT"
  if nginx -t 2>&1; then systemctl reload nginx; else
    printf 'ssl_certificate     /etc/ssl/certs/oupartmonplein-selfsigned.crt;\nssl_certificate_key /etc/ssl/private/oupartmonplein-selfsigned.key;\n' > "$SNIP_CERT"
    echo "::error::retour au certificat auto-signé"; exit 1
  fi
  verifier
}

# Clé publique avec laquelle GitHub (dépôt privé ou-part-mon-plein-sauvegardes, secret SERVEUR_CLE_SSH) vient chercher
# les copies chiffrées. Partie publique seulement : la privée est sur le PC de Jimmy et dans le secret.
CLE_COPIE='ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILfad0TM8hlFTfjBgsJfLZ+j0TzWOuv4jXVuEYhbQUHO github-actions-sauvegardes'
ACCES_COPIE=/usr/local/bin/oupartmonplein-sauvegarde

copie_acces() {
  # Commande imposée : cette clé ne peut que lister, envoyer et confirmer les copies (deploy/sauvegarde-acces.sh).
  install -o root -g root -m 755 "$APP/deploy/sauvegarde-acces.sh" "$ACCES_COPIE"
  # .ssh et authorized_keys à root : plein (le site) ne peut ni changer ni ajouter de clé.
  install -d -o root -g root -m 755 /home/plein/.ssh
  printf 'restrict,command="%s" %s\n' "$ACCES_COPIE" "$CLE_COPIE" > /home/plein/.ssh/authorized_keys
  chown root:root /home/plein/.ssh/authorized_keys; chmod 644 /home/plein/.ssh/authorized_keys
  ls -la /home/plein/.ssh
  echo "=== sshd (restrictions d'utilisateurs) ==="
  sshd -T 2>/dev/null | grep -iE '^(port|allowusers|allowgroups|denyusers|denygroups|authorizedkeysfile) ' || true
  echo "=== Empreinte du serveur (pour copie.yml) ==="
  echo "$(awk '{print $1, $2}' /etc/ssh/ssh_host_ed25519_key.pub)"
  ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
  # Copies du jour absentes (serveur neuf, sauvegarde de 3 h 30 pas encore passée) : on la lance maintenant.
  local jour; jour=$(TZ=Europe/Paris date +%F)
  if ! ls "$APP/data/sauvegardes/hors-serveur/$jour-carburants.sqlite.gz.cms" >/dev/null 2>&1; then
    echo "=== Sauvegarde du jour ==="
    DELAI=600 en_plein "cd $APP && npm run -s backup" | tail -3 || echo "::warning::sauvegarde échouée"
  fi
  echo "=== Ce que verra GitHub (liste) ==="
  (cd /home/plein && runuser -u plein -- env SSH_ORIGINAL_COMMAND=liste "$ACCES_COPIE") | tail -6
}

verifier() {
  echo "=== pm2 ==="; en_plein "pm2 ls" | sed 's/│/|/g' || true
  echo "=== Node en direct ==="; curl -s -m 10 "http://127.0.0.1:$PORT_APP/api/health" | head -c 400; echo
  echo "=== Via nginx (HTTPS local) ==="
  curl -sk -m 10 --resolve oupartmonplein.fr:443:127.0.0.1 -o /dev/null -w 'accueil %{http_code}\n' https://oupartmonplein.fr/
  curl -sk -m 10 --resolve www.oupartmonplein.fr:443:127.0.0.1 -o /dev/null -w 'www %{http_code} -> %{redirect_url}\n' https://www.oupartmonplein.fr/
  echo "=== Depuis Internet (Cloudflare) ==="
  curl -s -m 15 -o /dev/null -w 'public %{http_code}\n' https://oupartmonplein.fr/api/health || true
  echo "=== Les autres sites toujours là ==="
  curl -sk -m 10 --resolve jimmybomy.fr:443:127.0.0.1 -o /dev/null -w 'jimmybomy.fr %{http_code}\n' https://jimmybomy.fr/
  curl -sk -m 10 --resolve caboche.jimmybomy.fr:443:127.0.0.1 -o /dev/null -w 'caboche %{http_code}\n' https://caboche.jimmybomy.fr/
}

case "$MODE" in
  diagnostic) diagnostic ;;
  cle) cle ;;
  installer) installer ;;
  mettre-a-jour) mettre_a_jour ;;
  restaurer) restaurer ;;
  certificat) certificat ;;
  copie-acces) copie_acces ;;
  verifier) verifier ;;
  *) echo "::error::mode inconnu : $MODE"; exit 1 ;;
esac
