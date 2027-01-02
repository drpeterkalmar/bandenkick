// Frisuren, Brillen und Brauen der Kuscheltiere (src/aussehen.js): je Figur EIN kleines Netz am Kopfknochen, aus der
// vermessenen Kopfform der Ruhepose gebaut (vorne = +z, oben = +y, Meter). Farben stecken in den Eckpunkten.
import * as THREE from 'three';
import { schluesselRng } from '../aussehen.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _c = new THREE.Color(), _d = new THREE.Color();
const FELL = 0.035; // so weit steht das Fell am Kopf etwa über der Haut

// Kopfform: pts = Punkte, die am Kopfknochen hängen (ohne Ohren und Augen) → { m: Mitte, r(dir): Abstand der Oberfläche }
export function kopfForm(pts, augen) {
  const ay = augen.length ? augen[0].y : -Infinity, oben = pts.filter((p) => p.y > ay), b = new THREE.Box3().setFromPoints(oben.length > 20 ? oben : pts), m = b.getCenter(V()); if (augen.length) m.y = ay; // Mitte auf Augenhöhe, nur aus dem Schädel darüber: Rüssel und Schnauze zählen nicht
  const q = pts.map((p) => { const d = p.clone().sub(m), l = d.length(); return { d: d.divideScalar(l || 1), l }; });
  const r = (dir) => { const l = q.filter((x) => x.d.dot(dir) > 0.955).map((x) => x.l).sort((x, y) => x - y); if (l.length) return l[Math.floor(l.length * 0.55)]; let nah = -2, e = 0; for (const x of q) { const k = x.d.dot(dir); if (k > nah) { nah = k; e = x.l; } } return e; }; // Median: Ohransätze zählen nicht
  const R = (r(V(0, 1, 0)) + r(V(1, 0, 0)) + r(V(-1, 0, 0)) + r(V(0, 0, -1))) / 4;
  // Ring um den Kopf in dieser Höhe (Grad), gleichmäßig eng: Ausreißer an Ohren und Schnauze abgeschnitten
  const reif = (hoch, n, plus) => { const d = Array.from({ length: n }, (_, k) => richt(hoch, 360 * k / n)), l = d.map(r), s = l.slice().sort((a, b) => a - b), q = s[Math.floor(n * 0.4)]; const e = l.map((x) => Math.min(Math.max(x, q * 0.93), q * 1.07)); return Array.from({ length: n + 1 }, (_, k) => { const i = k % n; return m.clone().addScaledVector(d[i], (e[i] * 2 + e[(i + 1) % n] + e[(i + n - 1) % n]) / 4 + plus); }); };
  return { m, r, augen, R, reif };
}
export class Bau {
  constructor() { this.spitz = null; this.p = []; this.n = []; this.c = []; this.i = []; }
  punkt(p, n, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); return this.p.length / 3 - 1; }
  // Schlauch entlang der Punkte, dick(u) = Halbmesser, ton(u) = Helligkeit
  schlauch(bahn, dick, farbe, ton = () => 1, ecken = 6) {
    const ringe = []; let quer = V(1, 0, 0);
    bahn.forEach((p, k) => {
      const t = bahn[Math.min(k + 1, bahn.length - 1)].clone().sub(bahn[Math.max(k - 1, 0)]).normalize(); if (Math.abs(t.dot(quer)) > 0.9) quer = V(0, 0, 1);
      const a = quer.clone().sub(t.clone().multiplyScalar(t.dot(quer))).normalize(), b = t.clone().cross(a), u = k / (bahn.length - 1), d = dick(u); quer = a;
      _c.setHex(farbe); if (this.spitz && farbe === this.spitz[0]) _c.lerp(_d.setHex(this.spitz[1]), Math.min(1, Math.max(0, u * 1.7 - 0.6))); _c.multiplyScalar(ton(u)); const ring = [];
      for (let e = 0; e < ecken; e++) { const w = e / ecken * Math.PI * 2, n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); ring.push(this.punkt(p.clone().addScaledVector(n, d), n, _c)); }
      ringe.push(ring);
    });
    for (let k = 0; k + 1 < ringe.length; k++) for (let e = 0; e < ecken; e++) { const f = (e + 1) % ecken, [a, b, c, d] = [ringe[k][e], ringe[k][f], ringe[k + 1][e], ringe[k + 1][f]]; this.i.push(a, b, c, b, d, c); }
  }
  // Strähne: von p in Richtung d, biegt sich nach zug
  straehne(p, d, lang, dick, farbe, zug = V(0, -0.3, 0), stufen = 5) {
    const bahn = []; for (let k = 0; k <= stufen; k++) { const u = k / stufen; bahn.push(p.clone().addScaledVector(d, lang * u).addScaledVector(zug, lang * u * u)); }
    this.schlauch(bahn, (u) => dick * (u > 0.98 ? 0.06 : (0.75 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.25))) * (1 - 0.55 * u * u)), farbe, (u) => 0.7 + 0.45 * u);
  }
  kugel(p, r, farbe, s = [1, 1, 1], ton = 1) {
    const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position; _c.setHex(farbe);
    for (let k = 0; k < q.count; k++) { const n = V().fromBufferAttribute(q, k); this.i.push(this.punkt(V(n.x * s[0], n.y * s[1], n.z * s[2]).multiplyScalar(r).add(p), n, _c.clone().multiplyScalar(ton * (0.82 + 0.25 * n.y)))); } g.dispose();
  }
  fertig() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
