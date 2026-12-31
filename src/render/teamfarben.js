// Wunsch 09.12.2026 (Peter: „Und mehr Teamfarben wählbar oder zufall.“): die Mannschaftsfarben an EINER Stelle.
// Alles andere liest von hier: Leibchen und Rückennummer-Kontrast (avatars.js), Kapsel-Figuren (main.js), Namen in allen Texten
// (TEAM_NAMES: Spielstand, Banner, Penalty-Schießen, Tor-Liste, Fan-Edit), CSS-Farben (Variablen --t0-… / --t1-… am <html>:
// Spielstand, Regel-Zeile, Tor-Banner, Tor-Liste, Knopf „Neues Spiel“), Konfetti (deko.js), Wimpel, Torwelle und Siegesfeuerwerk
// (schoen.js), Penalty-Anzeige. Reine Darstellung: die Simulation kennt nur Mannschaft 0 (Mensch) und 1; der Zufall der Farben kommt
// aus einem eigenen Strom (farbRng), nie aus game.rng. Ohne Wahl und ohne Schalter: Orange gegen Blau mit den Werten von vorher.
// Wahl: Startbild und Pause-Menü (src/ui/farbwahl.js), gemerkt in localStorage bk_farben, URL ?farben=rot,blau | ?farben=zufall
// (eine Seite allein: ?farben=rot = Rot gegen Zufall), ?farbwahl=0 = keine Wahl im Menü, Orange gegen Blau wie bis 0.16.x.
// Auswahl nach Lesbarkeit (Prüf-Funktionen unten, Tabellentest tests/node/teamfarben.test.mjs): Grün fällt weg – auf dem grünen
// Kunstrasen zu schwach (CIEDE2000 19 gegen helle Rasenfaser, Grenze 30); Gelb ist ein Goldgelb, damit es sich von den
// hellgrün-gelben Tormann-Handschuhen abhebt.

// leib = Leibchen (3D), hell = zweite Konfetti-Farbe (3D), fahne = Fähnchen/Wort am Startbild, Penalty-Punkte, Torwelle,
// text = Name/Zahl im Spielstand und in der Tor-Liste (auf dunklem Grund), nameText = Schützenname in der Tor-Liste (heller),
// glow = Leuchten des Tor-Banners, kontur = Schrift-Schatten für dunkle Farben (sonst auf dunklem Grund unsichtbar).
// Abgeleitet (unten): nummer = Helligkeit der Rückennummer (weiß, auf hellen Leibchen dunkel), auf = Schrift auf der Fähnchen-Farbe.
export const FARBEN = [
  { id: 'orange', name: 'Orange', leib: 0xff6a13, hell: 0xff9a3c, fahne: '#ff8a3d', text: '#ff8a3d', nameText: '#ffb27d', glow: 'rgba(255, 128, 40, .95)' },
  { id: 'blau', name: 'Blau', leib: 0x1f6fff, hell: 0x5d9bff, fahne: '#5d9bff', text: '#6aa3ff', nameText: '#a9c8ff', glow: 'rgba(70, 140, 255, .95)' },
  { id: 'rot', name: 'Rot', leib: 0xe3121d, hell: 0xff5a5a, fahne: '#ff4d4f', text: '#ff5c5c', nameText: '#ffa3a3', glow: 'rgba(255, 50, 50, .95)' },
  { id: 'gelb', name: 'Gelb', leib: 0xffc000, hell: 0xffe066, fahne: '#ffc81a', text: '#ffd23a', nameText: '#ffe79a', glow: 'rgba(255, 200, 20, .95)' },
  { id: 'violett', name: 'Violett', leib: 0x8a2be2, hell: 0xb98cff, fahne: '#a66dff', text: '#b98cff', nameText: '#d8c2ff', glow: 'rgba(160, 90, 255, .95)' },
  { id: 'pink', name: 'Pink', leib: 0xff3da5, hell: 0xff8cc8, fahne: '#ff5cb4', text: '#ff6fbd', nameText: '#ffb3dc', glow: 'rgba(255, 70, 170, .95)' },
  { id: 'weiss', name: 'Weiß', leib: 0xf2f2ee, hell: 0xffffff, fahne: '#f4f4f0', text: '#ffffff', nameText: '#ffffff', glow: 'rgba(255, 255, 255, .9)' },
  // (Schwarz leicht warm: das blaue Himmelslicht der Optik 3 färbte ein neutrales Schwarz im Foto marineblau)
  { id: 'schwarz', name: 'Schwarz', leib: 0x221e1c, hell: 0x5a5550, fahne: '#221e1c', text: '#191715', nameText: '#191715', glow: 'rgba(24, 22, 20, .95)',
    kontur: '0 0 3px rgba(255, 255, 255, .95), 0 0 1px #fff' },
];
export const STANDARD = ['orange', 'blau'];
export const ZUFALL = 'zufall';
// Bezugsfarben der Prüfung: Kunstrasen (wie deko.js TURF: Faser dunkel/hell), Tormann-Handschuhe (avatars.js), Rumpf-Fell der acht
// Kuscheltiere (tools/kuscheltiere_formen.mjs; nur gemessen, nicht gesperrt – schon Orange steht so nah am Fuchs)
export const RASEN = [0x2f6a22, 0x5f9a3a];
export const TORMANN = 0xe8ff6a;
export const FELL = { Teddy: 0xa86f3d, Fuchs: 0xd9692a, Katze: 0xe0954f, Hase: 0xc9c3bb, 'Panda (weiß)': 0xf2f0ea, 'Panda (schwarz)': 0x2b2b30,
  Elefant: 0x8c9cb3, 'Löwe': 0xdda04a, 'Pinguin (schwarz)': 0x202228, 'Pinguin (weiß)': 0xf5f3ee };
