// Mannschaftsvorstellung (Peter 31.12.2026: „kurze Aufstellung oder Präsentation der Mannschaften … mit dem Starspieler und seinen Statistiken“)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as K from '../../src/karriere/karriere.js';
import { vorstellung } from '../../src/karriere/vorstellung.js';
for (const f of ['037', '038', '039']) {
  const k = K.uebernehmen(JSON.parse(readFileSync(new URL(`./daten/karriere_${f}.json`, import.meta.url), 'utf8')));
  for (let n = 0; n < 12; n++) {
    const s = K.naechstes(k); if (!s) break;
    for (const pro of [3, 4]) {
      const v = vorstellung(k, s, pro); assert.equal(v.length, 2);
      assert.equal(v[0].staerke, K.elfStaerke(k, pro)); assert.equal(v[1].staerke, K.gegnerStaerke(s)); assert.equal(v[1].name, K.name(k, s.gegner));
      for (const m of v) if (m.star) { assert.equal(m.spieler.filter((x) => x.star).length, 1); assert.equal(m.spieler[m.star.platz].name, m.star.name); assert.equal(m.star.werte.length, 3); assert.ok(m.star.werte.every((x) => x.wert >= 1 && x.wert <= 99)); assert.ok(m.star.zahlen.every(([x]) => Number.isFinite(x))); }
    }
    if (f === '039' && n < 9 && n % 4 === 0) console.log(JSON.stringify(vorstellung(k, s, 3)));
    K.eintragen(k, { tore: [n % 4, 2], sieger: n % 4 > 2 ? 0 : 1 });
  }
}
console.log('✓ Vorstellung');
