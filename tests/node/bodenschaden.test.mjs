// Peter 25.12.2026: „zunehmend größerer Schaden am Boden bis zur Kraterbildung“ und „der Aufholboost soll allmählich steigernd schon ab Hz2 beginnen“
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { torGroesse } from '../../src/sim/torwucht.js';
import { schadenBei, einschlag } from '../../src/sim/bodenschaden.js';
let bad = 0, n = 0; const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(`${v ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); };
const P = makeParams(''), cage = new Game(P, 1, { match: true, human: -1 }).cage, g = (o) => torGroesse({ speed: 20, gruende: [], ...o }, P);
const E = (t, gross, x = 12.6, z = 0.4) => einschlag({ t, x, z, gross });
const eins = [g({ zeit: 0.1 }), g({ zeit: 0.45 }), g({ zeit: 0.6 }), g({ zeit: 0.95 }), g({ zeit: 0.95, gruende: ['gold'] })].map((x) => schadenBei([E(1, x)], 1, 9, cage));
ok('Je größer die Explosion, desto größer und tiefer', eins.every((s, i) => !i || (s.r > eins[i - 1].r && s.tief >= eins[i - 1].tief)), eins.map((s) => `${s.r.toFixed(1)}/${s.tief.toFixed(2)} m`).join(' · '));
ok('Früh nur Brandfleck, beim Goldenen Ball ein Krater', eins[0].tief < 0.02 && eins[4].tief > 0.7);
const L = [E(10, 2), E(20, 2.4), E(30, 3), E(40, 4.8), E(50, 9)], st = [15, 25, 35, 45, 55].map((t) => schadenBei(L, 1, t, cage));
ok('Bleibt liegen und wächst mit jedem Tor', st.every((s, i) => !i || s.grad > st[i - 1].grad), st.map((s) => s.grad.toFixed(2)).join(' '));
ok('Auch ein kleineres Tor danach macht es nicht kleiner', schadenBei([E(1, 5), E(5, 2)], 1, 9, cage).grad > schadenBei([E(1, 5)], 1, 9, cage).grad);
ok('Wiederholung zeigt den Boden von damals', schadenBei(L, 1, 9.9, cage) === null && schadenBei(L, 1, 29.9, cage).grad === schadenBei(L.slice(0, 2), 1, 29.9, cage).grad);
let ruck = 0, vor = 0; for (let t = 9.9; t < 60; t += 1 / 120) { const s = schadenBei(L, 1, t, cage), x = s ? s.grad : 0; if (x < vor - 1e-9) ruck++; vor = x; }
ok('Wird nie kleiner', !ruck);
ok('Jedes Tor hat seinen eigenen Schaden', schadenBei(L, -1, 99, cage) === null && schadenBei([E(1, 5, -12.6)], -1, 9, cage).x < 0);
ok('Liegt im Feld vor dem Tor', st.every((s) => s.x < cage.hx && s.x > cage.hx - 2 && Math.abs(s.z) < 1));
// Aufholboost
const boost = (qs, anteil, stand, half = 2) => { const G = new Game(makeParams(qs), 5, { match: true, human: -1, sonder: true }), R = G.rules; R.half = half; R.clock = (half - 1) * R.halfLen + anteil * R.halfLen; R.kickoff(0);
  for (let i = 0; i < 240; i++) { G.score[0] = stand[0]; G.score[1] = stand[1]; G.step([]); } return [G.sonder.gbW(0), G.sonder.gbW(1), !!G.sonder.gold]; };
const w = [0.05, 0.25, 0.45, 0.6].map((a) => boost('', a, [0, 2])), f = (l) => l.map((x) => x[0].toFixed(2)).join(' ');
ok('Boost steigt ab Beginn der 2. Halbzeit', w[0][0] < 0.12 && w.every((x, i) => !i || x[0] > w[i - 1][0] + 0.05) && w.every((x) => !x[1] && x[0] <= 0.71 && !x[2]), f(w));
const gold = boost('', 0.97, [0, 2]); ok('Im Goldenen Ball voll', gold[2] && gold[0] > 0.95, gold[0].toFixed(2));
ok('Immer das Team, das hinten liegt; Gleichstand und 1. Halbzeit nichts', boost('', 0.5, [2, 0])[1] > 0.2 && !boost('', 0.5, [2, 0])[0] && !boost('', 0.5, [1, 1])[0] && !boost('', 0.5, [0, 2], 1)[0]);
ok('goldBoostHz2=0: vor dem Goldenen Ball nichts (0.28)', !boost('goldBoostHz2=0', 0.5, [0, 2])[0]);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
