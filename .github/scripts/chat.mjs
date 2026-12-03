/* global process, console */
// Lecture seule : messages (général, privés, alliances) écrits par ces pseudos ou qui les citent.
import { readFileSync } from 'node:fs';
const [motif, file] = process.argv.slice(2);
const re = new RegExp(motif, 'i');
const c = JSON.parse(readFileSync(file, 'utf8'));
const all = [...(c.messages ?? []).map((m) => ({ ...m, canal: m.canal ?? 'général' })), ...Object.entries(c.canaux ?? {}).flatMap(([k, l]) => l.map((m) => ({ ...m, canal: k })))];
const d = (t) => new Date(t).toISOString().slice(0, 19) + 'Z';
for (const m of all.filter((m) => re.test(m.pseudo) || re.test(m.vers ?? '') || re.test(m.txt)).sort((a, b) => a.t - b.t))
  console.log(`${d(m.t)} [${m.canal.startsWith('mp:') ? 'MP' : m.canal}] ${m.pseudo}${m.vers ? ' → ' + m.vers : ''} : ${m.txt}`);
