// Optik 3, Teil „fell“: Flausch der Kuscheltiere im Gegenlicht.
//   Glühen   Flächen, die zum Licht zeigen und schräg zur Kamera stehen (Scheitel, Ohren, Schultern, Rücken), leuchten warm;
//            hängt am gemeinsamen Plüsch-Material (avatars.js, ein Shader für alle Tiere), kein zusätzlicher Draw-Call
//   Hülle    eine zweite, um 4 cm aufgeblasene Haut je Tier zeichnet nur den Saum AUSSERHALB des Umrisses (Rückseiten, additiv,
//            strähnig aufgelöst) – der Flausch-Rand, der bei 50 Pixel Figurenhöhe im Material allein unter einem Pixel bliebe.
//            Kostet einen Draw-Call je Tier-Mesh. Im Foto (915 × 412, Pixeldichte 1) war sie nicht zu erkennen, deshalb steht sie
//            nur als Versuch bereit: ?o3huelle=1 schaltet sie ein. ?o3=-fell nimmt das ganze Teil weg.
// Schnittstelle: bauen(ctx), licht(ctx, modus), update(ctx, dt, info) wie die anderen Teile.
import { STIL } from './stil.js';

const RAND_TAG = 3.6, RAND_ABEND = 2.4, FUELL = 0.05, HUELLE_DICK = 0.04, HUELLE_STARK = 0.3;
// Krone: alle Fellflächen, die zum Licht zeigen (Scheitel, Ohren, Schultern), bekommen einen warmen Zuschlag – unabhängig vom
// Blickwinkel. Der reine Randsaum ist bei 50 Pixel Figurenhöhe unter einem Pixel breit und im Spielbild nicht zu sehen.
const KRONE = 0.3;

function plueschMaterial(ctx) {
  let mat = null;
  for (const f of ctx.figs || []) {
    if (!f || !f.root) continue;
    f.root.traverse((o) => { if (!mat && o.material && o.material.name === 'plush_body') mat = o.material; });
    if (mat) break;
  }
  return mat;
}

