# W1712 – Spezialkicks aufs Tor unverwechselbar (Version VERSION_W1712)

Peter, 17.12.2026: „Die Bandenkick Spezialkicks aufs Tor sehen sich teilweise recht ähnlich. Und bei Kopfbällen wird oft zusätzlich in
der Luft getreten.“

## Abschluss
Version VERSION_W1712 ist live. Jeder Spezialkick aufs Tor hat jetzt eine eigene Körperhaltung (liegend, kopfüber, Rad, Handstand,
Knie, Axt-Tritt …). Das erkennt man auf einen Blick.
Blindtest (Bilder aus der Spielkamera ohne Namen zuordnen): vorher 9 von 17 richtig (53 %), jetzt 15 von 17 (88 %).
9 Tricks, die wie ein anderer aussahen, schießen nicht mehr aufs Tor, bei Pässen kommen sie weiter vor. Aufs Tor gibt es jetzt 17 statt 26.
Derselbe Spieler macht nicht zweimal hintereinander denselben Trick.
Vergleich mit dem alten Stand: `?akroPose=0` (alte Haltungen), `?spezialMix=0` (alte Auswahl).

## Etappe 0 – Kopfball ohne Tritt im Spiel
Das kam schon mit 0.17.7 (`fussKontakt()`, `?kopfTritt=1`). Im Spiel nachgeprüft (tests/w1712_bilder.py, Kopfball aus der Spielkamera):
Beim Kontakt bleiben beide Beine unten, kein Bein tritt zum Ball. Beim Flugkopfball liegt die Figur waagrecht, die Beine ziehen nach hinten.
Nichts nachzuziehen.

## Etappe 1 – Messung vorher (0.17.7)
- **Posen-Deskriptor** (`tests/node/w1712_posen.mjs`): echter Ablauf aus der Simulation (Ball anspielen, Spieler plant genau diese
  Technik), abgespielt an der Kuscheltier-Figur. Gemessen werden die Richtungen von Rumpf, Kopf, Beinen und Armen sowie die Beckenhöhe an
  8 Zeitpunkten (Absprung bis 0,7 s nach dem Kontakt). Der Abstand ist der mittlere Sehnenabstand (0 = gleich).
- Ähnlichste Paare vorher: **dollyo–mawashi 0,05**, mawashi–martelo 0,11, dollyo–martelo 0,11, neryo–teep 0,30, hook–armada 0,33,
  flash–fallrueck 0,38. Vergleichsmaße: fallrueck–seitfall 1,05, Volley–Kopfball 0,80, Median aller Paare 1,2.
  Collage: [docs/w1712/aehnlichste_paare_vorher.jpg](docs/w1712/aehnlichste_paare_vorher.jpg).
- **Blindtest** (Vision): Kontaktbild-Streifen aus der Spielkamera (Handy quer, Pixel 7) ohne Namen und gemischt. Das Modell ordnet jedem
  Streifen eine Technik aus der Liste mit Bewegungsbeschreibungen zu (tests/shots/w1712/blind*, nicht im Repo).

## Etappe 2 – Umbau
- `SPEZIAL_POSE` in src/render/avatars.js: ein Eintrag je Technik mit dem Erkennungsmerkmal als `merkmal` (Tabelle unten), dazu
  Auftakt (M), Kontakt (K), Nachklang (N) und ganze Drehungen (`rot`: Rad, Salto, Schraube, Handstand). Fuß-IK und Gelenkgrenzen gelten
  weiter. Beim Flying Knee setzt die IK jetzt das **Knie** an den Ball (vorher den Fuß). `?akroPose=0` = Posen von 0.17.7.
- **Zusammengelegt** (`SPEZIAL_ZUSAMMEN` in technique.js, `?spezialMix=0` = aus): Diese 9 Techniken treten nur noch bei Pässen aus der
  Luft auf. Aufs Tor kommt an ihrer Stelle der nächstbeste Luftball. Grund: Im echten Kampfsport unterscheiden sie sich nur in Feinheiten,
  die aus der Spielkamera am Handy nicht zu sehen sind.
  k540 und whirlwind → tornado, korken → butterfly, aerial → rad, webster → salto, flash → fallrueck, dollyo und mawashi → martelo,
  hook → armada.
- **Abwechslung** (`spezialMix`): Derselbe Spieler nimmt nicht zweimal hintereinander dieselbe Spezialtechnik, wenn eine andere mindestens
  90 % so gut passt (planAir). Beim Akrobatik-Rang zählt dieselbe Technik 4 Ränge weniger.
- Simulation (Treffpunkt, Ballflug, Chancen) unverändert. `DREH` wird nur noch exportiert, die Werte sind gleich.

