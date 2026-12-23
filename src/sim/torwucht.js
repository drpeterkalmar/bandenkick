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
export const wuchtAus = (ball, t, stufe) => ({ t, stufe, x: ball.net.x, y: ball.net.y, z: ball.net.z, n: [...ball.net.n] });
// Einschlag aus einer Aufzeichnung (Wiederholung, Highlights, Tor-Liste): erster Netzkontakt nach dem Tor, sonst null
export function wuchtAusRec(rec, goal, P, cage) {
  const stufe = goal && !goal.szene ? wuchtStufe(goal.speed, P) : 0;
  if (!stufe || !rec) return null;
  const f = {};
  for (let t = goal.t - 0.02; t <= Math.min(rec.tLast, goal.t + 0.8); t += 1 / 120) {
    const r = rec.frameAt(t, f, P);
    if (r && imTornetz(r.ball, cage)) return wuchtAus(r.ball, t, stufe);
  }
  return null;
}