// Richtung auf dem Kopf: hoch = Grad über dem Scheitelrand (90 = Scheitel), seite = Grad um die Hochachse (0 = Gesicht, 90 = links)
export const richt = (hoch, seite) => { const h = hoch * Math.PI / 180, s = seite * Math.PI / 180; return V(Math.sin(s) * Math.cos(h), Math.sin(h), Math.cos(s) * Math.cos(h)); };

export function haarNetz(K, A, B = new Bau()) {
  B.spitz = A.haar2 != null ? [A.haar, A.haar2] : null; const r = schluesselRng(A.samen), R = K.R, h = A.haar, auf = (d, plus = 0) => K.m.clone().addScaledVector(d, K.r(d) + plus), z = (a, b) => a + (b - a) * r();
  const D = R * 0.13, S = FELL * 0.7; // Grunddicke einer Strähne, Ansatz im Fell
  // Haarkappe: Strähnen vom Scheitel nach außen, dicht am Kopf
  const kappe = (n, tief) => { for (let k = 0; k < n; k++) { const s = 360 * k / n + 10, vorn = Math.cos(s * Math.PI / 180) > 0.5, bis = vorn ? 52 : 90 - tief * 1.5, bahn = []; for (let q = 0; q <= 5; q++) bahn.push(auf(richt(88 - (88 - bis) * q / 5, s), S + R * 0.03 * (1 - q / 5))); B.schlauch(bahn, (u) => D * 1.6 * (u > 0.98 ? 0.15 : 0.7 + 0.5 * Math.sin(Math.PI * u * 0.8)), h, (u) => 0.78 + 0.3 * u); } B.kugel(auf(V(0, 1, 0), S - R * 0.03), R * 0.26, h, [1, 0.4, 1], 0.95); };
  const ring = (p, rr, dick, farbe, n = 16) => B.schlauch(Array.from({ length: n + 1 }, (_, k) => { const w = k / n * Math.PI * 2; return p.clone().add(V(Math.cos(w) * rr, 0, Math.sin(w) * rr)); }), () => dick, farbe);
  switch (A.frisur) {
    case 'afro': for (let k = 0; k < 46; k++) { const u = (k + 0.5) / 46, d = richt(90 - 66 * Math.sqrt(u), k * 137.5); if (d.z > 0.5) continue; B.kugel(auf(d, FELL + R * 0.2), R * z(0.27, 0.33), h, [1, 1, 1], z(0.85, 1.08)); } break;
    case 'zopf': { kappe(16, 34); const d = richt(48, 180), p = auf(d, FELL + R * 0.08); ring(p, R * 0.13, R * 0.07, A.extraFarbe, 12); for (let k = 0; k < 11; k++) B.straehne(p, V(z(-0.25, 0.25), z(0.35, 0.7), -1).normalize(), R * z(0.95, 1.2), D * 1.6, h, V(z(-0.1, 0.1), -1.1, 0.1), 7); break; }
    case 'tolle': kappe(16, 30); for (let k = 0; k < 24; k++) { const reihe = k % 3, s = (Math.floor(k / 3) - 3.5) * 11 + reihe * 3, b = auf(richt(60 + reihe * 9, s), S), l = R * z(0.5, 0.6) * (1 - reihe * 0.1), bahn = []; for (let q = 0; q <= 7; q++) { const u = q / 7, w = -0.5 + u * 3.5; bahn.push(b.clone().add(V(b.x * 0.5 * u, l * (0.95 * Math.sin(u * 2.1)), l * (0.62 * (Math.cos(w - 1.2) - Math.cos(1.7)) - 0.25 * u)))); } B.schlauch(bahn, (u) => D * (u > 0.98 ? 0.08 : 0.95 - 0.35 * u), h, (u) => 0.68 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 0.9))); } break;
    case 'topf': for (let k = 0; k < 30; k++) { const s = k * 12, vorn = Math.cos(s * Math.PI / 180) > 0.55, bis = vorn ? 30 : 8, bahn = []; for (let q = 0; q <= 6; q++) bahn.push(auf(richt(88 - (88 - bis) * q / 6, s), FELL + R * 0.05)); B.schlauch(bahn, (u) => D * 1.15 * (u > 0.98 ? 0.6 : 0.45 + 0.65 * u), h, (u) => 0.95 + 0.15 * Math.sin(k * 2.4) - 0.1 * u); } B.kugel(auf(V(0, 1, 0), FELL), R * 0.3, h, [1, 0.3, 1], 0.95); break;
    case 'rasta': kappe(14, 30); for (let k = 0; k < 22; k++) { const s = 55 + k * 11.4, o = 30 + 16 * (k % 2), p = auf(richt(o, s), FELL * 0.8), a = V(p.x - K.m.x, 0, p.z - K.m.z).normalize(), l = R * z(0.85, 1.1), bahn = []; for (let q = 0; q <= 6; q++) { const u = q / 6; bahn.push(p.clone().addScaledVector(a, R * 0.34 * Math.sin(u * 1.9)).add(V(0, R * 0.1 * Math.sin(u * Math.PI) - l * u * u, 0))); } B.schlauch(bahn, (u) => D * (u > 0.98 ? 0.55 : 0.8 + 0.09 * Math.sin(u * 40)), h, (u) => 0.8 + 0.25 * u); B.kugel(bahn[6], D * 1.0, k % 3 ? h : A.extraFarbe); } break;
    case 'puschel': for (const s of [-1, 1]) { const p = auf(richt(56, s * 52), FELL + R * 0.2); for (let k = 0; k < 12; k++) { const u = (k + 0.5) / 12, w = k * 2.4, y = 1 - 2 * u, q = Math.sqrt(1 - y * y); B.kugel(p.clone().add(V(Math.cos(w) * q, y, Math.sin(w) * q).multiplyScalar(R * 0.17)), R * 0.17, h, [1, 1, 1], z(0.88, 1.08)); } ring(auf(richt(56, s * 52), FELL + R * 0.02), R * 0.16, R * 0.05, A.extraFarbe, 12); } break;
    case 'federn': for (let k = 0; k < 5; k++) { const s = (k - 2) * 17, p = auf(richt(72, 180), FELL), d = V(Math.sin(s * Math.PI / 180), 1, -0.25).normalize(), f = k % 2 ? A.extraFarbe : h, l = R * (1.05 - Math.abs(k - 2) * 0.13); for (let q = 0; q < 3; q++) B.straehne(p.clone().add(V((k - 2) * R * 0.1 + (q - 1) * R * 0.045, 0, 0)), d, l * (q === 1 ? 1 : 0.86), D * 1.1, f, V(0, 0, -0.25)); } B.schlauch(K.reif(40, 24, FELL * 0.7), () => R * 0.12, A.extraFarbe); break;
    case 'iro': for (let k = 0; k < 12; k++) { const u = k / 11, d = richt(52 + 128 * u, 0); for (const s of [-1, 1]) B.straehne(auf(d, S - 0.02).add(V(s * D * 0.5, 0, 0)), d.clone().add(V(s * 0.05, 0.2, 0)).normalize(), R * (0.5 + 0.22 * Math.sin(Math.PI * u)) * z(0.92, 1.08), D * 1.15, h, V(0, 0.05, -0.22)); } break;
    case 'stachel': for (let k = 0; k < 30; k++) { const u = (k + 0.5) / 30, d = richt(90 - 52 * Math.sqrt(u), k * 137.5); if (d.z > 0.5) continue; B.straehne(auf(d, S - 0.02), d, R * z(0.42, 0.55), D * 1.35, h, V(0, 0.12, 0)); } break;
    case 'schopf': for (let k = 0; k < 9; k++) { const s = (k - 4) * 13, d = richt(74, s); B.straehne(auf(d, S - 0.02), richt(84, s), R * z(0.55, 0.7), D * 1.5, h, V(Math.sin(s * 0.03) * 0.25, 0, 0.7)); }
      for (let k = 0; k < 8; k++) { const d = richt(80, 90 + k * 26); B.straehne(auf(d, S - 0.02), richt(50, 90 + k * 26), R * z(0.4, 0.5), D * 1.4, h, V(0, -0.2, 0)); } break;
    case 'locken': for (let k = 0; k < 40; k++) { const u = (k + 0.5) / 40, d = richt(90 - 58 * Math.sqrt(u), k * 137.5); if (d.z > 0.55) continue; B.kugel(auf(d, FELL + R * 0.05), R * z(0.17, 0.23), h, [1, 1, 1], z(0.85, 1.1)); } break;
    case 'zoepfe': kappe(14, 40); for (const s of [-1, 1]) { const d = richt(34, s * 72), p = auf(d, FELL + R * 0.06); B.kugel(p, R * 0.16, A.extraFarbe); for (let k = 0; k < 8; k++) B.straehne(p, V(s * z(0.5, 0.75), z(0, 0.35), z(0, 0.35)).normalize(), R * z(0.7, 0.85), D * 1.6, h, V(-s * 0.1, -1.15, 0.05)); } break;
    case 'dutt': { const p = auf(richt(80, 0), FELL + R * 0.26); kappe(14, 34); B.kugel(p, R * 0.34, h, [1, 0.95, 1]); for (let k = 0; k < 9; k++) { const w = k * 40 * Math.PI / 180; B.kugel(p.clone().add(V(Math.cos(w) * R * 0.17, R * 0.1 * (k % 2 ? 1 : -0.4), Math.sin(w) * R * 0.17)), R * 0.2, h, [1, 1, 1], 0.9 + 0.12 * (k % 2)); }
      B.schlauch(Array.from({ length: 17 }, (_, k) => { const w = k / 16 * Math.PI * 2; return p.clone().add(V(Math.cos(w) * R * 0.25, -R * 0.24, Math.sin(w) * R * 0.25)); }), () => R * 0.06, A.extraFarbe); break; }
    case 'pony': kappe(16, 24); for (let k = 0; k < 13; k++) { const s = (k - 6) * 11, bahn = []; for (let q = 0; q <= 5; q++) bahn.push(auf(richt(76 - q * 8.6 * z(0.92, 1.05), s * (1 + q * 0.05)), FELL + R * 0.05)); B.schlauch(bahn, (u) => D * 1.45 * (u > 0.98 ? 0.1 : 1 - 0.45 * u * u), h, (u) => 0.72 + 0.4 * u); } break;
    case 'wuschel': kappe(12, 30); for (let k = 0; k < 40; k++) { const u = (k + 0.5) / 40, d = richt(90 - 48 * Math.sqrt(u), k * 137.5); if (d.z > 0.6) continue; B.straehne(auf(d, S - 0.015), d.clone().add(V(z(-0.4, 0.4), z(0, 0.5), z(-0.4, 0.4))).normalize(), R * z(0.36, 0.52), D * 1.5, h, V(z(-0.4, 0.4), z(-0.5, 0), z(-0.4, 0.4))); } break;
    case 'schleife': { const s = r() < 0.5 ? -1 : 1, p = auf(richt(64, s * 34), FELL + R * 0.08), f = A.extraFarbe; B.kugel(p, R * 0.1, f, [1, 1, 1], 0.8); for (const q of [-1, 1]) { B.kugel(p.clone().add(V(q * R * 0.27, R * 0.06, 0)), R * 0.27, f, [1, 0.72, 0.34]); B.straehne(p, V(q * 0.45, -0.75, 0.35).normalize(), R * 0.3, D * 0.8, f, V(0, 0, 0.3)); } break; }
  }
  const [a, b] = K.augen;
  if (a && b) {
    const mitte = a.clone().add(b).multiplyScalar(0.5), ab = a.distanceTo(b), vor = (p, x) => { const d = p.clone().sub(K.m).normalize(); return p.clone().addScaledVector(d, x); };
    if (A.extra === 'brille') { const rr = Math.min(ab * 0.44, R * 0.3), ziel = Math.max(...[a, b].map((e) => e.z)) + R * 0.12, innen = []; // beide Gläser in einer Ebene vor dem Fell
      for (const e of [a, b]) { const s = Math.sign(e.x - mitte.x) || 1, c = V(e.x, e.y, ziel), n = V(s * 0.22, 0, 1).normalize(), q = V(0, 1, 0).cross(n).normalize(), ring = [];
        for (let k = 0; k <= 20; k++) { const w = k / 20 * Math.PI * 2; ring.push(c.clone().addScaledVector(q, Math.cos(w) * rr).add(V(0, Math.sin(w) * rr, 0))); } B.schlauch(ring, () => R * 0.05, A.extraFarbe, () => 1, 6); innen.push(c.clone().addScaledVector(q, -s * rr)); }
      B.schlauch([0, 0.25, 0.5, 0.75, 1].map((u) => innen[0].clone().lerp(innen[1], u).add(V(0, R * 0.05 * Math.sin(Math.PI * u), R * 0.09 * Math.sin(Math.PI * u)))), () => R * 0.034, A.extraFarbe, () => 1, 6); }
    if (A.extra === 'sonnenbrille') { const rr = Math.min(ab * 0.46, R * 0.32), zz = Math.max(a.z, b.z) + R * 0.13; for (const e of [a, b]) { const s = Math.sign(e.x - mitte.x) || 1; B.kugel(V(e.x + s * rr * 0.06, e.y, zz), rr, 0x14161c, [1.02, 0.82, 0.2]); B.kugel(V(e.x - rr * 0.3, e.y + rr * 0.32, zz + R * 0.055), rr * 0.16, 0xdfe8f2, [1.5, 0.6, 0.3]); B.schlauch([V(e.x + s * rr * 0.9, e.y + rr * 0.2, zz - R * 0.05), auf(richt(4, s * 62), FELL), auf(richt(8, s * 88), FELL)], () => R * 0.035, A.extraFarbe); }
      B.schlauch([-1, -0.5, 0, 0.5, 1].map((u) => V(mitte.x + u * (ab / 2 + rr), mitte.y + rr * (0.5 - 0.06 * u * u), zz + R * 0.02)), () => R * 0.045, A.extraFarbe); }
    if (A.extra === 'schnurrbart') { const q = mitte.clone().add(V(0, -ab * 0.34, 0)).sub(K.m).normalize(), p = auf(q, R * 0.24), f = A.fell != null && ((A.fell >> 16) + ((A.fell >> 8) & 255) + (A.fell & 255)) / 3 < 110 ? 0xf1e9d8 : 0x3a2414; for (const s of [-1, 1]) B.schlauch([0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => p.clone().add(V(s * ab * 0.95 * u, ab * (-0.26 * Math.sin(Math.PI * u * 0.85) + 0.42 * u * u * u), -ab * 0.16 * u * u))), (u) => R * 0.14 * (u > 0.98 ? 0.08 : 0.8 + 0.3 * Math.sin(Math.PI * u) - 0.55 * u * u), f); }
    if (A.extra === 'herzen') for (const e of [a, b]) { const s = Math.sign(e.x - mitte.x) || 1, d = e.clone().add(V(s * ab * 0.42, -ab * 0.42, 0)).sub(K.m).normalize(), p = auf(d, R * 0.15), t = V(d.z, 0, -d.x).normalize(); for (const q of [-1, 1]) B.kugel(p.clone().addScaledVector(t, q * R * 0.07).add(V(0, R * 0.045, 0)), R * 0.1, 0xe2405f, [1, 1, 1]); B.kugel(p.clone().add(V(0, -R * 0.045, 0)), R * 0.09, 0xe2405f, [1, 1.1, 1]); }
    if (A.extra === 'brauen') { const w = z(-0.25, 0.35); for (const e of [a, b]) { const s = Math.sign(e.x - mitte.x) || 1, bahn = []; for (let k = 0; k <= 4; k++) { const u = k / 4 - 0.5, p = e.clone().add(V(s * u * ab * 0.42, ab * 0.3 + (0.02 - u * u * 0.12 + s * 0 + u * w * 0.25) * ab, 0)); const d = p.sub(K.m).normalize(); bahn.push(auf(d, 0.02)); } B.schlauch(bahn, (u) => R * 0.05 * (0.55 + 0.6 * Math.sin(Math.PI * u)), h, () => 0.55); } }
  }
  return B.p.length ? B.fertig() : null;
}
