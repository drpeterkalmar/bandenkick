# Wunsch 09.12. – Teil H: mehr Highlights, jedes Tor als Wiederholung (Zweig w5-highlights)

Auftrag: `pedidos/wunsch-0912.md` (Abschnitte „Regeln für beide“ und „H“). Laufende Notiz: was gebaut, was gemessen, was offen.

## Ausgangslage (Basis e9cc289 = acc9cec + Auftrag)
- `src/sim/highlights.js`: je Halbzeit die besten 3 Clips (`PRO_HALBZEIT`), Halbzeit höchstens 2 (bestes zuerst), Abpfiff höchstens 3
  (bestes zuletzt als „Tor des Spiels“).
- `src/main.js`: `spieleClip` spielt jeden Highlight-Clip als Fan-Edit (auch bei „Normal“); jedes Tippen beendet die ganze Folge
  (`rp.hlSkip`).
- Tests vorher (einzeln, `nice -n 19 node …`): `highlights.test.mjs` grün (10/10), `fanedit.test.mjs` 12/12, `kino.test.mjs` 42/42.

## Bauweise (wegen Teil P möglichst in neuen Dateien)
- `src/sim/highlights.js` (rein, Node): `merkeClip` (Grenze `hlSpeicher`, Rang Szene < Eigentor < Tor; 0 = alte Regel je Halbzeit 3),
  `highlightFolge(liste, art, {halb, ende})` (Standard der Funktion = alte Werte 2/3, das Spiel gibt `P.hlHalb`/`P.hlEnde`),
  `torListe(goals, infos, clips)`, `torNummer`, `torAngaben`, `besterTorClip`, `recKopie` (aus main.js hierher), `clipBytes`.
- `src/ui/torliste.js` (neu): Knopf „⚽ Tore“, Eintrag im Pause-Menü, Liste, Knopf „Überspringen“; Stil als `<style>` im Modul
  (tools/update_sw.py nimmt aus css/ nur style.css – eine eigene CSS-Datei wäre offline nicht da gewesen).
- `src/main.js` nur im Bereich Wiederholung/Highlights (Funktionen `startKlassisch`, `spieleClip(B, titel, art)`, `hlMerken`,
  `hlFreigeben`, `hlFrame`, `hlEnde`, `hlUeberspringen`, `tl*`), dazu Einhängepunkte: Import (Zeile 28/29), `tlBild()` in der
  Bildschleife (nach `hlFrame`), Auswahl `[data-act="hlskip"]` im Tipp-Überspringen. Ereignis-Verarbeitung (580–615) unverändert.
- `src/sim/params.js`: `hlSpeicher: 12`, `hlHalb: 4`, `hlEnde: 6`, `torliste: 1` direkt nach `highlights: 1,`.
- Neue Schalter: `?hlSpeicher=0` (alte Regel), `?hlHalb=2&hlEnde=3` (alte Anzahl), `?hlart=edit` (jeder Clip Fan-Edit, auch bei „Aus“,
  wie bis 08.12.), `?torliste=0`.

## Etappen
- H1 jedes Tor behalten (Grenze 12, Freigabe beim neuen Spiel): gebaut, Node geprüft.
- H2 4/6 Highlights, Tippen = nächster Clip, „Überspringen“ = Ende, Art nach Menü (Normal = TV, Fan-Cam = Fan-Edit, Aus = keine
  Folge): gebaut, Logik in Node geprüft, Browser geprüft (`tests/w5_torliste.py`).
- H3 Tor-Liste: gebaut, Einträge in Node geprüft, Browser geprüft (`tests/w5_torliste.py`, Fotos quer/hoch).
- H4 Szenen ohne Tor: nur Rang/Titel/Auffüllen in `highlights.js` (Node geprüft); Auslöser offen.

## Messwerte (Node, `tests/node/torliste.test.mjs`, 4 gegen 4, Halbzeit 1 min)
- Speicher je Clip: 1,184 MB (Puffer der Aufzeichnung 10 s × 120 Hz × 244 Werte); 12 Clips ≈ 14,2 MB.
- Drei Bot-Spiele hintereinander (seed 4, 6, 2; 7/5/6 Clips): ArrayBuffer am Spielende 9,8 / 7,5 / 8,7 MB, nach dem Freigeben
  jeweils 1,6 MB (vor dem ersten Spiel 0,1 MB; die 1,4 MB bleiben auch nach einem Spiel ganz ohne Aufzeichnung – Tabellen der Simulation).
- Dauer der Folge (seed 4): Halbzeit 4 Clips 23,1 s TV-Wiederholung / 27,2 s Fan-Edit (+1,2 s Warten), Abpfiff 6 Clips
  36,0 s / 40,8 s (+2,0 s Warten).

## Browser (`tests/w5_torliste.py` über den Starter, SwiftShader, 844×390 und 390×844, dpr 1)
Lauf 1 (153 s, alles grün): seed 25, `?dauer=0.3`, Halbzeit 2:0 (2 Clips), Ende 3:1 (4 Clips). Halbzeit-Folge als TV-Wiederholung mit
Titel „⭐ HALBZEIT-HIGHLIGHTS 1/2“, Tippen → Clip 2, Knopf „⚽ Tore“ in der Halbzeitpause; Abpfiff-Folge 4 Clips, Tippen → Clip 2,
„Überspringen“ bei Clip 2 → Folge vorbei, „Tor des Spiels“ da; „⚽ Tore“ nach dem Banner, ohne Überdeckung mit „Tor des Spiels“ /
„↻ Neues Spiel“; Liste 4 Zeilen = 4 Tore, letzte Zeile = Endstand, Simulation steht still; Zeile 1 → TV-Wiederholung „⚽ TOR 1“ →
zurück in der Liste; „mit Fan-Cam“ → Fan-Edit; „Aus“ → TV-Wiederholung; quer 16 Zeilen rollen, ✕ bleibt im Bild (touch-action
pan-y); alle Knöpfe ≥ 48 px quer und hoch; Pause-Menü → Liste → ✕ → Pause-Menü; neues Spiel → 0 Clips, „Noch kein Tor“;
0 Seitenfehler, kein Audio.
Fotos: `tests/shots/w5/torliste_quer.png`, `tests/shots/w5/torliste_hoch.png` (nicht im Repo, tests/shots ist ausgeschlossen).
Bildprüfer („Was ist zu sehen?“): beide Male Torübersicht „⚽ Tore · 4 Tore“ mit ✕, vier Zeilen (1' 1:0 🐘 Elefant Innenrist 98 km/h …
3:1 🐼 Panda), Farben Orange/Blau, unterstrichene Zahl = wer getroffen hat, gelbe ▶; er wundert sich, dass alle Tore in Minute 1
fallen (Halbzeit 18 s im Test) und alle mit Innenrist.

## Prüfsummen (nach H1–H3)
`richtung_probe.mjs a1 dauer=1` → 0:5, 48af8ae235ddc63d; `b2 dauer=1` → 1:2, ecaf4268419fdf48 (= Basis).

## Offen / nicht geprüft
(folgt)
