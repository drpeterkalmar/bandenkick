// Peter 31.12.2026 („Innen und außenrist sind immer noch vertauscht“): prüft das GEZEICHNETE Bild statt der Rechnung. Ganze Spiele mit echten
// Figuren (60 Bilder/s): Mit welchem Bein und welcher Fußseite trifft die Figur, und passt das zum Namen (Innenrist/Außenrist) und zur Richtung?
// Aufruf: node tests/node/rist_bild.mjs [spiele] ["qs"] [sekunden]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { pathToFileURL } from 'node:url';
import { ladeAvatare } from './avatar_node.mjs';
const { A, THREE } = await ladeAvatare(['Teddy', 'Hase', 'Fuchs']);
const { Avatar } = await import('../../src/render/avatars.js');
const { makeParams } = await import('../../src/sim/params.js');
const { Game } = await import('../../src/sim/step.js');
Avatar.beinFix = process.env.BEINFIX !== '0'; const BILD = +(process.env.BILD || 1);
const V = new THREE.Vector3(), FIG = ['Teddy', 'Hase', 'Fuchs'], INNEN = new Set(['innen', 'innenrist', 'kurve']), AUSSEN = new Set(['aussen', 'aussenrist']);

export function messe(spiele = 1, qs = '', sek = 180, seed = 900) {
  const aus = [];
  for (let s = 0; s < spiele; s++) {
    const P = makeParams(qs); Avatar.animVor = P.animvor; // wie main.js
    const g = new Game(P, seed + s, { match: true, human: -1, botLevel: 2, sonder: true });
    const avs = g.players.map((p, i) => new Avatar(A, FIG[i % 3], p.team, { shadows: false })), letzter = g.players.map(() => -9);
    let offen = [];
    for (let f = 0; f < sek * 60 && g.rules.phase !== 'end'; f++) {
      const ev = [...g.step([])]; ev.push(...g.step([]));
      const b = g.ball, bp = [b.p.x, b.p.y, b.p.z];
      for (const e of ev) {
        if (e.type !== 'kick') continue;
        const p = g.players[e.player];
        if (INNEN.has(e.tech) || AUSSEN.has(e.tech)) offen.push({ id: e.player, f, e, fuss: p.kickFoot > 0 ? 1 : -1, face: p.face, px: p.x, pz: p.z, seit: g.t - letzter[e.player] });
        letzter[e.player] = g.t;
      }
      g.players.forEach((p, i) => avs[i].update(1 / 60, p, { x: p.x, z: p.z, t: g.t, face: p.face + ((p.skill2 && p.skill2.yaw) || 0), ball: bp, keeper: g.rules.keeper[p.team] === p.id, holding: b.held === p.id }));
      offen = offen.filter((o) => {
        if (f - o.f < BILD) return true; // so viele Bilder nach dem Kontaktbild wird gemessen
        const av = avs[o.id], e = o.e; av.root.updateMatrixWorld(true);
        const w = (n) => av.bones['Bip01_' + n].getWorldPosition(V).toArray();
        const bein = av.techBein && av.tpW > 0.05 ? (av.techBein === 'R' ? 1 : -1) : o.fuss, sd = bein > 0 ? 'R' : 'L';
        const a = w(sd + '_Foot'), z = w(sd + '_Toe0'), an = w((bein > 0 ? 'L' : 'R') + '_Foot'), l = Math.hypot(z[0] - a[0], z[2] - a[2]) || 1, vx = (z[0] - a[0]) / l, vz = (z[2] - a[2]) / l;
        const rx = -Math.sin(o.face), rz = Math.cos(o.face), h = w('R_Thigh'), hl = w('L_Thigh'); // r = rechts der Figur
        const D = (p) => Math.hypot(p[0] - e.x, p[2] - e.z);
        const Q = (x, z) => [(x * Math.cos(o.face) + z * Math.sin(o.face)), (x * rx + z * rz) * bein]; // [vorn, außen] im Körper beim Kontakt
        const roh = { ball: Q(e.x - o.px, e.z - o.pz), fuss: Q(a[0] - o.px, a[2] - o.pz), ri: Math.atan2(Q(e.dx, e.dz)[1], Q(e.dx, e.dz)[0]) * 57.3, tw: av.tpGl ? av.tpGl.twist : 0, tpW: av.tpW, wurzel: Math.atan2(Math.sin(-av.root.rotation.y + Math.PI / 2 - o.face), Math.cos(-av.root.rotation.y + Math.PI / 2 - o.face)) * 57.3 * bein, t: g.t, mode: (p0 => p0 && p0.mode)(g.players[o.id].lastKick) };
        aus.push({ roh, tech: e.tech, kind: e.kind, innen: INNEN.has(e.tech), beinFalsch: bein !== o.fuss, seit: o.seit, richtigR: (h[0] - hl[0]) * rx + (h[2] - hl[2]) * rz > 0,
          aussen: (-e.dx * vz + e.dz * vx) * bein,                        // Schussrichtung quer zum gezeichneten Fuß: + = zur Außenseite
          lage: (-(e.x - a[0]) * vz + (e.z - a[2]) * vx) * bein,          // Treffpunkt quer zum gezeichneten Fuß: + = Außenseite
          zeh: (([bx, bz]) => Math.atan2((vz * bx - vx * bz) * bein, vx * bx + vz * bz) * 57.3)([Math.sin(av.root.rotation.y), Math.cos(av.root.rotation.y)]), // Zehen nach außen (+) oder innen (−)
          anderer: D(an) < D(a) });
        return false;
      });
    }
  }
  return aus;
}

export function bericht(r) {
  const G = {}; for (const o of r) for (const k of ['alle', `${o.kind} ${o.tech}`]) (G[k] ||= []).push(o);
  const pr = (a, f) => `${Math.round(100 * a.filter(f).length / a.length)} %`, med = (a, f) => a.map(f).sort((x, y) => x - y)[a.length >> 1];
  return Object.entries(G).map(([k, a]) => `${k.padEnd(18)} n ${String(a.length).padStart(4)} · falsches Bein ${pr(a, (o) => o.beinFalsch)} · Richtung zur falschen Fußseite ${pr(a, (o) => (o.innen ? o.aussen > 0.15 : o.aussen < -0.15))} · Ball auf der falschen Fußseite ${pr(a, (o) => (o.innen ? o.lage > 0.03 : o.lage < -0.03))} · Fuß zeigt falsche/unklare Seite ${pr(a, (o) => (o.innen ? o.zeh < 20 : o.zeh > -8))} · Zehen nach außen ${med(a, (o) => o.zeh).toFixed(0)}° · anderer Fuß näher ${pr(a, (o) => o.anderer)}`).join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = messe(+(process.argv[2] || 1), process.argv[3] || '', +(process.argv[4] || 180)), F = r.filter((o) => o.beinFalsch);
  console.log(bericht(r));
  console.log(`R-Knochen liegt rechts ${r.filter((o) => o.richtigR).length}/${r.length} · falsches Bein, davon letzter Kick < 0,45 s her: ${F.filter((o) => o.seit < 0.45).length}/${F.length}`);
}
