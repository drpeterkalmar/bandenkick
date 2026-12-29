import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
// Keine Remis in der Karriere (Peter 28.12.2026: „Ich würde keine Remis machen […] 30s Verlängerung und dann penalty schießen, ein Sieg bringt dann
// nur 2 Punkte und für den Verlierer 1 Punkt ähnlich zum Hockey“)
import { readFileSync } from 'node:fs';
import * as K from '../../src/karriere/karriere.js';
import * as C from '../../src/karriere/chance.js';
import { ICH } from '../../src/karriere/vereine.js';
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { stufeAus } from '../../src/sim/werte.js';
let gut = 0, schlecht = 0;
const ok = (n, b, info = '') => { b ? gut++ : schlecht++; console.log(`${b ? '✅' : '❌'} ${n}${info ? ' · ' + info : ''}`); };
const alt = () => K.laden({ getItem: () => readFileSync(new URL('daten/karriere_039.json', import.meta.url), 'utf8') });
const ich = (k) => K.ligaTabelle(k).find((z) => z.id === ICH);

// ---------- Punkte, Taler, Tabelle ----------
{ const f = (r) => { const k = alt(); while (K.naechstes(k).art !== 'L') K.auslassen(k) || K.eintragen(k, { tore: [1, 0], sieger: 0 }); const g = K.naechstes(k).gegner, z = (id) => K.ligaTabelle(k).find((x) => x.id === id).pkt, a = [z(ICH), z(g)], e = K.eintragen(k, r);
    return { p: [z(ICH) - a[0], z(g) - a[1]].join(':'), taler: e.zeilen.find((x) => x.icon === '⚽'), form: k.form[k.form.length - 1], punkte: e.punkte, knapp: e.knapp, bilanz: k.bilanz.join(), gut: K.pruefe(k) }; };
  const s3 = f({ tore: [3, 1], sieger: 0 }), s2 = f({ tore: [3, 2], sieger: 0, nv: true }), p2 = f({ tore: [2, 2], sieger: 0, pen: true }), n1 = f({ tore: [2, 3], sieger: 1, nv: true }), q1 = f({ tore: [2, 2], sieger: 1, pen: true }), n0 = f({ tore: [1, 3], sieger: 1 });
  ok('Punkte 3:0, knapp 2:1', [s3, s2, p2, n1, q1, n0].map((x) => x.p).join(' ') === '3:0 2:1 2:1 1:2 1:2 0:3', [s3, s2, p2, n1, q1, n0].map((x) => x.p).join(' '));
  ok('Angezeigte Punkte = Punkte in der Tabelle', [s3, s2, p2, n1, q1, n0].every((x) => x.punkte === +x.p.split(':')[0] && x.gut));
  ok('Knapper Sieger volle Prämie, knapper Verlierer die frühere Remis-Prämie', s2.taler.betrag === s3.taler.betrag && p2.taler.betrag === s3.taler.betrag && n1.taler.betrag === q1.taler.betrag && n1.taler.betrag > n0.taler.betrag && n1.taler.betrag < s3.taler.betrag, `${s3.taler.betrag} / ${n1.taler.betrag} / ${n0.taler.betrag}`);
  ok('Knappe Niederlage drückt die Stimmung nicht', n1.form === 0 && q1.form === 0 && n0.form === -1 && s2.form === 1); }
{ let remis = 0, n = 0, V = 0, Pn = 0, summe = true, cl = 0;
  for (let i = 0; i < 40; i++) { const k = K.neueKarriere({ name: 'V' + i }, 'verl' + i); for (const x of k.kader) for (const n of Object.keys(x.w)) x.w[n] = 92; // starker Verein, damit auch die Champions League vorkommt
    for (let sa = 0; sa < 4; sa++) { while (K.naechstes(k)) K.eintragen(k, K.schnell(k, 4));
      const alle = [...k.spiele.flat(), ...(k.cl ? [...k.cl.spiele.a, ...k.cl.spiele.b] : [])]; if (k.cl) cl++;
      for (const s of alle) { n++; if (K.siegerVon(s) === null) remis++; if (s[4] === 'V') { V++; if (Math.abs(s[2] - s[3]) !== 1) summe = false; } if (s[4] === 'P') { Pn++; if (s[2] !== s[3]) summe = false; } }
      for (let l = 0; l < 3; l++) if (K.ligaTabelle(k, l).reduce((a, z) => a + z.pkt, 0) !== 28 * 3) summe = false; // jedes Spiel verteilt genau 3 Punkte
      K.saisonAbschluss(k); } }
  ok('Kein Remis mehr, auch nicht bei den anderen Vereinen und in der Champions League', !remis && cl > 0, `${n} Spiele, ${V} n. V., ${Pn} n. P., ${cl}× Champions League`); ok('Jedes Spiel verteilt genau 3 Punkte', summe); }
{ const k = alt(), ids = k.ligen[0].slice(0, 2), t = K.tabelle(ids, [[ids[0], ids[1], 2, 2]], k); ok('Alte Remis in der Tabelle bleiben bei je 1 Punkt', t.every((e) => e.pkt === 1 && e.u === 1)); }

