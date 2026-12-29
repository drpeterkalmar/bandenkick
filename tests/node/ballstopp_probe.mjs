// Peter 13.12.2026: „Ball Kontrolle geht noch immer sehr schlecht, wenn ich mit dem Ball stehen bleibe rollt er mir einfach von den Füßen weg.“
// Mensch führt den Ball lauf s (gehen/laufen oder Sprint) in eine Richtung, dann Stick los. Gemessen: Abstand Ball–Fuß (Fußpunkt) und
// Balltempo 0,3/0,5/1/2 s nach dem Loslassen, größter Abstand, Ballverlust (Ball > 1,5 m vom Fuß). Ohne Gegner (Feld leer).
// Aufruf: node tests/node/ballstopp_probe.mjs ["qs"]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { pathToFileURL } from 'node:url';

export function stopp(qs = '', { seed = 1, lauf = 2, sprint = false, winkel = 0, nach = 2.2, zufall = false } = {}) {
  const g = new Game(makeParams(qs), seed, { match: true, human: 0, perTeam: [1, 0], botLevels: [2, 2] });
  g.rules.phase = 'play'; g.rules.handsOffTeam = 0;
  const pl = g.players[0], b = g.ball;
  const ax = Math.cos(winkel), az = Math.sin(winkel);
  pl.place(-5 * ax, -5 * az, winkel); b.place(pl.x + 0.5 * ax, b.r, pl.z + 0.5 * az); g.lastTouch = 0;
  const r = { d: {}, v: {}, dMax: 0, verlust: false, vSpieler: 0 };
  const marken = [0.3, 0.5, 1, 2];
  let t = 0, head = winkel, next = 0;
  for (let i = 0; i < (lauf + nach) / DT; i++) {
    t += DT;
    const los = t > lauf;
    // zufall: Kinderhand-Führen (alle 0,4–1 s bis ±60° neue Richtung, an der Bande zur Mitte)
    if (zufall && t >= next) { head += (g.rng.next() * 2 - 1) * 60 * Math.PI / 180; next = t + 0.4 + g.rng.next() * 0.6; }
    if (zufall && (Math.abs(pl.x) > g.cage.hx - 3 || Math.abs(pl.z) > g.cage.hz - 3)) head = Math.atan2(-pl.z, -pl.x);
    const mx = zufall ? Math.cos(head) : ax, mz = zufall ? Math.sin(head) : az;
    g.step([{ ...EMPTY_INPUT, mx: los ? 0 : mx, mz: los ? 0 : mz, sprint: !los && sprint, passDown: false, shotDown: false }]);
    if (g.rules.phase !== 'play') g.rules.phase = 'play';
    const [fx, fz] = pl.footPoint(), d = Math.hypot(b.p.x - fx, b.p.z - fz);
    if (!los) { r.vSpieler = pl.speed; continue; }
    const ts = t - lauf;
    r.dMax = Math.max(r.dMax, d);
    if (d > 1.5 && ts > 0) r.verlust = true;
    for (const m of marken) if (r.d[m] == null && ts >= m - 1e-9) { r.d[m] = +d.toFixed(2); r.v[m] = +Math.hypot(b.v.x, b.v.z).toFixed(2); }
  }
  r.dMax = +r.dMax.toFixed(2); r.vSpieler = +r.vSpieler.toFixed(2);
  return r;
}

// Zusammenfassung über Seeds, Richtungen und Laufzeiten (geradeaus bzw. zufall: Kinderhand-Führen); Laufen = volles Tempo (sprintfrei)
export function stoppSerie(qs = '', { sprint = false, zufall = false, seeds = zufall ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [1, 2, 3, 4], laeufe = [1.2, 2, 2.6], winkel = [0, 0.6, 2.2] } = {}) {
  const all = [];
  for (const seed of seeds) for (const lauf of laeufe) for (const w of winkel) all.push(stopp(qs, { seed, lauf, sprint, winkel: w, zufall }));
  const avg = (f) => +(all.reduce((s, x) => s + f(x), 0) / all.length).toFixed(2);
  const max = (f) => +Math.max(...all.map(f)).toFixed(2);
  return { n: all.length, vSpieler: avg((x) => x.vSpieler), d05: avg((x) => x.d[0.5]), d1: avg((x) => x.d[1]), d2: avg((x) => x.d[2]), d1max: max((x) => x.d[1]), d2max: max((x) => x.d[2]),
    v03: avg((x) => x.v[0.3]), v05max: max((x) => x.v[0.5]), dMax: max((x) => x.dMax), verluste: all.filter((x) => x.verlust).length };
}

// Zweikampf: Mensch läuft 1 s mit Ball, lässt los und bleibt stehen; ein Bot (Stufe 2) greift an. Gezählt: Ballgewinne des Bots in 8 s
export function duell(qs = '', n = 40) {
  let won = 0, tSum = 0;
  for (let seed = 1; seed <= n; seed++) {
    const g = new Game(makeParams(qs), seed, { match: true, human: 0, perTeam: [1, 2], botLevels: [2, 2] });
    g.rules.phase = 'play'; g.rules.handsOffTeam = 0;
    const pl = g.players[0], o = g.players.find((p) => p.team === 1 && p.id !== g.rules.keeper[1]), b = g.ball;
    pl.place(-3, 0, 0); b.place(-2.5, b.r, 0); g.lastTouch = 0; o.place(4, (seed % 5) - 2, Math.PI);
    let t = 0;
    for (let i = 0; i < 8 / DT; i++) {
      t += DT;
      const los = t > 1;
      const ev = g.step([{ ...EMPTY_INPUT, mx: los ? 0 : 1, mz: 0, passDown: false, shotDown: false }]);
      if (g.rules.phase !== 'play') break;
      if (ev.some((e) => e.player === o.id && (e.type === 'touch' || e.type === 'kick' || (e.type === 'tackle' && e.result === 'ball')))) { won++; tSum += t; break; }
    }
  }
  return { n, won, t: won ? +(tSum / won).toFixed(2) : null };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const qs = process.argv[2] || '';
  console.log('Beispiel Lauf 2 s:', JSON.stringify(stopp(qs)));
  console.log('Lauf:', JSON.stringify(stoppSerie(qs)));
  console.log('Zufalls-Führen:', JSON.stringify(stoppSerie(qs, { zufall: true })));
  console.log('Zweikampf:', JSON.stringify(duell(qs)));
}
