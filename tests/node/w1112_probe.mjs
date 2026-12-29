// Peter 11.12.2026: (1) Schusssperre nach Abstoß (?abstossSchuss), (2) letztes Viertel seitlich des Tors eher Flanke (Eckzone neu).
// Bot-Selbstspiel: Kicks aus dem letzten Viertel seitlich des Tors (≤ 6 m vor der Grundlinie, |z| > 3 m = außerhalb mitteZone) nach
// Schuss/Pass, Tore binnen 3,5 s danach; Schüsse des Gegners während Abstoß-Schutz + Sperre, Gegentore ≤ 6 s nach einem Abstoß.
// Aufruf: node tests/node/w1112_probe.mjs [Spiele=3] ["qs"]   (qs „alt“ = Stand 0.17.0)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { attackGoalX } from '../../src/sim/shot.js';
import { pathToFileURL } from 'node:url';

export const ALT = 'abstossSchuss=0&eckX=5&eckWinkel=20&eckSchuss=0.45&eckBot=0.2&eckPassBonus=1.3';

export function w1112(qs = '', games = 3, seed0 = 900) {
  const r = { games, tore: 0, zoneSchuss: 0, zonePass: 0, zoneSchussTor: 0, zonePassTor: 0, abstoesse: 0, sperrSchuesse: 0, schussNachAbstoss: [], gegentorNachAbstoss: 0, faults: 0 };
  for (let s = 0; s < games; s++) {
    let zone = null, abst = null;
    const g = playGame(seed0 + s, { qs, onStep: (g, ev) => {
      for (const e of ev) {
        if (e.type === 'throw' || e.type === 'punt') { r.abstoesse++; abst = { team: g.players[e.player].team, t: g.t, schuss: false }; }
        if (e.type === 'kick' && (e.kind === 'shot' || e.kind === 'pass')) {
          const pl = g.players[e.player], gx = attackGoalX(g, pl);
          if (e.kind === 'shot' && abst && pl.team !== abst.team && !abst.schuss) {
            abst.schuss = true; r.schussNachAbstoss.push(+(g.t - abst.t).toFixed(2));
            if (g.abstoss || (g.abstossSchuss && g.t < g.abstossSchuss.bis)) r.sperrSchuesse++;
          }
          if (Math.abs(gx - e.x) <= g.P.fieldL / 4 && Math.abs(e.z) > g.P.goalW / 2 + 1.5) {
            if (e.kind === 'shot') r.zoneSchuss++; else r.zonePass++;
            zone = { team: pl.team, t: g.t, kind: e.kind };
          }
        }
        if (e.type === 'goal') {
          r.tore++;
          if (zone && zone.team === e.team && g.t - zone.t < 3.5) { if (zone.kind === 'shot') r.zoneSchussTor++; else r.zonePassTor++; }
          if (abst && abst.team !== e.team && g.t - abst.t < 6) r.gegentorNachAbstoss++;
          zone = null; abst = null;
        }
      }
    } });
    r.faults += (g && g.faults) || 0;
  }
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const G = +(process.argv[2] || 3), qs = process.argv[3] === 'alt' ? ALT : (process.argv[3] || '');
  const r = w1112(qs, G);
  const med = (a) => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : null;
  console.log(JSON.stringify({ qs: qs || 'Standard', ...r, schussNachAbstossMin: r.schussNachAbstoss.length ? Math.min(...r.schussNachAbstoss) : null, schussNachAbstossMedian: med(r.schussNachAbstoss), schussNachAbstoss: undefined }));
}
