/* global process, console */
// Enquête LECTURE SEULE sur un joueur : node enquete.mjs <motif> <samiria.json> [autres samiria.json : sauvegardes]
// N'écrit rien. N'affiche ni mot de passe, ni code de secours, ni IP/appareil en clair (seulement des
// numéros d'empreinte et les autres comptes qui les partagent).
import { readFileSync } from 'node:fs';
const [motif, ...files] = process.argv.slice(2);
const re = new RegExp(motif, 'i');
const short = (k) => (k ? String(k).slice(0, 6) : '-');
const d = (t) => (t ? new Date(t).toISOString().replace('T', ' ').slice(0, 19) + 'Z' : '-');
for (const file of files) {
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.log(`\n### ${file} : illisible (${e.message})`); continue; }
  const players = Object.values(data.players ?? {});
  const px = data.market?.price ?? 100;
  const fort = (p) => (p.cash ?? 0) + (p.coffre ?? 0) + (p.actions ?? 0) * px;
  const ranked = [...players].sort((a, b) => fort(b) - fort(a));
  console.log(`\n### ${file} : ${players.length} joueurs, cours ${px}`);
  console.log('Classement (cash+coffre+bourse, sans investi) : ' + ranked.slice(0, 12).map((p, i) => `${i + 1}.${re.test(p.pseudo) ? p.pseudo : '#'} ${Math.round(fort(p))}`).join(' | '));
  for (const p of players.filter((x) => re.test(x.pseudo))) {
    const { hash, secours, ips, devices, ipKey, journal, ...rest } = p;
    void hash; void secours;
    console.log(`\n=== ${p.pseudo} (id ${short(p.id)}) rang ${ranked.indexOf(p) + 1}/${players.length}`);
    console.log(`créé ${d(p.createdAt)} · vu ${d(p.seenAt)} · settled ${d(p.settledAt)}`);
    console.log('Champs : ' + JSON.stringify(rest, (k, v) => (k === 'cooldowns' || k === 'revenge' || k === 'espions' || k === 'espionCd' || k === 'pris' ? Object.fromEntries(Object.entries(v ?? {}).map(([id, x]) => [players.find((q) => q.id === id)?.pseudo ?? short(id), x])) : v)));
    const shares = (list, key) => (list ?? []).map(([h, t]) => {
      const autres = players.filter((q) => q !== p && (q[key] ?? []).some(([h2]) => h2 === h)).map((q) => q.pseudo);
      return `${short(h)}@${d(t)}${autres.length ? ' partagé avec ' + autres.join(',') : ''}`;
    });
    console.log('Appareils : ' + shares(devices, 'devices').join(' ; '));
    console.log('Connexions : ' + shares(ips, 'ips').join(' ; '));
    const ipk = players.filter((q) => q !== p && q.ipKey && q.ipKey === ipKey).map((q) => q.pseudo);
    console.log('Même IP de création que : ' + (ipk.join(',') || 'personne'));
    const filleuls = players.filter((q) => q.parrain === p.id).map((q) => q.pseudo);
    console.log('Filleuls : ' + (filleuls.join(',') || 'aucun') + ' · parrain : ' + (players.find((q) => q.id === p.parrain)?.pseudo ?? '-'));
    console.log('Journal (récent en haut) :');
    for (const e of journal ?? []) console.log(`  ${d(e.t)} [${e.kind}] ${e.txt}${e.other ? ' (avec ' + (players.find((q) => q.id === e.other)?.pseudo ?? short(e.other)) + ')' : ''}`);
    // Ce que les autres journaux disent de lui (vols subis/gagnés contre lui).
    const autour = players.filter((q) => q !== p).flatMap((q) => (q.journal ?? []).filter((e) => e.other === p.id || e.txt.includes(p.pseudo)).map((e) => ({ ...e, qui: q.pseudo })));
    console.log('Dans les journaux des autres :');
    for (const e of autour.sort((a, b) => b.t - a.t)) console.log(`  ${d(e.t)} ${e.qui} [${e.kind}] ${e.txt}`);
  }
  // Paris, live, alliances : lignes qui le citent ailleurs dans la sauvegarde (hors joueurs).
  const { players: _pl, ...others } = data;
  void _pl;
  const hits = [];
  const ids = new Set(players.filter((x) => re.test(x.pseudo)).map((x) => x.id));
  const walk = (o, path) => {
    if (o && typeof o === 'object') { for (const [k, v] of Object.entries(o)) walk(v, path + '.' + k); return; }
    if (typeof o === 'string' && (ids.has(o) || re.test(o))) hits.push(path);
  };
  walk(others, '');
  console.log('Cité ailleurs dans la sauvegarde : ' + (hits.slice(0, 40).join(' ; ') || 'nulle part'));
}
