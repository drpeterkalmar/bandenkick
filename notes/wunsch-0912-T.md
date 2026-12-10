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
- Langes Shirt: Hülle 1,6 cm (am Saum bis 3,0 cm, an den Ärmeln 2,0 cm: `weitSaum`, `weitAermel`) über Rumpf **und** Oberschenkel-Ansatz (Kegel der Oberschenkel bis 80 %), Saum waagrecht 14 cm unter dem
  Becken (Beinansatz; die Beine überlappen in der Mitte, der Saum läuft um beide), kurze Ärmel bis ¼ des Oberarms (Schnitt quer zum
  Oberarm, nur am Arm), Halsausschnitt und Oberkante wie bisher, Öffnung für den Schwanz (Stoff weicht 2 cm um ihn zurück, `bauplan`, `loch`); Netz 2600 Dreiecke (mit 1800 Sägezahn an den Ärmeln).
- Hautgewichte des Leibchens je Punkt vom nächsten Punkt des Körpers darunter (Rumpf, Arme, Beine), danach geglättet wie bisher – mit den
  Gewichten der Menschen-Haut (wie das kurze Leibchen) stach der Rumpf in Posen 2–4× so oft durch; breiteres Glätten, weichere Achsel oder
  Oberschenkel-Stoff halb am Becken brachten nichts (Probe `tests/node/leibchen_durch_probe.mjs`).
- Rückennummer: der Bau legt das Feld in die GLB-Extras (`Bip01.nummer` = [Mitte über dem Becken, Höhe, Breite]): 26 cm hoch wie bis
  0.16.x, Oberkante 3 cm unter der Rücken-Oberkante, Bogen 19 cm (an `_n16` gemessen 18,3–19,1 cm); `avatars.js nummerFeld(…, nf)` nimmt
  es, ohne Extras wie bisher. Ziffer-Unterkante 4,1–10,5 cm über der Schwanz-Öffnung.
- Ärmel-Länge abgestimmt (Teddy, quer/hoch in % von `_n16`): ohne Ärmel (Armlöcher wie bisher) 86/85, Saum 10 cm ohne Ärmel 81/80,
  Ärmel ¼ 110/117, ⅓ 112/120, ½ 117/125 → ¼ („kurzer Ärmelansatz“).
- `--s4kurz` baut Stufe 4 mit dem kurzen Leibchen nach `assets/kuscheltiere_s4` (nur Vergleichsfotos, nicht im Repo; byte-gleich zum Stand
  ccf8250), `--n16` weiter byte-gleich zu `assets/kuscheltiere_n16`. `KT_LEIBCHEN='{"aermel":0.3}'` ändert das Leibchen nur für einen Bau.
- Weitere Abstimmung nach den ersten Fotos (Keile der Oberschenkel am Saum, Sägezahn an den Ärmeln): Saum weiter (+1,4 cm) und Öffnung 2 cm
  → Beine am Saum im Stand 2 statt 507 (`_n16`) Kanten; Ärmel enger (0,4 statt 0,8 cm Zugabe) und feineres Netz. Verworfen (Probe/Fotos):
  seitlich weniger Saumweite (Beine stachen seitlich durch), Gewichte nur vom Körperteil darunter, Ärmel starr am Oberarm (mehr
  Durchdringungen), Armlöcher statt Ärmel (quer nur 86–91 %).

