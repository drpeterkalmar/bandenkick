// Peter 09.12.2026 (Teil K): „Und die Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte zurückpassen können,
// beim kick knopf in der gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss möglich.“
// (vorwaerts, Standard 1; ?vorwaerts=0 = wie bis acc9cec; src/sim/vorwaerts.js). Prüft ohne Browser:
//  - Schalter, Werte und Begriffe (gegnerische Hälfte, „nach vorne“, Ausnahme nahe der Grundlinie), Übungen unberührt,
//  - K1 in Szenen: fester Empfänger hinter der Mittellinie (Bots, Easy-Modus, Lupfer) → kein Pass dorthin; Pass-Knopf (zwei Knöpfe) mit
//    Stick nach hinten → Treffpunkt nicht in der eigenen Hälfte; Bots mit ?vorBots=1 nur nach vorne,
//  - K2 Kick-Knopf in Szenen: Stick nach hinten/quer → nur Schuss, Flanke oder Bande, Treffpunkt vorne; Tor im Rücken → Megaferse,
//  - Bots (3 gegen 3, 4 gegen 4, je N Spiele, gleiche Seeds): Pässe aus der gegnerischen Hälfte mit Treffpunkt in der eigenen Hälfte = 0,
//    Tore je Spiel im Rahmen (alt ±35 %), keine Hänger,
//  - Skript-Mensch (je Größe D Kick-Drücke in der gegnerischen Hälfte, gestreute Lagen): anderes 0 %, Treffpunkt nach vorne 100 %,
//    ohne Ballaktion nicht häufiger als vorher, Abfangquote der Pässe (beide Größen zusammen) höchstens ein Viertel über vorher,
//  - ?vorwaerts=0 = Basis-Stand (Prüfsummen a1).
//  Nacharbeit 10.12. (vorZone, Peter 22.11. mfflanke gilt weiter): Ersatzfolge nach Zone – im Mittelfeld (≥ mfX m vor der Grundlinie) erst
//  Flanke zum Mitspieler, Flanke in den Raum, Bande nach vorne, dann der Schuss; Szenen, Aufteilung nach Zone gegen Teil K wie gebaut
//  (?vorZone=0&vorSicher=0.15), Abfangquote je Größe nicht über dem Stand ohne Regel.
// Aufruf: node tests/node/vorwaerts.test.mjs [Bot-Spiele je Stand = 6] [Drücke je Stand und Größe = 648]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { einKnopfArt } from '../../src/sim/akro.js';
import { planPass } from '../../src/sim/pass.js';
import { schussWahl } from '../../src/sim/spektakel.js';
import { vorStufe, nachVorne, gegnerHaelfte } from '../../src/sim/vorwaerts.js';
import { botSpiele, skriptDruecke } from './vorwaerts_probe.mjs';
import { pruefsumme, ALT_QS, W1112_AUS, istBasis } from './richtung_probe.mjs';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target: null, ok, note }); return ok; };
const yes = (name, cond, note = '') => check(name, cond ? 1 : 0, 1, 1, '', note);
const info = (name, value, unit = '', note = '') => check(name, value, -Infinity, Infinity, unit, note);
const N = +(process.argv[2] || 6), D = +(process.argv[3] || 648);
const f1 = (x) => x.toFixed(1);

// Szene: Orange (Mannschaft 0) greift an (+x), Ball am Fuß von Spieler 1 bei (bx, bz), Blick in Richtung face; Mitspieler/Gegner an festen
// Punkten (Angriffsrichtung), Tormänner im Tor. human = 1 (Mensch) oder −1 (nur Bots)
function szene(qs, bx, bz, mates, opps, face = 0, human = 1) {
  const g = new Game(makeParams(qs), 5, { match: true, human, bots: false });
  g.rules.phase = 'play';
  const pl = g.players[1];
  const own = g.players.filter((p) => p.team === 0 && p.id !== 1 && p.id !== g.rules.keeper[0]);
  const opp = g.players.filter((p) => p.team === 1 && p.id !== g.rules.keeper[1]);
  g.players[g.rules.keeper[0]].place(-10.8, 0, 0);
  g.players[g.rules.keeper[1]].place(10.8, 0, Math.PI);
  own.forEach((p, i) => { const m = mates[i] || [-9, 6 - 3 * i]; p.place(m[0], m[1], 0); });
  opp.forEach((p, i) => { const m = opps[i] || [-8, -6 + 3 * i]; p.place(m[0], m[1], Math.PI); });
  pl.place(bx - 0.35 * Math.cos(face), bz - 0.35 * Math.sin(face), face);
  g.ball.place(bx, g.ball.r, bz); g.ball.held = -1; g.ball.v.set(0, 0, 0);
  g.lastTouch = pl.id; pl.lastTouchT = 0;
  g.rules.updateKeepers(0, true);
  return { g, pl, from: [bx, bz] };
}

