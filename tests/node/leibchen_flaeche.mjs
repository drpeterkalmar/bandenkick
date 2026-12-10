// Wunsch 09.12.2026 T (Rumpf halb so lang, Leibchen wieder groß): Fläche des Leibchens einer Figur – die Mannschaften erkennt man im
// Spiel nur am Leibchen (die Tiere werden je Spiel zufällig verteilt). Zwei Maße:
//  absolut:    Summe der Dreiecke mit dem Leibchen-Material im GLB (Ruhepose, eine Seite), m²
//  projiziert: sichtbare Leibchen-Fläche aus der Blickrichtung der Spielkamera (Parallelprojektion – die Kamera steht 12–18 m weit weg),
//              mit z-Puffer gegen die ganze Figur (Kopf, Arme, Beine verdecken), gemittelt über 12 Blickrichtungen um die Figur (alle 30°)
//              und zwei Posen (Stand, Lauf 3 m/s) der echten Avatar-Klasse (Ärmchen-Abspreizen wie im Spiel), m²;
//              dazu der Anteil des Leibchens an der sichtbaren Figur.
// Kameras: quer = 8,4 m hoch, 13 m seitlich (33° von oben); hoch = 13,8 m hoch hinter dem Tor (Neigung 50°, camera.js: o3 D 18 m)
// Nutzung: const { leibchenFlaechen } = await import('./leibchen_flaeche.mjs'); leibchenFlaechen(A, name, THREE, Avatar, spieler)
export const KAMERAS = { quer: Math.atan2(8.4, 13), hoch: 50 * Math.PI / 180 };
export const PX = 0.004; // Rastermaß (m): 4 mm je Bildpunkt
const YAWS = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

// Weltpunkte und Dreiecke aller sichtbaren Teile (id 1 = Körper, 2 = Leibchen, 3 = Handschuh)
export function sammle(meshes, THREE) {
  const v = new THREE.Vector3(), teile = [];
  for (const m of meshes) {
    let sicht = true; for (let o = m; o; o = o.parent) if (!o.visible) sicht = false;
    if (!sicht) continue;
    const g = m.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
    const I = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i);
    teile.push({ P, I, id: m.name === 'bib' || m.material.name === 'leibchen' ? 2 : m.userData.handschuh ? 3 : 1 });
  }
  return teile;
}

// Parallelprojektion entlang d (von der Figur zur Kamera), z-Puffer; → Bildpunkte je id
// (Feinschliff 10.12.: rueck = Leibchen-Dreiecke, deren Rückseite zur Kamera zeigt – die Innenseite des Stoffs –, eigens zählen)
export function raster(teile, d, px = PX, rueck = false) {
  const r = [d[2], 0, -d[0]], rl = Math.hypot(r[0], r[2]); r[0] /= rl; r[2] /= rl;
  const u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; // d × r (Bild-oben)
  let u0 = 9, u1 = -9, v0 = 9, v1 = -9;
  const pro = teile.map((t) => {
    const n = t.P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = t.P[i * 3], y = t.P[i * 3 + 1], z = t.P[i * 3 + 2];
      X[i] = x * r[0] + z * r[2]; Y[i] = x * u[0] + y * u[1] + z * u[2]; Z[i] = x * d[0] + y * d[1] + z * d[2];
      if (X[i] < u0) u0 = X[i]; if (X[i] > u1) u1 = X[i]; if (Y[i] < v0) v0 = Y[i]; if (Y[i] > v1) v1 = Y[i];
    }
    return { X, Y, Z, I: t.I, id: t.id };
  });
  const W = Math.ceil((u1 - u0) / px) + 2, H = Math.ceil((v1 - v0) / px) + 2;
  const zb = new Float32Array(W * H).fill(-1e9), ib = new Uint8Array(W * H);
  for (const { X, Y, Z, I, id } of pro) {
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2];
      const ax = (X[a] - u0) / px, ay = (Y[a] - v0) / px, bx = (X[b] - u0) / px, by = (Y[b] - v0) / px, cx = (X[c] - u0) / px, cy = (Y[c] - v0) / px;
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-9) continue;
      const idT = rueck && id === 2 && area < 0 ? 4 : id;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
      const ia = 1 / area;
      for (let j = y0; j <= y1; j++) {
        const py = j + 0.5;
        for (let i = x0; i <= x1; i++) {
          const pxx = i + 0.5;
          const w0 = ((cx - bx) * (py - by) - (cy - by) * (pxx - bx)) * ia, w1 = ((ax - cx) * (py - cy) - (ay - cy) * (pxx - cx)) * ia, w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * Z[a] + w1 * Z[b] + w2 * Z[c], k = j * W + i;
          if (z > zb[k]) { zb[k] = z; ib[k] = idT; }
        }
      }
    }
  }
  const n = [0, 0, 0, 0, 0]; for (let k = 0; k < ib.length; k++) n[ib[k]]++;
  return { leib: (n[2] + n[4]) * px * px, figur: (n[1] + n[2] + n[3] + n[4]) * px * px, ...(rueck ? { rueck: n[4] * px * px } : {}) };
}

