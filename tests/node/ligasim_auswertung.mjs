// Gegenprobe auswerten: node ligasim_auswertung.mjs <kontrolle.jsonl>  (Zeilen aus ligasim_kontrolle.mjs; Spiele, an die nicht angepasst wurde)
import { readFileSync } from 'node:fs';
import { raten, chance, SPIELZEIT } from '../../src/karriere/chance.js';
const X = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse).map((x) => ({ ...x, r: raten({ ...x, pro: 4 }) })).map((x) => ({ ...x, c: chance({ raten: x.r }) }));
const n = X.length, z = (f) => X.reduce((a, x) => a + f(x), 0) / n, p1 = (v) => (100 * v).toFixed(1);
const s = (x) => x.tore[0] > x.tore[1], u = (x) => x.tore[0] === x.tore[1];
console.log(`${n} Spiele · Sieg erwartet ${p1(z((x) => x.c.sieg))} %, echt ${p1(z(s))} % · Remis ${p1(z((x) => x.c.remis))} / ${p1(z(u))} · Niederlage ${p1(z((x) => x.c.nieder))} / ${p1(z((x) => !s(x) && !u(x)))} (Zufall ±${p1(Math.sqrt(0.25 / n))})`);
console.log(`Treffer je Spiel erwartet ${z((x) => x.r[0]).toFixed(2)}:${z((x) => x.r[1]).toFixed(2)}, echt ${[0, 1].map((t) => z((x) => x.tl.filter((g) => g[1] === t).length).toFixed(2)).join(':')}`);
for (const [a, b] of [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.01]]) { const g = X.filter((x) => x.c.sieg >= a && x.c.sieg < b); if (g.length) console.log(`  angezeigt ${a * 100}–${Math.min(100, b * 100)} %: n=${g.length}, im Schnitt ${p1(g.reduce((q, x) => q + x.c.sieg, 0) / g.length)} %, gewonnen ${p1(g.filter(s).length / g.length)} % ± ${p1(Math.sqrt(g.reduce((q, x) => q + x.c.sieg * (1 - x.c.sieg), 0)) / g.length)}`); }
// Mitten im Spiel: Chance zur Halbzeit und 30 s vor Schluss
for (const t of [SPIELZEIT / 2, SPIELZEIT - 30]) { const g = X.map((x) => { const st = [0, 0]; for (const q of x.tl) if (q[0] < t) st[q[1]] += q[2]; return { x, c: chance({ raten: x.r, stand: st, rest: SPIELZEIT - t }) }; });
  for (const [a, b] of [[0, 0.33], [0.33, 0.67], [0.67, 1.01]]) { const h = g.filter((q) => q.c.sieg >= a && q.c.sieg < b); if (h.length) console.log(`  nach ${t} s angezeigt ${Math.round(a * 100)}–${Math.min(100, Math.round(b * 100))} %: n=${h.length}, Schnitt ${p1(h.reduce((q, y) => q + y.c.sieg, 0) / h.length)} %, gewonnen ${p1(h.filter((y) => s(y.x)).length / h.length)} %`); } }
