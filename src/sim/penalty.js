// Penalty-Schießen bei Unentschieden (Wunsch 09.12.2026, Peter: „Bandenkick: bei unentschieden eishockey-artiges penalty shootout mit
// anlauf von der Mittellinie“ und „Sollte auch trainierbar sein“). Ohne DOM, deterministisch aus dem Zufallsgenerator des Spiels.
// Ein Modul für Spiel und Training (kein zweiter Code-Weg):
//   penaltyStand(versuche, opts)          reine Entscheidungslogik: Tabelle der Versuche → läuft / entschieden (Sieger) / Los
//   schuetzenFolge(game, team, tormann)   Reihenfolge der Schützen: die Feldspieler der Reihe nach, der Tormann zuletzt, dann von vorn
//   PenaltyVersuch                        ein Anlauf von der Mittellinie: Aufstellung, Ansage, Freigabe, Eingaben (Bots, Mensch),
//                                         eigener Takt (nur Schütze und Tormann bewegen sich), Ende mit Grund
//   PenaltySchiessen                      Ablauf im Spiel (Rules.phase 'penalty'): abwechselnd, Runden, Sudden Death, Los, Ereignisse
// Die Übungen `penalty` und `tw_penalty` (challenges.js) spielen ihre Anläufe mit PenaltyVersuch im selben Takt (Game.stepChallenge →
// Challenge.takt), das Spiel über Game.stepMatch → PenaltySchiessen.takt.
// Ereignisse: penalty_start {beginnt}, penalty_versuch {team, player, runde, nr}, penalty_frei {team, player}, penalty_ergebnis {team,
// player, tor, grund, runde, nr}; am Schluss das `end` des Spiels (Rules.finish) mit winner und pen: [a, b]. Penalty-Tore sind KEIN
// `goal` (sonst greifen Jubel, Anstoß, Wiederholung und Zählung des Spiels).
import { EMPTY_INPUT } from './player.js';
import { goalSide, outOfCage } from './world.js';
import { Ball } from './ball.js';
import { keeperLevel } from './bots.js';

const DT = 1 / 120; // Spieltakt wie step.js (nicht importiert: step.js → rules.js → penalty.js wäre ein Import-Kreis)
const DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Heber über den herausgekommenen Tormann: Abflugwinkel aus der Parabel durch zwei Punkte (ueber m vor dem Ball hK m hoch, an der
// Torlinie hG m hoch), das Tempo mit der echten Ballphysik nachgestellt (Halbierung; ohne Flatterball, 2 U/s Rückdrall wie beim Lupfer)
// → {speed, elev (°), spinBack} oder null
export function heberPlan(game, from, ziel, ueber, hK = 2.7, hG = 1.2) {
  const P = game.P, dx = ziel[0] - from[0], dz = ziel[1] - from[1], D = Math.hypot(dx, dz);
  if (D < 3) return null;
  const dk = clamp(ueber, 1.0, D - 1.2), q = dk * D * (D - dk);
  const a = (hK * D * D - hG * dk * dk) / q, c = (hK * D - hG * dk) / q;
  if (!(c > 0)) return null;
  const th = Math.atan(a), v0 = Math.sqrt(P.g / (2 * c)) / Math.cos(th), ux = dx / D, uz = dz / D, back = 2 * 2 * Math.PI;
  const PP = { ...P, knuckleF30: 0 };
  const hoehe = (v) => { // Höhe beim Erreichen der Torlinie (−1: vorher gelandet)
    const b = new Ball(PP);
    b.place(from[0], b.r, from[1]);
    const ce = Math.cos(th);
    b.v.set(ux * v * ce, v * Math.sin(th), uz * v * ce); b.w.set(-uz * back, 0, ux * back); b.p.y = b.r + 0.002; b.contact = false;
    for (let i = 0; i < 300; i++) {
      b.step(1 / 120, game.cage);
      if ((b.p.x - from[0]) * ux + (b.p.z - from[1]) * uz >= D - 0.25) return b.p.y; // (kurz vor der Linie: über der Latte prallt er vom Netz ab)
      if (b.p.y <= b.r + 0.01 && b.v.y <= 0) return -1;
    }
    return -1;
  };
  let lo = v0 * 0.8, hi = v0 * 1.5;
  for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (hoehe(m) < hG) lo = m; else hi = m; }
  return { speed: (lo + hi) / 2, elev: th / DEG, spinBack: back };
}

