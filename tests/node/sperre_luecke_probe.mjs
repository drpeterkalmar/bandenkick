// Peter 13.12.2026: „Die 2 s Schusssperre für den Gegenspieler nach Torwartabspiel funktioniert auch noch nicht.“
// Bot-Selbstspiel: jeder Torschuss wird gegen das letzte Abspiel des gegnerischen Tormanns gelegt (Abwurf/Abschlag aus der Hand
// ODER Kick mit dem Fuß). Gezählt: Schüsse ≤ fenster s danach, getrennt nach Art des Abspiels und ob die Sperre griff.
// Aufruf: node tests/node/sperre_luecke_probe.mjs [Spiele=3] ["qs"] [fenster=4]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { pathToFileURL } from 'node:url';

export function luecke(qs = '', games = 3, fenster = 4, seed0 = 1300) {
  const r = { schuesse: 0, bis2s: 0, nachAbspiel: {}, beispiele: [] };
  for (let s = 0; s < games; s++) {
    const letzt = [null, null]; // je Team: letztes Abspiel seines Tormanns {t, art}
    playGame(seed0 + s, { qs, onStep: (g, ev) => {
      const R = g.rules;
      for (const e of ev) {
        const pl = e.player >= 0 ? g.players[e.player] : null;
        if (!pl) continue;
        const istTw = R.keeper && R.keeper[pl.team] === pl.id;
        if (istTw && (e.type === 'throw' || e.type === 'punt' || e.type === 'roll' || e.type === 'abwurf' || e.type === 'abschlag')) letzt[pl.team] = { t: g.t, art: 'hand:' + e.type };
        else if (istTw && e.type === 'kick' && e.kind !== 'shot') letzt[pl.team] = { t: g.t, art: 'fuss:' + (e.kind || '?') };
        if (e.type === 'kick' && e.kind === 'shot' && !istTw) {
          r.schuesse++;
          const a = letzt[1 - pl.team];
          if (!a || g.t - a.t > fenster) continue;
          const dt = g.t - a.t;
          if (dt <= 2) r.bis2s++; // Peter 13.12.: Ziel 0 (Schuss ≤ 2 s nach dem Abspiel des gegnerischen Tormanns)
          const aktiv = (g.abstoss && g.abstoss.team !== pl.team) || (g.abstossSchuss && g.abstossSchuss.team !== pl.team && g.t < g.abstossSchuss.bis);
          const k = a.art + (dt <= 2 ? ' ≤2s' : ' 2–' + fenster + 's') + (aktiv ? ' (Sperre aktiv?!)' : ' (keine Sperre)');
          r.nachAbspiel[k] = (r.nachAbspiel[k] || 0) + 1;
          if (r.beispiele.length < 6) r.beispiele.push({ seed: seed0 + s, t: +g.t.toFixed(2), dt: +(g.t - a.t).toFixed(2), art: a.art, schuetze: pl.id, human: g.human === pl.id });
        }
      }
    } });
  }
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(luecke(process.argv[3] || '', +(process.argv[2] || 3), +(process.argv[4] || 4)), null, 1));
