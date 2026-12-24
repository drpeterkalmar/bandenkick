// n9 Kuscheltiere bauen (Peter 01.11.2026: „ersetze alle menschen (auch spieler) durch kuscheltiere“). Eigene Arbeit, MIT.
// Aufruf: node tools/build_kuscheltiere.mjs [Name …]   → assets/kuscheltiere/<Name>.glb (+ kuscheltiere.json mit Maßen)
// Ablauf je Tier (Formen und Farben: tools/kuscheltiere_formen.mjs):
//  1. Vorlage = Rocketbox-Mensch aus assets/avatars (Skelett „Bip01“ + Hautgewichte), Gelenke in der Ruhepose (A-Pose).
//  2. Jedes Stück (Rumpf, Kopf, Arme, Beine, Ohren, Schwanz, Augen, Nase, Mund) ist ein Abstandsfeld; daraus ein Gitter
//     („Surface Nets“), Punkte genau auf die Oberfläche gezogen, mit meshoptimizer auf das Dreiecks-Budget vereinfacht.
//     Normalen aus dem Feld (glatt), Umgebungsverdeckung aus dem Feld aller Stücke (Achseln, Hals, Schritt dunkler).
//  3. Farbe: COLOR_0 = Stoff-Farbe außen (rgb) + Plüsch-Anteil/Naht (a); _INNEN = Farbe des aufgenähten Flecks (rgb) +
//     Abstand zur Fleck-Kante (a, ±5 cm) – der Shader schneidet daran scharf und zeichnet die Naht (avatars.js).
//  4. Hautgewichte: Rumpf/Arme/Beine vom nächsten Punkt des Menschen derselben Körpergegend (Finger → Hand), danach
//     über die Nachbarn geglättet; Kopf, Augen, Nase, Mund starr am Kopf; Ohren an eigenen Knochen „Ohr_L/R“ (Kind des
//     Kopfs), der Schwanz an „Schwanz“ (Kind des Beckens) – die wackeln im Spiel leicht, ohne neue Animationen.
//  5. Ausgabe: Skelett der Vorlage unverändert (Gesichtsknochen raus – die bewegt keine Animation), neue inverse
//     Bind-Matrizen, ein Mesh, ein Material „plush_body“, quantisiert + meshopt wie die Menschen.
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { TIERE, TIERFORM, TIERFORM10, TIERFORM13, TIERFORM16, TIERFORM_R055, TIERFORM4_WOERTLICH, TIERFORM4_KURZ, TIERFORM24, bauplan, male, grad, add, mul, sub, dot } from './kuscheltiere_formen.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// n10: --n9 baut die Proportionen von 0.7.0 nach assets/kuscheltiere_n9 (Standard: Kindchenschema TIERFORM → assets/kuscheltiere)
// n13: --n10 baut die Proportionen von 0.8.0–0.9.x nach assets/kuscheltiere_n10 (?tierform=1); Standard: zweite Stufe (TIERFORM)
// n14: --n13 baut die Figuren von 0.9.4–0.10.0 nach assets/kuscheltiere_n13 (?tierform=2); Standard: kürzerer Rumpf (TIERFORM)
// 09.12. (Peter: „Und mach den torso der Spieler 50% kürzer“): Standard = Stufe 4 (Rumpf halb so lang); --n16 baut die Figuren von
// 0.10.1–0.16.x nach assets/kuscheltiere_n16 (?tierform=3), --r055 den Vorrats-Satz mit rumpf 0,55 nach assets/kuscheltiere_r055.
// --wort baut den ersten, wörtlichen Bau der Stufe 4 nach assets/kuscheltiere_wort (nur Vergleichsfotos, nicht im Repo).
// Nacharbeit 09.12. (langes Leibchen, Standard und --r055): --s4kurz baut die Stufe 4 mit dem kurzen Leibchen nach assets/kuscheltiere_s4
// (Stand bis zur Nacharbeit, nur Vergleichsfotos, nicht im Repo).
// KT_OUT=<Ordner> schreibt woandershin (Nachbau-Probe).
const N9 = process.argv.includes('--n9'), N10 = process.argv.includes('--n10'), N13 = process.argv.includes('--n13');
const N16 = process.argv.includes('--n16'), R055 = process.argv.includes('--r055'), WORT = process.argv.includes('--wort'), S4K = process.argv.includes('--s4kurz'), N24 = process.argv.includes('--n24'); // 23.12.: --n24 = Figuren 0.17–0.24 (?tierform=4)
const FORM0 = N9 ? null : N10 ? TIERFORM10 : N13 ? TIERFORM13 : N16 ? TIERFORM16 : R055 ? TIERFORM_R055 : WORT ? TIERFORM4_WOERTLICH : S4K ? TIERFORM4_KURZ : N24 ? TIERFORM24 : TIERFORM;
// KT_LEIBCHEN='{"aermel":0.3}' ändert das lange Leibchen nur für diesen Bau (Abstimmen mit tests/node/leibchen_probe.mjs, KT_OUT)
const FORM = process.env.KT_LEIBCHEN && FORM0?.leibchenLang ? { ...FORM0, leibchenLang: { ...FORM0.leibchenLang, ...JSON.parse(process.env.KT_LEIBCHEN) } } : FORM0;
const OUT = process.env.KT_OUT || path.join(ROOT, 'assets', N9 ? 'kuscheltiere_n9' : N10 ? 'kuscheltiere_n10' : N13 ? 'kuscheltiere_n13' : N16 ? 'kuscheltiere_n16' : R055 ? 'kuscheltiere_r055' : WORT ? 'kuscheltiere_wort' : S4K ? 'kuscheltiere_s4' : N24 ? 'kuscheltiere_n24' : 'kuscheltiere');
await import('../tests/node/three_hook.mjs');
const THREE = await import('three');
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const FACE = /^(REye|LEye|MJaw|MBottomLip|MTongue|LMouthBottom|RMouthBottom|RMasseter|LMasseter|MUpperLip|RCaninus|LCaninus|REyeBlinkBottom|LEyeBlinkBottom|REyeBlinkTop|LEyeBlinkTop|RUpperlip|LUpperlip|RMouthCorner|LMouthCorner|RCheek|LCheek|RInnerEyebrow|LInnerEyebrow|MMiddleEyebrow|ROuterEyebrow|LOuterEyebrow|MNose)$/;
const kurz = (n) => n.replace(/^Bip01[ _]/, '').replace(/ /g, '_');
const D_MAX = 0.05; // m: Abstand zur Fleck-Kante, in _INNEN.a auf 0…1 gelegt

