import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
// Peter 29.12.2026: „schau dass die Spielfiguren auch wirklich den Ball berühren, manchmal ist der Kopf oder der Fuß meterweit daneben beim Schuss
// oder Pass“. Ganze Spiele mit echten Figuren (60 Bilder/s, wie live gezeichnet): je Kick der kleinste Abstand Körperteil ↔ Oberfläche des
// GEZEICHNETEN Balls rund um den Kontakt. Aufruf: node tests/node/kontakt_probe.mjs [spiele] ["qs"] [sekunden]
import { pathToFileURL } from 'node:url';
import { ladeAvatare } from './avatar_node.mjs';
const { A, THREE } = await ladeAvatare(['Teddy', 'Hase', 'Fuchs']);
const { Avatar, fussKontakt } = await import('../../src/render/avatars.js');
const { makeParams } = await import('../../src/sim/params.js');
const { Game } = await import('../../src/sim/step.js');
const { AKRO2 } = await import('../../src/sim/technique.js');
const { teilPunkt, kontaktTeil } = await import('../../src/render/gelenke.js');
let BB = null; try { ({ BallBild: BB } = await import('../../src/render/ballbild.js')); } catch { /* Stand vor 0.42 */ }
const V = new THREE.Vector3(), FIG = ['Teddy', 'Hase', 'Fuchs'];
export const KOPF_R = 0.2; // m Kopfmitte (Knochen) ↔ Fell, grob
function teil(av, tech, seite) {
  const T = AKRO2[tech], n = T ? T.teil.toLowerCase() : kontaktTeil(tech), sd = seite > 0 ? 'R' : 'L', w = (b) => av.bones['Bip01_' + b].getWorldPosition(V).toArray();
  if (/kopf/.test(n)) return { n: 'kopf', p: w('Head'), r: KOPF_R };
  if (/brust/.test(n)) return { n: 'brust', p: w('Neck'), r: 0.22 };
  if (/oberschenkel/.test(n)) return { n: 'oberschenkel', p: w(sd + '_Calf'), r: 0.12 };
  if (/knie/.test(n)) return { n: 'knie', p: w(sd + '_Calf'), r: 0.05 };
  return { n: 'fuss', p: teilPunkt(w(sd + '_Foot'), /^sohle/.test(n) ? 'sohle' : /ferse/.test(n) ? 'ferse' : /innen/.test(n) ? 'innenseite' : /außen|aussen/.test(n) ? 'aussenrist' : 'spann', av.koerperAchsen(), seite), r: 0.04 };
}
export function messe(spiele = 1, qs = '', sek = 180, seed = 900, takte = 2) { // takte je Bild: 2 = 60 Bilder/s, 4 = 30
  const aus = [];
  for (let s = 0; s < spiele; s++) {
    const g = new Game(makeParams('perTeam=4&' + qs), seed + s, { match: true, human: -1, botLevel: 2, sonder: true });
    const avs = g.players.map((p, i) => new Avatar(A, FIG[i % 3], p.team, { shadows: false })), bb = BB ? new BB() : null; let offen = [];
    for (let f = 0; f < sek * 120 / takte && g.rules.phase !== 'end'; f++) {
      const ev = []; for (let k = 0; k < takte; k++) ev.push(...g.step([])); const b = g.ball; let bp = [b.p.x, b.p.y, b.p.z];
      if (bb && !/ballKontakt=0/.test(qs)) { bb.ereignisse(ev, g); if (bb.T) bb.trickLage(bb.T.p.x, bb.T.p.z); bp = [...bb.lage(bp, g.t)]; }
      for (const e of ev) if (e.type === 'kick' && !offen.some((o) => o.id === e.player && f - o.f < 3)) offen.push({ id: e.player, f, tech: e.tech, kind: e.kind, seite: g.players[e.player].kickFoot > 0 ? 1 : -1, l: 9, s: 9, y: e.y, d: Math.hypot(e.x - g.players[e.player].x, e.z - g.players[e.player].z) });
      g.players.forEach((p, i) => { const av = avs[i]; av.update(takte / 120, p, { x: p.x, z: p.z, t: g.t, face: p.face + ((p.skill2 && p.skill2.yaw) || 0), ball: bp, ballKontakt: bb ? bb.kontakt(p.id, g.t) : null, trick: bb ? bb.trickVon(p.id) : null, keeper: g.rules.keeper[p.team] === p.id, holding: b.held === p.id }); if (bb && av.kontaktLive) bb.rest(p.id, av.kontaktRest); });
      for (const o of offen) { const av = avs[o.id]; av.root.updateMatrixWorld(true); for (const sd of [1, -1]) { const t = teil(av, o.tech, sd), l = Math.max(0, Math.hypot(t.p[0] - bp[0], t.p[1] - bp[1], t.p[2] - bp[2]) - 0.11 - t.r); if (sd === (av.kickFussVor || o.seite) && l < o.s) o.s = l; if (l < o.l) { o.l = l; o.n = t.n; o.wann = f - o.f; } } }
      offen = offen.filter((o) => { if (f - o.f < 9) return true; aus.push(o); return false; });
    }
  }
  return aus;
}
export function bericht(aus) {
  const G = {}; for (const o of aus) for (const k of ['alle', o.n, o.kind + ' ' + o.tech]) (G[k] = G[k] || []).push(o.l);
  const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
  return Object.entries(G).sort((a, b) => b[1].length - a[1].length).map(([k, a]) => { a.sort((x, y) => x - y); return `${k.padEnd(22)} n ${String(a.length).padStart(4)}  Mitte ${q(a, 0.5).toFixed(2)}  90% ${q(a, 0.9).toFixed(2)}  max ${a[a.length - 1].toFixed(2)} m  über 10 cm: ${Math.round(a.filter((x) => x > 0.1).length / a.length * 100)} %`; }).join('\n');
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = messe(+(process.argv[2] || 1), process.argv[3] || '', +(process.argv[4] || 180), 900, +(process.argv[5] || 2)); if (process.argv[6] === 'schussfuss') for (const o of r) o.l = o.s; console.log(bericht(r));
  console.log('schlimmste:', r.sort((a, b) => b.l - a.l).slice(0, 8).map((o) => `${o.tech}/${o.kind} ${o.l.toFixed(2)} (Ball ${o.d.toFixed(2)} m weg, Höhe ${o.y.toFixed(2)})`).join('; '));
}