// Ereignisse, mit denen ein Spieler den Ball berührt (Fuß, Kopf, Körper, Grätsche)
const BERUEHRT = new Set(['touch', 'kick', 'control', 'body', 'air', 'notkick', 'tackle', 'befreiung']);
// … dazu beim Tormann die Hände
const HAENDE = new Set(['parry', 'catch', 'block']);

// Kurztexte der Gründe (Anzeige, Übungen)
export const GRUND_TEXT = { tor: 'Tor!', gehalten: 'Gehalten!', abgewehrt: 'Abgewehrt!', pfosten: 'Pfosten!', vorbei: 'Vorbei', aus: 'Aus', zeit: 'Zeit um', nachschuss: 'Nachschuss – zählt nicht' };

// ---------------- Entscheidung (reine Funktion) ----------------
// versuche = [{team, tor}, …] in Schuss-Reihenfolge (abwechselnd, `beginnt` zuerst). Erst `runden` Runden (je Mannschaft ein Versuch je
// Runde); steht der Sieger vorzeitig fest (die andere Mannschaft kann nicht mehr gleichziehen), ist Schluss. Danach paarweise (Sudden Death):
// entschieden, sobald nach gleich vielen Versuchen ein Unterschied besteht. Nach `max` Runden Gleichstand → status 'los' (der Aufrufer
// lost mit dem Zufallsgenerator des Spiels).
// → { status: 'laeuft' | 'entschieden' | 'los', sieger: −1|0|1, tore: [a, b], schuesse: [a, b], runde (des nächsten Versuchs), naechstes
//     (Mannschaft des nächsten Versuchs), sudden (nächster Versuch im Sudden Death) }
export function penaltyStand(versuche, { runden = 3, max = 12, beginnt = 0 } = {}) {
  const tore = [0, 0], n = [0, 0];
  for (const v of versuche) { n[v.team]++; if (v.tor) tore[v.team]++; }
  const R = Math.max(runden, n[0], n[1]);           // so viele Versuche hat jede Mannschaft mindestens
  let sieger = -1;
  if (tore[0] > tore[1] + (R - n[1])) sieger = 0;
  else if (tore[1] > tore[0] + (R - n[0])) sieger = 1;
  const status = sieger >= 0 ? 'entschieden' : n[0] === n[1] && n[0] >= max ? 'los' : 'laeuft';
  const k = versuche.length;
  return { status, sieger, tore, schuesse: n, runde: Math.floor(k / 2) + 1, naechstes: k % 2 === 0 ? beginnt : 1 - beginnt, sudden: Math.floor(k / 2) >= runden };
}

// Schützen einer Mannschaft: die Feldspieler in ihrer Reihenfolge, der Tormann erst, wenn alle Feldspieler dran waren – dann von vorn
export function schuetzenFolge(game, team, tormann) {
  const feld = game.players.filter((p) => p.team === team && p.id !== tormann).map((p) => p.id);
  return tormann >= 0 ? [...feld, tormann] : feld;
}

