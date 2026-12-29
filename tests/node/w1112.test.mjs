// Peter 11.12.2026: (1) Schusssperre nach Abstoß (?abstossSchuss), (2) letztes Viertel seitlich des Tors eher Flanke (Eckzone neu),
// (3) angesagte freie Dribbeltricks laufen zu Ende (?dribbelAbbruch). Messungen: w1112_probe.mjs, trick_mensch_probe.mjs, trick_probe.mjs.
// Aufruf: node tests/node/w1112.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { einKnopfArt, eckZone } from '../../src/sim/akro.js';
import { trickMensch } from './trick_mensch_probe.mjs';
import { attackGoalX } from '../../src/sim/shot.js';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const P = makeParams('');

// 1 Schusssperre
yes('1: Standard abstossSchuss 2 s, ?abstossSchuss=0 = aus', P.abstossSchuss === 2 && makeParams('abstossSchuss=0').abstossSchuss === 0);
{
  const lage = (qs, nach) => {
    const g = new Game(makeParams(qs), 5, { match: true, human: -1 }); g.rules.phase = 'play'; g.bots = null;
    const R = g.rules, kp = g.players[R.keeper[0]], m = g.players.find((p) => p.team === 0 && p.id !== kp.id), o = g.players.find((p) => p.team === 1 && p.id !== R.keeper[1]);
    g.ball.held = kp.id; kp.hand.mode = 'hold';
    R.release(kp, m.x, m.z, 'throw', 1);
    const sp = [R.schussSperre(o), R.schussSperre(m)];
    R.touch(m); // erste Berührung des Mitspielers → Schutz endet, Sperre läuft
    const direkt = R.schussSperre(o);
    g.t += nach;
    return { sp, direkt, spaeter: R.schussSperre(o) };
  };
  const a = lage('', 2.05), b = lage('', 1.9), c = lage('abstossSchuss=0', 0.5);
  yes('1: Gegner gesperrt während des Abstoß-Schutzes und bis 2 s nach der ersten Mitspieler-Berührung, Abstoß-Team nie',
    a.sp[0] && !a.sp[1] && a.direkt && b.spaeter && !a.spaeter, `Schutz ${a.sp}, direkt ${a.direkt}, +1,9 s ${b.spaeter}, +2,05 s ${a.spaeter}`);
  yes('1: ?abstossSchuss=0 → nach dem Schutz keine Sperre', !c.direkt && !c.spaeter);
  // Kick-Knopf eines gesperrten Gegners mit Ball vor dem Tor → kein Schuss (Pass oder Ball behalten)
  const g = new Game(makeParams(''), 6, { match: true, human: -1 }); g.rules.phase = 'play'; g.bots = null;
  const R = g.rules, o = g.players.find((p) => p.team === 1 && p.id !== R.keeper[1]), gx = R.goalX(0);
  g.abstossSchuss = { team: 0, bis: g.t + 2 };
  const f = Math.atan2(0, gx - (gx + Math.sign(-gx) * 6)); o.place(gx - Math.sign(gx) * 6, 0, Math.sign(gx) > 0 ? 0 : Math.PI);
  g.ball.place(o.x + Math.sign(gx) * 0.4, g.ball.r, 0); g.lastTouch = o.id;
  const ev = []; const pd = { kind: 'shot', mode: 'auto', power: 0.8, stick: null, dir: [Math.sign(gx), 0], cx: 0, cy: 0, age: 0, t: g.t, tap: true, btn: 'shot' };
  o.kick(pd, g, [0, 0]);
  const schuss = g.events.some((e) => e.type === 'kick' && e.kind === 'shot' && e.player === o.id);
  yes('1: gesperrter Spieler drückt Kick vor dem Tor → kein Torschuss, Hinweis-Ereignis', !schuss && g.events.some((e) => e.type === 'schusssperre'), `Ereignisse ${g.events.map((e) => e.type + (e.kind ? ':' + e.kind : '')).join(',')}`);
}

// 2 Eckzone = letztes Viertel seitlich des Tors
{
  const gx = 12;
  yes('2: Standard eckX 6 (= Feldlänge/4), ohne Winkelgrenze', P.eckX === 6 && P.eckWinkel >= 90 && P.fieldL / 4 === P.eckX);
  yes('2: Eckzone neu: 5,5 m vor der Grundlinie und 3,5 m seitlich ja (vorher nein), mittig/10 m weg nein',
    eckZone(P, gx, 6.5, 3.5) && !eckZone(makeParams('eckX=5&eckWinkel=20'), gx, 6.5, 3.5) && !eckZone(P, gx, 7, 0) && !eckZone(P, gx, 2, 6));
  const art = (qs) => {
    const Pq = makeParams(qs), g = new Game(Pq, 4, { match: true, human: 0 }); g.rules.phase = 'play';
    const me = g.players[0], gx = attackGoalX(g, me), s = Math.sign(gx); const f = Math.atan2(-3.5, -s * 5.5) ; const fx = Math.atan2(-3.5, s * 5.5);
    me.place(gx - s * 5.5, 3.5, fx); g.ball.place(me.x + 0.4 * Math.cos(fx), g.ball.r, 3.5 + 0.4 * Math.sin(fx)); g.lastTouch = 0;
    const m = g.players.find((p) => p.team === 0 && p.id !== 0 && p.id !== g.rules.keeper[0]); m.place(gx - s * 4, -1, 0);
    for (const o of g.players) if (o.team === 1 && o.id !== g.rules.keeper[1]) o.place(-s * 4, -3 + o.id, 0);
    g.players[g.rules.keeper[1]].place(gx - s * 0.6, 0.8, s > 0 ? Math.PI : 0);
    return einKnopfArt(g, me, null);
  };
  yes('2: Ein-Knopf 5,5 m vor der Grundlinie, 3,5 m seitlich, Mitspieler vor dem Tor → Flanke; Stand 0.17.0 → Schuss',
    art('') === 'pass' && art('eckX=5&eckWinkel=20&eckSchuss=0.45') === 'shot', `neu ${art('')}, alt ${art('eckX=5&eckWinkel=20&eckSchuss=0.45')}`);
}

// 3 Dribbeltricks
{
  const neu = trickMensch(''), alt = trickMensch('dribbelAbbruch=1.6');
  check('3: angesagte freie Tricks (Gegner kommt aus 2,6–4,4 m) zu Ende geführt', neu.fertig / neu.angekuendigt, 0.95, 1, '', 1, `neu ${neu.fertig}/${neu.angekuendigt}, Stand 0.17.0 ${alt.fertig}/${alt.angekuendigt}`);
}

process.exit(report('Wünsche 11.12. (Schusssperre, Flanke aus dem letzten Viertel, Dribbeltricks)', rows) ? 0 : 1); // (report liefert ok)
