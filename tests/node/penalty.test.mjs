// Wunsch 09.12.2026 (Peter: „Bandenkick: bei unentschieden eishockey-artiges penalty shootout mit anlauf von der Mittellinie“, „Sollte auch
// trainierbar sein“): Penalty-Schießen headless (src/sim/penalty.js).
//  1. Entscheidungs-Tabelle (penaltyStand, reine Funktion)
//  2. 200 Seeds Bot gegen Bot aus erzwungenem Gleichstand (echter Auslöser Rules.post): jedes endet mit einem Sieger, abwechselnd, Schützen-
//     Folge, kein Versuch länger als die Grenze, kein Hänger, kein `goal`, Spielstand bleibt; beide Spielrichtungen (seite ±1)
//  3. echte Halbzeit mit und ohne Seitenwechsel (?seitenwechsel=0): jede Mannschaft schießt auf das Tor der 2. Halbzeit
//  4. Regeln des Versuchs: Zeit um, Aus, Tor vom Pfosten zählt, kein Nachschuss, liegender Ball beendet früh
//  5. Stärke: Bot gegen Bot (alle Versuche aus 2.), Skript-Schütze, untätiger Mensch im Tor
//  6. Schalter: ?penalty=0 (Unentschieden wie bisher), ?golden=1 hat Vorrang; Prüfsummen der Bot-Spiele unverändert
//  7. Übungen `penalty` und `tw_penalty`: Skript-Spieler holt 3 Sterne, untätig endet
//  8. Zusammenspiel mit Teil K (vorwaerts): im Penalty-Schießen kein Pass, Kick-Knopf des Schützen schießt auch seitlich/zurück, der
//     Bot-Schütze spielt mit und ohne ?vorwaerts=0 gleich (dazu in 5.: 0 Pässe mit dem Skript-Schützen)
// Aufruf: node tests/node/penalty.test.mjs   (PEN_SEEDS = Seeds Bot gegen Bot, Standard 200)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { goalSide } from '../../src/sim/world.js';
import { penaltyStand, schuetzenFolge, PenaltyVersuch } from '../../src/sim/penalty.js';
import { challengeDef } from '../../src/sim/challenges.js';
import { makeScript, playChallenge } from './scripts.mjs';
import { pruefsumme, W1112_AUS } from './richtung_probe.mjs';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target, ok, note }); return ok; };
const idle = { ...EMPTY_INPUT, passDown: false, shotDown: false };
const pct = (a, n) => (n ? 100 * a / n : 0);

