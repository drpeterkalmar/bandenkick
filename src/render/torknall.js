// Kleine Explosion und Netzfetzen beim harten Tor (src/sim/torwucht.js). Ein Draw-Call, keine Speicher-Neuanlage; jedes Teil rechnet
// der Vertex-Shader allein aus dem Alter des Einschlags – so stimmt das Bild auch in Zeitlupe und beim Zeitsprung der Wiederholung.
import * as THREE from 'three';
import { mulberry32 } from './stimmung.js';

const DAUER = 1.5;
// Art: 0 Blitz, 1 Feuer, 2 Rauch, 3 Funken, 4 Netzfetzen
const TEILE = [[2, 14], [1, 26], [3, 34], [4, 18], [0, 1]];
export class TorKnall {
  constructor(scene) {
    const rnd = mulberry32(2312), base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position);
    const n = TEILE.reduce((a, [, k]) => a + k, 0), d = new Float32Array(n * 3), k = new Float32Array(n * 4);
    let i = 0;
    for (const [art, zahl] of TEILE) for (let j = 0; j < zahl; j++, i++) {
      const w = rnd() * Math.PI * 2, h = rnd() * 2 - 1, r = Math.sqrt(1 - h * h);
      d.set([Math.cos(w) * r, h, Math.sin(w) * r], i * 3);
      k.set([art, rnd(), rnd(), rnd()], i * 4);
    }
    g.setAttribute('aD', new THREE.InstancedBufferAttribute(d, 3)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 4));
    g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uA: { value: 0 }, uO: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3(1, 0, 0) }, uKnall: { value: 0 }, uSanft: { value: 0 } },
      vertexShader: `attribute vec3 aD; attribute vec4 aK; uniform float uA, uKnall, uSanft; uniform vec3 uO, uN;
        varying vec2 vP; varying vec4 vC; varying float vDeck; varying float vArt;
        void main() {
          float art = aK.x, a = uA, life, size, weg, fall = 0.0; vec3 c; float al, deck = 0.0;
          vP = position.xy * 2.0; vArt = art;
          vec3 dir = normalize(aD + uN * 0.55);
          if (art < 0.5) { life = 0.13; size = 2.6; weg = 0.0; c = vec3(1.0, 0.86, 0.55); al = 0.5 * (1.0 - uSanft); }
          else if (art < 1.5) { life = 0.28 + 0.3 * aK.y; size = (0.32 + 0.34 * aK.z) * (0.45 + 1.1 * smoothstep(0.0, 0.25, a)); weg = (0.35 + 0.65 * aK.w) * (1.0 - exp(-9.0 * a));
            c = mix(vec3(1.0, 0.78, 0.28), vec3(0.95, 0.2, 0.03), smoothstep(0.0, life, a + 0.12 * aK.w)); al = 0.62; deck = 0.45; }
          else if (art < 2.5) { life = 0.8 + 0.65 * aK.y; size = (0.5 + 0.35 * aK.z) * (0.4 + 1.5 * smoothstep(0.0, 1.1, a)); weg = (0.35 + 0.55 * aK.w) * (1.0 - exp(-5.0 * a));
            fall = -0.55 * a; c = vec3(0.17, 0.165, 0.16) * (0.8 + 0.6 * aK.z); al = 0.42 * smoothstep(0.03, 0.2, a); deck = 1.0; }
          else if (art < 3.5) { life = 0.35 + 0.5 * aK.y; size = 0.075; weg = (1.0 + 2.6 * aK.w) * (1.0 - exp(-3.2 * a)); fall = 3.2 * a * a; c = vec3(1.0, 0.62, 0.2); al = 1.0; }
          else { life = 0.7 + 0.7 * aK.y; size = 0.11; weg = (0.35 + 1.0 * aK.w) * (1.0 - exp(-3.5 * a)); fall = 2.4 * a * a; c = vec3(0.92, 0.92, 0.88); al = 1.0; deck = 1.0; }
          float an = art > 3.5 ? 1.0 : uKnall;
          if (a < 0.0 || a > life || an < 0.5 || al <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float u = a / life; al *= 1.0 - u * u;
          vec3 p = uO + dir * weg; p.y = max(0.04, p.y - fall);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          float r = aK.y * 6.28 + (art > 3.5 ? a * (5.0 + 8.0 * aK.z) : 0.0); mat2 R = mat2(cos(r), sin(r), -sin(r), cos(r));
          mv.xy += R * (position.xy * size * (art > 3.5 ? vec2(1.0, 0.09) : vec2(1.0)));
          vC = vec4(c, al * (1.0 - 0.45 * uSanft)); vDeck = deck;
          gl_Position = projectionMatrix * mv;
        }`,
      // vormultipliziert: Deckung 0 = leuchtet nur dazu (Blitz, Funken), 1 = deckt (Rauch, Fetzen)
      fragmentShader: `varying vec2 vP; varying vec4 vC; varying float vDeck; varying float vArt;
        void main() {
          float r = length(vP), m = vArt > 3.5 ? 1.0 : 1.0 - smoothstep(vArt > 2.5 ? 0.3 : 0.0, 1.0, r);
          float a = vC.a * m; if (a < 0.004) discard;
          gl_FragColor = vec4(vC.rgb, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * vDeck);
        }`,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.name = 'torknall'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 6;
    scene.add(this.mesh);
  }
  // E = Einschlag {x, y, z, n, stufe} oder null, alter in Spiel-s seit dem Einschlag
  zeig(E, alter, sanft = false) {
    const an = !!E && alter >= 0 && alter < DAUER;
    this.mesh.visible = an;
    if (!an) return;
    const u = this.mat.uniforms;
    u.uA.value = alter; u.uO.value.set(E.x, E.y, E.z); u.uN.value.set(E.n[0], E.n[1], E.n[2]); u.uKnall.value = E.stufe >= 2 ? 1 : 0; u.uSanft.value = sanft ? 1 : 0;
  }
}
