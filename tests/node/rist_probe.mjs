// Messung Innen-/Außenrist (Peter 31.12.2026: „Innen Rist und Außen Rist sind manchmal vertauscht“): passt die Technik zu Fuß, Drall und Richtung?
// Rechter Innenrist und linker Außenrist drehen nach links (sideRps > 0) und gehen eher nach links, die beiden anderen umgekehrt.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { stadionBasis, stadionSetzen } from '../../src/stadien.js';
const n = +(process.argv[2] || 6), Z = {}, INNEN = new Set(['innen', 'innenrist', 'kurve', 'lupfer']), AUSSEN = new Set(['aussen', 'aussenrist']);
for (let i = 0; i < n; i++) {
  const P = makeParams(process.argv[3] || ''); stadionSetzen(P, stadionBasis(P), 'park');
  const g = new Game(P, 'rist' + i, { match: true, human: -1, botLevel: 2 + i % 3, sonder: true });
  while (g.rules.phase !== 'end' && g.t < 400) {
    g.step([]);
    for (const e of g.events) {
      if (e.type !== 'kick' || !(INNEN.has(e.tech) || AUSSEN.has(e.tech))) continue;
      const p = g.players[e.player], f = p.kickFoot, k = p.lastKick, innen = INNEN.has(e.tech), z = Z[`${e.kind}:${e.tech}`] ||= { n: 0, drall: 0, drallFalsch: 0, richt: 0, richtFalsch: 0, fussFalsch: 0 };
      const rechts = -e.dx * Math.sin(p.face) + e.dz * Math.cos(p.face), vorn = e.dx * Math.cos(p.face) + e.dz * Math.sin(p.face), w = Math.atan2(rechts, vorn) * 180 / Math.PI;
      const seite = -(e.x - p.x) * Math.sin(p.face) + (e.z - p.z) * Math.cos(p.face); z.n++;
      if (Math.abs(k.sideRps) > 1) { z.drall++; if (Math.sign(k.sideRps) !== (innen ? f : -f)) z.drallFalsch++; }
      if (Math.abs(w) > 25) { z.richt++; if (Math.sign(w) !== (innen ? -f : f)) z.richtFalsch++; }
      if (Math.abs(seite) > 0.12 && Math.sign(seite) !== f) z.fussFalsch++;
    }
  }
}
for (const [t, z] of Object.entries(Z)) console.log(t.padEnd(18), `n ${z.n} · Drall passt nicht zum Fuß ${z.drallFalsch}/${z.drall} · Richtung passt nicht ${z.richtFalsch}/${z.richt} · Ball auf der anderen Seite ${z.fussFalsch}`);
