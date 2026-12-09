# Wunsch 09.12.2026 – Penalty-Schießen bei Unentschieden (auch im Training), mehr Highlights, jedes Tor als Wiederholung

Peter (09.12.2026, wörtlich):
1. „Bandenkick: bei unentschieden eishockey-artiges penalty shootout mit anlauf von der Mittellinie“
2. „Sollte auch trainierbar sein“
3. „Und mehr Highlights. Und jedes Tor als replay verfügbar machen“
4. „Und die Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte zurückpassen können, beim kick knopf in der
   gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss möglich.“ (Nachtrag am selben Abend, Teil K)

Zwei Teilaufträge, je ein eigener Arbeitsbaum und Zweig. Basis für beide: Zweig `wunsch-0912` (= `main` acc9cec, Version 0.16.3,
plus diese Datei).

| Kürzel | Arbeitsbaum | Zweig | Inhalt |
|---|---|---|---|
| P | `/home/hermes/dev/bandenkick-p` | `w4-penalty` | Penalty-Schießen bei Unentschieden, zwei Trainings-Übungen dazu |
| H | `/home/hermes/dev/bandenkick-h` | `w5-highlights` | mehr Highlights, Tor-Liste: jedes Tor als Wiederholung abrufbar |
| K | `/home/hermes/dev/bandenkick-k` | `w6-vorwaerts` | in der gegnerischen Hälfte kein Rückpass in die eigene; Kick-Knopf dort nur nach vorne |

## Regeln für beide

- Nur im eigenen Arbeitsbaum arbeiten und nur auf den eigenen Zweig committen. Nicht pushen, nichts veröffentlichen. `main`, `grafik`,
  `wunsch-0912` und die anderen Arbeitsbäume nicht anfassen.
- Nicht ändern (das macht der Auftraggeber beim Zusammenführen): `package.json`-Version, `src/build.js`, `sw.js`, `README.md`,
  `tests/node/run_all.mjs`. Kein `tools/update_sw.py`, kein `tools/version_setzen.py`.
- Beide Teile laufen gleichzeitig und werden danach zusammengeführt. Deshalb: Neues in NEUE Dateien, in `src/main.js`, `src/ui/hud.js`,
  `index.html` und `css/` nur kleine, klar abgegrenzte Einhängepunkte. In `src/sim/params.js` fügt P seine Werte direkt NACH der Zeile
  `golden: 0, …` ein, H direkt NACH der Zeile `highlights: 1,` – sonst nichts in der Nähe umsortieren.
- Der Server ist ein Produktivrechner mit 4 Kernen und wenig freiem Speicher. Jeden Node- und Python-Lauf mit `nice -n 19` starten, nie
  mehr als einen schweren Prozess gleichzeitig. Test-Browser (Playwright/Chromium) ausschließlich über den Starter
  `/home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh <sekunden> <befehl …>` (eine Sperre für den ganzen Rechner,
  Speicher-Käfig, Zeitlimit). Rückgabe 75 = nicht gestartet (belegt oder zu wenig frei: später erneut, bis dahin anderes tun),
  137/143 = Käfig überschritten (Seite kleiner fahren, je schwere Seite ein eigener Aufruf), 124 = Zeitlimit. Ein Seitenaufruf ohne
  Grafikkarte dauert 3–5 Minuten: Browser nur für das, was nur dort prüfbar ist, wenige Fotos. Kein anderer Rechner wird benutzt.
- Die volle Suite (`npm test`, `tools/suite_ein_strang.sh` ohne Dateien) läuft NICHT im Teilauftrag, nur einzelne Testdateien
  (`START_MB=3000 OUT=tests/out/<kürzel> tools/suite_ein_strang.sh <dateien>` oder direkt `nice -n 19 node tests/node/<datei>`).
