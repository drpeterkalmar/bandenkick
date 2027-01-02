// Verschönerung „Zuschauer“ (Deko, Peter 05.10.): Zuschauer als Bildtafeln (Impostors). Beim Start werden die schon
// geladenen Rocketbox-Menschen (ohne Leibchen) einmal in einen Atlas gerendert – 6 Personen × 6 Posen (vorn: stehen,
// klatschen A/B, jubeln; hinten: stehen, jubeln). Keine Downloads, kein Dauer-Rechnen: alle Zuschauer sind 1 Draw-Call,
// Haltung und Hüpfen wählt der Vertex-Shader aus Zeit, Phase und „Aufregung“ (Tor, Pfostenschuss, Abpfiff).
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mulberry32 } from './stimmung.js';
import { sexOf, fanAnziehen } from './avatars.js';
import { KLEIDER } from './fanartikel.js';
import { FELLE, aussehen } from '../aussehen.js';
import { TEAM_COLORS } from './teamfarben.js';
import { ALT_ZAHL, zuschauerPlaetze, sichtbarkeit } from './zuschauer_plaetze.js';

export const FANS = ['Sports_Male_02', 'Female_Adult_12', 'Male_Adult_10', 'Sports_Female_02', 'Sports_Male_04', 'Sports_Male_03'];
// n9: Kuscheltiere als Zuschauer (Satz aus loadAvatarAssets: A.satz); größere Zellen – Hasenohren, Elefantenohren
export const FANS_KUSCHEL = ['Teddy', 'Panda', 'Katze', 'Fuchs', 'Elefant', 'Hase'];
export const FANS_ALLE = [...FANS_KUSCHEL, 'Loewe', 'Pinguin']; // Atlas ab 0.38, am Feld seit 0.48 alle acht, je in drei Ausführungen (fanartikel.js)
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
// Peter 01.01.2027 („mach das Publikum besser es sieht von oben scherenschnittartig aus“): jede Pose zusätzlich schräg von oben aufgenommen
// (Blickwinkel in Grad, Füße so viele m über dem unteren Zellrand); der Shader nimmt die zur Kamerahöhe passende Ebene. ?zuschauerOben=0 = nur von vorn
const OBEN = !/[?&]zuschauerOben=0/.test((globalThis.location && globalThis.location.search) || '');
export const EBENEN = OBEN ? [[0, 0], [28, 0.24], [52, 0.34]] : [[0, 0]];
const CPX = OBEN ? 84 : 96; // Pixel je Zellbreite (Zelle in Metern: ZELLE); 84: Atlas bleibt unter 4096 px

