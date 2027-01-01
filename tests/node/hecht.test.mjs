// Peter 03.12.2026: „torwart auf die andere seite = weg vom tor hechten bzw umfallen, das sieht realistischer aus“.
// Prüft an allen Kuscheltier-Figuren: beim Hechtsprung (Flug und am Boden) zeigt der Kopf zur Hechtseite und nie ins eigene Tor,
// für beide Tore, beide Seiten und schrägen Blick (Torwartblick ±0,8 rad). Gegenprobe ?hechtfeld=0: alter Stand kippte zur Gegenseite.
// Aufruf: node tests/node/hecht.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { report } from './report.mjs';
import { spieler } from './avatar_spieler.mjs';
import { makeParams } from '../../src/sim/params.js';

const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => rows.push({ name, value, lo, hi, unit, note, ok: value >= lo && value <= hi });

const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar } = await import('../../src/render/avatars.js');
const NAMEN = [...new Set(SAETZE.kuscheltiere.roster.flat())];
const { A } = await ladeAvatare(NAMEN);

// Kopfrichtung (Füße → Kopf) der Figur nach t s Hechtsprung; Tormann bei x (eigenes Tor auf dieser Seite), Blick face, Hechtrichtung dz
function kipp(name, x, face, dz, phase, P) {
  const av = new Avatar(A, name, 0, { shadows: false });
  const dx = (P.hechtVor ?? 0) * Math.sign(-x), l = Math.hypot(dx, dz);
  const mk = (mode, t) => spieler({ face, x, z: 0, hand: { mode, dx: dx / l, dz: dz / l, t, T: 0.38 }, P: { slideGroundT: 0.6, ...P } });
  for (let i = 0; i < 6; i++) av.update(1 / 60, mk('none', 0), { x, z: 0, t: i / 60, keeper: true });
  for (let i = 0; i < 14; i++) av.update(1 / 60, mk('dive', (i + 1) / 60), { x, z: 0, t: (6 + i) / 60, keeper: true });
  if (phase === 'boden') for (let i = 0; i < 20; i++) av.update(1 / 60, mk('ground', (i + 1) / 60), { x, z: 0, t: (20 + i) / 60, keeper: true });
  av.root.updateMatrixWorld(true);
  const e = av.tilt.matrixWorld.elements, n = Math.hypot(e[4], e[5], e[6]);
  const k = [e[4] / n, e[5] / n, e[6] / n], kh = Math.hypot(k[0], k[2]) || 1;
  return { zurSeite: (k[0] * dx + k[2] * dz) / l / kh, insFeld: k[0] * Math.sign(-x) / kh, liegt: kh };
}

const STD = makeParams(''), NEU = { hechtfeld: 1, hechtFeld: STD.hechtFeld, hechtVor: STD.hechtVor }, ALT = { hechtfeld: 0, hechtVor: 0.25 }; // (Peter 01.01.2027: seitlich)
const faelle = [];
for (const x of [-10.5, 10.5]) for (const dz of [1, -1]) for (const df of [0, 0.8, -0.8]) for (const ph of ['flug', 'boden']) faelle.push({ x, dz, face: (x < 0 ? 0 : Math.PI) + df, ph });
let minSeite = 9, minFeld = 9, minLiegt = 9, altGegen = 0, altTor = 0;
for (const name of NAMEN) for (const f of faelle) {
  const r = kipp(name, f.x, f.face, f.dz, f.ph, NEU);
  minSeite = Math.min(minSeite, r.zurSeite); minFeld = Math.min(minFeld, r.insFeld); minLiegt = Math.min(minLiegt, r.liegt);
  const a = kipp(name, f.x, f.face, f.dz, f.ph, ALT);
  if (a.zurSeite < 0) altGegen++;
  if (a.insFeld < -0.05) altTor++;
}
const n = NAMEN.length * faelle.length;
check('Kopf zeigt zur Hechtseite (kleinster Anteil, 1 = genau)', minSeite, 0.97, 1, '', `${n} Lagen: ${NAMEN.length} Figuren × beide Tore × beide Seiten × Blick 0/±0,8 × Flug/Boden`);
check('Kopf nie ins eigene Tor (kleinster Anteil Richtung Feld)', minFeld, 0, 0.25);
check('liegt waagrecht (kleinster waagrechter Anteil)', minLiegt, 0.85, 1);
check('?hechtfeld=0: alter Stand kippte zur Gegenseite (Anteil der Lagen)', altGegen / n, 0.99, 1, '', 'Gegenprobe Vorzeichenfehler');
check('?hechtfeld=0: alter Stand kippte teils ins Tor (Lagen)', altTor, 1, Infinity, '', 'schräger Blick');
process.exit(report('Hechtsprung weg vom Tor (Peter 03.12.)', rows) ? 0 : 1);
