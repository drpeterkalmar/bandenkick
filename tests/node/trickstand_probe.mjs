import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
// Peter 29.12.2026: schwebt die Figur beim Trick? Je Trick Höhe des tieferen Knöchels über seiner Ruhelage und Abstand Fuß ↔ Ball (Spiele wie kontakt_probe)
// Aufruf: node tests/node/trickstand_probe.mjs [spiele]
import { ladeAvatare } from './avatar_node.mjs';
const { A, THREE } = await ladeAvatare(['Teddy', 'Hase', 'Fuchs']);
const { Avatar } = await import('../../src/render/avatars.js'), { makeParams } = await import('../../src/sim/params.js'), { Game } = await import('../../src/sim/step.js'), { BallBild } = await import('../../src/render/ballbild.js');
const V = new THREE.Vector3(), FIG = ['Teddy', 'Hase', 'Fuchs'], Z = {};
for (let s = 0; s < +(process.argv[2] || 3); s++) {
  const g = new Game(makeParams('perTeam=4'), 'ts' + s, { match: true, human: -1, botLevel: 2, sonder: true }), avs = g.players.map((p, i) => new Avatar(A, FIG[i % 3], p.team, { shadows: false })), bb = new BallBild();
  while (g.rules.phase !== 'end' && g.t < 200) {
    const ev = [...g.step([]), ...g.step([])], b = g.ball; bb.ereignisse(ev, g); if (bb.T) bb.trickLage(bb.T.p.x, bb.T.p.z);
    const bp = [...bb.lage([b.p.x, b.p.y, b.p.z], g.t)];
    g.players.forEach((p, i) => { const av = avs[i], T = bb.trickVon(p.id); av.update(1 / 60, p, { x: p.x, z: p.z, t: g.t, face: p.face + ((p.skill2 && p.skill2.yaw) || 0), ball: bp, ballKontakt: bb.kontakt(p.id, g.t), trick: T, keeper: g.rules.keeper[p.team] === p.id, holding: b.held === p.id }); if (av.kontaktLive) bb.rest(p.id, av.kontaktRest);
      if (!T || T.w < 0.95) return; av.root.updateMatrixWorld(true); let h = 9, d = 9;
      for (const sd of ['R', 'L']) { const f = av.bones['Bip01_' + sd + '_Foot'].getWorldPosition(V); h = Math.min(h, f.y - av.ruhe.knoechel); d = Math.min(d, f.distanceTo(new THREE.Vector3(...bp))); }
      (Z[T.id] = Z[T.id] || []).push([h, d, T.u]); });
  }
}
for (const [id, a] of Object.entries(Z)) { const h = a.map((x) => x[0]).sort((x, y) => x - y), d = a.map((x) => x[1]).sort((x, y) => x - y), n = a.length; console.log(id.padEnd(13), 'Bilder', n, '| tieferer Fuß über Boden: Mitte', h[n >> 1].toFixed(3), '90%', h[Math.floor(n * 0.9)].toFixed(3), 'max', h[n - 1].toFixed(3), 'über 5 cm:', Math.round(h.filter((x) => x > 0.05).length / n * 100) + '% | Knöchel-Ballmitte Mitte', d[n >> 1].toFixed(2), '90%', d[Math.floor(n * 0.9)].toFixed(2)); }
