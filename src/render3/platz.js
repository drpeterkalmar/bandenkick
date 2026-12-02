// Optik 3, Teil „platz“: Licht, Rasen, Wiese, Wege und Nachbearbeitung nach der Bildidee in stil.js.
// Schnittstelle: bauen(ctx) einmal nach dem Aufbau der Szene, licht(ctx, modus) bei jedem Wechsel Tag/Abend
// (modus = 'tag' | 'abend', läuft NACH deko.setLicht und überschreibt dessen Werte), update(ctx, dt, info) je Bild.
// ctx: { THREE, scene, renderer, kino, gcam, sun, sky, sunDir, field, deko, figs, quality, P, cage, game, qs, reduceMotion, teile }
// Die Sonnenrichtung selbst setzt main.js beim Aufbau (STIL.tag.sonne), weil der Boden seine Schatten einmalig einmalt.
import { STIL } from './stil.js';

// Farbkorrektur: Tag = goldene Stunde (warme Lichter, kühle Tiefen, satt), Abend = blaue Stunde unter Flutlicht.
// Ersetzt die Werte der Stufen „tv“ und „tvAbend“ an Ort und Stelle – das Spiel schaltet weiter zwischen seinen Stufen um
// (Action-Moment, Fan-Edit) und kommt danach von selbst hierher zurück.
export const O3_TAG = { wb: [1.03, 1.0, 0.96], lift: [0.0, 0.003, 0.012], gamma: [0.99, 1.0, 1.02], gain: [1.08, 1.02, 0.95], shadow: [-0.04, 0.0, 0.09], high: [0.09, 0.04, -0.06], split: 1.5, sat: 1.08, vib: 0.22, contrast: 0.3, green: 0 };
export const O3_ABEND = { wb: [0.96, 0.99, 1.07], lift: [0.002, 0.006, 0.022], gamma: [0.98, 0.98, 0.95], gain: [1.04, 1.04, 1.08], shadow: [-0.035, 0.0, 0.085], high: [0.04, 0.03, 0.0], split: 1.5, sat: 1.1, vib: 0.2, contrast: 0.22, green: 0 };
// Wiese außerhalb des Käfigs: zwei Grüntöne in großen weichen Flecken statt der verrauschten Foto-Kachel (linear)
const WIESE = [0.150, 0.300, 0.060], WIESE2 = [0.215, 0.345, 0.075], WEG = [0.30, 0.235, 0.165];
// Tag: Leuchten nur auf den hellsten Stellen (Linien, Ball, Leibchen in der Sonne) – weicher Schein statt Überstrahlen
const BLOOM_TAG = [0.88, 0.2], BLOOM_ABEND = [0.8, 0.45];
const NACHT_WIESE = [0.30, 0.42, 0.80], NACHT_WEG = [0.26, 0.34, 0.62];   // Dämmerung: Wiese und Wege dunkel und blau

export function bauen(ctx) {
  if (!ctx.scene || !ctx.THREE || !ctx.field) return null;
  const T = ctx.THREE, f = ctx.field, st = { ok: true };
  // Kunstrasen: satter, klare Mähstreifen, warmer Faserglanz im Gegenlicht
  const tm = f.turf && f.turf.material;
  if (tm) {
    tm.color.setRGB(0.62, 0.70, 0.50); tm.roughness = 0.9;
    const tu = tm.userData.u;
    if (tu && tu.uStripe) tu.uStripe.value.set(0.10, 0.07);
    st.sheen = new T.Color(0.11, 0.09, 0.05);
  }
  // Wiese und Wege: ruhige, satte Wiese; der graue Beton wird warmer Sandstein
  const om = f.outer && f.outer.material, gu = om && om.userData.u;
  if (gu) {
    if (gu.uPave) gu.uPave.value.setRGB(...WEG);
    const U = { uO3Wiese: { value: new T.Color(...WIESE) }, uO3Wiese2: { value: new T.Color(...WIESE2) } };
    const alt = om.onBeforeCompile;
    om.onBeforeCompile = (sh, r) => {
      if (alt) alt(sh, r);
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uO3Wiese, uO3Wiese2;')
        .replace('diffuseColor.rgb *= uAlb;', `{ float o3l = clamp(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) / 0.11, 0.45, 1.6);
        float o3n = sin(vGXZ.x * 0.37 + sin(vGXZ.y * 0.23) * 2.1) * sin(vGXZ.y * 0.31 + sin(vGXZ.x * 0.19) * 1.7);
        diffuseColor.rgb = mix(uO3Wiese, uO3Wiese2, 0.5 + 0.5 * o3n) * (0.72 + 0.28 * o3l); }`);
    };
    om.customProgramCacheKey = () => 'o3wiese';
    om.needsUpdate = true;
    st.gu = gu; st.WU = U;
  }
  // Himmelslicht: blaue Aufhellung von oben – Schatten werden kühl statt nur dunkler (Gegenstück zur warmen Sonne)
  st.hemi = new T.HemisphereLight(new T.Color(...STIL.tag.himmelslicht), new T.Color(0.30, 0.34, 0.16), STIL.tag.himmelslichtStaerke);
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
  if (sc.fog) { sc.fog.color.setRGB(...S.dunst); sc.fog.near = S.dunstAb; sc.fog.far = S.dunstBis; }
  if (!abend && ctx.sun) { ctx.sun.color.setRGB(...S.sonneFarbe); ctx.sun.intensity = S.sonneStaerke; sc.environmentIntensity = S.umgebung; }
  if (st.hemi) { st.hemi.color.setRGB(...S.himmelslicht); st.hemi.intensity = S.himmelslichtStaerke; }
  const tm = ctx.field.turf && ctx.field.turf.material, tu = tm && tm.userData.u;
  if (tu && tu.uSheen && st.sheen) tu.uSheen.value.copy(st.sheen).multiplyScalar(abend ? 0.4 : 1);
  // Abend: kein schwarzes Loch um den Käfig – die Wiese bleibt in der Dämmerung blau lesbar (Resthelligkeit 30 %, Abfall über 9 m)
  if (st.gu && st.gu.uInsel && abend) st.gu.uInsel.value.set(0, 9, 0.3);
  const n = (c, f) => (abend ? [c[0] * f[0], c[1] * f[1], c[2] * f[2]] : c);
  if (st.WU) { st.WU.uO3Wiese.value.setRGB(...n(WIESE, NACHT_WIESE)); st.WU.uO3Wiese2.value.setRGB(...n(WIESE2, NACHT_WIESE)); }
  if (st.gu && st.gu.uPave) st.gu.uPave.value.setRGB(...n(WEG, NACHT_WEG));
  // Abend: Banden leuchten wie LED-Banden, der Bildrand fällt stärker ab (Lichtinsel)
  const bm = ctx.field.boards && ctx.field.boards.material; if (bm && bm.emissiveMap && abend) bm.emissiveIntensity = 2.1;
  const k = ctx.kino; if (k && k.presets) for (const P of k.presets) if (P && P.pipeline) P.vignette = abend ? 0.3 : 0.16;
}

export function update(ctx, dt, info) {
  const st = ctx.teile && ctx.teile.platz; if (!st || !st.ok) return;
  const k = ctx.kino;
  if (k && k.pipeline && k.preset && k.preset.stages && k.preset.stages.bloom && !(k.overrides && 'bloom' in k.overrides)) {
    const B = ctx.modus === 'abend' ? BLOOM_ABEND : BLOOM_TAG;
    k.stages.bloom = true; k.bloomThreshold = B[0]; k.bloomStrength = B[1];
  }
}
