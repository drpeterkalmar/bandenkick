// Technik-Wahl als Tabellen (Konstanten; Winkel- und Höhengrenzen als Regler über params.js). Reine Funktionen,
// geprüft in tests/node/technique.test.mjs. Überschneidende Fenster werden per Punktwert entschieden, nicht per
// if-Kette.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Anzeigenamen (HUD, Bericht) und Symbole für den Aufladering
export const TECH_NAMES = {
  innen: 'Innenseite', aussen: 'Außenrist', ferse: 'Hacke', chip: 'Chip', vollspann: 'Vollspann',
  innenrist: 'Innenrist', aussenrist: 'Außenrist', volley: 'Volley', dropkick: 'Dropkick', seitfall: 'Seitfallzieher',
  fallrueck: 'Fallrückzieher', kopf: 'Kopfball', flugkopf: 'Flugkopfball',
  salto: 'Salto-Hacke', megaferse: 'Megaferse', jongl: 'Jongliertrick', lupfer: 'Lupfer', kurve: 'Kurvenpass', kopfpass: 'Kopfballpass', volleypass: 'Volleypass',
  rabona: 'Rabona', // W2112
};
// n11 (Peter 04.11.: „das Beste und Spektakulärste“): Rang fürs Spektakel – unter Optionen mit fast gleicher Erfolgschance gewinnt
// der höhere Rang (Salto-Hacke > Fallrückzieher > Seitfall/Flugkopf > Volley/Hacke > Außenrist-Effet > Innenseite)
export const SPEKTAKEL = {
  salto: 7, fallrueck: 6, megaferse: 5, seitfall: 5, flugkopf: 5, volley: 4, dropkick: 4, ferse: 4, kopf: 3.5, volleypass: 4, kopfpass: 3.5,
  rabona: 4.5, aussenrist: 3, aussen: 3, kurve: 3, innenrist: 2.5, chip: 2, lupfer: 2, vollspann: 1.5, innen: 1,
};
export const spektakelRang = (tech) => SPEKTAKEL[tech] ?? 0;
export const MODE_SYMBOL = { vollspann: '⚡', innenrist: '↪', aussenrist: '↩', chip: '⌒', flach: '→' };

// ---------------- Pass: Technik nach Lage ----------------
// ang = Winkel zwischen Blickrichtung und Passrichtung (°), ballDist = Ball ↔ Körpermitte (m).
// Ziel grob vor dem Körper → Innenseite/Vorfuß; seitlich knapp → Außenrist; hinter dem Spieler und Ball nah am
// Standbein → Hacke (kürzer, max. ~8 m, ungenauer). Hinter dem Spieler, Ball weiter weg → Außenrist mit Drehung.
export function passTechnique(ang, ballDist, P) {
  if (ang <= P.passInnenDeg) return 'innen';
  if (ang <= P.passHackeDeg) return 'aussen';
  return ballDist <= P.hackeNear ? 'ferse' : 'aussen';
}
// Innen oder außen? (Peter 31.12.2026: „Innen Rist und Außen Rist sind manchmal vertauscht“) Der rechte Fuß spielt nach links mit der
// Innenseite und nach rechts mit dem Außenrist, der linke umgekehrt. rechts = Passrichtung quer zum Blick (sin, + = rechts),
// ballSide = Ball rechts (+) oder links (−) der Körpermitte (m). Liegt der Ball mittig, nimmt er den Fuß für die Innenseite.
export function passFuss(rechts, ballSide, strong = 1) {
  if (Math.abs(ballSide) > 0.06) return ballSide > 0 ? 1 : -1;
  return Math.abs(rechts) > 0.35 ? (rechts > 0 ? -1 : 1) : strong;
}
export const passSeite = (tech, rechts, foot) => (tech === 'aussen' && rechts * foot < 0 ? 'innen' : tech);
// Eigenschaften je Pass-Technik: Tempo-Grenze, Streuung (Faktor), Weite-Grenze
export const PASS_PROPS = {
  innen: { noise: 1.0, maxSpeed: 22, maxDist: 99 },
  aussen: { noise: 1.6, maxSpeed: 18, maxDist: 99 },
  ferse: { noise: 3.0, maxSpeed: 8.5, maxDist: 8 },
  chip: { noise: 1.8, maxSpeed: 22, maxDist: 99 },
  // n11 hohe Pässe: Lupfer mit der Innenseite (genauer als der alte Chip), Kurvenpass mit Effet
  lupfer: { noise: 1.2, maxSpeed: 26, maxDist: 99 },
  kurve: { noise: 1.4, maxSpeed: 26, maxDist: 99 },
};

