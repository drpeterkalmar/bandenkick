// Peter 02.01.2027 („Bitte Leibchen reparieren“): Wie viel Fell, das unter den Stoff gehört, sieht man von außen? z-Puffer aus 24 Richtungen, Fell als
// sechs nach außen versetzte Häute wie im Spiel. Ergebnis je Tier und Pose: sichtbare Bildpunkte solcher Haut in % der sichtbaren Leibchen-Fläche.
// Aufruf: node tests/node/leibchen_sicht.mjs ['{"an":false}' = Stand vor der Reparatur]
import './testplatz.mjs';
import { spieler } from './avatar_spieler.mjs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar, UNTER, FELL_LAENGE } = await import('../../src/render/avatars.js');
export const SPOSEN = { stehen: [spieler(), {}], laufen: [spieler({ speed: 3, vx: 3 }), {}], sprint: [spieler({ speed: 7, vx: 7 }), {}], schuss: [spieler({ speed: 3, vx: 3, kickT: 0.16, techT: 0.18, tech: 'vollspann' }), {}], jubel: [spieler(), { special: 'cheer', armeHoch: 1 }], hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }] };
const welt = (m, THREE, raus = null) => { const g = m.geometry, p = g.attributes.position, no = g.attributes.normal, n = p.count, P = new Float32Array(n * 3), v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Vector3();
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (raus && raus[i] > 0.001) { const e = 0.004; nm.set(no.getX(i), no.getY(i), no.getZ(i)).normalize(); w.fromBufferAttribute(p, i).addScaledVector(nm, e); m.applyBoneTransform(i, w); w.applyMatrix4(m.matrixWorld).sub(v).normalize(); v.addScaledVector(w, raus[i]); } P.set([v.x, v.y, v.z], i * 3); } return P; };
function zeichne(teile, dir, px) { // teile: [P, I, kenn(t)] → Zähler je Kennung
  const [dx, dy, dz] = dir, l = Math.hypot(dx, dz), a = [dz / l, 0, -dx / l], b = [-dy * dx / l, l, -dy * dz / l], N = Math.ceil(2.6 / px), zb = new Float32Array(N * N).fill(-9), id = new Uint8Array(N * N), cx = teile.mitte;
  for (const [P, I, kenn] of teile) for (let t = 0; t < I.length; t += 3) { const q = [0, 1, 2].map((k) => { const i = I[t + k] * 3, x = P[i] - cx[0], y = P[i + 1] - cx[1], z = P[i + 2] - cx[2]; return [(x * a[0] + z * a[2] + 1.3) / px, (x * b[0] + y * b[1] + z * b[2] + 1.3) / px, x * dx + y * dy + z * dz]; }), F = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(F) < 1e-9) continue; const ke = kenn(t);
    for (let y = Math.max(0, Math.ceil(Math.min(q[0][1], q[1][1], q[2][1]))); y <= Math.min(N - 1, Math.max(q[0][1], q[1][1], q[2][1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(q[0][0], q[1][0], q[2][0]))); x <= Math.min(N - 1, Math.max(q[0][0], q[1][0], q[2][0])); x++) { const w1 = ((x - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (y - q[0][1])) / F, w2 = ((q[1][0] - q[0][0]) * (y - q[0][1]) - (x - q[0][0]) * (q[1][1] - q[0][1])) / F; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const z = q[0][2] + w1 * (q[1][2] - q[0][2]) + w2 * (q[2][2] - q[0][2]); if (z > zb[y * N + x]) { zb[y * N + x] = z; id[y * N + x] = ke; } } }
  const n = [0, 0, 0, 0]; for (const k of id) n[k]++; return n;
}
const _bed = {};
export function fellSicht(A, n, THREE, pl, st) {
  if (!_bed[n]) { const an = UNTER.an; UNTER.an = true; _bed[n] = new Avatar(A, n, 0, { shadows: false }).kopfPunkte.geometry.userData.bedeckt; UNTER.an = an; }
  const bed = _bed[n], av = new Avatar(A, n, 0, { shadows: false }); av.phase = 0; av.bwStart = 0; for (let i = 0; i < 50; i++) av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st }); av.root.updateMatrixWorld(true);
  const b = av.kopfPunkte, c = b.geometry.attributes.color, I = b.geometry.index.array, L = av.bib.geometry.index.array, lang = Float32Array.from({ length: c.count }, (_, i) => { const a = c.getW(i), f = Math.max(0, Math.min(1, ((a - (a >= 0.475 ? 0.5 : 0)) / 0.45 - 0.17) / 0.83)), t = Math.max(0, Math.min(1, (f - 0.45) / 0.5)); return FELL_LAENGE * (0.65 + 0.35 * t * t * (3 - 2 * t)) * f * 0.6; }); // 0,6: nur so weit ist das Fell dicht
  const kenn = (t) => (bed[I[t]] && bed[I[t + 1]] && bed[I[t + 2]] ? 2 : 3), M = av.root.position, teile = [[welt(av.bib, THREE), L, () => 1], [welt(b, THREE), I, kenn], [welt(b, THREE, lang), I, kenn]]; teile.mitte = [M.x, 0.8, M.z]; let leib = 0, durch = 0;
  for (const el of [0, 0.35, 0.8]) for (let k = 0; k < 8; k++) { const y = k * Math.PI / 4 + 0.2, r = zeichne(teile, [Math.cos(el) * Math.sin(y), Math.sin(el), Math.cos(el) * Math.cos(y)], 0.008); leib += r[1]; durch += r[2]; }
  return 100 * durch / (leib || 1);
}
const { fileURLToPath } = await import('node:url'), { resolve } = await import('node:path');
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (process.argv[2]) Object.assign(UNTER, JSON.parse(process.argv[2])); console.log(JSON.stringify(UNTER));
  const N = [...new Set(SAETZE.kuscheltiere.roster4.flat())], { A, THREE } = await ladeAvatare(N);
  for (const [p, [pl, st]] of Object.entries(SPOSEN)) console.log(p.padEnd(8), N.map((n) => `${n} ${fellSicht(A, n, THREE, pl, st).toFixed(2)}`).join('  '));
}
