// Peter 02.12.2026 abends: „wenn ein spieler mittig vor dem tor steht soll er nicht seitlich abgeben sondern aufs tor schießen“
// (mitteschuss, Standard 1; ?mitteschuss=0 = wie bis 0.16.1). Mittelzone: ≤ mitteX m vor der Grundlinie, seitlich ≤ halbe Torbreite +
// mitteRand m. Prüft ohne Browser:
//  - Schalter und Zone,
//  - Ein-Knopf (Mensch): in der Zone immer Schuss, auch mit Stick zur Seite und freiem Mitspieler; außerhalb unverändert,
//  - Schuss-Tipp seitlich zum Tor: kein Lupfer-Pass zum Mitspieler mehr (Drehung zum Tor), außerhalb unverändert,
//  - Bots: aus der Zone kein Abspiel zum Mitspieler mehr (gezählt am Ort der Entscheidung), Tore und Hänger im Rahmen,
//  - Übungen bleiben unberührt, ?mitteschuss=0 = Basis-Stand (Prüfsumme).
// Aufruf: node tests/node/mitteschuss.test.mjs [Bot-Spiele je Variante = 6]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { mitteZone, einKnopfArt } from '../../src/sim/akro.js';
import { knopf, wahl, botSpiele } from './mitteschuss_probe.mjs';
import { pruefsumme, ALT_QS, istBasis } from './richtung_probe.mjs';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target: null, ok, note }); return ok; };
const yes = (name, cond, note = '') => check(name, cond ? 1 : 0, 1, 1, '', note);
const info = (name, value, unit = '', note = '') => check(name, value, -Infinity, Infinity, unit, note);
const N = +(process.argv[2] || 20); // 23.12.: 20 statt 6 Spiele (6 streuten: Verhältnis 0,81–1,12; 40 Spiele: 1,03)
const P = makeParams('');

// 1) Schalter und Zone
yes('Standard mitteschuss 1 (mitteX 8 m, mitteRand 1,5 m); ?mitteschuss=0 schaltet aus', P.mitteschuss === 1 && P.mitteX === 8 && P.mitteRand === 1.5 && makeParams('mitteschuss=0').mitteschuss === 0);
{
  const gx = 20, hb = P.goalW / 2 + P.mitteRand;
  yes('Zone: 6 m mittig drin, 8,5 m davor draußen, seitlich knapp innen drin / knapp außen draußen, andere Hälfte draußen',
    mitteZone(P, gx, gx - 6, 0) && !mitteZone(P, gx, gx - 8.5, 0) && mitteZone(P, gx, gx - 3, hb - 0.05) && !mitteZone(P, gx, gx - 3, hb + 0.05) && mitteZone(P, -gx, -gx + 6, 0) && !mitteZone(P, gx, -gx + 6, 0),
    `halbe Breite ${hb.toFixed(2)} m (Tor ${P.goalW} m)`);
}

// 2) Ein-Knopf
{
  const neu = knopf('', 6, 1), alt = knopf('mitteschuss=0', 6, 1);
  yes('Ein-Knopf 6 m mittig, Stick zur Seite, Mitspieler frei: Schuss (alt: Pass)', neu === 'shot' && alt === 'pass', `neu ${neu}, alt ${alt}`);
  yes('Ein-Knopf 3 m und 7,5 m mittig: Schuss', knopf('', 3, -0.8) === 'shot' && knopf('', 7.5, 0.5) === 'shot');
  const hb = P.goalW / 2 + P.mitteRand;
  const aN = [knopf('', 6, hb + 1.5), knopf('', 11, 0), knopf('', 16, 2)], aA = [knopf('mitteschuss=0', 6, hb + 1.5), knopf('mitteschuss=0', 11, 0), knopf('mitteschuss=0', 16, 2)];
  yes('außerhalb der Zone (seitlich, 11 m, 16 m) wie bisher', aN.join() === aA.join(), `neu ${aN.join('/')}, alt ${aA.join('/')}`);
  info('außerhalb: Wahl seitlich neben der Zone', aN[0] === 'pass' ? 1 : 0, '', `${aN[0]} (1 = Pass)`);
}

