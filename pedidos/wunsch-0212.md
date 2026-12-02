# Wunsch 02.12.2026 – Torwart im Torraum, Seitenwechsel, 4 gegen 4

Peter (02.12.2026, wörtlich): „Wunsch Bandenkick: 1. Immersionswunsch: torwart soll im torraum auch seitlich und rückwärts gehen
können und immer weg vom tor sehen 2. Halbzeit verkürzen, Seitenwechsel. 3. optional drei Feldspieler“

Drei Teilaufträge, je ein eigener Arbeitsbaum und Zweig. Basis für alle: Zweig `wunsch-0212` (Live-Stand 0.15.1 plus
`game.vor(team)` und `tests/node/richtung_probe.mjs`).

| Kürzel | Arbeitsbaum | Zweig | Inhalt |
|---|---|---|---|
| W1 | `/home/hermes/dev/bandenkick-w1` | `w1-torwart` | Torwart im Torraum: Blick feldwärts, seitlich und rückwärts gehen |
| W2 | `/home/hermes/dev/bandenkick-w2` | `w2-seiten` | Halbzeit 1,5 min, Seitenwechsel zur Halbzeit |
| W3 | `/home/hermes/dev/bandenkick-w3` | `w3-vier` | wählbar 4 gegen 4 (Tormann + drei Feldspieler) |

## Regeln für alle drei

- Nur im eigenen Arbeitsbaum arbeiten und nur auf den eigenen Zweig committen. Nicht pushen. `main`, `grafik`, `wunsch-0212` und die
  anderen Arbeitsbäume nicht anfassen.
- Nicht ändern (das macht der Auftraggeber beim Zusammenführen): `package.json`-Version, `src/build.js`, `sw.js`, `README.md`,
  `tests/node/run_all.mjs`. Kein `tools/update_sw.py`, kein `tools/version_setzen.py`.
- Der Server ist ein Produktivrechner mit 4 Kernen und wenig freiem Speicher. Jeden Node- und Python-Lauf mit `nice -n 19` starten, nie
  mehr als einen schweren Prozess gleichzeitig. Browser-Läufe (Playwright/Chromium) nur so:
  `flock /home/hermes/dev/.bandenkick-browser.lock nice -n 19 python3 tests/…` – es darf am ganzen Rechner nur ein Chromium laufen.
  Die volle Suite `npm test` höchstens einmal am Ende (dauert lange); unterwegs einzelne Testdateien.
- Hausstil des Repos: jeder neue Wert steht in `src/sim/params.js` mit Kommentar (Peters Wunsch wörtlich, Datum 02.12.) und ist per
  URL-Schalter auf den alten Stand zurückstellbar. Kommentare, Commit-Texte und Bericht auf Deutsch. Logik zuerst in Node prüfen
  (Sekunden), Browser nur für das, was nur dort prüfbar ist.
- Neue Tests als `tests/node/<name>.test.mjs` im Stil der vorhandenen (Hilfen in `tests/node/report.mjs`), aber nicht in
  `run_all.mjs` eintragen.
- Vergleichswert für „alter Stand unverändert“: `nice -n 19 node tests/node/richtung_probe.mjs a1 dauer=1` muss mit dem jeweiligen
  Aus-Schalter `c303cb28dc66ed00` liefern, Seed `b2` → `b888d3c93ee5121f` (bei W2 und W3 zusätzlich ohne jeden Schalter, solange das
  neue Verhalten das Spiel bis zur Halbzeit nicht berührt bzw. 3 gegen 3 gespielt wird; bei W2 gilt das wegen des Seitenwechsels nur
  mit `seitenwechsel=0`).
- Abschluss: alles committen, dann als letzte Antwort ein Bericht: Zweig und Commit-Kennung, was gebaut ist, Messwerte vorher/nachher,
  welche Tests mit welchem Ergebnis gelaufen sind, was nicht geprüft werden konnte, neue Dateien (auch Assets), neue URL-Schalter und
  zwei bis vier Sätze für das README. Nichts als geprüft melden, was nicht wirklich gelaufen ist.

## W1 – Torwart im Torraum

Vorgeschichte: Peter am 22.11.: Der Torwart steht bei Torschüssen teils mit dem Rücken zum Feld, „weil er offenbar nicht rückwärts
gehen kann“; er soll im Torraum mit Blick zum Ball seitlich und rückwärts gehen und sich wie ein echter Torwart bewegen. Das wurde
nie gebaut. Heute: „immer weg vom Tor sehen“.