// 1) Schalter, Werte, Begriffe
{
  const P = makeParams('');
  yes('Standard vorwaerts 1, vorMin 1 m, vorGrund 6 m, vorBots 0, vorZone 1; ?vorwaerts=0, ?vorBots=1 und ?vorZone=0 schalten', P.vorwaerts === 1 && P.vorMin === 1 && P.vorGrund === 6 && P.vorBots === 0 && P.vorZone === 1 && makeParams('vorwaerts=0').vorwaerts === 0 && makeParams('vorBots=1').vorBots === 1 && makeParams('vorZone=0').vorZone === 0,
    `vorSicher ${P.vorSicher} s, vorSicherFl ${P.vorSicherFl} s`);
  const { g, pl } = szene('', 3, 0, [], []);
  const nv = (from, meet) => nachVorne(g, pl, from, meet);
  const gA = szene('eckVorMitte=0', 3, 0, [], []); const nvA = (from, meet) => nachVorne(gA.g, gA.pl, from, meet);
  yes('nach vorne: +1 m ja, +0,5 m nein, quer nein, zurück nein', nv([3, 0], [4, 2]) && !nv([3, 0], [3.5, 0]) && !nv([3, 0], [3, 4]) && !nv([3, 0], [1, 0]));
  yes('nahe der Grundlinie (≤ 6 m): Rückleger vors Tor zählt, wenn näher am Tor; weiter weg vom Tor nicht; 7 m davor gilt die Regel +1 m',
    nv([10.5, 6], [7, 0.5]) && !nvA([10.5, 6], [5, 0]) && !nv([5, 6], [4.5, 0]) && nv([5, 6], [6.2, 0]));
  // (Peter 11.12. abends, eckVorMitte: neben dem Tor zählt die Flanke/der Rückleger in die Mitte bis vorGrund + 3 m vor der Grundlinie)
  yes('neben dem Tor (eckVorMitte): Rückleger in die Mitte bis 9 m vor der Grundlinie zählt, 11 m nicht, seitlich nicht',
    nv([10.5, 6], [5, 0]) && !nv([10.5, 6], [1, 0]) && !nv([10.5, 6], [5, 4]));
  yes('gegnerische Hälfte nur jenseits der Mittellinie (Anstoßpunkt nicht), Seitenwechsel über game.vor', gegnerHaelfte(g, pl, 0.3) && !gegnerHaelfte(g, pl, 0) && !gegnerHaelfte(g, pl, -0.3) && gegnerHaelfte(g, g.players[g.players.length - 1], -0.3));
  const P0 = szene('vorwaerts=0', 3, 0, [], []);
  yes('?vorwaerts=0: keine Regel (Stufe 0)', vorStufe(P0.g, P0.pl) === 0 && vorStufe(g, pl) === 2);
  const c = new Game(makeParams(''), 3, { challenge: 'elfmeter' });
  yes('Übung (Elfmeter): keine Regel', vorStufe(c, c.players[c.human >= 0 ? c.human : 0]) === 0);
}

