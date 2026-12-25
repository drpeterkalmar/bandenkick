// Brandfleck, aufgerissener Rasen und Krater vor den Toren (Peter 25.12.2026, Stand aus src/sim/bodenschaden.js). Je Einschlag zwei Flächen auf
// dem Rasen: unten alle Brandflecken, darüber alle Krater (sonst deckt der Ruß eines neuen Tors die alten Krater zu); die Tiefe entsteht im Shader (Blickstrahl bis zum Kraterboden), Licht und Schatten kommen vom normalen Material.
import * as THREE from 'three';
const KOPF = `
uniform vec4 uK;   // Radius Brandfleck, Radius Krater, Tiefe, Grad
uniform vec2 uKz;  // Zufall je Tor, Glut 0…1
uniform float uS;   // 0 = Brandfleck, 1 = Krater
varying vec3 vKw; varying vec2 vKl;
vec3 kN = vec3(0.0, 1.0, 0.0); float kGlut = 0.0;
float kH(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float kR(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1, 0)), f.x), mix(kH(i + vec2(0, 1)), kH(i + vec2(1, 1)), f.x), f.y); }
float kRand(vec2 p) { float w = atan(p.y, p.x); return 1.0 + 0.11 * sin(w * 3.0 + uKz.x) + 0.07 * sin(w * 7.0 + uKz.x * 2.3) + 0.04 * sin(w * 13.0 + uKz.x * 5.1); }
float kHoehe(vec2 p) { float r = length(p) / (uK.y * kRand(p)); return -uK.z * (1.0 - smoothstep(0.12, 1.0, r)) + 0.34 * uK.z * exp(-pow((r - 1.1) / 0.17, 2.0)); }
`;
const FARBE = `
{
  vec2 p = vKl; float rd = kRand(p), r = length(p) / (uK.y * rd), rs = length(p) / (uK.x * (0.5 + 0.5 * rd));
  vec3 V = normalize(vKw - cameraPosition); vec2 q = p; float tiefe = 0.0;
  if (uS > 0.5 && r > 1.6) discard;
  if (uS > 0.5 && uK.z > 0.02 && r < 1.0) { // Blickstrahl in die Mulde
    float st = min(uK.z / max(0.12, -V.y), 2.0 * uK.y) / 12.0, vorher = 0.0, d = 0.0;
    for (int i = 0; i < 12; i++) {
      d += st; vec2 a = p + V.xz * d; float diff = V.y * d - min(0.0, kHoehe(a));
      if (diff < 0.0) { d -= st * (-diff) / max(1e-4, vorher - diff); break; }
      vorher = diff;
    }
    q = p + V.xz * d; tiefe = clamp(-min(0.0, kHoehe(q)) / max(uK.z, 0.02), 0.0, 1.0);
  }
  float n1 = kR(q * 3.1 + uKz.x), n2 = kR(q * 9.0 - uKz.x), n3 = kR(q * 27.0), e = 0.03;
  float lum = (n2 - 0.5) * 0.05 + (n3 - 0.5) * 0.02, lx = (kR((q + vec2(e, 0)) * 9.0 - uKz.x) - n2) * 0.05, lz = (kR((q + vec2(0, e)) * 9.0 - uKz.x) - n2) * 0.05;
  float h0 = kHoehe(q);
  kN = normalize(vec3(-(kHoehe(q + vec2(e, 0)) - h0 + lx) / e, 1.0, -(kHoehe(q + vec2(0, e)) - h0 + lz) / e));
  vec3 erde = mix(vec3(0.17, 0.095, 0.045), vec3(0.30, 0.19, 0.10), n1 * 0.6 + n3 * 0.4);
  erde = mix(erde, vec3(0.42, 0.38, 0.33), step(0.83, n2) * 0.55);            // Steine
  erde *= mix(1.12, 0.26, tiefe) * (0.8 + 0.4 * n3 + lum);
  float offen = smoothstep(0.10, 0.45, uK.w);                                  // wie viel Rasen fehlt
  float loch = max(1.0 - smoothstep(0.86, 1.02, r), 0.0) * smoothstep(0.62 - 0.75 * offen, 0.78 - 0.75 * offen, n1 * 0.6 + n2 * 0.4 + 0.25 * (1.0 - r));
  float wurf = smoothstep(0.60, 0.72, n2 * 0.65 + n3 * 0.35 + 0.22 * offen - 0.34 * max(0.0, r - 1.0)) * (1.0 - smoothstep(1.0, 1.55, r)) * offen; // Auswurf rundum
  float strahl = 0.5 + 0.5 * sin(atan(p.y, p.x) * 17.0 + 4.0 * n1), brand = (1.0 - smoothstep(0.25, 1.0, rs + 0.28 * (n1 - 0.5) + 0.16 * (strahl - 0.5))) * (0.8 + 0.15 * uK.w);
  float er = max(loch, wurf); vec3 russ = vec3(0.018, 0.016, 0.014);
  diffuseColor.rgb = mix(russ, mix(erde, russ, max(0.25 * (1.0 - tiefe) * n1, 0.6 * smoothstep(0.35, 0.0, r))), er);
  kGlut = uS * uKz.y * smoothstep(0.58, 0.8, n2 * 0.6 + n3 * 0.4 + 0.15 * (1.0 - r)) * (1.0 - smoothstep(0.7, 1.15, r));
  if (uS < 0.5) diffuseColor = vec4(russ, brand); else diffuseColor.a = max(er, min(1.0, kGlut));
  if (diffuseColor.a < 0.01) discard;
}`;
function material(u, kopf = KOPF, farbe = FARBE, key = 'krater2') {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKw; varying vec2 vKl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vKw = (modelMatrix * vec4(position, 1.0)).xyz; vKl = vKw.xz - modelMatrix[3].xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + kopf)
      .replace('#include <map_fragment>', farbe)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(kN, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(2.6, 0.62, 0.08) * kGlut;');
  };
  m.customProgramCacheKey = () => key;
  return m;
}
export class Krater {
  constructor(scene) { this.scene = scene; this.geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.m = { 1: [], [-1]: [] }; }
  neu(i) {
    const uK = { value: new THREE.Vector4(1, 1, 0, 0) }, uKz = { value: new THREE.Vector2() };
    const m = [0, 1].map((s) => { const x = new THREE.Mesh(this.geo, material({ uK, uKz, uS: { value: s } })); x.name = 'krater'; x.position.y = 0.004; x.receiveShadow = true;
      x.renderOrder = s ? 0.91 + 0.002 * i : 0.9; this.scene.add(x); return x; }); // über den Linien (0.8), unter den Schatten der Figuren (1)
    return { m, uK, uKz };
  }
  zeig(seite, L) { // L = Einschläge aus schaeden (ältester zuerst)
    const T = this.m[seite]; while (T.length < L.length) T.push(this.neu(T.length));
    for (let i = 0; i < T.length; i++) {
      const S = L[i], { m, uK, uKz } = T[i]; m[0].visible = m[1].visible = !!S; if (!S) continue;
      for (let s = 0; s < 2; s++) { const g = s ? S.rk * 1.95 : S.r * 1.3; m[s].position.x = S.x; m[s].position.z = S.z; m[s].scale.set(g, 1, g); }
      uK.value.set(S.r, S.rk, S.tief, S.grad); uKz.value.set(S.saat ?? (seite > 0 ? 1.7 : 4.9), Math.exp(-S.alter / 1.6) * Math.min(1, 0.3 + S.grad));
    }
  }
}
// Großflächiger Schaden: eine Fläche über dem ganzen Feld, alle Einschläge zusammen (Rauschen am Ort fest → alte Risse bleiben liegen)
const FELD_KOPF = KOPF + 'uniform vec4 uE[16]; uniform int uN;\n';
const FELD = `
{
  vec2 p = vKw.xz; float g1 = kR(p * 0.9), n1 = kR(p * 2.3 + 7.0), n2 = kR(p * 6.5), n3 = kR(p * 21.0), dicht = 0.0;
  for (int i = 0; i < 16; i++) { if (i >= uN) break; float d = length(p - uE[i].xy) / (uE[i].z * (0.75 + 0.5 * g1)); dicht = max(dicht, uE[i].w * (1.0 - smoothstep(0.1, 1.0, d))); }
  if (dicht < 0.01) discard;
  float n = 0.45 * n1 + 0.35 * n2 + 0.2 * n3, th = mix(0.84, 0.44, pow(dicht, 1.25));
  float offen = smoothstep(th, th + 0.09, n), rand = smoothstep(th - 0.07, th, n);                         // Fetzen ohne Rasen, dunkler Rand
  float riss = (1.0 - smoothstep(0.0, 0.030 * dicht + 0.004, abs(kR(p * 1.15 + 3.0) - 0.5) * 0.8)) * smoothstep(0.12, 0.4, dicht) * step(0.35, n2);
  vec3 erde = mix(vec3(0.12, 0.07, 0.035), vec3(0.25, 0.155, 0.08), 0.5 * n2 + 0.5 * n3); vec3 russ = vec3(0.02, 0.017, 0.014);
  float e = 0.05; kN = normalize(vec3((n2 - kR((p + vec2(e, 0)) * 6.5)) * 1.6, 1.0, (n2 - kR((p + vec2(0, e)) * 6.5)) * 1.6));
  float ruhig = dicht * 0.42 * (0.55 + 0.9 * g1), al = max(max(offen, rand * 0.7), max(riss * 0.9, ruhig));
  diffuseColor = vec4(mix(russ, erde, offen * (1.0 - 0.7 * riss)), al);
  if (al < 0.01) discard;
}`;
export class FeldSchaden {
  constructor(scene, cage) {
    const u = this.u = { uE: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uN: { value: 0 }, uK: { value: new THREE.Vector4(1, 1, 0, 0) }, uKz: { value: new THREE.Vector2() }, uS: { value: 0 } };
    const m = this.m = new THREE.Mesh(new THREE.PlaneGeometry(2 * cage.hx, 2 * cage.hz).rotateX(-Math.PI / 2), material(u, FELD_KOPF, FELD, 'feld1'));
    m.name = 'feldschaden'; m.position.y = 0.0035; m.receiveShadow = true; m.renderOrder = 0.79; scene.add(m); // unter den Linien (0.8), Brandflecken und Kratern: das Feld bleibt lesbar
  }
  zeig(L) { this.m.visible = L.length > 0; this.u.uN.value = L.length; L.forEach((e, i) => this.u.uE.value[i].set(e.x, e.z, e.r, e.k)); }
}
