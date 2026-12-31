// W1712 (Peter 17.12.: „Die Bandenkick Spezialkicks aufs Tor sehen sich teilweise recht ähnlich“): Posen-Deskriptor je Spezialtechnik an
// der echten Kuscheltier-Figur (Node, ohne Browser). Die Figur läuft den Ablauf wie im Spiel nach – Absprung (Sprungtempo wie stepAir/jumpFor),
// Drehung der Blickrichtung (air.js DREH), Treffpunkt (Ball am Kontaktpunkt laut airFrame, Fuß-IK), danach Landung/am Boden (AIR_PROPS.ground)
// bzw. Nachklingen der Treff-Pose. Gemessen werden die Richtungen von Rumpf, Kopf, Ober-/Unterschenkeln und Ober-/Unterarmen (Welt, im Rahmen
// der Blickrichtung beim Kontakt) und die Beckenhöhe an 8 Zeitpunkten (4 im Flug bis zum Kontakt, 4 danach bis 0,7 s).
// Abstand zweier Techniken = mittlerer Sehnenabstand der Knochenrichtungen (0 = gleich, 2 = entgegengesetzt) + Höhenunterschied/2.
// Nutzung: import { messeAlle, abstand } from './w1712_posen.mjs'; Aufruf direkt: node tests/node/w1712_posen.mjs ["qs"] [json-Ziel]
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const { A, THREE } = await ladeAvatare(['Teddy', 'Hase']);
const { Avatar } = await import('../../src/render/avatars.js');
const { makeParams } = await import('../../src/sim/params.js');
const { AKRO2, AIR_PROPS, TECH_NAMES } = await import('../../src/sim/technique.js');
const { TAKEOFF, jumpFor, airFrame, DREH, planAir } = await import('../../src/sim/air.js');
const { Game } = await import('../../src/sim/step.js');
const { kontaktTeil, teilPunkt } = await import('../../src/render/gelenke.js');

// Spezialkicks aufs Tor: die 22 Akrobatik-Kontakte + die klassischen Spektakel-Luftbälle
export const SPEZIAL = [...Object.keys(AKRO2), 'fallrueck', 'seitfall', 'salto', 'flugkopf'];
const FRAME = { fallrueck: 'rueck', seitfall: 'seit', salto: 'vor', flugkopf: 'vor', volley: 'vor', kopf: 'vor', dropkick: 'vor' };
const H = { fallrueck: [1.2, 1.75], seitfall: [1.0, 1.35], salto: [0.95, 1.4], flugkopf: [0.6, 0.9], volley: [0.5, 0.85], kopf: [1.6, 2.0], dropkick: [0.16, 0.42] };
// Vergleichsmaß (Bericht): Alltags-Luftbälle, die jeder aus der Spielkamera auseinanderhält
export const ALLTAG = ['volley', 'kopf'];
const SEG = [['Bip01_Pelvis', 'Bip01_Neck'], ['Bip01_Neck', 'Bip01_Head'], ['Bip01_R_Thigh', 'Bip01_R_Calf'], ['Bip01_R_Calf', 'Bip01_R_Foot'], ['Bip01_L_Thigh', 'Bip01_L_Calf'], ['Bip01_L_Calf', 'Bip01_L_Foot'],
  ['Bip01_R_UpperArm', 'Bip01_R_Forearm'], ['Bip01_R_Forearm', 'Bip01_R_Hand'], ['Bip01_L_UpperArm', 'Bip01_L_Forearm'], ['Bip01_L_Forearm', 'Bip01_L_Hand']];
const PUNKTE = ['Bip01_Pelvis', 'Bip01_Neck', 'Bip01_Head', 'Bip01_R_Thigh', 'Bip01_R_Calf', 'Bip01_R_Foot', 'Bip01_R_Toe0', 'Bip01_L_Thigh', 'Bip01_L_Calf', 'Bip01_L_Foot', 'Bip01_L_Toe0',
  'Bip01_R_UpperArm', 'Bip01_R_Forearm', 'Bip01_R_Hand', 'Bip01_L_UpperArm', 'Bip01_L_Forearm', 'Bip01_L_Hand'];
const DT = 1 / 60;

