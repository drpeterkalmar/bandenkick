// Wunsch 09.12.2026 T (Leibchen – Feinschliff): Ränder des Leibchens messen. In Nahaufnahmen waren Saum und Ärmelenden „gezackt bzw.
// ausgefranst, wie zerrissen“ (Bildprüfer). Gemessen wird je Öffnung (Saum, Ärmel links/rechts, Hals, Schwanz) die Randschleife – Kanten
// des Leibchen-Netzes, die nur zu einem Dreieck gehören:
//  unruhe: Abstand der Randpunkte von einer glatten Kurve durch dieselbe Schleife (Fourier-Tiefpass über die Bogenlänge: Wellen unter
//          WELLE = 6 cm fallen weg) – RMS und größter Wert in mm. Eine runde Kante mit feinem Netz liegt unter 1 mm, Zacken von 1 cm
//          Höhe zeigen sich als mehrere mm.
//  sprung: Unterschied der Hautgewichte zweier benachbarter Randpunkte (Summe |w_i − w_j| über die Knochen, 0…2) – große Sprünge
//          reißen den Rand in Posen auseinander.
// Nutzung: const { randSchleifen, ordneSchleifen, unruhe, gewichtSprung } = await import('./leibchen_rand.mjs');
export const WELLE = 0.06;

// Randschleifen eines indizierten Netzes (Kanten mit genau einem Dreieck; Dreiecke mit _rand-Punkten, d. h. der Umschlag nach innen,
// zählen nicht – sein Innenrand liegt am Körper, der Außenrand ist der Stoff-Rand)
export function randSchleifen(I, ohne = null) {
  const zahl = new Map(), key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
  for (let t = 0; t < I.length; t += 3) {
    if (ohne && (ohne[I[t]] || ohne[I[t + 1]] || ohne[I[t + 2]])) continue;
    for (const [a, b] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) { const k = key(a, b); zahl.set(k, (zahl.get(k) || 0) + 1); }
  }
  const nb = new Map();
  for (const [k, z] of zahl) { if (z !== 1) continue; const a = Math.floor(k / 65536), b = k % 65536; (nb.get(a) || nb.set(a, []).get(a)).push(b); (nb.get(b) || nb.set(b, []).get(b)).push(a); }
  const frei = new Set(nb.keys()), loops = [];
  while (frei.size) {
    const s = frei.values().next().value; const L = [s]; frei.delete(s);
    let cur = s, prev = -1;
    for (;;) { const n = (nb.get(cur) || []).find((q) => q !== prev && frei.has(q)); if (n === undefined) break; L.push(n); frei.delete(n); prev = cur; cur = n; }
    loops.push(L);
  }
  return loops;
}

// Schleifen den Öffnungen zuordnen (Ruhepose): Ankerpunkte { name: [x, y, z] }; Schleifen mit < 6 Punkten → 'splitter'
export function ordneSchleifen(loops, P, anker) {
  return loops.map((L) => {
    if (L.length < 6) return 'splitter';
    let c = [0, 0, 0]; for (const i of L) for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k] / L.length;
    let best = '?', bd = 1e9;
    for (const [n, a] of Object.entries(anker)) { if (!a) continue; const d = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]); if (d < bd) { bd = d; best = n; } }
    return best;
  });
}

