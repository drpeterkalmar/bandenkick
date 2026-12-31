// Pass (Nacht 2b): Empfänger im Kegel um die Stick-Richtung (ohne Stick: Blickrichtung), gewichtet nach Winkel,
// Abstand und freiem Passweg – direkt oder über die Längsbande (Spiegelbild des Mitspielers). Kein Mitspieler im
// Kegel → Pass in den freien Raum. Gespielt wird IN DEN LAUFWEG: Treffpunkt aus Laufrichtung/Tempo des Empfängers
// und der echten Rollphysik (Roll-Tabelle aus ball.js, Iteration über die Ankunftszeit). Hoch = Chip mit Rückdrall,
// Abflug 25–45° je nach Weite, Landepunkt im Laufweg, Scheitel unter dem Dachnetz.
// Technik nach Lage: vor dem Körper Innenseite/Vorfuß, seitlich Außenrist, hinter dem Körper (Ball am Standbein) Hacke.
import { passDist, passSpeedAt, passSpeedFor, passTimeTo, passScharf, chipTime, chipApex, chipSpeedFor, chipBack, bankRatio, clamp } from './kickplan.js';
import { passTechnique, passFuss, passSeite, PASS_PROPS } from './technique.js';
import { bestLob, flatSlack, hochBack } from './hochpass.js';
import { vorStufe, vorOk, vorFormen, kickKnopf } from './vorwaerts.js';

const DEG = Math.PI / 180;

// Abstand eines Punkts zur Strecke a→b
function segDist(px, pz, ax, az, bx, bz) {
  const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
  const t = clamp(((px - ax) * ex + (pz - az) * ez) / L2, 0, 1);
  return Math.hypot(px - ax - ex * t, pz - az - ez * t);
}
function laneFree(game, team, ax, az, bx, bz, skip = -1) {
  let m = 9;
  for (const o of game.players) if (o.team !== team && o.id !== skip) m = Math.min(m, segDist(o.x, o.z, ax, az, bx, bz));
  return m;
}

// Nacht 2e: Würde ein Pass in Richtung ad (Weite D) aufs eigene Tor zu durch den eigenen Torraum (+1 m) laufen? Nur im Spiel.
function ownGoalRisk(game, pl, from, ad, D) {
  const R = game.match ? game.rules : null;
  if (!R || game.challenge || game.P.rueckpass) return false;
  const gx = R.goalX(pl.team), ex = gx - from[0], ez = -from[1];
  if (ad[0] * ex + ad[1] * ez <= 0) return false; // weg vom eigenen Tor
  return segDist(gx, 0, from[0], from[1], from[0] + ad[0] * D, from[1] + ad[1] * D) < game.P.torraum + 1;
}

// Hoch = Nacht 2c feste Flanke (?flanke=): bei 8 m 24°, ab 15 m 14°, 2,5 U/s Rückdrall; kurz bleibt der Chip steil.
// Laufweg des Empfängers: läuft mit seinem Tempo weiter (höchstens ~2,2 s), bleibt 0,7 m vor der Bande
export function runPath(cage, r0, rv, T, maxT = 2.2) {
  const tt = Math.min(T, maxT);
  const lx = cage.hx - 0.7, lz = cage.hz - 0.7;
  return [clamp(r0[0] + rv[0] * tt, -lx, lx), clamp(r0[1] + rv[1] * tt, -lz, lz)];
}

// Flacher Pass in den Laufweg. Auto-Stärke: Ankunftszeit T so, dass der Ball mit angenehmem Tempo ankommt
// (4,3 m/s + 0,12 m/s je Meter, Relativtempo zum Empfänger ≤ 8 m/s). Mit fester Stärke (Halten): T so, dass der Ball
// den Laufweg genau trifft. Gibt {T, u, meet, vArr, D} zurück.
// n8: aim/maxDev – nur Treffpunkte höchstens maxDev° neben der Stick-Richtung (Richtungstreue); keiner möglich → null
export function leadFlat(P, cage, b0, r0, rv, { speedMul = 1, maxSpeed = P.passMaxSpeed, aim = null, maxDev = 180 } = {}) {
  let best = null;
  const cMax = Math.cos(maxDev * DEG), sch = passScharf(P);
  for (let T = 0.25; T <= 3.6; T += 0.02) {
    const R = runPath(cage, r0, rv, T, P.vorhaltMax);
    const D = Math.hypot(R[0] - b0[0], R[1] - b0[1]);
    if (aim && D > 0.5 && ((R[0] - b0[0]) * aim[0] + (R[1] - b0[1]) * aim[1]) / D < cMax) continue;
    const u = passSpeedFor(P, D, T);
    if (u == null || u > maxSpeed) continue;
    const vA = passSpeedAt(P, u, T);
    const dx = (R[0] - b0[0]) / (D || 1), dz = (R[1] - b0[1]) / (D || 1);
    const rel = Math.hypot(vA * dx - rv[0], vA * dz - rv[1]);
    // Nacht 2e (passfix): zügiger – kommt mit passArr + 0,15 m/s je Meter an (8 m: 6,7 m/s statt 5,3); gemessen wurden 4 von 5
    // abgefangenen Pässen am Weg abgefangen, meist vom Gegner, der den Passgeber presst
    // n10: × passScharf (schärfere Pässe), auch die Grenze des Relativtempos beim Empfänger (bis passRelMax). Kurze Pässe wachsen
    // weniger mit (bis passScharfD0 m gar nicht, ab passScharfD1 m voll) – sonst versprangen kurze Bot-Pässe am Empfänger
    const sD = 1 + (sch - 1) * clamp((D - P.passScharfD0) / Math.max(0.1, P.passScharfD1 - P.passScharfD0), 0, 1);
    const vIdeal = (P.passfix ? P.passArr + 0.15 * D : 4.3 + 0.12 * D) * sD, relMax = Math.min(P.passRelMax, 8 * sD);
    const cost = ((vA - vIdeal) / 1.2) ** 2 + (T > 2.4 ? (T - 2.4) * 2 : 0) + (rel > relMax ? (rel - relMax) ** 2 : 0) + (vA < 1.2 ? 4 : 0);
    if (!best || cost < best.cost) best = { cost, T, u, meet: R, vArr: vA, D };
  }
  if (!best && aim) return null;
  if (!best) { // zu weit: so hart wie erlaubt Richtung Laufweg
    const R = runPath(cage, r0, rv, 1.5), D = Math.hypot(R[0] - b0[0], R[1] - b0[1]);
    best = { T: passTimeTo(P, maxSpeed, D), u: maxSpeed, meet: R, vArr: 0, D };
  }
  if (speedMul !== 1) { // Stärke aus der Haltedauer: Tempo fest, Treffpunkt auf dem Laufweg neu suchen
    const u = clamp(best.u * speedMul, 2, maxSpeed);
    let pick = null;
    for (let T = 0.1; T <= 4; T += 0.02) {
      const R = runPath(cage, r0, rv, T);
      const D = Math.hypot(R[0] - b0[0], R[1] - b0[1]);
      const err = Math.abs(passDist(P, u, T) - D);
      if (!pick || err < pick.err) pick = { err, T, R, D };
    }
    best = { T: pick.T, u, meet: pick.R, vArr: passSpeedAt(P, u, pick.T), D: pick.D };
  }
  return best;
}