// 2) K1 in Szenen
{
  // Bot (kein Mensch) in der gegnerischen Hälfte, fester Empfänger hinter der Mittellinie
  const fest = (qs) => { const { g, pl } = szene(qs, 2, 1, [[-3, 2], [6, -4]], [[4, 4], [7, 0]], Math.PI, -1); return planPass(g, pl, { to: 2 }); };
  const n = fest(''), a = fest('vorwaerts=0');
  yes('K1 Bot: fester Empfänger hinter der Mittellinie → kein Pass zu ihm (Plan gesperrt, Bot behält den Ball); alt: Pass zurück',
    n.to !== 2 && n.vorSperre === true && n.meet[0] >= 0 && a.to === 2 && a.meet[0] < 0, `neu Treffpunkt x ${f1(n.meet[0])}, alt ${f1(a.meet[0])}`);
  // Pass-Knopf (zwei Knöpfe, Mensch: K1) mit Stick nach hinten auf einen Mitspieler hinter der Mittellinie
  const knopf2 = (qs) => { const { g, pl } = szene('einknopf=0&' + qs, 2, 1, [[-3, 2], [-5, -4]], [[6, 4], [7, -3]], Math.PI); return planPass(g, pl, { mode: 'std', power: null, stick: [-1, 0.1] }); };
  const k = knopf2(''), k0 = knopf2('vorwaerts=0');
  yes('K1 Pass-Knopf (zwei Knöpfe), Stick nach hinten: Treffpunkt nicht in der eigenen Hälfte (alt: dort)', k.meet[0] >= 0 && k0.meet[0] < 0, `neu x ${f1(k.meet[0])}, alt x ${f1(k0.meet[0])}`);
  // vorBots: Bot in der gegnerischen Hälfte, Empfänger quer (gleiche Höhe) – vorBots 0 erlaubt, vorBots 1 nicht
  const quer = (qs) => { const { g, pl } = szene(qs, 5, 5, [[5.2, -2], [-6, -4]], [[9, 5], [1, 6]], -Math.PI / 2, -1); return planPass(g, pl, { to: 2 }); };
  const q0 = quer(''), q1 = quer('vorBots=1');
  yes('Bots quer in der gegnerischen Hälfte: mit vorBots 0 erlaubt, mit vorBots 1 nicht', q0.to === 2 && !q0.vorSperre && q1.to !== 2 && q1.vorSperre === true, `vorBots 0 → ${q0.to}, vorBots 1 → ${q1.to}`);
}

