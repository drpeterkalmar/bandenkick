// Tormann im 1 gegen 1 (Peter 01.01.2027: „Tw wirft sich 1:1 zu früh hin und stürmt oft aus seinem Torraum und bleibt dann meist nutzlos vor dem
// Stürmer stehen“). Misst 1) ganze Spiele: Hechtsprünge ohne Schuss (der Gegner führt den Ball noch), Zeit außerhalb des Torraums, Zeit nutzlos
// draußen (Gegner mit Ball ≤ 4 m, er steht), 2) Alleingang: der Stürmer läuft gerade aufs Tor und schießt aus d m bzw. läuft durch.
// Aufruf: node tests/node/tormann11_probe.mjs [Spiele=20] [Query] [Stufe=2] [Alleingänge=40]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
import { oneOnOne } from './n7_probe.mjs';
import { pathToFileURL } from 'node:url';

// Führt ein Gegner von `team` den Ball (kein Schuss, kein Pass unterwegs)?
export function gefuehrt(g, team) {
  const c = g.lastTouch >= 0 ? g.players[g.lastTouch] : null;
  return !!c && c.team !== team && g.ball.held < 0 && g.ball.p.y < 0.7 && (c.selfKick || c.kickT > g.t - g.lastTouchT + 0.02);
}

export function spiele(n, qs = '', stufe = 2, seed = 'tw') {
  const e = { n, hecht: 0, hechtFrueh: 0, draussen: 0, nutzlos: 0, tore: 0, paraden: 0, gefangen: 0, schuesse: 0, paesse: 0 };
  for (let s = 0; s < n; s++) {
    const g = new Game(makeParams('perTeam=4&penalty=0&' + qs), seed + s, { match: true, human: -1, botLevel: stufe, sonder: true }), R = g.rules;
    while (R.phase !== 'end' && g.t < R.halfLen * 2 + 200) {
      const vor = [gefuehrt(g, 0), gefuehrt(g, 1)];
      for (const v of g.step([])) {
        if (v.type === 'goal') e.tore++; else if (v.type === 'parry') e.paraden++; else if (v.type === 'catch') e.gefangen++;
        else if (v.type === 'kick') { if (v.kind === 'shot') e.schuesse++; else e.paesse++; }
        else if (v.type === 'dive') { e.hecht++; if (vor[g.players[v.player].team]) e.hechtFrueh++; }
      }
      if (R.phase !== 'play' || g.ball.held >= 0) continue;
      for (const t of [0, 1]) {
        const k = g.players[R.keeper[t]]; if (!k || g.bots.ownerTeam !== 1 - t || R.inBox(t, k.x, k.z, 0.15)) continue;
        e.draussen += DT; const c = g.players[g.bots.owner];
        if (Math.hypot(c.x - k.x, c.z - k.z) < 4 && k.speed < 1.5) e.nutzlos += DT;
      }
    }
  }
  return e;
}

