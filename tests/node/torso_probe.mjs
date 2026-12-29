// Wunsch 09.12. T (Rumpf halb so lang): grobe Durchdringungs-Probe Pfote ↔ Bein/Bauch je Tier und Pose (Knochen-Abstände minus
// Plüsch-Radien; > 0 = Pfote steckt so tief im Bein bzw. Bauch). Aufruf: node tests/node/torso_probe.mjs [ordner_alt] [ordner_neu]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { spieler } from './avatar_spieler.mjs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const { SAETZE, Avatar } = await import('../../src/render/avatars.js');
const NAMEN = [...new Set(SAETZE.kuscheltiere.roster4.flat())];
const [oa, on] = [process.argv[2] || 'assets/kuscheltiere_n16', process.argv[3] || 'assets/kuscheltiere'];
const ALT = (await ladeAvatare(NAMEN, { ordner: oa })).A, { A: NEU, THREE } = await ladeAvatare(NAMEN, { ordner: on });
const POSEN = { stehen: [spieler(), {}], laufen: [spieler({ speed: 3, vx: 3 }), {}], sprint: [spieler({ speed: 7, vx: 7 }), {}],
  jubel: [spieler(), { special: 'cheer', armeHoch: 1 }], jubel2: [spieler(), { special: 'cheer2', armeHoch: 1 }], klatschen: [spieler(), { special: 'clap' }],
  hecht: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), { keeper: true }], bereit: [spieler(), { keeper: true, ready: true }],
  schuss: [spieler({ speed: 3, vx: 3, kickT: 0.16, techT: 0.18, tech: 'vollspann' }), {}], kopfball: [spieler({ techT: 0.2, tech: 'kopf' }), {}] };
const P = (av, b) => av.bones['Bip01_' + b].getWorldPosition(new THREE.Vector3());
const segAbst = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
const R_PFOTE = 0.078, R_OS = 0.072, R_US = 0.064, R_BAUCH = 0.2;
function probe(A, n) {
  const r = {};
  for (const [pose, [pl, st]] of Object.entries(POSEN)) {
    const av = new Avatar(A, n, 0, { shadows: false }); let bein = -9, bauch = -9;
    for (let i = 0; i < 90; i++) {
      av.update(1 / 60, pl, { x: 0, z: 0, t: i / 60, ...st }); if (i < 30) continue; av.root.updateMatrixWorld(true);
      for (const s of ['L', 'R']) {
        const h = P(av, s + '_Hand');
        for (const t of ['L', 'R']) { bein = Math.max(bein, R_PFOTE + R_OS - segAbst(h, P(av, t + '_Thigh'), P(av, t + '_Calf')), R_PFOTE + R_US - segAbst(h, P(av, t + '_Calf'), P(av, t + '_Foot'))); }
        bauch = Math.max(bauch, R_PFOTE + R_BAUCH - segAbst(h, P(av, 'Pelvis'), P(av, 'Spine1')));
      }
    }
    r[pose] = [bein, bauch];
  }
  return r;
}
const f = (x) => (x * 100).toFixed(0).padStart(4);
console.log('Eindringen Pfote → Bein / Pfote → Bauch (cm, grob; ≤ 0 = frei), je Pose: alt | neu');
console.log('Tier     ' + Object.keys(POSEN).map((p) => p.padEnd(17)).join(''));
const sum = { alt: {}, neu: {} };
for (const n of NAMEN) {
  const a = probe(ALT, n), b = probe(NEU, n);
  console.log(n.padEnd(9) + Object.keys(POSEN).map((p) => `${f(a[p][0])}/${f(a[p][1])}|${f(b[p][0])}/${f(b[p][1])}`.padEnd(17)).join(''));
}
