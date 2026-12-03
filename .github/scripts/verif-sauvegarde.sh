#!/bin/bash
# Lecture seule + essai de restauration sur une COPIE dans /tmp (jamais sur /var/lib/samiria, jamais le service).
export PATH=/opt/node22/bin:$PATH
echo "== minuterie"; systemctl is-enabled samiria-sauvegarde.timer; systemctl is-active samiria-sauvegarde.timer
systemctl list-timers samiria-sauvegarde.timer --no-pager | head -2
echo "== dernières exécutions"; systemctl show samiria-sauvegarde.service -p Result -p ExecMainStartTimestamp -p ExecMainStatus
journalctl -u samiria-sauvegarde --no-pager -o short-iso 2>/dev/null | grep -E 'Started|Finished|Failed|OK :' | tail -n 8
echo "== réglages de conservation"
grep -hE '^GARDER_' /srv/samiria/app/deploy/sauvegarde.conf /etc/samiria/sauvegarde.env 2>/dev/null
echo "== archives locales"; ls -l --time-style=long-iso /var/backups/samiria/ | awk '{print $5, $6, $7, $8}'
echo "== dépôt hors serveur (noms seulement)"
export GIT_SSH_COMMAND="ssh -i /etc/samiria/sauvegarde_cle -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
C=$(mktemp -d /tmp/depotXXXXXX); git clone -q --depth 1 git@github.com:JimmyBomy/samiria-sauvegardes.git "$C/d" 2>&1 | tail -1
ls -l "$C/d" 2>/dev/null | awk '{print $5, $9}' | grep age; head -c 21 "$C/d"/samiria-*.tar.gz.age 2>/dev/null | head -c 21 | tr -d '\0' ; echo
echo "== essai de restauration sur une copie"
T=$(mktemp -d /tmp/essaiXXXXXX); N=$(ls -1 /var/backups/samiria/samiria-*.tar.gz | sort | tail -1)
SAMIRIA_DATA_DIR="$T/data" SAMIRIA_SERVICE=- bash /srv/samiria/app/deploy/restaurer.sh "$N" 2>&1 | tail -4
echo "contenu restauré : $(ls "$T/data" | tr '\n' ' ') ; photos : $(ls "$T/data/photos" 2>/dev/null | wc -l)"
echo "même nombre de joueurs que la base en ligne : $(node -e 'const f=p=>Object.keys(JSON.parse(require("fs").readFileSync(p,"utf8")).players).length;console.log(f(process.argv[1]),"copie /",f("/var/lib/samiria/samiria.json"),"en ligne")' "$T/data/samiria.json")"
rm -rf "$T" "$C"
