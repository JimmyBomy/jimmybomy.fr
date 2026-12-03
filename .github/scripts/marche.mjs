// Lecture seule de la Bourse : cours, cours de base, effet des joueurs (sans identifiants), derniers points.
import { readFileSync } from 'node:fs';
const s = JSON.parse(readFileSync('/var/lib/samiria/samiria.json', 'utf8'));
const m = s.market ?? {};
const now = Date.now();
console.log('cours', m.price, 'base', m.base, 'ancre', m.anchor ? Math.exp(m.anchor).toFixed(2) : m.anchor);
const f = Object.values(m.flow ?? {});
const net = f.reduce((a, [v, t]) => a + v * Math.pow(0.5, (now - t) / 3600000), 0);
console.log('voix en cours :', f.length, 'comptes, net pondéré', net.toFixed(2));
const pts = (m.pts ?? []).filter(([t]) => now - t < 12 * 3600000);
console.log('points sur 12 h :', pts.length);
let last = -1e18;
for (const [t, v] of pts) if (t - last >= 30 * 60000) { last = t; console.log(new Date(t).toISOString().slice(5, 16), v.toFixed(2)); }
const e = pts[pts.length - 1]; if (e) console.log('dernier', new Date(e[0]).toISOString().slice(5, 19), e[1].toFixed(2));
console.log('hist 120 min : de', m.hist?.[0], 'à', m.hist?.[m.hist.length - 1]);
