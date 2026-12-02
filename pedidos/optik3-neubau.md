# Auftrag: Bandenkick „Optik 3“ – Darstellung neu bauen

Stand 01.12.2026, geschrieben von Fable (Hermes-Chat) für einen Lauf in Claude Code am Mac (mit Grafikkarte).

**Nachtrag 02.12.2026:** Fable hat Optik 3 im Direktauftrag selbst gebaut (kein Lauf am Mac). Peter hat sie am Probelink
abgenommen („bin sehr zufrieden“, „ins live spiel“); seit 0.15.0 ist sie der Standard im Live-Spiel. Offen geblieben sind die
Plüsch-Wirkung der Figuren und ein Abend, der sich klar als Flutlicht liest (siehe README, Änderungen 0.15.0).

**Nachtrag 02.12.2026, 11:35:** 0.15.0 war eine Stunde live (10:36 bis 11:35). Peter: „Aber die lieben Plüschtiere sind weg, bitte
rückgängig“. `main` steht wieder auf dem Dateistand von 0.14.1 (Commit 9f8946a), live per Prüfsumme geprüft. Optik 3 bleibt in diesem
Branch und auf dem Probelink. Was genau fehlte, ist offen: im Testbrowser (ohne Grafikkarte, Pixeldichte 1) stehen in 0.14.1 und
Optik 3 dieselben sechs Kuscheltiere auf dem Platz. Vor dem nächsten Versuch: Nahaufnahme der Figuren in voller Handy-Auflösung
gegen 0.14.1 und Peters Blick auf den Probelink am Handy, erst dann live.

**Nachtrag 02.12.2026, Nachmittag:** Peter konnte nicht sagen, welche Fassung er gesehen hatte, und wollte „die schönste Version
mit Plüschtieren“ live sehen, mit Buildnummer. Die Nahaufnahme gegen 0.14.1 zeigte, was den Kuscheltieren fehlte (blaues Füll-Licht,
starke Blautönung der Tiefen, Glanz durch Sonne, Randsaum und Bloom). `src/render3/fell.js` ist deshalb neu: eigenes Licht für Stoff.
Stand und Belege im README unter Änderungen 0.15.1.

## Ziel

