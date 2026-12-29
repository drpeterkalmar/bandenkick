// Peter 23.12.: „eine gute Mitnahme bzw Ballführung fehlt, momentan ist fast nur tiki taka möglich“ (?fuehrung=, params.js).
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { kidDribble } from './dribble_probe.mjs';
import { ballhalten } from './ballhalten_probe.mjs';
let bad = 0, n = 0;
const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(`${v ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); };

const P = makeParams('');
ok('Standard: fuehrung an', P.fuehrung === 1 && makeParams('fuehrung=0').fuehrung === 0);

// Mitspieler steht direkt am Ball des Gesteuerten: er nimmt ihn nicht (alt: doch)
const klau = (qs) => {
  const g = new Game(makeParams(qs), 7, { match: true, human: 0, perTeam: [2, 1], bots: false });
  g.rules.phase = 'play'; g.rules.handsOffTeam = 0;
  const me = g.players[0], m = g.players.find((p) => p.team === me.team && p.id !== me.id), o = g.players.find((p) => p.team !== me.team);
  me.place(0, 0, 0); m.place(1.1, 0, Math.PI); o.place(12, 6, 0); g.ball.place(0.5, g.ball.r, 0);
  g.lastTouch = me.id; me.lastTouchT = g.t; me.kickT = 9;
  let nahm = false;
  for (let i = 0; i < 40; i++) { const ins = []; ins[me.id] = { ...EMPTY_INPUT }; ins[m.id] = { ...EMPTY_INPUT, mx: -1 }; for (const e of g.step(ins)) if (e.player === m.id && /touch|control|kick/.test(e.type)) nahm = true; }
  return nahm;
};
ok('Mitspieler nimmt dem Gesteuerten den Ball nicht vom Fuß', !klau('') && klau('fuehrung=0'), `neu ${klau('')}, alt ${klau('fuehrung=0')}`);

// Freies Dribbeln mit vielen Richtungswechseln
const frei = (qs) => { let l = 0; for (let s = 1; s <= 16; s++) l += kidDribble(qs, { seed: s }).lost / 16; return l; };
const fn = frei(''), fa = frei('fuehrung=0');
ok('Dribbeln mit Richtungswechseln: Ball ≤ 0,8-mal je Minute weg', fn <= 0.8 && fn < fa, `neu ${fn.toFixed(2)}, alt ${fa.toFixed(2)}`);

// Echtes Spiel ohne einen einzigen Knopfdruck
const a = ballhalten('fuehrung=0', 10), b = ballhalten('', 10), c = ballhalten('', 8, 3);
const weg = (r) => 100 * (r.ende['Ball weggesprungen'] || 0) / r.n;
ok('Spiel: Haltezeit (Median) mindestens × 1,6', b.median >= 1.6 * a.median, `neu ${b.median.toFixed(2)} s, alt ${a.median.toFixed(2)} s`);
ok('Spiel: Ball springt höchstens halb so oft weg', weg(b) <= 0.5 * weg(a), `neu ${weg(b).toFixed(0)} %, alt ${weg(a).toFixed(0)} %`);
ok('Kein Klebeball: Gegner erobern ihn weiter (Median ≤ 5 s)', b.median <= 5 && c.median <= 5, `Stufe 2 ${b.median.toFixed(2)} s, Stufe 3 ${c.median.toFixed(2)} s`);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`);
process.exit(bad ? 1 : 0);