// Fourier-Tiefpass einer geschlossenen Schleife (Punkte als [[x, y, z], …]) → { n, L, rms, max } (m)
export function unruhe(pts, welle = WELLE) {
  const n = pts.length, seg = [], s = [0];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; seg.push(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); s.push(s[i] + seg[i]); }
  const L = s[n]; if (L < 1e-6) return { n, L, rms: 0, max: 0 };
  const M = 512, R = new Array(M);
  for (let k = 0, i = 0; k < M; k++) { // gleichmäßig über die Bogenlänge abtasten
    const t = (k / M) * L; while (i < n - 1 && s[i + 1] < t) i++;
    const a = pts[i], b = pts[(i + 1) % n], u = seg[i] > 0 ? (t - s[i]) / seg[i] : 0;
    R[k] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  const K = Math.max(3, Math.round(L / welle)), C = [];
  for (let h = 0; h <= K; h++) { const c = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < M; k++) { const w = (2 * Math.PI * h * k) / M, co = Math.cos(w), si = Math.sin(w); for (let q = 0; q < 3; q++) { c[q] += R[k][q] * co; c[q + 3] += R[k][q] * si; } } C.push(c.map((x) => (x * (h ? 2 : 1)) / M)); }
  const F = 2048, G = new Float64Array(F * 3);
  for (let k = 0; k < F; k++) for (let h = 0; h <= K; h++) { const w = (2 * Math.PI * h * k) / F, co = Math.cos(w), si = Math.sin(w); for (let q = 0; q < 3; q++) G[k * 3 + q] += C[h][q] * co + C[h][q + 3] * si; }
  let sq = 0, mx = 0;
  for (const p of pts) { let d = 1e9; for (let k = 0; k < F; k++) { const dd = (p[0] - G[k * 3]) ** 2 + (p[1] - G[k * 3 + 1]) ** 2 + (p[2] - G[k * 3 + 2]) ** 2; if (dd < d) d = dd; } sq += d; mx = Math.max(mx, Math.sqrt(d)); }
  return { n, L, rms: Math.sqrt(sq / n), max: mx };
}

// Gewichtssprung zwischen benachbarten Randpunkten: Summe |w_i − w_j| über die Knochen (0 = gleich, 2 = ganz andere Knochen)
export function gewichtSprung(geo, L) {
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const w = (i) => { const m = new Map(); for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > 0) m.set(si.getComponent(i, k), (m.get(si.getComponent(i, k)) || 0) + x); } return m; };
  let mx = 0, sum = 0;
  for (let k = 0; k < L.length; k++) {
    const a = w(L[k]), b = w(L[(k + 1) % L.length]); let d = 0;
    for (const j of new Set([...a.keys(), ...b.keys()])) d += Math.abs((a.get(j) || 0) - (b.get(j) || 0));
    mx = Math.max(mx, d); sum += d;
  }
  return { max: mx, mittel: sum / L.length };
}

// Weltpunkte eines (gehäuteten) Netzes
export function weltPunkte(m, THREE) {
  const v = new THREE.Vector3(), n = m.geometry.attributes.position.count, P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
  return P;
}

// je Öffnung einer Figur (Avatar-Klasse, schon gestellt): { saum: { n, L, rms, max, sprung, mittel }, … }
export function raender(av, THREE, zuordnung = null) {
  av.root.updateMatrixWorld(true);
  const lb = av.bib, g = lb.geometry, I = g.index.array, P = weltPunkte(lb, THREE);
  const ohne = g.attributes._rand ? Array.from({ length: g.attributes._rand.count }, (_, i) => g.attributes._rand.getX(i) > 0.25) : null;
  const loops = randSchleifen(I, ohne);
  let namen = zuordnung;
  if (!namen) {
    const b = (n) => { const o = av.bones['Bip01_' + n]; return o ? o.getWorldPosition(new THREE.Vector3()).toArray() : null; };
    const lerp = (a, c, t) => a && c ? a.map((x, k) => x + (c[k] - x) * t) : null;
    const pel = b('Pelvis'), neck = b('Neck');
    namen = ordneSchleifen(loops, P, { hals: neck && [neck[0], neck[1] + 0.05, neck[2]], aermelL: lerp(b('L_UpperArm'), b('L_Forearm'), 0.25), aermelR: lerp(b('R_UpperArm'), b('R_Forearm'), 0.25),
      saum: pel && [pel[0], pel[1] - 0.12, pel[2]], schwanz: av.bones.Schwanz ? av.bones.Schwanz.getWorldPosition(new THREE.Vector3()).toArray() : null });
  }
  const out = { _loops: loops, _namen: namen };
  loops.forEach((L, k) => {
    const nm = namen[k], u = unruhe(L.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]])), sp = gewichtSprung(g, L);
    const r = { ...u, sprung: sp.max, sprungMittel: sp.mittel };
    if (nm === 'splitter' || out[nm]) { out.splitter = (out.splitter || 0) + 1; if (nm !== 'splitter') out[nm + '_2'] = r; return; }
    out[nm] = r;
  });
  return out;
}
