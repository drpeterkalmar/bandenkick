// Berge der Stadien (Peter 02.01.2027: „mach die Umgebung … eines … Designs würdig“): Bergkörper mit Graten, Rinnen und Farbschichten statt
// Kugeln und Vielflächnern. Alles gerechnet, fertig gefärbt (position, normal, color) für Bau.fertig() in stadien.js.
import * as THREE from 'three';
const fr = (x) => x - Math.floor(x), h2 = (x, y, s) => fr(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453), gl = (t) => t * t * (3 - 2 * t), mi = (a, b, t) => a + (b - a) * t;
// Rauschen; in x nach px Schritten nahtlos (Winkel rundum)
function rausch(x, y, s, px) { const i = Math.floor(x), j = Math.floor(y), u = gl(x - i), v = gl(y - j), m = (k) => ((k % px) + px) % px; return mi(mi(h2(m(i), j, s), h2(m(i + 1), j, s), u), mi(h2(m(i), j + 1, s), h2(m(i + 1), j + 1, s), u), v); }
const grat = (w, q, s, n) => { let a = 0.6, v = 0; for (let o = 0; o < 3; o++) { const k = n << o; v += a * (1 - Math.abs(2 * rausch(w * k, q * (1.5 + o * 2), s + o * 9, k) - 1)); a *= 0.5; } return v; }; // 0 … ≈ 1,05
const C = (f) => new THREE.Color(f);
// profil(q): Höhe 0…1 am Abstand q (0 Mitte, 1 Fuß); farben: [[Höhe, Farbe], …]; teil(w, q) → Lava −1…1 (> 0 = Lava)
export function berg({ x = 0, y = 0, z = 0, r, h, sx = 1, sz = 1, seed = 1, seg = 44, ringe = 14, grate = 5, schroff = 0.5, profil = (q) => Math.pow(1 - q, 1.25), farben, lava = null, glut = null }) {
  const F = farben.map(([k, f]) => [k, C(f)]), N = (ringe + 1) * (seg + 1), P = new Float32Array(N * 3), K = new Float32Array(N * 3), LV = new Float32Array(N), idx = [], c = new THREE.Color();
  for (let i = 0; i <= ringe; i++) for (let j = 0; j <= seg; j++) {
    const q = i / ringe, w = (j % seg) / seg, n = i * (seg + 1) + j, g = i ? grat(w, q, seed, grate) : 0.5, huelle = Math.sin(Math.PI * Math.min(1, q * 1.02)), rad = r * q * (1 + 0.22 * (rausch(w * 6, 3, seed + 40, 6) - 0.5) * q);
    const lv = lava ? lava(w, q) : -1, hk = Math.max(0, profil(q) + schroff * (g - 0.55) * huelle * 0.55 - Math.max(0, lv) * 0.02), a = w * Math.PI * 2;
    P.set([x + Math.cos(a) * rad * sx, y + hk * h, z + Math.sin(a) * rad * sz], n * 3); LV[n] = lv;
    const k = hk + (rausch(w * 24, q * 9, seed + 7, 24) - 0.5) * 0.16; let m = 0; while (m < F.length - 2 && k > F[m + 1][0]) m++;
    c.copy(F[m][1]).lerp(F[m + 1][1], Math.max(0, Math.min(1, (k - F[m][0]) / Math.max(1e-3, F[m + 1][0] - F[m][0])))).multiplyScalar(0.62 + 0.5 * g); // Rinnen dunkler, Grate heller
    if (lava && lv <= 0) c.lerp(C(glut || '#ff5a1c'), 0.55 * Math.pow(Math.max(0, 1 + lv), 2)); // Schein auf dem Fels neben der Lava
    K.set([c.r, c.g, c.b], n * 3);
    if (i < ringe && j < seg) { const b = n + seg + 1; idx.push(n, n + 1, b, n + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(idx); g.computeVertexNormals();
  const no = g.attributes.normal; for (let i = 0; i <= ringe; i++) { const a = i * (seg + 1), b = a + seg; for (const e of ['X', 'Y', 'Z']) { const v = (no['get' + e](a) + no['get' + e](b)) / 2; no['set' + e](a, v); no['set' + e](b, v); } }
  if (!lava) return { fels: g.toNonIndexed(), glut: null };
  // Lava liegt im Hang: dieselben Dreiecke, aber selbst leuchtend (Rand dunkle Kruste, Mitte hell)
  const A = [], B = []; for (let t = 0; t < idx.length; t += 3) (LV[idx[t]] + LV[idx[t + 1]] + LV[idx[t + 2]] > 0 ? B : A).push(idx[t], idx[t + 1], idx[t + 2]);
  const fels = g.clone(); fels.setIndex(A); const gg = g.clone(), kk = gg.attributes.color, S = [[0, C('#6b1606')], [0.3, C('#e8420c')], [0.65, C('#ff8a1e')], [1, C('#ffdc78')]];
  for (let n = 0; n < N; n++) { const v = Math.max(0, Math.min(1, LV[n])); let m = 0; while (m < 2 && v > S[m + 1][0]) m++; c.copy(S[m][1]).lerp(S[m + 1][1], (v - S[m][0]) / (S[m + 1][0] - S[m][0])); kk.setXYZ(n, c.r, c.g, c.b); }
  gg.setIndex(B); return { fels: fels.toNonIndexed(), glut: B.length ? gg.toNonIndexed() : null };
}
// Tafelberg: steile Wand, ebene Kuppe
export const TAFEL = (q) => (q < 0.5 ? 1 - 0.06 * q : q < 0.66 ? 0.97 - (q - 0.5) / 0.16 * 0.55 : 0.42 * Math.pow((1 - q) / 0.34, 1.3));
// Vulkan: Kraterrand bei q = 0,13, Ströme verschieden breit und lang, gewunden
export const KRATER = (q) => (q < 0.13 ? 0.8 + 0.2 * Math.pow(q / 0.13, 2) : Math.pow((1 - q) / 0.87, 1.55));
export function stroeme(liste) {
  return (w, q) => { if (q < 0.1) return 1 - q * 4; let best = -1;
    for (const [w0, breit, lang, ph] of liste) { const m = w0 + Math.sin(q * 9 + ph) * 0.018 + Math.sin(q * 21 + ph * 2) * 0.007; let d = Math.abs(w - m); d = Math.min(d, 1 - d); const b = breit * (0.75 + 0.35 * Math.sin(q * 13 + ph)) * (q > lang ? Math.max(0, 1 - (q - lang) * 9) : 1); best = Math.max(best, b > 0.001 ? 1 - d / b : -1); }
    return Math.max(-1, best); };
}
