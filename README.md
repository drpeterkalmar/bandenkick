# Bandenkick

**Kleinfeldfußball im Käfig** – 24 × 15 m Kunstrasen (Nacht 2c; das DFB-Minispielfeld 20 × 13 m mit `?feld=20x13`), 1 m Bande, darüber Netz,
oben ein Dachnetz. Der Ball bleibt immer im Spiel. Handy zuerst (hoch und quer), dazu Desktop und Gamepad.
Als App installierbar (PWA), läuft offline.

▶ **Spielen:** https://drpeterkalmar.github.io/bandenkick/

## Spielidee
- **3 gegen 3 im Käfig** mit Trainingsleibchen: du spielst **Orange** (Mitte, stößt an), zwei Mitspieler und die
  ganze Mannschaft **Blau** sind Bots. Kein Aus, keine Unterbrechung außer nach einem Tor.
- **„Letzte Hand“:** der hinterste Spieler jeder Mannschaft (kleinster Abstand zur eigenen Torlinie; Wechsel erst
  bei ≥ 0,5 m Vorsprung für ≥ 0,3 s) trägt **leuchtende Handschuhe** und einen **Ring am Boden**. Nur er darf die
  Hände nehmen, und nur im **eigenen Torraum** (Halbkreis 4 m): Fangen, Hechten, Abwurf, Abschlag. Außerhalb geht
  keine Handaktion – es gibt keine Handspiel-Pfiffe. Ball in der Hand höchstens **3 s** (Leiste im HUD; bis Nacht 2d
  6 s), solange greift niemand an.
- **Kein Rückpass (Nacht 2e, Peter 03.10.: „erlaube keinen Rückpass“):** zum eigenen Tormann (letzte Hand im Torraum)
  wird nicht gepasst – weder vom Menschen (der Stick-Kegel überspringt ihn; zeigt der Stick aufs eigene Tor, geht der Pass
  zum nächsten Mitspieler im erweiterten Kegel ±70° oder seitlich in den freien Raum, nie aufs eigene Tor zu) noch von den
  Bots. Spielt ein Mitspieler dem Tormann den Ball trotzdem absichtlich zu (Pass, Schuss, Befreiung Richtung eigenes Tor oder
  nah am Torraum; Kopfball zählt nicht), darf er ihn nicht in die Hand nehmen und spielt ihn wie ein Feldspieler – kein
  Freistoß, nur einmal je Spiel der Hinweis „Rückpass – keine Hände“. Berührt danach ein anderer Spieler den Ball (auch ein
  Abpraller am Gegner), gelten die Hände wieder. 6 Bot-Spiele: Rückpässe 141 → 0, Hand nach Rückpass 101 → 0.
  `?rueckpass=1` = alt.
- **Tormann gibt den Ball schnell weiter (Nacht 2e, Peter 03.10.: „nicht so lange in die Hand nehmen“):** der Bot-Tormann
  wirft nach 0,3–0,7 s auf einen sicher freien Mitspieler ab, ab 0,9 s auch auf einen weniger freien (nie in einen Weg, den
  ein Gegner abfangen kann), spätestens nach 2 s schlägt er weit in die freiere Hälfte ab. Gemessen in 6 Bot-Spielen:
  Haltezeit Median 3,4 → 0,9 s, längste 4,4 → 2,0 s, abgefangene Abwürfe 20 → 8 %. Der Auto-Torwart des Menschen wirft nach
  1 s ohne Eingabe ab (vorher 2 s). `?halten=0` = Nacht 2d, `?halten=1.5` = etwas länger (Sekunden bis zum Abwurf).
- **Nach einem Tor:** kurzer Jubel, alle laufen in ihre Hälfte, dann **Anstoß in der Mitte** (seit 30.09.;
  `?anstoss=0` = Schnellstart: der Tormann der Mannschaft, die das Tor bekommen hat, hat den Ball in der Hand).
- **Seitenwechsel zur Halbzeit (Peter 02.12.):** in der Pause laufen alle in ihre neue Hälfte, die zweite Halbzeit beginnt mit Anstoß
  von den neuen Seiten; in der Golden-Goal-Verlängerung kein weiterer Wechsel. Im Hochformat steht die Kamera danach hinter dem anderen
  Tor, der Stick bleibt bildschirmbezogen. `?seitenwechsel=0` = ohne Wechsel.
- **Torwart im Torraum (Peter 02.12.: „soll im Torraum auch seitlich und rückwärts gehen können und immer weg vom Tor sehen“):** die
  letzte Hand schaut im eigenen Torraum immer ins Feld – der Körper folgt dem Ball, höchstens 80° neben der Richtung weg vom eigenen
  Tor – und geht dort im Nachstellschritt seitlich (85 % Tempo) und rückwärts (70 %), ohne sich umzudrehen. Nur wenn der Ball nah hinter
  ihm liegt und er ihn mit dem Fuß spielen muss, dreht er sich um. Gilt für Bots, Auto-Torwart, Stick und Torwart-Übungen.
  `?torwartblick=0` = wie bisher; `?tbKegel=`, `?tbSeit=`, `?tbRueck=` regeln Kegel und Tempo.
- **Wählbar 4 gegen 4 (Peter 02.12.: „optional drei Feldspieler“):** im Pause-Menü „Spieler: 3 gegen 3 / 4 gegen 4“ (gespeichert, gilt ab
  dem nächsten Spiel) oder `?spieler=4` – Tormann und drei Feldspieler je Mannschaft; Standard bleibt 3 gegen 3. Dafür gibt es zwei neue
  Kuscheltiere, **Löwe** und **Pinguin**; die Zufallsteams mischen dann alle acht Tiere. Mit drei Feldspielern teilen sich die Bots in
  Pressing, Anspielstation und Absicherung bzw. zwei Manndecker auf.
- **Spielzeit** 2 × 1 min (Peter 31.12.: „Mach die Halbzeit kürzer (1min)“; bis 0.42.1 2 × 1,5 min = `?dauer=1.5`, bis 0.15.1 2 × 2 min = `?dauer=2`, bis n7 2 × 4 min = `?dauer=4`), Anzeige Spielstand und Restzeit, Pfiffe zu Halbzeit und Ende,
  **Golden Goal** bei Gleichstand mit `?golden=1`.
- **Kuscheltiere (n9, Peter 01.11.: „ersetze alle menschen (auch spieler) durch kuscheltiere“):** Orange spielt mit warmen
  Fellen – **Teddy** (du), **Fuchs**, **Katze** –, Blau mit kühlen – **Hase**, **Panda**, **Elefant**. Weicher Plüsch mit
  samtigem Randschimmer, feiner Fell-Struktur, aufgenähten Flecken mit Nähten, Knopfaugen und gesticktem Mund; Ohren und
  Schwanz wippen beim Laufen. Leibchen mit Rückennummer, der Tormann trägt Fäustlinge über den Pfoten. Auch die Zuschauer
  sind Kuscheltiere, die Trainingspuppe ist eine Stoffpuppe mit Bärenohren. Spiel, Physik, Bots und Bewegungen sind
  unverändert (dieselben Rocketbox-Skelette und -Bewegungen). **`?figuren=menschen`** = die Rocketbox-Menschen wie bis 0.6.x.
  Seit n10 im Kindchenschema: Kopf größer (+37 % Volumen), Arme und Beine 25 % kürzer; **`?tierform=0`** = Proportionen wie 0.7.0.
- **Bewegungen:** Rocketbox (Microsoft, MIT) mit echten Lauf-, Sprint-, Jubel- und Klatsch-Bewegungen;
  die Laufzyklen laufen phasengleich mit dem gemessenen Schrittweg (kein Fußgleiten), Stemmschritt sichtbar.
- **Bots** (Utility-KI, 3 Stärken `?bots=1…3`): Rollen Ballführer / Anspielstation / Absicherung (letzte Hand),
  beim Gegner am Ball Angreifer (stellt zu) / Decker; sie spielen Pässe, **Bandenpässe** (auch zu sich selbst),
  schießen, befreien, hechten.
- **Training** im Startmenü (oder ☰ → Training): **9 Übungen** mit 1–3 Sternen und Bestwert (bleibt gespeichert),
  Hinweiskarte vor dem Start, „Nochmal“ mit einem Tipp. **Schütze:** 🎯 Torwand (leuchtende Scheibe treffen),
  🦵 Volley-Station (Ballmaschine flankt – Volley, Dropkick, Kopfball, Seitfall-, Fallrückzieher), ↗️ Bandenpass
  (über die Bande am Dummy vorbei zum Ziel), 🔶 Dribbel-Parcours (Hütchentore auf Zeit), ⚽ Elfmeter, 🔁 Doppelpass.
  **Torwart:** 🧤 Ballmaschine (12 Schüsse: flach, hoch, Flatterball, Aufsetzer, Bande, Kurve), ⚡ Reaktion,
  🥅 1 gegen 1. „Freies Training“ = allein mit Ball wie in Nacht 1 (`?solo=1`).

## Steuerung
| | |
|---|---|
| **Handy** | **Stick links** (Finger irgendwo in der linken Hälfte): laufen – **ein Tempo für alle, kein Sprint** (n7). **Pass** und **Schuss**: seit n11 (0.9.0) **ein Tipp, alles automatisch** – das Spiel wählt Mitspieler mit freiem Weg, Technik (Innen-/Außenrist, Volley, Kopfball, Fallrückzieher, Hacke, Salto-Hacke …), Höhe und Effet; über dem Knopf steht, was gerade käme (✋ = kein freier Pass). Mit `?akro=0` wie bis 0.8.0: tippen oder doppeltippen (Tabelle unten), der Ring um den Knopf zeigt den Modus. Den Spieler wechselt das Spiel **automatisch** (zum ballnächsten, nach deinem Pass zum Empfänger) – der ⇄-Knopf ist seit n8 weg (`?wechsel=1` = Knopf wie bisher). |
| **Als letzte Hand im eigenen Torraum** | **Auto-Torwart (Nacht 2c):** Fangen und Hechten macht er selbst – so sicher wie ein Bot-Tormann der alten Stufe 2. Laufen darfst du selbst (der Stick gewinnt; lässt du ihn los, stellt er sich hin). Mit Ball: Pass-Knopf = **Abwurf** (auf den Stick bzw. den freiesten Mitspieler), Schuss-Knopf = **Abschlag**; ohne Eingabe wirft er nach 1 s selbst ab (Nacht 2e; ohne freien Mitspieler nach 2 s weiter Abschlag). `?autotorwart=0` = alte grüne Knöpfe (Schuss = Fangen, Pass = Hechten). In den drei Torwart-Übungen im Training bleiben die Knöpfe, dort ist Fangen die Aufgabe. |
| **Tastatur/Maus** | WASD/Pfeile laufen, **C/Tab** Wechsel. Maus zielt. **J/Enter/Linksklick = Pass-Knopf**, **Leertaste/K/Rechtsklick = Schuss-Knopf** – gleiche Gesten wie am Handy (Tormann mit Ball: Abwurf bzw. Abschlag). Esc Pause. |
| **Gamepad** | Linker Stick laufen, A = Pass-Knopf, X oder RT = Schuss-Knopf (Gesten wie am Handy), **Y Wechsel**. |
| | Mit `?sprintfrei=0` kommt der alte Sprint zurück (Knopf, Stick ganz außen, Shift, LB/RB). |

### Gesten (Nacht 2c „Kinderhände“: Tipp statt Aufladen)
| Geste | Pass-Knopf | Schuss-Knopf |
|---|---|---|
| **tippen** | **flacher Pass** in den Laufweg, Stärke automatisch (Ring →) | **Vollspann** (Ring ⚡), Stärke automatisch: nah platziert, weit hart; mittig getroffen → Flatterball |
| **doppeltippen** (2. Druck höchstens 0,11 s nach dem Loslassen) | **hoch** – feste Flanke (weit flach 14–24°, kurz steiler Chip bis 45°) (Ring ⌒) | **angeschnitten** – feste Banane, fast so hart wie Vollspann (Ring ↪/↩): Innenrist oder Außenrist, je nach Lage des Balls zum Fuß |
| **Ball in der Luft** + Schuss tippen | – | automatisch **Volley, Dropkick, Kopfball (auch mit Sprung), Flugkopfball, Seitfallzieher, Fallrückzieher** – je nach Höhe, Winkel und Zeit bis zum Ball. Den besten Moment wählt die Technik-Hilfe; zu spät gedrückt kostet höchstens 15 % Timing-Wert. Nach Seitfall-/Fallrückzieher ~0,8 s am Boden |

| **Gegner hat den Ball** (du nicht am Ball, Ball ≤ 2,5 m) + tippen | **Grätsche** in Ballrichtung, erwischt → Pass zum Mitspieler im Stick-Kegel | **Grätsche**, erwischt → in Tornähe (≤ 11 m) Schuss aufs Tor, sonst weit nach vorn klären |

- **Grätsche (Nacht 2c):** 0,5 s rutschen, danach 0,6 s am Boden. Trifft sie zuerst den Gegner, gibt es kein Foul
  (Kinderspiel): der Ball springt frei, der Gegner stolpert 0,6 s. Ist der Ball frei (kein Gegner näher dran), läuft
  der Spieler wie bisher hin und spielt ihn. Bots grätschen gelegentlich (Stufe 2 etwa 6–9-mal je Spiel). `?graetsche=0` = aus.
- **Kein Aufladen, kein Timing:** Der erste Druck merkt den Kick sofort vor (der Spieler läuft schon zum Ball und legt
  einen Schritt zu); fest steht er nach dem Loslassen + 0,11 s bzw. beim zweiten Druck. Tipp → Ballkontakt im Mittel
  0,19 s (Ball am Fuß oder beim Führen). Halten wirkt wie Tippen. Man darf tippen, bevor der Ball da ist (bis 1,5 s:
  Direktpass, Volley).
- **Profi:** `?laden=1` = Gesten aus Nacht 2b (halten = Stärke per Haltedauer, tipp + sofort halten = Variante,
  Fenster 0,25 s); `?timinghilfe=0` = strenges Luftball-Timing wie Nacht 2b.

- **Passsystem repariert (Nacht 2e, Peter 03.10.: „die Pässe gehen irgendwo hin“)** – gemessen mit einer Probe (echte Gesten,
  Bots, 2000 Pässe; `tests/node/pass_probe.mjs`), Ursachen nach Größe: (1) nach dem Pass steuert der Daumen den Empfänger –
  wer den Stick weiter in Pass-Richtung hielt, schickte den Empfänger vom Ball weg (nur 14 % kamen an); jetzt zählt der Stick
  bis zur Annahme nur zum Zielen, gelaufen wird mit der Empfänger-Hilfe (loslassen oder deutlich andere Richtung = sofort
  wieder selbst). (2) Der Passgeber-Bot jagte seinem eigenen Pass nach (14 %, im Bot-Spiel 22 %); jetzt nimmt der Empfänger
  an, wer hinter ihm steht, sichert ab. (3) Beim Tipp mit Stick nach hinten lief der Spieler in Stick-Richtung los und ließ
  den Ball liegen, oder die Steuerung sprang weg – jeder 4.–8. Pass im Lauf kam nie; jetzt läuft er mit vorgemerktem Tipp
  zum Ball, dreht sich zum Ziel auf (Innenseite statt Hacke) und behält die Steuerung; als Ballführer grätscht der Tipp nie.
  (4) Bei zugestelltem Weg nahm die Wahl einen anderen Mitspieler (auch über die Bande); jetzt gewinnt, auf wen der Stick am
  genauesten zeigt, bei zugestelltem Weg geht es über die Bande zu IHM, und der beim Tipp gewählte Empfänger bleibt bis zum
  Kontakt. (5) Der Empfänger läuft flachen Pässen entgegen, Pässe kommen etwas zügiger an (8 m: 6,7 statt 5,3 m/s), Streuung
  kleiner (0,8° statt 1,1°, Sprint × 1,3 statt × 1,6). Ring am Empfänger dicker, bleibt sichtbar, bis er den Ball hat, und
  schon beim Führen zeigt ein schwacher Ring, wer den Pass bekäme. Ergebnis bei freiem Passweg: stehend 59 → 92 %, laufend
  26 → 88 %, Sprint 29 → 83 %; alle Pässe 37 → 74 %; Bot-Pässe 33 → 60 %. `?passfix=0` = Nacht 2d.
- **Pass** geht zum Mitspieler, auf den der Stick zeigt (Kegel ±35°), **in seinen Laufweg** (Vorhalt aus dem echten
  Rollmodell). Technik automatisch: Innenseite (bis 60° zur Blickrichtung), Außenrist, **Hacke** (nach hinten,
  Mitspieler nah). Zeigt der Stick auf die Bande, geht der Pass über die Bande. Ohne Stick: bester freier Mitspieler.
- **Schuss** geht immer aufs Tor: in die Ecke weg vom Tormann; Stick seitlich = flache Ecke, schräg nach vorn = hohe
  Ecke. Die **Lage** bestimmt die Qualität q (0–1): Blick aufs Tor, Entfernung, Körperstellung, Ball vor dem Fuß,
  starker/schwacher Fuß, Tempo, springender Ball, Gegner dran. Schlechte Lage = langsamer, zentraler, mehr Streuung.
  Der letzte Schuss steht im Pause-Menü (Technik, Tempo, q). Anzeige nach jedem Schuss oben links.
- **Profi-Steuerung** `?treffpunkt=1`: altes Modell aus Nacht 1/2 – Finger auf dem Schuss-Knopf verschieben =
  Treffpunkt (seitlich Effet, unten Heber, Mitte Vollspann), Tastatur Q/E/R/F.
- **Zeitlupe** bei Luftbällen (0,9 s, 40 % Tempo, Kamera zoomt leicht) – im Pause-Menü abschaltbar.
- **Tor-Wiederholung** (Nacht 2d, Peter: „Actionreplay mit extrem zoom und effekt fan cam slo mo“): nach jedem Tor im
  Spiel 1 s Live-Jubel, dann die Wiederholung (höchstens 7 s): Aufbau aus der TV-Kamera in Echtzeit → **Ballkontakt in
  Zeitlupe (0,2 ×) mit extremem Zoom** auf Fuß und Ball (quer seitlich, hoch über die Schulter des Schützen), Blitz,
  Druckwelle und Leuchtspur hinter dem Ball → **Fan-Cam** hinter dem Tor außerhalb des Käfigs auf Zuschauerhöhe,
  wackelnd, Zeitlupe (0,3 ×), wenn der Ball über die Linie ins Netz schlägt → zurück zum Jubel, dann Anstoß.
  Einblendung „WIEDERHOLUNG“ mit Schütze, Technik und km/h, Kinobalken und Vignette. **Tippen** (oder eine Taste)
  überspringt. Im Pause-Menü „Wiederholung: an/aus“, `?replay=0` = aus; im Training keine Wiederholung. Aufgezeichnet
  wird nur der Darstellungs-Zustand (Ringpuffer 8 s), die Simulation steht währenddessen still und bleibt unverändert.
- **Ton (seit 0.24.0):** Musik und Geräusche ab dem ersten Tippen; Pause-Menü „Musik“, „Geräusche“, „Nächstes Lied“, `?ton=0` = stumm.
  Nur fertige Aufnahmen: Der zur Laufzeit gerechnete Ton bis 03.10. „brutzelte“ am iPhone und war bis 0.23.1 ausgebaut.
- Beim ersten Start erklärt eine **Hilfekarte** die Gesten; später über ☰ → Steuerung.
- **Verschönerung (Deko, 06.10., Peter: „mehr Details und Eye Candy“, reine Optik):**
  - **Licht:** freundlicher Himmel mit richtigen Farben, Kunstrasen mit Mähstreifen je Blickrichtung, Faserglanz und
    abgetretenen Torräumen, weiche Schatten in Sonnenrichtung.
  - **Anlage:** Betonweg, Flutlichtmasten, Bänke mit Taschen, Vereinsheim, Geländer, gemalte Herbstbäume.
  - **Zuschauer:** 22 Zuschauer, beim Start aus den Figuren gerendert (seit n9 Kuscheltiere); sie jubeln bei Toren.
  - **Tor und Aktion:** Konfetti, leuchtendes TOR!, Blitzlichter; Ballspur bei harten Schüssen; Rasenfetzen und
    Rutschspuren bei Grätsche und Hechtsprung; Rückennummern.
  - **Training:** Sterne und Konfetti bei der Ergebniskarte.
  - **Abend mit Flutlicht:** Pause-Menü „Licht: automatisch/Tag/Abend“ – Dämmerungshimmel, Lichtkegel, vier
    Flutlicht-Schatten je Spieler.
  - **Leistung:** im Budget (Bild-Arbeit p95 höchstens +5 %, Stufe 0 gleich, +39 KB). `?deko=0` = altes Aussehen.
  - Details, Messwerte und Collagen: [`DEKO_BERICHT.md`](DEKO_BERICHT.md).

**n7 Etappe 0 (14.10., Peter: „keine Sprintfunktion mehr, besserer Ballbesitz (mehr Magnet), Torwart hält fast nie einen scharfen
Schuss, sondern klatscht nur ab“)** – gilt für alle Spieler, Mensch und Bots, beide Tormänner:
- **Kein Sprint:** ein Lauftempo **6,0 m/s** für alle (Startwert 6,3; bei 6,0 kommen Pässe im Lauf so sicher an wie vorher).
  Antritt und Wenden bleiben „zackig“. Der Sprint-Knopf ist weg, Schuss/Pass/Wechsel sitzen im Hochformat tiefer im Daumenbogen.
  Bots traben ohne Eile (≈ 5 m/s) und laufen voll, wenn es eilt. `?sprintfrei=0` = alt, `?ein=6.3` = anderes Lauftempo.
- **Ballbesitz:** Ballmagnet 1,8 (statt 1,2) und **Abschirmen** – steht ein Gegner ≤ 1,5 m am Ball, legt der Führende kürzer und auf
  die abgewandte Seite vor. Der Gegner kommt per bloßem Fußkontakt nur an den Ball, wenn er ihn klar früher erreicht (≥ 0,3 m näher),
  nie durch den Körper des Führenden hindurch; die **Grätsche** bleibt das Mittel zum Ballgewinn (sie erobert jetzt sogar öfter).
  Ballverluste beim Führen 3,8 → 1,7–1,9 je Minute. `?abschirmen=0`, `?magnet=1.2&magnetC=20&magnetTurnMin=0.25` = n6.
- **Tormann klatscht ab:** eine Fanggrenze für alle Tormänner – über **13 m/s** (≈ 47 km/h an den Händen) wird abgeklatscht bzw.
  gefaustet (hohe Bälle), nur Bälle direkt auf den Körper fängt er bis ≈ 16 m/s noch ab und zu. Der Abpraller fliegt mit 25–40 %
  des Tempos schräg zur Seite in den Torraum (nie ins eigene Tor), der Tormann fasst 0,5 s nicht nach – Nachschuss-Chancen.
  Direkte Schüsse ab 58 km/h werden so gut wie nie gefangen, langsame Bälle weiter immer. `?fangMax=0` = alt.
- Details, Messtabelle vorher/nachher, Regler: [`N7_VORLAGEN_BERICHT.md`](N7_VORLAGEN_BERICHT.md).

**n7 Vorlagen E1 – Tormann (20.10., nach dem Vorlagen-Datenblatt [`VORLAGEN.md`](VORLAGEN.md)):** gilt für alle Tormänner
(CPU-Stufen und dein Auto-Torwart):
- **Müdigkeit:** jede Parade kostet Energie (Fangen 8, Abklatschen 14, Hechten 18; Stufe 1 × 1,25, Stufe 3 × 0,6), pro Sekunde
  kommt 1 zurück, zur Halbzeit ist er wieder frisch. Unter 60 sinkt seine Fanggrenze für mittlere Bälle (bis −5 m/s), nach dem
  Hechten steht er langsamer auf. **Sichtbar:** die Handschuhe leuchten schwächer und werden grau. Eine Parade trotz Müdigkeit
  meldet sich als Höhepunkt bei den Action-Momenten.
- **Stellung:** ein Stück Richtung Winkelhalbierende zwischen Ball → linker und Ball → rechter Pfosten (schließt die kurze Ecke).
- **Herauslaufen 1 gegen 1:** kommt kein Verteidiger früher an den Schusspunkt, läuft er dem Angreifer entgegen – höchstens 1 m
  über die Torraumkante; draußen (ohne Hände) **blockt** er mit gespreizten Beinen. Ein zweiter freier Angreifer hält ihn im Tor.
- **Heber:** wird er überlupft, stolpert er manchmal (25 %).
- Regler: `?muede=0`, `?winkel=0`, `?raus=0`, `?stolpern=0` (alle zusammen = Verhalten vor E1).

