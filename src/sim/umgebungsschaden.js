// Peter 25.12.2026: „Die größeren Explosionen gegen Ende sollten größere Krater machen und die umgebenden Bäume und Häuser zerstören“.
// Reine Optik, folgt allein aus der Liste der Einschläge (bodenschaden.js) und der Zeit – Wiederholungen zeigen den Stand von damals.
// Ohne DOM/Three – tests/node/umgebungsschaden.test.mjs
export const AB_GROSS = 4.2;   // Explosionsgröße, ab der etwas umfällt (1. Halbzeit höchstens 4,2)
export const TEMPO = 26;       // m/s, mit denen die Welle nach außen läuft
// Reichweite in m: Büsche und Hecken (klein) halten in Tornähe, Bäume und Vereinsheim stehen weiter weg
export const reichweite = (gross, klein) => (gross <= AB_GROSS ? 0 : klein ? 4 + 5 * (gross - AB_GROSS) : 12 + 7 * (gross - AB_GROSS));
// Erster Einschlag, der ein Ding bei (x, z) umwirft: {t (Ankunft der Welle), dx, dz (Richtung weg vom Tor), k (Wucht 0…1)} oder null
export function trifft(liste, x, z, klein, cage) {
  let b = null;
  for (const e of liste) {
    const ex = e.seite * (cage.hx + 0.6), d = Math.hypot(x - ex, z - e.z), r = reichweite(e.gross, klein); if (d >= r) continue;
    const t = e.t + d / TEMPO; if (!b || t < b.t) b = { t, dx: (x - ex) / (d || 1), dz: (z - e.z) / (d || 1), k: Math.min(1, 0.35 + 0.9 * (1 - d / r)) };
  }
  return b;
}
// Trümmer des Vereinsheims: Lage eines Brockens zur Zeit a nach dem Treffer (Start s, Zufall r = 4 Zahlen 0…1); y = Mitte
export function brocken(s, r, T, a) {
  const vy = 2.5 + 7 * r[0] * T.k + 1.2 * s.y, vh = (1 + 7 * r[1]) * T.k, w = (r[2] - 0.5) * 1.6, dx = T.dx * Math.cos(w) - T.dz * Math.sin(w), dz = T.dx * Math.sin(w) + T.dz * Math.cos(w);
  const boden = s.halb * 0.8, tl = (vy + Math.sqrt(vy * vy + 19.62 * Math.max(0, s.y - boden))) / 9.81, f = Math.min(a, tl), weg = vh * (f + 0.18 * (1 - Math.exp(-4 * Math.max(0, a - tl))));
  return { x: s.x + dx * weg, y: Math.max(boden, s.y + vy * f - 4.905 * f * f), z: s.z + dz * weg, dreh: (3 + 9 * r[3]) * f, liegt: a >= tl };
}