// ---------- 1) Entscheidungs-Tabelle ----------
// Versuche als Zeichenkette in Schuss-Reihenfolge: x = Tor, o = verschossen; die Mannschaften wechseln ab, `beginnt` zuerst
const tab = (s, beginnt = 0) => [...s].map((c, k) => ({ team: k % 2 ? 1 - beginnt : beginnt, tor: c === 'x' }));
const FAELLE = [
  // [Versuche, beginnt, status, sieger, runde des nächsten, nächste Mannschaft, sudden, Erklärung]
  ['', 0, 'laeuft', -1, 1, 0, false, 'Start'],
  ['x', 0, 'laeuft', -1, 1, 1, false, 'nach dem ersten Versuch'],
  ['xoxo', 0, 'entschieden', 0, 3, 0, false, '2 : 0 nach 2 Runden – Blau kann nicht mehr gleichziehen'],
  ['oxox', 0, 'entschieden', 1, 3, 0, false, '0 : 2 nach 2 Runden'],
  ['xooox', 0, 'entschieden', 0, 3, 1, false, '2 : 0, Blau hat nur noch einen Versuch → vorzeitig vor dem 6. Versuch'],
  ['xoxx', 0, 'laeuft', -1, 3, 0, false, '2 : 1 nach 2 Runden – noch offen'],
  ['xoxxoo', 0, 'entschieden', 0, 4, 0, true, '2 : 1 nach 3 Runden'],
  ['xxxxoo', 0, 'laeuft', -1, 4, 0, true, '2 : 2 nach 3 Runden → Sudden Death'],
  ['xxxxoox', 0, 'laeuft', -1, 4, 1, true, 'Sudden Death: Orange trifft, Blau darf noch'],
  ['xxxxooxo', 0, 'entschieden', 0, 5, 0, true, 'Sudden Death: Orange trifft, Blau nicht'],
  ['xxxxooox', 0, 'entschieden', 1, 5, 0, true, 'Sudden Death: Orange vorbei, Blau trifft'],
  ['xxxxoooo', 0, 'laeuft', -1, 5, 0, true, 'Sudden Death: beide vorbei → weiter'],
  ['x'.repeat(24), 0, 'los', -1, 13, 0, true, '12 Runden alle getroffen → Los'],
  ['x', 1, 'laeuft', -1, 1, 0, false, 'Blau beginnt'],
  ['xoxo', 1, 'entschieden', 1, 3, 1, false, 'Blau beginnt, 2 : 0 für Blau'],
];
{
  const bad = [];
  for (const [s, beg, status, sieger, runde, naechstes, sudden, txt] of FAELLE) {
    const r = penaltyStand(tab(s, beg), { runden: 3, max: 12, beginnt: beg });
    if (r.status !== status || r.sieger !== sieger || r.runde !== runde || r.naechstes !== naechstes || r.sudden !== sudden) bad.push(`${s || '–'}/${beg}: ${JSON.stringify(r)} (${txt})`);
  }
  const k = penaltyStand(tab('xxxx'), { runden: 1, max: 2 }); // 1 Runde, höchstens 2 → nach 2 Runden Los
  if (k.status !== 'los') bad.push('runden 1, max 2: ' + JSON.stringify(k));
  check('Entscheidungs-Tabelle (penaltyStand)', bad.length, 0, 0, 'Fehler', 0, bad.length ? bad.join(' | ') : `${FAELLE.length + 1} Fälle: vorzeitig entschieden, Sudden Death, Los nach 12 Runden, Blau beginnt`);
}

