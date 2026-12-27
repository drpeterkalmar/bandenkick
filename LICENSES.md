# Lizenzen und Quellen

Alle fremden Dateien im Repo, mit Quelle, Autor und Lizenz. Code, Kuscheltiere (n9), Käfig-Geometrie, Ball-Textur, Kapsel-Figur,
Linien, Netz-Texturen, Faser-Normalmap, Icons, Physik, Trainingsleibchen (aus dem Avatar-Mesh erzeugt),
Tormann-Handschuhe und prozedurale Posen sind eigene Arbeit (MIT, siehe unten). Nicht im Repo: Rocketbox-Rohdateien (FBX/TGA) liegen nur lokal in
`assets_src/` (gitignored), geladen mit `tools/fetch_rocketbox.py`.

| Datei(en) | Quelle | Autor | Lizenz | URL |
|---|---|---|---|---|
| `assets/hdri/env_1k.hdr`, `assets/hdri/sky.jpg` (daraus berechnet) | Poly Haven, HDRI „Suburban Football Field“ | Grzegorz Wronkowski | CC0 1.0 | https://polyhaven.com/a/suburban_football_field |
| `assets/tex/turf_color.jpg` (umgefärbt), `assets/tex/turf_normal.jpg` (30 % der Halm-Normalen, Rest eigene Fasern) | ambientCG, „Grass 005“ | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Grass005 |
| `assets/tex/grass_color.jpg`, `assets/tex/grass_normal.jpg` | ambientCG, „Grass 004“ | ambientCG (Lennart Demes) | CC0 1.0 | https://ambientcg.com/view?id=Grass004 |
| `lib/three/` (three.module.min.js, three.core.min.js, Addons HDRLoader, BufferGeometryUtils, GLTFLoader, SkeletonUtils) | three.js r186 | three.js authors | MIT | https://github.com/mrdoob/three.js (Lizenztext: `lib/three/THREE_LICENSE.txt`) |
| `lib/three/addons/libs/meshopt_decoder.module.js` | meshoptimizer (über three.js r186) | Arseny Kapoulkine | MIT | https://github.com/zeux/meshoptimizer |
| `assets/avatars/*.glb` – Sports_Male_02, Sports_Male_03, Sports_Male_04, Sports_Female_02, Male_Adult_10, Female_Adult_12 (umgerechnet: FBX → GLB, Texturen verkleinert als WebP, Geometrie quantisiert) | Microsoft Rocketbox Avatar Library | Microsoft | MIT (© 2020 Microsoft, Lizenztext: `assets/avatars/ROCKETBOX_LICENSE.txt`) | https://github.com/microsoft/Microsoft-Rocketbox |
| `assets/anims/m.glb`, `assets/anims/f.glb` – 16 Bewegungen je Geschlecht (idle_breathe_01, walk_neutral_01, run_slow_01, run_neutral_01, run_fast_01, run_start, run_stop, turn_left_90/180, turn_right_90, cheer_01, cheer_03, claphands_01, idle_waiting_01, crouch_idle, wave_01; auf das Skelett der Referenz-Avatare umgerechnet, Wurzelbewegung entfernt, teils gekürzt) | Microsoft Rocketbox Avatar Library | Microsoft | MIT (wie oben) | https://github.com/microsoft/Microsoft-Rocketbox |

**Kuscheltiere (n9, November 2026): eigene Arbeit (MIT), keine fremden Dateien.** `assets/kuscheltiere/*.glb` (Teddy, Fuchs,
Katze, Hase, Panda, Elefant) baut `tools/build_kuscheltiere.mjs` aus selbst definierten weichen Grundformen
(`tools/kuscheltiere_formen.mjs`); Farben, Nähte, Fleck-Kanten, Knopfaugen und Fell-Struktur sind Punktfarben bzw. ein zur
Laufzeit erzeugtes Muster. Übernommen werden nur Skelett und Hautgewichte der oben genannten Rocketbox-Avatare (MIT, wie oben),
damit die Rocketbox-Bewegungen passen. Recherchiert und verworfen (01.11.2026): Sketchfab (Suche „plush/teddy rigged“, nur
herunterladbar: mit CC0 keine Treffer; CC-BY-Teddys wie „Lil' Bear“, „Mister Bear“, „Sugar Teddy Bear“ sind Chibi-Figuren mit
eigenem Skelett, oft Fan-Art fremder Marken), Quaternius (Tierpakete nur Vierbeiner, Hasen auf Poly Pizza CC0, aber Chibi mit
eigenem Rig), Kenney (Tiere nur 2D bzw. Würfel-Haustiere), Poly Pizza (statische Modelle), OpenGameArt („Bunny Plush“ CC0 ohne
menschliches Skelett, „Detective Bunny“/„Penguin“ CC0 mit eigenem Rig). Keines passt zum menschlichen Biped-Skelett „Bip01“ mit
Fußball-Bewegungen, deshalb selbst gebaut.

