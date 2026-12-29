// W2012 (Peter 20.12.2026): geheimer Aufhol-Boost im Goldenen Ball (Sonderregeln.goldBoost, ?goldBoost=0 = Stand 0.17.9).
// Nur in der Gold-Zeit, nur für die Mannschaft mit weniger Toren, 0 bei Gleichstand, Wechsel nach Führungswechsel, aus in Training/
// Penalty, sanft (kein Ruck), geheim (Ansicht nur mit ?goldBoostZeigen=1). Wirkung im Spiel: w2012_goldboost_probe.mjs (Bericht).
// Aufruf: node tests/node/w2012.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { goldStart, VOR } from './w2012_goldboost_probe.mjs';
import { report } from './report.mjs';
globalThis.BK_BASIS = 'boostMild=0'; // 26.12.: ab „Mittel“ kein sichtbarer Boost mehr (Test in w2612k) – hier wird der sichtbare geprüft

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const lauf = (g, s, st = null) => { for (let i = 0; i < Math.round(s * 120); i++) { if (st) { g.score[0] = st[0]; g.score[1] = st[1]; } g.step([]); } };
const ARTEN = ['lauf', 'magnet', 'schuss', 'ziel', 'schirm', 'mut'];

const P0 = makeParams('');
yes('Standard: goldBoost 1, Debug-Anzeige aus; ?goldBoost=0 schaltet aus', P0.goldBoost === 1 && P0.goldBoostZeigen === 0 && makeParams('goldBoost=0').goldBoost === 0);
yes('Regler-Namen kollidieren nicht mit Kurzformen (ALIASES)', ['goldBoost', 'goldBoostLauf', 'goldBoostMagnet', 'goldBoostSchuss', 'goldBoostZiel', 'goldBoostTorwart', 'goldBoostZeigen'].every((k) => makeParams(k + '=0.07')[k] === 0.07));
check('Tempo-Boost im Richtwert „nicht sichtbar unnatürlich“ (≤ +30 %)', P0.goldBoostLauf, 0, 0.3, '', '≤ 0,3');

