// Platzhalter-Spieler: Laufwerte, Wendekreis, Ballführung ohne Klebeball, Hilfe gibt deutliche Eingaben
// sofort frei, Pass und Schuss. Aufruf: node tests/node/player.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { report } from './report.mjs';
import { cut, TARGETS } from './agility.mjs';
// n11: prüft das Verhalten bis 0.8.0 (Akrobatik-Nacht aus, ?akro=0) – das Neue prüft n11.test.mjs
process.env.BK_BASIS = 'akro=0';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target, ok, note }); return ok; };
const P = makeParams({});
// n7 Etappe 0: Standard ist sprintfrei (ein Lauftempo vEin für alle). Die Sprint-Werte von Nacht 1/2 prüfen die Tests mit
// ?sprintfrei=0 (altes Verhalten bleibt per Regler erreichbar).
const PS = makeParams('sprintfrei=0');
const inp = (o = {}) => ({ mx: 0, mz: 0, sprint: false, pass: false, shootHeld: false, shootRelease: false, cx: 0, cy: 0, ...o });

// 1) Antritt und Höchsttempo (ohne Ball) – ?sprintfrei=0
{
  const g = new Game(PS, 1); const pl = g.players[0];
  g.ball.place(0, 0.11, 6); // Ball aus dem Weg
  pl.place(-9, -5, 0);
  let t7 = -1, vmax = 0;
  for (let i = 0; i < 5 / DT; i++) {
    g.step([inp({ mx: 1, sprint: true })]);
    // Bande nicht erreichen: zurücksetzen, Tempo behalten
    if (pl.x > 8) pl.x -= 16;
    if (t7 < 0 && pl.speed >= 7) t7 = g.t;
    vmax = Math.max(vmax, pl.speed);
  }
  check('?sprintfrei=0: Antritt 0 → 7 m/s', t7, 2.2, 2.8, 's', 2.5);
  check('?sprintfrei=0: Höchsttempo Sprint', vmax, 7.4, 7.55, 'm/s', 7.5);
  const g2 = new Game(PS, 1); const p2 = g2.players[0]; g2.ball.place(0, 0.11, 6); p2.place(-9, -5, 0);
  let v2 = 0; for (let i = 0; i < 3 / DT; i++) { g2.step([inp({ mx: 1 })]); v2 = Math.max(v2, p2.speed); }
  check('?sprintfrei=0: Lauftempo ohne Sprint', v2, 5.0, 5.3, 'm/s', 5.2);
}
// 1b) n7 Etappe 0 (Peter 14.10.: „keine Sprintfunktion mehr“): ein Tempo für alle – der Sprint-Eingang wirkt nicht
{
  const run = (o, PP = P) => {
    const g = new Game(PP, 1); const pl = g.players[0]; g.ball.place(0, 0.11, 6); pl.place(-9, -5, 0);
    let v = 0, t6 = -1;
    for (let i = 0; i < 4 / DT; i++) { g.step([inp({ mx: 1, ...o })]); if (pl.x > 8) pl.x -= 16; v = Math.max(v, pl.speed); if (t6 < 0 && pl.speed >= 6) t6 = g.t; }
    return { v, t6, sprinting: pl.sprinting };
  };
  const a = run({}), b = run({ sprint: true });
  check('Ein Lauftempo: Höchsttempo = vEin', a.v, P.vEin - 0.05, P.vEin + 0.02, 'm/s', P.vEin, `?ein=${P.vEin}`);
  check('Sprint-Eingang (Knopf, Stick-Rand, Shift, LB/RB → inp.sprint) ändert das Tempo nicht', Math.abs(b.v - a.v), 0, 1e-9, 'm/s', 0, `mit „Sprint“ ${b.v.toFixed(3)} m/s, Spieler.sprinting = ${b.sprinting}`);
  check('Antritt bleibt spritzig: 0 → 6 m/s', a.t6, 1.0, 1.9, 's', null, `n8: Antrittskurve läuft gegen ${P.vAcc.toFixed(2)} m/s (1,15 × vEin), endet bei vEin; n7 1,38 s`);
  check('n8 ?ein=6&vAntritt=7.5 = Antritt wie n7: 0 → 6 m/s', run({}, makeParams('ein=6&vAntritt=7.5')).t6, 1.3, 1.45, 's', 1.38);
  check('?ein=5.8 wirkt', run({}, makeParams('ein=5.8')).v, 5.75, 5.82, 'm/s', 5.8);
}
// 2) Kurve tempoabhängig: Stick 15° neben der Laufrichtung (unter der Kurven-Grenze) → r = v²/aLat
function turnRadius(v, sprint, qs = '?feld=60x40') {
  const g = new Game(makeParams(qs), 1); const pl = g.players[0];
  g.ball.place(25, 0.11, 18);
  pl.place(0, 0, 0); pl.speed = v; pl.vx = v;
  const pts = [];
  for (let i = 0; i < 1.2 / DT; i++) {
    const a = Math.atan2(pl.hz, pl.hx) + 15 * Math.PI / 180;
    const m = v / (sprint ? g.P.vSprint : g.P.vRun);
    g.step([inp({ mx: Math.cos(a) * m, mz: Math.sin(a) * m, sprint })]);
    pts.push([pl.x, pl.z, pl.speed]);
  }
  const n = pts.length;
  const [x0, z0] = pts[n - 30], [x1, z1] = pts[n - 15], [x2, z2] = pts[n - 1];
  const a0 = Math.atan2(z1 - z0, x1 - x0), a1 = Math.atan2(z2 - z1, x2 - x1);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  const s = Math.hypot(x2 - x0, z2 - z0) / 2;
  return { r: s / Math.abs(da), v: pts[n - 1][2] };
}
{
  const r75 = turnRadius(7.5, true, '?feld=60x40&sprintfrei=0'), r63 = turnRadius(P.vEin, false), r4 = turnRadius(4, false), r2 = turnRadius(2, false);
  check('?sprintfrei=0: Kurve: Radius bei 7,5 m/s (Tempo bleibt)', r75.r, 3.8, 4.9, 'm', 7.5 * 7.5 / P.aLat, `Tempo danach ${r75.v.toFixed(2)} m/s; Nacht 1: 9,4 m`);
  check('Kurve: Radius beim Lauftempo vEin (Tempo bleibt)', r63.r, 0.85 * P.vEin ** 2 / P.aLat, 1.15 * P.vEin ** 2 / P.aLat, 'm', P.vEin ** 2 / P.aLat, `Tempo danach ${r63.v.toFixed(2)} m/s`);
  check('Kurve: Radius bei 4 m/s', r4.r, 1.0, 1.5, 'm', 16 / P.aLat, 'Nacht 1: 2,7 m');
  check('Kurve: Radius bei 2 m/s', r2.r, 0.2, 0.45, 'm', 4 / P.aLat, 'Nacht 1: 0,65 m');
}
// 2b) Richtungswechsel „zack“ (Nachtrag Peter 28.09.): Zieltabelle als Gate, gemessen wie seine Probe
{
  const PB = makeParams('?feld=60x40');
  for (const T of TARGETS) {
    const r = cut(PB, T.v0, T.sprint, T.ang);
    check(`${T.lbl} ${String(T.v0).replace('.', ',')} m/s, ${T.ang}°: Richtung erreicht`, r.tHead, 0, T.t, 's', T.t, `80 % Tempo in neuer Richtung nach ${r.tVel.toFixed(2)} s, Tiefpunkt ${r.minV.toFixed(1)} m/s`);
    check(`${T.lbl} ${String(T.v0).replace('.', ',')} m/s, ${T.ang}°: Überschießen`, r.drift, 0, T.drift, 'm', T.drift);
  }
  // Mit Ball etwas träger (Ballführung), aber nie „Auto“: höchstens 25 % über den Zielen, Ball kommt mit
  for (const T of TARGETS) {
    const v0 = T.v0 * P.dribbleSlow;
    let tH = 0, dr = 0, carried = 0; const N = 20;
    for (let seed = 1; seed <= N; seed++) {
      const r = cut(PB, v0, T.sprint, T.ang, { withBall: true, seed });
      tH = Math.max(tH, r.tHead); dr = Math.max(dr, r.drift);
      if (r.ballAhead > -0.3 && r.ballSide < 1.2 && r.ballClosest < 1.5) carried++;
    }
    const nm = `${T.lbl} mit Ball, ${T.ang}°`;
    check(`${nm}: Richtung erreicht (schlechtester von ${N})`, tH, 0, T.t * 1.25, 's', T.t, 'mit Ball ≤ 125 % des Ziels');
    check(`${nm}: Überschießen (schlechtester von ${N})`, dr, 0, T.drift * 1.25, 'm', T.drift);
    check(`${nm}: Ball mitgenommen (Sohle/Außenseite)`, carried, 18, N, `/${N}`, N, 'Ball danach vorn in neuer Richtung, ≤ 1,5 m am Fuß');
  }
  // Eingabe ohne Verzögerung: Reaktion (0,3 m/s quer zur alten Richtung) innerhalb von 50 ms
  {
    const g = new Game(PB, 1); const pl = g.players[0];
    g.ball.place(25, 0.11, 18); pl.place(0, 0, 0); pl.speed = 5.2; pl.vx = 5.2;
    let tR = -1;
    for (let i = 0; i < 0.3 / DT && tR < 0; i++) { g.step([inp({ mz: 1 })]); if (pl.vz > 0.3) tR = g.t; }
    check('Reaktion auf den Stick (0,3 m/s in neuer Richtung)', tR, 0, 0.05, 's', DT, 'keine Glättung am Stick');
  }
  // Antritt spritziger: 0 → 4 m/s
  {
    const g = new Game(P, 1); const pl = g.players[0];
    g.ball.place(0, 0.11, 6); pl.place(-9, -5, 0);
    let t4 = -1;
    for (let i = 0; i < 2 / DT && t4 < 0; i++) { g.step([inp({ mx: 1, sprint: true })]); if (pl.speed >= 4) t4 = g.t; }
    check('Antritt 0 → 4 m/s (erste Schritte)', t4, 0.5, 0.7, 's', 0.6, 'Nacht 1: 0,70 s');
  }
  // A/B: ?zack=0 = altes Modell aus Nacht 1 (Peters Probe: Sprint 90° nach 1,75 s)
  {
    const P0 = makeParams('?feld=60x40&zack=0&sprintfrei=0');
    const r = cut(P0, 7.5, true, 90);
    check('?zack=0 (altes Modell): Sprint 90° wie Nacht 1', r.tHead, 1.7, 1.8, 's', 1.75, `Überschießen ${r.drift.toFixed(1)} m (Nacht 1: 9,2 m)`);
  }
}
// 3) Ballführung: 6 s geradeaus laufen/sprinten – echte Kontakte, Ball nie „angeklebt“, bleibt nah
const PBIG = makeParams('?feld=60x40'); // langes Feld: eingeschwungener Zustand messen
const PBIG0 = makeParams('?feld=60x40&sprintfrei=0');
function dribble(sprint, seconds = 6, PP = PBIG) {
  const g = new Game(PP, 7); const pl = g.players[0];
  const v0 = (sprint ? PP.vSprint : PP.vRun) * PP.dribbleSlow;
  pl.place(-28, 0, 0); pl.speed = v0; pl.vx = v0; // schon in Fahrt
  g.ball.place(-28 + P.footAhead + 0.05, 0.11, 0); g.ball.v.set(v0, 0, 0); g.ball.w.set(0, 0, -v0 / 0.11);
  let touches = 0, maxD = 0, dists = [], lastTouchX = null, gaps = [];
  for (let i = 0; i < seconds / DT; i++) {
    const ev = g.step([inp({ mx: 1, sprint })]);
    for (const e of ev) if (e.type === 'touch') { touches++; if (lastTouchX != null) gaps.push(e.x - lastTouchX); lastTouchX = e.x; }
    const [fx, fz] = pl.footPoint();
    const d = Math.hypot(g.ball.p.x - fx, g.ball.p.z - fz);
    maxD = Math.max(maxD, d); dists.push(d);
    if (pl.x > 28) break;
  }
  const mean = dists.reduce((a, b) => a + b, 0) / dists.length;
  const sd = Math.sqrt(dists.reduce((a, b) => a + (b - mean) ** 2, 0) / dists.length);
  const gap = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
  return { touches, maxD, mean, sd, gap, speed: pl.speed, x: pl.x };
}
{
  const d = dribble(false);
  check('Führen (Laufen): Ballkontakte', d.touches, 5, 60, '×', null, `Abstand Fuß–Ball Mittel ${d.mean.toFixed(2)} m, SD ${d.sd.toFixed(2)} m`);
  // Nacht 2c: mit Ballmagnet (Standard 0,5) kürzere Vorlagen – der Ball verlässt den Fuß weiter sichtbar, jeder Meter
  // braucht echte Kontakte (Magnet zieht nur quer und bremst, schiebt nie nach vorn); ohne Magnet die alte Grenze
  const d0 = dribble(false, 6, makeParams('?feld=60x40&magnet=0'));
  // Nacht 2d (Peter: „viel mehr Ballmagnet“): enger geführt (Nacht 2c ≥ 0,25 m), der Ball löst sich aber weiter vom Fuß
  check('Führen (Laufen): Ball entfernt sich zwischen Kontakten (kein Klebeball)', d.maxD, 0.12, 3.0, 'm', null, `max. Abstand Fuß–Ball (Nacht 2c 0,28 m); ?magnet=0: ${d0.maxD.toFixed(2)} m`);
  check('?magnet=0: Ball entfernt sich zwischen Kontakten wie Nacht 2b', d0.maxD, 0.45, 3.0, 'm', null, `${d0.touches} Kontakte`);
  check('Magnet trägt nicht: Kontakte je 10 m mindestens wie ohne Magnet', d.touches / Math.max(1, d.x + 28) * 10, d0.touches / Math.max(1, d0.x + 28) * 10, 99, '', null, `${d.touches} Kontakte auf ${(d.x + 28).toFixed(0)} m, ohne Magnet ${d0.touches} auf ${(d0.x + 28).toFixed(0)} m`);
  check('Führen (ein Lauftempo): Tempo mit Ball', d.speed, 0.85 * P.vEin, P.vEin, 'm/s', P.vEin * P.dribbleSlow, `Vorlage ${d.gap.toFixed(2)} m je Kontakt`);
  const dl = dribble(false, 6, PBIG0), s = dribble(true, 6, PBIG0);
  check('?sprintfrei=0: Führen (Laufen): Tempo mit Ball', dl.speed, 4.0, 5.3, 'm/s', null, `Vorlage ${dl.gap.toFixed(2)} m je Kontakt`);
  check('?sprintfrei=0: Führen (Sprint): längere Vorlagen als im Laufen', s.gap / Math.max(dl.gap, 0.01), 1.3, 10, '×', null, `Sprint ${s.gap.toFixed(2)} m vs. ${dl.gap.toFixed(2)} m je Kontakt, ${s.touches} Kontakte`);
  check('?sprintfrei=0: Führen (Sprint): Tempo mit Ball', s.speed, 5.8, 7.5, 'm/s', null);
  const sf = dribble(true);
  check('Führen mit „Sprint“-Eingang: gleiche Vorlagen wie ohne (kein Sprint)', Math.abs(sf.gap - d.gap), 0, 0.02, 'm', 0, `${sf.gap.toFixed(2)} vs. ${d.gap.toFixed(2)} m`);
}
// 4) Hilfe gibt eine deutliche Eingabe sofort frei (≤ 0,3 s): beim Führen Stick um 90° drehen
{
  const g = new Game(P, 11); const pl = g.players[0];
  pl.place(-8, 0, 0); g.ball.place(-8 + P.footAhead + 0.1, 0.11, 0);
  for (let i = 0; i < 1.5 / DT; i++) g.step([inp({ mx: 1 })]);
  // Ball liegt gerade vorgelegt 1,5 m voraus (nicht erreichbar) → nur die Hilfe entscheidet
  g.ball.p.x = pl.x + 1.5 + P.footAhead; g.ball.p.z = pl.z; g.ball.v.set(pl.vx + 0.3, 0, 0);
  const w0 = pl.assistW;
  let tRel = -1;
  for (let i = 0; i < 1.0 / DT; i++) {
    g.step([inp({ mz: 1 })]);
    if (tRel < 0 && pl.assistW < 0.05 * Math.max(w0, 1e-6)) tRel = (i + 1) * DT;
  }
  check('Hilfe vor dem Richtungswechsel aktiv', w0, 0.5, 1, '', null);
  check('Hilfe frei nach deutlicher Eingabe (< 5 %)', tRel, 0, 0.3, 's', null, 'Stick 90° gedreht');
  // Loslassen: sanft zurück (nicht schlagartig)
  const g2 = new Game(P, 12); const p2 = g2.players[0];
  p2.place(-8, 0, 0); g2.ball.place(-8 + P.footAhead + 0.1, 0.11, 0);
  let tBack = -1;
  for (let i = 0; i < 2 / DT; i++) { g2.step([inp({ mx: 1 })]); if (tBack < 0 && p2.assistW > 0.6) tBack = (i + 1) * DT; }
  check('Hilfe kehrt sanft zurück (bis 60 %)', tBack, 0.3, 1.5, 's', null);
}
// 5) Pass und Schuss der Profi-Steuerung ?treffpunkt=1 (Treffpunkt-Modell aus Nacht 1, bleibt erhalten).
//    Das neue Modell (Gesten, Ziel automatisch, Qualität q) prüfen shot.test.mjs, pass.test.mjs und air.test.mjs.
{
  const PT = makeParams('?treffpunkt=1');
  const kickTest = (setup) => {
    const g = new Game(PT, 21); const pl = g.players[0];
    pl.place(-3, 0, 0); g.ball.place(-3 + P.footAhead, 0.11, 0);
    let kick = null;
    for (let i = 0; i < 2 / DT && !kick; i++) {
      const ev = g.step([setup(i * DT)]);
      kick = ev.find((e) => e.type === 'kick') || null;
    }
    return { kick, lk: pl.lastKick, ball: g.ball };
  };
  const p = kickTest(() => inp({ pass: true }));
  check('?treffpunkt=1: Pass (Tippen) Ballgeschwindigkeit', p.kick ? p.kick.speed : 0, P.passSpeed * 0.9, P.passSpeed * 1.1, 'm/s', P.passSpeed);
  const s = kickTest((t) => (t < 1.1 ? inp({ shootHeld: true }) : inp({ shootRelease: true })));
  // Nacht 2d: × wucht (1,5) auch in der Profi-Steuerung
  check('?treffpunkt=1: Schuss voll aufgeladen', s.kick ? s.kick.speed / P.wucht : 0, 29, 30.5, 'm/s ÷ wucht', 30, s.lk ? `${(s.lk.speed * 3.6).toFixed(0)} km/h, Drall ${s.lk.spinRps.toFixed(2)} U/s` : '');
  check('?treffpunkt=1: Vollspann (Treffpunkt Mitte) kaum Drall', s.lk ? s.lk.spinRps : 9, 0, 0.3, 'U/s', 0);
  const h = kickTest((t) => (t < 0.5 ? inp({ shootHeld: true }) : inp({ shootRelease: true })));
  check('?treffpunkt=1: Schuss halb aufgeladen', h.kick ? h.kick.speed / P.wucht : 0, 16, 20, 'm/s ÷ wucht', 18);
  const c = kickTest((t) => (t < 1.1 ? inp({ shootHeld: true, cx: 1 }) : inp({ shootRelease: true, cx: 1 })));
  check('?treffpunkt=1: Innenseite (Treffpunkt ganz rechts) Effet', c.lk ? c.lk.sideRps : 0, 9, 10.5, 'U/s', 10, c.lk ? `${c.lk.speed.toFixed(1)} m/s` : '');
  const ch = kickTest((t) => (t < 0.6 ? inp({ shootHeld: true, cy: -1 }) : inp({ shootRelease: true, cy: -1 })));
  check('?treffpunkt=1: Heber (Treffpunkt unten) Abflugwinkel', ch.lk ? ch.lk.elevDeg : 0, 18, 28, '°', 23);
}
// 5b) Aufladen im Lauf: Ball bleibt am Fuß, Schuss kommt beim Loslassen (20 Seeds, Laufen und Sprint)
{
  let n = 0, late = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const g = new Game(P, seed); const pl = g.players[0];
    pl.place(-6, 0, 0); g.ball.place(-5.6, 0.11, 0);
    for (let i = 0; i < 3 / DT; i++) {
      const t = i * DT, held = t < 0.8;
      const ev = g.step([inp({ mx: 1, sprint: seed % 2 === 0, shootHeld: held, shootRelease: !held && t < 0.8 + 1.5 * DT })]);
      if (ev.some((e) => e.type === 'kick' && e.kind === 'shot')) { n++; if (t > 0.9) late++; break; }
    }
  }
  check('Schuss nach Aufladen im Lauf ausgelöst', n, 20, 20, '/20', 20, `${late}× später als 0,1 s nach dem Loslassen`);
}
// 6) Determinismus des ganzen Spiels: gleiche Eingaben + Seed → gleicher Zustand
{
  const run = () => {
    const g = new Game(P, 99);
    for (let i = 0; i < 6 / DT; i++) {
      const t = i * DT;
      g.step([inp({ mx: Math.cos(t * 0.7), mz: Math.sin(t * 1.3), sprint: t > 2, shootHeld: t > 3 && t < 3.8, shootRelease: t >= 3.8 && t < 3.81, cx: 0.4 })]);
    }
    return JSON.stringify(g.snapshot());
  };
  check('Gleicher Seed + Eingaben → identischer Zustand', run() === run() ? 1 : 0, 1, 1, '', 1);
}

process.exit(report('Spieler (Laufwerte, Ballführung, Hilfe, Pass, Schuss)', rows) ? 0 : 1);
