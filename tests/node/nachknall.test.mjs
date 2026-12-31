// Peter 25.12.2026 abends: länger auf der Explosion bleiben (auch in der Wiederholung), niemand gleitet zurück, Publikum dicht hinter dem Tor.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { ReplayRecorder, ReplayDirector } from '../../src/sim/replay.js';
import { wuchtVon, wuchtAusRec } from '../../src/sim/torwucht.js';
import { alleWuerfe, flugLage, nachKnallDauer } from '../../src/sim/druckwelle.js';
import { zuschauerPlaetze, sichtbarkeit } from '../../src/render/zuschauer_plaetze.js';
let bad = 0, n = 0; const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(`${v ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); };
let P = makeParams('penalty=0');
let tore = 0, druckT = 0, lauf = 0, frueh = 0, spaet = 0, gleiten = 0, weg = 0, eng = 9, kurz = 9, kurzAlt = 9, sprung = 0, folge = 0;
for (let s = 1; s <= 12; s++) {
  P = makeParams(s <= 8 ? 'penalty=0' : 'penalty=0&torMehr=0'); // (0.28: 1. Halbzeit ohne Druckwelle)
  const g = new Game(P, s, { match: true, human: -1, botLevels: [2, 2] }), rec = new ReplayRecorder(g.players.length); let goal = null, w = null, L = 0, platz = null;
  while (g.rules.phase !== 'end' && g.t < 400) {
    const ev = g.step([]); rec.record(g, ev);
    for (const e of ev) {
      if (e.type === 'goal' && g.rules.phase === 'goal') { goal = { ...e, t: g.t - DT }; w = wuchtVon(goal, P); L = nachKnallDauer(w.druck, P); g.jubelSteht = true; g.jubelT = L; platz = null; tore++; }
      else if (e.type === 'restart' && goal) { const d = g.t - goal.t; if (d < L - 0.03) frueh++; if (d > Math.max(L, P.celebrateT) + 0.1) spaet++; if (g.jubelSteht || g.jubelT) folge++; goal = null; }
    }
    if (!goal) continue; const a = g.t - goal.t;
    if (a > 1.2 && !platz) platz = g.players.map((p) => [p.x, p.z]);
    if (platz && a > L - 0.1) { // 0.1 s vor dem Anstoß: Simulation steht, Wiederholung reicht bis hierher
      g.players.forEach((p, i) => { if (Math.hypot(p.x - platz[i][0], p.z - platz[i][1]) > 1) lauf++; }); // (31.12.: 1 m statt 0,5 – Ausrutschen nach dem Tor bis 0,6 m ist kein Laufen)
      const E = wuchtAusRec(rec, goal, P, g.cage), o = (nach) => new ReplayDirector(rec, goal, { regie: true, fancam: false, kameras: { merk: {}, zweit: true, P, nach, ctx: { cage: g.cage, mode: 'quer', goal: { side: goal.side }, side: 1, weit: P.replayweit, asp: 2.1 } } });
      const D = o({ druck: w.druck, bis: w.druck ? L - 0.15 : 1.5 }), A = o(null), e = D.segs.at(-1); kurz = Math.min(kurz, e.t1 - goal.t); kurzAlt = Math.min(kurzAlt, A.segs.at(-1).t1 - goal.t);
      let t = D.t, i = 0; while (!D.done && i++ < 3000) { const seg = D.seg, q = D.update(1 / 60); if (q < t - 1e-6 && !D.segs[Math.min(D.seg, D.segs.length - 1)].sprung) sprung++; t = q; if (D.seg < seg) sprung++; } if (i >= 3000) sprung++;
      if (E && E.druck) {
        druckT++; const W = alleWuerfe(E, g.cage, P.torComic, P.flugHoch), ende = W.map((x, j) => flugLage(x, 9, 0, 0, true) || E.plaetze[j]);
        W.forEach((x, j) => { if (!x) return; const p = flugLage(x, L - 0.1, 5, 5, true), q = flugLage(x, 9, -5, -5, true); if (p && (p.x !== q.x || p.z !== q.z)) gleiten++; if (Math.hypot(q.x - x.x, q.z - x.z) > 1) weg++; });
        for (let a1 = 0; a1 < ende.length; a1++) for (let b = a1 + 1; b < ende.length; b++) if (W[a1] || W[b]) { const v = Math.hypot(ende[a1].x - ende[b].x, ende[a1].z - ende[b].z); const v0 = Math.hypot(E.plaetze[a1].x - E.plaetze[b].x, E.plaetze[a1].z - E.plaetze[b].z); if (v0 > 0.9) eng = Math.min(eng, v); }
      }
      g.jubelT = Math.min(g.jubelT, L); platz = null; w.fertig = true; while (g.rules.phase === 'goal') { const ev2 = g.step([]); rec.record(g, ev2); if (ev2.some((x) => x.type === 'restart')) { const d = g.t - goal.t; if (d < L - 0.03) frueh++; if (d > Math.max(L, P.celebrateT) + 0.1) spaet++; if (g.jubelSteht || g.jubelT) folge++; } } goal = null;
    }
  }
}
ok('Tore mit und ohne Druckwelle geprüft', tore > 15 && druckT > 6, `${tore}, davon ${druckT} mit Druckwelle`);
ok('Nach dem Tor läuft in der Simulation niemand zum Startplatz', lauf === 0, `${lauf}`);
ok('Anstoß genau nach dem Draufbleiben, Schalter danach zurück', !frueh && !spaet && !folge, `${frueh}/${spaet}/${folge}`);
ok('Weggeschleuderte bleiben am Landeplatz', gleiten === 0 && weg > 5, `${weg} geflogen, ${gleiten} geglitten`);
ok('Niemand landet auf einem anderen', eng >= 0.6, `kleinster Abstand ${eng.toFixed(2)} m`);
ok('Wiederholung zeigt die Explosion länger', kurz >= 1.4 && kurzAlt < 0.6, `mindestens ${kurz.toFixed(2)} s nach dem Tor, 0.27: ${kurzAlt.toFixed(2)} s`);
ok('Wiederholung läuft sauber durch', sprung === 0, `${sprung}`);
const cage = new Game(P, 1, { match: true, human: -1 }).cage, xe = cage.hx + cage.gD, dicht = (l, sx) => l.filter((p) => p.x * sx > xe && p.x * sx < xe + 2.5 && Math.abs(p.z) < 5.7).length;
const neu = zuschauerPlaetze(P.zuschauerZahl, cage), alt = zuschauerPlaetze(P.zuschauerZahl, cage, 912, 0);
ok('Publikum dicht hinter beiden Toren', dicht(neu, 1) >= 12 && dicht(neu, -1) >= 12 && neu.length === alt.length && dicht(alt, 1) === 0, `${dicht(neu, 1)}/${dicht(neu, -1)} statt ${dicht(alt, 1)}/${dicht(alt, -1)}`);
const v = sichtbarkeit(new Float32Array(neu.length), neu, [1.2, 2.3], { an: false, nahWeg: 1 });
ok('Kamera hinter dem Tor: Reihen am Netz nicht vor der Linse', neu.every((p, i) => (v[i] === 0) === (p.x > 0 && p.zone.startsWith('torNah'))));
console.log(bad ? `\n${bad} von ${n} FEHLER` : `\nALLE GRÜN (${n}/${n})`); process.exit(bad ? 1 : 0);
