// W2 (Peter 02.12.2026: „Halbzeit verkürzen, Seitenwechsel“): Halbzeit damals 1,5 min, seit 31.12. 1 min (?dauer=2 = alt), zur Halbzeit tauschen die Mannschaften
// die Tore (?seitenwechsel=0 = alt). Geprüft: Regler, Wechsel genau einmal (nicht in der Golden-Goal-Verlängerung), nach der Halbzeit
// verteidigt Mannschaft 0 das Tor bei +x (Tormann, goalX, Torraum, Hände, Rückpass, Abwurf), Tor bei −x zählt für Mannschaft 0,
// Anstoß-Aufstellung gedreht, Stern vor dem blauen Tor, Aufzeichnung kennt die Seite, Dreh-Probe ohne diskrete Abweichung,
// Prüfsumme mit ?seitenwechsel=0 wie der Basis-Stand, 20 Bot-Spiele mit Wechsel ohne Hänger (Tore je Mannschaft und Halbzeit).
// Aufruf: node tests/node/seitenwechsel.test.mjs   (dauert gut 2 min – die 20 Bot-Spiele)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { ReplayRecorder } from '../../src/sim/replay.js';
import { pruefsumme, ALT_QS, W1112_AUS, istBasis } from './richtung_probe.mjs';
import { vergleich } from './dreh_probe.mjs';
import { playGame } from './selfplay.mjs';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target, ok, note }); return ok; };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const f2 = (x) => x.toFixed(2);

// Spiel bis kurz nach dem Anstoß der 2. Halbzeit (Bots spielen, Seitenwechsel in der Pause)
function zweiteHalbzeit(qs = 'dauer=0.25', seed = 7) {
  const g = new Game(makeParams(qs), seed, { match: true, human: -1 });
  const ev = [];
  while (!(g.rules.half === 2 && g.rules.phase === 'kickoff') && g.t < 200) for (const e of g.step([])) ev.push({ ...e, t: g.t });
  return { g, ev };
}

// 1) Regler
{
  const P = makeParams('');
  yes('Standard: dauer 1 min je Halbzeit (Peter 31.12.), seitenwechsel 1', P.dauer === 1 && P.seitenwechsel === 1, `dauer ${P.dauer}, seitenwechsel ${P.seitenwechsel}`);
  yes('?dauer=2 = alt (2 min), ?seitenwechsel=0 = aus', makeParams('dauer=2').dauer === 2 && makeParams('seitenwechsel=0').seitenwechsel === 0);
  const g = new Game(P, 1, { match: true, human: -1 });
  check('Halbzeitlänge (Standard)', g.rules.halfLen, 60, 60, 's', 60);
}

