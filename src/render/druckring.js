// Sichtbare bunte Druckwelle (Peter 25.12.2026: „mit sichtbarer bunter Druckwelle“): Regenbogenring über den Rasen und eine durchsichtige Kuppel.
// Der Ring läuft mit wellenTempo und erreicht jede Figur genau, wenn sie abhebt. Alles folgt aus dem Alter des Einschlags (Zeitlupe stimmt).
import * as THREE from 'three';
import { comicVon, wellenTempo } from '../sim/druckwelle.js';
const FARBE = 'vec3 regen(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }\n';
const mat = (vs, fs, side) => new THREE.ShaderMaterial({ uniforms: { uR: { value: 0 }, uB: { value: 1 }, uAl: { value: 0 }, uC: { value: 0 } }, vertexShader: vs, fragmentShader: FARBE + fs, side,
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); // vormultipliziert: deckt etwas, leuchtet etwas (auch am hellen Tag sichtbar)
export class DruckRing {
  constructor(scene) {
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat(
      'uniform float uR; varying vec2 vL; void main() { vL = position.xz * uR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      `uniform float uR, uB, uAl, uC; varying vec2 vL;
      void main() {
        float w = atan(vL.y, vL.x), r = length(vL) + 0.10 * sin(w * 9.0) + 0.06 * sin(w * 23.0), u = (uR - 0.2 - r) / uB; // 0 vorne, 1 hinten
        if (u < 0.0 || u > 1.0) discard;
        float vorn = 1.0 - smoothstep(0.02, 0.09, u), a = uAl * smoothstep(0.0, 0.04, u) * (1.0 - smoothstep(0.7, 1.0, u));
        vec3 c = mix(regen(0.8 * clamp((u - 0.12) / 0.75, 0.0, 1.0)), vec3(1.0), 0.6 * vorn);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.75);
      }`, THREE.DoubleSide));
    this.kuppel = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat(
      'varying vec3 vN, vV; varying float vY; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); vY = position.y; gl_Position = projectionMatrix * m; }',
      `uniform float uR, uB, uAl, uC; varying vec3 vN, vV; varying float vY;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5), a = uAl * f; if (a < 0.004) discard;
        gl_FragColor = vec4(mix(regen(0.8 * vY + 0.4 * f), vec3(1.0), 0.08), 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.6);
      }`, THREE.DoubleSide));
    this.ring.name = 'druckring'; this.kuppel.name = 'druckkuppel'; this.ring.renderOrder = 3; this.kuppel.renderOrder = 5;
    for (const m of [this.ring, this.kuppel]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  }
  zeig(E, alter, sanft, an) { // an = P.torComic
    const c = E && alter >= 0 ? comicVon(E.druck, an) : 0, R = c ? 0.3 + wellenTempo(E.druck, an) * alter : 0, weit = 15 + 13 * c, u = R / weit;
    this.ring.visible = c > 0 && u < 1; this.kuppel.visible = c > 0 && u < 0.6; if (!this.ring.visible) return;
    const s = sanft ? 0.5 : 1;
    this.ring.position.set(E.x, 0.035, E.z); this.ring.scale.set(R, 1, R);
    const r = this.ring.material.uniforms; r.uR.value = R; r.uB.value = Math.min(R, 1.6 + 2.8 * c); r.uC.value = c; r.uAl.value = s * (0.7 + 0.3 * c) * (1 - u ** 3);
    const K = R * 0.85; this.kuppel.position.set(E.x, 0, E.z); this.kuppel.scale.set(K, K * 0.8, K);
    this.kuppel.material.uniforms.uAl.value = s * (0.65 + 0.35 * c) * Math.max(0, 1 - (u / 0.6) ** 2);
  }
}
