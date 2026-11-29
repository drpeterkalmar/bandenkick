# Bandenkick – Spielspaß-Ideen umgesetzt + Grafik verschönert (Job spielspass-bandenkick-n2-umsetzen-grafik), 29.11.2026

Auftrag (Peter, 28.11.): „Alles umsetzen, und die Grafik überall verschönern.“ Grundlage war die Spielspaß-Prüfung
`BERICHT_spielspass-bandenkick-n1.md` (Stand 0.13.1, Note 0,92, offen: D1/D2 = 0,5).
Version **0.14.1** (Etappe 1 war schon als 0.14.0 live). Live: https://drpeterkalmar.github.io/bandenkick/

## Was neu ist (Alltagssprache)

**Mehr Tiefe im Spiel**
- **Bonus-Stern:** Ab etwa 25 s Spielzeit schwebt ein goldener Stern in der Hälfte vor dem blauen Tor. Wer den Ball hindurchspielt, dessen
  nächstes Tor in den folgenden 20 s zählt doppelt. Danach kommt alle 35 s ein neuer Stern. Man muss also abwägen: Umweg mit Risiko oder
  direkt aufs Tor. Beim ersten Stern erklärt ein Banner die Regel. Oben im Spielstand läuft „★ Orange ×2 0:18“ mit.
- **Regel-Karten:** In der Mitte der 1. Halbzeit kommt der „Goldene Ball“: 25 s lang zählt jedes Tor doppelt, und der Ball leuchtet.
  Mit der 2. Halbzeit gilt „Bandentor ×2“, in der Mitte der 2. Halbzeit kommt wieder der Goldene Ball. So gibt es spätestens alle 60 s
  etwas Neues. Auch diese Regeln stehen im Spielstand.
- **Aufholen:** Liegt Orange 2 Tore hinten, spielt Blau etwas schwächer, ab 3 Toren eine ganze Stufe schwächer. Tore von Blau zählen dann
  nie doppelt. Holt Orange auf, spielt Blau wieder normal. Ein untätiger Spieler verliert weiterhin.
- **Lesbarkeit:** Lange Banner brechen im Hochformat um, statt abgeschnitten zu werden (auch im Training). Der Trickname rutscht nach
  unten, solange ein Banner läuft. Die Leiste „Ball in der Hand“ verdeckt weder die Regel-Zeile noch das Banner.

**Schönere Grafik**
1. Himmel mit **Wolkenlücken und blauem Himmel** statt grauer Decke, helle Wolkenränder.
2. **Wärmeres, kräftigeres Sonnenlicht**, Farben etwas lebendiger.
3. **Wolkenschatten** ziehen langsam über Rasen und Anlage (abends aus).
4. **Randlicht an den Leibchen** in der Mannschaftsfarbe: Die Figuren heben sich besser vom Rasen ab, auch klein im Querformat.
5. **Herbstblätter** wehen über den Käfig (ab mittlerer Grafikstufe).
6. **Wimpelketten** in Orange, Weiß, Blau und Gelb flattern auf den Netzen der Längsseiten. Die Kette auf der Kameraseite ist aus, sie
   verdeckt nie das Spielfeld.
7. **Staubwolke** bei harten Schüssen, Aufsetzern und Grätschen.
8. **Lichtring** in der Mannschaftsfarbe, der beim Tor aus dem Netz läuft.
9. **Siegesfeuerwerk**, solange nach einem Sieg der Knopf „Neues Spiel“ steht.
10. **Konfetti liegt 5 statt 9 s** (Richter fanden es zu lang liegend).
11. **Fan-Kamera der Wiederholung** steht höher: Sie zeigt nicht mehr nur die Bande (Richter-Hinweis aus n1).
Dazu gehören der goldene Stern mit Lichthof und Funkenkranz und der leuchtende Goldene Ball (Teil der Spielideen).

## A/B-Links

| Link | Was man sieht |
|---|---|
| https://drpeterkalmar.github.io/bandenkick/ | neu |
| …/?schoen=0 | Grafik wie 0.14.0 (ohne die 11 Verschönerungen) |
| …/?schoen=-blaetter,-wimpel | einzelne Teile aus (Namen: himmel, licht, wolken, randlicht, blaetter, wimpel, staub, torwelle, sieg, konfetti, replaykam) |
| …/?deko=0 | ganz alter Look ohne jede Deko (wie bisher) |
| …/?stern=0 · ?regelkarten=0 · ?aufholen=0 · ?trickplatz=0 | je eine Spielidee bzw. Reparatur aus |
| …/?stern=0&regelkarten=0&aufholen=0&trickplatz=0&schoen=0 | Spiel wie 0.13.1 |