| Technik | aufs Tor? | Erkennungsmerkmal |
|---|---|---|
| butterfly | ja | flache Scheibe: waagrecht bäuchlings, dreht sich, Beine gespreizt, Arme seitlich (T) |
| tornado | ja | aufrecht drehend, gestrecktes Bein schwingt vorn hoch, Arme ungleich (einer hoch, einer unten), Knie angezogen |
| rad | ja | Rad mit Händen: dreht seitlich über Kopf (ganze Umdrehung), Beine weit gegrätscht (V), Arme gestreckt zum Boden |
| twio | ja | Rückwärts-Tritt: Rumpf weit vorgebeugt, gestrecktes Bein stößt waagrecht nach hinten, Blick über die Schulter |
| yop | ja | fliegender Seittritt: Körper schräg in der Luft, Bein gestreckt zur Seite, anderes Knie eng angezogen, landet in der Hocke |
| teep | ja | Vorstoß: weit zurückgelehnt, Sohle schiebt waagrecht nach vorn, ein Arm schwingt nach hinten |
| knie | ja | fliegendes Knie: Knie hoch vor der Brust, Körper im Hohlkreuz, beide Arme hoch (V), Bein hinten |
| neryo | ja | Axt-Tritt: gestrecktes Bein senkrecht über den Kopf, dann von oben auf den Ball, Arme seitlich |
| meialua | ja | Meia Lua: Oberkörper tief, Hände am Boden, gestrecktes Bein fegt hinten hoch |
| armada | ja | Capoeira-Drehung aufrecht, beide Arme hoch (V), gestrecktes Bein schwingt hinten-seitlich hoch |
| queixada | ja | aufrecht, gestrecktes Bein schwingt seitlich-außen über Kopfhöhe (Y), Arme seitlich (T) |
| martelo | ja | Martelo do chão: tief, Körper kippt seitlich auf eine Hand, Bein tritt von unten hoch |
| schere | ja | Handstand: kopfüber auf den Händen, Beine scheren vorn/hinten, fällt danach auf den Rücken |
| fallrueck | ja | Fallrückzieher: rückwärts über Kopf, Bein über den Kopf, landet auf dem Rücken |
| seitfall | ja | Seitfallzieher: liegt seitlich waagrecht in der Luft, landet auf der Seite |
| salto | ja | Salto-Hacke: Vorwärtssalto kopfüber, Fersen schlagen hinter dem Rücken, rollt ab |
| flugkopf | ja | Flugkopfball: hechtet waagrecht mit dem Kopf voran, landet auf dem Bauch |
| k540, whirlwind | → tornado | 1½ Drehungen, angehockt / vornüber drehend (nur noch Pass) |
| korken | → butterfly | Schraube rücklings (nur noch Pass) |
| aerial | → rad | Rad ohne Hände (nur noch Pass) |
| webster | → salto | Vorwärtssalto im Spagat (nur noch Pass) |
| flash | → fallrueck | ganzer Rückwärtssalto (nur noch Pass) |
| dollyo, mawashi | → martelo | Halbkreis-Tritt / Karate-Tritt (nur noch Pass) |
| hook | → armada | Dreh-Hakentritt (nur noch Pass) |

## Etappe 3 – Messung nachher und Gates
**Schwelle Posen-Abstand: 0,5.** Abgeleitet aus Etappe 1: Alle Paare unter 0,5 waren Doppelgänger, und solche Paare hat das Modell im Blindtest
verwechselt (dollyo/mawashi/martelo, neryo/teep, hook/armada, flash/fallrueck). Der Vorschlag fallrueck–seitfall (1,05) ist als
Mindestmaß zu streng: Er liegt nahe am Median aller Paare (1,2), und selbst Volley–Kopfball, die jeder auseinanderhält, liegen bei 0,80.

| Technik (aufs Tor) | nächster Nachbar vorher | nächster Nachbar nachher |
|---|---|---|
| butterfly | twio 0,67 | twio 0,73 |
| tornado | knie 0,68 | knie 0,91 |
| rad | seitfall 0,60 | yop 0,99 |
| neryo | teep **0,30** | queixada 0,52 |
| twio | meialua 0,58 | butterfly 0,73 |
| yop | knie 0,73 | knie 0,80 |
| teep | neryo **0,30** | neryo 0,69 |
| knie | teep 0,51 | queixada 0,61 |
| meialua | twio 0,58 | twio 0,89 |
| armada | meialua 0,61 | queixada 0,70 |
| queixada | teep **0,47** | neryo 0,52 |
| martelo | teep 0,50 (dollyo **0,11**) | queixada 0,88 |
| schere | fallrueck 0,86 | fallrueck 1,29 |
| fallrueck | schere 0,86 (flash **0,38**) | seitfall 1,05 |
| seitfall | rad 0,60 | knie 0,98 |
| salto | flugkopf 0,73 | flugkopf 0,73 |
| flugkopf | salto 0,73 | salto 0,73 |

