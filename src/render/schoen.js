// Verschönerung n2 (Peter 28.11.2026: „die Grafik überall verschönern“, ressourcenschonend). Ergänzt die Deko vom 06.10.
// (deko.js) um Stimmung und „Saft“. Jedes Teil einzeln abschaltbar: ?schoen=0 = alles aus (Look 0.14.0), ?schoen=-blaetter,-wimpel
// = nur diese aus; ?deko=0 schaltet wie bisher die ganze Deko (und damit auch das hier) ab.
//   himmel    Wolkenlücken mit blauem Himmel und hellen Wolkenrändern (Himmel-Shader, 0 Draw-Calls)
//   licht     wärmere, etwas kräftigere Sonne, Farbkorrektur etwas lebendiger
//   wolken    langsam ziehende Wolkenschatten über Rasen und Anlage (Rasen-/Boden-Shader, 0 Draw-Calls)
//   randlicht Leibchen leuchten am Rand in der Mannschaftsfarbe (Figuren heben sich vom Rasen ab, auch klein im Querformat)
//   blaetter  fallende Herbstblätter über dem Käfig (1 Draw-Call, Vertex-Shader, ab Stufe 1)
//   wimpel    flatternde Wimpelketten in den Teamfarben mit Weiß und Gelb auf den Netzen der Längsseiten (1 Draw-Call je Seite)
//   staub     weiche Staub-/Granulatwolke bei harten Schüssen, Aufsetzern und Grätschen (1 Draw-Call)
//   torwelle  Lichtring in Mannschaftsfarbe, der sich beim Tor aus dem Netz ausbreitet (1 Draw-Call, 0,7 s)
//   sieg      Feuerwerk über dem Käfig beim Abpfiff, wenn die Mannschaft des Menschen gewinnt (1 Draw-Call, 5 s)
//   konfetti  Konfetti liegt 5 statt 9 s auf dem Rasen (Richter: „liegt lange“)
//   replaykam Kamera der Wiederholung bleibt im Käfig über der Bande (Richter: „Kamera hinter der Bande“)
// Alles in der vorhandenen Spielschleife (versteckter Tab = keine Bilder = Pause), „Bewegung reduzieren“: Blätter/Wimpel stehen,
// kein Feuerwerk-Blinken. Auf der niedrigsten Stufe (bzw. Auto-Drosselung „Deko schlank“) fehlen Blätter und Staub.
import * as THREE from 'three';
import { mulberry32 } from './stimmung.js';
import { teamFarbe, beiFarbwechsel } from './teamfarben.js';

export const SCHOEN_TEILE = ['himmel', 'licht', 'wolken', 'randlicht', 'blaetter', 'wimpel', 'staub', 'torwelle', 'sieg', 'konfetti', 'replaykam'];
export function schoenFlags(qs, deko = true) {
  const v = qs.get('schoen'), F = {};
  for (const k of SCHOEN_TEILE) F[k] = deko && v !== '0';
  if (v && v !== '0' && v !== '1') for (const x of v.split(',')) { const k = x.replace(/^[-+]/, ''); if (k in F) F[k] = deko && !x.startsWith('-'); }
  F.an = SCHOEN_TEILE.some((k) => F[k]);
  return F;
}

const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
const C = (h) => new THREE.Color(h);

// ---------------- Himmel: Wolkenlücken (in den Shader von makeSkyDeko eingesetzt) ----------------
export const HIMMEL_GLSL_KOPF = `
  float hs_h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hs_n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hs_h(i), hs_h(i + vec2(1.0, 0.0)), f.x), mix(hs_h(i + vec2(0.0, 1.0)), hs_h(i + vec2(1.0, 1.0)), f.x), f.y); }
  float hs_fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * hs_n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }`;