// Chip (hoher Pass mit Rückdrall): Abflug steil bei kurzen, flach bei weiten Pässen; Landepunkt = Laufweg zur
// Landezeit (Iteration über die Chip-Tabelle); Scheitel ≥ 0,5 m unter dem Dachnetz. Gibt {T, u, el, meet, D, apex}.
export function chipElev(P, D) {
  const old = clamp(P.chipElevMax - (P.chipElevMax - P.chipElevMin) * (D - 5) / 12, P.chipElevMin, P.chipElevMax);
  const f = clamp(P.flanke ?? 0, 0, 1);
  if (!f) return old;
  // Nacht 2c: feste Flanke – bis 5 m steiler Chip (über den Tormann), bei flankeD m flankeElev, ab 15 m flankeMin
  const nw = D <= 5 ? P.chipElevMax
    : D <= P.flankeD ? P.chipElevMax + (P.flankeElev - P.chipElevMax) * (D - 5) / (P.flankeD - 5)
      : Math.max(P.flankeMin, P.flankeElev + (P.flankeMin - P.flankeElev) * (D - P.flankeD) / Math.max(0.1, 15 - P.flankeD));
  return old + (nw - old) * f;
}
export function leadChip(P, cage, b0, r0, rv, { speedMul = 1 } = {}) {
  let T = 1.0, res = null;
  const top = P.roof ? P.roofH - 0.5 : 99;
  for (let it = 0; it < 7; it++) {
    const R = runPath(cage, r0, rv, T);
    let D = Math.max(1.5, Math.hypot(R[0] - b0[0], R[1] - b0[1]));
    let el = chipElev(P, D), u = chipSpeedFor(P, el, D);
    while (u != null && chipApex(P, el, u) > top && el > 18) { el -= 4; u = chipSpeedFor(P, el, D); }
    if (u == null) { el = Math.min(P.chipElevMin, chipElev(P, 99)); u = chipSpeedFor(P, el, D) ?? 24; }
    const T2 = chipTime(P, el, u);
    res = { T: T2, u, el, meet: R, D, apex: chipApex(P, el, u) };
    if (Math.abs(T2 - T) < 0.01) break;
    T = T2;
  }
  if (speedMul !== 1) { res.u = clamp(res.u * speedMul, 3, 24); res.T = chipTime(P, res.el, res.u); }
  return res;
}

// Bandenpass über die Längsbande (Seite s = ±1): Zielpunkt an der Bande aus der gemessenen Abprall-Kennzahl ρ,
// Tempo so, dass der Ball nach dem Abprall (Anteil keep) mit ~4,5 m/s ankommt
// n10: Ankunft × passScharf; zu hart für passMaxSpeed → mit dem Tempo von 0.7.0 (scharf = 1)
export function leadBank(P, cage, b0, r0, rv, s, scharf = passScharf(P)) {
  const br = bankRatio(P, cage, 0), r = P.ballR;
  const zw = s * (cage.hz - r);
  let M = r0, out = null;
  for (let it = 0; it < 3; it++) {
    const d1 = Math.abs(zw - b0[1]), d2 = Math.abs(zw - M[1]);
    if (d1 < 0.6 || d2 < 0.4) return null;
    const a = (M[0] - b0[0]) / (1 + br.rho * d2 / d1);
    const wx = b0[0] + a;
    if (Math.abs(wx) > cage.hx - 0.8) return null;
    const L1 = Math.hypot(a, d1), L2 = Math.hypot(M[0] - wx, d2);
    // Tempo nach dem Abprall: kommt mit ~4,5 m/s beim Empfänger an
    let lo = 2, hi = 22;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; const t = passTimeTo(P, m, L2); if (!Number.isFinite(t) || passSpeedAt(P, m, t) < 4.5 * scharf) lo = m; else hi = m; }
    const u2 = (lo + hi) / 2, v1 = u2 / Math.max(0.35, br.keep);
    lo = v1; hi = 24;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; const t = passTimeTo(P, m, L1); if (!Number.isFinite(t) || passSpeedAt(P, m, t) < v1) lo = m; else hi = m; }
    const u = (lo + hi) / 2;
    const T = passTimeTo(P, u, L1) + passTimeTo(P, u2, L2);
    out = { T, u, aim: [wx, zw + s * 0.3], meet: M, L1, L2, D: L1 + L2 };
    M = runPath(cage, r0, rv, T);
  }
  if (out && out.u > P.passMaxSpeed + 2 && scharf > 1) return leadBank(P, cage, b0, r0, rv, s, 1);
  return out && out.u <= P.passMaxSpeed + 2 ? out : null;
}

// Mögliche Empfänger: Mitspieler direkt und über beide Längsbanden, dazu Challenge-Ziele. Bewertet nach Winkel zur
// Zielrichtung (Kegel ±passCone), Abstand und freiem Passweg. aim = [x, z] (Einheitsvektor).
export function passCandidates(game, pl, aim, from, cone = game.P.passCone) {
  const P = game.P, cage = game.cage, R = game.match ? game.rules : null;
  const list = [];
  // Nacht 2e: kein Rückpass – die eigene letzte Hand im Torraum ist kein Empfänger (?rueckpass=1 = alt)
  const mates = game.players.filter((m) => m.team === pl.team && m.id !== pl.id && !(R && R.isBackPassTarget(m))).map((m) => ({ id: m.id, x: m.x, z: m.z, vx: m.vx, vz: m.vz }));
  if (game.challenge && game.challenge.passTargets) for (const t of game.challenge.passTargets()) mates.push(t);
  // Peter 09.12. (vorwaerts): aus der gegnerischen Hälfte kein Empfänger, dessen Treffpunkt (grob: wo er in D/9 s ist, höchstens 1,2 s)
  // in der eigenen Hälfte liegt (K1) bzw. – Kick-Knopf des Menschen, vorBots – nicht vorne (K2); geprüft wird der geplante Treffpunkt
  const vs = vorStufe(game, pl, from);
  for (const m of mates) {
    if (vs && !m.virtual) {
      const tl = Math.min(1.2, Math.hypot(m.x - from[0], m.z - from[1]) / 9);
      if (!vorOk(game, pl, from, [m.x + (m.vx || 0) * tl, m.z + (m.vz || 0) * tl], vs)) continue;
    }
    for (const bank of [0, 1, -1]) {
      const tz = bank ? bank * 2 * cage.hz - m.z : m.z;
      const dx = m.x - from[0], dz = tz - from[1], D = Math.hypot(dx, dz);
      if (D < 1.2) continue;
      const ang = Math.acos(clamp((dx * aim[0] + dz * aim[1]) / D, -1, 1)) / DEG;
      if (ang > cone && !(bank && P.passfix && cone > P.passCone)) continue; // (passfix: Bande zum gemeinten auch außerhalb)
      const D0 = Math.hypot(m.x - from[0], m.z - from[1]);
      let lane;
      if (bank) {
        const zw = bank * cage.hz, k = (zw - from[1]) / (tz - from[1] || 1e-6), wx = from[0] + dx * k;
        lane = Math.min(laneFree(game, pl.team, from[0], from[1], wx, zw), laneFree(game, pl.team, wx, zw, m.x, m.z));
        if (Math.abs(wx) > cage.hx - 0.8) continue;
      } else lane = laneFree(game, pl.team, from[0], from[1], m.x, m.z);
      const wAng = 1 - 0.6 * (ang / cone) ** 2;
      const wDist = D0 < 2 ? 0.25 : D0 < 3.5 ? 0.75 : D0 <= 14 ? 1 : 0.8;
      const wLane = clamp((lane - 0.25) / 1.1, 0.15, 1);
      const score = wAng * wDist * wLane * (bank ? 0.72 : 1) * (m.virtual ? 1.1 : 1);
      list.push({ ...m, bank, ang, lane, score, D0 });
    }
  }
  list.sort((a, b) => b.score - a.score);
  return list;
}

