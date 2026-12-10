# Wunsch 09.12.2026 – Teil F: mehr Teamfarben, wählbar oder Zufall

Peter (09.12.2026): „Und mehr Teamfarben wählbar oder zufall.“
Zweig `w8-farben`, Arbeitsbaum `bandenkick-f` (Basis: `wunsch-0912` mit P und H zusammengeführt, bd08b9c).

## Etappen
- F1 Palette als eine Quelle, alle festen Stellen umgestellt, Standard unverändert Orange/Blau – erledigt
- F2 Wahl im Menü und am Startbild, Zufall, Paar-Prüfung – erledigt (Browser-Prüfung in F4)
- F3 Tor-Liste Spielzeit m:ss statt Minute (eigener Commit) – erledigt
- F4 Browser-Fotos – erledigt: Lauf 1 (menue, spiel, zufall), Lauf 2 (nah Gelb/Schwarz, alt), Lauf 3 (nah Blau/Schwarz) grün

## F1: eine Quelle `src/render/teamfarben.js`
- Palette (8 Farben): Orange, Blau, Rot, Gelb, Violett, Pink, Weiß, Schwarz. Je Farbe: `leib` (Leibchen 3D), `hell` (Konfetti),
  `fahne` (Startbild-Wort, Penalty-Fähnchen, Torwelle), `text` (Spielstand, Tor-Liste), `nameText` (Schütze in der Tor-Liste),
  `glow` (Tor-Banner), `kontur` (nur Schwarz: heller Schein, sonst auf dunklem Grund unsichtbar); abgeleitet `nummer`
  (Rückennummer weiß, auf Gelb/Weiß dunkel) und `auf` (Schrift auf der Farbe, Knopf „Neues Spiel“).
- Orange/Blau tragen genau die Werte von vorher (Test prüft jeden Wert). Kleine Abweichungen im Standard: Siegesfeuerwerk nimmt
  0xff6a13 statt 0xff7a1a (einer von fünf Farbtönen), Kapsel-Rückfallfigur des Menschen (`?figur=kapsel`) ebenso.
- Grün fällt weg: gegen die helle Rasenfaser nur CIEDE2000 19 (Grenze 30), jedes kräftige Grün zwischen 14 und 26.
  Gelb ist Goldgelb (0xffc000), sonst zu nah an den hellgrün-gelben Tormann-Handschuhen (0xffcf0f: 19, jetzt 24, Grenze 22).
- Lebende Felder `TEAM_COLORS`, `TEAM_NAMES`, `AKTIV` (in place geändert; avatars.js exportiert dieselben Felder weiter) →
  alle bisherigen Leser (`TEAM_NAMES[e.team]` in main.js, Fan-Edit, Penalty-Anzeige) zeigen die laufende Paarung ohne Umbau.
- CSS-Variablen `--t0-…`/`--t1-…` (text, name, fahne, bg, glow, kontur, auf, rand) am `<html>`; css/style.css und torliste.js
  lesen nur noch diese (keine festen Farbwerte mehr, auch keine Rückfallwerte).
- `beiFarbwechsel(fn)`: schoen.js färbt Wimpel und Siegesfeuerwerk um; deko.js holt die Konfetti-Farben je Tor neu.
- Umgestellte feste Stellen: avatars.js (TEAM_COLORS/NAMES, Rückennummer-Helligkeit als Uniform `uNumF`), actors.js (Vorgabe der
  Kapsel), main.js („Du bist …“, Kapseln, „★ Stern für …“, Kapseln beim Ordnen umfärben), hud.js (Spielstand, Startbild-Zeile),
  sonder.js (Regel-Zeile), deko.js (`TEAM`), schoen.js (Wimpel, Torwelle, Feuerwerk), penalty_anzeige.js (`FARBE`, Rand für dunkle
  Farben), torliste.js (Farben der Zeilen), css/style.css (Spielstand, Regel-Zeile, Tor-Banner-Leuchten, Knopf „Neues Spiel“).
- Bleibt fest: Trainings-Hütchen (training.js, Auftrag), Ballmaschinen-Rad, Taschen/Flaschen der Umgebung, Bandenwerbung.

## F2: Wahl am Startbild und im Pause-Menü (`src/ui/farbwahl.js`, Einhängepunkte in main.js)
- Je Karte zwei Reihen „Meine Farbe“ und „Gegner“: 8 Farbpunkte + 🎲 (Zufall), je 48 × 48 px, gewählt = weißer Ring mit ✓,
  unzulässige Gegner ausgegraut und durchgestrichen. Wählt man eine eigene Farbe, die den Gegner ausschließt, springt der Gegner
  auf einen passenden (erst Blau, dann Orange, dann die Liste).