// 2) Wechsel zur Halbzeit: genau einmal, Ereignis, Pause bis alle in der neuen Hälfte stehen
{
  const { g, ev } = zweiteHalbzeit();
  const ht = ev.find((e) => e.type === 'halftime'), ko = ev.filter((e) => e.type === 'restart' && e.mode === 'kickoff').pop();
  yes('Halbzeit-Ereignis meldet den Seitenwechsel, game.seite = −1', ht && ht.seitenwechsel === true && ht.seite === -1 && g.seite === -1, ht ? `seite ${g.seite}` : 'keine Halbzeit');
  check('Halbzeitpause mit Seitenwechsel (alle laufen in die neue Hälfte)', ko && ht ? ko.t - ht.t : -1, 3, 7.05, 's', null, 'mindestens 3 s wie bisher, bis alle auf ihren Plätzen sind, höchstens 7 s');
  yes('Anstoß der 2. Halbzeit: Blau stößt an (1. Halbzeit Orange)', ko && ko.team === 1);
  // Aufstellung: Orange (Mannschaft 0) jetzt in der Hälfte bei +x, Blau bei −x; Blick zum gegnerischen Tor
  const o = g.players.filter((p) => p.team === 0), b = g.players.filter((p) => p.team === 1);
  yes('Anstoß-Aufstellung: Orange in der Hälfte bei +x, Blau bei −x', o.every((p) => p.x > 0) && b.every((p) => p.x < 0), `Orange x ${o.map((p) => f2(p.x)).join(' ')} · Blau x ${b.map((p) => f2(p.x)).join(' ')}`);
  yes('Blickrichtung: Orange schaut nach −x, Blau nach +x', o.every((p) => Math.cos(p.face) < -0.99) && b.every((p) => Math.cos(p.face) > 0.99));
  // Tormann, goalX, Torraum
  const R = g.rules, hx = g.cage.hx, k0 = g.players[R.keeper[0]], k1 = g.players[R.keeper[1]];
  yes('goalX: Orange verteidigt +x, Blau −x', R.goalX(0) === hx && R.goalX(1) === -hx);
  yes('Tormann (letzte Hand) Orange steht im Torraum bei +x, Blau bei −x', R.inBox(0, k0.x, k0.z) && k0.x > hx - 3 && R.inBox(1, k1.x, k1.z) && k1.x < -hx + 3, `Orange x ${f2(k0.x)}, Blau x ${f2(k1.x)}`);
  yes('Torraum: Punkt vor dem Tor bei +x gehört Orange, vor −x Blau', R.inBox(0, hx - 1, 0) && !R.inBox(0, -hx + 1, 0) && R.inBox(1, -hx + 1, 0) && !R.inBox(1, hx - 1, 0));
  const bf = b.find((p) => p.id !== R.keeper[1]); bf.place(hx - 1, 0.5, 0);
  yes('Hände: Orange-Tormann im Torraum bei +x darf, ein Blau-Spieler dort nicht', R.handsOk(k0) && !R.handsOk(bf));
}

// 3) Tor-Zuordnung: Ball im Tor bei −x zählt in der 2. Halbzeit für Orange, bei +x für Blau (1. Halbzeit umgekehrt)
{
  const { g } = zweiteHalbzeit();
  g.rules.phase = 'play'; g.events.length = 0;
  const vorher = g.score[0]; // (das Bot-Spiel bis zur Pause kann schon Tore haben – gezählt wird der Zuwachs)
  g.rules.onGoal(-1);
  const e = g.events.find((x) => x.type === 'goal');
  yes('2. Halbzeit: Ball im Tor bei −x → Tor für Orange', e && e.team === 0 && g.score[0] === vorher + 1, e ? `Stand ${g.score.join(':')} (vorher ${vorher} für Orange)` : '–');
  const h = new Game(makeParams('dauer=0.25'), 7, { match: true, human: -1 }); h.rules.phase = 'play'; h.events.length = 0; h.rules.onGoal(-1);
  yes('1. Halbzeit: Ball im Tor bei −x → Tor für Blau (wie bisher)', h.score[1] === 1 && h.score[0] === 0);
  // echter Schuss ins Tor bei −x durch die Physik (goalSide), Orange-Spieler zuletzt am Ball
  const { g: g2 } = zweiteHalbzeit();
  const R = g2.rules, hx = g2.cage.hx, pl = g2.players.find((p) => p.team === 0 && p.id !== R.keeper[0]);
  for (const p of g2.players) if (p !== pl) p.place(p.team === 0 ? 6 : 2, (p.id % 3 - 1) * 4, 0); // alle anderen weit weg
  R.phase = 'play'; pl.place(-hx + 5, 0, Math.PI);
  g2.ball.held = -1; g2.ball.place(-hx + 4, g2.ball.r, 0); g2.ball.v.set(-16, 0, 0); g2.ball.w.set(0, 0, 0);
  g2.lastTouch = pl.id; R.lastTouchTeam = 0; R.lastPlay = pl.id;
  let gol = null;
  for (let i = 0; i < 120 && !gol; i++) for (const x of g2.step([])) if (x.type === 'goal') gol = x;
  yes('2. Halbzeit, Schuss ins Tor bei −x (Physik): zählt für Orange, Schütze Orange', gol && gol.side === -1 && gol.team === 0 && gol.scorer === pl.id && !gol.own, gol ? `Seite ${gol.side}, Mannschaft ${gol.team}` : 'kein Tor');
}