// ---------- 2) Bot gegen Bot aus erzwungenem Gleichstand ----------
// Gleichstand kurz vor dem Abpfiff der 2. Halbzeit: der echte Auslöser (Rules.post) startet das Penalty-Schießen
function gleichstand(seed, { qs = '', seite = 1, human = -1, perTeam } = {}) {
  const g = new Game(makeParams('dauer=1' + (qs ? '&' + qs : '')), seed, { match: true, human, ...(perTeam ? { perTeam } : {}) });
  const R = g.rules;
  R.phase = 'play'; R.half = 2; R.clock = 2 * R.halfLen - 0.02; g.score = [2, 2]; g.seite = seite;
  return g;
}
// Spiel bis zum Abpfiff; prüft Ereignisse und Regeln je Versuch. inputFn(g) → Eingabe des Menschen (oder null)
function spiele(g, inputFn = null, maxT = 420) {
  const out = { ev: [], goal: 0, fehler: [], torSeite: 0, torSeiteFalsch: 0, versuchMax: 0, plan: {}, paesse: 0, schuetzeMensch: {} };
  let start = -1;
  while (g.rules.phase !== 'end' && g.t < maxT) {
    const ins = [];
    if (inputFn && g.human >= 0) ins[g.human] = inputFn(g);
    const ev = g.step(ins);
    for (const e of ev) {
      if (e.type === 'penalty_start' || (start < 0 && g.rules.phase === 'penalty')) start = g.t; // (auch direkt über Rules.startPenalty gestartet)
      if (start >= 0 && e.type === 'goal') out.goal++;
      // (Zusammenspiel mit Teil K: Pässe im Penalty-Schießen – zu einem anderen bzw. in den Raum; Ballmitnahme zu sich selbst zählt nicht;
      // Tritte des menschlichen Schützen nach Art)
      if (start >= 0 && (e.type === 'kick' || e.type === 'lupfer')) {
        const art = e.type === 'lupfer' ? 'lupfer' : e.kind === 'pass' && e.to === e.player ? 'mitnahme' : e.kind;
        if (e.type === 'kick' && art === 'pass') out.paesse++;
        const V = g.rules.pen && g.rules.pen.v;
        if (V && e.player === V.schuetze && e.player === g.human) out.schuetzeMensch[art] = (out.schuetzeMensch[art] || 0) + 1;
      }
      if (e.type.startsWith('penalty_') || e.type === 'end') out.ev.push({ ...e });
      if (e.type === 'penalty_ergebnis') {
        const V = g.rules.pen.v;
        if (V.s !== g.vor(e.team)) out.fehler.push(`Versuch ${e.nr}: schießt auf das falsche Tor`);
        if (e.tor) { out.torSeite++; if (goalSide(g.cage, g.ball.p, g.ball.r) !== V.s) out.torSeiteFalsch++; }
        out.versuchMax = Math.max(out.versuchMax, V.ende.t);
        const a = V.plan ? V.plan.art : 'mensch';
        const o = out.plan[a] || (out.plan[a] = [0, 0]); o[0]++; if (e.tor) o[1]++;
      }
    }
  }
  return out;
}
const P0 = makeParams('');
const GRENZE = P0.penZeit + P0.penNachlauf + 0.05;
const N = +(process.env.PEN_SEEDS || 200);
const bb = { n: 0, tor: 0, versuche: 0, sieger: 0, los: 0, haenger: 0, abwechselnd: 0, folge: 0, endOk: 0, goal: 0, maxT: 0, versuchMax: 0, fehler: [], torSeite: 0, torSeiteFalsch: 0, plan: {}, gruende: {}, beginnerSieg: 0 };
for (let i = 1; i <= N; i++) {
  const seite = i % 2 ? -1 : 1, perTeam = i % 10 === 0 ? 4 : undefined; // jedes 10. Spiel 4 gegen 4
  const g = gleichstand('pen' + i, { seite, perTeam });
  const r = spiele(g);
  const R = g.rules, pen = R.pen;
  bb.n++;
  if (R.phase !== 'end' || !pen) { bb.haenger++; bb.fehler.push(`Seed ${i}: kein Ende (Phase ${R.phase}, t ${g.t.toFixed(0)})`); continue; }
  bb.maxT = Math.max(bb.maxT, g.t); bb.versuchMax = Math.max(bb.versuchMax, r.versuchMax);
  bb.goal += r.goal; bb.paesse = (bb.paesse || 0) + r.paesse; bb.torSeite += r.torSeite; bb.torSeiteFalsch += r.torSeiteFalsch; bb.fehler.push(...r.fehler.map((f) => `Seed ${i}: ${f}`));
  for (const [a, [n, t]] of Object.entries(r.plan)) { const o = bb.plan[a] || (bb.plan[a] = [0, 0]); o[0] += n; o[1] += t; }
  const vs = pen.versuche;
  bb.versuche += vs.length; bb.tor += vs.filter((v) => v.tor).length;
  for (const v of vs) bb.gruende[v.grund] = (bb.gruende[v.grund] || 0) + 1;
  if (pen.sieger === 0 || pen.sieger === 1) bb.sieger++;
  if (pen.los) bb.los++;
  if (pen.sieger === pen.beginnt) bb.beginnerSieg++;
  if (vs.every((v, k) => v.team === (k % 2 ? 1 - pen.beginnt : pen.beginnt))) bb.abwechselnd++;
  // Schützen: Feldspieler der Reihe nach, der Tormann (erster Spieler der Mannschaft) zuletzt, dann von vorn
  const folge = [0, 1].map((t) => schuetzenFolge(g, t, g.players.find((p) => p.team === t).id));
  const nT = [0, 0];
  if (vs.every((v) => v.player === folge[v.team][nT[v.team]++ % folge[v.team].length]) && folge.every((f, t) => f[f.length - 1] === g.players.find((p) => p.team === t).id)) bb.folge++;
  // Ereignisse: penalty_start einmal, je Versuch penalty_versuch + penalty_ergebnis, am Schluss end mit winner, pen, Spielstand unverändert
  const n = (t) => r.ev.filter((e) => e.type === t).length, end = r.ev.find((e) => e.type === 'end');
  const st = penaltyStand(vs, { runden: pen.runden, max: pen.max, beginnt: pen.beginnt });
  const snap = g.snapshot().rules.pen;
  if (n('penalty_start') === 1 && n('penalty_versuch') === vs.length && n('penalty_ergebnis') === vs.length && end && end.winner === pen.sieger && end.pen && end.pen[0] === pen.tore[0] && end.pen[1] === pen.tore[1]
    && end.score[0] === 2 && end.score[1] === 2 && g.score[0] === 2 && g.score[1] === 2 && R.winner === pen.sieger && snap && snap.sieger === pen.sieger
    && (st.status === 'entschieden' ? st.sieger === pen.sieger : st.status === 'los' && pen.los)) bb.endOk++;
  else bb.fehler.push(`Seed ${i}: Ereignisse/Ende passen nicht (${JSON.stringify({ start: n('penalty_start'), v: n('penalty_versuch'), e: n('penalty_ergebnis'), end, st: st.status })})`);
}
const fehl = bb.fehler.slice(0, 3).join(' | ');
check(`Bot gegen Bot: ${N} Seeds enden mit Sieger (kein Hänger)`, bb.sieger, N, N, `/${N}`, N, `Hänger ${bb.haenger}, Los ${bb.los}, längstes Spiel bis t = ${bb.maxT.toFixed(0)} s; Beginner gewinnt ${bb.beginnerSieg}/${N}${fehl ? ' · ' + fehl : ''}`);
check('Reihenfolge abwechselnd', bb.abwechselnd, N, N, `/${N}`, N, 'Mannschaften wechseln je Versuch, wer beginnt: Zufallsgenerator des Spiels');
check('Schützen: Feldspieler der Reihe nach, Tormann zuletzt', bb.folge, N, N, `/${N}`, N, 'je 10. Seed 4 gegen 4');
check('Ereignisse und Ende (end: winner, pen, Spielstand 2 : 2 bleibt; snapshot)', bb.endOk, N, N, `/${N}`, N, '');
check('kein `goal` im Penalty-Schießen', bb.goal, 0, 0, '', 0, 'Penalty-Tore zählen nur im Penalty-Stand');
check('längster Versuch ≤ penZeit + penNachlauf', bb.versuchMax, 0, GRENZE, 's', P0.penZeit, `Grenze ${GRENZE.toFixed(2)} s ab der Freigabe`);
check('Tore auf das richtige Tor (game.vor), beide Spielrichtungen', bb.torSeiteFalsch + bb.fehler.filter((f) => f.includes('falsche Tor')).length, 0, 0, '', 0, `${bb.torSeite} Tore geprüft, Seeds mit seite −1 und +1`);

