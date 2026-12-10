# Wunsch 09.12.2026 – Teil O: Bande 75 % durchsichtig, mehr Zuschauer

Peter (09.12.2026, wörtlich): „Und mach die Bande 75% transparent“ · „Und mehr Zuschauer“.
Auftrag: `pedidos/wunsch-0912.md`, Abschnitt O. Zweig `w7-bande-zuschauer`, Arbeitsbaum `bandenkick-o`.

## Stand (laufend mitgeschrieben)

- [x] O1 Bande: Deckkraft 25 % (`bandeDeck`), Handlauf 85 % (`bandeKante`), keine Bandenschatten, zwei Durchgänge (Commit 2d0be11)
- [x] O2 Zuschauer: 72 statt 20 (`zuschauerZahl`, Stufe 0: `zuschauerSpar` 40), Node-Test grün (1b216c7, a85e371, 9005a1a, ba4f12e)
- [x] O3 Fotos aus der Spielkamera (quer/hoch, Tag/Abend, vorher/nachher) und Messung – siehe unten; letzte Fotoserie (neu3) siehe Ende

## Ausgangslage (Code gelesen)

- Bande: `src/render/field.js` ein Mesh `boards` aus Box-Segmenten (7 cm dick), Werbe-Textur mit Handlauf oben
  (11 px von 160 px ≈ 7 cm), wirft Schatten. Nachts leuchtet sie (emissive 1,35 Optik 2, 0,8 Optik 3).
- Zuschauer: `src/render/zuschauer.js` `SPOTS` (20 feste Plätze), `Zuschauer` (Bildtafeln, ein Zeichenaufruf),
  Ausblenden per `uHideX/uHideS` (Hochformat hinter dem Tor unter der Kamera). `deko.js` reicht `SPOTS` auch an die
  Umgebung (Trampelstellen + Schattenflecken im Boden) und an die Blitzlichter weiter.
- Querkamera steht immer an der Längsseite +z (auch nach dem Seitenwechsel), Hochkamera hinter dem Tor −x·blick.
- Die alten 20 Plätze lagen meist außerhalb des Spielbilds: quer im Mittel 3,8 im Bild, hoch 2,9 (davon nur 1,7 nicht
  hinter Spielstand/Menüknopf) – Rechnung mit der echten `GameCamera` in `tests/node/zuschauer.test.mjs`.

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

### O2 Zuschauer (`src/render/zuschauer_plaetze.js` neu, `zuschauer.js`, `deko.js`, `effekte.js`, `umgebung.js` 1 Zeile, `main.js` 1 Zeile)
- 72 Plätze aus festem Zufallsstrom (Seed 912), Zonen: ferne Längsseite zwei Reihen dicht hinter Bande/Netz (28, im
  Querbild durch die Bande zu sehen), ferne Längsseite hinter der Hecke (8), Kameraseite hinter der Hecke (8, im Spiel aus,
  in Menü und Wiederholung zu sehen), hinter jedem Tor dicht hinter dem Fan-Cam-Standplatz (je 14).
  Mindestabstand 0,8 m, frei von Bank/Taschen/Büschen/Laternen/Wegen/Hecke, Fan-Cam-Standplatz samt n14-Rückzug frei,
  höchstens 19,4 m von der Mitte (Menü-Rundflug frei). Jedes fünfte ein Kind (0,66), Personen/Tiere so verteilt, dass
  Nachbarn verschieden sind. Reihenfolge gemischt: Stufe 0 zeigt die ersten 40, rundum verteilt.
- Sichtbarkeit je Zuschauer (JS, je Bild, Float-Attribut `iVis`): im Spiel quer Kameraseite (z > hz + 0,3) aus,
  hochkant hinter dem Tor unter der Kamera aus (auch nach dem Seitenwechsel), dazu jeder, dessen Bildrechteck
  Spielstand oder Menüknopf berührt (Rechtecke aus dem DOM, alle 20 Bilder). Hart aus/an mit Schwelle (aus < 4 px,
  wieder an ≥ 14 px) – erste Fassung blendete weich per Punktraster aus, das sah auf dem Foto löchrig aus.
  Menü, Wiederholung, Test-Kamera: alle sichtbar. Blitzlichter nur bei sichtbaren Zuschauern.
- Bodenschatten der neuen Plätze halb so stark (0,25): ein ausgeblendeter Zuschauer hinterlässt keinen dunklen Fleck.
- Weiter ein Zeichenaufruf; Reaktionen (Tor, Pfosten, Abpfiff) unverändert.
- `?zuschauerZahl=20`: die alten 20 Plätze mit alten Zufallswerten und altem Ausblenden (uHideX) – wie bisher.

## Tests (Node, über node_lauf.sh)
- `tests/node/zuschauer.test.mjs` neu: 36/36 grün (Anzahl, Abstand ≥ 0,8 m, keiner im Käfig auch bei ?feld=20x13/30x18/16x10,
  Hindernisse = LAYOUT, Kameraseite frei, kein sichtbarer Zuschauer verdeckt das Feld, nichts hinter Spielstand/Menü,
  kein Flackern beim Wackeln der Kamera, 210 Kamerastellungen quer/hoch beide Seiten, Kuscheltiere und Menschen).
  Im Spielbild (Mittel je Kamerastellung): quer 25,5–26,4 (alt 3,8), hoch 7,2–7,5 (alt 2,9, davon 1,7 frei vom HUD).
