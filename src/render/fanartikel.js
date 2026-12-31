// Publikum (Peter 31.12.2026: „Publikum bitte auch abwechslungsreicher gestalten“): die Zuschauer-Tiere bekommen anderes Fell, Frisuren und
// Fanartikel, bevor sie in den Bilder-Atlas gezeichnet werden (zuschauer.js). Alles in SCHLUESSEL gefärbte ist im Bild reines Magenta; der
// Shader der Zuschauer macht daraus die Farbe der Mannschaft, zu der ein Fan hält. So reicht ein Atlas für alle Vereinsfarben.
import * as THREE from 'three';
import { Bau, richt } from './haare.js';
export const SCHLUESSEL = 0xff00ff, WEISS = 0xf4f1ea;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), FELL = 0.035;

// Je Ausführung und Tier: [Mütze, Schal, Leibchen, Schaumstoffhand, Frisur, Brille]. Ausführung 0 = das Tier, wie es ist
export const KLEIDER = {
  1: { Teddy: ['muetze', 1, 0, 0], Panda: ['', 1, 0, 0, 'locken', 'brille'], Katze: ['kappe', 0, 1, 0], Fuchs: ['', 0, 1, 0, 'iro'], Elefant: ['hut', 1, 0, 0], Hase: ['stirnband', 0, 1, 0, '', 'brille'], Loewe: ['hut', 1, 0, 0], Pinguin: ['muetze', 0, 1, 0] },
  2: { Teddy: ['', 0, 1, 1, 'stachel', 'brille'], Panda: ['kappe', 0, 1, 0], Katze: ['', 1, 0, 0, 'zoepfe'], Fuchs: ['muetze', 0, 1, 0, '', 'brille'], Elefant: ['stirnband', 0, 1, 1], Hase: ['', 1, 0, 0, 'wuschel'], Loewe: ['party', 0, 1, 0], Pinguin: ['', 1, 0, 0, 'pony', 'brille'] },
};

