// Rauchfähnchen über angesengten Spielern (Peter 31.12.2026: „Spieler ansengen“, src/sim/russ.js). Ein Draw-Call; jedes Wölkchen folgt
// allein aus der Zeit seit dem Treffer, darum stimmt es auch in Zeitlupe und Wiederholung.
import * as THREE from 'three';
import { QUALM_T } from '../sim/russ.js';
const JE = 9, LEBEN = 1.7;
export class Qualm {
  constructor(scene, max = 8) {
    const b = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position);
    this.o = new THREE.InstancedBufferAttribute(new Float32Array(max * JE * 4), 4).setUsage(THREE.DynamicDrawUsage); this.k = new THREE.InstancedBufferAttribute(new Float32Array(max * JE * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aO', this.o); g.setAttribute('aK', this.k); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aO; attribute vec2 aK; varying vec2 vP; varying vec2 vK; void main() { vP = position.xy * 2.0; vK = aK; vec4 m = viewMatrix * vec4(aO.xyz, 1.0); m.xy += position.xy * aO.w; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec2 vP; varying vec2 vK; void main() { float w = atan(vP.y, vP.x), r = length(vP) + 0.07 * sin(w * 5.0 + vK.y * 3.0) + 0.04 * sin(w * 9.0 - vK.y); float a = min(vK.x, 0.92) * (1.0 - smoothstep(0.62, 0.9, r)); if (a < 0.02) discard; // Comic-Wölkchen: klare Form, oben heller
        gl_FragColor = vec4(mix(vec3(0.1, 0.092, 0.085), vec3(0.36, 0.34, 0.32), smoothstep(-0.7, 0.8, vP.y + 0.3 * vP.x)), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.netz = new THREE.Mesh(g, this.mat); this.netz.name = 'qualm'; this.netz.frustumCulled = false; this.netz.renderOrder = 6; this.netz.visible = false; scene.add(this.netz); this.n = 0; this.max = max * JE; this.ort = new THREE.Vector3(); // Kopf der Figur, auch liegend
  }
  beginn() { this.n = 0; }
  // p = Ort der Figur, h = Höhe, vx/vz = Tempo (Fahne weht nach hinten), alter = s seit dem Treffer
  von(p, h, vx, vz, alter, stark, id) {
    if (alter < 0 || alter > QUALM_T) return; const aus = Math.sqrt(1 - alter / QUALM_T);
    for (let j = 0; j < JE && this.n < this.max; j++) {
      const ph = (j + 0.37 * id) / JE * LEBEN, a = (alter + ph) % LEBEN; if (a > alter) continue; const u = a / LEBEN, w = j * 2.4 + id * 1.7 + Math.floor((alter + ph) / LEBEN), i = this.n++;
      this.o.setXYZW(i, p.x - vx * a * 0.2 + Math.cos(w) * 0.09, p.y + h - 0.15 + 0.8 * a, p.z - vz * a * 0.2 + Math.sin(w) * 0.09, 0.15 + 0.34 * u); this.k.setXY(i, 1.7 * stark * aus * Math.min(1, u * 6) * (1 - u), w);
    }
  }
  ende() { this.netz.visible = this.n > 0; this.netz.geometry.instanceCount = this.n; if (this.n) { this.o.needsUpdate = true; this.k.needsUpdate = true; } }
}
