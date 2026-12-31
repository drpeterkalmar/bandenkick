// Angesengte Spieler (Peter 31.12.2026: „Spieler ansengen bei Explosionsspiele“). Reine Optik und nur aus der Liste der Einschläge und der
// Spielzeit gerechnet: Wiederholungen zeigen den Ruß von damals. Wer näher am Knall steht, wird schwärzer; der Ruß bleibt bis Spielende.
// Eintrag = { t: Zeit des Einschlags, k: [Stärke am Ort je Spieler], ab: [s bis die Druckwelle dort ist] }. Ohne DOM/Three.
export const RUSS_MAX = 0.8, GLUT_T = 3.2, QUALM_T = 7;
export const russEintrag = (E, W) => ({ t: E.t, k: W.map((w) => (w ? w.k : 0)), ab: W.map((w) => (w ? w.ab : 0)) });
export const russJe = (k) => (k > 0 ? Math.min(0.55, 0.1 + 0.42 * k) : 0); // Anteil des noch sauberen Fells, den ein Knall schwärzt
// → { russ 0…RUSS_MAX, glut 0…1 (glimmende Ränder), qualm: s seit dem letzten Treffer oder -1, stark: dessen Stärke }
export function russVon(liste, id, t) {
  let sauber = 1, glut = 0, qualm = -1, stark = 0;
  for (const e of liste) {
    const a = t - e.t - (e.ab[id] || 0), k = e.k[id] || 0; if (a < 0 || !(k > 0)) continue;
    sauber *= 1 - russJe(k) * Math.min(1, a / 0.12); glut = Math.max(glut, Math.min(1, 0.35 + k) * Math.max(0, 1 - a / GLUT_T) ** 1.5);
    if (a < QUALM_T && (qualm < 0 || a < qualm)) { qualm = a; stark = Math.min(1, 0.3 + 0.7 * k); }
  }
  return { russ: Math.min(RUSS_MAX, 1 - sauber), glut, qualm, stark };
}
