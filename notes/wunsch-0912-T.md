# Wunsch 09.12.2026 – Teil T: Rumpf der Spielfiguren 50 % kürzer

Peter (09.12.2026, wörtlich): „Und mach den torso der Spieler 50% kürzer“. Vorgeschichte 13.11.: „Spielfiguren bekommen kürzeren
Torso“ (Stufe 3, n14: Wirbel-Knochen × 0,77). Arbeitsbaum `bandenkick-t`, Zweig `w9-torso`, Basis `bd08b9c`.

## Plan (Etappen, nach jeder committen)
- T1 Sicherung `assets/kuscheltiere_n16` (alle acht + kuscheltiere.json, Byte-gleich kopiert) + Schalter `?tierform=3` + Tests wie vorher
- T2 Stufe 4 wörtlich (rumpf 0,385) gebaut + Node-Messung
- T3 Fotos vorher/nachher (Prüfstand `tools/kuscheltier_view.html`, SwiftShader über den Starter)
- T4 Nachbesserung, Vorrats-Satz rumpf 0,55 (`assets/kuscheltiere_r055`, nicht eingehängt)

## Befunde beim Lesen
- `grundkoerper(G, T)` las `T.rumpf` – das ist das Tier-Objekt (Farben), nicht die Form; `rumpf` stand nie darin. Die Höhen-Halbachsen
  der Rumpf-Ellipsoide waren bei n14 bis 0.16.x deshalb in Wahrheit × 1 (der Kommentar „halb mitgekürzt“ stimmte nicht). Neu: eigener
  Form-Wert `rumpfH` (fehlt = 1, so baut `--n16` die heutigen Figuren unverändert nach).
- `tests/node/avatar_node.mjs` kannte `tierform: 2` nicht (lud dann den Standard-Ordner) → nimmt jetzt `figurOrdner` aus avatars.js.
- `build_kuscheltiere.mjs` hätte Schalter wie `--n13` als Tiernamen gelesen → gefiltert.

## Stand
(wird je Etappe ergänzt)

### T1 – Sicherung und Schalter (erledigt)
- `assets/kuscheltiere_n16/` = Byte-Kopie von `assets/kuscheltiere/` (8 GLB + kuscheltiere.json, 816 KB). `--n16` baut sie nach:
  Nachbau-Probe Teddy und Pinguin byte-gleich (`KT_OUT=… node tools/build_kuscheltiere.mjs --n16 Teddy Pinguin`).
- `src/render/avatars.js`: `ORDNER_TIERFORM3`, `ORDNER_TIERFORM`, `figurOrdner(satz, tierform, name)` (Löwe/Pinguin bei 0/1/2 aus `_n16`),
  `nummerFeld()` (Rückennummer-Feld, für lange Rümpfe unverändert 26 cm), `opts.ordner` nur für den Prüfstand.
- `src/main.js`: `?tierform=0…3`, sonst 4 (Standard). Prüfstand `tools/kuscheltier_view.html`: gleiche Auswertung, `?ordner=kuscheltiere_r055`,
  `window.__zeige({...})` für viele Bilder in einem Seitenaufruf.
- Tests vorher (Stand bd08b9c, Kopie im Scratch) → nach T1: kuscheltiere 17/17 → 17/17, tierform 10/11 → 10/11 (bekannt rot: Laufen 7 m/s
  0,325 → 0,319 m/s bei Grenze 0,30), avatar 15/16 → 16/16 (nur die Zeitmessung „Mehrzeit durch IK“ 0,253 ms schwankt unter Last), ik 14/14,
  gelenke 17/17, grafik 24/24 (je gleich), n14 27/27 (vorher, 628 s), Vergleichswerte vorher a1 0:5 `48af8ae235ddc63d`, b2 1:2 `ecaf4268419fdf48`.
