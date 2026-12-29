// W2112 (Peter 21.12.2026: „Bandenkick brauch dringend Rabona flanken und Torschüsse 😄“): Auswahlregel, Anteile, Schalter, Ablauf, Pose.
// Aufruf: node tests/node/w2112.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { report } from './report.mjs';
import { ablaufBoden, vergleich, lage } from './w2112_posen.mjs';
import { rabonaZaehlen } from './w2112_probe.mjs';
import { makeParams } from '../../src/sim/params.js';
import { rabonaSchussBein, rabonaFlankeBein } from '../../src/sim/rabona.js';
import { planPass } from '../../src/sim/pass.js';
import { previewShot } from '../../src/sim/shot.js';
import { techName } from '../../src/sim/challenges.js';
import { ReplayRecorder } from '../../src/sim/replay.js';
import { bewerte } from '../../src/sim/action.js';

const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => { rows.push({ name, value, lo, hi, unit, target: null, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', note);
const IMMER = 'rabonaAnteil=9&rabonaSchuss=9';
const spiele = (g, id, n = 90) => { let k = null, r = null; for (let i = 0; i < n && !k; i++) { g.step([]); k = g.events.find((e) => e.type === 'kick' && e.player === id) || null; r = g.events.find((e) => e.type === 'rabona') || r; } return { k, r, last: g.players[id].lastKick }; };

// 1 Schalter
yes('Standard an, ?rabona=0 = aus', makeParams('').rabona === 1 && makeParams('rabona=0').rabona === 0);
for (const art of ['schuss', 'flanke']) {
  const g = lage('rabona=0', { art }), { k } = spiele(g, 1);
  yes(`?rabona=0: ${art} mit normaler Technik, kein Zufallszug, kein Ausholen`, k && k.tech !== 'rabona' && !g.rabonaZahl && !g.players[1].rabona, k && k.tech);
}
// 2 Auswahlregel
{
  const S = (o = {}, f = null) => { const g = lage('', { art: 'schuss', ...o }); if (f) f(g, g.players[o.id || 1]); return rabonaSchussBein(g, g.players[o.id || 1]); };
  check('Rechtsfuß links, Ball auf der falschen Seite → rechtes Bein', S(), 1, 1);
  check('Linksfuß rechts → linkes Bein', S({ id: 2 }), -1, -1);
  check('Rechtsfuß rechts (richtiger Fuß) → keine', S({}, (g, p) => { p.place(7, 2.8, -0.35); g.ball.place(7.42, g.ball.r, 2.65); }), 0, 0);
  check('Tor frontal, Spieler mittig → keine', S({}, (g, p) => { p.place(7, 0, 0); g.ball.place(7.45, g.ball.r, 0); }), 0, 0);
  check('Gegner im Rücken → keine', S({}, (g, p) => g.players[4].place(p.x - 0.6, p.z)), 0, 0);
  check('Gedränge (zwei Gegner ≤ 1,2 m) → keine', S({}, (g, p) => { g.players[4].place(p.x + 0.9, p.z - 0.7); g.players[5].place(p.x + 1.1, p.z + 0.4); }), 0, 0);
  check('Gegner am Ball → keine', S({}, (g) => g.players[4].place(g.ball.p.x + 0.3, g.ball.p.z)), 0, 0);
  check('Ball in der Luft → keine', S({}, (g) => { g.ball.p.y = 0.8; }), 0, 0);
  check('fremder Ball → keine', S({}, (g) => { g.lastTouch = 4; }), 0, 0);
  check('Penalty-Schießen → keine', S({}, (g) => { g.rules.phase = 'penalty'; }), 0, 0);
  check('Challenge → keine', S({}, (g) => { g.challenge = {}; }), 0, 0);
  const F = (f) => { const g = lage('', { art: 'flanke' }), p = g.players[1]; if (f) f(g, p); return rabonaFlankeBein(g, p, planPass(g, p, { power: null })); };
  check('Flanke vom linken Flügel, Rechtsfuß → rechtes Bein', F(), 1, 1);
  check('hoher Pass aus der Mitte (keine Flanke) → keine', F((g, p) => { p.place(4, 0.5, 0); g.ball.place(4.45, g.ball.r, 0.5); }), 0, 0);
}
// 3 Anteile in passenden Lagen (je 500 Versuche, Lage leicht verschieden)
for (const [art, lo, hi] of [['flanke', 0.18, 0.27], ['schuss', 0.075, 0.135]]) {
  let n = 0, r = 0;
  for (let i = 0; i < 500; i++) {
    const g = lage('', { art, seed: 'a' + i, id: 1 + i % 2, x: 6 + (i % 5) * 0.3 }), p = g.players[1 + i % 2];
    for (let j = 0; j < 40 && !g.rabonaZahl; j++) g.step([]);
    if (g.rabonaZahl) { n += g.rabonaZahl[art][0]; if (p.rabona) r++; }
  }
  check(`Anteil Rabona an passenden ${art === 'flanke' ? 'Flanken (Ziel 20–25 %)' : 'Torschüssen (Ziel 8–12 %)'}`, r / Math.max(1, n), lo, hi, '', `${r}/${n}`);
}
// 4 nie zweimal hintereinander
{
  const g = lage(IMMER), p = g.players[1]; p.letzteSpezial = 'rabona';
  const { k } = spiele(g, 1);
  yes('derselbe Spieler nicht zweimal hintereinander', k && k.tech !== 'rabona' && p.letzteSpezial !== 'rabona', k && k.tech);
}
// 5 Wirkung
{
  const a = spiele(lage(IMMER), 1), v = spiele(lage('rabona=0'), 1);
  yes('Torschuss als Rabona gespielt, Ereignis für die Anzeige', a.k?.tech === 'rabona' && a.r?.art === 'schuss' && a.k.kind === 'shot');
  check('Tempo relativ zum normalen Schuss dieser Lage', a.k.speed / v.k.speed, 0.6, 1.15);
  void previewShot;
  let tor = 0, n = 0, hoch = 0;
  for (let i = 0; i < 24; i++) {
    const id = 1 + i % 2, g = lage(IMMER, { art: 'flanke', id, seed: i, x: 5.5 + (i % 6) * 0.4 }), { k, last } = spiele(g, id);
    if (!k || k.tech !== 'rabona') continue;
    n++; if (last.hoch) hoch++;
    const gx = g.vor(0) * g.cage.hx, rechts = -k.dz * (gx - k.x) - k.dx * k.z; if (last.sideRps * (rechts > 0 ? -1 : 1) > 0) tor++;
  }
  check('Flanken als Rabona gespielt (von 24 Lagen)', n, 20, 24); check('… alle hoch', hoch, n, n);
  check('… mit Effet zum Tor hin', tor / n, 0.7, 1);
}
// 6 Störung beim Ausholen: Ball weggespitzelt → Rabona fällt aus, Spieler frei
{
  const g = lage(IMMER), p = g.players[1];
  for (let i = 0; i < 60 && !p.rabona; i++) g.step([]);
  const an = !!p.rabona; g.lastTouch = 4; g.ball.v.set(-6, 0, 3); g.step([]); g.step([]);
  yes('Ball beim Ausholen weg → abgebrochen, kein Kick', an && !p.rabona && !g.events.some((e) => e.type === 'kick' && e.player === 1) && g.rabonaZahl.abbruch === 1);
}
// 7 Anzeige und Wiederholung
{
  yes('Name „Rabona“', techName('rabona') === 'Rabona');
  const g = lage(IMMER), rec = new ReplayRecorder(g.players.length); const seen = new Set(); let b = null;
  for (let i = 0; i < 70; i++) { g.step([]); rec.record(g, g.events); seen.add(rec.frameAt(g.t, {}).players[1].tech); for (const e of g.events) if (e.type === 'kick' && e.player === 1) b = bewerte(e, g); }
  yes('Wiederholung kennt Ausholen und Rabona', seen.has('rabona') && seen.has('rabonaaus'), [...seen].join(','));
  check('Spektakel-Wertung', b ? b.w : 0, 0.7, 1);
}
// 8 Pose an der Figur
{
  let l = 0, kr = 9, bo = 9;
  for (const [f, o] of [['Teddy', {}], ['Hase', {}], ['Fuchs', { id: 2 }], ['Teddy', { art: 'flanke' }], ['Hase', { art: 'flanke', id: 2 }], ['Teddy', { v: 5, versatz: 0.8 }], ['Hase', { v: 0.1, versatz: 0.4 }]]) {
    const r = ablaufBoden(IMMER, o, f); l = Math.max(l, r.luecke); kr = Math.min(kr, r.kreuz); bo = Math.min(bo, r.boden);
  }
  check('Fuß ↔ Ball beim Kontakt (größte Lücke, 7 Abläufe)', l, -0.1, 0.12, 'm');
  check('Beine überkreuzt: Schussfuß jenseits des Standfußes (kleinster Wert)', kr, 0.04, 1, 'm');
  check('kein Knochen im Boden', bo, -0.08, 9, 'm');
  const v = vergleich();
  check('ähnlichste andere Technik (Posen-Abstand, Grenze wie W1712)', v[0][1], 0.5, 9, '', v.slice(0, 3).map((x) => `${x[0]} ${x[1].toFixed(2)}`).join(', '));
}
// 9 ein ganzes Bot-Spiel mit vielen Rabonas: keine Hänger
{
  const r = rabonaZaehlen('rabonaAnteil=1', 1, 2103);
  check('Selbstspiel: Rabonas', r.flanke[1] + r.schuss[1], 1, 60, '', JSON.stringify([r.flanke, r.schuss])); check('… Hänger', r.stuck + r.faults, 0, 0); check('… zweimal hintereinander', r.wdh, 0, 0);
}
process.exit(report('W2112 Rabona', rows) ? 0 : 1);
