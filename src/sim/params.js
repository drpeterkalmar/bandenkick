// Physik- und Gefühlswerte von Bandenkick. Alles ohne DOM (läuft auch in Node).
// Jeder Wert ist per URL übersteuerbar: ?name=wert (z. B. ?vSprint=8&turfEn=0.62), dazu Kurzformen
// ?dach=0, ?feld=30x15, ?netz=2, ?sprint=8 (siehe ALIASES). Quellen stehen am jeweiligen Wert.

export const DEFAULTS = {
  // ---------------- Ball (FIFA-Spielregel 2: Umfang 68–70 cm, Masse 410–450 g) ----------------
  ballR: 0.11,            // m
  ballM: 0.43,            // kg
  ballK: 2 / 3,           // Trägheitsmoment I = k·m·r² (dünnwandige Hohlkugel)

  // ---------------- Luft ----------------
  // n13 (Peter 07.11.: „Schwerkraft etwas senken“): 8,8 statt 9,81 (−10 %) für Ball UND Sprünge – höhere, längere Bögen, mehr Zeit
  // für Luftbälle. Alles, was mit g plant (Pass/Hochpass, Schuss, Bots, Tormann, Annahme, Effekte), rechnet mit P.g. ?g=9.81 = 0.9.1
  g: 8.8,                 // m/s²                                                                    [?g=9.81]
  rho: 1.2,               // kg/m³ (Hong & Asai 2014, Methods)
  nu: 1.5e-5,             // m²/s kinematische Zähigkeit bei 20 °C → Re = v·d/ν ≈ 14 700·v

  // Drag-Crisis: logistische Kurve cD(Re) (Form wie Goff & Carré 2010, Gl. 3), Stützwerte aus
  // Hong & Asai 2014 (Sci. Rep. 4:5068, Windkanal): unterkritisch cD ≈ 0,5; Abfall ab Re ≈ 1,5–1,7·10⁵;
  // kritisches Re beim herkömmlichen Ball/Brazuca ≈ 2,2–2,8·10⁵ mit cD ≈ 0,15–0,17.
  cdSub: 0.50,
  cdSuper: 0.155,
  reMid: 1.95e5,          // Mitte des Abfalls (≈ 13,3 m/s)
  reWidth: 1.3e4,         // Breite: 95 % → 5 % des Abfalls zwischen Re ≈ 1,57 und 2,33·10⁵ (≈ 10,7…15,9 m/s)
  // Mehr Luftwiderstand mit Spin (überkritisch, Sp > 0,05): cD = c·Sp^d, Goff & Carré 2010 Gl. 4
  // (Fit an die Windkanal-Daten von Asai et al. 2007).
  cdSpinC: 0.4127,
  cdSpinD: 0.3056,
  // Spin klingt in der Luft langsam ab: ω ∝ exp(−Weg/L). Schätzung (~12 % auf 20 m).
  spinDecayL: 150,        // m

  // Flatterball (Hong & Asai 2014): Schwankung von Seiten- und Auftriebskraft ohne Spin, SD ≈ 0,6–3,1 N
  // bei 30 m/s je nach Ball und Lage (Text: Cafusa 1,0–2,2 N, Jabulani 1,1–3,1 N, Teamgeist 2 0,6–0,9 N);
  // Anstieg der SD von 20 auf 30 m/s um ≈ 320 % (herkömmlicher Ball, Brazuca); FFT-Spitze ≈ 2,5 Hz bei 30 m/s
  // → Strouhal-Zahl St = f·d/U ≈ 0,018. Kick-Roboter: 30 m/s, 15°, < 1 Umdrehung → Streuung am Tor in 25 m
  // SD 0,2–0,5 m. Zufall aus dem Seed (Host und Clients sehen dasselbe).
  knuckleF30: 1.5,        // N (SD je Achse bei 30 m/s)
  knuckleExp: 2.9,        // SD ∝ v^2,9 (≈ 320 % Anstieg von 20 auf 30 m/s)
  knuckleSt: 0.0183,
  knuckleSp0: 0.02,       // bis Sp = 0,02 volle Wirkung …
  knuckleSp1: 0.06,       // … ab Sp = 0,06 keine (Spin stabilisiert die Grenzschicht)

  // ---------------- Kunstrasen: FIFA Quality Pro, trocken ----------------
  // Anforderungen (FIFA Test Manual 2024 Teil II): Ballabprall 0,60–0,85 m aus 2,00 m, schräger Abprall
  // 45–60 %, Ballrollen 4,0–8,0 m. Prüfmethoden: FIFA Handbook of Test Methods 2015 (Methoden 01, 02, 03, 17).
  // Die vier Rasenwerte unten sind per tools/calibrate.mjs auf die Zielwerte 0,72 m / 52 % / 6,0 m gestellt.
  // n11 (Peter 02.11.: „ball springt höher“): 0,75 statt 0,621 – Spektakel vor FIFA (aus 2 m springt er ~1,0 statt 0,67 m hoch);
  // die anderen drei Rasenwerte bleiben kalibriert. ?abprall=0.621 bzw. ?akro=0 = FIFA-Wert wie bis 0.8.0
  turfEn: 0.75,           // Stoßzahl normal (Ball + Rasen)                                          [?abprall=]
  turfEx: 0.20,           // tangentiale Stoßzahl (Cross 2002, Grip-Slip-Modell): Kontaktpunkt kehrt um → Überdrall
  turfMuImp: 1.2,         // wirksame Reibung beim Aufprall (Fasern + Granulat „pflügen“)
  turfMuSlide: 0.55,      // Gleitreibung Ball auf Rasen (Schätzung)
  turfRoll0: 0.654,        // Rollwiderstand a = r0 + r1·v (m/s²), zusätzlich zur Luft
  turfRoll1: 0.10,        // 1/s
  turfSpinY: 12,          // rad/s²: Bohrreibung bremst die Drehung um die Hochachse am Boden (μ·N·a/I, a ≈ 2,5 cm)
  concreteEn: 0.8575,     // Beton: Testball 1,35 ± 0,03 m aus 2,00 m (Handbuch 2015); e > √(1,35/2) wegen Luftwiderstand

  // ---------------- Bande, Pfosten, Netze ----------------
  // Bande: harter Kunststoff, Stoßzahl 0,6–0,7 (geschätzt, später per Video-Zeitlupe gestimmt).
  boardEn: 0.65, boardEx: 0.10, boardMu: 0.35,
  // Pfosten/Latte: Stahlrohr Ø 80 mm, harter Abprall.
  postEn: 0.78, postEx: 0.10, postMu: 0.25, postR: 0.04,
  // Netze: weich, Feder-Dämpfer (Ballfangnetz, Dachnetz, Tornetz). Einseitiger Kontakt mit ζ = 1,2 →
  // Stoßzahl ≈ 0,1 (gemessen in tests/node/cage.test.mjs), Eindellung ≈ 0,3 m bei 30 m/s.
  netK: 500,              // N/m
  netZeta: 1.2,
  netMu: 0.8,             // Tangential-Haftung im Netz
  netMaxDepth: 0.9,       // m, dahinter hart (Sicherheitsnetz)
  goalNetK: 350,          // Tornetz etwas weicher
  // Peter 23.12.: „Ab 100 KMH soll dabei ein Loch ins Netz reißen oder eine kleine Explosion im Tor hervorrufen“ – Tempo an der
  // Torlinie (wie im Tor-Banner); reine Optik (src/sim/torwucht.js, src/render/torknall.js)                       [?torwucht=0]
  torwucht: 1, torLochKmh: 100, torKnallKmh: 120,
  // Peter 23.12. abends: „mach die Torexplosionen im laufe der Spielzeit immer größer und am größten wenn der Lead changed und wenn beim
  // goldenen ball tore fallen, gerne rocket league mäßig“ – jedes Tor im Spiel knallt; Größe von torGrossVon (Anpfiff) bis torGrossBis
  // (Abpfiff), Führungswechsel torGrossFuehrung, Goldener Ball/Golden Goal torGrossGold            [?torGross=0 = nur ab 120 km/h]
  torGross: 1, torGrossVon: 0.55, torGrossBis: 3.4, torGrossFuehrung: 3.7, torGrossGold: 4.8, // (0.26: 2.7/3.3/3.6)
  // Peter 25.12. abends: „Fang schon in der 1. hz mit Explosionen an so wie sie jetzt in hz2 sind. In der 2. hz und goldenen ball zeit entsprechend
  // noch noch größere Explosionen“ – 1. Halbzeit = Kurve der 2. Halbzeit aus 0.28 (Größe und Druckwelle), 2. Halbzeit von torGrossH2Von bis
  // torGrossH2Bis, Führungswechsel torGrossFuehrung2, Goldener Ball/Golden Goal torGrossGold2; Druckwelle torDruckH2Von…Bis, torDruckGold
  // (1 = Goldener Ball aus 0.28)                                                                             [?torMehr=0 = 0.28]
  torMehr: 1, torGrossH2Von: 5, torGrossH2Bis: 6.8, torGrossFuehrung2: 7.2, torGrossGold2: 9, torDruckH2Von: 1.05, torDruckH2Bis: 1.4, torDruckGold: 1.8,
  // Peter 26.12.2026: „Mach die explosionen in den letzten 15s no[c]h größer und greller ähnlich castle bravo“ – Tore in den letzten torBravoT s
  // der 2. Halbzeit (und in der Verlängerung): Größe torGrossBravo, Druckwelle torDruckBravo, Lichtblitz, Feuerball und Kondensringe
  // (src/render/bravo.js)                                                                          [?torBravo=0 = 0.34.1]
  torBravo: 1, torBravoT: 15, torGrossBravo: 13, torDruckBravo: 2.4,
  // „Und auch im Training gerne große Explosionen“: jedes Tor in Training und Übungen (vorher nur ab 120 km/h, Größe 1), mit Pilzwolke, das
  // Tor bleibt für den nächsten Schuss stehen                                                      [?torTraining=0 = 0.34.1]
  torTraining: 5.5, torTrainingDruck: 0.5,
  // Peter 26.12.2026: „die destruction mode würde ich als extra option im exibition mode oder als special event im carreer mode machen“ – im Spiel
  // sind Riesenexplosion, Druckwelle, Krater, Brand und Umgebungsschaden aus, bis man sie im Freundschaftsspiel einschaltet; Training und
  // Übungen behalten ihre Explosion (src/spielwahl.js)                                          [?zerstoerung=1 = immer an wie 0.35]
  // Peter 26.12.: „verschiedene stadien“ – 2,6 s Kameraflug vor dem Anpfiff (nicht im Park, Tippen überspringt); 0 = aus     [?stadionFlug=0]
  stadionFlug: 1,
  // Peter 31.12.2026: Mannschaften mit Starspieler vor dem Anpfiff der Karrierespiele, Sekunden (Tippen überspringt); 0 = aus     [?vorstellung=0]
  vorstellung: 7,
  zerstoerung: 0,
  // Peter 25.12.: Druckwelle ab der zweiten Halbzeit, beim Goldenen Ball zerlegt es das Tor (src/sim/druckwelle.js)  [?torDruck=0]
  // Peter 25.12. abends: „bitte etwas länger nach der Explosion mit der Kamera draufbleiben (auch im Replay) und danach nicht zeigen wie die Figuren
  // wieder wie auf Schienen zurück zum Startposition gezogen werden“ – die Kamera hält aufs Tor, bis alles gelandet ist (nachKnallT s mit
  // Druckwelle, nachKnallKurz s ohne), die Wiederholung zeigt die Explosion bis zum Schluss, jeder bleibt, wo er gelandet ist, dann harter
  // Schnitt zum Anstoß.                                                                                        [?nachKnall=0 = 0.27]
  nachKnall: 1, nachKnallT: 2.9, nachKnallKurz: 2.1,
  // „Cool wäre auch wenn das Publikum dahinter wegfliegt“ [?zuschauerFlug=0]
  zuschauerFlug: 1,
  // Peter 26.12.2026: „Am Anfang sollen die Zuschauer bei tore. Kaum wegfliegen“ – 1. Halbzeit nur Wackeln und kleine Hüpfer, ab der 2. Halbzeit
  // fliegen sie, zum Schluss am weitesten (src/sim/druckwelle.js fanKraft)                          [?fanFrueh=0 = 0.34.1]
  fanFrueh: 1,
  torDruck: 1, // (Peter 23.12.: „mach die explosionen gegen ende noch bombastischer“; 0.24.0: 1.6/2.6/2.8)
  // Peter 25.12.2026: „Bei den späteren Explosionen fliegen die Figuren zunehmend comichaft weiter weg mit sichtbarer bunter Druckwelle“ –
  // ab der 2. Halbzeit steigend, voll beim Goldenen Ball: weiter, höher, mehr Überschläge, Abprallen an Netz und Bande, Strecken im Flug;
  // dazu ein Regenbogenring am Boden mit Kuppel, der die Figuren beim Eintreffen mitreißt (src/render/druckring.js) [?torComic=0 = 0.29]
  torComic: 1,
  vRest: 0.25,            // m/s: darunter kein Abprall mehr (liegt/rollt an)

  // ---------------- Feld: DFB-Minispielfeld (Herstellerangaben) ----------------
  // Nacht 2c (Peter: „etwas kleinere Spieler bzw größeres Spielfeld“): 24 × 15 m statt 20 × 13 (?feld=20x13 = alt)
  fieldL: 24, fieldW: 15, // m Kunstrasen
  boardH: 1.0,            // m Bande
  netH: 2.0,              // m Ballfangnetz über der Bande (ohne Dach); mit Dach reicht das Netz bis zum Dach
  roof: 0,                // Dachnetz an/aus (?dach=1). Peter 07.11.: „Mach das Dach ganz weg“ – Ball raus = Torwartball (Abwurf)
  roofH: 8.0,             // m (Peter 07.11.: 5 m bremste hohe Bälle „an der imaginären Decke“; ?dachhoehe=5 = alt)
  // n13 (Peter 07.11. abends: „Torwarte pfeffern ständig ins Aus. Mach einfach unsichtbare Gummiwände seitlich und oberhalb.“):
  // ohne Dach verlängern unsichtbare, elastische Wände Bande + Netz bis gummiH nach oben, darüber eine unsichtbare Decke. Sie prallen
  // hart-elastisch zurück (Stoßzahl gummiEn, Effet bleibt weitgehend) statt wie das alte Dachnetz zu bremsen. 0 = Aus wie cac623e
  gummi: 1,               //                                                                         [?gummi=0]
  gummiH: 12,             // m Höhe der unsichtbaren Decke                                           [?gummiH=]
  gummiEn: 0.65,          // Stoßzahl normal
  gummiEx: 0.0,           // tangentiale Stoßzahl (wenig Griff: Effet bleibt teilweise)
  gummiMu: 0.05,          // Reibung beim Stoß (glatt: Effet bleibt zu gut der Hälfte)
  goalW: 3, goalH: 2, goalD: 1.0, // Tor 3 × 2 m in der Bande, 1 m tief
  torraum: 3,             // m Halbkreis-Radius um die Tormitte: nur dort darf die „letzte Hand“ die Hände nehmen (Peter 13.11.: kleiner, alt 4 = ?torraum=4)

  // ---------------- Spieler ----------------
  vSprint: 7.5,           // m/s Höchsttempo Sprint (mit ?sprintfrei=1 nur noch Grenze der Antrittskurve, siehe tauAcc0)
  vRun: 5.2,              // m/s Laufen ohne Sprint (mit ?sprintfrei=1 = vEin)
  // n7 Etappe 0 (Peter 14.10.: „keine Sprintfunktion mehr“): kein Sprint für niemanden – weder Knopf noch Stick-Rand, Shift oder
  // Gamepad, auch nicht für Bots. Alle laufen mit einem Tempo vEin; Antritt und Wenden bleiben „zackig“ wie beim Laufen.
  // Sprint-Sonderwerte (magnetSprint, touchLeadSprint, touchExtraSprint, Streuung im Sprint) entfallen damit.
  sprintfrei: 1,          // 0 = alt (Sprint per Knopf/Stick-Rand/Shift/Gamepad, Laufen vRun)       [?sprintfrei=0]
  // n8 (Peter 26.10.: „Laufgeschwindigkeit erhöhen“): 7,0 statt 6,0 (+17 %). Die Antrittskurve wächst mit (vAntritt), sonst
  // brauchte er bis 7 m/s fast doppelt so lange und war auf den kurzen Wegen im Käfig kaum schneller (siehe N8_BERICHT.md).
  vEin: 7.0,              // m/s das eine Lauftempo (n7: 6,0)                                         [?ein=]
  // Ziel der Antrittskurve ohne Sprint: 0 = automatisch antrittF × vEin (7,0 → 8,05 m/s: 0 → 4 m/s in 0,54 s statt 0,60, Höchst-
  // tempo nach 1,8 s; mit 1,25 wäre alles genau 17 % schneller, aber der erste Schritt mit 0,47 s sehr hektisch, Bots pressen
  // härter). ?vAntritt=7.5 = Kurve wie n7 (gleicher Antritt, 7 m/s erst nach 2,4 s). Mit ?sprintfrei=0 gilt vSprint.
  vAntritt: 0,            // m/s                                                                      [?vAntritt=]
  antrittF: 1.15,         //                                                                          [?antrittF=]
  // Bots laufen ohne Eile (wo sie früher nicht sprinteten) nur mit diesem Anteil des Lauftempos (6,0 × 0,83 ≈ 5 m/s wie das
  // alte Laufen); eilt es, laufen sie voll (6,0 statt 7,5 m/s). Sonst stehen die Verteidiger überall schneller und fangen mehr
  // Pässe ab. Gilt nur mit sprintfrei; der Mensch regelt sein Tempo mit dem Stick.
  trab: 0.83,             //                                                                         [?trab=1]
  // Bewegungsmodell „zack“ (Nacht 2, Peter: „fühlt sich an wie Auto fahren“): kleine Winkel = Kurve,
  // große Winkel = Stemmschritt (hart bremsen, Körper dreht, Abstoß in die neue Richtung), dann Antritt.
  // ?zack=0 = altes Modell aus Nacht 1 (Laufrichtung dreht nur mit ω = aLat/v wie ein Lenkrad).
  zack: 1,
  aLat: 13,               // m/s² Querbeschleunigung in der Kurve → r = v²/aLat (7,5 m/s: 4,3 m) [?wende=]
  aPlant: 16,             // m/s² Stemmschritt: Bremsen der falschen Geschwindigkeitsanteile [?stemm=]
  aBrake: 9,              // m/s² Abbremsen ohne Richtungswechsel (Stick los, langsamer) [?bremse=]
  curveDeg: 20,           // ° bis hier reine Kurve (Tempo bleibt) …                    [?kurve=]
  plantDeg: 45,           // ° … ab hier reiner Stemmschritt, dazwischen gemischt
  ballAgil: 0.9,          // mit Ball: Kurve und Stemmschritt × 0,9 (Ballführung macht etwas träger)
  // Antritt: dv/dt = (vSprint − v)/τ(v), τ(v) = τ0 + τ1·v/vSprint → erste Schritte spritzig
  // (0 → 4 m/s in 0,60 s), hinten heraus wie gemessen (0 → 7 m/s in 2,5 s, Höchsttempo 7,5 m/s).
  tauAcc0: 0.672,         // s [?antritt=]
  tauAcc1: 0.383,         // s
  // Altes Modell (nur ?zack=0): v(t) = vmax·(1 − e^(−t/τ)), Lenkrad-Drehung, ab plantAngle bremsen
  tauAcc: 0.92,           // s → 0→7 m/s in ≈ 2,5 s
  turnCap: 9.0,           // rad/s Drehrate im Stand/Schritt (beide Modelle)
  plantAngle: 1.9,        // rad: stärkere Richtungswechsel im Lauf → erst abbremsen (altes Modell)
  bodyR: 0.30,            // m Abstand zur Bande
  // Ballführung ohne Klebeball: echte Ballkontakte, Hilfe wählt Stärke/Richtung.
  footAhead: 0.36,        // m Fußpunkt vor dem Körper
  reach: 0.72,            // m Reichweite um den Fußpunkt (n15 E10: 0,48 → 0,72)
  cutReach: 1.25,         // (n15 E10: 0,85) m Reichweite ab Körpermitte im Stemmschritt (Ball mitnehmen mit Sohle/Außenseite)
  reachH: 0.60,           // m max. Ballhöhe (Mitte) für Fußkontakt (n15 E10: 0,40 → 0,60, springende Bälle bis Kniehöhe)
  ctrlRel: 8.0,           // m/s max. Relativtempo für eine saubere Ballannahme
  ctrlRelMax: 15.0,       // m/s darüber prallt der Ball nur ab
  touchLead: 0.45,        // s bis der Ball wieder am Fuß ist (Laufen) …
  touchLeadSprint: 0.85,  // … im Sprint (längere Vorlagen)
  touchExtra: 0.22,       // m Vorlage über den Fußpunkt hinaus (Laufen) …
  touchExtraSprint: 0.70, // … im Sprint
  touchErrDeg: 2.0,       // ° Richtungsfehler je Kontakt (Sprint ×2,5)
  touchErrSpeed: 0.05,    // relativer Stärkefehler je Kontakt (Sprint ×2)
  dribbleSlow: 0.94,      // Tempo mit Ball relativ zu ohne
  assist: 0.75,           // Stärke der Ballführungs-Hilfe (0 = aus)
  // Ballmagnet (Nacht 2c): Feder zur Soll-Vorlage vor dem Fuß zwischen den Kontakten, 0 = aus (wie Nacht 2b)
  // Nacht 2d (Peter: „viel mehr Ballmagnet“): 1,2 statt 0,5 (über 1: stärkere Feder, Vorlage/Genauigkeit bei 1 ausgereizt),
  // im Sprint 70 % statt 45 %. ?magnet=0.5&magnetSprint=0.45 = Nacht 2c
  // n7 Etappe 0 (Peter 14.10.: „besserer Ballbesitz, mehr Magnet“): 1,8 statt 1,2 – Feder, Dämpfung und Kappung wachsen mit
  // (magnetK·m, magnetC·m, magnetAcc·m), Vorlage/Genauigkeit sind bei 1 ausgereizt. ?magnet=1.2&abschirmen=0&magnetTurnMin=0.25&magnetC=20 = n6
  // n10 (Peter 02.11.: „mehr ballmagnet“): 2,4 statt 1,8 – darüber wächst nicht nur die Feder, sie zieht den Ball auch enger vor den
  // Fuß (magnetEng), dazu schärferes Abschirmen (schirmVor 0,6 statt 0,3). Mehr Feder allein (2,4 / 3,0) änderte die Ballverluste
  // nicht (1,66 → 1,66 / 1,67 je Minute), magnet 3 verpasste im Skript-Parcours ein Slalom-Tor mehr. ?magnet=1.8 = 0.7.0 (auch schirmVor)
  // n13 (Peter 07.11.: „Ballmagnet noch stärker“): die Feder bleibt bei 2,4 (2,5/2,6 machten den Slalom-Parcours 0,5/1 s langsamer),
  // gestärkt wird, wo die Ballverluste entstehen (gemessen): der Führende schirmt den Ball auch weiter vor dem Fuß (schirmNah 1,3) und
  // bei schnelleren Vorlagen (schirmRel 12 m/s) länger nach dem Kontakt (schirmT 1,5 s) ab, der Gegnerfuß muss klar näher sein
  // (schirmVor 0,9), und der Tormann greift nicht in einen Ball am Fuß des Dribblers (schirmHand 0,6). Bot-Spiel: −27 % Ballverluste,
  // Grätschen erobern weiter. ?magnet=2.4 = 0.9.1 (alte Schirm-Werte, MAGNET091)
  // Peter 16.11.2026: Standard magnet 3 (Maximum der Skala) statt 2,4 (Achtung: ?magnet=2.4 setzt zusätzlich die 0.9.1-Schirmwerte, MAGNET091)
  magnet: 3,              // Stärke 0…3                                                             [?magnet=]
  magnetK: 112,           // 1/s² Federkonstante quer zur Stick-Richtung bei Stärke 1 (0,3 m daneben → 17 m/s² bei 0,5)
  magnetC: 30,            // 1/s Dämpfung (Tempo des Balls quer ans Tempo des Spielers angleichen); n7: 30 statt 20 – mit Stärke
                          // 1,8 schwang der Ball sonst quer nach (Skript-Parcours 9,5 → 12 s mit verpassten Slalom-Toren, mit 30: 8 s)
  magnetAcc: 42,          // m/s² höchste Zugbeschleunigung bei Stärke 1 (0,5 → 21 m/s²)
  magnetSprint: 0.7,      // Anteil im Sprint (Nacht 2c: 0,45)
  magnetTurn0: 90,        // (n15 E10: 60)        // ° Richtungswechsel Stick ↔ Laufrichtung: ab hier wird der Magnet schwächer …
  magnetTurn1: 120,       // ° … bis hier auf magnetTurnMin
  magnetTurnMin: 0.75,    // (n15 E10: 0,5)     // n7: Anteil bei magnetTurn1 (bis n6: 0,25) …
  magnetKehr: 0.4,        // (n15 E10: 0,15)       // … n7: echte Kehrtwende (120° → 165°) zusätzlich × bis hierhin – dort lässt der Magnet los, sonst
                          // springt der Ball mit Stärke 1,8 beim zappeligen Kinder-Stick öfter weg (1 = aus)
  magnetSlack: 0.25,      // m so weit darf der Ball über die Soll-Vorlage hinaus rollen, bevor er gebremst wird
  magnetLead: 0.7,        // Vorlagen beim Führen kürzer: Zeit und Weg × (1 − magnetLead · Stärke)
  magnetShield: 0.3,      // m: Gegner nah → Ball zur abgewandten Seite (Abschirmen), 0 = aus
  magnetSlide: 0,         // Nacht 2d: Anteil, solange ein Gegner in ≤ 3 m am Ball grätscht (0 = Magnet aus, Grätsche erobert)
  magnetEng: 1.15,        // n10: Soll-Vorlage der Feder × (1 − magnetEng · (Stärke − magnetEng0)), bei 2,4 × 0,31  [?magnetEng=0 = aus]
  magnetEng0: 1.8,        // n10: ab dieser Stärke (0.7.0-Wert; ?magnet=1.8 = 0.7.0)
  magnetEngMin: 0.25,     // n10: höchstens so eng
  magnetOpp: 0.5,         // Anteil, wenn ein Gegner ≤ 0,4 m am Ball ist (ab 1 m voll) – Tackles bleiben möglich
  // Peter 13.12. („wenn ich mit dem Ball stehen bleibe rollt er mir einfach von den Füßen weg“, player.js sohleLage/sohlePull): Mensch lässt
  // den Stick los, Ball am Fuß (≤ stoppR m, zuletzt selbst berührt, nicht eben gekickt) → Spieler bremst mit stoppBrake m/s² (sonst aBrake),
  // gedämpfte Feder (stoppOmega 1/s, höchstens stoppAcc m/s²) hält den Ball stoppVor m vor dem Fuß; Gegner im Abschirm-Radius
  // → Ballmagnet mit Abschirmen wie bisher. 0 = Stand 0.17.4                                                                         [?ballStopp=0]
  ballStopp: 1, stoppBrake: 20, stoppVor: 0.2, stoppOmega: 11, stoppAcc: 45, stoppR: 1.6,
  // n7 Etappe 0: Abschirmen. Fast alle Ballverluste beim Führen passierten im Zweikampf (3,56 von 3,8 je Minute) – mehr Magnet
  // allein half kaum (−10 %). Steht ein Gegner ≤ schirmR m am Ball, legt der Führende kürzer vor (Vorlage × 1 − schirmVorlage
  // · Nähe) und den Ball auf die abgewandte Seite (bis schirmSeite m). Ein Gegner bekommt den Ball dann per bloßem Kontakt
  // (Fuß, vorgemerkter Kick) nur, wenn sein Fuß ihn klar früher erreicht (≥ schirmVor m näher als der Fuß des Führenden) und
  // nicht durch dessen Körper hindurch. Die Grätsche bleibt das Mittel zum Ballgewinn. 0 = wie n6 (magnetShield, 1,2 m)
  abschirmen: 1,          //                                                                         [?abschirmen=0]
  schirmR: 1.5,           // m Gegner am Ball
  schirmVorlage: 0.5,     // Vorlage kürzer, Anteil bei Gegner ganz nah (≤ 0,5 m)
  schirmSeite: 0.35,      // m Ball zur abgewandten Seite
  schirmVor: 0.9,         // m: so viel näher muss der Fuß des Gegners am Ball sein (Startwert 0,15; n7 gemessen 0,3; n10: 0,6; n13: 0,9)
  schirmNah: 1.3,         // m: Ball höchstens so weit vom Fuß des Führenden, sonst ist er frei (n13: 1,3, bis 0.9.1: 0,9)
  schirmT: 1.5,           // s seit dem letzten Kontakt des Führenden (n13: 1,5, bis 0.9.1: 1,0)
  schirmHand: 0.6,        // n13: m Ball so nah am Fuß des Dribblers → der Tormann greift nicht hinein (0 = aus wie bis 0.9.1)
  schirmHandT: 0.6,       // n13: s seit dem letzten Kontakt des Dribblers
  schirmHandMax: 0.8,     // n13: s höchstens am Stück – danach greift er doch zu (sonst Gedränge an der Bande ohne Ende)
  schirmRel: 12,          // n13: m/s höchstes Relativtempo Ball ↔ Führender, bis zu dem er abschirmt (0 = ctrlRel 8 wie bis 0.9.1)
  // n14 (Peter 13.11.: „Ballmagnet zum ballabschirmen verstärken“): laut N10 half mehr Feder allein nicht – gestärkt wird das Abschirmen
  // selbst: früher (Radius), Ball weiter zur abgewandten Seite, kürzere Vorlage unter Druck, Körper schirmt breiter ab, Gegnerfuß muss
  // klarer näher sein, Magnet lässt unter Druck weniger nach (player.js, je Größe ein Anteil von schirm − 1). Grätsche bleibt ausgenommen.
  schirm: 2.5,            // 1 = 0.10.0                                                               [?schirm=1]
  schirmKoerper: 0.6,     // Grätsche trifft zuerst den Körper des abschirmenden Führenden → er behält den Ball mit Chance schirmKoerper·(schirm − 1)
  schirmBot: 0,           // Bots grätschen gegen einen Führenden × 1 − schirmBot·(schirm − 1) seltener (sonst holen sie jeden Ball per Grätsche)
  // Bots wissen davon: Ball behalten ist mit Abschirmen sicherer (Gegner zählt erst ab schirmKeep m weniger als bisher), und gegen
  // einen abschirmenden Führenden grätschen sie öfter (Rate × schirmGraetsche, auch wenn der Ball eng am Fuß ist)
  schirmKeep: 0,          // m
  schirmGraetsche: 1.2,   //
  assistRelease: 0.06,    // s Zeitkonstante: deutliche Eingabe → Hilfe weg (≤ 0,3 s bis < 5 %)
  assistReturn: 0.5,      // s Zeitkonstante: sanft zurück
  assistAngle: 35,        // ° Abweichung Stick ↔ Ball, ab der die Eingabe „deutlich“ ist
  // Pass und Schuss
  // n10 (Peter 02.11.: „schärfere Pässe“): 13,5 statt 10,5 m/s (+29 %). Typisches Abspieltempo eines flachen Passes; alle flachen Pässe
  // (Tipp, Direktpass, Doppelpass, Bande, Bots) werden im selben Verhältnis schärfer (kickplan.js passScharf). ?pass=10.5 = 0.7.0
  passSpeed: 13.5,        // m/s                                                                     [?pass=]
  shotMin: 6,             // m/s
  shotMax: 30,            // m/s ≈ 108 km/h (Profi-Maximum) – Grundtempo; Vollspann/angeschnitten zusätzlich × wucht [?schuss=]
  // Nacht 2d (Peter: „jeweils 1,5x härterer Vollspannschuss und Effetschuss“): Endtempo von Vollspann und angeschnittenen
  // Schüssen (Innen-/Außenrist) × wucht – für Mensch und Bots. Pässe, Chips, Flanken, Luftbälle bleiben. Bei 1,5 bis
  // 45 m/s ≈ 162 km/h. ?wucht=1 = Nacht 2c
  wucht: 1.5,             //                                                                         [?wucht=]
  wuchtDrall: 1,          // Drall der Banane × wucht^wuchtDrall (1 = gleiche Kurve trotz kürzerer Flugzeit, 0 = wie Nacht 2c)
  chargeT: 1.0,           // s bis voll aufgeladen
  // n11 (Peter 04.11.: „die bälle können auch viel mehr effet bekommen“): 18 statt 10 U/s, Rückdrall 11 statt 7; die Ziel-Löser
  // (aimAt, Hochpass-Löser) rechnen den Magnus-Effekt mit, damit mehr Effet nicht mehr Fehlschüsse heißt. ?effet=10 = 0.8.0
  spinMax: 18,            // U/s Innenseite (Kurve)                                                  [?effet=]
  backspinMax: 11,        // U/s Heber/Chip
  // n11: Magnus über dem Plateau (src/sim/aero.js clOf): cL steigt ab Sp 0,27 mit clSteig weiter bis clMaxAkro. Gemessen: seitliche
  // Ablenkung eines Innenseit-Schusses (25 m/s, voller Effet) über 20 m: 0.8.0 2,9 m; nur 18 U/s 3,0 m; mit clSteig 0,7 5,1 m (× 1,77)
  // n14 (Peter 13.11.: „viel mehr effet bei allen innen und außenspann schüssen – auch pässen“): cL steigt steiler (1,7 statt 0,7) bis 1,5
  // (statt 0,6) – seitliche Ablenkung des Innenseit-Schusses über 20 m 5,2 → ~9,8 m (× 1,9). Spektakel vor Realismus. Die Ziel-Löser
  // (aimAt, Hochpass-Tabellen) simulieren mit demselben Ball, die Kurve ist eingerechnet. ?effet=18 = 0.10.0 (setzt clSteig 0,7,
  // clMaxAkro 0,6, aussenSpin 0,85, passEffet 0 zurück, EFFET0100)
  // n15 E7 (Peter 14.11.: „etwas mehr effet“): cL steigt noch steiler (2,05 statt 1,7) bis 1,85 (statt 1,5) – Innenseit-Schuss über 20 m
  // 9,9 → 12,7 m (+28 %); die Ziel-Löser rechnen weiter mit demselben Ball. ?effet2=0 = n14 (1,7 / 1,5)
  clSteig: 2.05, clMaxAkro: 1.85, //                                                                   [0.10.0: 0,7 / 0,6; n14: 1,7 / 1,5]
  effet2: 1,              //                                                                         [?effet2=0]
  flankehoch: 1.5,        // n15 E7: Scheitel-Ziel einer Flanke × 1,5 (1 = wie n14)                   [?flankehoch=1]
  flankeSicher: 0.12,     // n15 E7: s Reserve, die eine höhere Flanken-Bahn mindestens haben muss
  kickBuffer: 0.9,        // s: Pass/Schuss wird so lange vorgemerkt, bis der Ball erreichbar ist

  // ---------------- Nacht 2b: Gesten, Pass, Schuss, Luftbälle ----------------
  // Gesten (src/input/gesture.js). Nacht 2c: Tipp = Standard mit Auto-Stärke, Doppeltipp = Zweitfunktion (Pass hoch,
  // Schuss angeschnitten), kein Aufladen. ?laden=1 = Profi-Grammatik aus Nacht 2b (halten = Stärke, tipp + halten)
  laden: 0,               // 1 = Aufladen per Haltedauer wie Nacht 2b                              [?laden=1]
  doppel: 0.11,           // s Fenster für den zweiten Druck nach dem Loslassen des Tipps (Nacht 2b: 0,25 – mit
                          // ?laden=1 weiter 0,25); Wartezeit eines Einzeltipps = Tippdauer + doppel  [?doppel=]
  tapMax: 0.2,            // s kürzer gedrückt = Tipp (länger gehalten: Standard steht sofort fest)  [?tipp=]
  kickLunge: 0.2,         // m zusätzliche Reichweite für einen vorgemerkten Tipp-Kick (langer Schritt zum Ball)
  tippPuffer: 1.5,        // s ein Tipp-Kick bleibt so lange vorgemerkt (Ball kommt noch: Direktpass, Volley)
  timinghilfe: 1,         // Luftbälle: Technik-Hilfe wählt den besten Moment, falscher Zeitpunkt kostet höchstens
                          // 15 % Timing-Wert (0 = strenges Timing wie Nacht 2b)                       [?timinghilfe=0]
  treffpunkt: 0,          // 1 = Profi: alte Treffpunkt-Steuerung (Fingerlage/Q E R F, freie Richtung) [?treffpunkt=1]
  // Pass: Ziel im Kegel um die Stick-Richtung, in den Laufweg (Roll-/Chip-Tabelle aus ball.js)
  // n8 Etappe 2: Reaktionszeit – ein eben gespielter Ball zählt für andere Füße erst nach reaktion s voll (vorher nur direkt auf den
  // Fuß, ≤ reaktionR m). Vorher trat der pressende Gegner die meisten Pässe im selben Takt weg (player.js). 0 = aus  [?reaktion=0]
  // n8 Etappe 2: Richtungstreue – mit Stick geht ein Pass höchstens so weit neben die Stick-Richtung, außer ein Mitspieler steht dort
  // (Vorhalt in den Laufweg, Bandenpass-Umweg, Rückpass-Umweg wurden begrenzt). 0 = aus (bis n8 E1)          [?passTreue=0]
  passTreue: 30,          // °
  treueVorhalt: 0,        // 1 = auch der Vorhalt in den Laufweg bleibt in passTreue (kostet Ankünfte, gemessen; Standard aus) [?treueVorhalt=1]
  vorhaltMax: 2.2,        // s: so lange läuft der Empfänger im Pass-Vorhalt (flacher Pass) höchstens weiter    [?vorhaltMax=]
  // n8 Etappe 2: Feld-Bots lesen einen Pass/Schuss des Gegners erst nach ihrer Reaktionszeit (Stufe 1/2/3: 0,36/0,16/0,1 s × passLesen)
  // und laufen bis dahin auf die alte Bahn des Balls; 0 = sofort wie bis n8 E1                                     [?passLesen=0]
  passLesen: 1,
  reaktion: 0.15,         // s
  reaktionR: 0.25,        // m
  // n8 Etappe 2 (Peter 26.10.: „Pässe gehen irgendwohin“): Stick bildschirmtreu (render/camera.js stickWelt) – der Stick zeigt auf
  // dem Feld dorthin, wohin er im Bild zeigt (quer bis n8 E1 im Mittel 8,6°, jeder zehnte Fall > 16° daneben). 0 = Bodenachsen alt
  stickBild: 1,           //                                                                          [?stickBild=0]
  passCone: 35,           // ° halber Kegel um die Stick-/Blickrichtung                              [?kegel=]
  passInnenDeg: 60,       // ° bis hier Innenseite/Vorfuß, darüber Außenrist …                       [?innen=]
  passHackeDeg: 120,      // ° … ab hier Hacke (wenn der Ball nah am Standbein ist)                  [?hacke=]
  hackeNear: 0.6,         // m Ball ↔ Körpermitte für einen Hackenpass
  passMaxSpeed: 22,       // m/s härtester Pass
  passScharfD0: 2,        // n10: m bis hier wird ein Pass nicht schärfer …
  passScharfD1: 8,        // … ab hier voll (?pass=)
  passRelMax: 12,         // n10: m/s höchstes Relativtempo beim Empfänger, das die Pass-Planung anstrebt (0.7.0: 8, wächst mit ?pass=)
  passFree: 7,            // m Pass in den freien Raum (Tipp, kein Mitspieler im Kegel)
  // Nacht 2e (Peter: „repariere das Passsystem, die Pässe gehen irgendwo hin“), gemessen mit tests/node/pass_probe.mjs:
  // Empfänger steuert der gehaltene Daumen nicht vom Ball weg, Empfänger läuft dem Pass entgegen, Bots jagen den eigenen
  // Pass nicht, kein Spielerwechsel/keine Grätsche statt des vorgemerkten Passes, Empfänger bleibt ab dem Tipp gesetzt.
  passfix: 1,             // 0 = Passsystem wie Nacht 2d (A/B)                                      [?passfix=0]
  passNoise: 0.8,         // ° Grund-Streuung eines Passes (× Technik, Sprint × 1,3; Nacht 2d: 1,1 und × 1,6)
  passArr: 5.5,           // m/s Ankunftstempo eines Tipp-Passes (+ 0,15 m/s je Meter; Nacht 2d: 4,3 + 0,12/m)
  chipElevMin: 25,        // ° Chip/Lupfer: flach bei weiten …   (Nacht 2b, gilt mit ?flanke=0)      [?chipmin=]
  chipElevMax: 45,        // ° … steil bei kurzen Pässen (auch Nacht 2c: kurzer Chip über den Tormann) [?chipmax=]
  // Nacht 2c (Peter: „festere … flanken“): Pass hoch über Distanz flacher und schneller, weniger Rückdrall.
  // ?flanke=0 … 1 mischt alt (25–45°, 5 U/s) und neu; bis 5 m bleibt der Chip steil (chipElevMax)
  flanke: 1,              // 1 = feste Flanke, 0 = hoher Chip wie Nacht 2b                            [?flanke=]
  flankeElev: 24,         // ° Abflug bei flankeD …
  flankeD: 8,             // m …
  flankeMin: 14,          // ° … ab 15 m
  flankeBack: 2.5,        // U/s Rückdrall der Flanke (Nacht 2b: 5)
  // Schuss: Ziel automatisch (Ecke nach freiem Winkel am Tormann vorbei), Qualität q aus der Lage
  schusshilfe: 1,         // Nachsicht der Lage-Bewertung: q_eff = q^(1/Wert); 2 = nachsichtig, 0,5 = streng [?schusshilfe=]
  shotZ: 1.0,             // m Ecke: seitlich von der Tormitte (Pfosten innen bei 1,46 m)
  shotLow: 0.35,          // m Ecke flach (Ballmitte) …
  shotHigh: 1.45,         // m … bzw. hoch (Latte innen bei 1,96 m)
  curveSpeed: 0.85,       // angeschnitten: Tempo × 0,85 gegenüber Vollspann (Nacht 2b, gilt mit ?banane=0)
  // Nacht 2c (Peter: „festere bananenschüsse“): angeschnitten fast so hart wie Vollspann, Drall wächst mit dem Tempo
  banane: 1,              // 1 = feste Banane, 0 = wie Nacht 2b (Zwischenwerte mischen)            [?banane=]
  bananeSpeed: 1.0,       // angeschnitten: Grundtempo wie Vollspann (die Lage-Qualität q kostet etwas mehr)
  bananeSpin: 25,         // m/s: bis zu diesem Tempo wächst der Drall mit (Nacht 2b: bis 25 m/s, dann fest) …
  bananeSpinMax: 1.35,    // … höchstens × 1,35 (n11 mitgezogen, 0.8.0: 1,2)
  aussenSpin: 1.0,        // Außenrist: Drall × 1 (n14: so stark wie die Innenseite; 0.10.0: 0,85, 0.8.0: 0,75) … [?aussen=]
  aussenNoise: 1.35,      // … und Streuung × 1,35
  // Luftbälle: Kopfball, Volley, Dropkick, Seitfallzieher, Fallrückzieher, Flugkopfball
  // Peter 16.11.2026: Standard luft 1.1 (kurz 2, das nahm die Kopfbälle weg; Kopfbälle sollen bleiben). ?luft=1 = Stand davor
  luft: 1.1,                // Faktor auf alle Höhenfenster                                            [?luft=]
  airHorizon: 0.9,        // s Vorschau: Ball in dieser Zeit erreichbar → Luftball-Technik
  // n11 (Peter 02.11.: „ball springt höher und spieler auch“): 1,0 statt 0,6 m – Spektakel, nicht realistisch. Gilt für alle (auch
  // den Tormann: seine Fanghöhe catchHigh wächst um dieselbe Differenz). Seit-/Fallrückzieher, Flugkopfball, Salto-Hacke und hohe
  // Volleys springen mit sprungAkro × höher ab (länger in der Luft). ?sprungkraft=0.6 bzw. ?akro=0 = 0.8.0
  jumpMax: 1.0,           // m Sprunghöhe beim Kopfball                                               [?sprungkraft=]
  sprungAkro: 1.3,        // × Absprungtempo der Akrobatik-Sprünge (0.8.0: 1)
  headH: 1.78,            // m Ballmitte am Kopf im Stand
  fallT: 0.8,             // s am Boden nach Seit-/Fallrückzieher
  // ---------------- n11 Akrobatik (Peter 02./04.11.2026) ----------------
  // ?akro=0 = alles aus dieser Nacht aus (0.8.0-Verhalten, siehe AKRO0 unten), sonst einzeln:
  akro: 1,                //                                                                          [?akro=0]
  // Schuss- und Pass-Knopf vollautomatisch (1 Tipp, kein Doppeltipp/Halten): Technik, Ecke, Tempo und Effet wählt das Spiel –
  // Erfolgschance zuerst, unter fast gleich guten Optionen (höchstens spektakel × schlechter) die spektakulärste (src/sim/akro.js)
  autotech: 1,            // 0 = Tipp/Doppeltipp wie 0.8.0                                            [?autotech=0]
  spektakel: 0.1,         // höchstens 10 % weniger Erfolgschance fürs Spektakel                     [?spektakel=]
  einknopf: 1,            // Peter 13.11.: Ein-Knopf-Kick ist Standard (Schuss oder Pass nach Lage); ?einknopf=0 = zwei Knöpfe [?einknopf=0]
  // n15 E1 (Peter 14.11.: „der eine kick button ist die einzige option … und soll immer einen kick oder kopfball auslösen, sonst spamme
  // ich den knopf und nichts passiert“): der Kick-Druck verfällt nicht mehr nach tippPuffer s, solange der Ball erreichbar ist (≤ immerNah m,
  // höchstens immerMax s); ohne Stick läuft der Spieler hin (mit Stick, solange er grob zum Ball zeigt), Kontakt mit Ausfallschritt
  // (+immerLunge m) auch bis immerHoch m Ballhöhe (Spitzel/Knie-Volley), Kopfball/Luftball auch als unsauberer Kontakt; führt ein Gegner
  // den Ball → Grätsche (mit Anlauf, auch wenn er abschirmt); Ball weit (> immerWechsel m) → Wechsel zum Mitspieler, der ihn am schnellsten
  // erreicht (übernimmt den Druck); kein freier Pass → nach immerSperre s Schuss bzw. Befreiung statt „Ball bleibt am Fuß“. Kein
  // Pass-Knopf mehr (HUD, Menü), Tormann-Hechten/-Abwurf auf dem Kick-Knopf. 0 = Stand 6416fb8                       [?kickimmer=0]
  // n15 E3 (Peter 14.11.: „megaferse-cutscene entfernen · die cutscene bei schuss aufs tor mit slomo zeigt am handy nicht den schuss, sondern nur
  // einen hechtenden torwart“): keine Comic-Einblendung/Zeitlupe bei der Megaferse (die Technik bleibt; 1 = wieder an), und löst eine Parade,
  // ein Hechtsprung oder Fang ≤ schusscamT s nach einem Schuss die Zeitlupe aus, beginnt sie mit dem Rückblick auf den Schuss (Schütze, Kontakt,
  // Ballflug), der Tormann kommt danach (0 = Tormann-Blick wie vorher)                       [?megafersecut=1, ?schusscam=0]
  megafersecut: 0, schusscam: 1, schusscamT: 0.9,
  // Peter 26.12.2026: „Während der action monente sieht man den torschuss nicht sondern nur eine zeitlupe kurz vor der ballberührung des schützen.
  // Verschiebe das action replay vielleicht um eine halbe sekunde oder mach es etwas länger?“ – kurzer Anlauf, Kontakt, dann fliegt der Ball in
  // Zeitlupe bis zum Tor (bzw. zur Parade), die Kamera geht mit; danach weich zurück (action.js SCHUSS)              [?actionSchuss=0 = 0.31]
  actionSchuss: 1,
  // n15 E6 (Peter 14.11.: „easy mode, der automatisch ohne kickbutton zum besser postierten mitspieler passt, der dann gleich spektakulär
  // abschließt oder selbst schießt“): Pause-Menü „Einfach“, Standard aus. Am Ball prüft das Spiel alle easyTakt s, ob ein Mitspieler deutlich
  // besser steht (≥ easyVorteil m näher am Tor, frei, sicherer Passweg) → Pass ohne Knopf; der Empfänger nimmt direkt ab (Luft-Technik bzw.
  // Schuss beim Ankommen). Steht der Ballführer selbst gut (≤ easySchuss m, Tor vorn), schießt er. Kick-Knopf hat Vorrang.   [?easy=1]
  // n15 E4 (src/sim/skills.js): zehn Skill-Moves zum Ausweichen, ohne Knopf, wenn der Ballführende angegriffen wird. Chance zu versuchen: Mensch
  // skillChance, Bots skillBot; gelingt mit skillQuote (Mensch) bzw. 40/50/60 % je Bot-Stufe; höchstens einer je skillPause s. 0 = aus [?skills=0]
  akro2: 1,               // n15 E5: 22 Akrobatik-/Tricking-/Kampfsport-Kontakte (technique.js AKRO2); 0 = aus [?akro2=0]
  // W1712 (Peter 17.12.: „Die Bandenkick Spezialkicks aufs Tor sehen sich teilweise recht ähnlich“): aufs Tor nur noch die Spezialkicks
  // mit eigener Silhouette (technique.js SPEZIAL_ZUSAMMEN: 9 Doppelgänger zusammengelegt, für Pässe aus der Luft bleiben sie), und derselbe
  // Spieler nimmt nicht zweimal hintereinander dieselbe Spezialtechnik, wenn eine fast gleich gute andere geht. 0 = Wahl wie 0.17.7 [?spezialMix=0]
  spezialMix: 1,
  // W2112 (Peter 21.12.2026: „Bandenkick brauch dringend Rabona flanken und Torschüsse 😄“): Rabona (src/sim/rabona.js) – Schussbein hinter
  // dem Standbein durch. rabonaAnteil = Anteil der passenden Flanken (von der Seite, falscher Fuß bzw. Ball auf der abgewandten Seite),
  // rabonaSchuss = Anteil der passenden Torschüsse (halbspitzer Winkel/Strafraumkante; wächst mit rabonaAnteil mit), rabonaAushol = s
  // Ausholen, rabonaWucht = Tempo relativ zum Vollspann, rabonaStreu = Streuung, rabonaFrei = m Platz. 0 = Stand 0.20.1   [?rabona=0]
  rabona: 1, rabonaAnteil: 0.23, rabonaSchuss: 0.105, rabonaAushol: 0.17, rabonaWucht: 0.85, rabonaStreu: 1.25, rabonaFrei: 0.65,
  // Peter 19.12.2026 („dreht sich dieser meia lua de compasso in die falsche richtung?“): Fersen-Drehkicks (Meia Lua de Compasso, Spinning
  // Hook, Twio, Armada) drehen über die Schulter des Schussbeins (rechtes Bein → nach rechts, von oben im Uhrzeigersinn, Ferse führt);
  // vor dem Absprung dreht die Figur schon in die Ausgangslage, kein 180°-Ruck beim Absprung. 0 = Stand 0.17.7        [?drehfix=0]
  drehfix: 1,
  // Peter 19.12.2026 („Schuss-Animationen generell etwas zu spät“): Schwung- und Technik-Pose der Bodenschüsse laufen so viele s vor –
  // das Bein ist beim Kontakt schon fast vorn statt erst 0,2 s danach (nur Grafik, avatars.js). 0 = Stand 0.17.7      [?animvor=0]
  animvor: 0.15,
  skills: 1, skillQuote: 0.5, skillChance: 0.7, skillBot: 0.15, skillPause: 1.2,
  // Chaos-Modus (Peter 20.11.): alle chaos s (Standard 3) am Ball ein zufälliger Trick, auch ohne Druck. 0 = aus [?chaos=0]
  // n16: der Chaos-Modus ist durch die freien Dribbeltricks (dribbel) ersetzt – er startete am Ball bei 3 von 4 Ballbesitzen einen Trick (auch
  // bei Bots), blockierte währenddessen den Kick und halbierte die Tore im Selbstspiel (26 → 13 je Spiel). ?chaos=3 = Stand 0.11.1
  chaos: 0,
  // n16 (Peter 18.11.: „Bandenkick fehlen mir die Dribbeltricks“, src/sim/skills.js FREI): freie Dribbeltricks beim Laufen mit Ball, ohne
  // Knopf – einmal je Ballbesitz gewürfelt (Mensch dribbelMensch, Bots dribbelBot, beides × dribbel), ausgelöst bei der Annahme (≤ dribbelAnnahme s)
  // oder sobald ein Gegner ≤ dribbelNah m ist; Kick bricht ab. 0 = aus, 2 = doppelt so oft                         [?dribbel=]
  // Peter 11.12. („Dribbeltricks werden trotz Ankündigung nicht immer durchgeführt“): ein angesagter freier Trick läuft zu Ende – kein Abbruch
  // mehr, nur weil ein Gegner herankommt (vorher ≤ 1,6 m: gemessen 18 von 25 angesagten Tricks abgebrochen, trick_mensch_probe.mjs). Er endet
  // nur, wenn der Gegner den Ball erobert, der Ball wegspringt oder der Kick-Knopf gedrückt wird. Stand 0.17.0: ?dribbelAbbruch=1.6
  dribbel: 1, dribbelMensch: 0.9, dribbelBot: 0.03, dribbelAnnahme: 0.5, dribbelNah: 4, dribbelFrei: 2.5, dribbelAbbruch: 0, dribbelTorD: 11,
  // Peter 20.11.: Zielmarker für Pass und Torschuss aus (bringen nichts). 1 = wieder an [?zielhilfe=1]
  zielhilfe: 0,
  // Peter 21.11.: alle Boden-Markierungen im Spiel aus (Ring + Pfeil unter dem gesteuerten Spieler, goldener Traumpass-Ring,
  // Tormann-Bodenring). Wiederholungs-Effekte bleiben. 1 = Stand 0.11.1 [?marker=1]
  marker: 0,
  // Peter 21.11. abends: der farbige Ring unter der gesteuerten Spielfigur soll bleiben (zeigt, wen man steuert) – nur der Ring,
  // ohne Richtungspfeil. 0 = auch der Ring aus (Stand 0.12.0) [?spielerring=0]
  spielerring: 1,
  // Peter 22.11.: „die großen aber unnötigen Meldungen zB GRÄTSCHE bitte abstellen“ – im laufenden Spiel kein großes Banner mehr für
  // Grätsche, „Kein freier Pass“, Aus, Gefangen, Rückpass. Tor, Halbzeit, Golden Goal, Abpfiff und Trainings-Meldungen bleiben. 1 = alt [?meldungen=1]
  trickname: 0,           // Peter 29.12.: „die Tricks müssen auch nicht beschrieben werden“ – kein Trick- und Techniktext [?trickname=1]
  meldungen: 0,
  // Peter 22.11.: „wenn der Ball sehr hoch in der Luft ist bitte einen kleinen weißen Punkt am Feld anzeigen wo er hinfallen wird“ –
  // ab einer Scheitelhöhe von landeH m zeigt ein kleiner weißer Punkt den ersten Aufsetzer (Ballvorhersage im Käfig), bis der Ball
  // aufsetzt oder berührt wird. 0 = aus [?landepunkt=0]
  landepunkt: 1, landeH: 3,
  // Spielspaß-Prüfung 28.11.: nach dem Abpfiff Knopf „↻ Neues Spiel“ unter dem Spielstand und „Sieg/Niederlage/Unentschieden“ im
  // Spielstand (vorher nur „Abpfiff“, Neustart nur über ☰ → Neu starten). 0 = alt [?endknopf=0]
  endknopf: 1,
  // Spielspaß-Prüfung 28.11.: Halbzeit und Restzeit im Spielstand 14 px voll deckend statt 12 px / 85 % (am Handy kaum lesbar), lange
  // Banner-Unterzeilen brechen um statt abgeschnitten zu werden. 0 = alt [?zeitgross=0]
  zeitgross: 1,
  // Spielspaß n2 (Peter 28.11.: „alles umsetzen“), sonderregeln.js – nur im echten Spiel, Training/Tests unverändert:
  // Bonus-Stern (D1): ab sternT0 s Spielzeit ein goldener Stern in der Hälfte vor dem blauen Tor, sternDauer s sichtbar; Ball
  // hindurch → nächstes Tor binnen sternBonus s zählt doppelt; nächster Stern sternAbst s danach. Zeiten für 2-min-Halbzeiten
  // (wachsen mit ?dauer=). 0 = aus [?stern=0]
  // Peter 02.12.: „schalt den komischen stern ab“ → Standard 0 [?stern=1 = an]
  stern: 0, sternT0: 25, sternAbst: 35, sternDauer: 15, sternR: 1.0, sternBonus: 20,
  // Regel-Karten (D2): Mitte 1. Halbzeit „Goldener Ball“ (goldDauer s jedes Tor doppelt), 2. Halbzeit „Bandentor doppelt“,
  // Mitte 2. Halbzeit wieder Goldener Ball. 0 = aus [?regelkarten=0]
  regelkarten: 1, goldDauer: 25,
  // Peter 02.12.: „2x golden goal nur in den letzten 30s der 2. Halbzeit“ – der Goldene Ball (jedes Tor zählt doppelt) läuft nur noch
  // in den letzten goldEnde Sekunden der zweiten Halbzeit (echte Sekunden, bis zum Abpfiff); die Karten „Goldener Ball“ zur Mitte der
  // Halbzeiten und „Bandentor doppelt“ entfallen. 0 = Karten wie bis 0.16.1 [?goldEnde=0]
  goldEnde: 30,
  // Peter 13.12. („Und die zeitanzeige neben goldener Ball ausblenden“): die Regel-Zeile zeigt nur „★ Goldener Ball“ ohne die
  // ablaufenden Sekunden (die Spieluhr zeigt sie ohnehin). 1 = mit Zeit wie 0.17.5               [?goldZeit=1]
  goldZeit: 0,
  // Aufholen (Balance): Orange 2 Tore hinten → Blau eine halbe Stufe schwächer, ab 3 eine ganze. 0 = aus [?aufholen=0]
  aufholen: 1,
  // Peter 22.12.2026 („bei Banden Kick läuft meine Mannschaft von Anfang an schneller“, „beide Mannschaften von Anfang an“ schnell): kein Boost,
  // sondern die Tempobremse der Bots (Stufe 2: 88 % = 6,2 m/s, Mensch 7,0). Im echten Spiel laufen jetzt alle Feldspieler beider Mannschaften
  // mit mindestens botTempo × Lauftempo, also so schnell wie der Mensch. 0 = Bremse wie 0.18.0          [?botTempo=0]
  botTempo: 1,
  // Peter 20.12.2026 („bau in der goldener Ball Zeit einen geheimem Boost für das Team ein das hintenliegt (schneller laufen, mehr
  // Ballkontrolle, härtere und genauere Schüsse) bis es ausgleicht oder in Führung gelangt, dann wechselt der Boost ans andere Team das
  // jetzt hintenliegt bis zum Abpfiff. Kein Boost bei Gleichstand“; Nachtrag 22.36: „das hinten liegende team soll in den tests meistens
  // zumindest bis auf ein tor herankommen“). Sonderregeln.goldBoost (sonderregeln.js): solange der Goldene Ball läuft, bekommt das Team
  // mit weniger Toren (angezeigter Stand) unsichtbar Stärke w (0…1, geglättet mit goldBoostGlatt s), Mensch und Bots. Je Regler × w:
  // Lauf-/Sprinttempo und Antritt + goldBoostLauf, Ballmagnet + goldBoostMagnet, Magnet-Verlust unter Gegnerdruck − goldBoostSchirm
  // (Anteil), Schusstempo + goldBoostSchuss, Schuss-Zielfehler − goldBoostZiel, Ballmagnet des führenden Teams − goldBoostGegner.
  // Keine Anzeige (nur ?goldBoostZeigen=1: kleine Markierung in der Regel-Zeile). 0 = Stand 0.17.9 [?goldBoost=0]
  // Zusätzlich (Nachtrag): Tormann des führenden Teams reagiert langsamer/greift kürzer/fängt unsicherer (goldBoostTorwart, bots.js), Bots des
  // Boost-Teams schießen öfter (Schuss-Nutzwert × 1 + goldBoostMut). Gemessen (W2012_GOLDBOOST_BERICHT.md): Tempo half kaum, Magnet nichts,
  // Schüsse und Tormann am meisten; Startwerte des Briefs (0,12/0,35/0,12/0,5) reichten nicht → Tempo 0,2 (Richtwert ≤ 0,3), Schuss 0,4, Ziel 1.
  // Peter 22.12.2026: im Goldenen Ball „ein Extra Boost (aber jetzt wirklich) für die hinten liegende Mannschaft“ → Tempo 0,3 statt 0,2: Blau kam
  // hinten liegend nur auf 7,4 m/s gegen 7,0 des Menschen (kaum merkbar), jetzt 9,1 gegen 7,0. [?goldBoostLauf=0.2 = 0.18.0]
  goldBoost: 1, goldBoostLauf: 0.3, goldBoostMagnet: 0.35, goldBoostSchirm: 0.5, goldBoostSchuss: 0.4, goldBoostZiel: 1,
  goldBoostGegner: 0.3, goldBoostTorwart: 0.6, goldBoostMut: 1, goldBoostGlatt: 0.4, goldBoostZeigen: 0,
  // Peter 25.12.2026: „der Aufholboost soll allmählich steigernd schon ab Hz2 beginnen“ – ab Beginn der 2. Halbzeit steigt die Stärke für das
  // Team, das hinten liegt, gleichmäßig von 0 auf goldBoostHz2, im Goldenen Ball dann voll (1). 0 = nur im Goldenen Ball (0.28) [?goldBoostHz2=0]
  // Peter 25.12.2026 (später): „Mach den Aufholboost stärker ab 2. hz“ – beginnt gleich mit goldBoostHz2Von und steigt bis zur vollen Stärke.
  // [?goldBoostHz2Von=0&goldBoostHz2=0.7 = 0.30]
  goldBoostHz2Von: 0.5, goldBoostHz2: 1,
  // Peter 26.12.2026: „Und bitte auch aufholboost in der ersten hz. Der ki gegner tut mir schon leid. Ich muss mir eine richtungstaste drücken um
  // komfortabel zu gewinnen“ – schon in der 1. Halbzeit, sobald ein Team hinten liegt: von goldBoostHz1Von beim Anpfiff auf goldBoostHz1 zur
  // Pause, danach weiter wie oben. 0 = erst ab der 2. Halbzeit (0.34.1)                           [?goldBoostHz1=0]
  goldBoostHz1Von: 0.35, goldBoostHz1: 0.5,
  // … und weil der Boost allein kaum half (gemessen, je 80 Spiele gegen einen überlegenen Menschen: Vorsprung am Ende 5,0 Tore, mit Boost + Feldspielern 3,4, mit Tormann 2,3): liegt Blau gegen den Menschen hinten,
  // spielen seine Feldspieler besser – 1 Tor: aufholBlau/2 Stufen, ab 2 Toren aufholBlau Stufen (höchstens Stufe 3). Der Tormann (Peter früher:
  // „Cpu goalie ist zu stark“) wächst erst ab 2 Toren Rückstand: aufholTor/2 Stufen, ab 3 Toren aufholTor. Gegenstück zu aufholen, ohne Anzeige,
  // beim Ausgleich sofort weg. 0 = 0.34.1                                                  [?aufholBlau=0&aufholTor=0]
  aufholBlau: 1, aufholTor: 1,
  // Peter 26.12.2026: „Vielleicht kannst du den Boost unauffälliger machen zB ein genialer Sonntagsschuss der „zufällig“ unhaltbar ist“ – dem Team,
  // das hinten liegt, gelingt ab und zu ein angeschnittener Schuss aus sonntagVon…sonntagBis m genau ins Kreuzeck; der Tormann springt
  // sonntagSpaet s zu spät. Frühestens sonntagWarte1 s (1 Tor hinten) bzw. sonntagWarte2 s (ab 2 Toren) nach dem letzten Tor oder Sonntagsschuss
  // (Zeiten für 90 s je Halbzeit, ± 40 % Zufall). Er bringt höchstens den Ausgleich, nie die Führung. 0 = aus     [?sonntag=0]
  sonntag: 1, sonntagWarte1: 38, sonntagWarte2: 16, sonntagVon: 7, sonntagBis: 15, sonntagSpaet: 0.3,
  // Peter 02.01.2027: „die npc sonntagsschüsse nicht an der Mittellinie ohne Torparadeversuch abfeuern das ist zu auffällig. Vielleicht eher im
  // letzten spielfelddrittel mit tw hechten“ – nur noch aus dem letzten Drittel vor dem Tor (ab sonntagNah m), und der Tormann hechtet immer:
  // sonntagSprung s nach dem Schuss zur richtigen Seite, die Hände kommen sonntagKurz m zu kurz. 0 = wie bis 0.56.1   [?sonntagTw=0]
  sonntagTw: 1, sonntagNah: 5, sonntagSprung: 0.07, sonntagKurz: 0.3, sonntagFrei: 0.9,
  // Peter 26.12.: „Vielleicht kannst du den Boost unauffälliger machen zB ein genialer Sonntagsschuss der „zufällig“ unhaltbar ist“ – ab Stufe
  // boostMild (2 = Mittel) kein sichtbarer Boost mehr (Lauftempo, Schusstempo, schwächerer Tormann, aufholTor), dafür kommt der Sonntagsschuss
  // früher. Je 40 Spiele: Stufe 2 Endabstand 0,1 (vorher 0,2), ≥ 4 Tore vorn 2 %. Auf Stufe 1 bleibt der Boost: ohne ihn gewinnt Orange 87
  // statt 65 %. 0 = auf allen Stufen wie auf Stufe 1                                            [?boostMild=0]
  boostMild: 2, sonntagMild1: 28, sonntagMild2: 10,
  goldBoostTrab: 1, // Peter 22.12.: Bots des Boost-Teams traben nicht, sie laufen immer voll. 0 = 0.18.0 [?goldBoostTrab=0]
  // Trickname rückt tiefer, solange ein Banner läuft; Banner hoch umbrechen statt abschneiden; „Ball in der Hand“-Leiste weicht Regel-Zeile/Banner aus (Spielspaß-Prüfung) [?trickplatz=0]
  trickplatz: 1,
  // Peter 22.11.: „kick button soll aus dem Mittelfeld mehr flanken und hoch passen anstatt aufs Tor pfeffern“ (akro.js einKnopfArt):
  // Ball im Mittelfeld (≥ mfX m vor der gegnerischen Grundlinie, nicht in der eigenen Hälfte) → der Ein-Knopf spielt den hohen Pass/
  // die Flanke, sobald irgendein Mitspieler anspielbar ist (auch wenn der Stick aufs Tor zeigt); Schuss nur bei Torchance ≥ mfSchuss
  // oder leerem Tor. 0 = Stand 0.12.1 [?mfflanke=0]
  mfflanke: 1, mfX: 8, mfSchuss: 0.65,
  // Peter 02.12.: „wenn ein spieler mittig vor dem tor steht soll er nicht seitlich abgeben sondern aufs tor schießen“ (akro.js
  // mitteZone): Ball mittig vor dem gegnerischen Tor (≤ mitteX m vor der Grundlinie, seitlich höchstens halbe Torbreite + mitteRand m)
  // → der Ein-Knopf schießt immer, auch wenn der Stick zur Seite zeigt; Bots spielen von dort keinen Pass zum Mitspieler (sie
  // schießen oder gehen noch einen Schritt). Nicht in Übungen. 0 = alt [?mitteschuss=0]
  mitteschuss: 1, mitteX: 8, mitteRand: 1.5,
  // Peter 22.11.: „Mitspieler sollen mehr in den freien Raum vors Tor laufen“ (bots.js supportSpot): hat die eigene Mannschaft den
  // Ball (nicht im eigenen Drittel), sucht die vordere Anspielstation auch freie Plätze 3,5–7 m vor dem gegnerischen Tor (außerhalb
  // des Torraums), Bonus vorK für Tornähe, und sprintet hin. 0 = Stand 0.12.1 [?vorstoss=0]
  vorstoss: 1, vorK: 2.5,
  // n16 B (Peter 21.11.: „aus der Ecke eher flanken als schießen“, src/sim/akro.js eckZone): Ball in der Eckzone (≤ eckX m vor der
  // Grundlinie, seitlich neben dem Tor, Toröffnung < eckWinkel °) → Ein-Knopf (Mensch) spielt die Flanke (hoher Pass vor das Tor) statt
  // zu schießen, Schuss nur bei Torchance ≥ eckSchuss bzw. leerem Tor; Bots: Schuss-Nutzen × eckBot, Pässe vor das Tor × eckPassBonus.
  // 0 = Stand 0.11.1                                                                                   [?eckflanke=0]
  // n16 C (Peter 21.11.: „Torabstoß/Abwurf/Abschlag des Tormanns darf nicht abgefangen werden können“, rules.js release/abstossSperre):
  // Abwurf mit einem Gegner im Weg wird zum hohen Abschlag über ihn hinweg; bis zur ersten Berührung eines Mitspielers (höchstens
  // abstossT s, Ball tot oder in der Hand) kommt kein Gegner an den Ball (Fuß, Kopf, Körper, Grätsche, Hände). Gilt für Mensch-Tormann,
  // Auto-Torwart und Bots. 0 = Stand 0.11.1                                                              [?abstoss=0]
  abstoss: 1, abstossT: 5,
  // Peter 11.12. (Schusssperre nach Abstoß, rules.js schussSperre): endet der Abstoß-Schutz (erste Berührung eines Mitspielers bzw. nach
  // abstossT s), darf der Gegner noch abstossSchuss s nicht aufs Tor schießen – Kick-Knopf spielt dann einen Pass bzw. behält den Ball,
  // Bots passen oder dribbeln. Wirkt nur mit ?abstoss=1. 0 = Stand 0.17.0                                 [?abstossSchuss=0]
  abstossSchuss: 2,
  // Peter 13.12. („Die 2 sek Schusssperre für den Gegenspieler nach Torwartabspiel funktioniert auch noch nicht“, rules.js tormannAbspiel):
  // die Sperre galt nur nach Abwurf/Abschlag aus der Hand und endete 2 s nach der ersten Mitspieler-Berührung; spielte der Tormann den Ball
  // mit dem Fuß (Pass, Befreiung, Volley), gab es gar keine – im Selbstspiel schoss der Gegner 0,4–0,6 s danach. Jetzt: nach JEDEM Abspiel
  // des Tormanns (Hand oder Fuß; Mensch-, Auto- und Bot-Tormann) mindestens abstossSchuss s keine Torschüsse des Gegners (auch kein Volley/
  // Kopfball/Grätschenschuss, der schon vorher geplant war); aus der Hand weiterhin bis abstossSchuss s nach Ende des Abstoß-Schutzes.
  // 0 = Stand 0.17.4                                                                                    [?tormannSperre=0]
  tormannSperre: 1,
  // Peter 11.12. („Spieler, die im letzten Viertel seitlich des Tors stehen, flanken eher als dass sie aufs Tor schießen“): Eckzone =
  // letztes Viertel (fieldL/4 = 6 m vor der Grundlinie, vorher 5), seitlich neben dem Tor (|z| ≥ goalW/2 + eckRand), ohne Winkel-Grenze
  // (eckWinkel 180, vorher 20°); Mensch flankt dort immer, wenn ein Mitspieler anspielbar und das Tor nicht leer ist (eckSchuss 1,01 – die
  // Torchance-Schätzung lag aus dem spitzen Winkel bei 0,99, obwohl im Selbstspiel 0 von 18 solchen Schüssen trafen; vorher 0,45), Bot-Schuss-Nutzen × 0,1 (vorher 0,2), Pässe vor
  // das Tor × 1,6 (vorher 1,3). Mittig vor dem Tor (mitteZone) bleibt „immer Schuss“. Stand 0.17.0: ?eckX=5&eckWinkel=20&eckSchuss=0.45&eckBot=0.2&eckPassBonus=1.3
  // Peter 11.12. abends („Neben dem Tor gibt es noch immer ausschließlich Torschüsse“ – Kick-Knopf kurz vor der Torauslinie neben dem Tor):
  // die Flanke/der Rückleger von dort in die Mitte vor dem Tor zählt als „nach vorne“ (vorwaerts – vorher musste der Treffpunkt näher am Tor
  // liegen als der Ball, was neben dem Tor fast nie ging, also blieb nur der Schuss); ohne anspielbaren Mitspieler Flanke in den Raum vor
  // das Tor. 0 = Stand 0.17.1                                                                                         [?eckVorMitte=0]
  eckVorMitte: 1,
  // s Zeitreserve, ab der neben dem Tor die knappe Flanke statt des Schusses kommt. Gemessen (Skript, Kick-Knopf neben dem Tor): -0,3 →
  // 72 Flanken/28 Schüsse, aber rund 2 von 3 dieser Flanken fängt der Gegner ab; 0,1 → fast nur Schüsse (92 %), kaum abgefangen.
  // Peter wollte Flanken statt Schüsse – zum Ausprobieren: ?eckSicher=0.1 (nur sichere Flanken)
  eckSicher: -0.3,
  // Peter 11.12. abends: „mitteZone sollte wirklich nur die Verlängerung der Stelle sein, wo die Torraumlinie die Außenlinie auf beiden
  // Seiten des Tors berührt“ – Mitte (immer Schuss) = |z| ≤ torraum (3 m, bisher halbe Torbreite + mitteRand = 3 m, also gleich breit),
  // Ecke neben dem Tor (Flanke) gleich ab dort statt erst ab 2,3 m (halbe Torbreite + eckRand). 0 = Stand 0.17.1    [?mitteTorraum=0]
  mitteTorraum: 1,
  mitteExtra: 0,          // m: Mitte (und Beginn der Ecke) so viel weiter außen als die Torraumlinie (Peter: „oder von mir aus ein bisschen
                          // weiter außen“ – Standard genau an der Linie)                                          [?mitteExtra=0.5]
  // Peter 12.12. („schießt noch immer direkt aus spitzem Winkel … den Winkel zum Tor als Grund zum Flanken verwenden“, vorwaerts.js
  // spitzZone): ≤ spitzX m vor der Grundlinie, seitlich außerhalb der Toröffnung (halbe Torbreite + spitzMund m), Linie zur Tormitte
  // ≥ spitzWinkel ° neben der Torachse → Kick-Knopf flankt wie in der Ecke (auch innerhalb der Torraum-Breite). 0 = Stand 0.17.2 [?spitzflanke=0]
  spitzflanke: 1, spitzWinkel: 50, spitzMund: 0.3, spitzX: 6,                                                 // [?spitzWinkel=60]
  eckflanke: 1, eckX: 6, eckRand: 0.8, eckWinkel: 180, eckSchuss: 1.01, eckBot: 0.1, eckPassBonus: 1.6,
  easy: 0, easyTakt: 0.3, easyVorteil: 1.5, easySchuss: 7.5, easyFrei: 1.8, easySicher: 0.05,
  kickimmer: 1,
  // n15 E10 (Peter 16.11.: „Ballmagnet/Ballführung verstärken. Ich verliere den Ball bei Richtungswechsel und kann ihn aus der Luft nicht
  // mitnehmen“): Haltekraft +50 % (magnetK/Acc/C), Magnet lässt bei Wende/Kehrtwende weniger los, Reichweite +50 % (reach, cutReach, reachH),
  // Annahme aus der Luft großzügiger (Abstand annahmeD/annahmeDPass m, Relativtempo annahmeRel m/s, auch leicht steigende Bälle bis
  // annahmeVy m/s, Blickwinkel annahmeBlick) und auch mit vorgemerktem Kick, wenn kein Luft-Kick ansteht. 0 = Stand vor Nachtrag 2 [?ballfuehrung=0]
  ballfuehrung: 1,
  // Peter 23.12. („Das einzige was noch fehlt ist eine gute Mitnahme bzw Ballführung, momentan ist fast nur tiki taka möglich. Vielleicht mehr
  // Magnet?“): Ursache war nicht zu wenig Magnet, sondern der Führ-Kontakt. Mit magnet 3 ist die Vorlagezeit so kurz, dass ein Ball neben
  // oder hinter dem Fuß mit ~10 m/s weggestoßen wurde (Läufer ~3 m/s); ab 5 m/s Unterschied lässt der Magnet los, der Ball war weg.
  // Jetzt höchstens fuehrPlus m/s schneller als der Läufer in Stick-Richtung (mindestens fuehrMin). 0 = Stand 0.21.0   [?fuehrung=0]
  // Dazu: Mitspieler nehmen dem Gesteuerten den Ball nicht mehr vom Fuß (≤ fuehrT s nach seiner Berührung), und sein Abschirmen gilt auch
  // für einen hüpfenden Ball bis fuehrHoch m (vorher 0,5 m: der Gegner pflückte ihn bei der Mitnahme herunter).
  fuehrung: 1, fuehrPlus: 2.5, fuehrMin: 4, fuehrT: 1, fuehrHoch: 1.3,
  // Mitnahme aus der Luft: Magnet bis fuehrMagH m Ballhöhe (vorher 0,25: nach dem Aufsetzen hüpfte er davon). Alles nur für den
  // gesteuerten Spieler, reine Bot-Spiele bleiben bitgleich (ballhalten_probe.mjs)
  // Und der Magnet lässt erst ab fuehrMagRel m/s Unterschied los (vorher 5) und zieht den Ball auch nach vorn mit, wenn er mehr als
  // fuehrZugAb m zurückbleibt (Stärke fuehrZug; vorher bremste er nur: nach einer Wende lief der Spieler dem Ball davon)
  fuehrMagH: 0.8, fuehrMagRel: 8, fuehrZug: 0.6, fuehrZugAb: 0.1,
  // Ausgleich: Bots grätschen gegen den Gesteuerten × fuehrGraetsche so oft, auch bei eng geführtem Ball (sonst war Stufe 3 ohne Pass 4,8 : 0,8)
  fuehrGraetsche: 1,
  // n15 E9 (Peter 16.11.: „wenn torwart ball hält soll ein mitspieler vor stürmen als anspielstation“): hält der eigene Tormann den Ball,
  // sprintet der Mitspieler mit dem freiesten Laufweg nach vorn in einen freien Raum (Mittellinie bis gegnerisches Drittel, Seite mit weniger
  // Gegnern), der zweite bietet sich kurz und sicher an; Abwurf/Abschlag (Automatik und Kick-Knopf) bevorzugt in den Lauf des Vorstürmers,
  // sonst sicher kurz. 0 = vorher                                                                    [?anspiel=0]
  anspiel: 1,
  anspielSicher: 1,       // der zweite Mitspieler bietet sich am freiesten Punkt kurz an (0 = bleibt bei seiner normalen Absicherung)
  anspielReserve: 0.25,   // s: so viel später als der Ball muss jeder Gegner am Treffpunkt sein
  anspielWarten: 0.6,     // s: so lange wartet der Tormann höchstens, bis der Vorstürmer über der Mittellinie ist
  annahmeD: 1.1, annahmeDPass: 1.35, annahmeRel: 16, annahmeVy: 2, annahmeBlick: -0.5,
  // n15 E2 (Peter 14.11.: „kein schuss aufs tor aus der eigenen hälfte … lieber hoher befreiungsschlag ins mittlere drittel oder schuss zu
  // einer der gegnerischen ecken“): aus der eigenen Hälfte nie aufs Tor (Mensch, Bots, Luftbälle, Megaferse/Fallrückzieher) – freier
  // Mitspieler → Pass, sonst hoher Befreiungsschlag ins mittlere Drittel (Landepunkt frei von Gegnern) oder in eine gegnerische Ecke
  // (Abpraller). 0 = Stand 6416fb8                                                                    [?eigenhaelfte=0]
  eigenhaelfte: 1,
  // Peter 09.12. (Teil K, src/sim/vorwaerts.js): „Und die Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte
  // zurückpassen können, beim kick knopf in der gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss
  // möglich.“ Liegt der Ball in der gegnerischen Hälfte, gibt es keinen Pass mit (geplantem) Treffpunkt in der eigenen Hälfte – für alle,
  // auch Bots; der Kick-Knopf des Menschen spielt dort nur Torschuss, Flanke oder Bande nach vorne. Nur im Spiel. 0 = Stand acc9cec [?vorwaerts=0]
  vorwaerts: 1,
  vorMin: 1,              // m: „nach vorne“ = Treffpunkt mindestens so viel näher an der gegnerischen Grundlinie als der Ball
  vorGrund: 6,            // m: Ball höchstens so weit vor der Grundlinie → auch Flanke/Rückleger vors Tor (Treffpunkt näher am Tor)
  vorBots: 0,             // 1 = Bots spielen dort ebenfalls nur nach vorne (0: quer und kurz zurück erlaubt, nur nicht über die Mittellinie) [?vorBots=1]
  vorSicher: 0.04,        // s Zeitreserve der Gegner für Pässe nach vorne zum Mitspieler bzw. in den eigenen Lauf mit dem Kick-Knopf (Flanke,
                          // Bande; sonst Schuss). Beim Bau 0,15 (mit der üblichen Reserve hochSicher, gemeinter Empfänger 0,04 s darunter,
                          // wurden 12–16 statt 6–7 % abgefangen – damals mit den Flanken in den freien Raum, jetzt vorSicherFl). Nacharbeit
                          // 10.12., Skript-Mensch 1944 Drücke je Größe: 0,02 / 0,04 / 0,06 → abgefangen 3 gegen 3 7,1 / 6,5 / 6,1 %, 4 gegen 4
                          // 5,9 / 5,0 / 4,5 % (vorher ohne Regel auf denselben Drücken 8,2 bzw. 7,4 %); die Pässe zwischen 0,02 und 0,04 s
                          // gingen zu 18 % an den Gegner, weniger Reserve (−0,02) brachte 4 gegen 4 über den alten Wert
  // Nacharbeit 10.12. (Peter 22.11.: „kick button soll aus dem Mittelfeld mehr flanken und hoch passen anstatt aufs Tor pfeffern“ gilt
  // weiter): mit vorwaerts war der Kick-Knopf in der gegnerischen Hälfte zu 92 % ein Schuss. Ball im Mittelfeld (≥ mfX m vor der
  // Grundlinie), keine gute Chance (< mfSchuss) und der Tormann im Tor → erst Flanke zum Mitspieler vorne, Flanke in den freien Raum, Bande
  // nach vorne (zum Mitspieler oder in den eigenen Lauf), erst dann der Schuss (pass.js planVorMf). Näher am Tor wie gebaut.
  // 0 = Ersatzfolge wie beim Bau von Teil K (Schuss zuerst, auch aus der Distanz); ?vorZone=0&vorSicher=0.15 = Stand 514946f   [?vorZone=0]
  vorZone: 1,
  vorSicherFl: 0.15,      // s Zeitreserve der Pässe in den freien Raum (planRaum, Flanke vor das Tor planVorFlanke; wie beim Bau) – gemessen
                          // gingen diese Flanken mit 0,06–0,1 s Reserve zu 56 % an den Gegner                         [?vorSicherFl=]
  immerNah: 10, immerMax: 3, immerLunge: 0.75, immerHoch: 1.05, immerWechsel: 6, immerSperre: 0.35, immerNot: 0.6, immerEil: 0.45,
  salto: 1,               // Salto-Hacke (Skorpion-Kick) als seltene Luft-Technik, Hackenschuss am Boden [?salto=0]
  // n13 (Peter 07.11.: „Vollspann und Innenrist Außenrist können nur max 120 Grad vom Tor abgefeuert werden …“, src/sim/spektakel.js):
  // Schuss-Tipp mit dem Tor außerhalb ±schusskegel° vor dem Schützen → Lupfer-Pass zum besser postierten Mitspieler (Direktabnahme),
  // Jonglier-Fallrückzieher (Rücken zum Tor, Gegner nicht rechtzeitig da), Megaferse (Rücken zum Tor, Gegner nah) oder Drehung zum Tor
  schusskegel: 60,        // ° halber Kegel, 0 = aus (wie 0.9.x)                                     [?schusskegel=0]
  fallrueck: 1,           // Jonglier-Fallrückzieher bei Rücken zum Tor                              [?fallrueck=0]
  fallrueckBot: 0.4,      // Chance, dass ein Bot ihn in einer passenden Szene versucht (selten)
  fallrueckD: 18,         // m höchstens so weit vom Tor
  jonglApex: 2.3,         // m Scheitel des hochgelupften Balls
  jonglTreff: 1.5,        // m Treffhöhe des Fallrückziehers
  jonglWucht: 1.4,        // × Tempo des selbst aufgelegten Fallrückziehers (≈ 25 statt 18 m/s)
  jonglMax: 34,           // n14: m/s höchstens (mit ?luftwucht=1 wie 0.10.0: × jonglWucht ohne eigene Grenze)
  // n14 (Peter 13.11.: „Fallrückzieher und Kopfbälle härter machen“, air.js luftWucht): Kopf- und Flugkopfball × luftwucht (Grenze
  // 17 → 25,5 m/s), Fallrück-/Seitfallzieher und Salto-Hacke × 1 + 0,75·(luftwucht − 1) (Fallrückzieher 23 → 31,6 m/s). Kopfball-Pässe
  // folgen den Pässen (passtempo). 1 = 0.10.0                                                    [?luftwucht=1]
  luftwucht: 1.5,
  jonglQ: 0.2,            // + Qualität (Lage) – der Ball liegt genau im Treffpunkt
  jonglStreu: 0.45,       // × Streuung (Fallrückzieher aus dem Spiel 4,8° → ≈ 2,2°, etwas mehr als ein Vollspann)
  jonglUeberrascht: 0.12, // s: so viel später reagiert der Tormann auf den Fallrückzieher (vom Jongliertrick überrascht)
  rivaldo: 0.15,          // Chance auf die Einblendung „RIVALDO!“ statt „FALLRÜCKZIEHER!“
  megaferseD: 16,         // m Megaferse höchstens so weit vom Tor
  megaferseV: 27,         // m/s Tempo der Megaferse (Hacke bis 0.9.x: ≤ 19)
  lupferD: 9,             // m Empfänger des Lupfer-Passes höchstens so weit vor dem Tor …
  lupferFrei: 2.2,        // m … und so frei (nächster Feldspieler des Gegners)
  // Pässe immer hoch (src/sim/hochpass.js): Lupfer/Flanke, Ankunft beim Mitspieler in Volley-, Brust- oder Kopfhöhe. Empfänger nur
  // über einen freien Passweg: Flugbahn gegen die Erreichbarkeit der Gegner (inkl. Sprung) geprüft, sonst der nächste freie
  // Mitspieler, sonst behalten (Hinweis). hochSicher = Zeitreserve (s), die jeder Gegner zu spät kommen muss.
  hochpass: 1,            // 0 = flache Pässe wie 0.8.0                                               [?hochpass=0]
  // n14 (Peter 13.11.: „mach die pässe alle höher und schneller“): alle hohen Pässe (Mensch, Bots, Direktpässe aus der Luft) mit
  // höherem Bogen UND mehr Tempo. Höherer Scheitel allein heißt längere Flugzeit – deshalb mit Vorwärtsdrall (Topspin, (passtempo − 1)
  // × 100 U/s, bei 1,25 also 25 U/s statt 2,5 U/s Rückdrall) und dem stärkeren Magnus aus n14: der Ball steigt steil und fällt scharf.
  // Der Löser wählt unter den sicheren Bahnen die mit Scheitel ≈ passhoch × Scheitel der flachsten Bahn (0.10.0 wählte die flachste).
  // Abfang-Schutz (Zeitreserve) zählt weiter zuerst. passhoch=1&passtempo=1 = 0.10.0                        [?passhoch=1&passtempo=1]
  passhoch: 1.5,          // × Scheitel                                                               [?passhoch=]
  passtempo: 1.25,        // Tempo-Stufe: Vorwärtsdrall, Tempo-Grenzen der hohen Pässe × passtempo, Annahme bis 13 × passtempo m/s [?passtempo=]
  hochScheitelW: 1.0,     // Gewicht des Scheitel-Ziels in der Bahnwahl (je m daneben)
  hochAnkunft: 12,        // m/s × passtempo: höchstes Ankunftstempo einer n14-Bahn (0.10.0 ohne Grenze, Wahl bevorzugte ≤ 10)
  hochSicher: 0.06,       // s                                                                        [?hochSicher=]
  hochGemeint: 0.1,       // s weniger Reserve für den gemeinten Empfänger (Stick) als für einen anderen  [?hochGemeint=]
  hochLesen: 0.3,         // s bis ein Gegner auf den hohen Pass reagiert (Reaktion + Lesen)
  direktLuft: 0.8,        // × Chance (Stufe: airTry), dass ein Bot einen hohen Pass direkt aus der Luft weiterspielt
  botSicher: 0.035,       // s: Bots passen nur ab dieser Zeitreserve (Stufe 1: × 2,5, Stufe 3: × 0,4); n13: 0,015 statt −0,03 – mit g 8,8 fliegen hohe Pässe länger, sonst 22 % abgefangen; n14: 0,035 (mit dem stärkeren Abschirmen spielten Bots öfter unter Druck ab: 10,7 statt 8,9 % abgefangen, mit 0,035: 8,1 %) [?botSicher=0.015 = 0.10.0]
  kurvenpass: 1,          // Kurvenpass mit Effet um einen Gegner herum (zusätzliche Option für freie Passwege)
  // n14: jeder hohe Innenseit-/Außenrist-Pass bekommt Effet (Kurvenpass-Bahn, der Löser wählt die sicherere Seite); gerade nur, wenn
  // kein angeschnittener Weg sicher ist. 0 = wie 0.10.0 (gerade, Effet nur als Ausweg um einen Gegner)          [?passEffet=0]
  passEffet: 1,
  // n14 (Peter 13.11.: „Der Passknopf soll immer in den freien Raum richtung tor gehen, am rand gerne über bande“, src/sim/pass.js
  // planRaum): Pass-Tipp = Steilpass in den freien Raum vor einen Mitspieler Richtung gegnerisches Tor (er läuft automatisch ein);
  // Stick wählt nur den Mitspieler/die Seite, ohne Stick der mit dem meisten Raum. Randlage (≤ raumRand m an der Längsbande) →
  // bevorzugt über die Bande. Kein sicherer Raum → sicherste Option wie 0.10.0. 0 = Passwahl wie 0.10.0         [?passraum=0]
  passraum: 1,
  raumKegel: 60,          // ° Stick zeigt auf diesen Mitspieler
  raumGewinn: 1.0,        // m Treffpunkt mindestens so viel näher am gegnerischen Tor als der Ball
  raumFrei: 0.1,          // s Empfänger mindestens so viel früher am Treffpunkt als jeder Gegner (grob, vor der Bahnprüfung)
  raumRand: 3,            // m an der Längsbande → Bandenpass bevorzugt (0 = nie)
  raumBandeVorteil: 0.25, // s: so viel sicherer muss der direkte hohe Pass sein, damit er statt der Bande gewählt wird
  raumSpaet: 0.15,        // s: so viel später als der Ball darf der Empfänger am Treffpunkt sein (Laufzeit mit Antritt geschätzt)
  raumVersuche: 4,        // höchstens so viele Treffpunkte mit der vollen Bahnprüfung (Rechenzeit am Handy)
  // n12 (Peter 05.11.: „der schöne Laufpass an die Spitze … prallt an ihm nach hinten ab“): Der laufende Empfänger eines Passes vom
  // Mitspieler legt den Ball mit der ersten Berührung (Kopf/Brust/Oberschenkel bzw. Fuß, auch wenn der Ball von hinten an den Körper
  // kommt) in seine Laufrichtung vor – Balltempo so, dass er nach mitnahmeZeit s mitnahmeVor m vor dem Fuß liegt. Bis 0.9.0 bekam der Ball
  // bei der Annahme nur ~80 % des Lauftempos (der Läufer lief an ihm vorbei) bzw. prallte vom Körper ab. Ohne Stick läuft der Empfänger
  // danach mitnahmeT s weiter. Steht er (< mitnahmeV), bleibt die Annahme wie bisher; Schüsse und Bälle vom Gegner prallen weiter ab.
  mitnahme: 1,            // 0 = Annahme wie 0.9.0                                                    [?mitnahme=0]
  mitnahmeV: 1.5,         // m/s ab diesem Lauftempo
  mitnahmeVor: 0.8,       // m Vorlage vor dem Fuß …
  mitnahmeZeit: 0.7,      // … nach dieser Zeit
  mitnahmeTor: 1.0,       // ohne Stick: Laufrichtung + 1 × Richtung gegnerisches Tor (liegt es grob vor ihm)
  mitnahmeVoll: 4.0,      // m/s: volle Vorlage erst ab diesem Lauftempo (darunter bis ¼ kürzer)
  mitnahmeT: 0.6,         // s ohne Stick weiterlaufen
  // Peter 26.12.2026 („Die pässe werden immer noch nicht gut angenommen und mitgenommen. Die meiste Zeit rennt meine Figur weg und ball bleibt
  // an der Stelle“, „Auch die Gegner tun sich mit ball Mitnahme schwer. Der pass ballprallt oft am Gegner ab“): gemessen (passannahme_probe.mjs)
  // kommen fast alle Pässe in Kopfhöhe an, der Ball tropfte vom Kopf und war nach 0,7 s nur in 38 % noch am Fuß. Jetzt führt ihn nach der
  // Annahme annahmeFest s lang eine Feder (annahmeW 1/s, höchstens annahmeAcc m/s²) vor den Fuß, solange kommt der Gegner nur per Grätsche dran.
  // Gilt für alle Spieler. 0 = Stand 0.34.1                                                               [?annahmeFest=0]
  annahmeFest: 0.8, annahmeW: 13, annahmeAcc: 70, annahmeVor: 0.1, // Vorlage vor dem Fuß 0,1 m + annahmeVor × Lauftempo (0,04 ließ den Ball im Lauf zu nah: n12)
  // Empfänger-Lauf: der Mensch läuft dem Pass des Mitspielers immer entgegen, der Stick zielt bis zur Ankunft nur (vorher endete die Hilfe,
  // sobald der Daumen über 50° von der Passrichtung abwich – die Figur rannte vom Ball weg). 0 = Stand 0.34.1  [?empfLauf=0]
  empfLauf: 1,
  // Grätsche (Nacht 2c, Peter: „wenn nicht am ball hingrätschen für pass und schuss“): nicht am Ball, Pass oder Schuss
  // gedrückt, Ball bzw. ballführender Gegner ≤ tackleReach m und ein Gegner näher am Ball → Grätsche in Ballrichtung
  graetsche: 1,           // 0 = aus (dann läuft der Spieler wie bisher hin und merkt den Kick vor)    [?graetsche=0]
  tackleReach: 2.5,       // m Abstand Körper ↔ Ball, bis zu dem gegrätscht wird
  graetschKlug: 1,        // Peter 16.11.: gesteuerter Spieler grätscht nur, wenn ein Gegner den Ball führt, nah, nicht von hinten; keine Spitzel-Grätsche [?graetschklug=0 = vorher]
  klugReach: 1.8,         // m Abstand Körper ↔ Ball dafür
  klugAlter: 0.4,         // s: nur so lange nach dem Druck (danach läuft er hin und kickt, keine Grätsche mehr aus dem gemerkten Druck)
  slideT: 0.5,            // s Rutschen
  slideGroundT: 0.6,      // s danach am Boden
  slideSpeed: 6.0,        // m/s Anfangstempo des Rutschens (mindestens, sonst das Lauftempo)
  tackleBall: 0.4,        // m: so viel weiter weg als der Gegner (entlang der Beine) zählt der Ball noch als „zuerst“ (Nacht 2c:
                          // 0,1 – mit dem stärkeren Magnet liegt der Ball enger am Fuß des Gegners, Grätschen sollen weiter erobern)
  tackleShotD: 0,         // Peter 13.11.: kein Torschuss aus der Grätsche (Schuss-Knopf → Pass zum freien Mitspieler, sonst klären); ?tackleShotD=11 = alt (m: Schuss, wenn das Tor näher ist)
  zeitlupe: 1,            // Zeitlupe + Kurz-Zoom bei spektakulären Luftbällen (0 = aus)            [?zeitlupe=0]
  // Peter 13.12.: Zeitlupe im laufenden Spiel zeigt nur den Schuss, danach springt das Bild – „bringt nur Verwirrung“ → aus.
  // Comic-Spektakel bleibt als Einblendung, ohne Zeitlupe/Rückblick. 1 = Stand 0.17.3        [?comicZeitlupe=1]
  comicZeitlupe: 0,
  // Nacht 2d (Peter: „nach tor Actionreplay mit extrem zoom und effekt fan cam slo mo im moment des Ballkontaktes und im
  // Torbereich“): Wiederholung nach jedem Tor im Spiel (nicht im Training), nach replayDelay s Live-Jubel; Tippen überspringt
  replay: 1,              // 0 = aus (sonst im Pause-Menü umschaltbar)                              [?replay=0]
  // Peter 13.11.: zur Halbzeit (max. 2) und nach dem Abpfiff (max. 3, das beste zuletzt) die schönsten Tore als Fan-Edit;
  // 0 = nur der Knopf „Tor des Spiels“ nach dem Abpfiff wie n6                                [?highlights=0]
  highlights: 1,
  // Wunsch 09.12. (Peter: „Und mehr Highlights. Und jedes Tor als replay verfügbar machen“): je Tor des Spiels (auch Gegen- und
  // Eigentore) bleibt ein Clip bis zum nächsten Spiel, höchstens hlSpeicher (≈ 1,2 MB je Clip bei 4 gegen 4; darüber fällt der
  // rangniedrigste heraus, beim neuen Spiel wird alles freigegeben). 0 = bis 08.12.: je Halbzeit die besten 3   [?hlSpeicher=0]
  // Peter 23.12.: „alle Highlights abspielen, nicht nur die besten 6. am besten alle Paraden und Tore“ → 40 (bis 0.22.0: 12)
  hlSpeicher: 40,
  // Highlight-Folge: zur Halbzeit bis zu hlHalb Tore der 1. Halbzeit, nach dem Abpfiff bis zu hlEnde Tore des Spiels (das beste
  // zuletzt als „Tor des Spiels“), 0 = alle gespeicherten. Tippen = nächster Clip, Knopf „Überspringen“ = ganze Folge vorbei. Die Art
  // folgt der Einstellung „Tor-Wiederholung“ (Normal = TV-Wiederholung, mit Fan-Cam = Fan-Edit, Aus = keine Folge von selbst);
  // ?hlart=edit = jeder Clip als Fan-Edit wie bis 08.12.                                                  [?hlHalb=2&hlEnde=3]
  // Peter 23.12.: alle (bis 0.22.0: 4 und 6), dazu hlReihe = 1: Tore, Paraden und Pfostentreffer in der Reihenfolge des Spiels, nach dem
  // Abpfiff das beste Tor als Letztes; 0 = nach Rang wie bis 0.22.0                       [?hlHalb=4&hlEnde=6&hlReihe=0]
  hlHalb: 0,
  hlEnde: 0,
  hlReihe: 1,
  // Tor-Liste: Knopf „⚽ Tore“ nach dem Abpfiff, in der Halbzeitpause und im Pause-Menü; je Tor eine Zeile (Spielminute, Stand,
  // Schütze, Technik, km/h) mit ▶ = Wiederholung dieses Tors. Nutzt die Clips der Highlights (?highlights=0: keine Liste) [?torliste=0]
  torliste: 1,
  // H4: Szenen ohne Tor bekommen ebenfalls einen Clip – starke Parade (der Ball wäre laut seiner Bahn ins Tor gegangen, ab hlParadeKmh)
  // und Treffer an Pfosten oder Latte (ab hlPfostenKmh); keiner, wenn bis zur Kopie (2 s) doch ein Tor fällt. Sie füllen die
  // Highlight-Folge nur auf, wenn es weniger Tore als Plätze gibt (Rang hinter allen Toren), laufen als TV-Wiederholung („🧤 GLANZPARADE“,
  // „💥 PFOSTEN“) und stehen nicht in der Tor-Liste                                                              [?hlszenen=0]
  hlszenen: 1,
  // Peter 26.12.2026: „Mehrere aufeinanderfolgende Paraden als 1 Highlight abspielen“, „Und auch paraden und pfosten“ – Paraden und
  // Pfosten-/Lattentreffer auf dasselbe Tor mit höchstens hlSerieT s
  // Abstand (ohne Tor oder gefangenen Ball dazwischen) sind ein Clip „DOPPELPARADE“, „PARADE + PFOSTEN“ …: läuft in einem Zug durch, jede
  // Szene in Zeitlupe, eine Kamera. Gemessen (24 Bot-Spiele): Folgeparaden kommen nach 0,5–4,1 s. hlSerieMax: s von der ersten bis zur
  // letzten Szene (die Aufzeichnung reicht 10 s zurück), danach beginnt ein neuer Clip                        [?hlSerie=0 = 0.33]
  hlSerie: 1,
  hlSerieT: 4.5,
  hlSerieMax: 6,
  hlParadeKmh: 30,        // km/h Balltempo vor der Parade (bis 0.22.0: 50; Peter 23.12.: alle Paraden)
  // Peter 27.12.2026: „‚Du bist Elefant‘ usw beim Anstoß ist irreführend“ – die Steuerung springt nach 4–9 s auf eine andere Figur und danach rund
  // zwanzigmal je Minute (12 Spiele); der Text zum Anstoß nennt deshalb dein Team mit seinen Tieren statt einer Figur                 [?teamText=0 = 0.36.0]
  teamText: 1,
  // Peter 27.12.2026: „Keine Parade bei den Highlights anzeigen die innerhalb der nächsten Sekunden doch zu einem Tor führt“ (diktiert: „dich“) –
  // fällt höchstens hlTorT s nach der (letzten) Parade eines Clips ein Tor auf derselben Seite, kommt der Clip weg                 [?hlTorT=0 = 0.36.0]
  hlTorT: 6,

  // Peter 27.12. („Karriere checke ich nicht ich spiele eine spiel und dann steht nächstes spiel? Wo training, Management? Stadion? Sponsoren?
  // Transfers? Usw“, freigegeben: „Du stellst auf und merkst den Unterschied im Spiel“): Werte der eigenen Tiere wirken im Karrierespiel
  // (werte.js; 40 = Startniveau, spielt wie ohne Karriere). kaderLauf/kaderSchuss = Zuschlag auf Tempo/Schusstempo bei Wert 100, kaderTor = so
  // viele Meter darf der aufgestellte Tormann weiter vorne stehen als ein Mitspieler und bleibt es, kaderPass = so viel
  // länger klebt ein gutes Zuspiel dem Mitspieler am Fuß, kaderTempo = so viel langsamer spielt ein schwacher
  // Passgeber, kaderLesen = so viele s später lesen die Gegner den Pass eines
  // Meisterpassers (beim schwachen Passgeber früher), kaderSchwung = so viel schneller läuft ein Mitspieler 2 s nach dem Pass eines
  // Meisterpassers      [?kaderWerte=0 = alle Tiere gleich]
  // Peter 31.12.2026: „mach die Skill Unterschiede dramatischer. Derzeit habe ich kein Problem gegen doppelt so starke Gegner“ – kaderGegner 1:
  // auch der Gegner läuft, schirmt ab und passt nach seiner Stärke (vorher liefen alle Gegner gleich schnell), Zwischenstufen (3,4) zählen in der
  // Aufholhilfe richtig (vorher wie Stufe 2) und wer deutlich schwächer ist, bekommt keine Aufholhilfe mehr (kaderHilfe = Stufen Abstand,
  // ab denen sie ganz weg ist). 0 = Hilfe bleibt für alle. Lauf vorher 0.16, Schuss 0.18, gilt unter Wert 40 weiter        [?kaderGegner=0&kaderLauf=0.16&kaderSchuss=0.18 = 0.48]
  kaderGegner: 1, kaderHilfe: 0,
  // Peter 31.12.2026: „Die npcs sollten öfter aufs Tor schießen“ – Faktor auf den Wert eines Torschusses, Mindestchance / Faktor (bots.js decide)      [?botSchuss=1 = 0.48]
  botSchuss: 3.5,
  // Peter 31.12.2026: Innen-/Außenrist passt zu Fuß, Drall und Richtung (technique.js passFuss, shot.js kurveNatur)      [?ristfix=0 = 0.48]
  ristfix: 1,
  // Peter 31.12.2026: „wenn die Spieler etwas akrobatisches machen sollen die sich nicht gleich wieder auf die Füße stellen“ – länger liegen,
  // langsamer aufstehen, danach kurz sammeln (air.js)      [?akroLiegen=0 = 0.48]
  akroLiegen: 1,
  kaderWerte: 1, kaderLauf: 0.42, kaderSchuss: 0.36, kaderPass: 1.2, kaderTempo: 0.9, kaderLesen: 1, kaderSchwung: 0.25, kaderTor: 6,
  // Peter 25.12.2026: „Cool wäre auch ein zunehmend größerer Schaden am Boden bis zur Kraterbildung“ – jedes Tor hinterlässt vor dem Tor Spuren,
  // die bis zum Spielende bleiben und mit jeder Explosion wachsen: Brandfleck → aufgerissener Rasen → Krater (src/sim/bodenschaden.js,
  // src/render/krater.js). Reine Optik, der Ball rollt wie bisher.                                            [?bodenSchaden=0]
  bodenSchaden: 1,
  // Peter 31.12.2026 („Spieler ansengen bei Explosionsspiele“): Ruß, Glut und Rauch an Spielern in der Druckwelle  [?ansengen=0]
  ansengen: 1,
  // Peter 31.12.2026 („Spieler abwechslungsreicher machen (Farbe, Augen, Frisur)“): src/aussehen.js                [?aussehen=0]
  aussehen: 1,
  // Peter 25.12.2026: „Der Einschlag nach dem 1. Tor wandert beim nächsten Tor seitlich dorthin wo das 2. Tor reinkam. Ich würde den folgenden
  // Einschlag vielleicht zusätzlich zeichnen und die vorigen liegen lassen?“ – jedes Tor bekommt seinen eigenen Krater, wo der Ball
  // hineinging; frühere bleiben unverändert.                                                               [?kraterEinzeln=0 = 0.30]
  kraterEinzeln: 1,
  // Peter 25.12.2026: „Die Verzögerung zwischen Tor und Druckwelle bitte … auf 0“ – es knallt in dem Moment, in dem das Tor zählt, am Ball
  // auf der Torlinie; bisher erst beim Netzkontakt (langsame Bälle 0,45 s). Das Loch reißt weiter am Netz.  [?knallSofort=0 = 0.30]
  knallSofort: 1,
  // Peter 25.12.2026: „Der Torwart sollte seine Hände seitlicher halten wenn er bereit steht“ (avatars.js)  [?torwartArme=0 = 0.30]
  torwartArme: 1,
  // Peter 25.12.2026: „Lass alle Figuren bei der Explosion eher höher abfliegen“ (Spieler und Publikum)  [?flugHoch=0 = 0.30]
  flugHoch: 1,
  // Peter 25.12.2026: „Die größeren Explosionen gegen Ende sollten … die umgebenden Bäume und Häuser zerstören“ (umgebungsschaden.js) [?umgebungKaputt=0]
  umgebungKaputt: 1,
  // Peter 25.12.2026: „Und beschädige eine größere Fläche des Spielfeldes“ – aufgerissener, verbrannter Rasen rund um die Krater [?feldSchaden=0]
  feldSchaden: 1,
  // Peter 26.12.2026: „Und gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“ – ab der 2. Halbzeit frisst sich das Feuer von
  // den Einschlägen übers Feld, voll in den letzten goldEnde s: größere verbrannte Fläche, glühende Risse, Brandherde mit Flammen (in Ballnähe
  // niedrig). Reine Optik, der Ball rollt wie bisher; ohne Tor kein Brand.                                  [?feldBrand=0 = 0.34.1]
  feldBrand: 1,
  // Peter 25.12.: „Parade-Replays nur wenn Goaltender den Ball abklatscht, nicht wenn er ihn halten kann“      [?hlFang=1 = auch gefangene]
  hlFang: 0,
  hlPfostenKmh: 40,       // km/h Balltempo vor dem Treffer an Pfosten oder Latte
  replayDelay: 1.0,       // s Live-Jubel vor der Wiederholung
  // n13 (Peter 07.11.: „replayzoom weiter entfernt“): Abstand der nahen Replay-Kameras (Fan-Edit-Makro, Kontakt-Zoom) × replayweit,
  // Blick zur Körpermitte, damit Schütze und Ball ganz im Bild sind. 1 = 0.9.1                              [?replayweit=1]
  // n14 (Peter 13.11.: „Wiederholungen sind noch weiter herausgezoomt“): 3,5 – Zoom/Makro × 3,5 statt × 2, alle übrigen Replay-Kameras
  // (TV, Fan-Cam, Fan-Edit) × 1,25 weiter weg und etwas weiterer Winkel (replay.js weiterWeg). ?replayweit=2 = 0.10.0
  replayweit: 3.5,
  // n13 (Peter 07.11.: „Fancam default aus“): die klassische Wiederholung zeigt den Einschlag in Zeitlupe aus der TV-Kamera statt aus
  // der wackelnden Fan-Cam hinter dem Tor. Die Art (Normal / mit Fan-Cam = Fan-Edit / Aus) wählt das Pause-Menü, ?fancam=1 = Fan-Edit
  fancam: 0,
  // Peter 22.12.2026: „verschiedene und wechselnde Kameraperspektiven bei den Torwiederholungen“ – Aufbau, Schuss und Einschlag wechseln
  // von Tor zu Tor zwischen neun Kameras (replaykams.js), gezeigt wird nur, wo Ball und Schütze frei im Bild sind. rzweit: danach der
  // Einschlag noch einmal aus einem anderen Winkel (~2 s; nicht in der Highlight-Folge).            [?rkamera=0 = 0.19.2, ?rzweit=0]
  rkamera: 1,
  rzweit: 1,
  // Verschönerung (Peter 05.10.: „mehr Details und Eye Candy“, reine Optik): Himmel, Rasen, Schatten, Umgebung,
  // Zuschauer, Effekte. 0 = Aussehen wie Nacht 2e (A/B-Vergleich)                                        [?deko=0]
  deko: 1,
  // Wunsch 09.12. (Peter: „Und mach die Bande 75% transparent“): Deckkraft der ganzen Bande rundum, Tag und Abend, alle Stufen;
  // Werbung scheint mit durch, die Bande wirft keinen Schatten mehr. Der Handlauf (oberste 8 cm) bleibt deckender: man sieht,
  // wo der Ball abprallt (render/field.js)
  bandeDeck: 0.25,        // 1 = deckend wie bisher                                                    [?bandeDeck=1]
  bandeKante: 0.85,       // Deckkraft des Handlaufs
  // Wunsch 09.12. (Peter: „Und mehr Zuschauer“): Zuschauer in lockeren Reihen rund um den Käfig, auch an der fernen Längsseite
  // im Spielbild (durch die Bande zu sehen); nie zwischen Kamera und Feld, nie hinter Spielstand und Menüknopf
  // (render/zuschauer_plaetze.js). Bis 20 = die alten festen Plätze
  // Peter 13.12. („Bitte auch mehr jubelnde Zuschauertiere“): 110 statt 72 Zuschauer und mehr Jubler beim Tor (85 % hüpfen mit
  // erhobenen Armen statt 55 %, der Rest klatscht). Alt: ?zuschauerZahl=72&zuschauerJubel=0.55
  zuschauerZahl: 190,     // Peter 25.12. („mehr Zuschauer“); 110 = 0.26, 72 = 0.17.5, 20 = wie vor dem 09.12.                                       [?zuschauerZahl=72]
  // Peter 25.12. abends: „Zuschauer können auch von Anfang an nähe hinter dem Tor stehen“, „Näher“ – dichte Reihen direkt hinter dem Tornetz [?zuschauerNah=0]
  zuschauerNah: 1,
  zuschauerJubel: 0.85,   // Anteil der Jubler beim Tor (0.55 = 0.17.5)                                 [?zuschauerJubel=0.55]
  zuschauerSpar: 60,      // höchstens so viele auf der niedrigsten Grafikstufe (q=0)
  // Peter 02.12. („optional drei Feldspieler“): wählbar 4 gegen 4 = Tormann + drei Feldspieler je Mannschaft – ?spieler=4 (Kurzform
  // für perTeam; Standard bleibt perTeam: 3 unten) oder Pause-Menü „Spieler: 3 gegen 3 / 4 gegen 4“ (localStorage bk_spieler, gilt ab
  // dem nächsten Spiel). Anstoß-Aufstellung mit drei Feldspielern: ANSTOSS4 in step.js. Die Werte hier wirken nur mit vier je Mannschaft:
  vierWarte: 5.2,         // m von der Mittellinie Richtung eigenes Tor: Platz des dritten Feldspielers in Pausen (Torjubel, Halbzeit, Aus)

  // ---------------- Spiel 3 gegen 3 (Plan: „letzte Hand“, Schnellstart, Spielzeit) ----------------
  perTeam: 3,             // Spieler je Mannschaft
  botLevel: 2,            // Stärke der Bots 1 (leicht) … 3 (stark)                  [?bots=]
  dauer: 1,               // min je Halbzeit (2 Halbzeiten); n8 (Peter 26.10.: „Halbzeitlänge halbieren“): 2 statt 4; Peter 02.12.: „Halbzeit verkürzen“: 1,5 statt 2;
                          // Peter 31.12.: „Mach die Halbzeit kürzer (1min)“: 1 statt 1,5. SPIELZEIT in karriere/chance.js mitziehen  [?dauer=1.5 = alt]
  golden: 0,              // 1 = bei Gleichstand Golden Goal statt Unentschieden      [?golden=]
  // Wunsch 09.12. (Peter: „Bandenkick: bei unentschieden eishockey-artiges penalty shootout mit anlauf von der Mittellinie“, „Sollte auch
  // trainierbar sein“): steht es nach der 2. Halbzeit gleich, folgt ein Penalty-Schießen (src/sim/penalty.js) – abwechselnd je ein Anlauf
  // von der Mittellinie gegen den Tormann, erst penRunden Runden, dann paarweise bis zur Entscheidung, nach penMax Runden das Los.
  // ?golden=1 hat Vorrang. Die Tore zählen nicht zum Spielstand. Übungen `penalty` und `tw_penalty` mit demselben Versuch.
  penalty: 1,             // 0 = Unentschieden wie bisher                                          [?penalty=0 = alt]
  // Peter 28.12.2026: „Ich würde keine Remis machen […] 30s Verlängerung und dann penalty schießen […] ähnlich zum Hockey“: Verlängerung vor dem
  // Penalty-Schießen, das erste Tor entscheidet. Die Karriere setzt 30 (karriere.js VERL), Freundschaftsspiele bleiben ohne   [?verlZeit=30]
  verlZeit: 0,            // s Verlängerung bei Gleichstand nach der 2. Halbzeit
  penRunden: 3,           // Runden (je Mannschaft ein Versuch), danach Sudden Death
  penMax: 12,             // höchstens so viele Runden, dann entscheidet der Zufallsgenerator des Spiels
  penZeit: 8,             // s je Versuch ab der Freigabe
  penAnsage: 1.4,         // s Pause mit Ansage vor jedem Versuch (wer schießt, welcher Versuch)
  // Peter 26.12.2026: „Beim Penalty Schießen verdeckt die Anzeige das Spielfeld, zusätzlich sollte ein Treffer auch golden Ball Explosionen verursachen“
  penSchmal: 1,           // eine schmale Zeile ganz oben statt der Tafel, Spielstand so lange aus, Banner klein unten       [?penSchmal=0 = 0.31]
  penGold: 1,             // jeder Treffer im Penalty-Schießen knallt wie ein Tor mit Goldenem Ball (Optik)                  [?penGold=0 = 0.31]
  penPauseTor: 3.6,       // s Pause nach einem Treffer mit penGold, damit man Explosion und Flug sieht
  penPause: 1.6,          // s nach jedem Versuch (Ergebnis zeigen), dann der nächste
  penStart: 2.2,          // s Banner „Penalty-Schießen“ vor dem ersten Versuch
  penAbstand: 0.7,        // m Schütze hinter dem Ball (eigene Hälfte), der Ball liegt auf dem Mittelpunkt
  penWeg: 0.3,            // s: so lange geht der Ball laut Vorausrechnung nicht mehr ins Tor (weggerollt/liegt) → Versuch vorbei
  penNachlauf: 1.5,       // s: Zeit um, der Ball ist aber nach dem Schuss auf dem Weg ins Tor → so lange noch warten
  // Stärke (gemessen, tests/node/penalty.test.mjs): Bot gegen Bot mit der Stufe der Mannschaft (2) und Abstand 2,2 m trafen 65–73 % –
  // der Tormann hielt Abstand zum Dribbler, der aus 3 m abschloss. Mit Stufe 3 und 1 m Abstand rund 40 % (Eishockey: etwa ein Drittel)
  penTormann: 3,          // Tormann-Stufe der Bots im Penalty-Schießen des Spiels (1…3, Zwischenwerte; 0 = wie im Spiel); auch Stellungsspiel des Auto-Torwarts
  penTormannMensch: 2.25, // … wenn der Mensch schießt (Kinder sollen treffen können: Skript-Schütze ≥ 60 %; 0 = wie penTormann)
  // Bot-Schütze: vorhandene Angriffslogik, je Versuch eine Variante (Anteile; Rest = direkt wie im Spiel): Schuss aus der Distanz,
  // Tormann umspielen, Heber über den herausgekommenen Tormann (penalty.js, PenaltyVersuch.botSchuetze)
  penDistanz: 0.25, penUmspielen: 0.2, penHeber: 0.15,
  penFuehrung: 1,         // Tormann im Penalty: ein eng geführter Ball ist kein Schuss (kein Hechten gegen den Dribbler; bots.js)
  penRausAbst: 0.6,       // m Abstand des herauslaufenden Tormanns zum Schützen im Penalty (im Spiel rausAbst = 2,2)
  penSchirm: 0,           // 1 = Abschirmen gegen die Hände (n13 schirmHand) auch im Penalty; 0 = im Torraum nimmt er den Ball auch vom Fuß
  anstoss: 1,             // Anstoß in der Mitte nach Tor (Peter 30.09.; war 0 = Schnellstart, Tormann hat den Ball) [?anstoss=0]
  // Peter 26.12.2026: „Die Mittelauflage klappt für den Gegner nicht gut. Die meiste Zeit laufe ich mit der Schusstaste hin und nehme ihm gleich
  // den Ball ab“ – anstossKreis = m um den Ball, in die der Gegner der anstoßenden Mannschaft erst nach dem Anspiel darf (wie im Hallenfußball,
  // gilt für beide; der Mittelkreis ist so groß gezeichnet). anstossGut: der Gegner des Menschen spielt den freien Mitspieler auf der Seite an,
  // auf der niemand presst, in den Fuß, mit wechselnder Wartezeit                                        [?anstossKreis=0&anstossGut=0 = 0.34.1]
  anstossKreis: 3, anstossGut: 1,
  // Peter 26.12.2026: „Die gegner legen sich beim ersten Ballkontakt den Ball soweit vor dass ich ihn sehr oft als Auflage für den Torschuss
  // verwenden kann“ – bisher spielte jeder Bot den Ball beim ersten Kontakt 2,6 m Richtung Tor vor, auch genau auf den Gegner zu. mitnahmeEng = 1:
  // Ist ein Gegner näher als mitnahmeFrei m (am Ball oder am Zielpunkt), bleibt der Ball am Fuß; sonst legt er ihn mitnahmeWeit m mit
  // mitnahmeTempo m/s in den freien Raum vor. Gilt für alle Bots                                                   [?mitnahmeEng=0 = 0.34.1]
  mitnahmeEng: 1, mitnahmeFrei: 5, mitnahmeWeit: 1.3, mitnahmeTempo: 3.2,
  seitenwechsel: 1,       // Peter 02.12.: „Halbzeit verkürzen, Seitenwechsel“ – zur Halbzeit tauschen die Mannschaften die Tore (game.seite), keiner in der Golden-Goal-Verlängerung [?seitenwechsel=0 = alt]
  // „Letzte Hand“: hinterster Spieler (kleinster Abstand zur eigenen Torlinie), Wechsel erst, wenn ein anderer
  // mindestens keeperDist näher an der Linie ist, und das mindestens keeperT lang (kein Flackern).
  keeperDist: 0.5,        // m
  keeperT: 0.3,           // s
  holdMax: 3,             // s Ball in der Hand, dann automatisch Abwurf (Nacht 2e: 3 statt 6 – Peter: „nicht so lange in der Hand“)
  // Nacht 2e: Tormann gibt den Ball schnell weiter. Bot-Tormann: Abwurf typisch nach ≤ halten s (sicherer Passweg), danach
  // auch auf einen weniger freien Mitspieler, spätestens nach halten + 0,8 s weiter Abschlag in die freiere Hälfte (kein
  // abgefangener Abwurf vor dem eigenen Tor). 0 = alt (Nacht 2d: 0,8–2,2 s, ohne freien Weg bis ≈ 4–4,6 s warten)
  halten: 1.2,            //                                                                         [?halten=]
  // Nacht 2e (Peter: „erlaube keinen Rückpass“): der eigene Tormann (letzte Hand im Torraum) ist kein Pass-Empfänger, und
  // spielt ein Mitspieler ihm den Ball absichtlich zu (Pass/Schuss mit dem Fuß, nicht abgefälscht), darf er ihn nicht mit den
  // Händen nehmen – er spielt ihn wie ein Feldspieler (kein Freistoß, nur ein Hinweis). 1 = alt (Rückpass erlaubt)
  passVerfall: 1,         // Peter 03.10. („erlaube keinen Rückpass“), 26.12.: Tormann-Tausch zwischen Entschluss und Tritt → der Pass verfällt  [?passVerfall=0]
  rueckpass: 0,           //                                                                         [?rueckpass=1]
  fanghilfe: 1,           // Mensch als Tormann fängt Bälle auf den Körper (≤ 55 cm) auch ohne Knopf [?fanghilfe=0]
  // Nacht 2c (Peter: „Torwart soll alleine fangen und hechten ohne eigene Knöpfe. Cpu goalie ist zu stark.“)
  autoTorwart: 1,         // Mensch als letzte Hand: Fangen/Hechten automatisch (Stärke = alte Bot-Stufe 2), Knöpfe
                          // nur mit Ball (Abwurf/Abschlag); 0 = grüne Tormann-Knöpfe wie Nacht 2b       [?autotorwart=0]
  autoWurf: 1.0,          // s ohne Eingabe mit Ball in der Hand, dann wirft der Auto-Torwart selbst ab (Nacht 2e: 1 statt 2) [?autowurf=]
  // Peter 02.12.: „torwart soll im torraum auch seitlich und rückwärts gehen können und immer weg vom tor sehen“ (22.11.: er stand
  // bei Torschüssen teils mit dem Rücken zum Feld, „weil er offenbar nicht rückwärts gehen kann“). Die letzte Hand im eigenen
  // Torraum (Bot, Auto-Torwart, Mensch mit Stick, auch mit Ball in der Hand und im Training) schaut ins Feld: Körper zum Ball, höchstens
  // tbKegel° neben der Richtung weg vom eigenen Tor, Drehung wie immer höchstens turnCap rad/s. Gelaufen wird unabhängig vom Blick
  // (Seitschritt, rückwärts) – seitlich × tbSeit, rückwärts × tbRueck so schnell wie vorwärts. Übergang: bis tbRand m vor dem Torraum
  // wird der Kegel linear bis 180° weiter (kein Ruck beim Betreten und Verlassen). Ausnahme: Ball liegt hinter ihm (außerhalb des
  // Kegels, ≤ tbFuss m) und er muss ihn mit dem Fuß spielen (Kick vorgemerkt) – dann darf er sich drehen. Hechten, Fangen, Abwurf und
  // Abschlag wie bisher. 0 = Blick in Laufrichtung wie bis 0.15.1 (auch die Figuren)
  torwartblick: 1,        //                                                                         [?torwartblick=0]
  // Peter 03.12.: „torwart auf die andere seite = weg vom tor hechten bzw umfallen, das sieht realistischer aus“. Gemessen: die Figur
  // kippte beim Hechtsprung zur Gegenseite der Flugrichtung (Vorzeichenfehler der Rolle) und mit schrägem Blick ins Tor. Neu: der Körper
  // fällt in Flugrichtung, ohne Anteil zum eigenen Tor, plus hechtFeld × Richtung ins Feld. 0 = Rolle wie bis 0.16.2
  hechtfeld: 1,           //                                                                         [?hechtfeld=0]
  hechtFeld: 0.1,         // Anteil Richtung ins Feld (0 = rein seitlich, 1 ≈ 45° nach vorn; bis 0.53: 0.45)  [?hechtFeld=0.45]
  // Peter 01.01.2027: „der tw soll bei einer parade nicht dem schuss entgegenspringen … fast immer seitlich zu dem Punkt wo der Ball
  // ins Tor treffen wird“: Anteil des Sprungs nach vorn (0 = genau entlang der Torlinie, bis 0.53: 0.25)   [?hechtVor=0.25]
  hechtVor: 0,
  // Peter 02.01.2027 („Landung richten, damit er sauber am Rasen liegt“): nach dem Hechtsprung liegt die Figur
  // flach am Rasen, beim Aufstehen stecken die Füße nicht mehr darin (nur Bild)
  hechtLocker: 1,         // Peter 02.01.2027: Arme gestreckt zum Ball, oberes Knie angewinkelt; 0 = steif wie in 0.54.1    [?hechtLocker=0]
  hechtLiegt: 1,          // 0 = wie bis 0.54 (schwebt 11–15 cm über dem Rasen)                           [?hechtLiegt=0]
  tbKegel: 80,            // ° halber Kegel um die Richtung weg vom eigenen Tor                       [?tbKegel=]
  tbSeit: 0.85,           // × Tempo seitlich (Seitschritt)                                           [?tbSeit=]
  tbRueck: 0.7,           // × Tempo rückwärts                                                        [?tbRueck=]
  tbRand: 2.5,            // m Übergang vor dem Torraum
  tbFuss: 2.5,            // m Ausnahme nur für einen so nahen Ball
  tormann: 0,             // Stärke der CPU-Tormänner 1…3 (Zwischenwerte erlaubt), 0 = wie die Mannschaft [?tormann=]
  catchReach: 0.92,       // m Reichweite der Hände waagrecht (Körpermitte → Ball, mit Strecken; Nacht 2b: 1,0 → 0,92)
  catchLow: 0.12,         // m … bis zu dieser Höhe (Ballmitte) aufnehmen …
  catchHigh: 2.35,        // m … bis zu dieser Höhe fangen (mit Strecken)
  catchMaxRel: 24,        // m/s darüber nur abwehren (Ball prallt ab)
  // n7 Etappe 0 (Peter 14.10.: „Torwart hält fast nie einen scharfen Schuss, sondern klatscht nur ab“): eine Fanggrenze für alle
  // Tormänner (CPU-Stufen und Auto-Torwart). Über fangMax m/s (Relativtempo an den Händen) wird abgeklatscht; nur Bälle direkt
  // auf den Körper (≤ fangKoerper m, nicht im Hechtsprung) fängt er bis fangKoerperMax m/s noch ab und zu (bei fangMax mit
  // fangKoerperP, linear bis 0). Der Abpraller geht seitlich/schräg nach vorn in den Torraum, mit abprallMin…abprallMax des
  // Tempos; hohe Bälle (≥ faustH m) werden gefaustet (steiler, etwas weiter). ?fangMax=0 = alt (Grenzen je Stufe 15/17/22 m/s,
  // Auto-Torwart ≈ 23 m/s, Abpraller gerade heraus)
  fangMax: 13,            // m/s ≈ 47 km/h                                                           [?fangMax=]
  fangKoerper: 0.3,       // m
  fangKoerperMax: 16,     // m/s
  fangKoerperP: 0.5,      //
  abprallMin: 0.25, abprallMax: 0.4, // Anteil des Tempos
  abprallW0: 25, abprallW1: 70,      // ° Winkel zur Richtung „aus dem Tor heraus“ (zur Seite, an der der Ball vorbeikommt)
  faustH: 1.6,            // m
  nachfassen: 0.5,        // s nach dem Abklatschen fängt er den Abpraller nicht gleich wieder (sonst kein Nachschuss)
  // n7 Vorlagen E1 #1 (Vorlage B, schneller getaktet): Tormann-Müdigkeit je Mannschaft. Energie 100; jede Parade kostet (Fangen
  // muedeFangK, Hechtfang/-abwehr muedeHecht, Abklatschen muedeAbwehr), +muedeErh je Sekunde Spielzeit. Unter muedeFang sinkt die
  // Fanggrenze für mittlere Bälle (bis −muedeSenk m/s bei Energie 0) und er steht langsamer auf (zwischen Energie 80 und 20 bis
  // Tempo × muedeAuf). Sichtbar: die Handschuhe leuchten schwächer. 0 = aus
  muede: 1,               //                                                                         [?muede=0]
  // (Datenblatt-Startwerte −5/−10/−7, +4/s: Energie fiel im Spiel kaum unter 85 – gemessen gewählt: Minimum je Spiel ≈ 45)
  muedeFang: 60, muedeErh: 1, muedeFangK: 8, muedeHecht: 18, muedeAbwehr: 14, muedeSenk: 5, muedeAuf: 0.6,
  // E1 #2 (Vorlage A): Stellung auf der Winkelhalbierenden zwischen Ball → linker und Ball → rechter Pfosten statt auf der Linie
  // Tormitte → Ball (Tiefe wie bisher). 0 = alt
  winkel: 0.5,            // Anteil 0 … 1 (gemessen: 1 brachte nicht weniger Tore aus spitzem Winkel)  [?winkel=0]
  // E1 #3 (Vorlage A/B, angepasst): Herauslaufen 1 gegen 1 – „Wettlauf zum Schusspunkt“ (rausD m vor dem Tor auf dem Weg des
  // Angreifers): ist kein Verteidiger mindestens rausMarge m näher dran als der Angreifer, läuft der Tormann ihm entgegen, höchstens
  // bis Torraumkante + rausMax m (Hände nur im Torraum). Draußen blockt er mit gespreizten Beinen (Körper-Breite blockSpreiz m
  // für flache Bälle). Ein zweiter Angreifer nah am Tor bremst das Herauslaufen auf 70 %. 0 = aus
  raus: 1,                //                                                                         [?raus=0]
  rausD: 5, rausMarge: 1, rausMax: 1, blockSpreiz: 1.0, rausAbst: 2.2, rausVor: 4, // m Abstand zum Angreifer beim Entgegenlaufen; Angreifer höchstens rausD + rausVor m vor dem Tor
  // Peter 31.12.2026: „Torwart soll nicht seitlich neben seinem Tor rauslaufen sondern in der Linie zwischen Ball und Tor bleiben“ (nur im
  // laufenden Spiel, nicht im Penalty-Schießen): Herauslaufen nur, wenn der Gegner von vorne kommt (≤ rausWinkel° neben der Tormitte-Achse), auf der
  // Linie Tormitte → Ball und nie weiter als linieRand m neben den Pfosten. Einen Ball neben dem Tor holt er nur, wenn er linieVor s vor jedem
  // Gegner dort ist oder ihn schon greifen kann. Steht er nicht zwischen Ball und Tor, läuft er schnell zurück. Test tormannlinie   [?torwartLinie=0]
  torwartLinie: 1, linieRand: 0.3, linieVor: 0.6, rausWinkel: 55,
  // Peter 01.01.2027: „Tw wirft sich 1:1 zu früh hin und stürmt oft aus seinem Torraum und bleibt dann meist nutzlos vor dem Stürmer stehen“.
  // (1) Ein Ball, den der Gegner noch führt, ist kein Schuss → kein Hechtsprung (bisher nur im Penalty-Schießen). (2) Der automatische
  // Spielerwechsel gibt dem Menschen nie den Tormann (der Daumen zeigte nach vorne und lenkte ihn aus dem Tor); mit Ball in der Hand weiter schon.
  // (3) Gegen einen Gegner mit Ball bleibt er im Torraum, wo er die Hände nehmen darf, und greift zu, sobald der Ball ≤ tw11Nah m vor
  // ihm ist, statt auf Abstand stehen zu bleiben. (4) Steht er draußen und hat der Gegner oder niemand den Ball, läuft er schnell zurück.
  // Nur im laufenden Spiel, nicht im Penalty-Schießen. Test tormann11                                     [?tw11=0]
  // tw11Rest: Solange der Stürmer den Ball aufs Tor führt, macht er sich bereit; beim Schuss bleiben höchstens so viele s seiner
  // Reaktionszeit übrig (−1 = je Stufe, bots.js KEEPER_LEVELS.rest; so eingestellt, dass etwa gleich viele Tore fallen wie vorher).
  // Gesprungen wird trotzdem erst, wenn der Ball weg ist                                                    [?tw11Rest=9]
  tw11: 1, tw11Nah: 2.2, tw11Rand: 0.3, tw11Rest: -1,
  tw11Streu: 0.03, // s: so stark schwankt diese Reaktion von Schuss zu Schuss (sonst hält er aus einer Entfernung alles oder nichts)
  // E1 #4 (Vorlage B, gedämpft): Heber (Chip) über den Tormann – mit dieser Chance stolpert er (0,6 s langsam, keine Hände)
  stolpern: 0.25,         //                                                                         [?stolpern=0]
  // n7 Vorlagen E2 #5 (Vorlage C, angepasst): Nachdrall nach dem Schuss (src/sim/nachdrall.js). In nachdrallT s nach dem Kontakt
  // gibt die Stick-Änderung Drall: seitlich bis nachdrallSeite U/s, zurück/vor ± nachdrallHoch U/s (× Wucht: voll ab 25 m/s),
  // abklingend 5-4-3-2-2-2-2-1-1-1. Bots mit der Chance ihrer Stufe (LEVELS.nachdrall 5/15/30 %) × nachdrallBot. 0 = aus
  nachdrall: 1,           // Stärke 0 … 2                                                            [?nachdrall=0]
  nachdrallT: 0.25,       // s Fenster
  nachdrallSeite: 14,     // U/s seitlich bei vollem Stick (Datenblatt 8: 15-m-Schuss nur 1,2 m Kurve; der Auftrieb sättigt –
                          // 12 → 1,4 m, 14 → 1,5 m, 20 → 1,6 m)
  nachdrallHoch: 5,       // U/s Rück-/Vorwärtsdrall bei vollem Stick
  nachdrallBot: 1,        // × Chance der Bots (0 = Bots nie)
  // n7 Vorlagen E3 #6 (Vorlage B, angepasst): Traumpass → Direktabnahme (src/sim/perfekt.js). Empfänger ≤ perfektD m vor dem Tor,
  // Pass ≥ perfektMin m, kein Gegner ≤ perfektFrei m, Wertung (Schussweg frei auf perfektWeg m, Empfänger frei) ≥ perfektSchwelle.
  // Direktabnahme: Qualität + perfektQ, Wucht × perfektWucht. 0 = aus
  perfekt: 1,             //                                                                         [?perfekt=0]
  perfektQ: 0.4, perfektWucht: 1.1, perfektD: 7, perfektMin: 3, perfektFrei: 1.5, perfektWeg: 4, perfektSchwelle: 0.7, perfektPass: 1.2,
  // (Datenblatt: 8 m, q + 0,25, Schussweg-Wertung ohne Maß – gemessen: mit 8 m und 1,2 m 8,5 Traumpässe je Spiel, mit 7 m, 4 m
  // und freiem Passweg 3,5–4,5 (Ziel 2–5); Tore danach mit q + 0,25 ≈ 31 %, mit q + 0,4 ≈ 44 % (Ziel 40–55 %))
  perfektBot: 1,          // Chance, dass ein Bot-Empfänger einen Traumpass direkt abnimmt
  // E3 #7 (Vorlage A, angepasst): Geben und Gehen – der Passgeber (Bot, auch der eben abgegebene Spieler des Menschen) prüft alle
  // ggTakt s, ob vor ihm Raum ist (Wertung ≥ ggSchwelle), und läuft dann laufT s Richtung Tor; der Empfänger-Bot spielt ihn
  // bevorzugt an (Rückpass-Wert × 1 + ggBonus). 0 = aus
  gebengehen: 1,          //                                                                         [?gebengehen=0]
  // Peter 13.11. („Teamspieler sollen nicht nebeneinander herlaufen“): Mitspieler-Bots (beide Mannschaften, auch die des Menschen)
  // decken Mann gegen Mann torseitig (fester Gegenspieler ≥ 1,5 s, 1,2–1,8 m vor ihm auf der Linie zum eigenen Tor) und bieten sich
  // im Angriff seitlich versetzt auf der anderen Feldseite an (Strafe für „nebeneinander“). 0 = Decken/Anbieten wie bis 0.10.0
  deckung: 1,             //                                                                         [?deckung=0]
  // n7 Vorlagen E4 (Vorlage A/B): Kinder-Steuerung (step.js kinderStick). #8 Stick-Ruhe: Richtung folgt mit stickruhe s, unter
  // ruheMin° und ab ruheKehr° sofort; #9 Wechsel-Glättung: nach dem Wechsel halb Schwung, in wechselGlatt s ganz Stick.
  // Stick-Ruhe gemessen ohne Nutzen (Kinderhand-Führen 120 × 60 s: Ballverluste allein 3,48 → 3,64, gegen Bot 6,18 → 6,34 je
  // Minute; mit der Datenblatt-Schwelle 117° Slalom 11,5 → 16,4 s und Kurve bei 2 m/s 0,3 → 0,8 m) → Standard aus, nur Regler
  stickruhe: 0,           // s, 0 = aus                                                               [?stickruhe=0.1]
  ruheMin: 1.8, ruheKehr: 25, // ° (Datenblatt 117°)
  wechselGlatt: 0.3,      // s, 0 = aus                                                               [?wechselGlatt=0]
  // n7 Vorlagen E5 #10 (Vorlage D, angepasst): abgeschrägte Käfig-Ecken (45°-Bande + Netz) mit diesem Schenkel, 0 = eckig
  eckschraege: 1.5,       // m (Datenblatt 1,0, unsicher: Ballkontakte in den Ecken 1,0 m −23 %, 1,5 m −39 %, Ziel −30 %; Bild ok) [?eckschraege=0]
  laufT: 2, ggTakt: 0.5, ggSchwelle: 0.5, ggBonus: 0.15, // (Datenblatt-Bonus +0,3: gemessen kaum Wirkung, Bot-Pässe 59 statt 60 %)
  diveSpeed: 5.2,         // m/s seitlich beim Hechten
  diveT: 0.38,            // s Flugphase des Hechtsprungs
  diveReach: 1.25,        // m Reichweite im Hechtsprung
  groundT: 0.3,           // s danach am Boden (Landung und Aufstehen; Nacht 2c: 0,75 – bei viel mehr Hechtsprüngen lag er
                          // sonst bei jedem Nachschuss noch am Boden; bis 0.22.0: 0,5 – Peter 23.12.: „liegt nach der Parade
                          // etwas zu lange am Boden“)                                                    [?groundT=0.5]
  aufstehRate: 7,         // 1/s: so schnell richtet sich die Figur danach auf (nur Bild; bis 0.22.0: 4)  [?aufstehRate=4]
  // Nacht 2d (Peter: „Torwart soll viel mehr hechten“): Hecht-Entscheidung der Tormänner (CPU und Auto-Torwart)
  hechten: 1,             // 0 = wie Nacht 2c (nur wenn Laufen nicht reicht, ≤ 0,5 s vor dem Ball)    [?hechten=0]
  hechtAb: 0.7,           // m: Ball so weit neben dem Körper aufs Tor → hechten, auch wenn Laufen reichen würde [?hechtAb=]
  hechtKnapp: 0.5,        // m: Ball so knapp neben dem Pfosten → hechtet trotzdem (Spektakel)
  hechtVorlauf: 0.7,      // s: frühester Absprung vor dem Ball (Nacht 2c: 0,5)                       [?hechtVorlauf=]
  diveArmT: 0.2,          // s bis die Arme im Hechtsprung ganz gestreckt sind (Nacht 2c: sofort, 0)
  hechtTMax: 0.7,         // s längste Flugphase (früher Absprung: fliegt, bis der Ball da ist)
  throwSpeed: 11,         // m/s Abwurf (flach geworfen)
  punt: 21,               // m/s Abschlag aus der Hand (höchstens)
  // n13: Abschlag-Tempo nach der Zielweite (Wurfweite × puntZiel als Luft-Zuschlag), damit er im Feld landet. Bis 0.9.1 flog jeder
  // Abschlag mit 21 m/s (~30 m weit) – ohne Dach jeder sechste über das Netz ins Aus. 0 = immer voll (auch mit ?gummi=0)
  puntZiel: 1.1,          //                                                                         [?puntZiel=0]
  // Peter 26.12.2026: „Die Gewinner könnten noch ein paar Siegestänze machen“: nach dem Abpfiff Schnitt auf die Gewinner, die in Formation
  // tanzen (16 Tänze, zuerst immer ein bekannter, je Spiel gemischt), siegTanzT s lang, dann die Highlights, danach weiter bis zum neuen Spiel    [?siegtanz=0 = 0.32]
  siegtanz: 1,
  siegTanzT: 10.2,        // s Tanz, bevor die Highlight-Folge beginnt (dazu deren 2 s Vorlauf); Tippen = gleich weiter
  celebrateT: 2.6,        // s Jubel nach dem Tor, dann Anstoß (bzw. Schnellstart mit ?anstoss=0)
  switchT: 0.6,           // s Mindestabstand zwischen automatischen Spielerwechseln
  // n8 (Peter 26.10.: „Spielerwechsel braucht keiner“): kein ⇄-Knopf am Handy – der Spieler wechselt automatisch (zum
  // ballnächsten, nach deinem Pass zum Empfänger). Tastatur C/Tab und Gamepad Y bleiben. 1 = Knopf wie bis n7  [?wechsel=1]
  wechsel: 0,
  // n8 Etappe 2: nach dem eigenen Pass bleibt die Steuerung beim Empfänger, bis der Ball angekommen ist (geplante Ankunft + so viele
  // s) bzw. ein anderer ihn berührt – kein Zurückspringen zum Passgeber, der dem Ball näher ist. 0 = aus (bis n8 E1)  [?empfTreue=0]
  empfTreue: 1.0,
};