Reserve-HDRI (nicht verwendet): „Suburban Soccer Park“ (Dimitrios Savva, Jarod Guest), Poly Haven, CC0.

**Verschönerung (Deko, Oktober 2026): keine neuen fremden Dateien.** Bäume, Büsche, Anlage (Masten, Bänke, Vereinsheim,
Geländer, Wege), Boden-Details, Abnutzung, Konfetti, Rasenfetzen, Ballspur, Flutlicht, Abendhimmel und Rückennummern sind
eigene Arbeit (zur Laufzeit gemalt bzw. gebaut). Die Zuschauer sind Bildtafeln, die beim Start aus den oben genannten
Rocketbox-Avataren und -Bewegungen gerendert werden (MIT, wie oben). Der Abendhimmel färbt das Poly-Haven-Panorama um (CC0).

## Messwerte aus der Literatur (keine Dateien übernommen)
- Hong S., Asai T. (2014): Effect of panel shape of soccer ball on its flight characteristics. Sci. Rep. 4:5068
  (CC BY-NC-SA 3.0 – nur Zahlenwerte zitiert).
- Asai T., Seo K., Kobayashi O., Sakashita R. (2007): Fundamental aerodynamics of the soccer ball. Sports Eng. 10:101–110.
- Goff J. E., Carré M. J. (2009): Trajectory analysis of a soccer ball. Am. J. Phys. 77:1020–1027;
  (2010): Soccer ball lift coefficients via trajectory analysis. Eur. J. Phys. 31:775–784.
- Cross R. (2002): Grip-slip behavior of a bouncing ball. Am. J. Phys. 70:1093–1102.
- FIFA Quality Programme for Football Turf – Handbook of Test Methods (2015), Test Manual 2024 Part II (Anforderungen).
- DFB-Minispielfeld: Herstellerangaben (20 × 13 m, Tore 3 × 2 m, Bande 1 m, Ballfangnetz 2 m).

Keine Vereins- oder Markenlogos, keine echten Spielernamen.

## Eigener Code
MIT-Lizenz, © 2026 Peter Kalmar.


## Ton (`assets/ton/`, seit 0.24.0)

Seit 0.25.0 je Stilrichtung das meistgehörte passende Lied unter CC BY aus dem Katalog https://www.auboutdufil.com (Hörzahlen und Lizenz je Titelseite, gelesen 23.12.2026); auf eine Schleife gekürzt, Übergang überblendet, Lautstärke angeglichen:

- `spark.mp3`: Vexento, „Spark“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=594
- `poison.mp3`: Ona, „Poison“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=559
- `fragments.mp3`: Nomyn, „Fragments“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=642
- `uncatchable.mp3`: Alexandr Zhelanov, „Uncatchable“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=567
- `followme.mp3`: Vendredi, „Follow me (feat Paps)“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=534
- `cantstop.mp3`: Punch Deck, „I Can't Stop“, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/, https://www.auboutdufil.com/index.php?id=603
- `night.mp3`: Cloudkicker, „Night“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=547
- `thunder.mp3`: Cjbeards, „Fire And Thunder“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=585
- `cherry.mp3`: Erothyme, „Cherry Picking“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=576
- `chilltrap.mp3`: Aries Beats, „Chill Trap“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=558
- `search.mp3`: Jaunter, „The Search“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=574
- `desire.mp3`: Markvard, „Desire“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=607
- `laser.mp3`: Wontolla, „Laser Pointer“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=593
- `kool.mp3`: Kuromaru, „K For Kool“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=621
- `paris.mp3`: A Virtual Friend, „Paris La Nuit“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=595
- `soryn.mp3`: From The Dust, „Soryntheria VIP“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=550
- `robotic.mp3`: DEgITx, „Robotic Cycles“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=525
- `stag.mp3`: Wontolla, „The White Stag“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=665
- `flamego.mp3`: CyberSDF, „Flame And Go“, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/, https://www.auboutdufil.com/index.php?id=583

Musik von OpenGameArt, auf eine Schleife gekürzt, Übergang überblendet, Lautstärke angeglichen, als MP3 gespeichert. CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

