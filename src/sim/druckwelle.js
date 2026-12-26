// Druckwelle der Torexplosion (Peter 25.12.2026: „In der 2. hz und vor allem in der goldenen ball phase sollen die Mitspieler zunehmend von
// der druckwelle wegfliegen und das tor fast nuklear gesprengt werden - vgl rocketleague“). Reine Optik: die Simulation läuft unverändert
// weiter, gezeichnet wird die Figur auf der Flugbahn. Alles folgt allein aus Einschlag, Platz beim Einschlag und Alter – Wiederholung und
// Zeitlupe zeigen denselben Flug. Ohne DOM/Three – tests/node/druckwelle.test.mjs
const klemm = (v, a, b) => (v < a ? a : v > b ? b : v), weich = (u) => { u = klemm(u, 0, 1); return u * u * (3 - 2 * u); };
// Spielzeit 0…1 für Größe und Druckwelle: mit torMehr läuft die 1. Halbzeit auf der Kurve der 2. Halbzeit aus 0.28 (Peter 25.12. abends)
export const hz1Zeit = (goal, P) => (P.torMehr && goal.zeit < 0.5 ? goal.zeit + 0.5 : goal.zeit);
// Stärke: erste Halbzeit 0,3 → 0,8 steigend, zweite torDruckH2Von → Bis, Goldener Ball und Golden Goal torDruckGold.
// torMehr = 0 (0.28): erste Halbzeit 0, zweite 0,3 → 0,8, Goldener Ball 1
export function druckStaerke(goal, P) {
  if (!P.torwucht || !P.torGross || !P.torDruck || !goal || goal.szene) return 0;
  if (goal.zeit === undefined) return P.torTraining ? P.torTrainingDruck : 0; // Peter 26.12.: Training mit Pilzwolke, unter BRUCH_AB (Tor bleibt ganz)
  if (letzteSekunden(goal, P)) return P.torDruck * P.torDruckBravo;
  if (goal.golden || (goal.gruende || []).includes('gold')) return P.torDruck * (P.torMehr ? P.torDruckGold : 1);
  if (P.torMehr && goal.zeit >= 0.5) return P.torDruck * (P.torDruckH2Von + (P.torDruckH2Bis - P.torDruckH2Von) * (goal.zeit - 0.5) * 2 + (goal.fuehrung ? 0.1 : 0));
  const z = hz1Zeit(goal, P); if (z < 0.5) return 0;
  return P.torDruck * Math.min(0.9, 0.3 + 0.5 * (z - 0.5) * 2 + (goal.fuehrung ? 0.1 : 0));
}
// Peter 26.12. („letzten 15s … castle bravo“): Tor in den letzten torBravoT s des Spiels (rest = s bis zum Abpfiff, nur 2. Halbzeit, src/sim/rules.js)
export const letzteSekunden = (goal, P) => !!(P.torBravo && P.torMehr && goal && goal.rest !== undefined && goal.rest <= P.torBravoT);
export const bravoVon = (druck) => klemm(((druck || 0) - 1.95) / 0.4, 0, 1); // Anteil 0…1 für das Bild, erst über der Stärke des Goldenen Balls
// Kraft, mit der das Publikum fliegt (Peter 26.12.: am Anfang kaum): 1. Halbzeit 0,08 → 0,3 (Wackeln, kleine Hüpfer), 2. Halbzeit 0,75 → 1,18
export function fanKraft(E, P) {
  if (!E.druck) return Math.min(0.55, 0.25 + 0.15 * E.gross) * (P.fanFrueh ? 0.4 : 1);
  if (P.fanFrueh && E.druck < 1) return 0.08 + 0.22 * weich((E.druck - 0.3) / 0.55);
  return Math.min(1.25, 0.55 + 0.45 * E.druck) + 0.35 * bravoVon(E.druck) - (P.fanFrueh ? 0.27 * (1 - weich((E.druck - 1) / 0.4)) : 0);
}
// s, die Kamera nach dem Tor draufbleibt (über Stärke 1 etwas länger: Pilzwolke und Flug dauern länger)
export const nachKnallDauer = (druck, P) => (druck ? P.nachKnallT + 0.5 * Math.max(0, druck - 1) + 0.4 * comicVon(druck, P.torComic) + 0.35 * (P.flugHoch || 0) * Math.min(1, druck) + 0.9 * bravoVon(druck) : P.nachKnallKurz);
// Comic-Anteil 0…1 (Peter 25.12.: „zunehmend comichaft weiter weg“): 1. Halbzeit 0, 2. Halbzeit 0,25 → 0,6, Goldener Ball 1
export const comicVon = (druck, an = 1) => (an ? an * klemm((druck || 0) - 0.8, 0, 1) : 0);
// Tempo der Druckwelle in m/s: sichtbarer Ring und Abheben der Figuren gehören zusammen
export const wellenTempo = (druck, an = 1) => 32 - 12 * comicVon(druck, an);
// Ort nach weg m Flug; im Comic-Flug prallt die Figur an Netz und Bande ab (Weg gefaltet)
const falt = (v, g) => { const p = 4 * g; let u = (((v + g) % p) + p) % p; if (u > 2 * g) u = p - u; return u - g; };
export const flugOrt = (W, weg) => (W.X ? [falt(W.x + W.dx * weg, W.X), falt(W.z + W.dz * weg, W.Z)] : [W.x + W.dx * weg, W.z + W.dz * weg]);
export const BRUCH_AB = 0.55; // ab dieser Stärke zerlegt es das Tor
export const torBricht = (E) => !!E && (E.druck || 0) >= BRUCH_AB;
// Plätze aller Spieler beim Einschlag merken
export const plaetzeMerken = (players) => players.map((p) => ({ x: p.x, z: p.z }));
// Wurf eines Spielers: k Stärke am Ort, d Richtung, weit m, hoch m, T Flugzeit, ab Ankunft der Welle, drehungen
// steil (Peter 25.12.: „Lass alle Figuren bei der Explosion eher höher abfliegen“): höher und länger in der Luft, dafür etwas kürzer
export function wurf(E, id, cage, comic = 0, steil = 0) {
  const p = E.plaetze && E.plaetze[id]; if (!p || !(E.druck > 0)) return null;
  const s = E.x > 0 ? -1 : 1; let dx = p.x - E.x, dz = p.z - E.z; const d = Math.hypot(dx, dz);
  const k = E.druck * klemm(1.15 - d / (7 + 19 * E.druck), 0, 1); if (k < 0.04) return null;
  dx = dx / (d || 1) + 0.35 * s; dz = dz / (d || 1) + 0.25 * Math.sin(id * 2.4 + E.t); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; // immer ins Feld
  const flug = k >= 0.2, k1 = Math.min(1, k), X = cage.hx - 0.7, Z = cage.hz - 0.7; let weit = flug ? 1 + 9 * k : 2.2 * k;
  const c = flug ? comicVon(E.druck, comic) : 0; if (c) weit *= 1 + 0.5 * c; if (flug) weit *= 1 - 0.12 * steil;
  if (!c && dx) weit = Math.min(weit, Math.max(0, ((dx > 0 ? X : -X) - p.x) / dx)); if (!c && dz) weit = Math.min(weit, Math.max(0, ((dz > 0 ? Z : -Z) - p.z) / dz)); // nicht durch die Bande
  return { k, flug, c, X: c ? Math.max(X, Math.abs(p.x)) : 0, Z: c ? Math.max(Z, Math.abs(p.z)) : 0, x: p.x, z: p.z, dx, dz, weit, hoch: flug ? (0.3 + 3.1 * k1 + 2 * (k - k1) + 1.6 * c * k1) * (1 + 0.3 * steil) + 1.2 * steil * Math.min(1, 1.6 * k1) : 0, T: flug ? (0.45 + 0.75 * k1 + 0.35 * (k - k1) + 0.35 * c * k1) * (1 + 0.2 * steil) : 0.55,
    ab: d / wellenTempo(E.druck, comic), drehungen: (k > 1.2 ? 3 : k > 0.72 ? 2 : k > 0.38 ? 1 : 0) + Math.round(1.5 * c * k1) };
}
// Alle Würfe eines Einschlags; niemand landet auf einem anderen (Peter 25.12. abends: jeder bleibt liegen bzw. stehen, wo er gelandet ist)
export function alleWuerfe(E, cage, comic = 0, steil = 0) {
  const W = E.plaetze.map((_, i) => wurf(E, i, cage, comic, steil)), ziel = (i, w = W[i] ? W[i].weit : 0) => (W[i] ? flugOrt(W[i], w) : [E.plaetze[i].x, E.plaetze[i].z]);
  W.forEach((w, i) => {
    if (!w) return;
    // erst kürzer fliegen, dann auch seitlich ausweichen (starke Wellen treiben sonst alle an dieselbe Bande); sonst der freieste Platz
    const X = cage.hx - 0.7, Z = cage.hz - 0.7, w0 = Math.atan2(w.dz, w.dx), weit = w.weit; let best = null;
    suche: for (const dreh of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const dx = dreh ? Math.cos(w0 + dreh) : w.dx, dz = dreh ? Math.sin(w0 + dreh) : w.dz; let L = weit;
      if (dreh && !w.X) { if (dx) L = Math.min(L, Math.max(0, ((dx > 0 ? X : -X) - w.x) / dx)); if (dz) L = Math.min(L, Math.max(0, ((dz > 0 ? Z : -Z) - w.z) / dz)); }
      for (let k = 0; k <= 12; k++) {
        const l = L * (1 - k * 0.07), [x, z] = flugOrt({ ...w, dx, dz }, l); let eng = 9;
        W.forEach((v, j) => { if (j === i || (j > i && v)) return; const [a, b] = ziel(j); eng = Math.min(eng, Math.hypot(a - x, b - z)); });
        if (!best || eng > best.eng) best = { eng, l, dx, dz };
        if (eng >= 0.9) { best = { eng, l, dx, dz }; break suche; }
      }
    }
    w.weit = best.l; w.dx = best.dx; w.dz = best.dz;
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
  let [x, z] = flugOrt(W, weg), y = 0, kipp = 0, luft = 0, streck = 1; const c = W.c || 0, tH = 0.24 + 0.14 * c; // streck: im Comic-Flug lang gezogen, federt beim Aufprall nach
  if (W.flug) {
    y = 4 * W.hoch * u * (1 - u); luft = u < 1 ? 1 : 0;
    const ende = Math.PI / 2 + 2 * Math.PI * W.drehungen;
    if (u < 1) kipp = ende * (0.85 * u + 0.15 * u * u);
    else { const n = t - T; if (n < tH) y = 0.35 * W.k * (1 + 0.8 * c) * 4 * (n / tH) * (1 - n / tH); kipp = Math.PI / 2 * (1 - weich((n - LIEGT) / AUF)); }
    if (c) streck = 1 + 0.3 * c * (u < 1 ? Math.min(1, 8 * u) * Math.abs(1 - 2 * u) : Math.exp(-6 * (t - T)) * Math.cos(25 * (t - T)));
  } else kipp = 1.6 * W.k * Math.sin(Math.PI * u); // nur Taumeln
  const ruhe = u >= 1, steht = ruhe && t - T >= (W.flug ? LIEGT + AUF : 0);
  if (bleibt) return { x, z, y, kipp, luft, streck, dx: W.dx, dz: W.dz, ruhe, steht };
  const r = weich((t - T - (W.flug ? LIEGT + AUF * 0.6 : 0)) / ZURUECK); if (r >= 1) return null;
  if (r > 0) { x += (sx - x) * r; z += (sz - z) * r; }
  return { x, z, y, kipp, luft, streck, dx: W.dx, dz: W.dz };
}
