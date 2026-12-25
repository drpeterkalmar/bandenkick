// Optik 3, Teil „kulisse“: Himmel, Park-Kulisse und Blumenwiese nach der Bildidee in stil.js.
//   Himmel   gerechneter Verlauf mit Sonnenhof und Wolken statt des bewölkten Himmelsfotos; abends Dämmerung mit Nachglühen
//   Bäume    dichter Baumring (30–75 m) hinter der bestehenden Anlage, im Dunst gestaffelt – Menü, Wiederholung, Zoom
//   Hecke    Heckenband an beiden Längsseiten (nur in der Spielansicht: dort kann sie nie vor dem Feld stehen,
//            im Menü-Rundflug stünde sie zwischen Kamera und Käfig)
//   Blumen   Blumeninseln in der Wiese um den Käfig (ein Draw-Call, Punkte), nie auf Weg, Sockel oder Trampelpfad
// Schnittstelle: bauen(ctx), licht(ctx, modus), update(ctx, dt, info) wie die anderen Teile.
import { STIL, OPTIK3, LATERNEN } from './stil.js';

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const HIMMEL_VS = `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const HIMMEL_FS = `uniform vec3 uTop, uHor, uSunCol, uSunDir, uNTop, uNHor, uBoden, uNBoden; uniform float uNight, uT; varying vec3 vDir;
  float o3h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float o3n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(o3h(i), o3h(i + vec2(1.0, 0.0)), f.x), mix(o3h(i + vec2(0.0, 1.0)), o3h(i + vec2(1.0, 1.0)), f.x), f.y); }
  float o3fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * o3n(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; } return s; }
  void main(){
    vec3 d = normalize(vDir), L = normalize(uSunDir);
    float h = max(d.y, 0.0), sn = max(dot(d, L), 0.0);
    vec3 day = mix(uHor, uTop, pow(smoothstep(0.0, 0.7, h), 0.62));
    day = mix(day, vec3(1.0, 0.84, 0.62), (1.0 - smoothstep(0.0, 0.3, h)) * sn * sn * 0.5);       // warmer Horizont zur Sonne hin
    day += uSunCol * (pow(sn, 8.0) * 0.22 + pow(sn, 64.0) * 0.5 + pow(sn, 1200.0) * 5.0);          // Hof und Scheibe
    vec2 cp = d.xz / (d.y + 0.2) * 1.5 + vec2(uT * 0.004, 0.0);
    float cl = smoothstep(0.48, 0.76, o3fbm(cp)) * smoothstep(0.03, 0.24, d.y);
    float dicht = smoothstep(0.48, 0.8, o3fbm(cp + L.xz * 0.14));                                   // Dichte zur Sonne hin → Schattenseite
    vec3 wolke = mix(vec3(1.0, 0.94, 0.84), vec3(0.60, 0.65, 0.78), dicht * 0.85) * (1.0 + 0.5 * pow(sn, 5.0));
    day = mix(day, wolke, cl * 0.88);
    vec3 night = mix(uNHor * 0.55, uNTop, pow(smoothstep(0.0, 0.55, h), 0.55));
    vec2 sxz = normalize(L.xz + vec2(1e-4)), dxz = normalize(d.xz + vec2(1e-4));
    night += uNHor * pow(max(dot(dxz, sxz), 0.0), 3.0) * (1.0 - smoothstep(0.0, 0.32, h)) * 0.9;   // Nachglühen in Sonnenrichtung
    night = mix(night, night * 0.5 + vec3(0.07, 0.045, 0.06) * (0.4 + pow(max(dot(dxz, sxz), 0.0), 2.0)), cl * 0.75);
    vec2 sg = floor(d.xz / (d.y + 0.35) * 220.0);
    night += vec3(0.75, 0.8, 1.0) * step(0.9975, o3h(sg)) * smoothstep(0.25, 0.6, h) * (1.0 - cl);  // ein paar Sterne im Zenit
    vec3 c = mix(day, night, uNight);
    c = mix(c, mix(uBoden, uNBoden, uNight), smoothstep(0.0, -0.04, d.y));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const BLUMEN_VS = `attribute vec4 aCol; uniform float uPx, uT; varying vec4 vC;
  #include <fog_pars_vertex>
  void main(){
    vec3 p = position; p.x += sin(uT * 1.4 + position.z * 2.3 + position.x) * 0.018;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aCol.a * uPx / max(0.1, -mvPosition.z), 1.0, 48.0);
    vC = aCol;
    #include <fog_vertex>
  }`;
const BLUMEN_FS = `uniform vec3 uLight; varying vec4 vC;
  #include <fog_pars_fragment>
  void main(){
    vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q);
    if (r > 1.0) discard;
    vec3 c = vC.rgb * (0.72 + 0.28 * (1.0 - r));
    c = mix(c, vec3(1.0, 0.78, 0.12), step(r, 0.1) * step(0.5, vC.g) * step(0.5, vC.b));           // gelbe Mitte bei hellen Blüten
    gl_FragColor = vec4(c * uLight, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
const HOF_VS = `uniform float uPx; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(1.7 * uPx / max(0.1, -mv.z), 2.0, 220.0); }`;
const HOF_FS = `void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float a = pow(1.0 - r, 2.5);
    gl_FragColor = vec4(vec3(1.0, 0.66, 0.30) * a * 0.9, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// Blütenfarben (linear): Margerite, Butterblume, Klee rosa, Glockenblume, Mohn
const BLUETEN = [[0.95, 0.95, 0.88], [1.0, 0.72, 0.05], [0.95, 0.35, 0.55], [0.42, 0.36, 0.95], [0.9, 0.08, 0.05]];

function plakate(T, vorlage, mat, items) {
  const g = new T.InstancedBufferGeometry();
  g.index = vorlage.index; g.setAttribute('position', vorlage.attributes.position); g.setAttribute('uv', vorlage.attributes.uv);
  const n = items.length, pos = new Float32Array(n * 3), size = new Float32Array(n * 2), cell = new Float32Array(n * 4), misc = new Float32Array(n * 4);
  items.forEach((it, i) => { pos.set([it.x, it.y || 0, it.z], i * 3); size.set([it.w, it.h], i * 2); cell.set(it.cell, i * 4); misc.set([it.phase || 0, it.mirror || 1, it.tint || 1, it.sway || 0], i * 4); });
  g.setAttribute('iPos', new T.InstancedBufferAttribute(pos, 3)); g.setAttribute('iSize', new T.InstancedBufferAttribute(size, 2));
  g.setAttribute('iCell', new T.InstancedBufferAttribute(cell, 4)); g.setAttribute('iMisc', new T.InstancedBufferAttribute(misc, 4));
  g.instanceCount = n;
  const m = new T.Mesh(g, mat); m.frustumCulled = false;
  return m;
}
const zellen = (mesh, n) => { const a = mesh.geometry.attributes.iCell.array, out = []; for (let i = 0; i < n && i * 4 + 3 < a.length; i++) out.push([a[i * 4], a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]]); return out; };

