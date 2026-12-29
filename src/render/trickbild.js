// Peter 29.12.2026: „ich sehe manche Tricks noch nicht ausgeführt, die Tricks müssen auch nicht beschrieben werden“. Bisher rollte der Ball beim Trick
// bis 0,7 m vor der Figur, die Beine schwangen ohne Bezug zum Ball und Ausweich-Tricks waren nach 0,3 s vorbei. Jetzt hat jeder Trick eine eigene
// Fußarbeit AM Ball, mindestens SICHT s lang. Nur Bild (gezeichneter Ball und Beine), die Simulation bleibt bitgleich. ?trickBild=0 = aus
// Rahmen: vor = Laufrichtung, quer = zur Trickseite (m). ball(u) = Lage vor der Körpermitte; a/b(u) = Knöchel relativ zur Ballmitte [vor, quer, hoch,
// Gewicht]; a = Fuß gegenüber der Trickseite, b = Fuß auf der Trickseite.
export const SICHT = 0.6;
const ss = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), S = Math.sin, C = Math.cos, PI = Math.PI;
const fen = (u, a, b, r = 0.1) => ss((u - a) / r) * (1 - ss((u - b + r) / r)); // Fenster a … b, weich
const SOHLE = 0.2, SEITE = 0.15; // Knöchel über der Ballmitte (Sohle auf dem Ball) bzw. neben dem Ball
export const TRICKBILD = {
  uebersteiger: { ball: () => [0.22, 0], a: (u) => { const w = PI * (0.5 - 1.9 * ss(u / 0.62)); return [0.16 * C(w + PI / 2), 0.17 * S(w + PI / 2), 0.1 + 0.12 * S(PI * Math.min(1, u / 0.62)), fen(u, 0, 0.68)]; }, b: (u) => [-0.1, -SEITE, 0, fen(u, 0.68, 1)] },
  croqueta: { ball: (u) => [0.27, 0.26 * (2 * ss((u - 0.15) / 0.6) - 1)], a: (u) => [0, -SEITE, 0, fen(u, 0, 0.55)], b: (u) => [0, SEITE, 0, fen(u, 0.45, 1)] },
  elastico: { ball: (u) => [0.3, u < 0.5 ? 0.3 * S(PI * u) : 0.3 - 0.5 * ss((u - 0.5) / 0.3)], b: (u) => { const k = ss((u - 0.42) / 0.12); return [0.1 * S(PI * k), -SEITE + 2 * SEITE * k, 0.12 * S(PI * k), fen(u, 0, 0.95)]; } },
  sohle: { ball: (u) => [0.24, -0.2 + 0.42 * ss((u - 0.1) / 0.75)], a: (u) => [0, 0.05 - 0.1 * u, SOHLE, fen(u, 0, 0.92)] },
  hackehacke: { ball: (u) => [0.24 - 0.36 * S(PI * Math.min(1, u * 1.2)), 0.05 * S(2 * PI * u)], a: (u) => [0.17, -0.02, 0.02, fen(u, 0, 0.45)], b: (u) => [-0.16, 0.02, 0.05, fen(u, 0.4, 0.95)] },
  roulette: { ball: (u) => [0.24 - 0.2 * S(PI * u), 0.12 * S(2 * PI * u)], a: (u) => [0, 0, SOHLE, fen(u, 0, 0.5)], b: (u) => [0, 0, SOHLE, fen(u, 0.5, 1)] },
  mcgeady: { ball: (u) => [0.28 - 0.08 * S(PI * u), 0.28 * S(PI * u)], b: (u) => [0.02, -SEITE, 0.02, fen(u, 0, 0.95)] },
  zieher: { ball: (u) => [0.34 - 0.3 * ss(u / 0.6), 0.2 * ss((u - 0.55) / 0.4)], a: (u) => [0.03, 0, SOHLE, fen(u, 0, 0.6)], b: (u) => [0, -SEITE, 0, fen(u, 0.6, 1)] },
  // Ball zwischen Ferse und Spann hinter den Körper, Ferse schleudert ihn hoch, Bogen über den Kopf nach vorn auf die echte Bahn
  regenbogen: { hoch: true, dur: 0.8, ball: (u) => { const k = ss(u / 0.2), f = Math.max(0, Math.min(1, (u - 0.28) / 0.6)); return [0.2 - 0.42 * k + 1.1 * f, 0, 0.11 + 0.12 * ss((u - 0.2) / 0.1) + 1.62 * S(PI * Math.min(1, f * 0.94 + 0.02)) * (f > 0 ? 1 : 0)]; }, a: (u) => [0.15, 0, 0.03, fen(u, 0, 0.36)], b: (u) => [-0.13, 0, 0.02, fen(u, 0, 0.44)] },
  tunnel: { ball: (u) => [0.16 + 0.3 * ss((u - 0.3) / 0.4), 0], a: (u) => [u < 0.35 ? 0 : -0.15 * ss((u - 0.3) / 0.15), 0, SOHLE * (1 - ss((u - 0.3) / 0.15)), fen(u, 0, 0.9)] },
};
// Lage des gezeichneten Balls: wahr → an die Füße (weich ein und aus). T = { id, u, seite, x, z, fx, fz }
export function trickBall(T, wahr, aus) {
  const F = TRICKBILD[T.id], w = T.w, [v, q, h = 0.11] = F.ball(T.u), x = T.x + T.fx * v - T.fz * T.seite * q, z = T.z + T.fz * v + T.fx * T.seite * q;
  aus[0] = wahr[0] + (x - wahr[0]) * w; aus[1] = wahr[1] + (h - wahr[1]) * w; aus[2] = wahr[2] + (z - wahr[2]) * w;
  return aus;
}
// Körper zum Trick: ruhig und aufrecht (die alte Trickpose hockte sich zu tief hin), Arme zur Balance, Oberkörper wiegt zur Gegenseite
export function trickPose(T) {
  const w = T.w, o = S(2 * PI * T.u);
  return { pitch: (T.id === 'regenbogen' ? 0.28 : 0.1) * w, roll: -T.seite * 0.08 * o * w, drop: 0, legs: false, twist: T.seite * 0.12 * o * w, arms: 0.55 * w };
}
// Knöchel-Ziele: [Bein 'R'|'L', x, y, z, Gewicht] je Fuß
export function trickFuesse(T, ball) {
  const F = TRICKBILD[T.id], aus = [];
  for (const [n, sd] of [['a', -T.seite], ['b', T.seite]]) { if (!F[n]) continue; const [v, q, h, g] = F[n](T.u), w = g * T.w; if (w < 0.01) continue;
    aus.push([sd > 0 ? 'R' : 'L', ball[0] + T.fx * v - T.fz * T.seite * q, ball[1] + h, ball[2] + T.fz * v + T.fx * T.seite * q, w]); }
  return aus;
}