- Startbild: Zeile „4 gegen 4 im Käfig – Orange gegen Blau“ zeigt die Wahl (🎲 Zufall); quer am Handy steht die Wahl rechts neben
  Titel und Knöpfen (Raster), hoch darunter. Pause-Menü: vor der Zeile „Training“, Hinweis „Neue Farben ab dem nächsten Spiel“.
- Gespeichert in `localStorage bk_farben` ({mein, gegner}, je Farbe oder 'zufall'); URL `?farben=rot,blau`, `?farben=zufall`,
  `?farben=rot` (= Rot gegen Zufall); unbekannte Namen (z. B. gruen) → gespeicherte Wahl. `?farbwahl=0` = keine Wahl, Orange/Blau.
- Gewürfelt wird nur beim neuen Spiel (`startPlay(true)`, Übung, erstes Spiel beim Laden), nie zur Halbzeit oder nach Toren; Strom
  `farbRng(seed, nr)` (FNV + mulberry32, mit `?seed=` reproduzierbar, sonst Math.random), nie `game.rng`.
- Tests im Browser: `__game.farben()` (laufende Paarung, Namen, Leibchen, Wahl, Zustand der Punkte), `__game.farbWahl({mein, gegner})`.

## F3: Tor-Liste zeigt die Spielzeit m:ss (Entscheidung des Auftraggebers)
- `src/ui/torliste.js`: `spielzeit(t)` → „1:05“ (gespielte Zeit seit dem Anstoß wie `rules.clock`), Spalte 3,1 em breit; die
  Vorlesehilfe nennt die Zeit („Tor 2 (1:29): …“). `src/main.js` `tlEintraege`: Feld `t` = Spielzeit des Tors aus `rules.goals`
  (die Simulation bleibt unberührt, `minute` aus highlights.js bleibt im Eintrag); `__game.torliste()` meldet zusätzlich `uhr`.
- `tests/node/torliste.test.mjs`: zwei neue Zeilen (Format, zwei Tore derselben Minute unterscheidbar) → 50/50 grün (vorher 48/48).

## Prüfung (Paar und Einzelfarbe)
- Abstand CIEDE2000 auf den Leibchenfarben (sRGB → CIELAB D65), Rot-Grün-Schwäche nach Machado/Oliveira/Fernandes 2009
  (Protanopie und Deuteranopie, das schlechtere zählt), Helligkeit |ΔL*| gemeldet.
- Paar zulässig: normal ≥ 32 und Rot-Grün ≥ 18. Einzelfarbe: gegen Rasen (0x2f6a22, 0x5f9a3a) ≥ 30, gegen Tormann-Handschuhe
  (0xe8ff6a) ≥ 22. Fell nur gemessen (schon Orange steht am Fuchs bei 7): schwach bei Weiß (Hase, Panda, Pinguin-Bauch) und
  Schwarz (Panda, Pinguin-Rücken) – bewusst drin gelassen (Peters Liste), Rückennummer bleibt lesbar.
- Gesperrt (7 von 28): Orange/Rot, Orange/Gelb, Blau/Violett, Blau/Pink, Rot/Pink, Gelb/Weiß, Violett/Pink. Orange/Blau 54/61.
  Schwarz ist leicht warm (0x221e1c), weil ein neutrales Schwarz unter dem blauen Himmelslicht marineblau wirkte (Foto, Lauf 2).

## Tests
- `tests/node/teamfarben.test.mjs` (neu): 41/41 grün (Palette, CIEDE2000-Prüfwerte, Rasen/Tormann, Paar-Tabelle, Zufall 4000
  Ziehungen, Seed-Folge, URL/Speicher, Namen in Texten, Hörer, Rückkehr zum Standard, Suche nach festen Farben/Namen).
- `tests/node/torliste.test.mjs`: 50/50 grün (mit den zwei neuen Zeilen zu m:ss).
- Vergleichswerte (Simulation unverändert): `richtung_probe.mjs a1 dauer=1` → 0:5, `48af8ae235ddc63d`; `b2 dauer=1` → 1:2,
  `ecaf4268419fdf48` – beide wie verlangt.
- Browser: `tests/w8_farben.py` (Schritte menue, spiel, zufall; eigener Aufruf alt = ?farbwahl=0) – siehe unten.

