// W1: Vergleichsmessung Torwartblick an / aus (gleiche Seeds, Bot-Selbstspiel Stufe 2 gegen 2, 2 × 4 min). Ergebnis als JSON nach
// tests/out/torwartblick_messung.json (für den Bericht und torwartblick.test.mjs). Aufruf: node tests/node/torwartblick_messung.mjs [Spiele=30] [Seed-Start=1]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { serie, kurz } from './torwartblick_probe.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const n = +(process.argv[2] || 30), s0 = +(process.argv[3] || 1);
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'out');
mkdirSync(out, { recursive: true });
const res = { n, seeds: [s0, s0 + n - 1], varianten: {} };
for (const [name, qs] of [['an', ''], ['aus', 'torwartblick=0']]) {
  const t0 = performance.now();
  const s = serie(qs, n, s0);
  res.varianten[name] = { qs, ...kurz(s), haengerListe: s.stuckList, sek: +((performance.now() - t0) / 1000).toFixed(0) };
  console.log(name, JSON.stringify(res.varianten[name]));
  writeFileSync(join(out, `torwartblick_messung_${n}_${s0}.json`), JSON.stringify(res, null, 1));
}
const a = res.varianten.an, b = res.varianten.aus;
console.log(`Tore je Spiel ${a.toreJeSpiel.toFixed(2)} gegen ${b.toreJeSpiel.toFixed(2)} (${(100 * (a.toreJeSpiel / b.toreJeSpiel - 1)).toFixed(1)} %), Fangquote ${a.fangquote.toFixed(1)} gegen ${b.fangquote.toFixed(1)} % (${(100 * (a.fangquote / b.fangquote - 1)).toFixed(1)} %), Hänger ${a.haenger} / ${b.haenger}`);
