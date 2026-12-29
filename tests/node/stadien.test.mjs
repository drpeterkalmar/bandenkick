// Stufen, Stile, Freundschaftsspiel und Stadien (Peter 26.12.2026). Schnelle Prüfungen; ganze Spiele misst stil_probe.mjs / stadion_probe.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { STUFEN, STILE, NEUTRAL, Taktik, stilWerte } from '../../src/sim/taktik.js';
import { LEVELS, KEEPER_LEVELS } from '../../src/sim/bots.js';
import { STADIEN, FERTIGE, stadionVon, stadionBasis, stadionSetzen } from '../../src/stadien.js';
import { STANDARD, gueltig, laden, speichern, stilWuerfeln, zerstBasis, zerstSetzen } from '../../src/spielwahl.js';
import { VEREINE, EUROPA } from '../../src/karriere/vereine.js';
let bad = 0, n = 0;
const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(`${v ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); };
const lauf = (P, opt, sek = 20) => { const g = new Game(P, 4711, { match: true, human: -1, botLevels: [2, 2], ...opt }); let h = 0; while (g.t < sek) { g.step([]); const b = g.ball.p; h = (h * 31 + Math.round((b.x + b.y * 3 + b.z * 7) * 1e4)) | 0; if (!Number.isFinite(b.x + b.y + b.z)) return NaN; } return h; };
// Stufen und Stile
ok('Fünf Stufen, jede mit Feldspielern und Tormann', STUFEN.length === 5 && STUFEN.every((s) => LEVELS[s.id] && KEEPER_LEVELS[s.id]));
ok('Stufen steigen: schneller, genauer, flinker', [1, 2, 3, 4].every((i) => LEVELS[i].speed > LEVELS[i - 1].speed && LEVELS[i].shotNoise < LEVELS[i - 1].shotNoise && LEVELS[i].react < LEVELS[i - 1].react));
ok('Jeder Stil nutzt nur bekannte Werte', Object.values(STILE).every((s) => s.name && s.icon && s.satz && Object.keys(s.werte).every((k) => k in NEUTRAL)));
const P0 = () => makeParams('penalty=0'), ohne = lauf(P0(), {});
ok('Ausgewogen spielt wie ohne Stil', lauf(P0(), { stile: [null, 'ausgewogen'] }) === ohne);
ok('Jeder andere Stil verändert das Spiel', Object.keys(STILE).filter((k) => k !== 'ausgewogen').every((k) => { const h = lauf(P0(), { stile: [null, k] }, 40); return Number.isFinite(h) && h !== lauf(P0(), {}, 40); }));
{
  const T = (stil, stand, rest) => { const t = new Taktik([null, stil]); t.takt(1, -1, stand, rest); return t; };
  ok('Lage: Rückstand kurz vor Schluss → Pressing, knappe Führung → Riegel, früh keine Änderung', T('konter', [1, 0], 0.03).lage[1] === 'gegenpressing' && T('konter', [0, 1], 0.03).lage[1] === 'riegel' && T('konter', [0, 0], 0.03).lage[1] === null && T('konter', [0, 1], 0.9).lage[1] === null);
  const k = new Taktik([null, 'konter']); k.takt(1, 0, [0, 0], 1); k.takt(2, 1, [0, 0], 1);
  ok('Konter startet beim Ballgewinn und endet nach wenigen Sekunden', k.konter(1, 2.5) && !k.konter(1, 2 + stilWerte('konter').konterT + 0.1) && !k.konter(0, 2.5));
  const p = new Taktik([null, 'gegenpressing']); p.takt(1, 1, [0, 0], 1); p.takt(2, 0, [0, 0], 1);
  ok('Gegenpressing: nach dem Ballverlust gehen zwei auf den Ball', p.doppel(1, 2.5) && !p.doppel(0, 2.5));
}
// Stadien
ok('Acht Stadien, alle fertig, Park zuerst und ohne eigene Physik', FERTIGE().length === 8 && STADIEN[0].id === 'park' && !Object.keys(STADIEN[0].physik).length);
{
  const P = makeParams('penalty=0'), vor = JSON.stringify(P), basis = stadionBasis(P); let fein = true;
  for (const s of STADIEN) { stadionSetzen(P, basis, s.id); fein = fein && Object.entries(s.physik).every(([k, v]) => k in P && P[k] === v) && Number.isFinite(lauf(P, {}, 15)); }
  ok('Jede Physik greift und bleibt stabil', fein);
  stadionSetzen(P, basis, 'park'); ok('Zurück im Park ist alles wie vorher', JSON.stringify(P) === vor);
  const Q = makeParams('penalty=0&g=9.81'), b = stadionBasis(Q); stadionSetzen(Q, b, 'mars'); stadionSetzen(Q, b, 'tal'); ok('Werte aus der Adresszeile überleben den Stadionwechsel', Q.g === 9.81);
  const flug = (id) => { const R = makeParams(''); stadionSetzen(R, stadionBasis(R), id); return 2 * 6 / R.g; };
  ok('Mars: ein Lupfer fliegt doppelt so lang wie im Park', flug('mars') / flug('park') > 1.9 && flug('mars') / flug('park') < 2.1, (flug('mars') / flug('park')).toFixed(2) + '×');
}
ok('Vereine der Karriere spielen in Stadien und Stilen, die es gibt', [...Object.values(VEREINE), ...Object.values(EUROPA)].flat().every((v) => (!v.stadion || stadionVon(v.stadion).id === v.stadion) && (!v.stil || STILE[v.stil])));
// Freundschaftsspiel
{
  const m = new Map(), sp = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  speichern(sp, { stufe: 4, stil: 'tikitaka', stadion: 'mars', zerst: true });
  ok('Wahl bleibt gespeichert', JSON.stringify(laden(sp)) === JSON.stringify({ stufe: 4, stil: 'tikitaka', stadion: 'mars', zerst: true }));
  m.set('bk_freund', '{kaputt'); ok('Beschädigte oder alte Wahl → Standard', JSON.stringify(laden(sp)) === JSON.stringify(STANDARD) && gueltig({ stadion: 'mond', stufe: 9, stil: 'x' }).stadion === 'park');
  ok('Überraschung: nie zweimal derselbe Stil', Array.from({ length: 50 }, (_, i) => stilWuerfeln('zufall', 'konter', () => i / 50)).every((s) => s !== 'konter' && STILE[s]));
  const P = makeParams(''), b = zerstBasis(makeParams('')); zerstSetzen(P, b, false); const aus = P.torGross === 0 && P.torDruck === 0 && P.bodenSchaden === 0; zerstSetzen(P, b, true);
  ok('Zerstörung: im Freundschaftsspiel aus, zuschaltbar mit allem', STANDARD.zerst === false && P.zerstoerung === 0 && aus && P.torGross > 0 && P.torDruck > 0 && P.bodenSchaden > 0);
}
console.log(bad ? `ROT (${bad}/${n})` : `OK (${n}/${n})`); process.exit(bad ? 1 : 0);