// ---------------- Ein Versuch: Anlauf von der Mittellinie ----------------
// Ball auf dem Mittelpunkt, der Schütze penAbstand m dahinter in der eigenen Hälfte (Blick zum Tor), der Tormann der anderen Mannschaft
// in seinem Torraum; alle anderen stehen an der fernen Längsbande auf Höhe der Mittellinie (jede Mannschaft in ihrer Hälfte) und werden
// nicht bewegt – sie berühren weder Ball noch Spieler. Phasen: 'ansage' (penAnsage s, alles steht) → 'frei' (Schütze und Tormann spielen,
// höchstens penZeit s) → 'ende' (Ergebnis steht fest; der Ball rollt aus, alle stehen).
// Ende: Tor (auch vom Pfosten, vom Tormann oder über die Bande) · Tormann hält den Ball fest · Ball im Aus · Zeit um · der Ball geht nach
// Schuss oder Tormann-Berührung laut Vorausrechnung nicht mehr ins Tor (penWeg s lang) · Nachschuss: der Schütze berührt den Ball noch
// einmal, nachdem der Tormann dran war oder nach seinem Schuss Pfosten oder Bande.
export class PenaltyVersuch {
  // team = schießende Mannschaft; schuetze, tormann = Spieler-Index; mensch = Mannschaft des Menschen (−1: keiner);
  // tormaenner = [Tormann Orange, Tormann Blau] (Spiel: „letzte Hand“ bleibt fest), sonst bleibt Rules.keeper wie es ist
  constructor(game, { team, schuetze, tormann, runde = 1, nr = 1, mensch = -1, tormaenner = null } = {}) {
    this.g = game; this.team = team; this.schuetze = schuetze; this.tormann = tormann;
    this.runde = runde; this.nr = nr; this.mensch = mensch; this.tormaenner = tormaenner;
    this.s = game.vor(team);                     // Tor des Schützen bei x = s·hx (2. Halbzeit: nach dem Seitenwechsel)
    this.phase = 'ansage'; this.t = 0; this.tFrei = 0;
    this.ende = null;                            // {tor, grund, t}
    this.geschossen = false; this.schussTech = null;
    this.abpraller = false;                      // Tormann war dran bzw. nach dem Schuss Pfosten/Bande → kein Nachschuss mehr
    this.kpDran = false; this.pfosten = false;
    this.neinSeit = -1; this.rein = true; this.pruefN = 0;
    this.aktiv = [schuetze, tormann];
    this.plaetze = [];
    this.aufstellen();
  }

  aufstellen() {
    const g = this.g, P = g.P, b = g.ball, cage = g.cage, s = this.s, R = g.match ? g.rules : null;
    b.place(0, b.r, 0); b.held = -1;
    const sp = g.players[this.schuetze], kp = g.players[this.tormann];
    sp.place(-s * P.penAbstand, 0, s > 0 ? 0 : Math.PI);
    kp.place(s * (cage.hx - 0.9), 0, s > 0 ? Math.PI : 0);
    for (const p of [sp, kp]) { p.resetHands(); p.catchCd = -1; p.block = 0; p.direktAuf = null; p.touchCd = 0; p.kickT = 99; p.holdT = 0; }
    // Alle anderen: an der fernen Längsbande (Kamera quer steht bei +z) auf Höhe der Mittellinie, Blick aufs Feld
    const zB = -(cage.hz - 0.5), face = Math.PI / 2, k = [0, 0];
    this.plaetze = [];
    for (const p of g.players) {
      if (p.id === this.schuetze || p.id === this.tormann) continue;
      const n = k[p.team]++, x = -g.vor(p.team) * (1.0 + 0.85 * n);
      p.place(x, zB, face); p.resetHands(); p.block = 0;
      this.plaetze.push({ p, x, z: zB, face });
    }
    // Zustand eines neuen Balls
    g.lastTouch = -1; g.lastTouchT = g.t; g.passTo = -1; g.passPlan = null; g.perfekt = null; g.lastPass = null; g.abstoss = null; g.abstossSchuss = null;
    g.nd = null; g.recvLatch = null; g.recvHold = null; g.ueberrascht = null;
    if (R) {
      R.clearBackPass(); R.lastDeflect = -1; R.lastPlay = -1;
      if (this.tormaenner) { R.keeper[0] = this.tormaenner[0]; R.keeper[1] = this.tormaenner[1]; }
      R.keeper[1 - this.team] = this.tormann;
    }
    if (g.bots) {
      for (const i of this.aktiv) { const br = g.bots.brain[i]; br.gg = null; br.wall = null; br.stall = null; br.next = g.t; br.shotSeen = -1; br.diveUsed = false; br.diveWant = 0; }
      const hb = g.bots.humanBrain; hb.shotSeen = -1; hb.diveUsed = false; hb.diveWant = 0; hb.idleT = 0;
    }
    // Mensch: steuert den Schützen seiner Mannschaft bzw. seinen Tormann (automatischer Wechsel)
    if (g.human >= 0 && this.mensch >= 0) g.setHuman(this.team === this.mensch ? this.schuetze : this.tormann);
  }

