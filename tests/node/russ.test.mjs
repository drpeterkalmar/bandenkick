// Angesengte Spieler und Aussehen (Peter 31.12.2026: „Spieler abwechslungsreicher machen (Farbe, Augen, Frisur). Spieler ansengen bei Explosionsspiele“)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { russEintrag, russVon, russJe, RUSS_MAX } from '../../src/sim/russ.js';
import { aussehen, mannschaftsBild, FELLE, FRISUREN, AUGEN, AUGFORM, HUETE, HALS, EXTRAS, MUSTER } from '../../src/aussehen.js';
let n = 0, rot = 0; const ok = (t, v, z = '') => { n++; if (!v) rot++; console.log(v ? '✅' : '❌', t, z !== '' ? '· ' + z : ''); };
const e = (t, k) => russEintrag({ t }, k.map((x) => (x ? { k: x, ab: 0.2 } : null)));
const l = [e(10, [1, 0.3, 0])];
ok('Vor dem Knall sauber', russVon(l, 0, 9.9).russ === 0 && russVon(l, 0, 10.1).russ === 0);
ok('Näher am Knall = schwärzer, außer Reichweite = sauber', russVon(l, 0, 12).russ > russVon(l, 1, 12).russ && russVon(l, 1, 12).russ > 0.1 && russVon(l, 2, 12).russ === 0, `${russVon(l, 0, 12).russ.toFixed(2)} / ${russVon(l, 1, 12).russ.toFixed(2)}`);
ok('Glut und Rauch vergehen, Ruß bleibt', russVon(l, 0, 10.5).glut > 0.4 && russVon(l, 0, 14).glut === 0 && russVon(l, 0, 40).qualm === -1 && russVon(l, 0, 400).russ === russVon(l, 0, 12).russ);
{ const m = []; let vor = 0, steigt = true; for (let i = 0; i < 9; i++) { m.push(e(10 + i * 10, [1])); const r = russVon(m, 0, 15 + i * 10).russ; if (r < vor) steigt = false; vor = r; } ok('Mehr Treffer = mehr Ruß, nie ganz schwarz', steigt && vor <= RUSS_MAX, vor); ok('Wiederholung zeigt den Ruß von damals', Math.abs(russVon(m, 0, 15).russ - russVon([m[0]], 0, 15).russ) < 1e-12); }
ok('Ungültige Stärke schadet nicht', russJe(NaN) === 0 && russJe(-1) === 0);
const arten = Object.keys(FELLE);
ok('Gleicher Schlüssel = gleiches Aussehen', arten.every((a) => JSON.stringify(aussehen('k|7', a)) === JSON.stringify(aussehen('k|7', a))));
{ const fr = new Set(), fe = new Set(), au = new Set(), paar = new Set(); for (let i = 0; i < 2000; i++) { const a = aussehen('x' + i, arten[i % 8]); fr.add(a.frisur); fe.add(arten[i % 8] + a.fellName); au.add(a.augeName + a.form); paar.add(JSON.stringify([a.fellName, a.augeName, a.form, a.frisur, a.haarName, a.extra])); }
  ok('Alle Frisuren, Felle und Augen kommen vor', fr.size === FRISUREN.length && fe.size === Object.values(FELLE).reduce((s, x) => s + x.length, 0) && au.size === AUGEN.length * Object.keys(AUGFORM).length, `${paar.size} verschiedene bei 2000`); }
{ const l = Array.from({ length: 4000 }, (_, i) => aussehen('y' + i, arten[i % 8])), alle = (f, von) => new Set(l.map((a) => a[f]).filter((x) => x !== 'keins')).size === von;
  ok('Alle Hüte, Halstücher, Gesichter und Muster kommen vor', alle('hut', HUETE.length) && alle('hals', HALS.length) && alle('extra', EXTRAS.length - 1) && alle('muster', MUSTER.length));
  ok('Hut und Frisur nie zusammen, Schnurrbart nie auf Rüssel, Schnabel oder langer Schnauze', l.every((a, i) => (a.hut === 'keins' || a.frisur === 'keine') && !(a.extra === 'schnurrbart' && ['Elefant', 'Pinguin', 'Fuchs'].includes(arten[i % 8])))); }
ok('Vier gleiche Tiere in einer Mannschaft haben vier verschiedene Farben', Array.from({ length: 300 }, (_, i) => mannschaftsBild('p' + i, Array(4).fill('Pinguin'))).every((m) => new Set(m.map((a) => a.fellName)).size === 4));
ok('In einer ausgewürfelten Mannschaft hat jeder eine andere Frisur oder einen anderen Hut', Array.from({ length: 300 }, (_, i) => mannschaftsBild('g' + i, arten.slice(0, 4))).every((m) => new Set(m.map((a) => (a.hut === 'keins' ? a.frisur : a.hut))).size === 4));
ok('Augen bleiben dunkel (Peter 24.12.: keine Kulleraugen)', AUGEN.every(([, h]) => ((h >> 16) & 255) * 0.3 + ((h >> 8) & 255) * 0.59 + (h & 255) * 0.11 < 60));
console.log(rot ? `ROT (${rot} von ${n})` : `OK (${n}/${n})`); process.exit(rot ? 1 : 0);
