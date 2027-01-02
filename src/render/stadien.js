// Kulissen der Stadien (Peter 26.12.2026: „ganz verrückte locations auf der erde … Schmetterlingswiese … unter Wasser oder im Weltraum“).
// Liste und Physik: src/stadien.js. Alles prozedural, ohne Bilddateien. Beim Spielen füllt der Platz rund 90 % des Bildes und Himmel ist
// nie zu sehen → das Thema steckt in Platzfarbe, Boden, Licht und Partikeln; Himmel und große Bauten sieht man im Menü, im Kameraflug
// vor dem Anpfiff (Stadien.flug) und in der Wiederholung.
// Der Park wird nicht abgebaut, sondern über Kamera-Ebenen (Layer 31) unsichtbar: kulisse.js und umgebung.js schalten visible je Bild selbst.
import { ausbauBauen, tribuenenPlaetze } from './ausbau.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from './stimmung.js';
import { PUBLIKUM } from './zuschauer.js';
import { berg, TAFEL, KRATER, stroeme } from './stadien_berge.js';

const PI2 = Math.PI * 2, AUS = 31;
const PARK = new Set(['umgebung', 'o3_himmel', 'o3_baumring', 'o3_hecke', 'o3_blumen', 'o3_laternen', 'o3_laternenlicht', 'o3_laternenhof']);

// Sammelt gefärbte Teile zu einem Netz (1 Draw-Call)
export class Bau {
  constructor() { this.t = []; }
  teil(geo, farbe, x, y, z, { s = 1, sx = s, sy = s, sz = s, rx = 0, ry = 0, rz = 0, oben = null } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new THREE.Color(farbe), c2 = oben == null ? c : new THREE.Color(oben);
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, h = Math.max(1e-6, g.boundingBox.max.y - y0), p = g.attributes.position, f = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y0) / h; f[i * 3] = c.r + (c2.r - c.r) * k; f[i * 3 + 1] = c.g + (c2.g - c.g) * k; f[i * 3 + 2] = c.b + (c2.b - c.b) * k; }
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.setAttribute('color', new THREE.BufferAttribute(f, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    this.t.push(g); return this;
  }
  fertig(g) { if (g) this.t.push(g); return this; } // schon gefärbt und am Platz (stadien_berge.js)
  netz(mat, name) { if (!this.t.length) return null; const m = new THREE.Mesh(mergeGeometries(this.t), mat); m.name = name; m.matrixAutoUpdate = false; return m; }
}
export const kugel = new THREE.SphereGeometry(1, 14, 10), klein = new THREE.SphereGeometry(1, 8, 6), kegel = new THREE.ConeGeometry(1, 1, 10).translate(0, 0.5, 0), kasten = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export const rohr = new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0), brocken = new THREE.IcosahedronGeometry(1, 0), pyramide = new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0), ring = new THREE.TorusGeometry(1, 0.28, 8, 16);

// Nahtlose Bodenkachel (24 m): Flecken aus mehreren Farben, dazu Zeichnung je Stadion. mal(g, ppm, kachel, R)
function bodenTextur(grund, flecken, mal = null, seed = 5) {
  const N = 512, M = 24, ppm = N / M, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), R = mulberry32(seed); g.fillStyle = grund; g.fillRect(0, 0, N, N);
  const kachel = (x, y, r, f) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) if (x + ox > -r && x + ox < N + r && y + oy > -r && y + oy < N + r) { g.save(); g.translate(x + ox, y + oy); f(g); g.restore(); } };
  for (const [farbe, n, r0, r1, a] of flecken) for (let i = 0; i < n; i++) {
    const r = (r0 + R() * (r1 - r0)) * ppm;
    kachel(R() * N, R() * N, r, (h) => { const v = h.createRadialGradient(0, 0, 0, 0, 0, r); v.addColorStop(0, farbe); v.addColorStop(1, farbe.slice(0, 7) + '00'); h.globalAlpha = a; h.fillStyle = v; h.beginPath(); h.arc(0, 0, r, 0, PI2); h.fill(); });
  }
  if (mal) mal(g, ppm, kachel, R, N);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(220 / M, 220 / M); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Partikel im Spielraum: art bestimmt Bewegung und Aussehen; dezent, damit der Ball immer das Auffälligste bleibt
function partikel({ n, farbe, px, tempo, seite = 0, schwank = 0.5, glanz = 0, box = [34, 8, 24], alpha = 0.6 }) {
  const R = mulberry32(17), p = new Float32Array(n * 3), a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { p[i * 3] = R() * box[0]; p[i * 3 + 1] = R() * box[1]; p[i * 3 + 2] = R() * box[2]; a[i * 2] = R(); a[i * 2 + 1] = 0.6 + R() * 0.8; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 2));
  const u = { uT: { value: 0 }, uPx: { value: 400 }, uF: { value: new THREE.Color(...farbe) }, uV: { value: new THREE.Vector3(seite, tempo, schwank) }, uB: { value: new THREE.Vector3(...box) }, uG: { value: glanz }, uA: { value: alpha }, uR: { value: px } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, blending: glanz === 2 ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec2 a; uniform float uT, uPx, uR; uniform vec3 uV, uB; varying float vA;
      void main(){ vec3 p = position; p.xy += uV.xy * uT * a.y; p.x += sin(uT * (0.7 + a.x) + a.x * 40.0) * uV.z; p.z += cos(uT * (0.5 + a.x) + a.x * 70.0) * uV.z;
        p = mod(p, uB); vA = smoothstep(0.0, 0.8, p.y) * smoothstep(uB.y, uB.y - 1.5, p.y); p.xz -= uB.xz * 0.5;
        vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp(uPx * uR * a.y / -q.z, 1.0, 26.0); }`,
    fragmentShader: `uniform vec3 uF; uniform float uG, uA; varying float vA;
      void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard;
        float a = uG == 1.0 ? smoothstep(0.55, 0.92, r) * smoothstep(1.0, 0.92, r) + smoothstep(0.3, 0.0, length(d + vec2(0.16, 0.17)) * 2.0) : smoothstep(1.0, 0.2, r);
        gl_FragColor = vec4(uF, a * vA * uA); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.name = 'stadion_partikel'; m.userData.u = u; return m;
}