  // Eingaben aller Spieler für diesen Takt (inputs[g.human] = Eingabe des Menschen wie in Game.stepMatch, sonst Bots)
  eingaben(inputs = []) {
    const g = this.g, n = g.players.length, ins = this._ins || (this._ins = []);
    ins.length = n;
    for (let i = 0; i < n; i++) ins[i] = EMPTY_INPUT;
    if (this.phase !== 'frei') return ins;
    if (g.bots) g.bots.update();
    // (Spiel wie Game.stepMatch: ohne Eingabe des Menschen spielen die Bots; Training wie Game.stepChallenge: der Mensch steht dann still)
    const sp = this.schuetze, kp = this.tormann, h = g.human, hin = h >= 0 ? inputs[h] || (g.challenge ? EMPTY_INPUT : null) : null;
    ins[sp] = sp === h && hin ? (g.kinderStick(g.humanInput(hin)) || EMPTY_INPUT) : g.bots ? this.botSchuetze(sp) : EMPTY_INPUT;
    ins[kp] = kp === h && hin ? this.menschImTor(hin) : g.bots ? g.bots.keeperInput(kp) : EMPTY_INPUT;
    return ins;
  }

  // Bot-Schütze: die vorhandene Angriffslogik (Bots.attackInput: dribbeln, ausweichen, Schuss mit automatischem Ziel über Player.kickAt)
  // und je Versuch eine Variante aus dem Zufallsgenerator des Spiels, damit es abwechslungsreich wird (Anteile penDistanz, penUmspielen,
  // penHeber in params.js, Rest 'direkt' = wie im Spiel):
  //   'distanz'    Schuss aus der Distanz, sobald der Ball am Fuß dist m vor dem Tor ist
  //   'umspielen'  bis vor den Tormann laufen, dann seitlich an ihm vorbei (kein Schuss vorher) und ins leere Tor
  //   'heber'      warten, bis der Tormann herauskommt, dann Lupfer über ihn (Heber, Tempo mit der echten Ballphysik nachgestellt)
  botSchuetze(i) {
    const g = this.g, P = g.P, B = g.bots, pl = g.players[i], b = g.ball, s = this.s;
    const inp = B.attackInput(i);
    if (!this.plan) {
      const R = g.rng, r = R.next(), d = P.penDistanz, u = d + P.penUmspielen, h = u + P.penHeber;
      this.plan = r < d ? { art: 'distanz', dist: 5.5 + 2.5 * R.next() } : r < u ? { art: 'umspielen', seite: R.next() < 0.5 ? -1 : 1, ab: 2.2 + 1.0 * R.next(), weit: 1.5 + 0.6 * R.next() } : r < h ? { art: 'heber', fehler: clamp(0.15 * R.gauss(), -0.25, 0.25) } : { art: 'direkt' };
      this.plan.z0 = (R.next() - 0.5) * 2.6; // Anlauf-Spur: so weit seitlich erreicht er 6,5 m vor dem Tor
    }
    const A = this.plan, L = B.Lv(pl);
    // Richtung zum Punkt (tx, tz), höchstens 0,6 rad neben der Richtung zum Ball (sonst läuft er vom Ball weg)
    const lenke = (tx, tz, m) => {
      let a = Math.atan2(tz - pl.z, tx - pl.x);
      const ab = Math.atan2(b.p.z - pl.z, b.p.x - pl.x);
      let dd = a - ab; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI;
      if (Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 0.35) a = ab + clamp(dd, -0.6, 0.6);
      inp.mx = Math.cos(a) * m; inp.mz = Math.sin(a) * m;
    };
    // nach dem Schuss (oder wenn der Tormann dran war) gibt es nichts mehr zu tun (kein Nachschuss): auslaufen, nicht dem Ball nach
    if (this.geschossen || this.abpraller) { if (!pl.pending) { inp.mx *= 0.15; inp.mz *= 0.15; inp.sprint = false; } return inp; }
    const kp = g.players[this.tormann], gx = s * g.cage.hx;
    const amFuss = b.held < 0 && b.p.y < 0.5 && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.0 && g.lastTouch === i;
    const dTor = Math.hypot(gx - b.p.x, b.p.z), dK = Math.hypot(kp.x - b.p.x, kp.z - b.p.z), raus = Math.abs(gx - kp.x);
    // Anlauf auf der eigenen Spur (alle Varianten), solange der Ball noch weit vor dem Tor ist
    if (amFuss && s * (gx - b.p.x) > 7 && !(pl.pending && pl.pending.kind === 'shot')) lenke(gx - s * 6.5, A.z0, 0.9);
    if (A.art === 'direkt') return inp;
    const schuss = () => { if (!(pl.pending && pl.pending.kind === 'shot')) { pl.kickAt({ kind: 'shot', auto: true, mode: g.rng.next() < 0.4 ? 'var' : 'std', power: Math.min(1, 0.75 + L.shotPow + 0.25 * g.rng.next()), noise: L.aimNoise, skill: L.skill }); pl.pending.pen = true; } };
    const keinSchuss = () => { if (pl.pending && pl.pending.kind === 'shot' && !pl.pending.pen) pl.pending = null; };
    if (A.art === 'distanz') { if (amFuss && dTor <= A.dist) schuss(); return inp; }
    if (A.art === 'heber') {
      keinSchuss();
      if (amFuss && raus >= 2.0 && dK >= 2.2 && dK <= 5 && !(pl.pending && pl.pending.pen)) {
        const z = clamp(kp.z * -0.4, -0.8, 0.8), plan = heberPlan(g, [b.p.x, b.p.z], [gx, z], dK);
        if (plan) { pl.kickAt({ kind: 'shot', target: [gx, z, 1.2], technique: 'heber', speed: plan.speed * (1 + A.fehler), elev: plan.elev, spinBack: plan.spinBack, noise: L.aimNoise * 0.6 }); pl.pending.pen = true; }
      } else if (amFuss && dTor < 4.5) schuss(); // Tormann blieb drin: aus der Nähe normal schießen
      return inp;
    }
    // 'umspielen': erst vor dem Tormann (≤ 3,6 m) seitlich an ihm vorbei, dabei kein Schuss; vorbei → ins Tor
    if (!A.vorbei && amFuss && (Math.abs(pl.z - kp.z) > 1.5 || s * (pl.x - kp.x) > -0.4)) A.vorbei = true;
    if (A.vorbei) { if (amFuss) schuss(); return inp; }
    keinSchuss();
    if (dK < A.ab || dTor < 5) lenke(kp.x - s * 0.3, clamp(kp.z + A.seite * A.weit, -g.cage.gw - 1.2, g.cage.gw + 1.2), 0.85);
    return inp;
  }

