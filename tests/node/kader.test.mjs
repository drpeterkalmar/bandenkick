// Kader im Spiel (Peter 27.12.2026, freigegeben mit „Ja“: „Tiere mit Namen und eigenen Werten für Tempo, Schuss, Pass, Zweikampf und
// Tormann. Du stellst auf und merkst den Unterschied im Spiel.“) – mit Standardreglern, ganze Spiele und gesteuerte Pässe.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { faktoren } from '../../src/sim/werte.js';
import { onePass } from './pass_probe.mjs';
import { serie } from './kader_probe.mjs';
let n = 0, rot = 0;
const ok = (t, v, z = '') => { n++; if (!v) rot++; console.log(v ? '✅' : '❌', t, z ? '· ' + z : ''); };
const alle = (v) => ({ tempo: v, schuss: v, pass: v, zwei: v, tor: v }), elf = (w) => [w, w, w, w];
const spur = (qs, werte) => { const g = new Game(makeParams(qs), 7, { match: true, human: -1, botLevels: [2, 2], werte }); let s = ''; while (g.t < 60) { g.step([]); if (Math.round(g.t * 120) % 60 === 0) s += `${g.ball.p.x},${g.ball.p.z};`; } return s; };

// 1. Freundschaftsspiel und Training bleiben unberührt
ok('Ohne Kader hat kein Tier eigene Werte', new Game(makeParams(''), 1, { match: true, human: 0 }).players.every((p) => !p.wt));
ok('?kaderWerte=0 schaltet die Wirkung ganz ab', spur('kaderWerte=0', elf(alle(90))) === spur('kaderWerte=0', null));
ok('Mit Kader läuft das Spiel anders', spur('', elf(alle(90))) !== spur('', null));

// 2. Jeder Wert geht in die richtige Richtung
const P = makeParams(''), f = (was, v) => faktoren(P, { ...alle(40), [was]: v });
ok('Startniveau 40 = wie bisher', Object.entries(faktoren(P, alle(40))).every(([k, v]) => ['lauf', 'wucht', 'ziel', 'pass', 'scharf'].includes(k) ? v === 1 : true));
ok('Tempo: läuft schneller', f('tempo', 90).lauf > 1.1 && f('tempo', 15).lauf < 0.96, `${f('tempo', 15).lauf.toFixed(2)} / ${f('tempo', 90).lauf.toFixed(2)}`);
ok('Schuss: härter und genauer', f('schuss', 90).wucht > 1.1 && f('schuss', 90).ziel < 0.7);
ok('Zweikampf: kommt weiter an den Ball', f('zwei', 90).reich > 1.15 && f('zwei', 15).reich < 0.95);

// 3. Gesteuerter Pass: gleiche Lagen, gleiche Daumenfehler, nur der Pass-Wert ist anders. Gemessen (je 850 Pässe, zwei Reihen): abgefangen
// 28–30 % bei Wert 15, 21–22 % bei 40, 19 % bei 90. Über 40 kommen kaum mehr Pässe an, dort zählt der Schwung für den Mitspieler.
const pass = (v) => { const w = { ...alle(40), pass: v }; let z = 0, an = 0, weg = 0; for (const move of ['steh', 'lauf', 'sprint']) for (let i = 0; i < 300; i++) { const r = onePass(P, 'kt' + move + i, { move, werte: [w, w, w] }); if (!r.kicked) continue; z++; if (r.res === 'ok') an++; else if (r.res === 'abgefangen') weg++; } return [100 * an / z, 100 * weg / z]; };
const p15 = pass(15), p90 = pass(90);
// Rückfall-Schutz 27.12.: Die Lupfer-Tabelle hing am Wert des Tiers, das zuerst passte. Reihenfolge darf nichts ändern.
const lage = (Q, v) => { const w = { ...alle(40), pass: v }; let t = ''; for (let i = 0; i < 40; i++) { const r = onePass(Q, 'rf' + i, { move: 'lauf', werte: [w, w, w] }); t += `${r.kicked ? r.res : '-'};`; } return t; };
const Q1 = makeParams(''), Q2 = makeParams(''); lage(Q1, 15);
ok('Pass: Wer zuerst passt, ändert die Pässe der anderen nicht', lage(Q1, 90) === lage(Q2, 90));
ok('Pass: schwache Passgeber verlieren deutlich mehr Bälle', p15[1] - p90[1] >= 5 && p90[0] - p15[0] >= 4, `abgefangen ${p15[1].toFixed(0)} % gegen ${p90[1].toFixed(0)} %, kommt an ${p15[0].toFixed(0)} % gegen ${p90[0].toFixed(0)} %`);
ok('Pass: Mitspieler nehmen den Schwung eines guten Passgebers mit', f('pass', 90).schwung > 1.15 && !(f('pass', 40).schwung > 1), `Lauftempo × ${f('pass', 90).schwung.toFixed(2)} für 2 s`);

// 4. Ganze Spiele gegen denselben Gegner
const a = serie('alle 25', elf(alle(25)), 10), b = serie('alle 75', elf(alle(75)), 10);
ok('Eine starke Mannschaft gewinnt viel öfter', b.siege >= a.siege + 4 && b.tore[0] - b.tore[1] > a.tore[0] - a.tore[1] + 1.5, `${a.siege} gegen ${b.siege} Siege aus 10`);
ok('Das aufgestellte Tier steht im Tor', a.stamm >= 95 && b.stamm >= 95, `${a.stamm} % / ${b.stamm} %`);
console.log(rot ? `ROT (${rot} von ${n})` : `OK (${n}/${n})`); process.exit(rot ? 1 : 0);
