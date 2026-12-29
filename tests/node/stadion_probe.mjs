// Bot-Spiele je Stadion (Peter 26.12.2026: „unter Wasser oder im Weltraum mit entsprechender Physik“): bleibt das Spiel mit anderer
// Schwerkraft, Luft und Reibung spielbar? Aufruf: node tests/node/stadion_probe.mjs <stadion> [von=1] [bis=4] [stufe=2]
//   tore/schuesse/paesse je Spiel · hoch = Zeitanteil Ball über 1,5 m (%) · hMax größte Ballhöhe (m) · roll = Weg eines 8-m/s-Passes (m)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { pathToFileURL } from 'node:url';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { stadionBasis, stadionSetzen } from '../../src/stadien.js';
export function stadionProbe(id, von = 1, bis = 4, stufe = 2) {
  const S = { t: [0, 0], sch: 0, pas: 0, hoch: 0, n: 0, hMax: 0, sek: 0, kaputt: 0, spiele: 0 };
  for (let s = von; s <= bis; s++) {
    const P = makeParams('penalty=0'); stadionSetzen(P, stadionBasis(P), id);
    const g = new Game(P, 7100 + s, { match: true, human: -1, botLevels: [stufe, stufe] }); let lp = null;
    while (g.rules.phase !== 'end' && !g.rules.golden && g.t < 500) {
      g.step([]); const b = g.ball.p;
      if (g.lastPass && g.lastPass.t !== lp) { lp = g.lastPass.t; S.pas++; }
      if (![b.x, b.y, b.z].every(Number.isFinite)) { S.kaputt++; break; }
      if (g.rules.phase === 'play') { S.n++; if (b.y > 1.5) S.hoch++; S.hMax = Math.max(S.hMax, b.y); }
    }
    if (g.t >= 500) S.kaputt++;
    S.spiele++; S.t[0] += g.score[0]; S.t[1] += g.score[1]; S.sch += g.bots.stats.shots; S.sek += g.t;
  }
  const r = (v, k = 1) => +(v / S.spiele).toFixed(k);
  return { id, spiele: S.spiele, tore: `${r(S.t[0])}:${r(S.t[1])}`, summe: r(S.t[0] + S.t[1]), schuesse: r(S.sch), paesse: r(S.pas), hoch: +(100 * S.hoch / S.n).toFixed(1), hMax: +S.hMax.toFixed(1), sek: r(S.sek, 0), kaputt: S.kaputt };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const [, , id = 'park', a = '1', b = '4', l = '2'] = process.argv; console.log(JSON.stringify(stadionProbe(id, +a, +b, +l))); }
