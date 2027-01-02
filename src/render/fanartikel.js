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
// (Spieler, Peter 02.01.2027: „Accessoires … abwechslungsreicher“): B = gemeinsames Netz mit der Frisur, f1/f2 = eigene Farben statt Vereinsfarbe
export function hutNetz(K, art, B = new Bau(), f1 = SCHLUESSEL, f2 = WEISS) {
  B.spitz = null; const R = K.R, auf = (d, plus) => K.m.clone().addScaledVector(d, K.r(d) + plus), N = 20, c = new THREE.Color();
  const haube = (rand, dick, farbe, hoch = 0) => { // Kuppel vom Scheitel bis rand Grad, glatt über den Kopf gezogen
    const h = Math.max(...Array.from({ length: N }, (_, k) => K.r(richt(rand, 360 * k / N)))), ringe = [];
    for (let q = 0; q <= 7; q++) ringe.push(Array.from({ length: N }, (_, k) => { const g = 90 - (90 - rand) * q / 7, d = richt(g, 360 * k / N); c.setHex(farbe(q, k)); return B.punkt(K.m.clone().addScaledVector(d, Math.max(K.r(d), 0.9 * h) + dick).add(V(0, hoch * R * Math.sin((g - rand) / (90 - rand) * Math.PI / 2), 0)), d, c); }));
    for (let q = 0; q < 7; q++) for (let k = 0; k < N; k++) { const l = (k + 1) % N, [a, b, e, f] = [ringe[q][k], ringe[q][l], ringe[q + 1][k], ringe[q + 1][l]]; B.i.push(a, e, b, b, e, f); }
  };
  const band = (g, dick, farbe, plus) => B.schlauch(K.reif(g, N, plus * (f1 === SCHLUESSEL ? 1 : 0.8)), () => dick, farbe, () => 1, 7);
  const rohr = (unten, achse, r0, r1, h, stufen, farbe) => { for (let q = 0; q < stufen; q++) { const u = q / stufen, v = (q + 1) / stufen; B.schlauch([unten.clone().addScaledVector(achse, h * u), unten.clone().addScaledVector(achse, h * v)], (t) => r0 + (r1 - r0) * (u + (v - u) * t), farbe(q), () => 1, 16); } };
  switch (art) {
    case 'muetze': haube(24, FELL + 0.02, (q) => (q === 3 || q === 4 ? f2 : f1), 0.42); band(23, R * 0.13, f2, FELL + 0.01); B.kugel(auf(V(0, 1, 0), FELL + R * 0.6), R * 0.27, f2); break;
    case 'kappe': { haube(26, FELL + 0.015, () => f1, 0.26); B.kugel(auf(V(0, 1, 0), FELL + R * 0.29), R * 0.08, f2); const p = auf(richt(27, 0), FELL + R * 0.24); B.kugel(p, R * 0.7, f2, [1, 0.12, 0.95]); B.kugel(auf(richt(46, 0), FELL + R * 0.2), R * 0.2, f2, [1, 1, 0.5]); break; }
    case 'stirnband': band(23, R * 0.1, f1, FELL); band(29, R * 0.07, f2, FELL); band(35, R * 0.1, f1, FELL); break;
    case 'hut': { const p = auf(V(0, 1, 0), -R * 0.16); rohr(p.clone().add(V(0, -0.015, 0)), V(0, 1, 0), R * 1.02, R * 1.02, 0.03, 1, () => f1); B.kugel(p, R * 1.02, f1, [1, 0.06, 1]); rohr(p, V(0, 1, 0), R * 0.68, R * 0.8, R * 1.05, 4, (q) => (q % 2 ? f2 : f1)); B.kugel(p.clone().add(V(0, R * 1.05, 0)), R * 0.8, f2, [1, 0.05, 1]); break; }
    case 'krone': { const p = auf(V(0, 1, 0), R * 0.02); rohr(p, V(0, 1, 0), R * 0.56, R * 0.6, R * 0.26, 1, () => 0xe8b62c); for (let k = 0; k < 8; k++) { const w = k * Math.PI / 4, q = p.clone().add(V(Math.cos(w) * R * 0.58, R * 0.24, Math.sin(w) * R * 0.58)); B.schlauch([q, q.clone().add(V(Math.cos(w) * R * 0.05, R * 0.3, Math.sin(w) * R * 0.05))], (u) => R * 0.16 * (1 - 0.9 * u), 0xe8b62c); B.kugel(q.clone().add(V(Math.cos(w) * R * 0.05, R * 0.32, Math.sin(w) * R * 0.05)), R * 0.06, f1); } break; }
    case 'kopfhoerer': B.schlauch(Array.from({ length: 15 }, (_, k) => { const w = Math.PI * k / 14; return auf(V(Math.cos(w), Math.sin(w), 0), FELL + R * 0.06); }), () => R * 0.075, 0x2a2c33); for (const s of [-1, 1]) { const p = auf(V(s, 0, 0), FELL + R * 0.03); B.kugel(p, R * 0.34, f1, [0.42, 1, 1]); B.kugel(p.clone().add(V(s * R * 0.12, 0, 0)), R * 0.2, 0x2a2c33, [0.35, 1, 1]); } break;
    case 'blumen': for (let k = 0; k < 11; k++) { const d = richt(38, 360 * k / 11), p = K.reif(38, 11, FELL * 0.8)[k], q = V(d.z, 0, -d.x).normalize(), o = q.clone().cross(d).normalize(), f = [f1, f2, 0xf2c230][k % 3]; for (let e = 0; e < 5; e++) { const w = e * Math.PI * 0.4; B.kugel(p.clone().addScaledVector(q, Math.cos(w) * R * 0.1).addScaledVector(o, Math.sin(w) * R * 0.1), R * 0.08, f); } B.kugel(p.clone().addScaledVector(d, R * 0.05), R * 0.065, f === 0xf2c230 ? 0x7a4a1c : 0xf2c230); } band(38, R * 0.05, 0x3f8a3a, FELL); break;
    case 'zauber': { const a = V(0.1, 1, -0.12).normalize(), p = auf(a, -R * 0.14); B.kugel(p, R * 1.08, f1, [1, 0.07, 1]); rohr(p, a, R * 0.72, R * 0.05, R * 1.5, 1, () => f1); B.schlauch(Array.from({ length: 17 }, (_, k) => { const w = k / 16 * Math.PI * 2; return p.clone().addScaledVector(a, R * 0.1).add(V(Math.cos(w) * R * 0.7, 0, Math.sin(w) * R * 0.7)); }), () => R * 0.07, f2); break; }
    case 'party': { const a = V(0.12, 1, 0).normalize(), p = auf(a, -R * 0.18); rohr(p, a, R * 0.52, R * 0.06, R * 1.15, 5, (q) => (q % 2 ? f2 : f1)); B.kugel(p.clone().addScaledVector(a, R * 1.17), R * 0.16, f2); break; }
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
// Halsschmuck der Spieler: Schal, Halstuch, Fliege, Kette, Glöckchen (eine Farbe je Spieler, nicht die Vereinsfarbe)
export function halsSchmuck(art, hals, r, dick, f1, f2 = WEISS) {
  const B = new Bau(), rm = Math.max(...Array.from({ length: 12 }, (_, k) => Math.min(r(k * Math.PI / 6), 1.25 * r(Math.PI)))), um = (w, y = 0, plus = 0) => { const q = 0.5 * (r(w) + rm) + dick * 0.55 + plus; return V(Math.sin(w) * q, y + dick * 0.25, Math.cos(w) * q).add(hals); }, kreis = (d, f, y = 0) => B.schlauch(Array.from({ length: 25 }, (_, k) => um(k / 24 * Math.PI * 2, y)), () => d, f, () => 1, 8), vorn = (y, plus) => um(0, y, plus);
  switch (art) {
    case 'schal': for (let s = 0; s < 12; s++) B.schlauch([0, 1, 2].map((j) => um((s * 2 + j) / 24 * Math.PI * 2)), () => dick * 0.9, s % 2 ? f2 : f1, () => 1, 8); { const p = um(0.5); for (let s = 0; s < 4; s++) B.schlauch([p.clone().add(V(0, -dick * 1.4 * s, dick * 0.5)), p.clone().add(V(0, -dick * 1.4 * (s + 1), dick * 0.5))], () => dick * 0.8, s % 2 ? f2 : f1, () => 1, 7); } break;
    case 'halstuch': kreis(dick * 0.75, f1); for (let q = 0; q < 12; q++) { const u = q / 11, b = 0.85 * (1 - u) + 0.04; B.schlauch([-1, -0.5, 0, 0.5, 1].map((e) => um(e * b, -dick * 3.4 * u, dick * 0.2)), () => dick * 0.36, q === 9 ? f2 : f1, () => 1, 6); } { const p = um(Math.PI, 0, dick * 0.5); B.kugel(p, dick * 0.8, f1); for (const e of [-1, 1]) B.kugel(p.clone().add(V(e * dick * 1.1, -dick * 0.9, 0)), dick * 0.75, f1, [0.7, 1.4, 0.4]); } break;
    case 'fliege': { kreis(dick * 0.25, f1); const p = vorn(0, dick * 0.55); B.kugel(p, dick * 0.6, f2); for (const s of [-1, 1]) { B.kugel(p.clone().add(V(s * dick * 1.5, 0, 0)), dick * 1.3, f1, [1, 0.8, 0.45]); B.kugel(p.clone().add(V(s * dick * 2.35, 0, 0)), dick * 1.1, f1, [0.6, 1.15, 0.45]); } break; }
    case 'kette': kreis(dick * 0.16, f2); for (let k = 0; k < 18; k++) { const w = k / 18 * Math.PI * 2; B.kugel(um(w, -dick * 0.45 * (1 + Math.cos(w)), dick * 0.25), dick * 0.58, k % 2 ? f1 : f2); } break;
    case 'gloeckchen': { kreis(dick * 0.4, f1); const p = vorn(-dick * 0.8, dick * 0.45); B.kugel(p, dick * 1.1, 0xe8b62c); B.kugel(p.clone().add(V(0, -dick * 0.45, dick * 0.88)), dick * 0.26, 0x3a2a12); break; }
  }
  return B.p.length ? B.fertig() : null;
}
// Große Schaumstoffhand mit Zeigefinger: von p aus in Richtung d
export function handNetz(p, d, s) {
  const B = new Bau(), q = p.clone().addScaledVector(d, s * 0.55); B.kugel(q, s, SCHLUESSEL, [0.9, 0.9, 0.9]);
  B.schlauch([0, 0.35, 0.7, 1].map((u) => q.clone().addScaledVector(d, s * (0.4 + 2 * u))), (u) => s * (u > 0.95 ? 0.22 : 0.42), SCHLUESSEL, () => 1, 9);
  B.schlauch([0, 0.5, 1].map((u) => p.clone().addScaledVector(d, -s * 0.5 + s * 0.35 * u)), () => s * 0.62, WEISS, () => 1, 10);
  return B.fertig();
}
