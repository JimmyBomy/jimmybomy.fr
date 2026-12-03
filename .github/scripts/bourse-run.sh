#!/bin/bash
# Lecture seule : extrait les sauvegardes locales dans un dossier temporaire et lance bourse.sh.
D=$(mktemp -d /tmp/bourXXXXXX); A=""; i=0
for t in $(ls -1tr /var/backups/samiria/*.tar.gz 2>/dev/null); do
  i=$((i+1)); mkdir -p "$D/$i"; tar -xzf "$t" -C "$D/$i" --wildcards '*samiria.json' 2>/dev/null; A="$A $D/$i"; echo "## archive $i : $(basename "$t")"
done
sh /root/enq/bourse.sh /root/enq $A
rm -rf "$D"
