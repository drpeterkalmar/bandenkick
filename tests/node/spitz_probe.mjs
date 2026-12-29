// Peter 12.12.2026: „Bandenkick flankt noch immer nicht neben dem Tor sondern schießt noch immer direkt aus spitzem Winkel. Vielleicht kannst
// du den Winkel zum Tor als Grund zum Flanken verwenden.“ Echte Spielsituationen aus dem Bot-Selbstspiel: hat ein Feldspieler den Ball im
// spitzen Winkel am Fuß (≤ 6 m vor der Grundlinie, seitlich außerhalb der Toröffnung |z| ≥ halbe Torbreite + 0,3 m, Winkel zur Torachse
// ≥ 50°), übernimmt kurz „der Mensch“ diesen Spieler und drückt den Kick-Knopf (wie nebentor_probe). Gezählt wird, was wirklich gespielt
// wird. Getrennt: innerhalb der Torraum-Breite (|z| ≤ torraum, bisher „Mitte = immer Schuss“) und außerhalb.
// Aufruf: node tests/node/spitz_probe.mjs [Spiele=2] ["qs"]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { einKnopfArt } from '../../src/sim/akro.js';
import { attackGoalX } from '../../src/sim/shot.js';
import { pathToFileURL } from 'node:url';

const leer = () => ({ druecke: 0, schuss: 0, pass: 0, passHoch: 0, keinKick: 0, an: 0, ab: 0, offen: 0 });
export function spitz(qs = '', games = 2, seed0 = 970, winkel = 50) {
  const r = { innen: leer(), aussen: leer() };
  for (let s = 0; s < games; s++) {
    let next = 0, lauf = null, folge = null;
    playGame(seed0 + s, { qs, onStep: (g, ev) => {
      if (folge) { // nach der Flanke: wer berührt den Ball als Nächstes (≤ 3 s)?
        const id = g.lastTouch;
        if (id >= 0 && id !== folge.id) { if (g.players[id].team === folge.team) folge.r.an++; else folge.r.ab++; folge = null; }
        else if (g.t - folge.t > 3 || g.rules.phase !== 'play') { folge.r.offen++; folge = null; }
      }
      if (lauf) {
        const k = ev.find((e) => e.type === 'kick' && e.player === lauf.id);
        if (k || g.t - lauf.t > 1.2 || g.rules.phase !== 'play') {
          if (!k) lauf.r.keinKick++; else if (k.kind === 'shot') lauf.r.schuss++; else { lauf.r.pass++; if (g.ball.v.y > 2) lauf.r.passHoch++; folge = { id: lauf.id, team: g.players[lauf.id].team, t: g.t, r: lauf.r }; }
          g.players[lauf.id].pending = null; g.human = lauf.h; lauf = null; next = g.t + 0.6;
        }
        return;
      }
      if (folge) return;
      if (g.t < next || g.rules.phase !== 'play' || g.ball.held >= 0) return;
      const id = g.lastTouch; if (id < 0) return;
      const pl = g.players[id]; if (pl.id === g.rules.keeper[pl.team]) return;
      const b = g.ball, gx = attackGoalX(g, pl), dx = Math.abs(gx - b.p.x), az = Math.abs(b.p.z);
      if (Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 1 || b.p.y > 0.4) return;
      if (dx > 6 || az < g.P.goalW / 2 + 0.3 || Math.atan2(az, Math.max(0.05, dx)) * 180 / Math.PI < winkel) return;
      const h = g.human; g.human = pl.id;
      const art = einKnopfArt(g, pl, null);
      const rr = az <= g.P.torraum ? r.innen : r.aussen;
      rr.druecke++;
      pl.pending = { kind: art, mode: 'auto', power: null, stick: null, dir: [Math.cos(pl.face), Math.sin(pl.face)], cx: 0, cy: 0, age: 0, t: g.t, locked: false, tap: true, btn: 'shot', immer: !!g.P.kickimmer };
      lauf = { id: pl.id, h, t: g.t, r: rr };
    } });
  }
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify({ qs: process.argv[3] || 'Standard', ...spitz(process.argv[3] || '', +(process.argv[2] || 2)) }));