// Nacht 2e (?passfix=1): Empfänger wie gemeint. Gemessen gingen 11–20 % der Pässe im Lauf zu einem anderen Mitspieler als
// dem, auf den der Stick zeigte – weil bei zugestelltem Weg ein anderer im Kegel (auch über die Bande) mehr Punkte bekam.
// Jetzt: der Mitspieler, auf den der Stick am genauesten zeigt (±passCone), gewinnt; nur wenn zwei fast gleich genau
// getroffen sind (< 10°), entscheiden Weg und Abstand. Ist sein direkter Weg zu (< 0,6 m), geht der Pass über die Bande zu
// IHM, falls dort frei. Über die Bande zu jemand anderem nur, wenn kein Mitspieler direkt im Kegel liegt (Stick zeigt klar
// zur Bande). prefer = {to, bank}: beim Tipp gemerkter Empfänger (Hysterese), bleibt gesetzt, solange er im erweiterten
// Kegel (±60°) liegt.
function pickReceiver(game, pl, ad, from, prefer = null, stickAim = true) {
  const list = passCandidates(game, pl, ad, from, 60);
  const cone = game.P.passCone;
  // n8 Richtungstreue (mit Stick): kein Bandenpass ohne Mitspieler im Kegel, dessen Abspielrichtung mehr als passTreue° neben dem
  // Stick liegt
  const tr = stickAim && game.P.passTreue > 0 ? game.P.passTreue : 180;
  const direct = list.filter((c) => !c.bank).sort((a, b) => a.ang - b.ang);
  const banks = list.filter((c) => c.bank && c.ang <= Math.min(cone, tr) && c.lane >= 0.8).sort((a, b) => a.ang - b.ang);
  let pick = null;
  if (prefer && prefer.to != null && prefer.to !== -1) {
    pick = list.find((c) => c.id === prefer.to && c.bank === (prefer.bank || 0)) || direct.find((c) => c.id === prefer.to) || null;
    // (der beim Tipp gewählte Empfänger bleibt, auch wenn er sich bis zum Kontakt aus dem Kegel bewegt – er war gemeint)
  }
  if (!pick && direct.length && direct[0].ang <= cone) {
    pick = direct[0];
    const second = direct[1];
    if (second && second.ang <= cone && second.ang - pick.ang < 10 && second.score > pick.score) pick = second;
    // Stick zeigt klar auf ein Spiegelbild an der Bande (≤ 12° daneben und ≥ 12° genauer als auf den direkten Mitspieler)
    // (nur mit Stick – ohne Stick zählt der Blick, und der zeigt nie absichtlich auf die Bande)
    if (stickAim && banks.length && banks[0].ang <= 12 && banks[0].ang + 12 < pick.ang) pick = banks[0];
  }
  if (pick) {
    if (!pick.bank && pick.lane < 0.6) { // direkter Weg zu: über die Bande zum selben Mitspieler, wenn dort frei
      // (Umweg über die Bande zum GEMEINTEN – der Ball kommt bei ihm an, deshalb auch weiter als passTreue neben dem Stick)
      const bk = list.filter((c) => c.bank && c.id === pick.id && c.lane >= 1.0).sort((a, b) => a.ang - b.ang)[0];
      if (bk) return bk;
    }
    return pick;
  }
  return banks[0] || null;
}

// n11 (Peter 02.11.: „Pässe gehen immer hoch“, NACHTRAG 1: „die Pässe wurden bisher immer abgefangen“): hoher Pass mit freiem
// Passweg. Erst der gemeinte Empfänger (Stick bzw. pickReceiver), dann die anderen Mitspieler (mit Stick ±70° um ihn), je: hoher
// Pass sicher (Gegner kommen um ≥ hochSicher s zu spät, hochpass.js) → nehmen; sonst ein flacher Pass, wenn DER sicher ist; sonst
// der nächste. Keiner sicher: fester Empfänger (Bots, Grätsche) → der beste trotzdem, sonst Plan mit unsicher = true (der Spieler
// behält den Ball, player.kick). Kein Mitspieler: null (Lupfer in den freien Raum wie bisher).
function planHoch(game, pl, opts, ad, from) {
  const P = game.P, cage = game.cage, b = game.ball, R = game.match ? game.rules : null;
  const y0 = opts.y0 ?? Math.max(b.r, b.p.y);
  let list;
  if (opts.to != null && opts.to >= 0) { const m = game.players[opts.to]; list = [{ id: m.id, x: m.x, z: m.z, vx: m.vx, vz: m.vz }]; }
  else {
    const stickAim = !!(opts.aim || opts.stick);
    const first = P.passfix ? pickReceiver(game, pl, ad, from, opts.prefer, stickAim) : passCandidates(game, pl, ad, from)[0] || null;
    const seen = new Set(), all = [];
    const add = (c) => { if (c && !seen.has(c.id)) { seen.add(c.id); all.push(c); } };
    add(first);
    for (const c of passCandidates(game, pl, ad, from, stickAim ? 70 : 180)) add(c);
    list = all.filter((c) => !(R && !c.virtual && R.isBackPassTarget(game.players[c.id])));
  }
  if (!list.length) return null;
  const must = opts.to != null && opts.to >= 0 || opts.must;
  // Peter 09.12. (vorwaerts): Treffpunkt in der eigenen Hälfte (K1) bzw. nicht vorne (K2) → dieser Empfänger nicht; Kick-Knopf des
  // Menschen in der gegnerischen Hälfte: nur der hohe Pass (Flanke), kein flacher
  const vs = vorStufe(game, pl, from), formen = vorFormen(game, pl, vs);
  let pick = null, any = null;
  for (let i = 0; i < list.length; i++) {
    const c = list[i], m = c.virtual ? { ...c, vx: 0, vz: 0 } : c;
    // der gemeinte Empfänger (erster) bekommt den Pass schon mit etwas weniger Reserve (hochGemeint), ein anderer nur sicher
    // (vorwaerts K2: nach vorne nur mit klarer Reserve vorSicher – freier Weg)
    const need = formen ? P.vorSicher : i === 0 ? P.hochSicher - P.hochGemeint : P.hochSicher;
    const lob0 = bestLob(game, pl, from, m, runPath, { y0, maxU: opts.maxU ?? 26 * Math.max(1, P.passtempo) });
    const lob = lob0 && (!vs || vorOk(game, pl, from, lob0.meet, vs)) ? lob0 : null;
    if (lob && (!any || lob.slack > any.lob.slack)) any = { c, lob };
    if (lob && lob.slack >= need) { pick = { c, lob }; break; }
    // kurzer flacher Pass, wenn der hohe nicht sicher ist, der flache aber schon (nicht aus der Luft)
    if (y0 < 0.4 && !formen) {
      const f = leadFlat(P, cage, from, [m.x, m.z], [m.vx || 0, m.vz || 0]);
      if (f && (!vs || vorOk(game, pl, from, f.meet, vs))) {
        const D = Math.hypot(f.meet[0] - from[0], f.meet[1] - from[1]) || 1;
        const fs = flatSlack(game, pl.team, from, [(f.meet[0] - from[0]) / D, (f.meet[1] - from[1]) / D], f.u, f.T, passDist);
        if (fs >= need) { pick = { c, flat: f, slack: fs }; break; }
      }
    }
  }
  const unsicher = !pick;
  if (!pick) pick = any || (must ? null : null);
  if (!pick) return null;
  const c = pick.c;
  if (pick.flat) {
    const f = pick.flat;
    return { to: c.id, bank: 0, target: f.meet, meet: f.meet, T: f.T, u: f.u, el: 1.5, back: -0.3 * f.u / b.r, vArr: f.vArr, virtual: !!c.virtual, slack: pick.slack, flach: true };
  }
  const L = pick.lob;
  return { to: c.id, bank: 0, target: L.meet, meet: L.meet, T: L.T, u: L.u, el: L.el, back: hochBack(P), chip: true, hoch: true, hArr: L.hArr, apex: L.apex,
    side: L.side, curve: L.curve, dirH: L.dir, slack: L.slack, unsicher: unsicher && (!must || formen), virtual: !!c.virtual };
}