**n7 Vorlagen E2 – Nachdrall (20.10.):** in der ersten Viertelsekunde nach dem Schuss gibt der Stick dem Ball Drall –
**zur Seite = Kurve** (15-m-Schuss ≈ 1,5 m), **zurück = steigt**, **vor = senkt sich**; die Wirkung klingt schnell ab (gut die
Hälfte in den ersten 0,08 s), die Kurve macht die echte Ballphysik. Nur die Stick-Änderung nach dem Kontakt zählt. Bots nutzen
ihn selten (5/15/30 % der Schüsse je Stufe). `?nachdrall=0` = aus.

**n7 Vorlagen E3 – Traumpass und Geben und Gehen (20.10.):** spielst du einem Mitspieler zu, der frei vor dem Tor steht (bis 7 m,
Schuss- und Passweg frei), leuchtet unter ihm ein **goldener Ring** und der Ball zieht eine **goldene Spur** – nimmst du ihn
**direkt** (Schuss tippen, bevor er den Ball annimmt), kommt der Schuss genauer und härter. Nach einem Pass läuft der Passgeber
in den freien Raum Richtung Tor (**Geben und Gehen**), die Bots spielen ihn gern zurück an. `?perfekt=0`, `?gebengehen=0` = aus.

**n7 Vorlagen E4 – Kinder-Steuerung (26.10.):** wechselt das Spiel deinen Spieler, übernimmt der neue in 0,3 s vom eigenen Schwung
auf deinen Stick (kein Ruck). Pass und Schuss zielen immer mit dem echten Stick. `?wechselGlatt=0` = aus; `?stickruhe=0.1` glättet
zusätzlich das Daumen-Zittern (Standard aus, weil gemessen ohne Nutzen und in Kurven träger).

**n7 Vorlagen E5 – Eck-Schrägen (26.10.):** die vier Käfig-Ecken sind mit einer 45°-Bande (Schenkel 1,5 m) abgeschrägt, Netz und
Gestell folgen. Der Ball klemmt nicht mehr zwischen zwei Banden, sondern springt zurück ins Feld. `?eckschraege=0` = eckig.

**n8 Etappe 1 (27.10., Peter 26.10.: „Halbzeitlänge halbieren, Laufgeschwindigkeit erhöhen, Buttons größer machen, und was macht
dieser komische Pfeil-Knopf?“ – „Spielerwechsel braucht keiner“):**
- **Halbzeit 2 min** statt 4 (`?dauer=4` = alt).
- **Lauftempo 7,0 m/s** statt 6,0 für alle (Mensch und Bots); der Antritt wächst mit (0 → 4 m/s in 0,53 s statt 0,60, Höchsttempo
  nach 1,8 s), sonst wäre man auf den kurzen Wegen im Käfig kaum schneller. Wenden wie bisher (Kurve 13 m/s², Stemmschritt).
  `?ein=6&vAntritt=7.5` = genau wie n7.
- **Größere Knöpfe:** Schuss 128 px (vorher 100), Pass 104 px (vorher 80). Hochformat: Schuss unten rechts in der Ecke, Pass schräg
  darüber auf dem Platz des alten Wechsel-Knopfs; Querformat: Pass links neben dem Schuss. Nichts überlappt, der Stick bleibt frei.
- **Kein ⇄-Knopf mehr:** der „komische Pfeil-Knopf“ war der Spielerwechsel. Das Spiel wechselt ohnehin automatisch – zum
  Mitspieler, der am schnellsten am Ball ist, und nach deinem Pass sofort zum Empfänger (gemessen: in ganzen Spielen ohne Knopf
  ist der Gesteuerte in 90 % der Zeit der ballnächste, nie länger als 0,6 s ein anderer klar näher). `?wechsel=1` = Knopf zurück.
- Details und Messungen: [`N8_BERICHT.md`](N8_BERICHT.md).

**n8 Etappe 2 (27.10., Peter 26.10.: „Pässe gehen irgendwohin“):** gemessen in ganzen Spielen wie am Handy blieb fast jeder Pass am
Fuß des Gegners hängen, der presste – er spielte den Ball im selben Takt, in dem er den Fuß verließ. Jetzt (für alle Spieler):
- **Reaktionszeit:** ein eben vom Gegner gespielter Ball zählt 0,15 s lang nur, wenn er direkt auf den Fuß läuft (der Körper blockt
  weiter, die Grätsche geht immer). `?reaktion=0` = alt.
- **Bots lesen Pässe mit Verzögerung** (Stufe 1/2/3: 0,36/0,16/0,1 s), vorher sahen sie jede neue Ballbahn sofort. `?passLesen=0`.
- **Stick bildschirmtreu:** der Stick zeigt auf dem Feld dorthin, wohin er im Bild zeigt (quer lag er vorher im Mittel 9°, oft über
  15° daneben). `?stickBild=0` = alt.
- **Richtungstreue:** zeigt der Stick aufs eigene Tor und dort ist niemand, geht der Pass kürzer in diese Richtung statt quer übers
  Feld (vorher bis 127° daneben). `?passTreue=0`. Nach dem Pass bleibt die Steuerung beim Empfänger, bis der Ball da ist (`?empfTreue=0`).
- Ergebnis im Spiel: gezielte Pässe kommen 35–40 % statt 15 % an, zum Gegner 53–57 % statt 78 %; Pass-Probe bei freiem Weg stehend
  93 %, im Lauf 84/81 % (Ziel 90 % im Lauf nicht erreicht – 7-m/s-Verteidiger). Details: [`N8_BERICHT.md`](N8_BERICHT.md).

**Ballmagnet (Nacht 2c, Peter: „leichter ballmagnet, sonst kein dribbling“; Nacht 2d: „viel mehr Ballmagnet“ → Stärke 1,2
statt 0,5, im Sprint 70 % statt 45 %):** zwischen den echten Ballkontakten führt
eine weiche Feder den Ball, den du zuletzt berührt hast, auf die Linie deines Sticks und bremst ihn, wenn er zu weit
vorrollt – nach vorn bringt ihn weiter nur der Fuß (kein Klebeball, die Kontakte bleiben sichtbar), die Vorlagen sind
kürzer und die Kontakte genauer. Schwächer im Sprint (45 %), bei scharfen Richtungswechseln (ab 60°, bei 120° 25 %) und
wenn ein Gegner näher als 1 m ist (bis 50 %; dann legt er den Ball leicht auf den abgewandten Fuß). An der Bande zieht
er nie in die Bande. Gilt für alle Spieler (auch Bots). Grätscht ein Gegner, hält der Magnet den Ball nicht fest.
Gemessen mit zappeligem Kinder-Stick: Ball springt ohne Magnet 18,2-mal je Minute weg, Nacht 2c 8,6, jetzt 4,9 (davon die
Hälfte nach einer Kehrtwende, dort lässt er absichtlich los); Zweikämpfe und Grätschen im Selbstspiel unverändert möglich.
`?magnet=0.5&magnetSprint=0.45` = Nacht 2c, `?magnet=0` = aus.

**Wucht (Nacht 2d, Peter: „jeweils 1,5x härterer Vollspannschuss und Effetschuss“):** Vollspann, angeschnittene Schüsse
(Innen-/Außenrist) sowie Volley und Dropkick fliegen 1,5-mal so schnell (bis 45 m/s ≈ 162 km/h), für Mensch und Bots. Die
Banane bekommt entsprechend mehr Drall und biegt so weit wie vorher. Pässe, Chips, Flanken, Kopfbälle, Seit- und
Fallrückzieher bleiben. `?wucht=1` = Nacht 2c.

**Torwart hechtet (Nacht 2d, Peter: „Torwart soll viel mehr hechten“):** CPU-Tormänner und der Auto-Torwart werfen sich,
sobald der Ball mindestens 0,7 m neben ihnen aufs Tor kommt, auch wenn Laufen reichen würde, und bei Bällen knapp neben den
Pfosten. Absprung bis 0,7 s vor dem Ball, ausgestreckt im Bogen, nach 0,5 s wieder auf den Beinen. Im Selbstspiel etwa 20
Hechtsprünge je Spiel (Nacht 2c: 2). Damit die Tor-Quoten bleiben (Stufe 2 ≈ 30 % Tore je Schuss), reagieren die
Tormänner schneller, die Arme fahren im Sprung aber erst aus (zu späte Hechter kommen nicht mehr ran). `?hechten=0` = alte
Hecht-Regel.

**Bewegung „zackig“ (Nacht 2):** kleine Richtungswechsel = Kurve (13 m/s² quer, Tempo bleibt), große = **Stemmschritt**
(falsche Anteile mit 16 m/s² gebremst, Körper dreht sofort, Abstoß in die neue Richtung), spritziger Antritt
(0 → 4 m/s in 0,6 s). 90° aus dem Lauf in 0,33 s, aus dem Sprint in 0,47 s. Im Stemmschritt nimmt der Spieler den
Ball mit (Sohle/Außenseite). `?zack=0` = altes Gefühl aus Nacht 1 zum Vergleichen.

## Physik (Kern ohne DOM, fester Takt 120 Hz, deterministisch per Seed)
- **Ball** nach FIFA-Spielregel 2: r = 0,11 m, m = 0,43 kg, Hohlkugel (I = ⅔·m·r²). Luftdichte 1,2 kg/m³.
- **Luftwiderstand mit Drag-Crisis** (Hong & Asai 2014, Sci. Rep. 4:5068, Windkanal): cD ≈ 0,5 unterkritisch,
  Abfall ab Re ≈ 1,5–1,7·10⁵, kritisch bei 2,2–2,8·10⁵ mit cD ≈ 0,15–0,17 → Übergang zwischen ~11 und ~16 m/s.
  Ein harter Schuss fliegt „glatt“; fällt er unter ~16 m/s, bremst die Luft plötzlich stärker (bei 13 m/s 30 % mehr
  Verzögerung als bei 17 m/s). Mit Spin steigt cD überkritisch (Goff & Carré 2010, Gl. 4).
- **Magnus-Kraft:** cL(Sp) aus den Windkanal-Daten von Asai et al. 2007 (Mediane von 5 Messreihen, abgelesen aus
  Goff & Carré 2010, Abb. 6), für große Sp die Flugbahn-Werte von Goff & Carré 2009. Rechenprobe: 25 m/s mit
  cL = 0,25 → 8,3 m/s² quer → 2,9 m Kurve auf 20 m.
- **Flatterball:** ohne Spin schwanken Seiten- und Auftriebskraft (Hong & Asai 2014: SD ≈ 1–2 N bei 30 m/s,
  Spitze ≈ 2,5 Hz → Strouhal ≈ 0,018). Zufall aus dem Seed; Kick-Roboter-Nachbau (30 m/s, 15°, Tor in 25 m):
  Streuung 0,29 m seitlich / 0,28 m vertikal (Paper: 0,2–0,5 m).
- **Kunstrasen** kalibriert auf **FIFA Quality Pro, trocken** – die Prüfverfahren laufen als Tests genau wie im Labor:
  Ballabprall aus 2,00 m (0,72 m; Fenster 0,60–0,85), Kanone 15°/50 km/h (52 %; 45–60 %), Rampe 45° mit
  R 500 mm und Stäben Ø 40 mm (6,0 m; 4,0–8,0), dazu „Reduced Ball Roll“ (Methode 17). Aufprall nach dem
  Grip-Slip-Modell (Cross 2002): Rückdrall bremst, Vorwärtsdrall lässt den Ball nachlaufen.
- **Bande:** hart (Stoßzahl 0,65, Reibung) – Effet ändert den Abprallwinkel (Bandenpass). **Netze:** weich
  (Feder-Dämpfer, Rückprall ≈ 10 %), Netz beult am Ball aus (höchstens 0,9 m, an den Kanten greifen Dach-, Außen- und
  Tornetz ineinander: auch 52 m/s bleiben drin). **Pfosten/Latte:** Stahlrohr Ø 80 mm.
- **Käfig:** 24 × 15 m (Nacht 2c, vorher 20 × 13 = `?feld=20x13`), Tore 3 × 2 m in der Bande, Bande 1 m, Ballfangnetz, Dachnetz auf 5 m. Mit Dach reicht das
  Seitennetz bis zum Dach (sonst Spalt zwischen 3 und 5 m). Seit 07.11.2026 ohne Dach (`?dach=1` = Dachnetz auf 8 m): das Netz
  ist 2 m hoch (Oberkante 3 m), darüber verlängern **unsichtbare Gummiwände** (n13) die Käfigseiten bis 12 m, oben eine unsichtbare
  Decke auf 12 m – elastisch (Stoßzahl 0,65, Effet bleibt zu gut der Hälfte), der Ball geht nicht mehr ins Aus. Mit `?gummi=0` fliegt er
  wie in cac623e über das Netz → „Aus“, Abwurf durch den Tormann der Mannschaft, die nicht zuletzt berührt hat.
- **Spieler:** n8: ein Lauftempo 7,0 m/s, 0 → 4 m/s in 0,53 s, 7 m/s nach 1,8 s (n7: 6,0 m/s, 0 → 4 m/s in 0,60 s; bis n6: Sprint 7,5 m/s, Laufen 5,2 m/s, `?sprintfrei=0`); Kurve r = v²/13 m/s²
  (4,3 m im Sprint), Stemmschritt 16 m/s². Ballführung mit echten Ballkontakten und Ballmagnet, kein Klebeball;
  im Sprint längere Vorlagen. Körper als Zylinder (Ball prallt ab, kann aber nie auf einem Spieler liegen bleiben), Spieler schieben
  sich gegenseitig weg (Zweikampf).

