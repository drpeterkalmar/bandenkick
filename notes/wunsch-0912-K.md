# Wunsch 09.12. – Teil K: in der gegnerischen Hälfte nur noch nach vorne

Peter (09.12.2026): „Und die Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte zurückpassen können, beim
kick knopf in der gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss möglich.“

Arbeitsbaum `/home/hermes/dev/bandenkick-k`, Zweig `w6-vorwaerts` (Basis `wunsch-0912` = main acc9cec + Auftrag).
Auftrag: `pedidos/wunsch-0912.md`, Abschnitt K.

## Stand

- [x] K1 Regel für alle (gebaut, Messung siehe unten)
- [x] K2 Kick-Knopf des Menschen (gebaut zusammen mit K1 – beide laufen durch dieselben Planer, Messung siehe unten)
- [x] K3 Regler `vorBots` (gebaut und gemessen), Nachbesserung der Zielwahl (Commit 54ec971), Rauchtest im Browser (siehe unten)
- [x] Nacharbeit 10.12.: Zusammenführung mit P/H/O, Penalty-Zusammenspiel, Ersatzfolge nach Zone (Mittelfeld), mitteschuss-Test, Rauchtests
  (Abschnitt „Nacharbeit“ unten; Ziel „Mittelfeld ≤ 35 % Schuss“ nicht erreicht, Gründe dort)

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

## Tests nachher (Stand 54ec971, einzeln über node_lauf.sh, gleiche Aufrufe wie vorher)

| Test | vorher | nachher |
|---|---|---|
| vorwaerts.test.mjs (neu, `6 648`) | – | ALLE GRÜN 37/37 (465 s) |
| mitteschuss.test.mjs | ALLE GRÜN 16/16 | FEHLER 15/16: „Bots 4 gegen 4: Abspiele zum Mitspieler aus der Mittelzone“ 1 (Fenster 0), siehe unten |
| n8_paesse.test.mjs | 9/9 | ALLE GRÜN 9/9 |
| eckschraege.test.mjs | 12/12 | ALLE GRÜN 12/12 |
| traumpass.test.mjs | 18/21 (6,69 / 54,6 % / 40,5 %) | 18/21, dieselben drei Zeilen rot: Traumpässe je Spiel 6,34, Bot-Pässe an 55,2 %, Tore je Schuss 42,2 % |
| n11.test.mjs | 23/24 (Mensch-Pässe abgefangen 9,44 %) | erst 22/24 (abgefangen 35,1 %, beim Gemeinten 46,0 % statt 71,0 %); nach Anpassung 23/24 wie vorher (9,44 % / 70,98 %) |
| vier.test.mjs | 46/46 | ALLE GRÜN 46/46 |
| einknopf_probe.mjs 6 | Tipps 327, Pässe 83, abgefangen 20,5 %, Gegentor ≤ 8 s 4, Schüsse 94, Tore 18 : 50, ohne Kick 32 | Tipps 405, Pässe 45, abgefangen 6,7 %, Gegentor ≤ 8 s 1, Schüsse 205, Tore 38 : 71, ohne Kick 35 |

n11, Bot-Zeilen (Regel an) Zeile gegen Zeile: Luftkontakte ÷ 0.8.0 2,78 → 3,19, Bot-Pässe abgefangen 9,2 → 7,7 %, beim Gemeinten
88,6 → 91,9 %, Tore ÷ 0.8.0 1,15 → 1,29 (alle grün).

**n11 „Mensch-Pässe“** (Pass-Probe, 300 Gesten zum gemeinten Mitspieler, Passgeber überall auf dem Feld): aufgeschlüsselt
(`scratch`-Probe, gleiche Seeds) ist die eigene Hälfte unverändert (110 Tritte, 64,5 % an, 5,5 % abgefangen); in der gegnerischen
Hälfte werden mit der Regel 76 von 172 Tritten Schüsse (Mitspieler nicht vorne bzw. kein sicherer Weg) – hält der Tormann, zählt die
Probe das als „abgefangen“ (69 Fälle). Das ist der Wunsch selbst, keine schlechtere Zielwahl. Angepasst nach dem Muster „wo sich die
Bedeutung ändert, mit den Alt-Schaltern“: die Probe misst die Geste mit `vorwaerts=0`; die Regel prüft `vorwaerts.test.mjs`.