// ---------------- Schuss: Vollspann oder angeschnitten (Innen-/Außenrist) ----------------
// mode 'std' → Vollspann (Fuß auf der Ballseite). mode 'var' → Kurve zum Tor hin: curveLeft = Ball soll nach links
// drehen (Drall um die Hochachse > 0). Rechter Innenrist und linker Außenrist drehen nach links, linker Innenrist
// und rechter Außenrist nach rechts. Das Bein wählt der Spieler: Innenrist bevorzugt, starkes Bein bevorzugt,
// Ball auf der Seite des Beins; steht das Innenrist-Bein unpassend (Ball auf der anderen Seite) → Außenrist.
// ballSide = seitliche Lage des Balls zur Körpermitte (m, + = rechts), strong = starkes Bein (+1 rechts, −1 links)
export function shotTechnique(mode, curveLeft, ballSide, strong = 1) {
  if (mode !== 'var') {
    const foot = ballSide > 0.06 ? 1 : ballSide < -0.06 ? -1 : strong;
    return { tech: 'vollspann', foot };
  }
  let best = null;
  for (const foot of [1, -1]) {
    const inside = curveLeft ? foot === 1 : foot === -1;
    const s = (inside ? 0.3 : 0) + (foot === strong ? 0.25 : 0) + clamp(ballSide * foot / 0.15, -1, 1) * 0.5;
    if (!best || s > best.s) best = { s, foot, tech: inside ? 'innenrist' : 'aussenrist' };
  }
  return { tech: best.tech, foot: best.foot };
}
// Drall-Vorzeichen: Kurve nach links = +, rechts = −
export const curveSign = (curveLeft) => (curveLeft ? 1 : -1);

