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

### T3 – Fotos vorher/nachher (Prüfstand, erster Lauf)
Lauf: `WARTE_S=3000 WEBGL=swiftshader …/browser_lauf.sh 2400 …/python -u tests/torso_bilder.py alt neu` → 1 Seitenaufruf je Stand,
44 s, 0 Seitenfehler (Käfig 713 MB). Bögen mit `python3 tests/torso_bogen.py alt neu`. Gesichert unter `tests/shots/torso/t3_lauf1/`
(Rohbilder + `bogen/`; Ordner ist per .gitignore nicht im Repo). Urteile des Bildprüfers (wörtlich, gekürzt):
- `bogen/ansicht_vorn.jpg`, neutral: „Unten sind dieselben acht Figuren in derselben Anordnung und Pose zu sehen, jetzt in der neuen
  Standarddarstellung „Stufe 4“. Farben und Tiermerkmale sind gleich geblieben. Die Oberteile sind jedoch kürzer und sitzen höher …“
- `neu_vorn_orange.png`, kritisch: „Die Arme setzen an den Schultern an … Die Pfoten hängen neben den Oberschenkeln, sehr nah daran, auf
  Höhe der Oberschenkelmitte.“ „Der Kopf sitzt auf dem Rumpf.“ „Die Beine sind für ein Kuscheltier zu lang.“ „Etwas mehr Abspreizung
  (A-Pose um ein paar Grad) würde mögliche Kollisionen beseitigen, vor allem beim Fuchs.“
- `bogen/ansicht_hinten.jpg`: Nummern oben/unten 7, 10, 4, 8, 9, 11, 5, 6 – „In beiden Zeilen sind alle Nummern vollständig. Keine ist
  unten am Trikotsaum abgeschnitten.“ „Unten sind die Nummern deutlich kleiner … aus größerer Kameradistanz könnten sie aber grenzwertig
  werden.“ „Alle Schwänze setzen in beiden Versionen mittig am unteren Trikotsaum bzw. am Po an.“
- `bogen/ansicht_seite.jpg`: „Die Verkürzung steckt fast ausschließlich im Rumpf. Kopfgröße und Beinlänge bleiben etwa gleich.“ „Problem:
  Arme zu lang für den kürzeren Rumpf, Pfoten in den Oberschenkeln, v. a. Katze, Fuchs, Panda“; „Leibchen … zu kurz, Fellstreifen über
  der Hüfte (Teddy, Katze, Löwe)“; „Füße: ok bei allen“; Schwanz „ok; Panda am Trikotsaum prüfen“; „Löwe (Mähne/Trikot) prüfen“.
- `bogen/pose_kopfball.jpg`: „Die Köpfe und Bälle liegen aber links und rechts praktisch auf derselben Höhe.“ Ball in BEIDEN Ständen am
  oberen Hinterkopf statt an der Stirn (Prüfstand-Ball fest 0,14 m vor der Figur – kein Rückschritt von Stufe 4).
- `bogen/pose_schuss.jpg`: links Fuß am Ball, rechts Bein gehoben ohne Kontakt – Ursache: `Avatar` würfelt die Gangphase
  (`this.phase = Math.random()`), die Stände zeigten verschiedene Phasen. Prüfstand setzt Phasen jetzt fest (`av.phase = 0`).
  Zusätzlich rechts: „die Pfote … scheint in den Oberschenkel bzw. die Hüfte einzutauchen“ (Teddy), Pinguin-Flosse „überlappt mit dem
  Ober- bzw. Hüftbereich des Schussbeins“.
- `bogen/pose_jubel.jpg`: Teddy hebt die Arme in BEIDEN Ständen nicht (Clip „cheer“ des m-Satzes); rechts „Die Leibchen wirken bauchig und
  stehen seitlich ab … Beim Pinguin … fast wie ein aufgeblasener Schwimmring“.
- `bogen/pose_hecht.jpg`: „Abstürze, fehlende Teile oder verzerrte Geometrie gibt es rechts nicht.“ Arme in beiden Ständen am Körper
  statt über dem Kopf (Prüfstand-Pose, kein Rückschritt); rechts „reichen die Hände jetzt bis über die Oberschenkel“.