## Spielspaß-Prüfung M1…D3 vorher / nachher

Gleiche Szenarien und Seeds wie n1 (Seed 7, G1 60 s, G2 150 s, G3 ganzes Spiel mit `?dauer=0.5` + Training + Sieg-Lauf `g3s`), Pixel 7
hoch und quer, echte Fingertipps. Richter: getrennte Vision-Agenten, die nur Bildbögen und Spur sehen. Sie bewerteten je Gruppe alt (0.13.1, Bögen
aus n1) und neu **blind als „Stand X/Y“** (Seiten je Gruppe vertauscht). Wert = Mittel zweier Richter, Gesamtwert je Punkt = bester Wert über die
Gruppen (M3 lässt sich nur in G3 zeigen).
G1/G2 = Runde 1 (R1/R2). G3 = Runde 2 (R3/R4) nach Reparatur zweier Lesbarkeitsfehler aus Runde 1.

| Punkt | vorher (n1, 0.13.1) | alt in dieser Runde | **nachher** | je Gruppe neu (G1 / G2 / G3) |
|---|---|---|---|---|
| M1 Eingabe wirkt | 1 | 1 | **1** | 1 / 1 / 1 |
| M2 Rückmeldung | 1 | 1 | **1** | 1 / 1 / 1 |
| M3 Sieg/Niederlage/Neustart | 1 | 1 | **1** | – / – / 1 |
| M4 kein Hänger | 1 | 1 | **1** | 1 / 1 / 1 |
| F1 auf einen Blick | 1 | 1 | **1** | 1 / 1 / 1 |
| F2 HUD am Handy | 1 | 1 | **1** | 1 / 1 / 1 (Runde 1: 0,75) |
| F3 Zustandswechsel | 1 | 1 | **1** | 0,75 / 0,75 / 1 |
| A1 Stil | 1 | 1 | **1** | 1 / 1 / 1 |
| A2 Lebendigkeit | 1 | 1 | **1** | 1 / 1 / 1 |
| A3 Saft | 1 | 1 | **1** | 1 / 1 / 1 |
| D1 Entscheidung 1. Minute | 0,5 | 0,5 | **1** | 1 / 1 / 1 |
| D2 Neues alle 1–2 min | 0,5 | 0,5 | **1** | 1 / 1 / 1 |
| D3 Grund weiterzuspielen | 1 | 1 | **1** | 0,25 / 0,5 / 1 |
| **Gesamt** | **0,92** | 0,92 | **1,00** | |

**Gate (alle M = 1, Gesamt ≥ 0,7, kein Punkt schlechter als vorher): bestanden.** In jeder Gruppe lag neu bei jedem Punkt gleich oder über
alt. G1: D1 0,25 → 1, D2 0,5 → 1, F3 0,5 → 0,75. G2: D1/D2 0 → 1, F3 0,5 → 0,75, M4 0,75 → 1. G3: D1/D2 0,5 → 1.
In Runde 1 von G3 gab ein Richter F2 = 0,5 für neu (Torwand-Meldungen hoch abgeschnitten, Abwurf-Leiste über der Regel-Zeile). Das ist
repariert (`?trickplatz`), danach gaben beide Richter F2 = 1.
Belege: neue Richter-Bögen `tests/spass/shots/N2_G{1,2,3}/richter/`, alte aus n1 `B_G1`, `A_G2`, `B_G3`. Den Richtern lagen sie als Kopien X/Y vor:
G1 X = alt, G2 X = neu, G3 Runde 1 X = alt, Runde 2 X = neu.
Läufe: `g1_n2`, `g2_n2`, `g3h_n2`, `g3q_n2`, `g3t_n2`, `g3s_n2` (Spur je `trace.json`).

Messgrößen der Ideen:
- **D1:** Der Stern erscheint bei 25 s Spielzeit (G1-Spur hoch und quer: Banner „★ Bonus-Stern“ vor 60 s). Der Test-Spieler macht den Umweg
  (Spur „Umweg zum Bonus-Stern“) und holt ihn (G2, G3). Beide Richter geben in allen Gruppen D1 = 1 (Ziel ≥ 0,75).
- **D2:** Neue Regel bei 25 s (Stern), 60 s (Goldener Ball), 120 s (Bandentor), 180 s (Goldener Ball), dazu alle 35 s ein Stern
  (Node-Test `n2.test.mjs`). Alle Richter D2 = 1 (Ziel ≥ 0,75).