## URL-Schalter
| Schalter | Wirkung |
|---|---|
| `?penalty=0` | Wunsch 09.12.: Unentschieden bleibt Unentschieden wie bis 0.16.x. Standard: Penalty-Schießen (3 Runden, dann paarweise, 8 s je Versuch); `?penaltytest=1` beginnt direkt damit |
| `?vorwaerts=0` | Wunsch 09.12.: Pässe und Kick-Knopf wie bis 0.16.x. Standard: in der gegnerischen Hälfte kein Pass in die eigene Hälfte, der Kick-Knopf spielt dort nur Schuss, Flanke oder Bande nach vorne; `?vorZone=0` Schuss zuerst, `?vorBots=1` auch die Bots nur nach vorne |
| `?hlHalb=2&hlEnde=3` | Wunsch 09.12.: Zahl der Highlights wie bis 0.16.x (Standard 4 und 6); `?hlSpeicher=0`, `?hlszenen=0`, `?torliste=0`, `?hlart=edit` |
| `?bandeDeck=1`, `?zuschauerZahl=20` | Wunsch 09.12.: deckende Bande und 20 Zuschauer wie bis 0.16.x (Standard 0,25 und 72) |
| `?farben=rot,blau`, `?farben=zufall`, `?farbwahl=0` | Wunsch 09.12.: Teamfarben aus dem Link (orange, blau, rot, gelb, violett, pink, weiss, schwarz), Zufall, oder Orange gegen Blau ohne Wahl |
| `?tierform=4` | Wunsch 23.12.: Figuren wie 0.17–0.24 (Standard 5: große Augen, Mund, Wangen, Fell in Nahaufnahmen) |
| `?tierform=3` | Wunsch 09.12.: Figuren mit langem Rumpf wie bis 0.16.x (Standard 4: Rumpf gekürzt, langes Leibchen) |
| `?passhoch=1&passtempo=1` | n14: hohe Pässe wie 0.10.0. Standard: Scheitel × 1,5 (`?passhoch=`), Tempo-Stufe 1,25 (`?passtempo=`: Topspin-Lupfer mit (passtempo − 1) × 100 U/s Vorwärtsdrall, Tempo-Grenzen × passtempo, Annahme bis 13 × passtempo m/s) |
| `?passraum=0` | n14: Pass-Knopf wählt wie 0.10.0. Standard: Steilpass in den freien Raum vor einen Mitspieler Richtung Tor (Stick wählt nur den Mitspieler), in Randlage (≤ 3 m an der Längsbande) bevorzugt über die Bande; Feinregler `?raumRand=`, `?raumFrei=`, `?raumSpaet=` |
| `?schirm=1` | n14: Abschirmen wie 0.10.0. Standard 2,5: Grätsche, die zuerst den Körper des Abschirmenden trifft, lässt ihm meist den Ball (`?schirmKoerper=`), Ball früher/weiter zur abgewandten Seite, Tormann greift länger nicht hinein |
| `?luftwucht=1` | n14: Kopfbälle/Fallrückzieher wie 0.10.0. Standard 1,5: Kopf-/Flugkopfball × 1,5, Fallrück-/Seitfallzieher/Salto-Hacke × 1,375 |
| `?effet=18` | n14: Effet wie 0.10.0 (setzt auch Magnus-Kurve, Außenrist und gerade hohe Pässe zurück). Standard: Magnus bis cL 1,5 (Kurve über 20 m 5,2 → 9,9 m), Außenrist = Innenseite (`?aussen=`), hohe Pässe angeschnitten (`?passEffet=0`) |
| `?tierform=2` | n14: Kuscheltiere wie 0.10.0. Standard 3: Rumpf × 0,77 (Kopf und Schultern tiefer), Spielphysik unverändert |
| `?replayweit=2` | n14: Wiederholungen wie 0.10.0. Standard 3,5: Kontakt-Zoom/Makro × 3,5, alle anderen Replay-Kameras × 1,25 weiter weg |
| `?zufallsteams=0` | n13: feste Besetzung wie 0.9.x (Orange Teddy/Fuchs/Katze, Blau Hase/Panda/Elefant). Standard: bei jedem neuen Match werden die sechs Tiere zufällig auf Orange und Blau verteilt (auch welches du steuerst); `?seed=` macht die Mischung reproduzierbar |
| `?schusskegel=0` | n13: Schuss wie 0.9.x in jede Richtung (kein 120°-Kegel, keine Megaferse, kein Lupfer-Pass, kein Jonglier-Fallrückzieher). `?fallrueck=0` = nur der Jonglier-Fallrückzieher aus (Rücken zum Tor → Megaferse). Feinregler: `?schusskegel=60` (halber Kegel in °), `?jonglApex=2.3`, `?megaferseV=27`, `?jonglUeberrascht=0.12` |
| `?tierform=1` | n13: Kuscheltiere wie 0.9.1 (erste Kindchenschema-Stufe); `?tierform=0` = wie 0.7.0. Standard seit n13: zweite Stufe (Kopf × 1,3, Ärmchen/Beinchen × 0,62, Bäuchlein, große Knopfaugen tiefer im Gesicht, kurze Schnauze, runde Pfoten) |
| `?replayweit=1` | n13: nahe Replay-Kameras (Kontakt-Zoom, Fan-Edit-Makro) wie 0.9.1 – Standard 2 = doppelt so weit, Schütze und Ball ganz im Bild |
| `?fancam=1` | n13: Tor-Wiederholung mit Fan-Cam (Fan-Edit mit Netz-, Pfosten-, Jubel-Kameras). Standard seit n13: „Normal“ = ruhige TV-Wiederholung, Einschlag in Zeitlupe aus der TV-Kamera; im Pause-Menü umschaltbar (Normal / mit Fan-Cam / Aus, wird gemerkt) |
| `?action=1` (`2` = oft) | n13: Action-Momente im laufenden Spiel an (Zoom-Punch, Zeitlupe, Bullet-Time). Standard seit n13: aus; im Pause-Menü umschaltbar (wird gemerkt) |
| `?magnet=2.4` | n13: Ballmagnet wie 0.9.1 (Abschirmen ohne die n13-Stärkung: Ball frei ab 0,9 m vor dem Fuß, Gegnerfuß 0,6 m näher, Tormann greift in den Ball am Fuß). Feinregler `?schirmNah=1.3`, `?schirmVor=0.9`, `?schirmRel=12`, `?schirmT=1.5`, `?schirmHand=0.6` |
| `?g=9.81` | n13: Schwerkraft wie 0.9.1 (Standard 8,8 m/s²: höhere, längere Bögen für Ball und Sprünge). `?botSicher=-0.03` = Bot-Pässe so riskant wie 0.9.1 |
| `?gummi=0` | n13 aus: keine unsichtbaren Gummiwände über dem Netz, Abschlag immer mit voller Kraft (Stand cac623e: hoher Ball seitlich raus = Aus/Torwartball). `?gummiH=12` Höhe der Decke (m), `?gummiEn=0.65` Stoßzahl, `?puntZiel=0` = nur der Abschlag wie bisher |
| `?mitnahme=0` | n12 aus: Annahme wie 0.9.0 (der laufende Empfänger stoppt den Laufpass bzw. lässt ihn vom Körper abprallen, statt ihn nach vorn mitzunehmen). Feinregler: `?mitnahmeVor=` (0,8 m Vorlage), `?mitnahmeZeit=` (0,7 s), `?mitnahmeV=` (ab 1,5 m/s), `?mitnahmeTor=` (1 = ohne Stick halb zum Tor gedreht) |
| `?akro=0` | n11 aus: alles wie 0.8.0 (Abprall, Sprünge, Effet, flache Pässe, Tipp/Doppeltipp). Einzeln: `?abprall=0.621`, `?sprungkraft=0.6`, `?effet=10`, `?hochpass=0`, `?salto=0`, `?autotech=0`, `?gelenke=0`; `?einknopf=1` = Ein-Kick-Knopf-Test (auch im Pause-Menü) |
| `?solo=1` | Training allein (Ball und Käfig wie Nacht 1) |
| `?bots=1` … `3` | Stärke der Bots (Reaktion, Tempo, Streuung, Fangsicherheit, Fehlerquote), Standard 2 |
| `?spieler=4` | 4 gegen 4 (Tormann + drei Feldspieler); `?spieler=3` = Standard. Im Pause-Menü umschaltbar (gespeichert), `?vierWarte=` Warteplatz des vierten Spielers |
| `?seitenwechsel=0` | kein Seitenwechsel zur Halbzeit (wie bis 0.15.1) |
| `?hechtfeld=0` | Hechtsprung kippt wie bis 0.16.2 (Rolle mit falschem Vorzeichen); `?hechtFeld=0.45` Anteil nach vorn ins Feld |
| `?torwartblick=0` | Torwart im Torraum wie bis 0.15.1 (dreht sich in Laufrichtung); `?tbKegel=80`, `?tbSeit=0.85`, `?tbRueck=0.7`, `?tbRand=2.5`, `?tbFuss=2.5` |
| `?dauer=2`, `?golden=1`, `?anstoss=0` | Minuten je Halbzeit (Standard 1 seit 0.43.0, davor 1,5, bis 0.15.1 2, bis n7 4), Golden Goal bei Gleichstand, Schnellstart statt Anstoß nach Tor |
| `?torraum=4`, `?fanghilfe=0` | Radius des Torraums (m), Fanghilfe für den menschlichen Tormann aus (nur mit `?autotorwart=0`) |
| `?autotorwart=0`, `?autowurf=1` | Auto-Torwart aus (grüne Knöpfe wie Nacht 2b); Sekunden ohne Eingabe bis zum automatischen Abwurf (Nacht 2e: 1, vorher 2) |
| `?rueckpass=1` | Rückpass wie bis Nacht 2d erlaubt (Tormann als Pass-Empfänger, fängt den Ball vom Mitspieler) |
| `?halten=1.2`, `?holdMax=3` | Tormann mit Ball (Nacht 2e): Sekunden bis zum Abwurf des Bot-Tormanns (spätestens + 0,8 s Abschlag), `0` = Nacht 2d (wartet bis ~4,4 s, Zeitregel 6 s, Auto-Torwart 2 s); Zeitregel (s) |
| `?tormann=1` … `3` | Stärke der CPU-Tormänner getrennt von den Feldspielern (Zwischenwerte wie `1.5` erlaubt; ohne Regler wie `?bots=`). Standard 2 lässt ≈ 30 % der Schüsse rein (Nacht 2b: 14 %) |
| `?zack=0` | altes Bewegungsmodell aus Nacht 1 (A/B-Vergleich) |
| `?wende=13`, `?stemm=16`, `?bremse=9`, `?kurve=20`, `?antritt=0.672` | Kurven-Querbeschleunigung, Stemmschritt-Bremsung, Abbremsen (m/s²), Winkel bis zur reinen Kurve (°), Antritts-Zeitkonstante (s) |
| `?sprintfrei=0`, `?ein=7`, `?trab=0.83` | n7: alter Sprint (Knopf/Rand/Shift/LB-RB); das eine Lauftempo (m/s, n8: 7,0, n7: 6,0); Anteil, mit dem Bots ohne Eile laufen |
| `?antrittF=1.15`, `?vAntritt=7.5` | n8: Ziel der Antrittskurve = Faktor × Lauftempo bzw. fest in m/s (`?ein=6&vAntritt=7.5` = Laufen genau wie n7) |
| `?wechsel=1` | n8: ⇄-Knopf am Handy wie bis n7 (Standard: nur automatischer Spielerwechsel; Tastatur C/Tab und Gamepad Y gehen immer) |
| `?stickBild=0`, `?reaktion=0`, `?reaktionR=0.25`, `?passLesen=0`, `?passTreue=0`, `?treueVorhalt=1`, `?empfTreue=0`, `?vorhaltMax=2.2` | n8 Etappe 2 Pässe: Stick über Bodenachsen statt bildschirmtreu; Reaktionszeit (s) / Radius (m) für einen eben vom Gegner gespielten Ball; Bots lesen Pässe sofort; Richtungstreue aus (°) bzw. auch für den Vorhalt; Empfänger-Treue aus (s); Vorhalt in den Laufweg (s) |
| `?sprint=8`, `?lauf=5.5` | Sprint-/Lauftempo (m/s); mit Sprint-frei wirkt `sprint` nur noch auf die Antrittskurve |
| `?abschirmen=0`, `?schirmR=1.5`, `?schirmVor=0.3`, `?schirmSeite=0.35`, `?schirmVorlage=0.5`, `?schirmGraetsche=1.2` | n7 Abschirmen aus; Gegner-Abstand zum Ball (m); so viel näher muss der Gegnerfuß sein (m); Ball zur abgewandten Seite (m); kürzere Vorlage (Anteil); Grätsch-Rate der Bots gegen Abschirmer |
| `?fangMax=13`, `?fangKoerperMax=16`, `?abprallMin=0.25`, `?abprallMax=0.4`, `?nachfassen=0.5` | n7 Fanggrenze aller Tormänner (m/s, `0` = alt); Körperbälle bis (m/s); Abpraller-Tempo (Anteil); Sekunden ohne Nachfassen nach dem Abklatschen |
| `?muede=0`, `?muedeFang=60`, `?muedeErh=1`, `?muedeSenk=5`, `?muedeAuf=0.6` | n7 E1 Tormann-Müdigkeit aus; Energie-Schwelle, ab der die Fanggrenze sinkt; Erholung je Sekunde; so viel m/s sinkt sie bei Energie 0; Aufsteh-Tempo bei Energie ≤ 20. Kosten je Parade: `?muedeFangK=8`, `?muedeHecht=18`, `?muedeAbwehr=14` |
| `?winkel=0` … `1` | n7 E1 Tormann-Stellung: Anteil Richtung Winkelhalbierende (Standard 0,5, `0` = alt) |
| `?raus=0`, `?rausD=5`, `?rausMarge=1`, `?rausMax=1`, `?blockSpreiz=1` | n7 E1 Herauslaufen 1 gegen 1 aus; Schusspunkt vor dem Tor (m); so viel früher muss ein Verteidiger dort sein (m); höchstens so weit über die Torraumkante (m); Körperbreite beim Blocken (m) |
| `?stolpern=0.25` | n7 E1 Chance, dass der Tormann bei einem Heber über ihn stolpert (`0` = nie) |
| `?eckschraege=1.5` | n7 E5 Käfig-Ecken: Schenkel der 45°-Schräge (m), `0` = eckig |
| `?wechselGlatt=0.3`, `?stickruhe=0.1`, `?ruheKehr=25` | n7 E4 Kinder-Steuerung: nach dem Spielerwechsel so lange halb Schwung → ganz Stick (s, `0` = aus); Stick-Ruhe (Standard aus): Zeitkonstante (s) gegen Daumen-Zittern, ab so vielen Grad sofort |
| `?perfekt=0`, `?perfektD=7`, `?perfektQ=0.4`, `?perfektWucht=1.1`, `?perfektBot=1` | n7 E3 Traumpass aus; höchstens so weit vor dem Tor (m); Direktabnahme: Qualität +, Wucht ×; Chance, dass Bots ihn direkt nehmen |
| `?gebengehen=0`, `?laufT=2`, `?ggSchwelle=0.5`, `?ggBonus=0.15` | n7 E3 Geben und Gehen aus; Laufzeit (s); Mindest-Wertung des Raums; Rückpass-Bonus der Bots |
| `?nachdrall=0` … `2`, `?nachdrallT=0.25`, `?nachdrallSeite=14`, `?nachdrallHoch=5`, `?nachdrallBot=1` | n7 E2 Nachdrall nach dem Schuss: Stärke (`0` = aus); Fenster (s); Seitendrall bzw. Rück-/Vorwärtsdrall bei vollem Stick (U/s); × Chance der Bots (Stufe 1/2/3: 5/15/30 %) |
| `?hilfe=0` … `1` | Stärke der Ballführungs-Hilfe (lenkt den Spieler zum Ball) |
| `?magnet=0` … `3` | Ballmagnet (Standard 2,4 seit n10 – zieht den Ball enger vor den Fuß, `?magnetEng=0` = nur stärkere Feder; `?magnet=1.8` = 0.7.0 inkl. Abschirmen `?schirmVor=0.3`; 1,8 seit n7, davor 1,2; Nacht 2c 0,5; 0 = Ballführung wie Nacht 2b). Feinregler: `?magnetK=112`, `?magnetC=20`, `?magnetAcc=42`, `?magnetLead=0.7`, `?magnetSprint=0.7` (Nacht 2c 0,45), `?magnetOpp=0.5`, `?magnetShield=0.3`, `?magnetTurn0=60`, `?magnetTurn1=120`, `?magnetTurnMin=0.5` (n6 0,25), `?magnetKehr=0.15` (Kehrtwende lässt los), `?magnetSlide=0` (Magnet während einer gegnerischen Grätsche) |
| `?wucht=1.5` | Endtempo von Vollspann, angeschnittenen Schüssen, Volley und Dropkick (Nacht 2d; `1` = Nacht 2c). `?wuchtDrall=1`: Drall der Banane wächst mit (0 = Drall wie Nacht 2c, die Kurve wird dann kleiner) |
| `?hechten=0`, `?hechtAb=0.7`, `?hechtVorlauf=0.7`, `?hechtKnapp=0.5`, `?groundT=0.5`, `?diveArmT=0.2` | Tormann-Hechtsprung (Nacht 2d): alte Regel; ab so viel Abstand Ball ↔ Körper (m) hechtet er; frühester Absprung vor dem Ball (s); Spektakel-Hechter bei so knapp daneben (m); am Boden (s, Nacht 2c 0,75); bis die Arme gestreckt sind (s) |
| `?schuss=32`, `?pass=12`, `?effet=12` | max. Schusstempo (Grundwert vor der Wucht, wirkt auf alle Schüsse), Passtempo (n10: Standard 13,5 m/s, alle flachen Pässe für Mensch und Bots im selben Verhältnis schärfer, unter 2 m nicht, ab 8 m voll; `?pass=10.5` = 0.7.0), max. Effet (U/s) |
| `?dach=0`, `?feld=20x13`, `?netz=2` | ohne Dachnetz (Ball kann raus → Abwurf), anderes Feld (Standard 24 × 15; die Kamera zieht mit: Figuren auf 24 × 15 ≈ 17 % kleiner im Bild als auf 20 × 13), Ballfangnetz ohne Dach (m) |
| `?bande=0.7`, `?abprall=0.62`, `?rollen=0.65` | Stoßzahl Bande, Stoßzahl Rasen, Rollwiderstand Rasen |
| `?dachhoehe=6`, `?torbreite=3`, `?torhoehe=2` | Käfig-Maße |
| `?<Parametername>=Wert` | jeder Wert aus `src/sim/params.js`, z. B. `?keeperDist=0.8`, `?holdMax=8` |
| `?deko=0` | Aussehen wie Nacht 2e ohne Verschönerung (A/B-Vergleich; Details in `DEKO_BERICHT.md`) |
| `?optik=2`, `?optik=1`, `?optik=-nah,-banden` | Optik 3 aus: Optik 2 (Stand vor 0.15.0 auf dem Probelink) / Aussehen wie 0.14.1 / Optik 2 ohne einzelne Teile: `schatten` (Figuren werfen schon auf der Handy-Stufe echte Schatten), `sonne` (Sonne schräg von hinten), `insel` und `flut` (Abend: Käfig als Lichtinsel, echte Figurenschatten), `farbe` (Rasen heller, Weg dunkler, Farbkorrektur), `banden` (Bandenwerbung), `nah` (Quer-Kamera tiefer und näher). Details in `src/render/optik.js` |
| `?o3=-fell,-kulisse,-platz`, `?o3kam=tv` / `alt`, `?o3huelle=1` | Optik 3 (Standard seit 0.15.0, `src/render3/`): einzelne Teile aus (`platz` = Licht, Rasen, Wiese, Farbkorrektur; `kulisse` = Himmel, Bäume, Hecke, Blumen, Laternen; `fell` = Stoff-Licht der Kuscheltiere: matt, Farben ohne Blaustich, Flor) / Quer-Kamera flach wie im Fernsehen bzw. beide Kameras wie Optik 2 / Flausch-Hülle um die Figuren als Versuch (ein Draw-Call je Tier) |
| `?licht=tag` / `abend` / `auto` | Licht der Verschönerung: Tag, Abend mit Flutlicht, automatisch nach Uhrzeit (Standard; im Pause-Menü umschaltbar und gespeichert) |
| `?q=0/1/2` | Grafikstufe fest (Autopilot aus): 0 niedrig, 1 mittel (Handy), 2 hoch (Echtzeit-Schatten auch der Menschen). Ohne `?q=` regelt der **Qualitäts-Autopilot** (n4) auf- und abwärts: Renderskala → Deko-Effekte → Menschen-Schatten → Stufe; Startwert per Kurzmessung im Ladebildschirm, je Gerät gemerkt |
| `?autopilot=0`, `?startprobe=0` | alte Automatik (nur abwärts) statt Autopilot; ohne Kurzmessung beim Laden |
| `?kino=0`, `?look=0/1/2`, `?kl=-bloom,+ssao`, `?skala=0.85` | n4 Kino-Look aus (direktes Zeichnen wie n3) / Kino-Stufe erzwingen / einzelne Stufen des Endbilds (`scale aa sharpen ssao bloom grade vignette dither contact dof`) / feste Renderskala |
| `?schattenkam=0`, `?schatten2=1024` | Schattenkarte über den ganzen Käfig wie bisher (sonst folgt sie dem Bildausschnitt) / Stufe 2 mit 1024er- statt 2048er-Karte |
| `?cull=0`, `?ik=0`, `?ktx=0` | Figuren immer zeichnen und jedes Bild animieren / ohne Fuß-IK / ohne KTX2-Texturen (erst wirksam, wenn erzeugt) |
| `?figuren=menschen` | n9: Rocketbox-Menschen statt Kuscheltiere (Aussehen bis 0.6.x; Standard `kuscheltiere`) |
| `?tierform=0` | n10: Kuscheltiere mit den Proportionen von 0.7.0 (Standard: größerer Kopf, kürzere Arme/Beine) |
| `?figur=kapsel` | Kapsel-Figuren statt Kuscheltieren/Menschen (Rückfall) |
| `?seed=4711`, `?debug`, `?play` | fester Zufall, Anzeige Bildrate/Draw-Calls, Startbildschirm überspringen |
| `?doppel=0.11`, `?tipp=0.2` | Gesten: Fenster für den 2. Druck nach dem Loslassen (s; Kinder mit langsamem Doppeltipp: `0.15`), längster Tipp (s) |
| `?laden=1` | Profi: Aufladen per Haltedauer, tipp + halten = Variante (Gesten aus Nacht 2b) |
| `?graetsche=0`, `?tackleReach=2.5`, `?slideT=0.5`, `?slideGroundT=0.6`, `?tackleShotD=11` | Grätsche aus; Reichweite (m), Rutschen/am Boden (s), bis zu dieser Torentfernung schießt der Schuss-Knopf aus der Grätsche |
| `?timinghilfe=0`, `?kickLunge=0.2`, `?tippPuffer=1.5` | strenges Luftball-Timing; Extra-Reichweite (m) für einen getippten Kick; so lange (s) bleibt ein Tipp vorgemerkt |
| `?treffpunkt=1` | Profi-Steuerung mit Treffpunkt statt Gesten (altes Modell) |
| `?passfix=0`, `?passArr=5.5`, `?passNoise=0.8` | Passsystem wie Nacht 2d (A/B); Ankunftstempo eines Tipp-Passes (m/s, + 0,15 je Meter); Grund-Streuung (°) |
| `?kegel=35`, `?innen=60`, `?hacke=120` | Pass: Zielkegel um den Stick (°), bis zu welchem Winkel Innenseite, ab welchem Hacke |
| `?chipmin=25`, `?chipmax=45` | Chip-Abflugwinkel weit/kurz (°) – `chipmin` gilt mit `?flanke=0`, `chipmax` = kurzer Chip |
| `?flanke=0` … `1` | Pass hoch: 1 = feste Flanke (Nacht 2c: bei 8 m 24°, ab 15 m 14°, 2,5 U/s Rückdrall, ≈ 30 % kürzere Flugzeit; bis 5 m steiler Chip), 0 = hoher Chip 25–45° wie Nacht 2b. Feinregler `?flankeElev=24`, `?flankeD=8`, `?flankeMin=14`, `?flankeBack=2.5` |
| `?banane=0` … `1` | Angeschnittener Schuss: 1 = feste Banane (Nacht 2c: Grundtempo wie Vollspann, ≥ 95 % im Spiel, Drall wächst mit dem Tempo bis 12 U/s), 0 = 85 % Tempo wie Nacht 2b |
| `?schusshilfe=1` | Schuss-Hilfe: > 1 = gute Lage zählt mehr (z. B. 1.5 leichter), < 1 = strenger |
| `?luft=0` | keine automatischen Luftball-Techniken (Volley, Kopfball …) |
| `?action=0` / `1` / `2` | n6 **Action-Momente** live (Zoom-Punch, Speed-Ramp, Bullet-Time): aus / selten (Standard) / oft – im Pause-Menü „🎬 Action-Momente“; `?zeitlupe=0` = aus |
| `?replay=0`, `?replayDelay=1` | keine Tor-Wiederholung (sonst im Pause-Menü umschaltbar); Sekunden Live-Jubel davor (Fan-Edit: mindestens 2 s) |
| `?highlights=0` | keine Highlights (sonst zur Halbzeit die 2 schönsten Tore der 1. Halbzeit, nach dem Abpfiff die 3 schönsten des Spiels, das beste zuletzt als „🏆 Tor des Spiels“; Tippen/Schuss/Pass überspringt); nur der Knopf „Tor des Spiels“ wie n6 |
| `?edit=0` / `?edit=1` | n6 Tor-Wiederholung **Klassisch** (ruhige TV-Wiederholung wie n5) / **Fan-Edit** (TikTok-Stil, Standard); im Pause-Menü „Tor-Wiederholung: Fan-Edit / Klassisch / Aus“ |
| `?clip=hoch` / `quer` | n6 Fan-Edit auf Querformat-Bildschirmen als 9:16-Ausschnitt („Clip im Hochformat“) / Vollbild |
| `?blitze=sanft` / `voll` | n6 „Blitze reduzieren“: Flashes → sanftes Aufhellen, kein RGB-Zucken, weniger Wackler (Standard nach Systemeinstellung „Bewegung reduzieren“) |
| `?challenge=torwand` | direkt in eine Übung (torwand, volley, bande, dribbel, elfmeter, doppelpass, tw_serie, tw_reaktion, tw_1gegen1) |
| `?nohelp` | Hilfekarte beim ersten Start überspringen |
| `?kickimmer=0` | n15 E1: Kick-Druck wie 6416fb8 (verfällt nach 1,5 s, Pass-Knopf/Menü-Schalter wieder da); Standard: ein Kick-Knopf, jeder Druck führt zu Kick, Kopfball, Grätsche oder Hinlaufen + Kontakt |
| `?graetschklug=0` | n15 Nachtrag 5 (Peter 16.11.: „keine ständigen Auto-Grätschen“): gesteuerter Spieler grätscht wieder bei jedem näheren Gegner/freiem Ball; Standard: nur wenn ein Gegner den Ball führt, ≤ 1,8 m, nicht von hinten, ≤ 0,4 s nach dem Druck |
| `?eigenhaelfte=0` | n15 E2: Torschuss auch aus der eigenen Hälfte; Standard: Pass, sonst hoher Befreiungsschlag ins mittlere Drittel oder in eine gegnerische Ecke |
| `?ballfuehrung=0` | n15 E10: Ballführung/Annahme wie vor Nachtrag 2 (Reichweite, Magnet bei Wende, Luftannahme) |
| `?anspiel=0` | n15 E9: keine Anspielstation beim Tormann-Ball |
| `?skills=0`, `?skillQuote=0.5` | n15 E4: keine Skill-Moves; Erfolgsquote des Menschen (Bots je Stufe 40/50/60 %) |
| `?akro2=0` | n15 E5: ohne die 22 Akrobatik-/Tricking-/Kampfsport-Kontakte |
| `?drehfix=0` | Fersen-Drehkicks wie bis 0.17.7 (andersherum, Absprung-Ruck) |
| `?animvor=0` | Schuss-Animationen wie bis 0.17.7; Standard 0,15 s Vorlauf |
| `?easy=1` | n15 E6: Einfach-Modus (auch im Pause-Menü „Einfach“): spielt am Ball selbst ab bzw. schießt, Empfänger schließt direkt ab |
| `?effet2=0`, `?flankehoch=1` | n15 E7: Effet wie n14 (Kurve 9,9 statt 12,7 m auf 20 m); Flanken nicht höher |
| `?megafersecut=1`, `?schusscam=0` | n15 E3: Megaferse wieder mit Comic-Einblendung; Tormann-Zeitlupe ohne Rückblick auf den Schuss |

## Technik
- three.js r186 als ES-Module mit Import-Map (`lib/three/`), **kein Build-Schritt**; GitHub Pages; PWA mit
  Service-Worker (Cache-Busting über Inhalts-Hash: `python3 tools/update_sw.py`).
- `src/sim/` – Physik ohne DOM (läuft auch in Node): `params.js` (alle Werte mit Quelle), `aero.js`, `ball.js`,
  `world.js` (Käfig), `player.js`, `step.js` (Spielwelt 120 Hz), `lab.js` (FIFA-Prüfverfahren als Simulation).
- `src/sim/rules.js` (letzte Hand, Torraum, Hände, 3 s, Schnellstart, Uhr), `src/sim/bots.js` (Utility-KI, Bandenpass
  mit gemessener Abprall-Kennzahl der Ballphysik), Schuss-/Pass-API `Player.kickAt({kind, target, technique})`.
- **Ballgefühl (Nacht 2b):** `src/input/gesture.js` (Gesten-Parser, reine Funktion je Spieltakt; Knopf-Flanken tragen
  den Zeitstempel des Touch-Ereignisses, damit ein kurzer Tipp auch bei langsamen Bildern kurz bleibt),
  `src/sim/kickplan.js` (Roll-/Chip-Tabellen, Flugbahn-Löser mit echter Ballphysik), `pass.js` (Laufweg-Vorhalt,
  Bande), `shot.js` (Qualität q, Eckenwahl), `technique.js` (Technik-Tabellen, Luftball-Bewertung), `air.js`
  (Luftball-Planer und -Ausführung – Bots nutzen dieselbe API), `challenges.js` (9 Übungen, Ballmaschine, Sterne).
  `src/render/training.js` (Ballmaschine, Torwand, Hütchen, Dummies, Zielmarken).
- `src/sim/replay.js` (Nacht 2d): Ringpuffer des Darstellungs-Zustands (n6: 10 s), Ablauf und Kameras der Tor-Wiederholung
  (ohne DOM, in Node getestet); `src/render/replayfx.js`: Leuchtspur/Kometenschweif, Druckwelle, Leuchten um Ball und Schuhe.
- **n6 Fan-Edit** `src/sim/fanedit.js`: stummer Takt 128 BPM als Schnittraster, Einstellungen, Tempo-Kurven (Speed-Ramps),
  Effekt-Fahrplan, Kameras (ohne DOM, `tests/node/fanedit.test.mjs`); Effekte im Endbild (`kern/kinolook.js`, Zweig `EDIT`:
  RGB-Versatz, Zoom-Unschärfe, Filmkorn, Entsättigung), Texte/Emojis/Speed-Lines als CSS (`ui/hud.js`).
- **n6 Action-Momente** `src/sim/action.js`: Spektakel-Wertung, Abkühlzeit, Sicherheitsregel, Verlauf von Speed-Ramp und
  Bullet-Time (`tests/node/action.test.mjs`); Zoom-Punch in `render/camera.js` (`fokus`), Rückblick aus dem Ringpuffer.
- Verschönerung (Deko): `src/render/deko.js` bündelt `stimmung.js` (Himmel, Rasen-Shader, Außenboden, Abnutzung),
  `umgebung.js` (Anlage, gemalte Bäume als Billboards, Boden-Detailtextur), `zuschauer.js` (Atlas aus den Rocketbox-
  Menschen, Bildtafeln mit Jubel im Shader), `effekte.js` (Konfetti/Rasenfetzen im Shader, Ballspur, Rutschspuren,
  Blitzlichter) und `abend.js` (Nacht-Umgebungslicht, Lichtfeld, Flutlicht, Spieler-Schatten in einem Draw-Call).
- **Technik n4 (Fernsehbild bei 60 fps, Details `TECHNIK_BERICHT.md`):** `src/render/kern/` (Kopien aus dem Grafik-Kern der
  Stuntbahn: `kinolook.js` Endbild, `autopilot.js` + `startprobe.js` Qualitäts-Autopilot), `kino.js`/`kino_logik.js`
  (Bandenkick-Stufen, TV-Farbkorrektur, Kontaktschatten unter Ball und Figuren in einem Draw-Call, Tiefenschärfe nur im
  Replay), `grafik.js` (Autopilot-Anschluss), `schatten.js` (Schattenkamera folgt dem Bildausschnitt), `ik.js`
  (Zwei-Knochen-Fuß-IK: Boden + Ballkontakt). Mess-Gate: `tests/perf_gate.py --szenen tests/perf_szenen.json`.
- `src/render/` – Szene, Käfig, Ball/Granulat, `avatars.js` (Kuscheltiere/Rocketbox-Menschen, Plüsch-Material, Lauf-Blend, Leibchen, Posen), Kamera
  je Format. `src/audio/sound.js` – Musik und Geräusche (seit 0.24.0), Verzeichnis `tonliste.js`, Dateien `assets/ton/`.
  `src/input/` – Touch, Tastatur/Maus, Gamepad.
- **Menschen-Pipeline:** `tools/fetch_rocketbox.py` (nur benötigte Dateien, Rohdaten in `assets_src/`, gitignored) →
  `tools/rb_to_glb.py` (Blender 5.2 headless: Avatar-Export und Retargeting der Clips per Weltrotation auf das
  Referenz-Skelett, Wurzelbewegung raus, Laufzyklen mit gemessenem Tempo) → `tools/pack_avatars.mjs` (gltf-transform:
  WebP 1024²/512², Rotationen Int16, meshopt). Prüfstand: `tools/avatar_view.html` (`tests/avatar_view.py`).
- Debug-API für Tests: `window.__game` (`state()`, `info()`, `perf()`, `input()`, `kick()`, `sim()`, `human()`,
  `bots()`, `newGame()` …).
- Erstladung 6,9 MB, gzip 4,8 MB (Budget 15 MB): 6 Menschen 1,7 MB, Bewegungen 0,9 MB; die Verschönerung bringt keine neuen
  Dateien mit (+39 KB Code gzip), Bäume, Zuschauer-Atlas und Boden-Details entstehen beim Start.