// ---------------------------------------------------------------- Gitter aus einem Abstandsfeld (Surface Nets)
function netz(sdf, h) {
  const [lo, hi] = sdf.bb.map((v, k) => v.map((x) => x + (k ? 2 : -2) * h));
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const F = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = sdf.f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { v[c] = F[id(i + C[c][0], j + C[c][1], k + C[c][2])]; if (v[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; n++;
    }
    V[id(i, j, k)] = P.length / 3;
    P.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  const I = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f0 = F[id(i, j, k)] < 0;
    if (f0 !== (F[id(i + 1, j, k)] < 0)) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], !f0);
    if (f0 !== (F[id(i, j + 1, k)] < 0)) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], !f0);
    if (f0 !== (F[id(i, j, k + 1)] < 0)) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], !f0);
  }
  // Punkte genau auf die Fläche (Newton längs des Gradienten, höchstens eine Zelle weit)
  for (let q = 0; q < P.length; q += 3) {
    let p = [P[q], P[q + 1], P[q + 2]];
    const p0 = p.slice();
    for (let it = 0; it < 4; it++) { const d = sdf.f(...p); if (Math.abs(d) < 1e-6) break; p = add(p, mul(grad(sdf.f, p), -d)); }
    if (Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) < h) { P[q] = p[0]; P[q + 1] = p[1]; P[q + 2] = p[2]; }
  }
  const pos = new Float32Array(P), idx = new Uint32Array(I);
  // Umlaufsinn: Dreiecksnormale soll mit dem Feld-Gradienten nach außen zeigen (Mehrheit entscheidet)
  let pro = 0;
  for (let t = 0; t < idx.length; t += 3 * 7) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const g = grad(sdf.f, [(pos[a] + pos[b] + pos[c]) / 3, (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3]);
    pro += n[0] * g[0] + n[1] * g[1] + n[2] * g[2] > 0 ? 1 : -1;
  }
  if (pro < 0) for (let t = 0; t < idx.length; t += 3) { const x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x; }
  return { pos, idx };
}

const S5 = !!(FORM0 && FORM0.schoen);
function merkmale(fam, m) {
  const n = m.pos.length / 3, A = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], q = fam.inv ? fam.inv(p) : p, mal = male(fam.farbe(q, grad(fam.sdf.f, p)), q);
    A[i * 2] = Math.max(-1, Math.min(1, mal.d / 0.012)); A[i * 2 + 1] = mal.fell;
  }
  return A;
}
// merk (Stufe 5, Kopf): je Punkt Abstand zur Fleckkante und Felllänge → Dreiecke sammeln sich an den Rändern, die Flecken werden rund
function vereinfache(m, tris, fehler = 0.02, merk = null) {
  if (m.idx.length / 3 <= tris) return m;
  const [idx] = merk ? MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pos, 3, merk, 2, [0.035, 0.02], null, tris * 3, 0.2, []) : MeshoptSimplifier.simplify(m.idx, m.pos, 3, tris * 3, fehler, []);
  const map = new Map(), P = [];
  const out = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) { let k = map.get(idx[i]); if (k === undefined) { k = P.length / 3; map.set(idx[i], k); P.push(m.pos[idx[i] * 3], m.pos[idx[i] * 3 + 1], m.pos[idx[i] * 3 + 2]); } out[i] = k; }
  return { pos: new Float32Array(P), idx: out };
}

// Dreiecke an der Nullinie eines Feldes g schneiden (g > 0 fällt weg); neue Punkte auf die Fläche gezogen
// (Feinschliff 10.12., genau: die Nullstelle längs der Kante nachrechnen (Regula falsi) statt linear schätzen – wo g nicht linear ist,
// zackte die Schnittlinie sonst: Ärmel, Schwanz-Öffnung)
function schneide(m, g, sdf, genau = false) {
  const P = Array.from(m.pos), G = [];
  for (let i = 0; i < P.length; i += 3) G.push(g([P[i], P[i + 1], P[i + 2]]));
  const kante = new Map(), I = [];
  const zw = (a, b, t) => [P[a * 3] + (P[b * 3] - P[a * 3]) * t, P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * t, P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t];
  const auf = (a, b) => {
    const key = a < b ? a + ',' + b : b + ',' + a; let k = kante.get(key); if (k !== undefined) return k;
    let t = G[a] / (G[a] - G[b]);
    if (genau) { let lo = 0, hi = 1, glo = G[a], ghi = G[b], seite = 0;
      for (let it = 0; it < 10; it++) { const gq = g(zw(a, b, t)); if (Math.abs(gq) < 1e-7) break;
        if ((gq > 0) === (glo > 0)) { lo = t; glo = gq; if (seite === -1) ghi /= 2; seite = -1; } else { hi = t; ghi = gq; if (seite === 1) glo /= 2; seite = 1; }
        t = lo + (hi - lo) * glo / (glo - ghi); } }
    let p = zw(a, b, t);
    for (let it = 0; it < 3; it++) p = add(p, mul(grad(sdf.f, p), -sdf.f(...p)));
    k = P.length / 3; P.push(...p); G.push(0); kante.set(key, k); return k;
  };
  for (let t = 0; t < m.idx.length; t += 3) {
    const v = [m.idx[t], m.idx[t + 1], m.idx[t + 2]], drin = v.map((i) => G[i] <= 0), n = drin.filter(Boolean).length;
    if (n === 3) { I.push(...v); continue; }
    if (n === 0) continue;
    // Dreieck so drehen, dass v[0] die „Einzelne“ ist (allein drin bzw. allein draußen)
    let r = 0; for (let k = 0; k < 3; k++) if (drin[k] === (n === 1)) r = k;
    const a = v[r], b = v[(r + 1) % 3], c = v[(r + 2) % 3];
    const ab = auf(a, b), ac = auf(a, c);
    if (n === 1) I.push(a, ab, ac); else I.push(ab, b, c, ab, c, ac);
  }
  // unbenutzte Punkte raus
  const map = new Map(), Q = [], out = [];
  for (const i of I) { let k = map.get(i); if (k === undefined) { k = Q.length / 3; map.set(i, k); Q.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } out.push(k); }
  return { pos: new Float32Array(Q), idx: new Uint32Array(out) };
}