// 3) K2 Kick-Knopf in Szenen
{
  const P = makeParams('');
  const lauf = (qs, bx, bz, mates, opps, stick, face) => {
    const { g, pl, from } = szene('spieler=4&' + qs, bx, bz, mates, opps, face ?? Math.atan2(stick[1], stick[0]));
    const art = einKnopfArt(g, pl, stick);
    const pp = planPass(g, pl, { mode: 'std', power: null, stick });
    return { g, pl, art, pp, vorne: nachVorne(g, pl, from, pp.meet), form: pp.bank ? 'bande' : pp.hoch || pp.chip ? 'flanke' : 'flach' };
  };
  // Stick nach hinten, Mitspieler hinten und vorne
  const a = lauf('', 2, 0, [[-3, 2], [8, 3.5]], [[5, -4], [4, 5]], [-1, 0]), a0 = lauf('vorwaerts=0', 2, 0, [[-3, 2], [8, 3.5]], [[5, -4], [4, 5]], [-1, 0]);
  yes('K2 Stick nach hinten, Mitspieler hinten und vorne: Flanke zum Mitspieler vorne (alt: Pass zurück)', a.art === 'pass' && a.pp.to === 3 && a.form === 'flanke' && a.vorne && a0.pp.meet[0] < 0,
    `neu ${a.art} → ${a.pp.to} (${a.form}), alt → ${a0.pp.to} x ${f1(a0.pp.meet[0])}`);
  // Stick quer zum Mitspieler auf gleicher Höhe (kein Querpass): Schuss, wenn das Tor im Schussfächer liegt
  const b = lauf('', 5, 5.5, [[5, -1], [-3, -3]], [[2, -5], [8.5, 5.5]], [0, -1]);
  yes('K2 Stick quer zum Mitspieler auf gleicher Höhe: kein Querpass – Schuss (Tor im Schussfächer)', b.art === 'shot', `${b.art}`);
  // Rücken zum Tor, niemand vorne, Gegner nah: Megaferse (schussWahl), nie zurück
  const c = lauf('', 3, 1, [[-5, 2], [-6, -3]], [[2.2, 1.6], [6, -4]], [-1, 0]);
  const w = schussWahl(c.g, c.pl);
  yes('K2 Rücken zum Tor, niemand vorne anspielbar: Schuss (Megaferse/Fallrückzieher), kein Pass zurück', c.art === 'shot' && w && ['megaferse', 'fallrueck'].includes(w.art), `${c.art}, schussWahl ${w && w.art}`);
  // Ersatz: Bande nach vorne in den eigenen Lauf (Ball an der Bande, Blick zur Bande, niemand vorne, Weg frei)
  const d = lauf('', 3, 6.2, [[-5, 2], [-6, -3]], [[-2, -5], [11, -6]], [0, 1]);
  info('K2 Ersatz an der Bande (niemand vorne, Weg frei)', d.pp.vorErsatz === 'bande' ? 1 : 0, '', `${d.art}; Plan ${d.pp.vorErsatz || '-'} ${d.form}, Treffpunkt x ${f1(d.pp.meet[0])}, sicher ${!d.pp.unsicher}`);
  yes('K2 Ersatz-Plan geht nach vorne und ist Bande oder Flanke', d.vorne && (d.form === 'bande' || d.form === 'flanke'));
  // Nacharbeit 10.12. (vorZone; Peter 22.11. mfflanke gilt weiter): Ball im Mittelfeld (9 m vor der Grundlinie), Stick und Blick aufs Tor,
  // niemand vorne, Mitspieler knapp dahinter mit freiem Raum vor sich, Gegner hinten → Flanke in den Raum (bzw. Bande nach vorne) statt
  // Schuss aus der Distanz; mit vorZone=0 (Teil K wie gebaut) der Schuss
  const MF = [3, -3.5, [[1.2, 1.5], [-5, 4]], [[-2, -6], [0, 6]], [1, 0.15]];
  const e = lauf('', ...MF), e0 = lauf('vorZone=0&vorSicher=0.15', ...MF);
  yes('Mittelfeld ohne gute Chance, Stick aufs Tor: Flanke/Bande nach vorne statt Schuss (vorZone=0: Schuss)', e.art === 'pass' && e.vorne && (e.form === 'flanke' || e.form === 'bande') && !e.pp.unsicher && e0.art === 'shot',
    `neu ${e.art} (${e.form}, Stufe ${e.pp.vorMf || '-'}, Treffpunkt x ${f1(e.pp.meet[0])}), vorZone=0 ${e0.art}`);
  // … und mit gegnerischen Spielern auf allen Wegen: kein unsicherer Pass – dann doch der Schuss
  const MZ = [3, 0, [[1.5, 1.2], [-5, 4]], [[4.2, 0.6], [4.5, -1.2]], [1, 0]];
  const z = lauf('', ...MZ);
  yes('Mittelfeld, alle Wege zugestellt: Schuss (kein unsicherer Pass)', z.art === 'shot', `${z.art}; Plan ${z.pp.vorErsatz || z.pp.vorMf || '-'} unsicher ${!!z.pp.unsicher}`);
  void P;
}