// ---------- 3) echte Halbzeit: mit und ohne Seitenwechsel ----------
{
  const fall = [];
  for (const sw of [1, 0]) for (let i = 1; i <= 6; i++) {
    const g = new Game(makeParams(`dauer=0.25&seitenwechsel=${sw}`), 'hz' + sw + i, { match: true, human: -1 });
    const R = g.rules;
    let erzw = false;
    while (R.phase !== 'end' && g.t < 400) {
      if (!erzw && R.half === 2 && R.phase === 'play' && R.clock > 2 * R.halfLen - 0.1) { g.score = [1, 1]; erzw = true; }
      g.step([]);
    }
    const r = R.pen;
    fall.push({ sw, seite: g.seite, ok: !!r && R.phase === 'end' && r.sieger >= 0 && g.seite === (sw ? -1 : 1) });
  }
  check('echte 2. Halbzeit → Penalty-Schießen, mit und ohne Seitenwechsel', fall.filter((f) => f.ok).length, fall.length, fall.length, `/${fall.length}`, fall.length, `seite nach Halbzeit: ${[...new Set(fall.map((f) => `seitenwechsel=${f.sw} → ${f.seite}`))].join(', ')}`);
}

// ---------- 4) Regeln des Versuchs (einzeln aufgebaut) ----------
// Versuch im Spiel aufbauen (Mensch = Orange-Spieler 1 schießt aufs Tor bei +x), Takte wie Game.stepMatch → PenaltySchiessen.takt
function versuchAuf(seed = 'r1', human = 1, qs = '') {
  const g = gleichstand(seed, { human, seite: 1, qs });
  g.rules.phase = 'penalty';
  const V = new PenaltyVersuch(g, { team: 0, schuetze: 1, tormann: 3, mensch: human >= 0 ? 0 : -1, tormaenner: [0, 3] });
  const takt = (inp = idle) => { g.events.length = 0; const ins = []; if (g.human >= 0) ins[g.human] = inp; V.takt(V.eingaben(ins)); g.t += DT; g.tick++; };
  while (V.phase === 'ansage') takt();
  return { g, V, takt };
}
{
  // Zeit um: untätiger Schütze
  const { V, takt } = versuchAuf('zeit');
  let n = 0; while (!V.ende && n++ < 2000) takt();
  check('Zeit um: untätiger Schütze → Ende nach penZeit', V.ende && V.ende.grund === 'zeit' ? V.ende.t : -1, P0.penZeit - 0.02, P0.penZeit + 0.02, 's', P0.penZeit, V.ende ? V.ende.grund : 'kein Ende');
}
{
  // Aus: Ball über das Seitennetz (ohne Dach; nur ohne die unsichtbaren Gummi-Wände möglich, ?gummi=0)
  const { g, V, takt } = versuchAuf('aus', 1, 'gummi=0');
  const b = g.ball; b.place(1, 2.6, g.cage.hz - 1.0); b.v.set(0, 10, 6); b.contact = false; V.geschossen = true;
  let n = 0; while (!V.ende && n++ < 600) takt();
  check('Aus: Ball fliegt über das Seitennetz → Versuch vorbei', V.ende && V.ende.grund === 'aus' && !V.ende.tor ? 1 : 0, 1, 1, '', 1, V.ende ? `${V.ende.grund} nach ${V.ende.t.toFixed(2)} s` : 'kein Ende');
}
{
  // Tor vom Pfosten zählt: Schuss an die Innenseite des Pfostens (Suche über den Versatz), ohne zweite Berührung
  let treffer = null;
  for (let dz = -0.25; dz <= 0.05 && !treffer; dz += 0.02) {
    const { g, V, takt } = versuchAuf('pf');
    g.players[3].place(-2, -5, 0); g.players[1].place(-3, 4, 0); // Tormann und Schütze aus dem Weg
    const b = g.ball, zp = g.cage.gw + dz; b.place(g.cage.hx - 4, 0.4, zp - 0.3); b.v.set(18, 0.6, 1.35); b.contact = false; V.geschossen = true;
    let post = false, n = 0;
    while (!V.ende && n++ < 600) { takt(); if (g.events.some((e) => e.type === 'post')) post = true; }
    if (post && V.ende && V.ende.tor) treffer = { dz, grund: V.ende.grund };
  }
  check('Tor vom Pfosten (ohne zweite Berührung) zählt', treffer ? 1 : 0, 1, 1, '', 1, treffer ? `Versatz ${treffer.dz.toFixed(2)} m: ${treffer.grund}` : 'kein Pfosten-Tor gefunden');
}
{
  // Kein Nachschuss: der Tormann war dran (Parade), danach schießt der Schütze den Ball ins Tor → kein Tor
  const { g, V, takt } = versuchAuf('ns', -1);
  const sp = g.players[1], kp = g.players[3];
  kp.place(-2, 5, 0); // Tormann weg (die Parade ist schon passiert)
  sp.place(g.cage.hx - 5.5, 0, 0); g.ball.place(g.cage.hx - 5.0, g.ball.r, 0); g.ball.v.set(1.5, 0, 0);
  V.abpraller = true; V.kpDran = true; V.geschossen = true; V.rein = true;
  g.lastTouch = 3; g.lastTouchT = g.t;
  let n = 0, tor = false;
  while (n++ < 900 && !tor) { if (!sp.pending) sp.kickAt({ kind: 'shot', target: [g.cage.hx, 0, 0.5], speed: 20, noise: 0 }); takt(); if (goalSide(g.cage, g.ball.p, g.ball.r) > 0) tor = true; if (V.ende && n > 400) break; }
  check('Kein Nachschuss: Schütze trifft nach der Parade → zählt nicht', V.ende && V.ende.grund === 'nachschuss' && !V.ende.tor ? 1 : 0, 1, 1, '', 1, V.ende ? `${V.ende.grund}${tor ? ', Ball danach im Tor' : ''}` : 'kein Ende');
}
{
  // Ball liegt still: schwacher Schuss, der vor dem Tor liegen bleibt → nicht die volle Zeit abwarten
  const { g, V, takt } = versuchAuf('still', -1);
  g.players[1].place(-3, 4, 0); g.players[3].place(g.cage.hx - 0.4, 1.4, Math.PI);
  g.ball.place(g.cage.hx - 9, g.ball.r, 0); g.ball.v.set(2, 0, 0); V.geschossen = true;
  let n = 0; while (!V.ende && n++ < 2000) takt();
  check('Ball bleibt liegen → Versuch endet früh („vorbei“)', V.ende && V.ende.grund === 'vorbei' ? V.ende.t : 99, 0, 3, 's', 1, V.ende ? `${V.ende.grund} nach ${V.ende.t.toFixed(2)} s` : 'kein Ende');
}

