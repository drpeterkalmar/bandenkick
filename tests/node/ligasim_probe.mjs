// Messung für die Siegchance der Karriere (Peter 28.12.2026: „liga spiele simulieren mit gewinnwahrscheinlichkeit“): nur Bots, Bedingungen wie im
// Karrierespiel beim Zuschauen (Werte je Tier, Stile, Stadion, ohne Aufholhilfen). Aufruf: node ligasim_probe.mjs <eigenerWert> <stufe> <von> <bis> [stadion] [eigenerStil] [stil] [qs]
// Dauer fest 1,5 min je Halbzeit = RATEN_ZEIT in chance.js, unabhängig von der Spieldauer im Spiel; qs 'dauer=1' misst die echte Länge
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { stadionBasis, stadionSetzen } from '../../src/stadien.js';
import { stufeAus } from '../../src/sim/werte.js';
import { zerstBasis, zerstSetzen } from '../../src/spielwahl.js';
const [wert, stufe, von, bis, stadion = 'park', eigen = 'ausgewogen', stil = 'ausgewogen', qs = 'aufholen=0&goldBoost=0&aufholBlau=0&aufholTor=0&sonntag=0'] = process.argv.slice(2);
const w = { tempo: +wert, schuss: +wert, pass: +wert, zwei: +wert, tor: +wert }, st = stufeAus(+wert);
for (let i = +von; i < +bis; i++) {
  const P = makeParams('penalty=0&dauer=1.5&' + qs); stadionSetzen(P, stadionBasis(P), stadion); zerstSetzen(P, zerstBasis(P), false);
  const t0 = performance.now(), g = new Game(P, 'ls' + i, { match: true, human: -1, botLevel: +stufe, stile: [eigen, stil], sonder: true, werte: [w, w, w, w], botLevels: [st, +stufe], torLevels: [st, +stufe] });
  let pause = null; while (g.rules.phase !== 'end' && g.t < 900) { g.step([]); if (!pause && g.rules.half === 2) pause = [...g.score]; }
  console.log(JSON.stringify({ pro: g.players.length / 2, wert: +wert, stufe: +stufe, i, stadion, eigen, stil, tore: g.score, pause, t: Math.round(g.t), tl: g.rules.goals.map((x) => [Math.round(x.t), x.team, x.pts]), ms: Math.round(performance.now() - t0), faults: g.faults }));
}
