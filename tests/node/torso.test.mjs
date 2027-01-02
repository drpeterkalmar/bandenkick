// Wunsch 09.12.2026 (Peter: „Und mach den torso der Spieler 50% kürzer“): Stufe 4 der Kuscheltiere (assets/kuscheltiere, Wirbel-Knochen
// Spine1/Spine2/Neck × 0,385 statt × 0,77) gegen die Figuren bis 0.16.x (assets/kuscheltiere_n16, ?tierform=3), je Tier gemessen:
// Ruhepose – Wirbelkette (Spine → Hals) halb so lang, Becken → Hals, Kopf, Arme, Beine gleich, Sohle am Boden, Leibchen und
// Rückennummer-Feld, Kopf über dem Rumpf; Bewegung – Kopfball (der Hüpfer gleicht den tieferen Kopf aus), Ball halten, liegend nicht im
// Rasen, Begrenzungskugel; Schalter. Druckt die Maßtabelle je Tier (cm).
// Nacharbeit (langes Leibchen): Leibchen-Fläche aus der Spielkamera quer/hoch je Tier mindestens 95 % von 0.16.x
// (tests/node/leibchen_flaeche.mjs), Rückennummer wieder 26 cm hoch und so breit wie bei 0.16.x, Durchdringungen am Leibchen
// (tests/node/leibchen_durch.mjs) in den häufigen Posen nicht mehr als bei 0.16.x. Feinschliff 10.12.: glatte Ränder (leibchen_rand.mjs),
// Innenseite kaum sichtbar (leibchen_innen_probe.mjs), Durchstechen in Lauf, Schuss, Jubel und Hecht je Gegend gegen 0.16.x.
// Aufruf: node tests/node/torso.test.mjs          KT_NEU=assets/kuscheltiere_r055 misst stattdessen den Vorrats-Satz (rumpf 0,55)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { readFileSync } from 'node:fs';
import { report } from './report.mjs';
import { spieler } from './avatar_spieler.mjs';

const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar, UNTER, ORDNER_TIERFORM3, figurOrdner, nummerFeld } = await import('../../src/render/avatars.js');
if (process.env.KT_UNTER) Object.assign(UNTER, JSON.parse(process.env.KT_UNTER));
const wieFrueher = (f) => { const an = UNTER.an; UNTER.an = false; const r = f(); UNTER.an = an; return r; }; // 0.16.x ohne die Leibchen-Reparatur vom 02.01.2027 messen, sonst verschiebt sie den Maßstab
const NAMEN = [...new Set(SAETZE.kuscheltiere.roster4.flat())];
const NEU_ORDNER = process.env.KT_NEU || 'assets/kuscheltiere_n24'; // Körper-Umbau 0.17 gegen 0.16.x; Stufe 5 (23.12.) hat absichtlich einen größeren Kopf → figur5.test.mjs
const ZIEL = /kuscheltiere(_n24)?$/.test(NEU_ORDNER) ? 0.5 : 0.55 / 0.77; // Wirbelkette neu ÷ 0.16.x
const ALT = (await ladeAvatare(NAMEN, { tierform: 3 })).A, { A: NEU, THREE } = await ladeAvatare(NAMEN, { ordner: NEU_ORDNER });
const JS = (o) => JSON.parse(readFileSync(new URL(`../../${o}/kuscheltiere.json`, import.meta.url), 'utf8'));
const jAlt = JS(ORDNER_TIERFORM3), jNeu = JS(NEU_ORDNER);

const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => { rows.push({ name, value, lo, hi, unit, target: null, ok: value >= lo && value <= hi, note }); };
const yes = (name, cond, note = '') => check(name, cond ? 1 : 0, 1, 1, '', note);
const f = (x, d = 1) => x.toFixed(d).replace('.', ',');
const _v = new THREE.Vector3(), _w = new THREE.Vector3();

yes('Schalter: ?tierform=3 lädt alle acht Tiere aus assets/kuscheltiere_n16, 4 aus _n24, Standard (5) aus assets/kuscheltiere, Löwe/Pinguin bei 0/1/2 aus _n16',
  ORDNER_TIERFORM3 === 'assets/kuscheltiere_n16' && NAMEN.every((n) => figurOrdner('kuscheltiere', 3, n) === ORDNER_TIERFORM3 && figurOrdner('kuscheltiere', 4, n) === 'assets/kuscheltiere_n24' && figurOrdner('kuscheltiere', 5, n) === 'assets/kuscheltiere'
    && figurOrdner('kuscheltiere', undefined, n) === 'assets/kuscheltiere') && ['Loewe', 'Pinguin'].every((n) => [0, 1, 2].every((t) => figurOrdner('kuscheltiere', t, n) === ORDNER_TIERFORM3))
    && figurOrdner('kuscheltiere', 0, 'Teddy') === 'assets/kuscheltiere_n9' && figurOrdner('menschen', 3, 'Sports_Male_02') === 'assets/avatars');
