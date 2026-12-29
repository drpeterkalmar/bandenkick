// Peter 22.11.2026: Mittelfeld-Flanke (?mfflanke), Lauf vors Tor (?vorstoss). Aufruf: node tests/node/n17_probe.mjs [Spiele=6]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { einKnopfArt } from '../../src/sim/akro.js';
import { pathToFileURL } from 'node:url';

// Ein-Knopf aus dem Mittelfeld: Mensch 9 m vor der Grundlinie, Blick/Stick aufs Tor, Mitspieler seitlich vorn frei
export function mfArt(qs, mx = 4, mz = 4.5, stick = true) {
  const g = new Game(makeParams(qs), 4, { match: true, human: 0 }); g.rules.phase = 'play';
  const me = g.players[0], hx = g.cage.hx;
  me.place(hx - 9, 0, 0); g.ball.place(hx - 9 + 0.4, g.ball.r, 0); g.lastTouch = 0;
  const m = g.players.find((p) => p.team === 0 && p.id !== 0 && p.id !== g.rules.keeper[0]); m.place(hx - mx, mz, 0);
  let k = 0; for (const o of g.players) if (o.team === 1 && o.id !== g.rules.keeper[1]) o.place(hx - 6, -3 + 2 * k++, Math.PI);
  g.players[g.rules.keeper[1]].place(hx - 0.6, 0, Math.PI);
  return einKnopfArt(g, me, stick ? [1, 0] : null);
}

// Selbstspiel: Anteil der Ballbesitz-Zeit, in der ein Mitspieler des Ballführers ≤ 7 m vor dem gegnerischen Tor (außerhalb Torraum) steht
export function vor(qs = '', games = 6, seed0 = 900) {
  let tBes = 0, tVor = 0, tore = 0, stuck = 0, pass = 0, shot = 0;
  for (let s = 0; s < games; s++) {
    const st = playGame(seed0 + s, { qs, onStep: (g) => {
      const B = g.bots; if (!B || g.rules.phase !== 'play' || B.ownerTeam == null || B.ownerTeam < 0 || B.owner == null || B.owner < 0) return;
      const team = B.ownerTeam, gx = team === 0 ? g.cage.hx : -g.cage.hx, kp = g.rules.keeper[team];
      if (B.owner === kp) return;
      tBes++;
      if (g.players.some((p) => p.team === team && p.id !== B.owner && p.id !== kp && Math.abs(gx - p.x) <= 7 && Math.abs(p.z) <= 4.5)) tVor++;
    } });
    tore += st.goals[0] + st.goals[1]; stuck += st.stuck.length; pass += st.kicks.pass || 0; shot += st.kicks.shot || 0;
  }
  return { games, anteil: tVor / Math.max(1, tBes), tore: tore / games, stuck, pass: pass / games, shot: shot / games };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log('Ein-Knopf Mittelfeld (Stick aufs Tor):', 'neu', mfArt(''), '| alt', mfArt('mfflanke=0'));
  console.log('Ein-Knopf Mittelfeld (ohne Stick):', 'neu', mfArt('', 4, 4.5, false), '| alt', mfArt('mfflanke=0', 4, 4.5, false));
  const G = +(process.argv[2] || 6);
  if (G === 0) process.exit(0);
  for (const q of ['vorstoss=0&mfflanke=0', '']) { const r = vor(q, G); console.log(`${q || 'neu'} | Mitspieler vor dem Tor ${(100 * r.anteil).toFixed(1)} % der Ballbesitzzeit · Tore ${r.tore.toFixed(1)}/Spiel · Pässe ${r.pass.toFixed(0)} · Schüsse ${r.shot.toFixed(0)} · Hänger ${r.stuck}`); }
}
