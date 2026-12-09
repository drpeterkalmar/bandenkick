# Wunsch 09.12.2026 – Teil O: Bande 75 % durchsichtig, mehr Zuschauer

Peter (09.12.2026, wörtlich): „Und mach die Bande 75% transparent“ · „Und mehr Zuschauer“.
Auftrag: `pedidos/wunsch-0912.md`, Abschnitt O. Zweig `w7-bande-zuschauer`, Arbeitsbaum `bandenkick-o`.

## Stand (laufend mitgeschrieben)

- [ ] O1 Bande: Deckkraft 25 % (`bandeDeck`), Handlauf deckender, Schatten, Sortierung
- [ ] O2 Zuschauer: 72 statt 20 (`zuschauerZahl`), Reihen, Kameraseite frei, HUD frei, ein Zeichenaufruf
- [ ] O3 Fotos (Spielkamera quer/hoch, Tag/Abend, vorher/nachher) und Messung (Bildzeit, Zeichenaufrufe)

## Ausgangslage (Code gelesen)

- Bande: `src/render/field.js` ein Mesh `boards` aus Box-Segmenten (7 cm dick), Werbe-Textur mit Handlauf oben
  (11 px von 160 px ≈ 7 cm), wirft Schatten. Nachts leuchtet sie (emissive 1,35 Optik 2, 0,8 Optik 3).
- Zuschauer: `src/render/zuschauer.js` `SPOTS` (20 feste Plätze), `Zuschauer` (Bildtafeln, ein Zeichenaufruf),
  Ausblenden per `uHideX/uHideS` (Hochformat hinter dem Tor unter der Kamera). `deko.js` reicht `SPOTS` auch an die
  Umgebung (Trampelstellen + Schattenflecken im Boden) und an die Blitzlichter weiter.
- Querkamera steht immer an der Längsseite +z (auch nach dem Seitenwechsel), Hochkamera hinter dem Tor −x·blick.
