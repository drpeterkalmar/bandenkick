// Siegchance, Schnell-Ergebnis, Zuschauen mit Ein- und Ausstieg (Peter 28.12.2026: „liga spiele simulieren mit gewinnwahrscheinlichkeit
// entweder quicksim oder langsamere sim mit Möglichkeit ins spiel ein und auszusteigen“)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { readFileSync } from 'node:fs';
import * as C from '../../src/karriere/chance.js';
import * as K from '../../src/karriere/karriere.js';
import * as T from '../../src/karriere/kader.js';
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { stufeAus } from '../../src/sim/werte.js';

const HZ = C.SPIELZEIT / 2; // s je Halbzeit
let gut = 0, schlecht = 0;
const ok = (n, b, info = '') => { b ? gut++ : schlecht++; console.log(`${b ? '✅' : '❌'} ${n}${info ? ' · ' + info : ''}`); };
const alt = () => K.laden({ getItem: () => readFileSync(new URL('daten/karriere_039.json', import.meta.url), 'utf8') });
const pz = (c) => { const p = C.prozent(c); return `${p.sieg}/${p.remis}/${p.nieder}`; };

// ---------- Rechnung ----------
{ let summe = true, mono = true, voll = true;
  for (const pro of [3, 4]) for (let s = 0; s <= 4; s += 0.5) { let vor = -1;
    for (let e = 0; e <= 4.01; e += 0.25) { const c = C.chance({ raten: C.raten({ eigen: e, stufe: s, pro }) }), p = C.prozent(c);
      if (Math.abs(c.sieg + c.remis + c.nieder - 1) > 1e-9) summe = false; if (p.sieg + p.remis + p.nieder !== 100) voll = false; if (c.sieg <= vor) mono = false; vor = c.sieg; } }
  ok('Chancen ergeben zusammen 100 %, auch gerundet', summe && voll); ok('Stärkeres Team hat immer die größere Chance', mono); }
{ const r = C.raten({ eigen: 2, stufe: 2 }), c = (stand, rest, x = {}) => C.chance({ raten: r, stand, rest, ...x });
  ok('Spielstand und Restzeit zählen', c([1, 0], HZ).sieg > c([0, 0], HZ).sieg && c([1, 0], 20).sieg > c([1, 0], HZ).sieg && c([0, 1], 20).sieg < c([0, 1], HZ).sieg, `1:0 nach der Pause ${pz(c([1, 0], HZ))}, 20 s vor Schluss ${pz(c([1, 0], 20))}`);
  const P = makeParams(''); ok('Siegchance rechnet mit der Spieldauer des Spiels (2 × 1 min, Goldener Ball 30 s)', P.dauer === 1 && C.SPIELZEIT === 2 * 60 * P.dauer && C.GOLD_ZEIT === P.goldEnde, `${C.SPIELZEIT} s`); // Peter 31.12.2026
  ok('Abgepfiffen = sicher', c([3, 2], 0).sieg === 1 && c([2, 3], 0).nieder === 1 && c([2, 2], 0).remis === 1);
  const p = c([2, 2], 0, { penalty: true }); ok('Mit Penalty-Schießen gibt es kein Remis', p.remis === 0 && Math.abs(p.sieg + p.nieder - 1) < 1e-9); }
{ let schief = 0; // Würfel und Prozent gehören zusammen (vom Anpfiff und mitten im Spiel)
  for (const [e, s, ab] of [[1, 1, {}], [2.4, 1.6, {}], [1, 2, { stand: [2, 1], rest: 70 }], [2, 2, { stand: [1, 1], rest: 25, penalty: true }], [1.4, 2, { penalty: true, verl: 30 }], [3, 2, { stand: [2, 2], rest: 0, verl: 12, penalty: true }]]) {
    const rt = C.raten({ eigen: e, stufe: s }), c = C.chance({ raten: rt, ...ab }), r = T.wuerfel('t', e, s), n = 20000, z = [0, 0, 0];
    for (let i = 0; i < n; i++) z[C.auswuerfeln({ raten: rt, ...ab }, r).sieger + 1]++;
    schief = Math.max(schief, Math.abs(z[1] / n - c.sieg), Math.abs(z[0] / n - c.remis), Math.abs(z[2] / n - c.nieder)); }
  ok('Schnell-Ergebnis trifft genau die angezeigten Prozent (120.000 Würfe)', schief < 0.015, `größte Abweichung ${(schief * 100).toFixed(1)} Punkte`); }