// Grenzen (CIEDE2000): Paar normal ≥ paar und bei Rot-Grün-Schwäche (Protanopie, Deuteranopie) ≥ paarRG; jede Farbe gegen den Rasen
// ≥ rasen und gegen die Tormann-Handschuhe ≥ tormann. Orange/Blau: 54 / 61, gegen Rasen 54, gegen Handschuhe 52.
export const GRENZEN = { paar: 32, paarRG: 18, rasen: 30, tormann: 22, fell: 12 };

// ---------------- Farbmathematik (sRGB → CIELAB, CIEDE2000, Rot-Grün-Schwäche) ----------------
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgbLin = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255].map(lin);
function labAusLin([r, g, b]) {
  const X = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047, Y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b, Z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
export const lab = (hex) => labAusLin(rgbLin(hex));
// Farbsehschwäche (Machado, Oliveira, Fernandes 2009, volle Ausprägung) im linearen RGB
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
export function labSicht(hex, art = 'normal') {
  const c = rgbLin(hex), M = CVD[art];
  if (!M) return labAusLin(c);
  const k = (v) => Math.min(1, Math.max(0, v));
  return labAusLin(M.map((z) => k(z[0] * c[0] + z[1] * c[1] + z[2] * c[2])));
}
// CIEDE2000 (Sharma, Wu, Dalal 2005)
export function dE00([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, p7 = (x) => x ** 7, K = 25 ** 7;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = 0.5 * (1 - Math.sqrt(p7(Cm) / (p7(Cm) + K)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2, C1 = Math.hypot(a1p, b1), C2 = Math.hypot(a2p, b2);
  const hw = (b, a) => { if (b === 0 && a === 0) return 0; const x = Math.atan2(b, a) / rad; return x < 0 ? x + 360 : x; };
  const h1 = hw(b1, a1p), h2 = hw(b2, a2p);
  let dh = 0;
  if (C1 * C2 !== 0) { dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh * rad / 2);
  const Lm = (L1 + L2) / 2, Cpm = (C1 + C2) / 2;
  let hm = h1 + h2;
  if (C1 * C2 !== 0) hm = Math.abs(h1 - h2) > 180 ? (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2 : (h1 + h2) / 2;
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const dTh = 30 * Math.exp(-(((hm - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(p7(Cpm) / (p7(Cpm) + K));
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cpm, SH = 1 + 0.015 * Cpm * T, RT = -Math.sin(2 * dTh * rad) * Rc;
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
// Abstand zweier Farben (Hex-Zahlen): normal, bei Rot-Grün-Schwäche (das schlechtere von protan/deutan), Helligkeit |ΔL*|
export function abstand(x, y) {
  const normal = dE00(labSicht(x), labSicht(y));
  const rg = Math.min(dE00(labSicht(x, 'protan'), labSicht(y, 'protan')), dE00(labSicht(x, 'deutan'), labSicht(y, 'deutan')));
  return { normal, rg, hell: Math.abs(lab(x)[0] - lab(y)[0]) };
}

// abgeleitete Werte: Rückennummer und Schrift auf der Farbe nach der Helligkeit des Leibchens (L* > 70 bzw. > 60 = helle Farbe)
for (const f of FARBEN) {
  const L = lab(f.leib)[0];
  f.nummer = L > 70 ? 0.03 : 0.92;          // (linearer Grauwert im Leibchen-Shader; 0,92 = Weiß wie bisher)
  f.auf = lab(parseInt(f.fahne.slice(1), 16))[0] > 60 ? '#111' : '#fff'; // Schrift auf der Fähnchen-Farbe (Knopf „Neues Spiel“)
}
export const farbe = (id) => FARBEN.find((f) => f.id === id) || null;

// ---------------- Prüfung ----------------
// eine Farbe: hebt sich vom Rasen und von den Tormann-Handschuhen ab (normales Sehen); fell = Tiere mit schwachem Abstand (nur Info)
export function farbePruefen(id) {
  const f = farbe(id);
  if (!f) return { ok: false, gruende: ['unbekannt'], werte: {} };
  const rasen = Math.min(...RASEN.map((r) => abstand(f.leib, r).normal)), tormann = abstand(f.leib, TORMANN).normal;
  const fell = Object.entries(FELL).filter(([, h]) => abstand(f.leib, h).normal < GRENZEN.fell).map(([n]) => n);
  const gruende = [];
  if (rasen < GRENZEN.rasen) gruende.push('Rasen');
  if (tormann < GRENZEN.tormann) gruende.push('Tormann');
  return { ok: !gruende.length, gruende, werte: { rasen, tormann, fell } };
}
// zwei Farben: Farbabstand bei normalem Sehen und bei Rot-Grün-Schwäche, Helligkeitsabstand (gemeldet)
export function paarPruefen(a, b) {
  const fa = farbe(a), fb = farbe(b);
  if (!fa || !fb) return { ok: false, gruende: ['unbekannt'], werte: {} };
  if (a === b) return { ok: false, gruende: ['gleich'], werte: { normal: 0, rg: 0, hell: 0 } };
  const w = abstand(fa.leib, fb.leib), gruende = [];
  if (w.normal < GRENZEN.paar) gruende.push('Farbabstand');
  if (w.rg < GRENZEN.paarRG) gruende.push('Rot-Grün-Schwäche');
  return { ok: !gruende.length, gruende, werte: w };
}
const _paarOk = new Map();
export const paarOk = (a, b) => { const k = a + '|' + b; if (!_paarOk.has(k)) _paarOk.set(k, paarPruefen(a, b).ok && farbePruefen(a).ok && farbePruefen(b).ok); return _paarOk.get(k); };
// alle zulässigen Paare [Mensch, Gegner] in fester Reihenfolge (Grundlage des Zufalls)
export function zulaessigePaare() {
  const out = [];
  for (const a of FARBEN) for (const b of FARBEN) if (paarOk(a.id, b.id)) out.push([a.id, b.id]);
  return out;
}
// Gegner-Vorschlag, wenn die gewählte eigene Farbe den bisherigen Gegner ausschließt: erst Blau, dann Orange, dann die Liste
export function passenderGegner(mein, wunsch = null) {
  if (wunsch && paarOk(mein, wunsch)) return wunsch;
  for (const id of ['blau', 'orange', ...FARBEN.map((f) => f.id)]) if (paarOk(mein, id)) return id;
  return null;
}

// ---------------- Wahl (Menü, Speicher, URL) und Zufall ----------------
// wahl = {mein, gegner}: je Farb-Kennung oder 'zufall'
const NAMEN = { gruen: 'gruen', lila: 'violett', purpur: 'violett', rosa: 'pink', weis: 'weiss', random: ZUFALL, zufaellig: ZUFALL };
export function kennung(text) {
  const t = String(text ?? '').trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  const k = NAMEN[t] || t;
  return k === ZUFALL || farbe(k) ? k : null;
}
// URL ?farben=rot,blau | zufall | rot (= Rot gegen Zufall); unbekannte Namen → null (dann gilt die gespeicherte Wahl)
export function wahlAusUrl(v) {
  if (v == null || v === '') return null;
  const [m, g] = String(v).split(/[,;+ ]/).map(kennung);
  if (!m) return null;
  return { mein: m, gegner: m === ZUFALL && !g ? ZUFALL : g || ZUFALL };
}
export function wahlLaden(speicher) {
  try {
    const w = JSON.parse(speicher.getItem('bk_farben') || 'null');
    if (w && kennung(w.mein) && kennung(w.gegner)) return { mein: kennung(w.mein), gegner: kennung(w.gegner) };
  } catch (_) { /* privat oder kaputt */ }
  return { mein: STANDARD[0], gegner: STANDARD[1] };
}
export function wahlSpeichern(speicher, w) { try { speicher.setItem('bk_farben', JSON.stringify({ mein: w.mein, gegner: w.gegner })); } catch (_) { /* privat */ } }
// eigener Zufallsstrom der Darstellung (nicht game.rng): mit ?seed= reproduzierbar je Spielnummer, sonst Math.random
export function farbRng(seed, nr = 0) {
  if (seed == null || seed === '') return Math.random;
  let h = 2166136261 >>> 0; const s = `farben|${seed}|${nr}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  let a = h;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Paar für ein neues Spiel: feste Seiten bleiben, 'zufall' zieht aus den zulässigen Paaren; ein unzulässiges festes Paar (z. B. aus
// der URL) behält die eigene Farbe und nimmt den passenden Gegner
export function paarFuerSpiel(w, rnd = Math.random) {
  const m = w && farbe(w.mein) ? w.mein : w && w.mein === ZUFALL ? ZUFALL : STANDARD[0];
  const g = w && farbe(w.gegner) ? w.gegner : w && w.gegner === ZUFALL ? ZUFALL : STANDARD[1];
  if (m !== ZUFALL && g !== ZUFALL) return paarOk(m, g) ? [m, g] : [m, passenderGegner(m)];
  const P = zulaessigePaare().filter(([a, b]) => (m === ZUFALL || a === m) && (g === ZUFALL || b === g));
  if (!P.length) return [...STANDARD];
  return [...P[Math.min(P.length - 1, Math.floor(rnd() * P.length))]];
}

// ---------------- laufende Paarung ----------------
// Lebende Felder (in place geändert, damit alle Leser – auch über avatars.js – stets die laufende Paarung sehen)
export const AKTIV = [...STANDARD];
export const TEAM_COLORS = [0xff6a13, 0x1f6fff];   // Leibchen der laufenden Paarung (Mannschaft 0 = Mensch)
export const TEAM_NAMES = ['Orange', 'Blau'];
export const teamFarbe = (t) => farbe(AKTIV[t]) || farbe(STANDARD[t]);
const HOERER = new Set();
export function beiFarbwechsel(fn) { HOERER.add(fn); return () => HOERER.delete(fn); }
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
// CSS-Variablen einer Mannschaft (Fallbacks in css/style.css und den UI-Modulen = Orange/Blau wie vorher)
export function cssWerte(t) {
  const f = teamFarbe(t), p = `--t${t}-`;
  return { [p + 'text']: f.text, [p + 'name']: f.nameText, [p + 'fahne']: f.fahne, [p + 'bg']: rgba(f.fahne, 0.3), [p + 'glow']: f.glow,
    [p + 'kontur']: f.kontur || 'none', [p + 'auf']: f.auf, [p + 'rand']: f.kontur ? 'rgba(255, 255, 255, .8)' : 'transparent',
    [p + 'schild']: f.kontur ? 'rgba(244, 244, 240, .92)' : 'transparent' }; // helles Schild hinter dunkler Schrift auf der Anzeigetafel (31.12.: vier Vereine spielen in Schwarz)
}
function cssSetzen() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const s = document.documentElement.style;
  for (const t of [0, 1]) for (const [k, v] of Object.entries(cssWerte(t))) s.setProperty(k, v);
}
// neue Paarung setzen (ab dem nächsten Spiel, nicht bei Halbzeit/Tor): true, wenn sich etwas geändert hat
export function setzeTeamFarben(a, b) {
  const m = farbe(a) ? a : STANDARD[0], g = farbe(b) && b !== m ? b : passenderGegner(m, STANDARD[1]);
  const neu = m !== AKTIV[0] || g !== AKTIV[1];
  AKTIV[0] = m; AKTIV[1] = g;
  for (const t of [0, 1]) { const f = teamFarbe(t); TEAM_COLORS[t] = f.leib; TEAM_NAMES[t] = f.name; }
  cssSetzen();
  if (neu) for (const fn of HOERER) { try { fn(AKTIV); } catch (e) { if (typeof window !== 'undefined' && window.__errors) window.__errors.push('Teamfarben: ' + e.message); } }
  return neu;
}
cssSetzen();