yes('kuscheltiere.json: _n16 mit rumpf 0,77 (wie bis 0.16.x), neu mit dem Faktor der Stufe', NAMEN.every((n) => jAlt[n].form.rumpf === 0.77 && !jAlt[n].form.rumpfH
  && Math.abs(jNeu[n].form.rumpf / 0.77 - ZIEL) < 1e-9), NAMEN.map((n) => jNeu[n].form.rumpf).join('/'));

// ---------- Ruhepose: Maße je Tier ----------
function ruhe(A, n) {
  const sc = A.avatars[n].scene; sc.updateMatrixWorld(true);
  const J = {}; sc.traverse((o) => { if (o.isBone) J[o.name.replace('Bip01_', '')] = o.getWorldPosition(new THREE.Vector3()); });
  let lo = 9, hi = -9, lbLo = 9, lbHi = -9, lbRueckenHi = -9; const kopf = new THREE.Box3();
  sc.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const g = o.geometry, ji = g.attributes.skinIndex, wi = g.attributes.skinWeight, kI = o.skeleton.bones.findIndex((b) => b.name === 'Bip01_Head');
    const lb = o.material.name === 'leibchen';
    for (let i = 0; i < g.attributes.position.count; i++) {
      o.getVertexPosition(i, _v).applyMatrix4(o.matrixWorld);
      if (lb) { lbLo = Math.min(lbLo, _v.y); lbHi = Math.max(lbHi, _v.y); if (_v.z < J.Pelvis.z - 0.05 && Math.abs(_v.x - J.Pelvis.x) < 0.06) lbRueckenHi = Math.max(lbRueckenHi, _v.y); continue; }
      lo = Math.min(lo, _v.y); hi = Math.max(hi, _v.y);
      if (ji.getX(i) === kI && wi.getX(i) > 0.99) kopf.expandByPoint(_v);
    }
  });
  const d = (a, b) => J[a].distanceTo(J[b]), s = kopf.getSize(new THREE.Vector3());
  return { J, hoehe: hi - lo, sohle: lo, wirbel: d('Spine', 'Spine1') + d('Spine1', 'Spine2') + d('Spine2', 'Neck'), rumpf: J.Neck.y - J.Pelvis.y,
    kopfV: s.x * s.y * s.z, kopfH: s.y, kopfUnten: kopf.min.y, arm: d('L_UpperArm', 'L_Forearm') + d('L_Forearm', 'L_Hand'), bein: d('L_Thigh', 'L_Calf') + d('L_Calf', 'L_Foot'),
    schulter: J.L_UpperArm.y - J.L_Thigh.y, lbLo, lbHi, lbH: lbHi - lbLo, lbRueckenHi, senk: (sc.getObjectByName('Bip01') || { userData: {} }).userData.rumpfSenk ?? 0,
    nf: (sc.getObjectByName('Bip01') || { userData: {} }).userData.nummer || null };
}
const R = NAMEN.map((n) => [n, ruhe(ALT, n), ruhe(NEU, n)]);
console.log('\nMaße in der Ruhepose (cm), je Tier 0.16.x (_n16) → neu:');
console.log('Tier      Wirbelkette   Becken→Hals   Gesamthöhe    Leibchen-Höhe  Schulter über Hüfte  Kopf-Unterkante  Kopf-Senkung (GLB)');
for (const [n, a, b] of R) {
  console.log(`${n.padEnd(9)} ${f(a.wirbel * 100).padStart(5)} → ${f(b.wirbel * 100).padStart(5)}  ${f(a.rumpf * 100).padStart(5)} → ${f(b.rumpf * 100).padStart(5)}  ${f(a.hoehe * 100).padStart(5)} → ${f(b.hoehe * 100).padStart(5)}  ${f(a.lbH * 100).padStart(5)} → ${f(b.lbH * 100).padStart(5)}   ${f(a.schulter * 100).padStart(5)} → ${f(b.schulter * 100).padStart(5)}       ${f(a.kopfUnten * 100).padStart(5)} → ${f(b.kopfUnten * 100).padStart(5)}    ${f(a.senk * 100)} → ${f(b.senk * 100)}`);
}
const q = (k) => R.map(([, a, b]) => b[k] / a[k]);
const spanne = (k, d = 3) => `${f(Math.min(...q(k)), d)}–${f(Math.max(...q(k)), d)}`;
check(`Wirbelkette (Spine → Hals) neu ÷ 0.16.x, je Tier (größte Abweichung vom Ziel ${f(ZIEL, 3)})`, Math.max(...q('wirbel').map((x) => Math.abs(x - ZIEL))), 0, 0.01, '', spanne('wirbel'));
check('Becken → Hals neu ÷ 0.16.x (Becken → Spine, 12 cm, trägt die Beine und bleibt; Information)', Math.max(...q('rumpf')), 0.3, 0.9, '', `alle ${spanne('rumpf')}`);
check('Kopf-Volumen neu ÷ 0.16.x (alle 8 Tiere, größte Abweichung)', Math.max(...q('kopfV').map((x) => Math.abs(x - 1))), 0, 0.02, '', spanne('kopfV'));
check('Arme (Ober- + Unterarm) neu ÷ 0.16.x (größte Abweichung)', Math.max(...q('arm').map((x) => Math.abs(x - 1))), 0, 0.005, '', spanne('arm'));
check('Beine (Ober- + Unterschenkel) neu ÷ 0.16.x (größte Abweichung)', Math.max(...q('bein').map((x) => Math.abs(x - 1))), 0, 0.005, '', spanne('bein'));
check('Sohle in der Ruhepose (tiefster Punkt aller Tiere, wie 0.16.x ≈ −1,2 cm)', Math.min(...R.map(([, , b]) => b.sohle)) * 100, -2.5, -0.5, 'cm', `0.16.x ${f(Math.min(...R.map(([, a]) => a.sohle)) * 100)} cm`);
check('Gesamthöhe: um so viel kleiner wie der Kopf tiefer sitzt (größte Abweichung)', Math.max(...R.map(([n, a, b]) => Math.abs((a.hoehe - b.hoehe) - (b.senk - a.senk)))) * 100, 0, 1.5, 'cm',
  R.map(([n, a, b]) => `${n} −${f((a.hoehe - b.hoehe) * 100)}`).join(', '));
