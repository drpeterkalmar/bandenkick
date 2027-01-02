// Bots (Utility-KI, ohne DOM). Rollen je Mannschaft wechseln dynamisch:
//   eigener Ball:  Ballführer · Anspielstation · Absicherung (= „letzte Hand“, hinterster Spieler)
//   Gegner-Ball:   Angreifer (presst) · Decker · Absicherung
// Der Ballführer bewertet Schuss, Pass, Bandenpass (auch zu sich selbst), Dribbeln und Befreien über Nutzwerte
// und spielt über die Schuss-/Pass-API des Spielers (Player.kickAt). Bandenpass: Zielpunkt an der Bande aus
// der gemessenen Abprall-Kennzahl der echten Ballphysik (Bande + Rollspin + Effet), einmal beim Start gemessen.
// Stärken ?bots=1…3: Reaktion, Tempo, Streuung, Fangsicherheit, Fehlerquote.
import { passSpeedFor } from './player.js';
import { passScharf } from './kickplan.js';
import { bankRatio } from './kickplan.js';
import { shotFeatures, shotQuality } from './shot.js';
import { planAir, airPassSlack } from './air.js';
import { planPass } from './pass.js';
import { vorStufe, vorOk } from './vorwaerts.js';
import { eckZone, mitteZone } from './akro.js';
import { Taktik } from './taktik.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// nachdrall (n7 E2): Anteil der Schüsse mit Nachdrall vom Tormann weg
// Peter 26.12. („bau verschiedene schwierigkeitslevel … ein“): 0 = Kuschelig, 4 = Weltklasse; 1–3 unverändert (Namen: taktik.js STUFEN)
export const LEVELS = {
  0: { react: 0.5, think: 0.46, speed: 0.74, noise: 3.2, shotNoise: 5.4, aimNoise: 1.4, keeperReact: 0.42, airTry: 0.3, shotPow: -0.12, skill: 0.85, catchSkill: 0.15, fumble: 0.5, err: 0.5, shootMax: 9.5, keeperMove: 0.75, dive: 0.45, tackle: 1.8, minXg: 0.05, slide: 0.08, nachdrall: 0 },
  1: { react: 0.36, think: 0.36, speed: 0.8, noise: 2.4, shotNoise: 4.4, aimNoise: 1.1, keeperReact: 0.34, airTry: 0.45, shotPow: -0.05, skill: 1.0, catchSkill: 0.3, fumble: 0.35, err: 0.35, shootMax: 11, keeperMove: 0.8, dive: 0.6, tackle: 1.4, minXg: 0.05, slide: 0.2, nachdrall: 0.05 },
  2: { react: 0.16, think: 0.2, speed: 0.88, noise: 1.3, shotNoise: 3.0, aimNoise: 0.85, keeperReact: 0.26, airTry: 0.5, shotPow: 0, skill: 1.15, catchSkill: 0.8, fumble: 0.12, err: 0.12, shootMax: 13, keeperMove: 0.95, dive: 0.9, tackle: 1.0, minXg: 0.06, slide: 0.3, nachdrall: 0.15 },
  3: { react: 0.1, think: 0.1, speed: 0.95, noise: 0.7, shotNoise: 2.1, aimNoise: 0.5, keeperReact: 0.19, airTry: 0.65, shotPow: 0.1, skill: 1.5, catchSkill: 1.0, fumble: 0.03, err: 0.04, shootMax: 13, keeperMove: 1.0, dive: 1.0, tackle: 0.85, minXg: 0.07, slide: 0.45, nachdrall: 0.3 },
  4: { react: 0.06, think: 0.08, speed: 1, noise: 0.4, shotNoise: 1.1, aimNoise: 0.35, keeperReact: 0.15, airTry: 0.75, shotPow: 0.2, skill: 1.8, catchSkill: 1.0, fumble: 0.01, err: 0.01, shootMax: 14, keeperMove: 1.0, dive: 1.0, tackle: 0.75, minXg: 0.05, slide: 0.55, nachdrall: 0.4 },
};
// Tormann-Stufen (Nacht 2c, Peter: „Cpu goalie ist zu stark“): getrennt von den Feldspielern, Regler ?tormann=1…3
// (auch Zwischenwerte, z. B. 1.5; 0 = wie die Mannschaft ?bots=). Bis Nacht 2b hingen die Werte an LEVELS
// (keeperReact 0,34/0,26/0,19 s, catchSkill 0,3/0,8/1,0, fumble 0,35/0,12/0,03, dive 0,6/0,9/1,0,
// Tempo speed·keeperMove 0,64/0,84/0,95) – gemessen 33 / 14 / 17 % Tore je Schuss (20 Spiele, Schützen Stufe 2).
//   react      s Reaktionszeit auf einen Schuss
//   rest       s, die davon höchstens übrig bleiben, wenn der Stürmer vor dem Schuss den Ball aufs Tor geführt hat (params.js tw11Rest)
//   catchSkill, fumble   Fangsicherheit, Anteil der Bälle, die er nur abwehrt (> 9 m/s)
//   dive       Anteil der vollen Hecht-Weite, in der er sich noch wirft
//   run, move  Sprinttempo (Anteil) für die Hecht-Entscheidung, Lauftempo (speedCap) – gemessen: ein flinker Tormann
//              kassiert im Spiel mehr (läuft öfter heraus und steht falsch), der schwache ist deshalb der eilige
//   diveReach  Anteil der Hand-Reichweite im Hechtsprung (P.diveReach)
//   catchRel   m/s: härtere Bälle nur abwehren (null = P.catchMaxRel wie bisher)
//   tip        Anteil am Rand der Reichweite, in dem er den Ball nur mit den Fingerspitzen erwischt (abgefälscht)
//   posErr     m Stellungsfehler (seitlich, je Ball neu gewürfelt)
//   reach      Anteil der Hand-Reichweite im Stand (P.catchReach)
//   raus       n7 E1: Anteil des Wegs beim Herauslaufen (1 gegen 1), gemessen so gewählt, dass 1 gegen 1 je Stufe 30–60 % vereitelt
//   kond       n7 E1: Müdigkeit je Parade × kond (gute Tormänner haben mehr Kondition)
export const KEEPER_LEVELS = {
  0: { react: 0.3, rest: 0, catchSkill: 0.15, fumble: 0.5, dive: 0.45, run: 0.74, move: 0.84, diveReach: 0.65, catchRel: 13, tip: 0.6, posErr: 0.45, reach: 0.66, raus: 0.7, kond: 1.5 },
  1: { react: 0.2, rest: 0.05, catchSkill: 0.3, fumble: 0.35, dive: 0.6, run: 0.8, move: 0.86, diveReach: 0.75, catchRel: 15, tip: 0.5, posErr: 0.3, reach: 0.74, raus: 0.8, kond: 1.25 },
  2: { react: 0.08, rest: 0.03, catchSkill: 0.6, fumble: 0.15, dive: 0.8, run: 0.88, move: 0.78, diveReach: 0.85, catchRel: 17, tip: 0.33, posErr: 0.28, reach: 0.85, raus: 0.4, kond: 1 },
  3: { react: 0.06, rest: 0.04, catchSkill: 0.85, fumble: 0.06, dive: 0.95, run: 0.95, move: 0.8, diveReach: 0.95, catchRel: 22, tip: 0.15, posErr: 0.12, reach: 0.97, raus: 0.25, kond: 0.6 },
  4: { react: 0.05, rest: 0.03, catchSkill: 0.92, fumble: 0.04, dive: 1, run: 1, move: 0.85, diveReach: 1, catchRel: 25, tip: 0.1, posErr: 0.08, reach: 1, raus: 0.25, kond: 0.5 },
};
// Auto-Torwart des Menschen (Nacht 2c: Fangen und Hechten ohne Knöpfe) = Tormann der alten Stufe 2 (Nacht 2b)
export const HUMAN_KEEPER = { react: 0.1, rest: 0.04, catchSkill: 0.8, fumble: 0.12, dive: 0.9, run: 0.88, move: 0.836, diveReach: 1, catchRel: null, tip: 0, posErr: 0, reach: 1, raus: 0.5, kond: 1 };
// Tormann-Werte für eine Mannschaft der Stufe `teamLevel` (P.tormann > 0 übersteuert, Zwischenwerte linear)
// Feldspieler auf einer Stufe 0…4; Zwischenstufen (Training in der Karriere, Peter 26.12.) mischen die beiden Nachbarn
export function feldLevel(l) {
  const k = clamp(+l, 0, 4), u = Math.floor(k), a = LEVELS[u];
  if (u === k) return a;
  const b = LEVELS[u + 1], o = {};
  for (const n in a) o[n] = typeof a[n] === 'number' ? a[n] + (b[n] - a[n]) * (k - u) : a[n];
  return o;
}
// lo/hi: Grenzen der Stufe – Aufholboost und Übungen bleiben bei 1…3, nur die Stufen 0 und 4 selbst gehen darüber hinaus
export function keeperLevel(P, teamLevel, lo = 1, hi = 3) {
  const k = clamp(P.tormann > 0 ? P.tormann : teamLevel, lo, hi);
  const a = KEEPER_LEVELS[Math.floor(k)], c = KEEPER_LEVELS[Math.ceil(k)], f = k - Math.floor(k);
  const out = {};
  for (const key in a) out[key] = a[key] == null ? null : a[key] + (c[key] - a[key]) * f;
  return out;
}
const NP = 41, PDT = 0.05; // Ballvorhersage: 2 s in 0,05-s-Schritten

// Abprall-Kennzahl an der Längsbande: siehe kickplan.js (auch vom Pass-Planer benutzt)
export { bankRatio };

export class Bots {
  constructor(game, level = 2, levels = null, stile = null, torLevels = null) {
    this.g = game;
    const lv = (t) => feldLevel(levels ? levels[t] : level);
    this.taktik = stile && (stile[0] || stile[1]) ? new Taktik(stile) : null; // null = Spiel wie ohne Stile (bitgleich)
    this.stufen = levels ? [+levels[0], +levels[1]] : [+level, +level]; // auch Zwischenstufen (Vereine 0…4)
    this.L = [lv(0), lv(1)];
    this.K = [0, 1].map((t) => keeperLevel(game.P, torLevels ? torLevels[t] : levels ? levels[t] : level, 0, 4));
    this.Lp = this.Kp = null; // Karriere (Peter 27.12.): Werte je Tier (werte.js), sonst gilt die Stufe der Mannschaft
    this.humanBrain = { shotSeen: -1, diveUsed: false, catchRoll: 1, throwAt: -1, idleT: 0, posErr: 0 };
    this.px = new Float32Array(NP); this.py = new Float32Array(NP); this.pz = new Float32Array(NP);
    this.auf = null; // Aufbau nach dem Anstoß (Peter 26.12.)
    this.brain = game.players.map((p) => ({
      role: 'support', roleT: 0, next: (p.id * 0.037) % 0.2, dribX: 0, dribZ: 0, shotSeen: -1, diveUsed: false,
      catchRoll: 1, throwAt: -1, lastRole: '', wall: null,
    }));
    this.inp = game.players.map(() => ({ mx: 0, mz: 0, sprint: false, pass: false, shootHeld: false, shootRelease: false, cx: 0, cy: 0, aim: false, aimX: 0, aimZ: 0, hand: false, dive: false, throw: false, punt: false, autoCatch: false, catchSkill: 1, fumble: false, speedCap: 1 }));
    this.ttb = game.players.map(() => ({ t: 9, x: 0, z: 0 }));
    this.owner = -1; this.ownerTeam = -1;
    this.bank = bankRatio(game.P, game.cage, 0);
    this.stats = { shots: 0, passes: 0, chips: 0, banks: 0, selfWall: 0, clears: 0, dives: 0, throws: 0, air: 0, tackles: 0 };
  }

  Lv(pl) { return (this.Lp && this.Lp[pl.id]) || this.L[pl.team]; }
  Kv(pl) { return (this.Kp && this.Kp[pl.id]) || this.K[pl.team]; }

  // ---------- einmal je Takt: Vorhersage, Zeit zum Ball, Ballbesitz, Rollen ----------
  // Spielstil einer Mannschaft im laufenden Spiel ändern (Pausemenü)
  stilSetzen(team, id) { if (!this.taktik) this.taktik = new Taktik([null, null]); return this.taktik.setze(team, id); }
  stilVon(team) { return (this.taktik && this.taktik.stil[team]) || 'ausgewogen'; }

  update() {
    const g = this.g, b = g.ball, P = g.P;
    this.predict();
    // n8 Etappe 2 (Peter 26.10.: „Pässe gehen irgendwohin“): Pass lesen braucht Zeit. Spielt ein Gegner den Ball (Pass, Schuss,
    // Befreiung), laufen die Feld-Bots noch L.react·passLesen s (Stufe 1/2/3: 0,36/0,16/0,1 s) auf die alte Bahn des Balls und
    // reagieren erst dann auf die neue – vorher lasen sie jeden Pass im selben Takt (mit 7 m/s fingen sie Pässe im Lauf ab).
    const kk = g.lastTouch >= 0 ? g.players[g.lastTouch] : null;
    if (P.passLesen > 0 && kk && kk.kickT === 0 && !kk.selfKick && this.prevBall) {
      if (!this.oldX) { this.oldX = new Float32Array(NP); this.oldY = new Float32Array(NP); this.oldZ = new Float32Array(NP); }
      this.predict(this.prevBall, this.oldX, this.oldY, this.oldZ);
      this.oldT = g.t; this.oldTeam = kk.team;
    }
    const alt = this.oldX && this.oldTeam != null && b.held < 0 && g.lastTouch >= 0 && g.players[g.lastTouch].team === this.oldTeam ? g.t - this.oldT : 99;
    const kw = alt < 99 ? g.players[g.lastTouch].wt : null; // Karriere (Peter 27.12.): den Pass eines guten Passgebers lesen die Gegner später
    for (const p of g.players) {
      const L = this.Lv(p);
      this.ttb[p.id] = p.team !== this.oldTeam && alt < L.react * P.passLesen + (kw ? P.kaderLesen * kw.lese : 0) && p.id !== g.rules.keeper[p.team]
        ? this.timeToBall(p, L, this.oldX, this.oldY, this.oldZ, Math.min(NP - 1, Math.round(alt / PDT)))
        : this.timeToBall(p, L);
    }
    this.prevBall = { p: { x: b.p.x, y: b.p.y, z: b.p.z }, v: { x: b.held >= 0 ? 0 : b.v.x, y: b.held >= 0 ? 0 : b.v.y, z: b.held >= 0 ? 0 : b.v.z } };
    let owner = -1;
    this.flight = P.passfix ? this.passInFlight() : -1;
    if (b.held >= 0) owner = b.held;
    else if (g.lastTouch >= 0 && g.t - g.lastTouchT < 2.5 && this.flight < 0) { // (Nacht 2e: Pass unterwegs → niemand führt)
      const p = g.players[g.lastTouch];
      const d = Math.hypot(b.p.x - p.x, b.p.z - p.z), rel = Math.hypot(b.v.x - p.vx, b.v.z - p.vz);
      if (d < 2.4 && rel < 4.5 && b.p.y < 0.7) owner = p.id;
    }
    this.owner = owner; this.ownerTeam = owner >= 0 ? g.players[owner].team : -1;
    if (this.taktik) this.taktik.takt(g.t, this.ownerTeam, g.score, g.rules.golden ? 0 : clamp(1 - g.rules.clock / (2 * g.rules.halfLen), 0, 1));
    // n7 E3 #7: neuer Pass zu einem Mitspieler → der Passgeber prüft „Geben und Gehen“
    const lp = g.lastPass;
    if (P.gebengehen && lp && lp.t !== this.passSeen) {
      this.passSeen = lp.t;
      if (lp.to >= 0 && lp.to !== lp.from && lp.from !== g.rules.keeper[g.players[lp.from].team]) this.brain[lp.from].gg = { t0: lp.t, to: lp.to, next: lp.t, run: null };
    }
    for (let team = 0; team < 2; team++) this.roles(team);
    void P;
  }