## Entwicklung und Tests
```bash
npm test                        # alle Node-Tests: FIFA-Rasen, Aerodynamik, Käfig, Spieler (Messtabellen)
node tests/node/fifa.test.mjs   # Fall, Kanone, Rampe (M01/M02/M03/M17) wie im Labor
node tests/node/aero.test.mjs   # Drag-Crisis, Magnus-Kurve, Flatterball-Streuung, Determinismus
node tests/node/cage.test.mjs   # Bande, Netz, Dach, Tore, 1500 Zufallsschüsse: Ball bleibt im Käfig
node tests/node/player.test.mjs # Laufwerte, Zack-Zieltabelle (Peters Probe), Kurve, Ballführung, Hilfe ≤ 0,3 s, Pass, Schuss
node tests/node/agility.mjs     # Richtungswechsel-Tabelle wie Peters Probe (z. B. node tests/node/agility.mjs zack=0)
node tests/node/rules.test.mjs  # letzte Hand, Hysterese, Torraum, Hände, 3 s, Hechten, Schnellstart, Spielzeit, Golden Goal
node tests/node/selfplay.test.mjs  # 200 Bot-Spiele à 2 × 4 min: keine Hänger, Tore, beide treffen, Stärken (am Mac ≈ 90 min; SELFPLAY_SPEICHER=Datei: nach Abbruch weiter)
node tools/calibrate.mjs        # Rasenwerte neu auf die FIFA-Ziele stellen
python3 tests/spass/spieler.py g1|g2|g3|g3t|g3s   # Spielspaß-Prüfung: Skript-Spieler mit echten Fingertipps, Spur + Bilder (tests/spass/shots/)
python3 tests/spass/werkzeug/banner_check.py   # Spielspaß-Reparaturen: Neues-Spiel-Knopf, Ergebnis, Zeitzeile, Banner-Umbruch, Trainings-Karte (neu/alt)
python3 tests/smoke.py          # Browser (Pixel 7 hoch/quer, Desktop): 0 Fehler; Training: Führen/Schuss/Bande/Dach;
                                #   3 gegen 3: Bots spielen, Tor → Anstoß, Tormann-Knöpfe, Abwurf, Wechsel, Ton aus (0 AudioContext)
python3 tests/pass_touch.py      # Nacht 2e: Pass mit echten Touch-Ereignissen (hoch/quer, Daumen bleibt drauf), Ziel-Ring, 3 min Spiel, 0 Fehler
python3 tests/test_touch.py     # echte Touch-Ereignisse: Stick, Pass, Tipp/Doppeltipp auf beiden Knöpfen, Ring
node tests/node/gesture.test.mjs    # Lade-Gesten (?laden=1: halten, tipp + halten, Grenzen, zwei Knöpfe)
node tests/node/tap.test.mjs        # Tipp-Gesten (Standard): Parser, 1000 Zufalls-Gesten, Tipp → Ballkontakt, Tipp/Doppeltipp im Spiel
node tests/node/technique.test.mjs  # Technik-Tabellen Pass/Schuss/Luftball
node tests/node/pass.test.mjs       # 500 Pass-Situationen: Ball erreicht den Laufweg (flach/hoch, p50/p95)
node tests/node/curve.test.mjs      # Banane/Flanke vorher/nachher: Tempo, Flugzeit, Scheitel, Kurve (Tabelle), kurzer Chip steil
node tests/node/shot.test.mjs       # Schussqualität q monoton, Trefferquote gute Lage, schlechte Lage langsamer/zentraler
node tests/node/air.test.mjs        # Ballmaschinen-Serie: jede Luftball-Technik gewählt und trifft, Timing zählt
node tests/node/challenge.test.mjs  # alle 9 Übungen headless mit Skript-Spieler: Sterne, untätig endet
node tests/node/abschirmen.test.mjs # n7: Abschirmen (Körper dazwischen, klar früher, Grätsche erobert), Mensch gegen Verteidiger
node tests/node/fanggrenze.test.mjs # n7: Fanggrenze aller Tormänner, Abpraller (Tempo, Richtung, Fausten), Bot-Spiele je Schusstempo
node tests/node/n7_probe.mjs 20 "" st2  # n7-Messwerkzeug: alle Etappe-0-Größen im Bot-Selbstspiel (parallel), Mix alle | st2 | 13
node tests/node/hold_probe.mjs      # n7: Skript-Mensch dribbelt gegen Stufe-2-Verteidiger (Haltedauer, Verluste)
node tests/node/keeper_catch_probe.mjs "" 12  # n7: Fangquote erster Torwartkontakt je Schusstempo (alle / direkte Schüsse)
node tests/node/tormannlinie.test.mjs # Tormann bleibt zwischen Ball und Tor, Gegenprobe mit ?torwartLinie=0
node tests/node/tormann_e1.test.mjs # n7 E1: Müdigkeit, Kondition je Stufe, Winkelhalbierende, 1 gegen 1, Blocken, Heber-Stolpern, Bot-Spiel
SPITZ=1 node tests/node/keeper_series.mjs 300  # n7 E1: Schussserie aus spitzem Winkel (Winkelhalbierende)
node tests/node/eckschraege.test.mjs  # n7 E5: Eck-Schrägen (Geometrie, Abprall, harte Schüsse, Spieler, Bot-Spiel)
python3 tests/n7_e5_bilder.py quer   # n7 E5: Fotos eckig / 1 m / 1,5 m
node tests/node/wechsel.test.mjs   # n8: Spielerwechsel automatisch (ballnächster, Pass-Empfänger), ganze Spiele ohne Wechsel-Eingabe
node tests/node/n8_paesse.test.mjs  # n8 E2: Stick bildschirmtreu, Reaktionszeit, Empfänger-/Richtungstreue, ganze Spiele hoch/quer
node tests/node/passspiel_probe.mjs 8 "" quer  # n8 E2: Pässe in ganzen Spielen wie am Handy (im Bild gezielt)
BILD=1 node tests/node/pass_probe.mjs 400   # n8 E2: Pass-Probe im Bild zielen (hoch/quer), auch zur Seite/nach hinten
node tests/node/stickbild.mjs       # n8 E2: Stick im Bild ↔ auf dem Feld (alte Bodenachsen gegen bildschirmtreu)
python3 tests/n8_hud.py              # n8: Knöpfe 128/104 px hoch/quer/schmal, Rechtecke, Abstände, Stick frei, Fotos tests/shots/n8/
node tests/node/kinderstick.test.mjs  # n7 E4: Wechsel-Glättung, Stick-Ruhe (Regler), Zielen mit rohem Stick, Kinderhand
node tests/node/traumpass.test.mjs  # n7 E3: Traumpass (Wertung, Direktabnahme), Geben und Gehen, Bot-Spiel
python3 tests/n7_e3_bilder.py quer   # n7 E3: Fotos goldener Ring, goldene Spur, Direktschuss
node tests/node/nachdrall.test.mjs  # n7 E2: Nachdrall (Abklingen, Kurve/Steigen/Senken nach 15 m, Bot-Spiel mit/ohne)
python3 tests/n7_e2_bilder.py quer   # n7 E2: Stroboskop-Bild desselben Schusses ohne/mit Nachdrall
python3 tests/n7_e1_bilder.py quer   # n7 E1: Fotos Handschuhe frisch/müde, Blocken, Stolpern
node tests/node/run_par.mjs 5      # alle Node-Tests parallel (≈ 6 statt 11 min)
python3 tests/n7_hud.py; python3 tests/n7_parade.py quer flach  # n7: Fotos Knöpfe ohne Sprint, Bildfolge Abklatschen/Fausten
node tests/node/magnet.test.mjs     # Ballmagnet vorher/nachher: Kinder-Stick (Ball weg je Minute), Parcours, Selbstspiel-Ballverluste, Regeln
node tests/node/dribble_probe.mjs 20 "magnet=0"  # Messwerkzeug: Parcours (Skript/Kinderhand), Ballverluste beim Führen im Selbstspiel
node tests/node/tackle.test.mjs     # Grätsche: Auslöser, Ball zuerst (Pass/Schuss/klären), Gegner zuerst (Ball frei, stolpert), Bots, keine Hänger
node tests/node/passsystem.test.mjs # Passsystem (Nacht 2e): Pass-Probe 2000 Pässe vorher/nachher (stehend/laufend/Sprint), Empfänger = gemeint, Bot-Pässe
node tests/node/pass_probe.mjs 200 "passfix=0"  # Messwerkzeug: Pässe mit Gesten wie am Handy, Tabelle je Variante
node tests/node/botpass_probe.mjs 6 # Messwerkzeug: Bot-Pässe im Bot-Spiel (kommt an, abgefangen, Passgeber selbst)
node tests/node/rueckpass.test.mjs  # kein Rückpass: Pass-Auswahl (Stick aufs eigene Tor), keine Hände nach Mitspieler-Pass, Hinweis, 6 Bot-Spiele
node tests/node/halten.test.mjs     # Tormann mit Ball (Nacht 2e): Haltezeit Median/max, keine Zwangsabwürfe, abgefangene Abwürfe vorher/nachher
node tests/node/keeper_hold_probe.mjs 8 "halten=0"  # Messwerkzeug: Haltezeit, Abwürfe, abgefangen, Rückpässe
node tests/node/keeper.test.mjs     # Auto-Torwart (hält ohne Knopf, Stick gewinnt, Abwurf nach 1 s), CPU-Tormann je Stufe (24 Spiele), Roller
node tests/node/keeper_probe.mjs 30 # Tore je Schuss gegen Stufe 1/2/3 (KEEPER_ONLY=1: nur der Tormann wechselt, DETAIL=1: nach Abstand)
node tests/node/keeper_series.mjs   # Tormann isoliert: feste Eckschuss-Serie je Stufe (mit Hechtsprüngen; SPEED=21-33 = harte Schüsse)
node tests/node/wucht.test.mjs      # Wucht vorher/nachher (Tempo, Flugzeit, Kurve, leeres Tor), Ziel-Löser, Abwehr > Fang-Grenze, Selbstspiel: Tunneln, Hechtsprünge
node tests/node/wucht_probe.mjs selfplay "wucht=1" 8   # Messwerkzeug: Schüsse, Tore, Hechtsprünge, schnellster Schuss, Ball draußen
node tests/node/ton.test.mjs        # Ton: Dateien, Schleifenlängen, Lizenzen, alle Spielereignisse ohne Fehler, Stimmen-Grenze
node tests/node/torgross.test.mjs   # Torexplosion: wächst mit der Spielzeit, am größten bei Führungswechsel und Goldenem Ball
node tests/node/replay.test.mjs     # Tor-Wiederholung: Ringpuffer, Kontakt-Takt, Ablauf ≤ 7 s, Überspringen, Spielzustand unverändert
node tests/node/fanedit.test.mjs    # n6 Fan-Edit: Schnitte auf dem Taktraster, Ball am Kontakt im Bild, ≤ 3 Flashes < 120 ms, Blitze reduzieren
node tests/node/action.test.mjs     # n6 Action-Momente: Verlauf, Häufigkeit je Bot-Spiel, Abkühlzeit, Sicherheitsregel, Simulation unverändert
python3 tests/fanedit_bilder.py hoch 1,2,4,8,11,30,57   # n6 Bildfolgen je Tor (Collagen), Schnitt-Messung im Browser (auch quer, clip, --sanft)
python3 tests/fanedit_perf.py hoch --q 1                # n6 Bildrate im Clip am Handy-Profil (CPU ×4), Fan-Edit gegen Klassisch
python3 tests/action_bilder.py hoch 3                   # n6 Action-Momente: Bildfolgen, Bullet-Time, Eingabe während der Zeitlupe
python3 tests/action_perf.py hoch                       # n6 Bildrate in Action-Momenten am Handy-Profil
python3 tests/tordesspiels.py                           # n6 „Tor des Spiels“ nach dem Abpfiff
python3 tests/shots5.py final       # Fotos Nacht 2d: sechs Luftball-Techniken im Kontakt (Spiel- und Seitenkamera), Hechtsprung, Wiederholung (FORMS=hoch)
python3 tests/shots4.py final   # Fotos Nacht 2c: Auto-Torwart hechtet, Grätsche, Flanke, großes Feld (hoch/quer)
python3 tests/shots3.py final   # Fotos Nacht 2b: Aufladering, Training, Torwand, Fallrückzieher, Kopfball, Ergebnis
python3 tests/perf_vergleich.py [pfad]  # Leistung je Spieltakt/Bild, z. B. gegen einen Worktree eines älteren Stands
python3 tests/perf.py           # CPU- und GPU-Zeit je Bild, Draw-Calls, Dreiecke je Format und Stufe
python3 tests/test_autoq.py     # Qualitäts-Automatik (ohne ?q=) greift, mit ?q= bleibt alles fest
python3 tests/test_live.py      # GitHub Pages: HTTP 200, Version = lokal, 0 Fehler, PWA installierbar, offline
python3 tests/deko_shots.py nachher ""      # Verschönerung: Fotos aller Ansichten (Zusatz "&deko=0" = alt, "&licht=abend")
python3 tests/deko_perf.py . "" spiel_hoch  # Leistung (CPU 4× gedrosselt, 60-fps-Takt); alt/neu: REPOS="alt=<worktree>,neu=."
python3 tests/deko_atlas.py && python3 tests/deko_collage.py   # Prüfbilder der Atlanten, Vergleichscollagen
python3 tests/shots.py final    # Fotos Training (Nacht 1) nach tests/shots/final/
python3 tests/shots2.py final   # Fotos 3 gegen 3: Anstoß, Zweikampf, Tormann mit Ball, Hechtsprung, Tor-Jubel, Pause
python3 tests/avatar_view.py    # Avatar-Prüfstand: Clips nebeneinander, Füße/Blickrichtung gemessen
node tools/build_kuscheltiere.mjs [Name …]   # n9: Kuscheltiere bauen (Formen/Farben: tools/kuscheltiere_formen.mjs)
python3 tests/kuscheltier_view.py [pose[:yaw[:zusatz]] …]   # n9: Prüfstand aller sechs Tiere in einer Pose
python3 tests/kuscheltiere_bilder.py [hoch quer] [--bewegung]  # n9: Vergleichsfotos Menschen/Kuscheltiere, Bewegungs-Kontaktabzug
python3 tools/fetch_rocketbox.py && Blender -b --python tools/rb_to_glb.py -- avatar <Name …> && … -- anims m Sports_Male_02 && … -- anims f Sports_Female_02 && node tools/pack_avatars.mjs
python3 tools/fetch_assets.py && python3 tools/make_assets.py   # Assets neu bauen
```
Browser-Tests laufen headless über die GPU (ANGLE/Metal), nie zwei Browser gleichzeitig.

## Änderungen
- **Schönere Plätze und Zuschauer (Version 0.57.0)** – Peter 2.1.: „Jetzt mach die Umgebung und die Zuschauer eines opus 5.6 Designs würdig“. Neue Berge mit Graten und Farbschichten in Tal, Mars, Eis und Vulkan (`src/render/stadien_berge.js`), Lava fließt im Hang. Himmel mit Wolken, Sonne, Polarlicht (Eis) und Rauch (Vulkan), am Horizont Dunst in der Farbe des Nebels. Zuschauer außerhalb des Parks mit Schatten am Boden, im Licht des Platzes und mit hellem Saum. Aufwand: ein Zeichenaufruf mehr je Platz, höchstens rund 5 % mehr Dreiecke im Bild. Tests: `stadien`, `zuschauer`, Bilder: `stadien_bilder.py`.
- **Sonntagsschuss unauffälliger (Version 0.56.2)** – Peter 2.1.: „Bitte die npc sonntagsschüsse nicht an der Mittellinie ohne Torparadeversuch abfeuern das ist zu auffällig. Vielleicht eher im letzten spielfelddrittel mit tw hechten“. Nur noch aus dem letzten Drittel (höchstens 8 m vor der Torlinie, vorher bis 15 m), und nur, wenn der Tormann auf den Beinen zwischen Ball und Tor steht. Er hechtet jedes Mal zur richtigen Ecke und kommt knapp zu kurz. In gestellten Lagen hechtete er vorher in 0 von 33 Fällen. `?sonntagTw=0` zeigt den alten Stand. Test: `sonntagtw`, Messung ganzer Spiele: `sonntag_probe.mjs`.
- **Pässe passen wieder zum Platz (Version 0.56.1)** – Peter 2.1.: „Pässe … gehen jetzt weit über den Ziel Spieler hinaus und stehen ewig in der Luft, auch auf Ballplätzen ohne verminderte Schwerkraft“. Die Flugbahnen wurden einmal je Sitzung mit der Schwerkraft des ersten Platzes gerechnet und galten dann überall. Jetzt je Platz-Physik, gerechnet beim Spielstart. Park nach Riff: Pässe im Mittel 5,2 → 0,5 m zu weit, Ankunft 35 → 59 %. Test: `passplatz`.
- **Leibchen repariert, mehr Looks (Version 0.56.0)** – Peter 2.1.: „Bitte Leibchen reparieren und die Accessoires, frisuren und fellfarben abwechslungsreicher machen“. Haut tief unter dem Stoff wird nicht mehr gezeichnet, am Rand ist das Fell kurz: von außen sichtbares Fell im Leibchen im Mittel 2,65 → 0,45 % der Leibchenfläche, schlimmster Fall 5,7 → 1,2 %. Neu: 7 Frisuren, 9 Hüte, 5 Mal Halsschmuck, 3 Gesichter, 5 Fellmuster, 5 bis 6 Fellfarben mehr je Tier. Alte Spielstände laden, die Tiere sehen aber anders aus als vorher. Test: tests/node/leibchen_sicht.mjs, `torso`, `russ`.
- **Gleiche Tiere spielen zusammen (Version 0.55.0)** – Peter 2.1.: „Meinetwegen können auch 4 Pinguine am Platz stehen“. Bisher durfte jede Tierart nur einmal in die Mannschaft, und beim Einwechseln flog deshalb still ein anderes Tier hinaus. Jetzt geht nur, wer auf dem angetippten Platz stand. „Beste Aufstellung“ und Vereinsstärke rechnen ohne die Sperre, verkaufen geht bis auf vier Tiere. Weitere Figuren derselben Art werden erst bei Bedarf gebaut. Test: tests/gleiche_tiere_bilder.py.
- **Lockere Haltung im Hechtsprung (Version 0.54.2)** – Peter 2.1.: Der Tormann lag am Boden steif wie ein Brett, die Hände an der Hüfte. Jetzt streckt er die Arme über den Kopf (ist der Ball nah, zu ihm) und winkelt das obere Knie an. Die Plüsch-Ärmchen werden dafür im Sprung bis 1,65-mal so lang. Nur Bild, das Spiel selbst ist unverändert. `?hechtLocker=0` zeigt den alten Stand.
- **Landung nach dem Hechtsprung (Version 0.54.1)** – Peter 2.1.: Der Tormann soll sauber am Rasen liegen. Er schwebte 10–20 cm darüber und steckte beim Aufstehen bis 21 cm darin. Jetzt sinkt er im Flug auf den Rasen, liegt flach auf und steht weich auf. Nur Bild, das Spiel selbst ist unverändert. `?hechtLiegt=0` zeigt den alten Stand.
- **Tormann im 1 gegen 1 (Version 0.54.0)** – Peter 1.1.: „Tw wirft sich 1:1 zu früh hin und stürmt oft aus seinem Torraum und bleibt dann meist nutzlos vor dem Stürmer stehen“. Er hechtet erst, wenn der Ball den Fuß des Stürmers verlassen hat, bleibt gegen ihn im Torraum und greift zu, sobald der Ball nah ist. Die Steuerung wechselt im Feldspiel nicht mehr automatisch auf den Tormann (mit Ball in der Hand weiter schon). `?tw11=0` zeigt das alte Verhalten. Dazu: „der tw soll bei einer parade nicht dem schuss entgegenspringen … fast immer seitlich zu dem Punkt wo der Ball ins Tor treffen wird“: Hechtsprung entlang der Torlinie, der Körper liegt quer (`?hechtVor=0.25&hechtFeld=0.45` = alt). Test: `tormann11`, Messung: `tormann11_probe.mjs`, `tormannwo_probe.mjs`.
- **Neue Siegestänze und Publikum (Version 0.53.0)** – Peter 1.1.: „Bau noch ein paar bekannte Siegestänze ein (linedance, makarena, gangnam style usw)“, „mach das Publikum besser es sieht von oben scherenschnittartig aus“. Acht neue Tänze (Macarena, Gangnam Style, Line Dance, YMCA, Floss, Sirtaki, Cancan, Roboter), jede Feier beginnt mit einem davon. Zuschauer zusätzlich aus 28° und 52° von oben aufgenommen, der Shader wählt nach Kamerahöhe. `?zuschauerOben=0` zeigt das alte Publikum. Bilder: `tests/siegtanz_bilder.py`, `tests/publikum_bilder.py`.
- **Ball 1,5-fach (Version 0.52.1)** – Peter 1.1.: „Stell Ballgröße auf 1,5“, vorher doppelt. `?ballGross=2` zeigt die Größe aus 0.52.0.
- **Größerer Ball (Version 0.52.0)** – Peter 1.1.: „Mach den Fußball nur optisch etwas größer“, „Mach ihn gleich doppelt so groß“. Gezeichnet doppelt so groß, Physik, Kontakt und Tore rechnen unverändert. `?ballGross=1` zeigt die alte Größe.
- **Übersicht vor dem Anpfiff blieb stehen (Version 0.51.1)** – Peter 1.1.: „Die Übersicht geht nicht weg“. Lief die Mannschaftsvorstellung ohne Tippen ab, wurde sie nicht geschlossen und ließ sich danach auch nicht mehr wegtippen. Test: `tests/vorstellung_ablauf.py`.
- **Beweglichere Figuren (Version 0.51.0)** – Peter 1.1.: „Kannst du die Figuren irgendwer weniger steif und unbeweglich machen?“
  - Im Stand verlagern sie das Gewicht, die Arme hängen locker. Beim Laufen drehen die Schultern gegen die Hüfte und die Arme holen weiter aus,
    in Kurven und nach dem Schuss federt der Oberkörper nach (`geschmeidig()` in `src/render/avatars.js`). Der Kopf gleicht den Großteil davon aus.
  - Nur Optik: Beine, Füße und Ballkontakt bleiben unverändert. `?beweg=0` zeigt den Stand von 0.50.
  - Bildvergleich alt/neu: `tests/beweg_bilder.py`, Gelenkspannen: `tests/node/beweg_probe.mjs`.
- **xG: erwartete Tore (Version 0.50.0)** – Peter 31.12.: „xG wären noch interessant“, 1.1.: „Ok bau mal“.
  - Jeder Schuss bekommt im Moment des Abschlusses eine Torchance (`src/sim/xg.js`): Schusswinkel, Entfernung, Gegner im Weg und in der Nähe,
    Stellung des Tormanns, Schuss aus der Luft. Gewichte aus 480 Spielen nur mit Computerspielern, rund 16.900 Schüsse (`tests/node/xg_probe.mjs`).
  - Spielbericht: xG beider Mannschaften, bei selbst gespielten Toren die Chance in Prozent. Liga-Listen: xG je Spiel, „Eiskalt“ (Tore minus xG),
    „Verhindert“ (Torhüter: erwartete minus echte Gegentore ohne Eigentore). Tierseite: beides.
  - Ausgewürfelte Spiele: xG aus Schüssen und Toren mit eigenem Würfel, alle übrigen Werte bleiben gleich. Eigene Spiele vor dieser Version
    haben keine xG und zählen dafür nicht mit; alte Spielstände laden (Test `xg`).
  - Behoben: Schüsse ins Netz nach einem Tor zählten als eigener Schuss.
- **Stärkere Gegner, Rist, Torreplay im Spielbericht, Pausentaktik (Version 0.49.0)** – Peter 31.12.: „mach die Skill Unterschiede
  dramatischer“, „die besseren spieler einfach mehr boosten“, „Die npcs sollten öfter aufs Tor schießen“, „Innen und außenrist sind immer noch
  vertauscht“, „toll wenn man hier gleich ein torreplay bekommt wenn man auf ein tor auf der liste tippt“.
  - Stärke: Bonus für Tempo und Schuss nur nach oben, auch für starke Gegner (`src/sim/werte.js`). `?kaderGegner=0&kaderLauf=0.16&kaderSchuss=0.18` = 0.48.
  - Computerspieler schießen rund doppelt so oft (`botSchuss`), die einzelne Chance ist dadurch kleiner; gilt nicht im Penalty-Schießen. Tests, die
    etwas anderes prüfen (Ecken, Tormann, Drall, Pässe, Kameras), spielen mit `botSchuss=1`. `?botSchuss=1` = 0.48.
  - Rist: Fuß, Name, Drall und Richtung passen zusammen (`ristfix`), und die gezeichnete Figur trifft mit genau diesem Bein (`beinSoll`,
    `ristDrehen` in `avatars.js`). Test `rist` misst am gezeichneten Bild.
  - Akrobatik: rund 1,5 s liegen, aufstehen, dann erst reagieren (`akroLiegen`); Salto-Hacke mit ganzer Drehung (Test `salto`).
  - Karriere: Vorstellung beider Mannschaften mit Starspieler vor dem Anpfiff (`vorstellung`), Taktik im Pausenmenü, Müdigkeit zählt in
    Gesamtstärke und bester Aufstellung, Siegchance neu geeicht (`chance.js`).
  - Torreplay: ▶ bei jedem selbst gespielten Tor im Spielbericht, danach steht wieder der Bericht da (`berichtSpiel` in `main.js`, Test
    `tests/berichttor_bilder.py`).
  - Behoben: Schüsse in der Luft zählten doppelt, Abpraller des Tormanns ins eigene Tor zählten als Parade; Aufnahmen mit liegendem Spieler
    brachten Highlights zum Absturz (`replay.js`).
