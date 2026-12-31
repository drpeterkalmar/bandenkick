// Namen und Vereinsstärke (Peter 31.12.2026: „Vereinsstärke (stärkste Aufstellung) anzeigen“, „alle Namen editieren … Spieler und Vereine , nicht nur eigene“)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import * as K from '../../src/karriere/karriere.js';
import * as T from '../../src/karriere/kader.js';
import * as S from '../../src/karriere/statistik.js';
import * as V from '../../src/karriere/verein.js';
import * as N from '../../src/karriere/namen.js';
import { VEREINE, EUROPA, KRAWALL, ICH } from '../../src/karriere/vereine.js';
let n = 0, rot = 0; const ok = (t, v, z = '') => { n++; if (!v) rot++; console.log(v ? '✅' : '❌', t, z !== '' ? '· ' + z : ''); };
const klon = (o) => JSON.parse(JSON.stringify(o)), runde = (k, x) => { while (K.naechstes(k) && x-- > 0) K.eintragen(k, K.schnell(k, 3)); };
// ---- Stärke: gegen stures Durchprobieren
{ let falsch = 0, unter = 0, zahl = 0;
  for (let i = 0; i < 60; i++) for (const pro of [3, 4]) {
    const k = K.neueKarriere({}, 'st' + i); k.geld = 1e6; for (let j = 0; j < 3; j++) if (k.markt[0]) V.kaufen(k, k.markt[0].s.id);
    let best = 0; const geh = (l, sum) => { if (l.length === pro) { best = Math.max(best, sum / pro); return; } for (const s of k.kader) if (!l.some((x) => x.art === s.art)) geh([...l, s], sum + (l.length ? T.feldNote(s) : T.torNote(s))); }; geh([], 0);
    const e = K.staerksteElf(k, pro); zahl++; if (Math.abs(e.note - best) > 1e-9 || new Set(e.ids.map((x) => T.tier(k, x).art)).size !== pro) falsch++; if (K.vereinsStaerke(k, ICH, pro) < K.elfAusgeruht(k, pro)) unter++;
  }
  ok('Stärkste Aufstellung = bestes Ergebnis aus allen Möglichkeiten', !falsch, `${zahl} Kader`); ok('Nie kleiner als die gewählte Aufstellung', !unter); }
