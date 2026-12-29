// Peter 26.12.2026: „Die gegner legen sich beim ersten Ballkontakt den Ball soweit vor dass ich ihn sehr oft als Auflage für den Torschuss
// verwenden kann“ – ganze Spiele, der Mensch (Orange) läuft zum Ball und drückt dabei Schuss. Je erstem Ballkontakt eines blauen Feldspielers
// (Ball kam vom Mitspieler, vom Gegner oder war frei): Wie weit ist der Ball höchstens vom Fuß weg, wer hat ihn in den nächsten 1,2 s,
// und schießt der Mensch ihn direkt aufs Tor?
// Aufruf: node tests/node/vorlage_probe.mjs "<qs>" [stufe=2] [von=1] [bis=8]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { fileURLToPath } from 'node:url';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';

const FENSTER = 1.2;
export function vorlage(qs = '', stufe = 2, von = 1, bis = 8) {
  const r = { spiele: 0, n: 0, vor: 0, weit: 0, sumMax: 0, verloren: 0, schuss: 0, tor: 0, min: 0, tore: [0, 0], paesseB: 0, art: {} };
  for (let s = von; s <= bis; s++) {
    const g = new Game(makeParams('dauer=1.5&penalty=0&' + qs), 8300 + s, { match: true, human: 1, botLevels: [2, stufe], sonder: true }), Z = new Rng('vl' + s);
    let zeig = 0, a = 0, letzt = -1, K = null, ts = -9;
    while (g.rules.phase !== 'end' && g.t < 330) {
      const pl = g.players[g.human], b = g.ball, gx = g.vor(pl.team) * g.cage.hx, habe = g.lastTouch === pl.id && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.2;
      if (g.t >= zeig) { zeig = g.t + 0.15; a = (habe ? Math.atan2(-pl.z * 0.6, gx - pl.x) : Math.atan2(b.p.z + b.v.z * 0.2 - pl.z, b.p.x + b.v.x * 0.2 - pl.x)) + (Z.next() * 2 - 1) * 0.2; }
      const ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: Math.cos(a), mz: Math.sin(a), passDown: false, shotDown: (g.t % 0.5) < 0.35 };
      g.step(ins);
      if (g.rules.phase !== 'play') { for (const e of g.events) if (e.type === 'goal') { if (g.t - ts < 1.6 && e.team === 0) r.tor++; ts = -9; } K = null; letzt = -1; continue; }
      const lt = g.lastTouch, p = lt >= 0 ? g.players[lt] : null;
      for (const e of g.events) {
        if (e.type === 'kick' && e.kind === 'pass' && e.player != null && g.players[e.player].team === 1 && e.to !== e.player) r.paesseB++;
        if (K && !K.aus) {
          if (e.type === 'kick' && e.player === K.id && e.to === K.id && g.t - K.t < 0.25) K.vor = true;
          else if (e.type === 'kick' && e.player === K.id && e.to !== K.id) K.ende = true; // selbst abgespielt oder geschossen
          if (e.type === 'kick' && e.kind === 'shot' && e.player === g.human) { K.schuss = true; ts = g.t; const k = K.vor ? 'vorgelegt' : K.body ? 'abgeprallt' : K.max > 1.6 ? 'weggesprungen' : K.tackle ? 'Zweikampf' : 'am Fuß weggeschossen'; r.art[k] = (r.art[k] || 0) + 1; }
          if (e.type === 'body' && e.player === K.id) K.body = true; if (e.type === 'tackle') K.tackle = true;
        }
        if (e.type === 'goal') { if (g.t - ts < 1.6 && e.team === 0) r.tor++; ts = -9; }
      }
      if (K) {
        const q = g.players[K.id];
        if (!K.ende && !K.weg) K.max = Math.max(K.max, Math.hypot(b.p.x - q.x, b.p.z - q.z));
        if (!K.ende && p && p.team === 0) K.weg = true;
        if (g.t - K.t >= FENSTER || (K.ende && !K.schuss)) { r.n++; r.sumMax += K.max; if (K.vor) r.vor++; if (K.max > 1.6) r.weit++; if (K.weg) r.verloren++; if (K.schuss) r.schuss++; K = null; }
      }
      if (p && lt !== letzt && p.team === 1 && lt !== g.rules.keeper[1] && !K) K = { id: lt, t: g.t, max: 0, vor: g.events.some((e) => e.type === 'kick' && e.player === lt && e.to === lt), ende: g.events.some((e) => e.type === 'kick' && e.player === lt && e.to !== lt), weg: false, schuss: false };
      if (p) letzt = lt;
    }
    r.spiele++; r.min += g.t / 60; r.tore[0] += g.score[0]; r.tore[1] += g.score[1];
  }
  return r;
}
export function text(r) {
  const p = (x) => Math.round(100 * x / Math.max(1, r.n));
  return `${r.spiele} Sp | erste Kontakte ${r.n} | vorgelegt ${p(r.vor)} % | Ball > 1,6 m weg ${p(r.weit)} % | größter Abstand im Mittel ${(r.sumMax / Math.max(1, r.n)).toFixed(2)} m | an Orange verloren ${p(r.verloren)} % | Torschuss des Menschen daraus ${(r.schuss / r.spiele).toFixed(1)} je Spiel (${p(r.schuss)} %), Tore ${(r.tor / r.spiele).toFixed(1)} je Spiel, Art ${JSON.stringify(r.art)} | Pässe Blau ${(r.paesseB / r.spiele).toFixed(0)} | Ende ${(r.tore[0] / r.spiele).toFixed(1)}:${(r.tore[1] / r.spiele).toFixed(1)}`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [qs = '', stufe = '2', von = '1', bis = '8'] = process.argv.slice(2);
  console.log(`St ${stufe} „${qs}“ ${text(vorlage(qs, +stufe, +von, +bis))}`);
}