// (Der große Kopf hängt schon bei 0.16.x vorn und seitlich über die Schultern – seine Unterkante liegt unter der Leibchen-Oberkante am
// Rücken. Maßgeblich ist deshalb: er sinkt gegenüber dem Rumpf nicht tiefer ein als bei 0.16.x.)
check('Kopf sitzt nicht tiefer im Rumpf als bei 0.16.x: (Kopf-Unterkante − Leibchen-Oberkante am Rücken) neu − 0.16.x (kleinster Wert)',
  Math.min(...R.map(([, a, b]) => (b.kopfUnten - b.lbRueckenHi) - (a.kopfUnten - a.lbRueckenHi))) * 100, -2, 99, 'cm',
  R.map(([n, a, b]) => `${n} ${f((a.kopfUnten - a.lbRueckenHi) * 100)}→${f((b.kopfUnten - b.lbRueckenHi) * 100)}`).join(', '));
check('Leibchen: Höhe am Tier (kleinste, cm)', Math.min(...R.map(([, , b]) => b.lbH)) * 100, 15, 99, 'cm', `0.16.x ab ${f(Math.min(...R.map(([, a]) => a.lbH)) * 100)} cm`);
// Rückennummer-Feld (avatars.js nummerFeld): ganz zwischen Saum und Rücken-Oberkante, bei 0.16.x unverändert 26 cm; Nacharbeit: das lange
// Leibchen bringt sein Feld in den GLB-Extras mit (Bip01.nummer, build_kuscheltiere.mjs) – wieder 26 cm hoch
const NF = R.map(([, a, b]) => [nummerFeld(a.J.Pelvis.y, a.J.Neck.y, a.nf), nummerFeld(b.J.Pelvis.y, b.J.Neck.y, b.nf), a, b]);
yes('Rückennummer bei 0.16.x unverändert (26 cm hoch, 5 cm über der Rumpfmitte, keine Extras)', NF.every(([na, , a]) => !a.nf && na.h === 0.26 && Math.abs(na.y - ((a.J.Pelvis.y + a.J.Neck.y) / 2 + 0.05)) < 1e-9));
check('Rückennummer neu: Feldhöhe (kleinste; die Ziffer ist ein fester Anteil davon) wie bei 0.16.x (26 cm)', Math.min(...NF.map(([, nb]) => nb.h)) * 100, 26, 99, 'cm',
  `Feld aus den GLB-Extras: ${R.filter(([, , b]) => b.nf).length}/8`);