// n14 (Peter 13.11.: „Der Passknopf soll immer in den freien Raum richtung tor gehen, am rand gerne über bande“): Steilpass in den
// freien Raum VOR einem Mitspieler Richtung gegnerisches Tor statt in die Füße bzw. quer/zurück. Der Stick wählt nur, welcher
// Mitspieler (bzw. welche Seite); ohne Stick der mit dem meisten freien Raum Richtung Tor. Treffpunkte: vor dem Mitspieler
// (raumL m, ±40° um die Angriffsrichtung), mindestens raumGewinn m näher am gegnerischen Tor als der Ball, nicht im Torraum des
// Gegners; er muss rechtzeitig dort sein und klar vor jedem Gegner (raumFrei s). Die Bahn wird wie jeder hohe Pass gelöst und gegen
// die Erreichbarkeit der Gegner geprüft (bestLob, Zeitreserve). Steht Passgeber oder Empfänger ≤ raumRand m an der Längsbande,
// geht er bevorzugt flach über die Bande (leadBank), wenn der direkte Weg nicht klar sicherer ist. Kein sicherer Raum → null
// (planHoch wie 0.10.0: sicherste Option, nie aufs eigene Tor). Nur für den Pass-Knopf (ohne festen Empfänger), nicht für Bots.
const RAUM_L = [2.5, 4, 5.5, 7], RAUM_W = [0, -20, 20, -40, 40];
function bankSlack(game, team, from, bk, skip = -1) {
  const P = game.P, aimD = Math.hypot(bk.aim[0] - from[0], bk.aim[1] - from[1]) || 1;
  const d1 = [(bk.aim[0] - from[0]) / aimD, (bk.aim[1] - from[1]) / aimD];
  const t1 = passTimeTo(P, bk.u, bk.L1);
  if (!Number.isFinite(t1)) return -9;
  const s1 = flatSlack(game, team, from, d1, bk.u, t1, passDist, skip);
  const wall = [from[0] + d1[0] * bk.L1, from[1] + d1[1] * bk.L1];
  const u2 = passSpeedAt(P, bk.u, t1) * bankRatio(P, game.cage, 0).keep;
  const L2 = Math.hypot(bk.meet[0] - wall[0], bk.meet[1] - wall[1]) || 1, t2 = Math.max(0.1, bk.T - t1);
  const s2 = flatSlack(game, team, wall, [(bk.meet[0] - wall[0]) / L2, (bk.meet[1] - wall[1]) / L2], Math.max(1, u2), t2, passDist, skip) - t1;
  return Math.min(s1, s2);
}
function planRaum(game, pl, opts, ad, from) {
  const P = game.P, cage = game.cage, R = game.match ? game.rules : null, b = game.ball;
  if (!R || game.challenge) return null;
  const att = R.goalX(pl.team) > 0 ? -1 : 1, opp = 1 - pl.team, vT = 0.9 * P.vTop;
  const y0 = opts.y0 ?? Math.max(b.r, b.p.y);
  const stickAim = !!(opts.aim || opts.stick);
  let mates = game.players.filter((m) => m.team === pl.team && m.id !== pl.id && !R.isBackPassTarget(m) && m.hand.mode !== 'hold');
  if (!mates.length) return null;
  // Laufzeit zu (x, z) mit Antritt: aus dem Stand ~0,4 s länger als mit vollem Tempo in diese Richtung; r = Reichweite
  const tReach = (o, x, z, r) => {
    const d = Math.hypot(x - o.x, z - o.z), v0 = d > 0.1 ? clamp(((x - o.x) * (o.vx || 0) + (z - o.z) * (o.vz || 0)) / d / P.vTop, 0, 1) : 1;
    return 0.15 + Math.max(0, d - r) / vT + 0.4 * (1 - v0);
  };
  const angTo = (x, z) => { const dx = x - from[0], dz = z - from[1], D = Math.hypot(dx, dz) || 1; return Math.acos(clamp((dx * ad[0] + dz * ad[1]) / D, -1, 1)) / DEG; };
  // Stick: der Mitspieler, auf den er am genauesten zeigt (±raumKegel°); zeigt er auf keinen, zählt die Seite (Winkel als Abzug)
  let meant = -1;
  if (stickAim) {
    const byAng = mates.map((m) => ({ m, a: angTo(m.x, m.z) })).sort((x, y) => x.a - y.a);
    if (byAng[0].a <= P.raumKegel) { meant = byAng[0].m.id; mates = [byAng[0].m]; }
  }
  const hz = cage.hz, lx = cage.hx - 1.0, lz = hz - 0.8;
  const cands = [];
  const vs = vorStufe(game, pl, from); // Peter 09.12. (vorwaerts): Treffpunkt = Raum-Punkt (auch über die Bande)
  for (const m of mates) {
    for (const L of RAUM_L) for (const w of RAUM_W) {
      const a = w * DEG, qx = m.x + att * Math.cos(a) * L, qz = m.z + Math.sin(a) * L;
      if (Math.abs(qx) > lx || Math.abs(qz) > lz || R.inBox(opp, qx, qz, 0.3)) continue;
      const gain = (qx - from[0]) * att;
      if (gain < P.raumGewinn) continue;
      if (vs && !vorOk(game, pl, from, [qx, qz], vs)) continue;
      // (Laufzeit mit Antritt: aus dem Stand ~0,4 s länger als mit vollem Tempo in diese Richtung)
      const tm = tReach(m, qx, qz, 0);
      let to = 9;
      for (const o of game.players) if (o.team !== pl.team) to = Math.min(to, tReach(o, qx, qz, 0.6) + 0.15); // (Gegner lesen den Pass später)
      const marg = to - tm;
      if (marg < P.raumFrei) continue;
      let h = 1.5 * Math.min(marg, 1.2) + 0.12 * gain + 0.4 * (qx * att) / cage.hx - 0.05 * Math.abs(L - 4.5);
      if (stickAim && meant < 0) h -= 0.012 * angTo(qx, qz);
      cands.push({ m, q: [qx, qz], tm, h, gain });
    }
  }
  if (!cands.length) return null;
  cands.sort((x, y) => y.h - x.h);
  const still = (cage0, r0) => [r0[0], r0[1]];
  let tries = 0;
  const seen = new Set();
  for (const c of cands) {
    if (tries >= P.raumVersuche) break;
    const key = c.m.id + ':' + Math.round(c.q[0]) + ':' + Math.round(c.q[1]);
    if (seen.has(key)) continue;
    seen.add(key); tries++;
    // (vorwaerts K2: Raum-Pass mit dem Kick-Knopf nur mit der Reserve der Flanke in den freien Raum, vorSicherFl – Nacharbeit 10.12.)
    const need = vs === 2 && kickKnopf(game, pl) ? P.vorSicherFl ?? P.vorSicher : c.m.id === meant ? P.hochSicher - P.hochGemeint : P.hochSicher;
    const tgt = { x: c.q[0], z: c.q[1], vx: 0, vz: 0 };
    const lob = bestLob(game, pl, from, tgt, still, { y0, maxU: opts.maxU ?? 26 * Math.max(1, P.passtempo), tMin: c.tm - P.raumSpaet });
    const lobOk = lob && lob.slack >= need && c.tm <= lob.T + P.raumSpaet && !ownGoalRisk(game, pl, from, lob.dir, lob.D);
    // Randlage: über die Bande (flach), wenn sicher und der direkte Weg nicht klar sicherer ist
    let bank = null;
    if (P.raumRand > 0 && y0 < 0.4 && (Math.abs(from[1]) >= hz - P.raumRand || Math.abs(c.m.z) >= hz - P.raumRand)) {
      const side = Math.abs(from[1]) >= hz - P.raumRand ? Math.sign(from[1]) || 1 : Math.sign(c.m.z) || 1;
      const bk = leadBank(P, cage, from, c.q, [0, 0], side);
      if (bk && c.tm <= bk.T + P.raumSpaet) { const sl = bankSlack(game, pl.team, from, bk); if (sl >= need) bank = { bk, side, slack: sl }; }
    }
    if (bank && (!lobOk || lob.slack - bank.slack < P.raumBandeVorteil)) {
      const bk = bank.bk;
      return { to: c.m.id, bank: bank.side, target: bk.aim, meet: bk.meet, T: bk.T, u: bk.u, el: 1.5, back: -0.3 * bk.u / b.r, slack: bank.slack, flach: true, raum: true };
    }
    if (lobOk) {
      return { to: c.m.id, bank: 0, target: lob.meet, meet: lob.meet, T: lob.T, u: lob.u, el: lob.el, back: hochBack(P), chip: true, hoch: true, hArr: lob.hArr, apex: lob.apex,
        side: lob.side, curve: lob.curve, dirH: lob.dir, slack: lob.slack, raum: true };
    }
  }
  return null;
}