### Ergebnis (Probe `leibchen_probe.mjs`, je Tier in % von `_n16`; Stufe 4 bisher → neu)
| Tier (Nr.) | absolut | quer | hoch | Anteil an der Figur quer (`_n16`/bisher/neu) | Nummernfeld (Ziffer) `_n16` / bisher / neu |
|---|---|---|---|---|---|
| Teddy (7) | 69 → 94 % | 72 → 116 % | 72 → 125 % | 25 / 20 / 31 % | 26,0 (17,1) / 19,5 (12,8) / 26,0 (17,1) cm |
| Fuchs (10) | 70 → 91 % | 71 → 108 % | 74 → 114 % | 23 / 18 / 27 % | 26,0 (15,4) / 17,2 (10,2) / 26,0 (15,4) cm |
| Katze (4) | 69 → 95 % | 72 → 117 % | 73 → 126 % | 25 / 20 / 31 % | 26,0 / 19,5 / 26,0 cm |
| Loewe (8) | 69 → 95 % | 71 → 107 % | 69 → 109 % | 21 / 16 / 24 % | 26,0 / 19,5 / 26,0 cm |
| Hase (9) | 69 → 93 % | 72 → 118 % | 73 → 127 % | 23 / 18 / 29 % | 26,0 / 19,5 / 26,0 cm |
| Panda (11) | 69 → 93 % | 71 → 112 % | 73 → 116 % | 24 / 18 / 29 % | 26,0 (14,9) / 17,2 (9,9) / 26,0 (14,9) cm |
| Elefant (5) | 69 → 95 % | 70 → 118 % | 70 → 123 % | 21 / 16 / 26 % | 26,0 / 19,5 / 26,0 cm |
| Pinguin (6) | 71 → 90 % | 72 → 109 % | 74 → 114 % | 26 / 21 / 30 % | 26,0 / 17,2 / 26,0 cm |

Ziel (projiziert ≥ 95 % in beiden Kameras) bei allen acht erreicht: quer 107–118 %, hoch 109–127 %. Absolut (Ruhepose, eine Seite) 90–95 %:
das Shirt ist kürzer als die alte Weste, sichtbar ist aber mehr (Ärmel, Hüfte). Vorrat `_r055`: quer 126–137 %, hoch 128–144 %.
Durchdringung (Kanten Fell ↔ Leibchen, Summe über acht Tiere, `_n16` / bisher / neu): Beine im Stand 507 / 420 / 2, Schuss 807 / 727 / 548;
Schwanz je Pose ≈ 200 / 200 / 0–26; Handschuhe Hecht 397 / 0 / 113; Arme im Stand 670 / 368 / 322, **aber beim Jubel 213 / 277 / 879,
Jubel 2 241 / 239 / 1013, Hecht 678 / 336 / 988 und Rumpf beim Jubel 34 / 61 / 471, Hecht 22 / 83 / 422** (Arme hoch: Schulter- und
Achselstoff). Zusagen in `tests/node/torso.test.mjs` (neu 29 statt 20): Fläche quer/hoch ≥ 95 %, Anteil an der Figur ≥ `_n16`,
Nummernfeld 26 cm, Bogen 95–125 %, Abstand zu Rücken-Oberkante und Saum, Durchdringung Schwanz/Beine/Arme/Handschuhe (Stand, Lauf, Sprint,
Schuss, Halten, Hechten) ≤ `_n16` – Jubel ist dort nicht dabei.

### Tests (je einzeln über node_lauf.sh; vorher = Stand ccf8250, ✅/❌)
torso 20/0 → 29/0 · kuscheltiere 17/0 → 17/0 · tierform 11/0 → 11/0 · teamfarben 41/0 → 41/0 · zuschauer 36/0 → 36/0 · grafik 24/0 → 24/0 ·
n14 27/0 → 27/0 · avatar 16/0 → im Lauf unter Last 18: 15/1 (CPU-Zeit IK 0,689 ms > 0,25), danach bei Last 3 zweimal exit 0 (0,137 /
0,273 ms; unveränderter Stand gleich danach 0,211 / 0,058 ms – Zeitmessung, unabhängig vom Leibchen). tierform zwischendurch einmal ❌
(„Tatze gleitet 7 m/s“ 0,311 > 0,3; der Bezugswert 0.7.0 schwankt zwischen den Läufen 0,35–0,41 m/s), im Endlauf ✅ 0,283.
Kontrolle: `richtung_probe a1 dauer=1` → 0:5, 48af8ae235ddc63d; `b2` → 1:2, ecaf4268419fdf48. `_n16` byte-gleich (sha256 9/9, Neubau
`--n16` 8/8 byte-gleich), `--s4kurz` byte-gleich zu `assets/kuscheltiere_s4` (Teddy, Pinguin geprüft).