**mitteschuss „Abspiele aus der Mittelzone“ = 1** (Spiel 3: Bot entscheidet in der Zone auf Schuss, 0,9 s später ist der Ball 4 m zur
Seite gerollt, das Tor liegt im Rücken → Lupfer zum Mitspieler nach vorne). Die Lücke gibt es ohne Teil K genauso: mit `vorwaerts=0`
in den Spielen 7–30 zwei gleiche Fälle (Lupfer nach Schussentscheidung), mit der Regel drei (zwei Lupfer, ein Grätschen-Pass aus der
Zone). Teil K ändert den Spielverlauf (in diesen 6 Spielen Schüsse aus der Zone je Spiel 11,3 → 14,5; mit `mitteschuss=0`
Abspiele aus der Zone 1,17 → 3,0). Nicht angepasst – Vorschlag fürs Zusammenführen: im mitteschuss-Test nur Tritte
zählen, bei denen der Ball noch in der Zone liegt, oder in `player.kick` den Lupfer nach einer Schussentscheidung in der Zone sperren
(eigener Schalter, ändert das Bot-Spiel).

## Rauchtest im Browser (`tests/k_rauch.py`, über browser_lauf.sh, SwiftShader, Stand 54ec971 + Test)

ALLE GRÜN (rc 0, Seite in 12 s geladen): (1) Szene 4 gegen 4 `?dauer=0.3`: Mensch in der gegnerischen Hälfte, Stick und Blick nach
hinten, ein Mitspieler hinter der Mittellinie, einer vorne – Kick-Knopf (`__game.press`) → Flanke (Kurve, 40°) zum vorderen Mitspieler,
Treffpunkt (8,4 | −3,9); keine Seitenfehler. (2) Bot-Spiel `?dauer=0.3` in Echtzeit mit Bild bis zum Abpfiff (461 s, 2 : 0): 22 Pässe
aus der gegnerischen Hälfte, keiner mit Treffpunkt in der eigenen Hälfte; 0 Numerik-Notbremsen, 0 Seitenfehler. Nicht geprüft im
Browser: dieselbe Szene mit `?vorwaerts=0` (Rückpass) – das deckt `vorwaerts.test.mjs` in Node ab.

## Nacharbeit (10.12.)

Auftrag des Auftraggebers: (A) Basis `wunsch-0912` (Penalty-Schießen P, Highlights/Tor-Liste H, Bande/Zuschauer O) zusammenführen und
das Zusammenspiel mit dem Penalty-Schießen prüfen, (B) Ersatzfolge nach Zone – der Kick-Knopf war in der gegnerischen Hälfte zu 92 % ein
Schuss, Peters Wunsch vom 22.11. („kick button soll aus dem Mittelfeld mehr flanken und hoch passen anstatt aufs Tor pfeffern“, `mfflanke`)
gilt weiter, (C) roter Bestandstest `mitteschuss`, (D) Rauchtests im Browser.

### A – Zusammenführung (79b7467, b1879db, f93bfc8)

- `git merge wunsch-0912` (06d347a): ohne Konflikte. `params.js`: K steht nach `eigenhaelfte`, P nach `golden`, H nach `highlights` –
  getrennte Stellen, beide Blöcke erhalten. `bots.js`: P ändert Tormann/Penalty-Teile, K nur die Pass-Auswahl – automatisch vereinigt.
- Zusammenspiel gefunden und behoben: Regel K griff auch im Penalty-Schießen (Phase `penalty` läuft im Spiel, `match` = wahr). Schütze
  (Mensch, Kick-Knopf) in der gegnerischen Hälfte mit Blick/Stick seitlich oder zurück → K-Ersatz (Bande in den eigenen Lauf bzw. Flanke)
  statt Schuss, in 4 von 10 Szenen (geprüft am Merge-Stand 79b7467). `vorAn` ist jetzt in Phase `penalty` aus (b1879db): 0 von 10.
  Der Bot-Schütze war schon vorher unberührt (Penalty-Schießen mit und ohne `vorwaerts=0` gleicher Ablauf, 24/24 Seeds).
