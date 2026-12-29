// Peters Wünsche vom 26.12.2026 mittags: Pässe annehmen und mitnehmen (Mensch und Gegner), Explosion der letzten 15 s („ähnlich castle bravo“),
// große Explosionen im Training, Publikum fliegt am Anfang kaum. Aufruf: node tests/node/w2612k.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { anstoss } from './anstoss_probe.mjs';
import { vorlage } from './vorlage_probe.mjs';
import { endphase, feldschaden, flammen, brandherde, uhrBei } from '../../src/sim/bodenschaden.js';
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { wuchtVon } from '../../src/sim/torwucht.js';
import { bravoVon, fanKraft, torBricht, letzteSekunden } from '../../src/sim/druckwelle.js';
let rot = 0, n = 0;
const ok = (name, gut, info = '') => { n++; if (!gut) rot++; console.log(`${gut ? '✅' : '❌'} ${name} – ${info}`); };
const P = makeParams(''), A = makeParams('torBravo=0&torTraining=0&fanFrueh=0');
// --- Explosionen
const tor = (zeit, rest, x = {}) => ({ speed: 18, zeit, rest, ...x }), w = (g, p = P) => wuchtVon(g, p);
const gold = w(tor(0.9, 24, { gruende: ['gold'] })), spaet = w(tor(0.96, 10, { gruende: ['gold'] }));
ok('Letzte 15 s: größer und stärker als der Goldene Ball davor', spaet.gross > gold.gross + 2 && spaet.druck > gold.druck + 0.3, `Größe ${gold.gross.toFixed(1)} → ${spaet.gross.toFixed(1)}, Druck ${gold.druck} → ${spaet.druck}`);
ok('Riesenexplosion nur dort', bravoVon(gold.druck) === 0 && bravoVon(spaet.druck) === 1 && !letzteSekunden(tor(0.9, 15.1), P) && !letzteSekunden(tor(0.49, undefined), P), '');
ok('?torBravo=0: wie der Goldene Ball', w(tor(0.96, 10, { gruende: ['gold'] }), A).druck === gold.druck, '');
{ // im echten Spiel meldet rules.js die Restzeit
  const r = (half, clock) => { const g = new Game(P, 5, { match: true, human: -1 }), R = g.rules; R.phase = 'play'; R.half = half; R.clock = clock(R.halfLen); g.ball.held = -1;
    for (const p of g.players) { p.x = 0; p.z = 3; } g.ball.place(g.cage.hx - 1, 1, 0); g.ball.v.set(24, 0, 0); let e = null; for (let i = 0; i < 60 && !e; i++) e = g.step([]).find((q) => q.type === 'goal'); return e; };
  const a = r(2, (L) => 2 * L - 9), b = r(1, (L) => L - 5);
  ok('Tor 9 s vor Schluss trägt die Restzeit, Ende der 1. Halbzeit nicht', a && b && a.rest > 8 && a.rest < 9.1 && b.rest === undefined && bravoVon(w(a).druck) === 1 && bravoVon(w(b).druck) === 0, `rest ${a && a.rest.toFixed(1)}`);
}
const tr = w({ speed: 8 }), trA = w({ speed: 8 }, A);
ok('Training: jedes Tor knallt groß, das Tor bleibt stehen', tr.gross >= 5 && tr.druck > 0 && !torBricht({ druck: tr.druck }) && trA.gross === 0, `Größe ${trA.gross} → ${tr.gross}, Druck ${tr.druck}`);
// --- Publikum: Wurf erst ab k 0,32 (zuschauer.js), davor nur Wackeln
const f = (z, r) => { const x = w(tor(z, r)); return fanKraft(x, P) * 1.3; };
ok('Publikum: 1. Halbzeit bleibt überwiegend stehen, danach fliegt es, am Schluss am weitesten', f(0.02) < 0.15 && f(0.25) < 0.32 && f(0.55, 100) > 0.8 && f(0.97, 8) > f(0.55, 100) + 0.4, [0.02, 0.25, 0.48, 0.55, 0.85].map((z) => f(z, 99).toFixed(2)).join(' ') + ' … ' + f(0.97, 8).toFixed(2));
// --- Annahme: hoher Pass vom Mitspieler, Daumen zeigt weiter Richtung Tor; Ball nach 0,7 s noch am Fuß?
function annahme(q, mensch) {
  let gut = 0, alle = 0;
  for (let s = 1; s <= 40; s++) {
    const g = new Game(makeParams(q), s, { match: true, human: mensch ? 0 : -1 }), R = g.rules; g.bots = null; R.phase = 'play'; g.ball.held = -1;
    const [, b, a] = g.players.filter((p) => p.team === 0), off = g.players.filter((p) => p !== a && p !== b); off.forEach((p, i) => { p.x = -9 + i; p.z = -4.5; p.vx = p.vz = 0; });
    const dz = ((s * 37) % 40) / 10 - 2; b.x = -5; b.z = 0; b.face = 0; a.x = 2; a.z = dz; a.face = 0; b.vx = b.vz = a.vx = a.vz = 0; g.human = mensch ? a.id : -1;
    g.ball.place(b.x + 1.6, 0.5, 0); g.lastTouch = b.id; if (mensch) { g.passTo = a.id; g.switchT = 0; }
    const T = 0.75, vy = (1.75 - 0.5) / T + 4.905 * T; g.ball.v.set((a.x - 0.2 - g.ball.p.x) / T, vy, (a.z - g.ball.p.z) / T);
    g.passPlan = { from: b.id, to: a.id, x: a.x, z: a.z, t: g.t + T };
    const ins = g.players.map((p) => (p === a && mensch ? { mx: 0.5, mz: s % 2 ? 0.8 : -0.8 } : {})); let t0 = -1;
    for (let i = 0; i < 2.4 / DT; i++) { g.step(ins); if (t0 < 0 && g.lastTouch === a.id) t0 = g.t; if (t0 >= 0 && g.t - t0 >= 0.7) break; }
    alle++; if (t0 >= 0 && g.lastTouch === a.id && Math.hypot(g.ball.p.x - a.x, g.ball.p.z - a.z) < 1.1 && g.ball.p.y < 0.7) gut++;
  }
  return 100 * gut / alle;
}
for (const [name, m] of [['gesteuerte Figur', true], ['Mitspieler/Gegner', false]]) {
  const neu = annahme('', m), alt = annahme('annahmeFest=0&empfLauf=0', m);
  ok(`Hoher Pass, ${name}: 0,7 s nach der Annahme am Fuß`, neu >= 85 && neu >= alt, `${neu.toFixed(0)} % (0.34.1: ${alt.toFixed(0)} %)`);
}
// „auch aufholboost in der ersten hz. Der ki gegner tut mir schon leid“: Blau wird bei Rückstand besser, beim Ausgleich sofort wieder normal
{ const g = new Game(makeParams('boostMild=0'), 3, { match: true, human: 1, botLevel: 2, sonder: true }), B = g.bots, L0 = B.L[1], K0 = B.K[1];
  const bei = (a, b, h = g) => { h.score[0] = a; h.score[1] = b; h.step([]); return [h.bots.L[1], h.bots.K[1]]; };
  const [l1, k1] = bei(1, 0), [l2, k2] = bei(2, 0), [l3, k3] = bei(3, 0), [l0, k0] = bei(3, 3);
  ok('Blau hinten: Feldspieler ab 1 Tor besser, Tormann erst ab 2 Toren, nach dem Ausgleich wie vorher', l1.react < L0.react && l2.react < l1.react && l3.react === l2.react && k1 === K0 && k2.react < K0.react && k3.react < k2.react && l0 === L0 && k0 === K0, `Reaktion ${L0.react} → ${l1.react.toFixed(2)} → ${l2.react.toFixed(2)} s`);
  const h = new Game(makeParams('aufholBlau=0&aufholTor=0'), 3, { match: true, human: 1, botLevel: 2, sonder: true }), l = h.bots.L[1], k = h.bots.K[1], [x, y] = bei(4, 0, h);
  ok('?aufholBlau=0&aufholTor=0: Blau bleibt gleich (0.34.1); liegt der Mensch hinten, wird Blau weiter schwächer', x === l && y === k && bei(0, 3)[0].react > L0.react, ''); }