// Kleine Tiere auf Kreisbahnen um den Käfig: Fische (Schwanz schlägt) oder Schmetterlinge (Flügel klappen)
function schwarm(art, n, farben, reduce) {
  const R = mulberry32(23), g = new THREE.BufferGeometry();
  const V = art === 'fisch'
    ? [[0.5, 0, 0], [0, 0.24, 0], [-0.35, 0, 0], [0.5, 0, 0], [-0.35, 0, 0], [0, -0.24, 0], [-0.3, 0, 0], [-0.62, 0.22, 0], [-0.62, -0.22, 0], [0.1, 0.18, 0], [-0.12, 0.4, 0], [-0.2, 0.12, 0]]
    : [[0, 0, 0.12], [0.34, 0, 0.3], [0.3, 0, -0.04], [0, 0, 0.02], [0.3, 0, -0.04], [0.2, 0, -0.26], [0, 0, 0.12], [-0.3, 0, -0.04], [-0.34, 0, 0.3], [0, 0, 0.02], [-0.2, 0, -0.26], [-0.3, 0, -0.04]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(V.flat(), 3));
  const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', g.attributes.position); ig.instanceCount = n;
  const b = [], c = [];
  for (let i = 0; i < n; i++) {
    const innen = art !== 'fisch' && i % 3 === 0; // jeder dritte Schmetterling flattert dicht am Zaun
    b.push((innen ? 14 : 15.5) + R() * 8, R() * PI2, (art === 'fisch' ? 1 : 0.7) + R() * (art === 'fisch' ? 5 : 2.4), (0.04 + R() * 0.09) * (R() < 0.5 ? -1 : 1));
    const f = new THREE.Color(farben[i % farben.length]); c.push(f.r, f.g, f.b, (art === 'fisch' ? 0.7 : 0.75) + R() * 0.7);
  }
  ig.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); ig.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(c), 4));
  const u = { uT: { value: 0 }, uR: { value: reduce ? 0.3 : 1 } };
  const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aB, aC; uniform float uT, uR; varying vec3 vC; varying vec2 vP;
      void main(){ float t = uT * uR, w = aB.y + t * aB.w, s = sign(aB.w), y = aB.z + sin(t * 0.9 + aB.y * 5.0) * 0.4; vec3 p = position * aC.w;
        ${art === 'fisch' ? 'float k = sin(t * 9.0 + aB.y * 9.0) * 0.35 * max(0.0, 0.25 - position.x); p.z += k;' : 'float k = abs(sin(t * 11.0 + aB.y * 9.0)); p.y += abs(position.x) * aC.w * (1.7 * k - 0.5); p.x *= 1.0 - 0.45 * k; p = vec3(p.z, p.y, p.x);'}
        vec3 vor = normalize(vec3(-sin(w) * 1.25, 0.0, cos(w))) * s, quer = vec3(-vor.z, 0.0, vor.x);
        vec3 q = vec3(cos(w) * aB.x * 1.25, y, sin(w) * aB.x) + vor * p.x + vec3(0.0, p.y, 0.0) + quer * p.z;
        vec3 m = vec3(cos(w) * aB.x * 1.25, y, sin(w) * aB.x); float nah = smoothstep(9.0, 15.0, distance(cameraPosition, m)); q = mix(m, q, nah);
        vC = aC.rgb; vP = position.xy; gl_Position = nah < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
    fragmentShader: `varying vec3 vC; varying vec2 vP; void main(){ vec3 c = vC; ${art === 'fisch' ? 'c = mix(c, vec3(1.0), step(0.5, fract(vP.x * 3.2)) * 0.45); if (length(vP - vec2(0.3, 0.05)) < 0.045) c = vec3(0.02);' : ''} gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.name = 'stadion_schwarm'; m.userData.u = u; return m;
}

// Lichtnetz der Wasseroberfläche auf dem Platz
function kaustik(cage) {
  const u = { uT: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; varying vec2 vP; void main(){ vec2 p = vP * 0.85, q = p; float c = 0.0;
      for (int i = 0; i < 3; i++) { float t = uT * 0.55 * (1.0 - 0.28 * float(i)); q = p + vec2(cos(t - q.x) + sin(t + q.y), sin(t - q.y) + cos(t + q.x)); c += 1.0 / length(vec2(p.x / (sin(q.x + t) * 190.0), p.y / (cos(q.y + t) * 190.0)) + 1e-4); }
      c = clamp(1.17 - pow(max(0.0, c / 900.0), 1.4), 0.0, 1.0); c = pow(1.0 - abs(sin(vP.x * 0.9 + sin(vP.y * 0.7 + uT * 0.6) * 1.6 + uT * 0.35) * sin(vP.y * 1.1 + sin(vP.x * 0.8 - uT * 0.5) * 1.5)), 6.0) * (0.6 + 0.4 * c);
      gl_FragColor = vec4(vec3(0.45, 0.85, 0.9) * c * 0.09, 1.0); }` }));
  m.position.y = 0.012; m.renderOrder = 0.85; m.name = 'stadion_kaustik'; m.userData.u = u; return m;
}

