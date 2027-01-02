// Optik 3, Teil „fell“: die Kuscheltiere im Gegenlicht – sie sollen wie Stofftiere aussehen, nicht wie Vinyl.
// Befund aus der Nahaufnahme gegen 0.14.1 (Peter 02.12.: „die lieben Plüschtiere sind weg“): im Gegenlicht lag die Seite zur Kamera
// nur im blauen Himmelslicht (braune Pfoten wurden schwarzblau, Weiß graublau), die kräftige Sonne brannte helle Stellen aus, und der
// leuchtende Randsaum samt Bloom las sich als Glanz. Deshalb jetzt wie beim Gegenlicht-Foto mit Reflektor:
//   neutral    das Himmelslicht verliert auf Fell und Leibchen seinen Farbstich – Stofffarben bleiben Stofffarben
//   aufheller  weiches, leicht warmes Licht aus Richtung der Kamera – die Seite, die man sieht, ist hell und matt
//   weich      die Sonne trifft den Stoff gedämpft (Stoff streut), helle Schnauzen fressen nicht aus
// Kein leuchtender Rand mehr. Hängt am gemeinsamen Plüsch-Material (avatars.js, ein Shader für alle Tiere) und an den Leibchen;
// kein zusätzlicher Draw-Call. ?o3=-fell nimmt das Teil weg.
//   Hülle      nur als Versuch (?o3huelle=1): eine zweite, um 4 cm aufgeblasene Haut je Tier zeichnet einen Saum AUSSERHALB des
//              Umrisses (Rückseiten, additiv). Kostet einen Draw-Call je Tier-Mesh; im Foto bei 50 Pixel Figurenhöhe nicht zu erkennen.
// Schnittstelle: bauen(ctx), licht(ctx, modus), update(ctx, dt, info) wie die anderen Teile.
import { STIL } from './stil.js';

// je Licht: neutral 0–1 (Farbstich des Himmelslichts weg), Aufheller, Sonne auf Stoff ×, ton = Farbe des entfärbten Himmelslichts und
// des Aufhellers, matt = [Sättigung des Stoffs, Glanz ×, Deckel für den Randschimmer aus avatars.js (dort 4: bei Sonne 5 ein Lichtsaum)]
const TAG = { neutral: 0.85, fuell: 0.2, direkt: 0.5, ton: [0.95, 0.97, 1.0], matt: [0.9, 0.2, 0.8] };
const ABEND = { neutral: 0.8, fuell: 0.2, direkt: 0.75, ton: [1.0, 0.98, 0.94], matt: [0.93, 0.3, 1.2] };
const RAND_TAG = 3.6, RAND_ABEND = 2.4, HUELLE_DICK = 0.04, HUELLE_STARK = 0.3;   // nur für die Hülle

