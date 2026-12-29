// Peter 26.12.2026: „Die Mittelauflage klappt für den Gegner nicht gut. Die meiste Zeit laufe ich mit der Schusstaste hin und nehme ihm gleich
// den Ball ab“ – nur der Anstoß von Blau: der Mensch (Orange) läuft vom ersten Takt an zum Ball und drückt Schuss.
// Aufruf: node tests/node/anstoss_probe.mjs "<qs>" [stufe=2] [anzahl=60] [art=lauf|warte]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { fileURLToPath } from 'node:url';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';

export function anstoss(qs = '', stufe = 2, anzahl = 60, art = 'lauf', dauer = 4) {
  const r = { n: 0, ballweg: 0, erster: 0, torO: 0, torB: 0, blau2s: 0, blau4s: 0, tAnstoss: 0, naechster: 9 };
  for (let s = 1; s <= anzahl; s++) {
    const g = new Game(makeParams('penalty=0&' + qs), 5200 + s, { match: true, human: 1, botLevels: [2, stufe], kickoffTeam: 1, sonder: true });
    let t0 = -1, weg = false, erster = -1, b2 = null, tor = -1;
    while (g.t < dauer + 2 && tor < 0) {
      const pl = g.players[g.human], b = g.ball, X = b.p.x + b.v.x * 0.15, Z = b.p.z + b.v.z * 0.15, d = Math.hypot(X - pl.x, Z - pl.z) || 1;
      const los = art === 'lauf' || g.rules.phase === 'play', ins = [];
      ins[g.human] = { ...EMPTY_INPUT, mx: los ? (X - pl.x) / d : 0, mz: los ? (Z - pl.z) / d : 0, passDown: false, shotDown: los && (g.t % 0.5) < 0.35 };
      if (g.rules.phase === 'kickoff') r.naechster = Math.min(r.naechster, Math.hypot(b.p.x - pl.x, b.p.z - pl.z));
      g.step(ins);
      if (t0 < 0 && g.rules.phase === 'play') t0 = g.t;
      const lt = g.lastTouch >= 0 ? g.players[g.lastTouch].team : -1;
      if (erster < 0 && lt >= 0) erster = lt;
      if (t0 >= 0 && g.t - t0 < 2 && lt === 0) weg = true;
      if (t0 >= 0 && b2 === null && g.t - t0 >= 2) b2 = lt;
      for (const e of g.events) if (e.type === 'goal') tor = e.team;
      if (t0 >= 0 && g.t - t0 >= dauer) break;
    }
    r.n++; r.tAnstoss += t0; if (erster === 0) r.erster++; if (weg) r.ballweg++; if (b2 === 1) r.blau2s++;
    if (g.lastTouch >= 0 && g.players[g.lastTouch].team === 1) r.blau4s++; if (tor === 0) r.torO++; if (tor === 1) r.torB++;
  }
  const p = (x) => Math.round(100 * x / r.n);
  return { n: r.n, mensch_zuerst: p(r.erster), ball_weg_2s: p(r.ballweg), blau_nach_2s: p(r.blau2s), blau_nach_4s: p(r.blau4s), tor_orange: p(r.torO), tor_blau: p(r.torB), anstoss_nach_s: +(r.tAnstoss / r.n).toFixed(2), mensch_naechster_m: +r.naechster.toFixed(2) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [qs = '', stufe = '2', n = '60', art = 'lauf'] = process.argv.slice(2);
  console.log(`St ${stufe} ${art} „${qs}“`, JSON.stringify(anstoss(qs, +stufe, +n, art)));
}
