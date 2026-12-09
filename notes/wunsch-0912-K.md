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

## Vorher (Basis-Kopie acc9cec + Auftrag, berührte Tests einzeln, je über node_lauf.sh)

| Test | Ergebnis vorher | Laufzeit |
|---|---|---|
| mitteschuss.test.mjs | ALLE GRÜN 16/16 | 173 s |
| n8_paesse.test.mjs | ALLE GRÜN 9/9 | 336 s |
| eckschraege.test.mjs | ALLE GRÜN 12/12 | 639 s |
| traumpass.test.mjs | FEHLER 18/21 (bekannt): Traumpässe je Spiel 6,69 (2–5), Bot-Pässe kommen an 54,6 % (≥ 57), Tore je Schuss 40,5 % (25–35) | 218 s |
| n11.test.mjs | FEHLER 23/24 (bekannt): Mensch-Pässe abgefangen 9,44 % (≤ 9) | 268 s |
| vier.test.mjs | ALLE GRÜN 46/46 | 132 s |
| einknopf_probe.mjs 6 | Tipps 327, Pässe 83, abgefangen 20,5 %, Gegentor ≤ 8 s danach 4, Schüsse 94, Tore 18 : 50, ohne Kick 32 | 154 s |

Prüfsummen (`richtung_probe.mjs … dauer=1`): mit `vorwaerts=0` a1 0:5 `48af8ae235ddc63d`, b2 1:2 `ecaf4268419fdf48` = Basis (geprüft
nach dem Umbau). Mit ALT_QS a1 `c303cb28dc66ed00` = Basis. Ohne Schalter (neu): a1 3:2 `46def0197034d7d7`, b2 3:4 `9a25c55a1829d9f7`
(beide kein Unentschieden – wichtig fürs Zusammenführen mit Teil P).

## Messung

### Erste Messung (Stand 5f4cbdf, vor der Nachbesserung; `tests/node/vorwaerts_probe.mjs 6 324`, Bots je 6 Spiele `dauer=1.5`)

| Größe | Stand | Rückpässe über die Mittellinie je Spiel | Tore je Spiel | Pässe an / abgefangen | Ballbesitz gegn. Hälfte |
|---|---|---|---|---|---|
| 3 gegen 3 | vorher (`vorwaerts=0`) | 1,3 (8 von 21 Pässen aus der gegn. Hälfte) | 11,0 | 94,6 / 4,5 % | 64,7 % |
| 3 gegen 3 | nachher | 0 (0 von 13) | 10,5 | 88,6 / 11,4 % | 64,9 % |
| 3 gegen 3 | nachher `vorBots=1` | 0 (0 von 13) | 8,5 | 90,2 / 9,8 % | 65,4 % |
| 4 gegen 4 | vorher | 0,7 (4 von 45) | 8,3 | 85,0 / 12,8 % | 62,3 % |
| 4 gegen 4 | nachher | 0 (0 von 46) | 9,2 | 92,4 / 7,6 % | 64,5 % |
| 4 gegen 4 | nachher `vorBots=1` | 0 (0 von 24) | 10,0 | 90,2 / 9,1 % | 63,7 % |

Skript-Mensch (324 Drücke je Stand): 3 gegen 3 vorher Schuss 54,6 / Flanke 40,7 / Bande 0 / anderes 4,6 %, Pässe nach vorne 42,9 %,
abgefangen 6,8 %; nachher Schuss 80,2 / Flanke 19,8 / anderes 0 %, nach vorne 100 %, abgefangen 15,6 %. 4 gegen 4 vorher Schuss 47,5 /
Flanke 50,9 / anderes 1,5 %, nach vorne 15,9 %, abgefangen 5,9 %; nachher Schuss 83,3 / Flanke 16,0 / anderes 0,3 % / ohne Ballaktion
0,3 %, abgefangen 11,5 %. → Abfangquote mehr als ein Viertel höher: Zielwahl nachbessern (Auftrag).

### Nachbesserung der Zielwahl (Commit 54ec971)

Auswertung je Pass (Quelle, Zeitreserve „slack“ der Gegner auf der geplanten Bahn, Weite): ohne die Regel wurden Pässe mit Reserve
≥ 0,3 s zu 0,4 % abgefangen, 0,15–0,3 s zu 5 %, 0,06–0,15 s zu 20 %, darunter zu 25–30 %. Nachher kamen die Abfänge aus (a) hohen Pässen
mit knapper Reserve (der gemeinte Empfänger bekommt den Pass schon 0,04 s unter hochSicher), (b) ungeprüften kurzen Chips (1,4–2 m) in
der Ecke über den Ersatzweg von planPass bzw. den Lupfer-Pass, (c) Ersatz-Flanken mit 0,06–0,08 s Reserve. Geändert (nur K2, Mensch):
Pässe nach vorne erst ab `vorSicher` = 0,15 s Reserve (planHoch, planRaum, Ersatz), kein ungeprüfter Chip/Bandenpass zum Kandidaten
(auch nicht für Lupfer/Easy), kein Warten auf einen freien Weg (gleich die Ersatzfolge – vorher 1 von 324 Drücken ohne Ballaktion),
Bande in den eigenen Lauf: der gegnerische Tormann zählt nur im Wettlauf zum Treffpunkt (0,4 s Verzug), nicht als Fernabfänger auf der
Rollbahn (sonst war die Bande nie „sicher“). Skript-Probe: Abspiele, bei denen der Ball schon in der eigenen Hälfte lag, zählen nicht.