// ---------------- Luftbälle ----------------
// Höhe h = Ballmitte am Treffpunkt (m). theta = Winkel zwischen „woher der Ball kommt“ und „wo das Tor ist“
// (°, vom Treffpunkt aus): 0 = Ball kommt aus Torrichtung, 90 = Flanke von der Seite, 180 = Ball kommt von vorn,
// Tor im Rücken. Je Technik: Höhenfenster [a, b, c, d] (b…c ideal, außerhalb a…d unmöglich), Winkel-Eignung
// (Stützstellen), Grundwert, Reichweite (Körper ↔ Ball, m), Zusatz-Reichweite (Sprung/Hechten/Fallen),
// ideales Zeitfenster Druck → Treffpunkt (s).
export const AIR_TECH = {
  volley: { h: [0.35, 0.5, 0.85, 1.05], ang: [[0, 1], [100, 1], [150, 0.15], [180, 0.1]], prior: 1.0, dist: 0.5, extra: 0.25, lead: [0.16, 0.5] },
  dropkick: { h: [0.12, 0.16, 0.42, 0.56], ang: [[0, 1], [100, 1], [150, 0.15], [180, 0.1]], prior: 1.05, dist: 0.45, extra: 0.2, lead: [0.14, 0.45], bounce: true },
  seitfall: { h: [0.8, 1.0, 1.35, 1.55], ang: [[0, 0.15], [40, 0.35], [60, 1], [130, 1], [160, 0.3], [180, 0.3]], prior: 0.92, dist: 0.55, extra: 0.35, lead: [0.22, 0.6] },
  // Nacht 2d: dist 0,5 statt 0,25 – der Treffpunkt liegt über dem Kopf am Fuß, nicht an der Hüfte
  fallrueck: { h: [1.05, 1.2, 1.75, 1.95], ang: [[0, 0.1], [110, 0.1], [140, 1], [180, 1]], prior: 0.9, dist: 0.5, extra: 0.15, lead: [0.28, 0.65] },
  kopf: { h: [1.45, 1.6, 2.35, 2.55], ang: [[0, 1], [110, 1], [150, 0.2], [180, 0.15]], prior: 1.0, dist: 0.22, extra: 0.15, lead: [0.18, 0.6] },
  flugkopf: { h: [0.5, 0.6, 0.9, 1.0], ang: [[0, 0.7], [30, 1], [125, 1], [150, 0.1], [180, 0.1]], prior: 0.72, dist: 0.95, extra: 1.0, lead: [0.24, 0.6] },
  // n11 Salto-Hacke (Skorpion-Kick): der Ball kommt aus Zielrichtung und ist schon über/hinter dem Körper – Vorwärtssalto, die
  // Fersen treffen ihn hinter dem Rücken und schlagen ihn nach vorn zurück. Selten (prior 0,8, nur wo Volley/Kopf nicht passen)
  salto: { h: [0.75, 0.95, 1.4, 1.6], ang: [[0, 1], [45, 1], [75, 0.3], [100, 0]], prior: 0.8, dist: 0.5, extra: 0.3, lead: [0.24, 0.6] },
};
// n15 E5 (Peter 14.11.: „zumindest 20 spektakuläre arten der ballkontakte aus akrobatik, tricking und kampfsport, um zu passen oder aufs tor zu
// schießen“, ?akro2=0 = aus): 22 neue Luft-/Halbvolley-Kontakte, je mit eigenem Höhen-/Winkel-Fenster, Körperteil (nie Hand/Arm), Ausrichtung
// (frame: vor = zum Ziel, seit = Ziel seitlich, rueck = Rücken zum Ziel), Sprung (m/s), Güte q, Kontakt-Toleranz, Tempo und Zeit am Boden.
// Gewählt wie alle Luftbälle (planAir): Erfolgschance zuerst, unter fast gleich guten die spektakulärste (rang).
export const AKRO2 = {
  // Tricking
  butterfly: { prior: 1.2, name: 'Butterfly Kick', teil: 'Spann', h: [0.7, 0.9, 1.3, 1.5], ang: [[0, 0.3], [40, 1], [140, 1], [170, 0.3]], frame: 'seit', jump: 2.4, q: 0.86, tol: 0.42, v0: 19, vmax: 24, noise: 3.6, ground: 0, rang: 6 },
  tornado: { prior: 1.08, name: 'Tornado Kick', teil: 'Spann', h: [0.9, 1.1, 1.6, 1.8], ang: [[0, 0.2], [60, 1], [160, 1], [180, 0.5]], frame: 'seit', jump: 2.6, q: 0.82, tol: 0.42, v0: 20, vmax: 25, noise: 4.0, ground: 0, rang: 6.5 },
  k540: { prior: 1.15, name: '540 Kick', teil: 'Spann', h: [1.2, 1.4, 1.9, 2.1], ang: [[0, 0.2], [90, 1], [180, 1]], frame: 'seit', jump: 3.0, q: 0.76, tol: 0.42, v0: 21, vmax: 26, noise: 4.6, ground: 0.3, rang: 7.5 },
  rad: { prior: 1.15, name: 'Rad-Kick', teil: 'Ferse', h: [0.9, 1.1, 1.5, 1.7], ang: [[0, 0.3], [40, 1], [130, 1], [160, 0.3]], frame: 'seit', jump: 1.6, q: 0.8, tol: 0.45, v0: 17, vmax: 22, noise: 4.2, ground: 0.4, rang: 6.5 },
  aerial: { prior: 1.08, name: 'Aerial-Kick', teil: 'Spann', h: [0.8, 1.0, 1.4, 1.6], ang: [[0, 1], [90, 1], [130, 0.3]], frame: 'vor', jump: 2.5, q: 0.82, tol: 0.42, v0: 19, vmax: 24, noise: 4.0, ground: 0, rang: 7 },
  flash: { prior: 1.08, name: 'Flash-Kick', teil: 'Spann', h: [1.3, 1.5, 2.0, 2.2], ang: [[0, 0.1], [110, 0.2], [140, 1], [180, 1]], frame: 'rueck', jump: 2.8, q: 0.74, tol: 0.42, v0: 19, vmax: 25, noise: 4.8, ground: 0.5, rang: 7.5 },
  korken: { prior: 1.08, name: 'Corkscrew', teil: 'Spann', h: [1.0, 1.2, 1.7, 1.9], ang: [[0, 0.2], [50, 1], [150, 1], [180, 0.4]], frame: 'seit', jump: 2.8, q: 0.78, tol: 0.42, v0: 20, vmax: 25, noise: 4.4, ground: 0.3, rang: 7 },
  webster: { prior: 1.15, name: 'Webster-Kick', teil: 'Spann', h: [0.9, 1.1, 1.5, 1.7], ang: [[0, 1], [100, 1], [140, 0.3]], frame: 'vor', jump: 2.4, q: 0.8, tol: 0.42, v0: 19, vmax: 24, noise: 4.2, ground: 0, rang: 6.5 },
  whirlwind: { prior: 1.2, name: 'Shaolin-Whirlwind', teil: 'Innenseite', h: [1.0, 1.2, 1.7, 1.9], ang: [[0, 0.3], [60, 1], [150, 1], [180, 0.4]], frame: 'seit', jump: 3.0, q: 0.76, tol: 0.42, v0: 18, vmax: 23, noise: 4.6, ground: 0, rang: 7 },
  // Kampfsport
  dollyo: { prior: 1.08, name: 'Dollyo Chagi', teil: 'Spann', h: [0.5, 0.7, 1.1, 1.3], ang: [[0, 0.5], [30, 1], [120, 1], [150, 0.3]], frame: 'seit', jump: 0, q: 0.92, tol: 0.42, v0: 21, vmax: 26, noise: 3.2, ground: 0, rang: 5 },
  neryo: { prior: 0.8, name: 'Neryo Chagi', teil: 'Ferse', h: [0.3, 0.4, 0.8, 1.0], ang: [[0, 1], [90, 1], [130, 0.3]], frame: 'vor', jump: 0.8, q: 0.85, tol: 0.4, v0: 16, vmax: 21, noise: 3.8, ground: 0, rang: 5.5 },
  twio: { prior: 1.15, name: 'Twio Dwit Chagi', teil: 'Ferse', h: [0.7, 0.9, 1.3, 1.5], ang: [[0, 0.1], [110, 0.3], [140, 1], [180, 1]], frame: 'rueck', jump: 2.2, q: 0.8, tol: 0.42, v0: 20, vmax: 25, noise: 4.2, ground: 0, rang: 6.5 },
  hook: { prior: 1.15, name: 'Spinning Hook Kick', teil: 'Ferse', h: [0.9, 1.1, 1.6, 1.8], ang: [[0, 0.2], [90, 1], [170, 1], [180, 0.6]], frame: 'seit', jump: 1.2, q: 0.8, tol: 0.42, v0: 19, vmax: 24, noise: 4.2, ground: 0, rang: 6.5 },
  yop: { prior: 1.15, name: 'Yop Chagi', teil: 'Ferse/Sohle', h: [0.8, 1.0, 1.4, 1.6], ang: [[0, 0.5], [30, 1], [110, 1], [140, 0.3]], frame: 'seit', jump: 2.6, q: 0.82, tol: 0.45, v0: 21, vmax: 26, noise: 3.8, ground: 0.3, rang: 6.5 },
  mawashi: { prior: 1.08, name: 'Mawashi Geri', teil: 'Spann', h: [0.6, 0.8, 1.2, 1.4], ang: [[0, 0.6], [20, 1], [110, 1], [140, 0.3]], frame: 'seit', jump: 0, q: 0.92, tol: 0.42, v0: 21, vmax: 26, noise: 3.2, ground: 0, rang: 5 },
  teep: { prior: 0.85, name: 'Muay-Thai-Teep', teil: 'Sohle', h: [0.25, 0.35, 0.7, 0.9], ang: [[0, 1], [60, 1], [100, 0.3]], frame: 'vor', jump: 0, q: 0.95, tol: 0.4, v0: 18, vmax: 23, noise: 3.0, ground: 0, rang: 4.5 },
  knie: { prior: 1.08, name: 'Flying Knee', teil: 'Knie', h: [0.7, 0.85, 1.2, 1.35], ang: [[0, 1], [70, 1], [110, 0.3]], frame: 'vor', dist: 0.3, jump: 2.0, q: 0.86, tol: 0.4, v0: 15, vmax: 20, noise: 3.6, ground: 0, rang: 5.5 },
  meialua: { prior: 0.78, name: 'Meia Lua de Compasso', teil: 'Ferse', h: [0.3, 0.45, 0.8, 1.0], ang: [[0, 0.1], [100, 0.4], [130, 1], [180, 1]], frame: 'rueck', jump: 0, q: 0.84, tol: 0.42, v0: 17, vmax: 22, noise: 4.0, ground: 0, rang: 6 },
  armada: { prior: 1.08, name: 'Armada', teil: 'Ferse', h: [0.6, 0.8, 1.2, 1.4], ang: [[0, 0.2], [100, 0.5], [130, 1], [170, 1]], frame: 'rueck', jump: 0.8, q: 0.82, tol: 0.42, v0: 18, vmax: 23, noise: 4.0, ground: 0, rang: 6 },
  queixada: { prior: 1.08, name: 'Queixada', teil: 'Außenrist', h: [0.5, 0.7, 1.1, 1.3], ang: [[0, 0.4], [40, 1], [120, 1], [150, 0.3]], frame: 'seit', jump: 0, q: 0.88, tol: 0.42, v0: 18, vmax: 23, noise: 3.6, ground: 0, rang: 5.5 },
  martelo: { prior: 1.08, name: 'Martelo', teil: 'Spann', h: [0.4, 0.6, 1.0, 1.2], ang: [[0, 0.8], [10, 1], [100, 1], [130, 0.3]], frame: 'seit', jump: 0, q: 0.92, tol: 0.42, v0: 20, vmax: 25, noise: 3.2, ground: 0, rang: 5 },
  schere: { prior: 1.08, name: 'Scherenschlag aus dem Handstand', teil: 'Spann', h: [0.9, 1.1, 1.5, 1.7], ang: [[0, 0.1], [100, 0.4], [130, 1], [180, 1]], frame: 'rueck', jump: 0, q: 0.74, tol: 0.45, v0: 17, vmax: 22, noise: 4.6, ground: 0.6, rang: 7.5 },
};
for (const [k, T] of Object.entries(AKRO2)) {
  AIR_TECH[k] = { h: T.h, ang: T.ang, prior: T.prior ?? 0.95, dist: T.dist ?? (T.frame === 'rueck' ? 0.5 : 0.55), extra: 0.25 + 0.05 * T.jump, lead: [0.2, 0.6], akro2: true };
  TECH_NAMES[k] = T.name; SPEKTAKEL[k] = T.rang;
}
export const AIR_KEYS = Object.keys(AIR_TECH);
// W1712 (?spezialMix=0 = aus): Spezialkicks, die aus der Spielkamera wie ein anderer aussehen (Messung W1712_SPEZIALKICKS_BERICHT.md), schießen
// nicht mehr aufs Tor – an ihre Stelle tritt der nächstbeste Luftball. Technik → der, mit dem sie zusammengelegt ist (Bericht/Tests)
export const SPEZIAL_ZUSAMMEN = {
  webster: 'salto', flash: 'fallrueck', aerial: 'rad', korken: 'butterfly', k540: 'tornado', whirlwind: 'tornado',
  dollyo: 'martelo', mawashi: 'martelo', hook: 'armada',
};
// Körperhaltung am Treffpunkt (Grafik: render/avatars.js techPose; Tests prüfen damit die Fallrichtung). pitch in rad:
// + = vorn über, − = rückwärts (Fallrückzieher: Kopf nach hinten, also zum Tor), roll: seitlich (× Seite des Schussbeins)
export const AIR_POSE = {
  // Nacht 2d: flach in der Luft (Kopf leicht unten, zum Tor), Hüfte hipBelow m unter dem Ball, das Schussbein schwingt über
  // den Kopf zum Ball (Nacht 2c: pitch −2,3 fast kopfüber, Ball an der Hüfte)
  fallrueck: { pitch: -1.75, roll: 0, hipBelow: 0.5 },
  seitfall: { pitch: -0.2, roll: 1.35, drop: 0.1 },
  flugkopf: { pitch: 1.4, roll: 0, drop: -0.35 },
  salto: { pitch: 2.6, roll: 0, drop: 0 },   // n11: kopfüber nach vorn (Vorwärtssalto), Fersen hinter dem Rücken am Ball
};
// n11: Sprung-Fenster – mit mehr Sprungkraft (ext = jumpMax − 0,6 m) reichen Kopfball (+ext) und Volley/Seitfall/Fallrückzieher
// (+ext/2) höher hinauf
export const AIR_EXT = { kopf: 1, volley: 0.5, seitfall: 0.5, fallrueck: 0.5 };