- Testserver nur an `127.0.0.1`, am Ende per PID beenden (`trap 'kill $SRV' EXIT`), nie Prozesse über ein Textmuster beenden.
- Hausstil des Repos: jeder neue Wert steht in `src/sim/params.js` mit Kommentar (Peters Wunsch wörtlich, Datum 09.12.) und ist per
  URL-Schalter auf den alten Stand zurückstellbar. Kommentare, Commit-Texte und Bericht auf Deutsch. Das Spiel bleibt stumm (kein Ton).
  Logik zuerst in Node prüfen (Sekunden), Browser zuletzt.
- Neue Tests als `tests/node/<name>.test.mjs` im Stil der vorhandenen (Hilfen in `tests/node/report.mjs`), nicht in `run_all.mjs`
  eintragen. Vorhandene Tests, die der Teil berührt, einzeln laufen lassen und vorher/nachher vergleichen.
- Vergleichswert „Simulation unverändert“ (Stand acc9cec): `nice -n 19 node tests/node/richtung_probe.mjs a1 dauer=1` →
  Stand 0:5, Summe `48af8ae235ddc63d`; Seed `b2` → Stand 1:2, Summe `ecaf4268419fdf48`. Beide Spiele enden nicht unentschieden:
  Die Summen müssen OHNE jeden Schalter gleich bleiben (und mit dem Aus-Schalter des Teils ohnehin).
- Das Repo ist öffentlich: in Dateien, Notizen und Commit-Texten nichts Privates.
- Schrittgrenze 250 Werkzeugaufrufe: von Anfang an eine Notiz `notes/wunsch-0912-<P|H>.md` mitschreiben (was gebaut, was gemessen,
  was offen), nach jedem funktionierenden Teilergebnis committen, ab etwa 190 Aufrufen nichts Neues beginnen. Lieber eine Etappe
  sauber fertig und die nächste als „offen“ gemeldet als alles halb.
- Abschluss: alles committen, dann als letzte Antwort ein Bericht: Zweig und Commit-Kennung, was gebaut ist, Messwerte, welche Tests
  mit welchem Ergebnis gelaufen sind, was NICHT geprüft werden konnte, neue Dateien, neue URL-Schalter, zwei bis vier Sätze fürs
  README. Nichts als geprüft melden, was nicht wirklich gelaufen ist. Fotos als Dateipfade mit dem Urteil des Bildprüfers auf eine
  neutrale Frage („Was ist zu sehen?“).

## P – Penalty-Schießen bei Unentschieden

Ist: Steht es nach der 2. Halbzeit gleich, endet das Spiel mit „Unentschieden“ (`Rules.finish`, `winner = -1`); mit `?golden=1`
gibt es stattdessen Golden Goal. Im Training gibt es `elfmeter` (ruhender Ball aus 6 m) und `tw_1gegen1` (Bot-Stürmer läuft allein
auf den Menschen im Tor zu, Klasse `OneOnOne` in `src/sim/challenges.js`).

Soll (Eishockey-Vorbild, an den Käfig angepasst):
- Auslöser: Gleichstand am Ende der 2. Halbzeit → Penalty-Schießen statt „Unentschieden“. Standard an, `?penalty=0` = wie bisher.
  `?golden=1` behält Vorrang (dann Golden Goal wie bisher, kein Penalty-Schießen).
- Ablauf: abwechselnd, zuerst `penRunden` = 3 Runden (je Mannschaft ein Versuch pro Runde). Steht der Sieger vorzeitig fest, ist
  Schluss. Bei Gleichstand nach 3 Runden paarweise weiter („Sudden Death“), bis eine Runde entscheidet; nach `penMax` = 12 Runden
  entscheidet der Zufallsgenerator des Spiels (damit jedes Spiel endet). Wer beginnt, bestimmt der Zufallsgenerator des Spiels.
  Die Entscheidungslogik als reine Funktion (Tabelle der Versuche → läuft/entschieden/Sieger), eigener Tabellentest.
