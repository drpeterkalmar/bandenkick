import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
// Peter 29.12.2026: „ich sehe manche Tricks noch nicht ausgeführt“ – wie oft kommt jeder Trick im Spiel vor und wie lange ist er im Bild zu sehen?
// Aufruf: node tests/node/trickzahl_probe.mjs [spiele]
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { BallBild } from '../../src/render/ballbild.js';
import { TRICKBILD } from '../../src/render/trickbild.js';
const n = +(process.argv[2] || 4), mensch = process.argv[3] === 'mensch', Z = {}, G = {};
for (let s = 0; s < n; s++) {
  const g = new Game(makeParams('perTeam=4'), 'tz' + s, { match: true, human: -1, botLevel: 2, sonder: true }), bb = new BallBild(); let T = null;
  if (mensch) g.human = 0; // Mensch-Regeln, gesteuert vom Bot
  while (g.rules.phase !== 'end' && g.t < 400) {
    const ev = g.step([]); bb.ereignisse(ev, g);
    for (const e of ev) if (e.type === 'skill') { const z = Z[e.id] || (Z[e.id] = { ok: 0, fehl: 0, sicht: [] }); e.ok ? z.ok++ : z.fehl++; }
    if (bb.T) bb.trickLage(bb.T.p.x, bb.T.p.z);
    bb.lage([g.ball.p.x, g.ball.p.y, g.ball.p.z], g.t);
    if (bb.T !== T) { T = bb.T; if (T) Z[T.id].sicht.push(0); }
    if (T && T.grund && !T.gez) { T.gez = 1; const k = T.grund; G[k] = (G[k] || 0) + 1; }
    if (T && T.w > 0.3) Z[T.id].sicht[Z[T.id].sicht.length - 1] += 1 / 120;
  }
}
for (const id of new Set([...Object.keys(TRICKBILD), ...Object.keys(Z)])) { const z = Z[id] || { ok: 0, fehl: 0, sicht: [] }, a = z.sicht.sort((x, y) => x - y); console.log(id.padEnd(14), TRICKBILD[id] ? 'Bild ja  ' : 'Bild NEIN', 'je Spiel', (z.ok / n).toFixed(1), 'misslungen', (z.fehl / n).toFixed(1), '| sichtbar Mitte', (a[a.length >> 1] || 0).toFixed(2), 's, unter 0,2 s:', a.filter((x) => x < 0.2).length + '/' + a.length); }
console.log('vorzeitig beendet durch', JSON.stringify(G));
