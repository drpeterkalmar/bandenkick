# Wunsch 09.12.2026 – Teil P: Penalty-Schießen bei Unentschieden (Arbeitsnotiz)

Auftrag: `pedidos/wunsch-0912.md`, Abschnitte „Regeln für beide“ und „P“. Zweig `w4-penalty`, Arbeitsbaum `bandenkick-p`.

## Plan
- P1 Simulation + Node-Tests: `src/sim/penalty.js` (Entscheidung als reine Funktion, Schützen-Folge, ein Versuch,
  Ablauf im Spiel), kleine Einhängepunkte in `rules.js` (Phase `penalty`, `startPenalty`, `finish` mit `pen`),
  `step.js` (eigener Takt), `bots.js`/`akro.js` nur wo nötig; Werte in `params.js` nach `golden: 0, …`.
- P2 Übungen `penalty` und `tw_penalty` in `challenges.js` mit demselben Versuch (PenaltyVersuch) im selben Takt.
- P3 Browser: Anzeige (eigene Datei), Kamera, Steuerung, `?penaltytest=1` / `__game.penalty()`, Rauchtest, drei Fotos.

## Stand

### P1 Simulation (Zwischenstand 09.12. abends)
- `src/sim/penalty.js`: `penaltyStand` (reine Entscheidung: läuft / entschieden / Los), `schuetzenFolge` (Feldspieler der Reihe
  nach, Tormann zuletzt), `PenaltyVersuch` (Aufstellung, Ansage, Freigabe, 8 s, Ende mit Grund: tor, abgewehrt, gehalten,
  pfosten, vorbei, aus, zeit, nachschuss), `PenaltySchiessen` (Ablauf im Spiel), `heberPlan` (Lupfer über den Tormann).
- Einhängepunkte: `rules.js` (Phase `penalty`, `startPenalty`, `finish` mit Penalty-Stand, keine Müdigkeit, niemand anspielbar,
  kein Abschirmen gegen die Hände), `step.js` (eigener Takt in `stepMatch`, `C.takt` in `stepChallenge`), `bots.js` nur
  Tormann-Teil (geführter Ball ist kein Schuss, Abstand `penRausAbst`, `humanKeeper` mit wählbarer Stufe, `airCheck` auch im Penalty).
- Bot-Schütze: vorhandene Angriffslogik plus je Versuch eine Variante aus dem Spiel-RNG (direkt, Distanzschuss, umspielen, Heber).
- Tormann-Stufe im Penalty `penTormann: 3`, wenn der Mensch schießt `penTormannMensch: 2.25`.
- Test `tests/node/penalty.test.mjs` (24 Prüfungen). Gemessen mit 200 Seeds: 24/24 grün, Bot gegen Bot 607/1364 = 44,5 %,
  Skript-Schütze 131/158 = 83 %, untätiger Mensch im Tor 74/158 = 47 %, längster Versuch 4,15 s, kein Hänger.
- Prüfsummen `richtung_probe` a1/b2 unverändert (mit und ohne `?penalty=0`).
- `challenge.test.mjs` 26/26 grün, `vier.test.mjs` 46/46 grün.
- `keeper.test.mjs`: nicht zu Ende gelaufen (Zeitlimit 280 s). Er startet seine Proben gleichzeitig als Kindprozesse, das ist
  unter der Last-Regel (ein Node-Prozess zur selben Zeit) nicht erlaubt. Ersatz: Vergleich einer Probe alt/neu nacheinander.

### P2 Übungen
- `penalty` (Schütze, Bot-Tormann Stufe 2) und `tw_penalty` (Mensch im Tor, Bot-Schütze Stufe 1) in `challenges.js` als
  `PenaltyUebung` mit demselben `PenaltyVersuch` im selben Takt. Skript-Spieler: 3 Sterne in 10/12 Seeds (beide).

### Weitere Tests (nacheinander, je ein Node-Prozess über `node_lauf.sh`)
- `highlights.test.mjs`: grün („Highlights grün“, exit 0, 78 s).
- `keeper.test.mjs`: als Kopie ohne den parallelen Abschnitt 5 (Abschnitte 1–4, 6, 7 in einem Prozess): 14/14 grün in 44 s.
  Abschnitt 5 (CPU-Tormann je Stufe, sechs Kindprozesse) nicht gelaufen. Die Tormann-Änderungen in `bots.js` greifen nur in der
  Phase `penalty`, die Prüfsummen der Bot-Spiele sind unverändert.

