// Passannahme in ganzen Spielen (Peter 26.12.2026: „Die pässe werden immer noch nicht gut angenommen und mitgenommen. Die meiste Zeit rennt
// meine Figur weg und ball bleibt an der Stelle“, „Auch die Gegner tun sich mit ball Mitnahme schwer. Der pass ballprallt oft am Gegner ab“).
// Ganze Spiele mit Bots (3 gegen 3, ?spieler=4 = 4 gegen 4); der Mensch spielt mit einem Daumen, der nach dem Pass weiter dorthin zeigt, wo er hinwill (Tor, mit Zittern und
// Verzögerung), nicht zum Ball. Je Pass: Wer berührt den Ball zuerst, womit, und hat der Empfänger ihn 0,7 s später noch?
// Aufruf: node tests/node/passannahme_probe.mjs ["qs" ...]   (PA_N = Spiele, Standard 8; PA_DAUMEN = tor|halten|los|ball)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
import { pathToFileURL } from 'node:url';

const KONTAKT = /^(touch|control|kick|body|air|catch|parry|block|tackle)$/;
const leer = () => ({ n: 0, erst: {}, art: {}, an: 0, hat: 0, weiter: 0, weg: 0, prall: 0, gegner: 0, kick: 0, weit: 0 });

export function passannahme(qs = '', n = 8, daumen = 'tor', seed0 = 4200, level = 2) {
  const R = { mensch: leer(), mit: leer(), geg: leer(), kicks: 0, tore: [0, 0] };
  for (let s = 1; s <= n; s++) {
    const g = new Game(makeParams('dauer=2&penalty=0&' + qs), seed0 + s, { match: true, human: 1, botLevel: level, sonder: true });
    const Z = new Rng('pa' + s), mein = g.players[1].team;
    let zeig = 0, a = 0, druck = -9, ab = 0, pass = null, plan = null, chk = [];
    while (g.rules.phase !== 'end' && g.t < 400) {
      const pl = g.players[g.human], b = g.ball, pp = g.passPlan;
      const zuMir = pp && pp.to === pl.id && g.lastTouch !== pl.id;
      if (g.t >= zeig) {
        zeig = g.t + 0.2;
        const gx = g.vor(pl.team) * g.cage.hx, tor = Math.atan2(-pl.z * 0.6, gx - pl.x), ball = Math.atan2(b.p.z + b.v.z * 0.25 - pl.z, b.p.x + b.v.x * 0.25 - pl.x);
        const ziel = g.lastTouch === pl.id || (zuMir && daumen === 'tor') ? tor : zuMir && daumen === 'halten' ? a : ball;
        a = ziel + (Z.next() * 2 - 1) * 0.3;
      }
      const habe = g.lastTouch === pl.id && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.2;
      if (!habe) ab = g.t + 0.7 + 0.8 * Z.next();
      if (habe && g.t > ab && g.t - druck > 1) druck = g.t;
      const los = zuMir && daumen === 'los', ins = [], nah = Math.hypot(g.vor(pl.team) * g.cage.hx - pl.x, pl.z) < 8;
      ins[g.human] = { ...EMPTY_INPUT, mx: los ? 0 : Math.cos(a), mz: los ? 0 : Math.sin(a), passDown: g.t - druck < 0.08 && !nah, shotDown: g.t - druck < 0.08 && nah };
      const ev = g.step(ins);
      if (g.passPlan && g.passPlan !== plan && g.passPlan.to >= 0) { plan = g.passPlan; pass = { from: plan.from, to: plan.to, t: g.t, hoch: !!plan.hoch }; }
      for (const e of ev) {
        const p = e.player != null && e.player >= 0 ? g.players[e.player] : null;
        if (e.type === 'goal' || e.type === 'restart' || e.type === 'out') { pass = null; chk = []; continue; }
        if (!p || !KONTAKT.test(e.type)) continue;
        for (const c of chk) if (!c.fertig && g.t > c.t) {
          if (p.id === c.id) { if (e.type === 'kick') { c.fertig = true; c.S.weiter++; } }
          else if (p.team !== c.team) { c.fertig = true; c.S.gegner++; const k = c.art + ' → ' + e.type; c.S.verl = c.S.verl || {}; c.S.verl[k] = (c.S.verl[k] || 0) + 1; }
        }
        if (pass && g.t > pass.t && p.id !== pass.from) {
          const to = g.players[pass.to], S = g.human === to.id ? R.mensch : to.team === mein ? R.mit : R.geg;
          S.n++; if (pass.hoch) S.hoch = (S.hoch || 0) + 1;
          const wer = p.id === to.id ? 'Empfänger' : p.team === to.team ? 'anderer Mitspieler' : 'Gegner';
          S.erst[wer] = (S.erst[wer] || 0) + 1;
          if (p.id === to.id) {
            const x = ev.find((q) => q.player === p.id && /^(kick|air|control|body)$/.test(q.type)) || e, k = x.type + (x.part ? '/' + x.part : '');
            S.art[k] = (S.art[k] || 0) + 1;
            if (x.type === 'kick' || x.type === 'air') S.kick++; else { S.an++; chk.push({ id: to.id, team: to.team, t: g.t, S, art: k, fertig: false }); }
          } else if (pass && g.human === to.id) R.verfehlt = (R.verfehlt || 0) + 1;
          pass = null;
        } else if (pass && p.id === pass.from && g.t > pass.t + 0.4) { const to = g.players[pass.to], S = g.human === to.id ? R.mensch : to.team === mein ? R.mit : R.geg; S.n++; S.erst['Passgeber selbst'] = (S.erst['Passgeber selbst'] || 0) + 1; pass = null; }
      }
      if (pass && g.t > pass.t + 3.5) { const to = g.players[pass.to], S = g.human === to.id ? R.mensch : to.team === mein ? R.mit : R.geg; S.n++; S.erst['niemand'] = (S.erst['niemand'] || 0) + 1; pass = null; }
      if (g.rules.phase !== 'play') { pass = null; chk = []; }
      for (const c of chk) if (!c.fertig && g.t >= c.t + 0.7) {
        c.fertig = true; const p = g.players[c.id], d = Math.hypot(b.p.x - p.x, b.p.z - p.z);
        if (d <= 1.4) c.S.hat++; else { c.S.weit++; if (c.art === 'body') c.S.prall++; }
      }
      chk = chk.filter((c) => !c.fertig);
    }
    R.tore[0] += g.score[mein]; R.tore[1] += g.score[1 - mein];
  }
  return R;
}
export function zeile(S) {
  const p = (x, y) => (y ? Math.round(100 * x / y) : 0) + ' %', L = (o, y) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${p(v, y)}`).join(' · ');
  return `Pässe ${S.n} (hoch ${p(S.hoch || 0, S.n)}) | zuerst: ${L(S.erst, S.n)} | womit: ${L(S.art, S.an + S.kick)} | angenommen ${S.an}: nach 0,7 s noch am Fuß ${p(S.hat, S.an)}, weitergespielt ${p(S.weiter, S.an)}, weggesprungen ${p(S.weit, S.an)}, Gegner dran ${p(S.gegner, S.an)} (${L(S.verl || {}, S.an)})`;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const n = +(process.env.PA_N || 8), L = process.argv.slice(2), D = (process.env.PA_DAUMEN || 'tor').split(',');
  for (const q of L.length ? L : ['']) for (const d of D) {
    const r = passannahme(q, n, d);
    console.log(`== ${q || 'Standard'} · Daumen ${d} · Tore ${r.tore.join(':')}`);
    for (const k of ['mensch', 'mit', 'geg']) console.log(`  ${k.padEnd(7)} ${zeile(r[k])}`);
  }
}