// n14: alle n14-Regler auf 0.10.0 (für Tests, die das Verhalten bis 0.10.0 prüfen, und den Vergleich im Bericht; ?tierform=2 zusätzlich
// für die Figuren – das liest main.js)
export const N14_AUS = 'effet=18&passhoch=1&passtempo=1&passraum=0&schirm=1&luftwucht=1&replayweit=2&botSicher=0.015';
// n15: alle n15-Regler zurück auf 6416fb8 (Peters Standardwerte magnet 3 / luft 1,1 bleiben – die stellt ?magnet=2.4&luft=1 zurück)
export const N15_AUS = 'kickimmer=0&graetschklug=0&eigenhaelfte=0&megafersecut=1&schusscam=0&skills=0&akro2=0&easy=0&effet2=0&flankehoch=1&anspiel=0&ballfuehrung=0';
// Kurzformen für Peter (deutsch) → interne Namen
export const ALIASES = {
  spieler: 'perTeam', // Peter 02.12. („optional drei Feldspieler“): ?spieler=4 = 4 gegen 4, ?spieler=3 = Standard
  graetschklug: 'graetschKlug', dach: 'roof', sprint: 'vSprint', lauf: 'vRun', antritt: 'tauAcc0', wende: 'aLat', hilfe: 'assist',
  schuss: 'shotMax', pass: 'passSpeed', bande: 'boardEn', netz: 'netH', dachhoehe: 'roofH',
  abprall: 'turfEn', rollen: 'turfRoll0', effet: 'spinMax', torbreite: 'goalW', torhoehe: 'goalH',
  stemm: 'aPlant', bremse: 'aBrake', kurve: 'curveDeg', bots: 'botLevel',
  aussen: 'aussenSpin', ein: 'vEin', sprungkraft: 'jumpMax', tipp: 'tapMax', autotorwart: 'autoTorwart', autowurf: 'autoWurf', kegel: 'passCone', innen: 'passInnenDeg', hacke: 'passHackeDeg', chipmin: 'chipElevMin', chipmax: 'chipElevMax',
};
// ?zack=0: Werte des alten Bewegungsmodells (Nacht 1), sofern nicht ausdrücklich übersteuert
const ZACK0 = { aLat: 6.0, aBrake: 6.5 };
// ?laden=1: Fenster für den zweiten Druck wie Nacht 2b, sofern nicht ausdrücklich übersteuert
const LADEN1 = { doppel: 0.25 };
// ?halten=0: Tormann mit Ball wie Nacht 2d (6 s Zwangsabwurf, Auto-Torwart nach 2 s), sofern nicht ausdrücklich übersteuert
const HALTEN0 = { holdMax: 6, autoWurf: 2 };
const ZACK0_ALIAS = { antritt: 'tauAcc' };
// n7 ?sprintfrei=1 (Standard): die Grätsche rutscht schneller los als früher aus dem Sprint (sonst −12 % Grätschen mit
// Ballgewinn, gemessen in 48 Bot-Spielen), sofern nicht ausdrücklich übersteuert
const SPRINTFREI1 = { slideSpeed: 8 };
// n10: ?magnet= bis 1,8 (0.7.0-Wert) = Ballmagnet wie 0.7.0, auch das Abschirmen (schirmVor), sofern nicht ausdrücklich übersteuert
const MAGNET07 = { schirmVor: 0.3 };
// n13: ?magnet= bis 2,4 ausdrücklich = Ballmagnet wie 0.9.1 (Abschirmen ohne die n13-Stärkung), sofern nicht ausdrücklich übersteuert
const MAGNET091 = { schirmNah: 0.9, schirmRel: 0, schirmT: 1.0, schirmVor: 0.6, schirmHand: 0 };
// n14: ?effet= bis 18 (0.10.0-Wert) ausdrücklich = Effet wie 0.10.0 (Magnus-Kurve, Außenrist, gerade hohe Pässe), sofern nicht ausdrücklich übersteuert
const EFFET0100 = { clSteig: 0.7, clMaxAkro: 0.6, aussenSpin: 0.85, passEffet: 0 };
// n15 E10 ?ballfuehrung=0: Ballführung/Annahme wie vor Nachtrag 2, sofern nicht ausdrücklich übersteuert
export const BF0 = { reach: 0.48, cutReach: 0.85, reachH: 0.40, magnetK: 112, magnetC: 30, magnetAcc: 42, magnetTurn0: 60, magnetTurnMin: 0.5, magnetKehr: 0.15, annahmeD: 0.75, annahmeDPass: 0.9, annahmeRel: 11, annahmeVy: 0.5, annahmeBlick: -0.15 };
// n11 ?akro=0: alles wie 0.8.0, sofern nicht ausdrücklich übersteuert
export const AKRO0 = { turfEn: 0.621, jumpMax: 0.6, sprungAkro: 1, spinMax: 10, backspinMax: 7, bananeSpinMax: 1.2, aussenSpin: 0.75, autotech: 0, einknopf: 0, salto: 0, hochpass: 0, kurvenpass: 0, passEffet: 0, passraum: 0, clSteig: 0, clMaxAkro: 0.6, mitnahme: 0, g: 9.81, schusskegel: 0, ballfuehrung: 0 }; // (n15: auch Ballführung/Reichweite wie vor Nachtrag 2) // (n12: Mitnahme gab es in 0.8.0 nicht; n13: Schwerkraft 9,81 wie bis 0.9.1)

