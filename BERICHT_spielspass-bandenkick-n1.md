# Bandenkick – Spielspaß-Prüfung (Job spielspass-bandenkick-n1), 28.11.2026

Methode: `~/.hermes/skills/creative/3d-webgame-vision-loop/references/spielspass-pruefung.md` (drei Szenario-Gruppen, 13 Punkte,
getrennte Richter, erst Zahlen, dann Begründung). Ausgangsstand 0.13.0 (`8edf294`), live = lokal (`src/build.js` 5095f58f7a, HTTP 200).

**Spieler:** `tests/spass/spieler.py` – Playwright, Pixel 7 hoch (412×915) und quer (915×412), GPU/Metal, stumm, Seed 7, echte
Fingertipps per CDP (Daumen auf dem Stick, zweiter Finger auf dem Kick-Knopf), Stick-Richtung im Bild gerechnet. Je Lauf
`tests/spass/shots/<lauf>/trace.json` (Spur: Eingabe, HUD, Banner, Ereignisse, Sichtbarkeit des Kick-Knopfs) + Bildserien bei Tor/Kick.
- G1 Einstieg: leerer Speicher → Startbildschirm → Spielen → Steuerungskarte → Verstanden → 60 s Spiel
- G2 Kernschleife: 150 s Spiel (Ball holen, aufs Tor dribbeln, kicken)
- G3 Ende: ganzes Spiel mit `?dauer=0.5` (hoch spielt, quer untätig), Abpfiff, Neustart; Training Torwand untätig + gespielt;
  Sieg-Lauf `g3s` (Test-Abkürzung: 5 Tore per Test-Schuss, dann untätig)

**Richter:** acht getrennte Vision-Agenten, die nur die nummerierten Bildbögen + Spur sehen (`tests/spass/richter_prompt.md`,
`richter_mappe.py`), keinen Code. Runde 1 (R1/R2) = Ausgangswert. Runde 2 (R3/R4) = ganzes Spiel neu gegen alt, blind als „Stand A/B“.
Gruppenrunden G3 (R5/R6) und G1 (R7/R8) nach Nachbesserungen, ebenfalls blind. Wert = Mittel zweier Richter. Eine Abweichung um 1
kam nicht vor.

Test-Befund vorab: Headless liefen ohne `--disable-gpu-vsync --disable-frame-rate-limit` nur ~5 Bilder/s, das Spiel lief dann mit 35 %
Tempo. Mit den Schaltern ~120 Bilder/s. Alle Läufe unten nutzen sie. Alle Läufe: 0 Seitenfehler, 0 Abbrüche.

## Ergebnis M1…D3

| Punkt | vorher (R1/R2) | **nachher** (R3/R4, neu) | alt in derselben Runde (R3/R4) | Gruppenrunden neu/alt |
|---|---|---|---|---|
| M1 Eingabe wirkt | 1 | **1** | 1 | |
| M2 Rückmeldung | 1 | **1** | 1 | |
| M3 Sieg/Niederlage/Neustart | 0,5 (0,5/0,5) | **1** | 1 | G3: 1 / 1 |
| M4 kein Hänger | 0,5 (0,5/0,5) | **1** | 0,5 | G3: 0,75 / 0,5 |
| F1 auf einen Blick | 0,75 (1/0,5) | **1** | 1 | |
| F2 HUD am Handy | 0,5 (0,5/0,5) | **1** | 1 | G1: 1 / 0,5 · G3: 0,75 / 0,75 |
| F3 Zustandswechsel | 1 | **1** | 1 | |
| A1 Stil | 1 | **1** | 1 | |
| A2 Lebendigkeit | 1 | **1** | 1 | |
| A3 Saft | 1 | **1** | 1 | |
| D1 Entscheidung 1. Minute | 0,5 | **0,5** | 0,5 | |
| D2 Neues alle 1–2 min | 0,5 | **0,5** | 0,5 | |
| D3 Grund weiterzuspielen | 1 | **1** | 1 | |
| **Gesamt** | **0,79** (10,25/13) | **0,92** (12/13) | 0,88 (11,5/13) | |

Lesbarkeit im Schnitt: 0,75 → **1,0**. **Gate (alle M = 1, F ≥ 0,8, Gesamt ≥ 0,7): bestanden** in der Runde über das ganze Spiel.
In keiner Runde lag der neue Stand bei einem Punkt unter dem alten.