- **Balance:** Der einfache Test-Spieler (G2, 150 s) spielte vorher 0:8 (hoch) und 2:5 (quer), im Ausgangslauf 2:5 und 0:8. Neu: **3:4 hoch**,
  **2:5 quer**. Ziel „höchstens 2 Tore Unterschied“: hoch erreicht, quer nicht ganz (3, vorher bis 8). Im Node-Selbstspiel (6 Spiele, 150 s):
  einfacher Skript-Spieler Ø Tordifferenz Blau−Orange −0,17 → −1,17. **Untätig verliert Orange weiter** (Ø 3,17 → 3,0, 0 von 6 Spielen
  gewonnen). Ballgefühl und Physik sind unverändert: 20 s Selbstspiel mit und ohne Sonderregeln laufen deckungsgleich (eigener Zufallsstrom).

## Messung „Mittelklasse-Android“ (perf_gate, CPU-Drosselung ×4, DPR 2,6, Metal headless, A/B im Wechsel, Median)

Vorher = Stand 0.13.1 (`/tmp`-Kopie von 979b93d), nachher = dieser Stand. Je Szene ≥ 10 s, 3 Runden, bei Ausreißern 5.

| Szene | Gerät | p50 vorher → nachher (ms) | p95 vorher → nachher (ms) | p95 Δ | Draw-Calls |
|---|---|---|---|---|---|
| Spiel Stufe 0 (niedrigste) | hoch | 3,7 → 3,9 | 4,8 → 5,0 | +4 % | 33 → 35 |
| Spiel Stufe 0 | quer | 3,6 → 4,0 | 5,1 → 5,2 | +2 % | 33 → 34 |
| Spiel Stufe 1 | hoch (5 Runden) | 4,1 → 4,2 | 5,2 → 5,3 | +2 % | 40 → 43 |
| Spiel Stufe 1 | quer | 4,2 → 4,2 | 5,9 → 5,3 | −10 % | 40 → 42 |
| Spiel Automatik | hoch | 5,2 → 5,3 | 6,6 → 6,7 | +2 % | 52 → 55 |
| Spiel Automatik | quer | 5,2 → 5,3 | 6,8 → 6,6 | −3 % | 52 → 54 |
| Menü | hoch/quer | 16,6 → 16,6 | 18,7 → 18,7 | ±0 % | 41 → 44 |
| Wiederholung | hoch | 3,0 → 3,1 | 3,7 → 3,8 | +3 % | 31 → 34 |
| Wiederholung | quer (5 Runden) | 3,2 → 3,3 | 3,9 → 4,0 | +3 % | 38 → 40 |
| Training | hoch | 3,1 → 3,2 | 4,0 → 4,0 | ±0 % | 64 → 67 |
| Training | quer | 3,1 → 3,0 | 3,9 → 3,8 | −3 % | 65 → 67 |

Budget p95 ≤ +10 %: **eingehalten** (höchstens +4 %). Erste Läufe mit 3 Runden zeigten einmal +15 % (Stufe 1 hoch) und +11 % (Wiederholung
quer). Die Nachmessung mit 5 Runden ergab +2 % bzw. +3 %, es war also Hintergrundlast. Die niedrigste Stufe bleibt gleich (Blätter und Staub
sind dort aus, die Auto-Drosselung „Deko schlank“ schaltet sie ebenfalls ab).
**Ladegröße:** keine neuen Dateien und Bilder, nur Code: **+15 KB gzip** (Summe aller src/css/html gzip-9: 407 → 423 KB). Keine externen
Anfragen, offline-fähig. Das Ladegrößen-Feld von perf_gate schwankt auf beiden Seiten (2,2–3,7 MB), je nachdem, ob die Umgebungs-HDR schon
im Messfenster liegt. Für den Vergleich gilt deshalb die Dateisumme.
Ressourcen: keine Echtzeit-Schatten, kein Vollbild-Effekt neu. Alles läuft in der vorhandenen Spielschleife (versteckter Tab = Pause).
„Bewegung reduzieren“ hält Blätter, Wimpel und Stern an, und das Feuerwerk blinkt nicht. Jedes Teil kostet höchstens 1 Draw-Call und ist nur
sichtbar, solange es etwas zeigt. Messdaten: `tests/perf/2026-11-29_n2_*.json`.

