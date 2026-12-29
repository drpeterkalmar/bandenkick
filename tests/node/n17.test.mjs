// n17 (Peter 22.11.2026): Meldungen aus (?meldungen), Landepunkt (?landepunkt), Mittelfeld-Flanke (?mfflanke), Lauf vors Tor (?vorstoss).
// Regler und Wirkung im Kleinen; Messung im Selbstspiel: n17_probe.mjs. Aufruf: node tests/node/n17.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { einKnopfArt } from '../../src/sim/akro.js';
import { planPass } from '../../src/sim/pass.js';
import { predictBall, setKick } from '../../src/sim/kickplan.js';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const P = makeParams('');

yes('Standard: meldungen 0, landepunkt 1, mfflanke 1, vorstoss 1; ?…=alt schaltet zurück',
  P.meldungen === 0 && P.landepunkt === 1 && P.mfflanke === 1 && P.vorstoss === 1 &&
  makeParams('meldungen=1').meldungen === 1 && makeParams('landepunkt=0').landepunkt === 0 && makeParams('mfflanke=0').mfflanke === 0 && makeParams('vorstoss=0').vorstoss === 0);

// Mittelfeld: Ball 8,6 m vor der Grundlinie, Stick aufs Tor, Mitspieler seitlich vorn frei, Tormann im Torraum
const lage = (qs, kpOut = false) => {
  const g = new Game(makeParams(qs), 4, { match: true, human: 1 }); g.rules.phase = 'play'; g.bots = null;
  const me = g.players[1], hx = g.cage.hx;
  me.place(hx - 9, 0, 0); g.ball.place(hx - 9 + 0.4, g.ball.r, 0); g.lastTouch = me.id;
  const m = g.players.find((p) => p.team === 0 && p.id !== me.id && p.id !== g.rules.keeper[0]); m.place(hx - 4, 4.5, 0);
  let k = 0; for (const o of g.players) if (o.team === 1 && o.id !== g.rules.keeper[1]) o.place(hx - 6, -3 + 2 * k++, Math.PI);
  g.players[g.rules.keeper[1]].place(kpOut ? hx - 5 : hx - 0.6, kpOut ? 3 : 0, Math.PI);
  return { g, me };
};
{
  const a = lage(''), b = lage('mfflanke=0'), c = lage('', true);
  const ka = einKnopfArt(a.g, a.me, [1, 0]), kb = einKnopfArt(b.g, b.me, [1, 0]), kc = einKnopfArt(c.g, c.me, [1, 0]);
  yes('Mittelfeld, Stick aufs Tor, Mitspieler frei → Pass statt Schuss; ?mfflanke=0 → Schuss', ka === 'pass' && kb === 'shot', `neu ${ka}, alt ${kb}`);
  yes('Mittelfeld, Tormann weit aus dem Tor → weiter Schuss', kc === 'shot', kc);
  const plan = planPass(a.g, a.me, { stick: [1, 0] });
  yes('der Pass aus dem Mittelfeld geht hoch (Lupfer/Flanke) nach vorn zum Mitspieler', plan.mode === 'var' && plan.to >= 0 && plan.meet[0] > a.g.ball.p.x, `${plan.tech}, Scheitel ${plan.apex != null ? plan.apex.toFixed(2) : '?'} m, Treffpunkt x ${plan.meet[0].toFixed(1)}`);
}
// Landepunkt: Vorhersage trifft den echten Aufsetzer (hoher Ball 18 m/s, 55°, Rückdrall wie die Flanke; ohne Drall flattert er –
// im Spiel wird der Punkt alle 5 Bilder neu gerechnet, deshalb auch die Vorhersage aus halber Flugzeit)
{
  const g = new Game(makeParams(''), 5, { match: true, human: -1 }); g.rules.phase = 'play'; g.bots = null;
  for (const p of g.players) p.place(p.team ? 9 : -9, p.id - 3, 0);
  g.ball.place(-6, g.ball.r, 0); setKick(g.ball, 1, 0.1, 18, 55 * Math.PI / 180, 25, 0);
  const vor = (q) => { const s = predictBall(g.P, g.cage, g.ball, 4, 2, []); const h = s.find((x, i) => i > 0 && x.bounce); return h ? [h.x, h.z] : null; };
  const h0 = vor();
  let real = null, apex = 0, hM = null;
  for (let i = 0; i < 600 && !real; i++) { const ev = g.step([]); apex = Math.max(apex, g.ball.p.y); if (!hM && g.ball.v.y < 0 && g.ball.p.y < apex * 0.6) hM = vor(); if (ev.some((e) => e.type === 'ground')) real = [g.ball.p.x, g.ball.p.z]; }
  const e = (h) => (h && real ? Math.hypot(h[0] - real[0], h[1] - real[1]) : 9);
  check('Landepunkt beim Abflug: Vorhersage ↔ echter Aufsetzer', e(h0), 0, 0.5, 'm', 0.2, `Scheitel ${apex.toFixed(1)} m, echt (${real ? real.map((v) => v.toFixed(2)).join('|') : '–'})`);
  check('Landepunkt im Fallen (60 % Scheitelhöhe)', e(hM), 0, 0.25, 'm', 0.1);
}

process.exit(report('n17 Meldungen, Landepunkt, Mittelfeld-Flanke, Lauf vors Tor', rows, 'n17') ? 0 : 1);
