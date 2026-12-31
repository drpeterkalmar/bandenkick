// Vereinsfarben (Peter 31.12.2026: „Und Vereinsfarben editierbar“)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import * as K from '../../src/karriere/karriere.js';
import * as F from '../../src/karriere/vereinsfarben.js';
import { FARBEN, ZUFALL, farbe, paarOk } from '../../src/render/teamfarben.js';
import { VEREINE, EUROPA, KRAWALL, ICH } from '../../src/karriere/vereine.js';
let n = 0, rot = 0; const ok = (t, v, z = '') => { n++; if (!v) rot++; console.log(v ? '✅' : '❌', t, z !== '' ? '· ' + z : ''); };
const klon = (o) => JSON.parse(JSON.stringify(o)), alle = [...VEREINE, ...EUROPA, KRAWALL].map((x) => x.id);
ok('Jeder Verein hat eine geprüfte Farbe', alle.every((id) => farbe(F.STAMM[id])), alle.filter((id) => !farbe(F.STAMM[id])).join());
ok('Keine Farbe für unbekannte Vereine', Object.keys(F.STAMM).every((id) => alle.includes(id)));
const k = K.neueKarriere({ name: 'FC Test' }, 'farbe1');
ok('Neue Karriere ohne Wahl: eigene Farbe offen, Stand gültig', F.vereinsFarbe(k, ICH) === null && !k.farben && K.pruefe(k));
{ const x = K.neueKarriere({ farbe: 'pink' }, 'farbe2'), z = K.neueKarriere({ farbe: ZUFALL }, 'farbe3'); ok('Farbe bei der Gründung; Zufall bleibt offen', F.vereinsFarbe(x, ICH) === 'pink' && !z.farben && K.pruefe(x) && K.pruefe(z)); }
F.farbeSetzen(k, 'hase', 'schwarz'); F.farbeSetzen(k, ICH, 'violett');
ok('Eigene und fremde Farbe geändert', F.vereinsFarbe(k, 'hase') === 'schwarz' && F.vereinsFarbe(k, ICH) === 'violett' && F.vereinsFarbe(k, 'igel') === F.STAMM.igel);
{ const sp = new Map(), S = { getItem: (a) => sp.get(a) ?? null, setItem: (a, b) => sp.set(a, b) }; K.speichern(S, k); const l = K.laden(S); ok('Speichern und Laden behält die Farben', l && F.vereinsFarbe(l, 'hase') === 'schwarz' && F.vereinsFarbe(l, ICH) === 'violett'); }
{ const x = klon(k); F.farbeSetzen(x, 'hase', F.STAMM.hase); F.farbeSetzen(x, ICH, null); ok('Zurück auf Original räumt den Eintrag weg', !('farben' in x)); }
{ const x = klon(k); F.farbeSetzen(x, 'gibtsnicht', 'rot'); F.farbeSetzen(x, 'hase', 'gruen'); ok('Unbekanntes wird nicht gesetzt', JSON.stringify(x) === JSON.stringify(k)); }
ok('Kaputte Farben im Spielstand werden erkannt', [{ hase: 'gruen' }, { xy: 'rot' }, [], 'rot', { hase: 5 }, null].every((f) => !F.farbenOk(f) && !K.pruefe({ ...klon(k), farben: f })) && F.farbenOk(undefined));
{ let schlecht = 0, eigen = 0, unnoetig = 0; for (const a of FARBEN) for (const b of FARBEN) { const [m, g] = F.spielFarben(a.id, b.id); if (!paarOk(m, g)) schlecht++; if (m !== a.id) eigen++; if (paarOk(a.id, b.id) && g !== b.id) unnoetig++; }
  ok('Im Spiel immer unterscheidbar', !schlecht, FARBEN.length ** 2 + ' Paare'); ok('Die eigene Farbe bleibt immer', !eigen); ok('Der Gegner weicht nur aus, wenn nötig', !unnoetig); }
ok('Eigene Farbe auf Zufall: der Gegner behält seine', F.spielFarben(ZUFALL, 'rot').join() === 'zufall,rot');
{ const a = K.neueKarriere({}, 'gleich'), b = K.neueKarriere({}, 'gleich'); F.farbeSetzen(b, ICH, 'rot'); F.farbeSetzen(b, 'igel', 'blau'); for (let i = 0; i < 12 && K.naechstes(a); i++) { K.eintragen(a, K.schnell(a, 3)); K.eintragen(b, K.schnell(b, 3)); } delete b.farben; ok('Farben ändern keine Ergebnisse', JSON.stringify(a) === JSON.stringify(b)); }
console.log(rot ? `ROT (${rot} von ${n})` : `OK (${n}/${n})`); process.exit(rot ? 1 : 0);
