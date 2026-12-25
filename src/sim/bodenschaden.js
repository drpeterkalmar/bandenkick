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
export function feldschaden(liste, t, cage) {
  return liste.filter((e) => e.t <= t).slice(-16).map((e) => { const u = weich((t - e.t) / 0.45), sp = weich((e.gross - 4.4) / 5); return { x: e.seite * (cage.hx - 0.3), z: klemm(e.z, -1.6, 1.6), r: (3 + 4.5 * klemm(e.gross / 9.5, 0, 1) + 6 * sp) * (0.3 + 0.7 * u), k: u * klemm(0.35 + 0.06 * e.gross, 0, 0.95) }; });
}
export const HINTER = 0.5; // m Kratermitte hinter der Torlinie (Peter 25.12.: „große Krater bitte. Aber eher etwas hinter der Torlinie weil dort der Einschlag ist“)
export const HOECHSTENS = 8; // je Seite gezeichnet; darüber entfallen die kleinsten älteren
export function schaeden(liste, seite, t, cage) {
  let L = liste.filter((e) => e.seite === seite && e.t <= t);
  while (L.length > HOECHSTENS) { let k = 0; for (let i = 1; i < L.length - 1; i++) if (L[i].gross < L[k].gross) k = i; L = L.filter((_, i) => i !== k); }
  return L.map((e) => {
    const nahe = liste.filter((o) => o.seite === seite && o.t < e.t && Math.abs(o.z - e.z) < 0.8).length, alter = t - e.t;
    const g = klemm(e.gross / 9.5 + 0.045 * nahe, 0.08, 1) * weich(alter / AUFREISSEN);
    const spaet = weich((e.gross - 4.4) / 5) * weich(alter / AUFREISSEN), r = 1.25 + 2.7 * g + 2.3 * spaet, rk = 0.62 * r; // Peter 25.12.: „gegen Ende … größere Krater“
    return { grad: g, x: seite * (cage.hx + HINTER), z: klemm(e.z, -1.3, 1.3), r, rk, tief: (1.05 + 0.6 * spaet) * weich((g - 0.2) / 0.8), alter, saat: (e.t * 7.31 + seite) % 6.28 };
  });
}
