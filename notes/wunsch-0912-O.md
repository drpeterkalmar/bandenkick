# Wunsch 09.12.2026 – Teil O: Bande 75 % durchsichtig, mehr Zuschauer

Peter (09.12.2026, wörtlich): „Und mach die Bande 75% transparent“ · „Und mehr Zuschauer“.
Auftrag: `pedidos/wunsch-0912.md`, Abschnitt O. Zweig `w7-bande-zuschauer`, Arbeitsbaum `bandenkick-o`.

## Stand (laufend mitgeschrieben)

- [x] O1 Bande: Deckkraft 25 % (`bandeDeck`), Handlauf 85 % (`bandeKante`), keine Bandenschatten, zwei Durchgänge (Commit 2d0be11)
- [x] O2 Zuschauer: 72 statt 20 (`zuschauerZahl`, Stufe 0: `zuschauerSpar` 40), Node-Test grün (Commit 1b216c7)
- [ ] O3 Fotos (Spielkamera quer/hoch, Tag/Abend, vorher/nachher) und Messung (Bildzeit, Zeichenaufrufe)

## Ausgangslage (Code gelesen)

- Bande: `src/render/field.js` ein Mesh `boards` aus Box-Segmenten (7 cm dick), Werbe-Textur mit Handlauf oben
  (11 px von 160 px ≈ 7 cm), wirft Schatten. Nachts leuchtet sie (emissive 1,35 Optik 2, 0,8 Optik 3).
- Zuschauer: `src/render/zuschauer.js` `SPOTS` (20 feste Plätze), `Zuschauer` (Bildtafeln, ein Zeichenaufruf),
  Ausblenden per `uHideX/uHideS` (Hochformat hinter dem Tor unter der Kamera). `deko.js` reicht `SPOTS` auch an die
  Umgebung (Trampelstellen + Schattenflecken im Boden) und an die Blitzlichter weiter.
- Querkamera steht immer an der Längsseite +z (auch nach dem Seitenwechsel), Hochkamera hinter dem Tor −x·blick.
- Rechnung (Node, echte `GameCamera`): im Querbild zeigt der obere Bildrand den Boden nur 1,5–4,5 m hinter der fernen
  Bande; ein Zuschauer dort ist oben angeschnitten. Die alten 20 Plätze lagen fast alle außerhalb des Spielbilds
  (quer im Mittel 3,8 im Bild, meist angeschnitten).

## Gebaut

### O1 Bande (`src/render/field.js`)
- `bandeDeck` 0,25 rundum (Tag, Abend, alle Stufen, auch Optik 1), Handlauf (oberste 8 cm + Oberkante) `bandeKante` 0,85.
  Deckkraft im Fragment-Shader, Werbung und Abend-Leuchten scheinen mit derselben Deckkraft durch.
- Zwei Durchgänge auf derselben Geometrie: `boards` (renderOrder 0,5) zeichnet nur Bretter hinter dem Feld, `boards_nah`
  (5,5) nur Bretter zwischen Kamera und Feld. Zuordnung je Brett im Vertex-Shader (Ebene der Brettmitte, Attribut
  `aEbene`, Kamera davor = nah) – gilt für jede Kamera (Spiel, Wiederholung, Fan-Cam, Menü). Damit liegen Linien,
  Schatten, Markierungen (1–4), Tornetz (2), Netz (3) und Ballspur (4) hinter der nahen und vor der fernen Bande.
  Eine Box-Seite je Brett (Rückseiten weggeschnitten) → keine doppelte Deckung.
- Keine Bandenschatten mehr (`castShadow` nur noch bei `bandeDeck=1`), Verschattung am Bandenfuß in der Linien-Textur
  × (deck + 0,3·(1 − deck)) ≈ 0,48.
- `?bandeDeck=1`: alter Weg unverändert (ein Mesh, deckend, Schatten).

### O2 Zuschauer (`src/render/zuschauer_plaetze.js` neu, `zuschauer.js`, `deko.js`, `effekte.js`, eine Zeile `main.js`)
- 72 Plätze aus festem Zufallsstrom (Seed 912), Zonen: ferne Längsseite zwei Reihen direkt hinter Bande/Netz (28,
  im Querbild sichtbar), ferne Längsseite hinter der Hecke (8), Kameraseite hinter der Hecke (12), hinter jedem Tor (je 12).
  Mindestabstand 0,8 m, frei von Bank/Taschen/Büschen/Laternen/Wegen/Hecke, Fan-Cam-Standplatz samt n14-Rückzug frei,
  höchstens 19,4 m von der Mitte (Menü-Rundflug R ≈ 23 m frei). Kinder ≈ 15–20 % (Größe 0,66), Personen/Tiere so
  verteilt, dass Nachbarn verschieden sind. Reihenfolge gemischt: Stufe 0 zeigt die ersten 40, rundum verteilt.
- Sichtbarkeit je Zuschauer (JS, je Bild, ein Float-Attribut `iVis`): im Spiel quer Kameraseite (z > hz + 0,3) aus,
  hochkant hinter dem Tor unter der Kamera aus (auch nach dem Seitenwechsel), dazu jeder, dessen Bildrechteck
  Spielstand oder Menüknopf berührt (Rechtecke aus dem DOM, alle 20 Bilder), mit 24 px weichem Rand (Auflösen wie
  beim Einblenden). Menü, Wiederholung, Test-Kamera: alle sichtbar. Blitzlichter folgen der Sichtbarkeit.
- Weiter ein Zeichenaufruf; Reaktionen (Tor, Pfosten, Abpfiff) unverändert.
- `?zuschauerZahl=20`: die alten 20 Plätze mit alten Zufallswerten und altem Ausblenden (uHideX) – wie bisher.

## Tests (Node, über node_lauf.sh)
- `tests/node/zuschauer.test.mjs` neu: 35/35 grün (Anzahl, Abstand ≥ 0,8 m, keiner im Käfig auch bei ?feld=20x13/30x18/16x10,
  Hindernisse = LAYOUT, Kameraseite frei, kein sichtbarer Zuschauer verdeckt das Feld, nichts hinter Spielstand/Menü,
  210 Kamerastellungen quer/hoch beide Seiten, Kuscheltiere und Menschen). Querbild im Mittel 25 Zuschauer (vorher 3,8).
- `tests/node/grafik.test.mjs` 24/24 grün, `tests/node/kuscheltiere.test.mjs` 17/17 grün (beide importieren keine der
  geänderten Dateien; vorher = nachher).

## Offen
- O3: Fotos und Bildzeit im Testbrowser (tests/o_bande_fotos.py).