- Grobe Knochen-Probe `tests/node/torso_probe.mjs` (Pfote ↔ Bein): Lauf/Sprint 7–10 cm näher als bei 0.16.x.
Folgerung für T4: (1) Po-Ellipsoid nicht mitstauchen (er liegt unter dem Becken; sein Stauchen ließ die Oberschenkel-Ansätze unter dem
Leibchen hervorkommen), (2) Bauch/Brust etwas weniger stauchen (rumpfH 0,6), (3) Ärmchen bei kurzem Rumpf leicht abspreizen.

### T4 – Nachbesserung (gleiche Kürzung) und Vorrats-Satz rumpf 0,55
Zwei Runden (Fotos je Runde, Rohbilder der ersten Runde in `tests/shots/torso/t4_lauf2/`):
1. Po nicht mitstauchen (`rumpfPo: 1`), Bauch/Brust × 0,6, Ärmchen 15° abgespreizt. Bildprüfer, Seitenansicht: Zeile „nachgebessert“
   „kaum von Zeile 2 zu unterscheiden“ – Fellstreifen an der Hüfte und Brust-Wulst blieben; Frontansicht: Pfoten frei, aber „eher steif …
   Hampelmann“, Vorschlag 10–14°.
2. Endstand: `TIERFORM = { ...TIERFORM13, rumpf: 0.385, rumpfH: 0.6, rumpfPo: 1, bauchVoll: true }` – Wirbel exakt halb wie T2; der Bauch
   füllt den kurzen Rumpf als ein runder Ballen (Bauch-Ellipsoid von 6 cm unter dem Becken bis 2 cm über den Hals statt gestaucht), Po wie
   bis 0.16.x, Brust × 0,6. `src/render/avatars.js`: `ARM_SPREIZ = 0.21` rad (12°) Abspreizen der Oberarme bei kurzem Rumpf (Anteil aus den
   GLB-Extras: rumpf 0,77 → 0, 0,385 → ganz, 0,55 → 57 %), nach dem Clip, nicht beim Ball-Halten, in der Bereitschaft, im Hechtsprung;
   `?tierform=3` und Menschen unverändert. Der wörtliche Bau bleibt als `TIERFORM4_WOERTLICH` (`--wort`, nicht im Repo).
- Vorrat `assets/kuscheltiere_r055/` (812 KB): rumpf 0,55 mit derselben Nachbesserung (Brust 0,77, Po bleibt, runder Bauch), nicht
  eingehängt; ansehen: `tools/kuscheltier_view.html?spieler=4&ordner=kuscheltiere_r055`. Maße (cm, _n16 → r055):
```
Maße in der Ruhepose (cm), je Tier 0.16.x (_n16) → neu:
Tier      Wirbelkette   Becken→Hals   Gesamthöhe    Leibchen-Höhe  Schulter über Hüfte  Kopf-Unterkante  Kopf-Senkung (GLB)
Teddy      39,0 →  27,8   50,9 →  39,8  159,0 → 147,9   61,2 →  50,1    41,7 →  30,6       111,8 → 100,6    11,6 → 22,7
Fuchs      32,3 →  23,1   43,6 →  34,6  159,0 → 150,0   53,4 →  44,4    36,2 →  27,2       106,9 →  97,9    9,4 → 18,5
Katze      39,0 →  27,8   50,9 →  39,8  161,8 → 150,7   61,2 →  50,0    41,7 →  30,6       112,1 → 101,0    11,6 → 22,7
Loewe      39,0 →  27,8   50,9 →  39,8  164,6 → 153,5   61,1 →  50,0    41,7 →  30,6        95,4 →  84,3    11,6 → 22,7
Hase       39,0 →  27,8   50,9 →  39,8  194,0 → 182,9   61,1 →  50,0    41,7 →  30,6       110,7 →  99,6    11,6 → 22,7
Panda      32,3 →  23,1   43,6 →  34,6  150,3 → 141,3   53,4 →  44,4    36,2 →  27,2       106,3 →  97,3    9,4 → 18,5
Elefant    39,0 →  27,8   50,9 →  39,8  155,2 → 144,0   61,1 →  50,0    41,7 →  30,5        98,5 →  87,4    11,6 → 22,7
Pinguin    32,3 →  23,1   43,6 →  34,6  144,7 → 135,7   53,4 →  44,4    36,2 →  27,2       105,6 →  96,6    9,4 → 18,5

```
- Tests Endstand (vorher bd08b9c → nachher): torso – → 20/20 (neu, auch `KT_NEU=assets/kuscheltiere_r055` 20/20), kuscheltiere 17/17 → 17/17,
  tierform 10/11 → 11/11 (das schwankende „Laufen 7 m/s“ 0,325 → 0,246 m/s bei Grenze 0,30; „Ball halten“ rechnet jetzt wie main.js),
  avatar 15/16 → 16/16 (Zeitmessung „Mehrzeit durch IK“ schwankt: einmal 0,266 ms rot, im letzten Lauf grün), ik 14/14 → 14/14, gelenke
  17/17 → 17/17, grafik 24/24 → 24/24, n14 27/27 → 27/27 (Werte Zeile für Zeile gleich, nur die Bezeichnung „(?tierform=3)“ neu; 628 s → 259 s).
  Vergleichswerte unverändert: a1 0:5 `48af8ae235ddc63d`, b2 1:2 `ecaf4268419fdf48`.