function spieler(o = {}) {
  return { id: 1, face: 0, speed: 0, vx: 0, vz: 0, plant: 0, kickT: 9, kickFoot: 1, techT: 9, tech: '', hand: { mode: 'none', dx: 0, dz: 0, t: 0, T: 0.38 }, jumpY: 0, air: null, fall: null, slide: null, ...o };
}

// Ablauf einer Technik an der Figur: Rückgabe { frames: [{t, u, pts: {Knochen: [x,y,z]}}], tc, kontakt: {ball, teil, abstand}, boden: tiefster Punkt }
export function ablauf(tech, { qs = '', figur = 'Teddy', nach = 0.75, akroPose } = {}) {
  const P = makeParams(qs);
  const T = AKRO2[tech];
  const frame = T ? T.frame : FRAME[tech];
  const hw = T ? [T.h[1], T.h[2]] : H[tech];
  const cy = (hw[0] + hw[1]) / 2 * (P.luft || 1);
  // Lage wie im Spiel: Tor in +x; Ball kommt je Ausrichtung von vorn-seitlich (vor), von der Seite (seit) bzw. aus Torrichtung (rueck)
  const g = [1, 0], s = frame === 'vor' ? [Math.cos(0.7), Math.sin(0.7)] : frame === 'seit' ? [0, 1] : [1, 0];
  // ('rueck': Ball kommt aus Torrichtung → s = Richtung, aus der er kommt = +x; Blick zum Ball, Rücken zum Tor)
  const d = tech === 'flugkopf' ? 0.95 : tech === 'fallrueck' ? 0.5 : (T && T.dist) || (frame === 'rueck' ? 0.5 : 0.55);
  const fr = airFrame(tech, s[0], s[1], g[0], g[1], d);
  const ball = [0, cy, 0], body = [fr.ox, fr.oz];
  const foot = fr.foot || 1;
  const tk = TAKEOFF[tech] ?? 0.3, jv = jumpFor(P, tech, cy);
  const fAng = Math.atan2(fr.fz, fr.fx);
  const av = new Avatar(A, figur, 0, { shadows: false, ...(akroPose !== undefined ? { akroPose } : {}) });
  av.phase = 0;
  const pl = spieler({ kickFoot: foot, face: fAng, P });
  const st = (t) => ({ x: body[0], z: body[1], t, face: pl.face, ball });
  // Anlauf: 0,3 s stehen (Grundhaltung)
  for (let i = 0; i < 18; i++) av.update(DT, pl, st(-1));
  const frames = [], tc = tk;
  let jumpY = 0, jumpV = 0, fall = null, kontakt = null, boden = 9, bodenWo = '';
  const n = Math.round((tk + nach) / DT);
  for (let i = 0; i <= n; i++) {
    const t = i * DT;
    if (t < tc - 1e-9) {
      if (i === 0) jumpV = jv;
      pl.air = { go: true, tech, t0: 0, tc, cy, h: cy, foot };
      const u = Math.min(1, t / tc);
      pl.face = DREH[tech] && P.akro2 ? fAng + foot * DREH[tech] * 2 * Math.PI * (1 - u) : fAng;
    } else {
      if (pl.air) { // Treffpunkt: wie stepAir – Technik gesetzt, kickT 0, am Boden (ground > 0) bzw. Nachklingen
        pl.air = null; pl.tech = tech; pl.techT = 0; pl.kickT = 0; pl.face = fAng;
        const gr = AIR_PROPS[tech].ground;
        if (gr > 0) fall = { tech, t: 0, dur: (gr + 0.25) * (1 + 0.5 * P.akroLiegen), auf: 0.35 + 0.25 * P.akroLiegen, cy }; // wie air.js
        pl.fall = fall;
      } else {
        pl.techT += DT; pl.kickT += DT;
        if (fall) { fall.t += DT; if (fall.t >= fall.dur) { fall = null; pl.fall = null; } }
      }
    }
    if (jumpY > 0 || jumpV > 0) { jumpY += jumpV * DT; jumpV -= P.g * DT; if (jumpY <= 0) { jumpY = 0; jumpV = 0; } }
    pl.jumpY = jumpY;
    av.update(DT, pl, st(t));
    av.root.updateMatrixWorld(true);
    const pts = {};
    for (const b of PUNKTE) pts[b] = av.bones[b].getWorldPosition(new THREE.Vector3()).toArray();
    // tiefster Punkt der Figur (Knochen; Plüsch-Dicke grob 4 cm) → Clipping durch den Rasen
    for (const b of PUNKTE) if (pts[b][1] < boden) { boden = pts[b][1]; bodenWo = `${b} t=${(t - tc).toFixed(2)}`; }
    if (t >= tc - 1e-9 && t <= tc + 0.12) {
      // Kontaktbild: Körperteil laut Technik (Spann/Ferse/Knie/Sohle) ↔ Ballmitte
      const teilName = T ? T.teil : kontaktTeil(tech);
      const ach = av.koerperAchsen(), sd = foot > 0 ? 'R' : 'L';
      const kn = pts[`Bip01_${sd}_Foot`];
      let p;
      if (/knie/i.test(teilName)) p = pts[`Bip01_${sd}_Calf`];
      else if (/kopf/i.test(teilName)) p = pts.Bip01_Head;
      else p = teilPunkt(kn, /ferse/i.test(teilName) ? 'ferse' : /innen/i.test(teilName) ? 'innenseite' : /außen|aussen/i.test(teilName) ? 'aussenrist' : 'spann', ach, foot);
      const ab = Math.hypot(p[0] - ball[0], p[1] - ball[1], p[2] - ball[2]) - 0.11; // (Ballradius ab: 0 = berührt die Oberfläche)
      if (!kontakt || ab < kontakt.abstand) kontakt = { teil: teilName, abstand: ab, t: t - tc };
    }
    frames.push({ t: t - tc, u: t < tc ? t / tc : 1, pts });
  }
  return { tech, name: TECH_NAMES[tech] || tech, frames, tc, fAng, kontakt, boden, bodenWo, foot };
}


