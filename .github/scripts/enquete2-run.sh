#!/bin/bash
# Lecture seule : extrait les archives dans un dossier temporaire et lance enquete2.sh.
D=$(mktemp -d /tmp/enqXXXXXX); A=""; i=0
for t in $(ls -1tr /var/backups/samiria/*.tar.gz /root/samiria-avant-restauration-*.tar.gz 2>/dev/null); do
  i=$((i+1)); mkdir -p "$D/$i"; tar -xzf "$t" -C "$D/$i" --wildcards '*samiria.json' 2>/dev/null; A="$A $D/$i"
done
sh /root/enq/enquete2.sh /root/enq $A
rm -rf "$D"
