// W2 (Seitenwechsel): Zwei Bot-Spiele im Gleichschritt – normal (game.seite = +1) und gedreht (Spiel startet mit getauschten
// Seiten, game.seite = −1, wie richtung_probe.mjs „dreh“). Je Takt wird der gedrehte Zustand um 180° zurückgedreht und mit dem
// normalen verglichen (Ball, Spieler, Eingaben, Zufallsfolge, Ereignisse, Rollen). Gemeldet wird der erste Takt, in dem sich etwas
// unterscheidet, und wie die Abweichung wächst: Rundungsrauschen (1e-16, wächst stetig) oder ein Sprung (andere Entscheidung, andere
// Zufallszahl). Mit der Aufrufstelle jedes Zufallszugs (Stapel) lässt sich die Ursache direkt im Quelltext finden.
// Aufruf: node tests/node/dreh_probe.mjs [seed] [qs] [bis_s]      (ein Spiel, ausführlich)
//         node tests/node/dreh_probe.mjs reihe 10 [qs]             (Seeds w2s1 … w2s10, je eine Zeile)
//         node tests/node/dreh_probe.mjs erste [seed] [qs]         (erster Takt mit irgendeiner Abweichung, auch 1 ulp, mit Ursache)
//         node tests/node/dreh_probe.mjs statistik 30 [qs]         (je 30 Spiele pro Ausrichtung: Tore je Mannschaft und Halbzeit)
//
// Befund (02.12.): Lage und Tempo bleiben bitgleich, bis eine Figur mit dem Ball zu tun hat: die Blickrichtung ist ein Winkel, und
// face + π ist in Gleitkomma nicht exakt – cos/sin des gedrehten Winkels weichen um 1–4 ulp ab (a1: Takt 172, Ball 1e-15 nach dem
// Dribbeln). Dieses Rauschen in Weltachsen wächst (Chaos) und kippt irgendwann eine Entscheidung, die genau auf einer Schwelle liegt
// (z. B. Lauftempo genau mitnahmeV = 1,5 m/s, Drehung um genau 180°). Das ist richtungsneutral; geprüft mit „statistik“.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';

export function paar(seed = 'a1', qs = 'dauer=1', opts = {}) {
  const mk = (dreh) => {
    const g = new Game(makeParams(qs), seed, { match: true, human: -1, ...opts });
    if (dreh) { g.seite = -1; g.rng = new (g.rng.constructor)(seed); g.rules.kickoff(g.rules.firstKickoff); g.events.length = 0; }
    return g;
  };
  return [mk(false), mk(true)];
}

