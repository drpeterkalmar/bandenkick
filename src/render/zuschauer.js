// Verschönerung „Zuschauer“ (Deko, Peter 05.10.): Zuschauer als Bildtafeln (Impostors). Beim Start werden die schon
// geladenen Rocketbox-Menschen (ohne Leibchen) einmal in einen Atlas gerendert – 6 Personen × 6 Posen (vorn: stehen,
// klatschen A/B, jubeln; hinten: stehen, jubeln). Keine Downloads, kein Dauer-Rechnen: alle Zuschauer sind 1 Draw-Call,
// Haltung und Hüpfen wählt der Vertex-Shader aus Zeit, Phase und „Aufregung“ (Tor, Pfostenschuss, Abpfiff).
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mulberry32 } from './stimmung.js';
import { sexOf } from './avatars.js';
import { ALT_ZAHL, zuschauerPlaetze, sichtbarkeit } from './zuschauer_plaetze.js';

export const FANS = ['Sports_Male_02', 'Female_Adult_12', 'Male_Adult_10', 'Sports_Female_02', 'Sports_Male_04', 'Sports_Male_03'];
// n9: Kuscheltiere als Zuschauer (Satz aus loadAvatarAssets: A.satz); größere Zellen – Hasenohren, Elefantenohren
export const FANS_KUSCHEL = ['Teddy', 'Panda', 'Katze', 'Fuchs', 'Elefant', 'Hase'];
export const FANS_ALLE = [...FANS_KUSCHEL, 'Loewe', 'Pinguin']; // Atlas ab 0.38; die Plätze am Feld nutzen weiter die ersten sechs
export const ZELLE = { menschen: [0.95, 1.95], kuscheltiere: [1.2, 2.3] };
// Posen je Geschlecht: [Clip, Zeit-Anteil], Blick (1 vorn, −1 hinten) – Zeitpunkte aus Prüfbildern gewählt
// (tests/deko_atlas.py): Hände zusammen/auseinander, Jubel mit erhobenem Arm bzw. Fäusten oben
export const POSES = [
  { m: ['wait', 0.12], f: ['wait', 0.12], view: 1 },    // 0 stehen
  { m: ['clap', 0.125], f: ['clap', 0.31], view: 1 },   // 1 klatschen: Hände zusammen
  { m: ['clap', 0.5], f: ['clap', 0.19], view: 1 },     // 2 klatschen: Hände auseinander
  { m: ['wave', 0.5], f: ['cheer', 0.44], view: 1 },    // 3 Jubel A
  { m: ['cheer', 0.44], f: ['cheer', 0.56], view: 1 },  // 4 Jubel B
  { m: ['wait', 0.12], f: ['wait', 0.12], view: -1 },   // 5 von hinten: stehen
  { m: ['wave', 0.5], f: ['cheer', 0.44], view: -1 },   // 6 von hinten: Jubel
];
const CPX = 96; // Pixel je Zellbreite (Zelle in Metern: ZELLE)