// 4) Bots
const bots = {};
for (const sp of [3, 4]) {
  // (11.12.: beide mit den Aus-Schaltern der Wünsche vom 11.12. – hier wird nur Teil K gemessen; deren Wirkung misst w1112_probe.mjs)
  // 31.12.: 3 gegen 3 mit 24 Spielen – der Torschnitt aus 6 Spielen schwankt über ±35 % (rot seit 0.42.1; 30 Spiele: 6,93 zu 6,90)
  const M = sp === 3 ? Math.max(N, 24) : N;
  const alt = botSpiele(`spieler=${sp}&vorwaerts=0&${W1112_AUS}`, M), neu = botSpiele(`spieler=${sp}&${W1112_AUS}`, M);
  bots[sp] = { alt, neu };
  check(`Bots ${sp} gegen ${sp}: Pässe aus der gegnerischen Hälfte mit Treffpunkt in der eigenen Hälfte`, neu.rueck, 0, 0, '', `alt ${alt.rueck} in ${M} Spielen (${f1(alt.rueckJeSpiel)} je Spiel)`);
  check(`Bots ${sp} gegen ${sp}: Tore je Spiel (alt ±35 %)`, neu.toreJeSpiel, 0.65 * alt.toreJeSpiel, 1.35 * alt.toreJeSpiel, '', `alt ${f1(alt.toreJeSpiel)}`);
  info(`Bots ${sp} gegen ${sp}: Pässe angekommen / abgefangen`, neu.abProz, '%', `an ${f1(neu.anProz)} %, ab ${f1(neu.abProz)} % (alt an ${f1(alt.anProz)} %, ab ${f1(alt.abProz)} %)`);
  info(`Bots ${sp} gegen ${sp}: Ballbesitz in der gegnerischen Hälfte`, neu.besitzGProz, '%', `alt ${f1(alt.besitzGProz)} %`);
  check(`Bots ${sp} gegen ${sp}: keine Hänger, keine Numerik-Notbremsen`, neu.haenger + neu.numerik, 0, 0);
}
{
  const vb = botSpiele('spieler=4&vorBots=1', N);
  check('Bots 4 gegen 4 mit vorBots=1: Rückpässe über die Mittellinie', vb.rueck, 0, 0, '', `Tore ${f1(vb.toreJeSpiel)} je Spiel, abgefangen ${f1(vb.abProz)} %`);
  check('Bots 4 gegen 4 mit vorBots=1: keine Hänger', vb.haenger + vb.numerik, 0, 0);
}