// ---------------------------------------------------------------- Feinschliff 10.12. (langes Leibchen): Ränder, Gewichte, Umschlag
// Randschleifen eines Netzes: Kanten mit genau einem Dreieck, je Schleife die Punkt-Indizes der Reihe nach
function randSchleifen(idx) {
  const zahl = new Map(), key = (a, b) => (a < b ? a * 1048576 + b : b * 1048576 + a);
  for (let t = 0; t < idx.length; t += 3) for (const [a, b] of [[idx[t], idx[t + 1]], [idx[t + 1], idx[t + 2]], [idx[t + 2], idx[t]]]) { const k = key(a, b); zahl.set(k, (zahl.get(k) || 0) + 1); }
  const nb = new Map();
  for (const [k, z] of zahl) { if (z !== 1) continue; const a = Math.floor(k / 1048576), b = k % 1048576; if (!nb.has(a)) nb.set(a, []); if (!nb.has(b)) nb.set(b, []); nb.get(a).push(b); nb.get(b).push(a); }
  const frei = new Set(nb.keys()), loops = [];
  while (frei.size) {
    const s = frei.values().next().value, L = [s]; frei.delete(s);
    let cur = s, prev = -1;
    for (;;) { const n = nb.get(cur).find((q) => q !== prev && frei.has(q)); if (n === undefined) break; L.push(n); frei.delete(n); prev = cur; cur = n; }
    loops.push(L);
  }
  return loops;
}
// nächster Punkt eines Dreiecks abc zu p (Ericson) → baryzentrische Anteile [a, b, c]
function naechstDreieck(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0]; }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w]; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return [0, 1 - w, w]; }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return [1 - v - w, v, w];
}
// Körperfläche eines Stücks (Dreiecke in Z) für Abfragen „nächster Punkt“: Gewichte dort zwischen den Ecken gemittelt
function koerperFlaeche(Z, b0, idx, sdf) {
  const n = idx.length / 3, T = new Int32Array(idx.length), C = new Float64Array(n * 3), R = new Float64Array(n);
  const pt = (i) => [Z.P[i * 3], Z.P[i * 3 + 1], Z.P[i * 3 + 2]];
  for (let t = 0; t < n; t++) {
    const a = idx[t * 3] + b0, b = idx[t * 3 + 1] + b0, c = idx[t * 3 + 2] + b0; T[t * 3] = a; T[t * 3 + 1] = b; T[t * 3 + 2] = c;
    const A = pt(a), B = pt(b), Cc = pt(c), m = [(A[0] + B[0] + Cc[0]) / 3, (A[1] + B[1] + Cc[1]) / 3, (A[2] + B[2] + Cc[2]) / 3];
    C.set(m, t * 3); R[t] = Math.max(...[A, B, Cc].map((q) => Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2])));
  }
  const naechst = (p) => {
    let bd = 1e18, bt = -1, bb = null;
    for (let t = 0; t < n; t++) {
      const dc = Math.hypot(p[0] - C[t * 3], p[1] - C[t * 3 + 1], p[2] - C[t * 3 + 2]) - R[t]; if (dc > 0 && dc * dc > bd) continue;
      const A = pt(T[t * 3]), B = pt(T[t * 3 + 1]), Cc = pt(T[t * 3 + 2]), bc = naechstDreieck(p, A, B, Cc);
      const q = [0, 1, 2].map((k) => A[k] * bc[0] + B[k] * bc[1] + Cc[k] * bc[2]), d2 = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
      if (d2 < bd) { bd = d2; bt = t; bb = bc; }
    }
    const w = new Map();
    for (let k = 0; k < 3; k++) { const v = T[bt * 3 + k]; for (let s = 0; s < 4; s++) { const x = Z.WW[v * 4 + s]; if (x > 0) w.set(Z.JJ[v * 4 + s], (w.get(Z.JJ[v * 4 + s]) || 0) + x * bb[k]); } }
    return { d: Math.sqrt(bd), w };
  };
  return { naechst, sdf };
}
// Gewichte (Map Knochen → Anteil) auf die vier stärksten kürzen, Summe 1
function vier(w) { const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, b) => a + b[1], 0) || 1; return [0, 1, 2, 3].map((k) => (top[k] ? [top[k][0], top[k][1] / s] : [0, 0])); }
// Umschlag (Feinschliff 10.12.): je Randschleife des Stoffs ein schmaler Streifen vom Rand nach innen bis knapp in den Körper (Bündchen) –
// schließt die Öffnung, durch Saum, Ärmel, Halsausschnitt und Schwanz-Öffnung sieht man nicht mehr auf die (dunkle) Innenseite des Stoffs.
// Eigene Punkte: der Rand doppelt (gleiche Lage, Normale und Gewichte wie der Stoff-Rand → bleibt in jeder Pose an ihm), innen der Punkt
// längs −Normale, an dem der Körper 1,5 mm tief beginnt (höchstens umschlagMax), mit den Gewichten des Körpers dort. Normalen = die des
// Stoff-Rands (von außen beleuchtet wie der Stoff daneben). _RAND: 0,5 Rand, 1 innen – avatars.js legt dort das Stoff-Muster ohne Nummer,
// die Proben zählen den Streifen weder als Stoff-Rand noch als Durchstechen (er steckt mit dem Innenrand absichtlich im Körper).
function umschlag(m, basis, ZL, famFl, LL, kandidaten) {
  const R = ZL.R || (ZL.R = []); while (R.length < ZL.P.length / 3) R.push(0);
  // (nur die Körperteile, die am Rand-Punkt auch die Gewichte stellen, dazu der Schwanz – der Saum-Streifen endet nicht an der Pfote)
  const koerper = (q, kand) => { let d = 9, k = null; for (const [kk, F] of Object.entries(famFl)) { if (!kand.has(kk) && kk !== 'schwanz') continue; const x = F.sdf.f(...q); if (x < d) { d = x; k = kk; } } return [d, k]; };
  const dritte = new Map(); // Randkante → dritter Punkt ihres Dreiecks (Richtung „aus der Öffnung hinaus“ = vom Stoff weg)
  for (let t = 0; t < m.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = m.idx[t + k], b = m.idx[t + (k + 1) % 3]; dritte.set(a + ',' + b, m.idx[t + (k + 2) % 3]); dritte.set(b + ',' + a, m.idx[t + (k + 2) % 3]); }
  const P = (g) => [ZL.P[g * 3], ZL.P[g * 3 + 1], ZL.P[g * 3 + 2]], maxS = LL.umschlagMax || 0.045;
  let streifen = 0, gekappt = 0, sB = 0, nB = 0, mxB = 0;
  for (const L of randSchleifen(m.idx)) {
    const n = L.length; if (n < 3) continue;
    const R0 = ZL.P.length / 3;
    for (const i of L) {
      const g = basis + i, r = P(g), nn = [ZL.N[g * 3], ZL.N[g * 3 + 1], ZL.N[g * 3 + 2]], kand = kandidaten(r);
      let s = 0.001, q = r, hit = null;
      for (; s <= maxS; s += 0.001) { q = sub(r, mul(nn, s)); const [d, k] = koerper(q, kand); if (d <= -0.0015) { hit = k; break; } }
      if (!hit) { gekappt++; s = maxS; q = sub(r, mul(nn, s)); hit = koerper(q, kand)[1]; }
      sB += s; nB++; mxB = Math.max(mxB, s);
      ZL.P.push(...r); ZL.N.push(...nn); for (let k = 0; k < 4; k++) { ZL.JJ.push(ZL.JJ[g * 4 + k]); ZL.WW.push(ZL.WW[g * 4 + k]); } R.push(0.5);
      ZL.P.push(...q); ZL.N.push(...nn); for (const [j, x] of vier(famFl[hit].naechst(q).w)) { ZL.JJ.push(j); ZL.WW.push(x); } R.push(1);
    }
    // Umlaufsinn: Vorderseite zeigt aus der Öffnung hinaus (vom Stoff weg) – dorthin, von wo man hineinschaut
    let pro = 0;
    for (let k = 0; k < n; k++) {
      const a = L[k], b = L[(k + 1) % n], c = dritte.get(a + ',' + b); if (c === undefined) continue;
      const A = P(basis + a), B = P(basis + b), C = P(basis + c), e = sub(B, A), mid = mul(add(A, B), 0.5);
      let o = sub(mid, C); o = sub(o, mul(e, dot(o, e) / (dot(e, e) || 1)));
      const qa = P(R0 + 2 * k + 1), fn = [e[1] * (qa[2] - A[2]) - e[2] * (qa[1] - A[1]), e[2] * (qa[0] - A[0]) - e[0] * (qa[2] - A[2]), e[0] * (qa[1] - A[1]) - e[1] * (qa[0] - A[0])];
      pro += dot(fn, o) > 0 ? 1 : -1;
    }
    for (let k = 0; k < n; k++) {
      const a = R0 + 2 * k, b = R0 + 2 * ((k + 1) % n);
      if (pro >= 0) ZL.IDX.push(a, b, b + 1, a, b + 1, a + 1); else ZL.IDX.push(a, b + 1, b, a, a + 1, b + 1);
    }
    streifen++;
  }
  return `Umschlag ${streifen} Schleifen, Breite Mittel ${(sB / nB * 100).toFixed(1)} cm, größte ${(mxB * 100).toFixed(1)} cm, ${gekappt} gekappt`;
}