- **Bestenlisten, ewige Rekorde, Gegnernamen, buntes Publikum, Landepunkt (Version 0.48.0)** – Peter 31.12.: „Toll wären ewige Rekorde“,
  „Spieler Vergleich über die gesamte Liga“, „Den Namen der Torschützen der Gegner scheinen nicht auf“, „Publikum bitte auch abwechslungsreicher
  gestalten“, „man sieht nicht wo der Ball aufkommen wird“.
  - Statistik → Ligen → Spieler: Tore, Vorlagen, Passquote, Pässe, Schusskraft, Zielgenau, Schüsse, Tempo, Torhüter, Zu null, Paraden; je Saison,
    ewig oder über alle Ligen. In Spielen gegen euch zählen die gemessenen Werte (`gsp` in `spielzahlen.js`), Spiele der anderen untereinander werden
    passend zur Stärke berechnet und sind bei jedem Ansehen gleich. Ewige Ligarekorde unter „Rekorde“, eigene Torhüter in der Chronik.
  - Behoben: Training ohne Gegner blieb gleich nach dem Start stehen (`zFest` in `main.js` fragte nach dem Penalty-Stand, den es dort nicht gibt).
    `tests/smoke.py` läuft jetzt auch mit Software-Grafik (`WEBGL=swiftshader`: längere Wartezeiten, ohne GPU- und Startzeitprüfung).
  - `src/render/fanartikel.js`: Mützen, Kappen, Hüte, Schals, Schaumstoffhände. Im Atlas magenta, der Shader färbt sie in die Mannschaftsfarbe.
    Der Atlas entsteht weiter in kleinen Schritten (`zuschauer.js`), Tier für Tier und Pose für Pose.
  - Landepunkt mit dunklem Rand und Ring (`landeDot` in `main.js`); in 0.48.1 kurz zurückgenommen, seit 0.48.2 wieder da mit halber Deckkraft (Peter 31.12.: „halbtransparent“).
- **Vereinsfarben (Version 0.47.0)** – Peter 31.12.: „Und Vereinsfarben editierbar“. `src/karriere/vereinsfarben.js`: jeder Verein trägt eine
  der acht geprüften Teamfarben, `k.farben` im Spielstand enthält nur Geändertes. Gewählt wird bei der Gründung und unter „Namen und Farbe“
  (Kabine bzw. Statistik → Verein). Im Spiel bleibt die eigene Farbe, ein zu ähnlicher Gegner trägt das Ausweichtrikot (meist Weiß). Alte Stände
  ohne Farbe nehmen „Meine Farbe“ aus den Einstellungen; Freundschaftsspiele wählen weiter dort. Schwarze Namen stehen auf der Anzeigetafel auf
  hellem Schild (`--t0-schild`). Tests `vereinsfarben`, `tests/farben_bilder.py`.
- **Namen, Vereinsstärke, Aussehen, Ansengen (Version 0.46.0)** – Peter 31.12.: „Vereinsstärke (stärkste Aufstellung) anzeigen. Spieler
  abwechslungsreicher machen (Farbe, Augen, Frisur). Spieler ansengen bei Explosionsspiele“, „Cool wäre wenn man alle Namen editieren könnte
  (Spieler und Vereine , nicht nur eigene)“. Namen: `src/karriere/namen.js` legt eigene Namen über die festen, Ergebnisse und Würfel hängen
  weiter an den Kennungen; doppelte Namen in einer Mannschaft gehen nicht (Tore werden im Spiel über den Namen gezählt). Stärke:
  `staerksteElf()` rechnet alle Aufstellungen durch, ausgeruht. Aussehen: `src/aussehen.js` (Würfel je Spieler) und `src/render/haare.js`
  (Frisur, Brille, Brauen als ein Netz am Kopfknochen), Fell- und Augenfarbe im Plüsch-Shader je Figur. Ansengen: `src/sim/russ.js` rechnet Ruß
  und Glut nur aus Einschlägen und Spielzeit, darum stimmt die Wiederholung; Rauch `src/render/qualm.js`. Reine Optik, der Spielablauf ist
  unverändert. `?aussehen=0`, `?ansengen=0`. Tests `namen`, `russ`, `tests/namen_bilder.py`.
- **Statistikzentrum (Version 0.45.0)** – Peter 31.12.: „Mehr Statistiken zu allen Ligen, Spielern und Mannschaften - alles was die Daten
  hergeben“, „Orientiere dich hier an bekannten Fußballmanager Simulationen“. Im Vereinsgelände „📊 Statistik“, vier Bereiche:
  - **Ligen** (alle drei und Champions League): Tabelle gesamt, daheim, auswärts und nach Form, alle Spieltage, Torjäger und Vorlagen,
    Platzverlauf, Rekorde der Saison.
  - **Vereine:** jeder Verein antippbar mit Bilanz, Serien, allen Spielen, Mannschaft samt Toren, Vergleich gegen euch, früheren Saisonen.
  - **Spieler:** eigene Tiere mit Note, Toren, Vorlagen, Schüssen, Pässen, Paraden, Ballgewinnen, Laufweg, Tempo, Schusskraft, je Saison und Bewerb.
  - **Chronik:** Pokalschrank, alle Saisonen, ewige Bestenliste, Vereinsrekorde, letzte Spiele, ewige Tabelle.
  - Nach jedem Spiel ein Spielbericht mit Noten. Gezählt wird im laufenden Spiel (`src/sim/spielzahlen.js`, ändert am Spiel nichts), gerechnet in
    `src/karriere/statistik.js`, gezeigt in `src/ui/statistik_ui.js`. Schnell-Ergebnisse bekommen gewürfelte Werte im Rahmen echter Computerspiele.
  - Alte Spielstände: Ligen und Vereine gehen sofort, die Werte der eigenen Tiere zählen ab dieser Version. Tests `statistik`, `statistik_bilder.py`.
- **Torwart bleibt zwischen Ball und Tor (Version 0.44.0)** – Peter 31.12.: „Torwart soll nicht seitlich neben seinem Tor rauslaufen sondern
  in der Linie zwischen Ball und Tor bleiben“ (`torwartLinie` in `src/sim/params.js`, `?torwartLinie=0` = alt):
  - Herauslaufen nur, wenn der Gegner von vorne kommt, auf der Linie Tormitte → Ball und nie weiter als 0,3 m neben den Pfosten.
  - Einen Ball neben dem Tor holt er nur, wenn er klar als Erster dort ist. Steht er falsch, läuft er schnell zurück.
  - Im Penalty-Schießen bleibt alles wie bisher. Gemessen: neben dem Tor 1,1 statt 2,6 %
    der Zeit, in der Gefahr droht; über 120 Spiele gleich viele Tore (540 zu 542) und angekommene Pässe (58,5 zu 59,1 %, Streuung ±1).
    Mit der alten Mess-Basis von `n13` (128 Spiele) kommen rund 2 Punkte weniger Pässe an, hohe 47 statt 52 %; `n13` ist seit diesem Umbau rot (hohe Pässe 47/48; auf 0.43.0 noch 48/48), Ursache offen. Test `tormannlinie`, Messwerkzeug `tormannlinie_probe.mjs`.
- **Halbzeit 1 Minute (Version 0.43.0)** – Peter 31.12.: „Mach die Halbzeit kürzer (1min)“:
  - Eine Halbzeit dauert 1 statt 1,5 min, in Freundschaftsspielen und in der Karriere (`?dauer=1.5` = alt). Der Goldene Ball bleibt bei den
    letzten 30 s, die Verlängerung bei 30 s. Aufholhilfen und Brand am Feld laufen mit der Uhr mit.
  - Siegchance, Schnell-Ergebnis und „Rest simulieren“ rechnen mit 120 statt 180 s (`SPIELZEIT` in `src/karriere/chance.js`). Gegenprobe mit
    360 echten Computerspielen zu 2 × 1 min: 49,6 % Siege erwartet, 49,4 % gewonnen; Treffer je Spiel 2,80 : 2,44 erwartet, 2,78 : 2,25 gefallen.
- **Ball klebt nicht mehr (Version 0.42.1)** – Peter 31.12.: „Die Animationen laufen ab aber der ball klebt danach noch für eine Zeit am
  Spieler und fliegt dann wie am Gummiband weg. Bitte das Gameplay rückgängig machen auf den vorigen Stand“:
  - Ballkontakt- und Trickbild aus 0.42.0 samt Trick-Reihenfolge entfernt, Figuren, Tricks und Ball wieder wie 0.41.0. Ursache: Der gezeichnete
    Ball wartete nach dem Kick und holte die echte Bahn dann ein (Median 1,1 m, höchstens 3 m daneben; bei Tricks bis 0,6 s am Fuß).
  - Es bleiben: keine Remis (Verlängerung, Penalty-Schießen, Punkte 3 / 2 / 1 / 0) und keine Trick- und Techniktexte. Test `ballbild_weg`.
- **Kein Remis, Ballkontakt, Tricks (Version 0.42.0)** – Peter 28./29.12.: „Ich würde keine Remis machen“, „schau dass die Spielfiguren
  auch wirklich den Ball berühren“, „ich sehe manche Tricks noch nicht ausgeführt, die Tricks müssen auch nicht beschrieben werden“:
  - Karriere: bei Gleichstand 30 s Verlängerung (erstes Tor entscheidet), dann Penalty-Schießen. Punkte 3 / 2 / 1 / 0, auch für die anderen
    Vereine und die Champions-League-Gruppe. Alte Remis behalten je 1 Punkt. Im Penalty-Schießen halten beide Tormänner gleich gut.
  - Ballkontakt (`src/render/ballbild.js`): der gezeichnete Ball wartet 0,05 s am Kontaktpunkt, Körper und Bein greifen hin, den Rest rückt der
    Ball. Nur Bild. `tests/node/kontakt_probe.mjs`: Schussfuß über 10 cm daneben 88 % → rund 5 % (3–7 % je Lauf, auch bei 30 Bildern/s).
  - Tricks (`src/render/trickbild.js`): zehn Tricks mit eigener Fußarbeit am Ball, mindestens 0,6 s. Die eigene Figur spielt reihum alle.
    Trick- und Techniktexte aus (`?trickname=1` = an), beim Schuss bleibt nur das Tempo.
  - Ballkontakt und Trickbild sind seit 0.42.1 wieder entfernt. Test `verl`.
- **Gesamtstärke (Version 0.41.0)** – Peter 28.12.: „bandenkick wäre eine gesamtstärke jedes spielers (durchschnitt) interessant“:
  - Jedes Tier zeigt eine große Zahl von 1 bis 99 (Kabine, Training, Transfers, Kaufanfragen). Feldtiere: Tempo, Schuss, Pass, Zweikampf, der
    Tormann-Wert zählt nicht mit. Tormann: 80 % Tormann-Wert. In der Kabine gilt die Zahl für den gewählten Platz.
  - Kabine: Mannschaftsstärke mit Müdigkeit, daneben der Wert ausgeruht. Spielkarte: beide Mannschaften im Vergleich.
  - Reine Anzeige aus derselben Rechnung wie Marktwert und Siegchance (`note`, `platzNote`, `elfStaerke`), am Spiel ändert sich nichts.
  - Spielkarte quer enger gesetzt, damit alle Knöpfe auch auf niedrigen Handys im Bild sind. Tests `staerke`, `tests/staerke_bilder.py`.
- **Ligaspiele simulieren (Version 0.40.0)** – Peter 28.12.: „Bandenkick liga spiele simulieren mit gewinnwahrwcheinlichkeit entweder
  quicksim oder langsamere sim mit Möglichkeit ins spiel einund auszusteigen“:
  - Spielkarte im Verein: Chance auf Sieg, Remis, Niederlage (Aufstellung, Müdigkeit, Gegner, Heimvorteil) und drei Wege: „Selbst spielen“,
    „Zuschauen“, „Schnell-Ergebnis“ (mit Torfolge und Torschützen, neu laden ändert nichts).
  - Zuschauen: die Tiere spielen allein bei 1-, 2- oder 4-fachem Tempo, die Chance läuft mit. „Übernehmen“, „Abgeben“ und „Rest simulieren“
    jederzeit; beim Selbstspielen läuft es in normalem Tempo. Ohne Aufholhilfen (`game.fair`).
  - Rechnung in `src/karriere/chance.js`, Trefferraten an Computerspiele angepasst (`tests/node/ligasim_probe.mjs`, `ligasim_fit.py`), Gegenprobe
    mit gemischten Vereinen in `ligasim_kontrolle.mjs`. 400 Spiele, an die nicht angepasst wurde:
    Sieg erwartet 51,3 %, echt 54,3 % (Zufall ±2,5); angezeigt 60–80 % → 77 % gewonnen, 20–40 % → 34 %.
  - Freundschaftsspiele sind nicht berührt, ein Verein aus 0.37 bis 0.39 bleibt erhalten. Tests `ligasim`, `tests/ligasim_bilder.py`.
- **Tier-TV: Online-Abos (Version 0.39.0)** – Peter 27.12.: „Der Verein könnte Einkommen zusätzlich zu Sponsoren und Eintrittskarten
  durch online-Zuschauerabos generieren“:
  - Vierter Ausbau im Stadion: Handy am Stativ → drei Kameras → Übertragungswagen (höchstens 60/190/480 Abos). Im Heimspiel neben dem Tor zu
    sehen (`src/render/ausbau.js`), am Gelände neben dem Stadioneingang.
  - Rechnung in `src/karriere/tv.js`: Siege und Tore bringen Abos, Niederlagenserien kosten welche. Preis im Büro: günstig, normal, teuer.
    Teuer lohnt bei Siegesserien, günstig in schlechten Zeiten. Geld nach jedem Spiel, auch auswärts, je Spiel etwa halb so viel wie ein Heimspiel.
  - Ein Verein aus 0.37/0.38 bleibt unverändert und beginnt ohne Kamera. Die Spielphysik ist nicht berührt. Tests `karriere`, `tests/tv_bilder.py`.
- **Managermodus und aufgeräumte Menüs (Version 0.38.0)** – Peter 27.12.: „Karriere checke ich nicht … Wo training, Management? Stadion?
  Sponsoren? Transfers? Usw“ und „Und räum die menüs auf“:
  - Startbild der Karriere ist das Vereinsgelände (`src/render/gelaende.js`): Training, Kabine, Transfers, Stadion und Büro zum Antippen.
  - Kader (`src/karriere/kader.js`): Tiere mit Namen, Alter, Talent, Frische und Werten für Tempo, Schuss, Pass, Zweikampf, Tormann. Die vier
    Aufgestellten spielen mit ihren Werten (`src/sim/werte.js`, `?kaderWerte=0` = alle gleich). Spiele ohne Kader laufen bitgleich wie 0.37.
  - Gemessen mit Bots: alle Werte 25 → 1 Sieg aus 10, alle 75 → 10 aus 10. Pass 15/40/90 → 18/25/36 Siege aus 60. Unter 40 gehen deutlich mehr
    Pässe verloren (31 statt 21 %), darüber zählt der Schwung für den Mitspieler. Test `kader`.
  - Training: eine Einheit je Spieltag, kostet Frische; Pause macht fit. Transfers: Angebote wechseln je Spiel, junge Talente lernen schneller.
    Sponsoren: drei Verträge je Saison. Ausbau: Tribüne, Flutlicht, Imbiss, im Heimspiel zu sehen (`src/render/ausbau.js`).
  - Ein Verein aus 0.36/0.37 bleibt samt Liga, Saison und Titeln, Sterne werden zu Talern. Test mit echtem Spielstand (`karriere`).
  - Menüs: Startbild mit fünf Knöpfen, Pause mit Weiter, Neu starten, Startbild und Lautstärke; alles andere unter „Einstellungen“. Die Farbwahl
    steht beim Freundschaftsspiel.
- **Lautstärkeregler, kein Quietschen, „Dein Team“, Paraden vor Toren weg (Version 0.37.0)** – Peter 27.12.:
  - „Bitte Lautstärke regler“: Pause-Menü, Musik und Geräusche (samt Publikum) getrennt von 0 bis 100 %, 70 % = bisherige Lautstärke. Der Knopf
    daneben schaltet aus und wieder auf die letzte Lautstärke. Beim Ziehen hört man sofort eine Probe. Gespeichert (`bk_musik_laut`,
    `bk_effekte_laut`). Test `tests/lautstaerke.py`, `ton`.
  - „Und was ist dieses Geräusch das klingt wie ein Baby Quietschspielzeug? Bitte entfernen“: Es kam bei jedem Körpertreffer, Rempler und
    Foul. Weg; bei Treffern bleibt der dumpfe Ballton, beim Foul der Sturz.
  - „‚Du bist Elefant‘ usw beim Anstoß ist irreführend“: Die Steuerung springt nach 4 bis 9 s auf eine andere Figur und danach rund zwanzigmal je
    Minute. Zum Anstoß steht jetzt „Dein Team“ mit Farbe und Tieren, darunter der Gegner mit seinem Spielstil (`?teamText=0`).
  - „Keine Parade bei den Highlights anzeigen die innerhalb der nächsten Sekunden doch zu einem Tor führt“: Fällt höchstens 6 s nach der Parade ein
    Tor auf derselben Seite, kommt der Clip weg, auch eine ganze Paraden-Serie (`?hlTorT=0`). Gemessen in 48 Bot-Spielen: 45 von 246
    Parade-Clips, alle binnen 5 s. Pfostentreffer bleiben. Test `paradenserie`.
- **Karriere, acht Stadien, fünf Stufen, sechs Spielstile (Version 0.36.0)** – Peter 26.12.: „bau verschiedene schwierigkeitslevel und
  situative gegnerstrategien ein (kontermannschaft, tici taca, gegenpressing usw). und vielleicht einen managermodus mit ligasystem und champions
  league … mach es richtig cute. die destruction mode würde ich als extra option im exibition mode oder als special event im carreer mode machen.
  verschiedene stadien …“
  - **Freundschaftsspiel** (Zeile „ändern“ im Start): Stufe Kuschelig, Leicht, Mittel, Schwer, Weltklasse; Spielstil Ausgewogen, Konter, Tiki-Taka,
    Gegenpressing, Abwehrriegel, Bandenzauber oder Überraschung; Stadion; Zerstörung an/aus (`src/spielwahl.js`, `src/sim/taktik.js`). Situativ: hinten
    kurz vor Schluss → Pressing, knapp vorn → Riegel. Messung `tests/node/stil_probe.mjs`.
    Die Stile ändern das Spielgefühl, nicht messbar die Stärke (je 48 Bot-Spiele); die Schwierigkeit kommt aus den Stufen.
  - **Stadien** (`src/stadien.js`, Kulissen ohne Bilddateien in `src/render/stadien.js`): Stadtpark, Gemaltes Tal, Korallenriff (zähes Wasser), Mars
    (halbe Schwerkraft), Eisscholle (glatt), Hochhausdach, Vulkaninsel, Pyramiden (dünne Luft). Direkt: `?stadion=mars`. Training spielt immer im Park.
  - **Karriere** (`src/karriere/`, `src/ui/karriere_ui.js`): eigener Kuscheltier-Verein, Wiesen-, Wald- und Sternenliga mit Auf- und Abstieg,
    Kuschel-Champions-League, Training für Feldspieler und Tormann, Taktik der Mitspieler, Stadien-Album, freiwilliges Krawallspiel.
  - **Zerstörung** ist im normalen Spiel aus, im Freundschaftsspiel zuschaltbar, im Krawallspiel und im Training an (`?zerstoerung=1` = immer wie 0.35).
- **Kein schwarzes Rechteck mehr beim ersten Hechtsprung (Version 0.35.1)** – 27.12.: Beim ersten Hechtsprung oder der ersten Grätsche
  lagen alle zehn Rutschspuren ein Bild lang übereinander auf dem Anstoßpunkt (älterer Fehler). Außerdem blendeten die Spuren nach 8 s nie aus,
  sondern verschwanden nach 11 s auf einen Schlag. Messung `tests/flecken.py` (prüft jedes gezeichnete Bild auf schwarze Flächen im Rasen).
- **Pässe kleben am Fuß, Riesenexplosion zum Schluss (Version 0.35.0)** – Peter 26.12.:
  - „Die pässe werden immer noch nicht gut angenommen und mitgenommen“, „Auch die Gegner tun sich mit ball Mitnahme schwer. Der pass ballprallt
    oft am Gegner ab“: fast alle Pässe kommen in Kopfhöhe an, der Ball tropfte vom Kopf weg. Jetzt führt ihn nach der Annahme 0,8 s lang eine
    Feder vor den Fuß, solange kommt ein Gegner nur per Grätsche dran (`?annahmeFest=0`); ein Pass, der den Empfänger am Körper trifft, wird
    angenommen; die eigene Figur läuft dem Pass immer entgegen, der Daumen zielt bis dahin nur (`?empfLauf=0`). 8 Spiele 3 gegen 3, Daumen zeigt
    zum Tor: 0,7 s nach der Annahme am Fuß 38 → 82 %, beim Gegner 48 → 17 %, weggesprungen 14 → 0 %; Gegner verlieren den Ball nach der Annahme
    in 12 statt 22 %. Messung `tests/node/passannahme_probe.mjs`.
  - „Mach die explosionen in den letzten 15s no[c]h größer und greller ähnlich castle bravo“: ein weißer Blitz, Feuerball, glühende Pilzwolke mit
    Kondensring, breiterer Krater (`src/render/bravo.js`, `?torBravo=0`). „Blitze reduzieren“ ersetzt den Blitz durch sanftes Aufhellen.
  - „Und auch im Training gerne große Explosionen“: jedes Tor in Training und Übungen, das Tor bleibt stehen (`?torTraining=0`).
  - „Am Anfang sollen die Zuschauer bei tore. Kaum wegfliegen“: 1. Halbzeit nur Wackeln und kleine Hüpfer, danach fliegen sie (`?fanFrueh=0`).
  - „Und bitte auch aufholboost in der ersten hz. Der ki gegner tut mir schon leid“: der Aufholboost beginnt mit dem ersten Rückstand
    (`?goldBoostHz1=0`); liegt Blau hinten, spielen seine Feldspieler besser, ab 2 Toren auch der Tormann, beim Ausgleich sofort wieder normal
    (`?aufholBlau=0&aufholTor=0`). Je 80 Spiele gegen einen überlegenen Spieler: Vorsprung am Ende 5,0 → 2,3 Tore, Siege mit 4 und mehr Toren
    63 → 23 %, er gewinnt weiterhin rund 8 von 10. Messung `tests/node/aufhol_probe.mjs`.
  - „Und gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“: ab der 2. Halbzeit frisst sich der Brand von den Einschlägen
    übers Feld, in den letzten 30 s voll: verdorrter und verkohlter Rasen, rot glühende Risse, Brandherde mit Flammen; alte Krater glühen wieder
    auf. Um den Ball und die eigene Figur bleibt es ruhig, reine Optik (`?feldBrand=0`, `src/render/feldfeuer.js`, `src/sim/bodenschaden.js`).
  - Krater „weniger pixelig und mehr glimmend“: weiches Rauschen, Glutadern, die über gut eine Minute von Gelb nach Dunkelrot auskühlen.
  - Test `tests/node/w2612k.test.mjs`, Bilder `tests/bravo_bilder.py`, `tests/training_knall.py`, `tests/krater_glut.py`.
  - **Sonntagsschuss** („Vielleicht kannst du den Boost unauffälliger machen zB ein genialer Sonntagsschuss der ‚zufällig‘ unhaltbar ist“): Wer
    hinten liegt, trifft ab und zu aus 7 bis 15 m angeschnitten ins Kreuzeck; der Tormann springt richtig, aber zu spät. Höchstens der
    Ausgleich, nie die Führung, für beide Mannschaften, ohne Anzeige (`?sonntag=0`)
  - **Anstoß** („Die Mittelauflage klappt für den Gegner nicht gut“): Bis zum Anspiel bleibt der Gegner außerhalb des Mittelkreises (3 m,
    so groß gezeichnet, `?anstossKreis=0`); Blau spielt den freien Mitspieler an und baut ruhig auf (`?anstossGut=0`)
  - **Enge Ballmitnahme** („Die gegner legen sich beim ersten Ballkontakt den Ball soweit vor …“): Ist ein Gegner näher als 5 m, bleibt der
    Ball beim ersten Kontakt am Fuß, sonst nur 1,3 m statt 2,6 m vorlegen (`?mitnahmeEng=0`; Messung `tests/node/vorlage_probe.mjs`)
    Die Bots führen den Ball dadurch rund dreimal so lange; alle Ballverluste zusammen 19,1 statt 19,9 je Minute (Test `ballverluste`)
  - **Rückpass:** Wird der Empfänger zwischen Entschluss und Tritt zum Tormann im Torraum, verfällt der Pass (`?passVerfall=0`)