// 3) Schuss-Tipp seitlich zum Tor (schussWahl): kein Lupfer-Pass aus der Zone
{
  const neu = wahl('', 6, 1), alt = wahl('mitteschuss=0', 6, 1);
  yes('Schuss-Tipp seitlich zum Tor, 6 m mittig: kein Lupfer-Pass zum Mitspieler (alt: Lupfer)', neu !== 'lupfer' && alt === 'lupfer', `neu ${neu}, alt ${alt}`);
  const hb = P.goalW / 2 + P.mitteRand;
  yes('außerhalb der Zone wie bisher', wahl('', 6, hb + 1.5) === wahl('mitteschuss=0', 6, hb + 1.5) && wahl('', 12, 0) === wahl('mitteschuss=0', 12, 0), `${wahl('', 6, hb + 1.5)}, ${wahl('', 12, 0)}`);
}

// 4) Übung: unberührt
{
  const g = new Game(makeParams(''), 3, { challenge: 'elfmeter' });
  const pl = g.players[g.human >= 0 ? g.human : 0], gx = g.vor(pl.team) * g.cage.hx;
  pl.place(gx - g.vor(pl.team) * 6, 0, -Math.PI / 2); g.ball.place(pl.x, g.ball.r, pl.z - 0.4);
  const a = einKnopfArt(g, pl, [0, -1]);
  const g0 = new Game(makeParams('mitteschuss=0'), 3, { challenge: 'elfmeter' }); const p0 = g0.players[g0.human >= 0 ? g0.human : 0];
  p0.place(gx - g.vor(pl.team) * 6, 0, -Math.PI / 2); g0.ball.place(p0.x, g0.ball.r, p0.z - 0.4);
  yes('Übung (Elfmeter): Ein-Knopf wie ohne den Schalter', a === einKnopfArt(g0, p0, [0, -1]), a);
}

// 5) Bots
{
  const alt = botSpiele('spieler=4&mitteschuss=0', N), neu = botSpiele('spieler=4', N), drei = botSpiele('spieler=3', N);
  check('Bots 4 gegen 4: Abspiele zum Mitspieler aus der Mittelzone', neu.mittePass, 0, 1, '', 0, `alt ${alt.mittePass} in ${N} Spielen`); // 0.49: höchstens einer (gemessen 1 in 40 Spielen bei 566 Schüssen aus der Zone, mit botSchuss=1 keiner)
  check('Bots 3 gegen 3: Abspiele zum Mitspieler aus der Mittelzone', drei.mittePass, 0, 1, '', 0); // 31.12.: höchstens einer – kommt mit altem wie neuem Tormann in 1 von 40 Spielen vor (abgefälschter Schuss zum Mitspieler)
  info('Bots alt: Abspiele aus der Mittelzone je Spiel', +(alt.mittePass / N).toFixed(2), '', `Schüsse aus der Zone ${(alt.mitteSchuss / N).toFixed(1)} je Spiel`);
  check('Bots 4 gegen 4: Schüsse aus der Mittelzone je Spiel (nicht weniger als alt −15 %)', neu.mitteSchuss / N, 0.85 * alt.mitteSchuss / N, 99, '', alt.mitteSchuss / N);
  check('Bots 4 gegen 4: Tore je Spiel (alt ±35 %)', neu.tore / N, 0.65 * alt.tore / N, 1.35 * alt.tore / N, '', alt.tore / N, `alt ${(alt.tore / N).toFixed(2)}`);
  check('keine Hänger, keine Numerik-Notbremsen', neu.haenger + neu.numerik + drei.haenger + drei.numerik, 0, 0, '', 0);
}

// 6) ?mitteschuss=0 mit den übrigen Alt-Schaltern = Basis-Stand
{
  const a = pruefsumme('a1', 'dauer=1&' + ALT_QS);
  yes('alle Alt-Schalter: Prüfsumme a1 = Basis-Stand', istBasis('a1', a), a.summe);
}

process.exit(report('Mittig vor dem Tor: Schuss statt Abspiel', rows, 'mitteschuss') ? 0 : 1);