// ---------- Siegchance ----------
{ const c = K.spielChance(alt(), 4), p = C.prozent(c); ok('Siegchance nur Sieg und Niederlage', c.remis === 0 && p.sieg + p.nieder === 100, `${p.sieg}/${p.nieder}`);
  const r = C.raten({ eigen: 3, stufe: 1 }), [a, b, kein] = C.verlaengerung(r, 30); ok('Verlängerung: Anteile ergeben 1, der Stärkere ist vorn', Math.abs(a + b + kein - 1) < 1e-12 && a > b); }

// ---------- im echten Spiel ----------
const spiel = (seed, qs, vor) => { const w = { tempo: 50, schuss: 50, pass: 50, zwei: 50, tor: 50 }, g = new Game(makeParams('perTeam=4&' + qs), seed, { match: true, human: -1, botLevel: 1.5, sonder: true, werte: [w, w, w, w], botLevels: [stufeAus(50), 1.5], torLevels: [stufeAus(50), 1.5] }), R = g.rules, ev = [];
  g.fair = true; for (let i = 0; i < 240; i++) g.step([]); R.half = 2; R.clock = 2 * R.halfLen - 0.02; g.score[0] = vor[0]; g.score[1] = vor[1]; R.goals.length = 0;
  while (R.phase !== 'end' && g.t < 600) ev.push(...g.step([]).filter((e) => ['golden', 'goal', 'penalty_start', 'end', 'stern'].includes(e.type)).map((e) => ({ ...e, uhr: R.clock - 2 * R.halfLen }))); return { g, R, ev }; };
{ let nv = 0, np = 0, falsch = [];
  for (let i = 0; i < 14; i++) { const { g, R, ev } = spiel('vt' + i, 'penalty=1&verlZeit=30', [2, 2]), t = ev.map((e) => e.type).filter((x) => x !== 'stern').join(' ');
    if (g.faults || R.winner < 0 || ev.some((e) => e.type === 'stern')) falsch.push('Fehler ' + i);
    if (t === 'golden goal end') { nv++; if (Math.abs(g.score[0] - g.score[1]) !== 1 || ev[1].uhr > 30.1) falsch.push('Stand ' + g.score); } else if (t === 'golden penalty_start end') { np++; if (g.score.join() !== '2,2' || Math.abs(ev[1].uhr - 30) > 0.1) falsch.push('Penalty ' + ev[1].uhr); } else falsch.push(t); }
  ok('Verlängerung: erstes Tor entscheidet, sonst nach 30 s Penalty-Schießen', !falsch.length && nv > 0 && np > 0, `${nv} n. V., ${np} n. P. ${falsch}`); }
{ const a = spiel('vx', 'penalty=1&verlZeit=30', [3, 2]); ok('Mit Vorsprung ist nach der 2. Halbzeit Schluss', !a.ev.some((e) => e.type === 'golden') && a.R.winner === 0);
  const b = spiel('vy', 'penalty=1', [1, 1]); ok('Freundschaftsspiel: bei Gleichstand gleich Penalty-Schießen', b.ev[0].type === 'penalty_start' && !b.R.verl); }
{ let s = 0; const n = 60; for (let i = 0; i < n; i++) if (spiel('vp' + i, 'penalty=1', [0, 0]).R.winner === 0) s++; ok('Penalty-Schießen beim Zuschauen ist zwischen gleich starken Teams fair (vorher 4 von 120)', s > n * 0.3 && s < n * 0.7, `${s} von ${n}`); }
console.log(`${gut} grün, ${schlecht} rot`); process.exit(schlecht ? 1 : 0);