- Knochen-Probe Pfote → Bein (cm, schlimmster Wert aus Stand/Lauf/Sprint/Schuss): 0.16.x m-Tiere −1 / f-Tiere +4, T2 ohne Abspreizen Lauf
  +2 / +4, Endstand −1 / +2.
- Kopfball: höchster Kopf je Tier wie 0.16.x (≤ 1,3 cm), Hüpfer 42 → 61 cm (Teddy). Kopfmitte im Kopfball-Stand 3–6 cm weniger weit vorn
  (kürzerer Hebel bei der Vorneigung; Probe im Scratch). Der Prüfstand-Ball sitzt in BEIDEN Ständen in der Kopfkugel (fester Bezugspunkt,
  keine Kontakt-Rechnung) – ein Kontakt-Foto im laufenden Spiel fehlt.

### Fotos Endstand (Prüfstand, SwiftShader, 0 Seitenfehler; `tests/shots/torso/bogen/`, Spalten/Zeilen: vorher · wörtlich · Standard · Vorrat)
Urteile des Bildprüfers (wörtlich, gekürzt):
- `stand_neu.jpg` neutral („Was ist zu sehen?“): „acht 3D-gerenderte Kuscheltier-Figuren in zwei Sportteams, jeweils stehend in Vorder-,
  Seiten- und Rückansicht … Team Orange: Teddy (7), Fuchs (10), Katze (4), Löwe (8); Team Blau: Hase (9), Panda (11), Elefant (5),
  Pinguin (6)“; „Die Rückennummern sind gut lesbar.“
- `ansicht_seite.jpg`: „Fellstreifen … weitgehend ja, er ist weg.“ „Taille bzw. Brust-Wulst weg, runder Bauch: ja.“ „Kopf auf dem Rumpf: ja,
  in allen Zeilen.“ Füße „stehen in allen Zeilen auf dem Boden“, Schwänze „hinten auf Hüft- bzw. Gesäßhöhe“. „Zeile 3 (Standard) wirkt am
  stimmigsten.“ Pfoten von der Seite „nicht entscheidbar, aber unauffällig“.
- `ansicht_vorn.jpg`: Zeile 3 Pfoten „frei“ (Fuchs, Katze; Panda/Pinguin „geometrisch frei, aber … schwarz auf schwarz“), Armhaltung
  „eher steif … tolerierbar“, Leibchen „Saum: sauber gerundet“, „Querfalte … weitgehend verschwunden“, Elefant „stimmig“, Pinguin-Bauchfleck
  „nirgends zu sehen“ (liegt in allen Ständen unter dem Leibchen), Proportionen „insgesamt niedlich, nicht kaputt“; „Zeile 3 ist klar die
  beste Variante“.
- `ansicht_hinten.jpg`: Zeile 3 Nummern 7, 10, 4, 8, 9, 11, 5, 6 – „Keine ist vom Kopf, von der Mähne oder von Ohren verdeckt, und keine ist
  am Saum abgeschnitten.“ Zweistellige kleiner; „Löwe … der Abstand ist aber der knappste“; „von hinten ragt kein Arm durch den Rücken“.
- `pose_lauf.jpg`: Spalte 3 „nicht sichtbar kaputt, aber Pfote und Flosse liegen gefährlich nah am bzw. eventuell im Bauch“ (Seitenansicht,
  Tiefe nicht entscheidbar); Vorrat 0,55 „entschärft die Kontaktzonen sichtbar“.
