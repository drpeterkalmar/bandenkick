// W2112 (Peter 21.12.2026: „Bandenkick brauch dringend Rabona flanken und Torschüsse 😄“): Rabona – das Schussbein schwingt hinter dem
// Standbein durch, die Beine kreuzen sich. Ohne DOM, geprüft in tests/node/w2112.test.mjs.
//  - Nur am Boden mit dem eigenen Ball am Fuß, mit Platz (kein Gegner ≤ rabonaFrei m), nie im Penalty, in Challenges oder im Training.
//  - Flanke (hoher Pass von der Seite vor das Tor), wenn sie mit dem „falschen“ Fuß käme (Rechtsfuß auf der linken Seite und umgekehrt) oder
//    der Ball auf der abgewandten Seite liegt; Torschuss aus halbspitzem Winkel bzw. von der Strafraumkante mit dem Ball auf der falschen Seite.
//  - Gewürfelt wird erst beim Kick (Anteil rabonaAnteil bzw. rabonaSchuss der passenden Lagen), derselbe Spieler nie zweimal hintereinander.
//  - Ablauf: rabonaAushol s ausholen (Körper dreht sich halb ein, der Ball kommt neben das Standbein), dann der Kick mit der neu
//    gerechneten Lage. Wird der Ball vorher weggespitzelt oder der Spieler gestört, fällt die Rabona aus.
// ?rabona=0 = Stand 0.20.1 (kein Zufallszug, bitgleich).
import { spiegelEffet } from './hochpass.js';
import { attackGoalX } from './shot.js';
import { torWinkel } from './akro.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const DEG = Math.PI / 180;
// Lage des Balls beim Treffpunkt im Körper-Rahmen (m): vor dem Körper und auf der Standbeinseite; Körper so weit neben der Kickrichtung
// (rad, zur Schussbeinseite eingedreht: der Ball geht nach vorn über die Standbeinseite weg)
export const RABONA = { vor: 0.03, seit: 0.29, dreh: 0.45, basis: 0.23 };

// gemeinsame Bedingungen: Match, eigener Ball flach am Fuß, Platz zum Durchschwingen, nicht an der Bande eingeklemmt
export function rabonaMoeglich(game, pl) {
  const P = game.P, b = game.ball, R = game.rules;
  if (!P.rabona || !game.match || game.challenge || !R || R.phase !== 'play' || pl.rabona) return false;
  if (game.lastTouch !== pl.id || b.held >= 0 || b.p.y > 0.5 || Math.abs(b.v.y) > 3) return false;
  if (pl.air || pl.fall || pl.slide || pl.stumbleT > 0 || pl.hand.mode !== 'none' || R.keeper[pl.team] === pl.id) return false;
  if (Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 1.35) return false;
  if (Math.abs(b.p.x) > game.cage.hx - 0.35 || Math.abs(b.p.z) > game.cage.hz - 0.35) return false;
  // Platz zum Durchschwingen: hinter und neben dem Spieler (dort holt das Bein aus) keiner ≤ rabonaFrei m, keiner direkt am Ball, kein
  // Gedränge (höchstens einer ≤ 1,2 m). Ein Gegner, der von vorn stellt (Körper an Körper sind es 0,6 m), stört den Schwung nicht
  let nah = 0;
  for (const o of game.players) {
    if (o.team === pl.team) continue;
    const ox = o.x - pl.x, oz = o.z - pl.z, d = Math.hypot(ox, oz);
    if (Math.hypot(o.x - b.p.x, o.z - b.p.z) < 0.4) return false;
    if (d < P.rabonaFrei && ox * Math.cos(pl.face) + oz * Math.sin(pl.face) < 0.35 * d) return false;
    if (d < 1.2 && ++nah > 1) return false;
  }
  return true;
}
// Ball neben der Kickrichtung (dx, dz): + = rechts vom Körper
const seitlich = (game, pl, dx, dz) => -(game.ball.p.x - pl.x) * dz + (game.ball.p.z - pl.z) * dx;
// falscher Fuß: starkes Bein auf der verkehrten Seite (Rechtsfuß links), sonst Ball klar auf der abgewandten Seite → Schussbein oder 0
function schussbein(game, pl, dx, dz, seite) {
  const s = pl.strong || 1, q = seitlich(game, pl, dx, dz);
  if (seite * s < 0 && q * s < 0.15) return s;
  if (Math.abs(q) > 0.15) { const f = q > 0 ? -1 : 1; if (seite * f < 0 || f === s) return f; }
  return 0;
}

