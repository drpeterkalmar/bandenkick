# Wunsch 09.12.2026 – Teil F: mehr Teamfarben, wählbar oder Zufall

Peter (09.12.2026): „Und mehr Teamfarben wählbar oder zufall.“
Zweig `w8-farben`, Arbeitsbaum `bandenkick-f` (Basis: `wunsch-0912` mit P und H zusammengeführt, bd08b9c).

## Etappen
- F1 Palette als eine Quelle, alle festen Stellen umgestellt, Standard unverändert Orange/Blau – erledigt
- F2 Wahl im Menü und am Startbild, Zufall, Paar-Prüfung – erledigt (Browser-Prüfung in F4)
- F3 Tor-Liste Spielzeit m:ss statt Minute (eigener Commit) – erledigt
- F4 Browser-Fotos – offen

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

## Tests
- `tests/node/teamfarben.test.mjs` (neu): 41/41 grün (Palette, CIEDE2000-Prüfwerte, Rasen/Tormann, Paar-Tabelle, Zufall 4000
  Ziehungen, Seed-Folge, URL/Speicher, Namen in Texten, Hörer, Rückkehr zum Standard, Suche nach festen Farben/Namen).

## Offen
(wird ergänzt)
