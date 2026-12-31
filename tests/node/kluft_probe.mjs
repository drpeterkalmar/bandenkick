// Wie stark spürt der Mensch den Stärkeunterschied? (Peter 31.12.2026: „Derzeit habe ich kein Problem gegen doppelt so starke Gegner“)
// Mensch-Ersatz wie aufhol_probe.mjs, Bedingungen wie im Karrierespiel. Aufruf: node kluft_probe.mjs <eigenerWert> <gegnerWert> <von> <bis> [qs] [Ordner des Spiels]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { pathToFileURL } from 'node:url';
const [we = '40', wg = '80', von = '0', bis = '8', qs = '', ordner = ''] = process.argv.slice(2), I = (p) => import(ordner ? pathToFileURL(ordner + '/src/' + p).href : '../../src/' + p);
const { makeParams } = await I('sim/params.js'), { Game } = await I('sim/step.js'), { EMPTY_INPUT } = await I('sim/player.js'), { Rng } = await I('sim/rng.js'), { stufeAus } = await I('sim/werte.js');
const { Spielzahlen } = await I('sim/spielzahlen.js'), zs = [0, 0], za = [0, 0], nahT = [0, 0], ballT = [0, 0];
const w = { tempo: +we, schuss: +we, pass: +we, zwei: +we, tor: +we }, e = stufeAus(+we), g0 = stufeAus(+wg); let sieg = 0, tore = [0, 0], tempo = [0, 0], nT = 0, ms = performance.now();
for (let s = +von; s < +bis; s++) {
  const g = new Game(makeParams('penalty=0&' + qs), 'kl' + s, { match: true, human: 1, botLevel: g0, botLevels: [e, g0], torLevels: [e, g0], werte: [w, w, w, w], stile: ['ausgewogen', 'ausgewogen'], sonder: true }), Z = new Rng('ah' + s);
  const Zz = new Spielzahlen(g); let tv = g.t;
  let zeig = 0, a = 0, druck = -9, ab = 0;
  while (g.rules.phase !== 'end' && !g.rules.golden && g.t < 500) {
    const pl = g.players[g.human], b = g.ball, gx = g.vor(pl.team) * g.cage.hx, habe = g.lastTouch === pl.id && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.2;
    if (g.t >= zeig) { zeig = g.t + 0.2; const tor = Math.atan2(-pl.z * 0.6, gx - pl.x), ball = Math.atan2(b.p.z + b.v.z * 0.25 - pl.z, b.p.x + b.v.x * 0.25 - pl.x); a = (g.lastTouch === pl.id ? tor : ball) + (Z.next() * 2 - 1) * 0.3; }
    if (!habe) ab = g.t + 0.5 + 0.6 * Z.next(); if (habe && g.t > ab && g.t - druck > 1) druck = g.t;
    const nah = Math.hypot(gx - pl.x, pl.z) < 9, ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: Math.cos(a), mz: Math.sin(a), passDown: g.t - druck < 0.08 && !nah, shotDown: g.t - druck < 0.08 && nah }; g.step(ins); Zz.schritt(g.events); const dt = g.t - tv; tv = g.t;
    if (g.rules.phase === 'play' && Zz.am >= 0) { const q = g.players[Zz.am], T = q.team; if (Math.hypot(b.p.x - q.x, b.p.z - q.z) < 1.2) { ballT[T] += dt; if (Math.hypot(g.vor(T) * g.cage.hx - b.p.x, b.p.z) < 11) nahT[T] += dt; } }
    if (g.rules.phase === 'play') { nT++; for (const t of [0, 1]) tempo[t] = Math.max(tempo[t], ...g.players.filter((p) => p.team === t).map((p) => p.speed)); }
  }
  Zz.sp.forEach((x, i) => { zs[g.players[i].team] += x.schuss; za[g.players[i].team] += x.aufs; });
  tore[0] += g.score[0]; tore[1] += g.score[1]; sieg += g.score[0] > g.score[1] ? 1 : g.score[0] === g.score[1] ? 0.5 : 0;
}
const n = bis - von; console.log(JSON.stringify({ eigen: +we, gegner: +wg, n, sieg: Math.round(100 * sieg / n), tore: tore.map((x) => +(x / n).toFixed(1)), schuesse: zs.map((x) => +(x / n).toFixed(1)), aufsTor: za.map((x) => +(x / n).toFixed(1)), ballSek: ballT.map((x) => +(x / n).toFixed(1)), nahSek: nahT.map((x) => +(x / n).toFixed(1)), tempo: tempo.map((x) => +x.toFixed(1)), msJeSpiel: Math.round((performance.now() - ms) / n) }));
