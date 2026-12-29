import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
// Messung zur Verlängerung (Peter 28.12.2026: „keine Remis […] 30s Verlängerung und dann penalty schießen“): Spiele ab Gleichstand kurz vor dem
// Abpfiff, nur Bots, Bedingungen wie beim Zuschauen. Aufruf: node verl_probe.mjs <eigenerWert> <stufe> <von> <bis> [nurPenalty] → je Zeile JSON
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { stadionBasis, stadionSetzen } from '../../src/stadien.js';
import { stufeAus } from '../../src/sim/werte.js';
import { zerstBasis, zerstSetzen } from '../../src/spielwahl.js';
const [wert, stufe, von, bis, nurPen] = process.argv.slice(2), w = { tempo: +wert, schuss: +wert, pass: +wert, zwei: +wert, tor: +wert }, st = stufeAus(+wert);
for (let i = +von; i < +bis; i++) {
  const P = makeParams(`penalty=1&perTeam=4&verlZeit=${nurPen ? 0 : 30}`); stadionSetzen(P, stadionBasis(P), 'park'); zerstSetzen(P, zerstBasis(P), false);
  const g = new Game(P, 'vl' + i, { match: true, human: -1, botLevel: +stufe, sonder: true, werte: [w, w, w, w], botLevels: [st, +stufe], torLevels: [st, +stufe] }), R = g.rules; g.fair = true;
  for (let n = 0; n < 240; n++) g.step([]);
  R.half = 2; R.clock = 2 * R.halfLen - 0.02; g.score[0] = g.score[1] = 0; R.goals.length = 0;
  while (R.phase !== 'end' && g.t < 600) g.step([]);
  console.log(JSON.stringify({ wert: +wert, stufe: +stufe, i, nv: !!R.verl && !R.pen, pen: R.pen ? R.pen.tore : null, sieger: R.winner, uhr: +(R.clock - 2 * R.halfLen).toFixed(1), t: Math.round(g.t), tore: g.score, pts: R.goals.map((x) => x.pts), faults: g.faults }));
}
