// Peter 02.01.2027: „die Pässe … gehen jetzt weit über den Ziel Spieler hinaus und stehen ewig in der Luft, auch auf Ballplätzen ohne
// verminderte Schwerkraft“. Die Flugbahnen wurden einmal je Sitzung gerechnet und galten dann auch auf Plätzen mit anderer Schwerkraft.
// Hier: nach jedem Platzwechsel wird genauso geplant wie in einer frischen Sitzung auf diesem Platz.
import './testplatz.mjs';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { planPass } from '../../src/sim/pass.js';
import { Ball } from '../../src/sim/ball.js';
import { lobTable } from '../../src/sim/hochpass.js';
import { rollTable, chipTable, predictBall, bankRatio, jePhysik } from '../../src/sim/kickplan.js';
import { STADIEN, stadionBasis, stadionSetzen } from '../../src/stadien.js';
let rot = 0, n = 0; const ok = (t, b, x = '') => { n++; if (!b) rot++; console.log(`${b ? '✅' : '❌'} ${t} ${x}`); };
function plaene(P) { // alles, was vorausrechnet, auf dem jetzigen Platz
  const o = [];
  for (let k = 0; k < 12; k++) {
    const g = new Game(P, 't' + k, { match: true, human: 1, botLevel: 2 }); g.rules.phase = 'play'; const a = g.players[1], m = g.players[2], x = -6 + (k % 5), z = -3 + (k % 7);
    a.place(x, z, 0); m.place(x + 5 + (k % 8), z * 0.5, 0); g.players.slice(3).forEach((p, i) => p.place(-12, -5 + 3 * i, 0)); g.ball.place(x + 0.4, 0.11, z); g.lastTouch = 1;
    const p = planPass(g, a, { to: m.id }); o.push([p.u, p.el, p.meet, p.T]);
    if (!k) { const b = new Ball(P); b.place(0, 2, 0); b.v.set(6, 3, 1); o.push(predictBall(P, g.cage, b, 1, 20).map((q) => [q.x, q.y, q.z]), bankRatio(P, g.cage)); }
  }
  const T = lobTable(P), R = rollTable(P), C = chipTable(P), s = (A) => A.reduce((u, v) => u + v, 0); o.push(s(T.X), s(T.Y), s(lobTable(P, true).Z), s(R.X), s(C.R));
  return JSON.stringify(o);
}
const P = makeParams('penalty=0'), B = stadionBasis(P), frisch = {};
for (const s of STADIEN) { const Q = makeParams('penalty=0'); stadionSetzen(Q, stadionBasis(Q), s.id); frisch[s.id] = plaene(Q); }
ok('Plätze mit anderer Schwerkraft planen anders (der Test kann den Fehler sehen)', frisch.park !== frisch.riff && frisch.park !== frisch.mars && frisch.park !== frisch.eis);
for (const id of ['riff', 'park', 'mars', 'tal', 'eis', 'wueste', 'vulkan', 'mars', 'dach']) { stadionSetzen(P, B, id); ok(`Nach dem Wechsel auf ${id}: Pässe wie in einer frischen Sitzung`, plaene(P) === frisch[id]); }
stadionSetzen(P, B, 'park'); const a = jePhysik(P); stadionSetzen(P, B, 'mars'); jePhysik(P); stadionSetzen(P, B, 'park'); ok('Zurück auf einen bekannten Platz wird nichts neu gerechnet', jePhysik(P) === a);
console.log(rot ? `ROT (${rot}/${n})` : `ALLE GRÜN (${n}/${n})`); process.exit(rot ? 1 : 0);
