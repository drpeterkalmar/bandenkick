# W2012 – geheimer Aufhol-Boost im Goldenen Ball (Version VERSION_W2012)

Peter 20.12.2026, 22:24: „bau in der goldener Ball Zeit einen geheimem Boost für das Team ein das hintenliegt (schneller laufen,
mehr Ballkontrolle, härtere und genauere Schüsse) bis es ausgleicht oder in Führung gelangt, dann wechselt der Boost ans andere
Team das jetzt hintenliegt bis zum Abpfiff. Kein Boost bei Gleichstand“. Nachtrag 22:36: „das hinten liegende team soll in den
tests meistens zumindest bis auf ein tor herankommen“.

## Was gebaut ist

- **Zustand** (`src/sim/sonderregeln.js`, `goldBoost()`): je Mannschaft eine Stärke w 0…1. Ziel ist die Mannschaft mit weniger Toren im
  angezeigten Stand (Doppeltore doppelt), aber nur, solange der Goldene Ball läuft. Gleichstand, Golden Goal, Abpfiff,
  Penalty-Schießen → niemand. Nach jedem Tor sofort neu bestimmt. w folgt mit 0,4 s Zeitkonstante (kein Ruck); bei Gleichstand ist
  es nach dem Torjubel weg.
- **Eine zentrale Stelle** `gbFaktor(team, art)` / `gbTorwart(K, team)`. Abgeholt wird nur dort:
  - Lauf, Sprint und Antritt: `player.js` (`vd`, `accel`) × (1 + 0,2·w)
  - Ballmagnet × (1 + 0,35·w), Magnet-Verlust unter Gegnerdruck halb so groß (`magnetStrength`); Magnet des führenden Teams × (1 − 0,3·w)
  - Schusstempo × (1 + 0,4·w), Zielfehler × (1 − w) (`shot.js planShot`, alter Kick-Pfad in `player.js kick` inkl. Abschläge; Pässe unverändert)
  - Bots des Boost-Teams schießen öfter (Schuss-Nutzwert × (1 + w), `bots.js decide`)
  - Tormann der führenden Mannschaft (Bot-Stellungsspiel auch beim Auto-Torwart): Reaktion × (1 + 0,6·w), Reichweite/Hechten ×
    (1 − 0,3·w), Fangsicherheit × (1 − 0,6·w). Die eigenen Paraden des Boost-Tormanns bleiben unverändert.
- **Geheim:** keine Anzeige, kein Ereignis, kein Ton. Nur `?goldBoostZeigen=1` zeigt in der Regel-Zeile „⚡O 100%“.
- **Schalter:** `?goldBoost=0` = Stand 0.17.9 (alle Faktoren genau 1, im Test bitgleich zu „alle Regler 0“). Einzelregler:
  `goldBoostLauf` 0,2 · `goldBoostMagnet` 0,35 · `goldBoostSchirm` 0,5 · `goldBoostSchuss` 0,4 · `goldBoostZiel` 1 · `goldBoostGegner` 0,3 ·
  `goldBoostTorwart` 0,6 · `goldBoostMut` 1 · `goldBoostGlatt` 0,4 s.
- **Wiederholung/Highlights:** Sie zeichnen nur den Zustand je Takt auf und spielen den Boost damit automatisch mit. Die
  Simulation bleibt deterministisch: kein eigener Zufall, `game.rng` unberührt.

## Messung (Gate aus Nachtrag 1)

Probe `tests/node/w2012_goldboost_probe.mjs`: Das Spiel startet 2 s vor dem Goldenen Ball (2. Halbzeit nach dem Seitenwechsel,
Halbzeit 1,5 min, `goldEnde` 30 unverändert) mit Rückstand von Orange und Anstoß Orange und läuft bis zum Abpfiff. Seeds 1…200
(mit Boost) bzw. 1…100 (ohne Boost), Auswertung `w2012_goldboost_auswertung.mjs`.
- „bot“ = Bot gegen Bot.
- „mensch“ = Mensch-Ersatz auf Orange: der einfache Test-Spieler aus n2_probe, der zum Ball läuft, aufs Tor zielt und alle 0,5 s
  schießt. Wie im echten Spiel gilt dabei die Aufholen-Regel: Ab 2 Toren Rückstand zählen Blau-Tore einfach und Blau spielt schwächer.

**Quote „höchstens 1 Tor Rückstand beim Abpfiff“ – ohne Boost (0.17.9) → mit Boost (0.18.0)**

