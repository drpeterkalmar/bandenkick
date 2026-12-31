// Tormann bleibt zwischen Ball und Tor (Peter 31.12.2026: „Torwart soll nicht seitlich neben seinem Tor rauslaufen sondern in der Linie zwischen
// Ball und Tor bleiben“). Prüft, wohin ihn die Bot-Logik schickt; der alte Stand (?torwartLinie=0) muss dabei durchfallen.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Bots } from '../../src/sim/bots.js';
let bad = 0, n = 0; const ok = (t, b, info = '') => { n++; if (!b) bad++; console.log(`${b ? '✅' : '❌'} ${t}${info ? ' – ' + info : ''}`); };

let wer = null, inRaus = false, auf = null; const K0 = Bots.prototype.keeper, R0 = Bots.prototype.rausLauf, M0 = Bots.prototype.moveTo;
Bots.prototype.keeper = function (pl, ...a) { wer = pl.id; try { return K0.call(this, pl, ...a); } finally { wer = null; } };
Bots.prototype.rausLauf = function (...a) { inRaus = true; try { return R0.apply(this, a); } finally { inRaus = false; } };
Bots.prototype.moveTo = function (inp, pl, x, z, eil, tol, ...r) { if (auf && wer === pl.id && this.g.rules.phase === 'play') auf(this, pl, x, z, inRaus ? 'raus' : tol === 0.6 ? 'stellung' : tol === 0.4 && eil ? 'holen' : 'sonst'); return M0.call(this, inp, pl, x, z, eil, tol, ...r); };

function spiele(qs, anzahl) {
  const e = { raus: 0, rausNeben: 0, rausLinie: 0, holen: 0, holenNeben: 0, stellungNeben: 0, tor: 0, gefahr: 0 };
  for (let s = 0; s < anzahl; s++) {
    const g = new Game(makeParams('perTeam=4&penalty=0&dauer=1&' + qs), 'linie' + s, { match: true, human: -1, botLevel: 2, sonder: true }), R = g.rules, gw = g.cage.gw;
    auf = (bots, pl, x, z, art) => {
      const gx = R.goalX(pl.team), b = g.ball.p, neben = Math.abs(z) > gw + 0.31;
      if (art === 'raus') { e.raus++; if (neben) e.rausNeben++; const l = Math.hypot(b.x - gx, b.z) || 1; if (Math.abs((x - gx) * b.z - z * (b.x - gx)) / l > 1.0) e.rausLinie++; } // m quer zur Linie Tormitte → Ball (Rest: Stellungsfehler der Stufe)
      if (art === 'holen') { e.holen++; if (neben && bots.ownerTeam === 1 - pl.team && Math.hypot(b.x - pl.x, b.z - pl.z) >= g.P.catchReach) e.holenNeben++; }
      if (art === 'stellung' && neben) e.stellungNeben++;
    };
    while (R.phase !== 'end' && g.t < 320) { g.step([]); if (R.phase !== 'play' || g.ball.held >= 0) continue;
      for (const t of [0, 1]) { const k = g.players[R.keeper[t]]; if (!k || g.bots.ownerTeam === t || Math.hypot(g.ball.p.x - R.goalX(t), g.ball.p.z) > 12) continue; e.gefahr++; if (Math.abs(k.z) > gw + 0.4) e.tor++; } }
    auf = null;
  }
  return e;
}
const neu = spiele('', 6), alt = spiele('torwartLinie=0', 6), p = (e) => (100 * e.tor / e.gefahr).toFixed(1) + ' %';
ok('Herauslaufen nie neben das Tor', neu.raus > 50 && !neu.rausNeben, `${neu.rausNeben} von ${neu.raus} Takten, vorher ${alt.rausNeben} von ${alt.raus}`);
ok('Herauslaufen auf der Linie Tormitte → Ball', !neu.rausLinie, `vorher ${alt.rausLinie} Takte daneben`);
ok('Führt der Gegner den Ball neben dem Tor, geht er nicht hin', !neu.holenNeben, `vorher ${alt.holenNeben} Takte`);
ok('Stellungsspiel immer vor dem Tor', !neu.stellungNeben);
ok('Steht viel seltener neben dem Tor als vorher', neu.tor / neu.gefahr < 0.7 * alt.tor / alt.gefahr, `${p(neu)} statt ${p(alt)} der Zeit`);
ok('Gegenprobe: der alte Stand fällt durch', alt.rausNeben + alt.holenNeben > 0);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
