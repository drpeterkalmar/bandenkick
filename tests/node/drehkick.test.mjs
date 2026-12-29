// Peter 19.12.2026: „dreht sich dieser meia lua de compasso in die falsche richtung?“ + „in den Highlights dieselbe Animation wie beim Tor“.
// 1) Bot-Selbstspiel: je Dreh-Kick im Flug die Drehrichtung (face + = von oben im Uhrzeigersinn = nach rechts) gegen das Schussbein.
//    Fersen-Drehkicks (Meia Lua, Spinning Hook, Twio, Armada): rechtes Bein → nach rechts; Halbkreis-Drehkicks (Tornado, 540 …) andersherum.
//    Kein Ruck beim Absprung (größter Blicksprung je Takt am Absprung). Gegenprobe ?drehfix=0.
// 2) Wiederholung: alle Techniken, die die Sim setzt, kommen aus der Aufzeichnung gleich zurück (bis 0.17.7 fehlten die n13/n15-Kontakte).
// Aufruf: node tests/node/drehkick.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { DT } from '../../src/sim/step.js';
import { report } from './report.mjs';
import { AKRO2, TECH_NAMES } from '../../src/sim/technique.js';
import { ReplayRecorder } from '../../src/sim/replay.js';

const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => rows.push({ name, value, lo, hi, unit, note, ok: value >= lo && value <= hi });
const FERSE = new Set(['hook', 'twio', 'armada', 'meialua']), DREH = new Set(['tornado', 'k540', 'korken', 'whirlwind', 'butterfly', ...FERSE]);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

function messe(qs, spiele) {
  const r = { ferse: 0, ferseRichtig: 0, halb: 0, halbRichtig: 0, ruck: 0, n: {} };
  for (let s = 0; s < spiele; s++) {
    const lauf = new Map(); // Spieler → {tech, foot, sum, ruck, prev, go}
    playGame(2200 + s, {
      qs,
      onStep: (g) => {
        for (const p of g.players) {
          const a = p.air;
          let L = lauf.get(p.id);
          if (a && DREH.has(a.tech)) {
            if (!L) { L = { tech: a.tech, sum: 0, ruck: 0, prev: p.face, go: false, foot: p.kickFoot || 1 }; lauf.set(p.id, L); }
            const d = wrap(p.face - L.prev);
            if (a.go && !L.go) { L.ruck = Math.abs(d); L.go = true; L.foot = p.kickFoot || 1; } // Absprung-Takt
            else if (a.go) L.sum += d;
            L.prev = p.face;
          } else if (L) {
            lauf.delete(p.id);
            if (!L.go || Math.abs(L.sum) < 0.5) continue;
            r.n[L.tech] = (r.n[L.tech] || 0) + 1;
            const rechts = L.sum > 0; // nach rechts gedreht
            if (FERSE.has(L.tech)) { r.ferse++; if (rechts === (L.foot > 0)) r.ferseRichtig++; }
            else { r.halb++; if (rechts === (L.foot < 0)) r.halbRichtig++; }
            if (FERSE.has(L.tech) || L.tech === 'k540') r.ruck = Math.max(r.ruck, L.ruck);
          }
        }
      },
    });
  }
  return r;
}

const SP = +(process.env.DREH_SPIELE || 8);
const neu = messe('', SP), alt = messe('drehfix=0', SP);
const n = (r) => Object.entries(r.n).map(([k, v]) => `${k} ${v}`).join(', ');
check('Fersen-Drehkicks drehen über die Schulter des Schussbeins (Anteil)', neu.ferse ? neu.ferseRichtig / neu.ferse : -1, 1, 1, '', `${neu.ferse} Kicks in ${SP} Bot-Spielen: ${n(neu)}`);
check('Halbkreis-Drehkicks unverändert zur Gegenseite (Anteil)', neu.halb ? neu.halbRichtig / neu.halb : 1, 1, 1, '', `${neu.halb} Kicks`);
check('kein Ruck beim Absprung (größter Blicksprung im Absprung-Takt)', neu.ruck, 0, 0.35, 'rad', 'Halbe Drehungen (Meia Lua, Twio, 540) sprangen bis 0.17.7 um bis zu π');
check('Gegenprobe ?drehfix=0: Fersen-Drehkicks drehten falsch herum (Anteil)', alt.ferse ? 1 - alt.ferseRichtig / alt.ferse : -1, 1, 1, '', `${alt.ferse} Kicks`);
check('Gegenprobe ?drehfix=0: Ruck beim Absprung', alt.ruck, 1, 4, 'rad');

// 2) Aufzeichnung: Technik und Luft-Technik je Spieler kommen gleich zurück
const alle = [...new Set([...Object.keys(TECH_NAMES), ...Object.keys(AKRO2), 'parade', 'fausten', 'blocken', 'graetsche', 'stolpern', 'heber'])];
let fehlt = [];
for (const tech of alle) {
  const rec = new ReplayRecorder(1, 2);
  const pl = { x: 0, z: 0, face: 0, speed: 0, vx: 0, vz: 0, kickT: 0, kickFoot: 1, plant: 0, jumpY: 0, techT: 0.1, tech, hand: { mode: 'none', t: 0, T: 0, dx: 1, dz: 0 }, air: { tech, go: true, t0: 0, tc: 0.2, cy: 1 }, fall: null, slide: null, keeper: false };
  const game = { t: 1, players: [pl], ball: { p: { x: 0, y: 0.11, z: 0 }, q: [1, 0, 0, 0], v: { x: 0, y: 0, z: 0 }, held: -1 }, seite: 1, events: [] };
  try { rec.record(game); const f = rec.frameAt(1, {}); const p = f && f.players[0]; if (!p || p.tech !== tech || !p.air || p.air.tech !== tech) fehlt.push(tech); }
  catch (e) { fehlt.push(tech + '(' + e.message.slice(0, 40) + ')'); }
}
check('Wiederholung: Technik aus der Aufzeichnung = Technik im Spiel (fehlende)', fehlt.length, 0, 0, '', fehlt.join(', ') || `${alle.length} Techniken`);

process.exit(report('Dreh-Kicks und Wiederholungs-Technik (Peter 19.12.)', rows) ? 0 : 1);