// Flanke von der Seite vor das Tor? (Plan aus planPass) → Schussbein (±1) oder 0
export function rabonaFlankeBein(game, pl, plan) {
  if (!plan || plan.kind !== 'pass' || !plan.hoch || plan.unsicher || !plan.meet || !rabonaMoeglich(game, pl)) return 0;
  const b = game.ball, v = game.vor(pl.team), gx = v * game.cage.hx;
  if (v * b.p.x < -3 || Math.abs(b.p.z) < 2.5) return 0;
  if (Math.hypot(gx - plan.meet[0], plan.meet[1]) > 9) return 0;
  if (Math.abs(plan.meet[1]) > Math.abs(b.p.z) && plan.meet[1] * b.p.z > 0) return 0; // (nach außen ist keine Flanke)
  const [dx, dz] = plan.dir, ang = Math.abs(wrap(Math.atan2(dz, dx) - pl.face)) / DEG;
  if (ang > 140) return 0;
  return schussbein(game, pl, dx, dz, v * b.p.z);
}
// Torschuss aus halbspitzem Winkel bzw. von der Strafraumkante, Ball auf der falschen Seite → Schussbein oder 0
export function rabonaSchussBein(game, pl) {
  if (!rabonaMoeglich(game, pl)) return 0;
  const P = game.P, b = game.ball, gx = attackGoalX(game, pl), v = Math.sign(gx);
  const dx = gx - b.p.x, dz = -b.p.z, D = Math.hypot(dx, dz) || 1, neben = Math.atan2(Math.abs(b.p.z), Math.abs(dx)) / DEG;
  if (D < 2.5 || D > 10 || neben < 12 || neben > 75 || torWinkel(P, gx, b.p.x, b.p.z) < 12) return 0;
  if (Math.abs(wrap(Math.atan2(dz, dx) - pl.face)) / DEG > 75) return 0;
  return schussbein(game, pl, dx / D, dz / D, v * b.p.z);
}
// würfeln: Anteil art 'flanke' | 'schuss'; zählt mit (game.rabonaZahl, Messung). Derselbe Spieler nie zweimal hintereinander.
export function rabonaWurf(game, pl, art) {
  const P = game.P, z = game.rabonaZahl || (game.rabonaZahl = { flanke: [0, 0], schuss: [0, 0], abbruch: 0 });
  z[art][0]++;
  if (pl.letzteSpezial === 'rabona') { pl.letzteSpezial = null; return false; }
  const p = art === 'flanke' ? P.rabonaAnteil : P.rabonaSchuss * P.rabonaAnteil / RABONA.basis;
  if (!(game.rng.next() < p)) return false;
  return true;
}