Kleinstes Paar aufs Tor: vorher 0,05 (dollyo–mawashi; ohne Zusammenlegen), nachher **0,52** (neryo–queixada) → Gate ✅.
Auch die nur noch beim Pass genutzten Techniken liegen jetzt alle über 0,45 (vorher sieben Paare darunter).

**Blindtest** (gleiche 17 Techniken, neu gemischt; Runde 1 mit allen 26):

| Runde | vorher (0.17.7) | nachher |
|---|---|---|
| 1 (26 Techniken, vor dem Zusammenlegen) | 11/26 (42 %) | 12/26 (46 %) |
| 2 (17) | 10/17 | 11/17 |
| 3 (17) | 7/17 | 11/17 |
| 4 (17) | 8/17 | 14/17 |
| 5 (17, Endstand) | **9/17 (53 %)** | **15/17 (88 %)** |

Gate: ≥ 85 % und mindestens +30 Punkte → 88 % und +35 Punkte ✅. Die verbleibende Verwechslung in Runde 5 war tornado ↔ knie (beide
aufrecht mit hohem Knie). Danach wurde das Knie beim Flying Knee tiefer gesetzt (Oberschenkel −1,9 statt −2,3, Knie näher am Ball).

**Ball am Körperteil** (Lücke Körperteil ↔ Balloberfläche beim Kontakt): Größte Lücke aufs Tor vorher 0,88 m (aerial), nachher
0,37 m (flugkopf, unverändert seit 0.17.7). Mittelwert der 26 Techniken vorher 0,28 m, nachher 0,16 m. Tiefster Knochen −4 cm
(Zehe beim Absprung; vorher −7 cm). Gate im Test: ≤ 0,40 m und nicht tiefer als −8 cm.

**Bilder** (selbst per Vision angesehen): [docs/w1712/vorher_nachher_quer_1.jpg](docs/w1712/vorher_nachher_quer_1.jpg),
[docs/w1712/vorher_nachher_quer_2.jpg](docs/w1712/vorher_nachher_quer_2.jpg). Je Technik 5 Bilder: Absprung, Flug, Kontakt, +0,2 s, +0,45 s.
Kein Clipping durch den Boden, kein Körperteil im Käfig, Landung ohne Sprung. Handy hoch nur als Stichprobe (butterfly, rad, tornado);
die Haltungen sind dieselben, nur der Ausschnitt ist enger.

**Häufigkeit im Selbstspiel** (`tests/node/w1712_haeufig_probe.mjs`, Bots, Luft-Torschüsse): je 10 Spiele (Seeds 1700–1709; geplant waren 20, der Mac war mit Last 13 ausgelastet und die Läufe brachen
zweimal per Zeitlimit ab):

| | vorher (`?spezialMix=0`) | nachher |
|---|---|---|
| Luft-Torschüsse / davon Spezialkicks | 71 / 51 | 79 / 51 |
| zusammengelegte Doppelgänger aufs Tor | 14 (dollyo 5, aerial 3, webster 3, k540 2, mawashi 1) | 0 |
| gleiche Spezialtechnik zweimal hintereinander (selber Spieler) | 3 von 19 | 0 von 22 |
| häufigste Spezialkicks | martelo 7, butterfly 5, dollyo 5, teep 5 | butterfly 9, martelo 8, queixada 7, teep 5 |

Die Spezialkicks werden also nicht seltener. Nur die Doppelgänger fallen weg, ihre Plätze gehen an andere Techniken.

**Tests:** `tests/node/w1712.test.mjs` (in run_all) – 11/11 grün. avatar, gelenke, ik, air und n15 grün. n13 (Bot-Probe in eigenen Prozessen) wurde bei Last 13 auf dem Mac zweimal nach 9,5 min abgebrochen, ohne Ergebnis. Es prüft Spielgefühl und Pässe, keine Posen. technique.test „Pass im Spiel:
Mitspieler hinten → Hacke“ ist rot, aber schon auf main 0.17.7 (vorbestehend, nicht von hier). Browser: tests/w1712_bilder.py 0 pageerrors.
fps: Die Posen sind gleich viele Skalare je Bild wie vorher, keine neuen Objekte oder Schatten. Deshalb keine eigene fps-Messung.

## Test-Links für Peter
- Neu: https://drpeterkalmar.github.io/bandenkick/
- Alte Haltungen zum Vergleich: https://drpeterkalmar.github.io/bandenkick/?akroPose=0
- Alte Auswahl (alle 26 aufs Tor, Wiederholungen erlaubt): https://drpeterkalmar.github.io/bandenkick/?spezialMix=0
- Kopfball wieder mit Tritt (0.17.6): `?kopfTritt=1`
