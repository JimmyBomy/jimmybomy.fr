// Sanction décidée par Jimmy : retire la prime de parrainage au parrain et efface le compte du filleul.
// À lancer service arrêté. Même effet que « compte:supprimer » (fiche, sessions, alliance, discussion, photo).
import { readFileSync, writeFileSync, renameSync, rmSync, existsSync } from 'node:fs';
const [parrainNom, filleulNom, montant] = process.argv.slice(2);
const dir = '/var/lib/samiria';
const key = (s) => String(s).toLowerCase();
const save = JSON.parse(readFileSync(dir + '/samiria.json', 'utf8'));
const pl = Object.values(save.players);
const g = pl.filter((p) => key(p.pseudo) === key(parrainNom));
const f = pl.filter((p) => key(p.pseudo) === key(filleulNom));
if (g.length !== 1 || f.length !== 1) { console.log(`ABANDON : comptes trouvés ${g.length} / ${f.length}`); process.exit(2); }
const [parrain] = g, [filleul] = f;
if (filleul.parrain !== parrain.id) { console.log('ABANDON : ce n’est pas son filleul'); process.exit(2); }
if (filleul.admin || filleul.pseudo === 'JimmyxeTV') { console.log('ABANDON : compte de modération'); process.exit(2); }
// 1) La prime.
const due = Number(montant);
const avant = parrain.cash;
const retire = Math.round(Math.min(due, Math.max(0, parrain.cash)) * 100) / 100;
parrain.cash = Math.round((parrain.cash - retire) * 100) / 100;
console.log(`Prime : à retirer ${due} €, retiré ${retire} €, reste à retirer ${Math.round((due - retire) * 100) / 100} €. Argent en poche du parrain : ${avant} → ${parrain.cash}`);
// 2) Le compte du filleul : alliance.
const als = save.alliances ?? {};
for (const a of Object.values(als)) {
  a.invites = (a.invites ?? []).filter((x) => x !== filleul.id);
  a.demandes = (a.demandes ?? []).filter((x) => x !== filleul.id);
  if (a.membres?.includes(filleul.id)) {
    a.membres = a.membres.filter((x) => x !== filleul.id);
    if (!a.membres.length) delete als[a.id];
    else if (a.chef === filleul.id) a.chef = a.membres[0];
    console.log('Alliance : le filleul en est retiré');
  }
}
// 3) Fiche, sessions, pseudos.
save.players = Object.fromEntries(Object.entries(save.players).filter(([k]) => k !== filleul.id));
save.sessions = Object.fromEntries(Object.entries(save.sessions ?? {}).filter(([, v]) => v !== filleul.id));
if (save.aliases) save.aliases = Object.fromEntries(Object.entries(save.aliases).filter(([, v]) => v !== filleul.id));
// 4) Discussion.
const cf = dir + '/chat.json';
if (existsSync(cf)) {
  const c = JSON.parse(readFileSync(cf, 'utf8'));
  const gone = new Set((c.messages ?? []).filter((m) => m.uid === filleul.id).map((m) => m.id));
  const canaux = {};
  for (const [k, list] of Object.entries(c.canaux ?? {})) {
    const mine = k.startsWith('mp:') && k.slice(3).split('|').includes(filleul.id);
    for (const m of list) if (mine || m.uid === filleul.id) gone.add(m.id);
    if (!mine) canaux[k] = list.filter((m) => m.uid !== filleul.id);
  }
  c.canaux = canaux;
  c.mutes = Object.fromEntries(Object.entries(c.mutes ?? {}).filter(([k]) => k !== filleul.id));
  c.bloques = Object.fromEntries(Object.entries(c.bloques ?? {}).filter(([k]) => k !== filleul.id).map(([k, l]) => [k, l.filter((x) => x !== filleul.id)]));
  c.messages = (c.messages ?? []).filter((m) => !gone.has(m.id));
  writeFileSync(cf + '.tmp', JSON.stringify(c)); renameSync(cf + '.tmp', cf);
  console.log(`Discussion : ${gone.size} message(s) effacé(s)`);
}
// 5) Photo.
if (/^[\w-]+$/.test(filleul.id)) rmSync(`${dir}/photos/${filleul.id}.webp`, { force: true });
writeFileSync(dir + '/samiria.json.tmp', JSON.stringify(save)); renameSync(dir + '/samiria.json.tmp', dir + '/samiria.json');
console.log(`Compte du filleul effacé. Joueurs : ${pl.length} → ${Object.keys(save.players).length}`);
