/* global process, console */
// Enquête LECTURE SEULE sur un joueur : node enquete.mjs <motif> <samiria.json> [autres samiria.json : sauvegardes]
// N'écrit rien. N'affiche ni mot de passe, ni code de secours, ni IP/appareil en clair (seulement des
// numéros d'empreinte et les autres comptes qui les partagent).
import { readFileSync } from 'node:fs';
const [motif, ...files] = process.argv.slice(2);
const re = new RegExp(motif, 'i');
if (motif === 'SCAN') {
  // Résumé de tous les joueurs (lecture seule) : régularité des actions, nuit, connexions, appareils, alertes autoclic.
  const dm = (t) => new Date(t).toISOString().replace('T', ' ').slice(5, 16);
  for (const file of files) {
    let data;
    try { data = JSON.parse(readFileSync(file, 'utf8')); } catch { console.log(`### ${file} : illisible`); continue; }
    const players = Object.values(data.players ?? {});
    console.log(`\n### ${file} : ${players.length} joueurs`);
    for (const p of players) { try {
      const jr = (p.journal ?? []).slice().sort((a, b) => a.t - b.t);
      const reg = (list, lo, hi) => { let n = 0; for (let i = 1; i < list.length; i++) { const m = (list[i] - list[i - 1]) / 60000; if (m >= lo && m <= hi) n++; } return n; };
      const rach = jr.filter((e) => /^Rachat de (Kiosque|Groupe Vautrin|Holding)/.test(String(e.txt))).map((e) => e.t);
      const rachK = jr.filter((e) => String(e.txt).startsWith('Rachat de Kiosque')).map((e) => e.t);
      const raid = jr.filter((e) => /^Raid express sur/.test(String(e.txt))).map((e) => e.t);
      const nuit = jr.filter((e) => { const h = new Date(e.t).getUTCHours(); return h >= 21 || h < 5; }).length;
      const ips = (p.ips ?? []).map(([, t]) => t).sort((a, b) => a - b);
      const gaps = []; for (let i = 1; i < ips.length; i++) gaps.push(Math.round((ips[i] - ips[i - 1]) / 60000));
      const sh = (list, key) => (list ?? []).filter(([h]) => players.some((q) => q !== p && (q[key] ?? []).some(([h2]) => h2 === h))).length;
      const filleuls = players.filter((q) => q.parrain === p.id).length;
      console.log([
        p.pseudo, 'créé ' + dm(p.createdAt), 'vu ' + dm(p.seenAt), `mach ${p.lv?.mach} atk ${p.lv?.atk}/${p.lv?.def}`, `cash ${Math.round(p.cash ?? 0)} coffre ${Math.round(p.coffre ?? 0)}`,
        `sem ${Math.round(p.weekGain ?? 0)}`, `V/D ${p.won ?? 0}/${p.lost ?? 0}`, `journal ${jr.length}`, `nuit ${nuit}`,
        `rachats ${rach.length} (écart 59-62min : ${reg(rachK, 59, 62)}/${Math.max(0, rachK.length - 1)})`, `raids ${raid.length} (écart 29-32min : ${reg(raid, 29, 32)})`,
        `appareils ${(p.devices ?? []).length} (partagés ${sh(p.devices, 'devices')})`, `connexions ${(p.ips ?? []).length} (partagées ${sh(p.ips, 'ips')}, écarts min ${gaps.slice(-8).join(',') || '-'})`,
        `autoclic ${p.autoclic ? p.autoclic.n : 0}`, `parrain ${p.parrain ? 'oui' : 'non'} filleuls ${filleuls}`, p.banned ? 'EXCLU' : '',
      ].join(' | '));
    } catch (e) { console.log(`${p.pseudo} : erreur ${e.message}`); } }
  }
  await new Promise((r) => process.stdout.write("", r));
  process.exit(0);
}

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