- **Neue Version auch über „Neues Spiel“ (Version 0.34.1)** – Peter 26.12.: „Am handy wippen die gewinner nur ein bisschen“: am Handy
  lief noch der Stand vor den Siegestänzen. Eine neue Version wurde nur im Startmenü übernommen; wer immer „Neues Spiel“ tippt, kam nie hin.
  Jetzt sucht das Spiel nach jedem Abpfiff, und „Neues Spiel“ lädt sie und spielt gleich weiter. Dazu 4 gegen 4 hochkant: Tänzer im
  Zickzack, keiner mehr hinter dem anderen, Kamera etwas weiter weg. Test `tests/update_pwa.py`.
- **Paraden und Pfosten in Folge = ein Highlight (Version 0.34.0)** – Peter 26.12.: „Mehrere aufeinanderfolgende Paraden als 1
  Highlight abspielen“, „Und auch paraden und pfosten“: Szenen auf dasselbe Tor mit höchstens 4,5 s Abstand (zusammen bis 6 s, ohne Tor oder
  gefangenen Ball dazwischen) sind ein Clip „DOPPELPARADE“, „PARADE + PFOSTEN“ …, der in einem Zug durchläuft: jede Szene in Zeitlupe, eine
  Kamera mit Blick aufs Tor. Bisher waren es einzelne Clips, und eine zweite Parade nach unter 0,6 s fiel weg (`?hlSerie=0`). Hochkant liegt
  „Tippen = weiter“ nicht mehr unter „Überspringen“. Test `paradenserie`.
- **Siegestänze (Version 0.33.0)** – Peter 26.12.: „Die Gewinner könnten noch ein paar Siegestänze machen“: nach dem Abpfiff Schnitt auf
  die Gewinner, die in Formation vor der Kamera tanzen (Hampelmann, Disco, Kasatschok, Ententanz, La Ola, Luftgitarre, Rückwärtssalto,
  Pirouette; je Spiel gemischt), die Verlierer schauen geknickt zu. Nach 6,5 s (oder Tippen) die Highlights, danach tanzen sie weiter bis
  zum neuen Spiel; auch nach dem Penalty-Schießen (`?siegtanz=0`). Test `siegtanz`, Bilder `tests/siegtanz_bilder.py`.
- **Action-Momente zeigen den Torschuss, Penalty-Schießen mit freiem Blick und Explosionen (Version 0.32.0)** – Peter 26.12.:
  „Während der action monente sieht man den torschuss nicht sondern nur eine zeitlupe kurz vor der ballberührung des schützen“: kurzer
  Anlauf, Berührung, dann Ballflug in Zeitlupe bis Tor oder Parade; die Kamera schwenkt hinter den Ball zum Tor (`?actionSchuss=0`).
  „Beim Penalty Schießen verdeckt die Anzeige das Spielfeld“: eine schmale Zeile ganz oben links, Banner klein unten (`?penSchmal=0`).
  „ein Treffer auch golden Ball Explosionen“: jeder Penalty-Treffer knallt wie ein Tor mit Goldenem Ball, danach 3,6 s Pause
  (`?penGold=0`). Tests: `action_schuss`, `action_kamera`, `penalty_gold`; Bilder `tests/penalty_bilder.py`, `tests/n15_schusscam.py`.
- **Krater je Tor, Knall ohne Verzögerung, höhere Flüge, Bäume und Vereinsheim fallen, stärkerer Aufholboost (Version 0.31.0)** –
  Peter 25.12.: jeder Einschlag bleibt liegen, der nächste kommt dazu (`?kraterEinzeln=0`), größer und einen halben Meter hinter der Torlinie;
  rundum reißt der Rasen großflächig auf (`?feldSchaden=0`). Es knallt in dem Schritt, in dem das Tor zählt (`?knallSofort=0`). Spieler und
  Publikum fliegen steiler (`?flugHoch=0`). Ab der 2. Halbzeit werfen die Explosionen Hecken, Bäume und das Vereinsheim um
  (`?umgebungKaputt=0`, `src/sim/umgebungsschaden.js`). Aufholboost beginnt in der 2. Halbzeit mit 0,5 und steigt auf 1
  (`?goldBoostHz2Von=0&goldBoostHz2=0.7`). Torwart hält die Hände in Bereitschaft seitlicher (`?torwartArme=0`). Tests: `bodenschaden`,
  `umgebungsschaden`, `druckwelle`, `torgross`; Bilder `tests/zerstoerung_bilder.py`, `tests/torwart_arme.py`.
- **Comichaft weite Flüge und bunte Druckwelle (Version 0.30.0)** – Peter 25.12.: „Bei den späteren Explosionen fliegen die Figuren
  zunehmend comichaft weiter weg mit sichtbarer bunter Druckwelle“. Ab der 2. Halbzeit steigend, voll beim Goldenen Ball: weiter, höher, mehr
  Überschläge, Abprallen an Netz und Bande, Strecken im Flug. Ein Regenbogenring mit Kuppel läuft vom Tor weg und reißt jede Figur mit, wenn er
  sie erreicht. Reine Optik, 1. Halbzeit unverändert. Zurück: `?torComic=0`. Test: `tests/node/druckwelle.test.mjs`.
- **Größere Explosionen, Bodenschaden bis zum Krater, Aufholboost ab der 2. Halbzeit, Parade-Clips nur beim Abklatschen (Version 0.29.0)**
  – Peter 25.12.: „Fang schon in der 1. hz mit Explosionen an so wie sie jetzt in hz2 sind. In der 2. hz und goldenen ball zeit entsprechend
  noch noch größere Explosionen“, „Cool wäre auch ein zunehmend größerer Schaden am Boden bis zur Kraterbildung“, „der Aufholboost soll
  allmählich steigernd schon ab Hz2 beginnen“, „Parade-Replays nur wenn Goaltender den Ball abklatscht, nicht wenn er ihn halten kann“.
  1. Halbzeit = Größe und Druckwelle der 2. aus 0.28, danach größer, Goldener Ball am größten. Vor jedem Tor bleibt der Schaden bis zum
  Spielende und wächst mit jedem Tor (Brandfleck, aufgerissener Rasen, Krater); reine Optik, der Ball rollt wie bisher. Der Aufholboost steigt
  ab Beginn der 2. Halbzeit von 0 auf 70 %, im Goldenen Ball voll. Zurück: `?torMehr=0`, `?bodenSchaden=0`, `?goldBoostHz2=0`, `?hlFang=1`.
  Tests: `tests/node/bodenschaden.test.mjs`, `torgross`, `druckwelle`, `w2312`; Bilder: `tests/explosion_stufen.py`, `tests/krater_bilder.py`.
- **Länger auf der Explosion, kein Zurückgleiten, Publikum fliegt mit (Version 0.28.0)** – Peter 25.12.: „bitte etwas länger nach der
  Explosion mit der Kamera draufbleiben (auch im Replay) und danach nicht zeigen wie die Figuren wieder wie auf Schienen zurück zum
  Startposition gezogen werden. Cool wäre auch wenn das Publikum dahinter wegfliegt“, „Zuschauer können auch von Anfang an nähe hinter dem
  Tor stehen“, „Näher“. Kamera hält 2,9 s aufs Tor (ohne Druckwelle 2,1 s; vorher 1 s), die Wiederholung zeigt die Explosion bis zum Schluss
  aus einer festen Kamera (vorher Ende nach 0,35–0,5 s). Wer weggeschleudert wird, steht dort auf, wo er gelandet ist; dann harter Schnitt zum
  Anstoß. 18 Zuschauer mehr direkt hinter den Tornetzen (Gesamtzahl gleich), sie fliegen bei jedem Tor im Spiel, je größer die Explosion, desto
  weiter („Bewegung reduzieren“ schaltet es ab). Zurück: `?nachKnall=0`, `?zuschauerFlug=0`, `?zuschauerNah=0`. Test:
  `tests/node/nachknall.test.mjs`, Bilder: `tests/nachknall_bilder.py`, `tests/nachknall_start.py`.
- **Rabona für Flanken und Torschüsse (Version 0.21.0)** – Peter 21.12.: „Bandenkick brauch dringend Rabona flanken und Torschüsse 😄“.
  Das Schussbein schwingt hinter dem Standbein durch, Beine überkreuzt, Arme weit zur Balance (Mensch über den Kick-Knopf und Bots, von
  selbst). Flanke: von der Seite mit dem „falschen“ Fuß oder mit dem Ball auf der abgewandten Seite, knapp jede vierte solche Flanke, mit
  Effet zum Tor hin. Torschuss: aus halbspitzem Winkel bzw. von der Strafraumkante, rund jeder zehnte solche Schuss, 85 % der Wucht des
  Vollspanns, etwas mehr Streuung. Nur mit dem eigenen Ball am Fuß und Platz zum Durchschwingen, nie zweimal hintereinander beim selben
  Spieler; 0,17 s Ausholen, wird der Ball dabei weggespitzelt, fällt sie aus. Einblendung „✦ Rabona“, Name in Wiederholung und Tor-Liste.
  Häufiger/seltener: `?rabonaAnteil=` (Standard 0.23, Torschüsse wachsen mit, `?rabonaSchuss=` 0.105). Zurück auf 0.20.1: `?rabona=0`.
  Code: src/sim/rabona.js, Test: tests/node/w2112.test.mjs, Bericht: W2112_RABONA_BERICHT.md.
- **Druckwelle und gesprengtes Tor, längeres Fell, mehr Zuschauer (Version 0.27.0)** – Peter 25.12.: „Mach bandenkick
  torexplosionen noch zunehmend größer gegen ende. In der 2. hz und vor allem in der goldenen ball phase sollen die Mitspieler
  zunehmend von der druckwelle wegfliegen und das tor fast nuklear gesprengt werden - vgl rocketleague“, „Und mach die Figuren noch
  plüschiger / fransiger und mehr Zuschauer“. Explosionsgröße bis 3,4 (Führungswechsel 3,7, Goldener Ball ab 4,8). Druckwelle
  (`src/sim/druckwelle.js`, nur Bild, Simulation unverändert, Wiederholung zeigt denselben Flug): erste Halbzeit keine, zweite 0,3 → 0,8,
  Goldener Ball/Golden Goal 1; ab 0,55 fliegt das Tor in Stangen davon (`src/render/torbruch.js`), dazu Pilzwolke und Staubring
  (`torknall.js`), die Kamera fährt kurz zurück; beim Golden Goal kommt „Abpfiff“ erst nach der Explosion. „Bewegung reduzieren“ am Gerät
  schaltet Flug und Kamerafahrt ab. Fell 5,6 statt 3 cm mit mehr Schichten, Zuschauer 190 statt 110 (drei Reihen hinter der fernen
  Bande). Zurück: `?torDruck=0`, `?zuschauerZahl=110`. Test: `tests/node/druckwelle.test.mjs`.
- **Ganze Test-Reihe am Mac grün (Version 0.27.2)** – nur Tests, das Spiel ist unverändert. Alle 81 Dateien liefen am 25.12.
  am Mac auf dem Stand 0.27.1, die 21 langen zusammen gut 6 h. Vier waren zuerst rot, keine wegen eines Spielfehlers: (1) mitteschuss und penalty:
  Prüfsummen fester Bot-Spiele fallen am Mac anders aus als am Server, weil beide in der letzten Stelle verschieden runden (belegt mit
  demselben Code und mit alten Ständen); jetzt gelten beide Werte (`BASIS_SUMMEN` in `richtung_probe.mjs`). (2) traumpass verglich mit
  0.8.0, ohne spätere Wünsche (Manndeckung, Magnet 3, Torraum 3 m …) auszuschalten. (3) n11: 2000 statt 300 Pässe und ohne die Ballführung
  vom 23.12., die die Pass-Probe um rund 2 Punkte verschiebt (beim Gemeinten 66,3 % bei Grenze 66, also knapp). Grenzen nicht gesenkt.
- **Pass-Test mit Vorwärts-Regel (Version 0.27.1)** – nur Tests, das Spiel ist unverändert. passsystem.test war seit der Regel vom
  09.12. (aus der gegnerischen Hälfte kein Pass in die eigene) rot, weil er auch auf nicht mehr anspielbare Mitspieler zielte; er misst
  jetzt ohne die Regel, `tests/node/passregel.test.mjs` mit ihr (erlaubte Mitspieler: gleiche Grenzen). tierform und w1312 streuen nicht mehr.
- **Knopfaugen, flauschigeres Fell, fließendere Bewegungen (Version 0.26.0)** – Peter 24.12.: „die neuen Kulleraugen der Figuren sind
  sehr gruselig“, „Figuren fluffiger … Bewegungen fließender“. Kleine dunkle Knopfaugen mit einem Glanzpunkt statt Iris, Panda mit grauen
  Augenflecken. Fell länger und büschelig, jetzt auch in der Spielansicht (3–4 grobe Schichten; wird das Gerät langsam, schaltet der
  Autopilot es mit der Deko ab), unter Trikot und Tormann-Handschuhen gekürzt. Der Ausfallschritt zum Ball läuft über eine Feder statt als
  Sprung von bis zu 20 cm in einem Bild, Arme schwingen nach. Reine Optik, Spielablauf gleich (20/20 Bot-Spiele).
  `?fellweit=0` = Fell nur in Nahaufnahmen, `?fell=0` = ohne Fell, `?fliess=0` = Bewegungen wie 0.25.0.
- **Schönere Figuren, lebendigere Bewegungen, neue Lieder (Version 0.25.0)** – Alle acht Tiere mit großen Augen (Iris, Glanz), Nase, Mund
  und rosa Wangen; in Nahaufnahmen (Wiederholung) Plüschfell. Sie blinzeln, schauen dem Ball nach, lehnen sich beim Antritt vor und beim
  Bremsen zurück, federn bei Sprung und Landung. Reine Optik, Spielablauf gleich (20/20 Bot-Spiele). `?tierform=4` = Figuren von 0.17–0.24,
  `?leben=0` = ohne die neuen Bewegungen, `?fell=0` = ohne Fell. Test: tests/node/figur5.test.mjs, Porträts: tests/figuren_portraet.py.
  Musik: 23 Lieder aus 22 Stilrichtungen, 19 davon neu: je Stil das meistgehörte passende freie Lied eines Katalogs (CC BY, `LICENSES.md`); Publikum neu gemischt (ohne die
  sich wiederholende Sprecherin). Torexplosionen wachsen gegen Ende steiler, spät mit Feuerwerk und Feuersäule; 0.24.0:
  `?torGrossBis=1.6&torGrossFuehrung=2.6&torGrossGold=2.8`.
- **Musik, Geräusche, größere Torexplosionen (Version 0.24.0)** – 18 Lieder aus 10 Stilrichtungen und 56 kurze Geräusche, dazu Publikum, das
  lauter wird, wenn der Ball vors Tor kommt. Quellen und Lizenzen: `LICENSES.md`. Jedes Tor im Spiel knallt jetzt in der Farbe der
  Mannschaft, von Anpfiff bis Abpfiff immer größer, am größten bei Führungswechsel und bei Goldenem Ball oder Golden Goal (Druckwelle,
  Leuchtstreifen, Nachknaller). Schalter: `?torGross=0` (nur ab 120 km/h wie 0.23), `?torGrossVon=`, `?torGrossBis=`, `?torGrossFuehrung=`,
  `?torGrossGold=`, `?ton=0`.
- **Menüknopf bleibt im Bild (Version 0.23.1)** – In den Übungen war die Anzeige oben links auf schmalen Handys zu breit (z. B.
  „Torwand · Schuss 10/10 · … Ziel: unten rechts“) und schob ☰ aus dem Bild; sie bricht jetzt um. Der Browser-Test wartet lange genug
  auf Tor-Wiederholungen ohne Grafikkarte.
- **Harte Tore, alle Highlights, Torwart schneller auf (Version 0.23.0)** – Peter 23.12.: „Ab 100 KMH soll dabei ein Loch ins
  Netz reißen oder eine kleine Explosion im Tor hervorrufen“: Tempo an der Torlinie (Zahl im Tor-Banner), ab 100 km/h reißt das Netz am
  Einschlag, ab 120 knallt es zusätzlich – live, in Wiederholung, Highlights und Tor-Liste. `?torwucht=0`, `?torLochKmh=`,
  `?torKnallKmh=`. „alle Highlights abspielen … am besten alle Paraden und Tore“: Halbzeit und Abpfiff zeigen alle Tore, Paraden (ab
  30 km/h) und Pfostentreffer in Spielreihenfolge, bestes Tor zuletzt; bis 40 Clips. `?hlSpeicher=12&hlHalb=4&hlEnde=6&hlReihe=0&hlParadeKmh=50`
  = wie vorher. „liegt nach der Parade etwas zu lange am Boden“: 0,3 statt 0,5 s, die Figur richtet sich schneller auf.
  `?groundT=0.5&aufstehRate=4`. Code: src/sim/torwucht.js, src/render/torknall.js, Test: tests/node/w2312.test.mjs.
- **Ballführung und Mitnahme (Version 0.22.0)** – Peter 23.12.: „Das einzige was noch fehlt ist eine gute Mitnahme bzw
  Ballführung, momentan ist fast nur tiki taka möglich.“ Der gesteuerte Spieler stieß den Ball beim Führen oft viel zu schnell weg, die
  eigenen Mitspieler nahmen ihn ihm vom Fuß, und nach einer Wende blieb der Ball liegen. Jetzt bleibt der Führ-Kontakt nahe am Lauftempo,
  Mitspieler lassen ihm den Ball, der Magnet zieht auch nach vorn und am hüpfenden Ball. Starke Bots grätschen dafür auch bei eng
  geführtem Ball. Reine Bot-Spiele unverändert. `?fuehrung=0` = wie vorher; Messung `tests/node/ballhalten_probe.mjs`.
- **Wiederholung: Ball von Anfang an im Bild (Version 0.20.1)** – nach jedem Schnitt stand die Kamera beim Ball von bis zu 0,8 s
  später (Ausgleich der Kamera-Feder), bei schnellen Bällen lag er am Anfang des Aufbaus kurz außerhalb. Jetzt beginnt sie beim Ball von jetzt
  und gleich im richtigen Tempo (ReplayKamera.bild). Dazu veraltete Tests an gewollte Regeln angepasst (Penalty-Schießen, kein Rückpass über
  die Mittellinie, Drehkicks/Spezialkicks 0.17.8–0.17.9).
- **Wechselnde Kameras in der Tor-Wiederholung (Version 0.20.0)** – Peter 22.12.: „verschiedene und wechselnde Kameraperspektiven bei
  den Torwiederholungen“. Neun Kameras statt zwei: TV, Zoom, Seite, Schulter, Gegenschuss, Hintertor, Torkamera, Ecke, Drohne. Aufbau, Schuss
  und Einschlag wechseln von Tor zu Tor, danach kommt der Einschlag noch einmal aus einem anderen Winkel (rund 2 s länger, höchstens 9 s;
  nicht in der Highlight-Folge). Gewählt wird nur, wo Ball und Schütze frei im Bild sind. Zurück: `?rkamera=0`, ohne zweiten Blick `?rzweit=0`.
  Code: src/sim/replaykams.js, Test: tests/node/replaykams.test.mjs, Bilder: tests/replaykams_bilder.py.
- **Update übersteht das Schließen der App (Version 0.19.2)** – Peter 22.12.: 0.18.0 blieb am iPhone trotz Neustart. Der Service-Worker lädt
  jetzt Datei für Datei, übernimmt Unverändertes per Prüfsumme und setzt nach einem Abbruch fort; das Startmenü zeigt „neue Version wird
  geladen …“. Test mit Safari-Technik: tests/update_safari.py.
- **App aktualisiert sich beim Zurückkehren (Version 0.19.1)** – Peter 22.12.: am iPhone stand eine Stunde nach dem Release noch 0.18.0.
  Die App am Home-Bildschirm sah nur beim echten Neustart nach, nicht beim Aufwecken. Jetzt sucht sie bei jedem Zurückkehren und lädt im
  Startmenü neu, nie im Spiel oder aus der Pause (dort ging bisher das Spiel verloren). Test: tests/update_pwa.py.
- **Beide Mannschaften gleich schnell, deutlicher Extra-Boost im Goldenen Ball (Version 0.19.0)** – Peter 22.12.: „dass bei Banden Kick
  meine Mannschaft von Anfang an schneller läuft als die andere“, „beide Mannschaften von Anfang an“ und „in der Zeit des goldenen Balles ein
  Extra Boost (aber jetzt wirklich) für die hinten liegende Mannschaft“. Gemessen war kein Boost aktiv, aber die Bots liefen gebremst (6,2 m/s,
  der Mensch 7,0). (1) Im echten Spiel laufen alle Feldspieler beider Mannschaften bis 7,0 m/s, auch wenn „Aufholen“ Blau schwächer stellt.
  Zurück: `?botTempo=0`. (2) Goldener Ball: hinten liegende Mannschaft +30 % statt +20 % Tempo (9,1 gegen 7,0 m/s; Blau hatte bisher nur 7,4),
  ihre Bots traben nicht mehr. Zurück: `?goldBoostLauf=0.2&goldBoostTrab=0`. Tore vor dem Goldenen Ball (16 Spiele, Test-Spieler statt Mensch)
  Orange : Blau 45 : 36 → 29 : 29. Test: tests/node/w2212.test.mjs, Messung: tests/node/w2212_tempo_probe.mjs. Nebenbei: n2-, spitz- und
  w2012-Test melden einen Fehler jetzt auch über den Exit-Code.
- **Geheimer Aufhol-Boost im Goldenen Ball (Version 0.18.0)** – Peter 20.12.: „bau in der goldener Ball Zeit einen geheimem
  Boost für das Team ein das hintenliegt (schneller laufen, mehr Ballkontrolle, härtere und genauere Schüsse) bis es ausgleicht oder
  in Führung gelangt, dann wechselt der Boost ans andere Team das jetzt hintenliegt bis zum Abpfiff. Kein Boost bei Gleichstand“ und
  „das hinten liegende team soll in den tests meistens zumindest bis auf ein tor herankommen“. Solange der Goldene Ball läuft (letzte
  30 s), spielt die Mannschaft mit weniger Toren unsichtbar stärker (Mensch und Bots): Lauf/Sprint/Antritt +20 %, Ballmagnet +35 %,
  Schüsse +40 % härter und ohne Zielfehler, Bots schießen öfter; der Tormann der führenden Mannschaft reagiert gegen sie etwas
  langsamer, ihr Ballmagnet −30 %. Sanft ein-/ausgeblendet (0,4 s), nach jedem Tor neu bestimmt, bei Gleichstand nichts, nie im
  Penalty-Schießen, Golden Goal oder Training. „Bis auf 1 Tor heran“ ab 0:2 / 0:3 / 0:4 (Bot gegen Bot): 30 → 64 %, 30 → 71 %,
  5 → 39 % (W2012_GOLDBOOST_BERICHT.md). Zurück: `?goldBoost=0`; Prüf-Anzeige: `?goldBoostZeigen=1`; Einzelregler `goldBoostLauf`,
  `goldBoostMagnet`, `goldBoostSchirm`, `goldBoostSchuss`, `goldBoostZiel`, `goldBoostGegner`, `goldBoostTorwart`, `goldBoostMut`.
- **Drehkicks richtig herum, Schüsse früher, Highlights wie im Spiel (Version 0.17.9)** – Peter 19.12.: „dreht sich dieser
  meia lua de compasso in die falsche Richtung?“, „Schuss-Animationen generell etwas zu spät“, „in den Highlights dieselbe Animation
  wie beim Tor“. (1) Meia Lua de Compasso, Spinning Hook, Twio und Armada drehen über die Schulter des Schussbeins (rechtes Bein →
  nach rechts, Ferse führt), ohne 180°-Ruck beim Absprung. Zurück: `?drehfix=0`. (2) Schwung und Technik-Pose der Bodenschüsse
  laufen 0,15 s vor. Zurück: `?animvor=0`. (3) Die Wiederholung kannte die Techniken ab n13 nicht (Megaferse, Jongliertrick, die 22
  Akrobatik-Kontakte, Parade/Fausten/Blocken) → andere Animation; die Fan-Edit-Einblendung zeigte „VOLLEY“/„KNALLER“ statt des
  Namens. Test: tests/node/drehkick.test.mjs.