// 5) Skript-Mensch: Kick-Drücke in der gegnerischen Hälfte (Abfangquote über beide Größen – nachher gibt es nur noch wenige Pässe)
//    Nacharbeit 10.12.: dazu Teil K wie gebaut (?vorZone=0&vorSicher=0.15) und die Aufteilung nach Zone (Mittelfeld ≥ mfX m vor der
//    Grundlinie / Tor): im Mittelfeld wieder vor allem Flanke und Bande (Peter 22.11.), Abfangquote je Größe nicht über dem Stand ohne Regel
const ab = { alt: [0, 0], neu: [0, 0] }, mf = { neu: [0, 0], gebaut: [0, 0], mit: [0, 0] };
const zq = (Z, k) => 100 * Z[k] / Math.max(1, Z.n - Z.eigen);
for (const sp of [3, 4]) {
  // (11.12. abends: ohne die gewollt riskante Flanke neben dem Tor – eckVorMitte; die misst nebentor_probe.mjs)
  const alt = skriptDruecke(`spieler=${sp}&vorwaerts=0&eckVorMitte=0`, D), neu = skriptDruecke(`spieler=${sp}&eckVorMitte=0`, D), geb = skriptDruecke(`spieler=${sp}&vorZone=0&vorSicher=0.15&eckVorMitte=0`, D);
  const verteil = (s) => `Schuss ${f1(s.schussProz)} %, Flanke ${f1(s.flankeProz)} %, Bande ${f1(s.bandeProz)} %, anderes ${f1(s.anderesProz)} %, keine ${f1(s.keineProz)} %`;
  check(`Skript ${sp} gegen ${sp} (${neu.n} Drücke): anderes (Querpass, flach, Klären, …)`, neu.anderesProz, 0, 0, '%', `neu: ${verteil(neu)} · K wie gebaut: ${verteil(geb)} · alt: ${verteil(alt)}`);
  check(`Skript ${sp} gegen ${sp}: Pässe mit Treffpunkt nach vorne`, neu.vorneProz, 100, 100, '%', `${neu.paesse} Pässe (alt ${f1(alt.vorneProz)} % von ${alt.paesse})`);
  check(`Skript ${sp} gegen ${sp}: Drücke ohne Ballaktion (nicht mehr als vorher)`, neu.keineProz, 0, alt.keineProz, '%', `alt ${f1(alt.keineProz)} %`);
  check(`Skript ${sp} gegen ${sp}: Abfangquote der Pässe (nicht über dem Stand ohne Regel)`, neu.abProz, 0, alt.abProz, '%', `neu ${neu.abg} von ${neu.paesse}, alt ${f1(alt.abProz)} % (${alt.abg} von ${alt.paesse}), K wie gebaut ${geb.abg} von ${geb.paesse}; je Druck neu ${f1(100 * neu.abg / neu.n)} %, alt ${f1(100 * alt.abg / alt.n)} %`);
  for (const z of ['mittelfeld', 'tor']) {
    const Z = neu.jeZone[z], G = geb.jeZone[z], A = alt.jeZone[z];
    info(`Skript ${sp} gegen ${sp}, Zone ${z === 'tor' ? 'Tor' : 'Mittelfeld'}: Schussanteil`, zq(Z, 'schuss'), '%', `neu Schuss/Flanke/Bande ${f1(zq(Z, 'schuss'))}/${f1(zq(Z, 'flanke'))}/${f1(zq(Z, 'bande'))} %, Pässe ${Z.paesse}, abgefangen ${Z.abg} · K wie gebaut ${f1(zq(G, 'schuss'))}/${f1(zq(G, 'flanke'))}/${f1(zq(G, 'bande'))} % (${G.paesse}, ${G.abg}) · alt ${f1(zq(A, 'schuss'))}/${f1(zq(A, 'flanke'))}/${f1(zq(A, 'bande'))} % (${A.paesse}, ${A.abg})`);
  }
  const M = neu.jeZone.mittelfeld, G = geb.jeZone.mittelfeld;
  mf.neu[0] += M.schuss; mf.neu[1] += M.n - M.eigen; mf.gebaut[0] += G.schuss; mf.gebaut[1] += G.n - G.eigen;
  for (const d of neu.druecke) if (d.zone === 'mittelfeld' && d.art !== 'eigen' && d.lage.endsWith('/mit')) { mf.mit[1]++; if (d.art === 'schuss') mf.mit[0]++; }
  ab.alt[0] += alt.abg; ab.alt[1] += alt.paesse; ab.neu[0] += neu.abg; ab.neu[1] += neu.paesse;
}
{
  const a = 100 * ab.alt[0] / Math.max(1, ab.alt[1]), n = 100 * ab.neu[0] / Math.max(1, ab.neu[1]);
  check('Skript (3 und 4 gegen 4): Abfangquote der Pässe höchstens alt × 1,25', n, 0, 1.25 * a, '%', `alt ${f1(a)} % (${ab.alt[0]} von ${ab.alt[1]}), neu ${ab.neu[0]} von ${ab.neu[1]}`);
  const p = (x) => 100 * x[0] / Math.max(1, x[1]);
  check('Skript (beide Größen), Zone Mittelfeld: Schussanteil mindestens 5 Prozentpunkte unter Teil K wie gebaut', p(mf.neu), 0, p(mf.gebaut) - 5, '%', `neu ${mf.neu[0]} von ${mf.neu[1]}, K wie gebaut ${f1(p(mf.gebaut))} % (${mf.gebaut[0]} von ${mf.gebaut[1]})`);
  check('Skript (beide Größen), Zone Mittelfeld mit Mitspieler vorne: Schussanteil höchstens 50 %', p(mf.mit), 0, 50, '%', `${mf.mit[0]} von ${mf.mit[1]} Drücken (ohne Mitspieler vorne bleibt meist nur der Schuss – Pässe zurück verbietet die Regel)`);
}

// 6) ?vorwaerts=0 = Basis-Stand
{
  const a = pruefsumme('a1', 'dauer=1&vorwaerts=0&rabona=0&groundT=0.5&annahmeFest=0&empfLauf=0&sonntag=0&anstossKreis=0&anstossGut=0&mitnahmeEng=0&passVerfall=0&' + W1112_AUS); // (11.12.: plus Aus-Schalter der Wünsche vom 11.12.; 25.12.: plus Rabona und Torwart-Aufstehzeit)
  yes('?vorwaerts=0: Prüfsumme a1 = 48af8ae235ddc63d (Stand acc9cec)', a.summe === '48af8ae235ddc63d', `${a.summe}, Stand ${a.stand}`);
  const b = pruefsumme('a1', 'dauer=1&' + ALT_QS);
  yes('alle Alt-Schalter (ALT_QS mit vorwaerts=0): Prüfsumme a1 = Basis-Stand', istBasis('a1', b), b.summe);
}

process.exit(report('In der gegnerischen Hälfte nur nach vorne', rows, 'vorwaerts') ? 0 : 1);
