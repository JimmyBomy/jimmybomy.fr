#!/bin/bash
# Sauvegarde, arrêt de Samiria, suppression d'un compte exclu, relance. Le jeu est toujours relancé.
M=$(printf %s "$MB" | base64 -d)
T=$(date +%Y%m%d-%H%M%S)
systemctl stop samiria
tar -C /var/lib -czf "/root/samiria-avant-suppression-$T.tar.gz" samiria && echo "Sauvegarde : /root/samiria-avant-suppression-$T.tar.gz"
node /root/enq/suppr.mjs "$M"; echo "code de sortie : $?"
chown -R samiria:samiria /var/lib/samiria
systemctl start samiria; sleep 6
echo "Samiria : $(systemctl is-active samiria), HTTP local $(curl -s -o /dev/null -m 5 -w '%{http_code}' http://127.0.0.1:3471/)"
