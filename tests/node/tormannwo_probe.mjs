// Sonde: wie weit vor dem Tor ist die Tormann-Figur, wenn der Gegner den Ball hat, und warum? (Mensch-Ersatz wie kluft_probe)
import './testplatz.mjs';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
import { stufeAus } from '../../src/sim/werte.js';
const [n = '8', qs = '', karriere = '1', wg = '60'] = process.argv.slice(2), DT = 1 / 120;
const w = { tempo: 50, schuss: 50, pass: 50, zwei: 50, tor: 50 }, e = stufeAus(50), g0 = stufeAus(+wg);
const H = {}; let wechsel = [0, 0], zeit = [0, 0];
const zweig = new Map(); let gB = null;
for (let s = 0; s < +n; s++) {
  const opt = karriere === '1' ? { botLevel: g0, botLevels: [e, g0], torLevels: [e, g0], werte: [w, w, w, w], stile: ['ausgewogen', 'ausgewogen'] } : { botLevel: 2, perTeam: 4 };
  const g = new Game(makeParams('penalty=0&' + qs), 'wo' + s, { match: true, human: 1, sonder: true, ...opt }), Z = new Rng('ah' + s), R = g.rules; gB = g;
  const M0 = g.bots.moveTo.bind(g.bots), R0 = g.bots.rausLauf.bind(g.bots); let raus = false;
  g.bots.rausLauf = (...a) => { raus = true; try { return R0(...a); } finally { raus = false; } };
  g.bots.moveTo = (inp, pl, x, z, eil, tol, ...r) => { zweig.set(pl.id, [g.t, raus ? 'raus' : tol === 0.6 ? 'stellung' : tol === 0.3 ? 'schuss' : tol === 0.4 ? 'holen' : 'feld']); return M0(inp, pl, x, z, eil, tol, ...r); };
  let zeig = 0, a = 0, druck = -9, ab = 0;
  while (R.phase !== 'end' && !R.golden && g.t < 400) {
    const pl = g.players[g.human], b = g.ball, gx = g.vor(pl.team) * g.cage.hx, habe = g.lastTouch === pl.id && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.2;
    if (g.t >= zeig) { zeig = g.t + 0.2; const tor = Math.atan2(-pl.z * 0.6, gx - pl.x), ball = Math.atan2(b.p.z + b.v.z * 0.25 - pl.z, b.p.x + b.v.x * 0.25 - pl.x); a = (g.lastTouch === pl.id ? tor : ball) + (Z.next() * 2 - 1) * 0.3; }
    if (!habe) ab = g.t + 0.5 + 0.6 * Z.next(); if (habe && g.t > ab && g.t - druck > 1) druck = g.t;
    const nah = Math.hypot(gx - pl.x, pl.z) < 9, ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: Math.cos(a), mz: Math.sin(a), passDown: g.t - druck < 0.08 && !nah, shotDown: g.t - druck < 0.08 && nah };
    for (const v of g.step(ins)) if (v.type === 'keeper') wechsel[v.team]++;
    if (R.phase !== 'play') continue;
    for (const t of [0, 1]) {
      const k = g.players[R.keeper[t]], ow = g.bots.ownerTeam; if (!k || ow === t || b.held >= 0) continue;
      const d = Math.hypot(k.x - R.goalX(t), k.z), db = Math.hypot(b.p.x - R.goalX(t), b.p.z); if (db > 12) continue; zeit[t] += DT;
      if (d < 3.15) continue;
      const zw = zweig.get(k.id), key = `T${t} ${ow === 1 - t ? 'Gegner führt' : 'loser Ball'} · ${g.human === k.id ? 'MENSCH lenkt' : zw && g.t - zw[0] < 0.05 ? zw[1] : 'andere'}`;
      const o = H[key] || (H[key] = { s: 0, max: 0, steht: 0 }); o.s += DT; o.max = Math.max(o.max, d); if (k.speed < 1.5) o.steht += DT;
    }
  }
}
console.log(`== ${qs || 'Standard'} Karriere ${karriere} Gegner ${wg} · Gefahr s/Spiel ${zeit.map((x) => (x / n).toFixed(1))} · Tormann-Wechsel/Spiel ${wechsel.map((x) => (x / n).toFixed(1))}`);
for (const [k, o] of Object.entries(H).sort((a, b) => b[1].s - a[1].s)) console.log(`  ${k}: ${(o.s / n).toFixed(2)} s/Spiel draußen, weitester ${o.max.toFixed(1)} m, davon steht ${(o.steht / n).toFixed(2)} s`);
