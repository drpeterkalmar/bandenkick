// Siegchance und Schnell-Ergebnis der Karriere (Peter 28.12.2026: „liga spiele simulieren mit gewinnwahrscheinlichkeit entweder quicksim
// oder langsamere sim mit Möglichkeit ins spiel ein und auszusteigen“). Reine Rechenlogik ohne DOM und ohne Spielphysik.
// Modell: Treffer beider Mannschaften fallen zufällig mit fester Rate (Poisson); im Goldenen Ball (letzte GOLD_ZEIT Sekunden) zählt jeder
// Treffer doppelt. Die Raten M sind an echte Computerspiele angepasst (tests/node/ligasim_probe.mjs, tests/node/ligasim_fit.py).
// SPIELZEIT = 2 Halbzeiten zu 1 min (Peter 31.12.2026, params.js dauer). VERL = Verlängerung in s, das erste Tor entscheidet (Peter 28.12.2026: „keine Remis“)
export const SPIELZEIT = 120, GOLD_ZEIT = 30, VERL = 30;
const RATEN_ZEIT = 180; // s, für die die Raten M gelten (gemessen bei 2 × 1,5 min, ligasim_probe.mjs); raten() rechnet sie auf SPIELZEIT um

// ln(Treffer je RATEN_ZEIT), Reihenfolge [eigene Treffer, Treffer des Gegners]: Tabelle über die eigene Stufe + Tabelle über die des Gegners
// + q·(eigene−2)·(Gegner−2) + Zuschläge. Automatisch eingetragen von tests/node/ligasim_fit.py --schreiben, nicht von Hand ändern
export const M = {
  raten: [{"eigen": [0.794, 1.15, 1.536, 1.658, 1.73], "gegner": [0.464, 0.357, -0.069, -0.331, -0.422], "q": 0.05}, {"eigen": [1.899, 1.746, 1.085, 0.732, 0.556], "gegner": [-0.275, -0.136, 0.054, 0.161, 0.197], "q": 0.015}],
  drei: [-0.308, -0.23],
  stil: {"konter": [0.071, 0.076], "tikitaka": [-0.095, -0.057], "gegenpressing": [0.075, -0.036], "riegel": [-0.126, -0.191], "bande": [0.039, -0.131]},
  eigenerStil: {"tikitaka": [-0.052, -0.068], "gegenpressing": [0.027, 0.144], "riegel": [-0.002, 0.061]},
  stadion: {"riff": [0.015, -0.148], "mars": [-0.112, -0.115], "eis": [0.051, -0.02], "wueste": [0.039, 0.11]},
};
export const HEIM = 0.1; // Heimvorteil in Stufen (eigene Mannschaft daheim +, auswärts −)
const klemme = (x, a, b) => Math.max(a, Math.min(b, x));

// Erwartete Treffer je Spiel [ich, gegner]; eigen/stufe = 0…4
const tafel = (l, x) => { const i = Math.min(3, Math.floor(x)); return l[i] + (l[i + 1] - l[i]) * (x - i); };
export function raten({ eigen, stufe, pro = 4, heim = null, stil, eigenerStil, stadion }) {
  const e = klemme(klemme(eigen, 0, 4) + (heim == null ? 0 : heim ? HEIM : -HEIM), 0, 4), g = klemme(stufe, 0, 4);
  return M.raten.map((m, t) => SPIELZEIT / RATEN_ZEIT * klemme(Math.exp(tafel(m.eigen, e) + tafel(m.gegner, g) + m.q * (e - 2) * (g - 2) + (pro === 3 ? M.drei[t] : 0)
    + (M.stil[stil]?.[t] ?? 0) + (M.eigenerStil[eigenerStil]?.[t] ?? 0) + (M.stadion[stadion]?.[t] ?? 0)), 0.15, 14));
}

// Verteilung der Punkte einer Mannschaft in der Restzeit: Treffer vor dem Goldenen Ball zählen 1, danach 2
const MAX = 40;
function punkte(rate, rest) {
  const gold = Math.min(rest, GOLD_ZEIT), l1 = rate * (rest - gold) / SPIELZEIT, l2 = rate * gold / SPIELZEIT, p = new Array(MAX + 1).fill(0);
  for (let i = 0, a = Math.exp(-l1); i <= MAX; a *= l1 / ++i) for (let j = 0, b = Math.exp(-l2); i + 2 * j <= MAX; b *= l2 / ++j) p[i + 2 * j] += a * b;
  return p;
}
// Penalty-Schießen: angeglichen an 1.080 gespielte Schießen (9 Paarungen, tests/node/verl_probe.mjs, 29.12.2026)
export const penaltyChance = (r) => klemme(1 / (1 + Math.exp(0.35 - 0.75 * Math.log(r[0] / r[1]))), 0.12, 0.85);