// Atlas rendern (einmal, kurz nach dem Start). A = loadAvatarAssets(). Gerendert wird in der Hauptszene (alles andere kurz
// ausgeblendet) mit deren Sonne und Umgebungslicht. Je Person eine Kopie; je Pose ein Durchgang (alle Personen
// gleichzeitig in ihrer Zeile). Zweistufig: prepare() übersetzt die Shader – wenn möglich parallel im Hintergrund
// (compileAsync) –, render() zeichnet danach in wenigen Millisekunden.
export function spectatorBake(A, renderer, scene, poses = POSES, fans = null) {
  const kt = A.satz === 'kuscheltiere';
  fans = fans || (kt ? FANS_KUSCHEL : FANS);
  const [CW_M, CH_M] = ZELLE[kt ? 'kuscheltiere' : 'menschen'];
  const cols = poses.length, rows = fans.length;
  const W = cols * CPX, H = Math.round(rows * CPX * CH_M / CW_M);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, depthBuffer: true });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const root = new THREE.Group(); root.name = 'zuschauer_atelier';
  const figs = [];
  fans.forEach((name, r) => {
    const src = A.avatars[name]; if (!src) return;
    const sex = sexOf(name);
    const model = SkeletonUtils.clone(src.scene);
    model.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = false; if (o.material.name === 'leibchen') o.visible = false; } }); // n9: Zuschauer ohne Leibchen
    model.position.y = 0.015;
    const holder = new THREE.Group(); holder.add(model); root.add(holder);
    figs.push({ model, holder, sex, r, mixer: new THREE.AnimationMixer(model), act: null });
  });
  const cam = new THREE.OrthographicCamera(0, cols * CW_M, rows * CH_M, 0, 0.1, 50);
  cam.position.set(0, 0, 10); cam.updateMatrixWorld(true);
  const withRT = (fn) => { const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); try { return fn(); } finally { renderer.setRenderTarget(prev); } };
  return {
    prepare() {
      root.updateMatrixWorld(true);
      return withRT(() => (renderer.compileAsync ? renderer.compileAsync(root, cam, scene) : Promise.resolve(renderer.compile(root, cam, scene)))).catch(() => {});
    },
    // eine Pose (Spalte) zeichnen; c = 0 leert vorher den Atlas
    pose(c) {
      const hidden = [];
      for (const o of scene.children) if (o.visible && !o.isLight) { hidden.push(o); o.visible = false; }
      scene.add(root);
      const prevClear = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha(), prevAuto = renderer.autoClear;
      withRT(() => {
        if (c === 0) { renderer.setClearColor(0x000000, 0); renderer.clear(true, true, true); }
        renderer.autoClear = false;
        const pz = poses[c], view = Array.isArray(pz) ? pz[2] : pz.view;
        for (const f of figs) {
          const [clip, frac] = Array.isArray(pz) ? pz : pz[f.sex];
          const cl = A.clips[f.sex][clip];
          if (f.act) f.act.stop();
          if (cl) { f.act = f.mixer.clipAction(cl); f.act.reset().play(); f.mixer.setTime(cl.duration * frac); }
          f.holder.rotation.y = view > 0 ? 0 : Math.PI;
          f.holder.position.set((c + 0.5) * CW_M, (rows - 1 - f.r) * CH_M, 0);
        }
        root.updateMatrixWorld(true);
        renderer.clearDepth();
        renderer.render(scene, cam);
      });
      renderer.autoClear = prevAuto; renderer.setClearColor(prevClear, prevA);
      scene.remove(root);
      for (const o of hidden) o.visible = true;
    },
    count: poses.length,
    finish() {
      for (const f of figs) { f.mixer.stopAllAction(); f.model.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); }); }
      return { tex: rt.texture, rt, cols, rows, W, H, zelle: [CW_M, CH_M], reihum: kt };
    },
    render() { for (let c = 0; c < poses.length; c++) this.pose(c); return this.finish(); },
  };
}
// Einfacher Aufruf (Tests/Prüfbilder): sofort übersetzen und rendern
export function bakeSpectators(A, renderer, scene, poses = POSES, fans = null) { return spectatorBake(A, renderer, scene, poses, fans).render(); }

// Plätze: Gruppen mittig hinter den Toren (hinter der Fan-Cam; hochkant nicht hinter Spielstand und Menüknopf), an den
// Längsseiten außerhalb des Spielbilds (nur Menü und Wiederholung). Kinder kleiner.
export const SPOTS = [
  [16.8, -1.7, 0], [17.4, -0.7, 1], [16.9, 0.5, 0], [17.6, 1.6, 0], [18.4, -1.2, 0],
  [-16.8, 1.7, 0], [-17.4, 0.7, 1], [-16.9, -0.5, 0], [-17.6, -1.6, 0], [-18.4, 1.2, 0],
  [-9.2, 12.3, 0], [-8.4, 12.9, 1], [2.4, 12.2, 0], [3.2, 12.8, 0], [9.6, 12.4, 0],
  [-6.2, -12.9, 0], [-5.4, -13.4, 1], [4.0, -12.9, 0], [4.8, -13.5, 0], [11.2, -12.8, 0],
].map(([x, z, kid]) => ({ x, z, kid }));

