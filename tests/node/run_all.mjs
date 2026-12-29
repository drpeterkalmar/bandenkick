// Alle Node-Tests nacheinander; Exit-Code 1, wenn einer rot ist. Aufruf: npm test
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
let bad = 0;
for (const f of ['regler_doppelt.test.mjs', 'stadien.test.mjs', 'karriere.test.mjs', 'ligasim.test.mjs', 'staerke.test.mjs', 'kader.test.mjs', 'w2612k.test.mjs', 'paradenserie.test.mjs', 'siegtanz.test.mjs', 'action_schuss.test.mjs', 'action_kamera.test.mjs', 'penalty_gold.test.mjs', 'fifa.test.mjs', 'aero.test.mjs', 'cage.test.mjs', 'player.test.mjs', 'rules.test.mjs', 'gesture.test.mjs', 'tap.test.mjs', 'technique.test.mjs', 'pass.test.mjs', 'shot.test.mjs', 'curve.test.mjs', 'air.test.mjs', 'challenge.test.mjs', 'keeper.test.mjs', 'fanggrenze.test.mjs', 'tormann_e1.test.mjs', 'nachdrall.test.mjs', 'traumpass.test.mjs', 'kinderstick.test.mjs', 'wechsel.test.mjs', 'n8_paesse.test.mjs', 'eckschraege.test.mjs', 'magnet.test.mjs', 'ballverluste.test.mjs', 'ballfuehrung.test.mjs', 'abschirmen.test.mjs', 'tackle.test.mjs', 'wucht.test.mjs', 'replay.test.mjs', 'replaykams.test.mjs', 'highlights.test.mjs', 'fanedit.test.mjs', 'action.test.mjs', 'ton.test.mjs', 'torgross.test.mjs', 'druckwelle.test.mjs', 'nachknall.test.mjs', 'bodenschaden.test.mjs', 'umgebungsschaden.test.mjs', 'halten.test.mjs', 'rueckpass.test.mjs', 'passsystem.test.mjs', 'passregel.test.mjs', 'selfplay.test.mjs', 'kino.test.mjs', 'grafik.test.mjs', 'optik.test.mjs', 'optik3.test.mjs', 'schatten.test.mjs', 'avatar.test.mjs', 'kuscheltiere.test.mjs', 'ik.test.mjs', 'n10.test.mjs', 'tierform.test.mjs', 'gelenke.test.mjs', 'n11.test.mjs', 'n12.test.mjs', 'n13.test.mjs', 'n14.test.mjs', 'n15.test.mjs', 'n16.test.mjs', 'n17.test.mjs', 'n2.test.mjs', 'seitenwechsel.test.mjs', 'torwartblick.test.mjs', 'vier.test.mjs', 'mitteschuss.test.mjs', 'hecht.test.mjs', 'penalty.test.mjs', 'torliste.test.mjs', 'w2312.test.mjs', 'vorwaerts.test.mjs', 'zuschauer.test.mjs', 'teamfarben.test.mjs', 'torso.test.mjs', 'w1112.test.mjs', 'spitz.test.mjs', 'w1312.test.mjs', 'w1312b.test.mjs', 'w1712.test.mjs', 'drehkick.test.mjs', 'w2012.test.mjs', 'w2112.test.mjs', 'w2212.test.mjs', 'figur5.test.mjs', 'fluessig.test.mjs']) {
  const r = spawnSync(process.execPath, [join(here, f)], { stdio: 'inherit' });
  if (r.status !== 0) { bad++; console.log(`✗ ${f}`); }
}
console.log(bad ? `\n${bad} Testdatei(en) rot` : '\nAlle Node-Tests grün');
process.exit(bad ? 1 : 0);
