// Wunsch 09.12.2026 T (langes Leibchen): Durchdringungs-Probe – sticht Fell (Arme, Beine, Schwanz, Rumpf, Kopf) oder ein Tormann-Handschuh
// durch das Leibchen? Gezählt werden Kanten der Figur (Körper-Dreiecke, Handschuh-Kugeln), die ein Dreieck des Leibchens schneiden (Strecke
// gegen Dreieck, Möller–Trumbore): ein Arm, der außen am Stoff anliegt, zählt nicht, einer, der hindurchsticht, schon. Durch die Öffnungen
// (Saum, Ärmel, Hals, Schwanz) gehen die Glieder ohne Schnitt. Gegend nach dem stärksten Knochen der Kante.
// Nutzung: const { durchdringung } = await import('./leibchen_durch.mjs'); durchdringung(av, THREE) → { arm: n, bein: n, schwanz, rumpf, kopf, handschuh }
const ZELLE = 0.04;

function schneidet(o, e, a, b, c) { // Strecke o → o + e gegen Dreieck abc
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const p = [e[1] * e2[2] - e[2] * e2[1], e[2] * e2[0] - e[0] * e2[2], e[0] * e2[1] - e[1] * e2[0]];
  const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-12) return false;
  const inv = 1 / det, s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) * inv; if (u < 0 || u > 1) return false;
  const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const v = (e[0] * q[0] + e[1] * q[1] + e[2] * q[2]) * inv; if (v < 0 || u + v > 1) return false;
  const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * inv; return t >= 0 && t <= 1;
}
const welt = (m, THREE) => { const v = new THREE.Vector3(), n = m.geometry.attributes.position.count, P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(m.geometry.attributes.position, i); v.applyMatrix4(m.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
  return P; };
function gegendVon(m, i) {
  const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight; let best = 0, bw = -1;
  for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
  const nm = m.skeleton.bones[best].name;
  return /UpperArm|Forearm|Hand|Finger/.test(nm) ? 'arm' : /Thigh|Calf|Foot|Toe/.test(nm) ? 'bein' : /Schwanz/.test(nm) ? 'schwanz' : /Head|Ohr/.test(nm) ? 'kopf' : 'rumpf';
}

export function durchdringung(av, THREE) {
  av.root.updateMatrixWorld(true);
  const lb = av.bib, I = lb.geometry.index.array, L = welt(lb, THREE);
  // (Feinschliff 10.12.: der Umschlag – Streifen vom Stoff-Rand nach innen, Punkte mit _rand > 0 – steckt mit dem Innenrand absichtlich
  // knapp im Körper; er zählt nicht als Stoff, durch den etwas sticht)
  const ra = lb.geometry.attributes._rand, umschlag = (t) => ra && (ra.getX(I[t]) > 0.25 || ra.getX(I[t + 1]) > 0.25 || ra.getX(I[t + 2]) > 0.25);
  const pt = (i) => [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]];
  const zelle = new Map(), key = (x, y, z) => `${x},${y},${z}`;
  for (let t = 0; t < I.length; t += 3) {
    if (umschlag(t)) continue;
    const ps = [pt(I[t]), pt(I[t + 1]), pt(I[t + 2])];
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(ps[0][k], ps[1][k], ps[2][k]) / ZELLE)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(ps[0][k], ps[1][k], ps[2][k]) / ZELLE));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); if (!zelle.has(k)) zelle.set(k, []); zelle.get(k).push(t); }
  }
  const out = {};
  const kanten = (P, idx, gegend) => {
    const gesehen = new Set();
    for (let t = 0; t < idx.length; t += 3) for (const [i, j] of [[idx[t], idx[t + 1]], [idx[t + 1], idx[t + 2]], [idx[t + 2], idx[t]]]) {
      const k = i < j ? i * 65536 + j : j * 65536 + i; if (gesehen.has(k)) continue; gesehen.add(k);
      const a = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], b = [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const lo = [0, 1, 2].map((q) => Math.floor(Math.min(a[q], b[q]) / ZELLE)), hi = [0, 1, 2].map((q) => Math.floor(Math.max(a[q], b[q]) / ZELLE));
      let hit = false;
      for (let x = lo[0]; x <= hi[0] && !hit; x++) for (let y = lo[1]; y <= hi[1] && !hit; y++) for (let z = lo[2]; z <= hi[2] && !hit; z++) {
        for (const tt of zelle.get(key(x, y, z)) || []) if (schneidet(a, e, pt(I[tt]), pt(I[tt + 1]), pt(I[tt + 2]))) { hit = true; break; }
      }
      if (hit) { const g = gegend(i); out[g] = (out[g] || 0) + 1; }
    }
  };
  for (const m of av.meshes) {
    if (m === lb) continue;
    const P = welt(m, THREE), idx = m.geometry.index ? m.geometry.index.array : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
    kanten(P, idx, (i) => gegendVon(m, i));
  }
  for (const h of av.gloves || []) { if (!h.visible) continue; const P = welt(h, THREE); kanten(P, h.geometry.index.array, () => 'handschuh'); }
  return out;
}