// ---------------------------------------------------------------- Vorlage lesen
async function vorlage(ref, form) {
  const doc = await io.read(path.join(ROOT, 'assets', 'avatars', ref + '.glb'));
  const root = doc.getRoot();
  const skin = root.listSkins()[0], joints = skin.listJoints(), ibm = skin.getInverseBindMatrices();
  const kopfY0 = joints.find((n) => kurz(n.getName()) === 'Head').getWorldMatrix()[13];
  let senken = 0;
  if (form) {
    // n10: Glieder kürzen – die Länge eines Bip01-Knochens ist die Verschiebung seines Kindes (Unterarm, Hand, Unterschenkel, Fuß)
    const knoten = Object.fromEntries(root.listNodes().map((n) => [kurz(n.getName()), n]));
    const sohle = () => Math.min(...['L', 'R'].flatMap((sd) => ['Foot', 'Toe0'].map((k) => knoten[sd + '_' + k].getWorldMatrix()[13])));
    const y0 = sohle();
    for (const sd of ['L', 'R']) {
      for (const [k, f] of [['Forearm', form.arm], ['Hand', form.arm], ['Calf', form.bein], ['Foot', form.bein]]) knoten[sd + '_' + k].setTranslation(knoten[sd + '_' + k].getTranslation().map((v) => v * f));
    }
    // n14: kürzerer Rumpf – Wirbel-Knochen (Länge = Verschiebung des Kindes: Spine1, Spine2, Neck) × rumpf; Kopf und Schultern sinken
    let rumpfSenk = 0;
    if (form.rumpf && form.rumpf !== 1) {
      const kopf0 = knoten.Head.getWorldMatrix()[13];
      for (const k of ['Spine1', 'Spine2', 'Neck']) knoten[k].setTranslation(knoten[k].getTranslation().map((v) => v * form.rumpf));
      rumpfSenk = kopf0 - knoten.Head.getWorldMatrix()[13];
    }
    // ganzes Skelett absenken (Bip01 trägt keine Animation), damit Knöchel und Zehen wieder so hoch über dem Rasen sind wie vorher
    senken = sohle() - y0;
    const b = knoten.Bip01, t = b.getTranslation();
    b.setTranslation([t[0], t[1] - senken, t[2]]).setExtras({ ...(b.getExtras() || {}), senken, bein: form.bein, arm: form.arm, kopf: form.kopf, ...(form.schritt ? { schritt: form.schritt } : {}), ...(rumpfSenk ? { rumpf: form.rumpf, rumpfSenk } : {}) });
  }
  const W = joints.map((n) => new THREE.Matrix4().fromArray(n.getWorldMatrix()));
  const G = { kopfY0 };
  joints.forEach((n, i) => { G[kurz(n.getName())] = [W[i].elements[12], W[i].elements[13], W[i].elements[14]]; });
  // Haut des Menschen in Welt-Koordinaten (Ruhepose) mit Gewichten
  const B = joints.map((n, i) => W[i].clone().multiply(new THREE.Matrix4().fromArray(ibm.getElement(i, []))));
  const haut = { p: [], j: [], w: [] };
  const v = new THREE.Vector3(), acc = new THREE.Vector3(), tmp = new THREE.Vector3();
  for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
    const P = prim.getAttribute('POSITION'), J = prim.getAttribute('JOINTS_0'), Wt = prim.getAttribute('WEIGHTS_0');
    const pe = [], je = [], we = [];
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, pe); J.getElement(i, je); Wt.getElement(i, we);
      v.fromArray(pe); acc.set(0, 0, 0);
      let ws = 0; for (let k = 0; k < 4; k++) if (we[k] > 0) { acc.addScaledVector(tmp.copy(v).applyMatrix4(B[je[k]]), we[k]); ws += we[k]; }
      acc.multiplyScalar(1 / ws);
      haut.p.push(acc.x, acc.y, acc.z); haut.j.push([...je]); haut.w.push(we.map((x) => x / ws));
    }
  }
  return { doc, root, skin, joints, G, haut, senken, namen: joints.map((n) => kurz(n.getName())) };
}

