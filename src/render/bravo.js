// Riesenexplosion der letzten Sekunden (Peter 26.12.2026: „Mach die explosionen in den letzten 15s no[c]h größer und greller ähnlich castle bravo“):
// ein einziger weißer Lichtblitz, ein Feuerball mit brodelnder Oberfläche, daraus eine große, von unten glühende Pilzwolke mit einem dünnen
// Kondensring und Lichtschein auf dem Rasen (Funken, Trümmer und Bodenstaub kommen weiter aus torknall.js). Alles folgt allein aus dem Alter des Einschlags – Zeitlupe und Wiederholung zeigen dasselbe Bild.
import * as THREE from 'three';
import { bravoVon } from '../sim/druckwelle.js';
const MISCH = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }; // vormultipliziert
const RAUSCH = `float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float r3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }\n`;
const weich = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const BRAVO_R = 5; // m Radius des Feuerballs
export class Bravo {
  constructor(scene) {
    const mat = (o) => new THREE.ShaderMaterial({ ...MISCH, ...o });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 32), mat({
      uniforms: { uA: { value: 0 }, uAl: { value: 0 }, uR: { value: 1 } },
      vertexShader: RAUSCH + `uniform float uA; varying vec3 vN, vV, vO; varying float vH;
        void main() { float b = r3(position * 2.6 + vec3(0.0, -uA * 1.3, 0.0)); vO = position; vec3 p = position * (0.9 + 0.22 * b);
          vec4 w = modelMatrix * vec4(p, 1.0); vH = w.y; vec4 m = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
      fragmentShader: RAUSCH + `uniform float uA, uAl; varying vec3 vN, vV, vO; varying float vH;
        void main() {
          vec3 q = vO * 3.1 + vec3(0.0, -uA * 1.5, 0.0); float n = 0.55 * r3(q) + 0.3 * r3(q * 2.3 + 5.0) + 0.15 * r3(q * 4.9 + 9.0), mu = max(0.0, dot(normalize(vN), normalize(vV)));
          float T = 1.55 * exp(-uA * 0.75) * (0.35 + 0.75 * mu) + 0.9 * (n - 0.5) * smoothstep(0.05, 0.7, uA) + 0.3; // Hitze: innen und früh weiß, Rand und spät rot
          vec3 c = mix(vec3(0.10, 0.045, 0.03), vec3(0.85, 0.10, 0.01), smoothstep(0.08, 0.38, T)); c = mix(c, vec3(1.0, 0.42, 0.03), smoothstep(0.34, 0.62, T));
          c = mix(c, vec3(1.0, 0.83, 0.34), smoothstep(0.6, 0.92, T)); c = mix(c, vec3(1.0, 0.985, 0.93), smoothstep(0.9, 1.25, T));
          float auf = smoothstep(0.3, 1.0, uA), a = uAl * smoothstep(0.0, 0.32, mu + 0.12 * (n - 0.5)) * smoothstep(-0.05, 0.5, vH) * smoothstep(auf - 0.22, auf + 0.05, n * 1.15 + 0.25 * mu); if (a < 0.004) discard; // zerreißt in Flammenfetzen
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a);
        }` }));
    // Pilzwolke: Umriss als Drehkörper (Radius, Höhe in m), im Shader quellend verformt; die Kappe rollt sich ein, Ritzen und Unterseite glühen
    const U = [[2.3, 0], [1.5, 0.35], [1.05, 1.0], [0.85, 2.0], [0.78, 3.4], [0.85, 4.5], [1.05, 5.1], [1.7, 5.3], [2.8, 5.0], [3.7, 5.15], [4.25, 5.8], [4.2, 6.6], [3.7, 7.35], [2.8, 7.95], [1.5, 8.3], [0.02, 8.4]];
    const kurve = new THREE.SplineCurve(U.map(([x, y]) => new THREE.Vector2(x, y)));
    this.pilz = new THREE.Mesh(new THREE.LatheGeometry(kurve.getSpacedPoints(90), 110), mat({ side: THREE.DoubleSide, depthWrite: true,
      uniforms: { uA: { value: 0 }, uAl: { value: 0 }, uW: { value: 0 }, uL: { value: 1 } },
      vertexShader: RAUSCH + `uniform float uA, uW; varying vec3 vN, vP, vG; varying float vB, vK;
        float beule(vec3 p) { float k = smoothstep(4.6, 5.4, p.y), dr = uA * 1.1; vec3 q = p; q.y += mix(-dr * 1.6, dr * 0.5, k); float a = 1.0 - abs(2.0 * r3(q * 0.95) - 1.0), b = 1.0 - abs(2.0 * r3(q * 2.1 + 4.0) - 1.0), c = r3(q * 4.6 + 9.0); return 0.6 * a * a + 0.3 * b * b + 0.1 * c; }
        void main() {
          vec3 p = position; float k = smoothstep(4.7, 5.4, p.y); vK = k; p.xz *= mix(1.0, 0.5 + 0.5 * uW, k); p.y = mix(p.y, 4.4 + (p.y - 4.4) * (0.75 + 0.25 * uW), k);
          vec3 n = normalize(normal); float am = mix(0.4, 1.1, k), e = 0.09, h = beule(p); vB = h;
          vec3 g = vec3(beule(p + vec3(e, 0.0, 0.0)) - h, beule(p + vec3(0.0, e, 0.0)) - h, beule(p + vec3(0.0, 0.0, e)) - h) / e;
          vN = normalize(mat3(modelMatrix) * normalize(n - am * (g - dot(g, n) * n))); p += n * am * (h - 0.35); vec4 wp = modelMatrix * vec4(p, 1.0); vP = wp.xyz; vG = mat3(modelMatrix) * n;
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uA, uAl, uL; varying vec3 vN, vP, vG; varying float vB, vK;
        void main() {
          vec3 n = normalize(vN); float li = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.8, 0.4))), tal = smoothstep(0.62, 0.22, vB), unten = smoothstep(0.25, -0.7, n.y) * vK + (1.0 - vK) * 0.55;
          vec3 c = mix(vec3(0.24, 0.15, 0.115), vec3(0.86, 0.76, 0.66), smoothstep(0.15, 0.95, li)) * mix(1.0, 0.72, tal) * uL;
          float heiss = exp(-uA / 1.7) * (0.22 + 0.95 * tal + 0.95 * unten) + 1.6 * exp(-uA / 0.28); // erst ganz glühend, dann nur noch Ritzen, Stiel und Unterseite
          vec3 f = mix(vec3(0.75, 0.09, 0.01), vec3(1.0, 0.45, 0.05), smoothstep(0.25, 0.7, heiss)); f = mix(f, vec3(1.0, 0.86, 0.45), smoothstep(0.75, 1.5, heiss));
          c = mix(c, f, smoothstep(0.12, 0.75, heiss)); float rand = abs(dot(normalize(vG), normalize(cameraPosition - vP))), a = uAl * smoothstep(0.02, 0.38, rand); if (a < 0.01) discard; // weicher Saum
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a);
        }` }));
    const ringMat = () => mat({ side: THREE.FrontSide, uniforms: { uAl: { value: 0 } },
      vertexShader: 'varying vec3 vN, vV, vL; void main() { vL = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform float uAl; varying vec3 vN, vV, vL;
        void main() { float f = max(0.0, dot(normalize(vN), normalize(vV))), l = 0.55 + 0.45 * sin(atan(vL.z, vL.x) * 5.0 + 1.3) * sin(atan(vL.z, vL.x) * 3.0), a = uAl * f * f * l; if (a < 0.004) discard; gl_FragColor = vec4(vec3(1.0, 0.97, 0.93) * a, a); }` });
    this.ringe = [0, 1].map(() => new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 10, 96).rotateX(Math.PI / 2), ringMat()));
    this.schein = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat({ uniforms: { uAl: { value: 0 }, uC: { value: new THREE.Color() } },
      vertexShader: 'varying vec2 vL; void main() { vL = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uAl; uniform vec3 uC; varying vec2 vL; void main() { float r = length(vL), a = uAl * pow(max(0.0, 1.0 - r), 1.6); gl_FragColor = vec4(uC * a, a * 0.25); }' }));
    this.blitz = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ depthTest: false, uniforms: { uW: { value: 0 }, uG: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform float uW, uG; varying vec2 vP; void main() { float g = uG * (1.0 - 0.35 * dot(vP, vP) * 0.5), a = max(uW, 0.0); gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.22) * g, vec3(1.0), a), max(a, g * 0.35)); }' }));
    this.alle = [this.schein, this.pilz, this.ball, ...this.ringe, this.blitz];
    this.gruppe = new THREE.Group(); this.gruppe.name = 'bravo'; scene.add(this.gruppe);
    this.alle.forEach((m, i) => { m.name = 'bravo'; m.frustumCulled = false; m.visible = false; m.renderOrder = [3.5, 4.5, 5.5, 6.5, 6.5, 50][i]; this.gruppe.add(m); });
  }
  // Shader schon in der Halbzeit übersetzen, damit es beim Tor nicht hakt
  vorwaermen(renderer, kamera, scene) { try { if (renderer.compileAsync) renderer.compileAsync(this.gruppe, kamera, scene).catch(() => {}); } catch { /* dann eben beim ersten Tor */ } }
  // sanft = „Blitze reduzieren“: statt des weißen Blitzes nur ein sanftes Aufhellen
  // licht: Helligkeit der Umgebung 0…1 (abends dunklerer Rauch)
  zeig(E, alter, sanft, kamera, licht = 1) {
    const b = E && alter >= 0 && alter < 5 ? bravoVon(E.druck) : 0; for (const m of this.alle) m.visible = false; if (!b) return;
    const a = alter, s = E.x > 0 ? 1 : -1;
    let R = b * BRAVO_R * (0.22 + 0.78 * (1 - Math.exp(-3.4 * a))); const y = 0.35 * R + 0.9 * a, x = E.x + s * 1.2;
    if (kamera) R = Math.min(R, Math.max(0.5, kamera.position.distanceTo(this.ball.position.set(x, y, E.z)) - 1.5)); // nie mitten im Feuerball stehen
    const al = 1 - weich(0.6, 1.1, a);
    if (al > 0) { this.ball.visible = true; this.ball.position.set(x, y, E.z); this.ball.scale.setScalar(R); const u = this.ball.material.uniforms; u.uA.value = a; u.uAl.value = al * (sanft ? 0.85 : 1); }
    const gr = 0.3 + 0.72 * (1 - Math.exp(-2.4 * a)) + 0.09 * a, pal = b * weich(0.1, 0.22, a) * (1 - weich(3.2, 4.7, a));
    if (pal > 0) { const u = this.pilz.material.uniforms; this.pilz.visible = true; this.pilz.position.set(x, 0, E.z); this.pilz.scale.set(gr, gr, gr); u.uA.value = a; u.uAl.value = pal; u.uW.value = 1 - Math.exp(-1.7 * a); u.uL.value = licht ** 1.6; }
    this.ringe.forEach((m, i) => { const t = a - 0.35 - 0.3 * i, k = t > 0 ? (1 - weich(0.7, 1.7, t)) * weich(0, 0.25, t) : 0; if (k <= 0) return;
      m.visible = true; m.position.set(x, [4.2, 7.3][i] * gr, E.z); const r = 3 + (4.2 - i * 0.8) * (1 - Math.exp(-1.6 * t)); m.scale.set(r, r * 0.8, r); m.material.uniforms.uAl.value = 0.6 * k; });
    const g = Math.exp(-a / 0.95); this.schein.visible = g > 0.03; this.schein.position.set(E.x, 0.03, E.z); this.schein.scale.setScalar(24);
    this.schein.material.uniforms.uAl.value = (sanft ? 0.5 : 1) * g; this.schein.material.uniforms.uC.value.setRGB(1, 0.42 + 0.4 * g, 0.12 + 0.5 * g * g);
    const w = a < 0.07 ? 1 : Math.exp(-(a - 0.07) / 0.2), h = 0.55 * Math.exp(-a / 0.75); this.blitz.visible = h > 0.012; // genau ein Blitz, kein Flackern
    this.blitz.material.uniforms.uW.value = sanft ? 0.22 * Math.exp(-a / 0.6) * weich(0, 0.25, a) : w > 0.01 ? w : 0; this.blitz.material.uniforms.uG.value = sanft ? 0.4 * h : h;
  }
}
