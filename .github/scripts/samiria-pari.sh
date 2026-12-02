#!/bin/bash
# Cherche une mise de 600 € (pari « hausse ») : seulement des montants et des heures, aucun pseudo.
set -u
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
B=$(ls -t /root/samiria-avant-restauration-*.tar.gz 2>/dev/null | head -1)
[ -n "$B" ] && tar -C "$D" -xzf "$B" samiria/samiria.json 2>/dev/null
cat > "$D/v.js" <<'JS'
const fs = require('fs');
for (const [nom, f] of [['actuel (sauvegarde 23 h 01 remise)', '/var/lib/samiria/samiria.json'], ['mis de côté (nouveau serveur 23 h 02-23 h 32)', process.argv[2] + '/samiria/samiria.json']]) {
  let s; try { s = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { console.log(nom + ' : illisible'); continue; }
  const ps = Array.isArray(s.players) ? s.players : Object.values(s.players || {});
  const enCours = ps.flatMap((p, i) => (p.paris || []).map((b) => `joueur n°${i} ${b.stake} €`));
  console.log(`== ${nom} : mises en cours : ${enCours.join(', ') || 'aucune'}`);
  for (const [i, p] of ps.entries())
    for (const e of p.journal || [])
      if (/pari/i.test(e.txt) && /6\d\d/.test(e.txt) && e.t > Date.parse('2026-12-02T12:00Z'))
        console.log(`  joueur n°${i} ${new Date(e.t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })} ${e.kind} : ${e.txt.replace(/«[^»]*»/g, '«…»')}`);
}
JS
node "$D/v.js" "$D"
echo "== Journal du service (mises rendues au démarrage)"
journalctl -u samiria --since "2026-12-02 12:00" --no-pager -o short-iso 2>/dev/null | grep -E 'mise\(s\) rendue|Started' | tail -n 10