Soll:
- Gilt für die „letzte Hand“ jeder Mannschaft (`rules.keeper[team]`), solange sie im eigenen Torraum steht (`rules.inBox`): Bots,
  Auto-Torwart des Menschen und vom Menschen per Stick gesteuert; auch mit Ball in der Hand und in den Torwart-Übungen.
- Blick: Der Körper zeigt ins Feld, zum Ball hin, begrenzt auf einen Kegel um die Richtung „weg vom eigenen Tor“ (Vorschlag ± 80°,
  Regler). Er dreht dem Feld nie den Rücken zu. Drehung weich, kein Springen beim Betreten und Verlassen des Torraums.
- Bewegung unabhängig vom Blick: vorwärts, seitlich (Seitschritt), rückwärts, ohne den Körper zu drehen. Seitlich und rückwärts etwas
  langsamer als vorwärts (Regler). Außerhalb des Torraums läuft er wie bisher.
- Ausnahme nur, wenn es sonst hängt: liegt der Ball im Torraum hinter ihm und er muss ihn mit dem Fuß spielen, darf er sich drehen.
  Hechten, Fangen, Abwurf, Abschlag bleiben wie sie sind.
- Torwart-Stärke bleibt: Gegentore je Spiel und Fangquote im Bot-Selbstspiel höchstens ± 10 % gegenüber vorher (gleiche Seeds, mit und
  ohne Schalter messen; vorhandene Werkzeuge `tests/node/keeper*.mjs`, `selfplay.mjs`). Keine neuen Hänger.
- Bild (`src/render/avatars.js` und Umfeld): Beim Seitschritt und Rückwärtsgehen darf die Figur nicht „vorwärts laufen und dabei
  seitlich rutschen“. Erst nachsehen, welche Bewegungen in `assets/anims` liegen. Rückwärts kann der Gehzyklus rückwärts laufen;
  der Seitschritt braucht eine eigene, glaubwürdige Beinbewegung (Nachstellschritt). Dazu eine Grundhaltung im Torraum (leicht in den
  Knien, Arme etwas offen), wenn das ohne großen Umbau geht.
- Schalter `?torwartblick=0` = alles wie bisher.
- Bildbeleg: eine Fotoserie (6 Bilder im Abstand ~ 60 ms Spielzeit, Spiel angehalten und per Debug-API weitergeschaltet) je für
  Seitschritt und Rückwärtsgehen, selbst mit dem Bildwerkzeug ansehen. Zuerst `ssh -o ConnectTimeout=5 rog hostname` probieren
  (Windows-Laptop mit Grafikkarte, `tools/rog_foto.sh`); ist er nicht erreichbar, am Server fotografieren (langsam, wenige Fotos).

## W2 – Halbzeit 1,5 min und Seitenwechsel

- `dauer` 2 → 1,5 min je Halbzeit (`?dauer=2` = alt). Prüfen, was an der Halbzeitlänge hängt (Sonderregeln, Stern, Regel-Karten,
  Tests mit festen Zeiten).
- Seitenwechsel zur Halbzeit, Schalter `seitenwechsel: 1` (`?seitenwechsel=0` = alt). `game.seite` und `game.vor(team)` gibt es
  schon (siehe `src/sim/step.js`); beim Wechsel in die Phase `halftime` dreht `game.seite`, die Spieler laufen in der Pause in ihre
  neue Hälfte, die zweite Halbzeit beginnt mit Anstoß von den neuen Seiten. In der Golden-Goal-Verlängerung kein weiterer Wechsel.
- Wichtigster Teil ist die Suche nach versteckten Annahmen „Mannschaft 0 spielt nach +x“. `tests/node/richtung_probe.mjs a1 dauer=1`
  und dasselbe mit drittem Argument `dreh` (Spiel startet mit getauschten Seiten, Prüfsumme über die um 180° gedrehten Koordinaten)
  liefern derzeit verschiedene Summen. Ersten Takt der Abweichung suchen und die Ursache benennen. Echte Seitenannahmen beheben;
  bleibt nur richtungsneutraler Zufall übrig (Rauschen in Weltachsen), das mit Beleg festhalten und statistisch prüfen (je 30 Spiele
  pro Ausrichtung, Tore je Mannschaft und Halbzeit).
