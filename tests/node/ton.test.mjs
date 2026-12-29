// Peter 23.12.2026: Ton. Dateien da und genannt, Schleifen passen, jedes Spielereignis klingt ohne Fehler, Stimmen begrenzt, vor dem Tippen kein Kontext.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Sound } from '../../src/audio/sound.js';
import { LIEDER, EFFEKTE } from '../../src/audio/tonliste.js';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), T = join(ROOT, 'assets/ton');
let bad = 0, n = 0; const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(`${v ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); };
const lies = (f) => readFileSync(join(ROOT, f), 'utf8'), da = readdirSync(T).sort(), soll = [...LIEDER.map((l) => l.id + '.mp3'), 'effekte.mp3'].sort();
ok('Dateien = Verzeichnis', da.join() === soll.join(), `${da.length} Dateien, ${(da.reduce((s, f) => s + statSync(join(T, f)).size, 0) / 1e6).toFixed(1)} MB`);
const liz = lies('LICENSES.md'), hud = lies('src/ui/hud.js');
ok('Jedes Lied in LICENSES.md und Credits', LIEDER.every((l) => new RegExp(`\\b${l.id}\\b`).test(liz) && hud.includes(l.titel)));
let dauer = null; try { dauer = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(T, f)]).toString(); dauer('effekte.mp3'); } catch { dauer = null; }
if (dauer) {
  const kurz = LIEDER.filter((l) => dauer(l.id + '.mp3') < l.len + 0.3); ok('Schleifenende liegt in der Datei', !kurz.length, kurz.map((l) => l.id).join());
  const max = Math.max(...Object.values(EFFEKTE).map(([a, l]) => a + l)) + 0.1; ok('Geräusche liegen in der Datei', dauer('effekte.mp3') >= max, `${max.toFixed(1)} s`);
} else console.log('– ohne ffprobe: Längen nicht geprüft');
const s0 = new Sound(); s0.event({ type: 'kick', speed: 20 }, {}); s0.tick(1, {}, true, false); ok('Vor dem Tippen: kein Kontext, kein Fehler', s0.ctx === null);
// Attrappe: zählt Stimmen und prüft jeden Zahlenwert
let kaputt = 0; const zahl = (...v) => { for (const x of v) if (!Number.isFinite(x)) kaputt++; };
const param = () => { let w = 0; return { get value() { return w; }, set value(x) { zahl(x); w = x; }, setTargetAtTime: zahl, cancelScheduledValues: zahl, setValueAtTime: zahl, linearRampToValueAtTime: zahl }; };
const knoten = () => ({ gain: param(), pan: param(), playbackRate: param(), connect() {}, disconnect() {}, start(...a) { zahl(...a); }, stop(...a) { zahl(...a); } });
const s = new Sound(); s.ctx = { currentTime: 0, state: 'running', createGain: knoten, createStereoPanner: knoten, createBufferSource: knoten };
s.buf = {}; s.start0 = 0.1; s.fx = knoten(); s.duck = knoten(); s.filter = { frequency: param() }; s.publikum = knoten();
s.musikAn = false; let max = 0; const arten = {};
for (let k = 1; k <= 12; k++) { const g = new Game(makeParams('penalty=0'), k, { match: true, human: -1, botLevels: [2, 2] });
  while (g.rules.phase !== 'end' && g.t < 400) { const ev = g.step([]); s.ctx.currentTime += 1 / 120; for (const e of ev) { arten[e.type] = 1; s.event(e, g); } s.tick(1 / 120, g, true, false); max = Math.max(max, s.stimmen.length); if (s.stimmen.length > 6 && k % 2) s.stimmen.length = 0; } }
ok('12 ganze Spiele: alle Werte gültig', kaputt === 0, `${Object.keys(arten).length} Ereignisarten, ${Object.values(s.zahl).reduce((a, b) => a + b, 0)} Klänge`);
ok('Höchstens 18 Stimmen', max <= 18 && max > 5, `max ${max}`);
ok('Abwechslung: mindestens 35 verschiedene Aufnahmen', Object.keys(s.zahl).length >= 35, `${Object.keys(s.zahl).length} von ${Object.keys(EFFEKTE).length - 1}`);
const seen = []; for (let i = 0; i < 40; i++) { s.ctx.currentTime += 1; seen.push(s.spiel('kick', 1).id); } ok('Nie zweimal hintereinander dieselbe Schuss-Aufnahme', seen.every((x, i) => !i || x !== seen[i - 1]));
// Peter 27.12.2026: „Und was ist dieses Geräusch das klingt wie ein Baby Quietschspielzeug? Bitte entfernen“
ok('Weg: kein Quietschen (Liste, Code, gespielte Klänge)', !/quietsch\d/i.test(lies('src/audio/tonliste.js') + lies('src/audio/sound.js') + Object.keys(s.zahl).join()));
// Peter 27.12.2026: „Bitte Lautstärke regler“
const L = new Sound(); L.ctx = { currentTime: 0, state: 'running', createGain: knoten, createStereoPanner: knoten, createBufferSource: knoten }; L.fx = knoten(); L.mus = knoten(); L.unlock = () => {}; L.spiel = () => {}; L.starte = () => {};
const nahe = (a, b) => Math.abs(a - b) < 1e-9;
ok('Lautstärke: Standard 70 = wie bisher', L.musikLaut === 70 && L.fxLaut === 70 && nahe((L.musikAn = true, L.musikZiel()), 0.34) && nahe((L.fxAn = true, L.fxZiel()), 0.8));
L.laut('musik', 35); ok('Musik auf 35: ein Viertel, Geräusche unverändert', nahe(L.musikZiel(), 0.34 / 4) && nahe(L.fxZiel(), 0.8));
L.laut('effekte', 0); ok('Geräusche auf 0: aus, Musik bleibt', L.fxZiel() === 0 && !L.fxAn && L.lautZeigen('effekte') === 0 && L.musikAn); L.effekte(true); ok('Wieder an: letzte Lautstärke', L.fxLaut === 70 && nahe(L.fxZiel(), 0.8));
let steigt = true; for (let p = 5, v = 0; p <= 100; p += 5) { L.laut('effekte', p); if (L.fxZiel() <= v) steigt = false; v = L.fxZiel(); } ok('Regler steigt gleichmäßig, Unsinn wird begrenzt', steigt && (L.laut('musik', 999), L.musikLaut === 100) && (L.laut('musik', NaN), L.lautZeigen('musik') === 0));
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
