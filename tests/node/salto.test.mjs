// Peter 31.12.2026: „Die Salto Hacke ist nur ein halber Salto“ – die Figur überschlägt sich einmal ganz (Rumpf dreht 360° in eine Richtung) und steht am Ende.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { ablauf } from './w1712_posen.mjs';
let rot = 0; const pruef = (n, ok, info) => { console.log(ok ? '✓' : '✗', n, info); if (!ok) rot++; };
for (const figur of ['Teddy', 'Hase']) {
  const r = ablauf('salto', { figur, nach: 2.2 }), c = Math.cos(r.fAng), s = Math.sin(r.fAng); let vor = null, summe = 0, max = 0, zurueck = 0, tief = 9, tiefT = 0; const L = [];
  for (const f of r.frames) {
    const a = f.pts.Bip01_Pelvis, b = f.pts.Bip01_Neck, w = Math.atan2((b[0] - a[0]) * c + (b[2] - a[2]) * s, b[1] - a[1]);
    if (vor !== null) { let d = w - vor; d = Math.atan2(Math.sin(d), Math.cos(d)); summe += d; max = Math.max(max, summe); zurueck = Math.max(zurueck, max - summe); }
    vor = w; const h = f.pts.Bip01_Head[1]; if (h < tief) { tief = h; tiefT = f.t; }
    if (Math.round(f.t * 60) % 6 === 0) L.push(`${f.t.toFixed(1)}s ${Math.round(summe * 57.3)}° H${a[1].toFixed(2)} K${h.toFixed(2)}`);
  }
  if (process.argv[2]) console.log(L.join(' | '));
  pruef(`${figur}: ganzer Überschlag`, Math.abs(summe * 57.3 - 360) < 15, `${Math.round(summe * 57.3)}°`);
  pruef(`${figur}: dreht nicht zurück`, zurueck * 57.3 < 25, `${Math.round(zurueck * 57.3)}°`);
  pruef(`${figur}: Kopf bleibt über dem Rasen`, tief > 0.05, `${tief.toFixed(2)} m bei ${tiefT.toFixed(2)} s`);
}
process.exit(rot ? 1 : 0);
