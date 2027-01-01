// Prüfsumme eines Bot-Spiels. Zwei Zwecke:
//  (1) Vergleich zweier Code-Stände: gleiche Zahl = gleiches Verhalten.
//  (2) Seitentausch: mit „dreh“ startet das Spiel mit getauschten Seiten (game.seite = −1); die Prüfsumme wird über die um 180° gedrehten
//      Koordinaten gebildet. Ist sie gleich der ohne „dreh“, hängt nichts im Spiel heimlich an „Mannschaft 0 spielt nach +x“.
// Aufruf: node tests/node/richtung_probe.mjs [seed] [qs] [dreh]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { createHash } from 'node:crypto';
// Alle Schalter seit 0.15.1, die ein Bot-Spiel verändern, auf „alt“: damit liefert die Probe die Prüfsummen des Basis-Stands
// (a1 c303cb28dc66ed00, b2 b888d3c93ee5121f). Neue Schalter, die das Spiel der Bots ändern, hier ergänzen.
// (Peter 11.12.: Schusssperre nach Abstoß, Eckzone = letztes Viertel, Dribbeltricks zu Ende – alle drei ändern das Bot-Spiel)
export const W1112_AUS = 'abstossSchuss=0&eckX=5&eckWinkel=20&eckSchuss=0.45&eckBot=0.2&eckPassBonus=1.3&dribbelAbbruch=1.6&eckVorMitte=0&mitteTorraum=0&spezialMix=0&drehfix=0&torwartLinie=0&botSchuss=1&ristfix=0&akroLiegen=0&tw11=0&hechtVor=0.25'; // (0.54: tw11, prüft tormann11.test.mjs; 0.49: botSchuss, ristfix, akroLiegen; torwartLinie: Peter 31.12., prüft tormannlinie.test.mjs)
// Prüfsummen des Basis-Stands je Rechner (25.12.): Math.sin/cos/exp/pow runden in der letzten Stelle je nach Prozessor und Node-Version
// verschieden, ein ganzes Bot-Spiel läuft dadurch minimal auseinander. Gemessen mit demselben Code: Server (Linux x64, Node 18) c303…/b888…,
// Mac (arm64, Node 22 und 24) 2881…/c43c… – am Mac schon beim Commit 5f13536 (02.12.), also kein geändertes Spiel. Beide gelten.
export const BASIS_SUMMEN = { a1: ['c303cb28dc66ed00', '2881da4370928a30'], b2: ['b888d3c93ee5121f', 'c43c6e93034fa6f5'] };
export const istBasis = (seed, r) => BASIS_SUMMEN[seed].includes(r.summe);
export const ALT_QS = 'seitenwechsel=0&torwartblick=0&mitteschuss=0&vorwaerts=0&rabona=0&groundT=0.5&annahmeFest=0&empfLauf=0&sonntag=0&anstossKreis=0&anstossGut=0&mitnahmeEng=0&passVerfall=0&' + W1112_AUS;

export function pruefsumme(seed = 'probe1', qs = 'dauer=1', dreh = false, opts = {}) {
  const g = new Game(makeParams(qs), seed, { match: true, human: -1, ...opts });
  if (dreh) { g.seite = -1; g.rng = new (g.rng.constructor)(seed); g.rules.kickoff(g.rules.firstKickoff); g.events.length = 0; }
  const s = dreh ? -1 : 1, h = createHash('sha256'), w = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let n = 0, erste = null;
  while (g.rules.phase !== 'end' && g.t < 400) {
    g.step([]);
    if (++n % 12 === 0) {
      const b = g.ball;
      const z = `${(s * b.p.x).toFixed(4)},${b.p.y.toFixed(4)},${(s * b.p.z).toFixed(4)};` + g.players.map((p) => `${(s * p.x).toFixed(3)},${(s * p.z).toFixed(3)},${w(p.face + (dreh ? Math.PI : 0)).toFixed(2)}`).join(';');
      h.update(z);
      if (opts.spur) opts.spur.push(z);
    }
  }
  return { t: +g.t.toFixed(2), stand: g.score.join(':'), seite: g.seite, summe: h.digest('hex').slice(0, 16) };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [seed, qs, dreh] = process.argv.slice(2);
  console.log(seed || 'probe1', JSON.stringify(pruefsumme(seed, qs, dreh === 'dreh')));
}
