// W2212 (Peter 22.12.2026): beide Mannschaften laufen von Anfang an gleich schnell (botTempo), im Goldenen Ball ist die hinten liegende
// Mannschaft deutlich schneller (goldBoostLauf 0,3) – egal welche. Aufruf: node tests/node/w2212.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { goldStart } from './w2012_goldboost_probe.mjs';
import { tempo } from './w2212_tempo_probe.mjs';
import { report } from './report.mjs';
globalThis.BK_BASIS = 'boostMild=0'; // 26.12.: ab „Mittel“ kein sichtbarer Boost mehr (Test in w2612k) – hier wird der sichtbare geprüft

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const V = makeParams('').vTop;

yes('Schalter: botTempo 1, ?botTempo=0 und ?goldBoostLauf=0.2 stellen 0.18.0 her', makeParams('').botTempo === 1 && makeParams('botTempo=0').botTempo === 0 && makeParams('goldBoostLauf=0.2').goldBoostLauf === 0.2);
{
  const g = new Game(makeParams('botSchuss=1'), 1, { match: true, human: 1, sonder: true }); // (0.49: botSchuss=1 – mit mehr Schüssen fehlte in den 40 s ein langer freier Lauf; andere Spiele erreichen 7,0)
  const r = tempo(g, 40, [0, 0]); // (26.12.: bei Gleichstand – wer hinten liegt, ist jetzt schon in der 1. Halbzeit schneller)
  check('ab Anpfiff: Höchsttempo Mensch', r.mensch, V - 0.1, V + 0.1, 'm/s', V);
  check('ab Anpfiff: Höchsttempo Mitspieler', r.mit, V - 0.15, V + 0.1, 'm/s', V);
  check('ab Anpfiff: Höchsttempo Gegner', r.gegner, V - 0.15, V + 0.1, 'm/s', V);
  yes('Aufholen-Regel bremst das Tempo nicht mehr (Blau 3 vorn)', (() => { g.score[0] = 0; g.score[1] = 3; g.step([]); return g.sonder.aufholStufe === 1 && g.bots.tempo(g.bots.L[1]) === 1; })());
}
for (const [st, hinten, vorn] of [[[0, 2], 'mit', 'gegner'], [[2, 0], 'gegner', 'mensch']]) {
  const l = []; // Mittel aus 4 Spielen: ein einzelnes streut um ±0,08 (Peter 25.12.: Boost beginnt früher, dadurch anderer Spielverlauf)
  for (let seed = 1; seed <= 4; seed++) { const g = goldStart('', seed, st, 'mensch'), end = 2 * g.rules.halfLen; tempo(g, end - 28, st); const r = tempo(g, end - 0.1, st); l.push(r[hinten] / r[vorn]); }
  check(`Goldener Ball bei ${st.join(':')}: hinten liegende Mannschaft um … schneller`, l.reduce((x, y) => x + y) / l.length, 1.2, 1.32, '×', 1.3, l.map((x) => x.toFixed(2)).join(' '));
}
{
  const g = new Game(makeParams(''), 1, { match: true, human: -1 });
  yes('ohne Sonderregeln (Training, Tests): Bot-Tempo der Stufe unverändert', g.bots.tempo(g.bots.L[1]) === g.bots.L[1].speed);
}
process.exit(report('W2212 gleiches Tempo, deutlicher Gold-Boost', rows) ? 0 : 1);
