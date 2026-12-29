// Peter 11.12.2026: freier Dribbeltrick des Menschen – angekündigt vs. zu Ende geführt, wenn ein Gegner herankommt.
// Mensch läuft mit Ball, ein Gegner kommt aus d m (2,6 … 4,4 m, verschiedene Winkel) auf ihn zu, Rest weit weg.
// Aufruf: node tests/node/trick_mensch_probe.mjs ["qs"]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { pathToFileURL } from 'node:url';

export function trickMensch(qs = '') {
  const r = { versuche: 0, angekuendigt: 0, fertig: 0, abgebrochen: 0, ballVerloren: 0 };
  let seed = 31;
  for (const d of [2.6, 3.0, 3.4, 3.8, 4.4]) for (const w of [-60, -30, 0, 30, 60]) {
    const g = new Game(makeParams('dribbelMensch=1&' + qs), seed++, { match: true, human: 1 }); g.rules.phase = 'play'; g.bots = null;
    const me = g.players[g.human];
    let k = 0; for (const p of g.players) if (p !== me) p.place(p.team === me.team ? -10 : 10, -5 + 3.3 * (k++ % 4), Math.PI);
    const o = g.players.find((p) => p.team !== me.team && p.id !== g.rules.keeper[p.team]);
    const a = w * Math.PI / 180; o.place(-6 + d * Math.cos(a), d * Math.sin(a), Math.PI);
    me.place(-6, 0, 0); g.ball.place(-5.6, g.ball.r, 0); g.lastTouch = me.id; me.besitzT = g.t; me.vx = 4; me.speed = 4;
    r.versuche++;
    let ref = null, last = 0, dur = 1, ende = false, t0 = -1, verl = false;
    for (let i = 0; i < 150; i++) {
      const ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: 1, mz: 0 };
      ins[o.id] = { ...EMPTY_INPUT, mx: Math.sign(me.x - o.x) * Math.min(1, Math.abs(me.x - o.x)), mz: Math.sign(me.z - o.z) * Math.min(1, Math.abs(me.z - o.z)) };
      const ev = g.step(ins);
      if (t0 >= 0 && !verl && g.t - t0 < 1.5 && g.lastTouch >= 0 && g.players[g.lastTouch].team !== me.team) { verl = true; r.ballVerloren++; }
      if (!ref && ev.some((e) => e.type === 'skill' && e.frei && e.player === me.id)) { r.angekuendigt++; t0 = g.t; ref = me.skill2; dur = ref ? ref.dur : 1; }
      if (ref && !ende) { if (me.skill2 === ref) last = ref.t; else { if (last / dur >= 0.97) r.fertig++; else r.abgebrochen++; ende = true; } }
    }
    if (ref && !ende) { if (last / dur >= 0.97) r.fertig++; else r.abgebrochen++; }
  }
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(trickMensch(process.argv[2] || '')));