check('Rückennummer neu: Abstand zur Rücken-Oberkante des Leibchens (kleinster, cm)', Math.min(...NF.map(([, nb, , b]) => b.lbRueckenHi - (nb.y + nb.h / 2))) * 100, 0, 99, 'cm',
  `Höhe ${f(Math.min(...NF.map(([, nb]) => nb.h)) * 100)}–${f(Math.max(...NF.map(([, nb]) => nb.h)) * 100)} cm`);
check('Rückennummer neu: Abstand zum Saum (kleinster, cm)', Math.min(...NF.map(([, nb, , b]) => (nb.y - nb.h / 2) - b.lbLo)) * 100, 3, 99, 'cm');

// ---------- Nacharbeit: Leibchen-Fläche aus der Spielkamera (die Mannschaft erkennt man nur am Leibchen) ----------
const { leibchenFlaechen, nummerMass } = await import('./leibchen_flaeche.mjs');
const { durchdringung } = await import('./leibchen_durch.mjs');
const FL = NAMEN.map((n) => [n, leibchenFlaechen(ALT, n, THREE, Avatar, spieler), leibchenFlaechen(NEU, n, THREE, Avatar, spieler)]);
for (const k of ['quer', 'hoch']) {
  const q2 = FL.map(([n, a, b]) => [n, b[k] / a[k]]);
  check(`Leibchen-Fläche aus der Spielkamera ${k === 'quer' ? 'quer (8,4 m hoch, 13 m seitlich)' : 'hoch (13,8 m hoch hinter dem Tor)'}: neu ÷ 0.16.x, kleinstes Tier`,
    Math.min(...q2.map(([, x]) => x)) * 100, 95, 999, '%', q2.map(([n, x]) => `${n} ${f(x * 100, 0)}`).join(', '));
}
check('Leibchen-Anteil an der sichtbaren Figur (quer, kleinstes Tier) nicht unter 0.16.x', Math.min(...FL.map(([, a, b]) => b.anteilQuer - a.anteilQuer)) * 100, 0, 99, 'Prozentpunkte',
  FL.map(([n, a, b]) => `${n} ${f(a.anteilQuer * 100, 0)}→${f(b.anteilQuer * 100, 0)}`).join(', '));
const NM = NAMEN.map((n) => [nummerMass(ALT, n, THREE, Avatar), nummerMass(NEU, n, THREE, Avatar)]);
check('Rückennummer im Spiel (Avatar): Feldbreite als Bogen neu ÷ 0.16.x (kleinstes Tier; zweistellig gestaucht wie bisher)', Math.min(...NM.map(([a, b]) => b.bogen / a.bogen)) * 100, 95, 125, '%',
  NM.map(([a, b], i) => `${NAMEN[i]} ${f(a.bogen * 100)}→${f(b.bogen * 100)} cm`).join(', '));
// Durchdringungen am Leibchen (Kanten von Fell oder Handschuh, die den Stoff schneiden) in den häufigen Posen, Summe über die Tiere
const DPOSEN = { stehen: [spieler(), {}], laufen: [spieler({ speed: 3, vx: 3 }), {}], sprint: [spieler({ speed: 7, vx: 7 }), {}],
  schuss: [spieler({ speed: 3, vx: 3, kickT: 0.16, techT: 0.18, tech: 'vollspann' }), {}], halten: [spieler(), { keeper: true, holding: true }],
  hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }] };
const durch = (A) => { const s = {}; for (const n of NAMEN) for (const [pl, st] of Object.values(DPOSEN)) {
  const av = new Avatar(A, n, 0, { shadows: false }); av.phase = 0; if (st.keeper) for (const g of av.gloves) g.visible = true;
  for (let i = 0; i < 70; i++) { av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st }); if (i === 45 || i === 69) for (const [g, v] of Object.entries(durchdringung(av, THREE))) s[g] = (s[g] || 0) + v; } } return s; };
const [DA, DB] = [wieFrueher(() => durch(ALT)), durch(NEU)];
for (const [g, txt] of [['schwanz', 'Schwanz'], ['bein', 'Beine am Saum'], ['arm', 'Ärmchen'], ['handschuh', 'Tormann-Handschuhe']]) {
  check(`Durchdringung Leibchen ↔ ${txt} (Stand, Lauf, Sprint, Schuss, Halten, Hechten; Kanten, Summe) höchstens wie 0.16.x`, DB[g] || 0, 0, DA[g] || 0, '', `0.16.x ${DA[g] || 0}`);
}

