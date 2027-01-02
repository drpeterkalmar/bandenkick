// Gesamtstärke (Peter 28.12.2026: „eine gesamtstärke jedes spielers (durchschnitt) interessant“, freigegeben mit „bauen“): Die angezeigten
// Zahlen kommen aus derselben Rechnung wie Marktwert, Aufstellung und Siegchance. Ohne Spielphysik, läuft in Sekunden.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { readFileSync } from 'node:fs';
import * as K from '../../src/karriere/karriere.js';
import * as T from '../../src/karriere/kader.js';
let n = 0, rot = 0;
const ok = (t, v, z = '') => { n++; if (!v) rot++; console.log(v ? '✅' : '❌', t, z ? '· ' + z : ''); };
const w = (tempo, schuss, pass, zwei, tor) => ({ w: { tempo, schuss, pass, zwei, tor }, frische: 100 });

ok('Alle Werte gleich: Gesamtstärke ist dieser Wert', [1, 40, 73, 99].every((v) => { const s = w(v, v, v, v, v); return T.note(s) === v && T.platzNote(s, 0) === v && T.platzNote(s, 2) === v; }));
ok('Feldtier: ein schwacher Tormann-Wert zieht nicht hinunter', T.note(w(60, 60, 60, 60, 10)) === 60 && T.note(w(60, 60, 60, 60, 50)) === 60);
ok('Tormann: zählt nach dem Tormann-Wert', T.note(w(40, 40, 40, 40, 80)) === 72 && T.platzNote(w(40, 40, 40, 40, 80), 1) === 40);
{ let schlecht = 0, zahl = 0; for (let i = 0; i < 200; i++) for (const s of T.startKader('s' + i, 1 + i % 4, 1 + i % 3)) { zahl++; const v = T.note(s), x = Object.values(s.w); if (v !== Math.max(T.platzNote(s, 0), T.platzNote(s, 1)) || v < Math.min(...x) || v > Math.max(...x) || !Number.isInteger(v)) schlecht++; }
  ok('Gesamtstärke = bester Platz, ganze Zahl zwischen kleinstem und größtem Wert', !schlecht, `${zahl} Tiere`); }

const k = K.laden({ getItem: () => readFileSync(new URL('./daten/karriere_039.json', import.meta.url), 'utf8'), setItem() {}, removeItem() {} });
for (const pro of [3, 4]) {
  k.kader.forEach((x) => { x.frische = 100; });
  const m = K.mannschaft(k, pro), schnitt = m.reduce((a, x, i) => a + (i ? T.feldNote(x) : T.torNote(x)), 0) / m.length, frisch = K.elfStaerke(k, pro);
  ok(`${pro} gegen ${pro}: ausgeruht ist die Mannschaft der Schnitt der Aufstellung`, m.length === pro && frisch === Math.round(schnitt) && K.elfAusgeruht(k, pro) === frisch, String(frisch));
  k.kader.forEach((x) => { x.frische = 20; });
  ok(`${pro} gegen ${pro}: müde ist sie schwächer, der Wert „ausgeruht“ bleibt`, K.elfStaerke(k, pro) < frisch && K.elfAusgeruht(k, pro) === frisch, `${K.elfStaerke(k, pro)} statt ${frisch}`);
  ok(`${pro} gegen ${pro}: dieselbe Zahl steckt in der Siegchance`, Math.abs(20 + 20 * K.eigeneStufe(k, pro) - Math.max(20, Math.min(100, K.elfNote(k, pro)))) < 1e-9);
}
k.kader.forEach((x) => { x.frische = 100; });
{ // Beste Aufstellung schont müde Tiere (Peter 31.12.2026)
  const q = structuredClone(k), da = new Set(), setz = (s, n, f) => { for (const w of T.WERT_IDS) s.w[w] = n; s.frische = f; };
  q.kader = q.kader.filter((x) => !da.has(x.art) && da.add(x.art)).slice(0, 5); for (const a of T.ART_IDS) if (q.kader.length < 5 && !da.has(a)) q.kader.push(T.neuesTier(() => 0.5, 90 + q.kader.length, { art: a, niveau: 40 }));
  q.kader.forEach((s) => setz(s, 65, 100)); const [star, ersatz] = q.kader; setz(star, 70, 100); setz(ersatz, 58, 100);
  const spielt = () => { T.besteElf(q); return [star, ersatz].map((s) => q.elf.includes(s.id)).join(); };
  ok('Beste Aufstellung: ausgeruht spielt der Star', spielt() === 'true,false', q.elf.join()); star.frische = 40;
  ok('… müde bekommt er Pause, obwohl er heute noch etwas stärker wäre', spielt() === 'false,true' && T.feldNote(star) * T.frischeFaktor(star) > T.feldNote(ersatz), q.elf.join());
}
{ // Gleiche Tierarten zusammen (Peter 02.01.2027: „Meinetwegen können auch 4 Pinguine am Platz stehen“)
  const q = structuredClone(k), setz = (s, feld, tor) => { for (const w of T.WERT_IDS) s.w[w] = w === 'tor' ? tor : feld; s.frische = 100; };
  q.kader = [0, 1, 2, 3, 4, 5].map((i) => T.neuesTier(() => 0.5, 201 + i, { art: i < 4 ? 'Pinguin' : ['Hase', 'Teddy'][i - 4], niveau: 40 }));
  q.kader.forEach((s, i) => setz(s, i < 4 ? 80 - i : 50, i ? 30 : 85)); const [a, b, c, d, e] = q.kader.map((s) => s.id);
  T.besteElf(q); ok('Beste Aufstellung: vier Pinguine, wenn sie die Besten sind', q.elf.join() === [a, b, c, d].join() && K.staerksteElf(q, 4).ids.slice().sort().join() === [a, b, c, d].join() && K.pruefe(q), q.elf.join());
  q.elf = [a, e, c, d]; T.aufstellen(q, 1, b); ok('Pinguin einwechseln: Nur das Tier auf diesem Platz geht, der Pinguin im Tor bleibt', q.elf.join() === [a, b, c, d].join(), q.elf.join());
  T.aufstellen(q, 0, b); ok('Steht es schon wo anders, tauschen die beiden den Platz', q.elf.join() === [b, a, c, d].join(), q.elf.join()); }
{ const vor = K.elfStaerke(k, 4), a = k.elf.slice(); T.aufstellen(k, 0, a[1]); const nach = K.elfStaerke(k, 4); k.elf = a; ok('Feldtier ins Tor gestellt: Die Mannschaftsstärke sinkt sofort', nach < vor, `${vor} → ${nach}`); }
ok('Gegner: 20 bis 99, stärkere Stufe = größere Zahl', [0, 1, 2, 3, 4].map((stufe) => K.gegnerStaerke({ stufe })).join() === '20,40,60,80,99');
{ const vorher = JSON.stringify(k); K.elfStaerke(k, 3); K.elfAusgeruht(k, 3); k.kader.forEach((s) => { T.note(s); T.platzNote(s, 0); }); ok('Anzeigen ändert nichts am Spielstand', JSON.stringify(k) === vorher); }
console.log(rot ? `ROT (${rot} von ${n})` : `OK (${n}/${n})`); process.exit(rot ? 1 : 0);
