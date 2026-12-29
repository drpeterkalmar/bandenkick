// Peter 26.12.2026: „Beim Penalty Schießen verdeckt die Anzeige das Spielfeld, zusätzlich sollte ein Treffer auch golden Ball Explosionen verursachen“
// Prüft: Treffer = Stärke eines Tors mit Goldenem Ball, danach penPauseTor s Pause; ohne Treffer bleibt die kurze Pause; Ausgang des Schießens
// gleich wie mit ?penGold=0 (reine Optik + Pause). Aufruf: node tests/node/penalty_gold.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { wuchtVon } from '../../src/sim/torwucht.js';
import { alleWuerfe, plaetzeMerken } from '../../src/sim/druckwelle.js';
let rot = 0, n = 0;
const ok = (name, gut, info = '') => { n++; if (!gut) rot++; console.log(`${gut ? '✅' : '❌'} ${name} – ${info}`); };
function schiessen(q, seed) {
  const P = makeParams(q), g = new Game(P, seed, { match: true, human: -1, botLevels: [2, 2] }); g.rules.startPenalty();
  const L = []; let offen = null;
  for (let i = 0; i < 400 / DT && g.rules.phase !== 'end'; i++) for (const e of g.step([])) {
    if (e.type === 'penalty_ergebnis') { offen = { tor: e.tor, team: e.team, t: g.t, speed: g.ball.v.len(), plaetze: plaetzeMerken(g.players), x: g.ball.p.x, z: g.ball.p.z }; L.push(offen); }
    else if ((e.type === 'penalty_versuch' || e.type === 'end') && offen) { offen.pause = g.t - offen.t; offen = null; }
  }
  return { P, g, L, ende: g.rules.phase, pen: g.rules.pen.tore.join(':') };
}
const neu = [1, 2, 3, 4, 5, 6].map((s) => schiessen('', s)), alt = [1, 2, 3, 4, 5, 6].map((s) => schiessen('?penGold=0', s));
const T = neu.flatMap((x) => x.L.filter((l) => l.tor).map((l) => ({ ...l, P: x.P, g: x.g }))), F = neu.flatMap((x) => x.L.filter((l) => !l.tor)), P = neu[0].P;
ok('Alle Schießen enden', neu.every((x) => x.ende === 'end'), `${T.length} Treffer, ${F.length} Fehlschüsse`);
const w = T.map((l) => wuchtVon({ speed: l.speed, zeit: 1, golden: true, team: l.team }, P)), g = wuchtVon({ speed: 20, zeit: 1, golden: true }, P);
ok('Treffer knallen so stark wie ein Tor mit Goldenem Ball', T.length > 5 && w.every((x) => x.druck === g.druck && x.gross >= P.torGrossGold2), `Größe ${Math.min(...w.map((x) => x.gross)).toFixed(1)}–${Math.max(...w.map((x) => x.gross)).toFixed(1)}, Druck ${g.druck}`);
ok('Figuren fliegen', T.every((l, i) => alleWuerfe({ ...l, druck: w[i].druck, gross: w[i].gross }, l.g.cage, P.torComic, P.flugHoch).filter((v) => v && v.flug).length >= 2), '');
ok('Pause nach Treffer lang genug für die Explosion', T.every((l) => Math.abs(l.pause - P.penPauseTor) < 0.05), `${T[0].pause.toFixed(2)} s`);
ok('Pause nach Fehlschuss kurz wie bisher', F.every((l) => Math.abs(l.pause - P.penPause) < 0.05), `${F[0].pause.toFixed(2)} s`);
ok('?penGold=0: Pause wie 0.31', alt.every((x) => x.L.every((l) => Math.abs(l.pause - P.penPause) < 0.05)), '');
ok('Erster Versuch gleich wie ohne Explosion', neu.every((x, i) => x.L[0].tor === alt[i].L[0].tor), neu.map((x) => x.pen).join(' '));
console.log(rot ? `ROT (${n - rot}/${n})` : `ALLE GRÜN (${n}/${n})`); process.exit(rot ? 1 : 0);