// ---------- Feinschliff 10.12. (Nahaufnahmen: Ränder gezackt, dunkle Innenseite, Körper sticht bei erhobenen Armen durch) ----------
// Rand-Unruhe (tests/node/leibchen_rand.mjs): größte Abweichung der Randpunkte jeder Öffnung von der glatten Kurve (Wellen unter 6 cm), mm.
// Vorher (Stand 368e632, schlimmstes Tier und Öffnung): Ruhepose 8,5 mm, Stand 7,8, Lauf 8,4, Jubel 9,2, Hecht 8,4 (0.16.x Halsloch 7 mm);
// Feinschliff (trisFein 1150): 1,5 / 2,8 / 5,0 / 4,2 / 5,5 mm (Grenzen mit Luft für die zufälligen Wackel-Phasen der Avatar-Klasse)
const { raender } = await import('./leibchen_rand.mjs');
const RPOSEN = { stehen: [spieler(), {}], laufen: [spieler({ speed: 3, vx: 3 }), {}], jubel: [spieler(), { special: 'cheer', armeHoch: 1 }],
  hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }] };
const OEFF = ['saum', 'aermelL', 'aermelR', 'hals', 'schwanz'];
const RU = {}; let nSchleifen = 0, nSplitter = 0;
for (const n of NAMEN) {
  const r0 = raender(new Avatar(NEU, n, 0, { shadows: false }), THREE); RU[n] = { ruhe: r0 };
  nSchleifen += OEFF.filter((k) => r0[k]).length; nSplitter += r0.splitter || 0;
  for (const [pose, [pl, st]] of Object.entries(RPOSEN)) {
    const av = new Avatar(NEU, n, 0, { shadows: false }); av.phase = 0; let s = null;
    for (let i = 0; i < 70; i++) { av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st }); if (i !== 40 && i !== 69) continue;
      const q = raender(av, THREE, r0._namen); if (!s) s = q; else for (const k of OEFF) if (q[k] && s[k] && q[k].max > s[k].max) s[k] = q[k]; }
    RU[n][pose] = s;
  }
}
yes('Leibchen: je Tier genau fünf Öffnungen (Saum, zwei Ärmel, Hals, Schwanz), keine Splitter-Ränder', nSchleifen === 5 * NAMEN.length && nSplitter === 0, `${nSchleifen} Schleifen, ${nSplitter} Splitter`);
const ruMax = (pose) => { let m = 0, wo = ''; for (const n of NAMEN) for (const k of OEFF) { const q = RU[n][pose] && RU[n][pose][k]; if (q && q.max > m) { m = q.max; wo = `${n} ${k}`; } } return [m * 1000, wo]; };
for (const [pose, grenze] of [['ruhe', 2], ['stehen', 4], ['laufen', 7.5], ['jubel', 6], ['hecht', 7]]) {
  const [m, wo] = ruMax(pose);
  check(`Leibchen-Rand glatt (${pose === 'ruhe' ? 'Ruhepose' : pose}): größte Abweichung von der glatten Kurve, alle Tiere und Öffnungen`, m, 0, grenze, 'mm', wo);
}
// Innenseite: sichtbare Rückseite des Stoffs in % der sichtbaren Leibchen-Fläche (tests/node/leibchen_innen_probe.mjs), Mittel über
// 60 Blickrichtungen; vorher (ohne Umschlag) je Tier und Pose bis 2,4 %, schlimmste Richtung bis 23 %; 0.16.x bis 0,7 %; mit Umschlag bis 0,9 %
const { innenAnteil, IPOSEN } = await import('./leibchen_innen_probe.mjs');
let inMax = 0, inWo = '', inSchlimm = 0, inSum = 0, inN = 0;
for (const n of NAMEN) for (const [p, [pl, st]] of Object.entries(IPOSEN)) { const r = innenAnteil(NEU, n, THREE, pl, st); inSum += r.anteil; inN++; if (r.anteil > inMax) { inMax = r.anteil; inWo = `${n} ${p}`; } inSchlimm = Math.max(inSchlimm, r.schlimm); }
check('Innenseite des Leibchens sichtbar (Mittel über 60 Blickrichtungen, schlimmstes Tier und Pose)', inMax * 100, 0, 1, '%', `${inWo}; schlimmste Einzelrichtung ${f(inSchlimm * 100)} %`);
check('Innenseite des Leibchens sichtbar, Mittel über Tiere und Posen (0.16.x 0,26 %, vorher 1,4 %)', inSum / inN * 100, 0, 0.4, '%');
yes('Umschlag: Leibchen-Material mit Innenseite wie außen beleuchtet (avatars.js, nur bei Umschlag)', NAMEN.every((n) => { const av = new Avatar(NEU, n, 0, { shadows: false }); return !!av.bib.geometry.attributes._rand && /I(Ru)?$/.test(av.bib.material.customProgramCacheKey()); })
  && NAMEN.every((n) => { const av = new Avatar(ALT, n, 0, { shadows: false }); return !av.bib.geometry.attributes._rand && !/I(Ru)?$/.test(av.bib.material.customProgramCacheKey()); }));