// Atlas rendern (einmal, kurz nach dem Start). A = loadAvatarAssets(). Gerendert wird in der Hauptszene (alles andere kurz
// ausgeblendet) mit deren Sonne und Umgebungslicht. Je Person eine Kopie; je Pose ein Durchgang (alle Personen
// gleichzeitig in ihrer Zeile). Zweistufig: prepare() übersetzt die Shader – wenn möglich parallel im Hintergrund
// (compileAsync) –, render() zeichnet danach in wenigen Millisekunden.
export function spectatorBake(A, renderer, scene, poses = POSES, fans = null) {
  const kt = A.satz === 'kuscheltiere';
  fans = fans || (kt ? FANS_KUSCHEL : FANS);
  const [CW_M, CH_M] = ZELLE[kt ? 'kuscheltiere' : 'menschen'];
  const np = poses.length, rows = fans.length, folge = kt && fans === FANS_ALLE ? [1, 2, 0] : [0], nv = folge.length, cols = np * nv; // Ausführungen nebeneinander, die angezogenen zuerst (Shader)
  const ne = EBENEN.length, BW = np * CPX, W = cols * CPX, H1 = Math.round(rows * CPX * CH_M / CW_M), H = H1 * ne;
  // Gezeichnet wird je Ausführung in ein kantengeglättetes Zwischenbild, danach in den Atlas kopiert: weniger Speicher als ein großes geglättetes Bild
  const zw = new THREE.WebGLRenderTarget(BW, H1, { samples: 4, depthBuffer: true }); zw.texture.colorSpace = THREE.SRGBColorSpace; zw.texture.generateMipmaps = false; zw.texture.minFilter = zw.texture.magFilter = THREE.NearestFilter;
  const rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const kopie = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0), new THREE.ShaderMaterial({ uniforms: { t: { value: zw.texture } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { gl_FragColor = texture2D(t, u); }' })); kopie.frustumCulled = false;
  const kSzene = new THREE.Scene(), kCam = new THREE.OrthographicCamera(0, nv, ne, 0, -1, 1); kSzene.add(kopie);
  const root = new THREE.Group(); root.name = 'zuschauer_atelier';
  let figs = [], weg = [], block = -1;
  const abbauen = () => { for (const f of figs) { f.mixer.stopAllAction(); f.model.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); }); } figs = []; root.clear(); }; // Material erst in finish() freigeben: sonst baut die nächste Ausführung dieselben Shader neu (350 ms in einem Bild)
  const bauen = (b, nur = -1) => {
    if (block !== b) { abbauen(); block = b; } const v = folge[b];
    fans.forEach((name, r) => {
      if (figs.some((f) => f.r === r) || (nur >= 0 && r !== nur)) return;
      const src = A.avatars[name]; if (!src) return;
      const sex = sexOf(name);
      const model = SkeletonUtils.clone(src.scene);
      model.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = false; if (o.material.name === 'leibchen') o.visible = false; } }); // n9: Zuschauer ohne Leibchen
      model.position.y = 0.015;
      const kl = v ? KLEIDER[v][name] : null;
      if (kl) { // Fell der Ausführungen 1 und 2 immer verschieden; Hut und Frisur vertragen sich nicht
        const felle = FELLE[name].filter(Boolean), a = aussehen(`fan${v}`, name); a.fell = felle[(r + (v - 1) * Math.ceil(felle.length / 2)) % felle.length][1]; a.frisur = kl[4] || 'keine'; a.extra = kl[5] || 'keins'; a.hut = a.hals = 'keins';
        weg.push(...fanAnziehen(model, name, a, kl));
      }
      const holder = new THREE.Group(); holder.add(model); root.add(holder);
      figs.push({ model, holder, sex, r, mixer: new THREE.AnimationMixer(model), act: null });
    });
  };
  bauen(0);
  const cam = new THREE.OrthographicCamera(0, np * CW_M, rows * CH_M, 0, 0.1, 50);
  cam.position.set(0, 0, 10); cam.updateMatrixWorld(true);
  const withRT = (fn, ziel = zw) => { const prev = renderer.getRenderTarget(); renderer.setRenderTarget(ziel); try { return fn(); } finally { renderer.setRenderTarget(prev); } };
  const schritte = rows + np * ne; // je Ausführung: jedes Tier einzeln anziehen, dann jede Pose aus jedem Blickwinkel
  return {
    prepare() {
      root.updateMatrixWorld(true);
      return withRT(() => (renderer.compileAsync ? renderer.compileAsync(root, cam, scene) : Promise.resolve(renderer.compile(root, cam, scene)))).catch(() => {});
    },
    // ein Schritt je Bild: erst die Ausführung anziehen, dann eine Pose (Spalte) zeichnen; nach der letzten in den Atlas kopieren
    pose(n) {
      const b = Math.floor(n / schritte), cc = n % schritte - rows; if (cc < 0) { bauen(b, cc + rows); return; }
      const c = cc % np, e = Math.floor(cc / np), w = EBENEN[e][0] * Math.PI / 180, co = Math.cos(w), si = Math.sin(w); // Kamera neigt sich, die Figuren bleiben aufrecht (Licht stimmt)
      cam.position.set(0, 10 * si, 10 * co); cam.rotation.x = -w; cam.updateMatrixWorld(true);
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
          const yb = (rows - 1 - f.r) * CH_M + EBENEN[e][1]; f.holder.position.set((c + 0.5) * CW_M, yb * co, -yb * si);
        }
        root.updateMatrixWorld(true);
        renderer.clearDepth();
        renderer.render(scene, cam);
      });
      scene.remove(root);
      for (const o of hidden) o.visible = true;
      if (c === np - 1) { kopie.position.set(folge[b], ne - 1 - e, 0); renderer.autoClear = false; withRT(() => { if (b === 0 && e === 0) { renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); } renderer.render(kSzene, kCam); }, rt); }
      renderer.autoClear = prevAuto; renderer.setClearColor(prevClear, prevA);
    },
    count: schritte * nv,
    finish() {
      abbauen(); for (const x of weg) x.dispose(); weg = []; zw.dispose(); kopie.geometry.dispose(); kopie.material.dispose();
      return { tex: rt.texture, rt, cols, rows, W, H, zelle: [CW_M, CH_M], reihum: kt, varianten: nv, ebenen: EBENEN };
    },
    render() { for (let c = 0; c < this.count; c++) this.pose(c); return this.finish(); },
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

