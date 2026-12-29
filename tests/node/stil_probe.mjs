// Spielstile und Stufen in ganzen Bot-Spielen messen (Peter 26.12.2026: „verschiedene schwierigkeitslevel und situative
// gegnerstrategien“). Blau spielt mit Stil und Stufe, Orange ohne Stil.
// Aufruf: node tests/node/stil_probe.mjs <stil|-> [stufeBlau=2] [stufeOrange=2] [von=1] [bis=8] ["<qs>"]
//   paesse     Pässe je Ballbesitz von Blau
//   vorn       Anteil der Balleroberungen von Blau in der gegnerischen Hälfte (%)
//   hoehe      mittlere Stellung der Feldspieler bei gegnerischem Ball (m vor dem eigenen Tor)
//   druck      mittlerer Abstand des nächsten Blauen zum gegnerischen Ballführer (m)
//   rueck      Zeit vom Ballverlust bis zur Rückeroberung (s, Median)
//   schnell    Anteil der Tore binnen 6 s nach der Balleroberung (%)
//   bande      Bandenpässe je Spiel (beide Mannschaften, Zähler der Bots)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { pathToFileURL } from 'node:url';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';

export function stilProbe({ stil = null, blau = 2, orange = 2, von = 1, bis = 8, qs = '' }) {
  const S = { spiele: 0, tore: [0, 0], besitz: 0, paesse: 0, erob: 0, vorn: 0, hoehe: 0, druck: 0, n: 0, rueck: [], schnell: 0, torB: 0, bande: 0, schuesse: 0 };
  for (let s = von; s <= bis; s++) {
    const g = new Game(makeParams('penalty=0&' + qs), 9300 + s, { match: true, human: -1, botLevels: [orange, blau], stile: stil ? [null, stil] : null, kickoffTeam: s % 2 });
    let bes = -1, verlust = -1, erobT = -99, passT = -1, stand = 0;
    while (g.rules.phase !== 'end' && !g.rules.golden && g.t < 500) {
      g.step([]);
      if (g.score[1] !== stand) { stand = g.score[1]; S.torB++; if (g.t - erobT < 6) S.schnell++; bes = -1; verlust = -1; }
      if (g.rules.phase !== 'play') { bes = -1; verlust = -1; continue; }
      const o = g.bots.ownerTeam, lp = g.lastPass;
      if (lp && lp.t !== passT) { passT = lp.t; if (g.players[lp.from].team === 1 && lp.to !== lp.from) S.paesse++; }
      if (o >= 0 && o !== bes) {
        if (o === 1) {
          S.besitz++;
          if (bes === 0) { S.erob++; erobT = g.t; if (g.vor(1) * g.ball.p.x > 0) S.vorn++; if (verlust >= 0) S.rueck.push(g.t - verlust); }
        } else if (bes === 1) verlust = g.t;
        bes = o;
      }
      if (o === 0 && g.tick % 12 === 0) {
        const kp = g.rules.keeper[1], f = g.players.filter((p) => p.team === 1 && p.id !== kp), own = g.players[g.bots.owner];
        S.n++; S.hoehe += f.reduce((a, p) => a + g.vor(1) * p.x + g.cage.hx, 0) / f.length;
        S.druck += Math.min(...f.map((p) => Math.hypot(p.x - own.x, p.z - own.z)));
      }
    }
    S.spiele++; S.tore[0] += g.score[0]; S.tore[1] += g.score[1]; S.bande += g.bots.stats.banks; S.schuesse += g.bots.stats.shots;
  }
  const r = (v, k = 2) => +v.toFixed(k); S.rueck.sort((a, b) => a - b);
  return {
    stil: stil || '-', blau, orange, spiele: S.spiele, ende: `${r(S.tore[0] / S.spiele, 1)}:${r(S.tore[1] / S.spiele, 1)}`, diff: r((S.tore[1] - S.tore[0]) / S.spiele),
    paesse: r(S.paesse / Math.max(1, S.besitz)), vorn: r(100 * S.vorn / Math.max(1, S.erob), 0), hoehe: r(S.hoehe / Math.max(1, S.n)), druck: r(S.druck / Math.max(1, S.n)),
    rueck: r(S.rueck[S.rueck.length >> 1] || 0), schnell: r(100 * S.schnell / Math.max(1, S.torB), 0), bande: r(S.bande / S.spiele, 1), schuesse: r(S.schuesse / S.spiele, 1),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [stil = '-', blau = '2', orange = '2', von = '1', bis = '8', qs = ''] = process.argv.slice(2);
  console.log(JSON.stringify(stilProbe({ stil: stil === '-' ? null : stil, blau: +blau, orange: +orange, von: +von, bis: +bis, qs })));
}