// Peter 09.12. (vorwaerts, K2; src/sim/vorwaerts.js): liegt kein Mitspieler vorne anspielbar, spielt der Kick-Knopf in der gegnerischen
// Hälfte die Bande nach vorne in den eigenen Lauf, sonst die Flanke in den freien Raum vor dem Tor (der Schuss davor, die Megaferse danach
// entscheidet player.kick). Sicher = Zeitreserve ≥ hochSicher (Gegner auf der Bahn) und der Empfänger klar vor jedem Gegner am Treffpunkt;
// sonst die sicherere der beiden mit unsicher = true. Plan mit vorErsatz = 'bande' | 'flanke' oder null.
const laufZeit = (P, o, x, z, r) => { // wie planRaum: Antritt aus dem Stand ~0,4 s länger
  const d = Math.hypot(x - o.x, z - o.z), v0 = d > 0.1 ? clamp(((x - o.x) * (o.vx || 0) + (z - o.z) * (o.vz || 0)) / d / P.vTop, 0, 1) : 1;
  return 0.15 + Math.max(0, d - r) / (0.9 * P.vTop) + 0.4 * (1 - v0);
};
const gegnerZeit = (game, team, x, z, tw = 0) => { // (tw: so viel später kommt der Tormann – er verlässt erst sein Tor)
  let t = 9;
  for (const o of game.players) if (o.team !== team) t = Math.min(t, laufZeit(game.P, o, x, z, 0.6) + 0.15 + (game.rules.keeper[o.team] === o.id ? tw : 0));
  return t;
};
export function planVorBande(game, pl, from, y0 = Math.max(game.ball.r, game.ball.p.y), need = game.P.vorSicher) {
  const P = game.P, cage = game.cage, R = game.rules, v = game.vor(pl.team), b = game.ball;
  if (y0 >= 0.4) return null; // (flach über die Bande nur vom Boden)
  let best = null;
  for (const L of [4.5, 6, 3.5]) {
    const tx = clamp(from[0] + v * L, -cage.hx + 1.5, cage.hx - 1.5), tz = clamp(from[1] * 0.8, -cage.hz + 1.2, cage.hz - 1.2);
    if (R.inBox(1 - pl.team, tx, tz, 0.3) || !vorOk(game, pl, from, [tx, tz], 2)) continue;
    for (const side of [1, -1]) {
      const bk = leadBank(P, cage, from, [tx, tz], [0, 0], side, 0.8); // (zu sich selbst: kommt langsamer an, ~3,6 m/s)
      if (!bk) continue;
      const tm = laufZeit(P, pl, tx, tz, 0.3);
      if (tm > bk.T + 0.6) continue; // (der Ball rollt langsam weiter in den Lauf – etwas später ist gut)
      // (der gegnerische Tormann zählt nur im Wettlauf zum Treffpunkt – mit 0,4 s Verzug, er verlässt erst sein Tor)
      const slack = Math.min(bankSlack(game, pl.team, from, bk, R.keeper[1 - pl.team]), gegnerZeit(game, pl.team, tx, tz, 0.4) - Math.max(tm, bk.T));
      if (!best || slack > best.slack) best = { bk, side, slack };
    }
  }
  if (!best) return null;
  const bk = best.bk;
  return { to: pl.id, bank: best.side, target: bk.aim, meet: bk.meet, T: bk.T, u: bk.u, el: 1.5, back: -0.3 * bk.u / b.r, slack: best.slack, flach: true,
    vorErsatz: 'bande', unsicher: best.slack < need };
}
// (Nacharbeit 10.12.: eigene Zeitreserve vorSicherFl – gemessen gingen diese Flanken mit 0,06–0,1 s Reserve zu 56 % an den Gegner)
export function planVorFlanke(game, pl, from, y0 = Math.max(game.ball.r, game.ball.p.y), maxU = 26 * Math.max(1, game.P.passtempo), need = game.P.vorSicherFl ?? game.P.vorSicher) {
  const P = game.P, R = game.rules, v = game.vor(pl.team), gx = v * game.cage.hx;
  const mates = game.players.filter((m) => m.team === pl.team && m.id !== pl.id && m.id !== R.keeper[pl.team] && m.hand.mode === 'none');
  const cands = [];
  for (const d of [4, 5.5, 7, 8.5]) for (const z of [0, -1.8, 1.8, -3.6, 3.6]) {
    const qx = gx - v * d;
    if (R.inBox(1 - pl.team, qx, z, 0.3) || Math.hypot(qx - from[0], z - from[1]) < 3 || !vorOk(game, pl, from, [qx, z], 2)) continue;
    let m = null, tm = 9;
    for (const o of mates) { const t = laufZeit(P, o, qx, z, 0); if (t < tm) { tm = t; m = o; } }
    const marg = gegnerZeit(game, pl.team, qx, z) - tm;
    cands.push({ q: [qx, z], m, tm, marg, h: 1.5 * clamp(marg, -1, 1.2) - 0.08 * Math.abs(z) - 0.05 * Math.abs(d - 5.5) });
  }
  cands.sort((x, y) => y.h - x.h);
  const still = (cage0, r0) => [r0[0], r0[1]];
  let best = null;
  for (const c of cands.slice(0, P.raumVersuche)) {
    const zu = c.m && c.marg >= P.raumFrei; // (ein Mitspieler kommt klar vor dem Gegner hin – er ist der Empfänger)
    const lob = bestLob(game, pl, from, { x: c.q[0], z: c.q[1], vx: 0, vz: 0 }, still, { y0, maxU, tMin: zu ? c.tm - P.raumSpaet : 0 });
    if (!lob) continue;
    const slack = Math.min(lob.slack, c.marg);
    if (!best || slack > best.slack) best = { c, lob, slack, zu };
    if (slack >= need) break;
  }
  if (!best) return null;
  const L = best.lob;
  return { to: best.zu ? best.c.m.id : -1, bank: 0, target: L.meet, meet: L.meet, T: L.T, u: L.u, el: L.el, back: hochBack(P), chip: true, hoch: true, hArr: L.hArr,
    apex: L.apex, side: L.side, curve: L.curve, dirH: L.dir, slack: best.slack, vorErsatz: 'flanke', unsicher: best.slack < need };
}
export function planVorErsatz(game, pl, opts, from) {
  const P = game.P, y0 = opts.y0 ?? Math.max(game.ball.r, game.ball.p.y);
  const bd = planVorBande(game, pl, from, y0);
  if (bd && !bd.unsicher) return bd;
  const fl = planVorFlanke(game, pl, from, y0, opts.maxU ?? 26 * Math.max(1, P.passtempo));
  if (fl && !fl.unsicher) return fl;
  return bd && fl ? (bd.slack >= fl.slack ? bd : fl) : bd || fl;
}

