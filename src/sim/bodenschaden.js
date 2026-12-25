// Schaden am Boden vor den Toren (Peter 25.12.2026: „zunehmend größerer Schaden am Boden bis zur Kraterbildung“). Je Tor eine Stelle, die mit
// jeder Explosion wächst. Reine Optik; der Stand folgt allein aus der Liste der Einschläge und der Zeit – Wiederholung und Highlights zeigen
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