// ---------- 5) Stärke ----------
{
  const plan = Object.entries(bb.plan).map(([a, [n, t]]) => `${a} ${t}/${n} (${pct(t, n).toFixed(0)} %)`).join(', ');
  check('Stärke Bot gegen Bot (Tormann-Stufe penTormann)', pct(bb.tor, bb.versuche), 30, 50, '%', 35, `${bb.tor}/${bb.versuche} Versuche (≥ 300) · ${plan} · Gründe ${JSON.stringify(bb.gruende)}`);
  // Skript-Schütze (Mensch = Orange) und untätiger Mensch im Tor (Auto-Torwart hält) im selben Spiel
  const r = [[0, 0], [0, 0]], sk = { paesse: 0, arten: {} };
  for (let i = 1; i <= 50; i++) {
    const g = gleichstand('sk' + i, { human: 1, seite: i % 2 ? -1 : 1 });
    const sc = makeScript('penalty_spiel');
    const o = spiele(g, (gg) => sc(gg, null));
    for (const v of g.rules.pen.versuche) { r[v.team][0]++; if (v.tor) r[v.team][1]++; }
    sk.paesse += o.paesse;
    for (const [a, n] of Object.entries(o.schuetzeMensch)) sk.arten[a] = (sk.arten[a] || 0) + n;
  }
  check('Skript-Schütze (Mensch) trifft', pct(r[0][1], r[0][0]), 60, 100, '%', 60, `${r[0][1]}/${r[0][0]} Versuche, Tormann-Stufe penTormannMensch ${P0.penTormannMensch}`);
  check('untätiger Mensch im Tor: Gegner trifft höchstens', pct(r[1][1], r[1][0]), 0, 70, '%', 70, `${r[1][1]}/${r[1][0]} Versuche, Auto-Torwart (Stellungsspiel Stufe ${P0.penTormann})`);
  // Zusammenspiel mit Teil K (vorwaerts, Standard an): der Kick-Knopf des Schützen wird nie zum Pass bzw. zur Flanke
  check('Teil K: Pässe im Penalty-Schießen (Skript-Schütze und Bots, 50 Spiele)', sk.paesse, 0, 0, '', 0, `Tritte des menschlichen Schützen nach Art: ${JSON.stringify(sk.arten)}`);
}