// day = Tagesfarbe, c = Fotofarbe, d = Blickrichtung, h = Höhe (0…1), sn = Nähe zur Sonne
export const HIMMEL_GLSL = `
  { vec2 hp = d.xz / max(d.y + 0.35, 0.2);
    float hn = hs_fbm(hp * 1.3 + vec2(4.1, 2.3));
    float hl = dot(c, vec3(0.299, 0.587, 0.114));
    float gap = smoothstep(0.47, 0.6, hn + (0.7 - hl) * 0.2) * smoothstep(0.1, 0.3, h);
    float rim = smoothstep(0.38, 0.47, hn) * (1.0 - gap);
    vec3 blau = mix(vec3(0.42, 0.62, 0.9), vec3(0.24, 0.45, 0.85), smoothstep(0.1, 0.8, h));
    blau *= 1.0 + uSun * (pow(sn, 5.0) * 0.5 + pow(sn, 60.0) * 0.8);
    day = mix(day * (1.0 + 0.25 * rim) * vec3(1.03, 1.015, 0.99), blau, gap * 0.92); }`;

// ---------------- Wolkenschatten (Rasen + Außenboden) ----------------
export const WOLKEN_U = { uWolkeT: { value: 0 }, uWolkeK: { value: 0 } };
export const WOLKEN_GLSL_KOPF = `uniform float uWolkeT, uWolkeK;
  float ws_h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
  float ws_n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(ws_h(i), ws_h(i + vec2(1.0, 0.0)), f.x), mix(ws_h(i + vec2(0.0, 1.0)), ws_h(i + vec2(1.0, 1.0)), f.x), f.y); }
  float wolkenSchatten(vec2 xz) { vec2 p = xz * 0.028 + vec2(uWolkeT * 0.011, uWolkeT * 0.004);
    float n = ws_n(p) * 0.65 + ws_n(p * 2.1 + 3.7) * 0.35;
    return 1.0 - uWolkeK * smoothstep(0.5, 0.68, n); }`;

// ---------------- Leibchen: Randlicht in Mannschaftsfarbe ----------------
export const RANDLICHT_GLSL = `{ float rl = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    totalEmissiveRadiance += diffuseColor.rgb * pow(rl, 2.6) * 0.55; }`;

