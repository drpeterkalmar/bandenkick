// Optik 3, Teil „platz“: Licht, Rasen, Wiese, Wege und Nachbearbeitung nach der Bildidee in stil.js.
// Schnittstelle: bauen(ctx) einmal nach dem Aufbau der Szene, licht(ctx, modus) bei jedem Wechsel Tag/Abend
// (modus = 'tag' | 'abend', läuft NACH deko.setLicht und überschreibt dessen Werte), update(ctx, dt, info) je Bild.
// ctx: { THREE, scene, renderer, kino, gcam, sun, sky, sunDir, field, deko, figs, quality, P, cage, game, qs, reduceMotion, teile }
// Die Sonnenrichtung selbst setzt main.js beim Aufbau (STIL.tag.sonne), weil der Boden seine Schatten einmalig einmalt.
import { STIL, LATERNEN, LATERNEN_SCHEIN } from './stil.js';

// Farbkorrektur: Tag = goldene Stunde (warme Lichter, kühle Tiefen, satt), Abend = blaue Stunde unter Flutlicht.
// Die Tönung der Tiefen ist bewusst mäßig: mit [-0.06, 0, 0.14] wurden dunkelbraune Pfoten und Stiefel der Kuscheltiere schwarzblau
// und das Orange der Füchse grell (Nahaufnahme gegen 0.14.1) – kühl und warm kommen schon aus Himmelslicht und Sonne.
// Ersetzt die Werte der Stufen „tv“ und „tvAbend“ an Ort und Stelle – das Spiel schaltet weiter zwischen seinen Stufen um
// (Action-Moment, Fan-Edit) und kommt danach von selbst hierher zurück.
export const O3_TAG = { wb: [1.05, 1.0, 0.93], lift: [0.0, 0.003, 0.012], gamma: [0.99, 1.0, 1.02], gain: [1.08, 1.02, 0.95], shadow: [-0.025, 0.0, 0.05], high: [0.05, 0.022, -0.03], split: 1.2, sat: 1.08, vib: 0.22, contrast: 0.24, green: 0 };
export const O3_ABEND = { wb: [0.98, 1.0, 1.03], lift: [0.002, 0.006, 0.02], gamma: [0.98, 0.98, 0.96], gain: [1.04, 1.04, 1.06], shadow: [-0.018, 0.0, 0.045], high: [0.03, 0.02, -0.004], split: 1.2, sat: 1.1, vib: 0.2, contrast: 0.24, green: 0 };
// Wiese außerhalb des Käfigs: zwei Grüntöne in großen weichen Flecken statt der verrauschten Foto-Kachel (linear);
// abends dunkles Blau (Dämmerung), die Wege heller als die Wiese
const WIESE = [0.150, 0.300, 0.060], WIESE2 = [0.215, 0.345, 0.075], WEG = [0.30, 0.235, 0.165];
const NACHT_WIESE = [0.040, 0.078, 0.125], NACHT_WIESE2 = [0.052, 0.094, 0.150], NACHT_WEG = [0.105, 0.125, 0.180];
const LATERNE_FARBE = [1.3, 0.72, 0.26];   // warmer Schein der Laternen auf Wiese und Weg
// Bloom nur abends (Flutlicht, Banden, Laternen). Tagsüber bleibt er aus wie in 0.14.1: nichts leuchtet, er legte nur einen Schein um
// helle Figuren (las sich als Glanz statt Stoff) und kostet fünf Durchgänge je Bild.
const BLOOM_ABEND = [0.86, 0.3];
// Kunstrasen: die Foto-Kachel ist fast reines Grün (Blau ≈ 0) – so kann weder warmes Sonnen- noch blaues Himmelslicht seine Farbe
// zeigen. Deshalb teils entsättigt und neu getönt: in der Sonne frisches Gelbgrün, im Schatten Blaugrün. Abends dazu ein Lichtabfall
// von der Platzmitte zu den Ecken (Lichtinsel unter Flutlicht).
const RASEN_SATT = 0.68, RASEN_TAG = [0.93, 1.05, 0.82], RASEN_ABEND = [0.92, 1.0, 0.80];