// Körpergegend eines Knochens (für die Gewichts-Übernahme)
function gegend(n) {
  if (/^(L|R)_(Clavicle)$/.test(n)) return 'rumpf';
  const m = /^(L|R)_(UpperArm|Forearm|Hand|Finger\d*)$/.exec(n); if (m) return 'arm' + m[1];
  const b = /^(L|R)_(Thigh|Calf|Foot|Toe\d*)$/.exec(n); if (b) return 'bein' + b[1];
  if (/^(Pelvis|Spine\d?|Neck)$/.test(n)) return 'rumpf';
  return 'kopf';
}

// ---------------------------------------------------------------- ein Tier bauen
// Nacharbeit 09.12. (langes Leibchen): Rückennummer wieder so groß wie bis 0.16.x – Feld 26 cm hoch, Bogen 19 cm breit (an _n16
// gemessen: tests/node/leibchen_probe.mjs), Oberkante 3 cm unter der Rücken-Oberkante des Leibchens. Winkel wie avatars.js um die
// Leibchen-Mitte (Mittel aller Punkte); r = Abstand der Rückenfläche von dieser Mitte in Feldhöhe. frei = Unterkante der Ziffer
// (18 % der Feldhöhe über der Feld-Unterkante) − Oberkante der Schwanz-Öffnung in der Rückenmitte (> 0: Nummer ganz darüber).
const NUMMER_H = 0.26, NUMMER_BOGEN = 0.19;
function nummerFeldBau(lb, m) {
  const n = m.pos.length / 3, P = lb.P;
  let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += m.pos[i * 3]; cz += m.pos[i * 3 + 2]; } cx /= n; cz /= n;
  let oben = -9; for (let i = 0; i < n; i++) if (Math.abs(m.pos[i * 3] - cx) < 0.03 && m.pos[i * 3 + 2] < cz) oben = Math.max(oben, m.pos[i * 3 + 1]);
  const yc = oben - 0.03 - NUMMER_H / 2;
  const ruecken = (x, y) => { let t = 0; while (t < 0.6 && lb.sdf.f(x, y, cz - t) < 0) t += 0.002; return t; };
  const r = ruecken(cx, yc);
  let loch = -9; // höchster Punkt der Rückenmitte (± 6 cm), an dem der Stoff für den Schwanz ausgeschnitten ist
  if (lb.schwanz) for (let y = yc; y > P[1] - 0.25 && loch < -1; y -= 0.004) for (let x = cx - 0.06; x <= cx + 0.06; x += 0.01) { const t = ruecken(x, y); if (lb.schwanz.f(x, y, cz - t) < lb.loch) { loch = y; break; } }
  return { dy: yc - P[1], h: NUMMER_H, breit: NUMMER_BOGEN / r, r, frei: yc - NUMMER_H / 2 + 0.18 * NUMMER_H - loch };
}