// ---------------- Herbstblätter ----------------
class Blaetter {
  constructor(n = 70, reduce = false) {
    const base = new THREE.PlaneGeometry(0.16, 0.11);
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
    const a = new Float32Array(n * 4), c = new Float32Array(n * 3), r = mulberry32(1128);
    const cols = [C(0xd9822b), C(0xe8b23a), C(0xb8562a), C(0x9c6b2e), C(0xf0c64a)];
    for (let i = 0; i < n; i++) {
      a.set([(r() * 2 - 1) * 16, r() * 9, (r() * 2 - 1) * 11, r()], i * 4);
      const k = cols[Math.floor(r() * cols.length)]; c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
    g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 24);
    this.u = Object.assign(fogU(), { uT: { value: 0 }, uL: { value: new THREE.Vector3(0.3, 0.85, 0.42).normalize() } });
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, fog: true, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aP; attribute vec3 aC; uniform float uT; uniform vec3 uL; varying vec3 vC; varying float vLit;
        #include <fog_pars_vertex>
        mat3 rotA(vec3 a, float r) { float s = sin(r), c = cos(r), o = 1.0 - c;
          return mat3(o*a.x*a.x + c, o*a.x*a.y + a.z*s, o*a.z*a.x - a.y*s, o*a.x*a.y - a.z*s, o*a.y*a.y + c, o*a.y*a.z + a.x*s, o*a.z*a.x + a.y*s, o*a.y*a.z - a.x*s, o*a.z*a.z + c); }
        void main() {
          float s = aP.w, t = uT * (0.8 + 0.4 * s);
          float y = mod(aP.y - t * (0.55 + 0.35 * s), 9.0);
          vec3 p = vec3(aP.x + sin(t * 0.9 + s * 6.3) * 1.2 + t * 0.35, y, aP.z + cos(t * 0.7 + s * 4.1) * 0.9);
          p.x = mod(p.x + 16.0, 32.0) - 16.0;
          vec3 ax = normalize(vec3(sin(s * 9.0), 0.6, cos(s * 7.0)));
          mat3 R = rotA(ax, t * (2.0 + 2.0 * s) + s * 6.28);
          float fade = smoothstep(0.0, 0.6, y) * (1.0 - smoothstep(8.0, 9.0, y));
          vec3 q = R * (position * fade);
          vec3 n = R * vec3(0.0, 0.0, 1.0);
          vLit = 0.55 + 0.45 * abs(dot(n, uL)) + 0.25 * pow(abs(dot(n, vec3(0.0, 1.0, 0.0))), 8.0);
          vC = aC;
          vec4 mvPosition = viewMatrix * vec4(p + q, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vC; varying float vLit;
        #include <fog_pars_fragment>
        void main() { gl_FragColor = vec4(vC * vLit, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    }));
    this.mesh.name = 'blaetter'; this.mesh.frustumCulled = false; this.reduce = reduce;
  }
  update(dt) { if (!this.reduce) this.u.uT.value += dt; }
}

// ---------------- Wimpelketten ----------------
// Wunsch 09.12. (Peter: „Und mehr Teamfarben wählbar oder zufall.“): Wimpel in den Farben der laufenden Paarung (src/render/teamfarben.js),
// dazwischen Weiß und Gold; neue Paarung → faerben()
const wimpelFarben = () => [C(teamFarbe(0).leib), C(0xf4f4f0), C(teamFarbe(1).leib), C(0xffd84a)];
class Wimpel {
  constructor(hx, z, top, reduce = false) {
    const n = Math.floor((2 * hx - 1) / 0.55);
    const tri = new THREE.BufferGeometry();
    // Dreieck (Spitze unten) + dünne Leine oben (zwei Dreiecke), Wimpel 0,34 × 0,42 m; aW = Anteil der Höhe (für das Flattern)
    const pos = [-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0, -0.275, 0.012, 0, 0.275, 0.012, 0, 0.275, -0.006, 0, -0.275, 0.012, 0, 0.275, -0.006, 0, -0.275, -0.006, 0];
    const w = [0, 0, 1, 0, 0, 0, 0, 0, 0];
    tri.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tri.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1));
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', tri.attributes.position); g.setAttribute('aW', tri.attributes.aW);
    const a = new Float32Array(n * 3), c = new Float32Array(n * 3);
    const cols = wimpelFarben();
    const seg = 4; // Leine hängt zwischen den Netzpfosten (alle ~4 m) durch
    for (let i = 0; i < n; i++) {
      const x = -hx + 0.5 + (i + 0.5) * (2 * hx - 1) / n, u = ((x + hx) % seg) / seg;
      a.set([x, top - 0.05 - 0.28 * (1 - (2 * u - 1) ** 2), i * 0.73], i * 3);
      const k = cols[i % cols.length]; c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
    this.aC = g.attributes.aC; this.n = n;
    g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, top, z), hx + 1);
    this.u = Object.assign(fogU(), { uT: { value: 0 }, uZ: { value: z } });
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, fog: true, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aP; attribute vec3 aC; attribute float aW; uniform float uT, uZ; varying vec3 vC; varying float vS;
        #include <fog_pars_vertex>
        void main() {
          float ph = aP.z, k = -position.y / 0.42;
          float sw = sin(uT * 3.1 + ph) * 0.35 + sin(uT * 5.3 + ph * 1.7) * 0.12;
          vec3 p = vec3(aP.x + position.x + sw * 0.05 * k, aP.y + position.y * cos(sw * k), uZ + position.y * sin(sw * k) * -1.0);
          vS = 0.82 + 0.18 * cos(sw * 2.0 + ph);
          vC = position.y > -0.001 && abs(position.x) > 0.18 ? vec3(0.12) : aC;
          vec4 mvPosition = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vC; varying float vS;
        #include <fog_pars_fragment>
        void main() { gl_FragColor = vec4(vC * vS, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    }));
    this.mesh.name = 'wimpel'; this.mesh.frustumCulled = false; this.reduce = reduce; this.z = z;
  }
  update(dt) { if (!this.reduce) this.u.uT.value += dt; }
  faerben() { const cols = wimpelFarben(), c = this.aC.array; for (let i = 0; i < this.n; i++) { const k = cols[i % cols.length]; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } this.aC.needsUpdate = true; }
}

