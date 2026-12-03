// Supprime un compte exclu (demande de Jimmy) et libère ses appareils. À lancer service arrêté.
import { readFileSync, writeFileSync, renameSync, rmSync, existsSync } from 'node:fs';
const [nom] = process.argv.slice(2);
const dir = '/var/lib/samiria';
const key = (s) => String(s).toLowerCase();
const save = JSON.parse(readFileSync(dir + '/samiria.json', 'utf8'));
const pl = Object.values(save.players);
const f = pl.filter((p) => key(p.pseudo) === key(nom));
if (f.length !== 1) { console.log(`ABANDON : comptes trouvés ${f.length}`); process.exit(2); }
const [filleul] = f;
if (filleul.admin || filleul.pseudo === 'JimmyxeTV') { console.log('ABANDON : compte de modération'); process.exit(2); }
console.log(`Compte : exclu=${!!filleul.banned}, appareils=${(filleul.devices ?? []).length}, connexions=${(filleul.ips ?? []).length}, parrain=${filleul.parrain ? 'oui' : 'non'}, cash=${filleul.cash}`);
const filleuls = pl.filter((p) => p.parrain === filleul.id);
console.log(`Filleuls de ce compte : ${filleuls.length}`);
const mesAl = Object.values(save.alliances ?? {}).filter((a) => a.membres?.includes(filleul.id));
for (const a of mesAl) console.log(`Alliance : ${a.membres.length} membre(s), chef=${a.chef === filleul.id}`);
if (mesAl.some((a) => a.chef === filleul.id && a.membres.length > 1)) { console.log('ABANDON : chef d’une alliance avec d’autres membres'); process.exit(2); }
if (filleuls.length) { console.log('ABANDON : a des filleuls'); process.exit(2); }
const mesDev = new Set((filleul.devices ?? []).map(([k]) => 'dev:' + k));
const mesIp = new Set((filleul.ips ?? []).map(([k]) => 'ip:' + k));
const autres = pl.filter((p) => p.id !== filleul.id && p.banned);
const partages = new Set();
for (const p of autres) for (const [k] of p.devices ?? []) partages.add('dev:' + k);
for (const p of autres) for (const [k] of p.ips ?? []) partages.add('ip:' + k);
const bans0 = save.bans ?? [];
save.bans = bans0.filter((k) => !((mesDev.has(k) || mesIp.has(k)) && !partages.has(k)));
console.log(`Interdictions d’appareil/connexion levées : ${bans0.length - save.bans.length} (sur ${bans0.length})`);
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
console.log(`Compte effacé. Joueurs : ${pl.length} → ${Object.keys(save.players).length}`);
