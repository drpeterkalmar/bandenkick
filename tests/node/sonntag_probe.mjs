// Sonntagsschüsse in ganzen Spielen (Peter 02.01.2027: „nicht an der Mittellinie ohne Torparadeversuch … eher im letzten Spielfelddrittel mit
// tw hechten“): je Schuss Abstand zum Tor, hechtet der Tormann (Sprung nach dem Schuss, vor dem Tor, zur richtigen Seite), Tor?
// Mensch-Ersatz wie aufhol_probe.mjs. Aufruf: node tests/node/sonntag_probe.mjs "<qs>" <stufe> <seedVon> <seedBis>   (ORANGE=3: überlegener Mensch)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
const [qs = '', lv = '2', von = '1', bis = '8'] = process.argv.slice(2), S = [], E = [];
for (let s = +von; s <= +bis; s++) {
  const g = new Game(makeParams('penalty=0&' + qs), 7100 + s, { match: true, human: 1, botLevels: [+(process.env.ORANGE || 2), +lv], sonder: true }), Z = new Rng('ah' + s);
  let zeig = 0, a = 0, druck = -9, ab = 0, offen = null;
  while (g.rules.phase !== 'end' && !g.rules.golden && g.t < 500) {
    const pl = g.players[g.human], b = g.ball, gx = g.vor(pl.team) * g.cage.hx, habe = g.lastTouch === pl.id && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.2;
    if (g.t >= zeig) { zeig = g.t + 0.2; const tor = Math.atan2(-pl.z * 0.6, gx - pl.x), ball = Math.atan2(b.p.z + b.v.z * 0.25 - pl.z, b.p.x + b.v.x * 0.25 - pl.x); a = (g.lastTouch === pl.id ? tor : ball) + (Z.next() * 2 - 1) * 0.3; }
    if (!habe) ab = g.t + 0.5 + 0.6 * Z.next();
    if (habe && g.t > ab && g.t - druck > 1) druck = g.t;
    const nah = Math.hypot(gx - pl.x, pl.z) < 9, ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: Math.cos(a), mz: Math.sin(a), passDown: g.t - druck < 0.08 && !nah, shotDown: g.t - druck < 0.08 && nah };
    g.step(ins);
    for (const e of g.events) {
      if (e.type === 'kick' && e.sonntag) { const T = g.players[e.player].team, K = g.players[g.rules.keeper[1 - T]], tx = g.vor(T) * g.cage.hx;
        offen = { seed: s, t: g.t, T, mensch: !!e.human, quer: Math.abs(tx - e.x), D: Math.hypot(tx - e.x, e.z), K: K ? K.id : -1, tw: K ? [Math.abs(tx - K.x), K.z] : null, hecht: null, seite: null, tor: false, hand: false }; S.push(offen); }
      else if (offen && g.t - offen.t < 1.2) {
        if (e.type === 'dive' && e.player === offen.K && offen.hecht == null && !offen.tor) { offen.hecht = g.t - offen.t; offen.dz = Math.sign(g.players[offen.K].hand.dz); }
        if (e.type === 'goal' && e.team === offen.T && !offen.tor) { offen.tor = true; offen.seite = offen.dz === Math.sign(b.p.z - offen.tw[1]); offen.flug = g.t - offen.t; }
        if ((e.type === 'parry' || e.type === 'catch') && e.player === offen.K) offen.hand = true;
      }
    }
  }
  E.push([...g.score]);
}
if (process.env.ROH) console.log(JSON.stringify({ S, E }));
const m = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), f = (x) => x.toFixed(2);
console.log(JSON.stringify({ qs, lv, spiele: E.length, schuesse: S.length, jeSpiel: f(S.length / E.length), blau: S.filter((x) => x.T === 1).length, mensch: S.filter((x) => x.mensch).length,
  abstand: [f(Math.min(...S.map((x) => x.quer))), f(m(S.map((x) => x.quer))), f(Math.max(...S.map((x) => x.quer)))], ausserDrittel: S.filter((x) => x.quer > 8).length,
  hecht: S.filter((x) => x.hecht != null).length, richtig: S.filter((x) => x.seite).length, tHecht: f(m(S.filter((x) => x.hecht != null).map((x) => x.hecht))), tore: S.filter((x) => x.tor).length, flug: f(m(S.filter((x) => x.tor).map((x) => x.flug))), gehalten: S.filter((x) => x.hand).length,
  ende: [f(m(E.map((x) => x[0]))), f(m(E.map((x) => x[1])))] }));