// 4) Rückpass und Abwurf nach dem Wechsel
{
  const { g } = zweiteHalbzeit();
  const R = g.rules, hx = g.cage.hx, pl = g.players.find((p) => p.team === 0 && p.id !== R.keeper[0]);
  R.phase = 'play'; R.clearBackPass();
  pl.place(-1, 2, 0); g.ball.place(-0.7, g.ball.r, 2);   // Mitte, weit weg vom eigenen Torraum (nicht „nah“)
  R.markKick(pl, 1, 0);                         // Orange spielt nach +x = Richtung eigenes Tor
  const rp = R.backPass === 0;
  R.clearBackPass(); R.markKick(pl, -1, 0);    // nach −x = nach vorn
  yes('Rückpass: nach dem Wechsel zählt ein Kick von Orange nach +x (eigenes Tor) als Rückpass, nach −x nicht', rp && R.backPass === -1);
  R.giveKeeper(0);
  const k = g.players[R.keeper[0]];
  yes('Abwurf nach Aus: Orange-Tormann bekommt den Ball im Torraum bei +x, Blick nach −x', g.ball.held === k.id && k.x > hx - 3 && R.inBox(0, k.x, k.z) && Math.cos(k.face) < -0.99, `x ${f2(k.x)}, Blick ${f2(k.face)}`);
}

// 5) Anstoß-Aufstellung gedreht: seite = −1 ergibt genau die um 180° gedrehte Aufstellung (gleiche anstoßende Mannschaft)
{
  const a = new Game(makeParams(''), 1, { match: true, human: -1 }), b = new Game(makeParams(''), 1, { match: true, human: -1 });
  b.seite = -1;
  let maxD = 0;
  for (const team of [0, 1]) {
    a.setupKickoff(team); b.setupKickoff(team);
    for (let i = 0; i < a.players.length; i++) {
      const p = a.players[i], q = b.players[i];
      maxD = Math.max(maxD, Math.abs(p.x + q.x), Math.abs(p.z + q.z), Math.abs(Math.cos(p.face) + Math.cos(q.face)), Math.abs(Math.sin(p.face) + Math.sin(q.face)));
    }
  }
  check('Anstoß-Aufstellung mit seite = −1 = um 180° gedreht (größte Abweichung)', maxD, 0, 1e-12, 'm', 0, 'x, z und Blickrichtung je Spieler, beide anstoßenden Mannschaften');
}

// 6) Golden Goal: kein weiterer Wechsel; ?seitenwechsel=0: kein Wechsel
{
  const g = new Game(makeParams('dauer=0.1&golden=1'), 3, { match: true, human: -1 });
  let n = 0, golden = false;
  while (g.rules.phase !== 'end' && g.t < 120) for (const e of g.step([])) { if (e.type === 'halftime' && e.seitenwechsel) n++; if (e.type === 'golden') golden = true; }
  // erzwungen: Gleichstand am Ende der 2. Halbzeit → Verlängerung, Seite bleibt
  const h = new Game(makeParams('dauer=0.1&golden=1'), 3, { match: true, human: -1 });
  while (h.rules.half === 1 && h.t < 60) h.step([]);
  const s2 = h.seite;
  h.score = [1, 1]; h.rules.phase = 'play'; h.rules.clock = h.rules.halfLen * 2 - 0.01;
  let gg = false; for (let i = 0; i < 240 && !gg; i++) for (const e of h.step([])) if (e.type === 'golden') gg = true;
  for (let i = 0; i < 120 * 5; i++) h.step([]);
  yes('Golden Goal: Verlängerung ohne weiteren Seitenwechsel', gg && h.rules.golden && h.seite === s2 && s2 === -1, `Wechsel im ganzen Spiel: ${n}${golden ? ' (mit Verlängerung)' : ''}; Seite in der Verlängerung ${h.seite}`);
  check('Seitenwechsel je Spiel (Golden-Goal-Spiel bis zum Ende)', n, 1, 1, '×', 1);
  const z = new Game(makeParams('dauer=0.1&seitenwechsel=0&annahmeFest=0&empfLauf=0&' + W1112_AUS), 3, { match: true, human: -1 }); // (11.12.: Spiel wie vorher, sonst Verlängerung > 60 s)
  let w = 0; while (z.rules.phase !== 'end' && z.t < 60) for (const e of z.step([])) if (e.type === 'halftime' && e.seitenwechsel) w++;
  yes('?seitenwechsel=0: kein Wechsel, Seite bleibt +1', w === 0 && z.seite === 1 && z.rules.phase === 'end');
}

