# Wunsch 09.12. – Teil K: in der gegnerischen Hälfte nur noch nach vorne

Peter (09.12.2026): „Und die Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte zurückpassen können, beim
kick knopf in der gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss möglich.“

Arbeitsbaum `/home/hermes/dev/bandenkick-k`, Zweig `w6-vorwaerts` (Basis `wunsch-0912` = main acc9cec + Auftrag).
Auftrag: `pedidos/wunsch-0912.md`, Abschnitt K.

## Stand

- [x] K1 Regel für alle (gebaut, Messung siehe unten)
- [x] K2 Kick-Knopf des Menschen (gebaut zusammen mit K1 – beide laufen durch dieselben Planer, Messung siehe unten)
- [ ] K3 Regler `vorBots` (gebaut, Messung), Nachbesserung der Zielwahl (falls nötig), Rauchtest im Browser

## Gebaut

Neue Datei `src/sim/vorwaerts.js` (Regeln ohne DOM): `gegnerHaelfte` (Ball jenseits der Mittellinie in Angriffsrichtung, `game.vor`),
`vorStufe` (0 = keine Regel, 1 = K1, 2 = K2: Mensch mit Kick-Knopf bzw. Bots mit `vorBots`), `nachVorne` (Treffpunkt ≥ `vorMin` m näher an
der gegnerischen Grundlinie; Ball ≤ `vorGrund` m davor: auch näher am Tor), `vorOk`. Nur im Spiel (`game.match && !game.challenge`).

Werte in `src/sim/params.js` nach `eigenhaelfte: 1,`: `vorwaerts: 1` (`?vorwaerts=0` = alt), `vorMin: 1`, `vorGrund: 6`, `vorBots: 0`.

Eingehängt (jeweils nur mit Stufe ≥ 1, also nur bei Ball in der gegnerischen Hälfte):
- `pass.js` `passCandidates`: Empfänger, deren Treffpunkt (grob: Position + Lauf für D/9 s) nicht erlaubt ist, fallen weg – damit gilt es
  für Ein-Knopf-Wahl, Grätschen-Pass, Luft-Pass-Ziel, `pickReceiver`, `planHoch`.
- `planHoch`/`planRaum`/Ersatzweg in `planPass`: der GEPLANTE Treffpunkt (`meet`, bei Bandenpässen beim Empfänger) wird geprüft; ein
  verbotener fester Empfänger (Bots, Easy-Modus, Lupfer) gibt einen Plan mit `vorSperre` (Bots und Easy behalten dann den Ball;
  Lupfer/Bots-Auswahl verwerfen ihn über `plan.to`). Freier Raum (K1): Ziel nicht hinter der Mittellinie (kürzer, sonst quer).
- K2 (Mensch, Kick-Knopf): kein flacher Pass direkt (`vorFormen`: nur Flanke = hoher Pass, Bande); Stick nach hinten ohne erlaubtes Ziel
  zählt nicht (gespielt wird nach vorne wie ohne Stick); Ersatz `planVorErsatz`: Bande nach vorne in den eigenen Lauf (`planVorBande`),
  sonst Flanke in den freien Raum vor dem Tor (`planVorFlanke`). `akro.js` `einKnopfArt` → `vorRest`: Schuss, wenn das Tor im
  Schussfächer liegt (`torImFaecher`, n13-Kegel) → Bande → Flanke (je nur sicher) → sonst Schuss (Megaferse/Fallrückzieher/Drehung,
  `schussWahl`). `player.kick`: unsicherer Ersatz bzw. Tor im Fächer → Schuss. Grätsche mit Kick-Knopf: statt Klären planPass (nach vorne).
  Luft: kein Wegschlagen in der gegnerischen Hälfte (aufs Tor).
- `bots.js` (nur Pass-Auswahl): ohne Hochpass (`?hochpass=0`) Ziel (tx, tz) geprüft; mit Hochpass prüft `planPass` den Treffpunkt;
  `player.kick` behält den Ball, wenn der Empfänger inzwischen hinter der Mittellinie wäre (`vorSperre`).
- Sonderpässe der Bots: Anstoß (Ball auf dem Mittelpunkt = nicht gegnerische Hälfte), erster Kontakt (`firstTouch`, zu sich selbst,
  ≤ 2,6 m, nur nahe der gegnerischen Grundlinie zurück – bleibt in der gegnerischen Hälfte), Wand-Pass zu sich selbst (immer nach vorne):
  unverändert, K1 hält dort geometrisch.

Tests/Proben: `tests/node/vorwaerts.test.mjs` (neu), `tests/node/vorwaerts_probe.mjs` (neu: Bot-Spiele, Skript-Mensch),
`tests/node/richtung_probe.mjs` `ALT_QS` um `vorwaerts=0` ergänzt.

## Vorher (Basis-Kopie acc9cec + Auftrag, berührte Tests einzeln)

(folgt)

## Messung

(folgt)