### P3 Browser
- `src/ui/penalty_anzeige.js` (neu): Anzeige oben in der Mitte (hoch unter der Spielstand-Leiste), je Mannschaft eine Reihe großer
  Punkte (grün ✓ Tor, rot ✕ verschossen, leerer Ring offen; ab 7 Runden die letzten 5 und „…“), ▶ vor der Mannschaft, die schießt,
  Schütze (Tiername) mit Restzeit als Zahl und schrumpfendem Balken, nach dem Versuch das Ergebnis, am Schluss „Orange gewinnt!“.
  Stil steckt in der Datei (kein Eingriff in `css/`). Im Penalty-Schießen weicht das Banner quer auf 52 % Höhe aus, die
  Schuss-Info oben links ist ausgeblendet, in Wiederholungen ist die Anzeige verborgen.
- `src/main.js` (kleine Einhängepunkte, abseits der Highlight-Zeilen): Import; `penAnzeige()` und `penaltyStart()` vor
  `keeperMode()`; `keeperMode()` gibt die Torwart-Knöpfe (Fangen/Hechten) auch im Penalty-Schießen; am Ende der Ereignis-Kette
  Banner zu Start und Ergebnis sowie die Schlusszeile „Orange gewinnt 2 : 2 (3 : 2 n. P.)“; je Bild `update`;
  `__game.penalty()`; `__game.autoplay()` nimmt im Penalty-Schießen den Skript-Schützen `penalty_spiel`; `?penaltytest=1`.
- Kamera unverändert: Der Blickpunkt mischt Ball und gesteuerten Spieler, und der Mensch ist im Penalty immer Schütze oder Tormann.
  Der Rauchtest prüft das mit Stichproben (Bildposition von Ball, Schütze, Tormann) in beiden Formaten.
- `tests/penalty_rauch.py` (neu): Rauchtest mit einem Seitenaufruf, drei Fotos nach `tests/shots/penalty/` (nicht im Repo),
  Schritte wählbar (`spiel`, `uebung`, `menue`).
- Anzeige nur im laufenden Spiel (`mode === 'play'`), sonst lag sie über Trainings-Menü und Hinweiskarte (im ersten Lauf gesehen).
- Browser-Läufe (über `browser_lauf.sh`, SwiftShader, Seite 844×390 bzw. 390×844, Seitenaufruf 11–12 s):
  1. alle Schritte: alles grün bis auf die Menü-Prüfung (Fehler im Test: die Trainings-Liste entsteht erst beim Öffnen);
  2. und 3. nur `menue` nach der Korrektur: grün;
  4. Endstand, alle Schritte: 17/17 grün in 379 s, 0 Seitenfehler. Penalty-Schießen mit 6 Versuchen, Blau gewinnt 2 : 3,
     Banner „Blau gewinnt 0 : 0 (2 : 3 n. P.)“, im Spielstand „Abpfiff · Niederlage“, Kamera 374/374 Stichproben im Bild
     (quer 143, hoch 231), `__game.penalty()` startet neu, beide Übungen laufen, beide im Trainings-Menü mit Hinweiskarte.
- Prüfsummen am Endstand: a1 → 0:5 `48af8ae235ddc63d`, b2 → 1:2 `ecaf4268419fdf48` (wie vorher).

### README-Vorschlag
Steht es nach der 2. Halbzeit unentschieden, entscheidet ein Penalty-Schießen wie im Eishockey: Abwechselnd läuft je ein Spieler
mit dem Ball von der Mittellinie allein auf den Tormann zu, hat 8 Sekunden und keinen Nachschuss. Nach 3 Runden geht es bei
Gleichstand im Sudden Death weiter; die Tore zählen nicht zum Spielstand („Orange gewinnt 2 : 2 (3 : 2 n. P.)“). Schießt deine
Mannschaft, steuerst du den Schützen, sonst stehst du im Tor – im Training üben „Penalty“ und „Penalty halten“ genau das
(`?penalty=0` = Unentschieden wie früher).