// Alleingang mit festem Stürmer: läuft geradeaus (leicht zur Mitte), schießt bei Torabstand d (0 = gar nicht, läuft bis ins Tor)
export function alleingang(n, qs, stufe, d, mensch = false) {
  const o = { n, tore: 0, gefangen: 0, parade: 0, hechtFrueh: 0, hecht: 0, draussen: 0, zeit: 0 };
  for (let s = 1; s <= n; s++) {
    const g = new Game(makeParams(qs), 300 + s, { match: true, human: -1, perTeam: [2, 2], botLevels: [stufe, stufe], kickoffTeam: 0 }), rng = new Rng(70 + s), hx = g.cage.hx;
    const [a, own, k, df] = g.players, b = g.ball, x0 = hx - rng.range(9, 11), z0 = rng.range(-3, 3), zz = rng.range(-1, 1);
    a.place(x0, z0, 0); b.place(x0 + 0.45, b.r, z0); own.place(-hx + 1.2, 0, 0); k.place(hx - 1.1, 0, Math.PI); df.place(-9, -z0, 0);
    g.rules.phase = 'play'; g.rules.updateKeepers(0, true); g.lastTouch = 0; g.lastTouchT = 0; a.lastTouchT = 0;
    const I0 = g.bots.input.bind(g.bots); let los = false, aus = null;
    g.bots.input = (i, ...r) => {
      if (i === df.id) return EMPTY_INPUT;
      if (i === k.id && mensch) { I0(i, ...r); return g.bots.humanKeeper(i, EMPTY_INPUT); }
      if (i !== 0) return I0(i, ...r);
      I0(i, ...r); const tx = hx - a.x, tz = zz - a.z, l = Math.hypot(tx, tz) || 1;
      if (!los) a.pending = null;
      if (!los && d > 0 && hx - b.p.x < d) { los = true; a.kickAt({ kind: 'shot', auto: true, mode: 'std', power: 0.75, skill: 0.8 }); }
      return { ...EMPTY_INPUT, mx: tx / l, mz: tz / l, sprint: false };
    };
    for (let i = 0; i < 5 / DT && !aus; i++) {
      const vor = gefuehrt(g, 1);
      for (const e of g.step([])) {
        if (e.type === 'goal') aus = e.team === 0 ? 'tore' : 'eigen';
        else if (e.player === k.id && e.type === 'catch') aus = 'gefangen';
        else if (e.player === k.id && e.type === 'parry') o.parade++;
        else if (e.type === 'dive' && e.player === k.id) { o.hecht++; if (vor) o.hechtFrueh++; }
      }
      o.zeit += DT; if (!g.rules.inBox(1, k.x, k.z, 0.15)) o.draussen += DT;
      if (g.rules.phase !== 'play') break;
    }
    if (aus === 'tore') o.tore++; else if (aus === 'gefangen') o.gefangen++;
  }
  return o;
}
const f = (x, n = 1) => x.toFixed(n);
export const zeileSpiel = (e) => `Hechtsprünge ${f(e.hecht / e.n)}/Spiel, davon ohne Schuss ${f(e.hechtFrueh / e.n)} (${f(100 * e.hechtFrueh / Math.max(1, e.hecht), 0)} %) · draußen ${f(e.draussen / e.n)} s, nutzlos ${f(e.nutzlos / e.n)} s · Tore ${f(e.tore / e.n)}, Schüsse ${f(e.schuesse / e.n)}, Pässe ${f(e.paesse / e.n)}, Paraden ${f(e.paraden / e.n)}, gefangen ${f(e.gefangen / e.n)}`;
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = +(process.argv[2] ?? 20), qs = process.argv[3] || '', st = +(process.argv[4] || 2), m = +(process.argv[5] ?? 40);
  console.log(`== „${qs || 'Standard'}“ Stufe ${st}`);
  if (n) console.log(zeileSpiel(spiele(n, qs, st)));
  if (m) {
    for (const mensch of [false, true]) for (const d of [0, 3, 4.5, 6]) { const o = alleingang(m, qs, st, d, mensch); console.log(`  ${mensch ? 'Auto-Torwart' : 'Bot-Torwart '} ${d ? 'Schuss aus ' + d + ' m' : 'läuft durch   '}: Tore ${f(100 * o.tore / m, 0)} %, gefangen ${f(100 * o.gefangen / m, 0)} %, Paraden ${o.parade}, Hechtsprünge ${o.hecht} (ohne Schuss ${o.hechtFrueh}), draußen ${f(100 * o.draussen / o.zeit, 0)} % der Zeit`); }
    const o = oneOnOne(qs, m * 3, st); console.log(`  Bot-Stürmer 1:1: vereitelt ${f(o.savedShare, 0)} %, Schüsse ${o.shots}, gefangen ${o.catch}, Paraden ${o.parry}, Blocks ${o.block}`);
  }
}
