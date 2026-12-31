// Tormann auf der Linie Ball ↔ Tor? (Peter 31.12.2026: „Torwart soll nicht seitlich neben seinem Tor rauslaufen sondern in der Linie
// zwischen Ball und Tor bleiben“). Misst je Takt, wie weit der Tormann neben dem Dreieck Ball – Pfosten – Pfosten steht und ob er neben
// dem Tor steht (|z| > halbe Torbreite + 0,4 m), getrennt nach dem Zweig von Bots.keeper, der ihn gerade schickt.
// Aufruf: node tests/node/tormannlinie_probe.mjs [Spiele=20] [Query] [Stufe=2] [Mensch 0|1 = Auto-Torwart ohne Eingabe]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Bots } from '../../src/sim/bots.js';
import { pathToFileURL } from 'node:url';

// m, die (kx, kz) außerhalb des Dreiecks Ball – Pfosten – Pfosten liegt (0 = zwischen Ball und Tor)
export function neben(bx, bz, kx, kz, gx, gw) {
  const t = (kx - bx) / ((gx - bx) || 1e-6);
  if (t < 0) return Math.hypot(kx - bx, kz - bz); // Ball liegt schon näher am Tor als er
  const u = Math.min(1, t), a = bz + (-gw - bz) * u, b = bz + (gw - bz) * u;
  return Math.max(0, Math.min(a, b) - kz, kz - Math.max(a, b));
}

let zweig = new Map(), jetzt = null, inRaus = false;
const K0 = Bots.prototype.keeper, R0 = Bots.prototype.rausLauf, M0 = Bots.prototype.moveTo;
Bots.prototype.keeper = function (pl, ...a) { jetzt = pl.id; zweig.set(pl.id, 'steht'); try { return K0.call(this, pl, ...a); } finally { jetzt = null; } };
Bots.prototype.rausLauf = function (...a) { inRaus = true; try { return R0.apply(this, a); } finally { inRaus = false; } };
Bots.prototype.moveTo = function (inp, pl, x, z, eil, tol, ...r) {
  if (jetzt === pl.id) zweig.set(pl.id, inRaus ? 'raus' : tol === 0.6 ? 'stellung' : tol === 0.3 ? 'schuss' : tol === 0.4 ? (eil ? 'holen' : 'fuehrt') : 'sonst');
  return M0.call(this, inp, pl, x, z, eil, tol, ...r);
};

export function messe(n, qs = '', stufe = 2, mensch = false, seed0 = 'tl') {
  const e = { sek: 0, neben: 0, tor: 0, tore: 0, schuesse: 0, paraden: 0, haenger: 0, zw: {} }, DT = 1 / 120;
  for (let s = 0; s < n; s++) {
    const g = new Game(makeParams('perTeam=4&penalty=0&' + qs), seed0 + s, { match: true, human: -1, botLevel: stufe, sonder: true }), R = g.rules, gw = g.cage.gw;
    if (mensch) g.human = 0;
    while (R.phase !== 'end' && g.t < R.halfLen * 2 + 200) {
      for (const v of g.step([])) { if (v.type === 'goal') e.tore++; else if (v.type === 'kick' && v.kind === 'shot') e.schuesse++; else if (v.type === 'catch' || v.type === 'parry') e.paraden++; }
      const b = g.ball; if (R.phase !== 'play' || b.held >= 0) continue;
      for (const t of [0, 1]) {
        const k = g.players[R.keeper[t]], gx = R.goalX(t); if (!k || Math.hypot(b.p.x - gx, b.p.z) > 12 || g.bots.ownerTeam === t || !zweig.has(k.id)) continue;
        const z = zweig.get(k.id), o = e.zw[z] || (e.zw[z] = { sek: 0, neben: 0, tor: 0, max: 0 }), d = neben(b.p.x, b.p.z, k.x, k.z, gx, gw), tor = Math.abs(k.z) > gw + 0.4;
        e.sek += DT; o.sek += DT; if (d > 0.4) { e.neben += DT; o.neben += DT; } if (tor) { e.tor += DT; o.tor += DT; o.max = Math.max(o.max, Math.abs(k.z) - gw); }
      }
    }
    e.haenger += g.faults || 0;
  }
  return e;
}
export const zeile = (e, n) => `Gefahr ${(e.sek / n).toFixed(0)} s/Spiel · nicht zwischen Ball und Tor ${(100 * e.neben / e.sek).toFixed(1)} % · neben dem Tor ${(100 * e.tor / e.sek).toFixed(1)} % · Tore/Spiel ${(e.tore / n).toFixed(1)} · Tore je Schuss ${(100 * e.tore / Math.max(1, e.schuesse)).toFixed(0)} % · Paraden/Spiel ${(e.paraden / n).toFixed(1)} · Fehler ${e.haenger}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = +(process.argv[2] || 20), e = messe(n, process.argv[3] || '', +(process.argv[4] || 2), process.argv[5] === '1');
  console.log(zeile(e, n));
  for (const [z, o] of Object.entries(e.zw).sort((a, b) => b[1].tor - a[1].tor)) console.log(`  ${z.padEnd(9)} ${(o.sek / n).toFixed(1)} s/Spiel · daneben ${(o.neben / n).toFixed(2)} s · neben dem Tor ${(o.tor / n).toFixed(2)} s, höchstens ${o.max.toFixed(1)} m neben dem Pfosten`);
}
