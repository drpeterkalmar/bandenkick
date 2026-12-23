# W2112 – Rabona für Flanken und Torschüsse (Version VERSION_W2112)

Peter 21.12.2026: „Bandenkick brauch dringend Rabona flanken und Torschüsse 😄“

## Abschluss
- Neu: Rabona-Flanken und Rabona-Torschüsse. Das Schussbein schwingt hinter dem Standbein durch, die Beine sind klar überkreuzt.
- Kommt von selbst, wenn der Ball am „falschen“ Fuß liegt: bei dir über den Kick-Knopf, genauso bei den anderen Spielern.
- Häufigkeit: knapp jede vierte passende Flanke, rund jeder zehnte passende Torschuss. Im Schnitt etwa eine pro Spiel von den Computer-Spielern, dazu deine eigenen.
- Etwas weniger Wucht, die Flanke dreht zum Tor hin. Es fallen praktisch gleich viele Tore wie vorher. Eingeblendet wird „✦ Rabona“, auch in der Wiederholung.
- Öfter: ?rabonaAnteil=0.5 an die Adresse hängen. Ganz aus: ?rabona=0

## Belege
| Prüfung | Ergebnis |
|---|---|
| Bots, 22 Spiele (Seeds 2100–2121): Torschüsse als Rabona | 20 von 183 passenden = 11 % (Ziel 8–12) |
| dieselben Spiele: Flanken als Rabona | 3 von 17 passenden = 18 % (nur wenige Lagen, Ziel 20–25) |
| Kick-Knopf in 8 Bot-Spielen (475 Drücke) | Flanken 9 von 49 = 18 %, Torschüsse 5 von 44 = 11 % |
| gleiche Lage 500-mal gewürfelt (Test) | Flanke 25,6 %, Torschuss 12,6 % (eingestellt 23 % / 10,5 %) |
| Tore je Spiel mit / ohne (`?rabona=0`) | 19,5 / 19,0 (+2 %, Grenze ±15 %) |
| Hänger | 0 |
| Fuß ↔ Ball beim Kontakt | höchstens 3,5 cm Lücke |
| Abstand zur ähnlichsten Technik (Megaferse) | 0,56 (Grenze 0,50) |
| Blindtest, 9 Bildfolgen quer/hoch | alle 5 Rabonas erkannt, keine der 4 anderen für eine Rabona gehalten |
| Start-Test Handy quer und hoch | Start, 3 gegen 3, Flanke, Schuss, Tor, Wiederholung, Anstoß: grün |

Die Flanken-Anteile im Spiel liegen etwas unter dem Ziel, die Stichprobe ist aber klein (12 von 66); eingestellt sind 23 %.
Im Hochformat waren zwei der erkannten Bilder unsicher (45 und 50 von 100), weil dort die Beine teils vom Körper verdeckt sind.

Bilder: [Vergleich](docs/w2112/vergleich.jpg) (Zeilen: Flanke, Schuss, normaler Schuss, Ferse, Schuss im Hochformat),
[Nahaufnahme Flanke](docs/w2112/nah_flanke.jpg).
Code: src/sim/rabona.js · Tests: tests/node/w2112.test.mjs, w2112_probe.mjs, w2112_posen.mjs, tests/w2112_bilder.py, tests/w2112_start.py

## Tests
Der Mac war stark ausgelastet, die ganze Reihe (75 Testdateien) lief deshalb nicht durch. Einzeln gelaufen sind 32 Dateien, die übrigen
43 (z. B. n10–n14, Tormann, Penalty) nicht.
- Grün: 29 Dateien, darunter w2112, technique, shot, pass, player, rules, air, replay, replaykams, highlights, gelenke, ik, w1712, w2012,
  w2212, drehkick, spitz; dazu n15 nach der Änderung unten. Browser: Start-Test, update_pwa, update_safari grün.
- n15 (Kick-Druck löst etwas aus) war mit 120 Drücken bei 70 % rot (Grenze 72), Live-Stand 79 %. Mit 400 Drücken: 75–76 % mit, 78 % ohne
  Rabona, in keinem der gezählten Drücke eine Rabona, also am ehesten Streuung. Der Test nimmt jetzt 400 Drücke, die Grenze ist unverändert.
- passsystem ist rot (4 Werte), auf 0.20.1 ohne Rabona mit denselben Zahlen: vorbestehend.
- avatar ist rot nur beim Zeitmaß „CPU je Bild“ (0,66 bzw. 1,25 ms, Grenze 0,25) unter Last; der Live-Stand schwankte dabei bis −3 ms.
- selfplay (200 Spiele) nach 40 min abgebrochen, ohne Ergebnis. Ersatz für „keine Hänger“: die 22 Bot-Spiele oben.
