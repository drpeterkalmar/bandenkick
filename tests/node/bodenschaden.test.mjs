// Peter 25.12.2026: „zunehmend größerer Schaden am Boden bis zur Kraterbildung“ und „der Aufholboost soll allmählich steigernd schon ab Hz2 beginnen“
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { torGroesse } from '../../src/sim/torwucht.js';
import { schadenBei, schaeden, einschlag } from '../../src/sim/bodenschaden.js';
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
{ // Peter 25.12.: „den folgenden Einschlag zusätzlich zeichnen und die vorigen liegen lassen“
  const Z = [E(10, 2, 12.6, -1.1), E(20, 3, 12.6, 1), E(30, 6, 12.6, 0.1), E(40, 4, -12.6, 0.5)], S = (t, s = 1) => schaeden(Z, s, t, cage), fest = (s) => [s.x, s.z, s.r, s.rk, s.tief, s.saat].join();
  ok('Jedes Tor hat seinen eigenen Einschlag, wo der Ball hineinging', S(9).length === 0 && S(15).length === 1 && S(25).length === 2 && S(99).length === 3 && S(99, -1).length === 1 && S(99).every((s, i) => s.z === Z[i].z && s.x > cage.hx + 0.2 && s.x < cage.hx + 1));
  ok('Frühere bleiben unverändert liegen', fest(S(15)[0]) === fest(S(99)[0]) && fest(S(25)[1]) === fest(S(99)[1]));
  const K = [3, 4.2, 5, 6.2, 7.2, 9].map((q) => schaeden([E(1, q)], 1, 9, cage)[0]); ok('Große Explosionen gegen Ende: deutlich größere Krater', K.every((k, i) => !i || k.rk > K[i - 1].rk) && K[5].rk > 1.45 * schadenBei([E(1, 9)], 1, 9, cage).rk, K.map((k) => `${(2 * k.rk).toFixed(1)}/${k.tief.toFixed(1)}`).join(' · ') + ' m breit/tief');
  const V = Array.from({ length: 14 }, (_, i) => E(i + 1, 1 + i * 0.5)), v = schaeden(V, 1, 99, cage); ok('Höchstens 8 je Seite, der neueste immer dabei', v.length === 8 && Math.abs(v[7].alter - 85) < 1e-9);
}
// Aufholboost
const boost = (qs, anteil, stand, half = 2) => { const G = new Game(makeParams(qs), 5, { match: true, human: -1, sonder: true }), R = G.rules; R.half = half; R.clock = (half - 1) * R.halfLen + anteil * R.halfLen; R.kickoff(0);
  for (let i = 0; i < 240; i++) { G.score[0] = stand[0]; G.score[1] = stand[1]; G.step([]); } return [G.sonder.gbW(0), G.sonder.gbW(1), !!G.sonder.gold]; };
const w = [0.05, 0.17, 0.3, 0.4].map((a) => boost('', a, [0, 2])) /* Halbzeit 1 min: der Goldene Ball beginnt bei 0,5 */, f = (l) => l.map((x) => x[0].toFixed(2)).join(' ');
ok('Boost ab Beginn der 2. Halbzeit halb da und steigend (Peter 25.12.: stärker)', w[0][0] > 0.45 && w[0][0] < 0.6 && w.every((x, i) => !i || x[0] > w[i - 1][0] + 0.05) && w.every((x) => !x[1] && x[0] <= 1 && !x[2]), f(w));
const gold = boost('', 0.97, [0, 2]); ok('Im Goldenen Ball voll', gold[2] && gold[0] > 0.95, gold[0].toFixed(2));
ok('Immer das Team, das hinten liegt; Gleichstand nichts', boost('', 0.5, [2, 0])[1] > 0.2 && !boost('', 0.5, [2, 0])[0] && !boost('', 0.5, [1, 1])[0]);
// Peter 26.12.: „auch aufholboost in der ersten hz“
{ const h = [0.05, 0.5, 0.95].map((a) => boost('', a, [1, 0], 1)), P0 = makeParams('');
  ok('1. Halbzeit: Boost ab dem ersten Rückstand, steigend, nie für das führende Team, bei Gleichstand nichts', h[0][1] >= P0.goldBoostHz1Von - 0.02 && h.every((x, i) => !x[0] && (!i || x[1] >= h[i - 1][1])) && h[2][1] <= w[0][0] + 0.35 && !boost('', 0.5, [1, 1], 1)[1] && boost('', 0.5, [0, 1], 1)[0] > 0.2, h.map((x) => x[1].toFixed(2)).join(' '));
  ok('?goldBoostHz1=0: 1. Halbzeit nichts (0.34.1)', !boost('goldBoostHz1=0', 0.5, [0, 2], 1)[0]); }
ok('goldBoostHz2=0: vor dem Goldenen Ball nichts (0.28)', !boost('goldBoostHz2=0', 0.3, [0, 2])[0]);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
