// Flammen auf dem Spielfeld gegen Ende (Peter 26.12.2026: „Und gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“).
// Orte und Höhen kommen aus src/sim/bodenschaden.js (flammen), das Flackern allein aus der Spielzeit – Pause und Zeitlupe stimmen also.
// Eine Zeichnung für alle Flammen (Instanzen, zur Kamera gedreht). Bei Ball und eigener Figur ducken sie sich, damit beide immer zu sehen sind.
import * as THREE from 'three';
import { FLAMMEN } from '../sim/bodenschaden.js';
export class FeldFeuer {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
    g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(FLAMMEN * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', this.a); g.instanceCount = 0; this.geo = g;
    this.u = { uT: { value: 0 }, uB: { value: new THREE.Vector4(99, 99, 99, 99) }, uSt: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aF; uniform float uT; uniform vec4 uB; varying vec2 vU; varying float vS;
        void main() {
          vU = position.xy; vS = aF.w; float nah = smoothstep(1.0, 3.4, distance(aF.xy, uB.xy)) * smoothstep(0.6, 2.0, distance(aF.xy, uB.zw)), h = aF.z * (0.12 + 0.88 * nah);
          h *= 0.88 + 0.12 * sin(uT * 5.3 + aF.w * 3.0); vec3 re = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
          vec3 w = vec3(aF.x, 0.01, aF.y) + re * position.x * (0.16 + 0.46 * h) + vec3(0.0, position.y * h * 1.55, 0.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `uniform float uT, uSt; varying vec2 vU; varying float vS;
        float kH(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float kR(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1, 0)), f.x), mix(kH(i + vec2(0, 1)), kH(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          float y = vU.y, n = kR(vec2(vU.x * 1.5 + vS * 7.0, y * 2.0 - uT * 2.3)), m = kR(vec2(vU.x * 3.6 - vS * 5.0, y * 4.2 - uT * 3.9));
          float x = vU.x + (n - 0.5) * 1.3 * y, br = 0.62 * smoothstep(-0.12, 0.16, y) * pow(max(0.0, 1.0 - y), 0.7);
          float f = smoothstep(0.0, 0.42, br - abs(x) + (m - 0.55) * 0.55 * smoothstep(0.05, 0.6, y)) * (1.0 - smoothstep(0.72, 1.0, y)); if (f < 0.01) discard;
          float T = f * (1.15 - 0.8 * y); vec3 c = mix(vec3(0.70, 0.04, 0.004), vec3(1.4, 0.24, 0.015), smoothstep(0.12, 0.62, T)); c = mix(c, vec3(1.8, 0.95, 0.24), smoothstep(0.78, 1.15, T));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          float a = f * uSt; gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.6);
        }` }));
    this.mesh.name = 'feldfeuer'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2.5; scene.add(this.mesh);
  }
  // Shader vorab übersetzen, damit es im Spiel nicht hakt
  vorwaermen(renderer, kamera, scene) { try { if (renderer.compileAsync) renderer.compileAsync(this.mesh, kamera, scene).catch(() => {}); } catch { /* dann eben beim ersten Bild */ } }
  // F = flammen(…), t = Spielzeit, ball = Ort des Balls, ruhig = „Blitze/Bewegung reduzieren“: Flammen züngeln viel langsamer
  zeig(F, t, ball, ruhig, ich = null) {
    this.mesh.visible = F.length > 0; this.geo.instanceCount = F.length; if (!F.length) return;
    const a = this.a.array; F.forEach((f, i) => { a[4 * i] = f.x; a[4 * i + 1] = f.z; a[4 * i + 2] = f.h; a[4 * i + 3] = f.saat; }); this.a.needsUpdate = true;
    this.u.uT.value = t * (ruhig ? 0.2 : 1); if (ball) this.u.uB.value.set(ball.x, ball.z, ich ? ich.x : 99, ich ? ich.z : 99);
  }
}