export function bauen(ctx) {
  if (!ctx.scene || !ctx.THREE || !ctx.field) return null;
  const T = ctx.THREE, f = ctx.field, st = { ok: true };
  const NU = { value: 0 };   // 0 = Tag, 1 = Abend (gemeinsam für Rasen und Wiese)
  // Kunstrasen
  const tm = f.turf && f.turf.material;
  if (tm) {
    tm.color.setRGB(0.62, 0.70, 0.50); tm.roughness = 0.9;
    const tu = tm.userData.u;
    if (tu && tu.uStripe) tu.uStripe.value.set(0.05, 0.07);
    st.sheen = new T.Color(0.11, 0.09, 0.05);
    st.RU = { uO3Satt: { value: RASEN_SATT }, uO3Rasen: { value: new T.Color(...RASEN_TAG) }, uO3Nacht: NU };
    const altT = tm.onBeforeCompile, keyT = tm.customProgramCacheKey ? tm.customProgramCacheKey() : '';
    tm.onBeforeCompile = (sh, r) => {
      if (altT) altT(sh, r);
      Object.assign(sh.uniforms, st.RU);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uO3Satt, uO3Nacht; uniform vec3 uO3Rasen;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float o3g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(vec3(o3g), diffuseColor.rgb, uO3Satt) * uO3Rasen;
          vec2 o3q = vWPos.xz / vec2(11.5, 7.0); diffuseColor.rgb *= mix(1.0, 0.64 + 0.52 * exp(-dot(o3q, o3q)), uO3Nacht); }`);
    };
    tm.customProgramCacheKey = () => keyT + 'o3';
    tm.needsUpdate = true;
  }
  // Dünne Schattenlinien der Käfigpfosten quer über den Platz lasen sich im Foto als Streifenfehler: das Gestell wirft keinen Schatten
  for (const m of f.frames || []) if (m) m.castShadow = false;
  // Wiese und Wege: ruhige, satte Wiese; der graue Beton wird warmer Sandstein; abends Laternenschein
  const om = f.outer && f.outer.material, gu = om && om.userData.u;
  if (gu) {
    if (gu.uPave) gu.uPave.value.setRGB(...WEG);
    const U = { uO3Wiese: { value: new T.Color(...WIESE) }, uO3Wiese2: { value: new T.Color(...WIESE2) }, uO3Nacht: NU, uO3Lat: { value: new T.Color(...LATERNE_FARBE) } };
    const alt = om.onBeforeCompile;
    const schein = LATERNEN.concat(LATERNEN_SCHEIN).map(([x, z]) => `{ vec2 o3d = vGXZ - vec2(${x.toFixed(1)}, ${z.toFixed(1)}); o3lat += exp(-dot(o3d, o3d) / 5.0); }`).join(' ');
    om.onBeforeCompile = (sh, r) => {
      if (alt) alt(sh, r);
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uO3Wiese, uO3Wiese2, uO3Lat; uniform float uO3Nacht;')
        .replace('diffuseColor.rgb *= uAlb;', `float o3lat = 0.0;
        { float o3l = clamp(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) / 0.11, 0.45, 1.6);
        float o3n = sin(vGXZ.x * 0.37 + sin(vGXZ.y * 0.23) * 2.1) * sin(vGXZ.y * 0.31 + sin(vGXZ.x * 0.19) * 1.7);
        diffuseColor.rgb = mix(uO3Wiese, uO3Wiese2, 0.5 + 0.5 * o3n) * (0.72 + 0.28 * o3l); }
        if (uO3Nacht > 0.5) { ${schein} }`)
        .replace('totalEmissiveRadiance = diffuseColor.rgb * uAmb + uAdd;', 'totalEmissiveRadiance = diffuseColor.rgb * uAmb + uAdd + uO3Nacht * uO3Lat * o3lat * (0.3 + 3.0 * diffuseColor.rgb);');
    };
    om.customProgramCacheKey = () => 'o3wiese';
    om.needsUpdate = true;
    st.gu = gu; st.WU = U;
  }
  st.NU = NU;
  // Himmelslicht: blaue Aufhellung von oben – Schatten werden kühl statt nur dunkler (Gegenstück zur warmen Sonne);
  // von unten warmer Rückstrahl vom sonnigen Rasen (hellt die Banden im Schatten auf)
  st.hemi = new T.HemisphereLight(new T.Color(...STIL.tag.himmelslicht), new T.Color(...STIL.tag.rueckstrahl), STIL.tag.himmelslichtStaerke);
  st.hemi.name = 'o3_himmelslicht'; ctx.scene.add(st.hemi);
  // Nachbearbeitung: Farbkorrektur der Optik 3, etwas mehr Randabdunklung
  const k = ctx.kino;
  if (k && k.presets) for (const P of k.presets) if (P && P.pipeline) P.vignette = 0.16;
  import('../render/kern/kinolook.js').then((m) => { Object.assign(m.GRADES.tv, O3_TAG); Object.assign(m.GRADES.tvAbend, O3_ABEND); st.farbe = true; })
    .catch((e) => { (globalThis.__errors || (globalThis.__errors = [])).push('optik3 platz Farbkorrektur: ' + (e && e.message || e)); });
  return st;
}

export function licht(ctx, modus) {
  const st = ctx.teile && ctx.teile.platz; if (!st || !st.ok) return;
  const abend = modus === 'abend', S = STIL[abend ? 'abend' : 'tag'], sc = ctx.scene;
  st.NU.value = abend ? 1 : 0;
  if (sc.fog) { sc.fog.color.setRGB(...S.dunst); sc.fog.near = S.dunstAb; sc.fog.far = S.dunstBis; }
  if (!abend && ctx.sun) { ctx.sun.color.setRGB(...S.sonneFarbe); ctx.sun.intensity = S.sonneStaerke; if (ctx.sun.shadow) ctx.sun.shadow.radius = S.schattenKante; }   // weichere Schattenkante als Optik 2 (1,25)
  sc.environmentIntensity = S.umgebung;   // abends weniger neutrales Streulicht: der Abend wird blau statt grau
  if (st.hemi) { st.hemi.color.setRGB(...S.himmelslicht); st.hemi.groundColor.setRGB(...S.rueckstrahl); st.hemi.intensity = S.himmelslichtStaerke; }
  if (st.RU) st.RU.uO3Rasen.value.setRGB(...(abend ? RASEN_ABEND : RASEN_TAG));
  const tm = ctx.field.turf && ctx.field.turf.material, tu = tm && tm.userData.u;
  if (tu && tu.uSheen && st.sheen) tu.uSheen.value.copy(st.sheen).multiplyScalar(abend ? 0.4 : 1);
  // Abend: kein schwarzes Loch um den Käfig – Wiese und Wege bleiben in der Dämmerung blau lesbar (Resthelligkeit 70 %, Abfall über 9 m)
  if (st.gu && st.gu.uInsel && abend) st.gu.uInsel.value.set(0, 9, 0.7);
  if (st.WU) { st.WU.uO3Wiese.value.setRGB(...(abend ? NACHT_WIESE : WIESE)); st.WU.uO3Wiese2.value.setRGB(...(abend ? NACHT_WIESE2 : WIESE2)); }
  if (st.gu && st.gu.uPave) st.gu.uPave.value.setRGB(...(abend ? NACHT_WEG : WEG));
  // Abend: Banden leuchten gedämpfter (die nahe Bande überstrahlte im Foto), der Bildrand fällt stärker ab (Lichtinsel)
  const bm = ctx.field.boards && ctx.field.boards.material; if (bm && bm.emissiveMap && abend) bm.emissiveIntensity = 0.8;
  const k = ctx.kino; if (k && k.presets) for (const P of k.presets) if (P && P.pipeline) P.vignette = abend ? 0.4 : 0.16;
}

export function update(ctx, dt, info) {
  const st = ctx.teile && ctx.teile.platz; if (!st || !st.ok) return;
  const k = ctx.kino;
  if (ctx.modus === 'abend' && k && k.pipeline && k.preset && k.preset.stages && k.preset.stages.bloom && !(k.overrides && 'bloom' in k.overrides)) {
    k.stages.bloom = true; k.bloomThreshold = BLOOM_ABEND[0]; k.bloomStrength = BLOOM_ABEND[1];
  }
}
