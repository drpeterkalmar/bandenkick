// Peter 25.12.2026: Bäume und Vereinsheim fallen bei den großen Explosionen gegen Ende; größere Fläche des Spielfeldes beschädigt.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { trifft, brocken, reichweite, AB_GROSS } from '../../src/sim/umgebungsschaden.js';
import { feldschaden, einschlag } from '../../src/sim/bodenschaden.js';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
let n = 0, bad = 0; const ok = (t, c, z = '') => { n++; if (!c) bad++; console.log(`${c ? '✅' : '❌'} ${t}${z ? ' – ' + z : ''}`); };
const cage = new Game(makeParams(''), 1, { match: true, human: -1 }).cage, E = (t, gross, s = 1, z = 0) => einschlag({ t, x: s * 12.6, z, gross });
const D = []; for (let i = 0; i < 90; i++) { const a = i * 0.7, r = 28 + (i % 30); D.push([Math.cos(a) * r, Math.sin(a) * r, false]); } for (const s of [-1, 1]) for (let x = -14; x <= 14; x += 1.5) D.push([x, s * 10.8, true]);
const um = (l, t = 99) => D.map(([x, z, k]) => trifft(l, x, z, k, cage)).filter((w) => w && w.t <= t).length, Z = [3, 4.2, 5, 5.9, 6.8, 7.2, 9].map((g) => um([E(1, g)]));
ok('1. Halbzeit bleibt alles stehen, danach fällt immer mehr', Z[0] === 0 && Z[1] === 0 && Z[2] > 0 && Z.every((v, i) => i < 2 || v > Z[i - 1]), Z.join(' ') + ` von ${D.length}`);
ok('Vereinsheim: steht nach kleinen Toren, fliegt beim linken Tor ab der 2. Halbzeit, beim Goldenen Ball von beiden Seiten', !trifft([E(1, 4.2, -1)], -29, -7.5, false, cage) && trifft([E(1, 5.5, -1)], -29, -7.5, false, cage) && !trifft([E(1, 6.8, 1)], -29, -7.5, false, cage) && trifft([E(1, 9, 1)], -29, -7.5, false, cage));
const L = [E(10, 5, 1), E(50, 9, 1)]; ok('Was früher fiel, fiel früher (Wiederholung zeigt den Stand von damals)', um(L, 20) === um([L[0]]) && um(L, 9) === 0 && um(L) === um([L[1]]));
ok('Weg vom Tor, die Welle braucht Zeit', D.every(([x, z, k]) => { const w = trifft([E(1, 9)], x, z, k, cage); return !w || (w.t > 1 && w.dx * (x - 12.6) + w.dz * z > 0 && w.k > 0.3 && w.k <= 1); }));
let tief = 0, sprung = 0, lang = 0; for (let i = 0; i < 40; i++) { const q = { x: -29, y: 0.45 + (i % 4) * 0.8, z: -7, halb: 0.1 }, r = [i / 40, (i * 0.37) % 1, (i * 0.61) % 1, (i * 0.83) % 1], T = { dx: -1, dz: 0, k: 1 }; let v = brocken(q, r, T, 0); if (Math.abs(v.y - q.y) > 1e-9) sprung++;
  for (let a = 0; a < 6; a += 1 / 60) { const p = brocken(q, r, T, a); if (p.y < 0.05) tief++; if (Math.hypot(p.x - v.x, p.y - v.y, p.z - v.z) > 0.4) sprung++; v = p; } if (!v.liegt) lang++; }
ok('Trümmer starten am Haus, fallen nicht durch den Boden, bleiben liegen', !tief && !sprung && !lang, `${tief}/${sprung}/${lang}`);
const F = [3, 4.2, 5, 6.2, 7.2, 9].map((g) => feldschaden([E(1, g)], 9, cage)[0].r); ok('Beschädigte Rasenfläche wächst mit der Explosion', F.every((v, i) => !i || v > F[i - 1]) && F[5] > cage.hx, F.map((v) => v.toFixed(1)).join(' ') + ' m Umkreis');
ok('Rasen vor dem Tor heil, höchstens 16 Einschläge', feldschaden([E(5, 9)], 4, cage).length === 0 && feldschaden(Array.from({ length: 30 }, (_, i) => E(i, 5)), 99, cage).length === 16);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
