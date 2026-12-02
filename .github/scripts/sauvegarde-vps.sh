#!/usr/bin/env bash
# Sauvegarde de nuit du VPS (installée dans /usr/local/sbin/sauvegarde-vps, lancée par sauvegarde-vps.timer).
# Données et réglages seulement (le code est sur GitHub) : base MySQL, bases SQLite copiées à chaud
# proprement, /etc, données des jeux, du bot et d'Où part mon plein, fichiers du site hors git.
# Chiffrée avec age (clé publique ci-dessous ; la clé privée n'est PAS sur le serveur).
# Garde 7 nuits ici ; l'Action « Sauvegarde VPS » emporte chaque nuit la dernière hors du serveur.
set -euo pipefail
DESTINATAIRE=age1p3u8yjtyr933ms797v6rhjf8s7jsmfqznq55xtlm2jmkn59ql3vqazre0g
DOSSIER=/var/backups/vps
GARDER=7
jour=$(TZ=Europe/Paris date +%F)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
install -d -m 700 "$DOSSIER" "$tmp/sqlite"

mysqldump --single-transaction --routines --triggers --all-databases > "$tmp/mysql.sql"

# Bases SQLite : copie cohérente même si l'appli écrit en même temps
find /var/www /home /var/lib/caboche /var/lib/samiria -xdev \( -name node_modules -o -name venv -o -name .git -o -name sauvegardes -o -name backups \) -prune \
  -o -type f \( -name '*.sqlite' -o -name '*.db' \) -print 2>/dev/null | while read -r f; do
  d="$tmp/sqlite$(dirname "$f")"; mkdir -p "$d"
  sqlite3 "$f" ".backup '$d/$(basename "$f")'" 2>/dev/null || cp -a "$f" "$d/"
done

cd /
tar -czf "$tmp/donnees.tar.gz" \
  --exclude='*/node_modules' --exclude='*/venv' --exclude='*/.venv' --exclude='*/.git' --exclude='*/.cache' --exclude='*/.npm' \
  --exclude='*.sqlite' --exclude='*.sqlite-wal' --exclude='*.sqlite-shm' --exclude='*.db' \
  --exclude='home/jimmy/store-build' --exclude='home/jimmy/jimmyxe-filtre-ia/modele-precedent' --exclude='home/jimmy/bot-rollback-deps' --exclude='home/*/.pm2/logs' \
  --exclude='var/www/ou-part-mon-plein/data/sauvegardes' --exclude='*/huggingface' --exclude='*.safetensors' --exclude='*.bin' --exclude='*.pt' \
  --ignore-failed-read --warning=no-file-changed --warning=no-file-ignored \
  etc var/lib/caboche var/lib/samiria var/spool/cron home root/.ssh root/demenagement \
  var/www/ou-part-mon-plein/.env var/www/ou-part-mon-plein/data \
  $(cd /var/www/jimmybomy.fr && git status --porcelain --ignored 2>/dev/null | sed -n 's/^!! //p' | tr -d '"' | sed 's#^#var/www/jimmybomy.fr/#' | tr '\n' ' ') \
  2> "$tmp/tar.err" || { grep -vE "socket ignored|file changed|Removing leading" "$tmp/tar.err" | head -5 >&2; [ -s "$tmp/donnees.tar.gz" ]; }

tar -C "$tmp" -cf - mysql.sql sqlite donnees.tar.gz | age -r "$DESTINATAIRE" -o "$DOSSIER/vps-$jour.tar.age"
chmod 600 "$DOSSIER/vps-$jour.tar.age"
ls -1 "$DOSSIER"/vps-*.tar.age | sort -r | tail -n +"$((GARDER + 1))" | xargs -r rm -f
echo "Sauvegarde $jour : $(du -h "$DOSSIER/vps-$jour.tar.age" | cut -f1)"
