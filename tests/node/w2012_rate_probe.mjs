// W2012: Wirkung der Gold-Boost-Regler einzeln messen – Orange dauerhaft geboostet (w = 1), Bot gegen Bot, sec s Spielzeit ab Anstoß
// (ohne Goldenen Ball, Tore zählen einfach). Ausgabe: Tore Orange/Blau je Minute. Aufruf: node … <seedVon> <seedBis> <sec> [query]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
const [von = 1, bis = 4, sec = 60, qs = ''] = process.argv.slice(2);
let o = 0, b = 0, T = 0, schuss = [0, 0];
for (let s = +von; s <= +bis; s++) {
  const P = makeParams(qs);
  const g = new Game(P, s, { match: true, human: -1, sonder: true });
  g.sonder.goldBoost = function () { this.gb = [1, 0]; };
  g.rules.halfLen = 1e9; g.sonder.karten = [];
  while (g.rules.clock < +sec && g.t < 3 * sec) { g.step([]); for (const e of g.events) if (e.type === 'kick' && e.kind === 'shot' && e.player >= 0) schuss[g.players[e.player].team]++; }
  o += g.score[0]; b += g.score[1]; T += g.rules.clock;
}
console.log(qs.padEnd(40), 'Tore/min O', (o / T * 60).toFixed(2), 'B', (b / T * 60).toFixed(2), 'Schüsse/min O', (schuss[0] / T * 60).toFixed(1), 'B', (schuss[1] / T * 60).toFixed(1), `(${o}:${b} in ${T.toFixed(0)} s)`);
