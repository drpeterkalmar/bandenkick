// Kombi-Probe (Wunsch 02.12.): Bot-Spiele mit allem zusammen – Torwartblick, Seitenwechsel, wahlweise 4 gegen 4.
// Zählt Hänger, Numerik-Fehler, Tore je Halbzeit-Richtung. Aufruf: node tests/node/kombi_probe.mjs [Spiele] [qs]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
const N = +(process.argv[2] || 10), qs = process.argv[3] || '';
let stuck = 0, faults = 0, tore = 0, offen = 0; const liste = [];
for (let i = 1; i <= N; i++) {
  const st = playGame('kombi' + i, { qs: 'dauer=1.5&' + qs });
  stuck += st.stuck.length; faults += st.faults; tore += st.goals[0] + st.goals[1];
  if (st.stuck.length) liste.push({ seed: 'kombi' + i, stuck: st.stuck.slice(0, 3) });
  if (st.ended === false) offen++;
}
console.log(JSON.stringify({ qs, spiele: N, toreJeSpiel: +(tore / N).toFixed(2), haenger: stuck, numerik: faults, offen, liste }));
process.exit(stuck || faults ? 1 : 0);