// Plüsch: seit 31.12. hat jede Figur ihr eigenes Material (Fellfarbe, Ruß), der Shader bleibt derselbe. Läuft wie bei den Leibchen bei jedem
// Bild mit und rüstet nur neue Figuren nach (Peter 02.01.2027: weitere Tiere derselben Art kommen erst im Spiel dazu).
function plueschPflegen(ctx, st) {
  for (const f of ctx.figs || []) {
    const mat = f && f.kopfPunkte && f.kopfPunkte.material;
    if (!mat || mat.name !== 'plush_body' || st.pluesch.has(mat)) continue;
    st.pluesch.add(mat); st.plueschN++;
    const alt = mat.onBeforeCompile, altKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.onBeforeCompile = (sh, r) => {
      if (alt) alt(sh, r);
      Object.assign(sh.uniforms, st.U);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', KOPF)
        .replace('min(plIrr, vec3(4.0))', 'min(plIrr, vec3(uO3Matt.z))')   // Randschimmer aus avatars.js deckeln
        .replace('#include <aomap_fragment>', stoffLicht('plFell', 'texture2D(uFell, vRest.xy * 34.0).b * 0.5 + texture2D(uFell, vRest.zy * 34.0).b * 0.5', 'texture2D(uFell, vRest.xy * 7.0).b * 0.5 + texture2D(uFell, vRest.zy * 7.0).b * 0.5'));
    };
    mat.customProgramCacheKey = () => altKey + 'o3b';
    mat.needsUpdate = true;
  }
}
// Leibchen (avatars.js: f.bib, je Figur ein eigenes Material; Zufallsteams können es zur Laufzeit ersetzen): derselbe Aufheller,
// damit Rumpf und Fell zusammenpassen. Läuft bei jedem Bild über die sechs Figuren und rüstet nur neue Materialien nach.
function leibchenPflegen(ctx, st) {
  for (const f of ctx.figs || []) {
    const lm = f && f.bib && f.bib.material;
    if (!lm || st.leibchen.has(lm)) continue;
    st.leibchen.add(lm);
    const altL = lm.onBeforeCompile, keyL = lm.customProgramCacheKey ? lm.customProgramCacheKey() : '';
    lm.onBeforeCompile = (sh, r) => {
      if (altL) altL(sh, r);
      Object.assign(sh.uniforms, st.U);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', KOPF).replace('#include <aomap_fragment>', stoffLicht('1.0', '0.5', '0.5'));
    };
    lm.customProgramCacheKey = () => keyL + 'o3leib';
    lm.needsUpdate = true; st.leibchenN++;
  }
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

// Licht auf Stoff: steht nach den Lichtern der Szene (und nach dem Plüsch-Randschimmer aus avatars.js) vor <aomap_fragment>.
// stoff = GLSL-Ausdruck für den Stoff-Anteil 0–1 (Knopfaugen = 0 bleiben glänzend), faser = GLSL-Ausdruck für die Faser-Helligkeit 0–1,
// strich = GLSL-Ausdruck 0–1 für den Flor-Strich (gröbere Fasern: große Flächen wirken nicht einfarbig glatt).
// uO3Stoff = (neutral, Aufheller, Sonne ×), uO3Ton = Farbe des Aufhellers, uO3Matt = (Sättigung, Glanz ×, Deckel des Randschimmers).
const stoffLicht = (stoff, faser, strich) => `{ vec3 o3V = normalize(vViewPosition);
        float o3s = ${stoff}, o3f = ${faser};
        vec3 o3A = max(diffuseColor.rgb, vec3(0.02));
        vec3 o3I = reflectedLight.indirectDiffuse / o3A;                                                 // Himmelslicht ohne Stofffarbe …
        vec3 o3Ind = mix(o3I, vec3(dot(o3I, vec3(0.3333))) * uO3Ton, o3s * uO3Stoff.x) * o3A;            // … entfärbt
        float o3Up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        o3Ind *= mix(1.0, 0.5 + 0.65 * (o3Up * 0.5 + 0.5), o3s);                                         // oben heller, unten dunkler: Form wie unter freiem Himmel
        float o3K = 0.45 + 0.55 * clamp(dot(normal, o3V), 0.0, 1.0);                                     // Aufheller von der Kamera
        vec3 o3Flor = diffuseColor.rgb / (dot(diffuseColor.rgb, vec3(0.3333)) + 0.05);                   // Flor: dunkler Stoff wird nie schwarz
        o3Ind += o3s * uO3Stoff.y * uO3Ton * (diffuseColor.rgb * o3K * (0.86 + 0.28 * o3f) + 0.35 * o3Flor);
        vec3 o3Dir = reflectedLight.directDiffuse * mix(1.0, uO3Stoff.z * (0.84 + 0.32 * o3f), o3s);     // Sonne gedämpft, strähnig
        // Ausgleich nach Stoffhelligkeit: dunkler Stoff (brauner Teddy, Pfoten) bekommt mehr Licht, heller und satter (Orange, Weiß) weniger –
        // sonst säuft Braun ab, während Orange anschlägt. Die Schattierung bleibt dabei erhalten (kein Abflachen der Lichter).
        float o3Hell = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float o3Aus = mix(1.0, mix(1.4, 0.82, smoothstep(0.08, 0.7, o3Hell)) * (0.93 + 0.14 * ${strich}), o3s);
        o3Dir *= o3Aus; o3Ind *= o3Aus;
        vec3 o3Sum = o3Dir + o3Ind; float o3M = max(o3Sum.r, max(o3Sum.g, o3Sum.b));                     // nur ganz oben: weich auslaufen statt anschlagen
        float o3Q = mix(1.0, o3M > 0.6 ? (0.6 + (o3M - 0.6) / (1.0 + (o3M - 0.6) / 0.22)) / o3M : 1.0, o3s);
        o3Dir *= o3Q; o3Ind *= o3Q;
        float o3Satt = mix(1.0, uO3Matt.x, o3s);                                                         // Stoff ist matt: etwas weniger satt, kaum Glanz
        reflectedLight.directDiffuse = mix(vec3(dot(o3Dir, vec3(0.3, 0.59, 0.11))), o3Dir, o3Satt);
        reflectedLight.indirectDiffuse = mix(vec3(dot(o3Ind, vec3(0.3, 0.59, 0.11))), o3Ind, o3Satt);
        reflectedLight.directSpecular *= mix(1.0, uO3Matt.y, o3s); reflectedLight.indirectSpecular *= mix(1.0, uO3Matt.y, o3s); }
      #include <aomap_fragment>`;
const KOPF = '#include <common>\nuniform vec3 uO3Stoff, uO3Ton, uO3Matt;';

export function bauen(ctx) {
  if (!ctx.scene || !ctx.THREE) return null;
  const T = ctx.THREE;
  const U = { uO3Stoff: { value: new T.Vector3(TAG.neutral, TAG.fuell, TAG.direkt) }, uO3Ton: { value: new T.Color(...TAG.ton) }, uO3Matt: { value: new T.Vector3(...TAG.matt) },
    uO3Sun: { value: new T.Vector3(0, 1, 0) }, uO3Rand: { value: new T.Color(1, 0.9, 0.7) }, uO3Dick: { value: HUELLE_DICK }, uO3Huelle: { value: HUELLE_STARK } };
  const st = { ok: true, U, v: new T.Vector3(), huellen: [], leibchen: new WeakSet(), leibchenN: 0, pluesch: new WeakSet(), plueschN: 0 };
  plueschPflegen(ctx, st); if (!st.plueschN) return { ok: false };
  leibchenPflegen(ctx, st);
  // Flausch-Hülle nur auf Wunsch (?o3huelle=1) und ab Stufe 1
  if (ctx.qs && ctx.qs.get && ctx.qs.get('o3huelle') === '1' && !(ctx.quality && ctx.quality.level < 1)) st.huellen = huellen(ctx, T, U);
  return st;
}

export function licht(ctx, modus) {
  const st = ctx.teile && ctx.teile.fell; if (!st || !st.ok) return;
  const abend = modus === 'abend', S = STIL[abend ? 'abend' : 'tag'], W = abend ? ABEND : TAG;
  st.U.uO3Stoff.value.set(W.neutral, W.fuell, W.direkt); st.U.uO3Ton.value.setRGB(...W.ton); st.U.uO3Matt.value.set(...W.matt);
  const c = abend ? S.flutFarbe : S.sonneFarbe, k = abend ? RAND_ABEND : RAND_TAG;
  st.U.uO3Rand.value.setRGB(c[0] * k, c[1] * k, c[2] * k);
}

export function update(ctx, dt, info) {
  const st = ctx.teile && ctx.teile.fell; if (!st || !st.ok) return;
  plueschPflegen(ctx, st); leibchenPflegen(ctx, st);
  const s = ctx.sun, cam = info && info.cam;
  if (!s || !cam || !st.huellen.length) return;
  // Lichtrichtung (zur Lichtquelle) im Blickraum, nur für die Hülle
  st.v.copy(s.position).sub(s.target.position).normalize().transformDirection(cam.matrixWorldInverse);
  st.U.uO3Sun.value.copy(st.v);
  for (const h of st.huellen) h.visible = h.userData.quelle.visible;   // folgt dem Ausblenden der Figur (Culling)
}