- **Spezialkicks aufs Tor unverwechselbar (Version 0.17.8)** – Peter 17.12.: „Die Bandenkick Spezialkicks aufs Tor sehen sich
  teilweise recht ähnlich.“ Jede Spezialtechnik hat eine eigene Silhouette über die ganze Bewegung (Tabelle `SPEZIAL_POSE` in
  src/render/avatars.js, je Technik ein Erkennungsmerkmal). 9 Doppelgänger (k540, whirlwind, korken, aerial, webster, flash, dollyo,
  mawashi, hook) schießen nicht mehr aufs Tor, bei Pässen bleiben sie. Derselbe Spieler nimmt nicht zweimal hintereinander denselben
  Trick. Blindtest aus der Spielkamera: 53 % → 88 %. Zurück auf 0.17.7: `?akroPose=0` (Posen), `?spezialMix=0` (Auswahl).
  Test: tests/node/w1712.test.mjs, Bericht: W1712_SPEZIALKICKS_BERICHT.md.
- **Kopfball ohne Tritt (Version 0.17.7)** – Peter 17.12.: „bei Kopfbällen wird oft zusätzlich in der Luft getreten“. Ursache: die
  Fuß-IK griff bei jedem Ballkontakt mit dem Schussfuß zum Ball – auch bei Kopfball, Brust und Oberschenkel (Fuß schnellte bis
  ~48 cm Richtung Ball in Kopfhöhe), dazu der allgemeine Schuss-Schwung des Beins. Jetzt greift bei diesen Kontakten kein Fuß zum
  Ball und das Bein schwingt nicht (Abweichung des Schussfußes ~1,6 cm statt ~48 cm). Zurück auf 0.17.6: `?kopfTritt=1`.
  Test: tests/node/avatar.test.mjs („Kopfball ohne Tritt“).
- **Mehr jubelnde Zuschauertiere, Goldener Ball ohne Zeit (Version 0.17.6)** – Peter 13.12.: „Bitte auch mehr jubelnde Zuschauertiere“. 110 statt 72
  Zuschauer rund um den Käfig (im Querbild im Mittel 39 statt 26 zu sehen, Hochformat 11 statt 7; Regeln wie bisher: keiner auf
  der Kameraseite, keiner vor Feld, Spielstand oder Menüknopf; niedrigste Grafikstufe weiter höchstens 40). Beim Tor hüpfen jetzt
  85 % mit erhobenen Armen statt 55 % (99 von 110 statt rund 40 von 72), der Rest klatscht. Zurück auf 0.17.5:
  `?zuschauerZahl=72&zuschauerJubel=0.55`. Test: tests/node/zuschauer.test.mjs.
  „Und die zeitanzeige neben goldener Ball ausblenden“: die Regel-Zeile im Spielstand zeigt nur noch „★ Goldener Ball“ ohne die
  ablaufenden Sekunden (die Spieluhr läuft ohnehin mit). Mit Zeit wie 0.17.5: `?goldZeit=1`. Test: tests/node/w1312b.test.mjs.
- **Schusssperre nach jedem Tormann-Abspiel, Ball unter der Sohle (Version 0.17.5)** – Peter 13.12.: „Die 2 sek Schusssperre für den
  Gegenspieler nach Torwartabspiel funktioniert auch noch nicht.“ Die Sperre galt nur nach Abwurf/Abschlag aus der Hand; spielte der
  Tormann den Ball mit dem Fuß, gab es keine (Selbstspiel Seed 1300: Gegner schoss 0,41 und 0,62 s danach). Jetzt sperrt jedes Abspiel
  des Tormanns (Hand oder Fuß; Mensch-, Auto- und Bot-Tormann) den Gegner 2 s lang – auch Volley/Kopfball/Grätschenschuss; aus der Hand
  weiterhin bis 2 s nach Ende des Abstoß-Schutzes. Selbstspiel 3 Spiele: Gegner-Schüsse ≤ 2 s nach einem Tormann-Abspiel 3 → 0
  (`?tormannSperre=0` = 0.17.4). – „Ball Kontrolle geht noch immer sehr schlecht, wenn ich mit dem Ball stehen bleibe rollt er mir einfach
  von den Füßen weg.“ Lässt der Mensch mit dem Ball am Fuß den Stick los, bremst er jetzt kräftiger (20 statt 9 m/s²) und eine Feder hält
  den Ball 0,2 m vor dem Fuß: aus vollem Lauf rollt der Ball nach 0,3 s noch mit 0,8 statt 4,1 m/s, Abstand nach 1 s höchstens 0,21 statt
  0,7 m. Kommt ein Gegner in den Abschirm-Radius, gilt der Ballmagnet wie bisher (Bot erobert 17 statt 16 von 40 Bällen)
  (`?ballStopp=0` = 0.17.4). Test: `tests/node/w1312.test.mjs`, Proben `sperre_luecke_probe.mjs`, `ballstopp_probe.mjs`.
- **Zeitlupe im Spiel aus (Version 0.17.4)** – Peter 13.12.: „Bandenkick Zeitlupe aus dem Spiel heraus zeigt nur den Schuss, dann kommt ein
  Zeitsprung und der Ball ist irgendwo vom Torwart abgeprallt oder im Tor. Bringt nicht mehr als Verwirrung, ich würde es momentan abschalten.“
  Comic-Spektakel (Megaferse, Fallrückzieher …) nur noch als Einblendung, ohne Zeitlupe/Rückblick (`?comicZeitlupe=1` = 0.17.3);
  Action-Momente zurück auf „Aus“ für alle (neuer Speicher-Schlüssel `bk_action174`, im Pause-Menü weiter einschaltbar).
  Tor-Wiederholung nach einem Tor unverändert.
- **Spitzer Winkel → Flanke (Version 0.17.3)** – Peter 12.12.: „Bandenkick flankt noch immer nicht neben dem tor sondern schießt
  noch immer direkt aus spitzem winkel. Vielleicht kannst du den winkel zum tor als grund zum Flanken verwenden“. Neu `spitzZone`
  (vorwaerts.js): Ball ≤ 6 m vor der Grundlinie, seitlich außerhalb der Toröffnung, Linie zur Tormitte ≥ 50° neben der Torachse → der
  Kick-Knopf flankt wie in der Ecke, auch innerhalb der Torraum-Breite („Mitte = Schuss“ gilt dort nicht mehr) und aus der Luft (air.js:
  bisher wurde ein springender Ball als Volley aufs Tor genommen, wenn die Flanke nicht ganz sicher war – die Hauptursache). Selbstspiel
  (`tests/node/spitz_probe.mjs`, 6 Spiele): Schuss 72 / Flanke 140 → 15 / 210; Flanke beim Mitspieler 70 → 101, Gegner 52 → 88.
  Regler `?spitzflanke=0` (= 0.17.2), `?spitzWinkel=60`, `?spitzMund`, `?spitzX`. Test `spitz.test.mjs`.
- **Acht Wünsche vom 09.12. (Version 0.17.0)** – Peter: „bei unentschieden eishockey-artiges penalty shootout mit anlauf von
  der Mittellinie“ · „Sollte auch trainierbar sein“ · „Und mehr Highlights. Und jedes Tor als replay verfügbar machen“ · „Und die
  Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte zurückpassen können, beim kick knopf in der gegn hälfte
  nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss möglich.“ · „Und mach die Bande 75% transparent“ · „Und
  mehr Zuschauer“ · „Und mehr Teamfarben wählbar oder zufall.“ · „Und mach den torso der Spieler 50% kürzer“. Auftrag
  `pedidos/wunsch-0912.md`, Notizen `notes/wunsch-0912-{P,H,K,O,F,T}.md`.
  - **Penalty-Schießen** (`src/sim/penalty.js`, `src/ui/penalty_anzeige.js`): Steht es nach der 2. Halbzeit unentschieden, entscheidet
    ein Penalty-Schießen wie im Eishockey: Abwechselnd läuft je ein Spieler mit dem Ball von der Mittellinie allein auf den Tormann zu,
    hat 8 Sekunden und keinen Nachschuss. Nach 3 Runden geht es bei Gleichstand paarweise weiter (nach 12 Runden entscheidet das Los);
    die Tore zählen nicht zum Spielstand („Orange gewinnt 2 : 2 (3 : 2 n. P.)“). Schießt deine Mannschaft, steuerst du den Schützen,
    sonst stehst du im Tor – im Training üben „Penalty“ und „Penalty halten“ genau das. `?penalty=0` = Unentschieden wie früher.
    Gemessen (`tests/node/penalty.test.mjs`, 200 Seeds): Bot gegen Bot trifft 44,5 %, 200 von 200 Spielen enden mit einem Sieger.
  - **Highlights und Tor-Liste** (`src/sim/highlights.js`, `src/ui/torliste.js`): 4 Highlights zur Halbzeit und 6 nach dem Abpfiff
    (vorher 2 und 3), dazu Szenen ohne Tor (Glanzparade, Pfosten). Tippen springt zum nächsten Clip, „Überspringen“ beendet die Folge.
    Jedes Tor bleibt bis zum nächsten Spiel gespeichert (höchstens 12 Clips, ≈ 1,2 MB je Clip): Der Knopf „⚽ Tore“ (nach dem Abpfiff,
    in der Halbzeit und im Pause-Menü) zeigt die Liste mit Spielzeit (m:ss), Stand und Schütze, ▶ spielt die Wiederholung. Die Art
    folgt der Einstellung „Wiederholung“ (Normal = TV-Wiederholung, mit Fan-Cam = Fan-Edit, Aus = keine Folge). Schalter
    `?hlHalb=2&hlEnde=3`, `?hlSpeicher=0`, `?hlszenen=0`, `?torliste=0`, `?hlart=edit` (jeder Clip als Fan-Edit wie bis 0.16.x).
  - **In der gegnerischen Hälfte nur noch nach vorne** (`src/sim/vorwaerts.js`, nur im Spiel, nicht in den Übungen): Liegt der Ball in
    der gegnerischen Hälfte, gibt es für niemanden mehr einen Pass mit Treffpunkt in der eigenen Hälfte, und der Kick-Knopf des
    Menschen spielt dort nur noch Torschuss, Flanke oder Bande nach vorne (auch mit dem Stick nach hinten; zurückdribbeln geht
    weiter). Aus dem Mittelfeld kommt zuerst die Flanke zum Mitspieler vorne, dann die Flanke in den freien Raum, dann die Bande und
    erst zuletzt der Schuss. Gemessen (`tests/node/vorwaerts_probe.mjs`, Skript-Mensch, 1944 Drücke je Größe): 0 Rückpässe, 100 % der
    Pässe nach vorne; der Knopf wird dort aber meist zum Schussknopf – 85 % Schuss bei 3 gegen 3 und 88 % bei 4 gegen 4 (vorher 55 %
    und 48 %), aus dem Mittelfeld 64 % und 72 % (vorher 16 % und 7 %), weil in der Hälfte dieser Lagen kein Mitspieler vorne steht.
    Im Penalty-Schießen gilt die Regel nicht. `?vorwaerts=0` = wie bis 0.16.x, `?vorZone=0` = Schuss zuerst, `?vorBots=1` = auch die
    Bots spielen dort nur nach vorne.
  - **Bande durchsichtig, mehr Zuschauer** (`src/render/field.js`, `src/render/zuschauer_plaetze.js`): Die Bande hat 25 % Deckkraft
    (Handlauf 85 %) und wirft keinen Schatten mehr – Füße, Auswahlring und Ball hinter der kameranahen Bande bleiben sichtbar. 72 statt
    20 Zuschauer, so verteilt, dass sie in beiden Spielkameras im Bild stehen (sparsame Stufe: 40). `?bandeDeck=1` und
    `?zuschauerZahl=20` = wie bis 0.16.x.
  - **Teamfarben** (`src/render/teamfarben.js`, `src/ui/farbwahl.js`): Am Startbild und im Pause-Menü wählst du „Meine Farbe“ und
    „Gegner“ aus acht Teamfarben (Orange, Blau, Rot, Gelb, Violett, Pink, Weiß, Schwarz) oder 🎲 Zufall. Paare, die schwer zu
    unterscheiden sind – auch bei Rot-Grün-Schwäche (Farbabstand CIEDE2000) –, sind gesperrt (7 von 28); Grün fehlt, weil es sich vom
    Rasen zu wenig abhebt. Die Wahl wird gemerkt und gilt ab dem nächsten Spiel; mit Zufall gibt es bei jedem neuen Spiel ein neues
    Paar. Schalter `?farben=rot,blau`, `?farben=zufall`, `?farbwahl=0` (Orange gegen Blau ohne Wahl).
  - **Kurzer Rumpf** (Figuren-Stufe 4, `tools/kuscheltiere_formen.mjs`): Die Wirbelkette der Kuscheltiere ist halb so lang, vom Becken
    bis zum Hals sind es 62–64 % der bisherigen Länge (das Stück Becken–Wirbelsäule bleibt), die Figuren sind rund 12 % kleiner. Kopf,
    Arme und Beine bleiben gleich, ein runder Bauch füllt den kurzen Rumpf, die Ärmchen stehen leicht ab. Weil das Leibchen damit nur
    noch ein schmales Band war, ist es jetzt ein langes Shirt bis zum Beinansatz mit kurzen Ärmeln; die Rückennummer ist so groß wie
    bisher. `?tierform=3` zeigt die Figuren bis 0.16.x (`assets/kuscheltiere_n16`); ein Vorrats-Satz mit milderer Kürzung liegt in
    `assets/kuscheltiere_r055` (ansehen: `tools/kuscheltier_view.html?spieler=4&ordner=kuscheltiere_r055`).
- **Torwart hechtet weg vom Tor (Version 0.16.3)** – Peter 03.12.: „lass mal den torwart auf die andere seite = weg von tor hechten
  bzw umfallen das sieht realistischer aus“. Gemessen: die Figur kippte beim Hechtsprung immer zur Gegenseite der Flugrichtung
  (Vorzeichenfehler der Rolle) und mit schrägem Torwartblick teils ins eigene Tor. Neu (`src/render/avatars.js`, nur Darstellung, Sim
  unverändert): der Körper fällt in Flugrichtung, ohne Anteil zum eigenen Tor, dazu `hechtFeld` (0,45 ≈ 25–35°) nach vorn ins Feld; Kopf
  zeigt exakt in diese Richtung, auch am Boden. `?hechtfeld=0` = alt, `?hechtFeld=` regelt den Vorwärts-Anteil. Test
  `tests/node/hecht.test.mjs` (144 Lagen, alle Figuren, beide Tore/Seiten, Blick 0/±0,8): Kopf zur Hechtseite ≥ 0,93, Richtung Feld ≥ 0,58;
  alter Stand 100 % zur Gegenseite. Browser: `tests/hecht_richtung_mess.py` (6/6 zur Hechtseite und ins Feld, alt 0/6),
  Fotos `tests/hecht_richtung_bilder.py`.
- **Vier Wünsche vom 02.12. abends (Version 0.16.2)** – Peter: „stell 4v4 auf standard. Und wenn ein spieler mittig vor dem tor steht
  soll er nicht seitlich abgeben sondern aufs tor schießen“, „schalt den komischen stern ab. Und 2x golden goal nur in den letzten 30s der
  2. Halbzeit“.
  - **4 gegen 4 ist Standard**: ohne Schalter und ohne gespeicherte Wahl startet das Spiel 4 gegen 4 (`src/main.js`); 3 gegen 3 über das
    Pause-Menü oder `?spieler=3`. `perTeam` in `params.js` bleibt 3 (Node-Tests und Messreihen), die Browser-Tests öffnen ohne ausdrückliche
    Wahl mit `?spieler=3` (`tests/util.py`).
  - **Mittig vor dem Tor wird geschossen** (`mitteschuss`, `?mitteschuss=0` = alt): Zone ≤ 8 m vor der Grundlinie, seitlich halbe Torbreite
    + 1,5 m. Dort wählt der Ein-Knopf immer den Schuss (vorher Pass, wenn der Stick zur Seite zeigte), der Schuss-Tipp seitlich zum Tor wird
    eine Drehung zum Tor statt eines Lupfer-Passes zum Mitspieler, und die Bots spielen von dort nicht mehr ab (Schuss oder noch ein
    Schritt). Messung 6 Bot-Spiele 4 gegen 4: Abspiele aus der Zone 1,2 → 0 je Spiel, Schüsse aus der Zone 10,8 → 11,3, Tore 10 → 9,7.
    Test `tests/node/mitteschuss.test.mjs`.
  - **Bonus-Stern aus** (`stern` 0, `?stern=1` = an).
  - **Goldener Ball nur in den letzten 30 Sekunden der zweiten Halbzeit**, bis zum Abpfiff (`goldEnde` 30); die Karten zur Mitte der
    Halbzeiten und „Bandentor ×2“ entfallen (`?goldEnde=0` = Karten wie vorher).
  - Tests: Die Prüfsummen-Vergleiche mit dem Basis-Stand nehmen jetzt alle Alt-Schalter zusammen (`ALT_QS` in
    `tests/node/richtung_probe.mjs`); nach dem Zusammenführen von Torwart, Seitenwechsel und 4 gegen 4 passten sie einzeln nicht mehr.
    `tools/suite_ein_strang.sh` nimmt einzelne Dateien und einen eigenen Ergebnis-Ordner.
- **Versionsnummer im Startmenü (02.12., Version 0.16.1)** – Peter: „Ich sehe die Versionsnummer nie, nur komische Buchstaben und
  Zahlen“. Unter den Knöpfen steht jetzt „Version x.y.z · Build …“ statt nur der Build-Kennung; `tools/update_sw.py` schreibt die Nummer
  aus `package.json` mit nach `src/build.js`.
- **Wunsch 02.12. (Version 0.16.0)** – Peter: „torwart soll im torraum auch seitlich und rückwärts gehen können und immer weg vom tor
  sehen“, „Halbzeit verkürzen, Seitenwechsel“, „optional drei Feldspieler“. **Torwart:** Blick im Torraum immer ins Feld, Seitschritt und
  Rückwärtsgehen ohne Körperdrehung (30 Bot-Spiele: Rücken zum Feld 51,5 → 0,05 % der Torraum-Zeit, Gegentore je Spiel +4,9 %, Fangquote
  +2,1 %; `?torwartblick=0`). **Halbzeit** 1,5 statt 2 min (`?dauer=2`), **Seitenwechsel** zur Halbzeit (`?seitenwechsel=0`); die
  Spielrichtung steht dafür zentral in `game.vor(team)`, versteckte Seitenannahmen sind behoben (`tests/node/dreh_probe.mjs`: zweite
  Halbzeit spielt wie die erste, nur gedreht). **4 gegen 4** wählbar (`?spieler=4`, Pause-Menü), neue Kuscheltiere Löwe und Pinguin.
  Mit allen drei Schaltern aus (`?torwartblick=0&seitenwechsel=0&dauer=2`) spielt 3 gegen 3 bitgleich wie 0.15.1
  (`tests/node/richtung_probe.mjs`). Auftrag: `pedidos/wunsch-0212.md`.
- **Optik 3 (02.12., Version 0.15.1)** – neues Aussehen als Standard (Peter: „jaw dropping optics … mit unseren kuscheltieren und unserem
  gameplay“). **Tag:** später Nachmittag im Park – warme Sonne 36° hoch schräg von hinten, blaues Himmelslicht, Rasen neu getönt, weichere
  Schattenkante, das Käfiggestell wirft keine Streifenschatten mehr. **Abend:** blaue Stunde unter Flutlicht – Lichtabfall zu den
  Platzecken, Wiese, Wege und Bäume blau statt schwarz, Laternen an der hinteren Längsseite, Banden gedämpft. **Park:** gerechneter Himmel
  mit Wolken, Baumring im Dunst, Hecke, Blumeninseln, Sandwege. **Kamera:** hochkant näher und flacher (Figuren größer). Der Stick-Kreis
  hängt vor der ersten Berührung nicht mehr in der Bildecke. Nur Darstellung: Spiellogik (`src/sim`), Steuerung und Ton sind unverändert.
  **Kuscheltiere als Stofftiere (0.15.1):** 0.15.0 war eine Stunde live und wurde zurückgenommen (Peter: „die lieben Plüschtiere sind
  weg“). Die Nahaufnahme gegen 0.14.1 zeigte warum: im Gegenlicht lag die Seite zur Kamera nur im blauen Himmelslicht, die Farbkorrektur
  tönte die Tiefen stark blau (braune Pfoten schwarzblau), Sonne, Randsaum und Bloom ließen das Fell glänzen wie Vinyl. Jetzt bekommt
  Stoff (Fell und Leibchen) sein eigenes Licht, `src/render3/fell.js`: Himmelslicht ohne Farbstich, weicher Aufheller aus Richtung der
  Kamera, von oben heller als von unten, gedämpfte Sonne, dunkler Stoff heller und satter Stoff ruhiger, sichtbarer Flor-Strich, kein
  Glanz, kein leuchtender Rand. Bloom läuft wie in 0.14.1 nur abends (tagsüber fünf Durchgänge je Bild gespart), die Tönung der Tiefen
  ist mäßig. Bildprüfer, Nahaufnahme desselben Fuchses: Plüsch-Eindruck 0.14.1 3–4 von 10, 0.15.1 8 von 10 (ein Vergleich; der Prüfer
  schwankt um etwa einen Punkt, in der Runde davor lag 0.14.1 noch vorn). Spielansicht bei gleicher Szene: 0.14.1 und Optik 3 je um 5;
  gemessen ist der Rasen wärmer und heller (Rot − Blau +7 → +48, Helligkeit 64 → 105 von 255). **Nicht erreicht:** der Abend liest sich
  nicht klar als Flutlicht; in der Spielansicht sind die Figuren weiter klein. Baut auf Optik 2 auf (echte Figurenschatten ab der
  Handy-Stufe, Bandenwerbung, tiefere Quer-Kamera, `src/render/optik.js`). Zurück: `?optik=2` = Optik 2, `?optik=1` = Aussehen wie
  0.14.1, `?o3=-fell` = Optik 3 ohne das Stoff-Licht. Code in `src/render3/` (`stil.js` = Vorgaben an einer Stelle), Tests
  `tests/node/optik3.test.mjs`, `tests/o3_rauch.py` (Rauchtest im Browser: Menü, Start, Lichtwechsel, Tor-Wiederholung, Übung, Stufen,
  Drehen), `tests/o3_pruef.py` (Shader-Zusätze im Programm), `tests/live_pruefsummen.py`, Auftrag `pedidos/optik3-neubau.md`.
- **Spielspaß-Ideen + Verschönerung (29.11., Version 0.14.1)** – **Bonus-Stern** (ab 0:25 Spielzeit in der Hälfte vor dem blauen Tor; Ball
  hindurch → nächstes Tor binnen 20 s zählt doppelt, `?stern=0`), **Regel-Karten** (Goldener Ball: 25 s jedes Tor doppelt, 2. Halbzeit Bandentor ×2,
  `?regelkarten=0`), **Aufholen** (Orange 2 Tore hinten → Blau schwächer, Blau-Tore nie doppelt, `?aufholen=0`), Banner/Trickname/Abwurf-Leiste
  überlagern sich nicht mehr (`?trickplatz=0`). Grafik: Wolkenlücken mit blauem Himmel, wärmeres Licht, ziehende Wolkenschatten, Randlicht an den
  Leibchen, Herbstblätter, Wimpelketten, Staubwolke bei harten Schüssen, Lichtring beim Tor, Siegesfeuerwerk, Konfetti kürzer, Fan-Cam über der
  Bande – `?schoen=0` = alles aus, `?schoen=-blaetter,-wimpel` einzelne Teile aus. Bericht `BERICHT_spielspass-bandenkick-n2-umsetzen-grafik.md`.
- **Spielspaß-Prüfung (28.11., Version 0.13.1)** – drei Szenario-Gruppen (Einstieg, Kernschleife, Ende) mit echten Fingertipps, getrennte
  Vision-Richter (13 Punkte M1…D3): Ausgangswert 0,79 → 0,92. Repariert (nur Mechanik/Lesbarkeit): nach dem Abpfiff Knopf **„↻ Neues Spiel“**
  und „Sieg!/Niederlage/Unentschieden“ im Spielstand, Trainings-Karte ohne „Neuer Bestwert!“ bei 0 Treffern und ohne leere „()“
  (`?endknopf=0` = alt); Halbzeit/Restzeit im Spielstand 14 statt 12 px, lange Banner-Unterzeilen brechen im Hochformat um statt
  abgeschnitten zu werden (`?zeitgross=0` = alt). Tests `tests/spass/` (spieler.py, richter_mappe.py, werkzeug/banner_check.py),
  Bericht BERICHT_spielspass-bandenkick-n1.md.