- `pose_schuss.jpg`: gleiche Phase in allen Spalten; Fuß ↔ Ball „hat sich durch Stufe 4 also nicht verändert“ (Prüfstand-Pose ohne
  Kontakt, schon vorher); Pinguin-Flossenspitze „bis nah an den Oberschenkelansatz des Schussbeins“.
- `pose_kopfball.jpg`: Pinguin „Kontakt ≈ gleich“; Teddy-Ball in Spalte 3 „nicht sichtbar“ (in der Kopfkugel bzw. dahinter); Sprung „ca.
  25 px (12–15 % Körperhöhe) höher als in Spalte 1, sichtbar mehr als ‚im Stand‘, aber nicht extrem“.
- `pose_jubel.jpg`: „Spalte 3 behebt die Verformung aus Spalte 2 und ist gegenüber Spalte 1 ohne erkennbare Regression“; Teddy hebt die Arme
  in keiner Spalte (Clip, schon vorher).
- `pose_hecht.jpg`: „Spalte 3 ist gegenüber Spalte 1 keine Verschlechterung“; Handschuhe in beiden kaum sichtbar, Arme zeigen zu den Füßen
  (Prüfstand-Pose, schon vorher).

### Spiel-Fotos (echtes Spiel, `tests/torso_spiel.py neu alt`, SwiftShader, je Stand ein Seitenaufruf, 0 Seitenfehler)
`?nosw&nohelp&play&startprobe=0&zufallsteams=0&spieler=4[&tierform=3]`, Bots aus, alle acht auf der Mittellinie, angehalten, Kamera
von vorn/hinten → `tests/shots/torso/spiel_{neu,alt}_{vorn,hinten}.png`, Bogen `bogen/spiel_vorher_nachher.jpg`. (Erster Versuch ohne
`&play` hing im Startbild – keine Bilder, nach 9 min per PID beendet.) Bildprüfer:
- `spiel_neu_vorn.png` neutral: „ein Screenshot aus einem niedlichen 3D-Fußballspiel, in dem Plüschtiere in einem kleinen Fußballkäfig
  gegeneinander antreten … die Figuren stehen wie zur Aufstellung nebeneinander“.
- `bogen/spiel_vorher_nachher.jpg` kritisch: „Nachher sind sie deutlich kompakter und gedrungener … wirkt wie ein echtes Plüschtier bzw.
  eine Chibi-Figur“; „Die Köpfe sitzen in allen Nachher-Ansichten sauber auf dem Rumpf“; „Ich sehe kein offensichtliches Clipping in Bauch
  oder Beine“; „Die Trikots … bedecken den Rumpf weiterhin vollständig“; Handschuhe „sitzen bei Bär und Hase … korrekt“; Rückennummern
  6, 5, 11, 9, 8, 4, 10, 7 lesbar, „‚11‘ (Panda) und ‚10‘ (Fuchs) sind die Schwachstellen … nur knapp lesbar“; „Die rechten Figuren wirken
  stimmig, nicht kaputt“.

### Offen / nicht geprüft
- Im Spiel nur Standbilder (alle acht nebeneinander, angehalten); Lauf, Schuss, Kopfball, Hechten im Spiel nicht fotografiert (nur Prüfstand).
  Trainingspuppe (`RUMPF_PUPPE4`) und Zuschauer-Atlas nicht gezielt fotografiert (Zuschauer nur klein im Hintergrund der Spielfotos).
- Zuschauer: der Atlas rendert die neuen Figuren ohne Avatar-Klasse (kein Abspreizen) – unverändert `zuschauer.js`, nicht fotografiert.
- `tools/update_sw.py` (nicht angefasst): `kuscheltiere_n16` und `kuscheltiere_r055` gehören in die Ausnahme-Liste (Zeile 9) wie n9/n10/n13.
- `tests/node/vier.test.mjs` Text „aus assets/kuscheltiere auch bei ?tierform=0/1/2“ ist veraltet (Prüfung selbst stimmt), nicht gelaufen.

## Leibchen (Nacharbeit 10.12.: Mannschaften aus der Spielkamera kaum zu unterscheiden)
Auftrag: Mit halbem Rumpf war das Leibchen nur noch ein schmales Band (Bildprüfer: „orangefarbene Tiere mit blauer Hose“), zweistellige
Rückennummern knapp lesbar. Ziel: projizierte Leibchen-Fläche je Tier ≥ 95 % von `_n16` (`?tierform=3`) in beiden Spielkameras, Rückennummer
so groß wie bei `_n16`, kurzer Rumpf bleibt. Zweig nachgezogen (`git merge --ff-only wunsch-0912` → ccf8250).

