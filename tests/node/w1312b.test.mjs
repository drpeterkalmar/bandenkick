// Peter 13.12.2026 (zweiter Schwung): (1) „Bitte auch mehr jubelnde Zuschauertiere“ (?zuschauerZahl=72&zuschauerJubel=0.55; Plätze und
// Jubler im Detail: zuschauer.test.mjs), (2) „Und die zeitanzeige neben goldener Ball ausblenden“ (?goldZeit=1).
// Aufruf: node tests/node/w1312b.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
await import('./three_hook.mjs');
const { makeParams } = await import('../../src/sim/params.js');
const { regelZeile } = await import('../../src/render/sonder.js');
const { report } = await import('./report.mjs');

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const P = makeParams('');

yes('1: Standard 190 Zuschauer, 85 % Jubler; ?zuschauerZahl=72&zuschauerJubel=0.55 = 0.17.5',
  P.zuschauerZahl === 190 && P.zuschauerJubel === 0.85 && makeParams('zuschauerZahl=72&zuschauerJubel=0.55').zuschauerZahl === 72
  && makeParams('zuschauerZahl=72&zuschauerJubel=0.55').zuschauerJubel === 0.55);

const v = { gold: 23.4, bande: 0, bonus: [0, 0] };
const neu = regelZeile(v, 0, P.goldZeit), alt = regelZeile(v, 0, makeParams('goldZeit=1').goldZeit);
yes('2: Standard goldZeit 0, ?goldZeit=1 = mit Zeit', P.goldZeit === 0 && makeParams('goldZeit=1').goldZeit === 1);
yes('2: Regel-Zeile beim Goldenen Ball ohne Zeit', neu === '★ Goldener Ball', JSON.stringify(neu));
yes('2: ?goldZeit=1 wie 0.17.5 (mit Sekunden)', alt === '★ Goldener Ball 0:24', JSON.stringify(alt));
yes('2: ohne Angabe wie bisher (mit Sekunden)', regelZeile(v, 0) === alt);
yes('2: Bandentor-Zeile unverändert', regelZeile({ gold: 0, bande: 5, bonus: [0, 0] }, 0, 0) === 'Bandentor ×2');

process.exit(report('Wünsche 13.12. (mehr jubelnde Zuschauertiere, Goldener Ball ohne Zeit)', rows) ? 0 : 1);
