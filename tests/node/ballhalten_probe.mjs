// Ballhalten des Menschen (Peter 23.12.: „eine gute Mitnahme bzw Ballführung fehlt, momentan ist fast nur tiki taka möglich“).
// Echtes Spiel mit Bots; der gesteuerte Spieler drückt NIE den Kick-Knopf, sondern läuft mit dem Ball nach vorn und weicht dem
// nächsten Gegner aus (Daumen: 0,2 s Verzögerung, zittrig). Gemessen je Ballbesitz: Haltezeit, Raumgewinn, wodurch er endet.
// Aufruf: node tests/node/ballhalten_probe.mjs ["qs" ...]   (HALT_N = Spiele, Standard 16)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
import { pathToFileURL } from 'node:url';

export function ballhalten(qs = '', n = 16, level = 2, seed0 = 900) {
  const r = { n: 0, T: [], weg: [], ende: {}, annahmeWeg: 0, tore: [0, 0], spiele: n };
  for (let s = 1; s <= n; s++) {
    const g = new Game(makeParams('dauer=2&penalty=0&' + qs), seed0 + s, { match: true, human: 1, botLevel: level, sonder: true });
    const R = new Rng('halt' + s);
    let bes = null, zeig = 0, a = 0, jit = 0, letzte = -1;
    const zu = (grund) => {
      if (!bes) return;
      const T = g.t - bes.t0;
      r.n++; r.T.push(T); r.weg.push(bes.vor); r.ende[grund] = (r.ende[grund] || 0) + 1;
      if (T < 1) r.annahmeWeg++;
      bes = null;
    };
    const meinTeam = g.players[1].team;
    while (g.rules.phase !== 'end' && g.t < 400) {
      const pl = g.players[g.human], b = g.ball;
      if (g.t >= zeig) { // Daumen neu ausrichten
        zeig = g.t + 0.2; jit = (R.next() * 2 - 1) * 0.25;
        const v = g.vor ? g.vor(pl.team) : 1, gx = v * g.cage.hx;
        if (g.lastTouch === pl.id) {
          let dx = gx - pl.x, dz = -pl.z * 0.6; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          for (const o of g.players) if (o.team !== pl.team) { // ausweichen
            const ox = o.x - pl.x, oz = o.z - pl.z, d = Math.hypot(ox, oz) || 1;
            if (d < 3.5 && (ox * dx + oz * dz) / d > -0.2) { const k = 1.3 * (3.5 - d) / 3.5, side = Math.sign(-(ox * dz - oz * dx)) || 1; dx += -k * ox / d * 0.5 - k * side * dz; dz += -k * oz / d * 0.5 + k * side * dx; }
          }
          a = Math.atan2(dz, dx);
        } else a = Math.atan2(b.p.z + b.v.z * 0.25 - pl.z, b.p.x + b.v.x * 0.25 - pl.x);
      }
      const vorher = g.lastTouch, x0 = pl.x;
      const ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: Math.cos(a + jit), mz: Math.sin(a + jit), passDown: false, shotDown: false }; // (Eingabe gehört zum gesteuerten Spieler)
      const ev = g.step(ins);
      if (bes) {
        const p = g.players[bes.id];
        bes.vor += (p.x - bes.x) * (g.vor ? g.vor(p.team) : 1); bes.x = p.x;
      }
      for (const e of ev) {
        const p = e.player != null && e.player >= 0 ? g.players[e.player] : null;
        if (e.type === 'goal' || e.type === 'restart' || e.type === 'out') { zu(e.type); continue; }
        if (!p) continue;
        if (bes && p.id !== bes.id) {
          if (p.team === g.players[bes.id].team) { if (/touch|control|kick/.test(e.type)) zu('Mitspieler'); }
          else if (e.type === 'tackle' && e.phase === 'hit') { if (e.result !== 'schirm') zu('Grätsche ' + e.result); } // (schirm = abgewehrt, er behält den Ball)
          else if (e.type === 'catch' || e.type === 'parry') zu('Tormann');
          else if (/touch|control|kick/.test(e.type)) {
            const c = g.players[bes.id], d = Math.hypot(e.x - c.x, e.z - c.z);
            zu(d > 1.6 || !Number.isFinite(d) ? 'Ball weggesprungen' : 'Gegnerfuß nah');
          }
        } else if (bes && e.type === 'kick') zu('eigener Kick (' + (e.tech || e.kind) + ')');
        else if (!bes && g.rules.phase === 'play' && p.id === g.human && (e.type === 'touch' || e.type === 'control')) bes = { id: p.id, t0: g.t, x: p.x, vor: 0 };
      }
      if (bes && g.rules.phase !== 'play') zu('Unterbrechung');
    }
    r.tore[0] += g.score[meinTeam]; r.tore[1] += g.score[1 - meinTeam];
  }
  const med = (z) => { const q = [...z].sort((x, y) => x - y); return q[q.length >> 1] || 0; }, mit = (z) => z.reduce((x, y) => x + y, 0) / (z.length || 1);
  return { n: r.n, median: med(r.T), mittel: mit(r.T), ab3: 100 * r.T.filter((t) => t >= 3).length / (r.n || 1), unter1: 100 * r.annahmeWeg / (r.n || 1), weg: mit(r.weg), ende: r.ende, tore: r.tore.map((t) => t / n) };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const n = +(process.env.HALT_N || 16), L = process.argv.slice(2);
  for (const q of L.length ? L : ['']) {
    const s = ballhalten(q, n);
    console.log(`${(q || 'Standard').padEnd(34)} n ${s.n}  Median ${s.median.toFixed(2)} s  Mittel ${s.mittel.toFixed(2)} s  ≥3 s ${s.ab3.toFixed(0)} %  <1 s ${s.unter1.toFixed(0)} %  Raum ${s.weg.toFixed(1)} m  Tore ${s.tore.map((t) => t.toFixed(1)).join(':')}`);
    console.log('   ' + Object.entries(s.ende).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(100 * v / s.n).toFixed(0)} %`).join(' · '));
  }
}
