// Peter 26.12.2026: „Während der action monente sieht man den torschuss nicht sondern nur eine zeitlupe kurz vor der ballberührung des schützen.“
// Prüft in ganzen Bot-Spielen: jeder Schuss-Moment zeigt Anlauf, Kontakt und den Flug bis zum Tor/zur Parade; die Uhr läuft stetig vorwärts, das
// Bild kommt weich zurück, die Simulation bleibt gleich; ?actionSchuss=0 = 0.31. Aufruf: node tests/node/action_schuss.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { ActionRegie, verlaufSchuss, schussAus, SCHUSS } from '../../src/sim/action.js';
let rot = 0, n = 0;
const ok = (name, gut, info = '') => { n++; if (!gut) rot++; console.log(`${gut ? '✅' : '❌'} ${name} – ${info}`); };
const lcg = (s) => () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
// Spielt wie main.js: je Bild (1/60 s) Verlauf, im Rückblick steht das Spiel, sonst läuft es mit rate
function spiele(q, seeds) {
  const P = makeParams(q), mom = [];
  for (const seed of seeds) {
    const g = new Game(P, seed, { match: true, human: -1, botLevels: [2, 2] }), A = new ActionRegie('oft', lcg(seed * 31));
    let acc = 0, M = null, nachTor = -9; const spur = [];
    while (g.rules.phase !== 'end' && g.t < 900) {
      const v = A.moment ? A.bild(1 / 60) : null;
      if (!v && M) { mom.push(M); M = null; }
      if (v && M) { M.real += 1 / 60; M.punch.push(v.punch); if (v.rueck >= 0) { const tR = M.m.tSpiel - M.m.rueck * (1 - v.rueck); M.uhr.push(tR); } else if (!v.kreisLaeuft) M.uhr.push(g.t); }
      acc += v ? (v.rueck >= 0 ? 0 : v.rate) / 60 : 1 / 60;
      while (acc >= DT) {
        acc -= DT; const ev = g.step([]); if (ev.some((e) => e.type === 'goal')) nachTor = g.t;
        const war = A.moment; if (g.t - nachTor > 3 || war) A.pruefe(ev, g);
        if (!war && A.moment && A.moment.kontakt) M = { m: A.moment, real: 0, uhr: [], punch: [], ende: null };
        if (M && !M.ende) for (const e of ev) if (/^(goal|parry|catch|post|board|penalty_ergebnis)$/.test(e.type) && e.t !== 0 && g.t > M.m.kontakt.t) { M.ende = { typ: e.type, t: g.t, punch: M.punch.at(-1) ?? 1 }; break; }
      }
    }
  }
  return mom;
}
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const seeds = [3, 7, 11, 15];
const neu = spiele('', seeds), alt = spiele('?actionSchuss=0', seeds);
// Spielzeit nach dem Kontakt, die nah (punch ≥ 0,5) zu sehen ist
const nah = (M) => { let t = 0; M.uhr.forEach((u, i) => { if (M.punch[i] >= 0.5) t = Math.max(t, u - M.m.kontakt.t); }); return t; };
const real = (L) => L.map((M) => M.real);
console.log('Momente neu', neu.length, 'alt', alt.length, '| Dauer', med(real(neu)).toFixed(2), 'alt', med(real(alt)).toFixed(2), '| Flug zu sehen', med(neu.map(nah)).toFixed(2), 'alt', med(alt.map(nah)).toFixed(2), 's');
console.log('Ende neu:', JSON.stringify(neu.reduce((a, M) => (a[M.ende ? M.ende.typ : '-'] = (a[M.ende ? M.ende.typ : '-'] || 0) + 1, a), {})));
ok('Genug Schuss-Momente zum Messen', neu.length >= 15, neu.length);
ok('Alle Schüsse laufen im neuen Ablauf', neu.every((M) => M.m.art === 'schuss'), '');
ok('Flug mindestens 0,25 s Spielzeit nah zu sehen', neu.every((M) => nah(M) >= 0.25 || (M.ende && M.ende.t - M.m.kontakt.t < 0.3)), `kleinster ${Math.min(...neu.map(nah)).toFixed(2)} s`);
const an = neu.filter((M) => M.ende && M.ende.typ !== 'board' && M.ende.t - M.m.kontakt.t < 1);
ok('Tor, Parade und Pfosten noch in der Nahaufnahme', an.filter((M) => M.ende.punch >= 0.5).length >= 0.85 * an.length, `${an.filter((M) => M.ende.punch >= 0.5).length}/${an.length}`);
ok('Uhr läuft nie rückwärts', neu.every((M) => M.uhr.every((u, i) => !i || u >= M.uhr[i - 1] - 1e-6)), '');
ok('Uhr springt nie (≤ 0,03 s je Bild)', neu.every((M) => M.uhr.every((u, i) => !i || u - M.uhr[i - 1] < 0.03)), `größter Schritt ${Math.max(...neu.map((M) => Math.max(...M.uhr.map((u, i) => (i ? u - M.uhr[i - 1] : 0))))).toFixed(3)} s`);
ok('Dauer höchstens 3,6 s', Math.max(...real(neu)) <= 3.6, `längster ${Math.max(...real(neu)).toFixed(2)} s, Mitte ${med(real(neu)).toFixed(2)} s`);
ok('Kamera weich zurück (kein harter Schnitt)', neu.every((M) => M.punch.every((p, i) => !i || M.punch[i - 1] - p < 0.12)), '');
const m = { seit: 0, flug: 0.5, kreis: false }; let tk = null; for (let t = 0; t < 2 && tk == null; t += 0.001) if (verlaufSchuss(m, t).tau >= 0) tk = t;
ok('Kontakt nach 0,4 s', Math.abs(tk - SCHUSS.anlauf) < 0.01, `${tk.toFixed(3)} s, Zurück ab ${schussAus(m).toFixed(2)} s`);
ok('Schalter ?actionSchuss=0 = 0.31', alt.length > 0 && alt.every((M) => M.m.art !== 'schuss'), '');
console.log(rot ? `ROT (${n - rot}/${n})` : `ALLE GRÜN (${n}/${n})`); process.exit(rot ? 1 : 0);