### Fotos (lokal, Chromium swiftshader; `tests/shots/leibchen/`, nicht im Repo) und Bildprüfer (wörtlich, gekürzt)
- `bogen/ansicht_vorn.jpg` (tierform=3 / Stufe 4 bisher / Stufe 4 lang): neutral: „Die untere Zeile zeigt den neuen Standard: Stufe 4 mit
  langem, T-Shirt-artigem Leibchen mit kurzen Ärmeln.“ Mannschaften: „Am leichtesten fällt die Zuordnung in der unteren Zeile. Das T-Shirt
  mit Ärmeln bedeckt die größte Fläche und hat eine klare Kleidungs-Silhouette, sodass es sich auch beim Fuchs als Kleidungsstück vom Fell
  abhebt.“ „Bei allen acht Figuren kommen die Arme sichtbar aus den Ärmeln, keines verschwindet im Leibchen.“ „Saum: Er ist nicht ganz
  glatt, sondern leicht wellig bis zackig („ausgefranst“).“
- `bogen/ansicht_hinten.jpg`: „Rückennummern: In allen drei Zeilen lauten sie von links nach rechts 7, 10, 4, 8 | 9, 11, 5, 6. Sie sind
  vollständig und lesbar.“ „Am größten und breitesten sind die Nummern in der unteren Zeile, knapp vor der oberen. In der Mittelzeile sind
  sie am kleinsten.“ Schwänze: „Fuchs, Katze, Löwe und Elefant kommen sauber unter dem Saum hervor … Bei Teddy, Hase und Panda sitzt das
  Schwanzknäuel direkt auf der Saumkante, beim Pinguin liegt der Schwanzkeil über dem Leibchen. Dort wirkt es so, als stächen sie durch den
  Stoff bzw. über die Kante. An den Ärmeln ist kein Durchstechen zu erkennen.“ (Probe: Schwanz ↔ Leibchen im Stand 0 Kanten.)
- `bogen/nah_vorn_hinten.png` (Teddy, Fuchs nah): „Die Ärmelränder sind klar gezackt bzw. ausgefranst. An beiden Schultern beider Figuren
  stehen dunkelrote bis braune Spitzen ab … Dort ist offensichtlich die dunkle Innen- bzw. Rückseite des Stoffs sichtbar.“ „Der Teddy-Schwanz
  kommt durch eine runde Öffnung im Stoff, die einen auffälligen dunkelbraunen Rand hat.“ „Die Nummern 7 und 10 sind vollständig und
  unverzerrt lesbar … die 7 etwa 1,3- bis 1,4-mal, die 10 etwa 1,5-mal so groß.“
- `bogen/nah_jubel_hecht.png`: „Echte Durchdringungen sind in der rechten Spalte kaum zu sehen, und die Handschuhe bleiben in beiden
  Hechtbildern sichtbar.“ „Beim Teddy im Jubel steht an seiner linken Schulter … ein deutlicher Stoffzipfel ab … Im Hecht steht beim Teddy am
  unteren Saum nahe der Hüfte ein oranger Zipfel ab.“ „Rechts ist es also mäßig schlechter, aber nicht kaputt.“
