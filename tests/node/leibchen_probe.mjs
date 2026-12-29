// Wunsch 09.12.2026 T (Leibchen wieder groß): Leibchen-Fläche je Tier und Stand – absolut (GLB) und projiziert aus der Spielkamera
// quer (8,4 m hoch, 13 m seitlich) und hoch (13,8 m hoch hinter dem Tor), dazu Anteil an der sichtbaren Figur und das Rückennummer-Feld.
// Rechnung: tests/node/leibchen_flaeche.mjs. Aufruf: node tests/node/leibchen_probe.mjs [ordner …] [--tiere=Teddy,Fuchs]
//   Standard: assets/kuscheltiere_n16 (?tierform=3, Bezug = 100 %) und assets/kuscheltiere (Standard)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { spieler } from './avatar_spieler.mjs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar } = await import('../../src/render/avatars.js');
const { leibchenFlaechen, nummerMass } = await import('./leibchen_flaeche.mjs');
const TIERE = (process.argv.find((a) => a.startsWith('--tiere=')) || '').slice(8); // --tiere=Teddy,Fuchs: nur diese
const NAMEN = [...new Set(SAETZE.kuscheltiere.roster4.flat())].filter((n) => !TIERE || TIERE.split(',').includes(n));
const ORDNER = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!ORDNER.length) ORDNER.push('assets/kuscheltiere_n16', 'assets/kuscheltiere');
const t0 = Date.now(), R = {};
for (const o of ORDNER) {
  const { A, THREE } = await ladeAvatare(NAMEN, { ordner: o });
  R[o] = Object.fromEntries(NAMEN.map((n) => [n, { ...leibchenFlaechen(A, n, THREE, Avatar, spieler), nummer: nummerMass(A, n, THREE, Avatar) }]));
}
const f = (x, d = 1) => x.toFixed(d).replace('.', ',');
const B = ORDNER[0];
console.log(`Leibchen je Tier (absolut dm², projiziert quer/hoch dm² sichtbar; % = Anteil an ${B}; Anteil an der sichtbaren Figur; Nummernfeld cm)`);
for (const o of ORDNER) {
  console.log(`\n${o}`);
  console.log('Tier      absolut          quer             hoch             Anteil Figur quer/hoch   Nummer h / Mitte über Becken / Breite   Saum unter Becken');
  for (const n of NAMEN) {
    const r = R[o][n], b = R[B][n], pc = (k) => `${f(100 * r[k] / b[k], 0)} %`.padStart(6);
    console.log(`${n.padEnd(9)} ${f(r.abs * 100, 2).padStart(5)} ${pc('abs')}   ${f(r.quer * 100, 2).padStart(5)} ${pc('quer')}   ${f(r.hoch * 100, 2).padStart(5)} ${pc('hoch')}   ${f(r.anteilQuer * 100, 1).padStart(5)} / ${f(r.anteilHoch * 100, 1).padStart(5)} %       ${f(r.nummer.h * 100).padStart(5)} / ${f(r.nummer.mitte * 100).padStart(5)} / ${f(r.nummer.bogen * 100).padStart(5)} cm (${f(r.nummer.breit, 2)} rad)   ${f(-r.saum * 100).padStart(5)} cm`);
  }
}
const min = (o, k) => Math.min(...NAMEN.map((n) => R[o][n][k] / R[B][n][k]));
console.log('\nkleinster Anteil je Stand an ' + B + ': ' + ORDNER.map((o) => `${o}: abs ${f(100 * min(o, 'abs'), 0)} %, quer ${f(100 * min(o, 'quer'), 0)} %, hoch ${f(100 * min(o, 'hoch'), 0)} %`).join(' · '));
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
if (process.env.LB_JSON) (await import('node:fs')).writeFileSync(process.env.LB_JSON, JSON.stringify(R, null, 1));
