// Werte der eigenen Tiere im Spiel (Peter 27.12.2026: Karriere mit Kader; „Du stellst auf und merkst den Unterschied im Spiel“).
// werte[platz] = { tempo, schuss, pass, zwei, tor } 1…99, schon mit Frische verrechnet (karriere/kader.js imSpiel). 40 = Startniveau:
// dort spielt das selbst gesteuerte Tier genau wie ohne Karriere. Mitspieler bekommen aus denselben Werten ihre Bot-Stufe je Fähigkeit.
// Ohne opts.werte bleibt pl.wt null und bots.Lp/Kp leer: das Spiel rechnet bitgleich wie bisher.
import { feldLevel, keeperLevel, HUMAN_KEEPER } from './bots.js';

const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
export const stufeAus = (v) => klemme((v - 20) / 20, 0, 4);
const AUS = { tempo: ['speed'], pass: ['think', 'noise', 'err'], schuss: ['shotNoise', 'aimNoise', 'shotPow', 'skill', 'shootMax', 'airTry', 'minXg', 'nachdrall'], zwei: ['react', 'tackle', 'slide'], tor: ['keeperReact', 'catchSkill', 'fumble', 'keeperMove', 'dive'] };

export function feldWerte(w) { // Bot-Stufe je Fähigkeit
  const o = { ...feldLevel(stufeAus((w.tempo + w.schuss + w.pass + w.zwei) / 4)) };
  for (const n in AUS) { const l = feldLevel(stufeAus(w[n])); for (const k of AUS[n]) o[k] = l[k]; }
  return o;
}
// Faktoren: lauf und Zweikampf für alle eigenen Tiere, Schuss und Pass nur beim gesteuerten (Mitspieler haben dafür ihre Stufe)
export function faktoren(P, w) {
  const u = (v) => klemme((v - 40) / 60, -0.5, 1) * P.kaderWerte;
  return { lauf: 1 + P.kaderLauf * u(w.tempo), wucht: 1 + P.kaderSchuss * u(w.schuss), ziel: Math.max(0.2, 1 - 0.55 * u(w.schuss)), pass: Math.max(0.2, 1 - (u(w.pass) < 0 ? 4 : 0.9) * u(w.pass)), scharf: 1 + (u(w.pass) < 0 ? P.kaderTempo * u(w.pass) : 0), lese: u(w.pass), schwung: 1 + P.kaderSchwung * Math.max(0, u(w.pass)), fuss: 1 + P.kaderPass * u(w.pass),
    reich: 1 + 0.25 * u(w.zwei), schirm: Math.max(0.2, 1 + 0.9 * u(w.zwei)), tor: u(w.tor) };
}
export function menschTor(f) { // Auto-Torwart des Menschen mit dem Tormann-Wert des Tiers
  const H = HUMAN_KEEPER, u = f.tor;
  return { ...H, react: H.react * (1 - 0.5 * u), catchSkill: klemme(H.catchSkill + 0.2 * u, 0.3, 1), fumble: klemme(H.fumble * (1 - 0.9 * u), 0, 1), reach: 1 + 0.1 * u, diveReach: 1 + 0.1 * u };
}
export function werteSetzen(game, werte, team = 0) {
  const P = game.P, B = game.bots; if (!(P.kaderWerte > 0) || !B) return;
  B.Lp = []; B.Kp = [];
  game.players.filter((p) => p.team === team).forEach((pl, i) => {
    const w = werte[i]; if (!w) return;
    pl.wt = faktoren(P, w); pl.wt.hk = menschTor(pl.wt); B.Lp[pl.id] = feldWerte(w); B.Kp[pl.id] = keeperLevel(P, stufeAus(w.tor), 0, 4);
  });
}