- `penalty.test.mjs`: Basis-Prüfsummen jetzt mit `vorwaerts=0` (K ändert das Bot-Spiel; ohne Schalter a1 3:2, b2 3:4 – kein
  Unentschieden, also kein Penalty-Schießen in diesen Spielen); neue Prüfungen (Abschnitt 8: Szenen, Bot-Schütze gleich; Abschnitt 5:
  0 Pässe mit dem Skript-Schützen, Tritte des Schützen nur `shot`). Pässe zählen dort nur zu einem anderen bzw. in den Raum – die
  Ballmitnahme der Schützen ist im Spiel ein `pass` zu sich selbst (12 Penalty-Schießen: 115 solche Tritte, kein echter Pass).
- `torliste.test.mjs`: nach dem Zusammenführen 46/48 (Spiel 2 ohne Eigentor, Spiel 3 ohne Szenen-Clips – die Seeds sind nach dem
  Spielverlauf ohne K gewählt). Die drei Bot-Spiele dort laufen jetzt mit `vorwaerts=0` → 48/48 (f93bfc8).
- Tests am Stand b1879db (Kopie, einzeln über node_lauf.sh): penalty 27/27 (146 s), vorwaerts 37/37 (558 s), challenge 26/26, vier 46/46,
  highlights grün, torliste 46/48 → mit Anpassung 48/48.

### B – Ersatzfolge nach Zone (48f2d22)

Gebaut (`?vorZone=0` = Ersatzfolge wie beim Bau; `?vorZone=0&vorSicher=0.15` = Stand 514946f, nachgemessen: gleiche Zahlen):
- `pass.js` `mfZone`/`planVorMf`/`vorMfPlan`: Kick-Knopf in der gegnerischen Hälfte, Ball ≥ `mfX` (8 m) vor der Grundlinie → (1) Flanke
  zum Mitspieler vorne (`planHoch`, erst in Stick-Richtung, dann jeder), (2) Flanke in den freien Raum, in den ein Mitspieler läuft
  (`planRaum`, dann `planVorFlanke`), (3) Bande nach vorne zum Mitspieler (neu `planVorBandeMit`, beide Teilstrecken geprüft) bzw. in den
  eigenen Lauf (`planVorBande`) – je nur sicher; sonst null → Schuss. `akro.js` `einKnopfArt`: im Mittelfeld ohne gute Chance
  (`autoShot.chance < mfSchuss`, Tormann im Tor) → 'pass', wenn `vorMfPlan` etwas Sicheres findet, sonst 'shot'. `player.kick`: ein
  sicherer Plan der Mittelfeld-Folge (`plan.vorMf`) wird gespielt, auch wenn das Tor im Schussfächer liegt. Zone Tor (< 8 m): wie gebaut.
- Zeitreserve getrennt: `vorSicher` 0,15 → 0,04 s (Pässe zum Mitspieler und in den eigenen Lauf), `vorSicherFl` 0,15 s (Pässe in den
  freien Raum: `planRaum`, `planVorFlanke`). Grund: mit 0,06 s für alles gingen die Flanken in den freien Raum vor dem Tor zu 56 % an den
  Gegner (14 von 25), die hohen Pässe zum Mitspieler nur zu 3 % (4 von 124).
- Wahl von `vorSicher` (Skript-Mensch, 1944 Drücke je Größe, nur Werte mit `vorSicherFl` 0,15):