// Ablauf aus der echten Simulation: Ball wird wie in tests/n15_akro_bilder.py angespielt, der Spieler plant den Luftball mit genau dieser
// Technik (BK_AIR_NUR) und führt ihn aus; je Takt wird sein Zustand aufgezeichnet und danach an der Figur abgespielt. null = nicht erreicht.
export function simAufnahme(tech, qs = '') {
  const P = makeParams('dauer=4&spezialMix=0&' + qs); // (Aufnahme: auch die zusammengelegten Techniken aufs Tor, nur für die Messung)
  const T = AKRO2[tech], frame = T ? T.frame : FRAME[tech];
  const hw = T ? [T.h[1], T.h[2]] : H[tech];
  const src = { vor: [8.5, 3.5], seit: [2.6, 6.5], rueck: [-5.0, 1.2] }[frame];
  for (let v = 0; v < 6; v++) {
    const g = new Game(P, 7 + v, { match: true, human: -1, bots: false });
    g.rules.phase = 'play';
    const pos = [[-11, 0], [2, 0], [-6, -5], [11.5, 0], [-8, 6], [-9, -6]];
    g.players.forEach((p, i) => p.place(pos[i][0], pos[i][1], i === 3 ? Math.PI : 0));
    g.rules.updateKeepers(0, true);
    const pl = g.players[1], b = g.ball, Tf = 0.95 + 0.07 * v, gg = P.g, h0 = 0.4, h = (hw[0] + hw[1]) / 2 * (P.luft || 1);
    b.place(src[0], h0, src[1]); b.held = -1; b.contact = false;
    b.v.set((2.3 - src[0]) / Tf * 1.06, (h - h0 + 0.5 * gg * Tf * Tf) / Tf, (0 - src[1]) / Tf * 1.06); b.w.set(0, 0, 0);
    globalThis.BK_AIR_NUR = tech;
    const rec = []; let plan = null, kontaktI = -1;
    try {
      for (let i = 0; i < 260; i++) {
        if (!plan && !pl.air) { const pa = planAir(g, pl, { purpose: 'shot' }); if (pa && pa.tech === tech) { pl.air = pa; pl.pending = null; plan = pa; } }
        g.step([]);
        const a = pl.air, f = pl.fall;
        rec.push({ t: g.t, x: pl.x, z: pl.z, face: pl.face, jumpY: pl.jumpY, kickT: pl.kickT, techT: pl.techT, tech: pl.tech, kickFoot: pl.kickFoot, speed: pl.speed, vx: pl.vx, vz: pl.vz,
          air: a ? { go: a.go, t0: a.t0, tc: a.tc, tech: a.tech, cx: a.cx, cy: a.cy, cz: a.cz, h: a.h, foot: a.foot } : null, fall: f ? { ...f } : null, ball: [b.p.x, b.p.y, b.p.z] });
        if (kontaktI < 0 && g.events.some((e) => e.type === 'air' && e.player === 1)) kontaktI = i;
        if (plan && !pl.air && kontaktI < 0) break; // verfehlt
        if (kontaktI >= 0 && i - kontaktI > 50) break;
      }
    } finally { globalThis.BK_AIR_NUR = null; }
    if (kontaktI >= 0) return { rec, kontaktI, plan };
  }
  return null;
}