// Wunsch 09.12. (Peter: „Und mehr Zuschauer“): Plätze für n Zuschauer – bis ALT_ZAHL (20) die alten festen Plätze wie bisher,
// darüber die neue Aufstellung in lockeren Reihen rundum (zuschauer_plaetze.js). cage: Käfig der Simulation (hx, hz, gD, gw).
export function zuschauerAufstellung(n, cage, nah = 1) {
  n = Math.max(0, Math.round(+n || 0));
  return n > ALT_ZAHL ? zuschauerPlaetze(n, cage || { hx: 12, hz: 7.5, gD: 1, gw: 1.5 }, 912, nah) : SPOTS.slice(0, n);
}

export class Zuschauer {
  // opts.spots: Plätze (Standard SPOTS); tragen sie art/g (neue Aufstellung), regelt update() die Sichtbarkeit je Zuschauer
  constructor(atlas, opts = {}) {
    const spots = opts.spots || SPOTS, neu = spots.length > 0 && spots[0].art != null;
    const rnd = mulberry32(31337), n = spots.length;
    const jubel = opts.jubel ?? 0.55;  // Peter 13.12.: Anteil der Jubler beim Tor (P.zuschauerJubel; ohne Angabe wie bisher)
    const base = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    const pos = new Float32Array(n * 3), a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    spots.forEach((s, i) => {
      pos.set([s.x, s.y || 0, s.z], i * 3);
      const face = Math.atan2(-s.x * 0.8, -s.z); // Blick ungefähr zur Feldmitte
      let who = Math.floor(rnd() * atlas.rows);
      if (atlas.reihum) who = (i * 5 + 2) % atlas.rows; // n9: Tiere reihum – jede Gruppe hat fünf verschiedene (Zufallsfolge bleibt gleich)
      if (neu) who = s.art % atlas.rows;                 // Wunsch 09.12.: Nachbarn verschieden (zuschauer_plaetze.js)
      a.set([face, who, rnd() * 10, rnd() < jubel ? 1 : 0], i * 4);   // Blick, Person, Phase, Jubler (1) oder Klatscher (0)
      const gr = s.kid ? 0.66 : 0.93 + rnd() * 0.12;
      b.set([neu ? s.g : gr, rnd() < 0.5 ? 1 : -1, 0.86 + rnd() * 0.22, rnd() * 0.35], i * 4); // Größe, Spiegel, Helligkeit, Reaktionszeit
    });
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 3));
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4));
    // Wunsch 09.12.: Sichtbarkeit je Zuschauer (1 = ganz, 0 = aus, dazwischen weich ausgeblendet), von update() gesetzt
    this.vis = new Float32Array(n).fill(1); this._v = new Float32Array(n);
    this.visAttr = new THREE.InstancedBufferAttribute(this.vis, 1); this.visAttr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iVis', this.visAttr);
    g.instanceCount = n;
    this.n = n; this.plaetze = neu ? spots : null; this.zelle = atlas.zelle || ZELLE.menschen;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 45);
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uMap: { value: null }, uTime: { value: 0 }, uEx: { value: 0 }, uExT: { value: 99 }, uClap: { value: 0 },
      uGrid: { value: new THREE.Vector2(atlas.cols, atlas.rows) }, uSize: { value: new THREE.Vector2(...(atlas.zelle || ZELLE.menschen)) },
      uLight: { value: new THREE.Color(1, 1, 1) }, uCalm: { value: opts.calm ? 1 : 0 }, uAppear: { value: 0 }, uHideX: { value: -1e4 }, uHideS: { value: 1 }, uKn: { value: new THREE.Vector4(0, 0, 0, -1) }, uKnH: { value: 0 },
    }]);
    u.uMap.value = atlas.tex;
    const aa = !!opts.aa;
    this.mat = new THREE.ShaderMaterial({
      uniforms: u, fog: true, alphaToCoverage: aa, defines: aa ? { A2C: 1 } : {},
      vertexShader: `attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB; attribute float iVis;
        uniform float uTime, uEx, uExT, uClap, uCalm, uHideX, uHideS, uKnH; uniform vec4 uKn; uniform vec2 uGrid, uSize;
        varying vec2 vUv; varying float vTint; varying float vVis;
        #include <fog_pars_vertex>
        void main() {
          if (iPos.x * uHideS < uHideX || iVis <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // (W2: uHideS = −1 → hinter dem rechten Tor; Wunsch 09.12.: iVis)
          vVis = iVis;
          vec3 tc = cameraPosition - iPos; tc.y = 0.0; tc = normalize(tc + vec3(1e-4, 0.0, 0.0));
          vec2 face = vec2(sin(iA.x), cos(iA.x));
          bool front = dot(face, tc.xz) > -0.25;
          float ph = iA.z;
          bool react = uExT > iB.w;                                  // Reaktionszeit nach dem Tor
          float ex = react ? uEx : 0.0;
          bool cheer = ex > 0.05 && iA.w > 0.5;
          bool clap = (ex > 0.05 && iA.w < 0.5) || (uClap > 0.05 && fract(ph * 0.71) < uClap)
            || (uCalm < 0.5 && fract(uTime * 0.045 + ph * 0.37) > 0.93);    // ab und zu klatscht jemand
          float pose = front ? 0.0 : 5.0;
          if (front && clap) pose = fract(uTime * 2.6 + ph) < 0.5 ? 1.0 : 2.0;
          if (cheer) pose = front ? (fract(uTime * 1.6 + ph) < 0.5 ? 3.0 : 4.0) : 6.0;
          float jump = cheer ? abs(sin(uTime * 6.5 + ph * 3.0)) * 0.24 * ex * (1.0 - 0.75 * uCalm) : 0.0;
          // Peter 25.12.2026 („Cool wäre auch wenn das Publikum dahinter wegfliegt“): uKn = Einschlag x, z, Kraft, Alter. Wurf weg vom Tor mit
          // Überschlag, Landung, kurzes Rutschen, liegen bleiben – allein aus dem Alter (Zeitlupe und Wiederholung stimmen)
          float dreh = 0.0; vec3 flug = vec3(0.0);
          if (uKn.w >= 0.0) {
            vec2 weg = iPos.xz - uKn.xy; float d = length(weg), k = uKn.z * clamp(1.3 - d / (4.0 + 10.0 * uKn.z), 0.0, 1.0), t = uKn.w - d / 32.0;
            if (k > 0.06 && t > 0.0) {
              float r1 = fract(ph * 7.13), r2 = fract(ph * 3.71), r3 = fract(ph * 5.37);
              vec2 dir = normalize(weg / max(d, 0.1) + vec2(sign(iPos.x) * 0.3, (r1 - 0.5) * 0.9));
              float vy = (2.6 + 7.4 * r2) * k * (1.0 + 0.35 * uKnH) + 1.2 * uKnH * k, vh = (2.5 + 6.0 * r3) * k * (1.0 - 0.25 * uKnH), tl = vy / 4.905, f = min(t, tl), rest = max(0.0, t - tl), rutsch = 0.22 * (1.0 - exp(-4.0 * rest));
              flug = vec3(dir.x * vh * (f + rutsch), vy * f - 4.905 * f * f, dir.y * vh * (f + rutsch));
              dreh = (r1 < 0.5 ? -1.0 : 1.0) * (1.5708 + 6.2832 * floor(r3 * 2.4 * k + 0.4)) * f / tl;
              if (k < 0.32) { float kl = k / 0.32; dreh = 0.4 * kl * sin(15.0 * t + ph) * exp(-3.2 * t); flug.xz *= 0.35 * kl; } // Peter 26.12.: früh im Spiel nur wackeln, niemand fällt um
              else pose = t < tl ? (front ? 3.0 + step(0.5, fract(uTime * 3.0 + ph)) : 6.0) : (front ? 0.0 : 5.0); if (k >= 0.32) jump = 0.0;
            }
          }
          float sway = sin(uTime * 0.9 + ph * 5.0) * 0.012;
          float cell = iA.y * uGrid.x + pose;
          float col = mod(cell, uGrid.x), row = floor(cell / uGrid.x + 0.001);
          vec2 sz = uSize * iB.x;
          vec3 right = vec3(tc.z, 0.0, -tc.x);
          vec2 q = vec2((position.x + sway) * sz.x, position.y * sz.y);
          if (dreh != 0.0) { float mh = 0.42 * sz.y, s = sin(dreh), c = cos(dreh); q.y -= mh; q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); q.y += mix(mh, 0.3 * sz.x, abs(s)); } // um die Körpermitte, liegend flach am Boden
          vec3 p = iPos + flug + right * q.x + vec3(0.0, q.y + jump, 0.0);
          float ux = iB.y > 0.0 ? uv.x : 1.0 - uv.x;
          vUv = vec2((col + ux) / uGrid.x, (uGrid.y - 1.0 - row + uv.y) / uGrid.y);
          vTint = iB.z;
          vec4 mvPosition = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uLight; uniform float uAppear; varying vec2 vUv; varying float vTint; varying float vVis;
        #include <fog_pars_fragment>
        void main() {
          float sicht = min(uAppear, vVis);  // sanft einblenden (Wunsch 09.12.: vVis 0 = ausgeblendet, siehe zuschauer_plaetze.js)
          if (sicht < 1.0 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > sicht) discard;
          vec4 c = texture2D(uMap, vUv);
          c.rgb /= max(c.a, 0.02);                                   // Kanten aus dem Atlas ohne dunklen Saum
          #ifdef A2C
            float a = (c.a - 0.5) / max(fwidth(c.a), 1e-4) + 0.5;
            if (a < 0.02) discard;
            gl_FragColor = vec4(c.rgb * uLight * vTint, clamp(a, 0.0, 1.0));
          #else
            if (c.a < 0.5) discard;
            gl_FragColor = vec4(c.rgb * uLight * vTint, 1.0);
          #endif
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.name = 'zuschauer';
    this.ex = 0; this.exT = 99; this.clap = 0; this.t = 0;
  }
  // Tor: alle jubeln (Jubler hüpfen mit erhobenen Armen, die anderen klatschen), klingt in ~6 s ab
  goal() { this.ex = 1; this.exT = 0; }
  // Wunsch 09.12.: nur die ersten n zeichnen (niedrigste Grafikstufe; die Reihenfolge der Plätze ist rundum gemischt)
  setCount(n) { this.mesh.geometry.instanceCount = Math.max(0, Math.min(this.n, n)); }
  // Pfostenschuss, Parade, Abpfiff: kurzer Beifall
  applause(k = 0.6, dur = 1.6) { this.clap = Math.max(this.clap, k); this.clapDur = dur; }
  // hideX: Zuschauer mit x · hideS < hideX ausblenden (Hochformat: hinter dem Tor unter der Kamera; W2: hideS = −1 nach dem Seitenwechsel)
  // Wunsch 09.12.: neue Aufstellung – stattdessen Sichtbarkeit je Zuschauer aus sicht (zuschauer_plaetze.js sichtbarkeit: Kameraseite
  // quer und hochkant, Spielstand, Menüknopf); hideX gilt dann nicht
  // knall: {x, z, k, alter} der Torexplosion oder null
  update(dt, hideX = -1e4, hideS = 1, sicht = null, knall = null) {
    if (knall) { this.mat.uniforms.uKn.value.set(knall.x, knall.z, knall.k, knall.alter); this.mat.uniforms.uKnH.value = knall.steil || 0; } else this.mat.uniforms.uKn.value.w = -1;
    this.mat.uniforms.uHideX.value = this.plaetze ? -1e4 : hideX; this.mat.uniforms.uHideS.value = hideS < 0 ? -1 : 1;
    if (this.plaetze) {
      sichtbarkeit(this._v, this.plaetze, this.zelle, sicht, this.vis);
      let neu = false;
      for (let i = 0; i < this.n; i++) if (this._v[i] !== this.vis[i]) { this.vis[i] = this._v[i]; neu = true; }
      if (neu) { this.visAttr.needsUpdate = true; this.visNeu = true; }
    }
    this.t += dt; this.exT += dt;
    if (this.mat.uniforms.uAppear.value < 1) this.mat.uniforms.uAppear.value = Math.min(1, this.mat.uniforms.uAppear.value + dt / 0.7);
    if (this.ex > 0) this.ex = Math.max(0, this.ex - dt / 6);
    if (this.clap > 0) this.clap = Math.max(0, this.clap - dt / (this.clapDur || 1.6) * 0.6);
    const u = this.mat.uniforms;
    u.uTime.value = this.t; u.uEx.value = this.ex; u.uExT.value = this.exT; u.uClap.value = this.clap;
  }
}