| vorSicher | 3 gegen 3: Schuss gesamt / Mittelfeld, abgefangen | 4 gegen 4: Schuss gesamt / Mittelfeld, abgefangen |
|---|---|---|
| 0,02 | 84,2 / 62,2 %, 22 von 308 (7,1 %) | 86,8 / 71,3 %, 15 von 256 (5,9 %) |
| 0,04 (gewählt) | 85,0 / 63,8 %, 19 von 291 (6,5 %) | 87,7 / 72,4 %, 12 von 240 (5,0 %) |
| 0,06 | 85,6 / 65,6 %, 17 von 280 (6,1 %) | 88,5 / 73,6 %, 10 von 223 (4,5 %) |
| ohne Regel (vorwaerts=0) | 55,4 / 15,9 %, 71 von 865 (8,2 %) | 47,5 / 7,3 %, 76 von 1021 (7,4 %) |

  0,02 hält die Grenze auch noch, bringt aber kaum mehr (Mittelfeld −1,1 bis −1,6 Punkte Schuss) – die Pässe zwischen 0,02 und 0,04 s
  gingen zu 18 % an den Gegner (3 von 17 bzw. 3 von 16). Mit −0,02 lag 4 gegen 4 schon über dem alten Wert (9,4 % auf 648 Drücken).
  Pässe nach Reserve (Stand 0,02, beide Größen): unter 0,06 s 16 % abgefangen, 0,06–0,1 s 14 %, 0,1–0,15 s 4 %, darüber 2–5 %.

#### Endmessung nach Zone (Stand 07efb75, `node tests/node/vorwaerts_probe.mjs zonen 1944 3,4 6 6`, 1470 s)

Skript-Mensch, 1944 Kick-Drücke je Größe in der gegnerischen Hälfte (gleiche Lagen und Seeds wie die 648er-Probe, dreimal so viele;
davon 439 im Mittelfeld = Ball ≥ 8 m vor der Grundlinie, 1505 in der Zone Tor). Schuss / Flanke / Bande in % der Drücke, Pässe absolut,
abgefangen = nächste Berührung durch den Gegner:

| Größe | Stand | gesamt S / F / B | Mittelfeld S / F / B | Tor S / F / B | Pässe (MF / Tor) | abgefangen gesamt (MF / Tor) |
|---|---|---|---|---|---|---|
| 3 gegen 3 | vorher (`vorwaerts=0`) | 55,4 / 40,6 / 0,2 (+3,7 anderes) | 15,9 / 83,4 / 0,7 | 66,9 / 28,2 / 0 (+4,8 anderes) | 865 (369 / 496) | 8,2 % (4,3 / 11,1 %) |
| 3 gegen 3 | K wie gebaut (514946f) | 91,5 / 6,3 / 2,2 | 77,9 / 20,5 / 1,6 | 95,5 / 2,2 / 2,3 | 165 (97 / 68) | 4,2 % (2,1 / 7,4 %) |
| 3 gegen 3 | neu | 85,0 / 11,4 / 3,5 | 63,8 / 31,9 / 4,3 | 91,2 / 5,4 / 3,3 | 291 (159 / 132) | 6,5 % (3,1 / 10,6 %) |
| 4 gegen 4 | vorher | 47,5 / 50,9 / 0,1 (+1,5 anderes) | 7,3 / 92,3 / 0,5 | 59,2 / 38,8 / 0 (+2,0 anderes) | 1021 (407 / 614) | 7,4 % (4,2 / 9,6 %) |
| 4 gegen 4 | K wie gebaut | 93,4 / 5,5 / 1,2 | 83,1 / 15,9 / 0,9 | 96,3 / 2,4 / 1,3 | 129 (74 / 55) | 3,1 % (2,7 / 3,6 %) |
| 4 gegen 4 | neu | 87,7 / 10,5 / 1,8 | 72,4 / 26,2 / 1,4 | 92,1 / 6,0 / 1,9 | 240 (121 / 119) | 5,0 % (3,3 / 6,7 %) |

Neu wie gebaut: Pässe nach vorne 100 %, „anderes“ 0 %, ohne Ballaktion 0 %. Mit den 648 Drücken des Tests (`vorwaerts.test.mjs`):
3 gegen 3 neu 86,6 / 11,0 / 2,5 %, Mittelfeld 61,4 / 34,5 / 4,1 %, abgefangen 3 von 87 (3,4 %; vorher 7,6 %); 4 gegen 4 neu 88,6 / 9,6 /
1,9 %, Mittelfeld 73,1 / 25,5 / 1,4 %, abgefangen 3 von 74 (4,1 %; vorher 8,7 %).