// ---------- 6) Schalter und Vergleichswerte ----------
{
  const g = gleichstand('alt', { qs: 'penalty=0' }); const r = spiele(g);
  const end = r.ev.find((e) => e.type === 'end');
  check('?penalty=0: Gleichstand endet unentschieden wie bisher', end && end.winner === -1 && !end.pen && !g.rules.pen && !r.ev.some((e) => e.type.startsWith('penalty')) ? 1 : 0, 1, 1, '', 1, end ? `end ${JSON.stringify(end)}` : 'kein Ende');
  const gg = gleichstand('gold', { qs: 'golden=1' });
  let golden = false; for (let k = 0; k < 240 && !golden; k++) golden = gg.step([]).some((e) => e.type === 'golden');
  check('?golden=1 hat Vorrang (Golden Goal, kein Penalty-Schießen)', golden && gg.rules.golden && gg.rules.phase !== 'penalty' && !gg.rules.pen ? 1 : 0, 1, 1, '', 1, `Phase ${gg.rules.phase}`);
  // (zusammengeführt mit Teil K: K ändert das Bot-Spiel, der Basis-Vergleich gilt deshalb mit dessen Aus-Schalter vorwaerts=0)
  // (25.12.: je Rechner eigene Summe, siehe BASIS_SUMMEN in richtung_probe.mjs. b2 bei Stand acc9cec, vor dem Penalty-Schießen: Mac 1:1 398a…,
  // Server 1:2 9f55…; ecaf… stammt vom 09.12. Endet das Spiel unentschieden, folgt ohne ?penalty=0 das Penalty-Schießen: dann muss das Spiel
  // bis zum Abpfiff Zeile für Zeile gleich sein.)
  const soll = { a1: ['0:5 48af8ae235ddc63d'], b2: ['1:1 398abd1c21094e43', '1:2 9f55033c62db5672', '1:2 ecaf4268419fdf48'] }, ist = [];
  for (const seed of ['a1', 'b2']) {
    const lauf = (zusatz) => { const spur = [], r = pruefsumme(seed, 'dauer=1&vorwaerts=0&rabona=0&groundT=0.5&annahmeFest=0&empfLauf=0&sonntag=0&anstossKreis=0&anstossGut=0&mitnahmeEng=0&passVerfall=0&' + zusatz + W1112_AUS, false, { spur }); return { ...r, spur }; }; // (11.12.: plus Aus-Schalter der Wünsche vom 11.12.)
    const mit = lauf(''), aus = lauf('penalty=0&'), [t0, t1] = aus.stand.split(':');
    ist.push(`${seed} ${mit.stand} ${mit.summe}`, `${seed}+penalty=0 ${aus.stand} ${aus.summe}`);
    if (!soll[seed].includes(`${aus.stand} ${aus.summe}`)) ist.push('ABWEICHUNG');
    if (t0 !== t1 ? mit.summe !== aus.summe : !(mit.spur.length > aus.spur.length && aus.spur.every((z, i) => z === mit.spur[i]))) ist.push('ABWEICHUNG');
  }
  const ohne = ['a1', 'b2'].map((seed) => { const r = pruefsumme(seed, 'dauer=1'); return `${seed} ${r.stand} ${r.summe}`; }).join(' · ');
  check('Prüfsummen der Bot-Spiele unverändert (mit ?vorwaerts=0, ohne und mit ?penalty=0)', ist.filter((x) => x === 'ABWEICHUNG').length, 0, 0, '', 0, `${ist.join(' · ')} · ohne Schalter (mit Teil K): ${ohne}`);
}