// ---------------- weiche Wolken (Staub) und Lichtring (Torwelle) ----------------
function weichTextur() {
  const N = 64, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = Math.min(1, Math.hypot(x, y));
    const k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(255 * Math.pow(1 - r, 1.8));
  }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
class Staub {
  constructor(n = 48) {
    this.n = n; this.next = 0; this.t = 0; this.alive = 0;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.o = new Float32Array(n * 4).fill(-999); this.v = new Float32Array(n * 4);
    this.ao = new THREE.InstancedBufferAttribute(this.o, 4).setUsage(THREE.DynamicDrawUsage); this.av = new THREE.InstancedBufferAttribute(this.v, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aO', this.ao); g.setAttribute('aV', this.av); g.instanceCount = n;
    this.u = Object.assign(fogU(), { uT: { value: 0 }, uMap: { value: weichTextur() }, uCol: { value: new THREE.Color(0.62, 0.6, 0.52) } });
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, fog: true, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aO; attribute vec4 aV; uniform float uT; varying vec2 vUv; varying float vA;
        #include <fog_pars_vertex>
        void main() { float age = uT - aO.w; vUv = uv;
          if (age < 0.0 || age > 1.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
          float e = 1.0 - exp(-3.0 * age);
          vec3 c = aO.xyz + vec3(aV.x, 0.35, aV.z) * e * 0.6;
          float s = aV.w * (0.35 + 1.1 * e);
          vA = (1.0 - smoothstep(0.25, 1.1, age)) * 0.55 * min(1.0, age * 12.0);
          vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += position.xy * s;
          gl_Position = projectionMatrix * mv;
          vec4 mvPosition = mv;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uCol; varying vec2 vUv; varying float vA;
        #include <fog_pars_fragment>
        void main() { float a = texture2D(uMap, vUv).a * vA; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    }));
    this.mesh.name = 'staub'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
    this.rnd = mulberry32(4711);
  }
  puff(x, z, dx, dz, k, count = 5) {
    const r = this.rnd, l = Math.hypot(dx, dz) || 1;
    for (let j = 0; j < count; j++) {
      const i = this.next; this.next = (this.next + 1) % this.n;
      this.o.set([x + (r() - 0.5) * 0.3, 0.12 + r() * 0.1, z + (r() - 0.5) * 0.3, this.t + r() * 0.05], i * 4);
      this.v.set([-dx / l * k * (0.4 + r()) + (r() - 0.5) * 0.8, 0, -dz / l * k * (0.4 + r()) + (r() - 0.5) * 0.8, (0.5 + 0.5 * r()) * (0.6 + 0.6 * k)], i * 4);
    }
    this.ao.needsUpdate = this.av.needsUpdate = true; this.alive = this.t + 1.2; this.mesh.visible = true;
  }
  update(dt) { if (!this.mesh.visible) return; this.t += dt; this.u.uT.value = this.t; if (this.t > this.alive) this.mesh.visible = false; }
}
class Torwelle {
  constructor() {
    const N = 128, d = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = Math.hypot(x, y), a = Math.max(0, 1 - Math.abs(r - 0.82) / 0.16);
      const k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(255 * a * a * (r < 1 ? 1 : 0));
    }
    const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color: teamFarbe(0).fahne, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    this.mesh.name = 'torwelle'; this.mesh.visible = false; this.mesh.renderOrder = 4; this.t = 9;
  }
  start(x, y, z, side, team) {
    this.mesh.position.set(x, Math.max(0.5, y), z); this.mesh.rotation.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    this.mesh.material.color.set(teamFarbe(team === 1 ? 1 : 0).fahne); this.t = 0; this.mesh.visible = true; // Wunsch 09.12.: Farbe der Mannschaft
  }
  update(dt) {
    if (!this.mesh.visible) return;
    this.t += dt; const k = this.t / 0.7;
    if (k >= 1) { this.mesh.visible = false; return; }
    this.mesh.scale.setScalar(0.6 + 5.5 * (1 - (1 - k) ** 3)); this.mesh.material.opacity = (1 - k) ** 1.5 * 1.2;
  }
}