Ziel verfehlt, woran es liegt: Im Mittelfeld ist die Hälfte der Lagen „ohne Mitspieler vorne“ (alle Mitspieler 3–9 m hinter dem Ball, oft
in der eigenen Hälfte). Dort verbietet die Regel jeden Pass zu ihnen, der Raum vor ihnen ist von den Gegnern früher erreicht, es bleibt nur
die Bande in den eigenen Lauf (selten sicher) – 94 % (3 gegen 3) bzw. 98 % (4 gegen 4) Schuss. Mit einem Mitspieler vorne schießt der
Kick-Knopf im Mittelfeld nur noch in 34 % (3 gegen 3) bzw. 47 % (4 gegen 4) der Drücke (Rest Flanke/Bande). In der Zone Tor gilt
bewusst „wie gebaut“ (Schuss vor Flanke); dort lagen vorher die meisten Flanken – und die gingen zu 61–85 % nicht nach vorne. Ein
Schussanteil von 50–65 % über die ganze Hälfte ginge nur mit Pässen zurück oder unsicheren Flanken.

Bot-Spiele (6 je Stand, `dauer=1.5`; die Nacharbeit fasst die Bots nicht an – K wie gebaut und neu sind gleich):

| Größe | Stand | Tore je Spiel | Pässe | abgefangen | Rückpässe über die Mittellinie |
|---|---|---|---|---|---|
| 3 gegen 3 | vorher | 11,0 | 111 | 5 (4,5 %) | 8 |
| 3 gegen 3 | K wie gebaut = neu | 10,5 | 105 | 12 (11,4 %) | 0 |
| 4 gegen 4 | vorher | 8,3 | 133 | 17 (12,8 %) | 4 |
| 4 gegen 4 | K wie gebaut = neu | 9,2 | 145 | 11 (7,6 %) | 0 |

Spiele mit Skript-Mensch (`einknopf_probe`, 6 Spiele `dauer=4`, Mensch tippt den Kick-Knopf; Pässe = zu einem Mitspieler):

| Größe | Stand | Tipps | Pässe / abgefangen | Schüsse | Tore Mensch-Team : Gegner | ohne Kick |
|---|---|---|---|---|---|---|
| 3 gegen 3 | vorher | 327 | 83 / 17 (20,5 %) | 94 | 18 : 50 | 32 |
| 3 gegen 3 | K wie gebaut | 405 | 45 / 3 (6,7 %) | 205 | 38 : 71 | 35 |
| 3 gegen 3 | neu | 365 | 43 / 4 (9,3 %) | 173 | 26 : 63 | 37 |
| 4 gegen 4 | vorher | 355 | 146 / 20 (13,7 %) | 106 | 32 : 69 | 22 |
| 4 gegen 4 | K wie gebaut | 409 | 82 / 5 (6,1 %) | 206 | 37 : 81 | 28 |
| 4 gegen 4 | neu | 372 | 77 / 6 (7,8 %) | 164 | 34 : 88 | 42 |

(„ohne Kick“ = Tipp ohne Tritt in 1,6 s, im ganzen Spiel auch Ballverlust vor dem Tritt; in der Szenen-Probe bleibt kein Druck ohne
Ballaktion. Weniger Schüsse heißt in diesen Spielen auch weniger eigene Tore: 3 gegen 3 38 → 26.)

### C – `mitteschuss.test.mjs` (07efb75)

Test berichtigt statt Verhalten: `mitteschuss_probe.mjs` zählt ein Abspiel nur, wenn der Ball bei der Entscheidung UND beim Tritt in der
Mittelzone liegt. Ergebnis am Stand 07efb75: ALLE GRÜN 16/16 (169 s), „Abspiele aus der Mittelzone“ 4 gegen 4 und 3 gegen 3 je 0,
Prüfsumme ALT_QS c303cb28dc66ed00. Kein Eingriff ins Spiel.