- `tests/node/grafik.test.mjs` 24/24 grün, `tests/node/kuscheltiere.test.mjs` 17/17 grün (importieren keine der
  geänderten Dateien).
- `tests/node/richtung_probe.mjs a1 dauer=1` → 0:5, 48af8ae235ddc63d; `b2 dauer=1` → 1:2, ecaf4268419fdf48 (unverändert).

## O3 Browser (SwiftShader, ohne Grafikkarte; `tests/o_bande_fotos.py`, Fotos `tests/shots/o/`, Zustände `tests/out/o/`)
- Vorher = `?bandeDeck=1&zuschauerZahl=20` (o_quer_alt, o_hoch_alt), nachher = o_quer_neu2 / o_hoch_neu2 (Stand 9005a1a),
  dann neu3 (Stand ba4f12e, Zuschauer hinter den Toren näher). Keine JS-Fehler in allen Läufen.
- Zeichenaufrufe (renderer.info, je Foto) vorher = nachher: quer nah 56/56, totale 52/52, Abend 63/63 und 59/59;
  hoch 56/56, 51/51, 63/63, 60/60 (+1 zweiter Bandendurchgang, −1 Bandenschatten).
- Bildzeit der Szene (renderer.render mit gl.finish davor/danach, Zustände wechseln alle 3 Bilder, Median, Rechner stark
  ausgelastet: Last 6–27 auf 4 Kernen): quer A alt 9,4 ms, B neu 12,5 ms, C deckende Bande + 72 Zuschauer 12,0 ms
  (B/A 1,33; B/C 1,04 → die durchsichtige Bande kostet ≈ 4 %, die zusätzlichen Zuschauer ≈ 28 %; SwiftShader rastert auf
  der CPU, jedes Pixel der Bildtafeln zählt). Hoch (Stand a85e371): A 4,4 ms, B 5,4 ms (1,23).
  Ganzes Bild (rafMs, erste Messart, nur 3 Wechsel, stark verrauscht): 572 → 681 ms. Auf echter Grafikkarte nicht gemessen.
- Bildprüfer (vorher/nachher-Bögen `tests/shots/o/k2_*.png`):
  quer nah: vorher verdeckt die Bande Füße und Ball, nachher Füße, Auswahlring und Ball durch die Bande zu sehen;
  quer totale: hinten jetzt eine Reihe von etwa 12–15 Zuschauern, am oberen Bildrand auf Kopfhöhe angeschnitten
  (der Bildausschnitt der Spielkamera endet knapp hinter der fernen Bande), Bandenwerbung blass;
  hoch nah: Figur an der unteren Bande mit Ring sichtbar (vorher verdeckt); hoch totale (Stand 9005a1a): hinter dem
  fernen Tor nur 3–4 Zuschauer statt 6–7 (die alten standen teils hinter dem Spielstand) → Zonen hinter den Toren
  näher gerückt (ba4f12e).
- Neues Problem gesehen und behoben: weiches Punktraster-Ausblenden am HUD sah löchrig aus (→ hart mit Schwelle).

### Letzte Fotoserie neu3 (Stand ba4f12e) – neutrale Frage „Was ist zu sehen?“ auf die Bögen `tests/shots/o/k3_*.png`
- Zeichenaufrufe neu3 = vorher: quer 56/52/63/59, hoch 56/51/63/60. Keine JS-Fehler. Seitenwechsel hoch: hinter dem Tor unter
  der Kamera 0 Zuschauer sichtbar, am fernen Tor 14.
- quer Tag (`k3_quer_tag.png`): „In der alten Version verdecken die Banden, die zur Kamera hin stehen, den Spieler und den Ball.
  In der neuen Version … transparent …, Spieler, gelber Ring und Ball sind durch die Bande hindurch sichtbar“; Totale neu3:
  „Dahinter ist eine Tribüne mit vielen Plüschtier-Zuschauern zu sehen“.
- quer Abend (`k3_quer_abend.png`): Banden „deutlich abgedunkelt bzw. halbtransparent“, Ring und Ball sichtbar, „im Hintergrund
  wird mehr Publikum auf den Rängen sichtbar“.
- hoch Tag/Abend (`k3_hoch_tag.png`, `k3_hoch_abend.png`): nah neu3 Auswahlring an der unteren Bande sichtbar (alt verdeckt);
  Totale: Zuschauer hinter dem Tor, gezielt gezählt alt 5, neu3 6, keiner hinter Spielstand oder Menüknopf.
- Fan-Cam-Stellung (Test-Kamera am Fan-Cam-Platz, `o_quer_neu3_fancam_tag.png`): Tor, Hase davor, Feld; „Hinter der Bande
  jubeln viele Tier-Zuschauer“ – keine Figur vor der Kamera genannt.
- Bleibt: im Querbild sind die Köpfe der fernen Reihe oft am oberen Bildrand angeschnitten (Bildausschnitt der Spielkamera);
  Bandenwerbung ist mit 25 % Deckkraft blass (gewollt laut Wunsch).
