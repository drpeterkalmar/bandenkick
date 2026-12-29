// W1712 (Peter 17.12.: „Die Bandenkick Spezialkicks aufs Tor sehen sich teilweise recht ähnlich“): Häufigkeit je Luft-/Akrobatik-Technik
// bei Torschüssen im Bot-Selbstspiel, dazu wie oft derselbe Spieler dieselbe Spezialtechnik zweimal hintereinander nimmt.
// Aufruf: node tests/node/w1712_haeufig_probe.mjs [Spiele=20] ["qs"] [seed0=1700]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { AKRO2 } from '../../src/sim/technique.js';
import { pathToFileURL } from 'node:url';

export function haeufigkeit(qs = '', games = 20, seed0 = 1700) {
  const r = { games, schuss: {}, pass: {}, tore: {}, wdh: 0, folgen: 0, n: 0, spezial: 0 };
  for (let s = 0; s < games; s++) {
    const letzte = {}; let offen = null;
    playGame(seed0 + s, { qs, onStep: (g, ev) => {
      for (const e of ev) {
        if (e.type === 'air' && !e.pass) {
          const pl = g.players[e.player], lk = pl.lastKick;
          if (!lk || lk.kind !== 'shot' || Math.abs(lk.t - g.t) > 0.05) continue;
          r.schuss[e.tech] = (r.schuss[e.tech] || 0) + 1; r.n++;
          offen = { tech: e.tech, team: pl.team, t: g.t };
          if (AKRO2[e.tech] || ['fallrueck', 'seitfall', 'salto', 'flugkopf'].includes(e.tech)) {
            r.spezial++;
            if (letzte[e.player]) { r.folgen++; if (letzte[e.player] === e.tech) r.wdh++; }
            letzte[e.player] = e.tech;
          }
        } else if (e.type === 'air' && e.pass) r.pass[e.tech] = (r.pass[e.tech] || 0) + 1;
        if (e.type === 'goal' && offen && offen.team === e.team && g.t - offen.t < 2.5) { r.tore[offen.tech] = (r.tore[offen.tech] || 0) + 1; offen = null; }
      }
    } });
  }
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const G = +(process.argv[2] || 20), qs = process.argv[3] || '', s0 = +(process.argv[4] || 1700);
  const r = haeufigkeit(qs, G, s0);
  console.log(JSON.stringify(r));
  console.log(`${qs || 'Standard'} | Luft-Torschüsse ${r.n} (${(r.n / G).toFixed(1)}/Spiel), Spezial ${r.spezial}, gleiche Technik wie beim letzten Spezialschuss desselben Spielers ${r.wdh}/${r.folgen}`);
  console.log('   ' + Object.entries(r.schuss).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}${r.tore[k] ? ` (${r.tore[k]} Tore)` : ''}`).join(', '));
}