// „Vielleicht kannst du den Boost unauffälliger machen zB ein genialer Sonntagsschuss“: ab „Mittel“ kein sichtbares Extra, auf „Leicht“ wie bisher
{ const lage = (lv, qs = '') => { const g = new Game(makeParams(qs), 3, { match: true, human: 1, botLevel: lv, sonder: true }), K0 = g.bots.K[1], L0 = g.bots.L[1]; g.score[0] = 3; g.score[1] = 0; for (let i = 0; i < 240; i++) g.step([]);
    const S = g.sonder; return { lauf: S.gbFaktor(1, 'lauf'), schuss: S.gbFaktor(1, 'schuss'), ziel: S.gbFaktor(1, 'ziel'), tor: g.bots.K[1] === K0, feld: g.bots.L[1].react < L0.react, orangeTor: S.gbTorwart(g.bots.K[0], 0) === g.bots.K[0], ab: S.so[1].ab }; };
  const m = lage(2), s = lage(3), l = lage(1), a = lage(2, 'boostMild=0');
  ok('Boost ab „Mittel“ unsichtbar: Tempo, Schuss und beide Tormänner normal, Mitspieler und Zielen trotzdem besser', [m, s].every((x) => x.lauf === 1 && x.schuss === 1 && x.tor && x.orangeTor && x.ziel < 1) && m.feld, JSON.stringify(m));
  ok('Boost auf „Leicht“ und mit ?boostMild=0 wie bisher', [l, a].every((x) => x.lauf > 1.05 && x.schuss > 1.05 && !x.tor && !x.orangeTor), `Tempo × ${l.lauf.toFixed(2)}`);
  ok('Sonntagsschuss kommt ab „Mittel“ früher', m.ab < a.ab, `${m.ab.toFixed(0)} statt ${a.ab.toFixed(0)} s`); }
