// Das getroffene Tor fliegt in Stücken davon (Peter 25.12.: „das tor fast nuklear gesprengt“, src/sim/druckwelle.js). Ein Draw-Call;
// jede Lage folgt allein aus dem Alter des Einschlags (Zeitlupe und Wiederholung stimmen).
import * as THREE from 'three';
import { mulberry32 } from './stimmung.js';
const G = 9.81, JE = 2, _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _d = new THREE.Quaternion(), _s = new THREE.Vector3();
export class TorBruch {
  constructor(scene, stangen, material) { // stangen: [a, b, r] je Stange beider Tore
    this.stuecke = { 1: [], '-1': [] }; const rnd = mulberry32(2512), hoch = new THREE.Vector3(0, 1, 0);
    for (const [a, b, r] of stangen) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B) / JE, q = new THREE.Quaternion().setFromUnitVectors(hoch, B.clone().sub(A).normalize());
      for (let i = 0; i < JE; i++) this.stuecke[A.x > 0 ? 1 : -1].push({ p: A.clone().lerp(B, (i + 0.5) / JE), q, l, r, z: [rnd(), rnd(), rnd(), rnd()], achse: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize() });
    }
    this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1), material, Math.max(this.stuecke[1].length, this.stuecke[-1].length));
    this.mesh.name = 'torbruch'; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false; scene.add(this.mesh);
  }
  zeig(E, alter) {
    this.mesh.visible = !!E; if (!E) return;
    const S = this.stuecke[E.x > 0 ? 1 : -1], k = E.druck > 1 ? 1 + 0.4 * (E.druck - 1) : E.druck; this.mesh.count = S.length;
    S.forEach((o, i) => {
      const [a, b, c, e] = o.z, dx = o.p.x - E.x, dy = o.p.y - E.y + 0.7, dz = o.p.z - E.z, l = Math.hypot(dx, dy, dz) || 1, v = (5 + 11 * a) * k;
      const vx = dx / l * v + (b - 0.5) * 6 * k, vy = (3.5 + 9 * c) * k + Math.max(0, dy / l) * v * 0.5, vz = dz / l * v + (e - 0.5) * 7 * k;
      const y0 = o.p.y - 0.05, tl = (vy + Math.sqrt(vy * vy + 2 * G * y0)) / G, t = Math.max(0, alter), f = Math.min(t, tl), rutsch = t > tl ? 0.25 * (1 - Math.exp(-4 * (t - tl))) : 0; // gelandet: kurz rutschen
      _p.set(o.p.x + vx * (f + rutsch), Math.max(0.05, o.p.y + vy * f - G / 2 * f * f), o.p.z + vz * (f + rutsch));
      _q.copy(o.q).premultiply(_d.setFromAxisAngle(o.achse, (6 + 12 * b) * (f + rutsch * 0.5)));
      this.mesh.setMatrixAt(i, _m.compose(_p, _q, _s.set(o.r * 1.3, o.l, o.r * 1.3)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
