/* global process, console */
// Enquête LECTURE SEULE sur la Bourse : node bourse.mjs <motif> <samiria.json> [autres sauvegardes, de la plus ancienne à la plus récente]
// N'écrit rien. Pas de mot de passe, d'IP ni d'appareil. Aucun journal des ordres n'existe : on voit
// l'état (actions, coût, cash, voix sur le cours) à chaque sauvegarde + ce que disent les journaux (40 dernières lignes).
import { readFileSync, statSync } from 'node:fs';
const [motif, ...files] = process.argv.slice(2);
const re = new RegExp(motif, 'i');
const d = (t) => (t ? new Date(t).toISOString().replace('T', ' ').slice(0, 19) + 'Z' : '-');
const n = (x) => (x == null ? '-' : Math.round(x * 100) / 100);
for (const file of files) {
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.log(`\n### ${file} : illisible (${e.message})`); continue; }
  const players = Object.values(data.players ?? {});
  const m = data.market ?? {};
  const px = m.price ?? 100;
  const name = (id) => players.find((q) => q.id === id)?.pseudo ?? String(id).slice(0, 6);
  console.log(`\n### ${file} (modifié ${d(statSync(file).mtimeMs)}) : ${players.length} joueurs, cours ${n(px)}, point d'ancrage ${n(Math.exp(m.anchor ?? 0))}`);
  const all = players.filter((p) => (p.actions ?? 0) > 0).sort((a, b) => b.actions * px - a.actions * px);
  console.log(`Joueurs avec des actions : ${all.length}. Top 8 (valeur) : ` + all.slice(0, 8).map((p) => `${re.test(p.pseudo) ? p.pseudo : '#'} ${Math.round(p.actions * px)}`).join(' | '));
  const flow = Object.entries(m.flow ?? {}).map(([id, [v, at]]) => `${re.test(name(id)) ? name(id) : '#'} ${n(v)}@${d(at)}`);
  console.log(`Voix sur le cours (${flow.length}) : ` + flow.join(' ; '));
  for (const p of players.filter((x) => re.test(x.pseudo))) {
    const avg = p.actions > 0 ? p.actionsCost / p.actions : 0;
    console.log(`\n=== ${p.pseudo} créé ${d(p.createdAt)} vu ${d(p.seenAt)} parrain ${name(p.parrain)}`);
    console.log(`cash ${n(p.cash)} coffre ${n(p.coffre)} actions ${n(p.actions)} (valeur ${n(p.actions * px)}) coût ${n(p.actionsCost)} prix moyen ${n(avg)} -> ${avg ? n((px / avg - 1) * 100) + ' %' : '-'}`);
    console.log('Journal lié à la Bourse/OPA/actions :');
    for (const e of (p.journal ?? []).filter((e) => e.kind === 'bourse' || /action|bourse|OPA|vend|ach[eè]t/i.test(e.txt))) console.log(`  ${d(e.t)} [${e.kind}] ${e.txt}${e.other ? ' (avec ' + name(e.other) + ')' : ''}`);
  }
  // Échanges directs entre les comptes du motif (vols/OPA/dons) vus dans les journaux.
  const ids = new Set(players.filter((x) => re.test(x.pseudo)).map((x) => x.id));
  console.log('\nInteractions entre comptes du motif :');
  for (const p of players.filter((x) => ids.has(x.id)))
    for (const e of p.journal ?? []) if (e.other && ids.has(e.other)) console.log(`  ${d(e.t)} ${p.pseudo} [${e.kind}] ${e.txt} (avec ${name(e.other)})`);
}