// „gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“
{ const c = { hx: 12, hz: 7.5 }, L = [[27, 1, -0.9, 2.6], [63, -1, 0.5, 3.2], [85, 1, 0.9, 4.2], [135, -1, -0.4, 6.5]].map(([t, seite, z, gross]) => ({ t, seite, z, gross }));
  const E = [45, 95, 135, 160, 178].map((u) => endphase(u, 90, 30)), fl = (e) => feldschaden(L, 999, c, e).reduce((a, f) => a + f.r * f.r * f.k, 0), F = E.map((e) => flammen(L, 999, e, c));
  ok('Brand: 1. Halbzeit nichts, danach stetig mehr verbrannte Fläche, zum Schluss voll', E[0] === 0 && E.every((e, i) => !i || e > E[i - 1]) && E[4] > 0.95 && fl(E[4]) > 2 * fl(0) && E.every((e, i) => !i || fl(e) >= fl(E[i - 1])), E.map((e) => `${e.toFixed(2)}/${fl(e).toFixed(0)}`).join(' '));
  ok('Flammen: gegen Ende viele, höchstens 60, alle im Feld; ohne Tor kein Brand', !F[0].length && F[4].length > 25 && F.every((l) => l.length <= 60 && l.every((f) => Math.abs(f.x) < c.hx && Math.abs(f.z) < c.hz)) && !flammen([], 999, 1, c).length && !brandherde([], 999, 1, c).length, F.map((l) => l.length).join(' '));
  const a = brandherde(L, 999, 0.9, c), b = brandherde(L, 999, 1, c); ok('Brandherde wandern und verschwinden nicht', a.every((x) => b.some((y) => y.x === x.x && y.z === x.z)), `${a.length} → ${b.length}`);
  ok('Wiederholung zeigt den Brand von damals', uhrBei([0, 0, 10, 8, 20, 15], 12) === 8 && uhrBei([0, 0, 10, 8, 20, 15], 99) === 15 && uhrBei([], 5) === 0);
  const M = (q) => { const g = new Game(makeParams(q), 9, { match: true, human: -1, sonder: true }); for (let i = 0; i < 2400; i++) g.step([]); return [g.ball.p.x, g.ball.p.z, ...g.players.map((p) => p.x)].join(); };
  ok('Reine Optik: Spielverlauf mit und ohne feldBrand bitgleich', M('') === M('feldBrand=0')); }
// „Die gegner legen sich beim ersten Ballkontakt den Ball soweit vor dass ich ihn sehr oft als Auflage für den Torschuss verwenden kann“
{ const alt = vorlage('mitnahmeEng=0', 2, 1, 4), neu = vorlage('', 2, 1, 4), q = (r, k) => Math.round(100 * r[k] / r.n);
  ok('Erste Mitnahme: Gegner legen sich den Ball viel seltener vor', q(neu, 'vor') <= 0.6 * q(alt, 'vor'), `${q(alt, 'vor')} → ${q(neu, 'vor')} % der ersten Kontakte`);
  ok('Erste Mitnahme: Ball springt nicht öfter weg als vorher', q(neu, 'weit') <= q(alt, 'weit') + 2, `${q(alt, 'weit')} → ${q(neu, 'weit')} %`); }
// „Die Mittelauflage klappt für den Gegner nicht gut. Die meiste Zeit laufe ich mit der Schusstaste hin und nehme ihm gleich den Ball ab“
{ const alt = anstoss('anstossKreis=0&anstossGut=0&mitnahmeEng=0', 2, 40), neu = [1, 2, 3].map((l) => anstoss('', l, 40)), w = anstoss('', 2, 40, 'warte');
  ok('Anstoß: anlaufender Mensch bleibt bis zum Anspiel außerhalb des Mittelkreises (3 m)', neu.every((n) => n.mensch_naechster_m >= 2.99) && alt.mensch_naechster_m < 1.5, `${alt.mensch_naechster_m} → ${neu[1].mensch_naechster_m} m`);
  ok('Anstoß: Ball nach 2 s nur noch selten weg (alle Stufen < 30 %, vorher > 50 %)', alt.ball_weg_2s > 50 && [...neu, w].every((n) => n.ball_weg_2s < 30), `${alt.ball_weg_2s} → ${neu.map((n) => n.ball_weg_2s).join('/')} %, wartend ${w.ball_weg_2s} %`);
  ok('Anstoß: Blau hat den Ball nach 4 s meist noch', neu.every((n) => n.blau_nach_4s > alt.blau_nach_4s + 15), `${alt.blau_nach_4s} → ${neu.map((n) => n.blau_nach_4s).join('/')} %`);
  const M = (q) => { const g = new Game(makeParams(q), 9, { match: true, human: -1, sonder: true }); for (let i = 0; i < 2400; i++) g.step([]); return [g.ball.p.x, g.ball.p.z, ...g.players.map((p) => p.x)].join(); };
  ok('Anstoß: Spiele nur mit Bots bitgleich', M('') === M('anstossKreis=0&anstossGut=0')); }
console.log(rot ? `ROT (${n - rot}/${n})` : `ALLE GRÜN (${n}/${n})`); process.exit(rot ? 1 : 0);