  // Nacht 2e: Ist gerade ein Pass zu einem Mitspieler unterwegs? → Empfänger-Id, sonst -1. Gemessen spielte nach einem weichen
  // Pass (z. B. beim Anstoß) in 22 % der Bot-Pässe der Passgeber selbst den Ball als Nächster: er galt weiter als Ballführer.
  passInFlight() {
    const g = this.g, b = g.ball, lt = g.lastTouch, pp = g.passPlan;
    if (b.held >= 0 || lt < 0) return -1;
    // Pass in den Laufweg (Plan, auch vom Menschen – nach dem Wechsel zum Empfänger ist passTo schon zurückgesetzt)
    if (pp && pp.to >= 0 && lt === pp.from && g.t < pp.t + 1.0 && g.players[pp.to] && g.players[pp.to].team === g.players[lt].team) return pp.to;
    const to = g.passTo; // sonst Pass mit festem Ziel (Anstoß, Bande, Bots)
    if (to < 0 || lt === to || !g.players[to] || g.players[to].team !== g.players[lt].team || g.t - g.lastTouchT > 2.0) return -1;
    return to;
  }

  // st = {p, v} (Ballzustand) und Ziel-Felder (n8: auch für die „alte“ Bahn vor einem Pass, siehe update)
  predict(st = null, ox = this.px, oy = this.py, oz = this.pz) {
    const g = this.g, b = st || g.ball, P = g.P, cage = g.cage, r = P.ballR;
    let x = b.p.x, y = b.p.y, z = b.p.z, vx = b.v.x, vy = b.v.y, vz = b.v.z;
    if (!st && b.held >= 0) { vx = vy = vz = 0; }
    const hx = cage.hx - r, hz = cage.hz - r;
    for (let k = 0; k < NP; k++) {
      ox[k] = x; oy[k] = y; oz[k] = z;
      const h = PDT;
      if (y > r + 0.02 || vy > 0.4) {
        vy -= P.g * h;
        const s = Math.hypot(vx, vy, vz), dr = Math.max(0, 1 - 0.012 * s * h);
        vx *= dr; vy *= dr; vz *= dr;
        x += vx * h; y += vy * h; z += vz * h;
        if (y < r) { y = r; if (vy < -1) { vy = -vy * 0.6; vx *= 0.8; vz *= 0.8; } else vy = 0; }
      } else {
        const s = Math.hypot(vx, vz), dec = (P.turfRoll0 + P.turfRoll1 * s + 0.004 * s * s) * h;
        const f = s > dec ? (s - dec) / s : 0;
        vx *= f; vz *= f; x += vx * h; z += vz * h; y = r; vy = 0;
      }
      if (Math.abs(x) > hx && !(Math.abs(z) < cage.gw && y < cage.gH)) { x = Math.sign(x) * hx; vx = -vx * P.boardEn; }
      if (Math.abs(z) > hz) { z = Math.sign(z) * hz; vz = -vz * P.boardEn; }
    }
  }

  // W2212 (Peter 22.12., params.js botTempo): Lauftempo-Anteil der Feldspieler-Bots – im echten Spiel mindestens botTempo (1 = so schnell
  // wie der Mensch), auch wenn die Aufholen-Regel Blau schwächer stellt. Training/Tests ohne Sonderregeln: Wert der Stufe wie bisher.
  tempo(L) { return this.g.sonder ? Math.max(L.speed, this.g.P.botTempo) : L.speed; }
  // Traben ohne Eile (P.trab); mit dem Gold-Boost (W2212, goldBoostTrab) laufen sie stattdessen voll – sonst kam der Boost bei Bots kaum an
  trab(pl) { const P = this.g.P, w = this.g.sonder ? this.g.sonder.gbW(pl.team) * P.goldBoostTrab : 0; return P.trab + (1 - P.trab) * w; }

  // Frühester Zeitpunkt, zu dem der Spieler den (vorhergesagten) Ball am Fuß haben kann
  // (n8: k0 = Versatz in der alten Bahn, die vor k0·PDT s begann)
  timeToBall(p, L, px = this.px, py = this.py, pz = this.pz, k0 = 0) {
    const vmax = this.g.P.vTop * this.tempo(L) * p.gbLauf; // (W2212: gleiches Tempo wie der Mensch; W2012: Gold-Boost)
    for (let k = k0; k < NP; k++) {
      if (py[k] > 1.0) continue;
      const t = (k - k0) * PDT;
      const d = Math.hypot(px[k] - p.x, pz[k] - p.z) - 0.5;
      if (vmax * Math.max(0, t - 0.12) + 0.4 * Math.min(t, 0.3) * p.speed >= d) return { t, x: px[k], z: pz[k] };
    }
    const d = Math.hypot(px[NP - 1] - p.x, pz[NP - 1] - p.z);
    return { t: 2 + d / vmax, x: px[NP - 1], z: pz[NP - 1] };
  }

  roles(team) {
    const g = this.g, R = g.rules;
    const kp = R.keeper[team];
    const field = g.players.filter((p) => p.team === team && p.id !== kp);
    field.sort((a, c) => this.ttb[a.id].t - this.ttb[c.id].t);
    const set = (id, role) => { const br = this.brain[id]; if (br.role !== role) { br.role = role; br.roleT = 0; } };
    if (kp < 0) return;
    set(kp, 'keeper');
    // Nacht 2e: eigener Pass unterwegs zu einem Mitspieler → der Empfänger nimmt ihn an (support = Empfänger-Hilfe), alle
    // anderen (auch der Passgeber) suchen Raum statt dem Ball nachzujagen (gemessen: 14 % der Pässe holte sich der Passgeber
    // selbst zurück, 10 % ein anderer Mitspieler)
    const fl = this.flight ?? -1;
    if (g.P.passfix && fl >= 0 && g.players[fl].team === team && fl !== kp) {
      // Empfänger nimmt an (support = Empfänger-Hilfe). Wer hinter dem Empfänger steht (Pass nach vorn), sichert ab (cover) –
      // geht der Pass verloren, steht nicht die ganze Mannschaft vorn (mit „alle suchen Raum“ kassierten starke Mannschaften
      // nach abgefangenen Pässen mehr Tore); wer vor ihm steht (Pass nach hinten, z. B. Anstoß), bietet sich vorn an
      const rf = this.fwd(team, g.players[fl].x);
      for (const p of field) set(p.id, p.id === fl ? 'support' : this.fwd(team, p.x) < rf ? 'cover' : 'support');
      for (const p of g.players) if (p.team === team) this.brain[p.id].roleT += 1 / 120;
      return;
    }
    const oppBest = Math.min(9, ...g.players.filter((p) => p.team !== team).map((p) => this.ttb[p.id].t));
    // Hysterese: der bisherige Jäger bleibt es, solange der andere nicht deutlich schneller am Ball ist
    let first = field[0], second = field[1];
    if (second) {
      const b0 = this.brain[first.id], b1 = this.brain[second.id];
      const chasing = (r) => r === 'chase' || r === 'press' || r === 'carrier';
      if (chasing(b1.role) && !chasing(b0.role) && this.ttb[first.id].t > 0.35 && this.ttb[second.id].t < this.ttb[first.id].t + 0.25) [first, second] = [second, first];
    }
    if (this.ownerTeam === team) {
      const own = g.players[this.owner];
      if (own.id === kp) { for (const p of field) set(p.id, 'support'); }
      else { set(own.id, 'carrier'); for (const p of field) if (p.id !== own.id) set(p.id, 'support'); }
    } else if (!first) {
      // nur der Tormann: keine Feldspieler-Rollen
    } else if (this.ownerTeam === 1 - team) {
      set(first.id, 'press'); if (second) set(second.id, this.taktik && this.taktik.doppel(team, g.t, this.fwd(team, g.ball.p.x)) ? 'press' : 'cover'); // Gegenpressing: zu zweit auf den Ball
      if (this.taktik && second) this.brain[second.id].zweit = this.brain[second.id].role === 'press';
      this.brain[first.id].zweit = false;
      // Peter 02.12. (4 gegen 4): der dritte Feldspieler deckt ebenfalls (Manndeckung: zwei Decker, zwei Gegenspieler) – vorher
      // behielt er seine alte Rolle (z. B. „Ballführer“ nach dem Ballverlust). Bei 3 gegen 3 gibt es keinen dritten.
      for (let i = 2; i < field.length; i++) set(field[i].id, 'cover');
    } else {
      set(first.id, 'chase');
      if (field.length >= 3) {
        // Peter 02.12. (4 gegen 4), loser Ball: von den beiden anderen bietet sich der vordere an, der hintere sichert ab (Hysterese 1 m).
        // Gemessen: zwei Decker je Mannschaft deckten sich gegenseitig (vier Feldspieler im Knäuel weit weg vom Ball), und nach der
        // Zeit zum Ball verteilt tauschten zweiter und dritter ständig die Rollen und liefen durcheinander.
        const rest = field.filter((p) => p !== first);
        let [v, h] = this.fwd(team, rest[0].x) >= this.fwd(team, rest[1].x) ? rest : [rest[1], rest[0]];
        if (this.brain[v.id].role === 'cover' && this.brain[h.id].role === 'support' && this.fwd(team, v.x) - this.fwd(team, h.x) < 1) [v, h] = [h, v];
        set(v.id, 'support'); set(h.id, 'cover');
        for (const p of rest.slice(2)) set(p.id, 'cover');
      } else if (second) set(second.id, this.ttb[first.id].t < oppBest - 0.1 ? 'support' : 'cover');
    }
    for (const p of g.players) if (p.team === team) this.brain[p.id].roleT += 1 / 120;
  }

  // ---------- Eingabe je Bot ----------
  input(i) {
    const g = this.g, pl = g.players[i], br = this.brain[i], inp = this.inp[i], L = this.Lv(pl);
    inp.pass = false; inp.shootHeld = false; inp.shootRelease = false; inp.dive = false; inp.throw = false; inp.punt = false;
    inp.hand = false; inp.autoCatch = false; inp.sprint = false; inp.aim = false; inp.speedCap = this.tempo(L);
    pl.block = 0; // n7 E1: Blocken setzt nur die Tormann-Logik, jeden Takt neu
    const K = g.sonder ? g.sonder.gbTorwart(this.Kv(pl), pl.team) : this.Kv(pl); // W2012: Gold-Boost des Gegners
    inp.catchSkill = K.catchSkill; inp.fumble = br.catchRoll < K.fumble;
    inp.diveReach = K.diveReach; inp.catchRel = K.catchRel; inp.tip = K.tip; inp.reachMul = K.reach;
    const phase = g.rules.phase;
    if (phase === 'kickoff') return this.kickoffInput(pl, br, inp, L);
    if (pl.air || pl.fall || pl.slide || this.airCheck(pl, br, L)) { inp.mx = 0; inp.mz = 0; return inp; } // Luftball/Grätsche läuft
    if (br.gg && (br.role === 'support' || br.role === 'cover') && this.gebenGehen(pl, br, inp)) return inp;
    // n15 E9: eigener Tormann hält den Ball → einer stürmt vor (Anspielstation), der andere bietet sich kurz an
    if (g.P.anspiel && br.role !== 'keeper' && this.anspielLauf(pl, inp)) return inp;
    // Peter 26.12. (anstossGut): Aufbau nach dem Anstoß – wer den Ball am Fuß hat, spielt nach aufbau(), egal welche Rolle er gerade hat
    if (this.auf && this.auf.team === pl.team && br.role !== 'keeper' && phase === 'play' && g.lastTouch === pl.id && !((this.flight ?? -1) >= 0 && this.flight !== pl.id) && Math.hypot(g.ball.p.x - pl.x, g.ball.p.z - pl.z) < 1.1 && this.aufbau(pl, br, inp, L)) return inp;
    if (this.auf && this.auf.team === pl.team && br.role !== 'keeper' && phase === 'play' && this.ownerTeam === pl.team && this.owner !== pl.id && (this.flight ?? -1) !== pl.id && !pl.pending && this.aufbauLauf(pl, inp)) return inp;
    switch (br.role) {
      case 'keeper': this.keeper(pl, br, inp, L, K); break;
      case 'carrier': this.carrier(pl, br, inp, L); break;
      case 'chase': this.chase(pl, br, inp, L, false); break;
      case 'press': this.chase(pl, br, inp, L, true); break;
      case 'support': this.support(pl, br, inp, L); break;
      default: this.cover(pl, br, inp, L);
    }
    // Hält der gegnerische Tormann den Ball, darf niemand angreifen: raus aus seinem Torraum
    const b = g.ball;
    if (b.held >= 0 && g.players[b.held].team !== pl.team) this.keepOut(pl, inp, 1 - pl.team);
    return inp;
  }

  // Luftball (Nacht 2b, gleiche Technik-Wahl wie beim Menschen): der Bot in der Nähe drückt zum passenden Zeitpunkt –
  // im Angriff Schuss (Kopfball/Volley/Seitfall-/Fallrückzieher), in der eigenen Hälfte Befreiung. Starke Bots treffen
  // das ideale Zeitfenster, schwache drücken auch zu früh/spät.
  airCheck(pl, br, L) {
    const g = this.g, b = g.ball, R = g.rules;
    if (b.held >= 0 || (g.rules.phase !== 'play' && g.rules.phase !== 'penalty') || pl.hand.mode !== 'none') return false; // (Wunsch 09.12.: auch im Penalty)
    if (b.p.y < 0.45 && b.v.y < 1.5) return false;
    if (Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 6 || g.t < (br.airNext || 0)) return false;
    if (R.keeper[pl.team] === pl.id && R.inBox(pl.team, pl.x, pl.z)) return false; // Tormann fängt
    if (g.players.some((m) => m.team === pl.team && m.air)) return false;
    br.airNext = g.t + 0.05;
    const gx = this.oppGoalX(pl.team);
    const Dg = Math.hypot(gx - b.p.x, b.p.z), press = this.space(pl);
    // nur echte Gelegenheiten: Direktabnahme in Tornähe (nah oder unter Druck), Befreiung unter Druck in der eigenen
    // Hälfte – sonst den Ball lieber annehmen (Brust/Oberschenkel/Fuß)
    const lt = g.lastTouch >= 0 ? g.players[g.lastTouch] : null;
    const fromOwnKeeper = lt && lt.team === pl.team && lt.id === R.keeper[pl.team];   // Abwurf/Abschlag: annehmen
    const ownGoalD = Math.hypot(R.goalX(pl.team) - b.p.x, b.p.z);
    // n11: hoher Pass zu mir → direkt aus der Luft weiterspielen (Volley-, Kopfball-, Salto-Pass), wenn ein Mitspieler frei ist
    const pp = g.passPlan, hochZuMir = g.P.hochpass && pp && pp.hoch && pp.to === pl.id && lt && lt.team === pl.team;
    let purpose = Dg < (hochZuMir ? 10 : 9) && (Dg < 6 || press < 2.5 || hochZuMir) && !fromOwnKeeper ? 'shot'
      : ownGoalD < 8 && press < 2.5 && lt && lt.team !== pl.team ? 'clear' : null;
    if (!purpose && hochZuMir) purpose = 'pass';
    // n16 B: Luftball in der Eckzone (spitzer Winkel) → direkt quer vor das Tor weiterleiten statt draufhalten
    if (purpose === 'shot' && g.P.eckflanke && eckZone(g.P, gx, b.p.x, b.p.z)) purpose = 'pass';
    if (purpose === 'shot' && R && R.schussSperre(pl)) purpose = 'pass'; // Peter 11.12.: Schusssperre nach dem gegnerischen Abstoß
    if (!purpose) return false;
    const plan = planAir(g, pl, { tPress: g.t, purpose, minScore: 0.4, minSpeed: purpose === 'pass' ? 2 : 4 });
    if (!plan) return false;
    if (purpose === 'pass') { const ps = airPassSlack(g, pl, plan); if (!ps || ps.slack < g.P.botSicher) return false; }
    const need = L.err > 0.3 ? 0.55 : L.err > 0.1 ? 0.8 : 0.95;
    if (plan.tq < need || plan.score < 0.85 * plan.maxScore) return false; // auf die beste Technik warten
    // einmal je Luftball-Situation entscheiden (seit der letzten Ballberührung): nicht jeder nimmt direkt
    if (br.airEp === g.lastTouchT) return false;
    br.airEp = g.lastTouchT;
    if (g.rng.next() > (purpose === 'shot' ? L.airTry : purpose === 'pass' ? L.airTry * g.P.direktLuft : 0.7)) return false;
    // nur wer am schnellsten an der Körperposition ist (grob: kein Mitspieler deutlich näher)
    const dMe = Math.hypot(plan.bx - pl.x, plan.bz - pl.z);
    if (g.players.some((m) => m.team === pl.team && m.id !== pl.id && Math.hypot(plan.bx - m.x, plan.bz - m.z) < dMe - 0.8)) return false;
    pl.air = plan; pl.pending = null; pl.airNoise = L.aimNoise * 1.3; pl.skill = L.skill;
    this.stats.air++;
    return true;
  }