- Spielkamera, laufendes Spiel (`?farben=rot,blau`, gleiche Zufallsbesetzung vorher/nachher, Spielzeit 8 s; rot: Teddy, Katze, Pinguin,
  Elefant; blau: Hase, Loewe, Fuchs, Panda): `bogen/spiel_quer_vorher_nachher.png`, `bogen/spiel_hoch_vorher_nachher.png`. Neutral auf dem
  Bogen: quer „Die Spielszene ist in beiden Bildern identisch“, hoch „Die beiden Bilder unterscheiden sich nur minimal in Kameraausschnitt
  und Figurenposen“ – die Leibchen fallen auf der Bogengröße nicht als Unterschied auf. Zuordnung (Ausschnitt um die Spieler, je Bild
  einzeln gefragt): quer vorher 5 von 7 richtig („weißer Hase im roten Trikot (sicher)“ – falsch, Pinguin „eher zu Blau“ – falsch); quer
  nachher 7 von 7 richtig („Die Mannschaft erkenne ich an der Trikotfarbe (Oberteil)“; Hase „nur unsicher Blau“, Pinguin „mit geringer
  Sicherheit auf Rot“); hoch vorher 5 von 6 („orangefarbener Fuchs, dessen Kleidung rötlich wirkt … eher Team Rot, unsicher“ – falsch, er
  spielt bei Blau); hoch nachher 6 von 6 („Ebenfalls blau ist der orange Fuchs mit weißer Schwanzspitze rechts neben dem Elefanten
  (ziemlich sicher)“).

### Offen
- Ärmelränder und Schultern nah gezackt, dunkle Innenseite an Ärmeln und Schwanz-Öffnung sichtbar, Saum leicht wellig; Zipfel an den
  Schultern beim Jubel. Aus der Spielkamera (Totale) nicht zu sehen, in Nahaufnahmen schon.
- Arme hoch (Jubel, Hecht): deutlich mehr Kanten durch den Stoff als bei `_n16` (siehe oben); nur Probe + Nahfoto, keine Lösung.
- Nicht geprüft: echtes Handy/rog, Wiederholungen/Highlights-Kamera, andere Farbpaare als rot/blau und orange/blau.

## Leibchen – Feinschliff (10.12.: Nahaufnahmen „wie ein zerrissenes Shirt“)
Befund des Bildprüfers am Stand 368e632: Ärmelenden und Saum gezackt, dunkle rote Dreiecke an Ärmeln/Schultern (Innenseite des Stoffs),
dunkelbrauner Ring um den Teddy-Schwanz, im Hecht schwarze Stellen am Pinguin, Zipfel an der Pinguin-Schulter. Zweig nachgezogen
(`git merge --ff-only wunsch-0912` → 368e632, ging ohne Weiteres). Commits 70cd736 (A), c45bcfb (B), f34e3a6 (C), bff9f4e (D),
dc8bd20 + 77fbce4 (E), dieser (F).

### A – Ursache der Zacken (gemessen, `tests/node/leibchen_rand_probe.mjs`, Rechnung `leibchen_rand.mjs`)
Maß: je Öffnung die Randschleife (Kanten mit nur einem Dreieck), Abstand der Randpunkte von einer glatten Kurve durch dieselbe Schleife
(Fourier-Tiefpass über die Bogenlänge, Wellen unter 6 cm fallen weg), größter Wert in mm; dazu der Gewichtssprung zwischen Nachbarn am Rand.
- Stand 368e632, schon in der **Ruhepose**: Ärmel 4,4–7,3 mm, Saum Pinguin 6,3 mm (Mittel über die Tiere: Saum 2,4, Ärmel 5,7, Hals 1,4,
  Schwanz 2,3 mm). Dasselbe Leibchen ohne Ausdünnen geschnitten (`KT_LEIBCHEN='{"tris":200000}'`): Saum 0,4, Hals 0,4, Schwanz 0,2,
  Ärmel 2,4 mm. → Hauptursache: Das schon auf 2600 Dreiecke vereinfachte Netz wurde geschnitten (Schnittlinie linear durch grobe Dreiecke);
  dazu am Ärmel der **Knick** der Schnittfunktion (Ebene trifft „nur am Arm“, `Math.min`) – 2,4 mm auch am dichten Netz.