function interp(tab, x) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  }
  return tab[tab.length - 1][1];
}
// Höhen-Eignung: 1 im Idealband, an den Fenstergrenzen 0,3, außerhalb 0
export function heightFit(w, h) {
  const [a, b, c, d] = w;
  if (h < a || h > d) return 0;
  if (h >= b && h <= c) return 1;
  return h < b ? 0.3 + 0.7 * (h - a) / (b - a) : 0.3 + 0.7 * (d - h) / (d - c);
}
export const angleFit = (tech, theta) => interp(AIR_TECH[tech].ang, theta);
// Zeitfenster: 1 im idealen Vorlauf, außerhalb Gauß-Abfall (σ = 0,15 s)
export function timingFit(tech, lead) {
  const [lo, hi] = AIR_TECH[tech].lead;
  if (lead >= lo && lead <= hi) return 1;
  const d = lead < lo ? lo - lead : lead - hi;
  return Math.exp(-((d / 0.15) ** 2));
}
// Punktwerte aller Techniken für Höhe h, Winkel theta, Aufsetzer (bounced). Optional: scale = Höhen-Faktor
// (Regler ?luft=, verschiebt alle Fenster), P für Überschreibungen.
export function airScores(h, theta, bounced = false, scale = 1, ext = 0, salto = false, akro2 = false) {
  const out = {};
  for (const k of AIR_KEYS) {
    const T = AIR_TECH[k];
    if ((T.bounce && !bounced) || (k === 'salto' && !salto) || (T.akro2 && !akro2)) { out[k] = 0; continue; }
    const e = ext * (AIR_EXT[k] || 0);
    const w = e ? [T.h[0] * scale, T.h[1] * scale, T.h[2] * scale + e, T.h[3] * scale + e] : T.h.map((x) => x * scale);
    out[k] = heightFit(w, h) * angleFit(k, theta) * T.prior;
  }
  return out;
}
export function airTechnique(h, theta, bounced = false, scale = 1, ext = 0, salto = false, akro2 = false) {
  const s = airScores(h, theta, bounced, scale, ext, salto, akro2);
  let best = null, bs = 0;
  for (const k of AIR_KEYS) if (s[k] > bs) { bs = s[k]; best = k; }
  return best ? { tech: best, score: bs, scores: s } : null;
}
// Eigenschaften je Luft-Technik: Grundtempo (m/s), Anteil des ankommenden Tempos, Obergrenze, Streuung (°),
// Zeit am Boden danach (s), Sprung (Kopfball), Fallen (Seit-/Fallrückzieher), Hechten (Flugkopfball)
export const AIR_PROPS = {
  // Nacht 2d: Volley und Dropkick sind Vollspann-Schüsse aus der Luft → Tempo × P.wucht (wucht: true); neben dem 1,5-mal
  // härteren Vollspann am Boden (31–40 m/s) wirkten sie mit 23–28 m/s lahm. Seit-/Fallrückzieher und Kopfbälle bleiben.
  volley: { v0: 23, vin: 0.1, vmax: 28, noise: 2.8, ground: 0, name: 'Volley', wucht: true },
  dropkick: { v0: 22, vin: 0.1, vmax: 27, noise: 3.2, ground: 0, name: 'Dropkick', wucht: true },
  seitfall: { v0: 20, vin: 0.1, vmax: 25, noise: 4.0, ground: 0.8, name: 'Seitfallzieher' },
  fallrueck: { v0: 18, vin: 0.1, vmax: 23, noise: 4.8, ground: 0.8, name: 'Fallrückzieher' },
  kopf: { v0: 10, vin: 0.4, vmax: 17, noise: 2.8, ground: 0, name: 'Kopfball' },
  flugkopf: { v0: 11, vin: 0.35, vmax: 16, noise: 3.2, ground: 0.6, name: 'Flugkopfball' },
  salto: { v0: 15, vin: 0.2, vmax: 21, noise: 5.0, ground: 0.9, name: 'Salto-Hacke' },
};
// n15 E5: Eigenschaften der neuen Kontakte (Tempo, Streuung, Zeit am Boden)
for (const [k, T] of Object.entries(AKRO2)) AIR_PROPS[k] = { v0: T.v0, vin: 0.1, vmax: T.vmax, noise: T.noise, ground: T.ground, name: T.name };