  // Mensch im Tor: Knöpfe wie in den Torwart-Übungen (Hechten, Fangen). Im Spiel hält dazu der Auto-Torwart (Nacht 2c), wenn der Mensch
  // nichts tut – der Stick gewinnt, ein Knopfdruck gilt zusätzlich. Im Training (wie die anderen Torwart-Übungen) nur die Knöpfe.
  menschImTor(hin) {
    const g = this.g, h = g.kinderStick(g.humanInput(hin)) || EMPTY_INPUT;
    if (g.challenge || !g.P.autoTorwart || !g.bots) return h;
    const out = g.bots.humanKeeper(this.tormann, h, g.P.penTormann > 0 ? keeperLevel(g.P, g.P.penTormann) : undefined);
    if (h.dive) { out.dive = true; out.diveX = h.diveX; out.diveZ = h.diveZ; out.diveT = undefined; out.diveSp = undefined; }
    if (h.hand) out.hand = true;
    return out;
  }

  // Ein Takt (DT s): Ansage → nichts bewegt sich; sonst Schütze und Tormann wie im Spiel (Player.step, Hände, Nachdrall, Ball, Körper,
  // Heber-Stolpern), die anderen bleiben an ihren Plätzen
  takt(ins) {
    const g = this.g, b = g.ball, R = g.rules, P = g.P;
    this.t += DT;
    if (this.phase === 'ansage') {
      b.place(0, b.r, 0); b.held = -1;
      if (this.t >= P.penAnsage - 1e-9) { this.phase = 'frei'; this.tFrei = 0; g.events.push({ type: 'penalty_frei', team: this.team, player: this.schuetze }); }
      return;
    }
    if (this.phase === 'frei') this.tFrei += DT;
    const off = g.tick % 2;
    for (let k = 0; k < 2; k++) { const i = this.aktiv[(k + off) % 2]; g.players[i].step(DT, ins[i] || EMPTY_INPUT, g); }
    R.hands(DT, (i) => ins[i] || EMPTY_INPUT);
    g.nachdrall(ins);
    if (b.held >= 0) R.carry(); else b.step(DT, g.cage);
    if (g.nd) g.ndHit();
    g.separate();
    for (const z of this.plaetze) { const p = z.p; p.x = z.x; p.z = z.z; p.vx = 0; p.vz = 0; p.speed = 0; p.face = z.face; }
    g.numerics();
    R.chipCheck();
    if (this.phase === 'frei') this.pruefen();
  }