Gegenprobe 4 gegen 4 mit 972 Drücken (gleiche Seeds): vorher 493 Pässe, 41 abgefangen (8,3 %), Schuss 49 %; nachher 64 Pässe,
2 abgefangen (3,1 %), Schuss 93 %, Flanke 5,5 %, Bande 1,1 %, anderes 0, ohne Ballaktion 0. Mit 324 Drücken schwankte die Quote
nachher stark (2 von 22 = 9 %, 0 von 26) – der Test prüft deshalb beide Größen zusammen mit 648 Drücken je Größe.

### Endmessung (Stand 54ec971)

Prüfsummen erneut: `vorwaerts=0` a1 0:5 `48af8ae235ddc63d`, b2 1:2 `ecaf4268419fdf48` (= Basis); ohne Schalter a1 3:2
`46def0197034d7d7`, b2 3:4 `9a25c55a1829d9f7`.

`node tests/node/vorwaerts_probe.mjs 6 648 3,4` (716 s; Bots je 6 Spiele `dauer=1.5`, gleiche Seeds; Skript 648 Drücke je Stand):

| Größe | Stand | Rückpässe über die Mittellinie je Spiel | Tore je Spiel | Pässe an / abgefangen | Ballbesitz gegn. Hälfte |
|---|---|---|---|---|---|
| 3 gegen 3 | vorher (`vorwaerts=0`) | 1,3 (8 von 21 Pässen aus der gegn. Hälfte) | 11,0 | 94,6 / 4,5 % (111 Pässe) | 64,7 % |
| 3 gegen 3 | nachher | 0 (0 von 13) | 10,5 | 88,6 / 11,4 % (105) | 64,9 % |
| 3 gegen 3 | nachher `vorBots=1` | 0 (0 von 13) | 8,5 | 90,2 / 9,8 % (92) | 65,4 % |
| 4 gegen 4 | vorher | 0,7 (4 von 45) | 8,3 | 85,0 / 12,8 % (133) | 62,3 % |
| 4 gegen 4 | nachher | 0 (0 von 46) | 9,2 | 92,4 / 7,6 % (145) | 64,5 % |
| 4 gegen 4 | nachher `vorBots=1` | 0 (0 von 24) | 10,0 | 90,2 / 9,1 % (143) | 63,7 % |

(Die Bots sind von der Nachbesserung nicht berührt – gleiche Zahlen wie in der ersten Messung. Die Abfangquote der Bots schwankt
zwischen den Größen gegenläufig: 3 gegen 3 4,5 → 11,4 %, 4 gegen 4 12,8 → 7,6 %; bei 6 Spielen sind das 5 → 12 bzw. 17 → 11 Pässe.)

| Größe | Stand | Schuss | Flanke | Bande | anderes | ohne Ballaktion | Pässe | nach vorne | abgefangen (je Druck) |
|---|---|---|---|---|---|---|---|---|---|
| 3 gegen 3 | vorher | 55,4 % | 40,7 % | 0 % | 3,7 % | 0,2 % | 288 | 40,6 % | 7,6 % (3,4 %) |
| 3 gegen 3 | nachher | 92,0 % | 7,3 % | 0,8 % | 0 % | 0 % | 52 | 100 % | 0 % (0 %) |
| 4 gegen 4 | vorher | 48,8 % | 49,5 % | 0 % | 1,7 % | 0 % | 332 | 15,4 % | 8,7 % (4,5 %) |
| 4 gegen 4 | nachher | 92,9 % | 5,9 % | 1,2 % | 0 % | 0 % | 46 | 100 % | 4,3 % (0,3 %) |

Beide Größen zusammen: abgefangen vorher 51 von 620 Pässen (8,2 %), nachher 2 von 98 (2,0 %). „Anderes“ vorher = flache Pässe und
Klären. Kosten: in diesen Lagen (je ein Drittel Stick nach vorne/quer/hinten, die Hälfte ohne Mitspieler vorne) schießt der Kick-Knopf
jetzt fast immer; Flanken nur bei klar freiem Weg, Bande in den eigenen Lauf selten.
