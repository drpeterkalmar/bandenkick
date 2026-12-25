// Druckwelle der Torexplosion (Peter 25.12.2026: „In der 2. hz und vor allem in der goldenen ball phase sollen die Mitspieler zunehmend von
// der druckwelle wegfliegen und das tor fast nuklear gesprengt werden - vgl rocketleague“). Reine Optik: die Simulation läuft unverändert
// weiter, gezeichnet wird die Figur auf der Flugbahn. Alles folgt allein aus Einschlag, Platz beim Einschlag und Alter – Wiederholung und
// Zeitlupe zeigen denselben Flug. Ohne DOM/Three – tests/node/druckwelle.test.mjs
const klemm = (v, a, b) => (v < a ? a : v > b ? b : v), weich = (u) => { u = klemm(u, 0, 1); return u * u * (3 - 2 * u); };
// Stärke 0…1: erste Halbzeit 0, zweite Halbzeit 0,3 → 0,8 steigend, Goldener Ball und Golden Goal 1
export function druckStaerke(goal, P) {
  if (!P.torwucht || !P.torGross || !P.torDruck || !goal || goal.szene || goal.zeit === undefined) return 0;
  if (goal.golden || (goal.gruende || []).includes('gold')) return P.torDruck;
  if (goal.zeit < 0.5) return 0;
  return P.torDruck * Math.min(0.9, 0.3 + 0.5 * (goal.zeit - 0.5) * 2 + (goal.fuehrung ? 0.1 : 0));
}
export const BRUCH_AB = 0.55; // ab dieser Stärke zerlegt es das Tor
export const torBricht = (E) => !!E && (E.druck || 0) >= BRUCH_AB;
// Plätze aller Spieler beim Einschlag merken
export const plaetzeMerken = (players) => players.map((p) => ({ x: p.x, z: p.z }));
// Wurf eines Spielers: k Stärke am Ort, d Richtung, weit m, hoch m, T Flugzeit, ab Ankunft der Welle, drehungen
export function wurf(E, id, cage) {
  const p = E.plaetze && E.plaetze[id]; if (!p || !(E.druck > 0)) return null;
  const s = E.x > 0 ? -1 : 1; let dx = p.x - E.x, dz = p.z - E.z; const d = Math.hypot(dx, dz);
  const k = E.druck * klemm(1.15 - d / (7 + 19 * E.druck), 0, 1); if (k < 0.04) return null;
  dx = dx / (d || 1) + 0.35 * s; dz = dz / (d || 1) + 0.25 * Math.sin(id * 2.4 + E.t); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; // immer ins Feld
  const flug = k >= 0.2, X = cage.hx - 0.7, Z = cage.hz - 0.7; let weit = flug ? 1 + 9 * k : 2.2 * k;
  if (dx) weit = Math.min(weit, Math.max(0, ((dx > 0 ? X : -X) - p.x) / dx)); if (dz) weit = Math.min(weit, Math.max(0, ((dz > 0 ? Z : -Z) - p.z) / dz)); // nicht durch die Bande
  return { k, flug, x: p.x, z: p.z, dx, dz, weit, hoch: flug ? 0.3 + 3.1 * k : 0, T: flug ? 0.45 + 0.75 * k : 0.55, ab: d / 32, drehungen: k > 0.72 ? 2 : k > 0.38 ? 1 : 0 };
}
// Alle Würfe eines Einschlags; niemand landet auf einem anderen (Peter 25.12. abends: jeder bleibt liegen bzw. stehen, wo er gelandet ist)
export function alleWuerfe(E, cage) {
  const W = E.plaetze.map((_, i) => wurf(E, i, cage)), ziel = (i, w = W[i] ? W[i].weit : 0) => (W[i] ? [W[i].x + W[i].dx * w, W[i].z + W[i].dz * w] : [E.plaetze[i].x, E.plaetze[i].z]);
  W.forEach((w, i) => {
    if (!w) return;
    const frei = (l) => { const [x, z] = ziel(i, l); return W.every((v, j) => { if (j === i || (j > i && v)) return true; const [a, b] = ziel(j); return Math.hypot(a - x, b - z) >= 0.9; }); };
    for (let k = 0; k <= 12; k++) { const l = w.weit * (1 - k * 0.07); if (frei(l)) { w.weit = l; break; } }
  });
  return W;
}
export const LIEGT = 0.4, AUF = 0.4, ZURUECK = 1.1;
// Lage zur Zeit alter: {x, z, y (Höhe), kipp (rad um die Querachse, + = Kopf in Flugrichtung), luft 0…1} oder null (Figur wie in der Simulation).
// sx/sz = Platz in der Simulation: nach dem Aufstehen läuft die Figur dorthin zurück – mit bleibt = true nicht mehr, sie bleibt am Landeplatz
// (ruhe: gelandet, steht: wieder auf den Beinen)
export function flugLage(W, alter, sx, sz, bleibt = false) {
  if (!W) return null; const t = alter - W.ab; if (t < 0) return null;
  const T = W.T, u = Math.min(1, t / T), weg = W.weit * (W.flug ? u : 1 - (1 - u) ** 2);
  let x = W.x + W.dx * weg, z = W.z + W.dz * weg, y = 0, kipp = 0, luft = 0;
  if (W.flug) {
    y = 4 * W.hoch * u * (1 - u); luft = u < 1 ? 1 : 0;
    const ende = Math.PI / 2 + 2 * Math.PI * W.drehungen;
    if (u < 1) kipp = ende * (0.85 * u + 0.15 * u * u);
    else { const n = t - T; if (n < 0.24) y = 0.35 * W.k * 4 * (n / 0.24) * (1 - n / 0.24); kipp = Math.PI / 2 * (1 - weich((n - LIEGT) / AUF)); }
  } else kipp = 1.6 * W.k * Math.sin(Math.PI * u); // nur Taumeln
  const ruhe = u >= 1, steht = ruhe && t - T >= (W.flug ? LIEGT + AUF : 0);
  if (bleibt) return { x, z, y, kipp, luft, dx: W.dx, dz: W.dz, ruhe, steht };
  const r = weich((t - T - (W.flug ? LIEGT + AUF * 0.6 : 0)) / ZURUECK); if (r >= 1) return null;
  if (r > 0) { x += (sx - x) * r; z += (sz - z) * r; }
  return { x, z, y, kipp, luft, dx: W.dx, dz: W.dz };
}