  pruefen() {
    const g = this.g, b = g.ball, P = g.P, sp = this.schuetze, kp = this.tormann;
    const gs = goalSide(g.cage, b.p, b.r);
    if (gs) { this.schluss(gs === this.s, gs === this.s ? 'tor' : 'vorbei'); return; }
    if (b.held >= 0) { this.schluss(false, 'gehalten'); return; }
    if (outOfCage(g.cage, b.p)) { this.schluss(false, 'aus'); return; }
    let spT = false, kpT = false, kontakt = '';
    for (const e of g.events) {
      if (e.player === sp && BERUEHRT.has(e.type)) spT = true;
      if (e.player === kp && (BERUEHRT.has(e.type) || HAENDE.has(e.type))) kpT = true;
      if (e.type === 'kick' && e.player === sp && e.kind === 'shot' && !this.geschossen) { this.geschossen = true; this.schussTech = e.tech || null; }
      if (e.type === 'post') kontakt = 'pfosten';
      else if ((e.type === 'board' || e.type === 'net' || e.type === 'gummi') && !kontakt) kontakt = 'bande';
    }
    if (g.lastTouchT === g.t) { if (g.lastTouch === sp) spT = true; else if (g.lastTouch === kp) kpT = true; }
    // Kein Nachschuss: nach Tormann bzw. nach dem Schuss an Pfosten oder Bande darf der Schütze den Ball nicht mehr berühren
    if (this.abpraller && spT) { this.schluss(false, 'nachschuss'); return; }
    if (kpT) { this.abpraller = true; this.kpDran = true; }
    if (kontakt && this.geschossen) { this.abpraller = true; if (kontakt === 'pfosten') this.pfosten = true; }
    // Nach Schuss oder Parade: geht der Ball noch ins Tor? (Vorausrechnung alle 0,05 s; penWeg s lang „nein“ → vorbei, nicht die
    // volle Zeit abwarten)
    if ((this.geschossen || this.abpraller) && this.pruefN++ % 6 === 0) {
      const r = this.reinSim();
      this.rein = r === 'rein';
      // (fliegt er laut Vorausrechnung aus dem Käfig, wird das Aus abgewartet – Grund „Aus“ statt „vorbei“)
      if (r !== 'nein') this.neinSeit = -1; else if (this.neinSeit < 0) this.neinSeit = this.tFrei;
    }
    const weg = this.kpDran ? 'abgewehrt' : this.pfosten ? 'pfosten' : 'vorbei';
    if (this.neinSeit >= 0 && this.tFrei - this.neinSeit >= P.penWeg - 1e-9) { this.schluss(false, weg); return; }
    if (this.tFrei >= P.penZeit - 1e-9) {
      // Zeit um – außer der Ball ist nach Schuss/Parade gerade auf dem Weg ins Tor (höchstens penNachlauf s)
      const unterwegs = (this.geschossen || this.abpraller) && this.rein && this.tFrei < P.penZeit + P.penNachlauf;
      if (!unterwegs) this.schluss(false, 'zeit');
    }
  }