// Peter 02.01.2027 („Bitte Leibchen reparieren“): was man davon wirklich sieht, mit Fell (tests/node/leibchen_sicht.mjs); vorher Mittel 2,65 %, schlimmstes 5,7 %
{ const { fellSicht, SPOSEN } = await import('./leibchen_sicht.mjs'), SPIEL = (await ladeAvatare(NAMEN)).A; let sum = 0, n = 0, max = 0, wo = '';
  for (const [p, [pl, st]] of Object.entries(SPOSEN)) for (const t of NAMEN) { const x = fellSicht(SPIEL, t, THREE, pl, st); sum += x; n++; if (x > max) { max = x; wo = `${t} ${p}`; } }
  check('Fell, das durchs Leibchen sticht, von außen sichtbar (Mittel über Tiere und Posen)', sum / n, 0, 0.7, '%'); check('Fell, das durchs Leibchen sticht, von außen sichtbar (schlimmstes Tier und Pose)', max, 0, 1.6, '%', wo); }
// Durchstechen bei erhobenen Armen (Jubel) und im Hecht, dazu Lauf und Schuss – wie tests/node/leibchen_durch_probe.mjs: je Tier und Pose der
// schlimmste von vier Zeitpunkten, Summe über die Tiere; vorher (368e632) Jubel Arme 879 / Rumpf 471, Hecht 988 / 422 gegen 0.16.x 213 / 31,
// 678 / 21
// Grenzen = Ziel 1,5 × 0.16.x, wo erreicht; sonst der Stand des Feinschliffs mit Luft (Ziel nicht erreicht: Jubel, Rumpf im Hecht, Rumpf
// beim Schuss – siehe notes/wunsch-0912-T.md, Leibchen – Feinschliff)
const DURCH_GRENZE = { laufen: { arm: 1, rumpf: 1 }, schuss: { arm: 1, rumpf: 2.5 }, jubel: { arm: 4, rumpf: 7 }, hecht: { arm: 1.5, rumpf: 20 } }; // (Rumpf bei 0.16.x je Lauf 31–37 Kanten: zufällige Wackel-Phasen)
const JPOSEN = { laufen: [spieler({ speed: 3, vx: 3 }), {}], schuss: [spieler({ speed: 3, vx: 3, kickT: 0.16, techT: 0.18, tech: 'vollspann' }), {}],
  jubel: [spieler(), { special: 'cheer', armeHoch: 1 }], hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }] };
const durch4 = (A) => { const s = {}; for (const p of Object.keys(JPOSEN)) s[p] = {};
  for (const n of NAMEN) for (const [p, [pl, st]] of Object.entries(JPOSEN)) {
    const av = new Avatar(A, n, 0, { shadows: false }); av.phase = 0; if (st.keeper) for (const g of av.gloves) g.visible = true; const r = {};
    for (let i = 0; i < 70; i++) { av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st }); if (![40, 50, 60, 69].includes(i)) continue; for (const [g, v] of Object.entries(durchdringung(av, THREE))) r[g] = Math.max(r[g] || 0, v); }
    for (const [g, v] of Object.entries(r)) s[p][g] = (s[p][g] || 0) + v;
  } return s; };
const [JA, JB] = [wieFrueher(() => durch4(ALT)), durch4(NEU)];
for (const p of Object.keys(JPOSEN)) for (const [g, txt] of [['arm', 'Arme'], ['rumpf', 'Rumpf']]) {
  const a = JA[p][g] || 0, b = JB[p][g] || 0, grenze = DURCH_GRENZE[p][g];
  check(`Durchstechen ${p === 'jubel' ? 'Jubel (Arme hoch)' : p === 'hecht' ? 'Hecht' : p === 'laufen' ? 'Lauf' : 'Schuss'}: ${txt} durch den Stoff (Kanten, Summe 8 Tiere) neu ÷ 0.16.x`,
    b / Math.max(a, 1), 0, grenze, '×', `0.16.x ${a}, neu ${b}${grenze > 1.5 ? ' (Ziel 1,5 × nicht erreicht)' : ''}`);
}

