// Wunsch 09.12.2026 T (Leibchen – Feinschliff): Rand-Unruhe des Leibchens je Tier, Öffnung und Pose (Rechnung: tests/node/leibchen_rand.mjs).
// Spalten: Ruhepose (GLB, ungestellt) und Posen der echten Avatar-Klasse (Stand mit Ärmchen-Abspreizen, Lauf 3 m/s, Jubel mit Armen hoch,
// Hecht); je Zelle größte Abweichung der Randpunkte von der glatten Kurve in mm (Mittel der zwei Zeitpunkte 40/69 → der schlimmere),
// dazu der größte Gewichtssprung zwischen benachbarten Randpunkten.
// Aufruf: node tests/node/leibchen_rand_probe.mjs [ordner …] [--tiere=Teddy,Fuchs] [--rms]   (Standard: assets/kuscheltiere_n16 assets/kuscheltiere)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { spieler } from './avatar_spieler.mjs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar } = await import('../../src/render/avatars.js');
const { raender } = await import('./leibchen_rand.mjs');
const TIERE = (process.argv.find((a) => a.startsWith('--tiere=')) || '').slice(8), RMS = process.argv.includes('--rms');
const NAMEN = [...new Set(SAETZE.kuscheltiere.roster4.flat())].filter((n) => !TIERE || TIERE.split(',').includes(n));
const ORDNER = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!ORDNER.length) ORDNER.push('assets/kuscheltiere_n16', 'assets/kuscheltiere');
export const RPOSEN = { stehen: [spieler(), {}], laufen: [spieler({ speed: 3, vx: 3 }), {}], jubel: [spieler(), { special: 'cheer', armeHoch: 1 }],
  hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }] };
const OEFF = ['saum', 'aermelL', 'aermelR', 'hals', 'schwanz'];
const f = (x, d = 1) => x.toFixed(d).replace('.', ',');
const R = {};
for (const o of ORDNER) {
  const { A, THREE } = await ladeAvatare(NAMEN, { ordner: o });
  R[o] = {};
  for (const n of NAMEN) {
    const av0 = new Avatar(A, n, 0, { shadows: false });
    const ruhe = raender(av0, THREE);
    const r = { ruhe };
    for (const [pose, [pl, st]] of Object.entries(RPOSEN)) {
      const av = new Avatar(A, n, 0, { shadows: false }); av.phase = 0; let schlimm = null;
      for (let i = 0; i < 70; i++) {
        av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st });
        if (i !== 40 && i !== 69) continue;
        const q = raender(av, THREE, ruhe._namen);
        if (!schlimm) schlimm = q; else for (const k of OEFF) if (q[k] && schlimm[k] && q[k].max > schlimm[k].max) schlimm[k] = q[k];
      }
      r[pose] = schlimm;
    }
    R[o][n] = r;
  }
}
const SP = ['ruhe', ...Object.keys(RPOSEN)];
const zelle = (q) => (q ? (RMS ? `${f(q.rms * 1000)}/${f(q.max * 1000)}` : f(q.max * 1000)) : '–');
console.log(`Rand-Unruhe des Leibchens (${RMS ? 'RMS/größte' : 'größte'} Abweichung von der glatten Kurve, mm; Wellen unter 6 cm), Gewichtssprung am Rand (0…2), Punkte/Länge der Schleife`);
for (const o of ORDNER) {
  console.log(`\n${o}`);
  console.log('Tier      Öffnung   ' + SP.map((p) => p.padEnd(RMS ? 11 : 7)).join(' ') + ' Sprung  Punkte  Länge');
  for (const n of NAMEN) {
    const r = R[o][n];
    for (const k of OEFF) {
      if (!r.ruhe[k]) continue;
      console.log(`${n.padEnd(9)} ${k.padEnd(9)} ` + SP.map((p) => zelle(r[p] && r[p][k]).padEnd(RMS ? 11 : 7)).join(' ') + ` ${f(r.ruhe[k].sprung, 2).padStart(5)}  ${String(r.ruhe[k].n).padStart(5)}  ${f(r.ruhe[k].L * 100, 0).padStart(4)} cm`);
    }
    if (r.ruhe.splitter) console.log(`${n.padEnd(9)} Splitter-Schleifen (< 6 Punkte oder doppelt): ${r.ruhe.splitter}`);
  }
}
// Zusammenfassung: je Stand und Pose das Mittel über Tiere der größten Abweichung je Öffnung (Ärmel zusammen)
console.log('\nMittel über die Tiere (größte Abweichung, mm):');
for (const o of ORDNER) {
  const m = (p, ks) => { const v = []; for (const n of NAMEN) for (const k of ks) { const q = R[o][n][p] && R[o][n][p][k]; if (q) v.push(q.max * 1000); } return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
  console.log(`  ${o}: ` + SP.map((p) => `${p} Saum ${f(m(p, ['saum']))} Ärmel ${f(m(p, ['aermelL', 'aermelR']))} Hals ${f(m(p, ['hals']))} Schwanz ${f(m(p, ['schwanz']))}`).join(' · '));
}
if (process.env.LB_JSON) (await import('node:fs')).writeFileSync(process.env.LB_JSON, JSON.stringify(R, (k, v) => (k.startsWith('_') ? undefined : v), 1));