  // n15 E9: Anspielstation beim Tormann-Ball. Einmal je gehaltenem Ball wählen: Vorstürmer = der Mitspieler, dessen bester Zielpunkt
  // (Mittellinie … gegnerisches Drittel, seitlich, Seite mit weniger Gegnern, nicht im Deckungsschatten) am freiesten ist; der andere
  // sichert kurz und seitlich versetzt ab. Gibt den Plan {team, key, runner, x, z, support, sx, sz} zurück oder null.
  anspielPlan(team) {
    const g = this.g, b = g.ball, R = g.rules, cage = g.cage;
    if (b.held < 0) return null;
    const kp = g.players[b.held];
    if (kp.team !== team || R.keeper[team] !== kp.id) return null;
    const key = kp.id + ':' + g.lastTouchT.toFixed(3);
    if (this._ansp && this._ansp.team === team && this._ansp.key === key) return this._ansp;
    const s = g.vor(team), mates = g.players.filter((m) => m.team === team && m.id !== kp.id);
    if (!mates.length) return null;
    const opp = g.players.filter((o) => o.team !== team);
    // (W2: Gleichstände und Reihenfolge quer zum Feld · seite – nach dem Seitenwechsel dieselbe Wahl, um 180° gedreht)
    const zSeite = opp.reduce((a, o) => a + Math.sign(o.z || 0.01 * g.seite), 0); // > 0: mehr Gegner bei z > 0
    let best = null;
    for (const m of mates) for (const fx of [0.5, 2.5, 4.5, 6.5]) for (const fz of [-0.75, -0.45, 0.45, 0.75]) {
      const x = s * fx, z = g.seite * fz * (cage.hz - 1);
      let dO = 9; for (const o of opp) dO = Math.min(dO, Math.hypot(o.x - x, o.z - z));
      const lane = this.laneFree(team, kp.x, kp.z, x, z, kp.id);
      const lauf = Math.hypot(x - m.x, z - m.z);
      const w = Math.min(dO, 5) + 0.6 * Math.min(lane, 2.5) - 0.3 * lauf + (Math.sign(z) === -Math.sign(zSeite) ? 0.6 : 0) + 0.08 * fx;
      if (!best || w > best.w) best = { w, runner: m.id, x, z };
    }
    const sup = mates.find((m) => m.id !== best.runner);
    this._ansp = { team, key, runner: best.runner, x: best.x, z: best.z, t: g.t, support: sup ? sup.id : -1,
      sx: R.goalX(team) + s * 5.5, sz: -Math.sign(best.z || g.seite) * Math.min(3, cage.hz - 1.5) };
    return this._ansp;
  }
  anspielLauf(pl, inp) {
    const A = this.anspielPlan(pl.team);
    if (!A) return false;
    if (A.runner === pl.id) { this.moveTo(inp, pl, A.x, A.z, true, 0.6); inp.speedCap = 1; return true; } // Sprint nach vorn
    if (A.support === pl.id && this.g.P.anspielSicher) {
      // kurz und sicher: freiester Punkt 4–7 m vor dem eigenen Tor, seitlich, alle 0,3 s neu (weg vom nächsten Gegner)
      const g = this.g, R = g.rules, s = g.vor(pl.team);
      if (!A.supT || g.t - A.supT > 0.3) {
        A.supT = g.t; let best = null;
        for (const fx of [4, 5.5, 7]) for (const fz of [-4, -2.5, 2.5, 4]) {
          const x = R.goalX(pl.team) + s * fx, z = Math.max(-g.cage.hz + 1, Math.min(g.cage.hz - 1, g.seite * fz));
          let dO = 9; for (const o of g.players) if (o.team !== pl.team) dO = Math.min(dO, Math.hypot(o.x - x, o.z - z));
          const w = Math.min(dO, 5) - 0.1 * Math.hypot(x - pl.x, z - pl.z) - (Math.sign(z) === Math.sign(A.z) ? 0.8 : 0);
          if (!best || w > best.w) best = { w, x, z };
        }
        A.sx = best.x; A.sz = best.z;
      }
      this.moveTo(inp, pl, A.sx, A.sz, true, 0.8); return true;
    }
    return false;
  }
  // n15 E9: Abwurf-Ziel in den Lauf des Vorstürmers (Treffpunkt nach der Flugzeit), wenn der Weg frei genug ist → [x, z, 'throw'|'punt'] | null
  anspielZiel(kp) {
    const g = this.g, P = g.P, A = this.anspielPlan(kp.team);
    if (!A || A.runner < 0) return null;
    const m = g.players[A.runner], vT = P.vTop;
    // Treffpunkte auf dem Laufweg des Vorstürmers (nicht über sein Ziel hinaus): Ball schneller dort als jeder Gegner (+0,25 s Reserve),
    // der Vorstürmer höchstens 0,3 s nach dem Ball
    const ex = A.x - m.x, ez = A.z - m.z, L = Math.hypot(ex, ez) || 1;
    let best = null;
    for (const f of [0.2, 0.4, 0.6, 0.8, 1.0]) {
      const tx = m.x + ex * Math.min(1, f), tz = m.z + ez * Math.min(1, f);
      if (tx * g.vor(kp.team) < -g.cage.hx / 3) continue; // Anspielstation vorn: erst ab dem eigenen Drittel
      const D = Math.hypot(tx - kp.x, tz - kp.z);
      // (hoher Abwurf über die Gegner hinweg: Abschlag-Bogen 32°, Tempo nach der Weite wie rules.release)
      const kind = 'punt', el = 32 * Math.PI / 180, sp = Math.max(10, Math.sqrt(D * P.g / Math.sin(2 * el)) * (P.puntZiel || 1.1));
      const Tb = D / (sp * Math.cos(el)) + 0.1;
      const Tm = (L * Math.min(1, f)) / vT;
      if (Tm > Tb + 0.3) continue;
      let ok = true;
      for (const o of g.players) { if (o.team === kp.team) continue; const To = Math.max(0, Math.hypot(o.x - tx, o.z - tz) - 0.8) / vT + 0.15; if (To < Tb + P.anspielReserve) { ok = false; break; }
      }
      if (ok && (!best || f > best.f)) best = { f, tx, tz, kind };
    }
    return best ? [best.tx, best.tz, best.kind] : null;
  }

  // Challenges: Tormann-Bot (Elfmeter, Doppelpass) bzw. einzelner Stürmer (1 gegen 1)
  keeperInput(i) { this.brain[i].role = 'keeper'; return this.input(i); }
  attackInput(i) { this.brain[i].role = this.owner === i ? 'carrier' : 'chase'; return this.input(i); }

  // Außerhalb des Spiels (Torjubel, Halbzeit, Aus): alle laufen auf ihre Anstoß-Plätze in der eigenen Hälfte
  formation(i) {
    const g = this.g, pl = g.players[i], inp = this.inp[i];
    inp.pass = false; inp.shootHeld = false; inp.shootRelease = false; inp.dive = false; inp.throw = false; inp.punt = false;
    inp.hand = false; inp.autoCatch = false; inp.sprint = false; inp.speedCap = 0.75;
    const [x, z] = this.formationSpot(i);
    const R = g.match ? g.rules : null, dx = x - pl.x;
    if (R && R.phase === 'halftime' && R.wechsel && Math.abs(dx) > 3) {
      // W2: Seitenwechsel in der Pause – jede Mannschaft wechselt auf „ihrer“ Spur (z = ±4 m, Orange und Blau gegenüber, mit der
      // Seite gedreht, abseits der Anstoß-Plätze bei |z| ≤ 2,4 m) und schaut höchstens 4 m voraus. Gerade zum Platz liefen die Tormänner
      // auf der Mittellinie frontal ineinander und blieben stecken (gemessen: 3 von 6 Pausen endeten erst mit der Zeitgrenze, ein Spieler
      // noch 11 m vom Platz); dazu schieben sich die Spieler in dieser Pause nicht weg (Game.separate).
      const spur = g.vor(pl.team) * Math.min(4, g.cage.hz - 1.5);
      inp.speedCap = 0.9;
      this.moveTo(inp, pl, pl.x + Math.sign(dx) * Math.min(Math.abs(dx), 4), spur, false, 1.5);
      return inp;
    }
    this.moveTo(inp, pl, x, z, false, 1.5);
    return inp;
  }
  // Anstoß-Platz in der eigenen Hälfte (W2: auch für das Ende der Halbzeitpause nach dem Seitenwechsel, rules.post)
  formationSpot(i) {
    const g = this.g, pl = g.players[i], hx = g.cage.hx;
    const k = g.players.filter((p) => p.team === pl.team).indexOf(pl);
    const own = -this.g.vor(pl.team), s = this.g.seite; // (W2: z · seite – nach dem Seitenwechsel die gedrehten Plätze)
    const spots = [[own * (hx - 1.5), 0], [own * 2.2, s * -2.2], [own * 2.8, s * 2.4]];
    // Peter 02.12. (4 gegen 4): der vierte (dritter Feldspieler) wartet zentral vor dem eigenen Tor (P.vierWarte) – sonst liefe er
    // (k % 3 = 0) zum Tormann-Platz; bis 3 je Mannschaft unverändert
    return k === 3 ? [own * g.P.vierWarte, 0] : spots[k % 3];
  }

  moveTo(inp, pl, x, z, urgent = false, slow = 1.2, voll = false) {
    const cage = this.g.cage;
    x = clamp(x, -cage.hx + 0.35, cage.hx - 0.35); z = clamp(z, -cage.hz + 0.35, cage.hz - 0.35);
    const dx = x - pl.x, dz = z - pl.z, d = Math.hypot(dx, dz);
    if (d < 0.18) { inp.mx = 0; inp.mz = 0; return d; }
    const P = this.g.P;
    const m = Math.min(1, d / slow) * (P.sprintfrei && !voll && !(urgent && d > 2.0) ? this.trab(pl) : 1); // n7: ohne Eile traben (voll: Stil Gegenpressing läuft voll an)
    inp.mx = dx / d * m; inp.mz = dz / d * m;
    inp.sprint = urgent && d > 2.0;
    return d;
  }

  keepOut(pl, inp, team) {
    const R = this.g.rules, gx = R.goalX(team), rad = this.g.P.torraum + 2.0; // Tormann mit Ball: Platz lassen
    const nx = pl.x + inp.mx * 0.6, nz = pl.z + inp.mz * 0.6;
    const dx = nx - gx, dz = nz, d = Math.hypot(dx, dz);
    if (d < rad) { const ex = gx + dx / (d || 1) * rad, ez = dz / (d || 1) * rad; this.moveTo(inp, pl, ex, ez, false); }
  }

  oppGoalX(team) { return this.g.vor(team) * this.g.cage.hx; }
  fwd(team, x) { return this.g.vor(team) * x; }

  // Anstoß: die anstoßende Mitte spielt kurz auf einen Mitspieler, alle anderen warten auf ihren Plätzen
  kickoffInput(pl, br, inp, L) {
    const g = this.g, R = g.rules, b = g.ball;
    inp.mx = 0; inp.mz = 0;
    if (pl.team !== R.kickoffTeam) return inp;
    const d = Math.hypot(b.p.x - pl.x, b.p.z - pl.z);
    const nearest = g.players.filter((p) => p.team === pl.team).sort((a, c) => Math.hypot(b.p.x - a.x, b.p.z - a.z) - Math.hypot(b.p.x - c.x, b.p.z - c.z))[0];
    if (nearest.id !== pl.id || g.human === pl.id) return inp;
    const gut = g.P.anstossGut > 0 && g.human >= 0 && g.players[g.human].team !== pl.team; // Peter 26.12.: Anstoß gegen den Menschen
    if (gut) { if (this.anW == null || R.phaseT < 0.05) this.anW = 0.6 * g.rng.next(); if (R.phaseT < 0.6 + L.react + this.anW) return inp; }
    else if (R.phaseT < 0.8 + L.react) return inp;
    if (!pl.pending && gut) {
      // freiester Mitspieler (Abstand zum nächsten Gegner und zum Passweg), Ball in den Fuß, etwas vom Gegner weg
      let best = null, bw = -1;
      for (const m of g.players) {
        if (m.team !== pl.team || m.id === pl.id) continue;
        let w = 9; const ex = m.x - b.p.x, ez = m.z - b.p.z, l2 = ex * ex + ez * ez || 1;
        for (const o of g.players) { if (o.team === pl.team) continue; const u = clamp(((o.x - b.p.x) * ex + (o.z - b.p.z) * ez) / l2, 0, 1); w = Math.min(w, Math.hypot(o.x - m.x, o.z - m.z), 1.5 * Math.hypot(o.x - b.p.x - ex * u, o.z - b.p.z - ez * u)); }
        if (m.id === R.keeper[pl.team]) w *= 0.5; if (w > bw) { bw = w; best = m; }
      }
      if (best) {
        pl.kickAt({ kind: 'pass', target: [best.x, best.z], speed: passSpeedFor(g.P, Math.hypot(best.x - b.p.x, best.z - b.p.z), 7), noise: L.noise * 0.5, to: best.id });
        this.auf = g.rng.next() < L.err * 0.2 ? null : { team: pl.team, bis: g.t + 3.5 }; // danach ruhiger Aufbau (aufbau), schwache Bots patzen eher
      }
    } else if (!pl.pending) {
      const mate = g.players.filter((p) => p.team === pl.team && p.id !== pl.id && p.id !== R.keeper[pl.team])[0] || R.bestMate(pl);
      if (mate) pl.kickAt({ kind: 'pass', target: [mate.x + this.g.vor(pl.team) * 1.5, mate.z], noise: L.noise, to: mate.id });
    }
    this.moveTo(inp, pl, b.p.x, b.p.z, false, 0.5);
    void d;
    return inp;
  }

  // Peter 26.12. (anstossGut): solange der Mitspieler nach dem Anstoß aufbaut, löst sich der andere Feldspieler in den Raum, den der anlaufende
  // Gegner verlassen hat (Doppelpass), statt sich hinter ihm zu verstecken → true = Eingabe gesetzt
  aufbauLauf(pl, inp) {
    const g = this.g, b = g.ball, vor = g.vor(pl.team), cage = g.cage; let best = null, bw = -9;
    for (const [ax, az] of [[3, 0], [5, 0], [1, 0], [3, 1], [5, 1], [0, 1], [-1.5, 0.6]]) {
      const x = b.p.x + vor * ax, z = az ? b.p.z - Math.sign(b.p.z || 1) * (3 + 3 * az) : b.p.z - Math.sign(b.p.z || 1) * 3.4; if (Math.abs(x) > cage.hx - 2 || Math.abs(z) > cage.hz - 1) continue;
      let frei = 4; for (const o of g.players) if (o.team !== pl.team) frei = Math.min(frei, Math.hypot(o.x + 0.3 * o.vx - x, o.z + 0.3 * o.vz - z));
      const w = frei + 1.5 * Math.min(1.5, this.laneFree(pl.team, b.p.x, b.p.z, x, z)) + 0.12 * ax - 0.25 * Math.hypot(x - pl.x, z - pl.z); if (w > bw) { bw = w; best = [x, z]; }
    }
    if (!best) return false; this.moveTo(inp, pl, best[0], best[1], true, 0.8); return true;
  }

