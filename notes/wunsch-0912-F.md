# Wunsch 09.12.2026 – Teil F: mehr Teamfarben, wählbar oder Zufall

Peter (09.12.2026): „Und mehr Teamfarben wählbar oder zufall.“
Zweig `w8-farben`, Arbeitsbaum `bandenkick-f` (Basis: `wunsch-0912` mit P und H zusammengeführt, bd08b9c).

## Etappen
- F1 Palette als eine Quelle, alle festen Stellen umgestellt, Standard unverändert Orange/Blau – erledigt
- F2 Wahl im Menü und am Startbild, Zufall, Paar-Prüfung – offen
- F3 Tor-Liste Spielzeit m:ss statt Minute (eigener Commit) – offen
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