// Peter 22.11. („kick button soll aus dem Mittelfeld mehr flanken und hoch passen anstatt aufs Tor pfeffern“, mfflanke) zusammen mit
// Peter 09.12. (vorwaerts K2), Nacharbeit vorZone: Kick-Knopf in der gegnerischen Hälfte mit dem Ball im Mittelfeld (≥ mfX m vor der
// Grundlinie) – erst flanken, dann Bande, zuletzt schießen (der Schuss entscheidet player.kick, wenn hier nichts sicher ist):
//  (1) Flanke/hoher Pass zu einem Mitspieler, dessen Treffpunkt vorne liegt (planHoch: erst in Stick-Richtung, dann jeder),
//  (2) Flanke in den freien Raum, in den ein Mitspieler läuft (planRaum, hoch über die Gegner; dann planVorFlanke vor das Tor),
//  (3) Bande nach vorne – zu einem Mitspieler (planVorBandeMit) bzw. in den eigenen Lauf (planVorBande),
// je nur mit Zeitreserve ≥ vorSicher (freier Weg; die Flanke vor das Tor ≥ vorSicherFl). Keins sicher → null. vorZone 0 = Ersatzfolge wie
// beim Bau von Teil K (Schuss zuerst).
export const mfZone = (game, pl, from, vs = vorStufe(game, pl, from)) => vorFormen(game, pl, vs) && !!game.P.vorZone && !!game.P.mfflanke
  && !!game.P.hochpass && Math.abs(game.vor(pl.team) * game.cage.hx - from[0]) >= game.P.mfX;
// Bandenpass nach vorne zu einem Mitspieler (Treffpunkt beim Empfänger vorne, beide Teilstrecken mit Zeitreserve ≥ vorSicher)
function planVorBandeMit(game, pl, from, y0, need) {
  const P = game.P, cage = game.cage, b = game.ball;
  if (y0 >= 0.4) return null; // (flach über die Bande nur vom Boden)
  let best = null;
  for (const c of passCandidates(game, pl, [game.vor(pl.team), 0], from, 180)) {
    if (!c.bank || c.virtual) continue;
    const bk = leadBank(P, cage, from, [c.x, c.z], [c.vx || 0, c.vz || 0], c.bank);
    if (!bk || !vorOk(game, pl, from, bk.meet, 2)) continue;
    const sl = bankSlack(game, pl.team, from, bk);
    if (sl >= need && (!best || sl > best.slack)) best = { c, bk, slack: sl };
  }
  if (!best) return null;
  const bk = best.bk;
  return { to: best.c.id, bank: best.c.bank, target: bk.aim, meet: bk.meet, T: bk.T, u: bk.u, el: 1.5, back: -0.3 * bk.u / b.r, slack: best.slack, flach: true };
}
function planVorMf(game, pl, opts, ad, from) {
  const P = game.P, y0 = opts.y0 ?? Math.max(game.ball.r, game.ball.p.y), maxU = opts.maxU ?? 26 * Math.max(1, P.passtempo);
  const stick = !!(opts.aim || opts.stick), frei = { ...opts, aim: null, stick: null, prefer: null }, vorn = [game.vor(pl.team), 0];
  const fertig = (p, stufe) => Object.assign(p, { vorMf: stufe });
  // (1) Flanke zum Mitspieler vorne
  let p = planHoch(game, pl, opts, ad, from);
  if (p && !p.unsicher) return fertig(p, 1);
  if (stick) { p = planHoch(game, pl, frei, vorn, from); if (p && !p.unsicher) return fertig(p, 1); }
  // (2) Flanke in den freien Raum, in den ein Mitspieler läuft
  if (P.passraum) {
    p = planRaum(game, pl, opts, ad, from) || (stick ? planRaum(game, pl, frei, vorn, from) : null);
    if (p) return fertig(p, 2);
  }
  p = planVorFlanke(game, pl, from, y0, maxU);
  if (p && !p.unsicher) return fertig(p, 2);
  // (3) Bande nach vorne: zum Mitspieler, sonst in den eigenen Lauf
  p = planVorBandeMit(game, pl, from, y0, P.vorSicher);
  if (p) return fertig(p, 3);
  p = planVorBande(game, pl, from, y0);
  if (p && !p.unsicher) return fertig(p, 3);
  return null;
}
// für einKnopfArt (akro.js): gibt es im Mittelfeld eine sichere Flanke bzw. Bande nach vorne? (Plan oder null; nur in der Zone)
export function vorMfPlan(game, pl, stick = null) {
  const b = game.ball, from = [b.p.x, b.p.z];
  if (!mfZone(game, pl, from)) return null;
  const a = stick || [Math.cos(pl.face), Math.sin(pl.face)], al = Math.hypot(a[0], a[1]) || 1;
  return planVorMf(game, pl, { stick, power: null }, [a[0] / al, a[1] / al], from);
}

