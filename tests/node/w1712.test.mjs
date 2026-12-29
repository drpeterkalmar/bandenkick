// W1712 (Peter 17.12.2026: „Die Bandenkick Spezialkicks aufs Tor sehen sich teilweise recht ähnlich.“): jede Spezialtechnik aufs Tor hat
// eine eigene Silhouette. Gates (W1712_SPEZIALKICKS_BERICHT.md):
//  1) Posen-Abstand (w1712_posen.mjs, Ablauf aus der echten Sim an der Kuscheltier-Figur): kein Paar der 17 Spezialkicks aufs Tor unter 0,5
//     (0.17.7: die Doppelgänger dollyo/mawashi/martelo lagen bei 0,05–0,11, neryo/teep 0,30, hook/armada 0,33, flash/fallrueck 0,38)
//  2) ?akroPose=0 = Posen von 0.17.7 (Doppelgänger wieder messbar gleich)
//  3) Ball am Körperteil: Lücke Körperteil ↔ Ball ≤ 0,40 m bei den 17 aufs Tor (0.17.7: bis 0,88 m), kein Knochen tiefer als 8 cm unter dem Boden
//  4) Zusammenlegen (technique.js SPEZIAL_ZUSAMMEN) + je Technik ein Erkennungsmerkmal (SPEZIAL_POSE)
//  5) Selbstspiel (2 Spiele): kein zusammengelegter Spezialkick aufs Tor, keine Wiederholung derselben Spezialtechnik beim selben Spieler
// Aufruf: node tests/node/w1712.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { report } from './report.mjs';
import { messeAlle, SPEZIAL } from './w1712_posen.mjs';
import { haeufigkeit } from './w1712_haeufig_probe.mjs';
import { AKRO2, SPEZIAL_ZUSAMMEN } from '../../src/sim/technique.js';

const { SPEZIAL_POSE } = await import('../../src/render/avatars.js'); // nach w1712_posen.mjs (lädt die Node-Hülle für three)
const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => { rows.push({ name, value, lo, hi, unit, target: null, ok: value >= lo && value <= hi, note }); };
const SCHWELLE = 0.5;
const aktiv = SPEZIAL.filter((t) => !SPEZIAL_ZUSAMMEN[t]);

const neu = messeAlle();
const minPaar = (m, techs) => { let b = [9, '', '']; for (const [x, y, d] of m.paare) if (techs.includes(x) && techs.includes(y) && d < b[0]) b = [d, x, y]; return b; };
const [dN, aN, bN] = minPaar(neu, aktiv);
check('ähnlichstes Paar der Spezialkicks aufs Tor (Posen-Abstand)', dN, SCHWELLE, Infinity, '', `${aN}–${bN}`);
check('Zahl der Spezialkicks aufs Tor', aktiv.length, 14, 18, '', '26 − 9 zusammengelegt');
const [dA, aA, bA] = minPaar(neu, SPEZIAL);
check('auch zusammengelegte (bleiben für Pässe): ähnlichstes Paar', dA, 0.45, Infinity, '', `${aA}–${bA}`);

const alt = messeAlle({ akroPose: false });
check('?akroPose=0: Posen von 0.17.7 (dollyo–mawashi wieder Doppelgänger)', alt.M.dollyo.mawashi, 0, 0.2);

let luecke = 0, lw = '', boden = 9, bw = '';
for (const t of SPEZIAL) {
  const ab = neu.res[t].ab;
  if (!SPEZIAL_ZUSAMMEN[t] && ab.kontakt.abstand > luecke) { luecke = ab.kontakt.abstand; lw = t; }
  if (ab.boden < boden) { boden = ab.boden; bw = `${t} ${ab.bodenWo}`; }
}
check('größte Lücke Körperteil ↔ Ball beim Kontakt (aufs Tor)', luecke, -Infinity, 0.40, 'm', lw);
check('tiefster Knochen (kein Clipping durch den Boden)', boden, -0.08, Infinity, 'm', bw);

check('jede Akrobatik-Technik hat ein Erkennungsmerkmal', Object.keys(AKRO2).filter((t) => !SPEZIAL_POSE[t]?.merkmal).length, 0, 0);
check('zusammengelegt auf einen aktiven Spezialkick', Object.values(SPEZIAL_ZUSAMMEN).filter((z) => SPEZIAL_ZUSAMMEN[z] || !SPEZIAL.includes(z)).length, 0, 0);

const h = haeufigkeit('', 2, 1700);
check('Selbstspiel: zusammengelegte Spezialkicks aufs Tor', Object.keys(h.schuss).filter((t) => SPEZIAL_ZUSAMMEN[t]).length, 0, 0);
check('Selbstspiel: gleiche Spezialtechnik zweimal hintereinander (selber Spieler)', h.wdh, 0, Math.max(0, Math.floor(h.folgen * 0.2)), '', `${h.wdh}/${h.folgen}`);
check('Selbstspiel: Spezialkicks aufs Tor gibt es weiter', h.spezial, 3, Infinity);

process.exit(report('W1712 Spezialkicks unverwechselbar', rows) ? 0 : 1);