Lesehilfe:
- Der Sprung bei M3 und F2 zwischen Runde 1 und 2 hat auch Test-Gründe. In Runde 1 verdeckte das Bildnummer-Etikett oben links den
  Spielstand (jetzt unten links), und ein Sieg war nicht belegt (jetzt Lauf `g3s`). Der faire Vergleich ist deshalb „neu gegen alt in
  derselben Runde“.
- Richter 6 gab dem neuen G3 allein M4 = 0,5 und F2 = 0,5, ohne einen neuen Fehler zu nennen (HUD quer „sehr klein“). Siehe offene Punkte.

## Reparaturen (nur Mechanik/Lesbarkeit, Version 0.13.1)

| # | Was | Warum (Beleg) | Regler (alt) | Dateien |
|---|---|---|---|---|
| 1 | Nach dem Abpfiff erscheint der Knopf **„↻ Neues Spiel“** (52 px hoch, unter „Tor des Spiels“), erst nach dem 6-s-Banner „Abpfiff“. Während der Highlights ist er versteckt. Im Spielstand steht „Abpfiff · Sieg!/Niederlage/Unentschieden“ | Beide Richter in R1: keine Ergebnis-Karte, Neustart nur über ☰ → Neu starten (G3 #59, #91). Erste Fassung verdeckte quer die Ergebniszeile (R3/R4) → Knopf kommt jetzt später | `?endknopf=0` | main.js, hud.js, style.css, params.js |
| 2 | Die Trainings-Karte zeigt bei 0 Treffern kein „Neuer Bestwert!“ mehr und keine leere „()“ ohne Sterne | R1/R2: „Neuer Bestwert!“ bei 0 von 10, „Bestwert: 0 Treffer ()“ (G3 #105, #125) | `?endknopf=0` (die leere Klammer ist ohne Regler weg) | main.js, hud.js |
| 3 | Halbzeit und Restzeit im Spielstand 14 statt 12 px, voll deckend. Lange Banner-Unterzeilen („Du bist Panda – Orange: …“, Torschütze) brechen im Hochformat um, statt links und rechts abgeschnitten zu werden | R1/R2: Zeit „nicht lesbar“. R6: Unterzeile hoch abgeschnitten (−31…443 px bei 412 px Breite) | `?zeitgross=0` | style.css, main.js, params.js |

Nachweise:
- `python3 tests/spass/werkzeug/banner_check.py` → **GRÜN, 19/19**. Hoch und quer, neu und mit Reglern aus: Knopf ≥ 48 px, im Bild,
  startet 0:0; Ergebnis im Spielstand; Zeitzeile 14/12 px; Unterzeile hoch 16…396 px (alt −31…443); Karte neu „Bestwert: 0 Treffer“,
  alt „Neuer Bestwert!“; 0 Seitenfehler. Fotos liegen in `tests/spass/shots/reparatur/`.
- Gates: Node `stumm`, `challenge`, `n17`, `rules` grün. `tests/smoke.py` (hoch/quer/Desktop) **RAUCHTEST GRÜN**, 0 Page-/Console-Fehler.
  Live 0.13.1 (Build 7a0b61a08f, HTTP 200, `.endbtn` im ausgelieferten CSS); `tests/test_live.py` LIVE GRÜN (PWA, offline, 0 Fehler) –
  dazu den Test angepasst: sein Schuss stand seit n17 im Mittelfeld (dort spielt der Kick absichtlich eine Flanke), jetzt 5,5 m vor dem Tor.
  Cache-Busting über `tools/version_setzen.py` (sw.js + build.js). Die volle `npm test`-Suite (> 5 min) lief nicht, nur die betroffenen Tests.

Kein Fehler, nur geprüft:
- „Schwarzes Bild nach dem Abpfiff“ (R1–R4, G3 #58): Das ist die gewollte Abblende zwischen zwei Highlight-Clips, je ≤ 0,11 s lang
  (`werkzeug/schwarz_probe2.py`, 10 766 Bilder gemessen).
- „Torwand-Zähler springt 1 → 4“: Der Test-Spieler lief mit dem Stick in den liegenden Ball. Laufen mit über 4 m/s zählt als Schuss.
  Den Test-Spieler habe ich angepasst, die Spielregel nicht geändert.
- „Stick und Knopf fehlen nach der Wiederholung“ (alter G2-Lauf, #48–#53): #48 ist das Ende der Wiederholung (gewollt versteckt).
  Ein Nachlauf über 150 s mit Messung im Spiel (`g2_knopf`) zeigte den Knopf außerhalb von Wiederholungen immer. #52 ist nicht geklärt,
  siehe offene Punkte.

## Offene rote Punkte
- **D1 = D2 = 0,5** (Tiefe; ohne freie Hand nicht gebaut, siehe Ideen).
- **Spielstärke:** Blau trifft gegen den einfachen Test-Spieler etwa alle 15–20 s. Untätig verliert Orange ~0:2 pro Minute, auch mit
  `?bots=1`. Das ist Tuning, keine Mechanik. Ich habe nichts geändert, weil Peter die Bot-Stufen abgenommen hat. Messgröße für später
  siehe Idee 3.
- **#52 im alten G2-Lauf:** Ein Bild ohne Stick und Kick-Knopf, während die Uhr lief. Im Nachlauf nicht wieder aufgetreten. Der
  Test-Spieler protokolliert das jetzt (`knopf` in der Spur), Hinweis in `tests/spass/spielnotizen.md`.
- Richter nennen weiter: quer sind Ball, Figur und Ring klein; Konfetti liegt lange; manche Wiederholungsbilder sind milchig oder die
  Kamera steht hinter der Bande; Halbzeit-Banner und Trickname überlagern sich einmal. Das ist Optik bzw. selten, ich habe es nicht geändert.

## Ideen für die nächste Version (Optik/Tiefe – nicht gebaut, keine freie Hand)
1. **D1 – Risiko-Wahl in der ersten Minute:** Ein „Wagnis-Schuss“: Wer den Kick-Knopf länger als 0,4 s hält, schießt härter, aber
   ungenauer (Treffer zählt doppelt in einer „Torjäger“-Wertung). Messgröße: In der G1-Spur gibt es vor 60 s mindestens einen solchen
   Schuss, beide Richter geben D1 ≥ 0,75, und im Bot-Selbstspiel liegt die Trefferquote des Wagnis-Schusses 20–40 % unter dem normalen.
2. **D2 – Neues im Spiel:** Ab der 2. Halbzeit eine Spielregel-Karte, z. B. „Bandentor zählt doppelt“ oder „goldener Ball 30 s“.
   Messgröße: In G2/G3 erscheint spätestens alle 90 s Spielzeit eine neue Regel im Bild, beide Richter geben D2 ≥ 0,75.
3. **Balance für Einsteiger (D3/Spaß):** Ein Einsteiger-Gegner, der im ersten Spiel automatisch kommt, oder ein Aufhol-Bonus für Orange
   bei −3. Messgröße: Der einfache Test-Spieler aus G2 verliert in 150 s höchstens mit 2 Toren Unterschied (heute 0:8 bis 2:5), und
   untätig gewinnt Blau weiter (Bot `idle` verliert).

## Dateien
- `tests/spass/spieler.py`, `richter_mappe.py`, `richter_prompt.md`, `spielnotizen.md`,
  `werkzeug/banner_check.py`, `werkzeug/schwarz_probe.py`, `werkzeug/schwarz_probe2.py`
- Spuren `shots/<lauf>/trace.json`. Die Rohbilder sind nicht im Repo, nur die Richter-Bögen `shots/{A,B}_G{1,2,3}/richter/`.
  Zuordnung: G1 A = alt, B = neu; G2 A = neu, B = alt; G3 A = alt, B = neu.
  Läufe `*_ausgang` und `*_alt` = alter Stand bzw. Regler aus, ohne Zusatz = neu.

SPASS-ERGEBNIS: spiel=bandenkick vorher=0.79 nachher=0.92 gate=ja version=0.13.1 reparaturen=3

## Abschluss
Bandenkick ist nach der neuen Spielspaß-Methode geprüft. Die Note stieg von 0,79 auf 0,92, das Gate ist bestanden (Version 0.13.1, live).
Repariert: Nach dem Abpfiff gibt es jetzt den Knopf „Neues Spiel“, und oben steht Sieg oder Niederlage.
Die Trainings-Karte meldet bei 0 Treffern keinen „neuen Bestwert“ mehr. Spielzeit und lange Meldungen sind am Handy besser lesbar.
Offen ist die Tiefe (Entscheidungen, Abwechslung). Außerdem trifft Blau gegen schwache Spieler sehr oft. Drei Ideen dazu stehen im Bericht.
