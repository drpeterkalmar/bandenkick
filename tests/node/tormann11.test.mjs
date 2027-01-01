// Tormann im 1 gegen 1 (Peter 01.01.2027: „Tw wirft sich 1:1 zu früh hin und stürmt oft aus seinem Torraum und bleibt dann meist nutzlos vor dem
// Stürmer stehen“). Der alte Stand (?tw11=0) muss durchfallen. Messwerte im Detail: tormann11_probe.mjs, tormannwo_probe.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
import { alleingang } from './tormann11_probe.mjs';
let bad = 0, n = 0; const ok = (t, b, info = '') => { n++; if (!b) bad++; console.log(`${b ? '✅' : '❌'} ${t}${info ? ' – ' + info : ''}`); };

// 1) Alleingang: kein Hechtsprung, solange der Stürmer den Ball führt; Schüsse hält er trotzdem
const N = 24, lauf = (qs, d, mensch) => alleingang(N, qs, 2, d, mensch);
for (const mensch of [false, true]) {
  const wer = mensch ? 'eigener Tormann' : 'Bot-Tormann', neu = lauf('', 0, mensch), alt = lauf('tw11=0', 0, mensch);
  ok(`${wer}: Stürmer läuft durch → kein zu früher Hechtsprung`, neu.hechtFrueh <= 1, `${neu.hechtFrueh} statt ${alt.hechtFrueh} in ${N} Läufen`);
  ok(`${wer}: er holt sich den Ball, statt überlaufen zu werden`, neu.tore <= 0.3 * N && neu.tore < alt.tore, `${neu.tore} statt ${alt.tore} Tore`);
  ok(`${wer}: Gegenprobe, der alte Stand fällt durch`, alt.hechtFrueh > 5);
  for (const d of [4.5, 6]) { const s = lauf('', d, mensch); ok(`${wer}: Schuss aus ${d} m hält er meistens`, s.tore <= 0.45 * N && !s.hechtFrueh, `${s.tore} Tore, ${s.hecht} Hechtsprünge, ${s.hechtFrueh} zu früh`); }
}

// 1b) Peter 01.01.2027: Hechtsprung seitlich zum Punkt, an dem der Ball aufs Tor geht, nicht dem Schuss entgegen
function richtung(qs, spiele) {
  let n = 0, vor = 0, falsch = 0, weg = 0;
  for (let i = 0; i < spiele; i++) {
    const g = new Game(makeParams('penalty=0&perTeam=4&' + qs), 'hr' + i, { match: true, human: -1, botLevel: 2, sonder: true }), R = g.rules; let lauf = [];
    while (R.phase !== 'end' && g.t < 300) {
      const b = g.ball, p = { x: b.p.x, z: b.p.z, vx: b.v.x, vz: b.v.z };
      for (const e of g.step([])) if (e.type === 'dive') {
        const k = g.players[e.player], tc = (k.x - p.x) / (p.vx || 1e-6), dz = p.z + p.vz * tc - k.z; n++;
        vor = Math.max(vor, Math.abs(k.hand.dx)); if (Math.abs(dz) > 0.5 && dz * k.hand.dz < 0) falsch++; lauf.push({ k, x: k.x });
      }
      lauf = lauf.filter((l) => l.k.hand.mode === 'dive' || (weg = Math.max(weg, Math.abs(l.k.x - l.x)), false));
    }
  }
  return { n, vor, falsch, weg };
}
const rn = richtung('', 4), ra = richtung('hechtVor=0.25', 4);
ok('Hechtsprung genau seitlich, nicht dem Schuss entgegen', rn.n > 15 && rn.vor < 0.05, `${rn.n} Sprünge, Anteil nach vorn ${rn.vor.toFixed(2)} statt ${ra.vor.toFixed(2)}, größter Weg nach vorn ${rn.weg.toFixed(2)} statt ${ra.weg.toFixed(2)} m`);
ok('Er springt zur Seite, auf die der Ball geht', rn.falsch <= 0.05 * rn.n, `${rn.falsch} von ${rn.n} falsch`);
ok('Gegenprobe: alter Sprung ging nach vorn', ra.vor > 0.2);

// 2) Ganze Spiele mit Mensch-Ersatz: wie lange ist der eigene Tormann bei Gefahr außerhalb des Torraums, und lenkt ihn der Daumen hinaus?
function draussen(qs, spiele) {
  let s = 0, daumen = 0;
  for (let i = 0; i < spiele; i++) {
    const g = new Game(makeParams('penalty=0&perTeam=4&' + qs), 'tw11' + i, { match: true, human: 1, botLevel: 2, sonder: true }), Z = new Rng('tw' + i), R = g.rules;
    let zeig = 0, a = 0;
    while (R.phase !== 'end' && !R.golden && g.t < 300) {
      const pl = g.players[g.human], b = g.ball, gx = g.vor(pl.team) * g.cage.hx;
      if (g.t >= zeig) { zeig = g.t + 0.2; a = (g.lastTouch === pl.id ? Math.atan2(-pl.z * 0.6, gx - pl.x) : Math.atan2(b.p.z - pl.z, b.p.x - pl.x)) + (Z.next() * 2 - 1) * 0.3; }
      const ins = []; ins[g.human] = { ...EMPTY_INPUT, mx: Math.cos(a), mz: Math.sin(a) }; g.step(ins);
      if (R.phase !== 'play' || b.held >= 0 || g.bots.ownerTeam === 0) continue;
      const k = g.players[R.keeper[0]]; if (!k || Math.hypot(b.p.x - R.goalX(0), b.p.z) > 12 || R.inBox(0, k.x, k.z, 0.3)) continue;
      s += 1 / 120; if (g.human === k.id) daumen += 1 / 120;
    }
  }
  return { s: s / spiele, daumen: daumen / spiele };
}
const dn = draussen('', 4), da = draussen('tw11=0', 4);
ok('Eigener Tormann ist bei Gefahr viel seltener draußen', dn.s < 0.5 * da.s, `${dn.s.toFixed(1)} s statt ${da.s.toFixed(1)} s je Spiel`);
ok('Der Daumen lenkt ihn kaum noch hinaus', dn.daumen < 0.35 * da.daumen, `${dn.daumen.toFixed(1)} s statt ${da.daumen.toFixed(1)} s je Spiel`);
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
