// Wunsch 09.12.2026 T (langes Leibchen): Durchdringungen am Leibchen je Tier und Pose (tests/node/leibchen_durch.mjs) – Fell oder
// Tormann-Handschuh außen auf dem Stoff, wo der Stoff es decken müsste. Je Pose vier Zeitpunkte (Gangzyklus), gezählt der schlimmste; dazu die Ruhepose (GLB, ungestellt).
// Aufruf: node tests/node/leibchen_durch_probe.mjs [ordner …] [--tiere=Teddy]   (Standard: assets/kuscheltiere_s4 assets/kuscheltiere)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { spieler } from './avatar_spieler.mjs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar } = await import('../../src/render/avatars.js');
const { durchdringung } = await import('./leibchen_durch.mjs');
const TIERE = (process.argv.find((a) => a.startsWith('--tiere=')) || '').slice(8);
const NAMEN = [...new Set(SAETZE.kuscheltiere.roster4.flat())].filter((n) => !TIERE || TIERE.split(',').includes(n));
const ORDNER = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!ORDNER.length) ORDNER.push('assets/kuscheltiere_s4', 'assets/kuscheltiere');
export const POSEN = { stehen: [spieler(), {}], laufen: [spieler({ speed: 3, vx: 3 }), {}], sprint: [spieler({ speed: 7, vx: 7 }), {}],
  jubel: [spieler(), { special: 'cheer', armeHoch: 1 }], jubel2: [spieler(), { special: 'cheer2', armeHoch: 1 }], klatschen: [spieler(), { special: 'clap' }],
  hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }], bereit: [spieler(), { keeper: true, ready: true }],
  halten: [spieler(), { keeper: true, holding: true }], schuss: [spieler({ speed: 3, vx: 3, kickT: 0.16, techT: 0.18, tech: 'vollspann' }), {}],
  kopfball: [spieler({ techT: 0.2, tech: 'kopf' }), {}], graetsche: [spieler({ slide: { phase: 'slide', t: 0.2 } }), {}] };
const GEG = ['arm', 'bein', 'schwanz', 'rumpf', 'kopf', 'handschuh'];
const R = {};
for (const o of ORDNER) {
  const { A, THREE } = await ladeAvatare(NAMEN, { ordner: o });
  R[o] = {};
  for (const n of NAMEN) {
    R[o][n] = {};
    for (const [pose, [pl, st]] of Object.entries(POSEN)) {
      const av = new Avatar(A, n, 0, { shadows: false }); av.phase = 0; const r = {};
      if (st.keeper) for (const g of av.gloves) g.visible = true; // (Tormann: Handschuhe an wie im Spiel)
      for (let i = 0; i < 70; i++) {
        av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st });
        if (![40, 50, 60, 69].includes(i)) continue;
        const d = durchdringung(av, THREE);
        for (const [g, v] of Object.entries(d)) r[g] = Math.max(r[g] || 0, v);
      }
      R[o][n][pose] = r;
    }
  }
}
const zelle = (r) => GEG.filter((g) => r[g]).map((g) => `${g[0]}${g === 'handschuh' ? 'h' : ''}${r[g]}`).join(' ') || '–';
console.log('Durchdringungen am Leibchen (Kanten der Figur, die den Stoff schneiden; a Arm, b Bein, s Schwanz, r Rumpf, k Kopf, hh Handschuh; – = keine), je Pose: ' + ORDNER.join(' | '));
for (const n of NAMEN) {
  console.log(n);
  for (const pose of Object.keys(POSEN)) console.log(`  ${pose.padEnd(10)} ` + ORDNER.map((o) => zelle(R[o][n][pose]).padEnd(34)).join(' | '));
}
const summe = (o) => { const s = {}; for (const n of NAMEN) for (const p of Object.keys(POSEN)) for (const [g, v] of Object.entries(R[o][n][p])) s[g] = (s[g] || 0) + v; return s; };
console.log('\nSumme über Tiere und Posen: ' + ORDNER.map((o) => `${o}: ${zelle(summe(o))}`).join(' · '));
if (process.env.LB_JSON) (await import('node:fs')).writeFileSync(process.env.LB_JSON, JSON.stringify(R, null, 1));
