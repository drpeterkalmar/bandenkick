// Peter 11.12.2026 abends: „Neben dem Tor gibt es noch immer ausschließlich Torschüsse“ (Kick-Knopf, kurz vor der Torauslinie neben dem
// Tor). Echte Spielsituationen aus dem Bot-Selbstspiel: hat ein Feldspieler den Ball neben dem gegnerischen Tor am Fuß (≤ 6 m vor der
// Grundlinie, seitlich außerhalb des Torraums |z| > torraum + mitteExtra), übernimmt kurz „der Mensch“ diesen Spieler und drückt den
// Kick-Knopf (wie die Eingabe: einKnopfArt → pending, kickimmer). Gezählt wird, was wirklich gespielt wird (Kick-Ereignis: Schuss/Pass).
// Aufruf: node tests/node/nebentor_probe.mjs [Spiele=2] ["qs"]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { einKnopfArt } from '../../src/sim/akro.js';
import { attackGoalX } from '../../src/sim/shot.js';
import { pathToFileURL } from 'node:url';

export function nebenTor(qs = '', games = 2, seed0 = 970) {
  const r = { druecke: 0, schuss: 0, pass: 0, passHoch: 0, keinKick: 0, knopfArt: { shot: 0, pass: 0 } };
  for (let s = 0; s < games; s++) {
    let next = 0, lauf = null;
    playGame(seed0 + s, { qs, onStep: (g, ev) => {
      if (lauf) {
        const k = ev.find((e) => e.type === 'kick' && e.player === lauf.id);
        if (k || g.t - lauf.t > 1.2 || g.rules.phase !== 'play') {
          if (!k) r.keinKick++; else if (k.kind === 'shot') r.schuss++; else { r.pass++; if (g.ball.v.y > 2) r.passHoch++; }
          g.players[lauf.id].pending = null; g.human = lauf.h; lauf = null; next = g.t + 0.6;
        }
        return;
      }
      if (g.t < next || g.rules.phase !== 'play' || g.ball.held >= 0) return;
      const id = g.lastTouch; if (id < 0) return;
      const pl = g.players[id]; if (pl.id === g.rules.keeper[pl.team]) return;
      const b = g.ball, gx = attackGoalX(g, pl);
      if (Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 1 || b.p.y > 0.4) return;
      if (Math.abs(gx - b.p.x) > 6 || Math.abs(b.p.z) <= g.P.torraum + (g.P.mitteExtra || 0)) return;
      const h = g.human; g.human = pl.id;
      const art = einKnopfArt(g, pl, null);
      r.druecke++; r.knopfArt[art]++;
      pl.pending = { kind: art, mode: 'auto', power: null, stick: null, dir: [Math.cos(pl.face), Math.sin(pl.face)], cx: 0, cy: 0, age: 0, t: g.t, locked: false, tap: true, btn: 'shot', immer: !!g.P.kickimmer };
      lauf = { id: pl.id, h, t: g.t };
    } });
  }
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify({ qs: process.argv[3] || 'Standard', ...nebenTor(process.argv[3] || '', +(process.argv[2] || 2)) }));