// Verlängerung über sek Sekunden → [ich treffe zuerst, der Gegner trifft zuerst, kein Tor]
export function verlaengerung(r, sek) { const l = r[0] + r[1], kein = Math.exp(-l * Math.max(0, sek) / SPIELZEIT); return [(1 - kein) * r[0] / l, (1 - kein) * r[1] / l, kein]; }

// Chance ab dem Spielstand → { sieg, remis, nieder } (Summe 1). rest = Sekunden bis zum Abpfiff, verl = Sekunden Verlängerung bei Gleichstand
// (läuft sie schon: rest 0 und verl = was davon übrig ist), penalty = Gleichstand wird danach ausgeschossen
export function chance({ raten: r, stand = [0, 0], rest = SPIELZEIT, penalty = false, verl = 0 }) {
  const a = punkte(r[0], Math.max(0, rest)), b = punkte(r[1], Math.max(0, rest)), d0 = stand[0] - stand[1]; let sieg = 0, remis = 0, nieder = 0;
  for (let i = 0; i <= MAX; i++) for (let j = 0; j <= MAX; j++) { const p = a[i] * b[j], d = d0 + i - j; if (d > 0) sieg += p; else if (d < 0) nieder += p; else remis += p; }
  if (verl > 0) { const [a1, b1, kein] = verlaengerung(r, verl); sieg += remis * a1; nieder += remis * b1; remis *= kein; }
  if (penalty) { const q = penaltyChance(r); sieg += remis * q; nieder += remis * (1 - q); remis = 0; }
  const s = sieg + remis + nieder; return { sieg: sieg / s, remis: remis / s, nieder: nieder / s };
}
// Ganze Prozent mit Summe 100 (größte Reste)
export function prozent(c) {
  const x = [c.sieg, c.remis, c.nieder].map((v) => v * 100), g = x.map(Math.floor); let n = 100 - g.reduce((a, b) => a + b, 0);
  for (const i of [0, 1, 2].sort((p, q) => (x[q] - g[q]) - (x[p] - g[p]))) if (n-- > 0) g[i]++;
  return { sieg: g[0], remis: g[1], nieder: g[2] };
}

// Spiel (oder den Rest davon) auswürfeln → { tore, folge: [{ t, team, pts, wer }], sieger, pen, nv } (nv = in der Verlängerung entschieden). r = Zufall 0…1, schuetze(team, r) → Name|null
export function auswuerfeln({ raten: rt, stand = [0, 0], rest = SPIELZEIT, penalty = false, verl = 0, schuetze = () => null }, r) {
  const tore = [...stand], folge = [];
  for (let team = 0; team < 2; team++) for (let t = SPIELZEIT - rest; ;) {
    t += -Math.log(1 - r()) * SPIELZEIT / rt[team]; if (!(t < SPIELZEIT)) break;
    folge.push({ t, team, pts: t >= SPIELZEIT - GOLD_ZEIT ? 2 : 1, wer: schuetze(team, r) });
  }
  folge.sort((a, b) => a.t - b.t); for (const f of folge) tore[f.team] += f.pts;
  let nv = false;
  if (verl > 0 && tore[0] === tore[1]) {
    const [a, b] = verlaengerung(rt, verl), w = r();
    if (w < a + b) { const team = w < a ? 0 : 1, l = (rt[0] + rt[1]) / SPIELZEIT; nv = true; tore[team]++;
      folge.push({ t: SPIELZEIT + VERL - verl - Math.log(1 - r() * (1 - Math.exp(-l * verl))) / l, team, pts: 1, wer: schuetze(team, r) }); }
  }
  const gleich = tore[0] === tore[1], pen = gleich && !!penalty;
  return { tore, folge, sieger: pen ? (r() < penaltyChance(rt) ? 0 : 1) : gleich ? -1 : tore[0] > tore[1] ? 0 : 1, pen, nv };
}
