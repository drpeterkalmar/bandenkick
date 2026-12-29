// Hilfsmessung (W3): Rechenzeit der Simulation je Takt, 3 gegen 3 und 4 gegen 4 abwechselnd (CPU-Zeit des Prozesses, nicht Wanduhr –
// unabhängig von anderer Last am Rechner). Aufruf: node tests/node/vier_zeit.mjs [Spiele je Modus = 3] [qs = 'dauer=1']
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
const n = +(process.argv[2] || 3), qs = process.argv[3] || 'dauer=1';
const sum = { 3: { us: 0, takte: 0 }, 4: { us: 0, takte: 0 } };
// Aufwärmen (JIT): je Modus 20 s Spielzeit, nicht gezählt – sonst zahlt der erste Modus die Übersetzung
for (const sp of [3, 4]) { const g = new Game(makeParams(`${qs}&spieler=${sp}`), 99, { match: true, human: -1 }); for (let i = 0; i < 2400; i++) g.step([]); }
for (let s = 1; s <= n; s++) for (const sp of s % 2 ? [3, 4] : [4, 3]) {
  const g = new Game(makeParams(`${qs}&spieler=${sp}`), s, { match: true, human: -1 });
  const c0 = process.cpuUsage();
  let k = 0;
  while (g.rules.phase !== 'end' && g.t < 400) { g.step([]); k++; }
  const c = process.cpuUsage(c0);
  sum[sp].us += c.user + c.system; sum[sp].takte += k;
}
for (const sp of [3, 4]) console.log(`${sp} gegen ${sp}: ${(sum[sp].us / sum[sp].takte).toFixed(0)} µs CPU je Takt (${n} Spiele, ${qs})`);
console.log(`Verhältnis 4/3: ${((sum[4].us / sum[4].takte) / (sum[3].us / sum[3].takte)).toFixed(2)}`);
