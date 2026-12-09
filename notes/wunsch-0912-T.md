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

### T2 – Stufe 4 wörtlich gebaut (rumpf 0,385, rumpfH 0,5)
- `TIERFORM = { ...TIERFORM13, rumpf: 0.385, rumpfH: 0.5 }`: Wirbel-Knochen Spine1/Spine2/Neck × 0,385 (Hälfte von 0,77), Höhen-Halbachsen
  und Versätze der Rumpf-Ellipsoide × 0,5 gegenüber 0.16.x (ohne rumpfH stünde der 40 cm hohe Bauch-Ellipsoid über den tieferen Hals hinaus).
- Gebaut alle acht (`node tools/build_kuscheltiere.mjs`, je 2–5 s). Dateigrößen 92–110 KB je Tier wie vorher.
- **Befund:** wörtlich 0,385 halbiert die Wirbelkette (Spine → Hals) exakt, Becken → Hals aber nur auf 62–64 %: das Stück Becken → Spine
  (12 cm) ist kein Teil der Kette, an ihm hängen die Oberschenkel (Bip01: L_Thigh ist Kind von Spine). Becken → Hals exakt halb bräuchte
  Wirbel-Faktor ≈ 0,27 statt 0,385.
- Neuer Test `tests/node/torso.test.mjs` (8 Tiere, _n16 gegen neu): 19/19 grün. Maße (cm, _n16 → neu):
```
Maße in der Ruhepose (cm), je Tier 0.16.x (_n16) → neu:
Tier      Wirbelkette   Becken→Hals   Gesamthöhe    Leibchen-Höhe  Schulter über Hüfte  Kopf-Unterkante  Kopf-Senkung (GLB)
Teddy      39,0 →  19,5   50,9 →  31,5  159,0 → 139,5   61,2 →  41,6    41,7 →  22,2       111,8 →  92,3    11,6 → 31,1
Fuchs      32,3 →  16,2   43,6 →  27,8  159,0 → 143,2   53,4 →  37,6    36,2 →  20,4       106,9 →  91,1    9,4 → 25,2
Katze      39,0 →  19,5   50,9 →  31,5  161,8 → 142,4   61,2 →  41,5    41,7 →  22,2       112,1 →  92,7    11,6 → 31,1
Loewe      39,0 →  19,5   50,9 →  31,5  164,6 → 145,2   61,1 →  41,5    41,7 →  22,2        95,4 →  75,9    11,6 → 31,1
Hase       39,0 →  19,5   50,9 →  31,5  194,0 → 174,6   61,1 →  41,5    41,7 →  22,2       110,7 →  91,3    11,6 → 31,1
Panda      32,3 →  16,2   43,6 →  27,8  150,3 → 134,5   53,4 →  37,6    36,2 →  20,4       106,3 →  90,5    9,4 → 25,2
Elefant    39,0 →  19,5   50,9 →  31,5  155,2 → 135,7   61,1 →  41,7    41,7 →  22,2        98,5 →  79,1    11,6 → 31,1
Pinguin    32,3 →  16,2   43,6 →  27,8  144,7 → 128,9   53,4 →  37,6    36,2 →  20,4       105,6 →  89,9    9,4 → 25,2
```
- Kopfball: der vorhandene Hüpfer (avatars.js: tilt + (senken + Kopf-Senkung) · hop) trägt: höchster Kopf im Stand und in der Luft je Tier
  höchstens 1,3 cm unter 0.16.x; der Hüpfer wächst dafür von 42 auf 61 cm (Teddy). Ball halten: Pfote ↔ gezeichneter Ball 18–23 → 19–22 cm.
- Rückennummer: `nummerFeld()` – bei kurzem Rumpf 17–20 cm statt 26 cm hoch, ≥ 4,9 cm unter der Rücken-Oberkante, ≥ 15 cm über dem Saum.
- Trainingspuppe: `RUMPF_PUPPE4 = 0.31` (gemessene Kopf-Senkung 31,1 cm bei den m-Vorlagen, 25,2 cm bei den f-Vorlagen).
- Tests nach T2 (vorher → nachher, Zeile gegen Zeile): kuscheltiere 17/17 → 17/17, avatar 15/16 → 16/16 (Zeitmessung), ik 14/14, gelenke 17/17,
  grafik 24/24 gleich; tierform 10/11 → 10/11: „Ball halten“ rechnete den Ball ohne die Kopf-Senkung (main.js zieht seit n14 0,6 · Kopf-Senkung
  ab) – mit Stufe 4 7,975 cm > 3 cm; Test rechnet jetzt wie main.js (−0,79 cm ✅); rot bleibt nur das bekannte „Laufen 7 m/s“ (0,332).
  n14.test: Asset-Teil vergleicht jetzt _n16 mit _n13 (die n14-Stufe selbst).