// ---------- Karriere ----------
{ const k = alt(); ok('Verein aus 0.39 wird übernommen', !!k && K.pruefe(k) !== false, k && `${k.verein.name}, Saison ${k.saison}`);
  const c = K.spielChance(k, 4), muede = alt(); for (const s of muede.kader) s.frische = 20;
  const stark = alt(); for (const s of stark.kader) for (const n of T.WERT_IDS) s.w[n] = Math.min(99, s.w[n] + 12);
  ok('Müde Tiere senken, Training erhöht die Chance', K.spielChance(muede, 4).sieg < c.sieg && K.spielChance(stark, 4).sieg > c.sieg, `müde ${pz(K.spielChance(muede, 4))}, jetzt ${pz(c)}, +12 Punkte ${pz(K.spielChance(stark, 4))}`);
  ok('Anzeigen ändert den Spielstand nicht', JSON.stringify(k) === JSON.stringify(alt()));
  const a = K.schnell(k, 4), b = K.schnell(alt(), 4); ok('Neu laden ändert das Schnell-Ergebnis nicht', JSON.stringify(a) === JSON.stringify(b), a.tore.join(':')); }
{ let falsch = [], n = 0, namen = new Set();
  for (let i = 0; i < 12; i++) { const k = K.neueKarriere({ name: 'S' + i }, 'sim' + i); let s;
    while ((s = K.naechstes(k))) { const r = K.schnell(k, 4), t = [0, 0]; n++;
      r.folge.forEach((f, j) => { t[f.team] += f.pts; if (j && f.t < r.folge[j - 1].t || f.t < 0 || f.t >= (r.nv && j === r.folge.length - 1 ? C.SPIELZEIT + C.VERL : C.SPIELZEIT)) falsch.push('Zeit'); if (f.team === 0) { namen.add(f.wer); if (!k.elf.some((id) => T.tier(k, id).name === f.wer)) falsch.push('Schütze ' + f.wer); } });
      if (t.join() !== r.tore.join()) falsch.push('Summe'); if (r.sieger < 0 || r.pen !== (t[0] === t[1]) || (r.nv && Math.abs(t[0] - t[1]) !== 1)) falsch.push('Sieger');
      const vor = k.geld, e = K.eintragen(k, r); if (k.geld !== vor + e.geld) falsch.push('Kassa'); if (!K.pruefe(k)) falsch.push('Spielstand'); } }
  ok(`${n} Schnell-Ergebnisse: Torfolge, Schützen, Sieger, Kassa stimmen`, !falsch.length, falsch.slice(0, 3).join()); }
{ const r = { tore: [4, 2], sieger: 0, pro: 4 }, f = (x) => { const k = alt(); K.eintragen(k, { ...r, ...x }); delete k.st; return JSON.stringify(k); }; // ohne Statistikbuch: dort stehen die Torschützen
  ok('Folgen gleich, egal ob gespielt, zugeschaut oder simuliert', f({}) === f({ folge: [{ t: 3, team: 0, pts: 1, wer: 'X' }], pen: false })); }
{ const k = alt(), r = K.schnell(k, 4, { stand: [5, 0], rest: 1 }); ok('Rest simulieren startet beim aktuellen Stand', r.tore[0] >= 5 && r.sieger === 0 && r.folge.length <= 1, r.tore.join(':'));
  ok('Rest simulieren: gleicher Stand, gleiches Ergebnis', JSON.stringify(K.schnell(alt(), 4, { stand: [1, 1], rest: 80 })) === JSON.stringify(K.schnell(alt(), 4, { stand: [1, 1], rest: 80 }))); }

// ---------- Ein- und Aussteigen im echten Spiel ----------
{ const w = { tempo: 40, schuss: 40, pass: 40, zwei: 40, tor: 40 }, P = makeParams('penalty=0&perTeam=4'), g = new Game(P, 'rein', { match: true, human: -1, botLevel: 1, stile: ['ausgewogen', 'konter'], sonder: true, werte: [w, w, w, w], botLevels: [stufeAus(40), 1], torLevels: [stufeAus(40), 1] });
  g.fair = true; let wechsel = 0, falsch = [], naechster = 4, hilfe = 0;
  while (g.rules.phase !== 'end' && g.t < 900) {
    if (g.t > naechster) { naechster += 4.3; const an = g.human < 0; if (g.steuern(an)) wechsel++; else falsch.push('Wechsel ging nicht'); if (an !== g.human >= 0) falsch.push('Steuerung'); if (an && g.players[g.human].team !== 0) falsch.push('falsches Team'); if (g.fair === an) falsch.push('fair'); }
    const ins = []; if (g.human >= 0) ins[g.human] = { mx: Math.sin(g.t), mz: Math.cos(g.t), shotDown: Math.floor(g.t * 3) % 4 === 0, passDown: Math.floor(g.t * 2) % 5 === 0 };
    g.step(ins); if (g.human < 0 && g.sonder.aufholStufe) hilfe++; }
  ok('Mitten im Spiel übernehmen und abgeben, Spiel läuft fehlerfrei zu Ende', g.rules.phase === 'end' && !falsch.length && !g.faults && wechsel > 30, `${wechsel} Wechsel, ${g.score.join(':')} ${[...new Set(falsch)]}`);
  ok('Beim Zuschauen keine Aufholhilfe für den Gegner', hilfe === 0); ok('Doppelt übernehmen ändert nichts', g.steuern(g.human >= 0) === false); }
{ const P = makeParams('penalty=0'), lauf = (fair) => { const g = new Game(P, 'gb', { match: true, human: -1, botLevel: 2, sonder: true }); g.fair = fair; let b = 0; g.score[0] = 0; g.score[1] = 4; g.rules.half = 2; g.rules.clock = 2 * g.rules.halfLen - 28; for (let i = 0; i < 120 * 20; i++) { g.step([]); const x = g.sonder.gb ?? g.sonder.boost; b = Math.max(b, ...[].concat(x || 0).filter(Number.isFinite)); } return [b, g.players.map((p) => p.x.toFixed(4)).join()]; };
  const a = lauf(false), b = lauf(true); ok('Boost in der Goldenen-Ball-Zeit ist beim Zuschauen aus', a[1] !== b[1], `mit ${a[0]}, ohne ${b[0]}`); }
console.log(`${gut} grün, ${schlecht} rot`); process.exit(schlecht ? 1 : 0);
