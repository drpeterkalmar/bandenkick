import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
// Peter 29.12.2026: Figuren berühren den Ball beim Kick wirklich, alle Tricks sind zu sehen und werden nicht beschrieben
import { messe } from './kontakt_probe.mjs';
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { SKILL_KEYS } from '../../src/sim/skills.js';
import { BallBild } from '../../src/render/ballbild.js';
import { TRICKBILD, trickFuesse } from '../../src/render/trickbild.js';
let gut = 0, schlecht = 0;
const ok = (n, b, info = '') => { b ? gut++ : schlecht++; console.log(`${b ? '✅' : '❌'} ${n}${info ? ' · ' + info : ''}`); };
{ const r = messe(2), lang = messe(2, '', 180, 900, 4), alt = messe(1, 'ballKontakt=0'), weit = (l) => l.filter((o) => (o.n === 'fuss' ? o.s : o.l) > 0.1).length / l.length;
  ok('Körperteil am Ball: höchstens 15 % der Kicks über 10 cm daneben', r.length > 100 && weit(r) <= 0.15 /* gemessen 3–8 %, Figuren haben Zufallsbewegungen */, `${(weit(r) * 100).toFixed(0)} % von ${r.length}, ohne die Korrektur ${(weit(alt) * 100).toFixed(0)} %`);
  ok('Auch auf langsamen Handys (30 Bilder/s) trifft der Schussfuß', weit(lang) <= 0.15, `${(weit(lang) * 100).toFixed(0)} % von ${lang.length} über 10 cm`);
  const k = r.filter((o) => o.n === 'kopf'); ok('Kopfbälle treffen den Kopf', k.length > 0 && k.every((o) => o.l < 0.1), `${k.length} Kopfbälle`); }
ok('Jeder Trick hat eine eigene Fußarbeit am Ball', SKILL_KEYS.every((id) => TRICKBILD[id]), `${SKILL_KEYS.length} Tricks`);
{ let fern = []; for (const id of SKILL_KEYS) { let nah = 0; for (let u = 0.15; u <= 0.8; u += 0.05) { const f = trickFuesse({ id, u, w: 1, seite: 1, fx: 1, fz: 0 }, [0, 0.11, 0]); if (f.some(([, x, y, z, w]) => w > 0.5 && Math.hypot(x, y - 0.11, z) < 0.3)) nah++; } if (nah < (id === 'regenbogen' ? 3 : 9)) fern.push(id + nah); } ok('Bei jedem Trick ist ein Fuß am Ball', !fern.length, fern.join()); }
{ const gesehen = new Set(), folge = [];
  for (let v = 0; v < 7; v++) folge.push(v);
  const g = new Game(makeParams('perTeam=4&sonder=0&dribbelMensch=1'), 3, { match: true, human: 1 }), P = g.P, bb = new BallBild(); P.dribbelAnnahme = 99; g.bots = null; let fertig = 0;
  for (const _ of folge) { g.rules.phase = 'play'; const me = g.players[g.human]; let k = 0; for (const p of g.players) if (p !== me) p.place(p.team === me.team ? -9 : 8, -5 + 3.3 * (k++ % 4), Math.PI);
    me.place(-4, 0.5, 0); g.ball.place(-3.62, g.ball.r, 0.5); g.ball.held = -1; g.lastTouch = me.id; g.lastTouchT = g.t; me.besitzT = g.t - 5; me.dribbelEp = null; me.skill2 = null; me.skillNext = 0; me.lastKick = null; bb.weg();
    for (let i = 0; i < 100; i++) { const ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: 1, mz: 0 }; const ev = g.step(ins); bb.ereignisse(ev, g); for (const e of ev) if (e.type === 'skill') gesehen.add(e.id); const T = bb.T; if (T) bb.trickLage(me.x, me.z); bb.lage([g.ball.p.x, g.ball.p.y, g.ball.p.z], g.t); if (T && !bb.T && !T.ab) fertig++; } }
  ok('Eigene Figur: sieben freie Tricks hintereinander sind sieben verschiedene, jeder läuft zu Ende', gesehen.size === 7 && fertig >= 7, `${[...gesehen].join(', ')} · ${fertig} fertig`); }
ok('Tricks werden nicht beschrieben', makeParams('').trickname === 0);
console.log(`${gut} grün, ${schlecht} rot`); process.exit(schlecht ? 1 : 0);
