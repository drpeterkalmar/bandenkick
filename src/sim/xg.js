// xG (Peter 31.12.2026: „xG wären noch interessant“): Wie wahrscheinlich wird aus diesem Schuss ein Tor? 0…1, im Moment des Schusses.
// Gewichte aus Spielen nur mit Computerspielern (tests/node/xg_probe.mjs, 480 Spiele, rund 16.900 Schüsse, logistische Anpassung). Liest nur mit, kein Zufall.
export const XG = { c: -8.391, lw: 2.678, d: 0.925, d2: -0.469, weg: -0.445, nah: 0.308, luft: -0.423, twDeckt: -2.064, leer: 0.086 };
const PFOSTEN = 1.5, WINKEL_MAX = 45; // m, halbe Torbreite wie in der Messung; Grad: ab hier wird es durch mehr Winkel nicht mehr leichter

// i = Schütze, x/z = Ort des Balls, luft = Kopfball, Volley, Fallrückzieher …
export function merkmale(g, i, x, z, luft = false) {
  const me = g.players[i], R = g.rules, dx = R.goalX(1 - me.team) - x, D = Math.abs(dx), tw = g.players[R.keeper[1 - me.team]], LL = dx * dx + z * z || 1e-6;
  const w = Math.abs(Math.atan2(PFOSTEN - z, D) - Math.atan2(-PFOSTEN - z, D)) * 180 / Math.PI, d = Math.min(Math.sqrt(LL), 20) / 10;
  let weg = 0, nah = 4;
  for (const p of g.players) {
    if (p.team === me.team) continue;
    nah = Math.min(nah, Math.hypot(p.x - x, p.z - z));
    if (p === tw) continue;
    const u = dx ? (p.x - x) / dx : -1; if (u > 0 && u < 1 && Math.abs(p.z - z * (1 - u)) < 0.6 + 1.5 * u) weg++;
  }
  const tu = tw ? ((tw.x - x) * dx - (tw.z - z) * z) / LL : -1, tf = tw ? Math.abs((tw.x - x) * -z - (tw.z - z) * dx) / Math.sqrt(LL) : 9; // Tormann entlang und quer zur Linie Ball–Tormitte
  const vor = tu > 0 && tu <= 1.02;
  return { lw: Math.log(Math.min(w, WINKEL_MAX) + 2), d, d2: d * d, weg: Math.min(weg, 2), nah, luft: luft ? 1 : 0, twDeckt: vor ? Math.exp(-((tf / 0.6) ** 2)) : 0, leer: vor ? 0 : 1 };
}
export function xgVon(g, i, x, z, luft = false) {
  const m = merkmale(g, i, x, z, luft); let s = XG.c; for (const f of Object.keys(m)) s += XG[f] * m[f];
  return 1 / (1 + Math.exp(-s));
}