- Schützen: die Feldspieler jeder Mannschaft der Reihe nach, der Tormann erst, wenn alle Feldspieler dran waren; dann von vorn.
- Ein Versuch („Anlauf von der Mittellinie“): Ball auf dem Mittelpunkt, der Schütze steht kurz dahinter in der eigenen Hälfte, Blick
  zum Tor. Der Tormann der anderen Mannschaft steht in seinem Torraum und darf herauskommen, sobald der Versuch läuft. Alle anderen
  stehen an der Bande auf Höhe der Mittellinie, greifen nicht ein und stören weder Ball noch Lauf. Kurze Pause mit Ansage (wer
  schießt, welcher Versuch), dann frei. Der Schütze läuft mit dem Ball aufs Tor zu, darf dribbeln, tricksen, die Bande benutzen und
  schießt, wann er will.
- Ende eines Versuchs: Tor (zählt) · Tormann hält den Ball fest · Ball im Aus · Zeit um (`penZeit` = 8 s ab der Freigabe) · der
  Ball rollt nach Parade/Pfosten vom Tor weg oder liegt still (nicht die volle Zeit abwarten). Kein Nachschuss: Berührt der Schütze
  den Ball nach seinem Schuss noch einmal (nachdem Tormann, Pfosten oder Bande dran waren), ist der Versuch ohne Tor vorbei. Ein Tor
  vom Pfosten, vom Tormann oder über die Bande ohne zweite Berührung des Schützen zählt.
- Wer steuert: Schießt die Mannschaft des Menschen, steuert er den Schützen (Stick + Kick-Knopf wie im Spiel, automatischer Wechsel
  auf den Schützen). Schießt der Gegner, steuert der Mensch seinen Tormann wie in den Torwart-Übungen (gleiche Knöpfe, gleiche
  Hilfen); tut er nichts, hält der Tormann mit der vorhandenen Automatik. Bots: Schütze mit der vorhandenen Angriffslogik
  (abwechslungsreich: Schuss aus der Distanz, Tormann umspielen, Heber), Tormann mit der vorhandenen Tormann-Logik.
- Spielstand: Die Tore des Penalty-Schießens zählen NICHT zum Spielstand (2 : 2 bleibt), sondern in eine eigene Zählung. Während
  des Penalty-Schießens: keine Uhr, kein Seitenwechsel, kein Goldener Ball/keine Sonderregeln, keine Müdigkeit, keine
  Tor-Wiederholung zwischen den Versuchen (Tempo). Jede Mannschaft schießt auf das Tor, auf das sie in der 2. Halbzeit gespielt hat
  (`game.vor(team)`; die Proben auch mit `seitenwechsel=0`).
- Ereignisse (für Anzeige, Highlights und Tests): `penalty_start` {beginnt}, `penalty_versuch` {team, player, runde},
  `penalty_ergebnis` {team, player, tor, grund}, am Schluss das vorhandene `end` mit `winner`, `score` (unverändert) und `pen: [a, b]`.
  KEIN Ereignis `goal` für Penalty-Tore (sonst greifen Jubel-Ablauf, Anstoß, Wiederholung und Zählung des Spiels). `rules.snapshot()`
  trägt den Penalty-Stand.
- Anzeige: Banner „Penalty-Schießen“, je Mannschaft eine Reihe großer Punkte (Tor / verschossen / offen), wer schießt (Tiername),
  Restzeit des Versuchs; Schluss: „Orange gewinnt 2 : 2 (3 : 2 n. P.)“ und im Spielstand „Sieg!“/„Niederlage“ nach dem
  Penalty-Sieger. Für Kinder ohne Lesen verständlich, quer und hoch am Handy lesbar, nichts unter den Knöpfen.
- Kamera: der Anlauf von der Mittellinie bis zum Abschluss ist im Bild (quer 844×390 und hoch 390×844), der Tormann spätestens,
  wenn der Schütze die halbe Strecke hat.
- Training („Sollte auch trainierbar sein“): zwei neue Übungen im Katalog `CHALLENGES`, mit derselben Versuchs-Logik wie im Spiel
  (gemeinsames Modul, kein zweiter Code-Weg): `penalty` (Gruppe `schuetze`, „Penalty“: 5 Anläufe von der Mittellinie gegen den
  Bot-Tormann, Sterne [2, 3, 4]) und `tw_penalty` (Gruppe `torwart`, „Penalty halten“: 5 Anläufe eines Bot-Schützen, Sterne
  [2, 3, 4], `hands: true`). Beide erscheinen im Trainings-Menü mit Hinweistext wie die anderen.