{ // vor dem Goldenen Ball (2 s Vorlauf): kein Boost, obwohl Orange 0:2 hinten liegt
  const g = goldStart('goldBoostHz2=0', 5, [0, 2], 'bot'); lauf(g, VOR * 0.5); // (Stand 0.28: nur Gold-Zeit; Anstieg davor: bodenschaden.test.mjs)
  yes('vor dem Goldenen Ball kein Boost (0:2)', !g.sonder.gold && g.sonder.gbW(0) === 0 && g.sonder.gbW(1) === 0);
  let n = 0; while (!g.sonder.gold && n++ < 120 * 20) { g.score[0] = 0; g.score[1] = 2; g.step([]); }
  const w0 = g.sonder.gbW(0); lauf(g, 1 / 120, [0, 2]); const w1 = g.sonder.gbW(0);
  check('Einblenden sanft: Stärke im ersten Takt der Gold-Zeit', w1, 0, 0.05, '', '≈ 0,02', `w ${w0.toFixed(3)} → ${w1.toFixed(3)}`);
  lauf(g, 0.1, [0, 2]);
  check('Einblenden sanft: nach 0,1 s (Zeitkonstante 0,4 s)', g.sonder.gbW(0), 0.15, 0.35, '', 0.22);
  lauf(g, 1.5, [0, 2]);
  yes('im Goldenen Ball: Orange (hinten) geboostet, Blau nicht', g.sonder.gbW(0) > 0.95 && g.sonder.gbW(1) === 0, `Stand ${g.score.join(':')}`);
  const S = g.sonder;
  yes('Faktoren des Boost-Teams laut Reglern (Tempo, Magnet, Schuss, Ziel)', Math.abs(S.gbFaktor(0, 'lauf') - (1 + P0.goldBoostLauf * S.gbW(0))) < 1e-12 && S.gbFaktor(0, 'schuss') > 1.3 && S.gbFaktor(0, 'ziel') < 0.05 && S.gbFaktor(1, 'lauf') === 1 && S.gbFaktor(1, 'schuss') === 1);
  yes('Spieler holen den Tempo-Faktor ab (Orange > 1, Blau = 1)', g.players.filter((p) => p.team === 0).every((p) => p.gbLauf > 1.15) && g.players.filter((p) => p.team === 1).every((p) => p.gbLauf === 1));
  // Gleichstand → Ziel sofort niemand, Stärke blendet aus (im Spiel während des Torjubels, 2,6 s)
  g.score[0] = g.score[1]; g.step([]);
  yes('Gleichstand: sofort kein Ziel mehr', S.gbZiel === -1);
  lauf(g, 2.6, [2, 2]);
  check('Gleichstand: nach dem Torjubel (2,6 s) ausgeblendet', Math.max(S.gbW(0), S.gbW(1)), 0, 0.01, '', 0);
  // Führungswechsel → Blau hinten → Boost wechselt
  lauf(g, 1.5, [4, 2]);
  yes('Führungswechsel: Boost wechselt zu Blau (jetzt hinten), Wechsel gezählt', S.gbW(1) > 0.95 && S.gbW(0) === 0 && S.stats.gbWechsel === 1, `w ${S.gbW(0).toFixed(2)}/${S.gbW(1).toFixed(2)} Wechsel ${S.stats.gbWechsel}`);
  // Gegner-Tormann gegen das Boost-Team (nur dann) schwächer
  const K = g.bots.K[0];
  yes('Tormann der führenden Mannschaft gegen das Boost-Team langsamer, eigener Tormann unverändert', S.gbTorwart(K, 0).react > K.react && S.gbTorwart(g.bots.K[1], 1) === g.bots.K[1]);
  yes('geheim: Ansicht ohne Boost-Wert', !('gb' in S.view()));
  // Penalty-Schießen: nie
  g.rules.pen = { sieger: -1 };
  yes('Penalty-Schießen: kein Boost', S.gbW(0) === 0 && S.gbW(1) === 0 && ARTEN.every((a) => S.gbFaktor(1, a) === (a === 'schirm' ? 0 : 1)));
}
{ // Abpfiff/Golden Goal: aus
  const g = goldStart('', 7, [0, 2], 'bot'); let n = 0;
  while (g.rules.phase !== 'end' && !g.rules.golden && !g.rules.pen && n++ < 120 * 90) g.step([]);
  lauf(g, 1.5);
  yes('nach dem Abpfiff (bzw. Golden Goal/Penalty): kein Boost', g.sonder.gbW(0) < 0.03 && g.sonder.gbW(1) < 0.03, `Phase ${g.rules.phase} golden ${g.rules.golden}`);
}
{ // ?goldBoost=0: ganze Gold-Zeit 0, alle Faktoren genau 1, Tormann-Objekt unverändert → Rechnung wie 0.17.9
  const g = goldStart('goldBoost=0', 5, [0, 2], 'bot'); let mx = 0, eins = true, n = 0;
  while (g.rules.clock < 2 * g.rules.halfLen && g.rules.phase !== 'end' && n++ < 120 * 60) {
    g.step([]); const S = g.sonder; mx = Math.max(mx, S.gb[0], S.gb[1]);
    if (g.tick % 60 === 0) eins = eins && [0, 1].every((t) => ARTEN.every((a) => S.gbFaktor(t, a) === (a === 'schirm' ? 0 : 1)) && S.gbTorwart(g.bots.K[t], t) === g.bots.K[t]);
  }
  yes('?goldBoost=0: kein Boost in der ganzen Gold-Zeit, alle Faktoren = 1 (Stand 0.17.9)', mx === 0 && eins && g.players.every((p) => p.gbLauf === 1));
  // und bitgleich zu einem Spiel, dessen Boost-Faktoren alle 0 sind
  const a = goldStart('goldBoost=0', 11, [1, 3], 'bot'), b = goldStart('goldBoostLauf=0&goldBoostMagnet=0&goldBoostSchirm=0&goldBoostSchuss=0&goldBoostZiel=0&goldBoostGegner=0&goldBoostTorwart=0&goldBoostMut=0&goldBoostTrab=0', 11, [1, 3], 'bot');
  lauf(a, 12); lauf(b, 12);
  yes('?goldBoost=0 bitgleich zu „alle Boost-Regler 0“ (12 s Gold-Zeit, gleicher Seed)', JSON.stringify(a.snapshot()) === JSON.stringify(b.snapshot()));
}
{ // Debug-Schalter
  const g = goldStart('goldBoostZeigen=1', 5, [0, 2], 'bot'); lauf(g, VOR + 1.5);
  const v = g.sonder.view();
  yes('?goldBoostZeigen=1: Ansicht enthält die Stärke je Team', Array.isArray(v.gb) && v.gb.length === 2);
}
{ // Training/Challenge und Spiele ohne Sonderregeln (Tests): kein Boost
  const t = new Game(P0, 1, { challenge: 'elfmeter' }); lauf(t, 1);
  const m = new Game(P0, 1, { match: true, human: -1 }); lauf(m, 1);
  yes('Training und Spiele ohne Sonderregeln: kein Boost (Tempo-Faktor 1)', !t.sonder && !m.sonder && t.players.every((p) => p.gbLauf === 1) && m.players.every((p) => p.gbLauf === 1));
}
process.exit(report('W2012 geheimer Gold-Boost', rows) ? 0 : 1);