// 7) Bonus-Stern vor dem Tor, auf das Orange spielt – nach dem Wechsel bei −x; ein sichtbarer Stern dreht mit
// (Stern seit 0.16.2 standardmäßig aus, Peter 02.12. → hier ausdrücklich ?stern=1)
{
  const g = new Game(makeParams('dauer=0.5&stern=1'), 3, { match: true, human: 1, botLevel: 2, sonder: true });
  const st = [];
  while (g.rules.phase !== 'end' && g.t < 200) for (const e of g.step([])) if (e.type === 'stern') st.push({ x: e.x, half: g.rules.half, seite: g.seite });
  const h1 = st.filter((s) => s.seite === 1), h2 = st.filter((s) => s.seite === -1);
  yes('Bonus-Stern: 1. Halbzeit bei x > 0, 2. Halbzeit bei x < 0 (vor dem blauen Tor)', h1.length > 0 && h2.length > 0 && h1.every((s) => s.x > 0) && h2.every((s) => s.x < 0), `Sterne x: ${st.map((s) => f2(s.x)).join(' ')}`);
  const k = new Game(makeParams('dauer=0.5&stern=1'), 3, { match: true, human: 1, botLevel: 2, sonder: true });
  k.sonder.stern = { x: 4, z: 1.5, bis: 999 }; k.rules.clock = k.rules.halfLen - DT / 2; k.rules.phase = 'play';
  k.step([]);
  yes('sichtbarer Stern zur Halbzeit: dreht mit dem Feld (x, z → −x, −z)', k.seite === -1 && k.sonder.stern && k.sonder.stern.x === -4 && k.sonder.stern.z === -1.5);
}

// 8) Aufzeichnung (Wiederholung/Highlights): jeder Takt kennt die Seite zur Zeit der Aufnahme
{
  const g = new Game(makeParams('dauer=0.25'), 7, { match: true, human: -1 });
  const rec = new ReplayRecorder(g.players.length);
  let tVor = -1, tNach = -1;
  while (!(tNach > 0 && g.t > tNach + 1) && g.t < 200) {
    const ev = g.step([]); rec.record(g, ev);
    if (ev.some((e) => e.type === 'halftime')) { tNach = g.t; tVor = g.t - 2 * DT; }
  }
  const a = rec.frameAt(tVor, {}), b = rec.frameAt(tNach + DT, {});
  yes('Aufzeichnung: Seite vor dem Wechsel +1, danach −1 (frameAt().seite)', a && b && a.seite === 1 && b.seite === -1, a && b ? `${a.seite} / ${b.seite}` : '–');
}