- Stärke (messen, in den Bericht): Bot-Schütze gegen Bot-Tormann über 300 Versuche Trefferquote 30–50 % (Eishockey: etwa ein
  Drittel); ein vernünftig spielender Skript-Schütze ≥ 60 %; untätiger Mensch im Tor: Gegner trifft höchstens 70 %. Regler statt
  Sonderlogik (z. B. Tormann-Stufe im Penalty), Werte in `params.js`.
- Für Tests und Fotos: `?penaltytest=1` bzw. `__game.penalty()` springt direkt ins Penalty-Schießen; `__game.autoplay()` spielt es.

Abnahme P:
- `tests/node/penalty.test.mjs`: Entscheidungs-Tabelle; 200 Seeds Bot gegen Bot aus erzwungenem Gleichstand → jedes endet mit einem
  Sieger, Reihenfolge abwechselnd, kein Versuch länger als die Grenze, kein Hänger; Regeln des Versuchs (kein Nachschuss, Zeit, Aus,
  Tor vom Pfosten); beide Spielrichtungen; Stärke-Messung; die zwei Übungen: Skript-Spieler holt 3 Sterne, untätig endet.
- Vergleichswerte oben unverändert (ohne Schalter und mit `penalty=0`); `tests/node/challenge.test.mjs`, `keeper.test.mjs`,
  `vier.test.mjs`, `highlights.test.mjs` einzeln grün wie vorher.
- Browser (über den Starter): Rauchtest `?penaltytest=1` mit Autoplay bis zum Abpfiff, 0 Seitenfehler; drei Fotos (Start eines
  Versuchs an der Mittellinie quer, laufender Versuch hoch, Schlussbild mit Punkten) mit Urteil des Bildprüfers.

Etappen (nach jeder committen): P1 Simulation + Node-Tests (Regeln, Versuch, Bots, Ereignisse) · P2 die zwei Übungen · P3 Browser
(Anzeige, Kamera, Steuerung des Menschen, Debug-Einstieg, Rauchtest, Fotos).

## H – Mehr Highlights, jedes Tor als Wiederholung

Vorgeschichte: Peter am 13.11.: „Spiel zur Halbzeit und nach Abpfiff die schönsten Tore ab“ (gebaut: `src/sim/highlights.js`,
Halbzeit höchstens 2, Abpfiff höchstens 3, je Halbzeit werden nur die besten 3 Clips behalten; Knopf „Tor des Spiels“). Am 22.11.
sinngemäß: zur Halbzeit und am Spielende alle Wiederholungen zeigen, nicht nur einige; ist der Fan-Edit abgewählt, laufen die
Highlights als normale Wiederholungen. Das wurde nie gebaut. Heute: „mehr Highlights“ und „jedes Tor als replay verfügbar“.

Soll:
- H1 Jedes Tor behalten: Für jedes Tor des Spiels (auch Gegentore und Eigentore) bleibt ein Clip bis zum nächsten Spiel. Obergrenze
  `hlSpeicher` = 12 Clips (darüber fällt das rangniedrigste heraus); Speicher je Clip messen und im Bericht nennen; beim neuen Spiel
  wird alles freigegeben (kein Anwachsen über mehrere Spiele – Probe mit drei Spielen hintereinander).
