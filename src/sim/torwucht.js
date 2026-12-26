import { druckStaerke, plaetzeMerken, hz1Zeit, letzteSekunden } from './druckwelle.js';
// Harte Tore (Peter 23.12.: „Ab 100 KMH soll dabei ein Loch ins Netz reißen oder eine kleine Explosion im Tor hervorrufen“).
// Es zählt das Tempo an der Torlinie (goal.speed) – dieselbe Zahl wie im Banner „TOR! … km/h“. Ab torLochKmh reißt das Netz am Einschlag,
// ab torKnallKmh knallt es zusätzlich. Reine Optik: Ball und Spielzustand bleiben unberührt. Ohne DOM/Three – tests/node/torwucht.test.mjs
export function wuchtStufe(speed, P) {
  if (!P.torwucht) return 0;
  const kmh = Math.round((speed || 0) * 3.6);
  return kmh >= P.torKnallKmh ? 2 : kmh >= P.torLochKmh ? 1 : 0;
}
// Ball drückt gerade ein Tornetz ein (hinter der Torlinie)
export const imTornetz = (ball, cage) => !!(ball.net && ball.net.depth > 0.01 && Math.abs(ball.net.x) > cage.hx + 0.02);
export const wuchtAus = (ball, t, stufe, gross = stufe >= 2 ? 1 : 0, team = -1) => ({ t, stufe, gross, team, x: ball.net.x, y: ball.net.y, z: ball.net.z, n: [...ball.net.n] });
// Tor ohne Netzkontakt (Kullerball): nach OHNE_NETZ s knallt es am Ball, Richtung ins Feld
export const OHNE_NETZ = 0.45;
export const wuchtAmBall = (ball, t, stufe, gross, team = -1) => ({ t, stufe, gross, team, x: ball.p.x, y: ball.p.y, z: ball.p.z, n: [ball.p.x > 0 ? -1 : 1, 0, 0] });
// Live, jeden Schritt nach einem Tor: Einschlag oder null. w = {stufe, gross, team, netz, t (Zeit des Tors)}
export function einschlagJetzt(w, ball, t, cage, P) {
  if (P.knallSofort && w.gross) return { ...wuchtAmBall(ball, t, w.stufe, w.gross, w.team), sofort: true };
  if (imTornetz(ball, cage)) return wuchtAus(ball, t, w.stufe, w.gross, w.team);
  return !w.netz && w.gross && t - w.t >= OHNE_NETZ ? wuchtAmBall(ball, t, 0, w.gross, w.team) : null;
}
// Knall ohne Verzögerung: das Loch reißt erst, wenn der Ball das Netz erreicht
export const LOCH_BIS = 0.8;
export function lochNach(E, ball, t, cage) { if (E.sofort && E.stufe && !E.loch && t - E.t <= LOCH_BIS && imTornetz(ball, cage)) E.loch = wuchtAus(ball, t, E.stufe, E.gross, E.team); }
// Größe der Torexplosion: wächst mit der Spielzeit, hartes Tor etwas größer, am größten bei Führungswechsel und Goldenem Ball.
// 1 = die Explosion bis 0.23. Übungen und Penalty-Schießen (ohne goal.zeit): wie bisher erst ab torKnallKmh.
export function torGroesse(goal, P) {
  if (!P.torwucht || !goal || goal.szene) return 0;
  const st = wuchtStufe(goal.speed, P);
  if (!P.torGross || goal.zeit === undefined) return P.torGross && P.torTraining ? P.torTraining : st >= 2 ? 1 : 0; // Peter 26.12.: Training mit großer Explosion
  if (letzteSekunden(goal, P)) return P.torGrossBravo + (goal.fuehrung ? 0.4 : 0);
  const kmh = (goal.speed || 0) * 3.6, gold = goal.golden || (goal.gruende || []).includes('gold');
  const hart = 0.25 * Math.min(1, Math.max(0, (kmh - 60) / 60)), z = hz1Zeit(goal, P), h2 = P.torMehr && goal.zeit >= 0.5; // (torMehr: 1. Halbzeit wie die 2. aus 0.28)
  let g = (h2 ? P.torGrossH2Von + (P.torGrossH2Bis - P.torGrossH2Von) * (goal.zeit - 0.5) * 2
    : P.torGrossVon + (P.torGrossBis - P.torGrossVon) * z ** 1.35) + hart; // (steigt gegen Ende steiler)
  if (goal.fuehrung) g = Math.max(g, (h2 ? P.torGrossFuehrung2 : P.torGrossFuehrung) + 0.5 * z);
  if (gold) g = Math.max(g, (P.torMehr ? P.torGrossGold2 : P.torGrossGold) + 0.5 * z) + (goal.fuehrung ? 0.4 : 0);
  return g;
}
// Stufe (Loch) und Größe zusammen; sehr große Explosionen zerreißen das Netz immer
export function wuchtVon(goal, P) {
  const gross = torGroesse(goal, P), stufe = goal && !goal.szene ? wuchtStufe(goal.speed, P) : 0;
  return { gross, stufe: gross >= 2 ? Math.max(1, stufe) : stufe, druck: gross ? druckStaerke(goal, P) : 0 };
}

// Einschlag aus einer Aufzeichnung (Wiederholung, Highlights, Tor-Liste): erster Netzkontakt nach dem Tor, sonst am Ball
// Druckwelle an den Einschlag hängen: Stärke und Plätze der Spieler in diesem Moment (src/sim/druckwelle.js)
export function mitDruck(E, druck, players) { if (E) { E.druck = druck || 0; E.plaetze = E.druck > 0 ? plaetzeMerken(players) : null; } return E; }
export function wuchtAusRec(rec, goal, P, cage) {
  const { stufe, gross, druck } = wuchtVon(goal, P);
  if ((!stufe && !gross) || !rec) return null;
  if (P.knallSofort && gross) { // derselbe Schritt wie live (goal.t liegt einen Schritt davor)
    const f = {}, t0 = Math.min(rec.tLast, goal.t + 1 / 120), r = rec.frameAt(t0, f, P); if (!r) return null;
    const E = mitDruck({ ...wuchtAmBall(r.ball, t0, stufe, gross, goal.team), sofort: true }, druck, r.players);
    if (stufe) for (let t = t0; t <= Math.min(rec.tLast, t0 + LOCH_BIS) && !E.loch; t += 1 / 120) { const q = rec.frameAt(t, f, P); if (q) lochNach(E, q.ball, t, cage); }
    return E;
  }
  const f = {}, ende = goal.zeit === undefined ? 0.8 : OHNE_NETZ;
  for (let t = goal.t - 2 / 120; t <= Math.min(rec.tLast, goal.t + ende); t += 1 / 120) {
    const r = rec.frameAt(t, f, P);
    if (r && imTornetz(r.ball, cage)) return mitDruck(wuchtAus(r.ball, t, stufe, gross, goal.team), druck, r.players);
  }
  if (!gross || goal.zeit === undefined || rec.tLast < goal.t + ende) return null;
  const r = rec.frameAt(goal.t + ende, f, P);
  return r ? mitDruck(wuchtAmBall(r.ball, goal.t + ende, 0, gross, goal.team), druck, r.players) : null;
}