- In **Posen** kamen die **Gewichte** dazu: auch der dicht geschnittene Rand wurde 4–7 mm unruhig (Gewichte vom nächsten Körper-*Eckpunkt*:
  Sprünge zwischen Nachbarn bis 0,8; der Ärmel-Rand neben der Hüfte nahm Oberschenkel-Gewichte an).
- Behoben (`LEIBCHEN_LANG.fein`): dichtes Netz schneiden, Nullstelle längs jeder Kante genau (Regula falsi), erst dann auf `trisFein`
  vereinfachen (der Rand wird nur längs seiner selbst ausgedünnt); Ärmel-Ecke weich gerundet (`glatt` 2 cm, smin); Gewichte vom nächsten
  Punkt der Körper*fläche* (zwischen den Ecken gemittelt), welche Teile mitreden sagt die Hülle (Ärmel: Arm + Rumpf; Hüfte/Saum: Rumpf +
  Beine; Rumpf: Arme nur an der Schulter), weich nach Abstand (`tau` 8 mm), 2 Glätt-Durchgänge, längs jeder Randschleife gemittelt
  (`randGlatt` σ 4 cm). `--n16` und `--s4kurz` byte-gleich (geprüft Teddy, Pinguin bzw. Teddy).

### B – Öffnungen abgeschlossen (`umschlag`, `tests/node/leibchen_innen_probe.mjs`)
- An jeder Randschleife ein Streifen vom Stoff-Rand längs −Normale bis 1,5 mm in den Körper (Bündchen), Rand-Punkte doppelt mit den
  Gewichten des Stoff-Rands, innen die des Körpers, Normalen des Rands (von außen beleuchtet); im GLB `_RAND` (0,5 Rand, 1 innen).
  `avatars.js`: dort glatter Stoff (Musterzeile ohne Löcher/Streifen), keine Nummer, Nummer-Mitte ohne Streifen; bei Leibchen mit Umschlag
  wird die Rückseite **nicht mehr von innen beleuchtet** (Normale nicht umgedreht) → nie dunkler als außen. Alte Stufen unverändert.
- Einseitig? Messung (sichtbare Innenseite in % der sichtbaren Leibchen-Fläche, 60 Blickrichtungen von −15° bis 50°, 5 Posen, alle acht):
  0.16.x 0,18–0,37 % je Pose · Stand 368e632 0,70–2,17 % (schlimmste Einzelrichtung 23 %) · neu 0,10–0,34 % (höchstens 0,65 % je Tier
  und Pose, schlimmste Richtung 2 %). Nicht null (Falten in Lauf/Schuss) → einseitig gäbe es dort Löcher; das Material bleibt beidseitig,
  die Innenseite ist aber wie außen beleuchtet.
- Rest: An der **Schwanz-Öffnung** geht der Streifen längs −Normale, d. h. parallel zum Schwanz in den Körper – von hinten sieht man an ihm
  vorbei auf das Fell um den Schwanz: der dunkle Ring ist schwächer, aber nicht weg (Bildprüfer, s. u.). Besser wäre dort ein Streifen
  quer zum Schwanz bis an dessen Fläche (nicht mehr gebaut).

### C – Durchstechen (`tests/node/leibchen_durch_probe.mjs`, Kanten durch den Stoff, Summe 8 Tiere, je Tier schlimmster von 4 Zeitpunkten)
Mittel: Fell unter dem Stoff bis 2 cm eingezogen (`einzug`, ab 1 cm vom nächsten Stoff-Rand weich bis 3 cm; unsichtbar, nur unter dem Stoff).
Verworfen (Teddy+Pinguin, Jubel/Hecht Arme/Rumpf; ohne Einzug 236/116, 267/114): Ärmel nur vom Arm 252/148, Ärmel 1 cm weiter 227/145,
kürzere Ärmel (0,15) 199/48 mit Einzug, Arm-Gewichte weiter in den Rumpf-Stoff 194/43, sechs Glätt-Durchgänge kaum besser.