// Aufnahme an der Figur abspielen (wie main.js: st.x/z/face/t, Ball) → Ablauf wie ablauf()
export function abspielen(tech, auf, { figur = 'Teddy', akroPose } = {}) {
  const T = AKRO2[tech];
  const av = new Avatar(A, figur, 0, { shadows: false, ...(akroPose !== undefined ? { akroPose } : {}) });
  av.phase = 0;
  const { rec, kontaktI } = auf, k = rec[kontaktI];
  const start = rec.findIndex((r) => r.air && r.air.go);
  const tc = k.t, fAng = rec[kontaktI].face;
  const pl = spieler({ P: makeParams('') });
  const frames = [];
  let kontakt = null, boden = 9, bodenWo = '';
  const ball0 = [auf.plan.cx, auf.plan.cy, auf.plan.cz]; // Treffpunkt der Sim (der aufgezeichnete Ball ist schon einen Takt weitergeflogen)
  // Schussbein der Pose: das beim Absprung (die Sim setzt es beim Kontakt teils neu, die Grafik behält das Bein der Pose)
  const fussPose = rec[start].kickFoot > 0 ? 1 : -1;
  for (let i = Math.max(1, start - 40); i < rec.length; i++) {
    const r = rec[i];
    Object.assign(pl, { face: r.face, jumpY: r.jumpY, kickT: r.kickT, techT: r.techT, tech: r.tech, kickFoot: r.kickFoot, speed: r.speed, vx: r.vx, vz: r.vz, air: r.air, fall: r.fall });
    av.update(r.t - rec[i - 1].t, pl, { x: r.x, z: r.z, t: r.t, face: r.face, ball: r.ball });
    av.root.updateMatrixWorld(true);
    if (i < start) continue;
    const pts = {};
    for (const b of PUNKTE) pts[b] = av.bones[b].getWorldPosition(new THREE.Vector3()).toArray();
    for (const b of PUNKTE) if (pts[b][1] < boden) { boden = pts[b][1]; bodenWo = `${b} t=${(r.t - tc).toFixed(2)}`; }
    if (i >= kontaktI - 2 && i <= kontaktI + 14) {
      const teilName = T ? T.teil : kontaktTeil(tech), foot = fussPose, sd = foot > 0 ? 'R' : 'L';
      const ach = av.koerperAchsen();
      let p;
      if (/knie/i.test(teilName)) p = pts[`Bip01_${sd}_Calf`];
      else if (/kopf/i.test(teilName)) p = pts.Bip01_Head;
      else p = teilPunkt(pts[`Bip01_${sd}_Foot`], /^sohle/i.test(teilName) ? 'sohle' : /ferse/i.test(teilName) ? 'ferse' : /innen/i.test(teilName) ? 'innenseite' : /außen|aussen/i.test(teilName) ? 'aussenrist' : 'spann', ach, foot);
      const ab = Math.hypot(p[0] - ball0[0], p[1] - ball0[1], p[2] - ball0[2]) - 0.11;
      if (!kontakt || ab < kontakt.abstand) kontakt = { teil: teilName, abstand: ab, t: r.t - tc };
    }
    frames.push({ t: r.t - tc, u: r.t < tc ? (r.t - rec[start].t) / Math.max(0.01, tc - rec[start].t) : 1, pts });
  }
  return { tech, name: TECH_NAMES[tech] || tech, frames, tc, fAng, kontakt, boden, bodenWo, foot: fussPose };
}

