// W2112 (Peter 21.12.: „Bandenkick brauch dringend Rabona flanken und Torschüsse 😄“): Bot-Selbstspiel – wie oft kommen Rabona-Flanken und
// -Torschüsse vor (Anteil an den passenden Lagen, je Spiel), Tore je Spiel, Hänger. Spielt je Seed ein ganzes Spiel wie w1712_haeufig_probe.mjs.
//         node tests/node/w2112_probe.mjs mensch [Spiele=4] ["qs"] [seed0=970]   (Kick-Knopf-Drücke in Bot-Spielen)
// Aufruf: node tests/node/w2112_probe.mjs [Spiele=6] ["qs"] [seed0=2100]   → letzte Zeile JSON
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { einKnopfArt } from '../../src/sim/akro.js';
import { pathToFileURL } from 'node:url';

export function rabonaZaehlen(qs = '', games = 6, seed0 = 2100) {
  const r = { qs, games, flanke: [0, 0], schuss: [0, 0], abbruch: 0, tore: 0, schuesse: 0, bodenschuesse: 0, hoch: 0, rabonaTor: 0, vorlage: 0, wdh: 0, an: [0, 0], effetTor: [0, 0], stuck: 0, faults: 0, frames: [] };
  for (let s = 0; s < games; s++) {
    let G = null, offen = null, fl = null; const letzt = {};
    const st = playGame(seed0 + s, { qs, onStep: (g, ev) => {
      G = g;
      for (const e of ev) {
        if (e.type === 'kick') {
          const p = g.players[e.player], k = p.lastKick;
          if (fl && e.player !== fl.from) { r.an[1]++; if (p.team === fl.team) r.an[0]++; fl = null; }
          if (e.kind === 'shot') { r.schuesse++; if (['vollspann', 'innenrist', 'aussenrist', 'rabona'].includes(e.tech)) r.bodenschuesse++; }
          if (e.kind === 'pass' && k.hoch) r.hoch++;
          if (e.tech === 'rabona') { if (letzt[e.player] === 'rabona') r.wdh++; if (e.kind === 'pass') { fl = { from: e.player, team: p.team };
            const gx = g.vor(p.team) * g.cage.hx, re = -e.dz * (gx - e.x) + e.dx * -e.z; r.effetTor[1]++; if (k.sideRps * (re > 0 ? -1 : 1) > 0) r.effetTor[0]++; } }
          letzt[e.player] = e.tech;
          offen = { tech: e.tech, kind: e.kind, team: p.team, t: g.t };
          if (e.tech === 'rabona') offen.r = 1;
        }
        if (e.type === 'goal' && !e.own) { r.tore++; if (offen && offen.team === e.team && offen.tech === 'rabona' && offen.kind === 'shot' && g.t - offen.t < 2.5) r.rabonaTor++; }
        else if (e.type === 'goal') r.tore++;
      }
    } });
    const z = G.rabonaZahl; if (z) { for (const a of ['flanke', 'schuss']) for (const i of [0, 1]) r[a][i] += z[a][i]; r.abbruch += z.abbruch; }
    r.stuck += st.stuck.length; r.faults += st.faults; r.frames.push(st.score.join(':'));
  }
  return r;
}
// „Mensch“: hat ein Feldspieler in der gegnerischen Hälfte seitlich (|z| ≥ 2,5 m) den Ball am Fuß, drückt er alle paar Sekunden den Kick-Knopf
// (wie spitz_probe.mjs). Gezählt: was gespielt wird, Rabonas, ohne Kick
let vor = null;
export function rabonaMensch(qs = '', games = 4, seed0 = 970) {
  const r = { qs, games, druecke: 0, keinKick: 0, flanke: [0, 0], schuss: [0, 0], abbruch: 0, kickFlanke: 0, kickSchuss: 0, dauer: 0, dauerR: 0, wdh: 0 };
  for (let s = 0; s < games; s++) {
    let next = 0, lauf = null, G = null; const letzt = {};
    playGame(seed0 + s, { qs, onStep: (g, ev) => {
      G = g;
      if (lauf) {
        const k = ev.find((e) => e.type === 'kick' && e.player === lauf.id);
        if (k || g.t - lauf.t > 1.2 || g.rules.phase !== 'play') {
          if (!k) r.keinKick++;
          else {
            if (k.kind === 'shot') r.kickSchuss++; else if (k.hoch) r.kickFlanke++;
            if (k.tech === 'rabona') { r.dauerR = Math.max(r.dauerR, g.t - lauf.t); if (letzt[lauf.id] === 'rabona') r.wdh++; }
            letzt[lauf.id] = k.tech;
          }
          g.players[lauf.id].pending = null; g.human = lauf.h; lauf = null; next = g.t + 1;
          const z = g.rabonaZahl; if (z) { for (const a of ['flanke', 'schuss']) for (const i of [0, 1]) r[a][i] += z[a][i] - vor[a][i]; r.abbruch += z.abbruch - vor.abbruch; }
        }
        return;
      }
      if (g.t < next || g.rules.phase !== 'play' || g.ball.held >= 0) return;
      const id = g.lastTouch; if (id < 0) return;
      const pl = g.players[id], b = g.ball;
      if (pl.id === g.rules.keeper[pl.team] || pl.pending || pl.rabona || Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 1 || b.p.y > 0.4) return;
      if (g.vor(pl.team) * b.p.x < 0 || Math.abs(b.p.z) < 2.5) return;
      const z = g.rabonaZahl || (g.rabonaZahl = { flanke: [0, 0], schuss: [0, 0], abbruch: 0 });
      vor = { flanke: [...z.flanke], schuss: [...z.schuss], abbruch: z.abbruch };
      const h = g.human; g.human = pl.id; r.druecke++;
      pl.pending = { kind: einKnopfArt(g, pl, null), mode: 'auto', power: null, stick: null, dir: [Math.cos(pl.face), Math.sin(pl.face)], cx: 0, cy: 0, age: 0, t: g.t, locked: false, tap: true, btn: 'shot', immer: true };
      lauf = { id: pl.id, h, t: g.t };
    } });
  }
  return r;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'mensch') { console.log(JSON.stringify(rabonaMensch(process.argv[4] || '', +(process.argv[3] || 4), +(process.argv[5] || 970)))); process.exit(0); }
  const G = +(process.argv[2] || 6), qs = process.argv[3] || '', r = rabonaZaehlen(qs, G, +(process.argv[4] || 2100));
  const p = (a) => `${a[1]}/${a[0]} = ${(100 * a[1] / Math.max(1, a[0])).toFixed(0)} %`;
  console.log(`${qs || 'Standard'} | ${G} Spiele: Flanken ${p(r.flanke)}, Torschüsse ${p(r.schuss)}, Tore ${r.tore} (${(r.tore / G).toFixed(1)}/Spiel), Hänger ${r.stuck}`);
  console.log(JSON.stringify(r));
}