| Pose (Arme / Rumpf) | 0.16.x | Stand 368e632 | neu | neu ÷ 0.16.x |
|---|---|---|---|---|
| Lauf | 896 / 69 | 700 / 9 | 626 / 38 | 0,70 / 0,55 ✅ |
| Schuss | 853 / 218 | 569 / 124 | 560 / 434 | 0,66 ✅ / **1,99** ❌ (schlechter als 368e632) |
| Jubel | 213 / 30 | 879 / 471 | 801 / 174 | **3,8 / 5,8** ❌ |
| Hecht | 678 / 20 | 988 / 422 | 993 / 355 | 1,46 ✅ / **18** ❌ |

Ziel (≤ 1,5 × 0.16.x) **nur für Lauf, Schuss-Arme und Hecht-Arme erreicht**. Jubel und Rumpf im Hecht bleiben weit darüber (Ärmel über dem
Schultergelenk: der gehobene Oberarm fährt durch den Schulter-/Kragenstoff), Rumpf beim Schuss ist mit den neuen Gewichten schlechter als
vorher. Den Zipfel an der Pinguin-Schulter (Jubel) sieht der Bildprüfer „kaum noch“; die Seitenansicht mit erhobenen Armen (jubel2) zeigt
aber zusammengezogenen Stoff an Arm und Schulter und durchstechende Arme (s. F).

### D/E – Zusagen und Bau
`tests/node/torso.test.mjs` 29 → 46 Prüfungen (alle grün): fünf Öffnungen je Tier ohne Splitter; Rand-Unruhe Ruhepose ≤ 2 mm, Stand ≤ 4,
Lauf ≤ 7,5, Jubel ≤ 6, Hecht ≤ 7 mm; Innenseite ≤ 1 % je Tier/Pose, ≤ 0,4 % im Mittel; Umschlag-Material nur bei Leibchen mit Umschlag;
Durchstechen Lauf/Schuss-Arme ≤ 1 ×, Hecht-Arme ≤ 1,5 × 0.16.x (Ziel), Jubel ≤ 4 / 7 ×, Hecht-Rumpf ≤ 20 ×, Schuss-Rumpf ≤ 2,5 × (halten
nur den Stand fest); Fläche ≥ 95 %, Nummernfeld 26 cm wie bisher. Erster Bau mit 2400 Stoff-Dreiecken: `kuscheltiere.test` „Dreiecke je
Tier“ rot (10 169 > 9000) → `trisFein` 1150 (8768). Bau: alle acht + `--r055`, `_n16` byte-gleich (sha256 9/9).

| Tier | Rand Ruhe (mm) vorher → neu | Rand Posen max (mm) | Jubel A/R 0.16.x · vorher · neu | Hecht A/R 0.16.x · vorher · neu | Fläche quer/hoch % _n16 | KB vorher → neu |
|---|---|---|---|---|---|---|
| Teddy | 7,3 → 1,5 | 8,4 → 4,8 | 24/1 · 89/37 · 72/15 | 86/1 · 117/44 · 116/32 | 124 / 134 | 103 → 105 |
| Fuchs | 6,9 → 1,2 | 9,2 → 5,1 | 23/0 · 130/92 · 147/37 | 76/0 · 114/59 · 131/41 | 115 / 122 | 103 → 107 |
| Katze | 3,8 → 1,3 | 6,6 → 5,1 | 29/0 · 107/49 · 94/14 | 95/1 · 123/56 · 134/41 | 123 / 133 | 107 → 110 |
| Loewe | 5,9 → 1,2 | 8,4 → 4,5 | 29/2 · 111/67 · 78/13 | 83/2 · 131/60 · 111/48 | 114 / 118 | 115 → 118 |
| Hase | 6,4 → 1,2 | 6,6 → 3,8 | 29/0 · 99/58 · 68/17 | 83/0 · 118/52 · 127/51 | 124 / 135 | 105 → 108 |
| Panda | 8,5 → 1,1 | 8,4 → 5,0 | 22/8 · 102/80 · 86/42 | 79/8 · 111/49 · 119/48 | 117 / 123 | 100 → 104 |
| Elefant | 6,0 → 1,2 | 7,1 → 3,9 | 29/19 · 115/22 · 121/12 | 88/8 · 168/46 · 167/44 | 124 / 130 | 103 → 106 |
| Pinguin | 6,3 → 1,1 | 8,5 → 5,5 | 28/0 · 126/66 · 135/24 | 88/0 · 106/56 · 88/50 | 114 / 120 | 96 → 100 |