- **n17 (Peter 22.11., Version 0.13.0)** – Peter: „Mitspieler sollen mehr in den freien Raum vors Tor laufen und kick button soll aus dem
  Mittelfeld mehr flanken und hoch passen anstatt aufs tor pfeffern. Und die großen aber unnötigen Meldungen zB GRÄTSCHE bitte abstellen.
  Und wenn der Ball sehr hoch in der Luft ist bitte einen kleinen weißen Punkt am Feld anzeigen wo er hinfallen wird.“
  Vordere Anspielstation sucht freie Plätze 3,5–7 m vor dem Tor und sprintet hin (Selbstspiel: Mitspieler vor dem Tor 29 → 41 % der
  Ballbesitzzeit, Tore gleich) `?vorstoss=0`; Ein-Knopf aus dem Mittelfeld (≥ 8 m vor der Grundlinie) = hoher Pass/Flanke, sobald ein
  Mitspieler anspielbar ist, Schuss nur bei Torchance ≥ 0,65 oder leerem Tor `?mfflanke=0`; keine Banner mehr für Grätsche, Kein freier
  Pass, Aus, Gefangen, Rückpass `?meldungen=1`; weißer Landepunkt bei Bällen mit Scheitel ≥ 3 m `?landepunkt=0`. Tests
  `tests/node/n17.test.mjs`, `n17_probe.mjs`, `tests/n17_bilder.py`.
- **n15 (14.–16.11., Version 0.11.0)** – ein Kick-Knopf, der immer auslöst (Druck → Ballaktion binnen 1,5 s 44 → 81 %), kein Torschuss aus der eigenen Hälfte,
  Ballführung/Annahme (Nachtrag 2), Anspielstation beim Tormann-Ball (Nachtrag 1), Grätsche nur, wenn sinnvoll (Nachtrag 5: Grätschen des
  gesteuerten Spielers 9,8 → 1,75 je Minute), Megaferse ohne Einblendung, Torschuss-Zeitlupe mit Rückblick auf den Schuss, zehn Skill-Moves (`?skills=0`), 22 Akrobatik-/Kampfsport-Kicks
  (`?akro2=0`), Einfach-Modus (`?easy=1`), Effet +28 % (`?effet2=0`), höhere Flanken (`?flankehoch=1`); alles zurück: `N15_AUS`. Peters
  Standardwerte magnet 3 / luft 1,1 (16.11.) bleiben. Details und Messungen: N15_BERICHT.md.
- **n14 Spielgefühl (13.11., Version 0.11.0)** – Peter 13.11.: „mach die pässe alle höher und schneller. Der Passknopf soll immer in den
  freien Raum richtung tor gehen, am rand gerne über bande. Ballmagnet zum ballabschirmen verstärken. Fallrückzieher und Kopfbälle härter
  machen. Spielfiguren bekommen kürzeren Torso. Wiederholungen sind noch weiter herausgezoomt“ + „viel mehr effet … auch pässen“.
  Hohe Pässe als Topspin-Lupfer (Scheitel +46 %, Tempo +28 %, Flug −12 %), Steilpass in den freien Raum, Abschirmen gegen Grätschen,
  Kopfball/Fallrückzieher härter, Effet × 1,9, kürzerer Rumpf, weitere Replays. Jeder Teil hat einen Regler (siehe URL-Schalter), alles
  zusammen wie 0.10.0: `?effet=18&passhoch=1&passtempo=1&passraum=0&schirm=1&luftwucht=1&replayweit=2&tierform=2`. Bericht: [`N14_BERICHT.md`](N14_BERICHT.md).
- **n13 Zufallsteams + Tiernamen (08.11., Version 0.10.0)** – Peter 07.11.: „Spielfiguren spielen bei jedem neuen Match
  zufällig in oranger oder blauer Mannschaft“, „Spieler heißen wie das Tier“. Bei jedem neuen Match (Spielen, Neues Spiel) mischt das
  Spiel die sechs Tiere: drei nach Orange, drei nach Blau; welches Tier du (Orange Mitte, stößt an) steuerst, ist auch zufällig.
  Halbzeit und Tor mischen nicht. Leibchenfarbe und Rückennummer folgen der Mannschaft, nicht dem Tier (Teddy kann Blau tragen) –
  umgefärbt zur Laufzeit (Farbe + Nummern-Textur), ohne Neuladen und ohne Shader-Neukompilieren. Beim Anpfiff stand kurz „Du bist
  Fuchs“ mit der Aufstellung (seit 27.12. „Dein Team“). Namen: Torschütze in der Tor-Einblendung („Fuchs · Orange · 86 km/h“), Wiederholung („Teddy · Volley ·
  108 km/h“), Fan-Edit-Einblendung und Namensschild („PANDA (DU)“). Mit `?figuren=menschen` bleiben die alten Namen. Ein Online-Modus
  existiert im Spiel nicht, daher entfällt das Mitschicken der Verteilung. `?zufallsteams=0` = feste Besetzung, `?seed=` = reproduzierbar.
- **n13 Schusskegel + Spektakel (08.11., Version 0.9.5)** – Peter 07.11.: „Vollspann und Innenrist Außenrist können nur max 120
  Grad vom Tor abgefeuert werden. Alles andere kann zum Beispiel eine ‚Megaferse' oder ein skripted lofted pass zu einem besser postierten
  Mitspieler sein … Generell alles bitte comichaft spektakulärer“ und „wenn man verkehrt zum Tor steht … jongliertrick … danach
  Fallrückzieher (Rivaldo mäßig)“. Auslegung: Winkel zwischen Lauf- (ab 1,5 m/s) bzw. Blickrichtung und der Richtung zur Tormitte. Im
  Kegel ±60° schießt der Tipp wie bisher. Außerhalb wählt er automatisch: **Lupfer-Pass** zu einem freien Mitspieler höchstens 9 m vor
  dem Tor (nur über einen sicheren hohen Passweg), der den Ball direkt aus der Luft nimmt („WUMMS!“); mit dem **Rücken zum Tor**
  (≥ 120°), wenn kein Gegner vor dem Treffpunkt da wäre (seine echte Antrittskurve gemessen; der Tormann im Torraum zählt nicht), den
  **Jonglier-Fallrückzieher**: Fußspitze lupft den Ball senkrecht auf 2,2 m, nach 1,1 s Fallrückzieher über den Kopf aufs Tor, liegen,
  aufrappeln („FALLRÜCKZIEHER!“, selten „RIVALDO!“); ist ein Gegner zu nah, die **Megaferse** (Fersenschuss rückwärts mit 27 statt
  ≤ 19 m/s, „MEGAFERSE!“); sonst (Tor seitlich, niemand besser postiert) dreht er sich blitzschnell zum Tor und schießt normal. Erobert
  ein Gegner den hochgelupften Ball, bricht der Trick sauber ab. Torquote je Versuch gegen den Tormann (Szenen-Probe): Fallrückzieher
  ≈ 26–31 % wie ein Schuss im Kegel (23–26 %), Megaferse ≈ 20 %, Lupfer → Direktabnahme ≈ 23–27 % – der Tormann ist vom Trick kurz
  (0,12 s) überrascht. Comic: große Einblendung mit Speed-Linien, kurze Zeitlupe mit Zoom genau im Trefferpunkt (auch wenn die
  Action-Momente aus sind), „Blitze reduzieren“ = ohne Linien und ohne Ruck. Bots: Megaferse ≈ 5 je Spiel, Lupfer ≈ 1 je Spiel; den
  Fallrückzieher wählen sie selten (mit dem Rücken zum Tor stehen sie fast immer unter Druck). Selbstspiel: Tore/Spiel 20,1 → 19,3,
  Pass-Abfangquote 8,5 → 8,9 % (Streuung). Fotos: `tests/shots/fallrueck/`, `tests/shots/n13/spektakel_quer.jpg`.
- **n13 Tiere noch niedlicher (08.11., Version 0.9.4)** – Peter 07.11.: „mach die Proportionen der Tiere noch niedlicher“.
  Zweite Stufe Kindchenschema für alle sechs Tiere (und die Zuschauer, die aus denselben Figuren entstehen; Trainingspuppe Kopf × 1,2):
  Kopf × 1,3 statt 1,11 (Volumen ≈ doppelt so groß wie 0.7.0), Ärmchen und Beinchen × 0,62 statt 0,75 und etwas dicker, rundes
  Bäuchlein, Knopfaugen × 1,45 und tiefer im Gesicht, Schnauze kürzer, Pfoten und Tatzen runder. Nur Optik: Spielphysik und Hitboxen
  unverändert. Damit die Tatzen beim Laufen nicht gleiten, hat der Laufzyklus einen eigenen Schrittfaktor (0,71); der gehaltene Ball
  liegt näher an den kürzeren Ärmchen, beim Seitfallzieher kippt die Hüfte tiefer an den Ball. Gleichzeitig gleich viele Dreiecke und
  Dateigröße. `?tierform=1` = 0.9.1, `?tierform=0` = 0.7.0. Vorher/Nachher: `tests/shots/n13/tiere_vorher_nachher.jpg`.
- **n13 Spielgefühl (08.11., Version 0.9.3)** – Peter 07.11.: „replayzoom weiter entfernt. Fancam default aus. Actionszenen
  default aus. Ballmagnet noch stärker. Schwerkraft etwas senken“. (1) Kontakt-Zoom und Fan-Edit-Makro doppelt so weit weg, Blick
  zur Körpermitte – Schütze und Ball ganz im Bild (`?replayweit=1` = alt). (2) Tor-Wiederholung standardmäßig „Normal“ ohne Fan-Cam
  (Einschlag in TV-Zeitlupe), Fan-Edit im Pause-Menü bzw. `?fancam=1`. (3) Action-Momente standardmäßig aus (Pause-Menü, `?action=1`).
  (4) Magnet: Ursachen gemessen – ¾ der Ballverluste im Zweikampf, davon viele, weil der Ball etwas weiter (> 0,9 m) bzw. schneller
  vorgelegt war, und ein Viertel aller Verluste waren Tormänner, die den Ball vom Fuß des Dribblers griffen. Jetzt schirmt der
  Führende bis 1,3 m vor dem Fuß und bei schnelleren Vorlagen ab, und der Tormann greift höchstens nach 0,8 s in einen Ball am Fuß.
  Die Feder selbst bleibt (stärker machte den Slalom langsamer). Bot-Spiele (48 × 2 × 4 min): Ballverluste beim Führen 1,29 → 1,02
  je Spielminute (−21 %), je Minute Ball am Fuß −33 %; Grätschen mit Ballgewinn 7,9 → 8,1 je Spiel; Slalom-Parcours gleich
  (8,33 s). (5) Schwerkraft 8,8 statt 9,81 m/s² für Ball und Sprünge, alle Planer/Bots/Effekte rechnen mit `?g=`. Hohe Bot-Pässe
  fliegen dadurch länger – Bots passen etwas vorsichtiger (`botSicher` 0,015): Pässe kommen an 84 → 89 %, abgefangen 15 → 9 %,
  hohe Pässe beim Mitspieler in Volley-/Brust-/Kopfhöhe 70 → 77 %, dafür 54 → 45 Pässe je Spiel; Tore je Schuss 31 → 31 %.
  Dazu: Netze greifen auch ohne Dach an den Fugen übereinander (800 harte Eckschüsse: 15 → 0 draußen). Spielgefühl-Messungen
  (Bot-Probes, Pass-/Eck-Tests) laufen wieder im Standard-Käfig ohne Dach.
- **n13 Gummiwände (08.11., Version 0.9.2)** – Peter 07.11.: „Torwarte pfeffern ständig ins Aus. Mach einfach unsichtbare
  Gummiwände seitlich und oberhalb.“ Ohne Dach verlängern unsichtbare, elastische Wände Bande und Netz bis 12 m, darüber eine
  unsichtbare Decke (Stoßzahl 0,65, kaum Griff: Effet bleibt zu gut der Hälfte – nicht bremsen wie das alte Dachnetz). Dazu landet
  der Abschlag des Tormanns am Ziel (Tempo nach der Weite statt immer 21 m/s). 12 Bot-Spiele (2 × 4 min) ohne → mit: Aus-Bälle
  30,8 → 0 je Spiel, Abwürfe/Abschläge ins Aus 15,9 → 0 %, Unterbrechungen 4,9 → 2,0 je Minute, Tore/Schuss 33 → 31 % (Streuung),
  höchster Ball 8,6 m (die Decke trifft fast nie jemand). Abgefangene Abwürfe 8,3 % (mit Dach früher 8,5 %). `?gummi=0` = alt.
- **n12 Mitnahme (05.11., Version 0.9.1)** – Peter: „der schöne Laufpass an die Spitze … prallt an ihm nach hinten ab“. Der
  laufende Empfänger eines Passes legt den Ball jetzt mit der ersten Berührung (Kopf, Brust, Oberschenkel oder Fuß, auch wenn der Ball
  von hinten an den Körper kommt) in seine Laufrichtung vor. Szene „Laufpass in die Spitze“: Ball danach hinter dem Empfänger
  76 → 0 % (hoch) bzw. 43 → 0 % (flach). Steht er, bleibt alles wie bisher; Bälle vom Gegner prallen weiter ab. `?mitnahme=0` = 0.9.0.
  Bericht: [`N12_MITNAHME_BERICHT.md`](N12_MITNAHME_BERICHT.md).
- **n11 Akrobatik (05.11., Version 0.9.0)** – Ball springt höher, Spieler springen bis 1,0 m, viel mehr Effet; Schuss- und
  Pass-Knopf vollautomatisch (1 Tipp: Erfolg zuerst, dann das Spektakulärste), Pässe immer hoch und nur über freie Wege
  (Mensch-Pässe abgefangen 16 → 7 %), Salto-Hacke und Hackenschuss, Füße treffen den Ball mit dem passenden Körperteil
  (Gelenkgrenzen in `src/render/gelenke.js`). `?akro=0` = 0.8.0. Bericht: [`N11_AKROBATIK_BERICHT.md`](N11_AKROBATIK_BERICHT.md).
- **n10 Magnet, Pässe, Kindchenschema (05.11., Version 0.8.0)** – Ballmagnet 2,4 (Ball enger vor dem Fuß, schärferes
  Abschirmen; Ballverluste beim Führen −11 %), Pässe 13,5 m/s (flache Pässe schärfer, kommen etwas öfter an), Kuscheltiere mit
  größerem Kopf und kürzeren Armen/Beinen (nur Optik). `?magnet=1.8`, `?pass=10.5`, `?tierform=0` = 0.7.0. Bericht: [`N10_BERICHT.md`](N10_BERICHT.md).
- **n9 Kuscheltiere (01.11., Version 0.7.0)** – alle Menschen (Spieler, Tormann, Zuschauer, Trainingspuppe) sind
  Kuscheltiere: Teddy, Fuchs, Katze gegen Hase, Panda, Elefant, selbst gebaut auf den Rocketbox-Skeletten (alle Bewegungen,
  Fuß-IK, Schuss und Tormann-Posen wie bisher). Plüsch-Shader mit Sheen-Näherung, Nähten und Knopfaugen; Figuren-Download
  1,7 MB → 0,6 MB, 2 statt 3 Draw-Calls je Figur. `?figuren=menschen` = altes Aussehen. Bericht: [`N9_KUSCHELTIERE_BERICHT.md`](N9_KUSCHELTIERE_BERICHT.md).
- **n8 Etappe 2 (27.10., Version 0.6.2)** – Pässe „gehen irgendwohin“: Reaktionszeit für den Gegner, Bots lesen Pässe mit
  Verzögerung, Stick bildschirmtreu, Richtungstreue, Empfänger-Treue – gezielte Pässe im Spiel 15 → 35–40 %. Bericht: [`N8_BERICHT.md`](N8_BERICHT.md).
- **n8 Etappe 1 (27.10., Version 0.6.1)** – Peter 26.10.: Halbzeit 2 statt 4 min, Lauftempo 7,0 statt 6,0 m/s (Antritt wächst mit),
  Schuss-/Pass-Knopf 128/104 px statt 100/80, ⇄-Knopf weg (Spielerwechsel automatisch, belegt). Bericht: [`N8_BERICHT.md`](N8_BERICHT.md).
- **n7 Abschluss (26.10., Version 0.6.0)** – Endmessung aller Vorlagen-Etappen, Gesamttabelle Ziel/vorher/nachher, alle Regler und
  Handy-Testhinweise in [`N7_VORLAGEN_BERICHT.md`](N7_VORLAGEN_BERICHT.md).
- **n7 Vorlagen E5 Eck-Schrägen (26.10., Version 0.5.5)** – die Käfig-Ecken sind 1,5 m abgeschrägt (Bande, Netz, Gestell): der Ball
  springt aus der Ecke zurück ins Feld, Ballkontakte in den Ecken −39 %.
- **n7 Vorlagen E4 Kinder-Steuerung (26.10., Version 0.5.4)** – nach dem Spielerwechsel kein Ruck mehr (0,3 s Übergang vom Schwung
  zum Stick); Stick-Ruhe gegen Daumen-Zittern gemessen ohne Nutzen und träger → nur Regler `?stickruhe=0.1`.
- **n7 Vorlagen E3 Traumpass und Geben und Gehen (20.10., Version 0.5.3)** – Pass auf einen freien Mitspieler bis 7 m vor dem Tor:
  goldener Ring + goldene Ballspur, Direktschuss besser und härter (Tore danach 42 %); nach dem Pass läuft der Passgeber in die
  Tiefe (Doppelpässe 20,6 → 24,4 je Spiel).
- **n7 Vorlagen E2 Nachdrall (20.10., Version 0.5.2)** – gleich nach dem Schuss den Stick zur Seite: der Ball zieht über echten
  Drall eine Kurve (15-m-Schuss ≈ 1,5 m), zurück = steigt, vor = senkt sich; Bots je Stufe 5/15/30 % der Schüsse.
- **n7 Vorlagen E1 Tormann (20.10., Version 0.5.1)** – Tormann-Müdigkeit (Paraden kosten Energie, müde fängt er mittlere Bälle
  seltener und steht langsamer auf, die Handschuhe leuchten schwächer; gute Tormänner haben mehr Kondition), Stellung Richtung
  Winkelhalbierende, Herauslaufen 1 gegen 1 (vereitelt Stufe 2: 38 → 63 %) mit Blocken außerhalb des Torraums, Stolpern bei
  Hebern. Dazu behoben: ein Pass galt als „unterwegs“, solange der Passgeber den Ball zufällig weiter berührte (Ball klemmte an
  der Bande). Bericht: [`N7_VORLAGEN_BERICHT.md`](N7_VORLAGEN_BERICHT.md).
- **n7 Etappe 0 (14.10./18.10., Version 0.5.0)** – kein Sprint (ein Lauftempo 6,0 m/s), Ballbesitz mit Magnet 1,8 und Abschirmen,
  Tormann klatscht scharfe Schüsse ab (Nachschuss-Tore 3–8 % → 24–28 % aller Tore). Bericht: [`N7_VORLAGEN_BERICHT.md`](N7_VORLAGEN_BERICHT.md).
- **n6 Fan-Edit und Action-Momente (10.10., Version 0.4.0)** – Peters Wünsche vom 09.10.: Die Tor-Wiederholung ist jetzt ein
  überdrehter TikTok-Fan-Edit (≈ 7 s, Schnitte auf einem stummen 128-BPM-Takt, Vorgriff „WARTE AB 👀“, Zeitlupe am Kontakt,
  derselbe Schuss aus drei Winkeln, Standbild mit Kontur, Jubel, große Texte, km/h-Zähler, Emojis, Teal/Orange) – Hochformat
  zuerst, „Clip im Hochformat“ auch auf Querformat, „Clip nochmal“, „Blitze reduzieren“; die ruhige Wiederholung bleibt als
  „Klassisch“; nach dem Abpfiff „🏆 Tor des Spiels“. Live im Spiel: **Action-Momente** (Zoom-Punch, Speed-Ramp mit Rückblick, Bullet-Time) bei harten Schüssen,
  Hechtsprüngen, Paraden, Grätschen – Aus/Selten/Oft. Bericht: [`N6_FANEDIT_BERICHT.md`](N6_FANEDIT_BERICHT.md).
- **n5 flüssig (09.10., 0.3.0)** – weiche Figuren und ruckelfreie Wiederholung ([`FLUESSIG_BERICHT.md`](FLUESSIG_BERICHT.md)).
- **Technik n4 (08.10.)** – „wie FIFA bei flüssiger Webapp-Leistung“: Fernseh-Farben, Kontaktschatten unter Spielern und
  Ball, Bloom am Flutlicht, Tiefenschärfe in der Tor-Wiederholung, Fuß-IK (Fuß trifft den Ball, keine Füße im Rasen),
  Schattenkarte folgt dem Bild, Qualitäts-Autopilot auf- und abwärts. p95 je Stufe gleich oder besser, Replay −55 %,
  Ladegröße +0,11 MB. Bericht und Collagen: [`TECHNIK_BERICHT.md`](TECHNIK_BERICHT.md). A/B: `?kino=0`, `?ik=0`, `?autopilot=0`.
- **Verschönerung (06.10.)** – Peters Wunsch vom 05.10. („mehr Details und Eye Candy“, ressourcenschonend): Licht und Rasen,
  Anlage mit Herbstbäumen, Flutlichtmasten und Vereinsheim, 22 jubelnde Zuschauer, Konfetti, Ballspur, Rasenfetzen,
  Rückennummern, Abend mit Flutlicht. Bild-Arbeit p95 höchstens +5 %, Stufe 0 gleich, Ladegröße +39 KB. Bericht und Collagen:
  [`DEKO_BERICHT.md`](DEKO_BERICHT.md). A/B: `?deko=0`, `?licht=tag|abend`.
- **Nacht 2e (04.10.)** – Peters Wünsche vom 03.10.: alle Sounds raus (Spiel ist stumm), Tormann wirft nach ~1 s ab (Median
  3,4 → 1,1 s, spätestens 2 s, Zeitregel 3 s), kein Rückpass (Tormann kein Empfänger, keine Hände nach Mitspieler-Pass),
  Passsystem repariert (Pässe bei freiem Weg: stehend 59 → 92 %, laufend 26 → 88 %, Sprint 29 → 83 %; Bot-Pässe 33 → 60 %).
  Details und Ursachen: [`NACHT2E_BERICHT.md`](NACHT2E_BERICHT.md). A/B: `?halten=0`, `?rueckpass=1`, `?passfix=0`.
- Nacht 2d: Wucht, Magnet, Hechten, Fallrückzieher, Tor-Wiederholung ([`NACHT2D_BERICHT.md`](NACHT2D_BERICHT.md)); Nacht 2c:
  Spielgefühl für Kinderhände; Nacht 2b: Ballgefühl; Nacht 2: 3 gegen 3; Nacht 1: Käfig und Physik (jeweils `NACHT*_BERICHT.md`).

## Credits
- **Himmel/Licht:** „Suburban Football Field“ von Grzegorz Wronkowski, Poly Haven, CC0.
- **Rasen-Texturen:** Grass004 und Grass005, ambientCG, CC0 (Kunstrasen umgefärbt, Faser-Normalmap selbst erzeugt).
- **Kuscheltiere:** eigene Arbeit (MIT), gebaut auf den Skeletten der Rocketbox-Avatare.
- **Bewegungen, Skelette, Menschen (`?figuren=menschen`):** Microsoft Rocketbox Avatar Library (MIT, © 2020 Microsoft) – Sports_Male_02/03/04,
  Sports_Female_02, Male_Adult_10, Female_Adult_12 und 16 Bewegungen je Geschlecht.
- **Bibliothek:** three.js (MIT), meshoptimizer-Decoder (MIT).
- **Physik-Quellen:** Hong & Asai 2014; Asai et al. 2007; Goff & Carré 2009/2010; Cross 2002; FIFA Quality Programme
  for Football Turf (Handbook of Test Methods 2015, Test Manual 2024).

Details: [`LICENSES.md`](LICENSES.md). Code, Käfig, Ball, Leibchen, Posen, Physik, Bots: eigene Arbeit (MIT). Verschönerung
(Bäume, Anlage, Konfetti, Flutlicht, Abendhimmel): eigene Arbeit, zur Laufzeit gemalt; die Zuschauer werden aus den
Kuscheltieren gerendert (mit `?figuren=menschen` aus den Rocketbox-Menschen).
Keine Vereins- oder Markenlogos, keine echten Spielernamen.
