// Messung: Wirkung der Werte im Karrierespiel (Peter 27.12.). Aufruf: node kader_probe.mjs [Spiele] ; Bots spielen beide Seiten.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
const N = +(process.argv[2] || 12), alle = (v) => ({ tempo: v, schuss: v, pass: v, zwei: v, tor: v });
export function serie(name, werte, n = N, gegner = 1, qs = '') {
  const P = makeParams(qs); let tor = [0, 0], s = 0, u = 0, stamm = 0, takt = 0, v = 0, vn = 0;
  for (let i = 0; i < n; i++) {
    const g = new Game(P, 'kp' + i, { match: true, human: -1, botLevel: gegner, sonder: false, werte });
    for (let k = 0; k < 120 * 60 * 5 && g.rules.phase !== 'end'; k++) { g.step([]); if (g.rules.phase === 'play') { takt++; if (g.rules.keeper[0] === 0) stamm++; if (k % 12 === 0) for (const p of g.players) if (p.team === 0 && p.id) { v += Math.hypot(p.vx, p.vz); vn++; } } }
    tor[0] += g.score[0]; tor[1] += g.score[1]; if (g.score[0] > g.score[1]) s++; else if (g.score[0] === g.score[1]) u++;
  }
  const r = { name, tore: tor.map((x) => +(x / n).toFixed(2)), siege: s, remis: u, von: n, stamm: Math.round(100 * stamm / takt), tempo: +(v / vn).toFixed(2) };
  console.log(JSON.stringify(r)); return r;
}
if (process.argv[1].endsWith('kader_probe.mjs')) {
  const w = process.argv[3], was = process.argv[4];
  if (w) { const x = alle(40); if (was) x[was] = +w; else Object.assign(x, alle(+w)); serie((was || 'alle') + ' ' + w, [x, x, x, x]); }
  else { serie('ohne', null); for (const x of [40, 70, 95]) serie('alle ' + x, Array(4).fill(alle(x))); }
}
