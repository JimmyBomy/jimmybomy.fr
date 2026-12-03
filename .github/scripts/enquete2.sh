#!/bin/sh
# Lecture seule. Usage : sh enquete2.sh <dossier des scripts> <dossiers d'archives extraites...>
S="$1"; shift
echo "### Comptes defull, pipi, Noah, ELN (actuel puis archives)"
node "$S/enquete.mjs" '^(defull|pipi|Noah|ELN)$' /var/lib/samiria/samiria.json $(for a in "$@"; do find "$a" -name samiria.json; done)
echo; echo "### Discussion (defull, pipi, Noah, ELN)"
node "$S/chat.mjs" '^(defull|pipi|noah|eln)$|pipi' /var/lib/samiria/chat.json
echo; echo "### nginx : requêtes POST /api et premières pages du 3 déc. 07:25-07:50 UTC (sans IP)"
for f in /var/log/nginx/access.log /var/log/nginx/access.log.1; do [ -f "$f" ] && awk '/03\/Dec\/2026:0[78]:(2[5-9]|[34][0-9])/ && ($0 ~ /POST \/api|GET \/ HTTP|socket.io\/\?EIO=4&transport=polling HTTP/) { $1=""; print }' "$f"; done | grep -v "t=" | head -200
echo; echo "### nginx : user-agents distincts ce matin 07:00-07:50 UTC (nombre de requêtes)"
for f in /var/log/nginx/access.log /var/log/nginx/access.log.1; do [ -f "$f" ] && awk -F'"' '/03\/Dec\/2026:0[78]:[0-4]/ {print $6}' "$f"; done | sort | uniq -c | sort -rn | head -30