- `victory.mp3`: Of Far Different Nature, CC BY 4.0, https://opengameart.org/content/victory-party
- `diamond.mp3`: Joth, CC0, https://opengameart.org/content/black-diamond
- `rager.mp3`: TheMightyRager, CC BY 4.0, https://opengameart.org/content/rager-dead-space-dubstep
- `midnight.mp3`: congusbongus, CC0, https://opengameart.org/content/midnight-drive

NCS (ncs.io) ist bewusst nicht dabei: Die freie Nutzung gilt dort nur für Videos und Streams, Spiele laufen über eine Lizenzanfrage (ncs.io/usage-policy, gelesen 23.12.2026).

`effekte.mp3`: Ausschnitte aus Freesound-Aufnahmen, alle CC0 1.0: „metal pole.wav“ (denalwa, https://freesound.org/s/57918/); „record_scratch.wav“ (ludvique, https://freesound.org/s/71853/); „Boing.wav“ (davidou, https://freesound.org/s/88451/); „goalloop.wav“ (huubjeroen, https://freesound.org/s/113698/); „fireworks exploding 1.wav“ (soundmary, https://freesound.org/s/117616/); „RoaringCrowd.wav“ (benfree, https://freesound.org/s/130568/); „Industrial Air Horn“ (mcpable, https://freesound.org/s/131930/); „Glove Catch 8 FF007.aif“ (martinimeniscus, https://freesound.org/s/164532/); „swoosh“ (Halgrimm, https://freesound.org/s/169867/); „drumroll.wav“ (adriann, https://freesound.org/s/191718/); „Short Explosion.wav“ (animationIsaac, https://freesound.org/s/207322/); „Referee whistle blow, gymnasium.wav“ (SpliceSound, https://freesound.org/s/218318/); „Glass Break“ (unfa, https://freesound.org/s/221528/); „roof_slide1“ (FngerSounds, https://freesound.org/s/249547/); „Soccer Kick.wav“ (musita182, https://freesound.org/s/261267/); „small crowd gasp shock surprise“ (HowardV, https://freesound.org/s/264376/); „Crowd Ooohs and Ahhhs in Excitement“ (noah0189, https://freesound.org/s/264499/); „Crowd reaction at ice hockey match“ (icmusic, https://freesound.org/s/268932/); „Crowd Ouch.wav“ (deleted_user_2104797, https://freesound.org/s/324897/); „Metal Pole Hit“ (Ev-Dawg, https://freesound.org/s/336000/); „paisaje_sonoro_uem_verja.wav“ (irisjimenez, https://freesound.org/s/377091/); „bouncing football ball off the ground“ (13GPanska_Lakota_Jan, https://freesound.org/s/378355/); „Swing Woosh“ (Jofae, https://freesound.org/s/389590/); „Body falling on the ground 1“ (ihitokage, https://freesound.org/s/395331/); „Airhorn“ (jacksonacademyashmore, https://freesound.org/s/414208/); „Kicking the ball.WAV“ (14FPanskaBubik_Lukas, https://freesound.org/s/418552/); „Glass Shatter 3“ (lurpsis, https://freesound.org/s/444136/); „mitt.wav“ (180007, https://freesound.org/s/445527/); „Ball Kick“ (Nicolas4677, https://freesound.org/s/446639/); „cannon.mp3“ (Kneeling, https://freesound.org/s/448002/); „Squeaky Toy #2“ (Breviceps, https://freesound.org/s/468444/, seit 27.12.2026 im Spiel nicht mehr verwendet); „Referee whistle sound.wav“ (Rosa-Orenes256, https://freesound.org/s/538422/); „kicking a ball against a wall OWI.wav“ (1skyland, https://freesound.org/s/543167/); „Soccer Ball Kick“ (bittermelonheart, https://freesound.org/s/555042/); „Vuvuzela“ (nomerodin1, https://freesound.org/s/557277/); „crowd `oh - - disappointed.mp3“ (mrrap4food, https://freesound.org/s/619007/); „crowd large cheer arena stadium hockey game Montreal Canadiens Habs chant applause whistle.flac“ (kyles, https://freesound.org/s/629884/); „Tennis Ball Hits Metal Fence Hard“ (jamesdrake89, https://freesound.org/s/662261/); „quick woosh“ (florianreichelt, https://freesound.org/s/683101/); „Hockey arena goal horn with crowd applause“ (SEF7, https://freesound.org/s/702099/); „Soccer net“ (Luisa_Sanchez, https://freesound.org/s/813410/).
