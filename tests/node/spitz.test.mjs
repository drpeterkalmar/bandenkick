// Peter 12.12.2026: „Bandenkick flankt noch immer nicht neben dem Tor sondern schießt noch immer direkt aus spitzem Winkel. Vielleicht kannst
// du den Winkel zum Tor als Grund zum Flanken verwenden.“ → spitzer Winkel (vorwaerts.js spitzZone, ?spitzflanke=0 = Stand 0.17.2): Kick-Knopf
// flankt dort wie in der Ecke, auch innerhalb der Torraum-Breite und aus der Luft. Messung: spitz_probe.mjs (Bot-Selbstspiel, Mensch drückt Kick).
// Aufruf: node tests/node/spitz.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { einKnopfArt, flankZone } from '../../src/sim/akro.js';
import { spitzZone } from '../../src/sim/vorwaerts.js';
import { attackGoalX } from '../../src/sim/shot.js';
import { spitz } from './spitz_probe.mjs';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const P = makeParams(''), P0 = makeParams('spitzflanke=0');

yes('Standard spitzflanke 1, spitzWinkel 50°, ?spitzflanke=0 = aus', P.spitzflanke === 1 && P.spitzWinkel === 50 && P0.spitzflanke === 0);
{
  const gx = 12;
  yes('Zone: 1 m vor der Grundlinie 2,5 m seitlich (68°) ja, 3 m vor/2 m seitlich (34°) nein, vor der Toröffnung (1,6 m) nein, 7 m vor nein',
    spitzZone(P, gx, 11, 2.5) && spitzZone(P, gx, 11, -2.5) && !spitzZone(P, gx, 9, 2) && !spitzZone(P, gx, 11.5, 1.6) && !spitzZone(P, gx, 5, 7.5)
    && spitzZone(P, -gx, -11, 2.5) && !spitzZone(P0, gx, 11, 2.5));
  yes('?spitzWinkel=70: 68° nicht mehr spitz', !spitzZone(makeParams('spitzWinkel=70'), gx, 11, 2.5));
  yes('Ecke neben dem Tor bleibt Flanken-Zone', flankZone(P, gx, 7, 4) && flankZone(P0, gx, 7, 4));
}
// Ein-Knopf im spitzen Winkel innerhalb der Torraum-Breite (bisher „Mitte = immer Schuss“)
const art = (qs, dx, z) => {
  const Pq = makeParams(qs), g = new Game(Pq, 4, { match: true, human: 0 }); g.rules.phase = 'play';
  const me = g.players[0], gx = attackGoalX(g, me), s = Math.sign(gx), f = Math.atan2(-z, s * dx);
  me.place(gx - s * (dx + 0.4), z, f); g.ball.place(gx - s * dx, g.ball.r, z); g.lastTouch = 0;
  const m = g.players.find((p) => p.team === 0 && p.id !== 0 && p.id !== g.rules.keeper[0]); m.place(gx - s * 5, -1, 0);
  for (const o of g.players) if (o.team === 1 && o.id !== g.rules.keeper[1]) o.place(-s * 4, -3 + o.id, 0);
  g.players[g.rules.keeper[1]].place(gx - s * 0.6, 0.8, s > 0 ? Math.PI : 0);
  return einKnopfArt(g, me, null);
};
yes('Ein-Knopf 1 m vor der Grundlinie, 2,5 m seitlich, Mitspieler vor dem Tor → Flanke; Stand 0.17.2 → Schuss',
  art('', 1, 2.5) === 'pass' && art('spitzflanke=0', 1, 2.5) === 'shot', `neu ${art('', 1, 2.5)}, alt ${art('spitzflanke=0', 1, 2.5)}`);
yes('Ein-Knopf mittig 4 m vor dem Tor → weiter Schuss', art('', 4, 0) === 'shot', art('', 4, 0));

// Selbstspiel: was der Kick-Knopf im spitzen Winkel wirklich spielt
{
  const n = (r) => ({ d: r.innen.druecke + r.aussen.druecke, s: r.innen.schuss + r.aussen.schuss, p: r.innen.pass + r.aussen.pass });
  const neu = n(spitz('', 3)), alt = n(spitz('spitzflanke=0', 3));
  check('Selbstspiel: Schussanteil des Kick-Knopfs im spitzen Winkel', neu.s / neu.d, 0, 0.15, '', 0.06, `neu ${neu.s} Schüsse/${neu.p} Flanken bei ${neu.d} Drücken, Stand 0.17.2 ${alt.s}/${alt.p} bei ${alt.d}`);
  check('… deutlich weniger als Stand 0.17.2', (alt.s / alt.d) - (neu.s / neu.d), 0.1, 1, '', null);
}

process.exit(report('Spitzer Winkel → Flanke (Peter 12.12.)', rows) ? 0 : 1);