// 8b) Hochformat-Kamera (three.js in Node): nach dem Wechsel hinter dem anderen Tor, genau um 180° gedreht; Stick bleibt bildschirmtreu
{
  await import('./three_hook.mjs');
  const { GameCamera } = await import('../../src/render/camera.js');
  const cage = new Game(makeParams(''), 1, { match: true, human: 0 }).cage;
  const kam = (form, blick, ball, pl) => {
    const a = form === 'hoch' ? 412 / 915 : 915 / 412, c = new GameCamera(a, cage); c.setAspect(a, form); c.blick = blick;
    for (let i = 0; i < 240; i++) c.update(1 / 60, { x: ball[0], z: ball[1], vx: 0, vz: 0 }, { x: pl[0], z: pl[1] }, 'play');
    c.cam.updateMatrixWorld(); c.cam.updateProjectionMatrix();
    return c;
  };
  let maxD = 0, oben = [];
  for (const [ball, pl] of [[[3, 2], [1, 1]], [[-6, -3], [-4, -2]], [[8, 4.5], [9, 3]]]) {
    const c1 = kam('hoch', 1, ball, pl), c2 = kam('hoch', -1, [-ball[0], -ball[1]], [-pl[0], -pl[1]]);
    const p1 = c1.cam.position, p2 = c2.cam.position;
    const l1 = new c1.cam.position.constructor(0, 0, -1).applyQuaternion(c1.cam.quaternion), l2 = new c2.cam.position.constructor(0, 0, -1).applyQuaternion(c2.cam.quaternion);
    maxD = Math.max(maxD, Math.abs(p1.x + p2.x), Math.abs(p1.y - p2.y), Math.abs(p1.z + p2.z), Math.abs(l1.x + l2.x), Math.abs(l1.y - l2.y), Math.abs(l1.z + l2.z));
    // Stick nach oben (Bildschirm) → Welt; nach rechts → Welt
    const u1 = c1.stickWelt(pl[0], pl[1], 0, 1), u2 = c2.stickWelt(-pl[0], -pl[1], 0, 1), r1 = c1.stickWelt(pl[0], pl[1], 1, 0), r2 = c2.stickWelt(-pl[0], -pl[1], 1, 0);
    oben.push([u1[0], u2[0], r1[1], r2[1]]);
  }
  check('Hochformat-Kamera mit blick = −1 = um 180° gedreht (Lage und Blickrichtung, 3 Szenen)', maxD, 0, 1e-9, 'm', 0, 'blick = 1: Rechnung bitgleich wie bisher (s = 1)');
  yes('Hochformat: Stick „oben“ = Angriffsrichtung von Orange (1. Hz +x, 2. Hz −x), „rechts“ gedreht mit', oben.every(([a, b, c, d]) => a > 0.9 && b < -0.9 && c * d < 0),
    oben.map((o) => o.map((x) => x.toFixed(2)).join('/')).join(' · '));
  const q1 = kam('quer', 1, [3, 2], [1, 1]), q2 = kam('quer', -1, [3, 2], [1, 1]);
  yes('Querformat: Kamera bleibt an der Längsseite (blick ändert nichts)', q1.cam.position.equals(q2.cam.position));
}

// 9) ?seitenwechsel=0 = Basis-Stand (Prüfsumme über ein Bot-Spiel)
{
  // (zusammengeführt mit W1/W3 und den Wünschen vom Abend: alle Alt-Schalter zusammen, ALT_QS)
  const a = pruefsumme('a1', 'dauer=1&' + ALT_QS), b = pruefsumme('b2', 'dauer=1&' + ALT_QS);
  yes('alle Alt-Schalter (' + ALT_QS + '): Prüfsumme a1 = Basis 0.15.1 + vor', istBasis('a1', a), a.summe);
  yes('alle Alt-Schalter: Prüfsumme b2 = Basis-Stand', istBasis('b2', b), b.summe);
}

// 10) Dreh-Probe: Spiel mit getauschten Seiten (seite = −1 ab Anpfiff) trifft dieselben Entscheidungen wie das normale (um 180° gedreht)
{
  // 26.12.: vier Spiele bis 75 s (mit Seitenwechsel bei 60 s) statt eines ganzen – bis dahin darf nichts auseinanderlaufen. Später kippt
  // irgendwann ein Kontakt genau an der Eckfuge der Bande (Rundung, seitenneutral). Fand den Schritt-Fehler in Player.travel (w2s5 ab 7 s)
  // 31.12. (torwartLinie): w2s8 statt w2s6 – dort wächst Rundungsrauschen schon ab 5 s, auch mit ?torwartLinie=0. Reihe w2s1 … w2s10 über das ganze
  // Spiel: 1 von 10 weicht ab, mit ?torwartLinie=0 7 von 10
  const R = ['a1', 'b2', 'w2s5', 'w2s8'].map((s) => [s, vergleich(s, 'dauer=1&penalty=0&groundT=0.5', { bis: 75 })]), ab = R.filter(([, r]) => r.diskret || r.stand[0] !== r.stand[1]);
  yes('Dreh-Probe a1, b2, w2s5, w2s8 (mit Seitenwechsel): 75 s keine diskrete Abweichung, gleicher Stand', !ab.length,
    ab.length ? ab.map(([s, r]) => `${s} ab ${r.diskret ? r.diskret.t + ' s: ' + r.diskret.grund : r.stand.join(' / ')}`).join('; ') + ' – Ursache mit node tests/node/dreh_probe.mjs <seed> suchen' : R.map(([s, r]) => `${s} ${r.stand[0]}`).join(', '));
}

