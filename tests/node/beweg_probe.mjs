// Wie beweglich sind die Figuren? Winkelspanne (Grad) der Gelenke im Figuren-Raum je Bewegung (Peter 01.01.2027: „weniger steif und unbeweglich“)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
const { ladeAvatare } = await import('./avatar_node.mjs');
const NAMEN = (process.argv[2] || 'Teddy,Pinguin,Hase').split(',');
const { A, THREE } = await ladeAvatare(NAMEN); const { Avatar } = await import('../../src/render/avatars.js');
const sp = (o = {}) => ({ face: 0, speed: 0, vx: 0, vz: 0, plant: 0, kickT: 9, kickFoot: 1, techT: 9, tech: '', hand: { mode: 'none', dx: 0, dz: 0, t: 0, T: 0.38 }, jumpY: 0, air: null, fall: null, slide: null, P: {}, ...o });
const DT = 1 / 60, K = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Thigh', 'L_Calf', 'L_Foot'];
const LAGEN = { stehen: () => sp(), gehen: () => sp({ speed: 1.5, vx: 1.5 }), traben: () => sp({ speed: 3.5, vx: 3.5 }), sprint: () => sp({ speed: 7, vx: 7 }),
  kurve: (t) => sp({ speed: 5, vx: 5, face: t * 3 }), schuss: (t) => { const k = t % 1.2; return sp({ speed: 3, vx: 3, kickT: k, techT: k, tech: 'vollspann' }); } };
for (const n of NAMEN) { const av0 = new Avatar(A, n, 0, { shadows: false }); if (n === NAMEN[0]) console.log('Knochen', Object.keys(av0.bones).filter((b) => !/Finger|Toe|Auge|Ohr/.test(b)).join(' '));
  for (const [name, f] of Object.entries(LAGEN)) {
    const av = new Avatar(A, n, 0, { shadows: false }), ruhe = {}, mm = {}; let t = 0, by = [9, -9], bx = [9, -9]; const q = new THREE.Quaternion(), p = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Euler();
    for (let i = 0; i < 260; i++, t += DT) { const pl = f(t); av.update(DT, pl, { x: 0, z: 0, keeper: false, t, ball: [3 * Math.cos(pl.face), 0.11, 3 * Math.sin(pl.face)] }); if (i < 100) continue; av.root.updateMatrixWorld(true); av.root.getWorldQuaternion(p).invert();
      for (const k of K) { const b = av.bones['Bip01_' + k]; if (!b) continue; q.copy(b.parent.quaternion); // Gelenkwinkel gegen das Elternteil: Drehung gegen die erste Messung
        const r = ruhe[k] || (ruhe[k] = b.quaternion.clone()), w = 2 * Math.acos(Math.min(1, Math.abs(r.dot(b.quaternion)))) * 57.3; mm[k] = Math.max(mm[k] || 0, w); }
      av.bones.Bip01_Pelvis.getWorldPosition(v).sub(av.root.position).applyQuaternion(p); by = [Math.min(by[0], v.y), Math.max(by[1], v.y)]; bx = [Math.min(bx[0], v.x), Math.max(bx[1], v.x)]; }
    console.log(n.padEnd(8), name.padEnd(7), K.map((k) => `${k.replace('L_', '')} ${(mm[k] ?? -1).toFixed(0)}`).join(' · '), '| Hüfte hoch', ((by[1] - by[0]) * 100).toFixed(1), 'cm quer', ((bx[1] - bx[0]) * 100).toFixed(1), 'cm');
  } }
