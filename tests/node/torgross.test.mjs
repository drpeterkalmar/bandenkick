// Peter 23.12.2026 abends: Torexplosionen wachsen mit der Spielzeit, am größten bei Führungswechsel und Goldenem Ball; live = Wiederholung; reine Optik.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { ReplayRecorder } from '../../src/sim/replay.js';
import { torGroesse, wuchtVon, imTornetz, wuchtAus, wuchtAmBall, wuchtAusRec, einschlagJetzt } from '../../src/sim/torwucht.js';
let bad = 0, n = 0; const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(`${v ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); };
const P = makeParams('torMehr=0'), g0 = (o) => torGroesse({ speed: 15, zeit: 0.5, gruende: [], ...o }, P);
const R = [0, 0.25, 0.5, 0.75, 1].map((zeit) => g0({ zeit }));
ok('Wächst über die Spielzeit', R.every((x, i) => !i || x > R[i - 1]), R.map((x) => x.toFixed(2)).join(' < '));
const spaetHart = g0({ zeit: 1, speed: 45 }), f = g0({ zeit: 0.1, fuehrung: true }), gold = g0({ zeit: 0.1, gruende: ['gold'] }), gg = g0({ zeit: 1, golden: true }), beide = g0({ zeit: 1, fuehrung: true, gruende: ['gold'] });
ok('Führungswechsel, Goldener Ball, Golden Goal größer als jedes andere Tor', Math.min(f, gold, gg) > spaetHart && beide > gold, `sonst max ${spaetHart.toFixed(2)}, Führung ${f}, Gold ${gold}, Golden Goal ${gg}, beides ${beide.toFixed(1)}`);
{ // Peter 25.12. abends: 1. Halbzeit = 2. Halbzeit aus 0.28, danach noch größer
  const N = makeParams(''), g = (o, Q = N) => torGroesse({ speed: 15, gruende: [], ...o }, Q), Z = [0, 0.1, 0.25, 0.4, 0.499], h1 = Z.map((zeit) => g({ zeit })), alt = Z.map((zeit) => g({ zeit: zeit + 0.5 }, P));
  ok('1. Halbzeit genau wie die 2. Halbzeit aus 0.28 (auch Führungswechsel)', h1.every((x, i) => Math.abs(x - alt[i]) < 1e-9) && Math.abs(g({ zeit: 0.2, fuehrung: true }) - g({ zeit: 0.7, fuehrung: true }, P)) < 1e-9, h1.map((x) => x.toFixed(2)).join(' '));
  const h2 = [0.5, 0.75, 1].map((zeit) => g({ zeit })), f1 = g({ zeit: 0.49, fuehrung: true, speed: 45 }), f2 = g({ zeit: 0.5, fuehrung: true }), go = g({ zeit: 0.9, gruende: ['gold'] });
  ok('2. Halbzeit über allem aus der 1., steigend; Führungswechsel darüber, Goldener Ball am größten', h2[0] >= Math.max(...h1, f1) && h2[0] < h2[1] && h2[1] < h2[2] && f2 > g({ zeit: 1, speed: 45 }) && go > g({ zeit: 1, fuehrung: true, speed: 45 }) && g({ zeit: 1, golden: true }) > go, `1. HZ max ${f1.toFixed(2)}, 2. HZ ${h2.map((x) => x.toFixed(2)).join(' ')}, Führung ${f2.toFixed(2)}, Gold ${go.toFixed(2)}`);
}
ok('Schalter: torGross=0 nur ab 120 km/h, torwucht=0 nichts', torGroesse({ speed: 15, zeit: 1 }, makeParams('torGross=0')) === 0 && torGroesse({ speed: 34, zeit: 1 }, makeParams('torGross=0')) === 1 && torGroesse({ speed: 40, zeit: 1 }, makeParams('torwucht=0')) === 0);
let tore = 0, live = 0, gleich = 0, fw = 0, falsch = 0, netz = 0;
for (let s = 1; s <= 20; s++) { // (20 statt 14 Spiele: seit der 1-min-Halbzeit fallen weniger Tore)
  const g = new Game(makeParams('penalty=0'), s, { match: true, human: -1, botLevels: [2, 2] }), rec = new ReplayRecorder(g.players.length); let goal = null, L = null, vor = [0, 0];
  while (g.rules.phase !== 'end' && g.t < 400) {
    const ev = g.step([]); rec.record(g, ev);
    for (const e of ev) if (e.type === 'goal') { const nach = [...g.score], t = e.team, w = vor[t] <= vor[1 - t] && nach[t] > nach[1 - t] && nach[1 - t] > 0; if (w !== e.fuehrung) falsch++; if (w) fw++; vor = nach; goal = { ...e, t: g.t - DT }; L = null; }
    if (!goal) continue;
    const w = wuchtVon(goal, P);
    if (!L && (L = einschlagJetzt({ ...w, team: goal.team, t: goal.t }, g.ball, g.t, g.cage, P)) && L.t - goal.t < 0.02) netz++;
    if (g.t - goal.t > 0.9 || g.rules.phase === 'end') { if (g.t - goal.t > 0.6) { tore++; const r = wuchtAusRec(rec, goal, P, g.cage); if (L) live++; if (L && r && Math.hypot(L.x - r.x, L.y - r.y, L.z - r.z) < 0.25 && Math.abs(L.t - r.t) < 0.05 && L.gross === r.gross) gleich++; } goal = null; }
  }
}
ok('Jedes Tor knallt sofort, wenn es zählt (Peter 25.12.: Verzögerung 0)', tore > 40 && live === tore && netz === tore, `${live}/${tore}, sofort ${netz}`);
ok('Wiederholung: gleiche Stelle, Zeit und Größe', gleich >= tore * 0.97, `${gleich}/${tore}`);
ok('Führungswechsel richtig erkannt', falsch === 0 && fw > 3, `${fw} Führungswechsel, ${falsch} falsch`);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