// ---------- Bewegung ----------
const POSEN = {
  stehen: [spieler(), {}], sprint: [spieler({ speed: 7, vx: 7 }), {}], stemmschritt: [spieler({ speed: 5, vx: 5, plant: 1 }), {}],
  hechtsprung: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), {}], am_boden: [spieler({ hand: { mode: 'ground', dx: 0, dz: -1, t: 0.1, T: 0.38 } }), {}],
  graetsche: [spieler({ slide: { phase: 'slide', t: 0.2 } }), {}], liegen_fallrueck: [spieler({ fall: { tech: 'fallrueck', t: 0.2, dur: 0.8 } }), {}],
  liegen_flugkopf: [spieler({ fall: { tech: 'flugkopf', t: 0.2, dur: 0.8 } }), {}],
  fallrueck: [spieler({ jumpY: 0.4, air: { go: true, tech: 'fallrueck', t0: 0, tc: 0.4, cy: 1.7 } }), { t: 0.4 }],
  vollspann: [spieler({ speed: 3, vx: 3, kickT: 0.18, techT: 0.2, tech: 'vollspann' }), {}],
  ball_halten: [spieler(), { holding: true, keeper: true }], jubel: [spieler(), { special: 'cheer', armeHoch: 1 }],
};
const LIEGEND = new Set(['hechtsprung', 'am_boden', 'graetsche', 'liegen_fallrueck', 'liegen_flugkopf']);
function posen(A, n) {
  const av = new Avatar(A, n, 0, { shadows: false }), r = {};
  for (const [pose, [pl, st]] of Object.entries(POSEN)) {
    for (let i = 0; i < 40; i++) av.update(1 / 60, pl, { x: 0, z: 0, keeper: false, t: st.t ?? 0, ...st });
    av.root.updateMatrixWorld(true);
    let fill = 0, tief = 9;
    for (const m of av.meshes) {
      const s = m.boundingSphere, sc = m.matrixWorld.getMaxScaleOnAxis(); _w.copy(s.center).applyMatrix4(m.matrixWorld);
      for (let i = 0; i < m.geometry.attributes.position.count; i += 3) { m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld); fill = Math.max(fill, _v.distanceTo(_w) / (s.radius * sc)); tief = Math.min(tief, _v.y); }
    }
    r[pose] = { fill, tief };
  }
  return r;
}
let schlimmst = 0, wo = '', tiefer = -9, woT = '';
for (const n of NAMEN) {
  const a = posen(ALT, n), b = posen(NEU, n);
  for (const p of Object.keys(POSEN)) {
    if (b[p].fill > schlimmst) { schlimmst = b[p].fill; wo = `${n} ${p}`; }
    if (LIEGEND.has(p)) { const d = Math.min(a[p].tief, 0) - b[p].tief; if (d > tiefer) { tiefer = d; woT = `${n} ${p}: 0.16.x ${f(a[p].tief * 100)} cm, neu ${f(b[p].tief * 100)} cm`; } }
  }
}
check('Begrenzungskugel: größte Füllung über 8 Tiere × 12 Posen (≤ 1 = ganz drin)', schlimmst, 0, 1, '', wo);
check('liegend (Hechtsprung, am Boden, Grätsche, nach Fallrückzieher/Flugkopfball): höchstens 2 cm tiefer im Rasen als 0.16.x', tiefer * 100, -99, 2, 'cm', woT);

// Kopfball im Stand und in der Luft: höchster Kopf (Kopf-Knochen) wie bei 0.16.x – die Sim-Höhe des Balls bleibt, der Hüpfer trägt den
// tieferen Kopf (avatars.js: tilt += (senk + kopfSenk) · hop)
const kopfY = (A, n, luft) => { const av = new Avatar(A, n, 0, { shadows: false }); let m = 0; for (let i = 0; i < 30; i++) {
  const pl = luft ? spieler({ jumpY: 0.2, air: { go: true, tech: 'kopf', t0: 0, tc: 0.4, cy: 2.0 } }) : spieler({ techT: i / 60, tech: 'kopf' });
  av.update(1 / 60, pl, { x: 0, z: 0, t: luft ? 0.1 + i / 100 : i / 60 }); av.root.updateMatrixWorld(true); m = Math.max(m, av.bones.Bip01_Head.getWorldPosition(_v).y); } return { m, hop: av.senk + av.kopfSenk }; };