// Deskriptor: 8 Zeitpunkte (Flug u = 0, ⅓, ⅔, Kontakt; danach +0,12 / +0,25 / +0,45 / +0,7 s), je 10 Knochenrichtungen im Blick-Rahmen beim
// Kontakt (x vorn, y oben, z rechts) und Beckenhöhe. Spiegel: Schussbein links → z gespiegelt und Beine/Arme getauscht (alle wie rechts).
export function deskriptor(ab) {
  const { frames, fAng, foot } = ab, c = Math.cos(fAng), s = Math.sin(fAng);
  const zeiten = [0, 1 / 3, 2 / 3, 1].map((u) => frames.find((f) => f.u >= u - 1e-6 && f.t <= 0) || frames.find((f) => f.t >= 0))
    .concat([0.12, 0.25, 0.45, 0.7].map((dt) => frames.find((f) => f.t >= dt - 1e-6) || frames[frames.length - 1]));
  const tausch = (b) => (foot > 0 ? b : b.replace('_R_', '_X_').replace('_L_', '_R_').replace('_X_', '_L_'));
  return zeiten.map((f) => {
    const lok = (v) => { const x = v[0] * c + v[2] * s, z = -v[0] * s + v[2] * c; return [x, v[1], foot > 0 ? z : -z]; };
    const dirs = SEG.map(([a, b]) => { const p = f.pts[tausch(a)], q = f.pts[tausch(b)], d = lok([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), l = Math.hypot(...d) || 1; return d.map((x) => x / l); });
    return { dirs, h: f.pts.Bip01_Pelvis[1] };
  });
}
export function abstand(d1, d2) {
  let s = 0, n = 0;
  for (let i = 0; i < d1.length; i++) {
    for (let k = 0; k < d1[i].dirs.length; k++) { const a = d1[i].dirs[k], b = d2[i].dirs[k]; s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); n++; }
    s += 0.5 * Math.abs(d1[i].h - d2[i].h) * d1[i].dirs.length; n += 0; // Höhe zählt wie ein halber Knochen je Meter je Knochen
  }
  return s / n;
}
export function messeAlle(opts = {}, techs = SPEZIAL) {
  const res = {};
  for (const t of techs) {
    const auf = opts.sim === false ? null : simAufnahme(t, opts.qs || '');
    const ab = auf ? abspielen(t, auf, opts) : ablauf(t, opts); ab.sim = !!auf;
    res[t] = { ab, d: deskriptor(ab) };
  }
  const M = {};
  for (const a of techs) { M[a] = {}; for (const b of techs) M[a][b] = a === b ? 0 : abstand(res[a].d, res[b].d); }
  const paare = [];
  for (let i = 0; i < techs.length; i++) for (let j = i + 1; j < techs.length; j++) paare.push([techs[i], techs[j], M[techs[i]][techs[j]]]);
  paare.sort((x, y) => x[2] - y[2]);
  return { res, M, paare };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const qs = process.argv[2] || '', ziel = process.argv[3];
  const akroPose = !/akroPose=0/.test(qs);
  const { res, M, paare } = messeAlle({ qs, akroPose });
  console.log(`Posen-Abstände (${qs || 'Standard'}) – ähnlichste Paare:`);
  for (const [a, b, d] of paare.slice(0, 15)) console.log(`  ${a.padEnd(10)} ${b.padEnd(10)} ${d.toFixed(3)}`);
  console.log(`  … Referenz fallrueck–seitfall ${M.fallrueck.seitfall.toFixed(3)}; Median ${paare[paare.length >> 1][2].toFixed(3)}`);
  const al = messeAlle({ qs, akroPose }, ALLTAG);
  console.log(`  … Alltag: Volley–Kopfball ${al.M.volley.kopf.toFixed(3)}`);
  console.log('Kontakt (Körperteil ↔ Ballmitte, m) und tiefster Knochen:');
  for (const t of Object.keys(res)) { const k = res[t].ab.kontakt; console.log(`  ${t.padEnd(10)} ${res[t].ab.sim ? 'Sim ' : 'synt'} ${k.teil.padEnd(11)} ${k.abstand.toFixed(2)}  Boden ${res[t].ab.boden.toFixed(2)} (${res[t].ab.bodenWo})`); }
  if (ziel) writeFileSync(ziel, JSON.stringify({ qs, M, paare, kontakt: Object.fromEntries(Object.entries(res).map(([t, r]) => [t, { ...r.ab.kontakt, boden: r.ab.boden }])) }, null, 1));
}