  // Geht der Ball ohne weitere Berührung (noch) ins Tor? Kopie mit der echten Ballphysik im Käfig (ohne Spieler, ohne Flatterball),
  // höchstens 2,5 s → 'rein' | 'aus' (verlässt den Käfig) | 'nein'. Knapp ist auch 'rein' (Ball kommt bis 0,35 m an die Torlinie
  // zwischen die Pfosten), damit nichts zu früh endet.
  reinSim() {
    const g = this.g, b0 = g.ball, cage = g.cage, s = this.s;
    if (b0.held >= 0) return 'nein';
    const b = new Ball(this._P || (this._P = { ...g.P, knuckleF30: 0 }));
    b.p.copy(b0.p); b.v.copy(b0.v); b.w.copy(b0.w); b.contact = b0.contact;
    const nah = (p) => s * p.x > cage.hx - 0.35 && Math.abs(p.z) < cage.gw + 0.3 && p.y < cage.gH + 0.25;
    if (nah(b.p)) return 'rein';
    for (let i = 0; i < 150; i++) {
      b.step(1 / 60, cage);
      if (nah(b.p)) return 'rein';
      if (outOfCage(cage, b.p)) return 'aus';
      if (b.contact && b.v.len() < 0.05) return 'nein';
    }
    return 'nein';
  }

  schluss(tor, grund) {
    if (this.ende) return;
    this.ende = { tor, grund, t: this.tFrei };
    this.phase = 'ende';
    this.g.events.push({ type: 'penalty_ergebnis', team: this.team, player: this.schuetze, tor, grund, runde: this.runde, nr: this.nr, tech: this.schussTech });
  }

  ansagen() { this.g.events.push({ type: 'penalty_versuch', team: this.team, player: this.schuetze, runde: this.runde, nr: this.nr }); }

  view() {
    const P = this.g.P;
    return { team: this.team, schuetze: this.schuetze, tormann: this.tormann, runde: this.runde, nr: this.nr, phase: this.phase, s: this.s,
      rest: this.phase === 'frei' ? Math.max(0, P.penZeit - this.tFrei) : this.phase === 'ansage' ? P.penZeit : 0, tFrei: this.tFrei, ende: this.ende ? { ...this.ende } : null };
  }
}

// ---------------- Ablauf im Spiel ----------------
// Start (Rules.startPenalty, Gleichstand nach der 2. Halbzeit): wer beginnt, bestimmt der Zufallsgenerator des Spiels. Tormann jeder
// Mannschaft = ihr erster Spieler (der Anstoß-Tormann). Phasen: 'start' (penStart s Banner, Aufstellung steht) → je Versuch 'versuch'
// (Ansage + Anlauf) → 'pause' (penPause s Ergebnis) → nächster Versuch oder Schluss (Rules.finish: end mit winner und pen).
// Während des Penalty-Schießens: keine Uhr, kein Seitenwechsel, keine Sonderregeln, keine Müdigkeit (Rules.tire), keine Tor-Wiederholung
// (es gibt kein `goal`).
export class PenaltySchiessen {
  constructor(game) {
    const g = game, P = g.P, R = g.rules;
    this.g = g;
    this.runden = Math.max(1, Math.round(P.penRunden));
    this.max = Math.max(this.runden, Math.round(P.penMax));
    this.beginnt = g.rng.next() < 0.5 ? 0 : 1;
    this.tormaenner = [0, 1].map((t) => { const p = g.players.find((q) => q.team === t); return p ? p.id : -1; });
    this.folge = [0, 1].map((t) => schuetzenFolge(g, t, this.tormaenner[t]));
    this.versuche = []; this.tore = [0, 0]; this.sieger = -1; this.los = false;
    this.v = null; this.phase = 'start'; this.phaseT = 0;
    this.mensch = g.human >= 0 && g.players[g.human] ? g.players[g.human].team : -1;
    R.energy = [100, 100];
    // keine Sonderregeln: was gerade sichtbar lief (Stern, Goldener Ball, Bandentor), endet wie beim Abpfiff (sonderregeln.js)
    const S = g.sonder;
    if (S) { S.stern = null; S.gold = null; S.bande = null; S.bonus = [null, null]; }
    g.events.push({ type: 'penalty_start', beginnt: this.beginnt });
  }

