// Enge Ballmitnahme (Peter 26.12.2026: „Die gegner legen sich beim ersten Ballkontakt den Ball soweit vor …“): Die Bots dürfen den Ball dadurch
// insgesamt nicht öfter verlieren als mit der alten Vorlage. Aufruf: node tests/node/ballverluste.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { ballVerluste } from './dribble_probe.mjs';
import { report } from './report.mjs';
const neu = ballVerluste(''), alt = ballVerluste('mitnahmeEng=0'), a = neu.verluste / neu.minutes, b = alt.verluste / alt.minutes;
const rows = [{ name: 'Bot-Spiele (18): alle Ballverluste je Minute, neu gegen alte Vorlage', value: a / b, lo: 0.5, hi: 1.05, unit: '×', target: null, ok: a / b >= 0.5 && a / b <= 1.05, note: `neu ${a.toFixed(2)}, alt ${b.toFixed(2)} je Minute` }];
process.exit(report('Ballverluste gesamt', rows, 'ballverluste') ? 0 : 1);
