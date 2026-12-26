// Schaden am Boden vor den Toren (Peter 25.12.2026: „zunehmend größerer Schaden am Boden bis zur Kraterbildung“). Jedes Tor hinterlässt
// seinen eigenen Einschlag, wo der Ball hineinging (schaeden); schadenBei = Stand 0.30, eine wachsende Stelle je Tor. Reine Optik; der Stand folgt allein aus der Liste der Einschläge und der Zeit – Wiederholung und Highlights zeigen
// den Boden so, wie er damals war. Ohne DOM/Three – tests/node/bodenschaden.test.mjs
const klemm = (v, a, b) => (v < a ? a : v > b ? b : v), weich = (u) => { u = klemm(u, 0, 1); return u * u * (3 - 2 * u); };
export const AUFREISSEN = 0.16; // s, bis der neue Schaden offen ist (vom Feuerball verdeckt)
export const einschlag = (E) => ({ t: E.t, seite: E.x > 0 ? 1 : -1, z: E.z, gross: E.gross });
// Grad 0…1: die größte Explosion zählt, jedes weitere Tor auf dieser Seite legt etwas dazu
function grad(L) { return L.length ? klemm(Math.max(...L.map((e) => e.gross)) / 9.5 + 0.045 * (L.length - 1), 0.08, 1) : 0; }
const mitte = (L) => { let s = 0, w = 0; for (const e of L) { s += e.z * e.gross; w += e.gross; } return w ? klemm(s / w, -0.9, 0.9) : 0; };
// Schaden einer Seite zur Zeit t: {grad, x, z, r (Brandfleck, m), rk (Krater, m), tief (m), alter (s seit dem letzten Einschlag)} oder null
export function schadenBei(liste, seite, t, cage) {
  const L = liste.filter((e) => e.seite === seite && e.t <= t); if (!L.length) return null;
  const alter = t - L[L.length - 1].t, u = weich(alter / AUFREISSEN), vor = L.slice(0, -1), g0 = grad(vor), g = g0 + (grad(L) - g0) * u;
  const z1 = mitte(L), z = vor.length ? mitte(vor) + (z1 - mitte(vor)) * u : z1, r = 1.1 + 2.3 * g, tief = 1.05 * weich((g - 0.2) / 0.8), rk = 0.62 * r;
  return { grad: g, x: seite * (cage.hx - 0.25 - 0.45 * rk), z, r, rk, tief, alter };
}
// Alle Einschläge einer Seite zur Zeit t, ältester zuerst; ein späteres Tor ändert frühere nicht. Nahe Vorgänger machen den neuen etwas tiefer.
// Umkreis des aufgerissenen, verbrannten Rasens in m (Peter 25.12.: „beschädige eine größere Fläche des Spielfeldes“)
// ende 0…1 (endphase): das Feuer frisst sich von jedem Einschlag weiter ins Feld, dazu eigene Brandherde (Peter 26.12.)
export function feldschaden(liste, t, cage, ende = 0) {
  const F = liste.filter((e) => e.t <= t).slice(-16).map((e) => { const u = weich((t - e.t) / 0.45), sp = weich((e.gross - 4.4) / 5); return { x: e.seite * (cage.hx - 0.3), z: klemm(e.z, -1.6, 1.6), r: (3 + 4.5 * klemm(e.gross / 9.5, 0, 1) + 6 * sp) * (0.3 + 0.7 * u), k: u * klemm(0.35 + 0.06 * e.gross, 0, 0.95) }; });
  if (!(ende > 0)) return F;
  for (const f of F) { f.r *= 1 + 0.7 * ende; f.k = Math.min(1, f.k * (1 + 0.45 * ende)); }
  return F.concat(brandherde(liste, t, ende, cage).map((b) => ({ x: b.x, z: b.z, r: 2.1 * b.r, k: 0.95 * b.u })));
}
// Peter 26.12.2026: „Und gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“. Wie weit das Ende ist, 0…1: ab der
// 2. Halbzeit langsam bis 0,4, in den letzten gold s (Goldener Ball) voll; L = Länge einer Halbzeit, uhr = gespielte Zeit in s
export function endphase(uhr, L, gold = 30) { return uhr <= L ? 0 : 0.4 * weich((uhr - L) / Math.max(1, L - gold)) + 0.6 * weich((uhr - (2 * L - gold)) / Math.max(1, 0.7 * gold)); }
// Gespielte Zeit zum Zeitpunkt t aus den Merkpunkten S = [t0, uhr0, t1, uhr1, …] – Wiederholungen und Highlights zeigen den Brand von damals
export function uhrBei(S, t) { let a = 0, b = S.length / 2 - 1; if (b < 0) return 0; while (a < b) { const m = (a + b + 1) >> 1; if (S[2 * m] <= t) a = m; else b = m - 1; } return S[2 * a + 1]; }
const zufall = (e, j) => { const x = Math.sin(e.t * 12.9898 + e.z * 4.1 + j * 78.233) * 43758.5453; return x - Math.floor(x); };
// Brandherde: Glutbrocken der ersten vier Tore (4, 3, 3, 2) zünden über das Feld verteilt, einer nach dem anderen; keiner wandert oder verschwindet
export const HERDE = 12;
export function brandherde(liste, t, ende, cage) {
  const B = [];
  liste.slice(0, 4).forEach((e, i) => { if (e.t > t) return; for (let j = 0; j < [4, 3, 3, 2][i]; j++) {
    const u = weich((ende - 0.12 - 0.7 * zufall(e, 5 * j + 1)) / 0.14); if (u <= 0) continue;
    const x = e.seite * (cage.hx - 2 - zufall(e, 5 * j + 2) * 1.15 * cage.hx), z = (2 * zufall(e, 5 * j + 3) - 1) * (cage.hz - 0.9);
    B.push({ x, z, r: (0.8 + 0.9 * zufall(e, 5 * j + 4)) * (0.35 + 0.65 * u), u, saat: 6.28 * zufall(e, 5 * j + 5) });
  } });
  return B;
}
// Flammen {x, z, h (m), saat}: auf den Brandherden je drei, am Kraterrand der letzten sechs Einschläge je vier (nur im Feld)
export const FLAMMEN = 60;
export function flammen(liste, t, ende, cage) {
  const F = []; if (!(ende > 0.05)) return F;
  for (const b of brandherde(liste, t, ende, cage)) for (let j = 0; j < 3; j++) { const w = b.saat + j * 2.2, d = b.r * (j ? 0.6 : 0.1); F.push({ x: b.x + Math.cos(w) * d, z: b.z + Math.sin(w) * d, h: (0.85 - 0.27 * j) * (0.6 + 0.4 * Math.sin(b.saat * 3 + j)) * b.u, saat: b.saat + j }); }
  for (const e of liste.filter((o) => o.t <= t - 0.6).slice(-6)) for (let j = 0; j < 4; j++) {
    const w = (zufall(e, 40 + j) - 0.5) * 2.6, d = (1.2 + 0.28 * e.gross) * (0.8 + 0.7 * zufall(e, 50 + j)), h = (0.5 + 0.5 * zufall(e, 60 + j)) * Math.min(1, 1.5 * ende) * weich((t - e.t - 0.6) / 1.5);
    const z = e.z + Math.sin(w) * d; if (h > 0.03 && Math.abs(z) < cage.hz - 0.4) F.push({ x: e.seite * (cage.hx - 0.2 - Math.cos(w) * d), z, h, saat: 6.28 * zufall(e, 70 + j) });
  }
  return F.slice(0, FLAMMEN);
}
export const HINTER = 0.5; // m Kratermitte hinter der Torlinie (Peter 25.12.: „große Krater bitte. Aber eher etwas hinter der Torlinie weil dort der Einschlag ist“)
export const HOECHSTENS = 8; // je Seite gezeichnet; darüber entfallen die kleinsten älteren
export function schaeden(liste, seite, t, cage) {
  let L = liste.filter((e) => e.seite === seite && e.t <= t);
  while (L.length > HOECHSTENS) { let k = 0; for (let i = 1; i < L.length - 1; i++) if (L[i].gross < L[k].gross) k = i; L = L.filter((_, i) => i !== k); }
  return L.map((e) => {
    const nahe = liste.filter((o) => o.seite === seite && o.t < e.t && Math.abs(o.z - e.z) < 0.8).length, alter = t - e.t;
    const g = klemm(e.gross / 9.5 + 0.045 * nahe, 0.08, 1) * weich(alter / AUFREISSEN);
    const spaet = weich((e.gross - 4.4) / 5) * weich(alter / AUFREISSEN), r = 1.25 + 2.7 * g + 2.3 * spaet + 1.6 * klemm((e.gross - 10) / 3, 0, 1) * weich(alter / AUFREISSEN), rk = 0.62 * r; // Peter 25.12.: „gegen Ende … größere Krater“
    return { grad: g, x: seite * (cage.hx + HINTER), z: klemm(e.z, -1.3, 1.3), r, rk, tief: (1.05 + 0.6 * spaet) * weich((g - 0.2) / 0.8), alter, saat: (e.t * 7.31 + seite) % 6.28 };
  });
}
