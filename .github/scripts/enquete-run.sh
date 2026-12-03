#!/bin/bash
# Lecture seule : lance l'enquête sur la sauvegarde actuelle et les anciennes. N'écrit que dans un dossier temporaire.
M=$(printf %s "$MB" | base64 -d)
NODE=$(command -v node || ls /usr/local/bin/node /usr/bin/node 2>/dev/null | head -1)
D=$(mktemp -d /tmp/enqXXXXXX)
FILES="/var/lib/samiria/samiria.json"
i=0
for t in $(ls -1tr /var/backups/samiria/*.tar.gz /root/samiria-avant-restauration-*.tar.gz 2>/dev/null); do
  i=$((i+1)); mkdir -p "$D/$i"
  tar -xzf "$t" -C "$D/$i" --wildcards '*samiria.json' 2>/dev/null
  f=$(find "$D/$i" -name samiria.json | head -1)
  [ -n "$f" ] && { echo "## archive $i : $(basename "$t") ($(date -r "$t" '+%F %T %Z'))"; FILES="$FILES $f"; }
done
echo "## fichiers : sauvegarde actuelle puis archives dans l'ordre ci-dessus"
"$NODE" /root/enq/enquete.mjs "$M" $FILES
echo; echo "### journal du service (50 dernières lignes)"
journalctl -u samiria --since 2026-12-02 --no-pager -o short-iso 2>/dev/null | grep -iE -- "$M" | tail -n 50
rm -rf "$D"