async function baue(name) {
  const t0 = Date.now();
  const def = TIERE[name];
  const V = await vorlage(def.ref, FORM);
  const plan = bauplan(name, V.G, FORM);
  const koerper = plan.familien.filter((f) => !/augen|nase|mund/.test(f.name));
  const alle = (x, y, z) => { let d = 9; for (const f of koerper) { const q = f.sdf.f(x, y, z); if (q < d) d = q; } return d; };
  // Knochen: Vorlage ohne Gesicht + Ohr/Schwanz
  const neu = Object.keys(plan.knochen);
  const jn = V.namen.filter((n) => !FACE.test(n)).concat(neu);
  const ji = Object.fromEntries(jn.map((n, i) => [n, i]));
  const kopfJ = ji.Head, beckenJ = ji.Pelvis, handJ = { L: ji.L_Hand, R: ji.R_Hand };
  const mapJ = (vi) => { // Knochen-Index der Vorlage → neuer Index (Finger → Hand, Gesicht → Kopf)
    const n = V.namen[vi];
    const f = /^(L|R)_Finger/.exec(n); if (f) return handJ[f[1]];
    return ji[n] ?? kopfJ;
  };
  // Haut-Punkte der Vorlage je Gegend (nach dem stärksten Knochen)
  const proGegend = {};
  for (let i = 0; i < V.haut.w.length; i++) {
    let bk = 0; for (let k = 1; k < 4; k++) if (V.haut.w[i][k] > V.haut.w[i][bk]) bk = k;
    const g = gegend(V.namen[V.haut.j[i][bk]]);
    (proGegend[g] = proGegend[g] || []).push(i);
  }
  const Z = { P: [], N: [], C0: [], C1: [], JJ: [], WW: [], IDX: [] }, ZL = { P: [], N: [], JJ: [], WW: [], IDX: [] }, koerper0 = [];
  const stat = [];
  const teil = (fam, m, Z, farbig) => {
    const nv = m.pos.length / 3, basis = Z.P.length / 3;
    // Nachbarn (für die Gewichts-Glättung)
    const nb = Array.from({ length: nv }, () => new Set());
    for (let t = 0; t < m.idx.length; t += 3) { const [a, b, c] = [m.idx[t], m.idx[t + 1], m.idx[t + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    const w = Array.from({ length: nv }, () => new Map());
    for (let i = 0; i < nv; i++) {
      const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
      const n = grad(fam.sdf.f, p);
      Z.P.push(...p); Z.N.push(...n);
      if (farbig) {
        // Umgebungsverdeckung aus dem Feld aller Körperstücke (5 Schritte längs der Normalen)
        let occ = 0;
        for (let s = 1; s <= 5; s++) { const hh = 0.018 * s; occ += (hh - Math.min(hh, alle(p[0] + n[0] * hh, p[1] + n[1] * hh, p[2] + n[2] * hh))) / 2 ** s; }
        const ao = Math.max(0.5, 1 - occ * 9);
        const q = fam.inv ? fam.inv(p) : p; // n10: vergrößerter Kopf – Farbe am Punkt der Grundform
        const mal = male(fam.farbe(q, n), q);
        const fell = mal.fell * 0.45 + (mal.naht ? 0.5 : 0);
        Z.C0.push(mal.aussen[0] * ao, mal.aussen[1] * ao, mal.aussen[2] * ao, fell);
        const d = Math.max(-1, Math.min(1, mal.d / D_MAX));
        Z.C1.push(...[mal.innen[0] * ao, mal.innen[1] * ao, mal.innen[2] * ao].map((x) => Math.round(Math.sqrt(Math.max(0, Math.min(1, x))) * 255)), Math.round((0.5 + 0.5 * d) * 255));
      }
      // Gewichte
      const k = fam.klasse;
      if (fam.gewichte) for (const [j, x] of fam.gewichte(p)) w[i].set(j, x); // (09.12., langes Leibchen: wie der Körper darunter)
      else if (k === 'kopf') w[i].set(kopfJ, 1);
      else if (k === 'augeL' || k === 'augeR') w[i].set(ji['Auge_' + k.slice(4)], 1); // 23.12.: blinzeln
      else if (k === 'ohrL' || k === 'ohrR' || k === 'schwanz') {
        const bn = k === 'schwanz' ? 'Schwanz' : 'Ohr_' + k.slice(3), b = plan.knochen[bn];
        const dist = Math.hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2]);
        const a = Math.min(1, Math.max(0, (dist - 0.015) / 0.05));
        w[i].set(ji[bn], a); if (a < 1) w[i].set(k === 'schwanz' ? beckenJ : kopfJ, 1 - a);
      } else {
        const liste = proGegend[k] || [];
        let best = -1, bd = 1e9;
        for (const q of liste) { const dx = V.haut.p[q * 3] - p[0], dy = V.haut.p[q * 3 + 1] - p[1], dz = V.haut.p[q * 3 + 2] - p[2]; const dd = dx * dx + dy * dy + dz * dz; if (dd < bd) { bd = dd; best = q; } }
        for (let s = 0; s < 4; s++) { const ww = V.haut.w[best][s]; if (ww > 0) { const j = mapJ(V.haut.j[best][s]); w[i].set(j, (w[i].get(j) || 0) + ww); } }
      }
    }
    // Glätten (nur Rumpf, Arme, Beine – sonst sind die Gewichte schon glatt)
    if (/rumpf|arm|bein/.test(fam.klasse)) {
      for (let it = 0; it < (fam.glaetten ?? 6); it++) {
        const nw = w.map((wi, i) => { const r = new Map(); for (const [j, x] of wi) r.set(j, x * 0.5); const ns = nb[i]; const f = 0.5 / (ns.size || 1); for (const q of ns) for (const [j, x] of w[q]) r.set(j, (r.get(j) || 0) + x * f); if (!ns.size) for (const [j, x] of wi) r.set(j, x); return r; });
        for (let i = 0; i < nv; i++) w[i] = nw[i];
      }
    }
    // (Feinschliff 10.12., langes Leibchen: Gewichte längs jeder Randschleife mitteln – Gauß über die Bogenlänge, σ = randGlatt. Springen
    // die Gewichte zwischen benachbarten Randpunkten, reißt der Rand in Posen zu Zacken auseinander.)
    if (fam.randGlatt) for (const L of randSchleifen(m.idx)) {
      const n = L.length, s = [0], pt = (i) => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
      for (let k = 0; k < n; k++) { const a = pt(L[k]), b = pt(L[(k + 1) % n]); s.push(s[k] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
      const ges = s[n], sg = fam.randGlatt;
      const neu = L.map((_, k) => { const r = new Map(); let gs = 0;
        for (let q = 0; q < n; q++) { let ds = Math.abs(s[q] - s[k]); ds = Math.min(ds, ges - ds); const gw = Math.exp(-0.5 * (ds / sg) ** 2); if (gw < 1e-3) continue; gs += gw; for (const [j, x] of w[L[q]]) r.set(j, (r.get(j) || 0) + gw * x); }
        for (const [j, x] of r) r.set(j, x / gs); return r; });
      L.forEach((i, k) => { w[i] = neu[k]; });
    }
    for (let i = 0; i < nv; i++) {
      const top = [...w[i]].sort((a, b) => b[1] - a[1]).slice(0, 4);
      const s = top.reduce((a, b) => a + b[1], 0) || 1;
      for (let k = 0; k < 4; k++) { Z.JJ.push(top[k] ? top[k][0] : 0); Z.WW.push(top[k] ? top[k][1] / s : 0); }
    }
    for (let t = 0; t < m.idx.length; t++) Z.IDX.push(m.idx[t] + basis);
  };
  const famFl = {}; // (Feinschliff 10.12.: Körperflächen von Rumpf, Armen, Beinen, Schwanz für Gewichte und Umschlag des langen Leibchens)
  const lbFein = !!(plan.familien.leibchen && plan.familien.leibchen.LL && plan.familien.leibchen.LL.fein);
  for (const fam of plan.familien) {
    let m = netz(fam.sdf, fam.h);
    const roh = m.idx.length / 3;
    m = vereinfache(m, fam.tris, /^(pupille|augenglanz)/.test(fam.name) ? 0.08 : 0.02, S5 && fam.name === 'kopf' ? merkmale(fam, m) : null);
    stat.push(`${fam.name} ${roh}→${m.idx.length / 3}`);
    const b0 = Z.P.length / 3;
    teil(fam, m, Z, true);
    if (/^(rumpf|arm[LR]|bein[LR])$/.test(fam.klasse)) for (let i = b0; i < Z.P.length / 3; i++) koerper0.push(i); // Punkte von Rumpf, Armen, Beinen
    if (lbFein && /^(rumpf|arm[LR]|bein[LR]|schwanz)$/.test(fam.klasse)) famFl[fam.klasse] = koerperFlaeche(Z, b0, m.idx, fam.sdf);
  }
  // Leibchen: Hülle über dem Rumpf, Saum/Hals/Armlöcher exakt geschnitten (Dreiecke an der Schnittlinie geteilt)
  const lb = plan.familien.leibchen;
  let nummer = null;
  if (lb) {
    const LL = lb.LL || {}, fein = lbFein;
    // (Feinschliff 10.12., fein: erst das dichte Netz schneiden – Nullstelle genau –, dann vereinfachen; der Rand wird dabei nur längs
    // seiner selbst ausgedünnt. Bisher wurde das schon auf lb.tris vereinfachte Netz geschnitten: dessen grobe Dreiecke machten Saum und
    // Ärmel schon in der Ruhepose 4–7 mm zackig, tests/node/leibchen_rand_probe.mjs)
    const m = fein ? vereinfache(schneide(netz(lb.sdf, 0.009), lb.schnitt, lb.sdf, true), LL.trisFein) : schneide(vereinfache(netz(lb.sdf, 0.009), lb.tris || 1100), lb.schnitt, lb.sdf);
    stat.push(`leibchen ${m.idx.length / 3}`);
    // langes Leibchen (09.12.): Hautgewichte vom nächsten Punkt des Körpers darunter (Rumpf, Arme, Beine), danach geglättet wie sonst –
    // der Stoff folgt Ärmchen und Oberschenkeln wie das Fell (mit den Gewichten der Menschen-Haut sticht der Körper in Posen durch)
    // (Abgestimmt mit tests/node/leibchen_durch_probe.mjs: mit den Gewichten der Menschen-Haut stach der Rumpf in Posen 2–4× so oft durch;
    // breiteres Glätten, weichere Achsel, Oberschenkel-Stoff halb am Becken, Gewichte nur vom Körperteil darunter oder Ärmel starr am
    // Oberarm brachten nichts oder mehr Durchdringungen)
    // Feinschliff 10.12. (fein): nicht vom nächsten Eckpunkt (Gewichte sprangen zwischen Nachbarn am Rand bis 0,8), sondern vom nächsten
    // Punkt der Körperfläche (zwischen den Ecken gemittelt); liegen mehrere Körperteile ähnlich nah, weich nach Abstand gemischt (tau).
    // Welche Teile mitreden, sagt die Hülle des Stoffs (lb.teile: Rumpf, Oberarm- und Oberschenkel-Kegel): Ärmel nur Arm + Rumpf (sonst
    // nahm der Ärmel-Rand neben der Hüfte Oberschenkel-Gewichte an), Hüfte/Saum Rumpf + Beine, Rumpf dazu die Arme nur an der Schulter
    // (Arm-Kegel höchstens armNah weiter weg als der Rumpf)
    const kandidaten = (p) => {
      const dc = {}; for (const [k, s] of Object.entries(lb.teile)) dc[k] = s.f(...p);
      let wer = 'rumpf'; for (const k in dc) if (dc[k] < dc[wer]) wer = k;
      const kand = new Set(['rumpf', wer]);
      if (wer !== 'rumpf' && /^arm/.test(wer) && LL.aermelArm) kand.delete('rumpf'); // (Ärmel nur am Arm: folgt dem Oberarm wie das Fell darunter)
      if (wer !== 'rumpf' && /^bein/.test(wer)) { kand.add('beinL'); kand.add('beinR'); }
      if (wer === 'rumpf') { kand.add('beinL'); kand.add('beinR'); for (const s of ['armL', 'armR']) if (dc[s] !== undefined && dc[s] < dc.rumpf + (LL.armNah ?? 0.02)) kand.add(s); }
      return kand;
    };
    const gewichte = fein ? (p) => {
      const c0 = [...kandidaten(p)].filter((k) => famFl[k]).map((k) => famFl[k].naechst(p)), dmin = Math.min(...c0.map((c) => c.d)), r = new Map(); let s = 0;
      for (const c of c0) { const a = Math.exp(-(c.d - dmin) / LL.tau); if (a < 0.01) continue; s += a; for (const [j, x] of c.w) r.set(j, (r.get(j) || 0) + a * x); }
      for (const [j, x] of r) r.set(j, x / s); return r; }
      : lb.lang ? (p) => { let q = 0, bd = 1e9; for (const i of koerper0) { const d = (Z.P[i * 3] - p[0]) ** 2 + (Z.P[i * 3 + 1] - p[1]) ** 2 + (Z.P[i * 3 + 2] - p[2]) ** 2; if (d < bd) { bd = d; q = i; } }
        const r = new Map(); for (let k = 0; k < 4; k++) if (Z.WW[q * 4 + k] > 0) r.set(Z.JJ[q * 4 + k], (r.get(Z.JJ[q * 4 + k]) || 0) + Z.WW[q * 4 + k]); return r; } : null;
    const basis = ZL.P.length / 3;
    teil({ sdf: lb.sdf, klasse: 'rumpf', gewichte, ...(fein ? { glaetten: LL.glaetten, randGlatt: LL.randGlatt } : {}) }, m, ZL, false);
    if (lb.lang) nummer = nummerFeldBau(lb, m);
    if (fein && LL.umschlag) stat.push(umschlag(m, basis, ZL, famFl, LL, kandidaten));
    // (Feinschliff 10.12., einzug: Fell unter dem Stoff leicht einziehen – Rumpf, Ober-Arme und -Schenkel, soweit das Leibchen sie deckt,
    // um bis zu einzug längs der Normalen nach innen, ab einzugRand[0] vom nächsten Stoff-Rand weich bis einzugRand[1] auf voll. Sichtbar
    // bleibt nur, was aus den Öffnungen schaut (unverändert); dafür mehr Luft unter dem Stoff, wenn Arme oder Beine ihn mitziehen.)
    if (fein && LL.einzug) {
      const rand = []; for (const L of randSchleifen(m.idx)) for (const i of L) rand.push([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]);
      const [r0, r1] = LL.einzugRand || [0.02, 0.05]; let nE = 0, sE = 0;
      for (const i of koerper0) {
        const p = [Z.P[i * 3], Z.P[i * 3 + 1], Z.P[i * 3 + 2]];
        if (lb.sdf.f(...p) > 0 || lb.schnitt(p) > 0) continue;
        let dr = 9; for (const q of rand) { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < dr) dr = d; }
        dr = Math.sqrt(dr);
        if (S5) { // 24.12.: unter dem Stoff kein langes Fell (sonst sticht die Fell-Hülle durchs Trikot); am Rand auf 2 cm weich
          const c = i * 4 + 3, a = Z.C0[c], naht = a >= 0.475 ? 0.5 : 0, u = Math.min(1, dr / 0.02), k = 1 - u * u * (3 - 2 * u);
          Z.C0[c] = naht + (a - naht) * (0.16 + 0.84 * k);
        }
        if (dr <= r0) continue;
        const t = Math.min(1, (dr - r0) / (r1 - r0)), e = LL.einzug * t * t * (3 - 2 * t);
        for (let k = 0; k < 3; k++) Z.P[i * 3 + k] -= Z.N[i * 3 + k] * e;
        nE++; sE += e;
      }
      stat.push(`Fell unter dem Stoff eingezogen: ${nE} Punkte, Mittel ${(sE / (nE || 1) * 1000).toFixed(1)} mm`);
    }
  }
  const { P, N, C0, C1, JJ, WW, IDX } = Z;
  // ---- Ausgabe: Dokument der Vorlage umbauen
  const { doc, root, skin } = V;
  const nodeByName = Object.fromEntries(root.listNodes().map((n) => [kurz(n.getName()), n]));
  // Gesichtsknochen raus (aus dem Skin und aus der Szene)
  for (const j of skin.listJoints()) if (!(kurz(j.getName()) in ji)) skin.removeJoint(j);
  for (const n of root.listNodes()) if (FACE.test(kurz(n.getName()))) n.dispose();
  // neue Knochen (Ohren am Kopf, Schwanz am Becken), Ruhelage = Basis des Teils
  for (const bn of neu) {
    const parent = nodeByName[bn === 'Schwanz' ? 'Pelvis' : 'Head'];
    const pw = new THREE.Matrix4().fromArray(parent.getWorldMatrix());
    const lp = new THREE.Vector3(...plan.knochen[bn]).applyMatrix4(pw.clone().invert());
    const node = doc.createNode(bn).setTranslation([lp.x, lp.y, lp.z]);
    if (/^Auge_/.test(bn)) node.setRotation(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(pw)).invert().toArray()); // 23.12.: Achsen wie die Welt in der Ruhepose (Blinzeln = scale.y)
    parent.addChild(node); skin.addJoint(node); nodeByName[bn] = node;
  }
  const order = skin.listJoints().map((n) => kurz(n.getName()));
  if (order.join() !== jn.join()) {
    // Reihenfolge der Gelenke im Skin = Indizes in JOINTS_0 → umrechnen
    const re = jn.map((n) => order.indexOf(n));
    if (re.some((x) => x < 0)) throw new Error('Knochen fehlt: ' + jn.filter((n, i) => re[i] < 0));
    for (let i = 0; i < JJ.length; i++) JJ[i] = re[JJ[i]];
    for (let i = 0; i < ZL.JJ.length; i++) ZL.JJ[i] = re[ZL.JJ[i]];
  }
  const ib = new Float32Array(order.length * 16);
  order.forEach((n, i) => ib.set(new THREE.Matrix4().fromArray(nodeByName[n].getWorldMatrix()).invert().elements, i * 16));
  const buf = root.listBuffers()[0];
  skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ib).setBuffer(buf));
  const meshNode = root.listNodes().find((n) => n.getSkin() && n.getMesh());
  for (const n of root.listNodes()) if (n.getMesh() && n !== meshNode) n.dispose();
  for (const t of root.listTextures()) t.dispose();
  for (const mt of root.listMaterials()) mt.dispose();
  const old = meshNode.getMesh();
  const mat = doc.createMaterial('plush_body').setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(1).setMetallicFactor(0);
  const acc = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', acc('VEC3', new Float32Array(P)))
    .setAttribute('NORMAL', acc('VEC3', new Float32Array(N)))
    .setAttribute('COLOR_0', acc('VEC4', new Float32Array(C0)))
    .setAttribute('_INNEN', acc('VEC4', new Uint8Array(C1), true))
    .setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(JJ)))
    .setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(WW)))
    .setIndices(acc('SCALAR', new Uint16Array(IDX)))
    .setMaterial(mat);
  const mesh = doc.createMesh(name).addPrimitive(prim);
  if (ZL.IDX.length) {
    const lprim = doc.createPrimitive()
      .setAttribute('POSITION', acc('VEC3', new Float32Array(ZL.P)))
      .setAttribute('NORMAL', acc('VEC3', new Float32Array(ZL.N)))
      .setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(ZL.JJ)))
      .setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(ZL.WW)))
      .setIndices(acc('SCALAR', new Uint16Array(ZL.IDX)))
      .setMaterial(doc.createMaterial('leibchen').setRoughnessFactor(0.82).setMetallicFactor(0).setDoubleSided(true));
    // (Feinschliff 10.12.: Umschlag-Punkte markiert, 0,5 = Rand, 1 = innen – je Punkt vier Bytes, meshopt verlangt durch 4 teilbare Schritte)
    if (ZL.R) lprim.setAttribute('_RAND', acc('VEC4', new Uint8Array(ZL.R.flatMap((x) => [Math.round(x * 255), 0, 0, 0])), true));
    mesh.addPrimitive(lprim);
  }
  meshNode.setMesh(mesh).setName(name);
  old.dispose();
  // langes Leibchen: Rückennummer-Feld (relativ zum Becken, Ruhepose) für avatars.js nummerFeld in die Extras von Bip01
  if (nummer) { const b = nodeByName.Bip01; b.setExtras({ ...(b.getExtras() || {}), nummer: [nummer.dy, nummer.h, nummer.breit].map((x) => +x.toFixed(4)) }); stat.push(`nummer h ${nummer.h} m, Mitte ${(nummer.dy * 100).toFixed(1)} cm über dem Becken, ${nummer.breit.toFixed(3)} rad (Rücken ${(nummer.r * 100).toFixed(1)} cm), Ziffer-Unterkante − Schwanz-Öffnung ${(nummer.frei * 100).toFixed(1)} cm`); }
  for (const e of root.listExtensionsUsed()) if (/webp|basisu|texture/i.test(e.extensionName)) e.dispose();
  await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeGeneric: 8 }));
  fs.mkdirSync(OUT, { recursive: true });
  const out = path.join(OUT, name + '.glb');
  await io.write(out, doc);
  if (P.length / 3 > 65535) throw new Error('zu viele Punkte');
  const hoehe = Math.max(...P.filter((_, i) => i % 3 === 1)), tief = Math.min(...P.filter((_, i) => i % 3 === 1));
  const kb = fs.statSync(out).size / 1024;
  console.log(`${name.padEnd(8)} ${(IDX.length / 3).toString().padStart(5)} Dreiecke, ${(P.length / 3)} Punkte, ${kb.toFixed(0)} KB, Höhe ${hoehe.toFixed(2)} m, Sohle ${tief.toFixed(3)} m, ${order.length} Knochen, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log('   ', stat.join(' · '));
  return { name, sex: def.sex, ref: def.ref, tris: IDX.length / 3, kb: +kb.toFixed(1), hoehe: +hoehe.toFixed(3), knochen: neu, ...(FORM ? { form: FORM, senken: +V.senken.toFixed(4) } : {}) };
}

const namen = process.argv.slice(2).filter((a) => !a.startsWith('--')); // (09.12.: Schalter wie --n16 sind keine Tiernamen)
if (!namen.length) namen.push(...Object.keys(TIERE));
const info = fs.existsSync(path.join(OUT, 'kuscheltiere.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'kuscheltiere.json'), 'utf8')) : {};
for (const n of namen) info[n] = await baue(n);
fs.writeFileSync(path.join(OUT, 'kuscheltiere.json'), JSON.stringify(info, null, 1) + '\n');
