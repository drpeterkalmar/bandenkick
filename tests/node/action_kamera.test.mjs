// Peter 26.12.2026: „Während der action monente sieht man den torschuss nicht …“ – ist im Flug das Tor mit im Bild? Echte Kamera (render/camera.js)
// in ganzen Bot-Spielen, quer und hoch, je Schuss-Moment. Aufruf: node tests/node/action_kamera.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { register } from 'node:module';
register('./three_resolve.mjs', import.meta.url);
const THREE = await import('three');
const { GameCamera } = await import('../../src/render/camera.js');
const { makeParams } = await import('../../src/sim/params.js');
const { Game, DT } = await import('../../src/sim/step.js');
const { ActionRegie } = await import('../../src/sim/action.js');
const lcg = (s) => () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
let rot = 0, n = 0; const ok = (a, g, i = '') => { n++; if (!g) rot++; console.log(`${g ? '✅' : '❌'} ${a} – ${i}`); };
const P = makeParams(process.argv[2] || '');
for (const [form, asp] of [['quer', 844 / 390], ['hoch', 390 / 844]]) {
  let mom = 0, tor = 0, ball = 0, bilder = 0, richtung = 0, schuetze = 0; const schlecht = [];
  for (const seed of [3, 7, 11, 21, 22, 23, 24]) { // 27.12.: sieben statt drei Spiele – mit dreien schwankt „Ball im Bild“ je nach Spiel um mehrere Prozent
    const g = new Game(P, seed, { match: true, human: -1, botLevels: [2, 2] }), A = new ActionRegie('oft', lcg(seed * 31)), K = new GameCamera(asp, g.cage); K.setAspect(asp);
    let acc = 0, M = null, S = null; const hist = [];
    const fertig = () => { if (!S || !S.flug) return; mom++; if (S.tor / S.flug >= 0.6) tor++; else schlecht.push(`${seed}/${S.t.toFixed(0)}s ${(S.tor / S.flug * 100).toFixed(0)}%`); if (S.vz.size <= 1) richtung++; if (S.sp) schuetze++; };
    while (g.rules.phase !== 'end' && g.t < 400) {
      const v = A.moment ? A.bild(1 / 60) : null; if (!v && M) { fertig(); M = S = null; }
      let bb = g.ball.p, pl = g.players, t = g.t;
      if (v && A.moment.art === 'schuss') {
        M = A.moment; S = S || { t: g.t, flug: 0, tor: 0, vz: new Set(), sp: false };
        if (v.rueck >= 0) { t = M.tSpiel - M.rueck * (1 - v.rueck); const h = hist.reduce((a, q) => (Math.abs(q.t - t) < Math.abs(a.t - t) ? q : a), hist[0]); bb = h.b; pl = h.p; }
        const sp = pl[M.spieler], ws = 0.5 - 0.42 * v.flug;
        K.fokus = { mitte: true, p: [sp.x * ws + bb.x * (1 - ws), 0.8, sp.z * ws + bb.z * (1 - ws)], k: v.punch, dir: M.dir, vor: M.vor, nah: M.nah, drift: v.drift, flug: v.flug, schuss: M, ball: [bb.x, bb.y, bb.z] };
        K.zoom = (K.mode === 'hoch' ? -0.6 : 1) * v.punch;
      } else { K.fokus = null; K.zoom = 0; }
      K.update(1 / 60, { x: bb.x, z: bb.z, vx: 0, vz: 0 }, { x: bb.x, z: bb.z }, 'play');
      if (K.fokus && v.punch > 0.95 && t > M.kontakt.t - 0.03) {
        const im = (x, y, z, r = 0.97) => { const q = new THREE.Vector3(x, y, z).applyMatrix4(K.cam.matrixWorldInverse); if (q.z > -0.2) return null; q.applyMatrix4(K.cam.projectionMatrix); return Math.abs(q.x) < r && Math.abs(q.y) < r ? q : null; };
        K.cam.updateMatrixWorld(); K.cam.matrixWorldInverse.copy(K.cam.matrixWorld).invert();
        bilder++; if (im(bb.x, bb.y, bb.z)) ball++; else if (process.env.ZEIG) { const q = new THREE.Vector3(bb.x, bb.y, bb.z).project(K.cam); console.log(form, seed, S.t.toFixed(0), 'f', v.flug.toFixed(2), 'tau', (t - M.kontakt.t).toFixed(2), 'ndc', q.x.toFixed(2), q.y.toFixed(2), 'ball', bb.x.toFixed(1), bb.y.toFixed(1), bb.z.toFixed(1), 'cam', K.cam.position.toArray().map((x) => x.toFixed(1)).join(','), 'v', M.kontakt.dx.toFixed(2), M.kontakt.dz.toFixed(2)); } if (im(pl[M.spieler].x, 0.8, pl[M.spieler].z)) S.sp = true;
        const e = K.cam.matrixWorld.elements, q = e[0] * M.kontakt.dx + e[2] * M.kontakt.dz; if (Math.abs(q) > 0.35 * Math.hypot(M.kontakt.dx, M.kontakt.dz)) S.vz.add(Math.sign(q));
        if (v.flug > 0.55) { const X = Math.sign(M.kontakt.dx) * g.cage.hx; S.flug++; if (im(X, 0.8, 0) || (im(X, 0.8, -g.cage.gw) && im(X, 0.8, g.cage.gw))) S.tor++; }
      }
      acc += v ? (v.rueck >= 0 ? 0 : v.rate) / 60 : 1 / 60;
      while (acc >= DT) { acc -= DT; const ev = g.step([]); hist.push({ t: g.t, b: { x: g.ball.p.x, y: g.ball.p.y, z: g.ball.p.z }, p: g.players.map((p) => ({ x: p.x, z: p.z })) }); if (hist.length > 240) hist.shift(); A.pruefe(ev, g); }
    }
  }
  console.log(form, 'Momente', mom, 'ohne Tor:', schlecht.join(' | '));
  ok(`${form}: Tor im Flug zu sehen`, tor >= 0.85 * mom, `${tor}/${mom} Momente`);
  ok(`${form}: Ball immer im Bild`, ball >= 0.97 * bilder, `${ball}/${bilder} Bilder`);
  ok(`${form}: Schütze beim Schuss im Bild`, schuetze === mom, `${schuetze}/${mom}`);
  // 26.12.: 12 andere Startwerte zeigen, dass sie schon in 0.34.1 bei 14 von 146 Schüssen kippt (jetzt 10 von 154) – die drei hier waren nur zufällig sauber
  ok(`${form}: Schussrichtung kippt selten (mehr als 20° neben der Blickrichtung, höchstens 15 %)`, richtung >= 0.85 * mom, `${richtung}/${mom}`);
}
console.log(rot ? `ROT (${n - rot}/${n})` : `ALLE GRÜN (${n}/${n})`); process.exit(rot ? 1 : 0);
