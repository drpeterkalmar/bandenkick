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
const { A, THREE } = await ladeAvatare(NAMEN);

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
// Peter 02.01.2027: „Landung richten, damit er sauber am Rasen liegt“ – tiefster Hautpunkt (jeder zweite) am Boden und beim Aufstehen, in cm
const _v = new THREE.Vector3();
function landung(name, dz, P) {
  const av = new Avatar(A, name, 0, { shadows: false }), x = -10.5, r = { hoch: -99, rumpf: -99, tief: 99, ruck: 0 }; let i = 0, vor = null;
  const takt = (mode, t) => { av.update(1 / 60, spieler({ face: 0, x, z: 0, hand: { mode, dx: 0, dz, t, T: 0.38 }, P }), { x, z: 0, t: i++ / 60, keeper: true });
    av.root.updateMatrixWorld(true); let low = 99, bib = 99;
    for (const o of av.meshes) for (let k = 0; k < o.geometry.attributes.position.count; k += 2) { const y = o.getVertexPosition(k, _v).applyMatrix4(o.matrixWorld).y * 100; low = Math.min(low, y); if (o === av.bib) bib = Math.min(bib, y); }
    const y = av.tilt.position.y * 100; if (vor !== null) r.ruck = Math.max(r.ruck, Math.abs(y - vor)); vor = y; return [low, bib]; };
  for (let k = 0; k < 6; k++) takt('none', 0);
  for (let k = 0; k < 23; k++) r.tief = Math.min(r.tief, takt('dive', (k + 1) / 60)[0]);
  for (let k = 0; k < 18; k++) { const [l, b] = takt('ground', (k + 1) / 60); r.hoch = Math.max(r.hoch, l); r.rumpf = Math.max(r.rumpf, b); r.tief = Math.min(r.tief, l); }
  for (let k = 0; k < 30; k++) r.tief = Math.min(r.tief, takt('none', 0)[0]);
  return r;
}
const sammeln = (P) => { const R = NAMEN.flatMap((n) => [1, -1].map((d) => landung(n, d, P))); return { hoch: Math.max(...R.map((r) => r.hoch)), rumpf: Math.max(...R.map((r) => r.rumpf)), tief: Math.min(...R.map((r) => r.tief)), ruck: Math.max(...R.map((r) => r.ruck)) }; };
const ln = sammeln(STD), la = sammeln(makeParams('hechtLiegt=0'));
check('Landung: liegt am Rasen auf (größter Abstand tiefster Punkt)', ln.hoch, -4, 2, 'cm', `bis 0.54: ${la.hoch.toFixed(1)} cm`);
check('Landung: Rumpf liegt tief (größter Abstand Leibchen)', ln.rumpf, -4, 12, 'cm', `bis 0.54: ${la.rumpf.toFixed(1)} cm`);
check('Absprung bis Aufstehen: nichts steckt im Rasen (tiefster Punkt)', ln.tief, -6, 2, 'cm', `bis 0.54: ${la.tief.toFixed(1)} cm`);
check('Höhe ändert sich nicht ruckartiger als bisher (je Bild)', ln.ruck, 0, la.ruck * 1.35, 'cm', `bis 0.54: ${la.ruck.toFixed(1)} cm`);
check('?hechtLiegt=0: alter Stand schwebt (Gegenprobe)', la.hoch, 8, 99, 'cm');
// Peter 02.01.2027: „lockerer machen, mit ausgestreckten Armen zum Ball und einem angewinkelten Knie“ (statt wie ein Brett)
function haltung(name, dz, P, ball) {
  const av = new Avatar(A, name, 0, { shadows: false }), x = -10.5, p = (n) => new THREE.Vector3().setFromMatrixPosition(av.bones[n].matrixWorld); let i = 0, vor = null; const r = { hand: 99, knie: 0, ruck: 0, ballW: 0, arm: 0 };
  const takt = (mode, t) => { av.update(1 / 60, spieler({ face: 0, x, z: 0, hand: { mode, dx: 0, dz, t, T: 0.38 }, P }), { x, z: 0, t: i++ / 60, keeper: true, ball }); av.root.updateMatrixWorld(true);
    const h = ['L', 'R'].map((s) => p(`Bip01_${s}_Hand`)); if (vor) for (const k of [0, 1]) r.ruck = Math.max(r.ruck, h[k].distanceTo(vor[k]) * 100); vor = h; return h; };
  for (let k = 0; k < 10; k++) takt('none', 0);
  vor = null; const lg = () => av.bones.Bip01_L_Hand.position.length(), arm0 = lg();
  for (let k = 0; k < 23; k++) takt('dive', (k + 1) / 60);
  for (let k = 0; k < 18; k++) { const h = takt('ground', (k + 1) / 60); if (k < 12) continue;
    const U = new THREE.Vector3(...av.koerperAchsen().up), c = p('Bip01_Head'); for (const q of h) r.hand = Math.min(r.hand, q.clone().sub(c).dot(U) * 100);
    const kn = ['L', 'R'].map((s) => { const C = p(`Bip01_${s}_Calf`); return C.clone().sub(p(`Bip01_${s}_Thigh`)).angleTo(p(`Bip01_${s}_Foot`).sub(C)) * 57.3; }); r.knie = Math.max(...kn);
    if (ball) { const e = p('Bip01_L_Forearm'); r.ballW = Math.max(r.ballW, h[0].clone().sub(e).angleTo(new THREE.Vector3(...ball).sub(e)) * 57.3); } }
  for (let k = 0; k < 40; k++) takt('none', 0);
  r.arm = Math.abs(lg() / arm0 - 1);
  for (let k = 0; k < 15; k++) takt('dive', (k + 1) / 60);
  r.lang = lg() / arm0; av.schnitt(); vor = null; for (let k = 0; k < 2; k++) takt('none', 0); r.armS = Math.abs(lg() / arm0 - 1); return r;
}
const hsam = (P) => { const R = NAMEN.flatMap((n) => [1, -1].map((d) => haltung(n, d, P))); return { hand: Math.min(...R.map((r) => r.hand)), knie: Math.min(...R.map((r) => r.knie)), ruck: Math.max(...R.map((r) => r.ruck)), arm: Math.max(...R.map((r) => r.arm)), armS: Math.max(...R.map((r) => r.armS)), lang: Math.min(...R.map((r) => r.lang)) }; };
const hn = hsam(STD), ha = hsam(makeParams('hechtLocker=0'));
check('Haltung am Boden: beide Hände über der Kopfmitte (kleinster Wert)', hn.hand, 20, 60, 'cm', `steif: ${ha.hand.toFixed(0)} cm`);
check('Haltung am Boden: ein Knie angewinkelt (kleinster Wert)', hn.knie, 45, 110, '°', `steif: ${ha.knie.toFixed(0)}°`);
check('Hände springen nicht (größter Weg je Bild, Absprung bis Aufstehen)', hn.ruck, 0, 30, 'cm', `steif: ${ha.ruck.toFixed(1)} cm`);
check('nach dem Aufstehen normale Armlänge (Abweichung)', hn.arm, 0, 0.001);
check('Schnitt mitten im Sprung: sofort normale Armlänge (Abweichung)', hn.armS, 0, 0.001, '', `im Sprung ${hn.lang.toFixed(2)}-fach`);
const bn = haltung('Panda', 1, STD, [-10.1, 0.35, 1.55]), bo = haltung('Panda', 1, STD);
check('Ball nah: Unterarm zeigt zu ihm (größter Winkel)', bn.ballW, 0, 40, '°', `Hand ohne Ball ${bo.hand.toFixed(0)} cm, mit ${bn.hand.toFixed(0)} cm`);
check('?hechtLocker=0: alter Stand hat die Hände an der Hüfte (Gegenprobe)', ha.hand, -99, -20, 'cm');
process.exit(report('Hechtsprung weg vom Tor (Peter 03.12.)', rows) ? 0 : 1);