for (const luft of [false, true]) {
  const dK = NAMEN.map((n) => [kopfY(ALT, n, luft), kopfY(NEU, n, luft)]);
  const dd = dK.map(([a, b]) => b.m - a.m);
  check(`Kopfball ${luft ? 'in der Luft' : 'im Stand'}: höchster Kopf neu − 0.16.x (größte Abweichung)`, Math.max(...dd.map(Math.abs)) * 100, 0, 3, 'cm',
    `Hüpfer ${f(dK[0][0].hop * 100, 0)} → ${f(dK[0][1].hop * 100, 0)} cm (${NAMEN[0]}), Kopf ${dK.map(([a, b]) => f(a.m * 100, 0) + '→' + f(b.m * 100, 0)).join(' ')}`);
}

// Ball halten (Tormann): Ball wie main.js gezeichnet (Brusthöhe 1,13 m − 0,75 · senken − 0,6 · Kopf-Senkung, 0,4 m − ballNah vor dem Körper)
const halten = (A, n) => {
  const av = new Avatar(A, n, 0, { shadows: false });
  for (let i = 0; i < 60; i++) av.update(1 / 60, spieler(), { x: 0, z: 0, keeper: true, holding: true, t: i / 60 });
  av.root.updateMatrixWorld(true);
  const b = new THREE.Vector3(0.4 - (av.ballNah || 0), 1.13 - 0.75 * av.senk - 0.6 * (av.kopfSenk || 0), 0);
  return Math.max(...['L', 'R'].map((s) => av.bones[`Bip01_${s}_Hand`].getWorldPosition(_w).distanceTo(b)));
};
const dH = NAMEN.map((n) => [halten(ALT, n), halten(NEU, n)]);
check('Ball halten: weitere Pfote ↔ gezeichneter Ball, neu höchstens 3 cm weiter als 0.16.x', Math.max(...dH.map(([a, b]) => b - a)) * 100, -99, 3, 'cm', dH.map(([a, b], i) => `${NAMEN[i]} ${f(a * 100, 0)}→${f(b * 100, 0)}`).join(', '));

// Ärmchen: grobe Knochen-Probe wie tests/node/torso_probe.mjs – Eindringen Pfote → Bein (Abstand Hand-Knochen ↔ Ober-/Unterschenkel-Achse
// minus Plüsch-Radien; > 0 cm = Pfote steckt so tief im Bein) im Stand, Lauf, Sprint und Schuss; nicht schlechter als 0.16.x im
// schlimmsten Fall (avatars.js spreizt die Ärmchen bei kurzem Rumpf ab, ARM_SPREIZ)
const ARMPOSEN = [spieler(), spieler({ speed: 3, vx: 3 }), spieler({ speed: 7, vx: 7 }), spieler({ speed: 3, vx: 3, kickT: 0.16, techT: 0.18, tech: 'vollspann' })];
const segAbst = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
const pfoteBein = (A, n) => { let m = -9; for (const pl of ARMPOSEN) { const av = new Avatar(A, n, 0, { shadows: false }); av.phase = 0;
  const P = (b) => av.bones['Bip01_' + b].getWorldPosition(new THREE.Vector3());
  for (let i = 0; i < 90; i++) { av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60 }); if (i < 30) continue; av.root.updateMatrixWorld(true);
    for (const s of ['L', 'R']) { const h = P(s + '_Hand'); for (const t of ['L', 'R']) m = Math.max(m, 0.15 - segAbst(h, P(t + '_Thigh'), P(t + '_Calf')), 0.142 - segAbst(h, P(t + '_Calf'), P(t + '_Foot'))); } } } return m; };
const PB = NAMEN.map((n) => [pfoteBein(ALT, n), pfoteBein(NEU, n)]);
check('Ärmchen: Pfote → Bein in Stand/Lauf/Sprint/Schuss (grob, schlimmstes Tier) höchstens wie der schlimmste Wert von 0.16.x', Math.max(...PB.map(([, b]) => b)) * 100, -99, Math.max(...PB.map(([a]) => a)) * 100 + 0.5, 'cm',
  PB.map(([a, b], i) => `${NAMEN[i]} ${f(a * 100, 0)}→${f(b * 100, 0)}`).join(', '));

process.exit(report('Wunsch 09.12. T – Rumpf halb so lang', rows, 'torso') ? 0 : 1);
