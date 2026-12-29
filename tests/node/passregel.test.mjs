// Karte 920 (24.12.): Pässe MIT der Vorwärts-Regel (Peter 09.12.: aus der gegnerischen Hälfte kein Pass in die eigene Hälfte).
// passsystem.test.mjs misst ohne diese Regel (?vorwaerts=0), weil die Probe auch auf Mitspieler zielt, die seitdem nicht mehr
// anspielbar sind – dadurch war er ab 5f4cbdf rot (laufend 86 → 73 %, Empfänger 96 → 84 %). Hier: gleiche Probe mit Regel;
// erlaubte Empfänger müssen die Grenzen aus passsystem.test.mjs erreichen, verbotene dürfen nicht angespielt werden.
// Aufruf: node tests/node/passregel.test.mjs (PASS_PROBE_N=200, etwa 1 Minute)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { runProbe, summarize } from './pass_probe.mjs';
import { report } from './report.mjs';
process.env.BK_BASIS = 'akro=0'; // wie passsystem.test.mjs, aber mit Vorwärts-Regel

const rows = [];
const check = (name, value, lo, hi, unit, note = '') => rows.push({ name, value, lo, hi, unit, target: null, ok: value >= lo && value <= hi, note });
const out = runProbe('', +(process.env.PASS_PROBE_N || 200));
const alle = (p) => out.filter(p).flatMap((o) => o.rs);
const erlaubt = (p) => summarize(alle(p).filter((r) => !r.tabu));
for (const [name, moves, lo] of [['stehend', ['steh', 'ohne'], 90], ['laufend', ['lauf'], 80], ['Sprint', ['sprint'], 77]]) {
  const s = erlaubt((o) => moves.includes(o.move));
  check(`Erlaubter Empfänger, Weg frei: Pass kommt an – ${name}`, s.okFreeK, lo, 100, '%', `${s.nFreeK} Pässe`);
}
check('Daumen bleibt auf dem Stick: kommt an', erlaubt((o) => o.thumb === 'halten').okFreeK, 80, 100, '%');
const s = erlaubt(() => true), tabu = alle(() => true).filter((r) => r.tabu && r.kicked);
check('Erlaubter Empfänger = gewählter Empfänger', s.sel, 90, 100, '%', `${s.kicked} Pässe`);
check('Probe zielt auch auf verbotene Empfänger (sonst prüft die nächste Zeile nichts)', tabu.length, 50, Infinity, 'Pässe');
check('Verbotener Empfänger wird angespielt', summarize(tabu).sel, 0, 5, '%', 'Rest: Lauf über die Mittellinie zwischen Tipp und Abspiel');
process.exit(report('Pässe mit Vorwärts-Regel (Karte 920)', rows, 'passregel') ? 0 : 1);