- Alles durchsehen, was eine Seite annimmt, auch ohne das Muster `team === 0`: `x < 0`, `Math.sign(…x)`, feste `±hx`,
  Anstoß-Aufstellung, Bot-Formation, `sonderregeln.js` (Stern „in der Hälfte vor dem blauen Tor“), `replay.js`, `kino*.js`,
  `fanedit.js`, `highlights.js`, `src/render/*` (Deko mit Mannschaftsfarben an einer Torseite, `camera.js`, `schoen.js`,
  `sonder.js`, Effekte), `src/ui/hud.js`, `src/input/*`, `src/main.js`. Übungen (`challenges.js`) wechseln nie die Seite.
- Hochformat: nachsehen, wie die Kamera ausgerichtet ist. Blickt sie in Angriffsrichtung des Menschen, muss sie nach dem Wechsel
  mitdrehen, und der Stick muss bildschirmbezogen bleiben.
- Wiederholungen und Highlights aus der ersten Halbzeit laufen in der Pause und nach dem Abpfiff: Die Aufzeichnung muss die Seite
  zum Zeitpunkt der Aufnahme kennen (falls die Wiedergabe irgendwo `game.seite`, `goalX` oder `vor` fragt).
- Banner zur Halbzeit: Unterzeile um „Seitenwechsel“ ergänzen.
- Tests `tests/node/seitenwechsel.test.mjs`: nach der Halbzeit verteidigt Mannschaft 0 das Tor bei +x (Tormann steht dort, `goalX`,
  `inBox`); ein Ball im Tor bei −x zählt in der zweiten Halbzeit für Mannschaft 0; Anstoß-Aufstellung gespiegelt; mit
  `seitenwechsel=0` Prüfsumme wie Basis; 20 Bot-Spiele mit Wechsel ohne Hänger, Tore erste gegen zweite Halbzeit je Mannschaft.
- Browser-Rauchtest: ein Bot-Spiel mit `?dauer=0.25` über die Halbzeit bis zum Abpfiff, 0 Seitenfehler, je ein Foto aus erster und
  zweiter Halbzeit (Mannschaften haben die Seiten getauscht) selbst ansehen.

## W3 – wählbar 4 gegen 4

- Peter: „optional drei Feldspieler“ = Tormann plus drei Feldspieler, also 4 je Mannschaft. Standard bleibt 3 gegen 3.
- `?spieler=4` (Kurzform für `perTeam`) und eine Auswahl im Menü („3 gegen 3 / 4 gegen 4“), gespeichert wie die anderen
  Einstellungen, wirkt ab dem nächsten Spiel.
- Spiel: Anstoß-Aufstellung für den vierten Spieler, Rollen der Bots mit drei Feldspielern (Angriff und Abwehr, Manndeckung),
  „letzte Hand“ unverändert (hinterster von vier). 30 Bot-Spiele 4 gegen 4: keine Hänger, keine Numerik-Fehler, Tore, Pässe und
  Ballbesitzwechsel je Spiel neben den Werten von 3 gegen 3 berichten.
- Figuren: Es gibt sechs Kuscheltiere (Teddy, Fuchs, Katze / Hase, Panda, Elefant; `assets/kuscheltiere`, gebaut mit
  `tools/build_kuscheltiere.mjs`). Für acht Plätze am liebsten zwei neue Tiere mit demselben Werkzeug (ein warmes für Orange, ein
  kühles für Blau), wenn das mit dem, was im Repo liegt, am Server baubar ist. Sonst zwei Tiere doppelt besetzen und das klar
  berichten. Zufallsteams (`src/sim/besetzung.js`), Rückennummern, Namen, Wiederholung, Highlights, Fan-Edit und alles mit fester
  „3“ oder „6“ (z. B. `slot[p.team * 3 + …]` und `for (let i = 0; i < 6; i++)` in `src/main.js`) mitziehen.
- Tests `tests/node/vier.test.mjs`. Browser-Rauchtest: `?spieler=4&dauer=0.25`, Bot-Spiel bis zum Abpfiff, 0 Seitenfehler, acht
  Figuren im Bild, ein Foto selbst ansehen. Leistung am Handy ist hier nicht messbar; Dreiecke und Zeichenaufrufe mit 6 gegen 8
  Figuren berichten, wenn die vorhandenen Werkzeuge das hergeben.
