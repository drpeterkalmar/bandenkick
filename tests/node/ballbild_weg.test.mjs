import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
// Peter 31.12.2026: „Die Animationen laufen ab aber der ball klebt danach noch für eine Zeit am Spieler und fliegt dann wie am Gummiband weg.“
// Der gezeichnete Ball ist immer der echte Ball aus der Simulation: nie am Fuß warten lassen, nie verschieben, nie nachziehen (0.42.0 tat das).
import { existsSync, readFileSync } from 'node:fs';
let gut = 0, schlecht = 0;
const ok = (n, b, info = '') => { b ? gut++ : schlecht++; console.log(`${b ? '✅' : '❌'} ${n}${info ? ' · ' + info : ''}`); };
const lies = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8'), main = lies('main.js');
const i = main.indexOf('let bx = prev.bx + (b.p.x - prev.bx) * a'), j = main.indexOf('ballHub = Math.max(0, (BALLBILD - 1) * P.ballR - Math.max(0, by - P.ballR));\n  ballMesh.position.set(bx, by + ballHub, bz);', i);
ok('Balllage kommt aus der Simulation', i > 0 && j > i);
// 0.52: der Ball wird größer gezeichnet (BALLBILD) und nur am Boden senkrecht angehoben (ballHub, Formel oben fest geprüft), nie seitlich
// erlaubt sind nur zwei Stellen: die Wiederholung (rf) und der Ball in den Händen des Tormanns (held)
const zeilen = main.slice(i, j).split('\n').slice(1).filter((z) => /\b(bx|by|bz)\b[^=\n]*=(?!=)|\b(bx|by|bz)\s*[-+]=/.test(z) && !z.trim().startsWith('//'));
ok('Nur Wiederholung und Tormann-Hände verschieben den gezeichneten Ball', zeilen.length === 2 && /^\s*if \(rf\)/.test(zeilen[0]) && /f\.senk/.test(zeilen[1]) && /if \(!rf && b\.held >= 0/.test(main.slice(i, j)), zeilen.length + ' Stellen');
ok('Kein wartender Ball (ballbild.js, trickbild.js)', !existsSync(new URL('../../src/render/ballbild.js', import.meta.url)) && !existsSync(new URL('../../src/render/trickbild.js', import.meta.url)) && !/ballBild|ballKontakt/.test(main + lies('render/avatars.js')));
console.log(`${gut} gut, ${schlecht} schlecht`); process.exit(schlecht ? 1 : 0);
