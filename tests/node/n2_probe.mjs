// Spielspaß n2: Selbstspiel-Messung der Sonderregeln (Stern, Regel-Karten, Aufholen).
//   „schwach“: ganz Orange spielt Bot-Stufe 1 (Ersatz für den einfachen Test-Spieler aus G2), Blau Stufe 2, Mensch = Orange 1
//   „untätig“: Mensch (Orange 1) steht still, Mitspieler Stufe 2, Blau Stufe 2
// je Variante N Spiele à 150 s Spielzeit (eine lange Halbzeit, damit die Halbzeitpause nicht zählt – Karten wie im 2-min-Spiel
// zeitlich verteilt). Ausgabe: mittlere Tordifferenz Blau−Orange, Anteil Spiele mit ≤ 2 Toren Unterschied, Sterne, Karten.
// Aufruf: node tests/node/n2_probe.mjs [N=12] [query-zusatz]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';

const N = +(process.argv[2] || 12), extra = process.argv[3] || '';
const IDLE = { ...EMPTY_INPUT };
function spiel(seed, art, qs) {
  const P = makeParams('dauer=2' + (qs ? '&' + qs : '') + (extra ? '&' + extra : ''));
  const g = new Game(P, seed, { match: true, human: 1, botLevels: art === 'schwach' ? [1, 2] : [P.botLevel, P.botLevel], sonder: true });
  const tor = [0, 0]; let doppel = 0; const ev = { stern: 0, sterngeholt: 0, regel: 0 }; const sternT = [], kartenT = [];
  let regelErst = null;
  while (g.rules.clock < 150 && g.rules.phase !== 'end') {
    const inp = []; if (art === 'untaetig') inp[g.human] = IDLE; else if (art === 'einfach') inp[g.human] = einfach(g);
    g.step(inp);
    for (const e of g.events) {
      if (e.type === 'goal') { tor[e.team] += e.pts || 1; if ((e.pts || 1) > 1) doppel++; }
      if (e.type in ev) ev[e.type]++;
      if (e.type === 'stern') sternT.push(Math.round(g.rules.clock));
      if (e.type === 'regel') kartenT.push(Math.round(g.rules.clock));
      if ((e.type === 'stern' || e.type === 'regel') && regelErst == null) regelErst = g.rules.clock;
    }
    if (g.t > 400) break;
  }
  return { tor, diff: tor[1] - tor[0], doppel, ev, sternT, kartenT, regelErst, faults: g.faults };
}
// einfacher Test-Spieler wie G2 der Spielspaß-Prüfung: zum Ball laufen, am Ball Stick aufs Tor und alle 0,5 s Kick drücken
function einfach(g) {
  const me = g.players[g.human], b = g.ball, gx = g.cage.hx;
  const dx = b.p.x - me.x, dz = b.p.z - me.z, d = Math.hypot(dx, dz) || 1;
  if (d > 0.9) return { ...EMPTY_INPUT, mx: dx / d, mz: dz / d, passDown: false, shotDown: false };
  const tx = gx - me.x, tz = -me.z, t = Math.hypot(tx, tz) || 1;
  return { ...EMPTY_INPUT, mx: tx / t, mz: tz / t, passDown: false, shotDown: (g.tick % 60) < 6 };
}
const mittel = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const art of (process.env.ARTEN || 'einfach,untaetig').split(',')) {
  for (const [name, qs] of [['alt (alles aus)', 'stern=0&regelkarten=0&aufholen=0'], ['neu', '']]) {
    const R = []; for (let s = 1; s <= N; s++) R.push(spiel(s, art, qs));
    const d = R.map((r) => r.diff);
    console.log(`${art.padEnd(9)} ${name.padEnd(16)} Blau−Orange Ø ${mittel(d).toFixed(2)}  max ${Math.max(...d)}  ≤2: ${R.filter((r) => r.diff <= 2).length}/${N}` +
      `  Orange gewinnt ${R.filter((r) => r.diff < 0).length}/${N}  Tore O/B Ø ${mittel(R.map((r) => r.tor[0])).toFixed(1)}/${mittel(R.map((r) => r.tor[1])).toFixed(1)}` +
      `  Doppeltore Ø ${mittel(R.map((r) => r.doppel)).toFixed(2)}  Sterne ${mittel(R.map((r) => r.ev.stern)).toFixed(1)} geholt ${mittel(R.map((r) => r.ev.sterngeholt)).toFixed(1)}` +
      `  Karten ${mittel(R.map((r) => r.ev.regel)).toFixed(1)}  faults ${R.reduce((x, r) => x + r.faults, 0)}`);
    if (name === 'neu') console.log('   Sterne bei s:', R[0].sternT.join(','), ' Karten bei s:', R[0].kartenT.join(','), ' erstes Neues bei', R[0].regelErst?.toFixed(1), 's');
  }
}