// Ausholen beginnen: art, Schussbein, Kickrichtung (dx, dz), fertig(pl) = führt den Kick mit der Lage beim Kontakt aus
export function rabonaStart(game, pl, art, foot, dx, dz, fertig) {
  const P = game.P;
  pl.rabona = { t: 0, T: Math.max(0.02, P.rabonaAushol), art, foot, face0: pl.face, face: Math.atan2(dz, dx) + foot * RABONA.dreh, vx: pl.vx, vz: pl.vz, fertig };
  pl.kickFoot = foot; pl.tech = 'rabonaaus'; pl.techT = 0; pl.pending = null; pl.charging = false; pl.skill2 = null;
  return true;
}
// Treffpunkt des Balls im Ausholen (Welt), aus Lage und Blick des Spielers
export function rabonaPunkt(pl, foot, face = pl.face) {
  const fx = Math.cos(face), fz = Math.sin(face), q = -foot * RABONA.seit; // rechts = (−fz, fx)
  return [pl.x + fx * RABONA.vor - fz * q, pl.z + fz * RABONA.vor + fx * q];
}
// Takt des Ausholens: true, solange der Spieler damit beschäftigt ist
export function rabonaStep(pl, dt, game) {
  const r = pl.rabona, b = game.ball, P = game.P, R = game.rules;
  const weg = game.lastTouch !== pl.id || b.held >= 0 || b.p.y > 0.6 || Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 1.7 || pl.stumbleT > 0 || !R || R.phase !== 'play';
  if (weg) { pl.rabona = null; pl.touchCd = 0; pl.techT = 99; if (game.rabonaZahl) game.rabonaZahl.abbruch++; return false; }
  r.t += dt; pl.pending = null;
  const u = clamp(r.t / r.T, 0, 1), rest = Math.max(0.03, r.T - r.t);
  pl.face = r.face0 + wrap(r.face - r.face0) * u * (2 - u);
  // Standbein stemmt: Tempo auf 45 %, dazu höchstens 2,5 m/s zum Ball (halber Weg macht der Spieler, die andere Hälfte der Ball)
  const Z = rabonaPunkt(pl, r.foot, r.face);
  let ex = (b.p.x - Z[0]) * 0.5 / rest, ez = (b.p.z - Z[1]) * 0.5 / rest; const el = Math.hypot(ex, ez), eM = 2.5;
  if (el > eM) { ex *= eM / el; ez *= eM / el; }
  const k = 1 - 0.55 * u;
  pl.vx = r.vx * k + ex; pl.vz = r.vz * k + ez;
  pl.x += pl.vx * dt; pl.z += pl.vz * dt;
  const lx = game.cage.hx - P.bodyR, lz = game.cage.hz - P.bodyR;
  pl.x = clamp(pl.x, -lx, lx); pl.z = clamp(pl.z, -lz, lz);
  pl.speed = Math.hypot(pl.vx, pl.vz); pl.plant = 0;
  if (pl.speed > 0.1) { pl.hx = pl.vx / pl.speed; pl.hz = pl.vz / pl.speed; }
  pl.gait += pl.speed * dt / 1.1;
  const Y = rabonaPunkt(pl, r.foot, r.face);
  if (r.t < r.T - 1e-9) {
    b.v.x = pl.vx + (Y[0] - b.p.x) / rest; b.v.z = pl.vz + (Y[1] - b.p.z) / rest;
    if (b.v.y > 0) b.v.y = 0;
    b.w.set(b.v.z / b.r, 0, -b.v.x / b.r);
    pl.lastTouchT = game.t; pl.touchCd = Math.max(pl.touchCd, 0.05); pl.bodyOffT = Math.max(pl.bodyOffT, 0.05);
    return true;
  }
  pl.rabona = null; pl.face = r.face;
  r.fertig(pl);
  pl.letzteSpezial = 'rabona';
  game.rabonaZahl[r.art][1]++;
  game.events.push({ type: 'rabona', art: r.art, player: pl.id, human: r.human || game.human === pl.id });
  return true;
}

// Pass-Plan als Rabona-Flanke: Schussbein, etwas mehr Streuung und Effet zum Tor hin (die gespiegelte Bahn nur, wenn sie genauso sicher ist)
export function alsRabonaFlanke(game, pl, plan, foot) {
  const P = game.P, b = game.ball, gx = game.vor(pl.team) * game.cage.hx;
  plan.tech = 'rabona'; plan.foot = foot; plan.noiseDeg *= P.rabonaStreu;
  if (plan.side) {
    const rechts = -plan.dir[1] * (gx - b.p.x) + plan.dir[0] * -b.p.z; // Tormitte rechts der Flugrichtung?
    if (Math.sign(plan.side) !== (rechts > 0 ? -1 : 1)) {
      const m = spiegelEffet(game, pl, [b.p.x, b.p.z], plan, Math.max(b.r, b.p.y));
      if (m && m.slack >= Math.min(plan.slack ?? 0, P.hochSicher) - 0.02) Object.assign(plan, m);
    }
  }
  return plan;
}