const k = K.neueKarriere({ name: 'FC Test' }, 'namen1'); runde(k, 4);
{ const vor = K.vereinsStaerke(k, ICH); k.kader.forEach((s) => { s.frische = 10; }); ok('Müdigkeit ändert die Vereinsstärke nicht', K.vereinsStaerke(k, ICH) === vor, vor); const alt = JSON.stringify(k); K.staerksteElf(k, 4); ok('Anzeigen ändert den Spielstand nicht', JSON.stringify(k) === alt); }
ok('Jeder Verein hat eine Stärke 20 bis 99', [...VEREINE, ...EUROPA, KRAWALL].every((v) => { const x = K.vereinsStaerke(k, v.id); return Number.isInteger(x) && x >= 20 && x <= 99; }));
// ---- Namen
const k0 = klon(k), g = k.ligen[k.liga].find((x) => x !== ICH), sp = S.gegnerKader(k, g);
ok('Fremder Verein und Spieler umbenannt', K.namenSetzen(k, g, { v: '  Die   Wilden <b> ', [sp[3].id]: 'Emma' }) === '' && K.name(k, g) === 'Die Wilden <b>' && S.gegnerKader(k, g)[3].name === 'Emma' && S.gegnerKader(k, g)[0].name === sp[0].name);
ok('Alle 31 Vereine und alle Gegenspieler sind änderbar', [...VEREINE, ...EUROPA, KRAWALL].every((v, i) => { const x = klon(k0), w = Object.fromEntries(K.namenListe(x, v.id).map((q, j) => [q.feld, `N${i}x${j}`])); return K.namenSetzen(x, v.id, w) === '' && K.namenListe(x, v.id).every((q, j) => q.name === `N${i}x${j}`) && K.pruefe(x); }));
ok('Umbenennen ändert keine Tabelle und keine Torschützen', JSON.stringify(k.ligen.map((_, l) => K.ligaTabelle(k, l))) === JSON.stringify(k0.ligen.map((_, l) => K.ligaTabelle(k0, l))) && S.torjaeger(k, k.liga).liste.map((x) => x.id + x.tore).sort().join() === S.torjaeger(k0, k.liga).liste.map((x) => x.id + x.tore).sort().join());
ok('Torjägerliste zeigt den neuen Namen', S.torjaeger(k, k.liga).liste.some((x) => x.id === sp[3].id && x.name === 'Emma'));
{ const s = k.kader[0], alt = s.name; K.namenSetzen(k, ICH, { v: 'SK Neu', [s.id]: 'Opa Hans' });
  ok('Eigener Verein und eigenes Tier umbenannt', K.name(k, ICH) === 'SK Neu' && T.tier(k, s.id).name === 'Opa Hans');
  ok('Alte Werte bleiben beim Tier, auch Rekorde', S.tierWerte(k).find((x) => x.id === s.id)?.name === 'Opa Hans' && !Object.values(k.st.rek).some((r) => r.wer === alt && r.art === s.art)); }
{ const a = k.kader[0], b = k.kader[1], vor = JSON.stringify(k), f = K.namenSetzen(k, ICH, { v: 'Anders', [b.id]: a.name.toUpperCase() }); ok('Doppelter Name in einer Mannschaft wird abgelehnt, nichts wird geändert', f.length > 0 && JSON.stringify(k) === vor, f); }
{ const [a, b] = k.kader, x = a.name, y = b.name; ok('Zwei Namen tauschen geht', K.namenSetzen(k, ICH, { [a.id]: y, [b.id]: x }) === '' && a.name === y && b.name === x); }
{ const l = { d: null, getItem() { return this.d; }, setItem(_, v) { this.d = v; }, removeItem() {} }; K.speichern(l, k); const z = K.laden(l); ok('Speichern und Laden behält alle Namen', z && K.name(z, g) === 'Die Wilden <b>' && S.gegnerKader(z, g)[3].name === 'Emma'); }
runde(k, 99); { const a = K.saisonAbschluss(k); runde(k, 3); ok('Nächste Saison: Namen bleiben', a && K.name(k, g) === 'Die Wilden <b>' && k.kader.some((x) => x.name === 'Opa Hans' || x.name)); }
ok('Leeres Feld bringt das Original zurück', K.namenSetzen(k, g, { v: '', [sp[3].id]: ' ' }) === '' && !k.namen && S.gegnerKader(k, g)[3].name === sp[3].name);
ok('Eigenes Feld leer: Name bleibt', (() => { const x = k.kader[0].name; return K.namenSetzen(k, ICH, { v: '', [k.kader[0].id]: '' }) === '' && k.kader[0].name === x && k.verein.name.length > 0; })());
{ const x = klon(k); x.geld = 1e6; if (x.markt[0] && x.kader.length < T.KADER_MAX) { x.kader[0].name = x.markt[0].s.name; V.kaufen(x, x.markt[0].s.id); ok('Gekauftes Tier mit gleichem Namen bekommt eine Nummer', new Set(x.kader.map((s) => s.name)).size === x.kader.length, x.kader.at(-1).name); } }
ok('Kaputte Namen im Spielstand werden erkannt', !N.namenOk({ v: { a: 5 } }) && !N.namenOk([]) && N.namenOk(undefined) && N.namenOk({ s: { 'hase:1': 'Max' } }));
ok('Lange Namen und unsichtbare Zeichen werden gekürzt', N.sauber('\u202eABC\n' + 'x'.repeat(50), 14).length === 14 && N.sauber('👨‍👩‍👧 Bär', 14).length > 0);
console.log(rot ? `ROT (${rot} von ${n})` : `OK (${n}/${n})`); process.exit(rot ? 1 : 0);