// Liest Overrides aus einem Query-String (oder Objekt) und gibt ein vollständiges Parameter-Objekt zurück.
function parseQuery(s) {
  const src = {};
  const q = s.replace(/^\?/, '');
  for (const part of q.split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    const k = decodeURIComponent(i < 0 ? part : part.slice(0, i));
    const v = i < 0 ? '1' : decodeURIComponent(part.slice(i + 1));
    src[k] = v;
  }
  return src;
}
// n11: Grundeinstellung für Tests, die das Verhalten bis 0.8.0 prüfen (globalThis.BK_BASIS bzw. Umgebung BK_BASIS, z. B. 'akro=0');
// ausdrückliche Werte des Aufrufs gewinnen. Im Spiel nicht gesetzt.
const basisQuery = () => globalThis.BK_BASIS ?? (typeof process !== 'undefined' && process.env ? process.env.BK_BASIS : '') ?? '';
export function makeParams(overrides = {}) {
  const P = { ...DEFAULTS };
  let src = typeof overrides === 'string' ? parseQuery(overrides) : overrides;
  const basis = basisQuery();
  if (basis) src = { ...parseQuery(basis), ...src };
  const zack0 = String(src.zack ?? '1') === '0';
  const set = new Set();
  for (const [k0, v0] of Object.entries(src)) {
    if (k0 === 'feld') {
      const m = String(v0).match(/^(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)$/i);
      if (m) { P.fieldL = clamp(+m[1], 10, 60); P.fieldW = clamp(+m[2], 8, 40); }
      continue;
    }
    const k = (zack0 && ZACK0_ALIAS[k0]) || ALIASES[k0] || k0;
    if (!(k in DEFAULTS)) continue;
    const v = Number(v0);
    if (Number.isFinite(v)) { P[k] = v; set.add(k); }
  }
  if (zack0) for (const [k, v] of Object.entries(ZACK0)) if (!set.has(k)) P[k] = v;
  if (P.laden) for (const [k, v] of Object.entries(LADEN1)) if (!set.has(k)) P[k] = v;
  if (!P.halten) for (const [k, v] of Object.entries(HALTEN0)) if (!set.has(k)) P[k] = v;
  if (set.has('spinMax') && P.spinMax <= 18) for (const [k, v] of Object.entries(EFFET0100)) if (!set.has(k)) P[k] = v;
  if (!P.akro) for (const [k, v] of Object.entries(AKRO0)) if (!set.has(k)) P[k] = v;
  if (!P.effet2) { if (!set.has('clSteig')) P.clSteig = Math.min(P.clSteig, 1.7); if (!set.has('clMaxAkro')) P.clMaxAkro = Math.min(P.clMaxAkro, 1.5); } // n15 E7
  if (!P.ballfuehrung) for (const [k, v] of Object.entries(BF0)) if (!set.has(k)) P[k] = v;
  if (!P.gummi && !set.has('puntZiel')) P.puntZiel = 0; // n13: ?gummi=0 = Verhalten wie cac623e (auch der Abschlag)
  // n11: der Tormann springt so hoch wie alle (Fanghöhe mit Strecken + Sprung über 0.8.0 hinaus)
  if (!set.has('catchHigh')) P.catchHigh += Math.max(0, P.jumpMax - 0.6);
  if (set.has('magnet') && P.magnet <= 2.4) for (const [k, v] of Object.entries(MAGNET091)) if (!set.has(k)) P[k] = v;
  if (set.has('magnet') && P.magnet <= P.magnetEng0) for (const [k, v] of Object.entries(MAGNET07)) if (!set.has(k)) P[k] = v;
  P.zack = P.zack ? 1 : 0;
  // n7: ein Lauftempo (vEin) statt Laufen/Sprint, ?lauf= übersteuert weiter ausdrücklich. vTop = höchstes Lauftempo, das
  // ein Spieler erreichen kann (Vorhersagen, Abfangen, Empfänger-Lauf); die Antrittskurve läuft weiter gegen vSprint.
  P.sprintfrei = P.sprintfrei ? 1 : 0;
  if (P.sprintfrei && !set.has('vRun')) P.vRun = P.vEin;
  if (P.sprintfrei) for (const [k, v] of Object.entries(SPRINTFREI1)) if (!set.has(k)) P[k] = v;
  P.vTop = P.sprintfrei ? P.vRun : P.vSprint;
  // n8: Ziel der Antrittskurve (player.accel); ohne Sprint wächst sie mit dem Lauftempo, mit Sprint bleibt sie vSprint
  P.vAcc = P.sprintfrei ? (P.vAntritt > 0 ? P.vAntritt : P.antrittF * P.vEin) : P.vSprint;
  P.roof = P.roof ? 1 : 0;
  P.goalW = clamp(P.goalW, 1, P.fieldW - 2);
  P.goalH = clamp(P.goalH, 0.8, 3);
  P.roofH = Math.max(P.roofH, P.goalH + 0.5);
  // Mit Dach reicht das Seitennetz bis zum Dach (sonst Spalt zwischen Ballfangnetz und Dach).
  P.netTop = P.roof ? Math.max(P.roofH, P.boardH + P.netH) : P.boardH + P.netH;
  return P;
}

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