// Peter 02.01.2027 („mach die Umgebung und die Zuschauer eines … Designs würdig“): Licht des Platzes fürs Publikum, gemeinsam für alle Netze.
// schatten 0 = Park (dort ist der Schatten in den Boden gebacken), sonst Stärke; sonne = Richtung zum Licht; ton = Farbe des Lichts; rand = heller Saum von oben
export const PUBLIKUM = { schatten: { value: 0 }, sonne: { value: new THREE.Vector3(0.331, 0.588, -0.738) }, ton: { value: new THREE.Color(1, 1, 1) }, rand: { value: new THREE.Color(0, 0, 0) } };

// Schatten der Zuschauer: weicher Fleck unter den Füßen und ein kurzer Schlagschatten von der Sonne weg (1 Draw-Call, teilt Plätze und Sichtbarkeit)
function publikumSchatten(g, u) {
  const q = new THREE.PlaneGeometry(1, 1), s = new THREE.InstancedBufferGeometry(); s.index = q.index; s.setAttribute('position', q.attributes.position);
  for (const n of ['iPos', 'iB', 'iVis']) s.setAttribute(n, g.attributes[n]);
  s.instanceCount = g.instanceCount;
  const m = new THREE.Mesh(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uSch: PUBLIKUM.schatten, uSo: PUBLIKUM.sonne, uKn: u.uKn, uAppear: u.uAppear },
    vertexShader: `attribute vec3 iPos; attribute vec4 iB; attribute float iVis; uniform float uSch; uniform vec3 uSo; uniform vec4 uKn; varying vec2 vP; varying float vL;
      void main() {
        if (uSch <= 0.0 || iVis <= 0.0 || (uKn.w > 0.0 && uKn.z * clamp(1.3 - length(iPos.xz - uKn.xy) / (4.0 + 10.0 * uKn.z), 0.0, 1.0) > 0.3)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 w = -normalize(uSo.xz + vec2(1e-4)), n = vec2(w.y, -w.x); // Vorderseite nach oben
        vL = min(iPos.y > 0.05 ? 0.35 : 1.5, 0.95 * length(uSo.xz) / max(0.25, uSo.y)) * iB.x;
        vec2 h = vec2(0.5 * vL + 0.5 * iB.x, 0.46 * iB.x), p = position.xy * 2.0 * h;
        vP = vec2(p.x + 0.5 * vL, p.y) / iB.x; vL /= iB.x;
        vec2 o = iPos.xz + w * (p.x + 0.5 * vL * iB.x) + n * p.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(o.x, iPos.y + 0.015, o.y, 1.0);
      }`,
    fragmentShader: `uniform float uSch, uAppear; varying vec2 vP; varying float vL;
      void main() {
        float fuss = smoothstep(1.0, 0.15, length(vP / vec2(0.44, 0.36)));
        float t = clamp(vP.x / max(vL, 0.01), 0.0, 1.0), koerper = smoothstep(1.0, 0.45, length(vec2(vP.x - clamp(vP.x, 0.0, vL), vP.y) / mix(0.3, 0.42, t))) * (0.75 - 0.35 * t);
        gl_FragColor = vec4(0.05, 0.035, 0.07, max(0.75 * fuss, koerper) * uSch * uAppear);
      }` }));
  m.frustumCulled = false; m.renderOrder = 1; m.name = 'zuschauer_schatten'; return m;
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
    const pos = new Float32Array(n * 3), a = new Float32Array(n * 4), b = new Float32Array(n * 4), d = new Float32Array(n * 3);
    const nv = atlas.varianten || 1, np = atlas.cols / nv, rv = mulberry32(48); // eigener Zufallsstrom: Ausführung, Mannschaft, Statur
    spots.forEach((s, i) => {
      pos.set([s.x, s.y || 0, s.z], i * 3);
      const face = Math.atan2(-s.x * 0.8, -s.z); // Blick ungefähr zur Feldmitte
      let who = Math.floor(rnd() * atlas.rows);
      if (atlas.reihum) who = (i * 5 + 2) % atlas.rows; // n9: Tiere reihum – jede Gruppe hat fünf verschiedene (Zufallsfolge bleibt gleich)
      if (neu) who = s.art % atlas.rows;                 // Wunsch 09.12.: Nachbarn verschieden (zuschauer_plaetze.js)
      a.set([face, who, rnd() * 10, rnd() < jubel ? 1 : 0], i * 4);   // Blick, Person, Phase, Jubler (1) oder Klatscher (0)
      const gr = s.kid ? 0.66 : 0.93 + rnd() * 0.12;
      b.set([neu ? s.g : gr, rnd() < 0.5 ? 1 : -1, 0.86 + rnd() * 0.22, rnd() * 0.35], i * 4); // Größe, Spiegel, Helligkeit, Reaktionszeit
      // Ausführung: jeder fünfte ohne Kleidung, sonst abwechselnd; hinter dem Tor überwiegt eine Mannschaft, an den Seiten ist es gemischt
      const w = rv(), va = s.va ?? (nv < 3 ? 0 : w < 0.2 ? 0 : w < 0.6 ? 1 : 2), eins = 0.5 + 0.32 * Math.max(-1, Math.min(1, s.x / 12));
      d.set([va * np, rv() < eins ? 1 : 0, s.va != null ? 1 : 0.92 + 0.2 * rv()], i * 3);
    });
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 3));
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4));
    g.setAttribute('iD', new THREE.InstancedBufferAttribute(d, 3));   // erste Spalte der Ausführung, Mannschaft, Breite
    // Wunsch 09.12.: Sichtbarkeit je Zuschauer (1 = ganz, 0 = aus, dazwischen weich ausgeblendet), von update() gesetzt
    this.vis = new Float32Array(n).fill(1); this._v = new Float32Array(n);
    this.visAttr = new THREE.InstancedBufferAttribute(this.vis, 1); this.visAttr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iVis', this.visAttr);
    g.instanceCount = n;
    this.n = n; this.plaetze = neu ? spots : null; this.zelle = atlas.zelle || ZELLE.menschen;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 45);
    const eb = atlas.ebenen || [[0, 0]];
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uMap: { value: null }, uTime: { value: 0 }, uEx: { value: 0 }, uExT: { value: 99 }, uClap: { value: 0 },
      uGrid: { value: new THREE.Vector2(atlas.cols, atlas.rows * eb.length) }, uEb: { value: eb.length }, uRows: { value: atlas.rows }, uFuss: { value: new THREE.Vector3(...[0, 1, 2].map((i) => (eb[i] || [0, 0])[1])) }, uSize: { value: new THREE.Vector2(...(atlas.zelle || ZELLE.menschen)) },
      uLight: { value: new THREE.Color(1, 1, 1) }, uCalm: { value: opts.calm ? 1 : 0 }, uAppear: { value: 0 }, uHideX: { value: -1e4 }, uHideS: { value: 1 }, uKn: { value: new THREE.Vector4(0, 0, 0, -1) }, uKnH: { value: 0 },
      uTeamA: { value: new THREE.Color(TEAM_COLORS[0]) }, uTeamB: { value: new THREE.Color(TEAM_COLORS[1]) },
    }]);
    u.uMap.value = atlas.tex; u.uTon = PUBLIKUM.ton; u.uRand = PUBLIKUM.rand;
    const aa = !!opts.aa;
    this.mat = new THREE.ShaderMaterial({
      uniforms: u, fog: true, alphaToCoverage: aa, defines: aa ? { A2C: 1 } : {},
      vertexShader: `attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB; attribute vec3 iD; attribute float iVis;
        uniform float uTime, uEx, uExT, uClap, uCalm, uHideX, uHideS, uKnH; uniform vec4 uKn; uniform float uEb, uRows; uniform vec3 uFuss; uniform vec2 uGrid, uSize; uniform vec3 uTeamA, uTeamB;
        varying vec3 vTeam; varying vec2 vUv; varying float vTint; varying float vVis; varying vec2 vK;
        #include <fog_pars_vertex>
        void main() {
          if (iPos.x * uHideS < uHideX || iVis <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // (W2: uHideS = −1 → hinter dem rechten Tor; Wunsch 09.12.: iVis)
          vVis = iVis;
          vec3 tc = cameraPosition - iPos; float hoehe = atan(tc.y - 0.9, length(tc.xz)); tc.y = 0.0; tc = normalize(tc + vec3(1e-4, 0.0, 0.0));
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
          if (front && !clap && uCalm < 0.5 && fract(uTime * 0.03 + ph * 0.53) > 0.955) pose = 3.0; // ab und zu winkt jemand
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
          // Blick von oben: Ebene zum Höhenwinkel, die aufrechte Tafel um 1/cos gestreckt (im Bild unverzerrt, Tiefe bleibt die eines stehenden Körpers)
          float ebene = uEb < 1.5 || dreh != 0.0 ? 0.0 : step(0.244, hoehe + (fract(ph * 2.3) - 0.5) * 0.06) + step(0.698, hoehe + (fract(ph * 2.3) - 0.5) * 0.06);
          float fuss = ebene < 0.5 ? 0.0 : ebene < 1.5 ? uFuss.y : uFuss.z, hw = ebene < 0.5 ? 0.0 : min(hoehe, 1.08), streck = 1.0 / cos(hw);
          float cell = (iA.y + ebene * uRows) * uGrid.x + iD.x + pose; vTeam = iD.y < 0.5 ? uTeamA : uTeamB;
          float col = mod(cell, uGrid.x), row = floor(cell / uGrid.x + 0.001);
          vec2 sz = uSize * iB.x;
          vec3 right = vec3(tc.z, 0.0, -tc.x);
          vec2 q = vec2((position.x + sway) * sz.x * iD.z, (position.y * sz.y - fuss * iB.x) * streck);
          if (dreh != 0.0) { float mh = 0.42 * sz.y, s = sin(dreh), c = cos(dreh); q.y -= mh; q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); q.y += mix(mh, 0.3 * sz.x, abs(s)); } // um die Körpermitte, liegend flach am Boden
          vec3 p = iPos + flug + right * q.x + vec3(0.0, q.y + jump, 0.0);
          if (ebene > 0.5 && position.y < 0.5) p += (tc + vec3(0.0, tan(hw), 0.0)) * (0.02 - q.y) / tan(hw); // Füße vor der Körpermitte: auf dem Sehstrahl bis knapp über den Boden
          float ux = iB.y > 0.0 ? uv.x : 1.0 - uv.x;
          vUv = vec2((col + ux) / uGrid.x, (uGrid.y - 1.0 - row + uv.y) / uGrid.y);
          vTint = iB.z; vK = vec2(uv.y, 0.02 / uGrid.y);
          vec4 mvPosition = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uLight, uTon, uRand; uniform float uAppear; varying vec2 vK; varying vec3 vTeam; varying vec2 vUv; varying float vTint; varying float vVis;
        #include <fog_pars_fragment>
        void main() {
          float sicht = min(uAppear, vVis);  // sanft einblenden (Wunsch 09.12.: vVis 0 = ausgeblendet, siehe zuschauer_plaetze.js)
          if (sicht < 1.0 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > sicht) discard;
          vec4 c = texture2D(uMap, vUv);
          c.rgb /= max(c.a, 0.02);                                   // Kanten aus dem Atlas ohne dunklen Saum
          float hell = max(c.r, c.b), fan = smoothstep(0.35, 0.75, (min(c.r, c.b) - c.g) / max(hell, 0.004)); c.rgb = mix(c.rgb, vTeam * min(hell, 1.4), fan); // Fanartikel: Magenta → Mannschaftsfarbe
          float saum = clamp(c.a - texture2D(uMap, vUv + vec2(0.0, vK.y)).a, 0.0, 1.0);   // Oberkante: Licht von hinten oben
          c.rgb = c.rgb * uTon * mix(0.7, 1.0, smoothstep(0.02, 0.3, vK.x)) + uRand * saum * (0.35 + c.rgb);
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
    this.boden = publikumSchatten(g, u); this.mesh.add(this.boden);
    this.ex = 0; this.exT = 99; this.clap = 0; this.t = 0;
  }
  // Tor: alle jubeln (Jubler hüpfen mit erhobenen Armen, die anderen klatschen), klingt in ~6 s ab
  goal() { this.ex = 1; this.exT = 0; }
  // Wunsch 09.12.: nur die ersten n zeichnen (niedrigste Grafikstufe; die Reihenfolge der Plätze ist rundum gemischt)
  setCount(n) { this.mesh.geometry.instanceCount = this.boden.geometry.instanceCount = Math.max(0, Math.min(this.n, n)); }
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
    const u = this.mat.uniforms; u.uTeamA.value.setHex(TEAM_COLORS[0]); u.uTeamB.value.setHex(TEAM_COLORS[1]);
    u.uTime.value = this.t; u.uEx.value = this.ex; u.uExT.value = this.exT; u.uClap.value = this.clap;
  }
}