- H2 Mehr Highlights: zur Halbzeit bis zu `hlHalb` = 4 Tore der 1. Halbzeit, nach dem Abpfiff bis zu `hlEnde` = 6 Tore des Spiels,
  das beste zuletzt als „Tor des Spiels“ (0 = alle; alt: `?hlHalb=2&hlEnde=3`). Tippen springt zum NÄCHSTEN Clip, ein eigener kleiner
  Knopf „Überspringen“ beendet die ganze Folge (heute beendet jedes Tippen alles: `rp.hlSkip`, `src/main.js` bei `hlFrame`).
  Die Art folgt der Einstellung „Tor-Wiederholung“ im Pause-Menü (`replayArt`: „mit Fan-Cam“ / „Normal“ / „Aus“, Standard
  „Normal“): Heute spielt `spieleClip` JEDEN Clip als Fan-Edit (`new FanEdit(…)`), auch bei „Normal“ – das ist der nie gebaute
  Wunsch vom 22.11. Soll: bei „Normal“ die ruhige TV-Wiederholung (`ReplayDirector`, wie `startReplay`), bei „mit Fan-Cam“ der
  Fan-Edit, bei „Aus“ läuft nichts von selbst. Alt: `?hlart=edit` = immer Fan-Edit wie bisher.
- H3 Tor-Liste: Knopf „⚽ Tore“ nach dem Abpfiff (bei „↻ Neues Spiel“ / „Tor des Spiels“), in der Halbzeitpause und im Pause-Menü
  (☰). Je Tor eine Zeile in Spielreihenfolge: Spielminute, Stand nach dem Tor, Schütze (Tiername/Bild in Mannschaftsfarbe),
  Technik und km/h, ▶. Antippen spielt die Wiederholung dieses Tors (Fan-Edit oder klassisch je nach Einstellung; bei „Aus“
  klassisch, weil ausdrücklich gewählt), danach zurück zur Liste. Knöpfe ≥ 48 px, quer am Handy (≤ 540 px hoch) rollbar mit
  festem Schließen-Knopf. Aus: `?torliste=0`. Die Simulation steht still, solange Liste oder Wiederholung offen sind (wie heute
  bei den Highlights); im laufenden Spiel also nur über das Pause-Menü.
- H4 (nur wenn H1–H3 fertig und geprüft sind) Szenen ohne Tor: starke Paraden und Treffer an Pfosten oder Latte ab einem
  Mindesttempo bekommen ebenfalls einen Clip. (Das Ereignis `glanzparade` gibt es heute nur im Müdigkeits-Zweig, `rules.js` um
  Zeile 201; ein Ereignis für Pfosten/Latte gibt es nicht. Auslöser aus vorhandenen Ereignissen und Ballzustand ableiten. Braucht
  es doch ein neues Ereignis in `src/sim`, dann nur ein zusätzliches `events.push` ohne jede Verhaltensänderung, Vergleichswerte
  danach neu prüfen.) Diese Clips füllen die Highlight-Folge auf, wenn es weniger Tore als Plätze gibt (immer hinter den Toren; Titel „🧤 GLANZPARADE“, „💥 PFOSTEN“). Schalter `?hlszenen=0`. Sie stehen nicht in der Tor-Liste.
- Verträglich mit Teil P: Das `end`-Ereignis kann künftig `pen: [a, b]` tragen, Penalty-Tore kommen als `penalty_ergebnis`, nicht
  als `goal`. H darf daran nicht scheitern (kein Tor im Spiel → leere Liste mit „Noch kein Tor“). Penalty-Tore gehören vorerst
  nicht in Liste und Highlights.

Abnahme H:
- `tests/node/highlights.test.mjs` bleibt grün (wo sich die Bedeutung ändert, mit den Alt-Schaltern) und ein neuer Test für
  Speicher-Grenze, Reihenfolgen (bestes zuletzt), Tor-Liste (Einträge = Tore, auch Eigentor), Szenen-Rang.
- Vergleichswerte oben unverändert (H fasst die Simulation nicht an).
- Browser (über den Starter): Bot-Spiel mit kurzer Halbzeit (`?dauer=0.3`) per Autoplay bis zum Abpfiff; Liste zeigt so viele
  Zeilen wie Tore; erste Zeile antippen → Wiederholung läuft → zurück in der Liste; Highlight-Folge: Tippen = nächster Clip,
  „Überspringen“ = Ende; 0 Seitenfehler. Zwei Fotos der Liste (quer und hoch) mit Urteil des Bildprüfers.

## K – In der gegnerischen Hälfte nur noch nach vorne