## F4: Browser (`tests/w8_farben.py`, SwiftShader über browser_lauf.sh, 844×390 bzw. 390×844, dpr 1)
Lauf 1 (`menue spiel zufall`, ein Seitenaufruf, 186 s nach rund 20 min Warten auf die Sperre): ALLE GRÜN, 0 Seitenfehler.
- Startbild: 18 Punkte, 48 px, Standard Orange/Blau markiert, mit Orange ausgegraut Orange/Rot/Gelb; Tipp Rot → ausgegraut
  Orange/Rot/Pink; Violett schließt Blau aus → Gegner springt auf Orange; ausgegrauter Punkt (Pink zu Rot) tut nichts; Rot gegen
  Weiß gespeichert (`bk_farben`), Zeile „Rot gegen Weiß“, laufende Paarung bleibt bis zum nächsten Spiel; quer ohne Rollen
  (Karte 58–332 px von 390), hoch 48 px.
- Spiel 1 (Rot/Weiß): Banner „Du bist Fuchs | Rot: Elefant, Fuchs, Panda · Weiß: Hase, Katze, Teddy“, alle 6 Leibchen in der
  Teamfarbe, Rückennummer 0,92 (Rot) / 0,03 (Weiß), Spielstand „Rot 0 : 0 Weiß“ in rgb(255, 92, 92) / rgb(255, 255, 255);
  erstes Tor (simBis): Banner „TOR! | Panda (du) · Rot · 125 km/h“, Klasse `tor t0`, Leuchten rgba(255, 50, 50, .95); Paarung
  bleibt nach dem Tor.
- Pause-Menü: Rot/Weiß markiert; 🎲 für beide → nichts ausgegraut, Hinweis „Neue Farben ab dem nächsten Spiel“; „Neu starten“ →
  Pink/Weiß (zulässig, im ersten Versuch anders); Leibchen, Nummern, Spielstand stimmen; bis zur Halbzeit (2:1, 3 Tore) bleibt die
  Paarung, Banner „Halbzeit | Pink 2 : 1 Weiß · Seitenwechsel“.

Fotos (tests/shots/w8/, nicht im Repo) und Urteil des Bildprüfers auf „Was ist zu sehen?“:
- `farbwahl_quer.png`: Startmenü, links Titel/„3 gegen 3 im Käfig – Rot gegen Weiß“ (Rot rot hervorgehoben)/Spielen/Training/
  Steuerung, rechts „Meine Farbe“ (Rot gewählt, Häkchen, weißer Ring) und „Gegner“ (Weiß gewählt; Orange, Rot, Pink
  durchgestrichen und abgedunkelt), Würfel auf Regenbogenring.
- `farbwahl_hoch.png`: dasselbe hochkant, beide Reihen, Orange/Rot/Pink beim Gegner ausgegraut und durchgestrichen.
- `spiel_rot_weiss.png`: Spiel kurz nach Anpfiff, „Rot 0 : 0 Weiß“ (Rot in Rot), Banner „Du bist Fuchs“ mit Aufstellung.
  Nachfrage mit Ausschnitt: Figur am Mittelkreis „überwiegend rot“; Westen der kleinen Figuren sonst nicht sicher erkennbar.
- `tor_rot_weiss.png`: „TOR!“ mit rotem Leuchten, „Panda (du) · Rot · 125 km/h“, „Rot 1 : 0 Weiß“, rotes und weißes Konfetti.
  Nachfrage mit Ausschnitt: Westen bei dieser Kamera-Entfernung nicht erkennbar (Figuren nur wenige Pixel).
- `pause_farben_quer.png`: Pause-Menü, „Meine Farbe“ und „Gegner“ je mit gewähltem Würfel, „Neue Farben ab dem nächsten Spiel“.
- `spiel_zufall.png`: „Pink 0 : 0 Weiß“, Aufstellung Pink/Weiß, „weißer Hase im pinken Trikot“.
- `halbzeit_zufall.png`: „Halbzeit | Pink 2 : 1 Weiß · Seitenwechsel“, „Kuscheltiere in pinken Trikots“, helle Gegner.

Lauf 2 (`nah alt`, zwei Seiten nacheinander, 91 s): ALLE GRÜN, 0 Seitenfehler.
- `?farben=gelb,schwarz&play`: Paarung aus der URL, alle Leibchen, Nummern (Gelb dunkel 0,03, Schwarz hell 0,92), Spielstand
  „Gelb 0 : 0 Schwarz“ in rgb(255, 210, 58) / rgb(23, 23, 27). `?farbwahl=0&farben=rot,blau`: keine Farbpunkte, Orange gegen Blau.
- `nah_gelb_schwarz.png` (sechs Figuren von hinten, Nahaufnahme), Bildprüfer: „Panda mit gelbem Trikot und der Nummer 4 (Team
  Gelb)“, „Katze mit dunkelblauem Trikot und der Nummer 11 (Team Schwarz)“, „Fuchs mit gelbem Trikot Nummer 10“, „Wimpelketten
  in Gelb, Weiß und Dunkelblau, also in den Teamfarben“. Nachfrage: Westen von Katze/Hase „deutlich dunkelblau (Marine)“,
  Nummern auf Gelb dunkel (ocker-oliv, mäßiger Kontrast, aber gelesen).