function huellen(ctx, T, U) {
  const mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.BackSide, fog: false });
  mat.name = 'o3_flausch';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uO3Dick; varying vec3 vO3N; varying vec3 vO3P;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vO3N = normalize(transformedNormal); vO3P = position;
      mvPosition.xyz += vO3N * uO3Dick; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uO3Sun, uO3Rand; uniform float uO3Huelle; varying vec3 vO3N; varying vec3 vO3P;
      float o3hash(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float o3s = smoothstep(-0.35, 0.55, dot(normalize(vO3N), normalize(uO3Sun)));     // nur die Lichtseite leuchtet
        float o3n = 0.5 * o3hash(vO3P * 260.0) + 0.5 * o3hash(vO3P * 97.0 + 7.3);         // Strähnen statt glatter Linie
        diffuseColor.rgb = uO3Rand * uO3Huelle * o3s * (0.3 + 0.7 * o3n); }`);
  };
  mat.customProgramCacheKey = () => 'o3flausch';
  const liste = [];
  for (const f of ctx.figs || []) {
    if (!f || !f.root) continue;
    const quellen = [];
    f.root.traverse((o) => { if (o.isSkinnedMesh && o.material && o.material.name === 'plush_body') quellen.push(o); });
    for (const m of quellen) {
      const h = new T.SkinnedMesh(m.geometry, mat);
      h.bind(m.skeleton, m.bindMatrix); h.bindMode = m.bindMode;
      h.position.copy(m.position); h.quaternion.copy(m.quaternion); h.scale.copy(m.scale);
      h.frustumCulled = m.frustumCulled; h.castShadow = false; h.receiveShadow = false; h.renderOrder = 2; h.name = 'o3_flausch';
      h.userData.quelle = m;
      m.parent.add(h); liste.push(h);
    }
  }
  return liste;
}

export function bauen(ctx) {
  if (!ctx.scene || !ctx.THREE) return null;
  const T = ctx.THREE, mat = plueschMaterial(ctx);
  if (!mat) return { ok: false };
  const U = { uO3Sun: { value: new T.Vector3(0, 1, 0) }, uO3Rand: { value: new T.Color(1, 0.9, 0.7) }, uO3Fuell: { value: FUELL }, uO3Krone: { value: KRONE }, uO3Dick: { value: HUELLE_DICK }, uO3Huelle: { value: HUELLE_STARK } };
  const alt = mat.onBeforeCompile, altKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (alt) alt(sh, r);
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uO3Sun, uO3Rand; uniform float uO3Fuell, uO3Krone;')
      .replace('#include <aomap_fragment>', `{ vec3 o3V = normalize(vViewPosition), o3L = normalize(uO3Sun);
        float o3r = 1.0 - clamp(dot(normal, o3V), 0.0, 1.0);
        float o3back = clamp(0.5 - 0.5 * dot(o3L, o3V), 0.0, 1.0);          // 1 = Licht kommt von hinter der Figur
        float o3seite = smoothstep(-0.25, 0.5, dot(normal, o3L));           // Rand leuchtet nur auf der Lichtseite
        float o3f = texture2D(uFell, vRest.xy * 34.0).b * 0.5 + texture2D(uFell, vRest.zy * 34.0).b * 0.5;   // Fasern: strähnig, nicht glatt
        float o3k = (pow(o3r, 1.2) * smoothstep(0.0, 0.7, dot(normal, o3L)) + 0.6 * pow(o3r, 3.0) * o3seite) * (0.25 + 0.75 * o3back) * (0.6 + 0.8 * o3f);
        o3k += uO3Krone * smoothstep(0.15, 0.85, dot(normal, o3L)) * (0.6 + 0.8 * o3f) * clamp(1.0 - 0.95 * dot(diffuseColor.rgb, vec3(0.333)), 0.0, 1.0);   // helles Fell bekommt fast nichts (weiße Köpfe fraßen abends aus)
        reflectedLight.directDiffuse *= mix(1.0, 0.8 + 0.4 * o3f, plFell);
        // gedeckelt (weiße Köpfe fraßen sonst aus); dunkle Pfoten und Stiefel bekommen keinen braunen Hof
        totalEmissiveRadiance += min(plFell * o3k * uO3Rand * mix(diffuseColor.rgb, vec3(1.0), 0.3), vec3(0.9)) * smoothstep(0.0, 0.08, dot(diffuseColor.rgb, vec3(0.333)));
        reflectedLight.indirectDiffuse += plFell * uO3Fuell * diffuseColor.rgb * (1.0 - 0.6 * o3r); }
      #include <aomap_fragment>`);
  };
  mat.customProgramCacheKey = () => altKey + 'o3';
  mat.needsUpdate = true;
  const st = { ok: true, U, v: new T.Vector3(), huellen: [] };
  // Flausch-Hülle nur auf Wunsch (?o3huelle=1) und ab Stufe 1
  if (ctx.qs && ctx.qs.get && ctx.qs.get('o3huelle') === '1' && !(ctx.quality && ctx.quality.level < 1)) st.huellen = huellen(ctx, T, U);
  return st;
}

export function licht(ctx, modus) {
  const st = ctx.teile && ctx.teile.fell; if (!st || !st.ok) return;
  const abend = modus === 'abend', S = STIL[abend ? 'abend' : 'tag'];
  const c = abend ? S.flutFarbe : S.sonneFarbe, k = abend ? RAND_ABEND : RAND_TAG;
  st.U.uO3Rand.value.setRGB(c[0] * k, c[1] * k, c[2] * k);
}

export function update(ctx, dt, info) {
  const st = ctx.teile && ctx.teile.fell; if (!st || !st.ok) return;
  const s = ctx.sun, cam = info && info.cam;
  if (!s || !cam) return;
  // Lichtrichtung (zur Lichtquelle) im Blickraum; die Schattenkamera verschiebt Sonne und Ziel gemeinsam, die Richtung bleibt
  st.v.copy(s.position).sub(s.target.position).normalize().transformDirection(cam.matrixWorldInverse);
  st.U.uO3Sun.value.copy(st.v);
  for (const h of st.huellen) h.visible = h.userData.quelle.visible;   // folgt dem Ausblenden der Figur (Culling)
}
