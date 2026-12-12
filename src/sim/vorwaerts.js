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
// Peter 11.12. abends: Mitte vor dem Tor = Verlängerung der Punkte, an denen die Torraumlinie die Torauslinie berührt (|z| ≤ torraum); die
// Ecke neben dem Tor beginnt gleich daneben. ?mitteTorraum=0 = Stand 0.17.1 (Mitte |z| ≤ halbe Torbreite + mitteRand, Ecke ab + eckRand)
export const mitteBreite = (P) => P.mitteTorraum ? P.torraum + (P.mitteExtra || 0) : P.goalW / 2 + P.mitteRand;
export const eckBreite = (P) => P.mitteTorraum ? P.torraum + (P.mitteExtra || 0) : P.goalW / 2 + P.eckRand;
// Peter 12.12.2026 („schießt noch immer direkt aus spitzem Winkel – vielleicht kannst du den Winkel zum Tor als Grund zum Flanken
// verwenden“): spitzer Winkel = Ball ≤ spitzX m vor der Grundlinie, seitlich außerhalb der Toröffnung (|z| ≥ halbe Torbreite + spitzMund m)
// und die Linie Ball → Tormitte weicht ≥ spitzWinkel ° von der Torachse ab. Dort flankt der Kick-Knopf wie in der Ecke neben dem Tor (auch
// innerhalb der Torraum-Breite, wo sonst „Mitte = immer Schuss“ gilt). ?spitzflanke=0 = Stand 0.17.2
export const spitzWinkelVon = (gx, x, z) => Math.atan2(Math.abs(z), Math.max(0.05, Math.abs(gx - x))) * 180 / Math.PI;
export const spitzZone = (P, gx, x, z) => !!(P.spitzflanke && P.eckflanke) && Math.abs(gx - x) <= P.spitzX
  && Math.abs(z) >= P.goalW / 2 + P.spitzMund && spitzWinkelVon(gx, x, z) >= P.spitzWinkel;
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
  if (v * (gx - from[0]) > P.vorGrund) return false;
  if (Math.hypot(gx - meet[0], meet[1]) < Math.hypot(gx - from[0], from[1])) return true;
  // Peter 11.12. abends: neben dem Tor (seitlich außerhalb Torbreite + eckRand) zählt auch die Flanke/der Rückleger in den Raum vor dem Tor
  // (Treffpunkt mittig: in der Mitte vor dem Tor (mitteBreite), ≤ vorGrund + 3 m vor der Grundlinie) – vorher war der Treffpunkt
  // dort fast nie „näher am Tor als der Ball“ und der Kick-Knopf schoss immer. ?eckVorMitte=0 = Stand 0.17.1
  return !!(P.eckflanke && P.eckVorMitte) && (Math.abs(from[1]) >= eckBreite(P) || spitzZone(P, gx, from[0], from[1])) && Math.abs(meet[1]) <= mitteBreite(P)
    && v * (gx - meet[0]) <= P.vorGrund + 3;
}
// Ziel erlaubt? (stufe aus vorStufe; 0 = alles erlaubt)
export function vorOk(game, pl, from, meet, stufe = vorStufe(game, pl, from)) {
  if (!stufe) return true;
  if (game.vor(pl.team) * meet[0] < 0) return false; // K1: Treffpunkt in der eigenen Hälfte
  return stufe < 2 || nachVorne(game, pl, from, meet);
}