- Folge: Schwarz war unter dem blauen Himmelslicht der Optik 3 marineblau (Verwechslung mit Blau möglich). Schwarz jetzt leicht
  warm (0x221e1c statt 0x1c1c21; Rasen 33, Blau 43/44 statt 41/39, Paar-Tabelle sonst gleich), Nachprüfung im Browser mit dem
  heikelsten Paar Blau/Schwarz (Lauf 3, unten).

Lauf 3 (`nah paar=blau,schwarz`, 92 s): ALLE GRÜN, 0 Seitenfehler; Spielstand „Blau 0 : 0 Schwarz“ in rgb(106, 163, 255) /
rgb(25, 23, 21). `nah_blau_schwarz.png`, Bildprüfer: „No. 4, Team Blue … wearing a blue jersey“, „No. 11, Team Black: an orange
cat … wearing a black jersey“, „No. 10, Team Blue: … fox … blue jersey“, „No. 9, Team Black: a white rabbit … black jersey“,
Wimpel „in yellow, blue, white and dark colors“ – Schwarz wirkt jetzt schwarz, Blau und Schwarz sind getrennt.

Lauf 4 (`liste`, `?farben=violett,orange&play`, 57 s): ALLE GRÜN, 0 Seitenfehler.
- Zwei Tore in derselben Minute: Liste zeigt „0:09“ und „0:15“ (Minute vorher 1' und 1'), gleich `__game.torliste().uhr`; Stand in
  rgb(185, 140, 255) / rgb(255, 138, 61). `__game.penalty()`: Fähnchen rgb(166, 109, 255) / rgb(255, 138, 61), Banner
  „Penalty-Schießen | Anlauf von der Mittellinie · Violett beginnt“. (Nach dem Schließen der Liste aus dem Pause-Menü stand das
  Spiel in der Pause; `penalty()` begann deshalb ein neues Spiel – daher 0 : 0 im Foto.)
- `torliste_violett_orange.png`, Bildprüfer: Tabelle „0:09 · 1 : 0 (lila 1 unterstrichen) · 🐼 Panda (du) · Innenrist 131 km/h ·
  ▶“ und „0:15 · 1 : 1 (orange 1 unterstrichen) · 🧸 Teddy“, „Lila steht für das eigene Team, Orange für das gegnerische“.
- `penalty_violett_orange.png`, Bildprüfer: „Violett 0 : 0 Orange“, Penalty-Panel mit lila und oranger Reihe, Banner „Violett
  beginnt“, lila und oranges Konfetti.

## Vergleichswerte am Ende (nach allen Änderungen)
- a1 → 0:5, `48af8ae235ddc63d`; b2 → 1:2, `ecaf4268419fdf48` (gleich; src/sim unberührt, auch params.js).

## Entscheidungen (änderbar)
- Keine neuen Werte in `src/sim/params.js`: die Ankerzeile `spieler: 'perTeam'` steht in der Kurzform-Tabelle `ALIASES` (nur Zahlen-
  Aliase); die Schalter von F sind reine Darstellung und werden wie `?zufallsteams=0` in main.js gelesen (`?farben=` ist Text).
  Grenzen der Paar-Prüfung stehen als `GRENZEN` in teamfarben.js (vom Tabellentest festgehalten).
- Grün nicht in der Palette (Rasen); Weiß und Schwarz trotz schwachem Fell-Abstand drin (Peters Liste). Alternative: beide sperren
  oder Grün als sehr helles Mint zulassen – je eine Zeile in `FARBEN`.
- Knopf „↻ Neues Spiel“ in der eigenen Farbe (vorher fest Orange = Farbe des Menschen).

## Offen / nicht geprüft
- Übungen in der eigenen Farbe (`startChallenge` → `farbenNeuesSpiel`): gleicher Weg wie beim Spiel, im Browser nicht eigens geprüft.
- Siegesfeuerwerk und Torwelle in anderen Farben nicht im Foto; Kapsel-Rückfall (`?figur=kapsel`) nicht geprüft.
- Abend-Licht mit anderen Farben nicht fotografiert (alle Fotos bei Tag bzw. im Menü-Abend).
- Beim Zusammenführen: `tools/update_sw.py` muss die neuen Dateien `src/render/teamfarben.js` und `src/ui/farbwahl.js` in den
  Precache aufnehmen (sw.js hier nicht geändert).
- Am Handy (echtes Gerät) nicht geprüft.