// ---------- 8) Zusammenspiel mit Teil K (vorwaerts: in der gegnerischen Hälfte nur nach vorne) ----------
// Im Penalty-Schießen gilt die Regel nicht (vorwaerts.js vorAn): niemand ist anspielbar, der Kick-Knopf des Schützen schießt.
{
  // a) Szenen: menschlicher Schütze mit dem Kick-Knopf in der gegnerischen Hälfte, Blick und Stick seitlich oder zurück (Tor nicht im
  //    Schussfächer) – mit Teil K wären das Ersatz-Flanken bzw. Bande in den eigenen Lauf geworden; verlangt: nie ein Pass
  const LAGEN = [[3, 0, 90], [3, 0, 180], [5, 4, 90], [5, -4, -90], [7, 2, 180], [2, 5, 135], [9, -5, -90], [4, -2, 180], [6, 6, 100], [8, -1, -150]];
  const arten = { neu: {}, alt: {} }; let paesse = 0, gleich = 0;
  for (let k = 0; k < LAGEN.length; k++) {
    const [bx, bz, deg] = LAGEN[k], a = deg * Math.PI / 180, st = [Math.cos(a), Math.sin(a)];
    const art = {};
    for (const [name, qs] of [['neu', ''], ['alt', 'vorwaerts=0']]) {
      const { g, takt } = versuchAuf('kv' + k, 1, qs);
      const sp = g.players[1];
      sp.place(bx - 0.35 * st[0], bz - 0.35 * st[1], a);
      g.ball.place(bx, g.ball.r, bz); g.ball.v.set(0, 0, 0); g.ball.held = -1;
      g.lastTouch = 1; g.lastTouchT = g.t;
      let x = null;
      for (let n = 0; n < 150 && !x; n++) {
        takt({ ...idle, mx: st[0], mz: st[1], shotDown: n < 4 });
        for (const e of g.events) if (!x && e.player === 1 && (e.type === 'kick' || e.type === 'jongl')) x = e.type === 'jongl' ? 'fallrueck' : e.kind;
      }
      x = x || 'keine';
      art[name] = x; arten[name][x] = (arten[name][x] || 0) + 1;
      if (name === 'neu' && x !== 'shot' && x !== 'fallrueck') paesse++;
    }
    if (art.neu === art.alt) gleich++;
  }
  check('Teil K: Kick-Knopf des Schützen in der gegnerischen Hälfte (seitlich/zurück) → nur Schuss', paesse, 0, 0, '', 0, `${LAGEN.length} Lagen: ${JSON.stringify(arten.neu)}; mit ?vorwaerts=0 ${JSON.stringify(arten.alt)}, gleich in ${gleich}/${LAGEN.length}`);
  // b) Bot-Schütze: Penalty-Schießen direkt gestartet (Rules.startPenalty), mit und ohne vorwaerts → gleicher Ablauf (Versuche, Gründe, Zeit)
  let same = 0, pz = 0; const M = 24;
  for (let i = 1; i <= M; i++) {
    const fp = (qs) => {
      const g = gleichstand('kb' + i, { qs, seite: i % 2 ? -1 : 1, perTeam: i % 3 === 0 ? 4 : undefined });
      g.rules.startPenalty();
      const r = spiele(g); pz += r.paesse;
      return JSON.stringify(g.rules.pen.versuche.map((v) => [v.team, v.player, v.tor ? 1 : 0, v.grund])) + `|${g.t.toFixed(3)}|${g.ball.p.x.toFixed(4)},${g.ball.p.z.toFixed(4)}`;
    };
    if (fp('') === fp('vorwaerts=0')) same++;
  }
  check('Teil K verändert den Bot-Schützen nicht (Penalty-Schießen mit und ohne ?vorwaerts=0 gleich)', same, M, M, `/${M}`, M, `${M} Seeds (jeder 3. 4 gegen 4), Pässe ${pz}; Bot gegen Bot aus Abschnitt 2: Pässe ${bb.paesse}`);
}

