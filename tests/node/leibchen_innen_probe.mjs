// Wunsch 09.12.2026 T (Leibchen – Feinschliff): Wie viel der sichtbaren Leibchen-Fläche ist die Innenseite des Stoffs? In Nahaufnahmen
// sah man an Ärmeln, Schultern und um den Schwanz „dunkle, rote Dreiecke“ bzw. einen „dunkelbraunen Ring“ – die Rückseite des Stoffs
// (Material beidseitig, Rückseite von innen beleuchtet). Gezählt wird mit z-Puffer (tests/node/leibchen_flaeche.mjs raster, rueck): sichtbare
// Leibchen-Bildpunkte, deren Dreieck der Kamera die Rückseite zeigt, in % aller sichtbaren Leibchen-Bildpunkte – über 12 Blickrichtungen um
// die Figur, Höhen −15°, 0°, 15°, 33° (Spielkamera quer), 50° (hoch), je Pose (Stand, Lauf, Jubel, Hecht, Schuss) der echten Avatar-Klasse.
// 0 % heißt: Das Material könnte einseitig sein, ohne dass Löcher entstehen.
// Aufruf: node tests/node/leibchen_innen_probe.mjs [ordner …] [--tiere=Teddy]   (Standard: assets/kuscheltiere_n16 assets/kuscheltiere)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { spieler } from './avatar_spieler.mjs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar } = await import('../../src/render/avatars.js');
const { raster, sammle } = await import('./leibchen_flaeche.mjs');
const TIERE = (process.argv.find((a) => a.startsWith('--tiere=')) || '').slice(8);
const NAMEN = [...new Set(SAETZE.kuscheltiere.roster4.flat())].filter((n) => !TIERE || TIERE.split(',').includes(n));
const ORDNER = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!ORDNER.length) ORDNER.push('assets/kuscheltiere_n16', 'assets/kuscheltiere');
export const IPOSEN = { stehen: [spieler(), {}], laufen: [spieler({ speed: 3, vx: 3 }), {}], jubel: [spieler(), { special: 'cheer', armeHoch: 1 }],
  hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }], schuss: [spieler({ speed: 3, vx: 3, kickT: 0.16, techT: 0.18, tech: 'vollspann' }), {}] };
const HOEHEN = [-15, 0, 15, 33, 50].map((g) => (g * Math.PI) / 180), YAWS = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
export function innenAnteil(A, n, THREE, pl, st) {
  const av = new Avatar(A, n, 0, { shadows: false }); av.phase = 0;
  if (st.keeper) for (const g of av.gloves) g.visible = true;
  for (let i = 0; i < 50; i++) av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st });
  av.root.updateMatrixWorld(true);
  const teile = sammle(av.meshes, THREE); let leib = 0, rueck = 0, schlimm = 0;
  for (const el of HOEHEN) for (const yaw of YAWS) {
    const r = raster(teile, [Math.cos(el) * Math.sin(yaw), Math.sin(el), Math.cos(el) * Math.cos(yaw)], 0.004, true);
    leib += r.leib; rueck += r.rueck; schlimm = Math.max(schlimm, r.rueck / (r.leib || 1));
  }
  return { anteil: rueck / (leib || 1), schlimm, rueck: rueck / (HOEHEN.length * YAWS.length) };
}
// (als Modul eingebunden – tests/node/torso.test.mjs – nur innenAnteil/IPOSEN, ohne Probe-Lauf)
const { fileURLToPath } = await import('node:url'), { resolve } = await import('node:path');
const ALLEIN = !!process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
const R = {};
if (ALLEIN) for (const o of ORDNER) {
  const { A, THREE } = await ladeAvatare(NAMEN, { ordner: o });
  R[o] = {};
  for (const n of NAMEN) { R[o][n] = {}; for (const [p, [pl, st]] of Object.entries(IPOSEN)) R[o][n][p] = innenAnteil(A, n, THREE, pl, st); }
}
const f = (x, d = 1) => x.toFixed(d).replace('.', ',');
if (ALLEIN) console.log('Sichtbare Innenseite des Leibchens in % der sichtbaren Leibchen-Fläche (Mittel über 60 Blickrichtungen; in Klammern die schlimmste Richtung)');
if (ALLEIN) for (const o of ORDNER) {
  console.log(`\n${o}\nTier      ` + Object.keys(IPOSEN).map((p) => p.padEnd(16)).join(''));
  for (const n of NAMEN) console.log(n.padEnd(9) + ' ' + Object.keys(IPOSEN).map((p) => `${f(R[o][n][p].anteil * 100, 2)} (${f(R[o][n][p].schlimm * 100)})`.padEnd(16)).join(''));
  const m = (p) => NAMEN.reduce((s, n) => s + R[o][n][p].anteil, 0) / NAMEN.length;
  console.log('Mittel    ' + Object.keys(IPOSEN).map((p) => `${f(m(p) * 100, 2)} %`.padEnd(16)).join(''));
}
if (ALLEIN && process.env.LB_JSON) (await import('node:fs')).writeFileSync(process.env.LB_JSON, JSON.stringify(R, null, 1));
