// Käfig-Grafik aus denselben Maßen wie die Kollision (sim/world.js): Kunstrasen (ambientCG Grass005,
// umgefärbt, eigene Faser-Normalmap), Linien als Decal, Naturrasen außen, Bande RAL 6005, Pfosten,
// Netze als Alpha-Textur mit Ausbeulung am Ball, Tore.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patchTurf, outerGroundMaterial, paintTurfWear, wearLines } from './stimmung.js';
import { OPTIK } from './optik.js';

export const RAL6005 = 0x0f4336;   // Moosgrün (Bande, Gestell)
const NET_MESH = 0.10;              // m Maschenweite Ballfangnetz
const GOALNET_MESH = 0.07;

function netTexture(px = 64, line = 3) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d');
  g.clearRect(0, 0, px, px);
  g.strokeStyle = '#fff'; g.lineWidth = line;
  g.beginPath();
  g.moveTo(0, 0.5); g.lineTo(px, 0.5); g.moveTo(0.5, 0); g.lineTo(0.5, px);
  g.moveTo(0, px - 0.5); g.lineTo(px, px - 0.5); g.moveTo(px - 0.5, 0); g.lineTo(px - 0.5, px);
  g.stroke();
  // Knoten etwas dicker
  g.fillStyle = '#fff';
  for (const [x, y] of [[0, 0], [px, 0], [0, px], [px, px]]) { g.beginPath(); g.arc(x, y, line * 0.9, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

function boardTexture() {
  // Kunststoff-Hohlkammerprofile: waagrechte Fugen alle 1/6 m, leichte Glanzkante darüber
  const c = document.createElement('canvas'); c.width = 8; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 8, 256);
  for (let i = 0; i < 6; i++) {
    const y = Math.round(i * 256 / 6);
    g.fillStyle = '#6a6a6a'; g.fillRect(0, y, 8, 3);
    g.fillStyle = '#f7f7f7'; g.fillRect(0, y + 3, 8, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Optik 2: Bandenwerbung. Acht Felder zu je 3 m × 1 m in einer Textur (erfundene Marken, keine echten Namen oder Logos),
// oben ein heller Handlauf, unten eine dunkle Stoßleiste. Werbung tragen nur die Längsseiten; Stirnseiten und Eckschrägen
// bekommen die zweite, einfarbige Zeile der Textur (bunt lasen sich dort die Stöße der Felder als Fehler). Die zweite Zeile
// steht auf dem Kopf: so stoßen in der Textur zwei dunkle Stoßleisten aneinander, und beim Verkleinern blutet nichts Helles über.
export const WERBUNG = [
  ['#f26a1b', '#ffffff', 'BANDENKICK'], ['#103d94', '#ffd23a', 'TEDDY COLA'], ['#f4f4f0', '#c8102e', 'HONIGBÄR'], ['#ffd23a', '#1b1b1f', 'FLAUSCH BANK'],
  ['#0a8f6a', '#ffffff', 'PLÜSCH & SÖHNE'], ['#c8102e', '#ffffff', 'KNOPFAUGE'], ['#17181d', '#7fe3ff', 'KUSCHEL AIR'], ['#6f3fc8', '#ffffff', 'WATTE SPORT'],
];
export const WERBUNG_FELD = 3; // Meter je Feld
function bandenWerbung() {
  const PW = 480, H = 160, N = WERBUNG.length;
  const c = document.createElement('canvas'); c.width = PW * N; c.height = 2 * H;
  const g = c.getContext('2d');
  WERBUNG.forEach(([bg, fg, text], i) => {
    const x = i * PW;
    g.fillStyle = bg; g.fillRect(x, 0, PW, H);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.16)');
    g.fillStyle = gr; g.fillRect(x, 0, PW, H);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = 78; g.font = `italic 900 ${px}px system-ui, "Helvetica Neue", Arial, sans-serif`;
    while (g.measureText(text).width > PW - 56 && px > 30) { px -= 3; g.font = `italic 900 ${px}px system-ui, "Helvetica Neue", Arial, sans-serif`; }
    g.fillText(text, x + PW / 2, H * 0.53);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x, 0, 4, H); g.fillRect(x + PW - 4, 0, 4, H); // Stoß zwischen zwei Feldern
  });
  g.fillStyle = '#12503f'; g.fillRect(0, H, c.width, H);           // zweite Zeile: einfarbig (Moosgrün wie das Gestell), Latten
  g.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 1; i < 6; i++) g.fillRect(0, H + Math.round(i * H / 6), c.width, 2);
  g.fillStyle = '#1a1d20'; g.fillRect(0, H, c.width, 12);          // … ihre Stoßleiste (oben, weil die Zeile auf dem Kopf steht)
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 2 * H - 14, c.width, 3);
  g.fillStyle = '#e9edf0'; g.fillRect(0, 2 * H - 11, c.width, 11); // … und ihr Handlauf (unten)
  g.fillStyle = '#e9edf0'; g.fillRect(0, 0, c.width, 11);          // Handlauf (Bild oben = Bande oben)
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 11, c.width, 3);
  g.fillStyle = '#1a1d20'; g.fillRect(0, H - 12, c.width, 12);     // Stoßleiste am Rasen
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Linien + dezente Streifen als Decal-Textur über dem Feld (Maße aus den Parametern → passt zu ?feld=). Deko: Streifen
// macht der Rasen-Shader (je Blickrichtung), dafür Abnutzung und leicht abgenutzte Linien (stimmung.js)
// Wunsch 09.12.: Deckkraft der Bande (P.bandeDeck, 1 = deckend wie bisher); die fast durchsichtige Bande hält weniger Himmelslicht ab →
// Verschattung am Bandenfuß schwächer (bandeAO)
export const bandeDeck = (P) => Math.max(0, Math.min(1, P && P.bandeDeck != null ? +P.bandeDeck : 1));
const bandeAO = (P) => { const d = bandeDeck(P); return d >= 0.999 ? 1 : d + (1 - d) * 0.3; };
function linesTexture(P, pad, deko = false) {
  const L = P.fieldL + 2 * pad, W = P.fieldW + 2 * pad;
  const ppm = Math.min(64, 2048 / L);           // Pixel je Meter
  const c = document.createElement('canvas');
  c.width = Math.round(L * ppm); c.height = Math.round(W * ppm);
  let g = c.getContext('2d');
  const X = (x) => (x + L / 2) * ppm, Z = (z) => (z + W / 2) * ppm;
  g.clearRect(0, 0, c.width, c.height);
  // Streifen (zwei Rasentöne) quer zur Spielrichtung, 2 m breit
  g.fillStyle = 'rgba(0,0,0,0.075)';
  if (!deko) for (let x = -P.fieldL / 2, i = 0; x < P.fieldL / 2; x += 2, i++) if (i % 2) g.fillRect(X(x), Z(-P.fieldW / 2), 2 * ppm, P.fieldW * ppm);
  const hx = P.fieldL / 2, hz = P.fieldW / 2;
  // Verschattung an der Bande (diffuses Himmelslicht wird von der Bande abgeschirmt)
  const ao = 0.7 * ppm;
  for (const [x0, z0, x1, z1] of [[-hx, -hz, hx, -hz + 0.7], [-hx, hz - 0.7, hx, hz], [-hx, -hz, -hx + 0.7, hz], [hx - 0.7, -hz, hx, hz]]) {
    const gr = x1 - x0 < 1 ? g.createLinearGradient(X(x0 < 0 ? -hx : hx), 0, X(x0 < 0 ? -hx + 0.7 : hx - 0.7), 0) : g.createLinearGradient(0, Z(z0 < 0 ? -hz : hz), 0, Z(z0 < 0 ? -hz + 0.7 : hz - 0.7));
    gr.addColorStop(0, `rgba(0,0,0,${(OPTIK.farbe ? 0.2 : 0.32) * bandeAO(P)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(X(x0), Z(z0), (x1 - x0) * ppm, (z1 - z0) * ppm);
  }
  const out = g;
  if (deko) paintTurfWear(g, X, Z, ppm, P);
  let lc = c;
  if (deko) { lc = document.createElement('canvas'); lc.width = c.width; lc.height = c.height; g = lc.getContext('2d'); }
  g.strokeStyle = 'rgba(245,245,240,0.92)';
  g.lineWidth = 0.08 * ppm;
  g.beginPath(); g.moveTo(X(0), Z(-hz)); g.lineTo(X(0), Z(hz)); g.stroke();                 // Mittellinie
  g.beginPath(); g.arc(X(0), Z(0), (P.anstossKreis > 0 ? P.anstossKreis : 2.0) * ppm, 0, Math.PI * 2); g.stroke(); // Mittelkreis = Sperrkreis beim Anstoß (Peter 26.12.)
  g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(X(0), Z(0), 0.11 * ppm, 0, Math.PI * 2); g.fill();
  for (const s of [1, -1]) {
    // Torraum: Halbkreis um die Tormitte (Regel „letzte Hand“, ab Nacht 2 aktiv)
    g.beginPath(); g.arc(X(s * hx), Z(0), P.torraum * ppm, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke();
    // Torlinie zwischen den Pfosten
    g.beginPath(); g.moveTo(X(s * (hx - 0.04)), Z(-P.goalW / 2)); g.lineTo(X(s * (hx - 0.04)), Z(P.goalW / 2)); g.stroke();
  }
  if (deko) { wearLines(g, lc); out.drawImage(lc, 0, 0); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const NET_VS = `
attribute vec3 pn;
attribute float side;
uniform vec4 uHit;
uniform vec3 uHitN;
uniform float uFade[8];
varying vec2 vUv;
varying float vFade;
varying vec3 vRuhe;
#include <fog_pars_vertex>
void main() {
  vec3 p = position;
  float bulge = 0.0;
  if (uHit.w > 0.0 && dot(pn, uHitN) > 0.9) {
    vec3 d = p - uHit.xyz;
    float dn = dot(d, pn);
    if (abs(dn) < 0.05) {
      float r2 = dot(d, d);
      bulge = uHit.w * exp(-r2 / (2.0 * 0.34 * 0.34));
      p -= pn * bulge;
    }
  }
  vUv = uv;
  vRuhe = position;
  // ausgeblendete Netze werden an der Beule sichtbar (Treffer im Dach-/Seitennetz)
  vFade = max(uFade[int(side + 0.5)], min(1.0, bulge * 5.0));
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const NET_FS = `
uniform sampler2D map;
uniform vec3 color;
uniform float opacity;
uniform vec4 uLoch;
uniform vec3 uLochN;
uniform float uWeg;
varying vec2 vUv;
varying float vFade;
varying vec3 vRuhe;
#include <fog_pars_fragment>
void main() {
  // Peter 23.12.: Loch im Netz nach einem harten Tor (Mitte, Radius), Rand ausgefranst entlang der Maschen
  float rand = 0.0, px = length(fwidth(vRuhe)); // Saum mindestens ≈ 2 Bildpunkte breit (Spielkamera)
  if (uWeg * vRuhe.x > 0.5) discard; // Peter 25.12.: gesprengtes Tor
  if (uLoch.w > 0.0) {
    vec3 d = vRuhe - uLoch.xyz;
    if (abs(dot(d, uLochN)) < 0.06) {
      vec3 e = abs(uLochN.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
      float w = atan(dot(d, e), dot(d, cross(uLochN, e))), l = length(d);
      float R = uLoch.w * (0.86 + 0.13 * sin(w * 5.0 + 0.7) + 0.09 * sin(w * 11.0 + 2.0) + 0.05 * sin(w * 23.0));
      if (l < R) discard;
      rand = 1.0 - smoothstep(max(0.035, 1.6 * px), max(0.075, 2.8 * px), l - R); // heller Saum aus gerissenen Fäden
    }
  }
  float a = max(texture2D(map, vUv).a * opacity, 0.85 * rand) * vFade;
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(color, vec3(1.0), rand), a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

function netMaterial(tex, color, opacity) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    map: { value: null }, color: { value: new THREE.Color(color) }, opacity: { value: opacity },
    uHit: { value: new THREE.Vector4() }, uHitN: { value: new THREE.Vector3(0, 1, 0) },
    uFade: { value: [1, 1, 1, 1, 1, 1, 1, 1] },
    uLoch: { value: new THREE.Vector4() }, uLochN: { value: new THREE.Vector3(1, 0, 0) }, uWeg: { value: 0 },
  }]);
  u.map.value = tex;
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: NET_VS, fragmentShader: NET_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
}

// Netzfläche aus einem Kollisions-Rechteck, unterteilt für die Ausbeulung, UV in Maschen
function netPanel(R, mesh, side) {
  const nu = Math.max(1, Math.round(2 * R.hu / 0.4)), nv = Math.max(1, Math.round(2 * R.hv / 0.4));
  const pos = [], uv = [], pn = [], sd = [], idx = [];
  const [ox, oy, oz] = R.o, [ux, uy, uz] = R.u, [vx, vy, vz] = R.v;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const a = -R.hu + 2 * R.hu * i / nu, b = -R.hv + 2 * R.hv * j / nv;
      pos.push(ox + a * ux + b * vx, oy + a * uy + b * vy, oz + a * uz + b * vz);
      uv.push((a + R.hu) / mesh, (b + R.hv) / mesh);
      pn.push(...R.n); sd.push(side);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('pn', new THREE.Float32BufferAttribute(pn, 3));
  g.setAttribute('side', new THREE.Float32BufferAttribute(sd, 1));
  g.setIndex(idx);
  return g;
}

function sideSlot(R) {
  const [nx, ny, nz] = R.n;
  if (R.kind === 'goalnet') return R.o[0] > 0 ? 5 : 6;
  if (ny < -0.5) return 4;
  if (nz < -0.5) return 0; // Netz bei z = +hz (Normale zeigt nach −z)
  if (nz > 0.5) return 1;
  if (nx < -0.5) return 2;
  return 3;
}

export function buildField(P, cage, tex, renderer, opts = {}) {
  const deko = !!opts.deko;
  const group = new THREE.Group();
  group.name = 'field';
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const hx = cage.hx, hz = cage.hz;

  // --- Naturrasen außen ---
  const gc = tex.grassColor, gn = tex.grassNormal;
  for (const t of [gc, gn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(160 / 3, 160 / 3); t.anisotropy = aniso; }
  gc.colorSpace = THREE.SRGBColorSpace;
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2),
    deko ? outerGroundMaterial(gc, opts.groundAmb || new THREE.Color(0.62, 0.64, 0.62))
      : new THREE.MeshStandardMaterial({ map: gc, normalMap: gn, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95, color: 0xd8dccf }));
  outer.position.y = -0.02;
  if (OPTIK.farbe && outer.material.userData.u) outer.material.userData.u.uPave.value.multiplyScalar(0.62); // Optik 2: Weg dunkler als der Platz
  outer.receiveShadow = true;
  outer.name = 'grass';
  group.add(outer);

  // --- Kunstrasen (Feld + Torräume + Rand unter der Bande) ---
  const tc = tex.turfColor, tn = tex.turfNormal;
  const TL = 2 * (hx + cage.gD + 0.3), TW = 2 * (hz + 0.3);
  for (const t of [tc, tn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; }
  tc.colorSpace = THREE.SRGBColorSpace;
  tc.repeat.set(TL / 2.2, TW / 2.2);
  tn.repeat.set(TL / 0.8, TW / 0.8);
  const turfMat = new THREE.MeshStandardMaterial({ map: tc, normalMap: tn, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.86, metalness: 0.0, color: 0xb4beb0 });
  // Großflächige Unruhe (Abnutzung, Granulat-Verteilung): dieselbe Textur 6× größer, schwach eingemischt
  // (Deko: dazu Mähstreifen je Blickrichtung und Faserglanz, stimmung.js)
  if (OPTIK.farbe) turfMat.color.multiplyScalar(1.3); // Optik 2: Rasen heller und satter wie im Fernsehen – der Platz ist das Hellste im Bild
  OPTIK.box = [P.fieldL / 2 + 0.45, P.fieldW / 2 + 0.45];
  if (deko) patchTurf(turfMat);
  else turfMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 mac = texture2D(map, vMapUv * 0.163 + vec2(0.37, 0.11)).rgb;
        float l = dot(mac, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb *= mix(0.84, 1.12, smoothstep(0.12, 0.34, l)); }`);
  };
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(TL, TW).rotateX(-Math.PI / 2), turfMat);
  turf.receiveShadow = true;
  turf.name = 'turf';
  group.add(turf);

  // --- Linien als Decal ---
  const pad = 0.15;
  const lt = linesTexture(P, pad, deko);
  lt.anisotropy = aniso;
  const lines = new THREE.Mesh(new THREE.PlaneGeometry(P.fieldL + 2 * pad, P.fieldW + 2 * pad).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: lt, transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  lines.position.y = 0.002;
  lines.receiveShadow = true;
  lines.renderOrder = 0.8; // (unter dem Krater 0.9 und den Schatten 1)
  lines.name = 'lines';
  group.add(lines);

  // --- Bande (alle Segmente in einem Mesh) ---
  // Wunsch 09.12. (Peter: „Und mach die Bande 75% transparent“): Deckkraft P.bandeDeck (Standard 0,25), der Handlauf (oberste
  // 8 cm und die Oberkante) P.bandeKante; keine Schatten der Bande. Durchsichtig wird sie in zwei Durchgängen gezeichnet: zuerst
  // die Bretter hinter dem Feld (vor Linien, Schatten, Markierungen, Tornetz, Netz und Ballspur), zuletzt die Bretter zwischen
  // Kamera und Feld (darüber). Welches Brett wohin gehört, entscheidet der Vertex-Shader je Brett aus der Kameralage (Ebene der
  // Brettmitte, Attribut aEbene) – so stimmt die Reihenfolge auch in Wiederholung, Fan-Cam und Menü. bandeDeck 1 = wie bisher.
  const deck = bandeDeck(P), durch = deck < 0.999;
  const werbung = OPTIK.banden, bt = werbung ? bandenWerbung() : boardTexture(); bt.anisotropy = aniso;
  const reihe = WERBUNG.length * WERBUNG_FELD; let lauf = 0;
  const T = 0.07; // Dicke
  const boardGeos = [];
  for (const R of cage.rects) {
    if (R.kind !== 'board') continue;
    const g = new THREE.BoxGeometry(2 * R.hu, 2 * R.hv, T);
    // UV in Metern (Fugen waagrecht)
    const p = g.attributes.position, uv = g.attributes.uv;
    if (werbung) { // Schrift von beiden Seiten lesbar (Rückseite gespiegelt abwickeln), Höhe 0…1, Reihe läuft rundum weiter
      const nz = g.attributes.normal;
      const lang = R.tag === 'side'; // Längsseite
      for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + R.hv) / (2 * R.hv); uv.setXY(i, (lauf + (nz.getZ(i) < -0.5 ? R.hu - p.getX(i) : p.getX(i) + R.hu)) / reihe, lang ? 0.5 + 0.5 * v : 0.5 * (1 - v)); }
      if (lang) lauf += Math.ceil(2 * R.hu / WERBUNG_FELD) * WERBUNG_FELD;
    } else
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + R.hu, (p.getY(i) + R.hv) * 1.0);
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...R.u), new THREE.Vector3(...R.v), new THREE.Vector3(...R.n).negate());
    m.setPosition(new THREE.Vector3(...R.o).addScaledVector(new THREE.Vector3(...R.n), -T / 2));
    g.applyMatrix4(m);
    if (durch) { // Ebene der Brettmitte, Normale nach außen (R.n zeigt ins Feld): Kamera davor = Brett zwischen Kamera und Feld
      const nx = -R.n[0], ny = -R.n[1], nz = -R.n[2], w = (R.o[0] - R.n[0] * T / 2) * nx + (R.o[1] - R.n[1] * T / 2) * ny + (R.o[2] - R.n[2] * T / 2) * nz;
      const e = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) e.set([nx, ny, nz, w], i * 4);
      g.setAttribute('aEbene', new THREE.BufferAttribute(e, 4));
    }
    boardGeos.push(g);
  }
  const bandenMat = (nah) => {
    const mat = werbung
      ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: bt, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.1, roughness: 0.42, metalness: 0.0 })
      : new THREE.MeshStandardMaterial({ color: RAL6005, map: bt, roughness: 0.5, metalness: 0.0 });
    if (!durch) return mat;
    mat.transparent = true; mat.depthWrite = false;
    const u = { uNah: { value: nah ? 1 : 0 }, uDeck: { value: deck }, uKante: { value: Math.max(deck, Math.min(1, P.bandeKante ?? deck)) }, uKanteH: { value: P.boardH - 0.08 } };
    mat.userData.bande = u;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aEbene; uniform float uNah; varying float vBandeY;')
        .replace('#include <project_vertex>', `#include <project_vertex>
        vBandeY = (modelMatrix * vec4(transformed, 1.0)).y;
        if (uNah < 1.5 && (dot(cameraPosition, aEbene.xyz) > aEbene.w) != (uNah > 0.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`); // uNah 2: alle (Messung)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDeck, uKante, uKanteH; varying float vBandeY;')
        .replace('#include <opaque_fragment>', 'diffuseColor.a = vBandeY > uKanteH ? uKante : uDeck;\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => 'bande-durch';
    return mat;
  };
  const boardGeo = mergeGeometries(boardGeos);
  const boards = new THREE.Mesh(boardGeo, bandenMat(false));
  boards.castShadow = !durch; boards.receiveShadow = true;
  boards.name = 'boards';
  group.add(boards);
  let boardsNah = null;
  if (durch) {
    boards.renderOrder = 0.5;     // hinter dem Feld: vor Linien, Schatten (1), Tornetz (2), Netz, Markierungen (3), Ballspur (4)
    boardsNah = new THREE.Mesh(boardGeo, bandenMat(true));
    boardsNah.receiveShadow = true; boardsNah.renderOrder = 5.5; // zwischen Kamera und Feld: nach allem im Käfig, vor Wiederholungs-Effekten (≥ 6)
    boardsNah.name = 'boards_nah';
    group.add(boardsNah);
  }

  // --- Gestell: Pfosten rundum + Oberrahmen (Stahlrohr, RAL 6005), je Seite ein Mesh (Seite zur Kamera ausblendbar) ---
  const frameMat = new THREE.MeshStandardMaterial({ color: RAL6005, roughness: 0.45, metalness: 0.35 });
  const top = cage.top;
  const off = T + 0.05;
  const nL = Math.max(2, Math.round(P.fieldL / 2.5)), nW = Math.max(2, Math.round(P.fieldW / 2.6));
  const sideGeos = [[], [], [], [], []]; // 0: z = +hz, 1: z = −hz, 2: x = +hx, 3: x = −hx, 4: Dach
  const tube = (list, a, b, r) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 8, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    list.push(g);
  };
  // n7 E5: mit Eck-Schrägen (Schenkel ek) enden Längs- und Stirnseite ek vor der Ecke, dazwischen läuft das Gestell schräg
  const ek = cage.ecke || 0, ox = hx + off - ek, oz = hz + off - ek;
  for (let i = 0; i <= nL; i++) {
    const x = -hx + (2 * hx) * i / nL;
    if (Math.abs(x) > hx - ek + 1e-6) continue;
    tube(sideGeos[0], [x, 0, hz + off], [x, top, hz + off], 0.038);
    tube(sideGeos[1], [x, 0, -hz - off], [x, top, -hz - off], 0.038);
  }
  for (let j = 1; j < nW; j++) {
    const z = -hz + (2 * hz) * j / nW;
    if (Math.abs(z) < cage.gw + 0.3 || Math.abs(z) > hz - ek - 0.2) continue; // nicht im Tor, nicht in der Schräge
    tube(sideGeos[2], [hx + off, 0, z], [hx + off, top, z], 0.038);
    tube(sideGeos[3], [-hx - off, 0, z], [-hx - off, top, z], 0.038);
  }
  tube(sideGeos[0], [-ox, top, hz + off], [ox, top, hz + off], 0.03);
  tube(sideGeos[1], [-ox, top, -hz - off], [ox, top, -hz - off], 0.03);
  tube(sideGeos[2], [hx + off, top, -oz], [hx + off, top, oz], 0.03);
  tube(sideGeos[3], [-hx - off, top, -oz], [-hx - off, top, oz], 0.03);
  tube(sideGeos[0], [-hx + ek, P.boardH + 0.02, hz + T / 2], [hx - ek, P.boardH + 0.02, hz + T / 2], 0.03);
  tube(sideGeos[1], [-hx + ek, P.boardH + 0.02, -hz - T / 2], [hx - ek, P.boardH + 0.02, -hz - T / 2], 0.03);
  if (ek > 0) for (const sx of [1, -1]) for (const sz of [1, -1]) {
    // Eck-Pfosten an beiden Enden der Schräge + Oberrahmen schräg (gehört zur Längsseite: wird mit ihr ausgeblendet)
    const L = sideGeos[sz > 0 ? 0 : 1], a = [sx * ox, 0, sz * (hz + off)], b = [sx * (hx + off), 0, sz * oz];
    tube(L, a, [a[0], top, a[2]], 0.038); tube(L, b, [b[0], top, b[2]], 0.038);
    tube(L, [a[0], top, a[2]], [b[0], top, b[2]], 0.03);
    const d = T / 2 * Math.SQRT1_2;
    tube(L, [sx * (hx - ek + d), P.boardH + 0.02, sz * (hz + d)], [sx * (hx + d), P.boardH + 0.02, sz * (hz - ek + d)], 0.03);
  }
  if (cage.roof) for (let i = 1; i < 4; i++) { const x = -hx + 2 * hx * i / 4; tube(sideGeos[4], [x, top, -hz - off], [x, top, hz + off], 0.015); }
  const frames = sideGeos.map((list, i) => {
    if (!list.length) return null;
    const m = new THREE.Mesh(mergeGeometries(list), frameMat);
    m.castShadow = true; m.name = 'frame' + i;
    group.add(m);
    return m;
  });

  // --- Tore: Pfosten + Latte weiß, Torraum-Rahmen ---
  const goalMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.35, metalness: 0.1 });
  const goalGeos = { 1: [], '-1': [] }, stangen = []; // Peter 25.12.: je Tor ein Mesh (das getroffene fliegt in Stücken davon, torbruch.js)
  const bar = (a, b, r) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 12, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    goalGeos[a[0] > 0 ? 1 : -1].push(g); stangen.push([a, b, r]);
  };
  for (const B of cage.bars) bar(B.a, B.b, B.r);
  for (const s of [1, -1]) {
    const xb = s * (hx + cage.gD);
    for (const t of [1, -1]) {
      bar([xb, 0, t * cage.gw], [xb, cage.gH, t * cage.gw], 0.022);
      bar([s * hx, cage.gH, t * cage.gw], [xb, cage.gH, t * cage.gw], 0.022);
      bar([s * hx, 0.01, t * cage.gw], [xb, 0.01, t * cage.gw], 0.018);
    }
    bar([xb, cage.gH, -cage.gw], [xb, cage.gH, cage.gw], 0.022);
    bar([xb, 0.01, -cage.gw], [xb, 0.01, cage.gw], 0.018);
  }
  const torMesh = {};
  for (const s of [1, -1]) {
    const m = torMesh[s] = new THREE.Mesh(mergeGeometries(goalGeos[s]), goalMat);
    m.castShadow = true; m.name = 'goals'; group.add(m);
  }
  // Tor der Seite s (+1/−1) samt Netz ausblenden, 0 = beide da
  const torWeg = (s) => { torMesh[1].visible = s !== 1; torMesh[-1].visible = s !== -1; goalNetMat.uniforms.uWeg.value = s; };

  // --- Netze ---
  const nt = netTexture(64, 3); nt.anisotropy = aniso;
  const gt = netTexture(64, 4); gt.anisotropy = aniso;
  const netGeos = [], goalNetGeos = [];
  for (const R of cage.rects) {
    if (R.kind === 'net') netGeos.push(netPanel(R, NET_MESH, sideSlot(R)));
    else if (R.kind === 'goalnet') goalNetGeos.push(netPanel(R, GOALNET_MESH, sideSlot(R)));
  }
  const netMat = netMaterial(nt, 0x1d2a22, 0.95);
  const nets = new THREE.Mesh(mergeGeometries(netGeos), netMat);
  nets.name = 'nets';
  nets.renderOrder = 3;
  nets.frustumCulled = false;
  group.add(nets);
  const goalNetMat = netMaterial(gt, 0xf2f2ee, 0.9);
  const goalNets = new THREE.Mesh(mergeGeometries(goalNetGeos), goalNetMat);
  goalNets.name = 'goalnets';
  goalNets.renderOrder = 2;
  goalNets.frustumCulled = false;
  group.add(goalNets);

  // Laufzeit-Update: Ausbeulung am Ball, Netze zwischen Kamera und Feld ausblenden
  const fadeFor = (cam) => {
    const f = [1, 1, 1, 1, 1, 1, 1, 1];
    const c = cam.position;
    if (c.z > hz) f[0] = 0.22; if (c.z < -hz) f[1] = 0.22;
    if (c.x > hx) f[2] = 0.22; if (c.x < -hx) f[3] = 0.22;
    if (c.y > top) f[4] = 0.16;
    if (c.x > hx + cage.gD) f[5] = 0.35; if (c.x < -hx - cage.gD) f[6] = 0.35;
    return f;
  };
  function update(ballNet, cam, noFade = false) {
    const f = noFade ? [1, 1, 1, 1, 1, 1, 1, 1] : fadeFor(cam); // Fan-Cam (Nacht 2d): durch Zaun und Netz, nichts ausblenden
    // Wunsch 09.12.: zweiter Durchgang der durchsichtigen Bande folgt dem ersten (Abend-Leuchten setzen deko.js und Optik 3 dort)
    if (boardsNah) { boardsNah.material.emissiveIntensity = boards.material.emissiveIntensity; boardsNah.visible = boards.visible; }
    // Gestell zwischen Kamera und Feld ausblenden (Schnittansicht wie im TV-Bild)
    for (let i = 0; i < 5; i++) if (frames[i]) frames[i].visible = f[i] > 0.9;
    for (const m of [netMat, goalNetMat]) {
      m.uniforms.uFade.value = f;
      if (ballNet && ballNet.depth > 0.005) {
        m.uniforms.uHit.value.set(ballNet.x, ballNet.y, ballNet.z, ballNet.depth);
        m.uniforms.uHitN.value.set(...ballNet.n);
      } else m.uniforms.uHit.value.w = 0;
    }
  }
  // Loch im Tornetz: E = Einschlag (src/sim/torwucht.js) oder null, alter in s; reißt in 0,09 s auf
  function loch(E, alter) {
    const u = goalNetMat.uniforms;
    if (!E || !E.stufe || alter < 0) { u.uLoch.value.w = 0; return; }
    u.uLoch.value.set(E.x, E.y, E.z, (E.gross >= 2 ? 0.8 : E.stufe >= 2 ? 0.55 : 0.42) * Math.min(1, 0.25 + alter / 0.12));
    u.uLochN.value.set(E.n[0], E.n[1], E.n[2]);
  }
  return { group, update, loch, torWeg, stangen, goalMat, turf, boards, boardsNah, nets, goalNets, frames, outer, lines };
}
