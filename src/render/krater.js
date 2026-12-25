// Brandfleck, aufgerissener Rasen und Krater vor den Toren (Peter 25.12.2026, Stand aus src/sim/bodenschaden.js). Eine Fläche je Tor auf dem
// Rasen; die Tiefe entsteht im Shader (Blickstrahl bis zum Kraterboden), Licht und Schatten kommen vom normalen Material.
import * as THREE from 'three';
const KOPF = `
uniform vec4 uK;   // Radius Brandfleck, Radius Krater, Tiefe, Grad
uniform vec2 uKz;  // Zufall je Tor, Glut 0…1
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
  if (uK.z > 0.02 && r < 1.0) { // Blickstrahl in die Mulde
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
  diffuseColor.a = max(er, brand);
  if (diffuseColor.a < 0.01) discard;
  kGlut = uKz.y * smoothstep(0.58, 0.8, n2 * 0.6 + n3 * 0.4 + 0.15 * (1.0 - r)) * (1.0 - smoothstep(0.7, 1.15, r));
}`;
function material() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const u = m.userData.u = { uK: { value: new THREE.Vector4(1, 1, 0, 0) }, uKz: { value: new THREE.Vector2() } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKw; varying vec2 vKl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vKw = (modelMatrix * vec4(position, 1.0)).xyz; vKl = vKw.xz - modelMatrix[3].xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF)
      .replace('#include <map_fragment>', FARBE)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(kN, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(2.6, 0.62, 0.08) * kGlut;');
  };
  m.customProgramCacheKey = () => 'krater1';
  return m;
}
export class Krater {
  constructor(scene) {
    const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.m = {};
    for (const s of [1, -1]) {
      const m = this.m[s] = new THREE.Mesh(geo, material()); m.name = 'krater'; m.position.y = 0.004; m.receiveShadow = true; m.visible = false;
      m.renderOrder = 0.9; scene.add(m); // über den Linien (0.8), unter den Schatten der Figuren (1)
    }
  }
  zeig(seite, S) { // S aus schadenBei oder null
    const m = this.m[seite]; m.visible = !!S; if (!S) return;
    m.position.x = S.x; m.position.z = S.z; m.scale.set(S.r * 1.3, 1, S.r * 1.3);
    const u = m.material.userData.u; u.uK.value.set(S.r, S.rk, S.tief, S.grad); u.uKz.value.set(seite > 0 ? 1.7 : 4.9, Math.exp(-S.alter / 1.6) * Math.min(1, 0.3 + S.grad));
  }
}
