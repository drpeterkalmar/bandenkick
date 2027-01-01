// Peter 26.12.2026: „Die Gewinner könnten noch ein paar Siegestänze machen“. Aufruf: node tests/node/siegtanz.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { TAENZE, NAMEN, BEKANNT, tanzDauer, tanzFolge, tanzPose, aufstellung, tanzKamera } from '../../src/sim/siegtanz.js';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { ladeAvatare } from './avatar_node.mjs';
import { spieler } from './avatar_spieler.mjs';
let rot = 0, n = 0; const ok = (a, g, i = '') => { n++; if (!g) rot++; console.log(`${g ? '✅' : '❌'} ${a} – ${i}`); };
const P = makeParams('');
ok('16 Tänze, Folge enthält alle, zuerst ein bekannter', NAMEN.length === 16 && BEKANNT.every((x) => TAENZE[x]) && [...Array(50)].every(() => { const f = tanzFolge(); return new Set(f).size === 16 && BEKANNT.includes(f[0]); }), NAMEN.join(', '));
const flach = (p) => [p.hop, p.roll, p.drop, p.quer, p.nick, Math.cos(p.yaw), Math.sin(p.yaw), Math.cos(p.pitch), Math.sin(p.pitch), ...p.aL, ...p.aR, ...p.bL, ...p.bR];
for (const t of NAMEN) { // Bewegung stetig (kein Sprung je Bild), endlich, sichtbar groß
  let max = 0, weg = 0, nan = false, v = null;
  for (let i = 0; i < 4; i++) { v = null; for (let k = 0; k <= 2 * tanzDauer(t) * 60; k++) { const w = flach(tanzPose([t], k / 60, i, 4)); if (w.some((x) => !Number.isFinite(x))) nan = true; if (v) { const d = w.map((x, j) => Math.abs(x - v[j])); max = Math.max(max, ...d); weg += d.reduce((a, b) => a + b, 0); } v = w; } }
  ok(`${t}: ohne Sprung`, !nan && max < 0.5 && weg > 20, `größter Schritt je Bild ${max.toFixed(2)}`);
}
for (const hoch of [false, true]) for (const k of [3, 4]) {
  const g = new Game(P, 3, { match: true, human: -1 }), [dx, dz] = hoch ? [1, 0] : [0, 1], A = aufstellung(k, k, dx, dz, hoch, g.cage), al = [...A.tanz, ...A.trauer];
  let min = 9; for (let i = 0; i < al.length; i++) for (let j = 0; j < i; j++) min = Math.min(min, Math.hypot(al[i][0] - al[j][0], al[i][1] - al[j][1]));
  const asp = hoch ? 390 / 844 : 844 / 390, K = tanzKamera(0, k, dx, dz, hoch, hoch ? 56 : 40, asp);
  ok(`${hoch ? 'hoch' : 'quer'} ${k}: Plätze frei, Kamera im Feld`, min > 0.9 && Math.abs(K.pos[0]) < g.cage.hx && Math.abs(K.pos[2]) < g.cage.hz, `Abstand ${min.toFixed(2)} m, Kamera ${K.pos.map((x) => x.toFixed(1))}, Feld ${g.cage.hx}×${g.cage.hz}`);
}
{ // im Spiel: wer tanzt, bleibt stehen
  const g = new Game(P, 5, { match: true, human: -1 }); for (let i = 0; i < 300; i++) g.step([]); g.score[0] = 2; g.score[1] = 1; g.rules.finish(); g.siegtanz = true;
  const A = aufstellung(g.players.length / 2, g.players.length / 2, 0, 1, false, g.cage); let a = 0, b = 0; g.players.forEach((p) => p.place(...(p.team === 0 ? A.tanz[a++] : A.trauer[b++]), 1.57)); g.ball.held = -1; g.ball.place(A.ball[0], g.ball.r, A.ball[1]);
  const vor = g.players.map((p) => [p.x, p.z]); for (let i = 0; i < 1200; i++) g.step([]);
  const d = Math.max(...g.players.map((p, i) => Math.hypot(p.x - vor[i][0], p.z - vor[i][1]))); ok('Tänzer bleiben auf ihrem Platz', d < 0.05, `${d.toFixed(3)} m`);
}
{ // echte Figuren: Füße nicht im Rasen, Kopf über dem Boden
  const { Avatar, SAETZE } = await import('../../src/render/avatars.js'), R = SAETZE.kuscheltiere.roster.flat(); const { A, THREE } = await ladeAvatare([...new Set(R)]);
  const szene = new THREE.Group(), namen = [...new Set(R)], v = new THREE.Vector3();
  let av = null; try { av = namen.map((x, i) => new Avatar(A, x, i % 2, { shadows: false, ik: true })); } catch (e) { console.log('Avatar-Aufruf:', e.message); }
  if (av) for (const t of NAMEN) {
    let tief = 9, kopf = 9; for (const f of av) { if (!f.root.parent) szene.add(f.root); if (f.schnitt) f.schnitt(); for (let k = 0; k < tanzDauer(t) * 60; k++) { const Z = tanzPose([t], k / 60, 0, 3); f.update(1 / 60, spieler({ jumpY: Z.hop }), { x: 0, z: 0, tanz: Z, t: k / 60 }); szene.updateMatrixWorld(true); for (const b of ['Bip01_L_Foot', 'Bip01_R_Foot']) tief = Math.min(tief, f.bones[b].getWorldPosition(v).y); kopf = Math.min(kopf, f.bones.Bip01_Head.getWorldPosition(v).y); } }
    ok(`${t}: Figur nicht im Boden`, tief > -0.03 && kopf > 0.2, `Knöchel ≥ ${tief.toFixed(2)} m, Kopf ≥ ${kopf.toFixed(2)} m`);
  } else ok('Figuren geladen', false);
}
console.log(rot ? `ROT (${n - rot}/${n})` : `ALLE GRÜN (${n}/${n})`); process.exit(rot ? 1 : 0);
