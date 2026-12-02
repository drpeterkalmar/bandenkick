// Optik 3, Teil „fell“: Flausch-Rand der Kuscheltiere. Im Gegenlicht (Sonne bzw. Flutlicht hinter der Figur) leuchtet der
// Umriss wie durchscheinender Plüsch, die Schattenseite wird samtig aufgehellt. Hängt sich an das gemeinsame Plüsch-Material
// (avatars.js, ein Shader für alle Tiere) – kein zusätzlicher Draw-Call, keine Schalen.
// Schnittstelle: bauen(ctx), licht(ctx, modus), update(ctx, dt, info) wie die anderen Teile.
import { STIL } from './stil.js';

const RAND_TAG = 5.5, RAND_ABEND = 3.2, FUELL = 0.05;

function plueschMaterial(ctx) {
  let mat = null;
  for (const f of ctx.figs || []) {
    if (!f || !f.root) continue;
    f.root.traverse((o) => { if (!mat && o.material && o.material.name === 'plush_body') mat = o.material; });
    if (mat) break;
  }
  return mat;
}

export function bauen(ctx) {
  if (!ctx.scene || !ctx.THREE) return null;
  const T = ctx.THREE, mat = plueschMaterial(ctx);
  if (!mat) return { ok: false };
  const U = { uO3Sun: { value: new T.Vector3(0, 1, 0) }, uO3Rand: { value: new T.Color(1, 0.9, 0.7) }, uO3Fuell: { value: FUELL } };
  const alt = mat.onBeforeCompile, altKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (alt) alt(sh, r);
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uO3Sun, uO3Rand; uniform float uO3Fuell;')
      .replace('#include <aomap_fragment>', `{ vec3 o3V = normalize(vViewPosition), o3L = normalize(uO3Sun);
        float o3r = 1.0 - clamp(dot(normal, o3V), 0.0, 1.0);
        float o3back = clamp(0.5 - 0.5 * dot(o3L, o3V), 0.0, 1.0);          // 1 = Licht kommt von hinter der Figur
        float o3seite = smoothstep(-0.25, 0.5, dot(normal, o3L));           // Rand leuchtet nur auf der Lichtseite
        float o3f = texture2D(uFell, vRest.xy * 34.0).b * 0.5 + texture2D(uFell, vRest.zy * 34.0).b * 0.5;   // Fasern: der Rand leuchtet strähnig, nicht als glatte Linie
        // Gegenlicht breit statt als dünne Kante: bei 50 Pixel Figurenhöhe ist ein reiner Randsaum unter einem Pixel breit.
        // Flächen, die zum Licht zeigen UND schräg zur Kamera stehen (Scheitel, Ohren, Schultern, Rücken), glühen warm.
        float o3k = (pow(o3r, 1.2) * smoothstep(0.0, 0.7, dot(normal, o3L)) + 0.6 * pow(o3r, 3.0) * o3seite) * (0.25 + 0.75 * o3back) * (0.6 + 0.8 * o3f);
        reflectedLight.directDiffuse *= mix(1.0, 0.8 + 0.4 * o3f, plFell);
        totalEmissiveRadiance += plFell * o3k * uO3Rand * mix(diffuseColor.rgb, vec3(1.0), 0.3) * smoothstep(0.0, 0.08, dot(diffuseColor.rgb, vec3(0.333)));   // dunkle Pfoten und Stiefel bekommen keinen braunen Hof
        reflectedLight.indirectDiffuse += plFell * uO3Fuell * diffuseColor.rgb * (1.0 - 0.6 * o3r); }
      #include <aomap_fragment>`);
  };
  mat.customProgramCacheKey = () => altKey + 'o3';
  mat.needsUpdate = true;
  return { ok: true, U, v: new T.Vector3() };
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
}