export function bauen(ctx) {
  if (!ctx.scene || !ctx.THREE) return null;
  const T = ctx.THREE, st = { ok: true, t: 0 }, R = rng(31), cage = ctx.cage || { hx: 12, hz: 7.5, gD: 1 };
  // --- Himmel ---
  const U = {
    uTop: { value: new T.Color(...STIL.tag.himmelOben) }, uHor: { value: new T.Color(...STIL.tag.himmelHorizont) }, uSunCol: { value: new T.Color(...STIL.tag.sonneFarbe) },
    uSunDir: { value: new T.Vector3(...STIL.tag.sonne).normalize() }, uNTop: { value: new T.Color(...STIL.abend.himmelOben) }, uNHor: { value: new T.Color(...STIL.abend.himmelHorizont) },
    uBoden: { value: new T.Color(...STIL.tag.dunst) }, uNBoden: { value: new T.Color(...STIL.abend.dunst) }, uNight: { value: 0 }, uT: { value: 0 },
  };
  const himmel = new T.Mesh(new T.SphereGeometry(880, 48, 24), new T.ShaderMaterial({ uniforms: U, vertexShader: HIMMEL_VS, fragmentShader: HIMMEL_FS, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  himmel.frustumCulled = false; himmel.renderOrder = -1; himmel.name = 'o3_himmel';
  ctx.scene.add(himmel); st.himmel = himmel; st.U = U;
  if (ctx.sky) ctx.sky.visible = false;

  // Spätsommer im Park: die fallenden Herbstblätter entfallen (jeder Bildprüfer las sie im Standbild als Bildfehler)
  const sch = ctx.deko && ctx.deko.schoen;
  if (sch && sch.blaetter) { ctx.scene.remove(sch.blaetter.mesh); sch.blaetter = null; }
  const env = ctx.deko && ctx.deko.env;
  if (env && env.trees && env.bushes) {
    const mat = env.trees.material, vorlage = env.trees.geometry;
    // --- Baumring: füllt die Lücken der Anlage, drei Reihen, hinten höher; Menü-Rundflug (R ≤ 26,5 m) bleibt frei ---
    const bz = zellen(env.trees, 27), baeume = [];
    if (bz.length) {
      for (let i = 0; i < 120; i++) {
        const a = R() * Math.PI * 2, reihe = i % 3, r = 33 + reihe * 13 + R() * 11, h = 10 + reihe * 2.5 + R() * 7;
        baeume.push({ x: Math.cos(a) * r * 1.18, z: Math.sin(a) * r, w: h * 0.5, h, cell: bz[Math.floor(R() * bz.length)], phase: R() * 6.28, mirror: R() < 0.5 ? 1 : -1, tint: 0.8 + R() * 0.25, sway: 0.08 });
      }
      const ring = plakate(T, vorlage, mat, baeume); ring.name = 'o3_baumring';
      ctx.scene.add(ring); st.ring = ring; if (env.plakate) env.plakate.push(ring);
    }
    // --- Hecke an den Längsseiten (hinter dem Sockel, vor den Zuschauern), Lücke am Ausgangsweg ---
    const hz4 = zellen(env.bushes, 4), hecke = [];
    if (hz4.length >= 3) {
      const zH = cage.hz + 3.3, x0 = -(cage.hx + cage.gD + 1.5), x1 = cage.hx + cage.gD + 1.5;
      for (const s of [-1, 1]) for (let x = x0; x <= x1; x += 1.25 + R() * 0.5) {
        if (s > 0 && x > 2.2 && x < 6.6) continue;                              // Ausgangsweg
        const h = 1.25 + R() * 0.45, art = R() < 0.62 ? 1 : R() < 0.5 ? 0 : 2;  // meist Hecke, dazwischen Büsche
        hecke.push({ x, y: -0.05, z: s * (zH + (R() - 0.5) * 0.5), w: h * 2, h, cell: hz4[art], phase: R() * 6.28, mirror: R() < 0.5 ? 1 : -1, tint: 0.82 + R() * 0.22, sway: 0.03 });
      }
      const m = plakate(T, vorlage, mat, hecke); m.name = 'o3_hecke'; m.visible = false;
      ctx.scene.add(m); st.hecke = m; if (env.plakate) env.plakate.push(m);
    }
  }
  // --- Blumeninseln ---
  let maske = null;
  try { const cv = env && env.detail && env.detail.canvas; if (cv) maske = { d: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height }; } catch (e) { maske = null; }
  const frei = (x, z) => {
    if (Math.abs(x) < 15.3 && Math.abs(z) < 9.5) return false;                 // Betonsockel um den Käfig
    if (!maske) return true;
    const i = Math.round((x + 40) / 80 * maske.w), j = Math.round((z + 30) / 60 * maske.h);
    if (i < 0 || j < 0 || i >= maske.w || j >= maske.h) return true;
    const k = (j * maske.w + i) * 4;
    return maske.d[k] < 40 && maske.d[k + 1] < 40;                              // weder Pflaster noch Kies/Trampelpfad
  };
  const P = [], C = [];
  for (let n = 0; n < 150; n++) {
    const nah = n < 110, cx = (R() * 2 - 1) * (nah ? 22 : 36), cz = (R() * 2 - 1) * (nah ? 15.5 : 27);
    if (!frei(cx, cz)) continue;
    const art = Math.floor(R() * BLUETEN.length), rad = 0.5 + R() * 1.3, anz = 14 + Math.floor(R() * 30);
    for (let i = 0; i < anz; i++) {
      const a = R() * 6.283, r = rad * Math.sqrt(R()), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8;
      if (!frei(x, z)) continue;
      const b = BLUETEN[R() < 0.85 ? art : Math.floor(R() * BLUETEN.length)], hell = 0.8 + R() * 0.3;
      P.push(x, 0.1 + R() * 0.1, z); C.push(b[0] * hell, b[1] * hell, b[2] * hell, 0.12 + R() * 0.09);
    }
  }
  if (P.length) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(C, 4));
    const BU = T.UniformsUtils.merge([T.UniformsLib.fog, { uPx: { value: 400 }, uT: { value: 0 }, uLight: { value: new T.Color(1, 1, 1) } }]);
    const blumen = new T.Points(g, new T.ShaderMaterial({ uniforms: BU, vertexShader: BLUMEN_VS, fragmentShader: BLUMEN_FS, fog: true }));
    blumen.frustumCulled = false; blumen.name = 'o3_blumen';
    ctx.scene.add(blumen); st.blumen = blumen; st.BU = BU; st.anzahl = P.length / 3;
  }
  // --- Laternen am Heckenrand: Mast und Kugel (je ein Draw-Call), abends warmer Lichthof (Punkte) ---
  if (LATERNEN.length) {
    const n = LATERNEN.length, M = new T.Matrix4(), hp = [];
    const mast = new T.InstancedMesh(new T.CylinderGeometry(0.04, 0.06, 3.0, 6), new T.MeshStandardMaterial({ color: 0x1b2723, roughness: 0.6, metalness: 0.3 }), n);
    const kugel = new T.InstancedMesh(new T.SphereGeometry(0.17, 10, 8), new T.MeshBasicMaterial({ color: 0xd9d6cc }), n);
    LATERNEN.forEach(([x, z], i) => { mast.setMatrixAt(i, M.makeTranslation(x, 1.5, z)); kugel.setMatrixAt(i, M.makeTranslation(x, 3.12, z)); hp.push(x, 3.12, z); });
    mast.name = 'o3_laternen'; kugel.name = 'o3_laternenlicht'; mast.frustumCulled = kugel.frustumCulled = false;
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(hp, 3));
    const HU = { uPx: { value: 400 } };
    const hof = new T.Points(hg, new T.ShaderMaterial({ uniforms: HU, vertexShader: HOF_VS, fragmentShader: HOF_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    hof.frustumCulled = false; hof.visible = false; hof.name = 'o3_laternenhof';
    ctx.scene.add(mast, kugel, hof); st.lat = { mast, kugel, hof, HU };
  }
  return st;
}

export function licht(ctx, modus) {
  const st = ctx.teile && ctx.teile.kulisse; if (!st || !st.ok) return;
  const abend = modus === 'abend';
  st.U.uNight.value = abend ? 1 : 0;
  if (ctx.sky) ctx.sky.visible = false;
  // Blumen: tags im warmen Sonnenlicht, abends in der Dämmerung gedämpft und kühl
  if (st.BU) st.BU.uLight.value.setRGB(...(abend ? [0.07, 0.09, 0.16] : [1.0, 0.93, 0.8]));
  if (st.lat) { st.lat.kugel.material.color.setRGB(...(abend ? [3.2, 2.1, 0.9] : [0.72, 0.70, 0.64])); st.lat.hof.visible = abend; }
  // Hecken und Bäume: abends blaue Silhouetten statt Schwarz (deko.setLicht hat sie gerade auf 20 % gestellt)
  const tm = ctx.deko && ctx.deko.env && ctx.deko.env.trees && ctx.deko.env.trees.material;
  if (tm && tm.uniforms && tm.uniforms.uLight && abend) { tm.uniforms.uLight.value.setRGB(0.26, 0.36, 0.62); tm.uniforms.uDesat.value = 0.3; }
}

export function update(ctx, dt, info) {
  const st = ctx.teile && ctx.teile.kulisse; if (!st || !st.ok) return;
  st.t += dt || 0;
  st.U.uT.value = st.t;
  if (st.hecke) st.hecke.visible = !!(info && info.inGame);
  if (st.ring) st.ring.visible = !(info && info.inGame) || (OPTIK3.kam === 'tv' && info.modus !== 'hoch');   // Spielansicht: Fernes ist nie im Bild, außer mit der flachen TV-Kamera
  if (st.BU) {
    st.BU.uT.value = ctx.reduceMotion ? 0 : st.t;
    const cam = info && info.cam, el = ctx.renderer && ctx.renderer.domElement;
    if (cam && el) { st.BU.uPx.value = el.height * (info.pxK || 1) * 0.5 / Math.tan((cam.fov || 46) * Math.PI / 360); if (st.lat) st.lat.HU.uPx.value = st.BU.uPx.value; }
  }
}