// ---------------- Siegesfeuerwerk ----------------
// Wunsch 09.12. (Teamfarben): in der Farbe der Mannschaft des Menschen (Mannschaft 0) mit Gold und Weiß; neue Paarung → faerben()
const feuerFarben = () => [C(teamFarbe(0).leib), C(0xffd84a), C(0xffffff), C(teamFarbe(0).hell), C(0xffe680)];
class Feuerwerk {
  constructor(reduce = false) {
    const B = 7, S = 70, n = B * S;
    const dir = new Float32Array(n * 3), bi = new Float32Array(n), col = new Float32Array(n * 3), r = mulberry32(9090);
    const cols = feuerFarben();
    for (let b = 0; b < B; b++) for (let s = 0; s < S; s++) {
      const i = b * S + s, u = r() * 2 - 1, ph = r() * Math.PI * 2, q = Math.sqrt(1 - u * u), sp = 0.85 + 0.15 * r();
      dir.set([q * Math.cos(ph) * sp, u * sp, q * Math.sin(ph) * sp], i * 3); bi[i] = b;
      const k = cols[(b + (s % 3 === 0 ? 1 : 0)) % cols.length]; col.set([k.r, k.g, k.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('dir', new THREE.BufferAttribute(dir, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(bi, 1)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3));
    this.aC = g.attributes.aC; this.BS = [B, S];
    const ctr = []; for (let b = 0; b < B; b++) ctr.push(new THREE.Vector4((b % 2 ? 1 : -1) * (2 + (b * 3.7) % 8), 9 + (b * 1.9) % 4, -2 + ((b * 5.3) % 6) - 3, 0.55 * b));
    this.u = { uT: { value: 99 }, uPx: { value: 1 }, uC: { value: ctr }, uBlink: { value: reduce ? 0 : 1 } };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 dir; attribute float aB; attribute vec3 aC; uniform float uT, uPx, uBlink; uniform vec4 uC[${B}]; varying vec3 vC; varying float vA;
        void main() { vec4 c = uC[int(aB + 0.5)]; float t = uT - c.w; vC = aC;
          if (t < 0.0 || t > 2.2) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; gl_PointSize = 0.0; return; }
          float e = 1.0 - exp(-2.6 * t);
          vec3 p = c.xyz + dir * 5.0 * e; p.y -= 1.4 * t * t;
          vA = (1.0 - smoothstep(1.0, 2.2, t)) * (1.0 - uBlink * 0.35 * step(0.5, fract(t * 9.0 + aB)));
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = uPx * 230.0 * (1.0 - 0.5 * smoothstep(0.0, 2.2, t)) / -mv.z; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); if (r > 0.5) discard;
        gl_FragColor = vec4(vC * (1.3 - r * 1.6), vA * (1.0 - r * 2.0)); }`,
    }));
    this.mesh.name = 'feuerwerk'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.B = B;
  }
  // Raketen vor der Kamera verteilen (14 m voraus, seitlich ±6 m, 3–7 m über dem Blickpunkt)
  faerben() {
    const cols = feuerFarben(), [B, S] = this.BS, c = this.aC.array;
    for (let b = 0; b < B; b++) for (let s = 0; s < S; s++) { const k = cols[(b + (s % 3 === 0 ? 1 : 0)) % cols.length], i = (b * S + s) * 3; c[i] = k.r; c[i + 1] = k.g; c[i + 2] = k.b; }
    this.aC.needsUpdate = true;
  }
  start(cam) {
    const d = new THREE.Vector3(); cam.getWorldDirection(d); d.y = 0; d.normalize();
    const sx = -d.z, sz = d.x, bx = cam.position.x + d.x * 14, bz = cam.position.z + d.z * 14;
    this.u.uC.value.forEach((c, b) => { const q = ((b * 0.618) % 1) * 2 - 1; c.set(bx + sx * q * 6, 3 + ((b * 1.7) % 4), bz + sz * q * 6, 0.55 * b); });
    this.u.uT.value = 0; this.mesh.visible = true;
  }
  get fertig() { return this.u.uT.value > 0.55 * this.B + 2.4; }
  update(dt, px) { if (!this.mesh.visible) return; this.u.uT.value += dt; this.u.uPx.value = px; if (this.fertig) this.mesh.visible = false; }
}

// Bündel der neuen Effekte (von deko.js erzeugt und getaktet)
export class Schoen {
  constructor(scene, F, { cage, quality, reduceMotion = false }) {
    this.F = F; this.reduce = reduceMotion; this.cage = cage; this.lite = quality.level < 1;
    if (F.blaetter) { this.blaetter = new Blaetter(quality.level >= 2 ? 90 : 70, reduceMotion); scene.add(this.blaetter.mesh); }
    if (F.wimpel) { this.wimpel = [-1, 1].map((s) => new Wimpel(cage.hx, s * (cage.hz + 0.02), cage.top, reduceMotion)); for (const w of this.wimpel) scene.add(w.mesh); }
    if (F.staub) { this.staub = new Staub(); scene.add(this.staub.mesh); }
    if (F.torwelle) { this.welle = new Torwelle(); scene.add(this.welle.mesh); }
    if (F.sieg) { this.feuer = new Feuerwerk(reduceMotion); scene.add(this.feuer.mesh); }
    this.setLite(this.lite);
    // Wunsch 09.12.: neue Teamfarben (neues Spiel) → Wimpel und Feuerwerk umfärben
    beiFarbwechsel(() => { if (this.wimpel) for (const w of this.wimpel) w.faerben(); if (this.feuer) this.feuer.faerben(); });
  }
  setLite(on) { this.lite = on; if (this.blaetter) this.blaetter.mesh.visible = !on; }
  onEvent(e, game) {
    const amt = this.lite ? 0.5 : 1;
    if (this.staub && !this.paused) {
      if (e.type === 'kick' && e.speed > 15) this.staub.puff(e.x, e.z, e.dx, e.dz, Math.min(1, e.speed / 30), Math.round(5 * amt) || 1);
      else if (e.type === 'ground' && e.speed > 6 && !this.lite) this.staub.puff(e.x, e.z, 0, 0, 0.5, 3);
    }
    if (this.welle && e.type === 'goal' && !e.challenge && game) { const b = game.ball.p; this.welle.start(b.x, b.y, b.z, e.side, e.team); }
  }
  // Grätsche/Hechtsprung (aus deko.watchPlayers)
  rutsch(x, z, dx, dz) { if (this.staub && !this.lite) this.staub.puff(x, z, -dx, -dz, 0.6, 4); }
  update(dt, ctx) {
    if (this.blaetter && this.blaetter.mesh.visible) this.blaetter.update(dt);
    if (this.wimpel) {
      for (const w of this.wimpel) {
        w.update(dt);
        // die Kette auf der Kameraseite läge vor dem Spielfeld (quer, Wiederholung, Menü) → aus; hoch im Spiel stehen beide am Bildrand
        w.mesh.visible = !(ctx.cam && !(ctx.inGame && ctx.hoch) && Math.sign(ctx.cam.position.z) === Math.sign(w.z) && Math.abs(ctx.cam.position.z) > this.cage.hz - 1);
      }
    }
    if (!this.paused) { if (this.staub) this.staub.update(dt); if (this.welle) this.welle.update(dt); }
    // Sieg: solange die Ergebnis-Ansicht steht (Knopf „Neues Spiel“, keine Wiederholung), Feuerwerk in Runden
    if (this.feuer) { if (ctx.sieg && ctx.cam && (!this.feuer.mesh.visible || this.feuer.fertig)) this.feuer.start(ctx.cam); this.feuer.update(dt, ctx.px || 1); }
  }
  replay(on) { this.paused = on; if (on) { if (this.staub) this.staub.mesh.visible = false; if (this.welle) this.welle.mesh.visible = false; } }
}
