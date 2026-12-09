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
  Folge): gebaut, Logik in Node geprüft, Browser offen.
- H3 Tor-Liste: gebaut, Einträge in Node geprüft, Browser offen.
- H4 Szenen ohne Tor: nur Rang/Titel/Auffüllen in `highlights.js` (Node geprüft); Auslöser offen.

## Messwerte (Node, `tests/node/torliste.test.mjs`, 4 gegen 4, Halbzeit 1 min)
- Speicher je Clip: 1,184 MB (Puffer der Aufzeichnung 10 s × 120 Hz × 244 Werte); 12 Clips ≈ 14,2 MB.
- Drei Bot-Spiele hintereinander (seed 4, 6, 2; 7/5/6 Clips): ArrayBuffer am Spielende 9,8 / 7,5 / 8,7 MB, nach dem Freigeben
  jeweils 1,6 MB (vor dem ersten Spiel 0,1 MB; die 1,4 MB bleiben auch nach einem Spiel ganz ohne Aufzeichnung – Tabellen der Simulation).
- Dauer der Folge (seed 4): Halbzeit 4 Clips 23,1 s TV-Wiederholung / 27,2 s Fan-Edit (+1,2 s Warten), Abpfiff 6 Clips
  36,0 s / 40,8 s (+2,0 s Warten).

## Offen / nicht geprüft
(folgt)