  stand() { return penaltyStand(this.versuche, { runden: this.runden, max: this.max, beginnt: this.beginnt }); }

  naechster() {
    const g = this.g, st = this.stand(), team = st.naechstes;
    const n = this.versuche.filter((v) => v.team === team).length, folge = this.folge[team];
    // Tormann-Stufe der Bots im Penalty (penTormann); schießt der Mensch, die (leichtere) Stufe penTormannMensch
    const P = g.P, stufe = team === this.mensch && P.penTormannMensch > 0 ? P.penTormannMensch : P.penTormann;
    if (g.bots && stufe > 0) {
      const kp = this.tormaenner[1 - team]; g.bots.K[1 - team] = keeperLevel(P, stufe);
      // Karriere (Peter 28.12.2026, keine Remis mehr): die Werte des eigenen Tiers gingen vor, nur der Gegner bekam die feste Stufe. Beim Zuschauen
      // gewann die eigene Mannschaft dadurch nur 4 von 120 Penalty-Schießen. Jetzt halten beide Tormänner gleich gut, wie im Freundschaftsspiel
      if (g.bots.Kp && g.bots.Kp[kp]) g.bots.Kp[kp] = g.bots.K[1 - team];
    }
    this.v = new PenaltyVersuch(g, { team, schuetze: folge[n % folge.length], tormann: this.tormaenner[1 - team], runde: st.runde, nr: this.versuche.length + 1, mensch: this.mensch, tormaenner: this.tormaenner });
  }

  takt(inputs) {
    const g = this.g, P = g.P;
    this.phaseT += DT;
    if (this.phase === 'start') {
      if (!this.v) this.naechster();
      if (this.phaseT >= P.penStart - 1e-9) { this.phase = 'versuch'; this.phaseT = 0; this.v.ansagen(); }
      return;
    }
    const V = this.v;
    if (this.phase === 'versuch') {
      V.takt(V.eingaben(inputs));
      if (V.ende) {
        this.versuche.push({ team: V.team, player: V.schuetze, tor: V.ende.tor, grund: V.ende.grund, runde: V.runde, t: V.ende.t });
        if (V.ende.tor) this.tore[V.team]++;
        this.phase = 'pause'; this.phaseT = 0;
      }
      return;
    }
    if (this.phase === 'pause') {
      V.takt(V.eingaben());
      if (this.phaseT >= (P.penGold && V.ende && V.ende.tor ? Math.max(P.penPause, P.penPauseTor) : P.penPause) - 1e-9) {
        const st = this.stand();
        if (st.status === 'laeuft') { this.naechster(); this.phase = 'versuch'; this.phaseT = 0; this.v.ansagen(); }
        else {
          this.los = st.status === 'los';
          this.sieger = this.los ? (g.rng.next() < 0.5 ? 0 : 1) : st.sieger;
          this.phase = 'ende';
          g.rules.finish();
        }
      }
    }
  }

  snapshot() {
    const st = this.stand();
    return { phase: this.phase, beginnt: this.beginnt, runden: this.runden, max: this.max, tore: [...this.tore], sieger: this.sieger, los: this.los,
      runde: st.runde, sudden: st.sudden, naechstes: st.naechstes, tormaenner: [...this.tormaenner],
      versuche: this.versuche.map((v) => ({ team: v.team, player: v.player, tor: v.tor, grund: v.grund, runde: v.runde })),
      versuch: this.v ? this.v.view() : null };
  }
}