### Messung (Node, `tests/node/leibchen_probe.mjs`, Rechnung `tests/node/leibchen_flaeche.mjs`)
- absolut: Dreiecke mit dem Leibchen-Material im GLB (Ruhepose, eine Seite).
- projiziert: sichtbare Leibchen-Fläche (z-Puffer gegen die ganze Figur), Parallelprojektion aus der Spielkamera – quer 8,4 m hoch und 13 m
  seitlich (33° von oben), hoch 13,8 m hoch hinter dem Tor (Neigung 50°, `camera.js` o3) –, Mittel über 12 Blickrichtungen um die Figur und
  zwei Posen (Stand, Lauf 3 m/s) der echten Avatar-Klasse (mit Ärmchen-Abspreizen).
- Rückennummer: Feld aus dem Attribut `aNum` der Avatar-Klasse zurückgerechnet (Höhe, Mitte, Bogenbreite). Ziffer = fester Anteil der
  Feldhöhe (Textur 64 × 96; im Test-Chromium gemessen: „7“ 0,656, „10“ 0,594, „11“ 0,573 der Feldhöhe).
- Vorher (Stufe 4 mit kurzem Leibchen): absolut 69–71 %, quer 70–72 %, hoch 69–74 % von `_n16`; Anteil an der sichtbaren Figur quer 16–21 %
  (`_n16` 21–26 %); Nummernfeld 17,2–19,5 cm hoch (`_n16` 26 cm) → Ziffer „10“ (Fuchs) 10,2 cm statt 15,4 cm.

### Bau (`tools/kuscheltiere_formen.mjs` LEIBCHEN_LANG, `tools/build_kuscheltiere.mjs`)
- Langes Shirt: Hülle 1,6 cm über Rumpf **und** Oberschenkel-Ansatz (Kegel der Oberschenkel bis 80 %), Saum waagrecht 14 cm unter dem
  Becken (Beinansatz; die Beine überlappen in der Mitte, der Saum läuft um beide), kurze Ärmel bis ¼ des Oberarms (Schnitt quer zum
  Oberarm, nur am Arm), Halsausschnitt und Oberkante wie bisher, Öffnung für den Schwanz (Stoff weicht 1,2 cm um ihn zurück, `bauplan`).
- Hautgewichte des Leibchens je Punkt vom nächsten Punkt des Körpers darunter (Rumpf, Arme, Beine), danach geglättet wie bisher – mit den
  Gewichten der Menschen-Haut (wie das kurze Leibchen) stach der Rumpf in Posen 2–4× so oft durch; breiteres Glätten, weichere Achsel oder
  Oberschenkel-Stoff halb am Becken brachten nichts (Probe `tests/node/leibchen_durch_probe.mjs`).
- Rückennummer: der Bau legt das Feld in die GLB-Extras (`Bip01.nummer` = [Mitte über dem Becken, Höhe, Breite]): 26 cm hoch wie bis
  0.16.x, Oberkante 3 cm unter der Rücken-Oberkante, Bogen 19 cm (an `_n16` gemessen 18,3–19,1 cm); `avatars.js nummerFeld(…, nf)` nimmt
  es, ohne Extras wie bisher. Ziffer-Unterkante 4,9–11,3 cm über der Schwanz-Öffnung.
- Ärmel-Länge abgestimmt (Teddy, quer/hoch in % von `_n16`): ohne Ärmel (Armlöcher wie bisher) 86/85, Saum 10 cm ohne Ärmel 81/80,
  Ärmel ¼ 110/117, ⅓ 112/120, ½ 117/125 → ¼ („kurzer Ärmelansatz“).
- `--s4kurz` baut Stufe 4 mit dem kurzen Leibchen nach `assets/kuscheltiere_s4` (nur Vergleichsfotos, nicht im Repo; byte-gleich zum Stand
  ccf8250), `--n16` weiter byte-gleich zu `assets/kuscheltiere_n16`. `KT_LEIBCHEN='{"aermel":0.3}'` ändert das Leibchen nur für einen Bau.
