// W2112 Rabona: Ablauf aus der echten Simulation an der Kuscheltier-Figur (Werkzeug wie w1712_posen.mjs) – Fuß ↔ Ball beim Kontakt, Beine
// überkreuzt, tiefster Knochen, Posen-Abstand zu allen Spezialkicks und zu den anderen Bodentechniken.
// Aufruf: node tests/node/w2112_posen.mjs
import { pathToFileURL } from 'node:url';
import { ladeAvatare } from './avatar_node.mjs';
import { SPEZIAL, messeAlle, deskriptor, abstand } from './w1712_posen.mjs';
const { A, THREE } = await ladeAvatare(['Teddy', 'Hase', 'Fuchs']);
const { Avatar } = await import('../../src/render/avatars.js');
const { makeParams } = await import('../../src/sim/params.js');
const { Game } = await import('../../src/sim/step.js');
const { teilPunkt, kontaktTeil } = await import('../../src/render/gelenke.js');
const PUNKTE = ['Pelvis', 'Neck', 'Head', ...['R', 'L'].flatMap((s) => ['Thigh', 'Calf', 'Foot', 'Toe0', 'UpperArm', 'Forearm', 'Hand'].map((b) => `${s}_${b}`))].map((b) => 'Bip01_' + b);

// Lage im Feld: Spieler 1 (rechtsfuß) links bzw. 2 (linksfuß) rechts, Ball am Fuß, Kick vorgemerkt
const PC = {}; // Regler je Schalter-Satz einmal (die Pass-Tabellen hängen daran)
export function lage(qs, { art = 'schuss', id = 1, seed = 5, x = 7, v = 2.5, versatz = 0.45 } = {}) {
  const g = new Game(PC[qs] || (PC[qs] = makeParams(qs)), seed, { match: true, human: id, bots: false }), s = id === 1 ? -1 : 1, kind = art === 'schuss' ? 'shot' : 'pass';
  g.rules.phase = 'play';
  g.players.forEach((p, i) => p.place(...[[-11, 0], [8.5, 0.5], [8.5, -0.5], [11.5, 0, Math.PI], [-8, 6], [-9, -6]][i]));
  const p = g.players[id], z = s * (art === 'schuss' ? 2.8 : 5), f = art === 'schuss' ? -s * 0.35 : 0, c = Math.cos(f), q = Math.sin(f);
  p.place(x, z, f); g.rules.updateKeepers(0, true);
  g.ball.place(x + c * versatz, g.ball.r, z + q * versatz); g.ball.v.set(c * v * 0.8, 0, q * v * 0.8); p.vx = c * v; p.vz = q * v; p.speed = v; g.lastTouch = id; p.lastTouchT = g.t;
  p.pending = { kind, mode: 'auto', power: null, stick: null, dir: [c, q], cx: 0, cy: 0, age: 0, t: g.t, locked: false, tap: true, btn: kind, immer: false };
  return g;
}
export function ablaufBoden(qs, o = {}, figur = 'Teddy') {
  const g = lage(qs, o), p = g.players[o.id || 1], av = new Avatar(A, figur, 0, { shadows: false });
  const st = () => ({ x: p.x, z: p.z, t: g.t, face: p.face, ball: [g.ball.p.x, g.ball.p.y, g.ball.p.z] });
  if (o.tech) { p.pending = null; }
  for (let i = 0; i < 18; i++) av.update(1 / 60, p, st());
  const frames = []; let k = null, bod = 9, luecke = 9, wo = null, kreuz = -9;
  for (let i = 0; i < 160; i++) {
    const vorBall = [g.ball.p.x, g.ball.p.y, g.ball.p.z];
    if (o.tech && i === 20) { p.tech = o.tech; p.techT = 0; p.kickT = 0; p.kickFoot = 1; k = { t: g.t, tech: o.tech, face: p.face, foot: 1 }; }
    g.step([]);
    const e = g.events.find((x) => x.type === 'kick' && x.player === p.id);
    if (e && !k) { k = { t: g.t, tech: e.tech, face: p.face, foot: p.kickFoot, ball: [e.x, e.y, e.z], e, last: p.lastKick, vor: vorBall }; }
    av.update(1 / 120, p, st()); av.root.updateMatrixWorld(true);
    const pts = {}; for (const b of PUNKTE) pts[b] = av.bones[b].getWorldPosition(new THREE.Vector3()).toArray();
    for (const b of PUNKTE) bod = Math.min(bod, pts[b][1]);
    frames.push({ at: g.t, pts, ach: av.koerperAchsen() });
    if (k && g.t - k.t > 0.75) break;
  }
  if (!k) return null;
  const sd = k.foot > 0 ? 'R' : 'L', an = sd === 'R' ? 'L' : 'R';
  for (const f of frames) {
    f.t = f.at - k.t; f.u = f.t < 0 ? Math.max(0, 1 + f.t / 0.17) : 1;
    if (k.ball && f.t >= -0.02 && f.t <= 0.03) {
      const q = teilPunkt(f.pts[`Bip01_${sd}_Foot`], kontaktTeil(k.tech), f.ach, k.foot), l = Math.hypot(q[0] - k.ball[0], q[1] - k.ball[1], q[2] - k.ball[2]) - 0.11;
      if (l < luecke) { luecke = l; wo = f.t; }
    }
    // überkreuzt: Schussfuß wie weit (m) jenseits des Standfußes auf der Standbeinseite (im Rahmen des Körpers)
    if (f.t >= 0 && f.t < 0.3) { const re = [f.ach.right[0], f.ach.right[2]], a = f.pts[`Bip01_${sd}_Foot`], b = f.pts[`Bip01_${an}_Foot`]; kreuz = Math.max(kreuz, -k.foot * ((a[0] - b[0]) * re[0] + (a[2] - b[2]) * re[1])); }
  }
  const ab = { tech: k.tech, frames: frames.filter((f) => f.t > -0.172), fAng: k.face, foot: k.foot };
  return { frames, k, luecke, wo, boden: bod, kreuz, d: deskriptor(ab), g, p };
}
export const BODEN = ['vollspann', 'innenrist', 'aussenrist', 'ferse', 'megaferse', 'lupfer', 'jongl'];
export function vergleich(qs = 'rabonaAnteil=9&rabonaSchuss=9') {
  const r = ablaufBoden(qs), alle = messeAlle(), aus = {};
  for (const t of SPEZIAL) aus[t] = abstand(r.d, alle.res[t].d);
  for (const t of BODEN) aus[t] = abstand(r.d, ablaufBoden('rabona=0', { tech: t }).d);
  return Object.entries(aus).sort((a, b) => a[1] - b[1]);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [f, o] of [['Teddy', {}], ['Hase', {}], ['Fuchs', { id: 2 }], ['Teddy', { art: 'flanke' }], ['Hase', { art: 'flanke', id: 2 }], ['Teddy', { v: 5, versatz: 0.8 }], ['Hase', { v: 0.1, versatz: 0.4 }]]) {
    const r = ablaufBoden('rabonaAnteil=9&rabonaSchuss=9', o, f);
    console.log(f, JSON.stringify(o), r ? `${r.k.tech} Lücke ${r.luecke.toFixed(2)} bei ${r.wo?.toFixed(3)} · überkreuzt ${r.kreuz.toFixed(2)} m · Boden ${r.boden.toFixed(2)} · ${(r.k.last.speed * 3.6).toFixed(0)} km/h` : 'kein Kick');
  }
  console.log(vergleich().slice(0, 9).map(([t, d]) => `${t} ${d.toFixed(2)}`).join(', '));
}