// Zarte Zeichnung auf dem Platz (hochkant sieht man fast nur ihn): liegt unter den Linien, immer schwächer als sie. mal(g, R, w, h) in Pixeln
function platzbild(mal, alpha) {
  const W = 1024, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); mal(g, mulberry32(41), W, H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: alpha, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.position.y = 0.006; m.renderOrder = 0.8; m.receiveShadow = true; m.name = 'stadion_platzbild'; return m;
}
const strich = (g, R, f, n, l, br, W, H, knick = 0.5) => { g.lineCap = 'round'; g.strokeStyle = f; for (let i = 0; i < n; i++) { let x = R() * W, y = R() * H, w = R() * PI2; g.lineWidth = br * (0.5 + R()); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += Math.cos(w) * l / 6; y += Math.sin(w) * l / 6; w += (R() - 0.5) * knick; g.lineTo(x, y); } g.stroke(); } };
const mitteFrei = (g, W, H) => { g.globalCompositeOperation = 'destination-out'; const v = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 190); v.addColorStop(0, '#000'); v.addColorStop(0.6, 'rgba(0,0,0,.85)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; };
const PLATZ = {
  tal: [0.75, (g, R, W, H) => { for (let i = 0; i < 230; i++) { const k = i % 5, a = R() * W, b = (i % 3 ? (R() < 0.5 ? R() * 0.22 : 1 - R() * 0.22) : R()) * H; g.save(); g.translate(a, b); g.rotate(R() * PI2); g.fillStyle = ['#ffb3cf', '#ffffff', '#ffd98a', '#d9c2ff', '#ff9db8'][k]; g.beginPath(); g.ellipse(0, 0, 5 + R() * 4, 2.6 + R() * 2, 0, 0, PI2); g.fill(); g.restore(); } }],
  riff: [0.42, (g, R, W, H) => { for (let i = 0; i < 46; i++) { g.save(); g.translate(R() * W, R() * H); g.rotate(R() * PI2); const s = 5 + R() * 6; g.fillStyle = ['#e08a78', '#d9706c', '#a98ad0', '#b7967a'][i % 4]; g.beginPath(); if (i % 2) for (let j = 0; j < 10; j++) { const r = j % 2 ? s * 0.45 : s, w = j / 10 * PI2; g.lineTo(Math.cos(w) * r, Math.sin(w) * r); } else { g.arc(0, 0, s * 0.8, Math.PI, 0); g.lineTo(0, s * 0.7); } g.closePath(); g.fill(); g.restore(); } }],
  mars: [0.3, (g, R, W, H) => { for (let i = 0; i < 34; i++) { const r = 6 + R() * R() * 34, x = R() * W, y = R() * H; g.fillStyle = 'rgba(170,84,56,.4)'; g.beginPath(); g.arc(x - r * 0.1, y - r * 0.1, r * 1.12, 0, PI2); g.fill(); g.fillStyle = 'rgba(92,32,18,.8)'; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); g.fillStyle = 'rgba(120,48,30,.8)'; g.beginPath(); g.arc(x + r * 0.13, y + r * 0.13, r * 0.82, 0, PI2); g.fill(); } g.fillStyle = 'rgba(84,30,18,.75)'; for (let i = 0; i < 26; i++) { const x = 120 + i * 30, y = H * 0.3 + Math.sin(i * 0.4) * 60 + (i % 2) * 14; g.beginPath(); g.ellipse(x, y, 7, 4, 0.3, 0, PI2); g.fill(); } }],
  eis: [0.6, (g, R, W, H) => { strich(g, R, 'rgba(200,232,248,.4)', 60, 150, 1.1, W, H, 0.35); strich(g, R, 'rgba(20,80,120,.5)', 22, 240, 2, W, H, 1.3); mitteFrei(g, W, H); const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(255,255,255,.85)'); v.addColorStop(0.09, 'rgba(255,255,255,0)'); v.addColorStop(0.91, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,255,255,.85)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }],
  dach: [0.55, (g, R, W, H) => { const l = (f, d, b) => { g.strokeStyle = f; g.lineWidth = b; g.shadowColor = f; g.shadowBlur = 18; g.strokeRect(d, d, W - 2 * d, H - 2 * d); }; l('#ff4fc0', 34, 5); l('#39e6ff', 50, 4); g.shadowBlur = 0; g.fillStyle = 'rgba(10,8,40,.35)'; for (let x = 0; x < W; x += 64) for (let y = (x / 64) % 2 * 64; y < H; y += 128) g.fillRect(x, y, 64, 64); }],
  vulkan: [0.38, (g, R, W, H) => { strich(g, R, 'rgba(46,18,22,.7)', 26, 200, 4, W, H, 1.4); const S = mulberry32(41); strich(g, S, 'rgba(190,66,30,.55)', 26, 200, 1.4, W, H, 1.4); mitteFrei(g, W, H); }],
  wueste: [0.6, (g, R, W, H) => { for (let i = 0; i < 24; i++) { const x = R() * W, y = (R() < 0.5 ? R() * 0.3 : 1 - R() * 0.3) * H, r = 40 + R() * 90, v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, 'rgba(250,214,150,.4)'); v.addColorStop(1, 'rgba(250,214,150,0)'); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let f = 0; f < 12; f++) { // Sandrippen: eigenes Feld, zum Rand hin weich ausgeblendet; nur Schatten, keine hellen Striche (sonst wie Feldlinien)
    const D = 300, c = document.createElement('canvas'); c.width = c.height = D; const q = c.getContext('2d');
    for (let i = 0; i < 17; i++) for (const [d, w, col] of [[0, 7, 'rgba(132,88,48,.34)'], [3, 3, 'rgba(110,70,38,.3)']]) { q.lineWidth = w * (0.7 + 0.5 * Math.sin(i * 1.7 + f)); q.strokeStyle = col; q.beginPath(); for (let j = 0; j <= 14; j++) q.lineTo(i * 18 + 6 + d + Math.sin(j * 0.62 + i * 0.3 + f) * 7, j / 14 * D); q.stroke(); }
    const v = q.createRadialGradient(D / 2, D / 2, 20, D / 2, D / 2, D / 2); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = v; q.fillRect(0, 0, D, D);
    g.save(); g.translate(R() * W, R() * H); g.rotate(0.5 + R() * 0.5); g.scale(1, 0.8 + R() * 0.5); g.drawImage(c, -D / 2, -D / 2); g.restore(); } }],
};

// Himmelskugel: Verlauf, Sonne mit Hof, Wolken, wahlweise Sterne, Polarlicht, Rauchsäule und ein großer Himmelskörper. Im Spiel ist sie nie im Bild
// (Menü, Kameraflug, Wiederholung). sonne: [Richtung, Farbe]; wolken: [Menge 0–1, Licht, Schatten]; rauch: [Winkel, Höhe, Stärke]
function himmel({ oben, horizont, boden, sterne = 0, koerper = null, sonne = null, wolken = null, polar = 0, rauch = null, dunst = null }) {
  const V = (a) => new THREE.Vector3(...a), u = { a: { value: new THREE.Color(...oben) }, b: { value: new THREE.Color(...horizont) }, c: { value: new THREE.Color(...boden) }, s: { value: sterne }, k: { value: new THREE.Vector4(...(koerper ? [...new THREE.Vector3(...koerper.richtung).normalize().toArray(), koerper.gross] : [0, 1, 0, 0])) },
    uT: { value: 0 }, uL: { value: V(sonne ? sonne[0] : [0.331, 0.588, -0.738]).normalize() }, uLc: { value: V(sonne ? sonne[1] : [0, 0, 0]) }, uWo: { value: wolken ? wolken[0] : 0 }, uWh: { value: V(wolken ? wolken[1] : [1, 1, 1]) }, uWd: { value: V(wolken ? wolken[2] : [0.6, 0.6, 0.7]) }, uPo: { value: polar }, uRa: { value: V(rauch || [0, 0, 0]) },
    // Dunst am Horizont in der Farbe, in der der Nebel den Boden ausblendet (der wird nach sRGB umgerechnet, dieser Himmel nicht): keine harte Kante
    uDu: { value: new THREE.Vector4(...(dunst ? [...new THREE.Color(...dunst[0]).convertLinearToSRGB().toArray(), dunst[1]] : [0, 0, 0, 0])) } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(870, 32, 20), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 a, b, c, uL, uLc, uWh, uWd, uRa; uniform float s, uT, uWo, uPo; uniform vec4 k, uDu; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
      float w(vec3 p){ return sin(p.x * 5.0 + sin(p.y * 7.0) * 1.3) * sin(p.y * 6.0 + sin(p.z * 5.0) * 1.7) + 0.4 * sin(p.z * 13.0 + p.x * 9.0); }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fb(vec2 p){ float v = 0.0, g = 0.5; for (int i = 0; i < 4; i++) { v += g * no(p); p = p * 2.03 + vec2(17.0, 9.0); g *= 0.5; } return v; }
      void main(){ vec3 n = normalize(d); vec3 f = n.y > 0.0 ? mix(b, a, pow(n.y, 0.55)) : mix(b, c, min(1.0, -n.y * 7.0));
        float sn = max(dot(n, uL), 0.0), hoch = max(n.y, 0.0);
        f += uLc * (pow(sn, 5.0) * 0.14 + pow(sn, 40.0) * 0.28 + smoothstep(0.9988, 0.9993, sn) * 1.5);
        if (s > 0.0 && n.y > -0.02) { vec3 z = floor(n * 130.0); float q = h(z); f += step(0.9965, q) * s * (0.4 + 0.6 * h(z + 3.0)) * smoothstep(0.55, 0.1, length(fract(n * 130.0) - 0.5)); }
        if (uPo > 0.0 && n.y > 0.05) { vec2 p = n.xz / (n.y + 0.3); for (int i = 0; i < 3; i++) { float j = float(i), y = p.y + 0.55 + j * 0.42 + 0.28 * sin(p.x * 1.7 + j * 2.1 + uT * 0.1) + 0.1 * sin(p.x * 4.3 - uT * 0.16 + j);
            float band = smoothstep(-0.03, 0.03, y) * exp(-max(y, 0.0) * 5.5); f += mix(vec3(0.15, 0.95, 0.6), vec3(0.5, 0.35, 0.95), clamp(y * 3.0 + 0.2 * j, 0.0, 1.0)) * band * (0.55 + 0.45 * no(vec2(p.x * 16.0 + j * 9.0, uT * 0.35))) * uPo * smoothstep(0.05, 0.3, n.y); } }
        if (k.w > 0.0) { float e = acos(clamp(dot(n, k.xyz), -1.0, 1.0)) / k.w; if (e < 1.0) { vec3 o = n - k.xyz * dot(n, k.xyz); float l = w(n * 3.0 / k.w * 0.35);
            vec3 g = mix(vec3(0.05, 0.22, 0.62), vec3(0.16, 0.42, 0.14), smoothstep(0.15, 0.3, l)); g = mix(g, vec3(0.92), smoothstep(0.35, 0.8, w(n * 5.0 / k.w * 0.35 + 4.0)) * 0.75);
            f = g * (0.25 + 0.9 * smoothstep(-0.7, 0.8, dot(normalize(o + 1e-5), normalize(vec3(-0.4, 0.8, 0.2))) * e + 0.35)); } else f += vec3(0.12, 0.3, 0.6) * exp(-(e - 1.0) * 9.0); }
        if (uWo > 0.0 && n.y > 0.01) { vec2 p = n.xz / (n.y + 0.2) * 1.35 + vec2(uT * 0.006, 0.0); float q = smoothstep(0.66 - 0.32 * uWo, 0.9 - 0.32 * uWo, fb(p)) * smoothstep(0.01, 0.15, n.y), di = smoothstep(0.42, 0.78, fb(p + uL.xz * 0.16));
          f = mix(f, mix(uWh, uWd, di * 0.85) + uLc * pow(sn, 6.0) * 0.22, q * 0.92); }
        if (uRa.z > 0.0) { float w0 = atan(n.x, -n.z) - uRa.x; w0 = atan(sin(w0), cos(w0)); float y = hoch - uRa.y, br = 0.05 + 0.5 * max(y, 0.0), q = fb(vec2((w0 - y * 0.35) / br * 1.3 + 4.0, y * 9.0 - uT * 0.09));
          float r = smoothstep(1.15, 0.25, abs(w0 - y * 0.35) / br + (q - 0.5) * 1.3) * smoothstep(-0.05, 0.03, y) * smoothstep(0.75, 0.25, y); f = mix(f, mix(vec3(0.95, 0.36, 0.1), vec3(0.2, 0.13, 0.17) + 0.16 * q, smoothstep(0.0, 0.16, y + (q - 0.5) * 0.12)), r * uRa.z); }
        f = mix(f, uDu.rgb, uDu.w * (1.0 - smoothstep(0.0, 0.16, n.y)));
        gl_FragColor = vec4(f, 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = -1; m.name = 'stadion_himmel'; m.userData.u = u; return m;
}

// frei(x, z, r): Platz außerhalb des Käfigs, der keinen Zuschauer verdeckt
const streuen = (R, frei, n, r0, r1, f) => { for (let i = 0; i < n; i++) { const w = R() * PI2, r = r0 + R() * (r1 - r0), x = Math.cos(w) * r * 1.25, z = Math.sin(w) * r; if (frei(x, z)) f(x, z, R); } };

// Farben von rasen, sonne, hemi, nebel, himmel linear (0–1); licht: 'tag' oder 'abend' (Flutlicht)
const BAU = {
  tal: {
    publikum: [[1, 0.97, 0.9], [0.5, 0.4, 0.2], 0.55], licht: 'tag', rasen: [1.15, 1.5, 0.75], satt: 0.75, sockel: '#cfae7c', sonne: [[1, 0.84, 0.6], 4.6], hemi: [[0.55, 0.72, 1], [0.6, 0.6, 0.3], 3.2], nebel: [[0.72, 0.82, 0.9], 40, 260],
    himmel: { oben: [0.2, 0.47, 0.88], horizont: [0.86, 0.91, 0.94], boden: [0.5, 0.68, 0.42], sonne: [[0.331, 0.3, -0.738], [1, 0.82, 0.5]], wolken: [0.62, [1, 0.98, 0.94], [0.68, 0.74, 0.88]] },
    boden: () => bodenTextur('#5c8f45', [['#74a552', 60, 1.2, 4, 0.55], ['#457a3b', 50, 1, 3.4, 0.5], ['#93ad58', 26, 0.8, 2.4, 0.35]], (g, ppm, k, R, N) => {
      for (let i = 0; i < 520; i++) { const f = ['#ff8fb8', '#ffffff', '#ffd84a', '#b48cff', '#ff7f6b'][i % 5], r = (0.05 + R() * 0.07) * ppm, a = Math.floor(i / 13) * 97.3, x = (a * 53 % N) + (R() - 0.5) * 60, y = (a * 31 % N) + (R() - 0.5) * 60; k((x + N) % N, (y + N) % N, r * 2, (h) => { h.fillStyle = f; h.beginPath(); h.arc(0, 0, r, 0, PI2); h.fill(); }); } }),
    bau(b, R, frei) {
      for (let i = 0; i < 16; i++) { const w = i / 16 * PI2 + R() * 0.2, r = 78 + R() * 55; b.teil(kugel, ['#3f7a3c', '#4d8a42', '#3a7044', '#5c9448'][i % 4], Math.cos(w) * r * 1.2, -7, Math.sin(w) * r, { sx: 30 + R() * 22, sy: 14 + R() * 14, sz: 28 + R() * 14, oben: '#8fbd5e' }); }
      for (let i = 0; i < 11; i++) { const w = i / 11 * PI2 + 0.3 + R() * 0.2, r = 185 + R() * 40; b.fertig(berg({ x: Math.cos(w) * r * 1.2, y: -8, z: Math.sin(w) * r, r: 62 + R() * 26, h: 58 + R() * 46, seed: i * 3 + 1, schroff: 0.75, farben: [[0, '#3f6b3c'], [0.2, '#47684f'], [0.32, '#4a5a78'], [0.5, '#5d6c90'], [0.53, '#e6eefc'], [1, '#ffffff']] }).fels); }
      streuen(R, frei, 46, 29, 66, (x, z) => { const h = 3 + R() * 3.4; b.teil(rohr, '#8a5f43', x, 0, z, { sx: 0.24, sz: 0.24, sy: h * 0.5 }); const f = ['#f59ab5', '#6fae56', '#8cc563', '#f7c65f'][Math.floor(R() * 4)]; for (let j = 0; j < 3; j++) b.teil(kugel, f, x + (R() - 0.5) * h * 0.4, h * (0.62 + j * 0.14), z + (R() - 0.5) * h * 0.4, { s: h * (0.36 - j * 0.06), oben: '#fff0c9' }); });
      streuen(R, frei, 90, 14.5, 25, (x, z) => { const f = ['#ff7fae', '#ffd84a', '#ffffff', '#a77bff', '#ff6a55'][Math.floor(R() * 5)]; for (let j = 0; j < 5; j++) { const u = x + (R() - 0.5) * 1.1, v = z + (R() - 0.5) * 0.9, h = 0.35 + R() * 0.35; b.teil(rohr, '#4d8a3d', u, 0, v, { sx: 0.022, sz: 0.022, sy: h }); b.teil(klein, f, u, h, v, { sx: 0.13, sy: 0.075, sz: 0.13, oben: '#fff4b8' }); } });
      const [mx, mz] = [-33, -27]; b.teil(rohr, '#f4e6cd', mx, 0, mz, { sx: 2.2, sz: 2.2, sy: 7 }).teil(kegel, '#d8604e', mx, 7, mz, { sx: 2.8, sz: 2.8, sy: 2.6 }).teil(kasten, '#8a5f43', mx + 1.9, 0, mz + 1.4, { sx: 0.4, sy: 2, sz: 1.1, ry: -0.6 });
      for (let j = 0; j < 4; j++) b.teil(kasten, '#fff8ea', mx + 1.6, 6.6, mz + 2.1, { sx: 0.7, sy: 4.6, sz: 0.12, rz: j * Math.PI / 2 + 0.4, ry: 0.65 });
    },
    schwarm: ['falter', 34, ['#ff9f3a', '#ffe14d', '#7fb8ff', '#ff86c0', '#ffffff', '#b28bff']], partikel: { n: 46, farbe: [1, 0.95, 0.65], px: 0.05, tempo: 0.12, seite: 0.25, schwank: 0.6, alpha: 0.5 },
  },
  riff: {
    publikum: [[0.62, 0.88, 1.0], [0.25, 0.5, 0.55], 0.45], licht: 'tag', rasen: [0.55, 1.35, 1.5], satt: 0.05, sockel: '#d9b98c', sonne: [[0.86, 0.94, 1], 2.5], hemi: [[0.45, 0.72, 1], [0.6, 0.5, 0.5], 2.6], nebel: [[0.03, 0.3, 0.46], 13, 62],
    himmel: { oben: [0.35, 0.85, 0.95], horizont: [0.03, 0.3, 0.46], boden: [0.02, 0.16, 0.28] },
    boden: () => bodenTextur('#c9a57e', [['#dcbc97', 50, 1, 3.4, 0.6], ['#a07f63', 34, 0.8, 2.6, 0.45]], (g, ppm, k, R, N) => {
      g.strokeStyle = 'rgba(150,120,80,.28)'; g.lineWidth = 3; for (let y = 0; y < N; y += 16) { g.beginPath(); for (let x = 0; x <= N; x += 8) g.lineTo(x, y + Math.sin(x / N * PI2 * 3 + y * 0.07) * 4); g.stroke(); }
      for (let i = 0; i < 40; i++) k(R() * N, R() * N, 12, (h) => { h.fillStyle = ['#fff3e4', '#ffb3a1', '#f4d6ff'][i % 3]; h.beginPath(); h.arc(0, 0, 2 + R() * 3, 0, PI2); h.fill(); }); }),
    bau(b, R, frei) {
      const F = ['#ff6f7d', '#ff9f4d', '#c46bff', '#ffd45e', '#ff7fc4', '#4fd1c5'];
      const koralle = (x, z, s) => { const f = F[Math.floor(R() * F.length)], art = R();
        if (art < 0.4) for (let j = 0; j < 7; j++) b.teil(kegel, f, x, 0, z, { sx: 0.13 * s, sz: 0.13 * s, sy: (0.8 + R() * 0.9) * s, rx: (R() - 0.5) * 1.1, rz: (R() - 0.5) * 1.1, oben: '#ffe9d6' });
        else if (art < 0.7) for (let j = 0; j < 3; j++) b.teil(kugel, f, x + (R() - 0.5) * s, 0.1 * s, z + (R() - 0.5) * s, { sx: 0.5 * s, sy: 0.42 * s, sz: 0.5 * s, oben: '#fff0dc' });
        else for (let j = 0; j < 5; j++) { const h = (0.6 + R() * 0.7) * s; b.teil(rohr, f, x + (R() - 0.5) * 0.7 * s, 0, z + (R() - 0.5) * 0.7 * s, { sx: 0.12 * s, sz: 0.12 * s, sy: h, oben: '#ffe0c4' }); } };
      streuen(R, frei, 230, 10.5, 24, (x, z) => koralle(x, z, 0.8 + R() * 0.8)); streuen(R, frei, 70, 26, 48, (x, z) => koralle(x, z, 2 + R() * 3));
      streuen(R, frei, 60, 14, 44, (x, z) => { const h = 1.4 + R() * 3; for (let j = 0; j < 4; j++) b.teil(kegel, '#2f9a63', x + (R() - 0.5) * 0.7, 0, z + (R() - 0.5) * 0.7, { sx: 0.13, sz: 0.05, sy: h * (0.6 + R() * 0.5), rz: (R() - 0.5) * 0.35, ry: R() * 3, oben: '#a6e36b' }); });
      streuen(R, frei, 26, 28, 56, (x, z) => b.teil(brocken, '#4c6f7d', x, 0.4, z, { sx: 2 + R() * 4, sy: 1.6 + R() * 4, sz: 2 + R() * 3, ry: R() * 3, oben: '#7fb0a8' }));
      const [x, z] = [-22, -19]; b.teil(kasten, '#7a4d2e', x, 0, z, { sx: 1.7, sy: 0.9, sz: 1.1, ry: 0.5 }).teil(kugel, '#ffd84a', x, 0.95, z, { sx: 0.75, sy: 0.35, sz: 0.45, ry: 0.5 }).teil(kasten, '#8d5b36', x - 0.25, 1.1, z - 0.5, { sx: 1.7, sy: 0.22, sz: 1, ry: 0.5, rx: -1.1 });
    },
    schwarm: ['fisch', 60, ['#ff9147', '#ffd84a', '#ff6fa8', '#58c7ff', '#b58bff']], partikel: { n: 90, farbe: [0.85, 0.98, 1], px: 0.09, tempo: 0.85, schwank: 0.25, glanz: 1, alpha: 0.55 }, kaustik: true,
  },
  mars: { // Peter 26.12.: „mal alles rot-orange an und mach den Mars daraus, mehr Schwerkraft“ (vorher Mond)
    publikum: [[1.05, 0.8, 0.68], [0.6, 0.3, 0.14], 0.6], licht: 'tag', rasen: [1.0, 0.42, 0.36], satt: 0, sockel: '#a9593a', sonne: [[1, 0.86, 0.7], 4.8], hemi: [[1, 0.68, 0.5], [0.8, 0.38, 0.22], 2.3], nebel: [[0.8, 0.42, 0.25], 45, 330],
    himmel: { oben: [0.3, 0.13, 0.09], horizont: [0.97, 0.66, 0.42], boden: [0.55, 0.22, 0.12], sterne: 0.35, sonne: [[0.331, 0.3, -0.738], [0.75, 0.85, 1]], wolken: [0.3, [0.98, 0.72, 0.5], [0.62, 0.32, 0.22]] },
    boden: () => bodenTextur('#b5603c', [['#cc7a4e', 46, 1, 3.6, 0.5], ['#8f4329', 40, 0.8, 3, 0.45]], (g, ppm, k, R, N) => {
      for (let i = 0; i < 46; i++) { const r = (0.18 + R() * R() * 1.5) * ppm; k(R() * N, R() * N, r * 1.4, (h) => { h.fillStyle = '#dd9166'; h.beginPath(); h.arc(-r * 0.12, -r * 0.12, r * 1.15, 0, PI2); h.fill(); h.fillStyle = '#7a3521'; h.beginPath(); h.arc(0, 0, r, 0, PI2); h.fill(); h.fillStyle = '#a35233'; h.beginPath(); h.arc(r * 0.14, r * 0.14, r * 0.8, 0, PI2); h.fill(); }); } }),
    bau(b, R, frei, L) {
      L.teil(brocken, '#f3cdb0', 210, 190, -420, { sx: 26, sy: 21, sz: 24 }).teil(kugel, '#ffe3cc', -160, 230, -470, { s: 10 }); // Phobos und Deimos
      streuen(R, frei, 60, 13.5, 26, (x, z) => b.teil(brocken, '#8f452c', x, 0.1, z, { s: 0.2 + R() * 0.45, ry: R() * 3, oben: '#d98a5f' }));
      streuen(R, frei, 34, 30, 90, (x, z) => { const s = 2 + R() * 5; b.teil(ring, '#96482e', x, 0, z, { sx: s, sy: s, sz: s * 0.7, rx: Math.PI / 2, oben: '#dc8f63' }); });
      for (let i = 0; i < 12; i++) { const w = i / 12 * PI2 + R() * 0.25, r = 130 + R() * 75, tafel = i % 3 !== 2; b.fertig(berg({ x: Math.cos(w) * r, y: -6, z: Math.sin(w) * r, r: 30 + R() * 24, h: 24 + R() * 26, seed: i * 5 + 2, grate: 7, schroff: tafel ? 0.3 : 0.7, profil: tafel ? TAFEL : undefined, farben: [[0, '#8e4630'], [0.3, '#a8543a'], [0.45, '#7a3628'], [0.58, '#c8744e'], [0.72, '#8c4231'], [0.85, '#d98a5e'], [1, '#eaa878']] }).fels); }
      const [x, z] = [-23, -20]; b.teil(kugel, '#f2f2f5', x, 5.2, z, { sx: 1.7, sy: 2.6, sz: 1.7 }).teil(rohr, '#ff6b5e', x, 2.2, z, { sx: 1.5, sz: 1.5, sy: 1.5 }).teil(kegel, '#ff6b5e', x, 7.1, z, { sx: 0.95, sz: 0.95, sy: 1.8 }).teil(klein, '#6fd0ff', x + 1.1, 5.7, z + 1.2, { s: 0.55 });
      for (let j = 0; j < 3; j++) b.teil(kegel, '#ff6b5e', x + Math.cos(j * 2.09) * 1.6, 0, z + Math.sin(j * 2.09) * 1.6, { sx: 0.45, sz: 0.45, sy: 3 });
      b.teil(rohr, '#dddddd', 19.5, 0, -11.5, { sx: 0.05, sz: 0.05, sy: 3 }).teil(kasten, '#ff8fbd', 20.2, 2.1, -11.5, { sx: 1.4, sy: 0.85, sz: 0.05 }); // Fahne
      for (const [u, v] of [[-19, 11.5], [21, 10]]) { b.teil(kasten, '#e9e9ee', u, 0.55, v, { sx: 2, sy: 0.35, sz: 1.2 }).teil(kasten, '#3d6fd6', u - 0.3, 1.3, v, { sx: 1.3, sy: 0.06, sz: 1.5, rz: 0.3 }); for (const a of [-0.8, 0, 0.8]) for (const c of [-0.75, 0.75]) b.teil(ring, '#33353b', u + a, 0.36, v + c, { s: 0.28 }); }
    },
    partikel: { n: 70, farbe: [1, 0.68, 0.45], px: 0.04, tempo: 0.04, seite: 0.9, schwank: 0.5, alpha: 0.45 },
  },
  eis: {
    publikum: [[0.9, 0.98, 1.1], [0.45, 0.55, 0.65], 0.45], licht: 'tag', rasen: [1.0, 1.95, 2.9], satt: 0, sockel: '#a9cfe6', sonne: [[0.92, 0.95, 1], 3.0], hemi: [[0.42, 0.68, 1], [0.5, 0.68, 0.9], 2.5], nebel: [[0.62, 0.78, 0.9], 34, 190],
    himmel: { oben: [0.05, 0.16, 0.42], horizont: [0.6, 0.8, 0.93], boden: [0.1, 0.34, 0.5], sterne: 0.5, polar: 0.75, sonne: [[0.331, 0.3, -0.738], [0.5, 0.45, 0.35]], wolken: [0.18, [0.9, 0.96, 1], [0.5, 0.66, 0.85]] },
    boden: () => bodenTextur('#b4d3e8', [['#d3e8f5', 60, 1, 3.6, 0.7], ['#8cbcdc', 36, 0.9, 3, 0.55]], (g, ppm, k, R, N) => {
      g.lineCap = 'round'; for (let i = 0; i < 16; i++) { let x = R() * N, y = R() * N, w = R() * PI2; for (let j = 0; j < 9; j++) { const u = x + Math.cos(w) * 24, v = y + Math.sin(w) * 24; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.strokeStyle = '#4f9ccb'; g.lineWidth = 2.6 - j * 0.24; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(u + ox, v + oy); g.stroke(); } x = u; y = v; w += (R() - 0.5) * 1.3; } } }),
    insel: { form: [31, 24], farbe: '#1f6d93' },
    bau(b, R, frei) {
      streuen(R, frei, 70, 13.5, 24, (x, z) => b.teil(brocken, '#a9d6ec', x, 0.05, z, { sx: 0.3 + R() * 0.6, sy: 0.25 + R() * 0.6, sz: 0.3 + R() * 0.5, ry: R() * 3, oben: '#ffffff' }));
      for (let i = 0; i < 20; i++) { const w = i / 20 * PI2 + R() * 0.2, r = 52 + R() * 95, q = 6 + R() * 12; b.fertig(berg({ x: Math.cos(w) * r * 1.2, y: -1.2, z: Math.sin(w) * r, r: q * 1.25, h: q * (1 + R() * 0.9), sx: 0.8 + R() * 0.6, seed: i * 7 + 3, seg: 22, ringe: 8, grate: 3, schroff: 0.9, profil: i % 4 ? undefined : TAFEL, farben: [[0, '#1f86b4'], [0.14, '#58b9dc'], [0.4, '#a5dcf0'], [0.6, '#eaf7fd'], [1, '#ffffff']] }).fels); }
      streuen(R, () => true, 40, 36, 70, (x, z) => b.teil(rohr, '#cfe9f6', x, -0.7, z, { sx: 1.2 + R() * 2.4, sy: 0.35, sz: 1 + R() * 1.8, ry: R() * 3, oben: '#ffffff' }));
      const [x, z] = [-22, -14]; b.teil(kugel, '#e6f5fd', x, 0, z, { sx: 2.6, sy: 2.3, sz: 2.6, oben: '#ffffff' }).teil(kugel, '#d3ebf7', x + 2.2, 0, z + 0.9, { sx: 1.1, sy: 1.15, sz: 0.95 }).teil(klein, '#27475a', x + 3.05, 0.1, z + 1.25, { sx: 0.4, sy: 0.72, sz: 0.6 });
      streuen(R, frei, 26, 17, 24, (u, v) => { const s = 0.75 + R() * 0.4; b.teil(kugel, '#26323d', u, 0.5 * s, v, { sx: 0.33 * s, sy: 0.52 * s, sz: 0.3 * s }); const w = Math.atan2(-v, -u), c = Math.cos(w), d = Math.sin(w); b.teil(kugel, '#ffffff', u + c * 0.11 * s, 0.46 * s, v + d * 0.11 * s, { sx: 0.25 * s, sy: 0.42 * s, sz: 0.25 * s }).teil(klein, '#26323d', u, 1.1 * s, v, { s: 0.24 * s }).teil(kegel, '#ffa02e', u + c * 0.2 * s, 1.07 * s, v + d * 0.2 * s, { sx: 0.07 * s, sz: 0.07 * s, sy: 0.2 * s, rz: -Math.PI / 2 * c, rx: Math.PI / 2 * d }); });
    },
    partikel: { n: 130, farbe: [1, 1, 1], px: 0.055, tempo: -0.75, seite: 0.35, schwank: 0.35, alpha: 0.8 },
  },
  dach: {
    publikum: [[0.95, 0.85, 1.15], [0.7, 0.2, 0.6], 0.6], licht: 'abend', rasen: [0.62, 0.47, 0.95], satt: 0, sockel: '#3a3f55', hemi: [[0.35, 0.3, 0.9], [0.5, 0.2, 0.5], 1.2], nebel: [[0.07, 0.05, 0.16], 60, 330],
    himmel: { oben: [0.012, 0.014, 0.06], horizont: [0.42, 0.15, 0.38], boden: [0.05, 0.03, 0.12], sterne: 0.7, wolken: [0.42, [0.42, 0.18, 0.42], [0.09, 0.06, 0.2]] },
    boden: () => bodenTextur('#5a4a58', [['#6d5a68', 40, 1, 3.5, 0.5], ['#443744', 30, 1, 3, 0.5]], (g, ppm, k, R, N) => { g.strokeStyle = 'rgba(20,22,34,.7)'; g.lineWidth = 2; for (let i = 0; i <= 12; i++) { const q = i * N / 12; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, N); g.moveTo(0, q); g.lineTo(N, q); g.stroke(); } }),
    insel: { form: [33, 25], farbe: '#0c0a1c', tief: -70, eckig: true },
    bau(b, R, frei, L) {
      for (const [x, z, w, d] of [[0, -25, 66, 0.6], [0, 25, 66, 0.6], [-33, 0, 0.6, 50], [33, 0, 0.6, 50]]) { b.teil(kasten, '#5b6078', x, 0, z, { sx: w, sy: 1.1, sz: d }); L.teil(kasten, x ? '#39e6ff' : '#ff4fc0', x, 1.1, z, { sx: Math.max(0.12, w - 0.4), sy: 0.1, sz: Math.max(0.12, d - 0.4) }); }
      b.teil(kasten, '#4b5066', 0, -70, 0, { sx: 66, sy: 69.9, sz: 50 });
      for (let i = 0; i < 130; i++) { const w = R() * PI2, r = 58 + R() * 150, x = Math.cos(w) * r * 1.2, z = Math.sin(w) * r, h = 46 + R() * 62, sx = 9 + R() * 12, sz = 9 + R() * 12; b.teil(kasten, ['#23263f', '#2b2747', '#1d2a44'][i % 3], x, -70, z, { sx, sy: h, sz, oben: '#3f3f6b' });
        const f = ['#ffd98a', '#8fe3ff', '#ff9ad5', '#ffe9b8'][i % 4], reihen = 7; for (let j = 0; j < reihen; j++) { const y = -70 + h - 3 - j * 4.2; if (R() < 0.8) L.teil(kasten, f, x, y, z, { sx: sx * (0.35 + R() * 0.55), sy: 1.1, sz: sz + 0.15 }); if (R() < 0.8) L.teil(kasten, f, x, y, z, { sx: sx + 0.15, sy: 1.1, sz: sz * (0.35 + R() * 0.55) }); } }
      for (const [x, z] of [[-24, -18], [25, 17]]) { b.teil(rohr, '#8a5a45', x, 2.4, z, { sx: 1.9, sz: 1.9, sy: 3 }).teil(kegel, '#5e3d33', x, 5.4, z, { sx: 2.2, sz: 2.2, sy: 1.3 }); for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.teil(rohr, '#2f3346', x + u, 0, z + v, { sx: 0.1, sz: 0.1, sy: 2.5 }); }
      streuen(R, frei, 16, 17, 24, (x, z) => b.teil(kasten, '#7b8099', x, 0, z, { sx: 1.3, sy: 0.9, sz: 1, ry: Math.round(R()) * Math.PI / 2, oben: '#a9aec4' }));
      L.teil(ring, '#ff4fc0', -20, 4.4, -24.6, { s: 1.6 }).teil(ring, '#39e6ff', -16, 4.4, -24.6, { s: 1.6 }).teil(kasten, '#ffd84a', 17, 3.6, -24.6, { sx: 7, sy: 0.35, sz: 0.2 }).teil(kasten, '#ff4fc0', 17, 4.6, -24.6, { sx: 5, sy: 0.35, sz: 0.2 }).teil(kasten, '#39e6ff', 17, 5.6, -24.6, { sx: 6, sy: 0.35, sz: 0.2 });
    },
    partikel: { n: 44, farbe: [1, 0.6, 0.95], px: 0.05, tempo: 0.1, seite: 0.2, schwank: 0.6, glanz: 2, alpha: 0.6 },
  },
  vulkan: {
    publikum: [[1.05, 0.78, 0.72], [0.9, 0.32, 0.08], 0.65], licht: 'abend', rasen: [1.9, 1.25, 1.1], satt: 0, sockel: '#3b2f33', hemi: [[0.7, 0.3, 0.35], [1, 0.35, 0.1], 1.5], nebel: [[0.2, 0.06, 0.05], 40, 260],
    himmel: { oben: [0.05, 0.015, 0.05], horizont: [0.86, 0.3, 0.1], boden: [0.2, 0.05, 0.03], sterne: 0.25, wolken: [0.5, [0.5, 0.17, 0.1], [0.13, 0.06, 0.1]], rauch: [-0.635, 0.34, 0.95] },
    boden: (lava) => bodenTextur(lava ? '#000000' : '#3a3034', lava ? [] : [['#4d4045', 50, 1, 3.4, 0.6], ['#271f23', 40, 0.8, 3, 0.6]], (g, ppm, k, R, N) => {
      g.lineCap = 'round'; for (let i = 0; i < 15; i++) { let x = R() * N, y = R() * N, w = R() * PI2; for (let j = 0; j < 12; j++) { const u = x + Math.cos(w) * 22, v = y + Math.sin(w) * 22, d = 11 - j * 0.8; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) for (const [f, l] of lava ? [['#8a1a00', d], ['#ff5a10', d * 0.6], ['#ffd45a', d * 0.24]] : [['#1b1315', d * 1.5]]) { g.strokeStyle = f; g.lineWidth = l; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(u + ox, v + oy); g.stroke(); } x = u; y = v; w += (R() - 0.5) * 1.2; } } }),
    lava: true,
    bau(b, R, frei, L) {
      const [x, z] = [-70, -95], V = berg({ x, y: -3, z, r: 78, h: 52, seg: 150, ringe: 40, seed: 11, grate: 9, schroff: 0.42, profil: KRATER, lava: stroeme([[0.02, 0.011, 0.75, 1], [0.1, 0.02, 1.1, 2.4], [0.19, 0.009, 0.55, 4], [0.27, 0.016, 1.1, 0.5], [0.36, 0.008, 0.45, 3], [0.9, 0.012, 0.8, 5]]), farben: [[0, '#33262c'], [0.3, '#47343a'], [0.6, '#5b4046'], [0.9, '#7a4b46'], [1, '#a35a44']] }); b.fertig(V.fels); L.fertig(V.glut);
      for (let i = 0; i < 12; i++) { const w = i / 12 * PI2, r = 120 + R() * 50; if (Math.hypot(Math.cos(w) * r - x, Math.sin(w) * r - z) > 80) b.fertig(berg({ x: Math.cos(w) * r, y: -4, z: Math.sin(w) * r, r: 26 + R() * 12, h: 16 + R() * 20, seed: i * 3 + 20, seg: 30, ringe: 10, schroff: 0.8, farben: [[0, '#2c2127'], [0.5, '#45323a'], [1, '#6d4546']] }).fels); }
      streuen(R, frei, 80, 13.5, 27, (u, v) => b.teil(brocken, '#2b2226', u, 0.1, v, { sx: 0.3 + R() * 0.8, sy: 0.3 + R() * 0.9, sz: 0.3 + R() * 0.7, ry: R() * 3, oben: '#6b5258' }));
      streuen(R, frei, 24, 27, 48, (u, v) => { const h = 4 + R() * 3; for (let j = 0; j < 4; j++) b.teil(rohr, '#5b3f33', u + j * 0.22, j * h / 4, v, { sx: 0.2, sz: 0.2, sy: h / 4 }); for (let j = 0; j < 7; j++) b.teil(kugel, '#2f6b45', u + 0.7 + Math.cos(j * 0.9) * 1.1, h, v + Math.sin(j * 0.9) * 1.1, { sx: 1.3, sy: 0.1, sz: 0.32, ry: -j * 0.9, rz: -0.35, oben: '#69a350' }); });
      streuen(R, frei, 18, 15, 26, (u, v) => L.teil(kugel, '#ff6a1c', u, 0, v, { sx: 0.7 + R(), sy: 0.07, sz: 0.5 + R() * 0.7 }));
    },
    partikel: { n: 80, farbe: [1, 0.42, 0.08], px: 0.05, tempo: 0.7, seite: 0.2, schwank: 0.5, glanz: 2, alpha: 0.9 },
  },
  wueste: {
    publikum: [[1.06, 0.95, 0.78], [0.6, 0.42, 0.18], 0.6], licht: 'tag', rasen: [1.85, 1.42, 0.8], satt: 0, sockel: '#c79a5e', sonne: [[1, 0.8, 0.52], 5.4], hemi: [[0.5, 0.65, 1], [0.95, 0.7, 0.4], 2.6], nebel: [[0.94, 0.76, 0.54], 45, 280],
    himmel: { oben: [0.16, 0.42, 0.8], horizont: [1, 0.85, 0.62], boden: [0.85, 0.6, 0.34], sonne: [[0.331, 0.3, -0.738], [1, 0.78, 0.42]], wolken: [0.25, [1, 0.95, 0.86], [0.86, 0.74, 0.68]] },
    boden: () => bodenTextur('#cfa468', [['#e0bb82', 50, 1.2, 4, 0.55], ['#b3854a', 34, 1, 3.4, 0.45]], (g, ppm, k, R, N) => { g.strokeStyle = 'rgba(160,105,45,.25)'; g.lineWidth = 3; for (let y = 0; y < N; y += 16) { g.beginPath(); for (let x = 0; x <= N; x += 8) g.lineTo(x, y + Math.sin(x / N * PI2 * 2 + y * 0.05) * 6); g.stroke(); } }),
    bau(b, R, frei) {
      for (const [x, z, s] of [[-58, -72, 34], [14, -108, 48], [76, -84, 28], [95, 60, 30]]) for (let i = 0, n = 12; i < n; i++) b.teil(kasten, i % 2 ? '#cf9a52' : '#dcab63', x, -1, z, { sx: s * 1.5 * (1 - i / n), sz: s * 1.5 * (1 - i / n), sy: s * 0.085 * (i + 1) + 1, ry: 0.35, oben: '#efc988' });
      for (let i = 0; i < 16; i++) { const w = i / 16 * PI2, r = 85 + R() * 70; b.teil(kugel, '#dba95f', Math.cos(w) * r * 1.2, -5, Math.sin(w) * r, { sx: 34, sy: 9 + R() * 8, sz: 24, ry: R() * 3, oben: '#f7d79c' }); }
      streuen(R, frei, 22, 26, 44, (u, v) => { const h = 4 + R() * 3; for (let j = 0; j < 5; j++) b.teil(rohr, '#9a6b41', u + j * j * 0.05, j * h / 5, v, { sx: 0.24 - j * 0.02, sz: 0.24 - j * 0.02, sy: h / 5 }); for (let j = 0; j < 8; j++) { const w = j * 0.785; b.teil(kugel, '#5d9a45', u + 0.8 + Math.cos(w) * 1.2, h, v + Math.sin(w) * 1.2, { sx: 1.4, sy: 0.1, sz: 0.34, ry: -w, rz: -0.35, oben: '#9ccf62' }); } });
      streuen(R, frei, 40, 13.5, 26, (u, v) => { if (R() < 0.4) { const h = 0.7 + R() * 0.9; b.teil(rohr, '#4f9b57', u, 0, v, { sx: 0.17, sz: 0.17, sy: h }).teil(klein, '#4f9b57', u, h, v, { s: 0.17 }).teil(rohr, '#4f9b57', u + 0.17, h * 0.45, v, { sx: 0.09, sz: 0.09, sy: h * 0.4, rz: -0.6 }).teil(klein, '#ff7fae', u, h + 0.15, v, { s: 0.1 }); } else b.teil(brocken, '#b98a52', u, 0, v, { s: 0.2 + R() * 0.5, ry: R() * 3, oben: '#eccb92' }); });
      for (const [u, v, w] of [[-21, -14, 0.6], [23, -13, 2.4], [-20, 15, -0.4]]) { const c = Math.cos(w), s = Math.sin(w), T = (g, f, a, y, q, o) => b.teil(g, f, u + a * c + q * s, y, v - a * s + q * c, { ry: w, ...o }); // Kamele
        T(kugel, '#d49a55', 0, 1.55, 0, { sx: 0.95, sy: 0.5, sz: 0.45 }); T(kugel, '#c98d49', -0.28, 2.0, 0, { sx: 0.3, sy: 0.38, sz: 0.28 }); T(kugel, '#c98d49', 0.35, 2.0, 0, { sx: 0.3, sy: 0.38, sz: 0.28 }); T(rohr, '#d49a55', 0.85, 1.6, 0, { sx: 0.15, sz: 0.15, sy: 1.05, rz: -0.35 }); T(kugel, '#dba463', 1.38, 2.65, 0, { sx: 0.34, sy: 0.2, sz: 0.19 }); for (const a of [-0.6, 0.6]) for (const q of [-0.25, 0.25]) T(rohr, '#c08444', a, 0, q, { sx: 0.1, sz: 0.1, sy: 1.4 }); }
    },
    partikel: { n: 60, farbe: [1, 0.86, 0.6], px: 0.04, tempo: 0.04, seite: 1.6, schwank: 0.4, alpha: 0.45 },
  },
};

export class Stadien {
  constructor({ scene, field, deko, sun, o3, reduceMotion = false, cage }) {
    Object.assign(this, { scene, field, deko, sun, o3, reduce: reduceMotion, cage }); this.id = 'park'; this.akt = null; this.t = 0;
    const RU = this.RU = o3 && o3.teile && o3.teile.platz && o3.teile.platz.RU; this.satt = RU ? RU.uO3Satt.value : 1;
    this.flugT = -1;
  }
  get lichtFest() { return this.akt ? BAU[this.id].licht : null; }

  // Park zeigen oder verstecken
  park(an) {
    const l = an ? 0 : AUS, setz = (o) => o.traverse((x) => x.layers.set(l));
    for (const o of this.scene.children) if (PARK.has(o.name)) setz(o);
    if (this.field.outer) setz(this.field.outer);
    if (this.deko && this.deko.schoen && this.deko.schoen.blaetter) setz(this.deko.schoen.blaetter.mesh);
  }

  // Heimstadion der Karriere: bau = { tribuene, licht, imbiss } oder null, besuch 0…1 → true, wenn sich etwas geändert hat
  ausbau(bau, besuch = 1) {
    const key = bau ? [bau.tribuene, bau.licht, bau.imbiss, bau.kamera || 0, besuch.toFixed(2)].join() : ''; if (key === this.bauKey) return false;
    this.bauKey = key; if (this.bauten) { this.scene.remove(this.bauten); this.bauten.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.bauten = null; }
    if (this.deko) this.deko.setPlaetze(bau ? tribuenenPlaetze(this.deko.plaetze0, this.cage, bau, besuch) : null);
    if (bau && bau.tribuene + bau.licht + bau.imbiss + (bau.kamera || 0) > 0) {
      const g = this.bauten = new THREE.Group(), b = new Bau(), L = new Bau(), S = { links: new Bau(), rechts: new Bau() }; g.name = 'ausbau'; ausbauBauen(b, L, { kasten, rohr, kugel }, this.cage, bau, S);
      for (const m of [b.netz(new THREE.MeshLambertMaterial({ vertexColors: true }), 'ausbau_bauten'), L.netz(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 'ausbau_licht'), S.links.netz(new THREE.MeshLambertMaterial({ vertexColors: true }), 'ausbau_links'), S.rechts.netz(new THREE.MeshLambertMaterial({ vertexColors: true }), 'ausbau_rechts')]) if (m) g.add(m);
      this.scene.add(g);
    }
    return true;
  }

  // hochkant im Spiel: die Tribüne unter der Kamera (hinter dem eigenen Tor) weg, sonst liegen ihre hellen Sitze unter den Knöpfen
  ausbauSicht(seite) { if (this.bauten) for (const m of this.bauten.children) if (m.name === 'ausbau_links' || m.name === 'ausbau_rechts') m.visible = !seite || (m.name === 'ausbau_links') !== (seite > 0); }

  // Stadion wechseln; das vorige wird freigegeben (iPhone-Speicher)
  zeige(id) {
    if (!BAU[id]) id = 'park';
    if (id === this.id) return false;
    if (this.akt) { this.scene.remove(this.akt.gruppe); this.akt.gruppe.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); if (o.material.emissiveMap) o.material.emissiveMap.dispose(); o.material.dispose(); } }); }
    this.id = id; this.akt = null; this.park(id === 'park');
    if (this.RU) this.RU.uO3Satt.value = this.satt;
    if (id !== 'park') { this.akt = this.bauen(BAU[id]); this.scene.add(this.akt.gruppe); }
    return true;
  }

  bauen(S) {
    const gruppe = new THREE.Group(), R = mulberry32(77), sitze = (this.deko && (this.deko.plaetze0 || this.deko.plaetze)) || []; gruppe.name = 'stadion';
    const frei = (x, z) => !(Math.abs(x) < 15.2 && Math.abs(z) < 9.4) && !sitze.some((s) => Math.hypot(s.x - x, s.z - z) < 1.3);
    const hi = himmel({ ...S.himmel, dunst: [S.nebel[0], S.insel && S.insel.eckig ? 0.35 : 0.95] }); gruppe.add(hi);
    // Boden: Fläche oder Insel (Eisscholle, Dach) über Wasser bzw. Tiefe
    const map = S.boden(false), bm = new THREE.MeshLambertMaterial({ map });
    if (S.lava) { bm.emissiveMap = S.boden(true); bm.emissive = new THREE.Color(0.75, 0.68, 0.6); }
    let bg;
    if (S.insel) {
      const [a, b] = S.insel.form, f = new THREE.Shape(), n = S.insel.eckig ? 0 : 44;
      if (!n) f.moveTo(-a, -b).lineTo(a, -b).lineTo(a, b).lineTo(-a, b); else for (let i = 0; i < n; i++) { const w = i / n * PI2, r = 1 + (R() - 0.5) * 0.12; f[i ? 'lineTo' : 'moveTo'](Math.cos(w) * a * r, Math.sin(w) * b * r); }
      bg = new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2); const p = bg.attributes.position, uv = bg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 220, p.getZ(i) / 220);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: S.insel.farbe })); w.position.y = S.insel.tief || -0.75; w.name = 'stadion_wasser'; gruppe.add(w);
    } else bg = new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2);
    const boden = new THREE.Mesh(bg, bm); boden.position.y = -0.03; boden.receiveShadow = true; boden.name = 'stadion_boden'; gruppe.add(boden);
    if (!S.insel) { const w = new THREE.Mesh(new THREE.RingGeometry(100, 800, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(...S.himmel.boden) })); w.position.y = -0.4; w.name = 'stadion_ferne'; gruppe.add(w); }
    const s = new THREE.Shape(), [x, z, r] = [14.7, 9, 1.4]; s.moveTo(-x + r, -z).lineTo(x - r, -z).quadraticCurveTo(x, -z, x, -z + r).lineTo(x, z - r).quadraticCurveTo(x, z, x - r, z).lineTo(-x + r, z).quadraticCurveTo(-x, z, -x, z - r).lineTo(-x, -z + r).quadraticCurveTo(-x, -z, -x + r, -z);
    const sockel = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: S.sockel })); sockel.position.y = -0.015; sockel.receiveShadow = true; sockel.name = 'stadion_sockel'; gruppe.add(sockel);
    // Bauten und Leuchtendes: je ein Draw-Call
    const b = new Bau(), L = new Bau(); S.bau(b, R, frei, L);
    const bauten = b.netz(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: false }), 'stadion_bauten'), leucht = L.netz(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 'stadion_leuchten');
    if (bauten) gruppe.add(bauten); if (leucht) gruppe.add(leucht);
    const A = { S, gruppe, leben: [hi], punkte: null };
    if (S.schwarm) { const m = schwarm(...S.schwarm, this.reduce); gruppe.add(m); A.leben.push(m); }
    if (S.kaustik) { const m = kaustik(this.cage); gruppe.add(m); A.leben.push(m); }
    if (PLATZ[this.id]) { const m = platzbild(PLATZ[this.id][1], PLATZ[this.id][0]); m.scale.set(this.cage.hx * 2, 1, this.cage.hz * 2); gruppe.add(m); }
    if (S.partikel) { const m = partikel(this.reduce ? { ...S.partikel, n: Math.round(S.partikel.n * 0.3) } : S.partikel); gruppe.add(m); A.leben.push(m); A.punkte = m; }
    return A;
  }

  // nach deko.setLicht und optik3Licht aufrufen: die setzen Dunst, Sonne, Himmelslicht und Rasenfarbe des Parks
  licht() {
    const Q = this.akt && this.akt.S.publikum; PUBLIKUM.schatten.value = this.akt ? (Q && Q[2]) || 0.6 : 0; PUBLIKUM.ton.value.setRGB(...(Q ? Q[0] : [1, 1, 1])); PUBLIKUM.rand.value.setRGB(...(Q ? Q[1] : [0.16, 0.13, 0.08]));
    PUBLIKUM.sonne.value.set(...(this.akt && this.akt.S.licht === 'abend' ? [0.12, 1, 0.1] : [0.331, 0.588, -0.738]));
    if (!this.akt) return;
    const S = this.akt.S, f = this.scene.fog, h = this.o3 && this.o3.teile && this.o3.teile.platz && this.o3.teile.platz.hemi;
    if (f) { f.color.setRGB(...S.nebel[0]); f.near = S.nebel[1]; f.far = S.nebel[2]; }
    if (S.sonne && this.sun) { this.sun.color.setRGB(...S.sonne[0]); this.sun.intensity = S.sonne[1]; }
    if (h && S.hemi) { h.color.setRGB(...S.hemi[0]); h.groundColor.setRGB(...S.hemi[1]); h.intensity = S.hemi[2]; }
    if (this.RU) { this.RU.uO3Rasen.value.setRGB(...S.rasen); this.RU.uO3Satt.value = S.satt; }
  }

  update(dt, { still = false, px = 400 } = {}) {
    if (!this.akt) return;
    if (!still) this.t += dt;
    for (const m of this.akt.leben) m.userData.u.uT.value = this.t;
    if (this.akt.punkte) this.akt.punkte.userData.u.uPx.value = px;
  }

  // Kameraflug vor dem Anpfiff: zeigt das Stadion, endet in der Spielkamera; Tippen überspringt ihn
  flugStart(dauer = 2.6) { if ((this.akt || this.bauten) && !this.reduce) { this.flugT = 0; this.flugD = dauer; return true; } return false; }
  flugAus() { const l = this.flugT >= 0; this.flugT = -1; return l; }
  flug(dt, hoch) { // → { pos, look } oder null, wenn fertig
    if (this.flugT < 0) return null;
    this.flugT += dt; const k = Math.min(1, this.flugT / this.flugD); if (k >= 1) { this.flugT = -1; return null; }
    const e = k * k * (3 - 2 * k), a = hoch ? Math.PI + 0.9 * (1 - e) : Math.PI / 2 - 0.9 * (1 - e), r = 27 - 9 * e;
    return { pos: [Math.cos(a) * r, 3.2 + 7 * e * e, Math.sin(a) * r], look: [0, 6.5 * (1 - e), 0] };
  }
}