Peter, wörtlich: „jaw dropping optics so wie die stuntbahn die du verbessert hast aber mit unseren kuscheltieren und
unserem gameplay“. Maßstab sind die Stuntbahn 1.0.0 (Remix von Fast & Fable, https://drpeterkalmar.github.io/stuntbahn/)
und die kleinen Browser-Spiele, die in einem Stück für die Optik gebaut sind. Kein EA-FC-Realismus, keine Menschen.

## Kernentscheidung: neu zeichnen, nicht nachrüsten

Dreimal ist das Nachrüsten gescheitert, jedes Mal war es neues Licht oder ein Filter über dem alten Bild:

- Kinolook (Oktober): Peter: „wie ein Flash-Game von 2003“.
- Look-Jobs Stuntbahn n47 und Schmetterlingswiese v32 (November): „sah nach Farbkorrektur aus“.
- Optik 2 (01.12., Branch `grafik`): Bildprüfer 3,5 → 4 von 10 (7 = Konsolen-Sportspiel), Abend unverändert 4.

Funktioniert hat nur, was von Anfang an als Ganzes für die Optik gebaut war (Fast & Fable). Deshalb: eine neue
Darstellungs-Schicht für Bandenkick aus einem Guss, nicht weitere Regler an `src/render/`.

## Was unangetastet bleibt

- `src/sim/**` (Spiellogik, Physik, Bots, Regeln, 9000 Zeilen, ohne three.js; einzige Brücke: `replay.js` nutzt
  `render/glatt.js`). Alle Node-Tests bleiben grün (`npm ci`, dann `npm test`; der ganze Lauf dauert lang).
- Steuerung, Eingabe, Ton, Spielregeln, Käfig, 3 gegen 3, Bande, Tricks. Die Stick-Richtung richtet sich nach dem Bild
  (`stickBild`), eine neue Kamera muss das weiter bedienen.
- Die Kuscheltiere als Figuren (Peters Wunsch vom 1. November): `assets/kuscheltiere/*.glb` (6 Tiere, 612 KB) samt
  Animationen. Form und Bewegung dürfen bleiben, Material und Beleuchtung werden neu.
- Das Live-Spiel (Branch `main`, 0.14.1) bis zu Peters Abnahme.

## Was neu entsteht

Eine zweite Darstellung neben der alten, schaltbar (Vorschlag `?optik=3`, Ordner `src/render3/`), die denselben
Spielzustand zeichnet:

- Figuren, die auf einen Blick Plüsch sind: Fell (Schalen-Fell oder Flaum-/Randlicht-Shader), weiche Schattierung,
  Nähte und Knopfaugen lesbar, groß genug im Bild.
- Rasen, Bande, Netz, Himmel, Licht und Nachbearbeitung aus eigenem Code mit eigenen Shadern, auf eine gemeinsame
  Bildidee abgestimmt (Tag und Abend unter Flutlicht).
- Eine Umgebung, die ins Spielbild passt. Erkenntnis aus Optik 2: Die Flutlichtmasten stehen bei x = ±25, z = ±14,5 und
  sind im Spielbild nie zu sehen; der Abend las sich deshalb als „Tag vor schwarzem Hintergrund“.
- Bildausschnitt hochkant: In 0.14.1 sind 40 % des Bildes leere Wiese und Weg, die Figuren 6–8 % der Bildhöhe.
- Bildschärfe: Stufe 1 rendert mit Pixeldichte 1,5 × Skala 0,85 und wirkt am Handy unscharf.

Technik darf aus Fast & Fable übernommen werden (Quelltext: Repo `drpeterkalmar/stuntbahn`, Ordner `ref/`, WebGL 2;
Regel der Quelle: Remix erlaubt, mit Link auf das Original). Herkunft dann in `LICENSES.md` und in der Fußzeile nennen.

## Methode

Skill `dream-loop`, zusätzlich `3d-webgame-vision-loop`:

1. Zielbild: kein Bildgenerator und kein Google-Dienst (Peter 01.12.2026: kein Gemini, kein Nano Banana, kein Vertex).
   Stil-Vorlage sind Fotos der Stuntbahn 1.0.0 (Peters Maßstab: „so wie die stuntbahn“), neben das eigene Foto montiert.
   Verglichen werden Licht, Farbe, Stimmung, Material und Feinheit, nicht der Bildaufbau.
2. In einem Zug bauen, dann Runden: Foto vom Testbrowser auf der Grafikkarte (Headless mit
   `--use-angle=metal --enable-unsafe-swiftshader --ignore-gpu-blocklist`, nach dem Start `UNMASKED_RENDERER_WEBGL`
   prüfen, muss „Metal“ enthalten), Selbstprüfung, dann ein blinder Bildprüfer in frischem Kontext mit der gestuften
   Leiter aus dem Skill (Form → Licht und Farbe → Materialien → Feinheiten).
3. Steht die Note zwei Runden lang (weniger als ein Punkt Gewinn): Strukturwechsel statt Regler.
4. Kein Mensch in der Schleife: Fable schaut selbst (Foto, Selbstprüfung, eigener Schiedsrichter). Der Schiedsrichter
   benotet immer gegen das Zielbild, nie gegen eine freie Skala. Bei Optik 2 gab es einen Prüfer ohne Zielbild; er
   lieferte Mängellisten, und zehn Runden Mängel-Abarbeiten brachten einen halben Punkt.
5. Kein festes Zeitlimit. Aufhören erst bei Note 7 oder bei echtem Stillstand nach einem Strukturwechsel; die Look-Jobs
   im November hatten 1,5 Stunden und ließen deshalb Bäume, dichtes Gras, Wasser, Nebel und Lichtstrahlen weg.

## Abnahme

- Bildprüfer mindestens 7 gegen das Zielbild, in Quer und Hochkant, Tag und Abend.
- Flüssig auf Peters Handy. Das zeigt nur sein Test auf dem Probelink; Zahlen vom Testbrowser sagen darüber nichts.
- Spielgefühl unverändert: gleiche Steuerung, gleiche Regeln, Node-Tests grün.
- Bericht trennt „belegt“ und „nicht belegt“ und endet mit den nächsten Schritten.

## Fotomaschine

Gemessen am 01.12.2026 mit `tests/grafik_tempo.py` (ein Foto der Fotorunde, Handy quer, Stufe 1):

- Laptop rog (Windows, `ssh rog` vom Server aus): 11–13 s je Foto, 55 Bilder pro Sekunde, keine Fehler. Headless-Chrome
  nimmt dort die eingebaute AMD-Grafik (Direct3D 11), nicht die RTX 3070 Ti; das reicht.
- Hetzner-Server ohne Grafikkarte (SwiftShader): 160 s je Foto, 0,7 Bilder pro Sekunde.

Am rog liegt dafür ein eigener Klon `C:\Users\drpet\dev\bandenkick-grafik` (Branch `grafik`). Der ältere Klon
`dev\bandenkick` (Branch `rog-n16`) gehört dem rog-Hermes und bleibt unberührt. Der rog ist ein Laptop und oft aus.
Am Mac gilt dasselbe mit `--use-angle=metal` (dort noch nicht gemessen).

## Vorhandenes Werkzeug (Branch `grafik`)

- `tests/grafik_fotos.py name:geraet:query …` (geraet = quer | hoch | desktop): Fotos derselben Szene (Seed 5, Bots);
  `BASE=https://…` fotografiert die veröffentlichte Fassung, `PRE_JS='…'` setzt z. B. eine feste Kamera.
- `tests/grafik_mess.py foto.png …`: Helligkeit fester Bildbereiche in Zahlen.
- `tests/grafik_tempo.py [quer|hoch|desktop] [tag|abend] [stufe]`: Sekunden je Foto und Name des Zeichners (Grafikkarte).
- `tools/probe_bauen.py <zielordner> <kennung>`: Probe-Fassung ohne Service-Worker für das Repo
  `drpeterkalmar/bandenkick-optik` (Probelink https://drpeterkalmar.github.io/bandenkick-optik/).
- `?optik=1` = Aussehen wie 0.14.1, `?optik=-teil` nimmt einzelne Teile von Optik 2 weg (`src/render/optik.js`).
- Fotos aller Runden von Optik 2: `tests/shots/grafik/` (nur lokal am Server, nicht im Repo).

## Störer, die jeder Bildprüfer als „kaputt“ gelesen hat

- Herbstblätter lesen sich im Standbild als Bildfehler (in Bewegung ungeprüft).
- „Abschlag“ steht doppelt (Knopf und Hinweis), die Abwurf-Leiste liegt auf der vorderen Bande.
- Der Stick-Kreis hängt vor der ersten Berührung halb im Bild am linken Rand.
- Zuschauer links stehen abends im Dunkeln ohne Boden.
- Kleine dunkle Sprenkel beim Torwart, Ursache unbekannt. Der große gesprenkelte Fleck in der Käfigecke war aufgemaltes
  Granulat (`paintTurfWear` in `src/render/stimmung.js`) außerhalb der Eckschräge, kein Schattenfehler.

## Verworfen (nicht wiederholen)

- Lichtschein als Ebene am oberen Bildrand: Prüfer „Schleier/Fehler“, Note 4 → 3,5.
- Abgeschwächter echter Schatten plus weiche Schatten je Mast: „Doppelschatten-Artefakt“.
- Menschen statt Kuscheltiere: mit Optik 2 Tag 4, Abend 3, also kein Gewinn; außerdem will Peter die Kuscheltiere.

## Arbeitsregeln

Fertiges nach grünen Tests sofort committen und pushen, live per Prüfsumme prüfen. Weiterarbeiten statt nachfragen;
Gestaltungsfragen selbst entscheiden und im Bericht als änderbar nennen. Deutsch, Klartext.