| Start | nötige Tore (Gold = ×2) | Bot gegen Bot | Mensch-Ersatz | Gate > 50 % |
|---|---|---|---|---|
| 0:2 (= 1:3) | 1 Tor (2:2) | **30,0 → 64,0 %** | **45,0 → 74,0 %** | ✅ / ✅ |
| 0:3 | 1 Tor (2:3) | **30,0 → 70,5 %** | **33,0 → 74,0 %** | ✅ / ✅ |
| 0:4 | 2 Tore (4:4) | **5,0 → 39,0 %** | **16,0 → 47,5 %** | ❌ / ❌ |

Volle Tabelle (n, Ausgleich, Führung, Tore, Wechsel):

| Start | Art | Variante | n | ≤ 1 Tor | Ausgleich | Führung | Tore Rückstands-Team Ø | Gegentore Ø | Läufe mit Boost-Wechsel | Takte Boost bei Gleichstand |
|---|---|---|---|---|---|---|---|---|---|---|
| 0:2 | bot | ohne | 100 | 30,0 % | 30,0 % | 5,0 % | 0,56 | 0,51 | – | – |
| 0:2 | bot | mit | 200 | 64,0 % | 64,0 % | 10,0 % | 1,28 | 0,66 | 39 | 0 |
| 0:2 | mensch | ohne | 100 | 45,0 % | 29,0 % | 6,0 % | 0,78 | 0,63 | – | – |
| 0:2 | mensch | mit | 200 | 74,0 % | 57,5 % | 12,0 % | 1,26 | 0,66 | 38 | 0 |
| 0:3 | bot | ohne | 100 | 30,0 % | 5,0 % | 5,0 % | 0,56 | 0,51 | – | – |
| 0:3 | bot | mit | 200 | 70,5 % | 26,5 % | 26,5 % | 1,72 | 0,81 | 94 | 0 |
| 0:3 | mensch | ohne | 100 | 33,0 % | 7,0 % | 6,0 % | 0,74 | 0,50 | – | – |
| 0:3 | mensch | mit | 200 | 74,0 % | 30,5 % | 26,0 % | 1,46 | 0,49 | 63 | 0 |
| 0:4 | bot | ohne | 100 | 5,0 % | 5,0 % | 0,0 % | 0,56 | 0,51 | – | – |
| 0:4 | bot | mit | 200 | 39,0 % | 39,0 % | 3,5 % | 1,60 | 0,56 | 10 | 0 |
| 0:4 | mensch | ohne | 100 | 16,0 % | 11,0 % | 2,0 % | 0,81 | 0,48 | – | – |
| 0:4 | mensch | mit | 200 | 47,5 % | 35,5 % | 8,0 % | 1,57 | 0,49 | 19 | 0 |

- Im Goldenen Ball zählt jedes Tor doppelt. Der Abstand bleibt deshalb gerade bzw. ungerade: Bei 0:2 und 0:4 heißt „bis auf 1 Tor“
  Bot gegen Bot tatsächlich Ausgleich. Beim Mensch-Ersatz zählen Blau-Tore wegen „Aufholen“ einfach, dort gibt es auch ±1.
- In erfolgreichen Läufen schoss Orange im Schnitt 1,6 (0:2), 1,8–2,2 (0:3) bzw. 2,4 Tore (0:4), also auch Gegentore wieder aufgeholt.
- Boost wechselt: insgesamt 39/47/205/100/10/23 Wechsel (0:2 bot/mensch, 0:3, 0:4). Boost bei Gleichstand im laufenden Spiel:
  **0 Takte** in allen 1 200 Läufen mit Boost. Boost außerhalb der Gold-Zeit: 0. Numerik-Notbremsen (faults): 0.
- Bot gegen Bot ohne Boost ist für 0:2/0:3/0:4 derselbe Spielverlauf, weil der Spielstand die Bots nicht beeinflusst; nur die
  Wertung unterscheidet sich. 1:3 verhält sich exakt wie 0:2 (Bots und Aufholen hängen nur vom Abstand ab) und wurde nicht extra gemessen.

## Wie die Werte zustande kamen (Feinjustage)

Einzelregler-Messung `tests/node/w2012_rate_probe.mjs`: Orange dauerhaft geboostet, Bot gegen Bot, 8 × 90 s, Tore je Minute Orange:Blau.
- Ohne Boost: 1,08 : 1,08
- Tempo +30 %: 1,17 : 1,17. Mehr Schüsse, aber kaum mehr Tore.
- Magnet +100 %: 1,25 : 1,17. Nichts.
- Schuss +30 %, Zielfehler −90 %: 1,92 : 0,92
- dazu Tormann 0,5: 2,50 : 1,25
- dazu Mut 1: 2,58 : 0,83