Die „Regeln für beide“ oben gelten auch für K (eigener Arbeitsbaum, nicht pushen, Last, Starter für den Browser, Schrittgrenze,
Bericht). Abweichend: K ändert das Bot-Spiel, die Vergleichswerte gelten deshalb nur MIT dem Aus-Schalter `vorwaerts=0`; den
Schalter in `ALT_QS` (`tests/node/richtung_probe.mjs`) ergänzen. In `src/sim/params.js` fügt K seine Werte direkt NACH der Zeile
`eigenhaelfte: 1,` ein. Notiz: `notes/wunsch-0912-K.md`. Teil P ändert gleichzeitig `src/sim/bots.js` (neue Funktionen für das
Penalty-Schießen), `rules.js`, `challenges.js`: in `bots.js` nur die Pass-Auswahl anfassen, sonst nichts umstellen.

Vorgeschichte (alles gebaut, bleibt): 14.11. kein Torschuss aus der eigenen Hälfte (`eigenhaelfte`, Befreiungsschlag); 21.11. aus
der Ecke flanken (`eckflanke`); 22.11. aus dem Mittelfeld hoher Pass/Flanke statt Schuss (`mfflanke`); 02.12. mittig vor dem Tor
immer Schuss (`mitteschuss`); 07.11. Tor im Rücken → Megaferse bzw. Lupfer-Pass; 13.11. Pass-Knopf „immer in den freien Raum
Richtung Tor, am Rand gerne über Bande“ (`passraum`, `planRaum`). Seit 14.11. gibt es nur den Kick-Knopf; Pflicht bleibt, dass
Pässe nicht reihenweise abgefangen werden.

Einstieg: `src/sim/akro.js` (`einKnopfArt` entscheidet 'pass' oder 'shot', `eigeneHaelfte`, `eckZone`, `mitteZone`, `autoShot`),
`src/sim/pass.js` (`passCandidates`, `pickReceiver`, `planHoch`, `planRaum`, `planPass`, `leadBank`), `src/sim/player.js` (um Zeile
900–930 Tastendruck, 1037 Pass aus der Grätsche, 1081 `befreien`, 1118 `planPass` samt Easy-Modus `pd.easyTo`), `src/sim/bots.js`
(`decide`, um Zeile 660–740: Optionen pass/chip/bank, Zeile 441 und 739 Sonderpässe). Spielrichtung nur über `game.vor(team)`.

Begriffe: „gegnerische Hälfte“ = der Ball liegt beim Abspiel jenseits der Mittellinie in Angriffsrichtung der Mannschaft
(Gegenstück zu `eigeneHaelfte`). Maßgeblich ist der GEPLANTE Treffpunkt des Passes (`meet`), bei Bandenpässen der Treffpunkt
beim Empfänger, nicht der Spiegelpunkt. „Nach vorne“ = der Treffpunkt liegt mindestens `vorMin` (Vorschlag 1 m) näher an der
gegnerischen Grundlinie als der Ball. Ausnahme nahe der Grundlinie (Ball ≤ `vorGrund` m davor, Vorschlag 6): Dort gilt auch die
Flanke bzw. der Rückleger vors Tor als „nach vorne“, wenn der Treffpunkt näher am Tor liegt als der Ball. Gilt nur im Spiel
(`game.match && !game.challenge`), nicht in den Übungen.

Soll:
- K1, für alle (Mensch, Mitspieler-Automatik, Easy-Modus, Grätschen-Pass, Bots, auch der herausgelaufene Tormann): Liegt der Ball
  in der gegnerischen Hälfte, gibt es keinen Pass, dessen Treffpunkt in der eigenen Hälfte liegt – weder direkt, hoch, über die
  Bande noch in den freien Raum. Solche Ziele fallen aus der Auswahl; bleibt keines, gilt die Ersatzfolge unten.