// Kompletter Pass-Plan. opts: mode 'std' (flach) | 'var' (hoch), power (null = Auto-Stärke), stick [x,z]|null,
// to (fester Empfänger, Bots), aim (Richtung überschreiben), noiseMul
// Karriere (Peter 27.12.2026): Der Pass-Wert des Tiers ändert die Schärfe seiner Pässe. Ohne Kader (pl.wt null) bitgleich wie bisher.
export function planPass(game, pl, opts = {}) {
  const P = game.P, f = pl.wt ? pl.wt.scharf : 1; if (f === 1) return planPassRoh(game, pl, opts);
  const t = P.passtempo; P.passtempo = t * f; P.passtempoGrund = t; // (Drall und Lupfer-Tabelle bleiben beim Grundtempo, hochpass.js)
  try { return planPassRoh(game, pl, opts); } finally { P.passtempo = t; delete P.passtempoGrund; }
}
function planPassRoh(game, pl, opts = {}) {
  const P = game.P, cage = game.cage, b = game.ball;
  const from = [b.p.x, b.p.z];
  const fx = Math.cos(pl.face), fz = Math.sin(pl.face);
  const aim = opts.aim || opts.stick || [fx, fz];
  const al = Math.hypot(aim[0], aim[1]) || 1;
  const ad = [aim[0] / al, aim[1] / al];
  // (Challenges behalten den flachen Pass: Bandenpass, Doppelpass usw. sind dafür gebaut, die Bestwerte bleiben vergleichbar)
  const hoch = P.hochpass && !opts.flach && opts.power == null && !game.challenge;
  const chip = opts.mode === 'var' || hoch;
  const power = opts.power;
  let cand = null, freeD = null;
  let plan;
  // Peter 09.12. (vorwaerts): Ball in der gegnerischen Hälfte → K1 (kein Treffpunkt in der eigenen Hälfte) bzw. K2 (nur nach vorne; der
  // Mensch mit dem Kick-Knopf nur Flanke oder Bande). K2: zeigt der Stick nach hinten und liegt dort (±70°) kein erlaubtes Ziel, zählt er
  // nicht – gespielt wird nach vorne wie ohne Stick (zurückdribbeln bleibt möglich)
  const vs = vorStufe(game, pl, from), formen = vorFormen(game, pl, vs);
  if (vs === 2 && opts.to == null && (opts.aim || opts.stick) && game.vor(pl.team) * ad[0] < 0 && !passCandidates(game, pl, ad, from, 70).length) {
    opts = { ...opts, aim: null, stick: null }; ad[0] = game.vor(pl.team); ad[1] = 0;
  }
  // n14 (passraum): Pass-Knopf (kein fester Empfänger) → Steilpass in den freien Raum Richtung Tor, sonst wie 0.10.0
  // (vorwaerts K2, opts.nurErsatz: player.kick – kein sicherer Pass nach vorne, gleich Bande bzw. Flanke vors Tor)
  const nurErsatz = vs === 2 && opts.nurErsatz;
  // (Peter 22.11. + 09.12., vorZone: Ball im Mittelfeld → erst Flanke zum Mitspieler, Flanke in den Raum, Bande nach vorne – nur sicher;
  // nichts sicher → unten der Ersatz, unsicher → player.kick schießt)
  const mf = hoch && !nurErsatz && opts.to == null && mfZone(game, pl, from, vs);
  if (mf) plan = planVorMf(game, pl, opts, ad, from);
  if (hoch && P.passraum && opts.to == null && !nurErsatz && !mf) plan = planRaum(game, pl, opts, ad, from);
  if (hoch && !plan && !nurErsatz && !mf) plan = planHoch(game, pl, opts, ad, from);
  if (plan) { /* n11: hoher (bzw. sicherer flacher) Pass steht */ }
  else if (opts.to != null && opts.to >= 0) {
    const m = game.players[opts.to];
    cand = { id: m.id, x: m.x, z: m.z, vx: m.vx, vz: m.vz, bank: 0 };
  } else if (!formen) {
    cand = P.passfix ? pickReceiver(game, pl, ad, from, opts.prefer, !!(opts.aim || opts.stick)) : passCandidates(game, pl, ad, from)[0] || null;
    // Nacht 2e: zeigt der Stick (ohne Mitspieler im Kegel) aufs eigene Tor, geht der Pass zum nächstbesten Mitspieler im
    // erweiterten Kegel (±70°) oder seitlich in den freien Raum – nie aufs eigene Tor zu
    if (!cand && ownGoalRisk(game, pl, from, ad, power == null ? P.passFree : 18)) {
      // (n8 Richtungstreue mit Stick: kein Ausweichen auf Mitspieler bis ±70° – die Suche nahm dabei sogar Bandenpässe in jedem
      // Winkel, gemessen 127° neben dem Stick; stattdessen unten kürzer in Stick-Richtung bzw. höchstens passTreue° gedreht)
      const treu = P.passTreue > 0 && !!(opts.aim || opts.stick);
      cand = treu ? null : passCandidates(game, pl, ad, from, 70)[0] || null;
      // n8 Richtungstreue: erst kürzer in Stick-Richtung (bis 3 m), dann um höchstens passTreue° drehen – erst dann wie bisher
      let kurz = 0;
      if (!cand && P.passTreue > 0 && power == null) {
        for (let D = P.passFree - 1; D >= 3 && !kurz; D -= 1) if (!ownGoalRisk(game, pl, from, ad, D)) kurz = D;
        const a0 = Math.atan2(ad[1], ad[0]);
        for (let k = 1; k * 10 <= P.passTreue && !kurz; k++) for (const sg of [1, -1]) {
          const d = [Math.cos(a0 + sg * k * 10 * DEG), Math.sin(a0 + sg * k * 10 * DEG)];
          if (!kurz && !ownGoalRisk(game, pl, from, d, P.passFree)) { ad[0] = d[0]; ad[1] = d[1]; kurz = P.passFree; }
        }
      }
      if (kurz) freeD = kurz;
      else if (!cand) {
        const a0 = Math.atan2(ad[1], ad[0]);
        for (let k = 1; k <= 18; k++) {
          const opt = [1, -1].map((sg) => [Math.cos(a0 + sg * k * 10 * DEG), Math.sin(a0 + sg * k * 10 * DEG)]).filter((d) => !ownGoalRisk(game, pl, from, d, power == null ? P.passFree : 18));
          if (opt.length) { opt.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); ad[0] = opt[0][0]; ad[1] = opt[0][1]; break; }
        }
      }
    }
  }
  // (vorwaerts K2, formen: kein ungeprüfter Chip/Bandenpass zum Kandidaten bzw. festen Empfänger – planRaum/planHoch haben jeden Empfänger
  // vorne mit Zeitreserve geprüft; gemessen kamen die kurzen Lupfer in der Ecke so beim Gegner an)
  if (!plan && cand && !formen) {
    const r0 = [cand.x, cand.z], rv = [cand.vx || 0, cand.vz || 0];
    if (cand.bank && !chip) {
      const bk = leadBank(P, cage, from, r0, rv, cand.bank);
      if (bk && (!vs || vorOk(game, pl, from, bk.meet, vs))) plan = { to: cand.id, bank: cand.bank, target: bk.aim, meet: bk.meet, T: bk.T, u: bk.u, el: 1.5, back: -0.3 * bk.u / b.r, virtual: !!cand.virtual };
    }
    if (!plan && chip) {
      const c = leadChip(P, cage, from, r0, rv, { speedMul: power == null ? 1 : 0.9 + 0.3 * power });
      if (!vs || vorOk(game, pl, from, c.meet, vs)) plan = { to: cand.id, bank: 0, target: c.meet, meet: c.meet, T: c.T, u: c.u, el: c.el, back: chipBack(P), chip: true, apex: c.apex, virtual: !!cand.virtual };
    } else if (!plan) {
      // n8 Richtungstreue (Mensch mit Stick): Treffpunkt im Laufweg höchstens passTreue° neben dem Stick; geht das nicht, zum
      // Mitspieler, wo er jetzt steht (wenn der dort liegt) – sonst in den freien Raum in Stick-Richtung (cand = null unten)
      const treu = (opts.aim || opts.stick) && opts.to == null && P.passTreue > 0 && P.treueVorhalt > 0 && !cand.virtual;
      let f = leadFlat(P, cage, from, r0, rv, { speedMul: power == null ? 1 : 0.8 + 0.7 * power, ...(treu ? { aim: ad, maxDev: P.passTreue } : {}) });
      if (!f && treu) {
        const dx = r0[0] - from[0], dz = r0[1] - from[1], D = Math.hypot(dx, dz) || 1;
        if ((dx * ad[0] + dz * ad[1]) / D >= Math.cos(P.passTreue * DEG)) f = leadFlat(P, cage, from, r0, [0, 0], { speedMul: power == null ? 1 : 0.8 + 0.7 * power });
      }
      if (f && (!vs || vorOk(game, pl, from, f.meet, vs))) plan = { to: cand.id, bank: 0, target: f.meet, meet: f.meet, T: f.T, u: f.u, el: 1.5, back: -0.3 * f.u / b.r, vArr: f.vArr, virtual: !!cand.virtual };
    }
  }
  // Peter 09.12. (vorwaerts, K2): kein Ziel vorne → Bande nach vorne in den eigenen Lauf, sonst Flanke in den freien Raum vor dem Tor
  // (nicht für einen festen Empfänger – der fällt weg, vorSperre unten)
  if (!plan && vs === 2 && !(opts.to != null && opts.to >= 0)) plan = planVorErsatz(game, pl, opts, from);
  // Peter 11.12. abends (opts.eckFlanke, player.kick): neben dem Tor die Flanke vor das Tor auch ohne volle Zeitreserve – lieber die
  // knappe Flanke als der Schuss aus dem spitzen Winkel (Bande nur, wenn es keine Flanke gibt)
  if (opts.eckFlanke && vs === 2 && plan?.unsicher && plan.vorErsatz !== 'flanke') {
    const fl = planVorFlanke(game, pl, from, opts.y0 ?? Math.max(b.r, b.p.y));
    if (fl) plan = fl;
  }
  if (opts.eckFlanke && plan?.unsicher && (plan.vorErsatz === 'flanke' || plan.vorErsatz === 'bande') && plan.slack >= P.eckSicher) { plan.unsicher = false; plan.eckFlanke = true; }
  if (!plan) {
    // freier Raum in Zielrichtung: Tipp 7 m, Halten 4 … 18 m
    let D = freeD ?? (power == null ? P.passFree : 4 + 14 * power);
    if (vs === 2) { // (K2 ohne Bande/Flanke: Richtung Tormitte bis vor den Torraum – der Kick-Knopf schießt dann ohnehin, player.kick)
      const gx = game.vor(pl.team) * cage.hx, dx = gx - from[0], dz = -from[1], dl = Math.hypot(dx, dz) || 1;
      ad[0] = dx / dl; ad[1] = dz / dl; D = clamp(dl - P.torraum - 0.5, 2, D);
    } else if (vs) { // Peter 09.12. (vorwaerts, K1): Ziel nicht hinter der Mittellinie – kürzer (bis 3 m), sonst quer zur Feldmitte
      const v = game.vor(pl.team), zur = -v * ad[0];
      if (zur > 0 && v * (from[0] + ad[0] * D) < 0) {
        const Dm = v * from[0] / zur - 0.2;
        if (Dm >= 3) D = Dm;
        else { ad[0] = 0; ad[1] = from[1] > 0.5 ? -1 : from[1] < -0.5 ? 1 : ad[1] >= 0 ? 1 : -1; }
      }
    }
    const tx = from[0] + ad[0] * D, tz = from[1] + ad[1] * D;
    if (chip) {
      const el = chipElev(P, D), u = chipSpeedFor(P, el, D) ?? 18;
      plan = { to: -1, bank: 0, target: [tx, tz], meet: [tx, tz], T: chipTime(P, el, u), u, el, back: chipBack(P), chip: true };
    } else {
      let lo = 1, hi = 24; // kommt mit ~1,8 m/s an
      for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; const t = passTimeTo(P, m, D); if (!Number.isFinite(t) || passSpeedAt(P, m, t) < 1.8) lo = m; else hi = m; }
      const u = (lo + hi) / 2;
      plan = { to: -1, bank: 0, target: [tx, tz], meet: [tx, tz], T: passTimeTo(P, u, D), u, el: 1.5, back: -0.3 * u / b.r };
    }
    if (vs === 2) { plan.vorErsatz = 'raum'; plan.unsicher = true; }
  }
  // (vorwaerts: der feste Empfänger fiel wegen der Regel weg – Bots behalten dann den Ball, player.kick)
  if (vs && opts.to != null && opts.to >= 0 && plan.to !== opts.to) plan.vorSperre = true;
  // Technik nach Lage (Winkel Blickrichtung ↔ Passrichtung, Ball am Standbein)
  const kx = plan.target[0] - from[0], kz = plan.target[1] - from[1], kl = Math.hypot(kx, kz) || 1;
  const ang = Math.acos(clamp((kx * fx + kz * fz) / kl, -1, 1)) / DEG;
  const bd = Math.hypot(b.p.x - pl.x, b.p.z - pl.z);
  // Peter 31.12.2026 (Rist vertauscht): Fuß nach Balllage, Innen-/Außenrist danach, zu welcher Seite der Ball weggeht. ristfix 0 = 0.48
  const rechts = (-kx * fz + kz * fx) / kl, bs = -(b.p.x - pl.x) * fz + (b.p.z - pl.z) * fx; let foot = P.ristfix ? passFuss(rechts, bs, pl.strong || 1) : 0;
  const lage = () => (foot ? passSeite(passTechnique(ang, bd, P), rechts, foot) : passTechnique(ang, bd, P));
  let tech = chip ? 'chip' : lage();
  if (plan.flach) tech = lage();
  else if (hoch) { // n11: Technik des hohen Passes nach Lage – Lupfer (Innenseite), Außenrist, Hacke (kurz), mit Effet Kurvenpass
    const t0 = lage();
    tech = t0 === 'ferse' && plan.u <= 8.5 ? 'ferse' : t0 === 'aussen' && plan.u <= 18 ? 'aussen' : plan.curve ? 'kurve' : 'lupfer';
    if (foot && tech === 'kurve' && plan.side && Math.sign(plan.side) !== foot) { if (plan.u <= 18) tech = 'aussen'; else foot = -foot; } // Drall passt zum Fuß
  }
  const props = PASS_PROPS[tech] || PASS_PROPS.chip;
  // (n14: hohe Lupfer/Kurvenpässe dürfen mit passtempo schneller sein – ihre Bahn ist mit diesem Tempo gelöst)
  const maxSp = plan.hoch && (tech === 'lupfer' || tech === 'kurve') ? props.maxSpeed * Math.max(1, P.passtempo) : props.maxSpeed;
  if (plan.u > maxSp) plan.u = maxSp; // Hacke: höchstens ~8 m
  // Nacht 2e (passfix): Streuung der Tipp-Pässe kleiner (Grundwert passNoise statt 1,1°, Sprint × 1,3 statt × 1,6) – gemessen
  // lag die Abweichung Vorschau ↔ Abflug bei p90 2–6°, bei 10 m bis 1 m neben dem Laufweg
  let noise = (P.passfix ? P.passNoise : 1.1) * props.noise * (pl.sprinting ? (P.passfix ? 1.3 : 1.6) : 1) * (opts.noiseMul ?? 1) * (pl.wt && game.human === pl.id ? pl.wt.pass : 1);
  if (chip && ang > P.passHackeDeg && tech !== 'ferse') noise *= 2.5; // Chip über die Schulter: selten und ungenau
  plan.dir = plan.dirH || [kx / kl, kz / kl];
  Object.assign(plan, { kind: 'pass', mode: chip && !plan.flach ? 'var' : 'std', tech, ang, ...(foot && tech !== 'ferse' ? { foot } : null), noiseDeg: noise, power, elRad: plan.el * DEG, speed: plan.u });
  if (plan.flach) plan.chip = false;
  return plan;
}
