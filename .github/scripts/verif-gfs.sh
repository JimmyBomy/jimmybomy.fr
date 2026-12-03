#!/bin/bash
echo "== minuteries"; systemctl list-timers 'samiria-sauvegarde*' --no-pager | awk 'NR<=4{print}' | cut -c1-130
for t in samiria-sauvegarde.timer samiria-sauvegarde-heure.timer samiria-sauvegarde-frequente.timer; do echo "$t : $(systemctl is-enabled $t 2>&1) / $(systemctl is-active $t 2>&1)"; done
echo "== copie de l'heure maintenant"; systemctl start samiria-sauvegarde-heure.service; journalctl -u samiria-sauvegarde-heure --no-pager -o cat --since '-2min' | grep -E 'OK|Copie|Failed'
echo "== dossiers"; ls -l /var/backups/samiria/heures 2>/dev/null | awk 'NR>1{print $5,$9}'; ls -d /var/backups/samiria/frequentes 2>&1 | tail -1
grep -hE '^GARDER_' /srv/samiria/app/deploy/sauvegarde.conf
