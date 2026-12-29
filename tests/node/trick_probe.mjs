// Peter 11.12.2026: „Dribbeltricks werden trotz Ankündigung nicht immer durchgeführt“ – je angekündigtem Trick (Ereignis 'skill'):
// lief er bis zum Ende, wurde er abgebrochen (Grund) oder war er misslungen (ok=false, Name trotzdem angezeigt)?
// Aufruf: node tests/node/trick_probe.mjs [Spiele=2] ["qs"]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { pathToFileURL } from 'node:url';

export function tricks(qs = '', games = 2, seed0 = 950) {
  const r = { angekuendigt: 0, frei: 0, ausweich: 0, misslungen: 0, fertig: 0, abbruch: {}, anteilBeiAbbruch: [] };
  for (let s = 0; s < games; s++) {
    const lauf = new Map(); // player → {id, t0, dur, frei}
    playGame(seed0 + s, { qs, onStep: (g, ev) => {
      for (const [pid, L] of lauf) {
        const pl = g.players[pid];
        if (pl.skill2 && pl.skill2 === L.ref) { L.last = pl.skill2.t; L.grund = grund(g, pl); continue; }
        const u = (L.last ?? 0) / L.dur;
        if (u >= 0.97) r.fertig++; else { const k = L.grund || 'sofort'; r.abbruch[k] = (r.abbruch[k] || 0) + 1; r.anteilBeiAbbruch.push(+u.toFixed(2)); }
        lauf.delete(pid);
      }
      for (const e of ev) if (e.type === 'skill') {
        r.angekuendigt++; if (e.frei) r.frei++; else r.ausweich++;
        if (!e.ok) { r.misslungen++; continue; }
        const pl = g.players[e.player]; if (!pl.skill2) { r.abbruch.sofort = (r.abbruch.sofort || 0) + 1; continue; }
        lauf.set(e.player, { ref: pl.skill2, dur: pl.skill2.dur, last: 0, grund: null });
      }
    } });
  }
  return r;
}
// letzter beobachteter Zustand vor dem Ende: was würde den Trick im nächsten Takt beenden?
function grund(g, pl) {
  const b = g.ball, P = g.P;
  if (pl.pending) return 'kick';
  if (g.lastTouch !== pl.id) return 'ballweg';
  if (b.held >= 0) return 'gefangen';
  if (b.p.y > 0.4) return 'ballhoch';
  if (Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 1.3) return 'ballweit';
  for (const o of g.players) if (o.team !== pl.team && o.hand.mode === 'none' && Math.hypot(o.x - pl.x, o.z - pl.z) < P.dribbelAbbruch + 0.6) return 'gegnernah';
  return 'sonst';
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = tricks(process.argv[3] || '', +(process.argv[2] || 2));
  const a = r.anteilBeiAbbruch.sort((x, y) => x - y);
  console.log(JSON.stringify({ ...r, anteilBeiAbbruch: undefined, abbruchMedianAnteil: a.length ? a[a.length >> 1] : null }));
}