- K2, Kick-Knopf des Menschen in der gegnerischen Hälfte: Es kommen nur noch drei Formen heraus, alle nach vorne: Torschuss,
  Flanke (hoher Pass nach vorne bzw. vors Tor, zu einem Mitspieler oder in den freien Raum vor dem Tor) oder Bande (Bandenpass
  nach vorne zu einem Mitspieler oder in den eigenen Lauf). Kein Querpass, kein Rückpass, auch wenn Stick oder Körper nach hinten
  zeigen (zurückdribbeln bleibt möglich). Der Stick wählt weiter zwischen den erlaubten Zielen (links/rechts, Tor oder Mitspieler).
  Die bestehenden Regeln bleiben in ihrer Reihenfolge: `mitteschuss` → Schuss; `eckflanke`; `mfflanke`; gute Chance → Schuss; nur
  die Ziele werden auf „nach vorne“ gefiltert. Ersatzfolge, wenn kein Mitspieler vorne anspielbar ist: Schuss, wenn das Tor im
  Schussfächer liegt (auch aus der Distanz) → Bande nach vorne in den eigenen Lauf → Flanke in den freien Raum vor dem Tor →
  Megaferse, wenn das Tor im Rücken liegt. Nie ein Ball nach hinten.
- Bots: K1 gilt, K2 nicht (sie dürfen in der gegnerischen Hälfte quer und kurz zurück spielen, nur nicht über die Mittellinie).
  Regler `vorBots` (0 = so, 1 = Bots spielen dort ebenfalls nur nach vorne), Standard 0; beide Werte messen.
- Schalter: `?vorwaerts=0` = alles wie bisher. Werte (`vorMin`, `vorGrund`, `vorBots`) in `params.js`, Peters Worte im Kommentar.
- Die Zusage „jeder Kick-Druck löst etwas aus“ bleibt: kein Druck darf wegen der neuen Regel ohne Ballaktion bleiben.

Messen und in den Bericht (vorher = `vorwaerts=0`, nachher = Standard; gleiche Seeds, 3 gegen 3 und 4 gegen 4):
- Bot-Spiele (mindestens 6 je Stand): Pässe aus der gegnerischen Hälfte mit Treffpunkt in der eigenen Hälfte je Spiel (nachher 0),
  Tore je Spiel, Pässe angekommen/abgefangen in Prozent, Ballbesitz-Anteil in der gegnerischen Hälfte.
- Skript-Mensch: mindestens 300 Kick-Drücke in der gegnerischen Hälfte aus gestreuten Lagen (Mitte, Flügel, Ecke, mit Stick nach
  vorne/quer/hinten, mit und ohne anspielbaren Mitspieler): Anteil Schuss/Flanke/Bande/anderes (anderes nachher 0), Anteil
  „Treffpunkt nach vorne“ (nachher 100 %), Anteil ohne Ballaktion (nicht höher als vorher), Abfangquote der Pässe vorher/nachher.
  Steigt die Abfangquote um mehr als ein Viertel, die Zielwahl nachbessern (freier Weg, Höhe über Gegner), nicht die Regel lockern.
- Neuer Test `tests/node/vorwaerts.test.mjs` mit diesen Zusagen; die berührten Tests (`n8_paesse`, `n11`, `mitteschuss`, `vier`,
  `eckschraege`, `einknopf_probe`, `traumpass`) einzeln vorher/nachher. Bekannt und schon vorher rot: `traumpass.test.mjs`,
  `n11.test.mjs` („Mensch-Pässe: abgefangen“ 9,8 % bei Fenster ≤ 9 %), `magnet.test.mjs`; dort zählt der Vergleich Zeile gegen Zeile.
- Vergleichswerte mit `vorwaerts=0`: a1 → `48af8ae235ddc63d`, b2 → `ecaf4268419fdf48`.
- Browser nur als Rauchtest am Ende (ein Bot-Spiel `?dauer=0.3` per Autoplay, 0 Seitenfehler); Fotos braucht K keine.

Etappen (nach jeder committen): K1 Regel für alle + Messung · K2 Kick-Knopf des Menschen + Messung · K3 Regler `vorBots`,
Nachbesserung der Zielwahl, Rauchtest.