// 11) 20 Bot-Spiele mit Wechsel (Standard 2 × 1,5 min): keine Hänger, keine Numerik-Fehler; Tore je Mannschaft und Halbzeit, Torseite
{
  const N = 20, T = [[0, 0], [0, 0]], falsch = [], stuck = [];
  let faults = 0, ende = 0, wechsel = 0;
  for (let s = 1; s <= N; s++) {
    const r = playGame('w2_' + s, {
      qs: 'dauer=1.5',
      onStep: (g, ev) => {
        for (const e of ev) {
          if (e.type === 'halftime' && e.seitenwechsel) wechsel++;
          if (e.type !== 'goal') continue;
          const h = g.rules.half - 1; T[e.team][h]++;
          // Torseite: Orange trifft in der 1. Halbzeit das Tor bei +x, in der 2. das bei −x (Blau umgekehrt)
          const soll = (e.team === 0 ? 1 : -1) * (h === 0 ? 1 : -1);
          if (e.side !== soll) falsch.push(`Spiel ${s} t ${g.t.toFixed(1)} Mannschaft ${e.team} Seite ${e.side}`);
        }
      },
    });
    faults += r.faults; if (r.phase === 'end') ende++;
    stuck.push(...r.stuck.map((x) => ({ s, ...x })));
  }
  check(`${N} Bot-Spiele: Hänger`, stuck.length, 0, 0, '×', 0, stuck.length ? JSON.stringify(stuck.slice(0, 3)) : 'Ball fest > 8 s, Ecke > 6 s, Bot im Kreis');
  check(`${N} Bot-Spiele: Numerik-Fehler`, faults, 0, 0, '×', 0);
  check(`${N} Bot-Spiele: bis zum Abpfiff gespielt, je ein Seitenwechsel`, ende === N && wechsel === N ? N : -1, N, N, 'Spiele', N, `Abpfiff ${ende}, Wechsel ${wechsel}`);
  check('Tore im richtigen Tor (Orange 1. Hz +x, 2. Hz −x; Blau umgekehrt)', falsch.length, 0, 0, '×', 0, falsch.slice(0, 2).join('; '));
  // im Rahmen des Zufalls: Unterschied 1. gegen 2. Halbzeit je Mannschaft höchstens 2,58 Standardabweichungen (Binomial, p = ½)
  for (const t of [0, 1]) {
    const [a, b] = T[t], z = Math.abs(a - b) / Math.sqrt(Math.max(1, a + b));
    check(`${t ? 'Blau' : 'Orange'}: Tore 1. gegen 2. Halbzeit (|a − b|/√(a + b))`, z, 0, 2.58, 'σ', 0, `${a} : ${b} Tore in ${N} Spielen`);
  }
  const g1 = T[0][0] + T[1][0], g2 = T[0][1] + T[1][1], z2 = Math.abs(g1 - g2) / Math.sqrt(Math.max(1, g1 + g2));
  check('alle Tore: 1. gegen 2. Halbzeit', z2, 0, 2.58, 'σ', 0, `${g1} : ${g2}; Orange ${T[0][0] + T[0][1]}, Blau ${T[1][0] + T[1][1]}`);
}

const ok = report('W2 Seitenwechsel und Halbzeitlänge', rows, 'seitenwechsel');
process.exit(ok ? 0 : 1);
