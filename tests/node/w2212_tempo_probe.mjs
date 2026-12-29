// W2212 (Peter 22.12.2026): Tempo-Probe – wie schnell laufen Mensch, Mitspieler und Gegner wirklich, vor und im Goldenen Ball?
// Mensch-Ersatz wie w2012 (`einfach`), Höchsttempo = 99-%-Wert der Feldspieler im laufenden Spiel; dazu Tore je Mannschaft.
// Aufruf: node tests/node/w2212_tempo_probe.mjs [query] [Seeds=6]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { einfach, goldStart } from './w2012_goldboost_probe.mjs';

const q99 = (a) => { a.sort((x, y) => x - y); return a.length ? +a[Math.floor(a.length * 0.99)].toFixed(2) : 0; };

// spielt bis zur Spielzeit `bis`; fest = Spielstand festhalten (z. B. [0, 2])
export function tempo(g, bis, fest = null) {
  const v = { mensch: [], mit: [], gegner: [] }, tore = [0, 0];
  let n = 0;
  while (g.rules.clock < bis && g.rules.phase !== 'end' && n++ < 120 * 400) {
    if (fest) { g.score[0] = fest[0]; g.score[1] = fest[1]; }
    const inp = [];
    if (g.human >= 0 && g.rules.phase === 'play') inp[g.human] = einfach(g);
    g.step(inp);
    for (const e of g.events) if (e.type === 'goal') tore[e.team]++;
    if (g.rules.phase !== 'play') continue;
    for (const p of g.players) {
      if (g.rules.keeper.includes(p.id) || p.slide || p.air || p.fall) continue;
      (p.id === g.human ? v.mensch : p.team === 0 ? v.mit : v.gegner).push(p.speed);
    }
  }
  return { mensch: q99(v.mensch), mit: q99(v.mit), gegner: q99(v.gegner), tore };
}

if (process.argv[1] && process.argv[1].endsWith('w2212_tempo_probe.mjs')) {
  const qs = process.argv[2] || '', N = +(process.argv[3] || 6), s = [0, 0];
  for (let i = 1; i <= N; i++) {
    const g = new Game(makeParams(qs), i, { match: true, human: 1, sonder: true });
    const r = tempo(g, 2 * g.rules.halfLen - 31);
    s[0] += r.tore[0]; s[1] += r.tore[1];
    if (i === 1) console.log('ab Anpfiff', JSON.stringify(r));
  }
  console.log(`Tore bis zum Goldenen Ball (${N} Spiele, Mensch-Ersatz) Orange:Blau`, s.join(':'));
  for (const st of [[0, 2], [2, 0], [1, 1]]) {
    const g = goldStart(qs, 3, st, 'mensch');
    tempo(g, 2 * g.rules.halfLen - 28, st);
    console.log('Goldener Ball bei', st.join(':'), JSON.stringify(tempo(g, 2 * g.rules.halfLen - 0.1, st)));
  }
}
