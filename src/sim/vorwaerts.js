// Peter 09.12.2026 (Teil K, pedidos/wunsch-0912.md): „Und die Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte
// zurückpassen können, beim kick knopf in der gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss
// möglich.“ Die Regeln ohne DOM, geprüft in tests/node/vorwaerts.test.mjs. Nur im Spiel (game.match && !game.challenge); ?vorwaerts=0 = alt.
//  - gegnerische Hälfte: der Ball liegt beim Abspiel jenseits der Mittellinie in Angriffsrichtung (game.vor) – Gegenstück zu eigeneHaelfte.
//  - Maßgeblich ist der GEPLANTE Treffpunkt des Passes (meet), bei Bandenpässen der beim Empfänger (nicht der Spiegelpunkt an der Bande).
//  - K1 (alle: Mensch, Mitspieler, Easy-Modus, Grätschen-Pass, Bots, auch der herausgelaufene Tormann): kein Treffpunkt in der eigenen Hälfte.
//  - K2 (Kick-Knopf des Menschen; Bots nur mit vorBots = 1): nur nach vorne – Treffpunkt ≥ vorMin m näher an der gegnerischen Grundlinie als
//    der Ball; liegt der Ball ≤ vorGrund m vor der Grundlinie, zählt auch die Flanke bzw. der Rückleger vors Tor, wenn der Treffpunkt näher
//    am Tor liegt als der Ball. Der Mensch spielt dort nur Torschuss, Flanke (hoher Pass) oder Bande – keinen flachen Pass direkt.

// (Penalty-Schießen, Wunsch 09.12. Teil P: dort gilt die Regel nicht – niemand ist anspielbar, der Kick-Knopf des Schützen schießt wie ohne
// Teil K, der Bot-Schütze bleibt unverändert; geprüft in tests/node/penalty.test.mjs)
export const vorAn = (game) => !!(game.P.vorwaerts && game.match && !game.challenge && game.rules.phase !== 'penalty');
// Ball (bzw. der Punkt x) in der gegnerischen Hälfte dieses Spielers
export const gegnerHaelfte = (game, pl, x = game.ball.p.x) => vorAn(game) && game.vor(pl.team) * x > 0;
// gesteuerter Spieler mit Kick-Knopf (Ein-Knopf, automatische Technik)
export const kickKnopf = (game, pl) => game.human === pl.id && !!game.P.einknopf && !!game.P.autotech;
// Stufe für einen Pass von from = [x, z]: 0 = keine Regel, 1 = K1 (nicht hinter die Mittellinie), 2 = K2 (nur nach vorne)
export function vorStufe(game, pl, from = [game.ball.p.x, game.ball.p.z]) {
  if (!gegnerHaelfte(game, pl, from[0])) return 0;
  return (game.human === pl.id ? kickKnopf(game, pl) : game.P.vorBots) ? 2 : 1;
}
// K2 mit den drei Formen (Mensch): kein flacher Pass direkt zum Mitspieler, nur Flanke (hoch) oder Bande
export const vorFormen = (game, pl, stufe) => stufe === 2 && kickKnopf(game, pl);
// Treffpunkt „nach vorne“ (K2)
export function nachVorne(game, pl, from, meet) {
  const P = game.P, v = game.vor(pl.team), gx = v * game.cage.hx;
  if (v * (meet[0] - from[0]) >= P.vorMin) return true;
  return v * (gx - from[0]) <= P.vorGrund && Math.hypot(gx - meet[0], meet[1]) < Math.hypot(gx - from[0], from[1]);
}
// Ziel erlaubt? (stufe aus vorStufe; 0 = alles erlaubt)
export function vorOk(game, pl, from, meet, stufe = vorStufe(game, pl, from)) {
  if (!stufe) return true;
  if (game.vor(pl.team) * meet[0] < 0) return false; // K1: Treffpunkt in der eigenen Hälfte
  return stufe < 2 || nachVorne(game, pl, from, meet);
}
