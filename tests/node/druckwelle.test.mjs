// Peter 25.12.2026: Druckwelle der Torexplosion – ab der zweiten Halbzeit fliegen die Spieler zunehmend weg, beim Goldenen Ball am weitesten und das Tor
// zerlegt es; niemand durch Bande oder Boden, live = Wiederholung, Simulation unverändert.
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { ReplayRecorder } from '../../src/sim/replay.js';
import { wuchtVon, wuchtAusRec, imTornetz, wuchtAus, wuchtAmBall, mitDruck, OHNE_NETZ } from '../../src/sim/torwucht.js';
import { druckStaerke, wurf, flugLage, torBricht } from '../../src/sim/druckwelle.js';
let bad = 0, n = 0; const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(`${v ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); };
const P = makeParams('torMehr=0'), k = (o) => druckStaerke({ speed: 15, zeit: 0.5, gruende: [], ...o }, P), R = [0.1, 0.4, 0.5, 0.7, 0.9, 1].map((zeit) => k({ zeit }));
ok('Erste Halbzeit ohne Druckwelle, zweite steigend', R[0] === 0 && R[1] === 0 && R.slice(2).every((x, i, a) => x > (i ? a[i - 1] : 0)), R.map((x) => x.toFixed(2)).join(' '));
ok('Goldener Ball und Golden Goal am stärksten', k({ zeit: 0.9, gruende: ['gold'] }) === 1 && k({ zeit: 1, golden: true }) === 1 && k({ zeit: 1, fuehrung: true }) < 1);
ok('Schalter torDruck=0, Übungen ohne Druckwelle', druckStaerke({ zeit: 1, golden: true }, makeParams('torDruck=0')) === 0 && druckStaerke({ speed: 40 }, P) === 0);
{ // Peter 25.12. abends: 1. Halbzeit = 2. Halbzeit aus 0.28, 2. Halbzeit und Goldener Ball stärker
  const N = makeParams(''), m = (o) => druckStaerke({ speed: 15, gruende: [], ...o }, N), h1 = [0, 0.2, 0.499].map((zeit) => m({ zeit })), h2 = [0.5, 0.75, 1].map((zeit) => m({ zeit }));
  ok('Neu: 1. Halbzeit genau wie die 2. aus 0.28, 2. darüber, Goldener Ball am stärksten', [0, 0.2, 0.499].every((z, i) => Math.abs(h1[i] - k({ zeit: z + 0.5 })) < 1e-9) && h2[0] > m({ zeit: 0.49, fuehrung: true }) && h2[0] < h2[1] && h2[1] < h2[2] && m({ zeit: 0.9, gruende: ['gold'] }) > m({ zeit: 1, fuehrung: true }), `${[...h1, ...h2, m({ golden: true, zeit: 1 })].map((x) => x.toFixed(2)).join(' ')}`);
}
const cage = new Game(P, 1, { match: true, human: -1 }).cage, weit = {}, hoch = {}; let raus = 0, tief = 0, sprung = 0;
for (const druck of [0.3, 0.5, 0.8, 1, 1.4, 1.8]) { let w = 0, h = 0, z = 0;
  for (const s of [1, -1]) for (let x = -11; x <= 11; x += 2) for (let q = -6.5; q <= 6.5; q += 1.3) {
    const E = { x: s * 12.6, y: 0.8, z: 0.4, t: 3, druck, plaetze: [{ x, z: q }] }, W = wurf(E, 0, cage); z++; if (!W) continue; w += W.weit; h = Math.max(h, W.hoch); let v = null;
    for (let a = 0; a < 4; a += 1 / 60) { const L = flugLage(W, a, x, q), p = L || { x, z: q, y: 0 }; if (Math.abs(p.x) > cage.hx - 0.4 || Math.abs(p.z) > cage.hz - 0.4) raus++; if (p.y < 0) tief++; if (v && Math.hypot(p.x - v.x, p.y - v.y, p.z - v.z) > 0.5) sprung++; v = p; }
  } weit[druck] = w / z; hoch[druck] = h; }
const f = (o) => Object.values(o).map((x) => x.toFixed(1)).join(' < ');
ok('Je stärker, desto weiter und höher', f(weit) && weit[1.8] > weit[1.4] && weit[1.4] > weit[1] && weit[1] > weit[0.8] && weit[0.8] > weit[0.5] && weit[0.5] > weit[0.3] && hoch[1] > 2.5, `Weite ${f(weit)} m, Höhe ${f(hoch)} m`);
ok('Niemand durch Bande oder Boden, keine Sprünge im Bild', !raus && !tief && !sprung, `${raus}/${tief}/${sprung}`);
let tore = 0, gleich = 0, bricht = 0, frueh = 0; const PN = makeParams('');
for (let s = 1; s <= 10; s++) {
  const g = new Game(makeParams('penalty=0'), s, { match: true, human: -1, botLevels: [2, 2] }), rec = new ReplayRecorder(g.players.length); let goal = null, L = null;
  while (g.rules.phase !== 'end' && g.t < 400) {
    const ev = g.step([]); rec.record(g, ev); for (const e of ev) if (e.type === 'goal') { goal = { ...e, t: g.t - DT }; L = null; }
    if (!goal) continue; const w = wuchtVon(goal, PN);
    if (!L) { if (imTornetz(g.ball, g.cage)) L = mitDruck(wuchtAus(g.ball, g.t, w.stufe, w.gross, goal.team), w.druck, g.players); else if (g.t - goal.t >= OHNE_NETZ) L = mitDruck(wuchtAmBall(g.ball, g.t, 0, w.gross, goal.team), w.druck, g.players); }
    if (g.t - goal.t > 0.9) { if (L && L.druck) { tore++; if (torBricht(L)) bricht++; const r = wuchtAusRec(rec, goal, PN, g.cage); if (r && r.druck === L.druck && r.plaetze.every((p, i) => Math.hypot(p.x - L.plaetze[i].x, p.z - L.plaetze[i].z) < 0.35)) gleich++; } else frueh++; goal = null; }
  }
}
ok('Wiederholung: gleiche Stärke und Plätze', tore > 15 && gleich === tore && !frueh, `${gleich}/${tore}, Tor zerlegt bei ${bricht}`);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
