// Messung für xG (Peter 31.12.2026: „xG wären noch interessant“): nur Bots, je Schuss Ort, Tormann, Gegner im Weg und ob daraus ein Tor wurde.
// Ein Schuss endet wie in spielzahlen.js: Parade, neuer Ballkontakt per Kick, Tor, Unterbrechung. Aufruf: node xg_probe.mjs <von> <bis>   → JSON je Schuss
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { stadionBasis, stadionSetzen } from '../../src/stadien.js';
import { stufeAus } from '../../src/sim/werte.js';
const [von, bis] = process.argv.slice(2).map(Number), rund = (x) => Math.round(x * 100) / 100;
for (let i = von; i < bis; i++) {
  const wert = [25, 45, 65, 85][i % 4], w = { tempo: wert, schuss: wert, pass: wert, zwei: wert, tor: wert }, st = stufeAus(wert), gegner = 1 + (i >> 2) % 3;
  const P = makeParams('penalty=0'); stadionSetzen(P, stadionBasis(P), 'park');
  const g = new Game(P, 'xg' + i, { match: true, human: -1, botLevel: gegner, sonder: true, werte: [w, w, w, w], botLevels: [st, gegner], torLevels: [st, gegner] });
  let offen = null, ab = null, tore = 0; const l = [], zu = () => { if (offen) l.push(offen); offen = null; };
  while (g.rules.phase !== 'end' && g.t < 900) {
    const aus = g.rules.phase === 'goal' || g.rules.phase === 'halftime'; g.step([]); const R = g.rules; if (aus) { zu(); ab = null; continue; } // nach dem Tor ins Netz nachgeschossen zählt nicht
    if (R.pen || R.phase === 'penalty') { zu(); continue; }
    for (const e of g.events) {
      if ((e.type === 'kick' && e.kind === 'shot') || (e.type === 'air' && !e.pass)) {
        if (offen && offen.p === e.player && g.t - offen.t < 0.05) { offen.luft ||= e.type === 'air' ? 1 : 0; continue; } // Luftschuss meldet kick und air
        zu(); ab = null; const me = g.players[e.player], gx = R.goalX(1 - me.team), dx = gx - e.x, D = Math.abs(dx), tw = g.players[R.keeper[1 - me.team]];
        const weg = g.players.filter((p) => { if (p.team === me.team || p === tw) return false; const u = (p.x - e.x) / dx; return u > 0 && u < 1 && Math.abs(p.z - (e.z + (0 - e.z) * u)) < 0.6 + 1.5 * u; }).length;
        const nah = Math.min(9, ...g.players.filter((p) => p.team !== me.team).map((p) => Math.hypot(p.x - e.x, p.z - e.z)));
        const LL = dx * dx + e.z * e.z, u = tw ? ((tw.x - e.x) * dx - (tw.z - e.z) * e.z) / LL : -1, frei = tw ? Math.abs((tw.x - e.x) * -e.z - (tw.z - e.z) * dx) / Math.sqrt(LL) : 9; // Tormann entlang/quer zur Linie Ball–Tormitte
        offen = { i, p: e.player, team: me.team, wert: me.team ? 0 : wert, gegner, t: g.t, d: rund(Math.hypot(dx, e.z)), w: rund(Math.abs(Math.atan2(1.5 - e.z, D) - Math.atan2(-1.5 - e.z, D)) * 180 / Math.PI), y: rund(e.y), v: rund(e.speed), luft: e.type === 'air' ? 1 : 0, weg, nah: rund(nah), tu: rund(u), tf: rund(frei), tor: 0 };
      } else if (e.type === 'kick' || (e.type === 'air' && e.pass) || e.type === 'catch' || e.type === 'parry' || e.type === 'restart' || e.type === 'halftime') {
        if (offen && (e.type === 'catch' || e.type === 'parry')) { if (g.players[e.player].team === offen.team) continue; offen.halt = 1; ab = offen; } else ab = null; zu();
      } else if (e.type === 'goal' && !e.challenge) { tore++; const s = offen || ab; if (s && !e.own && e.scorer === s.p) s.tor = 1; zu(); ab = null; }
    }
  }
  zu(); console.log(JSON.stringify({ i, tore, l }));
}
