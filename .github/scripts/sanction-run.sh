#!/bin/bash
# Sauvegarde, arrêt de Samiria, sanction, relance. Le jeu est toujours relancé, même si la sanction échoue.
M=$(printf %s "$MB" | base64 -d); P=${M%%|*}; F=${M#*|}
T=$(date +%Y%m%d-%H%M%S)
systemctl stop samiria
tar -C /var/lib -czf "/root/samiria-avant-sanction-$T.tar.gz" samiria && echo "Sauvegarde : /root/samiria-avant-sanction-$T.tar.gz ($(du -h /root/samiria-avant-sanction-$T.tar.gz | cut -f1))"
node /root/enq/sanction.mjs "$P" "$F" 1450; echo "code de sortie : $?"
chown -R samiria:samiria /var/lib/samiria
systemctl start samiria; sleep 6
echo "Samiria : $(systemctl is-active samiria), HTTP local $(curl -s -o /dev/null -m 5 -w '%{http_code}' http://127.0.0.1:3471/)"
