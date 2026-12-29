// Aufholboost in ganzen Spielen (Peter 26.12.2026: „auch aufholboost in der ersten hz. Der ki gegner tut mir schon leid“). Mensch-Ersatz auf Orange
// (Daumen zum Ball bzw. zum Tor, Pass/Schuss wie passannahme_probe.mjs), gegen Bots der Stufe LV; je Spiel Stand zur Pause und am Ende.
// ORANGE=3: starke Mitspieler = überlegener Mensch wie Peter. Aufruf: node tests/node/aufhol_probe.mjs "<qs>" <stufe> <seedVon> <seedBis>
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
const [qs = '', lv = '2', von = '1', bis = '8'] = process.argv.slice(2), R = [];
for (let s = +von; s <= +bis; s++) {
  const g = new Game(makeParams('penalty=0&' + qs), 7100 + s, { match: true, human: 1, botLevels: [+(process.env.ORANGE || 2), +lv], sonder: true }), Z = new Rng('ah' + s);
  let zeig = 0, a = 0, druck = -9, ab = 0, pause = null, gb = 0, n = 0;
  while (g.rules.phase !== 'end' && !g.rules.golden && g.t < 500) {
    const pl = g.players[g.human], b = g.ball, gx = g.vor(pl.team) * g.cage.hx, habe = g.lastTouch === pl.id && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.2;
    if (g.t >= zeig) { zeig = g.t + 0.2; const tor = Math.atan2(-pl.z * 0.6, gx - pl.x), ball = Math.atan2(b.p.z + b.v.z * 0.25 - pl.z, b.p.x + b.v.x * 0.25 - pl.x); a = (g.lastTouch === pl.id ? tor : ball) + (Z.next() * 2 - 1) * 0.3; }
    if (!habe) ab = g.t + 0.5 + 0.6 * Z.next();
    if (habe && g.t > ab && g.t - druck > 1) druck = g.t;
    const nah = Math.hypot(gx - pl.x, pl.z) < 9, ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: Math.cos(a), mz: Math.sin(a), passDown: g.t - druck < 0.08 && !nah, shotDown: g.t - druck < 0.08 && nah };
    g.step(ins); if (g.rules.half === 1 && g.rules.phase === 'play') { n++; gb += g.sonder.gbW(1); }
    if (!pause && g.rules.half === 2) pause = [...g.score];
  }
  R.push({ pause: pause || [...g.score], ende: [...g.score], gb: gb / Math.max(1, n), so: g.sonder.stats.sonntag, soT: g.sonder.stats.sonntagTor });
}
console.log(JSON.stringify(R));