// absolute Leibchen-Fläche (Ruhepose der GLB-Szene) und Saum/Oberkante
export function leibchenAbsolut(scene, THREE) {
  scene.updateMatrixWorld(true);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let F = 0, lo = 9, hi = -9, becken = 0;
  scene.traverse((o) => { if (o.isBone && o.name === 'Bip01_Pelvis') becken = o.getWorldPosition(new THREE.Vector3()).y; });
  scene.traverse((o) => {
    if (!o.isSkinnedMesh || o.material.name !== 'leibchen') return;
    const I = o.geometry.index.array, pos = (i, v) => o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld);
    for (let t = 0; t < I.length; t += 3) {
      pos(I[t], a); pos(I[t + 1], b); pos(I[t + 2], c);
      F += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
      lo = Math.min(lo, a.y, b.y, c.y); hi = Math.max(hi, a.y, b.y, c.y);
    }
  });
  return { F, lo, hi, saum: lo - becken };
}

// Rückennummer-Feld, wie die Avatar-Klasse es aufs Leibchen legt (aus dem Attribut aNum zurückgerechnet: aNum.y = (y − Unterkante) / h):
// { h, mitte } in m, mitte über dem Becken, Ruhepose. Die Ziffer ist ein fester Anteil von h (gleiche Textur für alle Stände).
export function nummerMass(A, name, THREE, Avatar) {
  // (mit deko zeichnet die Avatar-Klasse eine Schatten-Textur per createImageData – die Canvas-Attrappe aus avatar_node.mjs kennt das nicht)
  const doc = globalThis.document, ce = doc.createElement;
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
  doc.createElement = () => ({ width: 64, height: 64, getContext: () => ctx, style: {} });
  let av;
  try { av = new Avatar(A, name, 1, { shadows: false, deko: { num: 10, sunDir: new THREE.Vector3(0.4, 0.8, 0.3) } }); } finally { doc.createElement = ce; }
  av.root.updateMatrixWorld(true);
  const m = av.bib, an = m.geometry.attributes.aNum, v = new THREE.Vector3(), Y = [], N = [];
  for (let i = 0; i < an.count; i++) { const q = an.getY(i); if (q < -4) continue; m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); Y.push(v.y); N.push(q); }
  const n = Y.length, my = Y.reduce((a, b) => a + b, 0) / n, mn = N.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (Y[i] - my) * (N[i] - mn); sxx += (Y[i] - my) ** 2; }
  const h = sxx / sxy, unten = my - mn * h, becken = av.bones.Bip01_Pelvis.getWorldPosition(v).y;
  // Breite: Winkel um die Leibchen-Mitte (wie avatars.js) × Abstand der Rückenfläche im Feld → Bogen in m
  const W = []; let cx = 0, cz = 0, cn = 0;
  const ra = m.geometry.attributes._rand; // (Feinschliff 10.12.: ohne Umschlag-Streifen, wie avatars.js)
  for (let i = 0; i < an.count; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); W.push([v.x, v.y, v.z]); if (!ra || ra.getX(i) <= 0.25) { cx += v.x; cz += v.z; cn++; } }
  cx /= cn; cz /= cn;
  let rs = 0, rn = 0, bx = 0, bxx = 0, bn = 0;
  for (let i = 0; i < an.count; i++) {
    const [x, , z] = W[i], u = an.getX(i), q = an.getY(i); if (q < 0 || q > 1 || u < 0 || u > 1) continue;
    let th = Math.atan2(x - cx, z - cz) - Math.PI; while (th < -Math.PI) th += 2 * Math.PI;
    rs += Math.hypot(x - cx, z - cz); rn++; bx += th * (u - 0.5); bxx += (u - 0.5) ** 2; bn++;
  }
  const breit = bx / bxx;
  return { h, mitte: unten + h / 2 - becken, breit, bogen: breit * rs / rn };
}

// je Tier: { abs, quer, hoch, anteilQuer, anteilHoch } (Flächen in m², Mittel über Blickrichtungen und Posen)
export function leibchenFlaechen(A, name, THREE, Avatar, spieler, posen = null) {
  const abs = leibchenAbsolut(A.avatars[name].scene, THREE);
  const P = posen || [spieler(), spieler({ speed: 3, vx: 3 })];
  const sum = { quer: 0, hoch: 0, fq: 0, fh: 0 }; let n = 0;
  for (const pl of P) {
    const av = new Avatar(A, name, 1, { shadows: false }); av.phase = 0;
    for (let i = 0; i < 40; i++) av.update(1 / 60, pl, { x: 0, z: 0, keeper: false, t: i / 60 });
    av.root.updateMatrixWorld(true);
    const teile = sammle(av.meshes, THREE);
    for (const yaw of YAWS) {
      for (const [k, el] of Object.entries(KAMERAS)) {
        const d = [Math.cos(el) * Math.sin(yaw), Math.sin(el), Math.cos(el) * Math.cos(yaw)];
        const r = raster(teile, d);
        sum[k] += r.leib; sum[k === 'quer' ? 'fq' : 'fh'] += r.figur;
      }
      n++;
    }
  }
  return { abs: abs.F, lbLo: abs.lo, lbHi: abs.hi, saum: abs.saum, quer: sum.quer / n, hoch: sum.hoch / n, anteilQuer: sum.quer / sum.fq, anteilHoch: sum.hoch / sum.fh };
}
