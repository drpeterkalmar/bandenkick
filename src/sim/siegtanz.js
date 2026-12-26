// Peter 26.12.2026: „Die Gewinner könnten noch ein paar Siegestänze machen“ – nach dem Abpfiff stehen die Gewinner in Formation vor der
// Kamera und tanzen, die Verlierer schauen dahinter bedröppelt zu. Alles hier ist reine Rechnung (kein game.rng, keine Zeitgeber):
//   tanzFolge(rnd)            Reihenfolge der Tänze eines Spiels
//   tanzPose(folge, t, i, n)  Haltung des i-ten von n Tänzern t s nach Beginn (Winkel in rad, Wege in m; render/avatars.js tanzen())
//   trauerPose(t, i)          Verlierer: Kopf hängt, langsames Kopfschütteln
//   aufstellung(...)          Plätze, tanzKamera(...) Kamera dazu
export const BPM = 118, SCHLAEGE = 8;                 // je Tanz 8 Schläge ≈ 4,1 s
export const TANZ_DAUER = SCHLAEGE * 60 / BPM;
const PI = Math.PI, S = Math.sin, ab = Math.abs;
const weich = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const NULL = () => ({ hop: 0, yaw: 0, pitch: 0, roll: 0, drop: 0, quer: 0, nick: 0, aL: [0, 0, 0, 0], aR: [0, 0, 0, 0], bL: [0, 0, 0], bR: [0, 0, 0] });
// Arm [vor/hoch, seitlich, Ellbogen nach vorn, Unterarm nach innen], Bein [vor, seitlich, Knie]; beide Seiten spiegelgleich
const arme = (p, vor, seit, ell = 0, inn = 0) => { p.aL = [vor, seit, ell, inn]; p.aR = [vor, seit, ell, inn]; };
const hocke = (p, a) => { p.bL[0] += a; p.bR[0] += a; p.bL[2] += 2 * a; p.bR[2] += 2 * a; p.drop -= 0.5 * (1 - Math.cos(a)); };
// b = Schlag seit Beginn dieses Tanzes (0…8), i = Tänzer, n = Anzahl
export const TAENZE = {
  hampelmann(p, b) { // Hüpfen, Arme und Beine auf und zu
    const u = 0.5 - 0.5 * Math.cos(b * PI); p.hop = 0.2 * ab(S(b * PI)); arme(p, 0, 0.25 + 2.35 * u); p.bL[1] = p.bR[1] = 0.5 * u;
  },
  disco(p, b) { // Arm schräg hoch, dann zur anderen Hüfte; nach vier Schlägen Seitenwechsel
    const w = weich((b - 3.7) / 0.6), d = 1 - 2 * w, u = 0.5 - 0.5 * Math.cos(b * PI), arm = [0.5 - 0.3 * u, 0.1 + 2.3 * u, 0, 0], huefte = [0, 0.95, 0.2, 1.7];
    p.aR = arm.map((x, j) => x + (huefte[j] - x) * w); p.aL = arm.map((x, j) => huefte[j] + (x - huefte[j]) * w); p.roll = d * 0.34 * (u - 0.5); p.quer = -d * 0.09 * (u - 0.5) * 2; p.yaw = -d * 0.35 * u; hocke(p, 0.22 * (1 - u));
  },
  kasatschok(p, b) { // tiefe Hocke, Beine abwechselnd nach vorn, Arme verschränkt
    const e = weich(b / 0.8) * weich((8 - b) / 0.8), k = ab(S(b * PI)), li = Math.floor(b) % 2 === 0;
    hocke(p, 1.25 * e); p.hop = 0.05 * k * e; arme(p, 1.2 * e, 0.15 * e, 0.2 * e, 1.4 * e); const B = li ? p.bL : p.bR; B[0] += 0.35 * k * e; B[2] -= 2.2 * k * e; p.pitch = -0.12 * e;
  },
  ententanz(p, b) { // Flügel schlagen, mit dem Po wackeln, einmal rundherum
    const f = 0.5 + 0.5 * S(b * 4 * PI); arme(p, 0, 0.75 + 0.75 * f, 0, 1.9); hocke(p, 0.65 + 0.2 * S(b * 2 * PI)); p.quer = 0.13 * S(b * 2 * PI); p.roll = 0.26 * S(b * 2 * PI); p.pitch = 0.2; p.yaw = 2 * PI * weich((b - 5) / 2.6);
  },
  welle(p, b, i, n) { // La Ola von links nach rechts durch die Reihe
    const u = ((b - i * 0.5) % 4 + 4) % 4, k = b < i * 0.5 ? 0 : weich(u / 0.7) * weich((2 - u) / 0.7); void n;
    hocke(p, 0.45 * weich(u / 0.35) * weich((0.8 - u) / 0.45) * (b < i * 0.5 ? 0 : 1)); p.hop = 0.42 * k * k; arme(p, 0.15, 0.3 + 2.4 * k, 0.1);
  },
  luftgitarre(p, b) { // Kopf nicken, rechte Hand schrammt, zurücklehnen
    const s = S(b * 4 * PI); p.aL = [0.75, 1.2, 0.35, 0]; p.aR = [0.3 + 0.35 * s, 0.4, 0.7, 0.7]; p.nick = 0.14 + 0.28 * S(b * 2 * PI); p.pitch = -0.24 + 0.1 * S(b * PI); p.bL[1] = p.bR[1] = 0.32; p.hop = 0.07 * ab(S(b * PI)); p.yaw = 0.3 * S(b * PI / 2);
  },
  salto(p, b, i, n) { // einer nach dem anderen Rückwärtssalto, die anderen klatschen über dem Kopf
    const T = SCHLAEGE / Math.max(1, n), u = (b - i * T) / Math.min(2, T), m = weich(u / 0.18) * weich((1 - u) / 0.18), k = 0.5 + 0.5 * Math.cos(b * 2 * PI), kl = [0.35, 2.2 + 0.5 * k, 0.15, 0];
    if (u <= 0 || u >= 1) { arme(p, ...kl); p.hop = 0.05 * ab(S(b * PI)); return; }
    const vor = weich(u / 0.2) * weich((0.36 - u) / 0.14), f = Math.max(0, Math.min(1, (u - 0.25) / 0.55)), land = weich((u - 0.78) / 0.06) * weich((1 - u) / 0.16);
    hocke(p, 0.7 * (vor + 0.8 * land)); const l = S(PI * f); p.hop = 1.15 * l; p.pitch = -2 * PI * weich(f); const s = [0.6 + 1.6 * l, 0.4, 0.2, 0].map((x, j) => kl[j] + (x - kl[j]) * m); arme(p, ...s); p.bL[0] += 1.2 * l; p.bR[0] += 1.2 * l; p.bL[2] += 1.7 * l; p.bR[2] += 1.7 * l;
  },
  pirouette(p, b, i) { // zwei schnelle Drehungen im Sprung, dazwischen Schritte zur Seite
    const v = b % 4, d = i % 2 ? -1 : 1, k = weich((v - 2) / 0.4) * weich((4 - v) / 0.4); p.quer = 0.16 * S(v * PI) * (v < 2 ? 1 : 0);
    p.yaw = d * 2 * PI * weich((v - 2.2) / 1.5); p.hop = 0.4 * S(PI * Math.max(0, Math.min(1, (v - 2.2) / 1.5))); arme(p, 0.2 + 0.4 * k, 0.6 + 1.9 * k, 0.2); p.bR[0] = 0.5 * k; p.bR[2] = 1.1 * k; if (v < 2) hocke(p, 0.25 * ab(S(v * PI)));
  },
};
export const NAMEN = Object.keys(TAENZE);
// alle Tänze gemischt; der Salto nie zuerst (als Höhepunkt vor den Highlights an zweiter Stelle)
export function tanzFolge(rnd = Math.random) {
  const f = NAMEN.filter((x) => x !== 'salto');
  for (let i = f.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [f[i], f[j]] = [f[j], f[i]]; }
  f.splice(1, 0, 'salto'); return f;
}
export const welcherTanz = (folge, t) => folge[Math.floor(Math.max(0, t) / TANZ_DAUER) % folge.length];
export function tanzPose(folge, t, i = 0, n = 1) {
  const p = NULL(), u = Math.max(0, t) % TANZ_DAUER, b = u * BPM / 60;
  TAENZE[welcherTanz(folge, t)](p, b, i, n);
  // zwischen zwei Tänzen kurz in die Grundhaltung (ganze Drehungen sind da fertig)
  const e = weich(b / 0.6) * weich((SCHLAEGE - b) / 0.6);
  p.yaw = Math.atan2(S(p.yaw), Math.cos(p.yaw)) * e; p.pitch = Math.atan2(S(p.pitch), Math.cos(p.pitch)) * e;
  for (const k of ['hop', 'roll', 'drop', 'quer', 'nick']) p[k] *= e;
  for (const k of ['aL', 'aR', 'bL', 'bR']) for (let j = 0; j < p[k].length; j++) p[k][j] *= e;
  return p;
}
export function trauerPose(t, i = 0) {
  const p = NULL(); p.nick = 0.5; p.pitch = 0.14; p.yaw = 0.16 * S(t * 1.7 + i * 2); arme(p, 0.12, 0.05, 0.1); return p;
}
// Plätze: dx/dz = Richtung zur Kamera (Achse), hoch = Hochformat (tiefer gestaffelt statt breit). → {tanz: [[x, z]…], trauer: [[x, z]…], ball}
export function aufstellung(n, m, dx, dz, hoch, cage) {
  const qx = -dz, qz = dx, pos = (vor, quer) => [Math.max(-cage.hx + 0.8, Math.min(cage.hx - 0.8, dx * vor + qx * quer)), Math.max(-cage.hz + 0.6, Math.min(cage.hz - 0.6, dz * vor + qz * quer))];
  const tanz = [], trauer = [];
  if (hoch && n === 4) for (let i = 0; i < 4; i++) tanz.push(pos(i % 2 ? -1.0 : 0.5, (i - 1.5) * 0.8 + 0.1)); // im Zickzack: keiner hinter dem anderen
  else if (hoch) for (let i = 0; i < n; i++) { const vorn = i < Math.ceil(n / 2), k = vorn ? Math.ceil(n / 2) : Math.floor(n / 2), j = vorn ? i : i - Math.ceil(n / 2); tanz.push(pos(vorn ? 0.5 : -1.0, (j - (k - 1) / 2) * (vorn ? 1.7 : 1.05))); }
  else for (let i = 0; i < n; i++) tanz.push(pos(i % 2 ? -0.35 : 0.15, (i - (n - 1) / 2) * 1.35));
  for (let i = 0; i < m; i++) trauer.push(hoch ? pos(-3.6, (i - (m - 1) / 2) * 1.9) : pos(-2.9, (i - (m - 2) / 2) * 2.2)); // in den Lücken der Tänzer
  return { tanz, trauer, ball: pos(hoch ? -2.4 : -1.6, hoch ? 1.5 : n * 0.675 + 0.9) };
}
// Kamera vor den Tänzern: Abstand so, dass die Reihe und der höchste Sprung ins Bild passen; schwenkt langsam hin und her
export function tanzKamera(t, n, dx, dz, hoch, fov, aspect, ruhig = false) {
  const tv = Math.tan(fov * PI / 360), breit = hoch ? (n === 4 ? 1.9 : 1.6) : (n - 1) * 0.675 + 0.95, D = Math.max(breit / (tv * aspect), 1.45 / tv) + 0.5, w = ruhig ? 0 : 0.2 * S(t * 0.55);
  const rx = dx * Math.cos(w) - dz * S(w), rz = dz * Math.cos(w) + dx * S(w);
  return { pos: [rx * D, 1.35 + (hoch ? 1.0 : 0), rz * D], look: [0, hoch ? 0.95 : 0.88, 0] };
}
