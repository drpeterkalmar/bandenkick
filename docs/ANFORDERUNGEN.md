# Anforderungen (Peters Wünsche und ihr Stand)

Angelegt 27.12.2026 mit den berührten Regeln und den Wünschen seit 0.35; wächst je Version mit. Status ändert nur ein Wunsch von Peter,
nie ein roter Test. Tests ohne Pfad liegen in `tests/node/<name>.test.mjs`.

| Nr | Wunsch (Wortlaut, Datum) | gilt ab | Status | Test |
|---|---|---|---|---|
| A01 | „Bei Bandenkick wird es Zeit für einen guten Sound“ (23.12.) | 0.24 | gilt | `ton` |
| A02 | „Bitte Lautstärke regler“ (27.12.) | 0.37 | gilt | `ton`, `tests/lautstaerke.py` |
| A03 | Quietschen bei Körpertreffern (eigene Zutat zu A01) | 0.24 | widerrufen (27.12.: „Baby Quietschspielzeug … Bitte entfernen“) | `ton` (Weg-Test) |
| A04 | „alle Highlights abspielen … am besten alle Paraden und Tore“ (23.12.) | 0.23 | gilt, eingeschränkt durch A05 und A07 | `torliste` |
| A05 | „Parade-Replays nur wenn Goaltender den Ball abklatscht“ (25.12.) | 0.29 | gilt | `paradenserie` |
| A06 | „Mehrere aufeinanderfolgende Paraden als 1 Highlight“, „Und auch paraden und pfosten“ (26.12.) | 0.34 | gilt | `paradenserie` |
| A07 | „Keine Parade bei den Highlights … die … zu einem Tor führt“ (27.12.) | 0.37 | gilt | `paradenserie` |
| A08 | „Du bist Fuchs“ zum Anstoß (eigene Zutat zu „Spieler heißen wie das Tier“, 07.11.) | 0.10 | ersetzt durch A09 | – |
| A09 | „‚Du bist Elefant‘ usw beim Anstoß ist irreführend“ (27.12.) | 0.37 | gilt | `tests/lautstaerke.py` |
| A10 | „Und bitte auch aufholboost in der ersten hz“ (26.12.) | 0.35 | gilt | `w2612k` |
| A11 | „ein genialer Sonntagsschuss der ‚zufällig‘ unhaltbar ist“ (26.12.) | 0.35 | gilt | `w2612k` |
| A12 | „Die Mittelauflage klappt für den Gegner nicht gut“ (26.12.) | 0.35 | gilt | `w2612k` |
| A13 | „Die gegner legen sich beim ersten Ballkontakt den Ball soweit vor“ (26.12.) | 0.35 | gilt | `ballverluste` |
| A14 | „gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“ (26.12.) | 0.35 | gilt bei Zerstörung an (A18) | `w2612k` |
| A15 | „verschiedene schwierigkeitslevel und situative gegnerstrategien“ (26.12.) | 0.36 | gilt | `karriere`, `tests/freund_bilder.py` |
| A16 | „managermodus mit ligasystem und champions league“ (26.12.) | 0.36 | gilt | `karriere`, `tests/karriere_bilder.py` |
| A17 | „verschiedene stadien“, „mach den Mars daraus, mehr Schwerkraft“ (26.12.) | 0.36 | gilt | `stadien` |
| A18 | „destruction mode … als extra option im exibition mode oder als special event im carreer mode“ (26.12.) | 0.36 | gilt | `tests/freund_bilder.py` |
| A19 | „Wo training, Management? Stadion? Sponsoren? Transfers? Usw“ (27.12., Umbau freigegeben mit „Ja“) | 0.38 | gilt | `karriere`, `kader`, `tests/karriere_bilder.py`, `tests/manager_bilder.py` |
| A20 | „Du stellst auf und merkst den Unterschied im Spiel“ (Vorschlag zu A19, freigegeben 27.12.) | 0.38 | gilt | `kader` |
| A21 | „man sieht den Ausbau im Spiel“ (Vorschlag zu A19, freigegeben 27.12.) | 0.38 | gilt | `tests/ausbau_bilder.py` |
| A22 | „Dein jetziger Verein bliebe erhalten“ (Zusage zu A19) | 0.38 | gilt | `karriere` (Spielstand aus 0.37), `tests/karriere_bilder.py` |
| A23 | „Und räum die menüs auf“ (27.12.) | 0.38 | gilt | `tests/manager_bilder.py`, `tests/w8_farben.py`, `tests/w3_rauch.py` |
| A24 | Training mit Sternen, Reiter unter der Spielkarte (eigene Zutat zu A16) | 0.36 | ersetzt durch A19 | – |
| A25 | „Der Verein könnte Einkommen zusätzlich zu Sponsoren und Eintrittskarten durch online-Zuschauerabos generieren“ (27.12., freigegeben mit „Ja“) | 0.39 | gilt | `karriere`, `tests/tv_bilder.py` |
| A26 | Kamera als vierter Ausbau, im Spiel sichtbar; Preis wählbar; je Spiel etwa die Hälfte eines Heimspiels (Vorschlag zu A25, freigegeben 27.12.) | 0.39 | gilt | `karriere`, `tests/ausbau_bilder.py`, `tests/tv_bilder.py` |
| A27 | „Bandenkick liga spiele simulieren mit gewinnwahrwcheinlichkeit entweder quicksim oder langsamere sim mit Möglichkeit ins spiel einund auszusteigen“ (28.12., freigegeben mit „Ja“) | 0.40 | gilt | `ligasim`, `tests/ligasim_bilder.py` |
| A28 | Prozente an echte Computerspiele angeglichen; beim Zuschauen keine Aufholhilfe; Taler, Abos, Müdigkeit und Tabelle zählen in allen drei Varianten gleich (Zusage zu A27) | 0.40 | gilt | `ligasim`, `tests/node/ligasim_kontrolle.mjs` |
| A29 | „bandenkick wäre eine gesamtstärke jedes spielers (durchschnitt) interessant“ (28.12., freigegeben mit „bauen“): große Zahl je Tier in Kabine, Training und Transfers; in der Kabine für den gewählten Platz | 0.41 | gilt | `staerke`, `tests/staerke_bilder.py` |
| A30 | Mannschaftsstärke samt Müdigkeit in der Kabine, beide Mannschaften im Vergleich auf der Spielkarte; reine Anzeige, das Spiel bleibt gleich (Zusage zu A29) | 0.41 | gilt | `staerke`, `tests/staerke_bilder.py` |
| A31 | „Ich würde keine Remis machen […] 30s Verlängerung und dann penalty schießen, ein Sieg bringt dann nir 2 Punkte und für den Verlierer 1 Punkt ähnlich zum Hockey“ (28.12., freigegeben mit „Ja“ 29.12.); alte Remis behalten je 1 Punkt, Freundschaftsspiele bleiben | 0.42 | gilt | `verl`, `karriere`, `ligasim` |
| A32 | „schau dass die Spielfiguren auch wirklich den Ball berühren, manchmal ist der Kopf oder der Fuß meterweit daneben beim Schuss oder pass“ (29.12.); nur im Bild, Spielverhalten bleibt | 0.42 | zurückgenommen in 0.42.1 (A34); neuer Versuch nur, wenn der gezeichnete Ball der echte bleibt | `tests/node/kontakt_probe.mjs` misst |
| A33 | „ich sehe manche Tricks noch nicht ausgeführt, die Tricks müssen auch nicht beschrieben werden“ (29.12.): jeder Trick mit eigener Fußarbeit am Ball, eigene Figur spielt reihum alle, kein Trick- und Techniktext | 0.42 | nur „kein Trick- und Techniktext“ gilt, Fußarbeit und Reihenfolge zurückgenommen in 0.42.1 (A34) | – |
| A34 | „der ball klebt danach noch für eine Zeit am Spieler und fliegt dann wie am Gummiband weg. Bitte das Gameplay rückgängig machen auf den vorigen Stand“ (31.12.): der gezeichnete Ball ist immer der echte Ball, er wartet nie und wird nie nachgezogen | 0.42.1 | gilt | `ballbild_weg` |
| A35 | „Mach die Halbzeit kürzer (1min)“ (31.12.): 2 × 1 min statt 2 × 1,5 min, überall; Siegchance und Schnell-Ergebnis rechnen mit derselben Dauer | 0.43 | gilt | `ligasim`, `seitenwechsel` |
| A36 | „Torwart soll nicht seitlich neben seinem Tor rauslaufen sondern in der Linie zwischen Ball und Tor bleiben“ (31.12.): gilt im laufenden Spiel für alle Tormänner, Penalty-Schießen unverändert | 0.44 | gilt | `tormannlinie` |
| A37 | „Mehr Statistiken zu allen Ligen, Spielern und Mannschaften - alles was die Daten hergeben“, „Orientiere dich hier an bekannten Fußballmanager Simulationen“ (31.12.): Statistikzentrum mit Ligen, Vereinen, Spielern, Chronik und Spielbericht | 0.45 | gilt | `statistik`, `tests/statistik_bilder.py` |
| A38 | „Vereinsstärke (stärkste Aufstellung) anzeigen“ (31.12.): beste mögliche Aufstellung, ausgeruht; in Kabine, Tabelle „Stärke“, Vereinsliste und Vereinsseite, auch für die anderen Vereine | 0.46 | gilt | `namen`, `staerke` |
| A39 | „Spieler abwechslungsreicher machen (Farbe, Augen, Frisur)“ (31.12.): Fellfarbe, Augenton und -form, Frisur, Brille und Brauen je Spieler; in der Karriere behält jedes Tier sein Aussehen. Augen bleiben dunkle Knopfaugen (24.12.) | 0.46 | gilt | `russ`, `tests/namen_bilder.py` |
| A40 | „Spieler ansengen bei Explosionsspiele“ (31.12.): Ruß, Glut und Rauch an Spielern in der Druckwelle, nur in Spielen mit Zerstörung, bleibt bis Spielende | 0.46 | gilt | `russ`, `tests/namen_bilder.py` |
| A41 | „Cool wäre wenn man alle Namen editieren könnte (Spieler und Vereine , nicht nur eigene)“ (31.12.): alle Vereine und Spieler umbenennbar, leer = Originalname | 0.46 | gilt | `namen`, `tests/namen_bilder.py` |
| A42 | „Und Vereinsfarben editierbar“ (31.12.): jeder Verein der Karriere hat eine Farbe, eigene und fremde änderbar (acht geprüfte Farben, kein Grün wegen des Rasens). Die eigene Farbe bleibt immer, zu ähnliche Gegner weichen aus | 0.47 | gilt | `vereinsfarben`, `tests/farben_bilder.py` |
| A43 | „Den Namen der Torschützen der Gegner scheinen nicht auf“, „Haben die Gegenspieler keine eigenen Namen?“ (31.12.): Gegner tragen in der Karriere im Spiel, in der Torliste und in der Statistik ihren eigenen Namen | 0.48 | gilt | `statistik`, `tests/statistik_bilder.py` |
| A44 | „ewige Rekorde zB ewige Torschützenliste, bester Torwart sowohl vereinsintern als auch in der Liga“, „Spieler Vergleich über die gesamte Liga ZB wer die genausten Pässe oder die härtesten Schüsse hat“ (31.12.): Bestenlisten aller Ligaspieler für Saison, ewig und alle Ligen, Torhüter-Wertung, ewige Ligarekorde | 0.48 | gilt | `statistik`, `tests/statistik_bilder.py` |
| A45 | „Publikum bitte auch abwechslungsreicher gestalten“ (31.12.): acht Tiere in drei Ausführungen mit Mützen, Schals, Leibchen und Frisuren, Fanartikel in den Farben beider Mannschaften | 0.48 | gilt | `zuschauer` |
| A46 | „Wobei eigentlich ist die zielmarkierubg ganz gut. Vielleicht kannst du sie halbtransparwnt machen“ (31.12., hebt „zu prominent … rückgängig“ auf): Punkt mit Rand und Ring wie in 0.48.0, aber mit halber Deckkraft | 0.48.2 | gilt | – |
| A47 | „Innen Rist und Außen Rist sind manchmal vertauscht“, „Innen und außenrist sind immer noch vertauscht“ (31.12.): Fuß, Name, Drall und Richtung passen zusammen, und die gezeichnete Figur trifft mit genau diesem Bein; Innenrist mit den Zehen nach außen, Außenrist mit den Zehen nach innen | 0.49 | gilt | `rist`, `technique` |
| A48 | „mach die Skill Unterschiede dramatischer“, „die besseren spieler einfach mehr boosten … nicht die Schwächen schwächer“ (31.12.): größerer Bonus nur nach oben, auch für starke Gegner | 0.49 | gilt | `staerke` |
| A49 | „Die npcs sollten öfter aufs Tor schießen“ (31.12.): Computerspieler schießen deutlich öfter (`botSchuss`) | 0.49 | gilt | `kluft_probe` |
| A50 | „etwas mehr zeit zum aufstehen und neu reagieren“, „Die Salto Hacke ist nur ein halber Salto“ (31.12.): nach Akrobatik rund 1,5 s liegen, aufstehen, dann erst reagieren; Salto-Hacke mit voller Drehung | 0.49 | gilt | `air`, `salto` |
| A51 | „im Pause Menü die Taktik der eigenen Mannschaft schnell umstellen“ (31.12.): ein Tipp, gilt sofort | 0.49 | gilt | – |
| A52 | „Zu Spielbeginn … Präsentation der Mannschaften schön mit dem Starspieler und seinen Statistiken“ (31.12.): 7 s oder bis zum Tippen | 0.49 | gilt | `vorstellung` |
| A53 | „Beste Aufstellung soll ermüdete Spieler weniger berücksichtigen“ (31.12.): Müdigkeit zählt in Gesamtstärke und Auswahl | 0.49 | gilt | `kader` |
| A54 | „toll wenn man hier gleich ein torreplay bekommt wenn man auf ein tor auf der liste tippt“ (31.12.): Im Spielbericht der Karriere spielt ein Tipp auf ein Tor dessen Wiederholung, danach steht wieder der Bericht da | 0.49 | gilt | `berichttor_bilder.py` |
| A55 | „xG wären noch interessant“ (31.12.), „Ok bau mal“ (1.1.): erwartete Tore im Spielbericht beider Mannschaften, Chance bei Toren, Liga-Listen und verhinderte Tore der Torhüter | 0.50 | gilt | `xg`, `statistik_bilder.py` |
| A56 | „Kannst du die Figuren irgendwer weniger steif und unbeweglich machen?“ (1.1.): Rumpf, Schultern und Arme arbeiten im Stand, Lauf und Schuss sichtbar mit, Beine und Ballkontakt unverändert | 0.51 | gilt | `gelenke`, `figur5`, `beweg_bilder.py` |
| A57 | „Mach den Fußball nur optisch etwas größer“, „Mach ihn gleich doppelt so groß“, „Stell Ballgröße auf 1,5“ (1.1.): gezeichneter Ball 1,5-fach, Physik unverändert | 0.52 | gilt | `ballbild_weg`, Bildvergleich |
| A58 | „Bau noch ein paar bekannte Siegestänze ein (linedance, makarena, gangnam style usw)“ (1.1.): acht bekannte Tänze, jede Feier beginnt mit einem davon | 0.53 | gilt | `siegtanz`, `siegtanz_bilder.py` |
| A59 | „mach das Publikum besser es sieht von oben scherenschnittartig aus“ (1.1.): Zuschauer wirken auch von schräg oben räumlich | 0.53 | gilt | `zuschauer`, `publikum_bilder.py` |
| A60 | „Tw wirft sich 1:1 zu früh hin und stürmt oft aus seinem Torraum und bleibt dann meist nutzlos vor dem Stürmer stehen“ (1.1.): kein Hechtsprung, solange der Gegner den Ball führt; gegen ihn bleibt er im Torraum und greift zu; die Steuerung wechselt im Feldspiel nicht mehr automatisch auf den Tormann | 0.54 | gilt | `tormann11` |
| A61 | „der tw soll bei einer parade nicht dem schuss entgegenspringen … Wenn er hechtet dann fast immer seitlich zu dem Punkt wo der Ball ins Tor treffen wird“ (1.1.): Sprung entlang der Torlinie, Körper liegt quer dazu | 0.54 | gilt | `tormann11`, `hecht` |
| A62 | 02.01.2027: Landung nach dem Hechtsprung richten, damit der Tormann sauber am Rasen liegt (nicht schwebt, nicht einsinkt) | 0.54.1 | gilt | `hecht` |
| A63 | 02.01.2027: Tormann am Boden lockerer, mit ausgestreckten Armen zum Ball und einem angewinkelten Knie | 0.54.2 | gilt | `hecht` |
| A64 | „Meinetwegen können auch 4 Pinguine am Platz stehen“ (2.1.): gleiche Tierarten dürfen zusammen spielen, beim Einwechseln geht nur das Tier auf dem angetippten Platz | 0.55 | gilt | `staerke`, `namen`, `gleiche_tiere_bilder.py` |
| A65 | „Bitte Leibchen reparieren und die Accessoires, frisuren und fellfarben abwechslungsreicher machen“ (2.1.): kein Fell durch den Stoff; Hüte, Halsschmuck, Fellmuster, mehr Frisuren und Farben | 0.56 | gilt | `torso`, `leibchen_sicht.mjs`, `russ` |
| A66 | „Pässe … gehen jetzt weit über den Ziel Spieler hinaus und stehen ewig in der Luft“ (2.1.): Pässe werden immer mit der Physik des gespielten Platzes geplant, egal welcher Platz vorher dran war | 0.56.1 | gilt | `passplatz` |
| A67 | „Bitte die npc sonntagsschüsse nicht an der Mittellinie ohne Torparadeversuch abfeuern … eher im letzten spielfelddrittel mit tw hechten“ (2.1.): Sonntagsschuss nur aus dem letzten Drittel, der Tormann hechtet immer zur richtigen Ecke und kommt knapp zu kurz | 0.56.2 | gilt | `sonntagtw` |
| A68 | „Jetzt mach die Umgebung und die Zuschauer eines opus 5.6 Designs würdig“ (2.1.): neue Berge, Lava und Himmel, Zuschauer mit Schatten und im Licht des Platzes; am Handy flüssig | 0.57 | gilt, Park-Kulisse und Publikum je Platz offen | `stadien`, `zuschauer`, `stadien_bilder.py` |