Nummernfeld 26,0 cm bei allen acht (Feld aus den GLB-Extras 8/8), Feldbreite als Bogen ≥ 96,4 % von 0.16.x (torso.test). Mittel der Rand-Unruhe (Saum/Ärmel/Hals/Schwanz, mm): Ruhe 2,4/5,7/1,4/2,3 →
1,0/1,1/0,9/1,2; Lauf 5,7/6,7/3,7/3,2 → 3,6/3,6/1,3/1,9; Jubel 3,3/6,6/5,4/2,4 → 2,1/3,2/2,4/1,3.

### F – Fotos (Prüfstand, Chromium swiftshader, 0 Seitenfehler; `tests/shots/leibchen/fein/`, Bögen `fein/bogen/`, nicht im Repo)
vorher = Fotos des Vorgängers (`tests/shots/leibchen/neu_nah_*.png`, Stand 368e632), nachher = `tests/leibchen_nah.py neu` (neu:
`nah_seite_jubel` = jubel2 von der Seite, `nah_vorn_o/_b`), Bögen `python3 tests/leibchen_fein_bogen.py`. Bildprüfer erst neutral, dann
gezielt; Urteile wörtlich (gekürzt). Endstand (trisFein 1150):
- `bogen/nah_vorn_hinten.png`: vorher „Durch die dunklen Dreiecke, die gezackten Ärmel und den Ring am Schwanz wirkt das Shirt eher
  zerrissen bzw. unfertig.“; nachher „Die Ärmelenden sind ruhiger und runder. Ein
  leicht gezacktes Muster bleibt an den Ärmelkanten, vor allem beim Fuchs …, das kann aber auch vom Punktmuster kommen“, „Die dunklen
  Dreiecke an den Schultern sind bei beiden Figuren vorn und hinten verschwunden“, Schwanz: „Um den Schwanz ist noch ein dunkler Rand
  sichtbar, eventuell etwas schwächer als vorher“; „Das Shirt wirkt weitgehend fertig und sauber.“
- `bogen/nah_jubel_hecht.png`: vorher „Eher nein“; nachher „Besser, aber noch nicht ganz. Vor allem die gezackten Teddy-Ärmel und die
  Restdunkelstellen beim Pinguin im Hecht wirken noch nicht sauber“, „Das Dreieck hinter dem Teddy-Hals ist noch ähnlich vorhanden“,
  Pinguin-Schulter: „ein deutlich abstehender Zipfel ist kaum noch zu sehen. Der Unterschied ist gering.“ Gesamt: „Vorher und Nachher
  unterscheiden sich nur geringfügig.“
- `bogen/nah_seite_jubel.png` (neu, Arme hoch von der Seite; vom Vorgänger gibt es kein Vorher): „Saum unten: Bei beiden weitgehend ruhig
  und rund“, aber „Eine saubere Ärmelkante ist bei keinem der beiden erkennbar. Teddy: Am Arm ist der Stoff sternförmig zu einem Punkt
  zusammengezogen“; „Um den nach unten verlaufenden Unterarm liegt eine dunkle, braun-orange Mulde bzw. ein dunkles Dreieck in der
  Shirtseite“; „Unterarm bzw. Pfote sticht in der seitlichen Flanke bzw. Brustseite durch den Stoff“, Pinguin „Ein Flügel sticht rechts
  seitlich unterhalb der Schulter durch“; „Der Arm- und Achselbereich wirkt jedoch nicht fertig … Es sieht weniger ‚zerrissen mit Fransen‘
  aus, eher wie durchstoßen und zerknüllt.“
