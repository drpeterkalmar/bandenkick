# Spielnotizen für den nächsten Spielspaß-Lauf (Bandenkick)

Stand 28.11.2026, Lauf `spielspass-bandenkick-n1`. Nur Hinweise für den nächsten Test-Spieler – nicht ändern, was dieser Lauf getan hat.

## So spielt der Skript-Spieler (`tests/spass/spieler.py`)
- Echte Fingertipps per CDP: Daumen links hält den Stick (hoch bei 20 %/80 % des Bildes, quer 16 %/72 %), Kick-Knopf `#bShot`
  wird als zweiter Finger getippt. Stick-Richtung wird im BILD gerechnet (Kamera-Projektion), wie ein Kind zielt.
- Headless unbedingt mit `--disable-gpu-vsync --disable-frame-rate-limit` (steht im Skript), sonst ~5 Bilder/s und das Spiel läuft
  mit 35 % Tempo. Auch so: Spielzeit ≈ 0,6 × Echtzeit (Screenshots kosten ~1 s je Bild bei DPR 2,6).
- `?dauer=0.5` = 30 s je Halbzeit (Test-Abkürzung für G3). Start ohne Menü: `?play&nohelp`. Erster Start mit leerem Speicher zeigt
  Startbildschirm → „Spielen“ → Steuerungskarte → „Verstanden“.

## Gelernt (bestätigt)
- **Der einfache Spieler verliert fast immer** (Ball jagen, nah am Tor kicken): 0:3 bis 0:8 in 60–150 s gegen Bots Stufe 2. Selbst
  **untätig** verliert Orange ~0:2 pro Minute. Mit `?bots=1` verlor er auch (1:3). Einen Sieg belegt G3 deshalb mit der Test-Abkürzung
  „5 Tore per `__game.kick` ins blaue Tor“ (Lauf `g3s`); diese Tore heißen im Banner „Eigentor“ (kein Spielfehler, der Test-Schuss hat
  keinen Schützen).
- **Torwand:** nicht zum Ball laufen! Wer mit dem Stick in den liegenden Ball läuft, „schießt“ (Ball > 4 m/s nach eigener Berührung)
  und verbraucht den Versuch („Tor, aber keine Scheibe“, Zähler springt scheinbar). Richtig: stehen bleiben, Stick zur Scheibe
  (seitlich = flach, schräg vor = hoch), Kick tippen, Stick sofort los. Damit 4–7 von 10 Treffern (1–2 Sterne).
  Untätig: 10 Versuche × 13,3 s = 133 s bis zur Ergebnis-Karte.
- Nach dem Abpfiff laufen Highlights (Tippen überspringt); die schwarzen Bilder dazwischen sind die 0,1-s-Abblende zwischen Clips
  (`tests/spass/werkzeug/schwarz_probe2.py`), kein Hänger.
- Während Tor-Wiederholungen sind Stick und Kick-Knopf absichtlich versteckt (`body.replaying`). Messung im Spieler: Feld `knopf` in der
  Spur; über 150 s G2 hoch war der Knopf außerhalb von Wiederholungen immer sichtbar.
- Seit 0.13.1: nach dem Abpfiff (6 s Banner, dann nach den Highlights) Knopf „↻ Neues Spiel“ (`.endbtn`), im Spielstand
  „Abpfiff · Sieg!/Niederlage/Unentschieden“.

## Unbestätigt / für den nächsten Lauf
- G2 hoch, alter Lauf, Bild `g2_ausgang/hoch_52`: Spieluhr lief, Stick + Kick-Knopf waren nicht zu sehen, Kamera schaute schräg aufs
  eigene Tor. Im Nachlauf mit Knopf-Messung nicht wieder aufgetreten. Nächstes Mal: bei `knopf != ok` außerhalb einer Wiederholung
  sofort eine Bildserie + `document.body.className` sichern.
- Richter nennen quer „Figur/Ring/Ball sehr klein“ und „Konfetti verdeckt lange“ – Optik, nicht gemessen.
- Halbzeit-Banner und Trickname können sich überlagern (G3, einmal gesehen).
- Für D1/D2 mehr Material sammeln: ein Lauf, der Pässe gezielt spielt (Stick zum Mitspieler), und einer im Training „Dribbel-Parcours“.
