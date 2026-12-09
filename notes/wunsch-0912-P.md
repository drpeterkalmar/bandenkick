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