- `bogen/alle_acht.png` (Kontaktbogen Orange vorn/hinten: Teddy, Fuchs, Katze, Löwe): Teddy „Der Saum ist vorne und hinten weitgehend
  ruhig und leicht wellig, nicht gezackt. Die Ärmelenden wirken rund“, „Weitgehend ja, bis auf den Schwanzdurchstoß“; Fuchs „Hinten wirken
  die Ärmelenden und der Saum (besonders links unten) gezackt bzw. ausgefranst, mit hellen Zacken an den Kanten“, „Fertig? Nein.“; Katze
  „Eher teilweise. Das Shirt selbst passt gut, der Schwanzaustritt ist aber unsauber“; Löwe „Weitgehend ja, bis auf den Schwanzaustritt“;
  „Gemeinsames Hauptproblem: Bei allen vier Tieren durchstößt der Schwanz das Shirt.“
- `bogen/alle_acht_b.png` (Kontaktbogen Blau: Hase, Panda, Elefant, Pinguin): „Die blauen Shirts wirken bei allen vier Tieren weitgehend
  fertig: Säume und Ärmel sind rund, es gibt keine offensichtlichen Löcher und kein durchstechendes Fell. Die Schwänze liegen sichtbar über
  dem Stoff.“ Panda: „dunkler Streifen am hinteren Kragen, mögliche Lücke oder möglicher Schatten“.

### Tests (je einzeln über node_lauf.sh, Endstand 77fbce4)
torso 46/46 ✅ · kuscheltiere 17/17 ✅ (mit 2400 Stoff-Dreiecken 16/17: Dreiecke je Tier) · avatar 16/16 ✅ bei Last 2,5 (erster Lauf
bei Last 15,8: 15/16, IK-Mehrzeit 0,419 > 0,25 ms – Zeitmessung; zweiter Lauf 0,214 ms) · tierform 11/11 ✅ · grafik 24/24 ✅ · teamfarben
41/41 ✅ · zuschauer 36/36 ✅ · n14 27/27 ✅ · `richtung_probe` a1 → 0:5, 48af8ae235ddc63d; b2 → 1:2, ecaf4268419fdf48 (wie erwartet).

### Offen
- Arme hoch (Jubel, jubel2): Ärmel folgen dem Oberarm nicht, raffen sich an der Schulter, Arm sticht durch Schulter-/Kragenstoff
  (3,8 × 0.16.x); Rumpf im Hecht 18 ×, beim Schuss 2 × 0.16.x. Wohl nur mit Ärmel-Gewichten, die dem Oberarm folgen, *und* einem eigenen
  Übergang an der Schulter (oder kürzeren Kappen) lösbar.
- Schwanz-Öffnung: Streifen quer zum Schwanz statt längs −Normale; der Bildprüfer liest den Schwanz über dem Saum bei allen vier orangen
  Tieren als „durchstößt das Shirt“, beim Teddy bleibt ein dunkler Rand.
- Bildprüfer am Endstand: Fuchs von hinten (Orange) Ärmelenden und Saum „gezackt bzw. ausgefranst, mit hellen Zacken“ – gemessen ist der
  Fuchs-Rand unauffällig (Ruhepose 1,2 mm); nicht weiter untersucht (Umschlag-Streifen im glatten Stoff, Fell oder Auflösung?). Panda:
  „dunkler Streifen am hinteren Kragen“. Teddy im Jubel: „Das Dreieck hinter dem Teddy-Hals ist noch ähnlich vorhanden“.
- Nicht geprüft: Spielkamera/laufendes Spiel mit dem Feinschliff (Fläche nur in Node gemessen), echtes Handy, Highlights-Kamera, andere
  Farbpaare als orange/blau, Vorher-Bild der Seitenansicht mit erhobenen Armen.