## Collagen vorher/nachher
`tests/shots/deko/vergleich_n2_{menu,spiel,jubel,replay,tor,sieg,training}.jpg` (je hoch + quer). Der Ist-Rundgang vorher mit Menü, Szenen,
Tor und Sieg liegt in `tests/shots/deko_raw/n2vorher` (nicht im Repo), erzeugt mit `tests/deko_shots.py` und
`tests/spass/werkzeug/schoen_bild.py --wurzel <alter Stand>`.

## Weggelassen oder anders gelöst (mit Grund)
- **„Wagnis-Schuss“ durch langes Halten des Kick-Knopfs (Idee 1 aus n1):** nicht gebaut. Peters stehende Vorgabe lautet „keine Drück-Dauer-
  Steuerung, kein Aufladen/Halten“. Ein Fernschuss-Bonus fiel ebenfalls weg, weil der Kick aus dem Mittelfeld auf Peters Wunsch (n17) flankt.
  Als Ersatz für die Entscheidung in der ersten Minute kam der Bonus-Stern (gleiche Messgröße D1, erreicht).
- **„Einsteiger-Gegner im ersten Spiel“ (Teil von Idee 3):** nicht gebaut, das Aufholen deckt es ab. Peter hat die Bot-Stufen abgenommen,
  deshalb greift nur ein Gummiband bei Rückstand.
- **Grafik:** Bloom, SSAO und Echtzeit-Schatten habe ich bewusst nicht erweitert (Budget). Blätter und Staub gibt es auf der niedrigsten
  Stufe nicht.

## Noch offen (von Richtern genannt, nicht neu durch diesen Job)
- Das Tempo im Tor-Banner weicht manchmal von der Zahl in der Wiederholung ab (z. B. 84 gegen 93 km/h), in alt und neu.
- Manche Überblend-Bilder der Wiederholung wirken grau oder milchig, in alt und neu (n1: gewollte Abblende, ≤ 0,11 s).
- Die Test-Abkürzungs-Tore im Lauf g3s heißen „Eigentor“, weil der Test-Schuss keinen Schützen hat. Das betrifft nur den Test, nicht das Spiel.
- Die Torwand ist im Hochformat klein (ein Richter).

## Tests
- Node: `n2.test.mjs` neu (16/16, in `npm test` aufgenommen), dazu `rules`, `n17`, `stumm`, `challenge`, `replay`, `kino`, `avatar` grün.
  Selbstspiel `tests/node/n2_probe.mjs`.
- Browser: `tests/smoke.py` RAUCHTEST GRÜN (hoch/quer/Desktop, 0 Fehler, Ton aus). `tests/spass/werkzeug/banner_check.py` GRÜN (der alte
  Vergleichsfall nutzt jetzt auch `&trickplatz=0`). Alle Spielspaß-Läufe ohne Seitenfehler.
- **Live:** 0.14.1 (Build 58be670cd2) = lokal, HTTP 200. `tests/test_live.py` LIVE GRÜN (PWA, offline, 0 Fehler).
- Werkzeuge neu: `tests/spass/werkzeug/sonder_bild.py`, `schoen_bild.py`, `n2_collage.py`.

SCHOEN-ERGEBNIS: spiel=bandenkick note_vor=0.92 note_nach=1.00 gate=ja version=0.14.1 ideen_umgesetzt=3 verschoenerungen=11 p95_delta=+4%

## Abschluss
Bandenkick hat neue Spielideen und eine schönere Grafik (Version 0.14.1, live).
Neu im Spiel: ein goldener Bonus-Stern. Wer den Ball hindurchspielt, bekommt fürs nächste Tor doppelte Punkte.
Dazu kommen Regel-Karten („Goldener Ball“, „Bandentor ×2“), so passiert etwa jede Minute etwas Neues.
Liegt Orange 2 Tore hinten, spielt Blau etwas schwächer. Der einfache Test-Spieler verlor so nur noch 3:4 statt 0:8.
Grafik: blauer Himmel mit Wolkenlücken, wärmeres Licht, ziehende Wolkenschatten, Wimpel, Herbstblätter, Staub, Lichtring beim Tor und Feuerwerk beim Sieg.
Die Spielspaß-Note stieg von 0,92 auf 1,00 (alle 13 Punkte voll), das Gate ist bestanden.
Am Handy-Profil wurde das Spiel höchstens 4 % langsamer (Grenze 10 %), die Ladegröße wuchs nur um 15 KB.
Alter Look zum Vergleich: ?schoen=0, alte Regeln: ?stern=0&regelkarten=0&aufholen=0.