### D – Rauchtests im Browser (SwiftShader, über browser_lauf.sh)

- `tests/penalty_rauch.py spiel` am Stand b1879db (A): FERTIG GRÜN, 289 s; am Stand 07efb75: FERTIG GRÜN, 383 s (0 Seitenfehler,
  Penalty-Schießen bis zum Sieger, keine Highlight-Clips, Kamera 400/400 Stichproben im Bild).
- `tests/k_rauch.py` am Stand 07efb75: ALLE GRÜN – Szene Stick nach hinten → Flanke (Kurve, 40°) zum vorderen Mitspieler, Treffpunkt
  (8,4 | −3,9); Bot-Spiel `?dauer=0.3` in Echtzeit bis zum Abpfiff (847 s, 2 : 0): 22 Pässe aus der gegnerischen Hälfte, keiner mit
  Treffpunkt in der eigenen Hälfte, 0 Numerik-Notbremsen, 0 Seitenfehler.

### Tests am Endstand 07efb75 (Kopie per `git archive`, einzeln nacheinander über node_lauf.sh)

| Test | Ergebnis | Laufzeit | Vergleich |
|---|---|---|---|
| mitteschuss.test.mjs | ALLE GRÜN 16/16 | 169 s | vorher 15/16 („Abspiele aus der Mittelzone“ 1) |
| vorwaerts.test.mjs (6 Spiele, 648 Drücke) | ALLE GRÜN 45/45 | 497 s | neu: Szenen Mittelfeld, Zonen, Abfangquote je Größe |
| penalty.test.mjs | ALLE GRÜN 27/27 | 155 s | P allein 24/24; neu 3 Prüfungen zum Zusammenspiel |
| challenge.test.mjs | ALLE GRÜN 26/26 | 8 s | wie vorher |
| vier.test.mjs | ALLE GRÜN 46/46 | 149 s | wie vorher |
| torliste.test.mjs | ALLE GRÜN 48/48 | 26 s | nach Anpassung (ohne: 46/48) |
| highlights.test.mjs | grün | 5 s | wie vorher |
| n11.test.mjs | FEHLER 23/24 | 274 s | dieselbe bekannte Zeile wie vorher (Mensch-Pässe abgefangen 9,44 %, 70,98 % beim Gemeinten) |
| n8_paesse.test.mjs | ALLE GRÜN 9/9 | 309 s | wie vorher |
| eckschraege.test.mjs | ALLE GRÜN 12/12 | 460 s | wie vorher |
| traumpass.test.mjs | FEHLER 18/21 | 308 s | dieselben drei bekannten Zeilen, gleiche Werte wie Teil K (6,34 / 55,2 % / 42,2 %) |
| einknopf_probe.mjs 6 | Tipps 365, Pässe 43, abgefangen 9,3 %, Gegentor ≤ 8 s 3, Schüsse 173, Tore 26 : 63, ohne Kick 37 | 152 s | K wie gebaut 405 / 45 / 6,7 % / 1 / 205 / 38 : 71 / 35 |

Prüfsummen (`richtung_probe` a1/b2, `dauer=1`, am Endstand): `vorwaerts=0` a1 0:5 `48af8ae235ddc63d`, b2 1:2 `ecaf4268419fdf48` (= Basis);
ALT_QS a1 4:3 `c303cb28dc66ed00`; ohne Schalter a1 3:2 `46def0197034d7d7`, b2 3:4 `9a25c55a1829d9f7` (= Teil K wie gebaut – die
Nacharbeit ändert nur den Kick-Knopf des Menschen).

Nicht geprüft: `keeper.test.mjs` (sechs Kindprozesse, laut Auftrag nicht gestartet), volle Suite, `magnet.test.mjs`; die Szene im
Browser mit `?vorZone=0` (deckt `vorwaerts.test.mjs` in Node ab); Spielgefühl mit echtem Daumen am Handy.

Neue URL-Schalter: `?vorZone=0` (Ersatzfolge wie beim Bau), `?vorSicherFl=` (Reserve der Pässe in den freien Raum); `?vorSicher=` hat
den neuen Standard 0,04.