Die Startwerte des Briefs (Tempo/Antritt +12 %, Magnet +35 %, Schuss +12 %, Zielfehler −50 %) brachten bei 0:4 nur 20 %
(Bot gegen Bot, 25 Läufe). Deshalb wurde der Boost über Schuss, Tormann und Mut verstärkt, das Tempo nur auf +20 % (Richtwert ≤ 30 %).

**0:4 und die Grenze „geheim“:** Auch ein absichtlich übertriebener Satz – Tempo +30 %, Schuss +50 %, Tormann fast wehrlos
(`goldBoostTorwart=1`), Magnet des Gegners −50 % – kam bei 0:4 Bot gegen Bot nur auf 36 % (22 Läufe). Der Grund ist die Zeit:
Mehr als etwa 2,5 Tore pro Minute (≈ 1,3 in 30 s) schafft auch ein stark geboostetes Team nicht, weil Anstoß, Aufbau und
Torjubel Zeit kosten. Zwei Tore Vorsprung in 30 s sind deshalb nur in einer Minderheit der Läufe möglich. Geliefert ist der beste
Stand unterhalb der Sichtbarkeitsgrenze.

## Tests

- `tests/node/w2012.test.mjs` (neu, in `run_all.mjs`): 20/20 grün. Er prüft: Boost nur in der Gold-Zeit, nur beim Rückstands-Team,
  sanftes Einblenden, 0 bei Gleichstand, Wechsel nach Führungswechsel, Tormann-Abzug nur gegen das Boost-Team, geheim ohne
  Debug-Schalter, aus im Penalty-Schießen, nach dem Abpfiff und im Training, `?goldBoost=0` = alle Faktoren 1 und bitgleich.
- `n2.test.mjs` (Sonderregeln): 18/18 grün.
- Alle übrigen Tests laufen ohne Sonderregeln (`game.sonder` fehlt). Dort rechnet der Boost mit Faktor 1 bzw. mit demselben
  Tormann-Objekt, das Ergebnis ist also unverändert.
- `seitenwechsel.test.mjs` (nutzt Sonderregeln mit Stern) dauert länger als die 2-Minuten-Grenze des Servers. Er wurde abgebrochen,
  nicht rot. Er prüft den Stern und den Seitenwechsel, also nicht den Goldenen Ball. Offen: einmal am Mac laufen lassen.
- Browser-Smoke und Sichtprüfung („im Spiel nichts vom Boost sichtbar“) sind auf dem Server nicht möglich (kein Browser). Offen am
  Mac: `?goldBoostZeigen=1` muss „⚡“ zeigen, ohne den Schalter darf nichts zu sehen sein. Die Oberfläche ist nur in
  `regelZeile` geändert, und nur dann, wenn `view().gb` existiert.

## Dateien

- Code: `src/sim/sonderregeln.js`, `src/sim/params.js`, `src/sim/player.js`, `src/sim/shot.js`, `src/sim/bots.js`, `src/render/sonder.js`
- Tests/Proben: `tests/node/w2012.test.mjs`, `tests/node/w2012_goldboost_probe.mjs`, `tests/node/w2012_goldboost_auswertung.mjs`, `tests/node/w2012_rate_probe.mjs`
- Rohdaten: `~/cj/work/bandenkick-w2012-goldboost/mess.jsonl` (1 627 Läufe, eine Zeile je Lauf), `tune*.jsonl` (Feinjustage), `tabelle.txt`

## Abschluss

Ab Version VERSION_W2012 bekommt im Goldenen Ball (letzte 30 s) das Team, das hinten liegt, unsichtbar einen Boost: schneller,
mehr Ballkontrolle, härtere und genauere Schüsse. Bei Gleichstand gibt es keinen Boost, nach einem Führungswechsel wechselt er.
Quote „bis auf 1 Tor heran“ ohne → mit Boost (je 200 Läufe, Bot gegen Bot / mit Mensch-Ersatz):
- 0:2: 30 → 64 % / 45 → 74 %
- 0:3: 30 → 71 % / 33 → 74 %
- 0:4: 5 → 39 % / 16 → 48 %
Für „meistens“ auch bei 0:4 bräuchte es mehr Zeit (zum Beispiel 45–60 s Goldener Ball) – noch mehr Boost wäre sichtbar.
Schalter: `?goldBoost=0` (aus), `?goldBoostZeigen=1` (Boost sichtbar zum Testen).
