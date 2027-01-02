// Peter 02.01.2027: „Bitte die npc sonntagsschüsse nicht an der Mittellinie ohne Torparadeversuch abfeuern das ist zu auffällig. Vielleicht eher
// im letzten spielfelddrittel mit tw hechten“. Gestellte Lagen über das ganze Feld: wo gibt es einen Sonntagsschuss, und was macht der Tormann?
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Rng } from '../../src/sim/rng.js';
import { stadionBasis, stadionSetzen } from '../../src/stadien.js';
let rot = 0, n = 0; const ok = (t, b, d = '') => { n++; if (!b) rot++; console.log(`${b ? 'OK  ' : 'ROT '} ${t}${d ? ' – ' + d : ''}`); };
function lage(s, { qs = '', T = 1, lv = 2, platz = null, feld = false } = {}) {
  const P = makeParams('penalty=0&' + qs); if (platz) stadionSetzen(P, stadionBasis(P), platz);
  const g = new Game(P, 500 + s, { match: true, human: 1, botLevel: lv, sonder: true }), Z = new Rng('so' + s);
  for (let i = 0; i < 900 && g.rules.phase !== 'play'; i++) g.step([]);
  const v = g.vor(T), gx = v * g.cage.hx, R = g.rules, kid = R.keeper[1 - T], K = g.players[kid];
  const pl = g.players.find((p) => p.team === T && p.id !== R.keeper[T]);
  g.score[T] = 0; g.score[1 - T] = 2; g.step([]); g.sonder.so[T].ab = 0; // liegt zurück, Wartezeit vorbei
  const quer = feld ? 2 + 15 * Z.next() : 4.5 + 3.4 * Z.next(), z = (Z.next() * 2 - 1) * Math.min(5, 0.8 * quer);
  for (const o of g.players) if (o.id !== pl.id && o.id !== kid) { o.x = -v * 9; o.z = (o.id - 2) * 1.5; o.vx = o.vz = 0; }
  const d = Math.hypot(quer, z); K.x = gx - v * (0.9 + 0.5 * Z.next()); K.z = z / d * 1.2 + (Z.next() - 0.5) * 0.5; K.vx = K.vz = 0; K.hand.mode = 'none';
  pl.face = Math.atan2(-z, v * quer); pl.x = gx - v * quer - Math.cos(pl.face) * 0.35; pl.z = z - Math.sin(pl.face) * 0.35; pl.vx = pl.vz = 0; pl.touchCd = 0;
  g.ball.p.set(gx - v * quer, g.ball.r, z); g.ball.v.set(0, 0, 0); g.ball.w.set(0, 0, 0); g.ball.held = -1; g.lastTouch = pl.id; g.lastTouchT = g.t;
  const e = g.sonder.sonntagEcke(pl); if (!e) return { quer, geht: false };
  pl.kickAt({ kind: 'shot', auto: true, mode: 'std', power: 0.8, noise: 1, skill: 1 });
  const r = { quer, geht: true, schuss: null, hecht: null, tor: false, hand: false, nah: 9, weg: 0 }; let kz = 0;
  for (let i = 0; i < 200 && !r.tor; i++) {
    g.step([]);
    for (const q of g.events) {
      if (q.type === 'kick' && q.sonntag && r.schuss == null) { r.schuss = g.t; r.quer = Math.abs(gx - q.x); kz = K.z; }
      if (r.schuss == null) continue;
      if (q.type === 'dive' && q.player === kid && r.hecht == null) { r.hecht = g.t - r.schuss; r.dz = K.hand.dz; }
      if ((q.type === 'parry' || q.type === 'catch') && q.player === kid) r.hand = true;
      if (q.type === 'goal' && q.team === T) { r.tor = true; r.flug = g.t - r.schuss; r.richtig = Math.sign(r.dz) === Math.sign(g.ball.p.z - kz); r.weg = Math.abs(K.z - kz); }
    }
    if (r.schuss != null && !r.tor) r.nah = Math.min(r.nah, Math.hypot(g.ball.p.x - K.x, g.ball.p.z - K.z));
  }
  return r;
}
const reihe = (k, o) => Array.from({ length: k }, (_, s) => lage(s, o)), f = (x) => x.toFixed(2), m = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
{ const neu = reihe(160, { feld: true }).filter((r) => r.geht), alt = reihe(160, { feld: true, qs: 'sonntagTw=0' }).filter((r) => r.geht);
  ok('nur aus dem letzten Drittel (≤ 8 m)', neu.length >= 10 && neu.every((r) => r.quer <= 8.05), `${neu.length} Gelegenheiten, weiteste ${f(Math.max(...neu.map((r) => r.quer)))} m`);
  ok('Gegenprobe ?sonntagTw=0: früher auch aus der Mitte', alt.some((r) => r.quer > 11), `weiteste ${f(Math.max(...alt.map((r) => r.quer)))} m`);
  const as = alt.filter((r) => r.schuss != null); console.log(`     früher gehechtet: ${as.filter((r) => r.hecht != null).length} von ${as.length}`); }
for (const [name, o] of [['CPU-Tormann', { T: 0 }], ['eigener Tormann', { T: 1 }], ['Riff', { T: 1, platz: 'riff' }]]) {
  const a = reihe(60, o), S = a.filter((r) => r.schuss != null), h = S.filter((r) => r.hecht != null), t = S.filter((r) => r.tor);
  ok(`${name}: er hechtet jedes Mal`, S.length >= 8 && h.length === S.length, `${h.length} von ${S.length}, nach ${f(m(h.map((r) => r.hecht)))} s`);
  ok(`${name}: zur richtigen Seite`, t.length > 0 && t.every((r) => r.richtig), `${t.filter((r) => r.richtig).length} von ${t.length}, ${f(m(t.map((r) => r.weg)))} m weit, Ball geht ${f(m(t.map((r) => r.nah)))} m an ihm vorbei (min ${f(Math.min(...t.map((r) => r.nah)))})`);
  ok(`${name}: trotzdem drin`, t.length >= 0.9 * S.length && !S.some((r) => r.hand), `${t.length} von ${S.length}, Flug ${f(m(t.map((r) => r.flug)))} s`);
}
console.log(`${n - rot}/${n} grün`); process.exit(rot ? 1 : 0);
