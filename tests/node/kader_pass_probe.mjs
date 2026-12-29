// Messung: Was bringt der Pass-Wert beim selbst gesteuerten Tier? (Peter 27.12., Karriere: „du merkst den Unterschied im Spiel“)
// Dieselben Lagen und Daumenfehler je Wert, nur der Pass-Wert ändert sich. Aufruf: node kader_pass_probe.mjs <Wert|ohne> [N] ["qs"]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { onePass } from './pass_probe.mjs';
const v = process.argv[2], N = +(process.argv[3] || 300), P = makeParams(process.argv[4] || '');
const w = { tempo: 40, schuss: 40, pass: +v, zwei: 40, tor: 40 }, werte = v === 'ohne' ? null : [w, w, w];
const z = { n: 0, ok: 0, ann: 0, weg: 0 };
for (const move of ['steh', 'lauf', 'sprint']) for (let i = 0; i < N; i++) {
  const r = onePass(P, 'k' + move + i, { move, werte }); if (!r.kicked) continue;
  z.n++; if (r.res === 'ok') { z.ok++; if (r.annOk) z.ann++; } else if (r.res === 'abgefangen') z.weg++;
}
const p = (x) => +(100 * x / z.n).toFixed(1);
console.log(JSON.stringify({ pass: v, paesse: z.n, kommtAn: p(z.ok), bleibtAmFuss: p(z.ann), abgefangen: p(z.weg) }));
