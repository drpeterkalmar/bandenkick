// Kleine Explosion und Netzfetzen beim harten Tor (src/sim/torwucht.js). Ein Draw-Call, keine Speicher-Neuanlage; jedes Teil rechnet
// der Vertex-Shader allein aus dem Alter des Einschlags – so stimmt das Bild auch in Zeitlupe und beim Zeitsprung der Wiederholung.
import * as THREE from 'three';
import { mulberry32 } from './stimmung.js';
import { bravoVon } from '../sim/druckwelle.js';

const DAUER = 1.5;
// Art: 0 Blitz, 1 Feuer, 2 Rauch, 3 Funken, 4 Netzfetzen; Peter 23.12. abends („rocket league mäßig“): 5 Farbqualm und 6 Leuchtstreifen in
// der Farbe der Torschützen-Mannschaft, 7 Druckwelle (Ring). Größe E.gross (src/sim/torwucht.js): 1 = Stand 0.23, darunter kleiner
// Peter 23.12., 21:39 („mach die explosionen gegen ende noch bombastischer“): 8/9 Nachzünder (bis zu fünf Feuerwerks-Blumen über dem Tor,
// nacheinander, ab Größe 1,9) und 10 Feuersäule (ab 2,4)
// Peter 25.12. („fast nuklear“): 11 Pilzhut, 12 Stiel, 13 Staubring am Boden – nur mit uNuk (Druckwelle, src/sim/druckwelle.js)
const TEILE = [[13, 64], [10, 26], [9, 20], [8, 130], [2, 14], [5, 22], [1, 26], [12, 34], [11, 76], [3, 34], [6, 48], [4, 18], [7, 2], [0, 1]];
export class TorKnall {
  constructor(scene) {
    const rnd = mulberry32(2312), base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position);
    const n = TEILE.reduce((a, [, k]) => a + k, 0), d = new Float32Array(n * 3), k = new Float32Array(n * 4);
    let i = 0;
    for (const [art, zahl] of TEILE) for (let j = 0; j < zahl; j++, i++) {
      const w = rnd() * Math.PI * 2, h = rnd() * 2 - 1, r = Math.sqrt(1 - h * h);
      d.set([Math.cos(w) * r, h, Math.sin(w) * r], i * 3);
      k.set([art, art === 8 || art === 9 ? ((j % 5) + 0.5) / 5 : rnd(), rnd(), rnd()], i * 4);
    }
    g.setAttribute('aD', new THREE.InstancedBufferAttribute(d, 3)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 4));
    g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uA: { value: 0 }, uO: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3(1, 0, 0) }, uKnall: { value: 0 }, uSanft: { value: 0 }, uG: { value: 1 }, uNuk: { value: 0 }, uBravo: { value: 0 }, uPilz: { value: 1 }, uF: { value: new THREE.Color(1, 0.6, 0.2) } },
      vertexShader: `attribute vec3 aD; attribute vec4 aK; uniform float uA, uKnall, uSanft, uG, uNuk, uBravo, uPilz; uniform vec3 uO, uN, uF;
        varying vec2 vP; varying vec4 vC; varying float vDeck; varying float vArt; varying float vH; varying float vS;
        void main() {
          vS = aK.w; bool nuk = aK.x > 10.5; float roh = nuk ? 2.0 : aK.x, art = roh > 8.5 ? 1.0 : roh > 7.5 ? 6.0 : roh, a = uA, life, size, weg, fall = 0.0; vec3 c; float al, deck = 0.0;
          vP = position.xy * 2.0; vArt = art;
          vec3 dir = normalize(aD + uN * 0.55); float gS = pow(min(uG, 5.0), 0.7) * pow(max(uG / 5.0, 1.0), 0.4), gW = pow(min(uG, 5.0), 1.15) * pow(max(uG / 5.0, 1.0), 0.7), gL = pow(uG, 0.45), lang = 1.0; // Größe, Weite, Dauer
          vec3 off = vec3(0.0); bool blume = roh > 7.5 && roh < 9.5, saeule = roh > 9.5; float weg2 = 1.0;
          if (blume) { float b = floor(aK.y * 5.0); a -= 0.3 + 0.26 * b; off = vec3(uN.x * (0.3 + 0.5 * fract(b * 0.37)), 1.3 + 1.5 * fract(b * 0.618 + 0.35), (fract(b * 0.618 + 0.1) - 0.5) * 6.0); dir = aD; if (b > (uG - 1.7) * 2.6) a = -1.0; }
          if (saeule) { a -= 0.25 * aK.z; dir = normalize(vec3(aD.x * 0.2, 1.0, aD.z * 0.2)); weg2 = 2.6; if (uG < 2.4) a = -1.0; }
          if (art < 0.5) { life = 0.13; size = 2.6; weg = 0.0; c = mix(vec3(1.0, 0.86, 0.55), uF, uG > 1.2 ? 0.5 : 0.2); al = 0.5 * (1.0 - uSanft); }
          else if (art < 1.5) { life = 0.28 + 0.3 * aK.y; size = (0.32 + 0.34 * aK.z) * (0.45 + 1.1 * smoothstep(0.0, 0.25, a)); weg = (0.35 + 0.65 * aK.w) * (1.0 - exp(-9.0 * a));
            c = mix(vec3(1.0, 0.78, 0.28), vec3(0.95, 0.2, 0.03), smoothstep(0.0, life, a + 0.12 * aK.w)); c = mix(c, uF * 1.1 + 0.12 * (1.0 - a / life), 0.6); al = 0.62; deck = 0.45; }
          else if (art < 2.5) { life = 0.8 + 0.65 * aK.y; size = (0.5 + 0.35 * aK.z) * (0.4 + 1.5 * smoothstep(0.0, 1.1, a)); weg = (0.35 + 0.55 * aK.w) * (1.0 - exp(-5.0 * a));
            fall = -0.55 * a; c = vec3(0.17, 0.165, 0.16) * (0.8 + 0.6 * aK.z); al = 0.42 * smoothstep(0.03, 0.2, a); deck = 1.0; }
          else if (art < 3.5) { life = 0.35 + 0.5 * aK.y; size = 0.075; weg = (1.0 + 2.6 * aK.w) * (1.0 - exp(-3.2 * a)); fall = 3.2 * a * a; c = vec3(1.0, 0.62, 0.2); al = 1.0; }
          else if (art > 6.5) { life = 0.5; size = 0.6 + 3.4 * (1.0 - exp(-6.0 * a / gL)); weg = 0.0; c = mix(uF, vec3(1.0), 0.08); deck = 0.6; al = uG > 1.2 ? 0.85 * (1.0 - 0.6 * uSanft) : 0.0; if (aK.y > 0.5 && uG < 2.0) al = 0.0; al *= 1.0 - 0.65 * min(uNuk, 1.0); size *= 0.65 + 0.5 * aK.z; }
          else if (art > 5.5) { life = 0.5 + 0.6 * aK.y; size = 0.11; lang = 8.0 + 8.0 * aK.z; deck = 0.35; weg = (1.3 + 3.4 * aK.w) * (1.0 - exp(-3.6 * a / gL)); fall = 1.5 * a * a; c = mix(uF * 1.15, vec3(1.0), 0.25 * aK.z); al = uG > 0.7 ? 0.95 : 0.6; }
          else if (art > 4.5) { life = 0.7 + 0.6 * aK.y; size = (0.5 + 0.45 * aK.z) * (0.4 + 1.5 * smoothstep(0.0, 0.9, a)); weg = (0.5 + 1.0 * aK.w) * (1.0 - exp(-5.0 * a)); fall = -0.35 * a; c = uF * (0.75 + 0.4 * aK.z); al = 0.55 * smoothstep(0.02, 0.12, a); deck = 0.8; }
          else { life = 0.7 + 0.7 * aK.y; size = 0.11; weg = (0.35 + 1.0 * aK.w) * (1.0 - exp(-3.5 * a)); fall = 2.4 * a * a; c = vec3(0.92, 0.92, 0.88); al = 1.0; deck = 1.0; }
          if (blume) { float b = floor(aK.y * 5.0); c = mix(c, b < 1.0 || b > 3.5 ? vec3(1.0, 0.82, 0.3) : b > 1.5 && b < 2.5 ? vec3(1.0) : uF * 1.15, 0.65); if (roh < 8.5) { life = 0.75 + 0.45 * aK.z; fall = 0.9 * a * a; } else { life = 0.4; } }
          if (saeule) { life = 0.55 + 0.4 * aK.y; size *= 1.25; }
          if (nuk) {
            float w = aK.y * 6.283, auf = 1.0 - exp(-2.1 * a), glut = 1.0 - smoothstep(0.1, 0.8 + 0.5 * aK.z, a); fall = 0.0; deck = 0.92; weg2 = 0.0;
            if (aK.x < 11.5) { float ro = 0.45 + 0.55 * aK.w, wulst = aD.y * 0.8 - a * 1.6; off = vec3(cos(w) * (2.8 * ro + 0.6 * cos(wulst)) * auf, 0.5 + 3.4 * auf + 0.75 * sin(wulst) * auf, sin(w) * (2.8 * ro + 0.6 * cos(wulst)) * auf); size = (0.8 + 0.6 * aK.z) * (0.35 + 0.9 * auf); }
            else if (aK.x < 12.5) { off = vec3(aD.x * (0.4 + 0.5 * (1.0 - aK.z)), 3.6 * auf * aK.z, aD.z * (0.4 + 0.5 * (1.0 - aK.z))); size = 0.65 + 0.45 * aK.w; }
            else { float R = 13.0 * uNuk * (1.0 - exp(-2.4 * a)) * (0.9 + 0.12 * aK.w); off = vec3(cos(w) * R, 0.25 + 0.5 * aK.z * auf - uO.y, sin(w) * R); size = 0.8 + 1.5 * auf; glut *= 0.25; deck = 0.6; }
            if (aK.x < 12.5) { off *= uPilz; size *= uPilz; } // Peter 25.12. abends: ab der 2. Halbzeit wächst die Pilzwolke
            life = (aK.x > 12.5 ? 0.9 : 2.0) + 0.6 * aK.z; al = (aK.x > 12.5 ? 0.3 : 0.95) * smoothstep(0.0, 0.1, a) * step(0.5, uNuk);
            c = mix(vec3(0.2, 0.185, 0.18) * (0.75 + 0.6 * aK.w), mix(vec3(1.0, 0.62, 0.16), uF, 0.35) * (0.8 + 0.5 * aK.w), glut); if (aK.x > 12.5) c = vec3(0.6, 0.55, 0.47) * (0.85 + 0.3 * aK.w);
          }
          if (!nuk && (art > 4.5 && art < 5.5 || art > 0.5 && art < 1.5 && !blume && !saeule)) al *= 1.0 - 0.6 * min(uNuk, 1.0); // Farbqualm: keine Schlieren über dem Rasen
          if (uBravo > 0.5 && (saeule || blume || nuk && aK.x < 12.5 || !nuk && (art > 1.5 && art < 2.5 || art > 4.5 && art < 5.5))) al = 0.0; // Peter 26.12.: die Pilzwolke der letzten 15 s formt bravo.js
          if (art < 0.5 && uNuk > 0.5) { life = 0.2; size *= 1.0 + 0.8 * min(uNuk, 1.0); }
          vArt = nuk && aK.x < 12.5 ? 2.3 : art; weg *= weg2;
          float an = (art > 3.5 && art < 4.5) ? 1.0 : uKnall;
          if (art > 3.5 && art < 4.5) weg *= 1.0 + 2.5 * uNuk; else if (!nuk) { life *= gL; weg *= blume ? uPilz : saeule ? gS : gW; size *= art > 5.5 && art < 6.5 ? 1.0 : blume ? 1.0 : gS; }
          if (a < 0.0 || a > life || an < 0.5 || al <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vH = 0.0; vC = vec4(0.0); vDeck = 0.0; return; }
          float u = a / life; al *= 1.0 - u * u;
          vec3 p = uO + off + dir * weg; p.y = max(0.04, p.y - fall);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          bool fetzen = art > 3.5 && art < 4.5, streif = art > 5.5 && art < 6.5;
          float r = nuk ? 0.0 : aK.y * 6.28 + (fetzen ? a * (5.0 + 8.0 * aK.z) : 0.0);
          if (streif) { vec3 v = mat3(viewMatrix) * (dir * weg * (1.0 - u) * 2.0 - vec3(0.0, 3.0 * a, 0.0)); r = atan(v.y, v.x + 1e-4); lang *= clamp(1.2 - u, 0.15, 1.0); }
          mat2 R = mat2(cos(r), sin(r), -sin(r), cos(r));
          mv.xy += R * (position.xy * size * (fetzen ? vec2(1.0, 0.09) : streif ? vec2(lang, 1.0) : vec2(1.0)));
          vH = dot(viewMatrix[1].xyz, mv.xyz - viewMatrix[3].xyz); // Höhe über dem Rasen: Qualm, Blitz und Ring laufen am Boden weich aus
          vC = vec4(c, al * (1.0 - 0.45 * uSanft)); vDeck = deck;
          gl_Position = projectionMatrix * mv;
        }`,
      // vormultipliziert: Deckung 0 = leuchtet nur dazu (Blitz, Funken), 1 = deckt (Rauch, Fetzen)
      fragmentShader: `varying vec2 vP; varying vec4 vC; varying float vDeck; varying float vArt; varying float vH; varying float vS;
        void main() {
          bool ballen = vArt > 2.2 && vArt < 2.4; // Pilzwolke: feste, knollige Ballen, oben hell, unten dunkel
          float r = length(vP), w = atan(vP.y, vP.x), m = ballen ? 1.0 - smoothstep(0.62, 0.92, r + 0.08 * sin(w * 5.0 + vS * 40.0) + 0.05 * sin(w * 9.0 - vS * 70.0)) : vArt > 6.5 ? smoothstep(0.72, 0.9, r) * (1.0 - smoothstep(0.9, 1.0, r)) : vArt > 3.5 && vArt < 4.5 ? 1.0 : 1.0 - smoothstep(vArt > 2.5 && vArt < 3.5 ? 0.3 : 0.0, 1.0, r);
          if (vArt < 2.5 || vArt > 4.5 && vArt < 5.5 || vArt > 6.5) m *= smoothstep(0.0, 0.45, vH);
          float a = vC.a * m; if (a < 0.004) discard;
          gl_FragColor = vec4(vC.rgb * (ballen ? 0.85 + 0.5 * vP.y + 0.12 * sin(vP.x * 7.0 + vS * 30.0) * sin(vP.y * 6.0 + vS * 50.0) : 1.0), 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * vDeck);
        }`,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.name = 'torknall'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 6;
    scene.add(this.mesh);
  }
  // E = Einschlag {x, y, z, n, stufe, gross} oder null, alter in Spiel-s seit dem Einschlag, farbe = Mannschaft des Tors (0xrrggbb)
  zeig(E, alter, sanft = false, farbe = null) {
    const an = !!E && alter >= 0 && alter < DAUER * Math.max(1, Math.sqrt(E.gross || 1));
    this.mesh.visible = an;
    if (!an) return;
    const u = this.mat.uniforms;
    u.uA.value = alter; u.uO.value.set(E.x, E.y, E.z); u.uN.value.set(E.n[0], E.n[1], E.n[2]); u.uKnall.value = E.gross > 0 ? 1 : 0; u.uG.value = E.gross || 1; u.uNuk.value = E.druck || 0; u.uBravo.value = bravoVon(E.druck); u.uPilz.value = E.druck > 1 ? 1.35 + 0.9 * (E.druck - 1) + 0.5 * bravoVon(E.druck) : 1; if (farbe !== null) u.uF.value.setHex(farbe); else u.uF.value.setRGB(1, 0.6, 0.2); u.uSanft.value = sanft ? 1 : 0;
  }
}