// Kopfbedeckung im Figuren-Raum (hängt danach wie die Frisur am Kopfknochen)
export function hutNetz(K, art) {
  const B = new Bau(), R = K.R, auf = (d, plus) => K.m.clone().addScaledVector(d, K.r(d) + plus), N = 20, c = new THREE.Color();
  const haube = (rand, dick, farbe, hoch = 0) => { // Kuppel vom Scheitel bis rand Grad, glatt über den Kopf gezogen
    const h = Math.max(...Array.from({ length: N }, (_, k) => K.r(richt(rand, 360 * k / N)))), ringe = [];
    for (let q = 0; q <= 7; q++) ringe.push(Array.from({ length: N }, (_, k) => { const g = 90 - (90 - rand) * q / 7, d = richt(g, 360 * k / N); c.setHex(farbe(q, k)); return B.punkt(K.m.clone().addScaledVector(d, Math.max(K.r(d), 0.9 * h) + dick).add(V(0, hoch * R * Math.sin((g - rand) / (90 - rand) * Math.PI / 2), 0)), d, c); }));
    for (let q = 0; q < 7; q++) for (let k = 0; k < N; k++) { const l = (k + 1) % N, [a, b, e, f] = [ringe[q][k], ringe[q][l], ringe[q + 1][k], ringe[q + 1][l]]; B.i.push(a, e, b, b, e, f); }
  };
  const band = (g, dick, farbe, plus) => B.schlauch(Array.from({ length: N + 1 }, (_, k) => auf(richt(g, 360 * k / N), plus)), () => dick, farbe, () => 1, 7);
  const rohr = (unten, achse, r0, r1, h, stufen, farbe) => { for (let q = 0; q < stufen; q++) { const u = q / stufen, v = (q + 1) / stufen; B.schlauch([unten.clone().addScaledVector(achse, h * u), unten.clone().addScaledVector(achse, h * v)], (t) => r0 + (r1 - r0) * (u + (v - u) * t), farbe(q), () => 1, 16); } };
  switch (art) {
    case 'muetze': haube(24, FELL + 0.02, (q) => (q === 3 || q === 4 ? WEISS : SCHLUESSEL), 0.42); band(23, R * 0.13, WEISS, FELL + 0.01); B.kugel(auf(V(0, 1, 0), FELL + R * 0.6), R * 0.27, WEISS); break;
    case 'kappe': { haube(26, FELL + 0.015, () => SCHLUESSEL, 0.26); B.kugel(auf(V(0, 1, 0), FELL + R * 0.29), R * 0.08, WEISS); const p = auf(richt(27, 0), FELL + R * 0.24); B.kugel(p, R * 0.7, WEISS, [1, 0.12, 0.95]); B.kugel(auf(richt(46, 0), FELL + R * 0.2), R * 0.2, WEISS, [1, 1, 0.5]); break; }
    case 'stirnband': band(23, R * 0.1, SCHLUESSEL, FELL); band(29, R * 0.07, WEISS, FELL); band(35, R * 0.1, SCHLUESSEL, FELL); break;
    case 'hut': { const p = auf(V(0, 1, 0), -R * 0.16); rohr(p.clone().add(V(0, -0.015, 0)), V(0, 1, 0), R * 1.02, R * 1.02, 0.03, 1, () => SCHLUESSEL); B.kugel(p, R * 1.02, SCHLUESSEL, [1, 0.06, 1]); rohr(p, V(0, 1, 0), R * 0.68, R * 0.8, R * 1.05, 4, (q) => (q % 2 ? WEISS : SCHLUESSEL)); B.kugel(p.clone().add(V(0, R * 1.05, 0)), R * 0.8, WEISS, [1, 0.05, 1]); break; }
    case 'party': { const a = V(0.12, 1, 0).normalize(), p = auf(a, -R * 0.18); rohr(p, a, R * 0.52, R * 0.06, R * 1.15, 5, (q) => (q % 2 ? WEISS : SCHLUESSEL)); B.kugel(p.clone().addScaledVector(a, R * 1.17), R * 0.16, WEISS); break; }
  }
  return B.p.length ? B.fertig() : null;
}
// Schal: Ring um den Hals (hals = Mitte, r(winkel) = Halbmesser dort), ein Ende hängt vorne herab
export function schalNetz(hals, r, dick) {
  const B = new Bau(), um = (w, y = 0) => V(Math.sin(w) * r(w), y, Math.cos(w) * r(w)).add(hals), N = 24;
  for (let s = 0; s < 12; s++) B.schlauch([0, 1, 2].map((j) => um((s * 2 + j) / N * Math.PI * 2, 0)), () => dick, s % 2 ? WEISS : SCHLUESSEL, () => 1, 8);
  for (const [w, n] of [[0.5, 5], [0.1, 3]]) { const p = um(w); for (let s = 0; s < n; s++) B.schlauch([p.clone().add(V(0.004 * s, -dick * 1.5 * s, dick * 0.5)), p.clone().add(V(0.004 * s + 0.004, -dick * 1.5 * (s + 1), dick * 0.5))], () => dick * 0.85, s % 2 ? WEISS : SCHLUESSEL, () => 1, 7); }
  return B.fertig();
}
// Große Schaumstoffhand mit Zeigefinger: von p aus in Richtung d
export function handNetz(p, d, s) {
  const B = new Bau(), q = p.clone().addScaledVector(d, s * 0.55); B.kugel(q, s, SCHLUESSEL, [0.9, 0.9, 0.9]);
  B.schlauch([0, 0.35, 0.7, 1].map((u) => q.clone().addScaledVector(d, s * (0.4 + 2 * u))), (u) => s * (u > 0.95 ? 0.22 : 0.42), SCHLUESSEL, () => 1, 9);
  B.schlauch([0, 0.5, 1].map((u) => p.clone().addScaledVector(d, -s * 0.5 + s * 0.35 * u)), () => s * 0.62, WEISS, () => 1, 10);
  return B.fertig();
}