const w = (a) => { let d = a % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

// größte Abweichung zwischen A und dem um 180° gedrehten B (Lage/Tempo/Drall/Eingabe, Blickrichtung getrennt), mit Ort
export function abstand(A, B) {
  let m = 0, wo = '', blick = 0, blickWo = '';
  const f = (n, a, b) => { const d = Math.abs(a - b); if (d > m || Number.isNaN(d)) { m = Number.isNaN(d) ? Infinity : d; wo = n; } };
  const a = A.ball, b = B.ball;
  f('ball.x', a.p.x, -b.p.x); f('ball.y', a.p.y, b.p.y); f('ball.z', a.p.z, -b.p.z);
  f('ball.vx', a.v.x, -b.v.x); f('ball.vy', a.v.y, b.v.y); f('ball.vz', a.v.z, -b.v.z);
  f('ball.wx', a.w.x, -b.w.x); f('ball.wy', a.w.y, b.w.y); f('ball.wz', a.w.z, -b.w.z);
  for (let i = 0; i < A.players.length; i++) {
    const p = A.players[i], q = B.players[i];
    f(`p${i}.x`, p.x, -q.x); f(`p${i}.z`, p.z, -q.z); f(`p${i}.vx`, p.vx, -q.vx); f(`p${i}.vz`, p.vz, -q.vz);
    const db = Math.abs(w(p.face - q.face - Math.PI));
    if (db > blick) { blick = db; blickWo = `p${i}.face`; }
    const ia = A._ins && A._ins[i], ib = B._ins && B._ins[i];
    if (ia && ib) { f(`p${i}.eingabe.mx`, ia.mx || 0, -(ib.mx || 0)); f(`p${i}.eingabe.mz`, ia.mz || 0, -(ib.mz || 0)); }
  }
  return { m, wo, blick, blickWo };
}

// diskrete Abweichung (andere Entscheidung): Zufallsfolge, Phase, letzte Hand, Ball in der Hand, Stand, Ereignisse, Rollen
export function diskret(A, B) {
  const ra = A.rng.state().join(','), rb = B.rng.state().join(',');
  if (ra !== rb) return 'Zufallsfolge (andere Zahl von Zügen)';
  if (A.rules.phase !== B.rules.phase) return `Phase ${A.rules.phase}/${B.rules.phase}`;
  if (A.rules.keeper.join() !== B.rules.keeper.join()) return `letzte Hand ${A.rules.keeper}/${B.rules.keeper}`;
  if (A.ball.held !== B.ball.held) return `Ball in der Hand ${A.ball.held}/${B.ball.held}`;
  if (A.score.join() !== B.score.join()) return `Stand ${A.score}/${B.score}`;
  const ea = A.events.map((e) => e.type + (e.player ?? '') + (e.tech ? ':' + e.tech : '')).join(' '), eb = B.events.map((e) => e.type + (e.player ?? '') + (e.tech ? ':' + e.tech : '')).join(' ');
  if (ea !== eb) return `Ereignisse [${ea}] / [${eb}]`;
  if (A.bots) for (let i = 0; i < A.players.length; i++) if (A.bots.brain[i].role !== B.bots.brain[i].role) return `Rolle p${i} ${A.bots.brain[i].role}/${B.bots.brain[i].role}`;
  return '';
}

// Zufallszüge je Takt mit Aufrufstelle mitschreiben (zeigt bei einer Abweichung der Zufallsfolge, wo gezogen wurde)
function spur(g) {
  const r = g.rng, nx = r.next.bind(r), log = [];
  r.next = () => {
    const st = new Error().stack.split('\n').slice(2, 6).map((s) => s.trim().replace(/^at /, '').replace(/\(?file:\/\/[^)]*\/src\//, '').replace(/\)$/, '')).join(' ← ');
    const v = nx(); log.push(`${v.toFixed(6)} ${st}`); return v;
  };
  return log;
}

// Ein Paar bis zum Abpfiff (oder bis zur ersten diskreten Abweichung). → { diskret: {tick, t, grund, zug} | null, maxLage, maxBlick,
// blickTakte (Takte mit Blick-Abweichung > 0,01 rad), ersterSprung (erster Takt mit Lage-Abweichung > 1e-9), stand, t }
export function vergleich(seed, qs = 'dauer=1', { bis = 400, laut = false, stapel = false } = {}) {
  const [A, B] = paar(seed, qs);
  const la = stapel ? spur(A) : [], lb = stapel ? spur(B) : [];
  const stufen = [1e-15, 1e-12, 1e-9, 1e-6, 1e-3, 1e-1];
  let st = 0, maxLage = 0, maxBlick = 0, blickTakte = 0, ersterSprung = null, dis = null;
  while (A.rules.phase !== 'end' && A.t < bis) {
    la.length = 0; lb.length = 0;
    A.step([]); B.step([]);
    const d = abstand(A, B);
    maxLage = Math.max(maxLage, d.m); maxBlick = Math.max(maxBlick, d.blick);
    if (d.blick > 0.01) blickTakte++;
    if (!ersterSprung && d.m > 1e-9) ersterSprung = { tick: A.tick, t: +A.t.toFixed(3), wo: d.wo, m: d.m };
    while (laut && st < stufen.length && d.m > stufen[st]) {
      console.log(`Takt ${A.tick} (t = ${A.t.toFixed(3)} s): Abweichung > ${stufen[st].toExponential(0)}: ${d.m.toExponential(3)} bei ${d.wo}; Phase ${A.rules.phase}`);
      if (stufen[st] === 1e-9 && A.bots) console.log('  Rollen', A.players.map((p, i) => `p${i}:${A.bots.brain[i].role}/${B.bots.brain[i].role}`).join(' '), '| Ball', A.ball.p.x.toFixed(2), A.ball.p.z.toFixed(2), '| letzte Hand', A.rules.keeper.join(','));
      st++;
    }
    const k = diskret(A, B);
    if (k) {
      let zug = '';
      const n = Math.max(la.length, lb.length);
      for (let i = 0; i < n; i++) if (la[i] !== lb[i]) { zug = `Zufallszug ${i} normal: ${la[i] || '–'} | gedreht: ${lb[i] || '–'}`; break; }
      dis = { tick: A.tick, t: +A.t.toFixed(3), grund: k, zug, lage: d.m, wo: d.wo };
      break;
    }
  }
  return { diskret: dis, maxLage, maxBlick, blickTakte, ersterSprung, stand: [A.score.join(':'), B.score.join(':')], t: +A.t.toFixed(2) };
}

// Erster Takt mit irgendeiner Abweichung (exakter Vergleich, Blickrichtung über cos/sin) → { tick, t, was: [...], ursache }
export function ersteAbweichung(seed, qs = 'dauer=1', bis = 400) {
  const [A, B] = paar(seed, qs);
  while (A.rules.phase !== 'end' && A.t < bis) {
    // Blickrichtungen vor dem Takt: gedreht exakt gleich (cos/sin bitgleich mit Vorzeichen)?
    const blick = A.players.map((p, i) => { const q = B.players[i]; return Math.max(Math.abs(Math.cos(p.face) + Math.cos(q.face)), Math.abs(Math.sin(p.face) + Math.sin(q.face))); });
    A.step([]); B.step([]);
    const was = [];
    const f = (n, a, b) => { if (a !== b) was.push(`${n} ${(a - b).toExponential(1)}`); };
    const a = A.ball, b = B.ball;
    f('ball.x', a.p.x, -b.p.x); f('ball.y', a.p.y, b.p.y); f('ball.z', a.p.z, -b.p.z);
    f('ball.vx', a.v.x, -b.v.x); f('ball.vy', a.v.y, b.v.y); f('ball.vz', a.v.z, -b.v.z);
    f('ball.wx', a.w.x, -b.w.x); f('ball.wy', a.w.y, b.w.y); f('ball.wz', a.w.z, -b.w.z);
    A.players.forEach((p, i) => { const q = B.players[i]; f(`p${i}.x`, p.x, -q.x); f(`p${i}.z`, p.z, -q.z); f(`p${i}.vx`, p.vx, -q.vx); f(`p${i}.vz`, p.vz, -q.vz); });
    if (was.length) {
      const b0 = A.ball.p, nah = A.players.map((p, i) => ({ i, d: Math.hypot(p.x - b0.x, p.z - b0.z), u: blick[i] })).sort((x, y) => x.d - y.d)[0];
      return { tick: A.tick, t: +A.t.toFixed(3), was, ursache: `nächster Spieler am Ball p${nah.i} (${nah.d.toFixed(2)} m): cos/sin seiner Blickrichtung gedreht um ${nah.u.toExponential(1)} verschieden` };
    }
  }
  return null;
}

// je n Spiele pro Ausrichtung (normal / gedreht), ganze Spiele: Tore je Mannschaft und Halbzeit, Anzahl gleicher Spielverläufe
export function statistik(n = 30, qs = 'dauer=1.5', seedBasis = 'w2t') {
  const T = { normal: [[0, 0], [0, 0]], gedreht: [[0, 0], [0, 0]] };
  let gleich = 0, haenger = 0;
  const zeilen = [];
  for (let i = 1; i <= n; i++) {
    const [A, B] = paar(seedBasis + i, qs);
    const tore = [[], []];
    for (const [k, g] of [[0, A], [1, B]]) {
      while (g.rules.phase !== 'end' && g.t < g.rules.halfLen * 2 + 300) {
        for (const e of g.step([])) if (e.type === 'goal') { T[k ? 'gedreht' : 'normal'][e.team][g.rules.half - 1] += e.pts || 1; tore[k].push(`${e.team}@${Math.round(g.rules.clock)}`); }
      }
      if (g.rules.phase !== 'end') haenger++;
    }
    const gl = tore[0].join() === tore[1].join(); if (gl) gleich++;
    zeilen.push(`${seedBasis}${i}: ${A.score.join(':')} / ${B.score.join(':')}${gl ? ' (gleicher Verlauf)' : ''}`);
  }
  return { T, gleich, haenger, zeilen, n };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2);
  if (a[0] === 'erste') {
    const r = ersteAbweichung(a[1] || 'a1', a[2] || 'dauer=1');
    console.log(r ? `Takt ${r.tick} (t ${r.t} s): ${r.was.join(', ')}\n  ${r.ursache}` : 'keine Abweichung');
  } else if (a[0] === 'statistik') {
    const r = statistik(+(a[1] || 30), a[2] || 'dauer=1.5');
    for (const z of r.zeilen) console.log(z);
    const zeile = (k) => { const t = r.T[k]; return `Orange ${t[0][0]} + ${t[0][1]}, Blau ${t[1][0]} + ${t[1][1]} (1. + 2. Halbzeit)`; };
    console.log(`\n${r.n} Spiele je Ausrichtung (${a[2] || 'dauer=1.5'}), gleicher Spielverlauf in ${r.gleich}, nicht beendet ${r.haenger}`);
    console.log(`normal  (Orange 1. Hz nach +x): ${zeile('normal')}`);
    console.log(`gedreht (Orange 1. Hz nach −x): ${zeile('gedreht')}`);
    // Tore nach Angriffsrichtung: normal 1. Hz + gedreht 2. Hz = Orange greift +x an
    const N = r.T.normal, G = r.T.gedreht, plus = N[0][0] + G[0][1] + N[1][1] + G[1][0], minus = N[0][1] + G[0][0] + N[1][0] + G[1][1];
    console.log(`Tore auf das Tor bei +x ${plus}, bei −x ${minus} (|a − b|/√(a + b) = ${(Math.abs(plus - minus) / Math.sqrt(Math.max(1, plus + minus))).toFixed(2)} σ)`);
  } else if (a[0] === 'reihe') {
    const n = +(a[1] || 10), qs = a[2] || 'dauer=1';
    for (let i = 1; i <= n; i++) {
      const r = vergleich('w2s' + i, qs);
      const d = r.diskret;
      console.log(`w2s${i}: ${d ? `DISKRET Takt ${d.tick} (t ${d.t} s) ${d.grund}; Lage bis dahin ${d.lage.toExponential(2)} (${d.wo})` : 'keine diskrete Abweichung'} | max Lage ${r.maxLage.toExponential(2)} | max Blick ${r.maxBlick.toFixed(3)} rad (${r.blickTakte} Takte > 0,01) | erster Sprung ${r.ersterSprung ? `${r.ersterSprung.t} s ${r.ersterSprung.wo}` : '–'} | Stand ${r.stand.join(' / ')} | t ${r.t}`);
    }
  } else {
    const [seed = 'a1', qs = 'dauer=1', bis = '400'] = a;
    const r = vergleich(seed, qs, { bis: +bis, laut: true, stapel: true });
    const d = r.diskret;
    if (d) console.log(`Takt ${d.tick} (t = ${d.t} s): erste diskrete Abweichung: ${d.grund}; stetige Abweichung bis dahin ${d.lage.toExponential(3)} (${d.wo})\n  ${d.zug || 'Zufallszüge dieses Takts gleich'}`);
    else console.log('keine diskrete Abweichung bis zum Ende');
    console.log(`max Lage-Abweichung ${r.maxLage.toExponential(3)}, max Blick-Abweichung ${r.maxBlick.toFixed(3)} rad in ${r.blickTakte} Takten; Stand ${r.stand.join(' / ')}; t ${r.t}`);
  }
}