// ---------- 7) Übungen (Training) ----------
for (const id of ['penalty', 'tw_penalty']) {
  const def = challengeDef(id);
  if (!def) { check(`Übung ${id} im Katalog`, 0, 1, 1, '', 1, 'fehlt'); continue; }
  const P = makeParams({});
  const idleRun = playChallenge(Game, P, id, { seed: 1, script: false, maxT: 300 });
  check(`${def.name}: untätig endet`, idleRun.done ? 1 : 0, 1, 1, '', 1, `${idleRun.res.score} ${def.unit}, ${idleRun.res.stars} ★ nach ${idleRun.g.t.toFixed(0)} s`);
  // Skript-Spieler (scripts.mjs): Schütze wie im Spiel, Tormann = Stellungsspiel der Stufe 3 mit den Händen des Auto-Torwarts. Ein
  // Anlauf ist kein Elfmeter – auch der Skript-Spieler vergibt mal; verlangt: 3 Sterne in mindestens 9 von 12 Seeds, nie unter 1 Stern
  const runs = Array.from({ length: 12 }, (_, k) => playChallenge(Game, P, id, { seed: k + 1 }));
  const drei = runs.filter((r) => r.res.stars === 3).length, min = Math.min(...runs.map((r) => r.res.stars));
  check(`${def.name}: Skript-Spieler holt 3 Sterne`, drei, min >= 1 ? 9 : 99, 12, '/12 Seeds', 12, `Seeds 1–12: ${runs.map((r) => r.res.score).join(' ')} ${def.unit} (Sterne ab ${def.stars.join('/')}), schlechtester ${min} ★, alle beendet: ${runs.every((r) => r.done)}`);
}

const ok = report('Penalty-Schießen (Wunsch 09.12.)', rows, 'penalty');
process.exit(ok ? 0 : 1);
