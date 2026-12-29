// Peter 02.12. (mitteschuss): „wenn ein spieler mittig vor dem tor steht soll er nicht seitlich abgeben sondern aufs tor schießen“.
//  knopf():      Ein-Knopf – Spieler vor dem Tor, schaut zur Seite, freier Mitspieler daneben → 'shot' | 'pass' (einKnopfArt)
//  wahl():       Schuss-Tipp mit dem Rücken/seitlich zum Tor (schussWahl) → 'lupfer' (Pass zum Mitspieler) | 'drehen' | …
//  botSpiele():  Bot-Spiele; zählt je Abspiel/Schuss, wo der Ball lag, als der Bot sich entschied (Player.kickAt) und beim Tritt – Abspiele
//                zum Mitspieler aus der Mittelzone (Ball bei Entscheidung UND Tritt in der Zone), Schüsse aus der Mittelzone, Tore, Hänger
// Aufruf: node tests/node/mitteschuss_probe.mjs [Spiele je Variante = 6]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { fileURLToPath } from 'node:url';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Player } from '../../src/sim/player.js';
import { einKnopfArt, mitteZone } from '../../src/sim/akro.js';
import { schussWahl } from '../../src/sim/spektakel.js';
import { playGame } from './selfplay.mjs';

// Szene: Orange (Mannschaft 0) greift an, Spieler 1 mit Ball vorTor m vor der Grundlinie auf Höhe z, Blick zur Seite (−z),
// Mitspieler 2 frei seitlich davor, Gegner weit weg, Tormann Blau im Tor
export function szene(qs, vorTor, z) {
  const g = new Game(makeParams(qs), 5, { match: true, human: 1, bots: false });
  g.rules.phase = 'play';
  const gx = g.vor(0) * g.cage.hx, v = g.vor(0), pl = g.players[1];
  g.players.forEach((p, i) => { if (p.team === 1) p.place(gx - v * (14 + i), 6.5 * (i % 2 ? 1 : -1), Math.PI); });
  g.players[g.rules.keeper[1]].place(gx - v * 1.2, 0, Math.PI);
  g.players[0].place(-gx + v * 1.3, 0, 0);
  pl.place(gx - v * vorTor, z, -Math.PI / 2);
  g.players[2].place(gx - v * 4, z - 4.5, 0);
  g.ball.place(pl.x, g.ball.r, pl.z - 0.4); g.ball.held = -1; g.ball.v.set(0, 0, 0);
  g.rules.updateKeepers(0, true);
  return { g, pl };
}
export const knopf = (qs, vorTor, z, stick = [0, -1]) => { const { g, pl } = szene(qs, vorTor, z); return einKnopfArt(g, pl, stick); };
export const wahl = (qs, vorTor, z) => { const { g, pl } = szene(qs, vorTor, z); const w = schussWahl(g, pl); return w ? w.art : 'kegel'; };

export function botSpiele(qs, N, dauer = 1.5) {
  const orig = Player.prototype.kickAt; let G = null;
  Player.prototype.kickAt = function (o) { this._plan = G ? { x: G.ball.p.x, z: G.ball.p.z, t: G.t } : null; return orig.call(this, o); };
  const s = { spiele: N, mittePass: 0, mitteSchuss: 0, tore: 0, schuesse: 0, paesse: 0, haenger: 0, numerik: 0 };
  try {
    for (let i = 1; i <= N; i++) {
      const st = playGame('ms' + i, { qs: `dauer=${dauer}&` + qs, onStep: (g, ev) => { G = g; for (const e of ev) {
        if (e.type !== 'kick' || !(e.player >= 0)) continue;
        const p = g.players[e.player], q = p._plan; p._plan = null;
        if (e.kind === 'shot') s.schuesse++; else if (e.kind === 'pass' && e.to !== e.player) s.paesse++;
        // (älter als 1 s: verworfener Plan, der Tritt kam anders zustande. Nacharbeit 10.12.: gezählt wird nur, wenn der Ball auch beim Tritt
        // noch in der Zone liegt – rollte er nach der Schussentscheidung aus der Zone, entscheidet der Bot dort neu, z. B. Lupfer zum
        // Mitspieler; den Fall gab es auch ohne Teil K, mit ?vorwaerts=0 in den Spielen 7–30 zweimal)
        const gx = g.vor(p.team) * g.cage.hx;
        if (!q || g.t - q.t > 1 || !mitteZone(g.P, gx, q.x, q.z) || !mitteZone(g.P, gx, e.x, e.z)) continue;
        if (Math.abs(e.x) > Math.abs(gx)) continue; // (26.12.: Ball schon hinter der Torlinie, Spiel 7, t 9 s – kein Torschuss mehr möglich)
        // (11.12.: in der Schusssperre nach dem Abstoß ist der Pass gewollt – gemessen Spiel 4, t 51,5 s)
        if (g.rules.schussSperre && g.rules.schussSperre(p)) continue;
        if (e.kind === 'pass' && e.to >= 0 && e.to !== e.player) s.mittePass++; else if (e.kind === 'shot') s.mitteSchuss++;
      } } });
      s.tore += st.goals[0] + st.goals[1]; s.haenger += st.stuck.length; s.numerik += st.faults;
    }
  } finally { Player.prototype.kickAt = orig; }
  return s;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const N = +(process.argv[2] || 6);
  console.log('Ein-Knopf 6 m mittig, Stick zur Seite:', knopf('', 6, 1), '(alt:', knopf('mitteschuss=0', 6, 1) + ')');
  console.log('Schuss-Tipp seitlich zum Tor:', wahl('', 6, 1), '(alt:', wahl('mitteschuss=0', 6, 1) + ')');
  for (const qs of ['spieler=4&mitteschuss=0', 'spieler=4']) { const s = botSpiele(qs, N); console.log(qs.padEnd(26), JSON.stringify({ ...s, mittePassJeSpiel: +(s.mittePass / N).toFixed(2), mitteSchussJeSpiel: +(s.mitteSchuss / N).toFixed(2), toreJeSpiel: +(s.tore / N).toFixed(2) })); }
}