  // Zum Ball (loser Ball) bzw. Gegner am Ball angreifen; am Ball: sofort sinnvoll weiterspielen
  chase(pl, br, inp, L, press) {
    const g = this.g, b = g.ball, team = pl.team;
    const tt = this.ttb[pl.id], T = this.taktik ? this.taktik.T[team] : null;
    let tx = tt.x, tz = tt.z;
    if (press) {
      const ab = 1.3 * (T ? this.taktik.abstand(team, this.fwd(team, b.p.x)) : 1), quer = T && br.zweit ? 0.9 : 0; // Stil: wie nah er stellt; der zweite Mann kommt von der Seite
      const gx = g.rules.goalX(team);
      const dx = gx - tx, dz = -tz, l = Math.hypot(dx, dz) || 1;
      // Zustellen statt blind hinein: hat der Gegner den Ball eng am Fuß, 1,3 m torseitig davor warten;
      // angreifen, sobald der Ball vom Fuß springt (Vorlage) oder der Gegner sich wegdreht
      const own = g.players[this.owner];
      if (own && own.team !== team) {
        const [fx, fz] = own.footPoint();
        const loose = Math.hypot(b.p.x - fx, b.p.z - fz) > L.tackle * (T ? T.biss : 1);
        // Grätsche (Nacht 2c): gelegentlich, je nach Stufe (L.slide je Sekunde, solange sie möglich ist); starke Bots
        // nur, wenn der Ball etwas vom Fuß des Gegners weg ist
        // n7: gegen einen abschirmenden Führenden (bloßer Kontakt reicht nicht mehr) öfter
        // (n14 schirm: gegen den stärker abschirmenden Führenden seltener blind hinein – × 1 − schirmBot·(schirm − 1))
        // Peter 23.12. (fuehrung): dem Gesteuerten springt der Ball kaum noch vom Fuß → starke Bots grätschen auch, wenn er eng liegt
        const eng = g.P.fuehrung && g.P.fuehrGraetsche > 0 && own.id === g.human;
        const sch = g.P.abschirmen ? g.P.schirmGraetsche * Math.max(0.3, 1 - g.P.schirmBot * Math.max(0, g.P.schirm - 1)) : 1;
        if (L.slide && pl.tackleOk(g) && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) > 0.9 && (L.slide < 0.4 || eng || Math.hypot(b.p.x - fx, b.p.z - fz) > 0.45) && g.rng.next() < L.slide * (T ? T.graetsche : 1) * sch * (eng ? g.P.fuehrGraetsche : 1) / 120) {
          const mate = g.players.some((m) => m.team === team && m.id !== pl.id && m.id !== g.rules.keeper[team]);
          // (Peter 13.11.: kein Torschuss aus der Grätsche – Bots grätschen weiter, spielen den eroberten Ball aber ab; ?tackleShotD=11 = alt)
          pl.startTackle(g, g.P.tackleShotD > 0 && (this.fwd(team, b.p.x) > 3 || !mate) ? 'shot' : 'pass', null);
          this.stats.tackles = (this.stats.tackles || 0) + 1;
          return;
        }
        if (!loose) {
          this.moveTo(inp, pl, b.p.x + dx / l * ab - dz / l * quer, b.p.z + dz / l * ab + dx / l * quer, false, 0.6, !!T && T.hatz > 0.5);
          return;
        }
      }
      tx += dx / l * 0.35; tz += dz / l * 0.35;
    }
    const d = Math.hypot(b.p.x - pl.x, b.p.z - pl.z);
    if (d < 1.4 && b.p.y < 0.7 && b.held < 0 && !pl.pending && g.t >= br.next) {
      // Erster Kontakt: wie Ballführer entscheiden; Dribbeln → Ball kontrolliert mitnehmen
      br.next = g.t + L.think;
      const pick = this.decide(pl, br, L, true);
      if (pick.kind === 'dribble') this.firstTouch(pl, L);
    }
    if (pl.pending) { this.approach(inp, pl); return; }
    this.moveTo(inp, pl, tx, tz, true, 0.6);
  }

  // Zum Ball mit vorgemerktem Kick: beim Schuss von hinten anlaufen (Körper zum Tor, Ball vor dem Fuß)
  approach(inp, pl) {
    const b = this.g.ball;
    if (pl.pending.kind === 'shot') {
      const gx = this.oppGoalX(pl.team), dx = gx - b.p.x, dz = -b.p.z, d = Math.hypot(dx, dz) || 1;
      const px = b.p.x - dx / d * 0.3, pz = b.p.z - dz / d * 0.3;
      const off = Math.hypot(px - pl.x, pz - pl.z);
      // erst hinter den Ball, dann auf den Ball (sonst wartet er ewig hinter ihm)
      if (off > 0.35 && ((pl.x - b.p.x) * dx + (pl.z - b.p.z) * dz) / d > -0.15) { this.moveTo(inp, pl, px, pz, false, 0.3); return; }
    }
    this.moveTo(inp, pl, b.p.x, b.p.z, false, 0.4);
  }

  carrier(pl, br, inp, L) {
    const g = this.g, b = g.ball;
    const [fx, fz] = pl.footPoint();
    // Nacht 2d: Ball an der Bande im Gedränge festgefahren (langsam, ≤ 0,8 m von der Bande, Gegner ≤ 1,2 m) – mit dem
    // stärkeren Magnet hielt der Ballführer ihn dort bis zu 8 s fest → nach 1,5 s mit einem Lupfer zur Mitte lösen
    // (Ball springt dabei zwischen Fuß und Bande hin und her → gemessen wird, ob er in 0,6 m um einen Punkt bleibt)
    const nearBoard = Math.abs(b.p.x) > g.cage.hx - 0.8 || Math.abs(b.p.z) > g.cage.hz - 0.8;
    const st = br.stall;
    if (!nearBoard || this.space(pl) > 1.2 || pl.pending || !st || Math.hypot(b.p.x - st.x, b.p.z - st.z) > 0.6) br.stall = { x: b.p.x, z: b.p.z, t: g.t };
    else if (g.t - st.t > 1.5) {
      br.stall = null;
      pl.kickAt({ kind: 'clear', target: [b.p.x * 0.45, b.p.z * 0.3], technique: 'vollspann', speed: 11, elev: 28, noise: 1.5 });
      this.stats.clears++;
    }
    const atFeet = Math.hypot(b.p.x - fx, b.p.z - fz) < 1.0 && b.p.y < 0.5;
    if (g.t >= br.next && !pl.pending && atFeet) { br.next = g.t + L.think; this.decide(pl, br, L, false); }
    if (pl.pending) { this.approach(inp, pl); return; }
    if (br.wall && g.t < br.wall.until) { // nach Bandenpass zu sich selbst: zum Abprallpunkt sprinten
      this.moveTo(inp, pl, br.wall.x, br.wall.z, true, 0.6); return;
    }
    // Dribbeln: Richtung Tor, Gegnern vor mir seitlich ausweichen
    const gx = this.oppGoalX(pl.team);
    let gdx = gx - pl.x, gdz = -pl.z * 0.6;
    let l = Math.hypot(gdx, gdz) || 1; gdx /= l; gdz /= l;
    let dx = gdx, dz = gdz;
    const px = -gdz, pz = gdx; // quer zur Torrichtung
    for (const o of g.players) {
      if (o.team === pl.team) continue;
      const ox = o.x - pl.x, oz = o.z - pl.z, od = Math.hypot(ox, oz);
      if (od > 4 || od < 0.01) continue;
      const ahead = (ox * gdx + oz * gdz) / od;
      if (ahead < -0.2) continue;
      const away = (px * ox + pz * oz) >= 0 ? -1 : 1;
      const w = (4 - od) / 4 * 1.3 * (0.5 + 0.5 * ahead);
      dx += px * away * w; dz += pz * away * w;
    }
    // Bande: nicht in die Ecke dribbeln
    const cz = g.cage.hz;
    if (Math.abs(pl.z) > cz - 1.5) dz -= Math.sign(pl.z) * 0.6;
    l = Math.hypot(dx, dz) || 1;
    br.dribX = dx / l; br.dribZ = dz / l;
    // Ball nicht in Dribbelrichtung am Fuß (z. B. hinter dem Spieler in der Ecke): nicht davonlaufen, sondern den Ball
    // mit einem vorgemerkten Kontakt in Spielrichtung mitnehmen (auch aus der Ecke) – der Vormerk hält die Absicht stabil
    const bdx = b.p.x - fx, bdz = b.p.z - fz, bdl = Math.hypot(bdx, bdz);
    if (bdl > 0.45 && (bdx * br.dribX + bdz * br.dribZ) / bdl < 0.5 && b.p.y < 0.5) {
      this.firstTouch(pl, L);
      this.moveTo(inp, pl, b.p.x, b.p.z, false, 0.4); return;
    }
    inp.sprint = this.space(pl) > 3.5 || (!!this.taktik && this.taktik.konter(pl.team, g.t));
    const k = g.P.sprintfrei && !inp.sprint ? this.trab(pl) : 1; // n7: wo er früher nicht sprintete, trabt er
    inp.mx = br.dribX * k; inp.mz = br.dribZ * k;
  }

  // Richtung mit dem meisten Platz (acht Richtungen, etwas nach vorn, nicht an die Bande)
  freiRaum(pl) {
    const g = this.g, cage = g.cage;
    let wx = 0, wz = 0, w = -9;
    for (let k = 0; k < 8; k++) {
      const cx = Math.cos(k * Math.PI / 4), cz = Math.sin(k * Math.PI / 4), x = pl.x + cx * 1.8, z = pl.z + cz * 1.8; let p = 5;
      for (const o of g.players) if (o.team !== pl.team) p = Math.min(p, Math.hypot(o.x + o.vx * 0.25 - x, o.z + o.vz * 0.25 - z));
      const u = p + 0.5 * g.vor(pl.team) * cx - 1.5 * Math.max(0, Math.abs(z) - cage.hz + 1.4) - 1.5 * Math.max(0, Math.abs(x) - cage.hx + 2) + 0.4 * (cx * pl.vx + cz * pl.vz) / 7; if (u > w) { w = u; wx = cx; wz = cz; }
    }
    return [wx, wz];
  }

  // Peter 26.12. (anstossGut): die ersten Sekunden nach dem Anstoß – der Ballführer dribbelt nicht in den anlaufenden Gegner hinein (gemessen
  // war der Ball auf Stufe 2 in 65 % der Anstöße nach 2 s weg), sondern hält den Ball vom Gegner weg und spielt ab, sobald einer kommt. Endet nach 3,5 s,
  // beim ersten Ballkontakt des Gegners oder wenn weit und breit niemand presst. → true = Eingabe gesetzt
  aufbau(pl, br, inp, L) {
    const g = this.g, b = g.ball, A = this.auf, R = g.rules;
    if (g.t > A.bis || g.lastTouch < 0 || g.players[g.lastTouch].team !== pl.team) { this.auf = null; return false; }
    if (pl.pending) { this.approach(inp, pl); return true; }
    const [fx, fz] = pl.footPoint(), amFuss = Math.hypot(b.p.x - fx, b.p.z - fz) < 1.0 && b.p.y < 0.5, m = this.space(pl);
    if (amFuss && m < 4.2 && g.t >= (A.next || 0)) {
      A.next = g.t + 0.5 * L.think; let best = null, bs = 0.05;
      for (const o of g.players) {
        if (o.team !== pl.team || o.id === pl.id || R.isBackPassTarget(o)) continue;
        const hp = planPass(g, pl, { to: o.id }); if (!hp || hp.to !== o.id) continue;
        const sl = (hp.slack ?? -1) + L.noise * 0.04 * g.rng.gauss() - (o.id === R.keeper[pl.team] ? 0.25 : 0); if (sl > bs) { bs = sl; best = o; }
      }
      if (best) { pl.kickAt({ kind: 'pass', lead: true, to: best.id, noise: L.noise / 1.3 }); this.stats.passes++; this.approach(inp, pl); return true; }
    }
    const [wx, wz] = this.freiRaum(pl);
    const k = m > 5 ? 0.45 : m > 3.6 ? 0.7 : 1; inp.mx = wx * k; inp.mz = wz * k; br.dribX = wx; br.dribZ = wz; return true;
  }

  space(pl) {
    let m = 9;
    for (const o of this.g.players) if (o.team !== pl.team) m = Math.min(m, Math.hypot(o.x - pl.x, o.z - pl.z));
    return m;
  }

  // Abstand eines Punkts zur Strecke a→b
  static segDist(px, pz, ax, az, bx, bz) {
    const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
    const t = clamp(((px - ax) * ex + (pz - az) * ez) / L2, 0, 1);
    return Math.hypot(px - ax - ex * t, pz - az - ez * t);
  }

  laneFree(team, ax, az, bx, bz, skipId = -1) {
    let m = 9;
    for (const o of this.g.players) {
      if (o.team === team || o.id === skipId) continue;
      m = Math.min(m, Bots.segDist(o.x, o.z, ax, az, bx, bz));
    }
    return m;
  }

  // Gegner, der den Passweg a→b am stärksten zustellt: {d = Abstand vom Ball entlang des Wegs, lane}
  blocker(team, ax, az, bx, bz) {
    let best = null;
    for (const o of this.g.players) {
      if (o.team === team) continue;
      const lane = Bots.segDist(o.x, o.z, ax, az, bx, bz);
      if (lane > 1.0) continue;
      const d = Math.hypot(o.x - ax, o.z - az);
      if (!best || lane < best.lane) best = { d, lane };
    }
    return best;
  }

  // Torchance (grobe xG-Schätzung) von (x, z) aus: Entfernung und sichtbarer Torwinkel
  xg(team, x, z) {
    const cage = this.g.cage, gx = this.oppGoalX(team);
    const D = Math.hypot(gx - x, z);
    const dx = Math.max(0.3, Math.abs(gx - x));
    const view = Math.atan2(cage.gw - z, dx) + Math.atan2(cage.gw + z, dx); // Winkel zwischen den Pfosten
    return clamp(0.95 * Math.exp(-D / 3.6) * Math.min(1, view / 0.55), 0.005, 0.9);
  }
  // Wert des Ballbesitzes an (x, z): eigene Torchance + Grundwert + Raumgewinn; Ballverlust dort kostet die
  // Torchance des Gegners von dieser Stelle aus
  keepVal(team, x, z) { return this.xg(team, x, z) + 0.05 + 0.03 * clamp((this.fwd(team, x) + this.g.cage.hx) / (2 * this.g.cage.hx), 0, 1); }
  loseVal(team, x, z) { return -this.xg(1 - team, x, z) - 0.02; }
  // Chance, den Ball am Fuß zu behalten: nächster Gegner (vor mir zählt doppelt)
  keepChance(pl, dx, dz) {
    let m = 9;
    for (const o of this.g.players) {
      if (o.team === pl.team) continue;
      const ox = o.x - pl.x, oz = o.z - pl.z, od = Math.hypot(ox, oz);
      const ahead = od > 0.01 ? (ox * dx + oz * dz) / od : 0;
      m = Math.min(m, od / (ahead > 0.3 ? 1.6 : 1));
    }
    const P = this.g.P;
    return clamp((m - 0.5 + (P.abschirmen ? P.schirmKeep : 0)) / 2.2, 0.15, 0.95); // n7: Abschirmen hält den Ball sicherer
  }

  // Nutzwerte (erwarteter Wert): Schuss, Pass, Bandenpass (zum Mitspieler / zu sich selbst), Dribbeln, Befreien.
  // first = erster Kontakt eines Jägers. Gibt die gewählte Option zurück; Dribbeln hat keine Aktion (Stick).
  decide(pl, br, L, first) {
    const g = this.g, b = g.ball, R = g.rules, cage = g.cage, team = pl.team, rng = g.rng;
    const opts = [];
    const gx = this.oppGoalX(team);
    const Dg = Math.hypot(gx - b.p.x, b.p.z);
    const kp = g.players[R.keeper[1 - team]] || null; // Training: Gegner ohne Spieler möglich
    const empty = !kp || !R.inBox(1 - team, kp.x, kp.z) || kp.hand.mode === 'ground';
    const lose = this.loseVal(team, b.p.x, b.p.z);
    // Schuss: danach hat meist der Tormann den Ball (Wert ≈ 0)
    const eigen = g.P.eigenhaelfte && this.fwd(team, b.p.x) < 0; // n15 E2: aus der eigenen Hälfte kein Torschuss
    // Peter 02.12. (mitteschuss): mittig vor dem Tor ist der Schuss immer eine Option, und von dort gibt es kein Abspiel zum Mitspieler
    // (unten, vor der Wahl)
    const mitte = !!g.P.mitteschuss && !g.challenge && !eigen && mitteZone(g.P, gx, b.p.x, b.p.z);
    const sperre = !!R && R.schussSperre(pl); // Peter 11.12.: Schusssperre nach dem gegnerischen Abstoß – kein Torschuss, Pass oder Dribbling
    // W2012 Gold-Boost: wer härter und genauer schießt, traut sich mehr Schüsse zu – Nutzwert × mut, Mindest-xG / mut (sonst mut = 1)
    // Peter 31.12.2026: „Die npcs sollten öfter aufs Tor schießen“ – botSchuss macht den Schuss gegenüber Dribbeln und Pass wertvoller
    // (nicht im Penalty-Schießen: dort zog er sonst sofort aus der Ferne ab, 5 Tore aus 629 Versuchen, statt den Tormann zu umspielen)
    const mut = (g.sonder ? g.sonder.gbFaktor(team, 'mut') : 1) * (R && R.phase === 'penalty' ? 1 : g.P.botSchuss);
    const so = !eigen && !sperre && g.sonder && !!g.sonder.sonntagEcke(pl); // Peter 26.12.: Gelegenheit zum Sonntagsschuss → er zieht ab
    if (!eigen && !sperre && (so || Dg < L.shootMax) && (so || this.xg(team, b.p.x, b.p.z) * mut >= L.minXg || empty || mitte)) {
      const zc = g.seite * (cage.gw - 0.38), kz = kp ? kp.z : 0; // (W2: · seite – Tormann mittig: nach dem Wechsel dieselbe Ecke aus Sicht des Schützen)
      const tz = Math.abs(kz - zc) > Math.abs(kz + zc) ? zc : -zc;
      const lane = this.laneFree(team, b.p.x, b.p.z, gx, tz, kp ? kp.id : -1);
      const kpOff = kp ? clamp(Math.abs(kp.z - tz) / cage.gw, 0, 1) : 1;
      // Unter Druck (Gegner < 1,3 m) wird ein Schuss hastig: doppelte Streuung, seltener gewählt
      const pressure = this.space(pl), rushed = pressure < 1.3;
      // Schussqualität q wie beim Menschen (Lage, Körper, Ball am Fuß, Druck): schlechte Lage = langsamer, zentraler
      const q = Math.pow(shotQuality(shotFeatures(g, pl, [gx, 0.35, 0], pl.strong), g.P).qEff, 1 / L.skill);
      const eck = g.P.eckflanke && !empty && eckZone(g.P, gx, b.p.x, b.p.z) ? g.P.eckBot : 1; // n16 B: aus der Ecke seltener schießen
      const u = eck * this.xg(team, b.p.x, b.p.z) * (lane > 0.8 ? 1 : 0.2) * (0.7 + 0.5 * kpOff) * (empty ? 2.2 : 1) * (rushed ? 0.6 : 1) * (0.55 + 0.45 * q) * mut;
      // Schuss wie beim Menschen (Nacht 2b): Ziel automatisch am Tormann vorbei, Qualität q aus der Lage, Vollspann
      // oder angeschnitten (Innen-/Außenrist); Stärke-Streuung der Bots über noise
      opts.push({ kind: 'shot', u: so ? 3 : u, act: () => { pl.kickAt({ kind: 'shot', auto: true, mode: rng.next() < 0.4 ? 'var' : 'std', power: Math.min(1, (rushed ? 0.55 : 0.7) + L.shotPow + 0.3 * rng.next()), noise: L.aimNoise * (rushed ? 1.5 : 1), skill: L.skill }); this.stats.shots++; } });
    }
    // Pass und Bandenpass zu Mitspielern
    for (const m of g.players) {
      if (m.team !== team || m.id === pl.id) continue;
      if (R.isBackPassTarget(m)) continue; // Nacht 2e: kein Rückpass zum eigenen Tormann im Torraum
      const isKp = m.id === R.keeper[team];
      const D0 = Math.hypot(m.x - b.p.x, m.z - b.p.z);
      if (D0 < 2.5 || D0 > 15) continue;
      const tl = D0 / 9;
      const tx = clamp(m.x + m.vx * tl, -cage.hx + 0.6, cage.hx - 0.6), tz = clamp(m.z + m.vz * tl, -cage.hz + 0.6, cage.hz - 0.6);
      let open = 9; for (const o of g.players) if (o.team !== team) open = Math.min(open, Math.hypot(o.x - tx, o.z - tz));
      const lane = this.laneFree(team, b.p.x, b.p.z, tx, tz);
      const succ = clamp((lane - 0.4) / 1.4, 0, 0.97) * clamp(open / 2.2, 0.25, 1) * (1 - D0 / 35);
      const mid = this.loseVal(team, (b.p.x + tx) / 2, (b.p.z + tz) / 2);
      const val = this.keepVal(team, tx, tz) - (isKp ? 0.03 : 0);
      // n7 E3: der Mitspieler, der mir eben zugespielt hat, läuft in die Tiefe → Rückpass × (1 + ggBonus)
      const mb = this.brain[m.id], back = g.P.gebengehen && mb.gg && mb.gg.run && mb.gg.to === pl.id ? 1 + g.P.ggBonus : 1;
      // Stil Bandenzauber (Peter 26.12.): Bandenpass zum Mitspieler – mit Hochpass (n11) kam die alte Stelle weiter unten nie mehr dran.
      // Aus der gegnerischen Hälfte nie hinter die Mittellinie
      if (this.taktik && this.taktik.T[team].bande > 1 && !isKp && !(this.fwd(team, b.p.x) > 0 && this.fwd(team, tx) < 0)) {
        const bank = this.bankPlan(pl, tx, tz);
        if (bank) {
          const bs = clamp(bank.score / 1.5, 0.2, 0.85) * clamp(open / 2.2, 0.25, 1);
          opts.push({ kind: 'bank', u: bs * val + (1 - bs) * mid, act: () => { pl.kickAt({ kind: 'pass', target: bank.aim, speed: bank.speed, noise: L.noise, to: m.id }); this.stats.banks++; } });
        }
      }
      if (g.P.hochpass) {
        // n11: hoher Pass – Erfolg aus der Zeitreserve der Gegner auf der geplanten Bahn (hochpass.js), wie beim Menschen. Schwache Bots
        // schätzen die Reserve ungenauer (± L.noise · 0,06 s)
        const hp = planPass(g, pl, { to: m.id });
        if (!hp || hp.to !== m.id) continue;
        const sl = (hp.slack ?? -1) + L.noise * 0.06 * rng.gauss();
        const thr = g.P.botSicher * (L.err > 0.3 ? 2.5 : L.err > 0.1 ? 1 : 0.4);
        if (sl < thr) continue; // n11: Weg zu → kein Pass (schwache Bots wagen mehr)
        const sc = clamp(0.5 + sl * 1.8, 0.03, 0.97) * clamp(open / 1.6, 0.4, 1) * (1 - D0 / 40);
        const vh = sc * val + (1 - sc) * mid;
        // n16 B: aus der Eckzone Flanke vor das Tor (Treffpunkt ≤ 9 m vor dem Tor) bevorzugen
        const fl = g.P.eckflanke && vh > 0 && eckZone(g.P, gx, b.p.x, b.p.z) && Math.hypot(gx - hp.meet[0], hp.meet[1]) < 9 ? g.P.eckPassBonus : 1;
        opts.push({ kind: 'pass', u: vh * (vh > 0 ? back : 1) * fl, act: () => { pl.kickAt({ kind: 'pass', lead: true, to: m.id, noise: L.noise / 1.3, minSlack: thr - 0.04 }); this.stats.passes++; } });
        continue;
      }
      // Peter 09.12. (vorwaerts; mit Hochpass prüft planPass den Treffpunkt): aus der gegnerischen Hälfte kein Ziel hinter der Mittellinie
      const vs = vorStufe(g, pl);
      if (vs && !vorOk(g, pl, [b.p.x, b.p.z], [tx, tz], vs)) continue;
      if (lane > 1.0) opts.push({ kind: 'pass', u: (succ * val + (1 - succ) * mid) * (succ * val + (1 - succ) * mid > 0 ? back : 1), act: () => { pl.kickAt({ kind: 'pass', lead: true, to: m.id, noise: L.noise / 1.3 }); this.stats.passes++; } });
      else {
        // Passweg zu: Chip über den Gegner in den Laufweg, wenn der Gegner nicht direkt vor dem Ball steht
        const blk = this.blocker(team, b.p.x, b.p.z, tx, tz);
        if (blk && blk.d > 2.2 && D0 > 5 && !isKp) {
          const cs = clamp(0.75 - D0 / 40, 0.3, 0.7) * clamp(open / 2.2, 0.25, 1);
          opts.push({ kind: 'chip', u: cs * val + (1 - cs) * mid, act: () => { pl.kickAt({ kind: 'pass', lead: true, mode: 'var', to: m.id, noise: L.noise / 1.3 }); this.stats.chips++; } });
        }
        const bank = this.bankPlan(pl, tx, tz);
        if (bank) {
          const bs = clamp(bank.score / 1.5, 0.2, 0.85) * clamp(open / 2.2, 0.25, 1);
          opts.push({ kind: 'bank', u: bs * val + (1 - bs) * mid, act: () => { pl.kickAt({ kind: 'pass', target: bank.aim, speed: bank.speed, noise: L.noise, to: m.id }); this.stats.banks++; } });
        }
      }
    }
    // Bandenpass zu sich selbst: Gegner direkt vor mir, Bande nah
    const pressure = this.space(pl);
    if (pressure < 2.2 && Math.abs(pl.z) > cage.hz - 4.5) {
      const dir = this.g.vor(team);
      const tx = clamp(pl.x + dir * 4.5, -cage.hx + 1, cage.hx - 1), tz = clamp(pl.z * 0.6, -cage.hz + 1, cage.hz - 1);
      const bank = this.bankPlan(pl, tx, tz);
      if (bank) {
        const bs = clamp(bank.score / 1.5, 0.2, 0.75);
        opts.push({ kind: 'wall', u: bs * this.keepVal(team, tx, tz) + (1 - bs) * lose, act: () => {
          pl.kickAt({ kind: 'pass', target: bank.aim, speed: bank.speed, noise: L.noise, to: pl.id });
          br.wall = { x: tx, z: tz, until: g.t + 1.6 }; this.stats.selfWall++;
        } });
      }
    }
    // Befreien: weit weg, danach 50:50 – Wert ≈ 0 (besser als Ballverlust vor dem eigenen Tor)
    if (this.fwd(team, b.p.x) < 0) {
      const tz = (b.p.z > 0 ? -1 : b.p.z < 0 ? 1 : g.seite) * (cage.hz - 1.5);
      opts.push({ kind: 'clear', u: -0.01, act: () => { pl.kickAt({ kind: 'clear', target: [this.fwd(team, 1) * 6, tz], noise: L.noise }); this.stats.clears++; } });
    }
    // Dribbeln: Ball behalten (Chance nach Gegnerdruck) und Raum gewinnen
    const dgx = gx - b.p.x, dgz = -b.p.z * 0.5, dgl = Math.hypot(dgx, dgz) || 1;
    const kc = this.keepChance(pl, dgx / dgl, dgz / dgl);
    const ahead = this.keepVal(team, b.p.x + dgx / dgl * 2.5, b.p.z + dgz / dgl * 2.5);
    opts.push({ kind: 'dribble', u: kc * ahead + (1 - kc) * lose + (first ? -0.01 : 0), act: null });
    if (mitte) { // (mitteschuss) mittig vor dem Tor fallen Pass, Chip und Bandenpass zum Mitspieler weg – es bleibt Schuss oder noch ein Schritt
      const s = opts.find((o) => o.kind === 'shot');
      if (s) for (let i = opts.length - 1; i >= 0; i--) if (opts[i].kind === 'pass' || opts[i].kind === 'chip' || opts[i].kind === 'bank') opts.splice(i, 1);
    }
    // Wahl: bester Wert, mit Fehlerquote der Stärke gelegentlich eine andere Option
    if (this.taktik) this.taktik.nutzen(team, opts);
    opts.sort((a, c) => c.u - a.u);
    let pick = opts[0];
    if (opts.length > 1 && rng.next() < L.err) pick = opts[1 + Math.floor(rng.next() * (opts.length - 1))];
    if (pick.act) pick.act();
    return pick;
  }

  // Erster Kontakt ohne Pass/Schuss: Ball kontrolliert in die Spielrichtung mitnehmen (auch aus der Ecke)
  firstTouch(pl, L) {
    const g = this.g, b = g.ball, cage = g.cage, team = pl.team;
    const gx = this.oppGoalX(team);
    let dx = gx - b.p.x, dz = -b.p.z * 0.5;
    // von der Bande weg
    if (Math.abs(b.p.z) > cage.hz - 1.2) dz -= Math.sign(b.p.z) * 3;
    if (Math.abs(b.p.x) > cage.hx - 1.2) dx -= Math.sign(b.p.x) * 3;
    if (this.auf && this.auf.team === team) [dx, dz] = this.freiRaum(pl); // Peter 26.12.: nach dem Anstoß weg vom anlaufenden Gegner
    const l = Math.hypot(dx, dz) || 1, P = g.P;
    if (P.mitnahmeEng > 0 && g.rules.phase !== 'penalty') { // Peter 26.12.: eng mitnehmen statt dem Gegner auflegen (nicht im Penalty: dort hielt der Mensch sonst schlechter)
      const w = P.mitnahmeWeit, zx = b.p.x + dx / l * w, zz = b.p.z + dz / l * w;
      for (const o of g.players) if (o.team !== team && Math.min(Math.hypot(o.x - b.p.x, o.z - b.p.z), Math.hypot(o.x + 0.3 * o.vx - zx, o.z + 0.3 * o.vz - zz)) < P.mitnahmeFrei) return;
      pl.kickAt({ kind: 'pass', target: [zx, zz], speed: P.mitnahmeTempo, noise: L.noise * 0.7, to: pl.id }); return;
    }
    pl.kickAt({ kind: 'pass', target: [b.p.x + dx / l * 2.6, b.p.z + dz / l * 2.6], speed: 4.5, noise: L.noise * 0.7, to: pl.id });
  }

  // Bandenpass: Zielpunkt an der Längsbande so, dass der Abprall (gemessene Kennzahl ρ) beim Ziel ankommt
  bankPlan(pl, tx, tz) {
    const g = this.g, b = g.ball, cage = g.cage, r = g.P.ballR;
    let best = null;
    for (const s of [g.seite, -g.seite]) {
      const zw = s * (cage.hz - r);
      const d1 = Math.abs(zw - b.p.z), d2 = Math.abs(zw - tz);
      if (d1 < 0.8 || d2 < 0.5) continue;
      const a = (tx - b.p.x) / (1 + this.bank.rho * d2 / d1);
      const wx = b.p.x + a;
      if (Math.abs(wx) > cage.hx - 1) continue;
      const lane1 = this.laneFree(pl.team, b.p.x, b.p.z, wx, zw), lane2 = this.laneFree(pl.team, wx, zw, tx, tz);
      if (lane1 < 0.8 || lane2 < 0.8) continue;
      const L1 = Math.hypot(a, d1), L2 = Math.hypot(tx - wx, d2);
      // Tempo: nach dem Abprall (Anteil keep) soll er noch ~4 m/s haben
      const sch = passScharf(g.P); // n10: schärfere Pässe (?pass=)
      const speed = clamp(passSpeedFor(g.P, L1, 3.5 * sch) + (passSpeedFor(g.P, L2, 4 * sch) - 3.5 * sch) / Math.max(0.4, this.bank.keep), 8, 18 * sch);
      const score = Math.min(lane1, lane2) - (L1 + L2) * 0.05;
      if (!best || score > best.score) best = { aim: [wx, zw + s * 0.3], speed, score };
    }
    return best;
  }

  // n7 Vorlagen E3 #7 (Vorlage A, angepasst): Geben und Gehen. Nach dem Pass prüft der Passgeber alle ggTakt s (bis laufT s
  // nach dem Pass), ob vor ihm Raum ist: Ziel 4,5–7,5 m Richtung Tor, Wertung = √(1 − Abstand zum Tor / 24 m) × (1 − 0,3 je Gegner
  // ≤ 2,5 m am Ziel). Ab ggSchwelle läuft er laufT s dorthin (Einheitstempo). Endet, sobald er den Ball hat oder der Gegner.
  // → true = Eingabe gesetzt
  gebenGehen(pl, br, inp) {
    const g = this.g, P = g.P, b = g.ball, cage = g.cage, team = pl.team, gg = br.gg;
    if (this.ownerTeam === 1 - team || (b.held >= 0 && g.players[b.held].team !== team) || this.owner === pl.id) { br.gg = null; return false; }
    if (!gg.run) {
      if (g.t > gg.t0 + P.laufT) { br.gg = null; return false; }
      if (g.t < gg.next) return false;
      gg.next = g.t + P.ggTakt;
      const gx = this.oppGoalX(team), dir = Math.sign(gx);
      let best = null, bw = P.ggSchwelle;
      for (const fwd of [4.5, 6, 7.5]) for (const dz of [0, -2.5 * g.seite, 2.5 * g.seite]) {
        const x = clamp(pl.x + dir * fwd, -cage.hx + 1.2, cage.hx - 1.2), z = clamp(pl.z * 0.7 + dz, -cage.hz + 1, cage.hz - 1);
        if (g.rules.inBox(1 - team, x, z)) continue;
        let n = 0; for (const o of g.players) if (o.team !== team && Math.hypot(o.x - x, o.z - z) < 2.5) n++;
        const w = Math.sqrt(clamp(1 - Math.hypot(gx - x, z) / 24, 0, 1)) * Math.max(0, 1 - 0.3 * n);
        if (w >= bw) { bw = w; best = [x, z]; }
      }
      if (!best) return false;
      gg.run = { x: best[0], z: best[1], until: g.t + P.laufT };
      g.events.push({ type: 'gebengehen', player: pl.id, to: gg.to, x: best[0], z: best[1] });
    }
    if (g.t > gg.run.until) { br.gg = null; return false; }
    this.moveTo(inp, pl, gg.run.x, gg.run.z, true, 0.6);
    inp.speedCap = 1;
    return true;
  }

  // Anspielstation: freien Raum vor dem Ball suchen
  support(pl, br, inp, L) {
    const g = this.g, b = g.ball, cage = g.cage, team = pl.team;
    const pp = g.passPlan;
    // n7 E3: Traumpass zu mir → mit der Chance perfektBot direkt abnehmen (Schuss vormerken, sobald der Ball bald da ist)
    const pf = g.perfekt;
    if (pf && pf.to === pl.id && !pf.used && br.pfT !== pf.t && this.ttb[pl.id].t < 0.7) {
      br.pfT = pf.t;
      if (g.rng.next() < g.P.perfektBot) pl.kickAt({ kind: 'shot', auto: true, mode: 'std', power: Math.min(1, 0.7 + L.shotPow + 0.2 * g.rng.next()), noise: L.aimNoise, skill: L.skill });
    }
    if (pp && pp.to === pl.id && b.held < 0 && g.t < pp.t + 1.2) { // Pass in den Laufweg: Empfänger-Hilfe (wie beim Menschen)
      inp.mx = 0; inp.mz = 0; inp.speedCap = 1;
      return;
    }
    if (g.passTo === pl.id && g.t - g.lastTouchT < 1.5 && b.held < 0) { // Pass kommt: entgegenlaufen
      const tt = this.ttb[pl.id];
      this.moveTo(inp, pl, tt.x, tt.z, true, 0.5);
      return;
    }
    if (g.t >= br.next && g.P.deckung) {
      br.next = g.t + L.think * 2;
      br.spot = this.supportSpot(pl);
    } else if (g.t >= br.next) {
      br.next = g.t + L.think * 2;
      let best = null, bs = -1e9;
      const dir = this.g.vor(team);
      for (let i = 0; i < 12; i++) {
        const ax = b.p.x + dir * (2 + (i % 4) * 2), az = g.seite * [-1, 1, 0][Math.floor(i / 4)] * (2.5 + (i % 2)) + b.p.z * 0.2;
        const x = clamp(ax, -cage.hx + 1.5, cage.hx - 1.5), z = clamp(az, -cage.hz + 1, cage.hz - 1);
        let open = 9; for (const o of g.players) if (o.team !== team) open = Math.min(open, Math.hypot(o.x - x, o.z - z));
        const lane = this.laneFree(team, b.p.x, b.p.z, x, z);
        const dBall = Math.hypot(x - b.p.x, z - b.p.z);
        let s = Math.min(open, 4) + Math.min(lane, 2) * 0.8 + this.fwd(team, x) * 0.12 - Math.abs(dBall - 6) * 0.25 - Math.hypot(x - pl.x, z - pl.z) * 0.08;
        if (g.rules.inBox(1 - team, x, z)) s -= 1.5;
        if (s > bs) { bs = s; best = [x, z]; }
      }
      br.spot = best;
    }
    if (br.spot) {
      // Peter 22.11. (vorstoss): Lauf in den Raum vor dem Tor im Sprint, solange er noch weit weg ist
      const vor = (this.taktik && this.taktik.konter(team, g.t)) || g.P.vorstoss && Math.abs(this.oppGoalX(team) - br.spot[0]) <= 7.2 && Math.hypot(br.spot[0] - pl.x, br.spot[1] - pl.z) > 2.5;
      this.moveTo(inp, pl, br.spot[0], br.spot[1], vor, 1.5);
    }
  }

  // Peter 13.11. (?deckung): Anspielstation seitlich versetzt und gestaffelt statt neben dem Ballführer. Erster Unterstützer
  // (der weiter vorn stehende): andere Feldseite in z (|z − Ballführer.z| ≥ 3,5 m), 2–6 m vor dem Ball Richtung Tor; zweiter
  // Unterstützer (falls vorhanden): tiefer (1–4 m hinter dem Ball), anders versetzt. Strafe für |Δx| < 1,5 m UND |Δz| < 3 m zu
  // Mitspielern (Ballführer bzw. deren Laufziel). Bisherige Terme (frei, Passweg, Raumgewinn, Abstand zum Ball, Laufweg) bleiben.
  supportSpot(pl) {
    const g = this.g, b = g.ball, cage = g.cage, team = pl.team, R = g.rules, kp = R.keeper[team];
    const dir = this.g.vor(team);
    const own = this.ownerTeam === team && this.owner !== kp ? g.players[this.owner] : null;
    const rx = own ? own.x : b.p.x, rz = own ? own.z : b.p.z;
    // Mitspieler: Ballführer (Position), andere Unterstützer (ihr Laufziel, sonst Position)
    const mates = [];
    let rank = 0;
    for (const m of g.players) {
      if (m.team !== team || m.id === pl.id || m.id === kp) continue;
      const mb = this.brain[m.id];
      mates.push(mb.role === 'support' && mb.spot && m.id !== this.owner ? mb.spot : [m.x, m.z]);
      // Rang: weiter vorn stehende Unterstützer zuerst (bei Gleichstand die kleinere Id)
      if (mb.role === 'support' && m.id !== this.owner) { const d = this.fwd(team, m.x) - this.fwd(team, pl.x); if (d > 0.01 || (Math.abs(d) <= 0.01 && m.id < pl.id)) rank++; }
    }
    // Seite: gegenüber dem Ballführer; steht er mittig (|z| < 1), beide Seiten
    const sides = Math.abs(rz) < 1 ? [g.seite, -g.seite] : [-Math.sign(rz)];
    const zs = [];
    for (const s of sides) for (const k of [0, 1, 2, 3]) {
      const z = s * (1.5 + k * 1.6); // 1,5 … 6,3 m von der Mitte
      if (Math.abs(z - rz) >= (rank ? 2.5 : 3.5) && Math.abs(z) <= cage.hz - 1) zs.push(z);
    }
    if (!zs.length) zs.push(clamp(rz - Math.sign(rz || g.seite) * 3.5, -cage.hz + 1, cage.hz - 1));
    const xs = rank ? [-1, -2.5, -4] : [2, 3.3, 4.6, 6];
    const stat = this.taktik ? this.taktik.T[team].station : 6, vorw = this.taktik ? this.taktik.T[team].vorw : 0.12;
    let best = null, bs = -1e9;
    // Peter 22.11. (vorstoss): vordere Anspielstation läuft auch in den freien Raum vor dem gegnerischen Tor (3,5–7 m vor der
    // Grundlinie, außerhalb des Torraums) – Bonus vorK für Tornähe, Passweg zählt weniger (die Pässe gehen hoch)
    const P = g.P;
    if (P.vorstoss && !rank && own && this.fwd(team, b.p.x) > -cage.hx / 3) {
      const gx = this.oppGoalX(team);
      for (const d of [3.5, 4.5, 5.5, 7]) for (const z0 of [-3, -1.5, 0, 1.5, 3]) {
        const x = gx - dir * d, z = g.seite * z0;
        if (this.fwd(team, x) <= this.fwd(team, b.p.x) + 1 || R.inBox(1 - team, x, z, 0.3)) continue;
        let open = 9; for (const o of g.players) if (o.team !== team) open = Math.min(open, Math.hypot(o.x - x, o.z - z));
        const lane = this.laneFree(team, b.p.x, b.p.z, x, z);
        let s = Math.min(open, 4) + Math.min(lane, 2) * 0.4 + P.vorK * (1 - Math.min(1, Math.hypot(gx - x, z) / 10)) + this.fwd(team, x) * vorw - Math.hypot(x - pl.x, z - pl.z) * 0.05;
        for (const [mx, mz] of mates) if (Math.abs(mx - x) < 1.5 && Math.abs(mz - z) < 3) s -= 2.5;
        if (s > bs) { bs = s; best = [x, z]; }
      }
    }
    for (const fx of xs) for (const az of zs) {
      const x = clamp(b.p.x + dir * fx, -cage.hx + 1.5, cage.hx - 1.5), z = clamp(az, -cage.hz + 1, cage.hz - 1);
      let open = 9; for (const o of g.players) if (o.team !== team) open = Math.min(open, Math.hypot(o.x - x, o.z - z));
      const lane = this.laneFree(team, b.p.x, b.p.z, x, z);
      const dBall = Math.hypot(x - b.p.x, z - b.p.z);
      let s = Math.min(open, 4) + Math.min(lane, 2) * 0.8 + this.fwd(team, x) * vorw - Math.abs(dBall - stat) * 0.25 - Math.hypot(x - pl.x, z - pl.z) * 0.08;
      if (R.inBox(1 - team, x, z) || R.inBox(team, x, z, 0.5)) s -= 1.5;
      for (const [mx, mz] of mates) if (Math.abs(mx - x) < 1.5 && Math.abs(mz - z) < 3) s -= 2.5; // „nebeneinander“
      if (s > bs) { bs = s; best = [x, z]; }
    }
    return best;
  }

  // Peter 13.11. (?deckung): Manndeckung torseitig. Fester Gegenspieler = nächster freier gegnerischer Feldspieler (nicht der
  // Ballführer bzw. bei losem Ball nicht der Gegner, der zuerst am Ball ist), mindestens 1,5 s gehalten, nie zwei Decker auf
  // denselben. Stellung: auf der Linie Gegner → Mitte des eigenen Tors, 1,2–1,8 m vor ihm (ballnah enger), leicht zur Ballseite.
  // → true = Eingabe gesetzt (sonst bisheriges Decken)
  mannDecken(pl, br, inp) {
    const g = this.g, b = g.ball, R = g.rules, team = pl.team, cage = g.cage;
    const gx = R.goalX(team);
    let first = -1, ft = 1e9; // loser Ball: der Gegner, der zuerst dran ist, gilt als Ballführer
    if (this.ownerTeam < 0) for (const o of g.players) if (o.team !== team && o.id !== R.keeper[o.team] && this.ttb[o.id].t < ft) { ft = this.ttb[o.id].t; first = o.id; }
    const taken = new Set();
    for (const m of g.players) if (m.team === team && m.id !== pl.id && this.brain[m.id].role === 'cover' && this.brain[m.id].mark != null) taken.add(this.brain[m.id].mark);
    const ok = (o) => o && o.team !== team && o.id !== R.keeper[o.team] && o.id !== this.owner && o.id !== first && !taken.has(o.id);
    let mk = br.mark != null ? g.players[br.mark] : null;
    if (!ok(mk) || g.t - br.markT >= 1.5) {
      let best = null, bd = 1e9;
      for (const o of g.players) { if (!ok(o)) continue; const d = Math.hypot(o.x - pl.x, o.z - pl.z) - (mk && o.id === mk.id ? 1.0 : 0); if (d < bd) { bd = d; best = o; } }
      if (!best) { br.mark = null; return false; }
      if (!mk || best.id !== mk.id) { br.mark = best.id; br.markT = g.t; } else br.markT = g.t - 1.0; // gleicher Gegner: in 0,5 s neu prüfen
      mk = best;
    }
    // Gegner etwas vorausgedacht (0,25 s)
    const ox = mk.x + mk.vx * 0.25, oz = mk.z + mk.vz * 0.25;
    const ux0 = gx - ox, uz0 = -oz, ul = Math.hypot(ux0, uz0) || 1, ux = ux0 / ul, uz = uz0 / ul;
    const dB = Math.hypot(b.p.x - ox, b.p.z - oz);
    const dd = Math.min(clamp(1.2 + (dB - 3) * 0.08, 1.2, 1.8), ul * 0.5);
    // leicht zur Ballseite (quer zur Deckungslinie, höchstens 0,5 m)
    const qx = -uz, qz = ux, side = (b.p.x - ox) * qx + (b.p.z - oz) * qz;
    const sh = clamp(side * 0.1, -0.5, 0.5);
    let x = ox + ux * dd + qx * sh, z = oz + uz * dd + qz * sh;
    if (this.taktik) x = this.taktik.tiefe(team, x, gx); // Stil: Konter und Riegel stehen tiefer, Gegenpressing höher
    if (R.inBox(team, x, z, 0.3)) { const dx = x - gx, d = Math.hypot(dx, z) || 1, rad = g.P.torraum + 0.4; x = gx + dx / d * rad; z = z / d * rad; }
    const bx = x - b.p.x, bz = z - b.p.z, bd = Math.hypot(bx, bz);
    if (bd < 2) { const vx = bd > 0.01 ? bx / bd : -this.g.vor(team), vz = bd > 0.01 ? bz / bd : 0; x = b.p.x + vx * 2; z = b.p.z + vz * 2; }
    x = clamp(x, -cage.hx + 1, cage.hx - 1); z = clamp(z, -cage.hz + 1, cage.hz - 1);
    const far = Math.hypot(x - pl.x, z - pl.z);
    // auf der falschen Seite (Gegner näher am eigenen Tor als ich) oder weit weg: sprinten
    const behind = Math.hypot(gx - pl.x, pl.z) > Math.hypot(gx - mk.x, mk.z) - 0.5;
    this.moveTo(inp, pl, x, z, far > 3 || (behind && far > 1.5), 0.8);
    return true;
  }

  // Decker: Passweg zum gefährlichsten freien Gegner zustellen
  cover(pl, br, inp, L) {
    const g = this.g, b = g.ball, R = g.rules, team = pl.team;
    if (g.P.deckung && this.mannDecken(pl, br, inp)) return;
    const gx = R.goalX(team);
    // Peter 02.12. (4 gegen 4, zwei Decker): nicht beide auf denselben Gegner. Nur mit mehr als drei je Mannschaft (bei 3 gegen 3 gibt
    // es einen Decker; der Tormann zählt nicht, seine Rolle kann von früher stehen geblieben sein)
    let besetzt = null, nTeam = 0;
    for (const m of g.players) if (m.team === team) nTeam++;
    if (nTeam > 3) for (const m of g.players) { const mb = this.brain[m.id]; if (m.team === team && m.id !== pl.id && m.id !== R.keeper[team] && mb.role === 'cover' && mb.coverId >= 0) (besetzt || (besetzt = new Set())).add(mb.coverId); }
    let target = null, bestD = 1e9;
    for (const o of g.players) {
      if (o.team === team || o.id === this.owner || o.id === R.keeper[o.team]) continue;
      if (besetzt && besetzt.has(o.id)) continue;
      if (Math.hypot(o.x - b.p.x, o.z - b.p.z) < 2) continue; // am Ball im Zweikampf: nicht decken
      const d = Math.abs(gx - o.x);
      if (d < bestD) { bestD = d; target = o; }
    }
    br.coverId = target ? target.id : -1;
    let x, z;
    if (target) { // zwischen Ball und Gegner, etwas zum eigenen Tor versetzt
      x = b.p.x * 0.4 + target.x * 0.6 - 0.8 * this.g.vor(team); z = b.p.z * 0.4 + target.z * 0.6;
    } else { x = (b.p.x + gx) / 2; z = b.p.z / 2; }
    if (R.inBox(team, x, z, 0.3)) { const dx = x - gx, dz = z, d = Math.hypot(dx, dz) || 1, rad = g.P.torraum + 0.4; x = gx + dx / d * rad; z = dz / d * rad; }
    // Nie in den Ballbereich (sonst steht der Decker den Spielern am Ball im Weg)
    const bx = x - b.p.x, bz = z - b.p.z, bd = Math.hypot(bx, bz);
    if (bd < 2) { const ux = bd > 0.01 ? bx / bd : -this.g.vor(team), uz = bd > 0.01 ? bz / bd : 0; x = b.p.x + ux * 2; z = b.p.z + uz * 2; }
    x = clamp(x, -g.cage.hx + 1, g.cage.hx - 1); z = clamp(z, -g.cage.hz + 1, g.cage.hz - 1);
    this.moveTo(inp, pl, x, z, Math.hypot(x - pl.x, z - pl.z) > 4, 1.2);
    void L;
  }

  // Absicherung / „letzte Hand“: zwischen Ball und Tor, Schüsse abwehren (hechten), Ball aufnehmen, abwerfen.
  // Nacht 2c: dieselbe Logik steuert den Auto-Torwart des Menschen (humanKeeper, human = true): keine eigenen Pässe
  // oder Schüsse, Abwurf erst nach P.autoWurf s ohne Eingabe; laufen darf der Mensch selbst (Stick gewinnt).
  // K = Tormann-Werte (KEEPER_LEVELS bzw. HUMAN_KEEPER), L = Mannschaft (Abwurf-Entscheidung).
  keeper(pl, br, inp, L, K, human = false) {
    const g = this.g, b = g.ball, R = g.rules, P = g.P, cage = g.cage, team = pl.team;
    const gx = R.goalX(team), side = this.g.vor(team);
    inp.speedCap = K.move;
    if (b.held === pl.id && P.halten > 0) { this.keeperRelease(pl, br, inp, L, human); return; }
    if (b.held === pl.id) { // Ball in der Hand: Abwurf, sobald ein Mitspieler frei anspielbar ist (?halten=0: Nacht 2d)
      if (human) { if (br.idleT < P.autoWurf) { br.throwAt = -1; return; } if (br.throwAt < 0) br.throwAt = g.t; }
      else if (br.throwAt < 0) br.throwAt = g.t + 0.8 + g.rng.next() * 0.8 + (1 - L.catchSkill) * 0.6;
      // Abwurf nur bei freiem Passweg (gute Tormänner: ≥ 2 m zum Weg, Empfänger ≥ 2,3 m frei) – sonst warten bzw.
      // spät weit abschlagen; ein abgefangener Abwurf am Torraum ist fast immer ein Gegentor
      const safe = L.catchSkill > 0.5;
      const mate = g.t >= br.throwAt ? R.bestMate(pl, true, safe ? 1.6 : 1.2, safe ? 2.0 : 1.5) : null;
      const late = pl.holdT > 3.6 + L.catchSkill;
      if (mate || late) {
        if (mate) { inp.aimX = mate.x + mate.vx * 0.5; inp.aimZ = mate.z + mate.vz * 0.5; }
        const far = mate ? Math.hypot(mate.x - pl.x, mate.z - pl.z) : 99;
        if (far > 13) { // niemand frei: Abschlag weit in die gegnerische Hälfte, zur freieren Seite
          const any = R.bestMate(pl);
          inp.aimX = this.g.vor(team) * 6; inp.aimZ = any ? any.z : 0;
          inp.punt = true;
        } else inp.throw = true;
        br.throwAt = -1; this.stats.throws++;
      }
      this.moveTo(inp, pl, gx + side * 1.6, clamp(pl.z, -1.5, 1.5), false, 1);
      return;
    }
    br.throwAt = -1;
    // Neuer Ball im Spiel: Fang-Sicherheit und Stellungsfehler neu würfeln (Stärke); W2: Stellungsfehler quer zur Spielrichtung (· seite)
    if (g.lastTouchT !== br.rollT) { br.rollT = g.lastTouchT; br.catchRoll = g.rng.next(); br.diveUsed = false; br.diveWant = 0; br.posErr = g.seite * K.posErr * clamp(g.rng.gauss(), -2, 2); }
    inp.fumble = br.catchRoll < K.fumble;
    const inOwnBox = R.inBox(team, b.p.x, b.p.z, 0.3);
    // Schuss aufs Tor? Kreuzt der Ball die Linie des Tormanns im Tor-Bereich?
    const vtow = -side * b.v.x;
    // Wunsch 09.12. (Penalty-Schießen, ?penFuehrung=0 = aus): ein Ball, den der Schütze eng führt (Bots.owner), ist kein Schuss – sonst
    // hechtet der Tormann jedem Anlauf entgegen (der vorgelegte Ball rollt mit > 4 m/s aufs Tor) und liegt, wenn der Schütze ihn umspielt
    const gefuehrt = (P.penFuehrung && R.phase === 'penalty' && this.ownerTeam === 1 - team) || (this.tw11() && this.amFuss(team)); // (Peter 01.01.2027: auch im Spiel)
    // Bereit machen: Gegner führt den Ball aufs Tor zu (≤ 9 m) → beim Schuss ist ein Teil der Reaktionszeit schon vorbei
    if (gefuehrt && this.tw11() && vtow > 1 && Math.hypot(b.p.x - gx, b.p.z) < 9) { if (!(br.ahnBis > g.t - 0.1)) br.ahnAb = g.t; br.ahnBis = g.t; }
    // Sonntagsschuss (Peter 02.01.2027): er hechtet immer, zur richtigen Seite, nur knapp zu kurz
    const so = g.sonder && vtow > 4 && b.held < 0 ? g.sonder.sonntagGegen(team) : null;
    if (so && !br.diveUsed && R.handsOk(pl)) {
      inp.autoCatch = true; inp.hand = true; inp.mx = 0; inp.mz = 0; inp.sprint = false;
      const tc = (pl.x - b.p.x) / b.v.x;
      if (g.t - so.t >= P.sonntagSprung && tc > 0) {
        const dz = so.z * 0.9 - pl.z, T = clamp(tc + 0.12, P.diveT, P.hechtTMax), s1 = 0.35 * tc + 0.65 * (tc - tc * tc / (2 * T));
        inp.dive = true; inp.diveX = side * P.hechtVor; inp.diveZ = Math.sign(dz) || 1; inp.diveT = T;
        inp.diveSp = clamp((Math.abs(dz) - 0.6 * P.diveReach * K.diveReach - P.sonntagKurz) / Math.max(0.05, s1), 2.2, P.diveSpeed);
        br.diveUsed = true; this.stats.dives++;
      }
      return;
    }
    if (vtow > 4 && b.held < 0 && !gefuehrt) {
      const tc = (pl.x - b.p.x) / (b.v.x || 1e-6);
      if (tc > 0 && tc < 1.2) {
        const zc = b.p.z + b.v.z * tc, yc = b.p.y + b.v.y * tc - 0.5 * P.g * tc * tc;
        if (Math.abs(zc) < cage.gw + 0.5 && yc < cage.gH + 0.3) {
          // n13: vom Jonglier-Fallrückzieher überrascht – der Tormann sieht den Schuss um jonglUeberrascht s später
          if (br.shotSeen < 0) br.shotSeen = g.t + (g.ueberrascht && g.t < g.ueberrascht.bis && g.ueberrascht.team !== pl.team ? g.ueberrascht.dt : 0);
          const ahn = this.tw11() && br.ahnBis > br.shotSeen - 0.15 ? Math.min(Math.max(0, K.react - (P.tw11Rest >= 0 ? P.tw11Rest : K.rest ?? K.react) - (br.catchRoll - 0.5) * P.tw11Streu), br.ahnBis - br.ahnAb) : 0;
          const seen = g.t - br.shotSeen + ahn;
          inp.autoCatch = true; inp.hand = true;
          if (seen < K.react) { inp.mx = 0; inp.mz = 0; inp.sprint = false; } // noch nicht reagiert: stehen bleiben, nicht weiterlaufen
          else { // Reaktionszeit auf einen Schuss (Mensch ≈ 0,2–0,3 s)
            // Stellungsfehler nur bei scharfen Schüssen (einen langsamen Ball sieht er kommen)
            const zk = zc + (br.posErr || 0) * 0.5 * clamp((b.v.len() - 9) / 9, 0, 1), dz = zk - pl.z;
            // Nacht 2d: Beim ersten Hinsehen entscheidet er, ob er hechtet (Ball weit genug neben ihm) – dann bleibt er
            // im Absprung stehen (kein Hinlaufen, das den Abstand auffrisst) und springt spätestens P.hechtVorlauf s vorher
            if (P.hechten && !br.diveUsed && !br.diveWant) br.diveWant = this.diveWanted(K, zc, dz) ? 1 : -1;
            if (br.diveWant > 0 && !br.diveUsed) { inp.mx = 0; inp.mz = 0; inp.sprint = false; }
            else this.moveTo(inp, pl, pl.x, zk, true, 0.3);
            if (!br.diveUsed && R.handsOk(pl)) {
              const dive = P.hechten && br.diveWant > 0 ? this.diveChoice(K, dz, tc) : this.diveChoice2c(K, dz, tc);
              if (dive) {
                inp.dive = true; inp.diveX = side * P.hechtVor; inp.diveZ = Math.sign(dz); inp.diveT = dive.T; inp.diveSp = dive.sp;
                br.diveUsed = true; this.stats.dives++;
              }
            }
          }
          return;
        }
      }
    }
    br.shotSeen = -1;
    // Loser Ball im eigenen Torraum oder knapp davor: holen (im Torraum mit den Händen)
    const tt = this.ttb[pl.id];
    let oppBest = 9; for (const o of g.players) if (o.team !== team) oppBest = Math.min(oppBest, this.ttb[o.id].t);
    if ((inOwnBox || R.inBox(team, tt.x, tt.z)) && b.held < 0 && tt.t < oppBest + 0.4 && b.p.y < 2.2 && this.holenOk(pl, tt, oppBest)) {
      inp.autoCatch = true; inp.hand = true;
      this.moveTo(inp, pl, tt.x, tt.z, true, 0.4);
      // (Nacht 2e: Rückpass – keine Hände, dann spielt er ihn auch im Torraum mit dem Fuß weiter)
      if (!human && (!R.inBox(team, pl.x, pl.z, -0.2) || R.backPassBlock(pl)) && !pl.pending && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.3) this.decide(pl, br, L, true);
      return;
    }
    // Eigener Ballbesitz am Fuß (Tormann dribbelt): schnell abspielen
    if (this.owner === pl.id && !human) {
      if (!pl.pending) this.decide(pl, br, L, true);
      this.moveTo(inp, pl, b.p.x, b.p.z, false, 0.4);
      return;
    }
    // n7 E1 #3: Herauslaufen 1 gegen 1 (Wettlauf zum Schusspunkt), draußen blocken
    if (P.raus && this.rausLauf(pl, br, inp, K, team, gx, side)) return;
    pl.block = 0;
    // Stellungsspiel: auf der Linie Tormitte → Ball, je nach Ballentfernung weiter vor
    const bx = b.p.x + b.v.x * 0.25, bz = b.p.z + b.v.z * 0.25;
    const dx = bx - gx, dz = bz, d = Math.hypot(dx, dz) || 1;
    const own = this.ownerTeam === team;
    // Nacht 2b: Schüsse zielen jetzt genau ins freie Eck → vorsichtiger stehen: Ball in Schussweite (Gegner am Ball
    // oder loser Ball < 9 m) höchstens 1,3 m vor der Linie; nur bei eigenem Ballbesitz weiter heraus. Schnell zurück.
    const danger = !own && d < 9;
    const rk = danger ? clamp(0.6 + 0.1 * d, 0.75, 1.5) : clamp(0.7 + 0.12 * d + (own ? 1.0 : 0), 0.9, own ? 3.0 : 2.2);
    const kx = gx + dx / d * rk;
    let kz0 = dz / d * rk;
    // n7 E1 #2: Winkelhalbierende zwischen Ball → linker und Ball → rechter Pfosten (Tiefe wie bisher) – schließt die kurze Ecke
    if (P.winkel && Math.abs(bx - gx) > 0.3) {
      const al = Math.hypot(gx - bx, -cage.gw - bz), ar = Math.hypot(gx - bx, cage.gw - bz);
      const ux = (gx - bx) / al + (gx - bx) / ar, uz = (-cage.gw - bz) / al + (cage.gw - bz) / ar;
      if (Math.abs(ux) > 1e-3) kz0 += (bz + uz / ux * (kx - bx) - kz0) * Math.min(1, P.winkel); // winkel = Anteil (0 … 1)
    }
    const kz = clamp(kz0 + (danger ? br.posErr || 0 : 0), -cage.gw - 0.3, cage.gw + 0.3), weg = Math.hypot(kx - pl.x, kz - pl.z);
    const falsch = !own && weg > 0.6 && ((this.linieAn() && d < 14 && this.neben(pl, gx) > 0.3) // Peter 31.12.: nicht zwischen Ball und Tor → schnell zurück
      || (this.tw11() && !R.inBox(team, pl.x, pl.z))); // Peter 01.01.2027: draußen ohne Aufgabe → schnell zurück
    if (falsch) inp.speedCap = Math.max(inp.speedCap, 0.95);
    this.moveTo(inp, pl, kx, kz, falsch || (danger && weg > 1.2), 0.6);
    inp.autoCatch = inOwnBox; inp.hand = inOwnBox;
  }

  // Peter 31.12.2026 (params.js torwartLinie): Tormann bleibt zwischen Ball und Tor
  linieAn() { return this.g.P.torwartLinie > 0 && this.g.rules.phase === 'play'; }
  // m, die er außerhalb des Dreiecks Ball – Pfosten – Pfosten steht (0 = zwischen Ball und Tor)
  neben(pl, gx) {
    const b = this.g.ball.p, gw = this.g.cage.gw, t = (pl.x - b.x) / ((gx - b.x) || 1e-6);
    if (t < 0) return Math.hypot(pl.x - b.x, pl.z - b.z); // der Ball liegt näher am Tor als er
    const u = Math.min(1, t), m = b.z * (1 - u);
    return Math.max(0, Math.abs(pl.z - m) - gw * u);
  }
  // Peter 01.01.2027 (params.js tw11): 1 gegen 1 ohne zu frühen Hechtsprung und ohne Ausflug aus dem Torraum
  tw11() { return this.g.P.tw11 > 0 && this.g.rules.phase === 'play'; }
  // Führt ein Gegner den Ball noch am Fuß? Nach einem Schuss oder Pass (kickT läuft seit der letzten Berührung) nicht mehr
  amFuss(team) {
    if (this.ownerTeam !== 1 - team) return false;
    const g = this.g, c = g.players[this.owner];
    return c.selfKick || c.kickT > g.t - g.lastTouchT + 0.02;
  }
  // Losen Ball holen? Neben dem Tor nur, wenn er klar als Erster dort ist oder ihn schon greifen kann
  holenOk(pl, tt, oppBest) {
    if (!this.linieAn()) return true;
    const g = this.g, P = g.P, b = g.ball.p;
    if (Math.abs(tt.z) <= g.cage.gw + P.linieRand || Math.hypot(b.x - pl.x, b.z - pl.z) < P.catchReach) return true;
    return this.ownerTeam !== 1 - pl.team && tt.t + P.linieVor < oppBest;
  }

  // n7 E1 #3 (Vorlage A/B, angepasst): Herauslaufen. Ein Gegner führt den Ball aufs Tor zu; Schusspunkt = rausD m vor der Tormitte
  // auf seinem Weg. Ist kein Mitspieler mindestens rausMarge m näher am Schusspunkt als der Angreifer, läuft der Tormann ihm
  // entgegen – höchstens bis Torraumkante + rausMax m, ein zweiter Angreifer nah am Tor bremst auf 70 % des Wegs. Außerhalb
  // des Torraums (keine Hände) blockt er: Beine gespreizt (pl.block → breiterer Körper für flache Bälle). → true = übernommen
  rausLauf(pl, br, inp, K, team, gx, side) {
    const g = this.g, b = g.ball, P = g.P;
    if (this.ownerTeam !== 1 - team || b.held >= 0) { pl.block = 0; return false; }
    const c = g.players[this.owner];
    const cdx = c.x - gx, cdz = c.z, cd = Math.hypot(cdx, cdz) || 1;
    const linie = this.linieAn();
    if (cd > P.rausD + P.rausVor || cd < 1.2 || side * cdx < 0.5 || (linie && side * cdx < cd * Math.cos(P.rausWinkel * Math.PI / 180))) { pl.block = 0; return false; }
    // läuft er aufs Tor zu (oder steht er schon nah davor)?
    const toward = -(c.vx * cdx + c.vz * cdz) / cd;
    if (toward < 1 && cd > P.rausD + 1) { pl.block = 0; return false; }
    const sx = gx + cdx / cd * Math.min(P.rausD, cd), sz = cdz / cd * Math.min(P.rausD, cd);
    const dA = Math.hypot(c.x - sx, c.z - sz);
    let attackers = 0;
    for (const o of g.players) {
      if (o.team === team && o.id !== pl.id && Math.hypot(o.x - sx, o.z - sz) + P.rausMarge <= dA) { pl.block = 0; return false; } // ein Verteidiger ist früher dort
      if (o.team !== team && o.id !== c.id && Math.hypot(o.x - gx, o.z) < cd + 1) {
        attackers++;
        // freier zweiter Angreifer nah am Tor (kein Verteidiger ≤ 1,5 m): nicht herauslaufen – sonst Querpass ins leere Tor
        if (Math.hypot(o.x - gx, o.z) < 7 && !g.players.some((d) => d.team === team && d.id !== pl.id && Math.hypot(d.x - o.x, d.z - o.z) < 1.5)) { pl.block = 0; return false; }
      }
    }
    // Ziel: dem Angreifer entgegen, mit Abstand rausAbst m; im Torraum (Hände) bleiben (Weg × Anteil der Stufe). Ist der Angreifer
    // allein schon nah an der Torraumkante (≤ Kante + rausMax + rausAbst), geht er ihm entgegen (Stufe 1/2 und Mensch ganz, Stufe 3
    // halb – sonst kassierte sie im Spiel mehr), höchstens bis Kante + rausMax
    // (dort blocken); ein zweiter Angreifer bremst auf 70 %
    const abst = g.rules.phase === 'penalty' ? P.penRausAbst : P.rausAbst; // (Wunsch 09.12.: im Penalty-Schießen geht er näher an den Schützen)
    const k = attackers ? 0.7 : 1, meet = Math.max(0.8, cd - abst);
    const nah = !attackers && cd <= P.torraum + P.rausMax + abst;
    const tdist = nah ? 1.0 + Math.max(0, Math.min(P.torraum + P.rausMax, meet) - 1.0) * Math.min(1, 2 * (K.raus ?? 0.5)) // (Stufe 3 halber Weg)
      : 1.0 + (Math.min((P.torraum - 0.4) * k, meet) - 1.0) * (K.raus ?? 0.5); // Anteil je Stufe
    // (Stellungsfehler der Stufe wie beim normalen Stellungsspiel)
    let tx = gx + cdx / cd * tdist, tz = cdz / cd * tdist + (br.posErr || 0);
    if (linie) { // Peter 31.12.: auf der Linie Tormitte → Ball, höchstens linieRand m neben den Pfosten
      const lx = b.p.x - gx, lz = b.p.z, l = Math.hypot(lx, lz) || 1, rand = g.cage.gw + P.linieRand, td = Math.min(tdist, rand / Math.max(1e-3, Math.abs(lz / l)));
      tx = gx + lx / l * td; tz = clamp(lz / l * td + (br.posErr || 0), -rand, rand);
    }
    if (this.tw11()) { // im Torraum bleiben; Ball nah → hin und zugreifen
      const r = P.torraum - P.tw11Rand, bx = b.p.x - gx, bz = b.p.z, nahB = Math.hypot(b.p.x - pl.x, bz - pl.z) < P.tw11Nah && Math.hypot(bx, bz) < P.torraum + 0.5;
      if (nahB) { const rd = g.cage.gw + P.linieRand; tx = b.p.x; tz = linie ? clamp(b.p.z, -rd, rd) : b.p.z; } // (nie neben das Tor)
      const l = Math.hypot(tx - gx, tz); if (l > r) { tx = gx + (tx - gx) * r / l; tz *= r / l; }
    }
    this.moveTo(inp, pl, tx, tz, true, 0.3);
    inp.speedCap = Math.max(inp.speedCap, 0.95);
    const inBox = g.rules.inBox(team, pl.x, pl.z);
    inp.autoCatch = inBox; inp.hand = inBox;
    // Blocken außerhalb der Hände: Angreifer nah (≤ 2,2 m) → Beine spreizen
    pl.block = !inBox && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 2.2 ? 1 : 0;
    if (pl.block) { pl.tech = 'blocken'; pl.techT = Math.min(pl.techT, 0.2); }
    return true;
  }

  // Nacht 2e (Peter: „lass den Torwart nicht den Ball so lange in die Hand nehmen“): Ball in der Hand → schnell weiter.
  // Ab 0,3–0,7 s (aufgestanden, umgeschaut) Abwurf auf einen sicher anspielbaren Mitspieler (gute Tormänner strenger), ab
  // 0,75·P.halten s auch auf einen weniger freien (Weg ≥ 1,2 m, nie abfangbar), spätestens nach P.halten + 0,8 s weiter Abschlag in
  // die freiere Hälfte – nie ein Abwurf in einen zugestellten Weg vor dem eigenen Tor. Auto-Torwart des Menschen: erst nach
  // P.autoWurf s ohne Eingabe (der Mensch kann vorher selbst abwerfen), dann dieselbe Leiter.
  keeperRelease(pl, br, inp, L, human) {
    const g = this.g, R = g.rules, P = g.P, team = pl.team;
    const gx = R.goalX(team), side = this.g.vor(team);
    this.moveTo(inp, pl, gx + side * 1.6, clamp(pl.z, -1.5, 1.5), false, 1);
    if (pl.hand.mode !== 'hold') { br.throwAt = -1; return; }            // liegt noch (Hechtsprung): erst aufstehen
    if (human && br.idleT < P.autoWurf) { br.throwAt = -1; return; }
    if (br.throwAt < 0) br.throwAt = human ? g.t : g.t + (pl.holdT > 0.5 ? 0.1 + g.rng.next() * 0.2 : 0.3 + g.rng.next() * 0.4); // nach dem Hechtsprung: gleich nach dem Aufstehen
    if (g.t < br.throwAt) return;
    const late = pl.holdT >= 0.75 * P.halten, last = pl.holdT >= P.halten + 0.8 || (human && br.idleT >= P.autoWurf + 1);
    const safe = L.catchSkill > 0.5;
    // n15 E9: bevorzugt in den Lauf des Vorstürmers (sobald er ≥ 0,5 s läuft), sonst wie bisher sicher kurz
    // (wartet, bis der Vorstürmer über der Mittellinie ist – höchstens anspielWarten s Haltezeit)
    if (P.anspiel && this._ansp && this._ansp.team === team && this._ansp.runner >= 0 && pl.holdT < P.anspielWarten && g.players[this._ansp.runner].x * side < 0.3) return;
    const az = P.anspiel && this._ansp && this._ansp.team === team ? this.anspielZiel(pl) : null;
    if (az) { inp.aimX = az[0]; inp.aimZ = az[1]; inp[az[2]] = true; br.throwAt = -1; this.stats.throws++; this.stats.anspiel = (this.stats.anspiel || 0) + 1; g.events.push({ type: 'anspiel', player: pl.id, to: this._ansp.runner, kind: az[2] }); return; }
    let mate = R.bestMate(pl, true, late ? 1.2 : safe ? 1.6 : 1.4, late ? 1.5 : safe ? 2.0 : 1.7, true);
    // n15 E9: kein Lauf-Abwurf möglich → sicher kurz zum Absichernden (nicht flach zum gedeckten Vorstürmer)
    if (P.anspiel && mate && this._ansp && this._ansp.team === team && mate.id === this._ansp.runner && this._ansp.support >= 0) {
      const su = g.players[this._ansp.support];
      let dO = 9; for (const o of g.players) if (o.team !== team) dO = Math.min(dO, Math.hypot(o.x - su.x, o.z - su.z));
      if (dO >= 1.5 && this.laneFree(team, pl.x, pl.z, su.x, su.z, pl.id) >= 1.2) mate = su;
    }
    const far = mate ? Math.hypot(mate.x - pl.x, mate.z - pl.z) : 99;
    if (mate && far <= 13) {
      inp.aimX = mate.x + mate.vx * 0.5; inp.aimZ = mate.z + mate.vz * 0.5; inp.throw = true;
    } else if (last || (mate && far > 13)) {
      const [ax, az] = R.freeHalfAim(pl); inp.aimX = ax; inp.aimZ = az; inp.punt = true;
    } else return;
    br.throwAt = -1; this.stats.throws++;
  }

  // Hecht-Entscheidung Nacht 2c (?hechten=0): nur wenn Laufen nicht reicht, höchstens 0,5 s vor dem Ball
  diveChoice2c(K, dz, tc) {
    const P = this.g.P, reachRun = P.vTop * K.run * tc * 0.6;
    if (Math.abs(dz) > 0.55 && Math.abs(dz) > reachRun && Math.abs(dz) < (P.diveReach * K.diveReach + P.diveSpeed * P.diveT) * K.dive + 0.3 && tc < 0.5) return { T: P.diveT, sp: P.diveSpeed };
    return null;
  }
  // Hecht-Entscheidung Nacht 2d (Peter: „Torwart soll viel mehr hechten“): Er hechtet, sobald der Ball beim ersten
  // Hinsehen mindestens P.hechtAb m neben dem Körper aufs Tor geht – auch wenn Laufen reichen würde –, und bei Bällen
  // knapp neben den Pfosten (≤ P.hechtKnapp m) als Spektakel. Nur aussichtslos weite Bälle lässt er fliegen.
  diveWanted(K, zc, dz) {
    const P = this.g.P, adz = Math.abs(dz), wide = Math.abs(zc) > this.g.cage.gw && Math.abs(zc) < this.g.cage.gw + P.hechtKnapp;
    if (adz < (wide ? 0.4 : P.hechtAb)) return false;
    return adz <= (P.diveReach * K.diveReach + P.diveSpeed * P.hechtTMax * 0.675) * K.dive + 0.9;
  }
  // Absprung bis P.hechtVorlauf s vor dem Ball; auch zu spät wirft er sich noch (vergeblich gestreckt). Die Flugphase
  // endet kurz nach dem Ball (T), das Tempo ist so gewählt, dass der Ball etwa in die ausgestreckten Hände kommt
  // (höchstens P.diveSpeed) → {T, sp} oder null (noch warten).
  diveChoice(K, dz, tc) {
    const P = this.g.P, adz = Math.abs(dz);
    if (tc > P.hechtVorlauf) return null;
    const T = clamp(tc + 0.06, P.diveT, P.hechtTMax);
    const tau = Math.min(T, tc + 0.02);
    // Seitweg bis τ bei sp = 1: Tempo fällt in der Flugphase linear von 1 auf 0,35 (stepDive)
    const s1 = 0.35 * tau + 0.65 * (tau - tau * tau / (2 * T));
    const need = adz - 0.6 * P.diveReach * K.diveReach; // die Hände (Strecke bis diveReach) holen den Rest
    const sp = clamp(need / Math.max(0.05, s1), 1.2, P.diveSpeed);
    return { T, sp };
  }

  // Auto-Torwart des Menschen (Nacht 2c, ?autotorwart=0 = alte Knöpfe): Ist der gesteuerte Spieler die „letzte Hand“,
  // übernimmt die Tormann-Logik die Hände (fangen, hechten, bei Ballbesitz nach P.autoWurf s ohne Eingabe abwerfen).
  // Der Stick gewinnt immer: bewegt der Mensch ihn, läuft er selbst; ist er los, stellt sich der Automat hin.
  // Mit Ball in der Hand bleiben Abwurf/Abschlag auf den Knöpfen (throw/punt aus main.js). Hat der Mensch einen
  // Pass/Schuss vorgemerkt, nimmt er einen losen (langsamen) Ball mit dem Fuß statt mit den Händen.
  // (Wunsch 09.12.: K = Stellungsspiel/Reaktion einer anderen Stufe, im Penalty-Schießen die Stufe der Bot-Tormänner; Hände wie HUMAN_KEEPER)
  humanKeeper(i, hin, K = HUMAN_KEEPER) {
    const g = this.g, pl = g.players[i], br = this.humanBrain, b = g.ball;
    const out = { ...hin, hand: false, dive: false, throw: !!hin.throw, punt: !!hin.punt, autoCatch: false, mx: 0, mz: 0, sprint: false, speedCap: 0 };
    const stick = Math.hypot(hin.mx || 0, hin.mz || 0) > 0.12;
    const busy = stick || hin.throw || hin.punt || hin.passDown || hin.shotDown;
    br.idleT = b.held === pl.id && !busy ? br.idleT + 1 / 120 : 0;
    const L = this.Lv(pl), H = (pl.wt && pl.wt.hk) || HUMAN_KEEPER; if (K === HUMAN_KEEPER) K = H; // (Karriere: Tormann-Wert des Tiers)
    if (g.sonder) K = g.sonder.gbTorwart(K, pl.team); // W2012: Stellungsspiel/Reaktion gegen den Gold-Boost (Hände unverändert)
    this.keeper(pl, br, out, L, K, true);
    out.catchSkill = H.catchSkill; out.fumble = br.catchRoll < H.fumble;
    out.diveReach = H.diveReach; out.catchRel = null; out.tip = 0; out.reachMul = H.reach;
    if (hin.throw || hin.punt) { out.aimX = hin.aimX; out.aimZ = hin.aimZ; out.power = hin.power; }
    if (stick) {
      out.mx = hin.mx; out.mz = hin.mz; out.sprint = hin.sprint; out.speedCap = 0;
      if (out.dive && hin.mx * out.diveX + hin.mz * out.diveZ < 0) out.dive = false; // läuft deutlich weg: kein Hechten
    }
    // Kick vorgemerkt: loser, langsamer Ball wird gespielt, nicht gefangen (Schüsse aufs Tor fängt er trotzdem)
    const shot = br.shotSeen >= 0;
    if (!shot && b.held < 0 && (pl.pending || pl.charging || pl.armed) && Math.hypot(b.v.x, b.v.z) < 8) { out.hand = false; out.autoCatch = false; }
    // n15 E1: Kick-Druck, kein Schuss aufs Tor → der Tormann läuft selbst zum Ball (Kick-Hilfe), statt sich nur zu stellen
    if (!shot && b.held < 0 && !stick && pl.pending && pl.pending.immer && g.P.kickimmer) { out.mx = 0; out.mz = 0; out.speedCap = 0; }
    return out;
  }
}
