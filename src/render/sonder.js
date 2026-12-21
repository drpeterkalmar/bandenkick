// Bild zu den Sonderregeln (Spielspaß n2, sim/sonderregeln.js): goldener Bonus-Stern über dem Rasen (dreht sich, schwebt,
// Lichthof), Funkenkranz beim Einsammeln, Lichthof um den Ball beim „Goldenen Ball“. 3 Draw-Calls, nur sichtbar, solange es
// etwas zu zeigen gibt; keine Echtzeit-Schatten (Stern: kleiner Kontaktfleck). prefers-reduced-motion: kein Drehen/Pulsen.
import * as THREE from 'three';
import { TEAM_NAMES } from './teamfarben.js';

// weicher runder Lichthof (Alpha-Verlauf) – eine kleine Datentextur
function hofTextur() {
  const N = 64, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = Math.min(1, Math.hypot(x, y));
    const a = Math.pow(1 - r, 2.2);
    const k = (j * N + i) * 4; d[k] = 255; d[k + 1] = 255; d[k + 2] = 255; d[k + 3] = Math.round(255 * a);
  }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

function sternGeometrie(R = 0.6, r = 0.27, tiefe = 0.14) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R;
    const x = Math.cos(a) * q, y = Math.sin(a) * q;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 1 });
  g.translate(0, 0, -tiefe / 2); g.computeVertexNormals();
  return g;
}

export class SonderBild {
  constructor(scene, { reduceMotion = false } = {}) {
    this.reduce = reduceMotion; this.t = 0;
    const hof = hofTextur();
    // Stern: Gold mit eigenem Licht (unabhängig von Tag/Abend gut sichtbar), leicht spiegelnd über die Umgebung
    this.stern = new THREE.Mesh(sternGeometrie(), new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xffa000, emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.28 }));
    this.stern.name = 'bonusstern'; this.stern.visible = false;
    this.sternHof = new THREE.Sprite(new THREE.SpriteMaterial({ map: hof, color: 0xffd24a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.sternHof.scale.setScalar(2.8); this.sternHof.visible = false; this.sternHof.renderOrder = 4;
    // Lichthof um den Ball (Goldener Ball)
    this.ballHof = new THREE.Sprite(new THREE.SpriteMaterial({ map: hof, color: 0xffcf3a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.ballHof.scale.setScalar(0.9); this.ballHof.visible = false; this.ballHof.renderOrder = 4; this.ballHof.name = 'goldball';
    // Funkenkranz beim Einsammeln: 28 Punkte fliegen radial auseinander und sinken (Vertex-Shader, keine CPU je Bild)
    const n = 28, pos = new Float32Array(n * 3), dir = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, u = 0.6 + 0.4 * ((i * 7919) % 13) / 13; dir[i * 3] = Math.cos(a) * u; dir[i * 3 + 1] = 0.5 + ((i * 31) % 7) / 7; dir[i * 3 + 2] = Math.sin(a) * u; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dir', new THREE.BufferAttribute(dir, 3));
    this.funkenU = { uT: { value: 9 }, uC: { value: new THREE.Color(0xffd84a) }, uPx: { value: 1 } };
    this.funken = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.funkenU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 dir; uniform float uT, uPx; varying float vA;
        void main(){ float t = uT; vec3 p = position + dir * (3.2 * t - 1.1 * t * t) * vec3(1.0, 0.8, 1.0); p.y += -1.6 * t * t;
          vA = clamp(1.0 - t / 0.9, 0.0, 1.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = uPx * 90.0 * (0.5 + 0.5 * vA) / -mv.z; }`,
      fragmentShader: `uniform vec3 uC; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); if (r > 0.5) discard;
        gl_FragColor = vec4(uC * (1.4 - r * 2.0), vA * (1.0 - r * 2.0)); }`,
    }));
    this.funken.frustumCulled = false; this.funken.visible = false; this.funken.name = 'sternfunken';
    scene.add(this.stern, this.sternHof, this.ballHof, this.funken);
  }

  // Ereignisse aus der Simulation (sterngeholt → Funken am Stern)
  onEvent(e) {
    if (e.type === 'sterngeholt') {
      this.funken.position.set(e.x, 0.6, e.z); this.funkenU.uT.value = 0; this.funken.visible = true;
      this.funkenU.uC.value.set(e.team === 0 ? 0xffb347 : 0x8fb8ff);
    }
  }

  // v = Sonderregeln.view() oder null; ball = Position des gezeichneten Balls; sicht = im Live-Spiel (nicht Wiederholung/Menü)
  update(dt, v, ball, sicht, pxK = 1) {
    this.t += dt;
    const st = sicht && v && v.stern;
    this.stern.visible = this.sternHof.visible = !!st;
    if (st) {
      const bob = this.reduce ? 0 : Math.sin(this.t * 2.4) * 0.08, blink = st.rest < 3 && !this.reduce ? (Math.sin(this.t * 18) > 0 ? 1 : 0.35) : 1;
      this.stern.position.set(st.x, 0.9 + bob, st.z);
      if (!this.reduce) this.stern.rotation.y += dt * 2.2;
      this.sternHof.position.set(st.x, 0.9 + bob, st.z);
      this.sternHof.material.opacity = 0.7 * blink * (this.reduce ? 1 : 0.85 + 0.15 * Math.sin(this.t * 5));
      this.stern.material.emissiveIntensity = 0.55 * blink;
    }
    const gold = sicht && v && v.gold > 0;
    this.ballHof.visible = !!gold;
    if (gold) {
      this.ballHof.position.copy(ball);
      const p = this.reduce ? 1 : 1 + 0.12 * Math.sin(this.t * 7);
      this.ballHof.scale.setScalar(1.5 * p);
      this.ballHof.material.opacity = v.gold < 3 && !this.reduce ? (Math.sin(this.t * 16) > 0 ? 0.85 : 0.3) : 0.85;
    }
    if (this.funken.visible) {
      this.funkenU.uT.value += dt; this.funkenU.uPx.value = pxK * Math.min(2, window.devicePixelRatio || 1);
      if (this.funkenU.uT.value > 1) this.funken.visible = false;
    }
  }
}

// Text der Regel-Zeile im Spielstand (Mannschaft des Menschen = team)
// Peter 13.12.: goldZeit 0 = „★ Goldener Ball“ ohne Sekunden (P.goldZeit; ohne Angabe mit Zeit wie bisher)
export function regelZeile(v, team, goldZeit = 1) {
  if (!v) return '';
  const s = (x) => `0:${String(Math.max(0, Math.ceil(x))).padStart(2, '0')}`;
  const L = [];
  if (v.gold > 0) L.push(goldZeit ? `★ Goldener Ball ${s(v.gold)}` : '★ Goldener Ball');
  if (v.bande > 0) L.push('Bandentor ×2');
  // (Wunsch 09.12.: Namen der laufenden Paarung, Farben über css/style.css --t0-/--t1-text)
  if (v.bonus[0] > 0) L.push(`<b>★ ${TEAM_NAMES[0]} ×2</b> ${s(v.bonus[0])}`);
  if (v.bonus[1] > 0) L.push(`<i>★ ${TEAM_NAMES[1]} ×2</i> ${s(v.bonus[1])}`);
  // W2012: geheimer Gold-Boost – nur mit dem Debug-Schalter ?goldBoostZeigen=1 (view() liefert gb sonst gar nicht)
  if (v.gb) for (let t = 0; t < 2; t++) if (v.gb[t] > 0.01) L.push(`<small>⚡${t ? 'B' : 'O'} ${Math.round(v.gb[t] * 100)}%</small>`);
  void team;
  return L.join(' · ');
}
