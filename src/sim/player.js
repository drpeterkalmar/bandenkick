// Spieler: realistische Laufwerte (Sprint 7,5 m/s, 0→7 m/s in ≈ 2,5 s, Wendekreis v²/aLat), Ballführung mit echten
// Ballkontakten (kein Klebeball; Nacht 2c: leichter Ballmagnet, ?magnet=0 = aus). Pass und Schuss über die Gesten-Grammatik (src/input/gesture.js): halten =
// flach/Vollspann, tipp + halten = hoch/angeschnitten; Ziel, Technik und Stärke planen pass.js/shot.js mit der echten
// Ballphysik, Luftbälle air.js. ?treffpunkt=1 = alte Profi-Steuerung (freie Richtung, Spin aus dem Treffpunkt).
// Hilfen ziehen nur, solange der Spieler nichts Deutliches tut.
import { setKick, passDist, passScharf } from './kickplan.js';
import { perfektPass } from './perfekt.js';
import { clampCorner } from './world.js';
import { planPass, passCandidates } from './pass.js';
import { planShot } from './shot.js';
import { autoShot, einKnopfArt, eigeneHaelfte, torImFaecher, eckFlanke } from './akro.js';
import { vorStufe } from './vorwaerts.js';
import { planAir, planAirHelp, stepAir, stepFall } from './air.js';
import { rabonaFlankeBein, rabonaSchussBein, rabonaWurf, rabonaStart, rabonaStep, alsRabonaFlanke } from './rabona.js';
import { schussWahl, planMegaferse, jongliere, lupferGespielt } from './spektakel.js';
import { AIR_TECH, passFuss } from './technique.js';
import { skillCheck, skillStep, freiStep } from './skills.js';
const DEG = Math.PI / 180;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Gegner näher als d am Spieler?
const oppNear = (game, pl, d) => game.players.some((o) => o.team !== pl.team && Math.hypot(o.x - pl.x, o.z - pl.z) < d);
// Tor, auf das der Spieler spielt (wie shot.js attackGoalX, ohne Import-Zyklus)
const goalX = (game, pl) => (game.match ? game.vor(pl.team) * game.cage.hx : (Math.cos(pl.face) >= 0 ? game.cage.hx : -game.cage.hx));

// n14: Vorlage unter Druck kürzer – schirmVorlage × 1 + 0,3·(schirm − 1), höchstens 0,7
const schirmVorlage = (P) => Math.min(0.7, P.schirmVorlage * (1 + 0.3 * Math.max(0, P.schirm - 1)));
export const EMPTY_INPUT = Object.freeze({ mx: 0, mz: 0, sprint: false, pass: false, shootHeld: false, shootRelease: false, cx: 0, cy: 0, aimX: 0, aimZ: 0, aim: false });

export class Player {
  constructor(P, id = 0, team = 0) {
    this.P = P; this.id = id; this.team = team;
    this.gbLauf = 1;              // W2012 Gold-Boost: Tempo-/Antritts-Faktor (Sonderregeln.gbFaktor, je Takt in step gesetzt)
    this.schwF = 1; this.schwT = -1; // Karriere: Schwung aus einem genauen Zuspiel (Faktor aufs Lauftempo, bis zu dieser Spielzeit)
    this.wt = null;               // Karriere: Faktoren aus den Werten des Tiers (werte.js), null = ohne Kader
    this.x = 0; this.z = 0; this.vx = 0; this.vz = 0;
    this.hx = 1; this.hz = 0;     // Laufrichtung
    this.face = 0;                // Blickrichtung (rad, 0 = +x)
    this.speed = 0;
    this.sprinting = false;
    this.assistW = 0;             // aktuelles Gewicht der Ballführungs-Hilfe 0…1
    this.touchCd = 0;
    this.lastTouchT = -99;
    this.charging = false; this.charge = 0;
    this.pending = null;          // vorgemerkter Pass/Schuss
    this.kickT = 99; this.kickFoot = 1; this.touchT = 99;
    this.gait = 0;                // Laufzyklus (Grafik)
    this.lastKick = null;
    this.dribbling = false;
    this.clearT = 99;             // Zeit seit der letzten deutlichen Eingabe
    this.plant = 0;               // Stemmschritt 0…1 (Grafik: Körper stemmt sich in die neue Richtung)
    this.plantX = 1; this.plantZ = 0; this.plantT = 99;
    this.bodyOffT = 0;            // kurz keine Körper-Kollision mit dem Ball (nach Mitnahme im Stemmschritt)
    this.mitT = 0;                // n12: nach der Mitnahme eines Laufpasses ohne Stick noch … s weiterlaufen …
    this.annT = 0;                // Peter 26.12.: Pass eben angenommen – so lange führt die Feder den Ball noch vor den Fuß (annahmeFest)
    this.mitX = 1; this.mitZ = 0; // … in diese Richtung (wie vorgelegt)
    this.hand = { mode: 'none', t: 0, dx: 1, dz: 0 }; // Tormann: none | hold | dive | ground
    this.strong = id === 2 || id === 4 ? -1 : 1;    // starkes Bein (+1 rechts, −1 links): je Mannschaft ein Linksfuß
    this.chargeKind = 'shot'; this.chargeMode = 'std'; this.armed = null; // Geste: was lädt, Tipp wartet
    this.tech = ''; this.techT = 99;                 // zuletzt gespielte Technik (Grafik, Ton)
    this.air = null;                                 // geplanter Luftball (air.js)
    this.airPress = false;                           // der laufende Schuss-Druck hat einen Luftball ausgelöst
    this.jumpY = 0; this.jumpV = 0;                  // Sprung (Kopfball): Höhe der Füße über dem Boden
    this.fall = null;                                // am Boden nach Seit-/Fallrückzieher/Flugkopfball {tech, t, dur}
    this.slide = null;                               // Grätsche {t, dx, dz, kind, stick, phase 'slide'|'ground', done}
    this.sammelT = 0;                                // sammelt sich nach Akrobatik (s, Peter 31.12.2026: „mehr zeit zum aufstehen und neu reagieren“)
    this.stumbleT = 0;                               // stolpert nach einer Grätsche des Gegners (s)
    this.block = 0;                                  // n7 E1: Tormann blockt draußen mit gespreizten Beinen
    this.holdT = 0;               // Ball in der Hand seit … s
    this.catchCd = -1;            // Spielzeit, ab der wieder gefangen werden darf
  }

  resetHands() { this.hand.mode = 'none'; this.hand.t = 0; this.holdT = 0; }

  // Hechtsprung in Richtung (dx, dz): Flugphase T s mit Anfangstempo sp (Nacht 2d: je Hechtsprung vom Tormann gewählt,
  // ohne Angabe P.diveT/P.diveSpeed wie bisher), dann am Boden (siehe stepDive)
  startDive(dx, dz, T, sp) {
    this.hand.mode = 'dive'; this.hand.t = 0; this.hand.dx = dx; this.hand.dz = dz;
    this.hand.T = T || this.P.diveT; this.hand.sp = sp || this.P.diveSpeed;
    this.pending = null; this.charging = false;
  }

  stepDive(dt, game) {
    const P = this.P, h = this.hand;
    h.t += dt;
    if (h.mode === 'dive') {
      const T = h.T || P.diveT;
      const k = Math.max(0, 1 - h.t / T);
      const sp = (h.sp || P.diveSpeed) * (0.35 + 0.65 * k);
      this.vx = h.dx * sp; this.vz = h.dz * sp;
      if (h.t >= T) { h.mode = 'ground'; h.t = 0; }
    } else {
      const f = Math.exp(-dt * 10); this.vx *= f; this.vz *= f;
      // n7 E1: müde steht er langsamer auf
      const up = game.match && game.rules && game.rules.getUpRate ? game.rules.getUpRate(this.team) : 1;
      if (h.t >= P.groundT / up) { h.mode = game.ball.held === this.id ? 'hold' : 'none'; h.t = 0; }
    }
    this.x += this.vx * dt; this.z += this.vz * dt;
    const lx = game.cage.hx - P.bodyR, lz = game.cage.hz - P.bodyR;
    this.x = clamp(this.x, -lx, lx); this.z = clamp(this.z, -lz, lz);
    clampCorner(game.cage, this, P.bodyR); // n7 E5: Eck-Schräge
    this.speed = Math.hypot(this.vx, this.vz);
    this.plant = 0;
  }

  // Nacht 2e: Abfangpunkt auf der Rollbahn des Balls (Roll-Tabelle aus kickplan.js) → [x, z, t] oder null
  interceptPoint(game) {
    const P = this.P, b = game.ball, s = Math.hypot(b.v.x, b.v.z);
    if (s < 1) return null;
    const ux = b.v.x / s, uz = b.v.z / s, v = Math.max(P.vRun, this.speed);
    const lx = game.cage.hx - 0.4, lz = game.cage.hz - 0.4;
    for (let t = 0.1; t <= 3; t += 0.05) {
      const d0 = passDist(P, s, t), x = b.p.x + ux * d0, z = b.p.z + uz * d0;
      if (Math.abs(x) > lx || Math.abs(z) > lz) return null;             // Bande vorher: wie bisher zum Treffpunkt
      const need = Math.max(0, Math.hypot(x - this.x, z - this.z) - P.reach) / v + 0.15;
      if (need <= t) return [x, z, t];
    }
    return null;
  }

  // Schuss-/Pass-API für Bots, Regeln und Challenges: Ziel statt Stick. Ausgeführt beim nächsten Ballkontakt.
  //  - mit Ziel: kind 'pass' | 'shot' | 'clear', target [x, z] (bei 'shot' Höhe als target[2]), technique
  //    'innen' | 'vollspann' | 'heber', speed/elev/spinY/spinBack optional, noise = Streuungs-Faktor, to = Empfänger
  //  - geplant wie beim Menschen (Nacht 2b): {kind: 'pass', to, lead: true, mode: 'std'|'var'} = Pass in den
  //    Laufweg (flach/Chip), {kind: 'shot', auto: true, mode, power} = Schuss mit automatischem Ziel und Qualität q
  //  - n11: minSlack = hoher Pass nur, wenn die Zeitreserve der Gegner beim Kontakt noch so groß ist (sonst Ball behalten)
  kickAt({ kind = 'pass', target = [0, 0], technique = 'innen', speed, elev, spinY = 0, spinBack = 0, noise = 1, to = -1, lead = false, auto = false, mode = 'std', power = 0.8, skill = 1, minSlack = -Infinity, befreien = false } = {}) {
    this.pending = { kind, api: true, target: [...target], technique, speed, elev, spinY, spinBack, noise, to, lead, auto, mode, power, skill, minSlack, befreien, dir: [1, 0], age: 0 };
  }

  place(x, z, face = 0) {
    this.x = x; this.z = z; this.vx = 0; this.vz = 0; this.speed = 0;
    this.face = face; this.hx = Math.cos(face); this.hz = Math.sin(face);
    this.pending = null; this.charging = false; this.charge = 0; this.assistW = 0;
    this.air = null; this.airPress = false; this.fall = null; this.jumpY = 0; this.jumpV = 0; this.armed = null;
    this.slide = null; this.stumbleT = 0; this.sammelT = 0; this.skill2 = null; this.rabona = null;
  }

  footPoint() {
    return [this.x + Math.cos(this.face) * this.P.footAhead, this.z + Math.sin(this.face) * this.P.footAhead];
  }

  // Peter 02.12. (W1, ?torwartblick=0 = aus): halber Kegel (rad) um die Richtung weg vom eigenen Tor, in dem der Körper der letzten
  // Hand bleibt – im eigenen Torraum tbKegel°, davor über tbRand m linear bis 180°; π = frei (kein Tormann, zu weit draußen,
  // Übung ohne Hände, ohne Regeln)
  blickKegel(game) {
    const P = this.P, R = game.rules;
    if (!P.torwartblick || !game.match || !R || R.keeper[this.team] !== this.id || R.handsOffTeam === this.team) return Math.PI;
    const d = Math.hypot(this.x - R.goalX(this.team), this.z) - P.torraum, k = P.tbKegel * DEG;
    if (d <= 0) return k;
    return d >= P.tbRand ? Math.PI : k + (Math.PI - k) * d / P.tbRand;
  }
  // Tempo-Faktor für die Laufrichtung (dx, dz) relativ zum Blick: vorwärts 1, seitlich tbSeit, rückwärts tbRueck, dazwischen weich
  tbTempo(dx, dz) {
    const P = this.P, c = dx * Math.cos(this.face) + dz * Math.sin(this.face);
    return P.tbSeit + ((c >= 0 ? 1 : P.tbRueck) - P.tbSeit) * c * c;
  }

  step(dt, inp, game) {
    const P = this.P, ball = game.ball, t = game.t;
    this.gbLauf = game.sonder ? game.sonder.gbFaktor(this.team, 'lauf') : 1; // W2012: geheimer Gold-Boost (sonst 1)
    if (this.wt) this.gbLauf *= this.wt.lauf * (game.t < this.schwT ? this.schwF : 1);
    this.touchCd -= dt; this.mitT -= dt; this.kickT += dt; this.touchT += dt; this.clearT += dt; this.plantT += dt; this.techT += dt;
    this.blick = 0; // Peter 02.12. (W1): Torwartblick – 0 aus, 1 Blick ins Feld, 2 Ausnahme (Ball hinter ihm, Fuß); gesetzt unten
    // Sprung (Kopfball, Absprung beim Fallrückzieher): Füße über dem Boden
    if (this.jumpY > 0 || this.jumpV > 0) { this.jumpY += this.jumpV * dt; this.jumpV -= P.g * dt; if (this.jumpY <= 0) { this.jumpY = 0; this.jumpV = 0; } }
    // n15 E1: Kick-Druck während Grätsche/Fallen (danach am Boden) geht nicht verloren – er wartet, bis der Spieler wieder steht
    if (P.kickimmer && inp.gest && (this.slide || this.fall || this.hand.mode === 'dive' || this.hand.mode === 'ground') && P.einknopf && P.autotech && game.match) this.vorDruck(inp, game);
    if (this.hand.mode === 'dive' || this.hand.mode === 'ground') { this.stepDive(dt, game); return; }
    if (this.fall) { stepFall(this, dt, game); this.plant = 0; return; } // am Boden nach Seit-/Fallrückzieher
    if (this.slide) { this.stepSlide(dt, game); return; }                   // Grätsche (Nacht 2c)
    if (this.rabona && rabonaStep(this, dt, game)) return;                  // W2112: holt zur Rabona aus
    if (this.skill2 && this.skill2.frei) { if (this.pending) { this.skill2 = null; this.touchCd = 0; } else freiStep(this, dt, game); } // n16: freier Dribbeltrick – läuft normal weiter, Kick bricht ab
    else if (this.skill2 && skillStep(this, dt, game)) return;              // n15 E4: Skill-Move läuft
    if (this.stumbleT > 0) this.stumbleT -= dt;
    if (this.sammelT > 0) this.sammelT -= dt;
    const held = ball.held >= 0;
    // n16 C: gegnerischer Abstoß unterwegs → kein Ballkontakt (Fuß, Annahme, Körper; Luftball/Grätsche in tryAir/stepAir/tackleContact)
    if (game.match && game.abstoss && game.rules.abstossSperre(this)) { this.touchCd = Math.max(this.touchCd, 0.15); this.bodyOffT = Math.max(this.bodyOffT, 0.1); }
    if (this.pending) { this.pending.age += dt; if (this.pending.age > (this.pending.tap ? P.tippPuffer : P.kickBuffer) && !(this.pending.immer && this.immerHalten(game))) this.pending = null; }

    // --- Eingabe: Stick, Aktionen ---
    let mx = inp.mx || 0, mz = inp.mz || 0;
    let mag = Math.hypot(mx, mz);
    if (mag > 1) { mx /= mag; mz /= mag; mag = 1; }
    const want = mag > 0.12;
    const sx = want ? mx / mag : 0, sz = want ? mz / mag : 0; // Stick-Richtung
    this.sprinting = !P.sprintfrei && !!inp.sprint && want; // n7: ?sprintfrei=1 → nie Sprint (Knopf, Rand, Shift, Bots)
    // n7 E4: Zielen (Pass/Schuss) mit dem ungefilterten Stick – Stick-Ruhe und Wechsel-Glättung gelten nur fürs Laufen
    const zl = inp.zielX !== undefined ? Math.hypot(inp.zielX, inp.zielZ) : -1;
    const zw = zl >= 0 ? zl > 0.12 : want, zx = zl > 0.12 ? inp.zielX / zl : sx, zz = zl > 0.12 ? inp.zielZ / zl : sz;
    const aimDir = () => {
      if (inp.aim && (inp.aimX || inp.aimZ)) { const l = Math.hypot(inp.aimX, inp.aimZ); return [inp.aimX / l, inp.aimZ / l]; }
      if (zw) return [zx, zz];
      if (inp.recvAim) return inp.recvAim; // Nacht 2e: Empfänger-Sperre – der Stick zielt nur (Direktpass)
      return [Math.cos(this.face), Math.sin(this.face)];
    };
    const stick = () => (inp.aim && (inp.aimX || inp.aimZ) ? aimDir() : zw ? [zx, zz] : inp.recvAim || null);
    if (inp.gest) this.gestures(inp, game, aimDir, stick);
    if (this.pending && this.skill2 && this.skill2.frei) { this.skill2 = null; this.touchCd = 0; } // n16: Kick hat immer Vorrang vor dem Trick
    else { // Flanken (Tests, alte Eingabe): Pass = Einzeltipp, Schuss halten/loslassen = Standard
      if (inp.pass) { this.pending = { kind: 'pass', mode: inp.mode || 'std', power: null, stick: stick(), dir: aimDir(), age: 0 }; this.clearT = 0; }
      if (inp.shootHeld) { this.charging = true; this.chargeKind = 'shot'; this.chargeMode = inp.mode || 'std'; this.charge = Math.min(this.charge + dt, P.chargeT * 1.25); }
      if (inp.shootRelease && this.charging) {
        this.pending = { kind: 'shot', mode: inp.mode || 'std', power: clamp(this.charge / P.chargeT, 0, 1), cx: clamp(inp.cx || 0, -1, 1), cy: clamp(inp.cy || 0, -1, 1), stick: stick(), dir: aimDir(), age: 0 };
        this.charging = false; this.charge = 0; this.clearT = 0;
      }
      if (!inp.shootHeld && !inp.shootRelease && this.charging) { this.charging = false; this.charge = 0; }
    }
    // Luftball: Schuss gehalten oder vorgemerkt, Ball kommt in der Luft → Kopfball/Volley/… planen (Timing ab dem Druck)
    // n11 (autotech): gibt es für den Tipp einen Luftball, dessen bester Moment noch kommt, wartet der Kick (kein Bodenschuss vorher)
    const lw = {};
    if (!this.air && !held && !P.treffpunkt && (ball.p.y > P.reachH || ball.v.y > 1.5 || (P.autotech && this.pending && this.pending.tap && !ball.contact && (ball.p.y > ball.r + 0.03 || Math.abs(ball.v.y) > 0.3)))) {
      if (this.charging && this.chargeKind === 'shot' && !this.airPress) { if (this.tryAir(game, this.chargeT0 ?? game.t)) this.airPress = true; }
      else if (this.pending && this.pending.kein) { /* n15: Luftball vom Stick abgebrochen – Fuß/Kopf ohne Akrobatik */ }
      else if (this.pending && this.pending.kind === 'shot' && !this.pending.api) { if (this.tryAir(game, this.pending.t ?? game.t, 'shot', null, lw) || this.notLuft(game, 'shot', null, lw)) this.pending = null; }
      else if (P.autotech && this.pending && this.pending.kind === 'pass' && this.pending.tap && !this.pending.api) { if (this.tryAir(game, this.pending.t ?? game.t, 'pass', this.pending.stick, lw) || this.notLuft(game, 'pass', this.pending.stick, lw)) this.pending = null; } // n11: Direktpass aus der Luft
    }
    // n15 E1: Kick-Druck vorgemerkt, ein Gegner führt den Ball → Grätsche (auch mit Anlauf: sobald er in Reichweite ist); ebenso ein freier,
    // flacher Ball, dem der Spieler nicht näher kommt (Spitzel-Grätsche statt endlos hinterherlaufen)
    if (this.pending && this.pending.immer && !held && (!P.graetschKlug || game.human !== this.id || this.pending.age <= P.klugAlter) && (this.tackleOk(game) || this.spitzelOk(game))) { this.startTackle(game, this.pending.btn === 'pass' ? 'pass' : 'shot', this.pending.stick); return; }
    const luftWarten = !!lw.wait && P.autotech;
    // n13 Lupfer-Pass: der Empfänger nimmt den Ball direkt aus der Luft (Volley, Seitfall-, Fallrückzieher, Kopfball …)
    if (this.direktAuf) {
      const da = this.direktAuf;
      if (game.t > da.until || (game.lastTouch !== da.from && game.lastTouch !== this.id) || ball.held >= 0) this.direktAuf = null;
      else if (!this.air && !held && game.lastTouch === da.from && this.tryAir(game, game.t, 'shot')) { this.pending = null; this.air.direkt = true; }
    }
    if (this.air) { // Anlauf, Absprung, Treffpunkt – die Hilfe steuert, deutliche Gegen-Eingabe bricht nach 0,3 s ab
      if (stepAir(this, dt, game, want, sx, sz)) { this.plant = 0; this.gait += this.speed * dt / 1.1; return; }
    }

    // n15 E1: Not-Kontakt – der Kick-Druck wartet schon ≥ immerNot s, der Ball ist am Körper (≤ 1 m, bis Kopf- plus Sprunghöhe): jetzt spielen
    // (Fuß, Knie-Volley oder Kopfball), auch wenn der „schönere“ Moment noch käme oder ein Gegner abschirmt
    if (this.pending && this.pending.immer && !held && this.pending.age >= (ball.p.y > P.reachH + 0.2 && !luftWarten ? 0.1 : P.immerNot) && this.touchCd <= 0.1 && this.stumbleT <= 0) {
      const d3 = Math.hypot(ball.p.x - this.x, ball.p.z - this.z);
      if (d3 < 1.0 && ball.p.y < P.headH + P.jumpMax && !(game.match && (inp.hand || inp.autoCatch) && game.rules.handsFirst(this, inp))) {
        if (ball.p.y > P.headH - 0.1) this.jumpV = Math.max(this.jumpV, Math.sqrt(2 * P.g * Math.max(0.05, ball.p.y - P.headH + 0.1)));
        const pd = this.pending, rel = Math.hypot(ball.v.x - this.vx, ball.v.y, ball.v.z - this.vz);
        this.face = Math.atan2(ball.p.z - this.z, ball.p.x - this.x) * 0.3 + this.face * 0.7;
        if (this.kick(pd, game, Math.min(rel, P.ctrlRel)) !== false) { this.pending = null; game.events.push({ type: 'notkick', player: this.id, y: ball.p.y }); return; }
      }
    }

    // n15 E4: Ballführender wird angegriffen → Skill-Move zum Ausweichen (ohne Knopf, zufällig)
    if (P.skills && !held && skillCheck(game, this)) return;
    // n15 E6: Einfach-Modus (gesteuerter Spieler) – Abspiel/Abschluss ohne Knopf
    if (P.easy && game.match && !game.challenge && game.human === this.id && !held) this.easyStep(game);

    // --- Ball-Lage ---
    const bx = ball.p.x - this.x, bz = ball.p.z - this.z;
    const bd = Math.hypot(bx, bz);
    this.dribbling = (t - this.lastTouchT) < 3.0 && bd < 5 && ball.p.y < 1.0;
    // Peter 02.12. (W1): Torwartblick – letzte Hand im (bzw. kurz vor dem) eigenen Torraum: Körper im Kegel ± kegel um die Richtung
    // weg vom eigenen Tor (tbBasis). Ausnahme (blick 2): Ball liegt nah hinter ihm und er muss ihn mit dem Fuß spielen
    const kegel = this.blickKegel(game);
    const tbBasis = kegel < Math.PI ? (game.vor(this.team) > 0 ? 0 : Math.PI) : 0;
    if (kegel < Math.PI) {
      const hinten = bd > 0.05 && Math.abs(wrap(Math.atan2(bz, bx) - tbBasis)) > kegel;
      this.blick = !held && (this.pending || this.charging) && bd < P.tbFuss && hinten ? 2 : 1;
    }

    // --- Hilfe: zieht zum Ball, solange der Stick grob dorthin zeigt; deutliche Eingabe → sofort frei ---
    let dirX = sx, dirZ = sz;
    let targetW = 0;
    const loose = !held && bd < 3 && ball.p.y < 0.6 && Math.hypot(ball.v.x, ball.v.z) < 5;
    if (held) this.dribbling = false;
    if (!held && want && bd > 0.05 && (this.dribbling || this.pending || loose)) {
      // Treffpunkt: wo der Ball in ~0,35 s ist
      const lead = 0.35;
      const ix = ball.p.x + ball.v.x * lead - this.x, iz = ball.p.z + ball.v.z * lead - this.z;
      const il = Math.hypot(ix, iz) || 1;
      const agree = (ix * sx + iz * sz) / il;
      if (agree > Math.cos(P.assistAngle * DEG)) targetW = 1;
      else this.clearT = 0; // deutliche Abweichung
      if (targetW > 0) {
        const w = this.assistW * P.assist;
        dirX = sx * (1 - w) + (ix / il) * w; dirZ = sz * (1 - w) + (iz / il) * w;
        const l = Math.hypot(dirX, dirZ) || 1; dirX /= l; dirZ /= l;
      }
    } else if (!held && !want && this.pending && (bd < 3 || this.pending.immer)) {
      // Pass/Schuss vorgemerkt, Stick los: zum Ball laufen (Hilfe)
      targetW = 1;
      dirX = bx / bd; dirZ = bz / bd;
      if (this.pending.immer && bd > 1.2) { const [ix, iz] = this.immerZiel(game); const il = Math.hypot(ix - this.x, iz - this.z) || 1; dirX = (ix - this.x) / il; dirZ = (iz - this.z) / il; } // n15: dem rollenden Ball entgegen
    }
    // n15 E1: mit Stick läuft der Spieler zum Ball, solange der Stick grob dorthin zeigt (≤ 120°, der Stick zielt dann nur); zeigt er
    // länger als 0,25 s deutlich weg, gilt der Druck als zurückgenommen (Hilfe ohne Kontrollverlust)
    if (P.kickimmer && !held && want && this.pending && this.pending.immer && bd > 0.05 && !(P.passfix && this.pending.tap && bd < 3 && ball.p.y < 0.6 && (game.lastTouch === this.id || game.lastTouch < 0))) {
      const [ix, iz] = bd > 1.2 ? this.immerZiel(game) : [ball.p.x, ball.p.z], ex = ix - this.x, ez = iz - this.z, il = Math.hypot(ex, ez) || 1;
      if ((ex * sx + ez * sz) / il > Math.cos(120 * DEG)) { targetW = 1; dirX = ex / il; dirZ = ez / il; this.pending.weg = 0; }
      else if ((this.pending.weg = (this.pending.weg || 0) + dt) > 0.25) this.pending = null;
    }
    // Nacht 2e: Tipp-Kick vorgemerkt, eigener Ball in ≤ 3 m → der Stick zielt nur, gelaufen wird zum Ball. Vorher lief der
    // Spieler beim Pass nach hinten (Stick gegen die Laufrichtung) in Stick-Richtung los und ließ den Ball liegen –
    // gemessen kam beim Führen jeder 4.–8. Pass gar nicht zustande.
    if (P.passfix && !held && want && this.pending && this.pending.tap && bd < 3 && bd > 0.05 && ball.p.y < 0.6 && (game.lastTouch === this.id || game.lastTouch < 0)) {
      const lead = 0.25, ix = ball.p.x + ball.v.x * lead - this.x, iz = ball.p.z + ball.v.z * lead - this.z, il = Math.hypot(ix, iz) || 1;
      targetW = 1; dirX = ix / il; dirZ = iz / il;
    }
    // Empfänger eines Passes ohne Stick: läuft in seinem Laufweg zum geplanten Treffpunkt und kommt pünktlich an
    // (Phase A); ist der Ball nah oder die Zeit fast um, geht er direkt auf den Ball (Phase B) – kein Stehenbleiben.
    const pp = game.passPlan;
    let recv = false, recvV = 0;
    if (!want && !held && pp && pp.to === this.id && !(this.pending && bd < 3) && game.t < pp.t + 1.2) {
      const tRem = pp.t - game.t;
      const bvx = ball.v.x, bvz = ball.v.z, lead = clamp(bd / 9, 0.1, 0.35);
      // n11: hoher Pass – am Treffpunkt bleiben, bis der Ball fast da ist (nicht unter dem steigenden Ball herlaufen)
      const near = pp.hoch ? tRem < 0.3 || (bd < 1.5 && ball.p.y < 1.6) : bd < 3.2 && (ball.p.y < 1.8 || tRem < 0.4);
      let tx = near ? ball.p.x + bvx * lead : pp.x, tz = near ? ball.p.z + bvz * lead : pp.z, tGo = tRem;
      // Nacht 2e: flacher Pass – dem Ball entgegen: frühester Punkt der Rollbahn, den der Empfänger rechtzeitig erreicht
      // (Lauftempo, 0,15 s Reserve). Kürzer unterwegs = seltener abgefangen, der Ball verhungert nicht im Laufweg.
      if (P.passfix && !near && !pp.chip && !pp.bank && ball.p.y < 0.4) {
        const ip = this.interceptPoint(game);
        if (ip) { tx = ip[0]; tz = ip[1]; tGo = ip[2]; }
      }
      const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
      if (d > 0.12) {
        recv = true; dirX = dx / d; dirZ = dz / d;
        recvV = near ? clamp(Math.max(this.speed, d / 0.35), 1.5, P.vTop) : clamp(d / Math.max(0.12, tGo), 1.5, P.vTop);
      }
    }
    const tau = targetW > this.assistW ? P.assistReturn : P.assistRelease;
    this.assistW += (targetW - this.assistW) * (1 - Math.exp(-dt / tau));
    // Pass/Schuss lädt oder Tipp-Fenster läuft, Stick los: in der Laufrichtung weiter statt abrupt zu bremsen
    // (sonst rollt der vorgelegte Ball davon, bevor der Kick kommt)
    // n12: ebenso kurz nach der Mitnahme eines Laufpasses (der vorgelegte Ball läuft sonst davon)
    const carry = !want && !recv && !(targetW > 0 && this.pending) && (this.charging || this.armed || this.mitT > 0) && this.speed > 1.2 && !held;
    if (carry) { dirX = this.mitT > 0 ? this.mitX : this.hx; dirZ = this.mitT > 0 ? this.mitZ : this.hz; } // (n12: dem vorgelegten Ball nach)
    const moving = want || (targetW > 0 && this.pending) || recv || carry;
    this.sohle = !moving && !held && P.ballStopp > 0 && this.sohleLage(game); // Peter 13.12.: Stick los mit Ball am Fuß → Ball unter die Sohle

    // --- Bewegung ---
    let vd = 0;
    if (moving) {
      vd = (want ? mag : 0.8) * (this.sprinting ? P.vSprint : P.vRun);
      // Vorgemerkter Kick ohne Stick: dem Ball mindestens so schnell nachlaufen, wie er rollt (bis Sprint bzw. n7 bis vTop).
      // Nacht 2c: auch mit Stick, wenn er grob zum Ball zeigt (Tipp-Kick: der Spieler legt einen Schritt zu)
      if (this.pending && !held && (!want || (this.pending.tap && targetW > 0))) vd = Math.max(vd, Math.min(P.vTop, Math.hypot(ball.v.x, ball.v.z) + 1.5));
      if (this.pending && this.pending.immer && !held && targetW > 0 && bd > 1.2) vd = Math.max(vd, P.vTop); // n15: zum Ball mit vollem Tempo
      if (this.dribbling) vd *= P.dribbleSlow;
      if (this.charging && bd < 0.75) vd *= 0.8; // zum Schuss hin etwas verlangsamen – nur mit dem Ball am Fuß (sonst läuft er davon)
      if (this.hand.mode === 'hold') vd = Math.min(vd, P.vRun * 0.6); // mit Ball in der Hand nur gehen
      if (inp.speedCap) vd *= inp.speedCap;                              // Bot-Stärke
      if (this.sammelT > 0) vd *= 0.35;
      if (this.stumbleT > 0) vd *= 0.3;                                  // gestolpert (Grätsche des Gegners)
      if (this.blick === 1) vd *= this.tbTempo(dirX, dirZ);              // Peter 02.12. (W1): seitlich/rückwärts etwas langsamer
      vd *= this.gbLauf;                                                 // W2012: Gold-Boost (Lauf, Sprint)
      if (carry) vd = this.speed;   // weiterlaufen: Tempo halten (nach allen Faktoren, sonst schrumpft es je Takt)
      if (recv) vd = recvV;
    }
    if (P.zack) this.moveZack(dt, moving, dirX, dirZ, vd);
    else this.moveOld(dt, moving, dirX, dirZ, vd);
    const s = Math.hypot(this.vx, this.vz);
    const hAng = s > 1e-6 ? Math.atan2(this.vz, this.vx) : Math.atan2(this.hz, this.hx);
    this.x += this.vx * dt; this.z += this.vz * dt;
    // Bande: Spieler bleibt im Feld
    const lx = game.cage.hx - P.bodyR, lz = game.cage.hz - P.bodyR;
    if (this.x > lx) { this.x = lx; if (this.vx > 0) this.vx = 0; }
    if (this.x < -lx) { this.x = -lx; if (this.vx < 0) this.vx = 0; }
    if (this.z > lz) { this.z = lz; if (this.vz > 0) this.vz = 0; }
    if (this.z < -lz) { this.z = -lz; if (this.vz < 0) this.vz = 0; }
    if (clampCorner(game.cage, this, P.bodyR)) { // n7 E5: an der Eck-Schräge den Anteil in die Wand nehmen
      const nx = -Math.sign(this.x) * Math.SQRT1_2, nz = -Math.sign(this.z) * Math.SQRT1_2, vn = this.vx * nx + this.vz * nz;
      if (vn < 0) { this.vx -= vn * nx; this.vz -= vn * nz; }
    }
    this.speed = Math.hypot(this.vx, this.vz);
    if (this.speed > 1e-6) { this.hx = this.vx / this.speed; this.hz = this.vz / this.speed; }
    // Blickrichtung: Stemmschritt → Körper dreht schon in die neue Richtung; läuft → Laufrichtung;
    // steht → zum Stick bzw. zum Ball
    let fAng = this.face;
    const aimGoal = !want && ((this.charging && this.chargeKind === 'shot') || (this.pending && this.pending.tap && this.pending.kind === 'shot')) && !P.treffpunkt && bd < 2.5;
    // Nacht 2e: Tipp-Pass vorgemerkt, Ball nah → Körper zum Ziel aufdrehen (Innenseite statt Hacke/Außenrist im Lauf: die
    // waren langsam und ungenau und wurden am Weg abgefangen)
    const aimPass = P.passfix && !aimGoal && this.pending && this.pending.tap && this.pending.kind === 'pass' && bd < 1.6 && ball.p.y < 0.6;
    if (aimGoal) fAng = Math.atan2(-ball.p.z, goalX(game, this) - ball.p.x); // Schuss laden ohne Stick: zum Tor drehen
    else if (aimPass) { const d = this.pending.stick || this.pending.dir; fAng = Math.atan2(d[1], d[0]); }
    else if (this.plant > 0.4 && moving) fAng = Math.atan2(dirZ, dirX);
    else if (s > 0.6) fAng = hAng;
    else if (want) fAng = Math.atan2(sz, sx);
    else if (bd < 3 && bd > 0.2) fAng = Math.atan2(bz, bx);
    // Peter 02.12. (W1): Torwartblick – zum Ball (Ball in der eigenen Hand: ins Feld; Kick zielt: wie bisher), begrenzt auf den Kegel
    if (this.blick === 1) {
      const ziel = ball.held === this.id ? tbBasis : aimGoal || aimPass ? fAng : bd > 0.3 ? Math.atan2(bz, bx) : this.face;
      fAng = tbBasis + clamp(wrap(ziel - tbBasis), -kegel, kegel);
    }
    const dreh = P.turnCap * dt * (this.tech === 'rabona' && this.techT < 0.25 ? 0.15 : 1); // (W2112: im Durchschwung bleibt der Körper stehen)
    this.face += clamp(wrap(fAng - this.face), -dreh, dreh);
    this.gait += s * dt / 1.1;

    // --- Ballmagnet (Nacht 2c, ?magnet=): weiche Feder zur Soll-Vorlage vor dem Fuß ---
    const ann = this.annahmeLage(game); if (ann) this.annT -= dt;
    if (ann) this.annahmeHalten(game, want, sx, sz, dt); // Peter 26.12.
    else if (this.sohle) this.sohlePull(game, dt); // Peter 13.12. (ballStopp): statt der Längs-Feder hält die Sohle den Ball
    else if (P.magnet > 0 && !held) this.magnetPull(game, want, sx, sz, dt);

    // --- Ball spielen ---
    const [fx, fz] = this.footPoint();
    const dx = ball.p.x - fx, dz = ball.p.z - fz;
    const fd = Math.hypot(dx, dz);
    // Im Stemmschritt nimmt der Spieler den Ball mit (Sohle/Außenseite): Reichweite ab Körpermitte
    const cut = this.plant > 0.3 && want && bd < P.cutReach;
    // Tipp-Kick (Nacht 2c): ein langer Schritt reicht (+kickLunge), damit der Kick nicht auf die nächste Vorlage wartet
    // n15 E1: mit Kick-Druck (ab 0,25 s – vorher bekommt die schönere Technik ihre Chance) auch mit Ausfallschritt, höhere Bälle (Spitzel,
    // Knie-Volley bis immerHoch m) und harte Bälle (Direktabnahme statt Abprallen)
    const immer = !!(this.pending && this.pending.immer && this.pending.age >= 0.25);
    const lunge = this.pending && this.pending.tap && !this.pending.locked ? (immer ? P.immerLunge : P.kickLunge) : 0;
    // n8 Etappe 2 (Peter 26.10.: „Pässe gehen irgendwohin“): Reaktionszeit. Ein eben vom Gegner gespielter Ball (Pass, Schuss,
    // Befreiung, ≤ reaktion s) zählt für den Fuß nur, wenn er direkt auf ihn läuft (≤ reaktionR m) – niemand reagiert in 0,01 s auf
    // einen Pass. Gemessen in ganzen Spielen trat der pressende Gegner 80 % der Pässe im selben bis nächsten Takt weg, weil der Ball
    // beim Abspiel noch in seiner Reichweite (0,48 m) lag. Der Körper blockt weiter (bodyCollision), die Grätsche ist ausgenommen.
    const kk = P.reaktion > 0 && game.lastTouch >= 0 && game.lastTouch !== this.id ? game.players[game.lastTouch] : null;
    const frisch = kk && kk.team !== this.team && kk.kickT < P.reaktion && !kk.selfKick && !this.slide; // (Mitspieler erwarten den Ball)
    const inReach = (frisch ? fd < P.reaktionR : (fd < P.reach + lunge || cut)) && ball.p.y < (immer ? P.immerHoch : P.reachH) && this.stumbleT <= 0 && this.sammelT <= 0;
    const rvx = ball.v.x - this.vx, rvz = ball.v.z - this.vz;
    const rel = Math.hypot(rvx, ball.v.y, rvz);
    let touched = false;
    if (held) return;
    if (P.fuehrung && this.mateLed(game)) return; // Peter 23.12.: Mitspieler nimmt dem Gesteuerten den Ball nicht vom Fuß
    // Tormann im eigenen Torraum, der fangen will (Bot, Auto-Torwart): Ball in Reichweite der Hände → Hände statt Fuß
    // (Nacht 2c; vorher lenkte der Fuß flache Schüsse ab, bevor die Hände dran waren)
    const handsFirst = game.match && (inp.hand || inp.autoCatch) && game.rules.handsFirst(this, inp);
    // Ballannahme aus der Luft (Brust, Oberschenkel): Ball kommt vor dem Körper herunter, nicht zu schnell → er fällt
    // kontrolliert vor die Füße. Harte Schüsse prallen weiter vom Körper ab (bodyCollision).
    // n11: Empfänger eines hohen Passes nimmt ihn auch mit dem Kopf an (bis Kopfhöhe + Sprung) und etwas weiter neben dem Körper
    const hochEmpf = P.hochpass && pp && pp.hoch && pp.to === this.id;
    const ctrlTop = hochEmpf ? P.headH + 0.25 + 0.5 * this.jumpY : 1.55;
    // n12: laufender Empfänger eines Passes vom Mitspieler → Mitnahme in die Laufrichtung (Stick, sonst Laufrichtung)
    const mit = P.mitnahme && pp && pp.to === this.id && pp.from !== this.id && game.lastTouch === pp.from && game.players[pp.from] &&
      game.players[pp.from].team === this.team && this.speed >= P.mitnahmeV && !this.pending && !handsFirst;
    // (Stick – auch der während des Passes nur zielende, inp.recvAim –: in Stick-Richtung, der Läufer beschleunigt danach; ohne Stick:
    // Laufrichtung, etwas zum gegnerischen Tor gedreht, wenn es grob vor ihm liegt – mitnahmeTor)
    const mStick = want ? [sx, sz] : inp.recvAim || null;
    const mWant = want ? vd : mStick ? P.vRun : 0;
    let mdx = mStick ? mStick[0] : this.hx, mdz = mStick ? mStick[1] : this.hz;
    if (mit && !mStick && game.match) {
      const tgx = goalX(game, this) - this.x, tgz = -this.z, tl = Math.hypot(tgx, tgz) || 1;
      if ((tgx * mdx + tgz * mdz) / tl > 0) {
        const nx = mdx + P.mitnahmeTor * tgx / tl, nz = mdz + P.mitnahmeTor * tgz / tl, nl = Math.hypot(nx, nz) || 1;
        mdx = nx / nl; mdz = nz / nl;
      }
    }
    // (holt ein Ball von hinten den Läufer noch ein, wartet die Mitnahme, bis er auf Körperhöhe ist – sonst müsste er hinter dem
    // Rücken angenommen und um den Läufer herum beschleunigt werden)
    const mitJetzt = mit && (bx * mdx + bz * mdz > -0.3 || (ball.v.x - this.vx) * mdx + (ball.v.z - this.vz) * mdz < 0.5);
    // (n15 E10: Grenzen als Regler annahme*, großzügiger; mit vorgemerktem Kick-Druck wird angenommen, wenn kein Luft-Kick ansteht)
    const annKick = !this.pending || (P.ballfuehrung && this.pending.immer && !luftWarten && !this.pending.api);
    if (!handsFirst && !inReach && !((P.fuehrung && this.menschFuehrt(game) || this.annGegner(game)) && this.shieldBlocked(game)) && this.touchCd <= 0 && !this.air && ball.p.y > P.reachH && ball.p.y < ctrlTop && ball.v.y < P.annahmeVy &&  (!mit || mitJetzt) && bd < (hochEmpf || mit ? P.annahmeDPass : P.annahmeD) && rel < (hochEmpf || mit ? 13 * Math.max(1, P.passtempo) * P.annahmeRel / 11 : P.annahmeRel) && !(this.mitT > 0 && game.lastTouch === this.id) &&
        (hochEmpf || mit || (bx * Math.cos(this.face) + bz * Math.sin(this.face)) / (P.ballfuehrung ? Math.max(bd, 0.01) : 1) > P.annahmeBlick) && annKick) { // (Empfänger dreht sich zum Ball)
      const k = 0.7, part = ball.p.y > 1.55 ? 'kopf' : ball.p.y > 1.05 ? 'brust' : 'oberschenkel';
      if (mit) this.mitnahmeBall(game, mdx, mdz, -1.2, mWant);
      else if (P.ballfuehrung) { // n15 E10: aus größerem Abstand angenommen → der Ball fällt vor den Fuß (in ~0,45 s dort), nicht neben den Körper
        const [fx0, fz0] = this.footPoint(), T = 0.45;
        ball.v.set(this.vx + (fx0 + this.vx * T - ball.p.x) / T, -1.2, this.vz + (fz0 + this.vz * T - ball.p.z) / T); ball.w.set(0, 0, 0);
      } else { ball.v.set(this.vx * k + Math.cos(this.face) * 0.6, -1.2, this.vz * k + Math.sin(this.face) * 0.6); ball.w.set(0, 0, 0); }
      this.tech = part; this.techT = 0;
      this.afterTouch(game, 0.25, rel);
      game.events.push({ type: 'control', part, player: this.id, x: ball.p.x, y: ball.p.y, z: ball.p.z });
      touched = true;
    }
    // Vorgemerkter Kick: noch einen Schritt abwarten, wenn der Ball zu weit vorn liegt und näher kommt (bessere Lage,
    // höheres q) – höchstens 0,25 s, nie wenn er sich entfernt oder ein Gegner nah ist
    let settle = false;
    if (this.pending && !this.pending.api && inReach && !cut) {
      const fxf = Math.cos(this.face), fzf = Math.sin(this.face);
      const ahead = bx * fxf + bz * fzf, closing = (ball.v.x - this.vx) * fxf + (ball.v.z - this.vz) * fzf;
      settle = ahead > 0.6 && closing < -0.8 && this.pending.age < 0.25 && !oppNear(game, this, 1.4);
      // n12: eben mitgenommen, der Ball liegt noch vorgelegt vor dem Fuß → den Schritt zum Ball abwarten (sonst Schuss vom Rand der
      // Reichweite mit schlechter Lage; gemessen in der Doppelpass-Challenge q 0,35 statt 0,88)
      if (this.mitT > 0 && game.lastTouch === this.id && ahead > 0.6 && !oppNear(game, this, 1.4)) settle = true;
    } else if (this.pending && this.pending.api && this.pending.kind === 'shot' && inReach && !cut) {
      const fxf = Math.cos(this.face), fzf = Math.sin(this.face);
      const ahead = bx * fxf + bz * fzf, closing = (ball.v.x - this.vx) * fxf + (ball.v.z - this.vz) * fzf;
      settle = ahead > 0.6 && closing < -0.8 && this.pending.age < 0.25 && !oppNear(game, this, 1.4);
    }
    // n15 E1: Kick-Druck, Ball am Fuß des abschirmenden Gegners → Grätsche aus dem Stand (der Fuß käme nicht durch den Körper)
    if (!touched && immer && !handsFirst && inReach && P.graetsche && game.match && ball.p.y < 0.6 && this.shieldBlocked(game) && (!P.graetschKlug || game.human !== this.id || (this.pending.age <= P.klugAlter && this.klugOk(game, Math.hypot(ball.p.x - this.x, ball.p.z - this.z))))) { this.startTackle(game, this.pending.btn === 'pass' ? 'pass' : 'shot', this.pending.stick); return; }
    // Bot-Pass: der Empfänger wurde seit dem Entschluss (bis 0,5 s her) selbst Tormann im Torraum → kein Rückpass, neu entscheiden
    if (P.passVerfall && this.pending && this.pending.api && this.pending.kind === 'pass' && this.pending.to >= 0 && this.pending.to !== this.id && game.match && game.rules.phase === 'play') {
      const tw = game.rules.isBackPassTarget(game.players[this.pending.to]);
      if (this.pending.twVor === undefined) this.pending.twVor = tw; else if (tw && !this.pending.twVor) this.pending = null;
    }
    if (!touched && !handsFirst && inReach && rel < (immer ? 2 * P.ctrlRelMax : P.ctrlRelMax) && !settle && !this.shieldBlocked(game)) {
      if (this.pending && this.pending.locked) {
        // Tipp: Modus steht noch nicht fest (≤ doppel s) – Ball nicht wegspielen, gleich kommt der Kick
      } else if (this.pending && luftWarten && this.pending.tap) {
        // n11: gleich kommt der Luftball (Volley, Dropkick, …) – Ball nicht vorher flach wegschießen
      } else if (this.pending && this.touchCd <= 0.1 && this.kick(this.pending, game, rel) !== false) {
        this.pending = null;
        touched = true;
      } else if (this.touchCd <= 0 && mit && !want) {
        // n12: ohne Stick nicht stoppen (der Läufer liefe am Ball vorbei), sondern in der Laufrichtung vorlegen
        this.mitnahmeBall(game, mdx, mdz, Math.min(ball.v.y, 0), mWant);
        this.tech = 'innen'; this.techT = 0;
        this.afterTouch(game, 0.2, rel);
        touched = true;
      } else if (ann && this.annT > 0) {
        // Peter 26.12.: eben angenommen – die Feder nimmt den Ball mit, kein Führ-Kontakt, der ihn wieder wegspitzelt
      } else if (this.touchCd <= 0 && !want && this.mitT > 0 && game.lastTouch === this.id) {
        // n12: eben mitgenommen, kein Stick – der Läufer läuft weiter, den vorgelegten Ball nicht gleich wieder stoppen
      } else if (this.touchCd <= 0) {
        touched = this.dribbleTouch(game, want, sx, sz, vd, fd, rel);
        // Stemmschritt mit Ball: Sohle/Außenseite führt den Ball am Körper vorbei in die neue Richtung
        if (touched && cut) this.bodyOffT = 0.35;
      }
    }
    // n12: Laufpass kommt (oft von hinten) an den Körper, bevor Fuß oder Annahme dran sind → nicht abprallen, sondern mitnehmen
    if (!touched && mit && this.touchCd <= 0 && !this.air && ball.p.y < ctrlTop && bd < ball.r + 0.28 && rel < 13 * Math.max(1, P.passtempo)) { // (n14: schnellere Pässe)
      const part = ball.p.y > 1.55 ? 'kopf' : ball.p.y > 1.05 ? 'brust' : ball.p.y > P.reachH ? 'oberschenkel' : 'innen';
      this.mitnahmeBall(game, mdx, mdz, part === 'innen' ? Math.min(ball.v.y, 0) : -1.2, mWant);
      this.tech = part; this.techT = 0;
      this.afterTouch(game, 0.25, rel);
      if (part !== 'innen') game.events.push({ type: 'control', part, player: this.id, x: ball.p.x, y: ball.p.y, z: ball.p.z });
      touched = true;
    }
    this.bodyOffT -= dt;
    if (!touched && this.bodyOffT <= 0 && !(ann && this.annT > 0) && !this.passKoerper(game, rel)) this.bodyCollision(game);
  }

  // Peter 26.12. („Der pass ballprallt oft am Gegner ab“): der Pass des Mitspielers trifft den Empfänger am Körper, bevor Fuß oder Brust dran
  // sind → Annahme statt Abpraller (nicht im Tor beim Fangen, nicht mit vorgemerktem Kick)
  passKoerper(game, rel) {
    const P = this.P, b = game.ball, pp = game.passPlan;
    if (!(P.annahmeFest > 0) || !game.match || !pp || pp.to !== this.id || pp.from === this.id || game.lastTouch !== pp.from || this.air || this.slide || this.fall || this.stumbleT > 0 || b.held >= 0) return false;
    if (b.p.y > 2.0 + this.jumpY || Math.hypot(b.p.x - this.x, b.p.z - this.z) > b.r + 0.28 || rel > 1.3 * P.annahmeRel) return false;
    const part = b.p.y > 1.55 ? 'kopf' : b.p.y > 1.05 ? 'brust' : b.p.y > P.reachH ? 'oberschenkel' : 'innen';
    b.v.set(this.vx, Math.min(0, b.v.y * 0.2), this.vz); b.w.set(0, 0, 0);
    this.tech = part; this.techT = 0; this.afterTouch(game, 0.2, rel);
    if (part !== 'innen') game.events.push({ type: 'control', part, player: this.id, x: b.p.x, y: b.p.y, z: b.p.z });
    return true;
  }

  // n12: Ball in Laufrichtung (dx, dz) vorlegen – auf den Punkt der Laufbahn, an dem der weiterlaufende Empfänger nach mitnahmeZeit s
  // den Ball mitnahmeVor m vor dem Fuß hat (seitlicher Versatz wird mit eingesammelt, sonst läuft er am Ball vorbei). Tempo am Boden
  // nach dem Rollmodell wie beim Führen, in der Luft ohne Bremsen; höchstens 2,5 m/s schneller als der Läufer. Der Ball dreht wie
  // ein rollender (springt beim Aufsetzen nicht zurück), der Körper blockt ihn kurz nicht (er kommt oft von hinten durch den Läufer).
  mitnahmeBall(game, dx, dz, vy, vWant = 0) {
    const P = this.P, ball = game.ball, T = P.mitnahmeZeit;
    // (Stick gedrückt: der Läufer beschleunigt weiter bis zum Wunschtempo – grob im Mittel über die Vorlagezeit)
    const sAl = Math.max(0, this.vx * dx + this.vz * dz), sRun = (sAl + Math.max(sAl, vWant)) / 2;
    // (wer nur trabt, legt kürzer vor: volle Vorlage erst ab mitnahmeVoll m/s – sonst rollt der Ball dem Läufer davon)
    const vor = P.mitnahmeVor * (0.25 + 0.75 * smoothstep(P.mitnahmeV, P.mitnahmeVoll, sAl));
    const L = sRun * T + P.footAhead + vor;
    const ex = this.x + dx * L - ball.p.x, ez = this.z + dz * L - ball.p.z;
    const D = Math.max(0.3, Math.hypot(ex, ez)), ux = ex / D, uz = ez / D;
    // (aus der Luft: Aufsetzen kostet etwas Tempo)
    const u = clamp(ball.p.y > P.reachH ? 1.1 * D / T : solveRollSpeed(P, D, T), 0.3, sRun + 2.5);
    ball.v.set(ux * u, vy, uz * u);
    ball.w.set(uz * u / ball.r, 0, -ux * u / ball.r);
    this.bodyOffT = 0.3;
    this.mitT = P.mitnahmeT; this.mitX = dx; this.mitZ = dz;
  }

  // Bewegungsmodell „zack“ (Standard): Geschwindigkeit als Vektor. Kleine Winkel zur Wunschrichtung = Kurve
  // (Richtung dreht mit ω = aLat/v, Tempo bleibt). Große Winkel = Stemmschritt: der Anteil quer und rückwärts
  // zur Wunschrichtung wird mit aPlant hart abgebremst, gleichzeitig stößt sich der Spieler in die neue
  // Richtung ab (Antrittskurve ab dem Tempo in neuer Richtung). Zwischen curveDeg und plantDeg gemischt.
  moveZack(dt, moving, dirX, dirZ, vd) {
    const P = this.P;
    let vx = this.vx, vz = this.vz;
    const s = Math.hypot(vx, vz);
    const agil = this.dribbling ? P.ballAgil : 1;
    const aLat = P.aLat * agil, aPlant = P.aPlant * agil;
    let plant = 0;
    if (!moving) {
      const ns = Math.max(0, s - (this.sohle ? Math.max(P.aBrake, P.stoppBrake) : P.aBrake) * dt); // (Peter 13.12.: mit Ball am Fuß schneller stehen)
      if (s > 1e-9) { vx *= ns / s; vz *= ns / s; }
    } else if (s < 0.05) {
      const ns = Math.min(vd, s + this.accel(s) * dt);
      vx = dirX * ns; vz = dirZ * ns;
    } else {
      const hx = vx / s, hz = vz / s;
      const phi = Math.atan2(hx * dirZ - hz * dirX, hx * dirX + hz * dirZ); // Winkel Laufrichtung → Wunsch
      const b = smoothstep(P.curveDeg * DEG, P.plantDeg * DEG, Math.abs(phi));
      let cx = 0, cz = 0, px = 0, pz = 0;
      if (b < 1) { // Kurve
        const w = Math.min(P.turnCap, aLat / s);
        const dA = clamp(phi, -w * dt, w * dt);
        const c = Math.cos(dA), sn = Math.sin(dA);
        const ns = s < vd ? Math.min(vd, s + this.accel(s) * dt) : Math.max(vd, s - P.aBrake * dt);
        cx = (hx * c - hz * sn) * ns; cz = (hx * sn + hz * c) * ns;
      }
      if (b > 0) { // Stemmschritt
        let vu = vx * dirX + vz * dirZ;
        let qx = vx - vu * dirX, qz = vz - vu * dirZ;
        const q = Math.hypot(qx, qz);
        if (q > 1e-9) { const nq = Math.max(0, q - aPlant * dt); qx *= nq / q; qz *= nq / q; }
        if (vu < 0) vu = Math.min(0, vu + aPlant * dt);
        else if (vu < vd) vu = Math.min(vd, vu + this.accel(vu) * dt);
        else vu = Math.max(vd, vu - P.aBrake * dt);
        px = vu * dirX + qx; pz = vu * dirZ + qz;
      }
      vx = cx * (1 - b) + px * b; vz = cz * (1 - b) + pz * b;
      plant = s > 1.0 ? b : 0;
    }
    this.plant = plant;
    if (plant > 0.3) { this.plantX = dirX; this.plantZ = dirZ; this.plantT = 0; }
    this.vx = vx; this.vz = vz;
    this.speed = Math.hypot(vx, vz);
    if (this.speed > 1e-6) { this.hx = vx / this.speed; this.hz = vz / this.speed; }
  }

  // Antrittskurve: dv/dt = (vA − v)/τ(v) mit τ(v) = τ0 + τ1·v/vA (erste Schritte spritzig); vA = vSprint, n8 ohne Sprint
  // 1,15 × Lauftempo (P.vAcc)
  accel(v) {
    const P = this.P, vA = (P.vAcc || P.vSprint) * this.gbLauf; // (W2012: Gold-Boost auch im Antritt)
    return Math.max(0, vA - v) / (P.tauAcc0 + P.tauAcc1 * Math.max(0, v) / vA);
  }

  // Weg in T Sekunden ab Tempo v0, Antrittskurve bis vd (Stärke der Ballkontakte)
  // (v0 < 0: läuft noch rückwärts zur neuen Richtung → erst Stemmschritt-Bremsung)
  travel(v0, vd, T) {
    const n = 12, h = T / n, aP = this.P.aPlant * (this.dribbling ? this.P.ballAgil : 1);
    let v = Math.abs(v0) < 1e-9 ? 0 : v0, x = 0; // (−1e-16 aus der Rundung kostete sonst einen ganzen Schritt Antritt: gedrehte Spiele liefen auseinander)
    for (let i = 0; i < n; i++) {
      const v2 = v < 0 ? Math.min(0, v + aP * h) : v < vd ? Math.min(vd, v + this.accel(v) * h) : v;
      x += (v + v2) / 2 * h; v = v2;
    }
    return x;
  }

  // Altes Modell aus Nacht 1 (?zack=0): Laufrichtung dreht mit ω = aLat/v, ab plantAngle erst bremsen
  moveOld(dt, moving, dirX, dirZ, vd) {
    const P = this.P;
    let s = this.speed;
    let hAng = Math.atan2(this.hz, this.hx);
    if (moving) {
      const dAng = Math.atan2(dirZ, dirX);
      const diff = wrap(dAng - hAng);
      if (s < 0.8) {
        hAng += clamp(diff, -P.turnCap * 2 * dt, P.turnCap * 2 * dt);
      } else {
        const wmax = Math.min(P.turnCap, P.aLat / s);
        if (Math.abs(diff) > P.plantAngle) { s = Math.max(0, s - P.aBrake * dt); hAng += Math.sign(diff) * wmax * dt; }
        else hAng += clamp(diff, -wmax * dt, wmax * dt);
      }
      if (s < vd) s = Math.min(vd, s + (P.vSprint - s) / P.tauAcc * dt);
      else s = Math.max(vd, s - P.aBrake * dt);
    } else s = Math.max(0, s - P.aBrake * dt);
    this.hx = Math.cos(hAng); this.hz = Math.sin(hAng);
    this.speed = s;
    this.vx = this.hx * s; this.vz = this.hz * s;
    this.plant = 0;
  }

  // Ballmagnet (Nacht 2c, Peter: „bitte leichter ballmagnet weil sonst kein dribbling“): zwischen den echten Kontakten
  // zieht eine weiche Feder mit Dämpfung den Ball, den dieser Spieler zuletzt berührt hat, zur Soll-Vorlage vor dem Fuß
  // in Stick-Richtung (ohne Stick: Blickrichtung) und gleicht das Tempo an. Kein Klebeball: Stärke magnetStrength(),
  // höchstens magnetAcc m/s², nur für einen flachen, nicht harten Ball in ≤ 1,4 m. Für alle Spieler gleich (auch Bots).
  magnetStrength(game, want, sx, sz) {
    const P = this.P, b = game.ball;
    let m = P.magnet;
    if (this.sprinting) m *= P.magnetSprint;                                   // Sprint: weite Vorlagen
    if (want && this.speed > 1) {                                              // scharfer Richtungswechsel
      const ang = Math.acos(clamp(sx * this.hx + sz * this.hz, -1, 1));
      m *= 1 - (1 - P.magnetTurnMin) * smoothstep(P.magnetTurn0 * DEG, P.magnetTurn1 * DEG, ang);
      if (P.magnetKehr < 1) m *= 1 - (1 - P.magnetKehr) * smoothstep(P.magnetTurn1 * DEG, 165 * DEG, ang); // n7: Kehrtwende
    }
    let dOpp = 9;                                                              // Gegner am Ball
    for (const o of game.players) if (o.team !== this.team) dOpp = Math.min(dOpp, Math.hypot(o.x - b.p.x, o.z - b.p.z));
    // (n14 schirm: unter Druck lässt der Magnet weniger nach – Anteil 1 − (1 − magnetOpp)/schirm, bei 2: 0,75 statt 0,5)
    const S = game.sonder;
    let mOpp = 1 - (1 - P.magnetOpp) / Math.max(1, P.schirm);
    if (S) { mOpp += (1 - mOpp) * S.gbFaktor(this.team, 'schirm'); m *= S.gbFaktor(this.team, 'magnet'); } // W2012: Gold-Boost
    if (dOpp < 1) m *= mOpp + (1 - mOpp) * clamp((dOpp - 0.4) / 0.6, 0, 1);
    // Nacht 2d: Grätscht ein Gegner (rutscht, ≤ 3 m am Ball), hält der Magnet den Ball nicht fest – die Grätsche soll ihn
    // weiter erobern können (mit Magnet 1,5 sonst −20 % Grätschen mit Ballgewinn)
    if (P.magnetSlide < 1) for (const o of game.players) if (o.team !== this.team && o.slide && o.slide.phase === 'slide' && Math.hypot(o.x - b.p.x, o.z - b.p.z) < 3) { m *= P.magnetSlide; break; }
    return m;
  }
  // n10 (Peter 02.11.: „mehr ballmagnet“): Stärke über magnetEng0 (1,8 = 0.7.0) zieht den Ball zwischen den Kontakten enger vor den
  // Fuß – Soll-Vorlage der Feder × diesen Faktor (bis 1,8 unverändert = 1). Gemessen: auch die Vorlage der Führ-Kontakte enger kostete
  // im Spiel jeden vierten gezielten Pass (38 → 29 % kommen an), zusätzlich weniger Spielraum nach vorn ließ den Ball beim zappeligen
  // Kinder-Stick gegen einen Bot öfter wegspringen (6,3 → 7,9 je Minute) – beides deshalb nicht
  magnetEng(m) {
    const P = this.P;
    return Math.max(P.magnetEngMin, 1 - P.magnetEng * Math.max(0, m - P.magnetEng0));
  }
  // Peter 13.12. („Ball Kontrolle geht noch immer sehr schlecht, wenn ich mit dem Ball stehen bleibe rollt er mir einfach von den Füßen weg“,
  // ?ballStopp=0 = 0.17.4): Stick los mit Ball am Fuß → bisher bremste nur der Spieler (aBrake 9 m/s², aus vollem Lauf 0,7 s/2,4 m), der
  // Ballmagnet wirkt längs erst 0,25 m hinter der Soll-Vorlage bzw. ab 1 m/s Vorsprung – der Ball rollte mit 4,5 m/s (nach 0,3 s) weiter
  // vor dem Spieler her (ballstopp_probe.mjs). Jetzt „Ball unter der Sohle“: Spieler bremst mit stoppBrake m/s², eine gedämpfte Feder in alle
  // Richtungen zieht den Ball auf stoppVor m vor den Fuß und gleicht sein Tempo dem des Spielers an (Stärke × Ballmagnet-Anteil, Grätsche 0);
  // kommt ein Gegner in den Abschirm-Radius, gilt wieder der Ballmagnet mit Abschirmen wie bisher – Zweikämpfe bleiben, wie sie sind.
  // Nur der Mensch (Bots führen ohne Stick-Loslassen).
  sohleLage(game) {
    const P = this.P, b = game.ball;
    if (game.human !== this.id || this.pending || this.charging || this.armed || this.mitT > 0 || this.air || this.fall || this.slide || this.hand.mode !== 'none') return false;
    if ((game.match && game.lastTouch !== this.id) || game.t - this.lastTouchT > 2.5 || this.kickT < 0.4 || b.held >= 0) return false;
    if (b.p.y > 0.3 || Math.abs(b.v.y) > 1.5) return false;
    const [fx, fz] = this.footPoint();
    if (Math.hypot(b.p.x - fx, b.p.z - fz) > P.stoppR) return false;
    // Gegner im Abschirm-Radius am Ball → Ballmagnet mit Abschirmen wie bisher (Zweikampf unverändert)
    const R = P.abschirmen ? P.schirmR * (1 + 0.25 * Math.max(0, P.schirm - 1)) : 1.2;
    for (const o of game.players) if (o.team !== this.team && Math.hypot(o.x - b.p.x, o.z - b.p.z) < R) return false;
    return Math.hypot(this.vx - b.v.x, this.vz - b.v.z) < 7; // (harter Abpraller: kein Ball am Fuß)
  }
  sohlePull(game, dt) {
    const P = this.P, b = game.ball;
    const m = this.magnetStrength(game, false, 0, 0) / Math.max(1e-6, P.magnet); // 1 = frei, Gegner nah/Grätsche schwächer
    if (m <= 0.01) return;
    const [fx, fz] = this.footPoint(), cf = Math.cos(this.face), sf = Math.sin(this.face);
    let tx = clamp(fx + cf * P.stoppVor, -game.cage.hx + 0.4, game.cage.hx - 0.4), tz = clamp(fz + sf * P.stoppVor, -game.cage.hz + 0.4, game.cage.hz - 0.4);
    if (game.cage.ecke) { const T = { x: tx, z: tz }; if (clampCorner(game.cage, T, 0.4)) { tx = T.x; tz = T.z; } }
    const w = P.stoppOmega; // kritisch gedämpft: Feder w², Dämpfung 2w
    let ax = (w * w * (tx - b.p.x) + 2 * w * (this.vx - b.v.x)) * m, az = (w * w * (tz - b.p.z) + 2 * w * (this.vz - b.v.z)) * m;
    const al = Math.hypot(ax, az), amax = P.stoppAcc * m;
    if (al > amax) { ax *= amax / al; az *= amax / al; }
    b.v.x += ax * dt; b.v.z += az * dt;
    if (b.p.y < b.r + 0.02) { b.w.x = b.v.z / b.r; b.w.z = -b.v.x / b.r; }       // rollt (kein Rutschen)
  }
  // Peter 26.12.2026 („Die pässe werden immer noch nicht gut angenommen und mitgenommen. Die meiste Zeit rennt meine Figur weg und ball bleibt
  // an der Stelle“, „Auch die Gegner tun sich mit ball Mitnahme schwer“, params.js annahmeFest): nach der Annahme eines Passes führt eine
  // gedämpfte Feder den Ball in Höhe und Fläche vor den Fuß und nimmt ihn im Lauftempo mit, statt dass er vom Kopf tropft und springt
  annahmeLage(game) {
    const b = game.ball;
    if (!(this.annT > 0)) return false;
    if (game.lastTouch !== this.id || b.held >= 0 || this.kickT < 0.3 || this.air || this.fall || this.slide || this.stumbleT > 0 || this.hand.mode !== 'none' ||
      Math.hypot(b.p.x - this.x, b.p.z - this.z) > 2) { this.annT = 0; return false; }
    return true;
  }
  annahmeHalten(game, want, sx, sz, dt) {
    const P = this.P, b = game.ball, w = P.annahmeW, [fx, fz] = this.footPoint(), L = 0.1 + P.annahmeVor * this.speed;
    const dx = want ? sx : Math.cos(this.face), dz = want ? sz : Math.sin(this.face);
    let tx = clamp(fx + dx * L, -game.cage.hx + 0.3, game.cage.hx - 0.3), tz = clamp(fz + dz * L, -game.cage.hz + 0.3, game.cage.hz - 0.3);
    if (game.cage.ecke) { const T = { x: tx, z: tz }; if (clampCorner(game.cage, T, 0.3)) { tx = T.x; tz = T.z; } }
    let ax = w * w * (tx - b.p.x) + 2 * w * (this.vx - b.v.x), ay = w * w * (b.r - b.p.y) - 2 * w * b.v.y, az = w * w * (tz - b.p.z) + 2 * w * (this.vz - b.v.z);
    const al = Math.hypot(ax, ay, az); if (al > P.annahmeAcc) { const k = P.annahmeAcc / al; ax *= k; ay *= k; az *= k; }
    b.v.x += ax * dt; b.v.z += az * dt; if (b.p.y > b.r + 0.02 || b.v.y > 0) b.v.y += ay * dt;
    if (b.p.y < b.r + 0.02) { b.w.x = b.v.z / b.r; b.w.z = -b.v.x / b.r; }
  }
  magnetPull(game, want, sx, sz, dt) {
    const P = this.P, b = game.ball;
    if ((game.match && game.lastTouch !== this.id) || game.t - this.lastTouchT > 2.5 || this.kickT < 0.4) return;
    if (this.mitT > 0) return; // n12: eben mitgenommener Laufpass – die Vorlage nicht gleich wieder an den Fuß ziehen
    // Peter 23.12. (fuehrung, Mitnahme): beim Gesteuerten greift der Magnet auch am hüpfenden Ball nach der Annahme aus der Luft
    const mf = P.fuehrung && game.match && game.human === this.id;
    if (this.air || this.fall || this.hand.mode !== 'none' || b.p.y > (mf ? P.fuehrMagH : 0.25)) return;
    if (Math.abs(b.v.y) > (mf ? 5 : 1.5)) return;
    const [fx, fz] = this.footPoint();
    if (Math.hypot(b.p.x - fx, b.p.z - fz) > 1.4) return;                     // weg ist weg
    const ux = this.vx - b.v.x, uz = this.vz - b.v.z;
    if (Math.hypot(ux, uz) > (mf ? P.fuehrMagRel : 5)) return;                                        // harter Ball (Pass, Schuss, Abpraller)
    const m = this.magnetStrength(game, want, sx, sz);
    if (m <= 0.01) return;
    const dx = want ? sx : Math.cos(this.face), dz = want ? sz : Math.sin(this.face);
    // an der Bande nicht in die Bande ziehen (sonst klemmt der Ball dort fest)
    if ((Math.abs(b.p.x) > game.cage.hx - 0.5 && dx * Math.sign(b.p.x) > 0.3) || (Math.abs(b.p.z) > game.cage.hz - 0.5 && dz * Math.sign(b.p.z) > 0.3)) return;
    const ck = game.cage.ecke; // n7 E5: ebenso an der Eck-Schräge
    if (ck && Math.abs(b.p.x) + Math.abs(b.p.z) > game.cage.hx + game.cage.hz - ck - 0.7 && (dx * Math.sign(b.p.x) + dz * Math.sign(b.p.z)) * Math.SQRT1_2 > 0.3) return;
    // Abschirmen: Gegner ≤ 1,2 m (n7: schirmR) am Ball → Soll-Vorlage bis magnetShield (n7: schirmSeite) m zur abgewandten Seite
    // (Körper dazwischen), n7 zusätzlich kürzer vor dem Fuß
    // (n14 schirm: früher und weiter zur abgewandten Seite – Radius × 1 + 0,25·(schirm − 1), Seite × 1 + 0,3·(schirm − 1))
    const S1 = Math.max(0, P.schirm - 1);
    const R = P.abschirmen ? P.schirmR * (1 + 0.25 * S1) : 1.2, shM = P.abschirmen ? P.schirmSeite * (1 + 0.3 * S1) : P.magnetShield;
    let sh = 0, near = 0;
    if (shM > 0) {
      let best = null, bd = R;
      for (const o of game.players) { if (o.team === this.team) continue; const d = Math.hypot(o.x - b.p.x, o.z - b.p.z); if (d < bd) { bd = d; best = o; } }
      if (best) { near = clamp((R - bd) / (R - 0.4), 0, 1); const side = (best.x - this.x) * -dz + (best.z - this.z) * dx; sh = -Math.sign(side || game.seite) * shM * near; }
    }
    const L = (0.15 + 0.05 * this.speed) * (P.abschirmen ? 1 - schirmVorlage(P) * near : 1) * this.magnetEng(m); // Vorlage: Stand 0,15 m, 5 m/s 0,4 m
    // Zielpunkt nie in der Bande (Abschirmen an der Bande entlang würde den Ball sonst dagegen drücken)
    let tx = clamp(fx + dx * L - dz * sh, -game.cage.hx + 0.4, game.cage.hx - 0.4), tz = clamp(fz + dz * L + dx * sh, -game.cage.hz + 0.4, game.cage.hz - 0.4);
    if (game.cage.ecke) { const T = { x: tx, z: tz }; if (clampCorner(game.cage, T, 0.4)) { tx = T.x; tz = T.z; } } // n7 E5: nicht in die Eck-Schräge
    const ex = tx - b.p.x, ez = tz - b.p.z;
    // Kein Tragen: längs zur Stick-Richtung zieht der Magnet nur zurück (Ball zu weit vorn bzw. schneller als der
    // Spieler) – nach vorn bringt ihn weiter der Fuß (echte Kontakte). Quer führt er ihn auf die Linie des Sticks.
    const eL = ex * dx + ez * dz, uL = ux * dx + uz * dz;
    let eLc = Math.min(0, eL + P.magnetSlack), uLc = Math.min(0, uL + 1);
    // Peter 23.12. (fuehrung): beim Gesteuerten zieht er den Ball auch nach vorn mit, wenn er zurückbleibt (Wende: der Läufer lief ihm davon)
    if (mf && eL > P.fuehrZugAb) { eLc = (eL - P.fuehrZugAb) * P.fuehrZug; uLc = uL * Math.min(1, P.fuehrZug); }
    const eX = ex - eL * dx, eZ = ez - eL * dz, uX = ux - uL * dx, uZ = uz - uL * dz;
    let ax = P.magnetK * m * (eX + eLc * dx) + P.magnetC * m * (uX + uLc * dx);
    let az = P.magnetK * m * (eZ + eLc * dz) + P.magnetC * m * (uZ + uLc * dz);
    const al = Math.hypot(ax, az), amax = P.magnetAcc * m;
    if (al > amax) { ax *= amax / al; az *= amax / al; }
    b.v.x += ax * dt; b.v.z += az * dt;
    if (b.p.y < b.r + 0.02) { b.w.x = b.v.z / b.r; b.w.z = -b.v.x / b.r; }       // rollt (kein Rutschen)
  }

  // n7: Nähe des nächsten Gegners zum Ball 0 (≥ schirmR) … 1 (≤ 0,5 m)
  oppNearBall(game) {
    const P = this.P, b = game.ball;
    let d = 9;
    for (const o of game.players) if (o.team !== this.team) d = Math.min(d, Math.hypot(o.x - b.p.x, o.z - b.p.z));
    const R = P.schirmR * (1 + 0.25 * Math.max(0, P.schirm - 1));
    return clamp((R - d) / (R - 0.5), 0, 1);
  }

  // Peter 23.12. (fuehrung): Führt der gesteuerte Spieler gerade den Ball? (zuletzt berührt ≤ fuehrT s, nicht eben abgespielt, Ball nah)
  menschFuehrt(game) {
    const P = this.P, h = game.human;
    if (!game.match || !(h >= 0) || game.lastTouch !== h) return false;
    const c = game.players[h], b = game.ball;
    if (!c || c.slide || c.fall || c.stumbleT > 0 || c.hand.mode !== 'none' || game.t - c.lastTouchT > P.fuehrT || (c.kickT < 0.5 && !c.selfKick)) return false;
    const [fx, fz] = c.footPoint();
    return b.p.y < P.fuehrHoch && Math.hypot(b.p.x - fx, b.p.z - fz) < P.schirmNah;
  }

  // … und dieser Spieler ist sein Mitspieler: Finger weg (gemessen nahmen ihm die eigenen Leute den Ball ~13-mal je Spiel vom Fuß)
  annGegner(game) { const c = this.P.annahmeFest > 0 && game.lastTouch >= 0 ? game.players[game.lastTouch] : null; return !!c && c.team !== this.team && c.annT > 0; }
  mateLed(game) {
    const h = game.human;
    return h >= 0 && h !== this.id && game.players[h].team === this.team && !(game.passPlan && game.passPlan.from === h) && this.menschFuehrt(game);
  }

  // n7 Abschirmen: Führt ein Gegner den Ball eng am Fuß (zuletzt berührt ≤ schirmT s, Ball ≤ schirmNah m vor seinem Fuß, flach,
  // nicht weggeschossen), kommt dieser Spieler per bloßem Kontakt (Fuß, vorgemerkter Kick) nur an den Ball, wenn sein Fuß ihn
  // klar früher erreicht – nicht durch den Körper des Führenden hindurch. Grätsche (tackleContact) ist ausgenommen.
  shieldBlocked(game) {
    const P = this.P, b = game.ball;
    if (!P.abschirmen || !game.match || game.lastTouch < 0) return false;
    const c = game.players[game.lastTouch];
    // Peter 26.12.: während der Annahme kommt der Gegner nicht mit bloßem Kontakt dran (Grätsche schon)
    if (P.annahmeFest > 0 && c && c.team !== this.team && c.annT > 0 && c.annahmeLage(game)) return true;
    // (ein Kick zu sich selbst – Mitnehmen – zählt als Führen; ein Führ-Kontakt schiebt den Ball bis ctrlRel m/s an)
    // (n14 schirm: auch länger nach dem Kontakt – schirmT × 1 + 0,33·(schirm − 1) – und bei schnelleren Vorlagen – schirmRel × 1 + 0,5·(schirm − 1))
    const S0 = Math.max(0, P.schirm - 1);
    if (!c || c.team === this.team || c.slide || c.fall || c.stumbleT > 0 || c.hand.mode !== 'none' || game.t - c.lastTouchT > P.schirmT * (1 + 0.33 * S0) || (c.kickT < 0.5 && !c.selfKick)) return false;
    if (b.p.y > (P.fuehrung && this.menschFuehrt(game) ? P.fuehrHoch : 0.5) || Math.hypot(b.v.x - c.vx, b.v.z - c.vz) > (P.schirmRel ? P.schirmRel * (1 + 0.5 * S0) : P.ctrlRel)) return false;
    // n14 (Peter 13.11.: „Ballmagnet zum ballabschirmen verstärken“, ?schirm=): Ball darf weiter vor dem Fuß sein (× 1 + 0,2·(schirm − 1)),
    // der Gegnerfuß muss noch klarer näher sein (× 1 + 0,4·(schirm − 1)), und der Körper schirmt breiter ab (0,3 m × 1 + 0,5·(schirm − 1))
    const S1 = Math.max(0, P.schirm - 1);
    const [cx, cz] = c.footPoint(), dc = Math.hypot(b.p.x - cx, b.p.z - cz);
    if (dc > P.schirmNah * (1 + 0.2 * S1)) return false;
    const [fx, fz] = this.footPoint(), dm = Math.hypot(b.p.x - fx, b.p.z - fz);
    // Körper (Radius 0,3 m) des Führenden zwischen meiner Körpermitte und dem Ball?
    const ex = b.p.x - this.x, ez = b.p.z - this.z, L2 = ex * ex + ez * ez || 1, t = clamp(((c.x - this.x) * ex + (c.z - this.z) * ez) / L2, 0, 1);
    const body = Math.hypot(c.x - this.x - ex * t, c.z - this.z - ez * t) < 0.3 * (1 + 0.5 * S1) && t > 0.05 && t < 0.95;
    return body || dm > dc - P.schirmVor * (1 + 0.4 * S1);
  }

  // Ballkontakt beim Führen: Richtung = Stick, Stärke passend zum Tempo (Hilfe), kleine Fehler aus dem Seed.
  dribbleTouch(game, want, sx, sz, vd, fd, rel) {
    const P = this.P, ball = game.ball, rng = game.rng;
    const bv = Math.hypot(ball.v.x, ball.v.z);
    if (!want) {
      // Stick los: Ball stoppen (einmaliger Kontakt), wenn er sich gegen den Spieler bewegt
      if (rel < 0.6 && bv < 0.8) return false;
      const k = 0.85;
      ball.v.set(this.vx * k, Math.min(ball.v.y, 0), this.vz * k);
      this.afterTouch(game, 0.3, rel);
      return true;
    }
    const sf = this.sprinting ? 1 : 0;
    // Nacht 2c: mit Magnet kürzere Vorlagen (Ball bleibt näher am Fuß): Zeit und Vorlage × 1 − magnetLead·m
    const mm = P.magnet > 0 ? this.magnetStrength(game, want, sx, sz) : 0;
    // Nacht 2d: Stärke über 1 (Standard 1,2) macht die Feder stärker, Vorlage und Kontakt-Genauigkeit sind bei 1 ausgereizt
    // (sonst würden Vorlagezeit und -weg negativ: bei ?magnet=1.5 sprang der Ball 22-mal je Minute weg)
    const ml = Math.min(1, mm);
    // Beim Aufladen: kurze Vorbereitungs-Kontakte, der Ball bleibt am Fuß (sonst ist er beim Loslassen weg)
    // n7 Abschirmen: Gegner nah am Ball → kürzere Vorlage (Zeit und Weg)
    const sk = P.abschirmen ? 1 - schirmVorlage(P) * this.oppNearBall(game) : 1;
    const T = this.charging ? 0.32 : (P.touchLead + (P.touchLeadSprint - P.touchLead) * sf) * (1 - P.magnetLead * ml) * sk;
    const L = this.charging ? 0.05 : (P.touchExtra + (P.touchExtraSprint - P.touchExtra) * sf) * (1 - P.magnetLead * ml) * sk;
    // Weg des Spielers bis zum nächsten Kontakt: ab dem Tempo in Stick-Richtung (nach einem Stemmschritt klein)
    // mit der Antrittskurve bis zum Wunschtempo (altes Modell: pauschal +2,5 m/s²)
    // Läuft er noch gegen die neue Richtung (Stemmschritt), kommt die Bremszeit dazu.
    let Tm = T, run;
    if (P.zack) {
      const vAl = this.vx * sx + this.vz * sz;
      Tm = T + Math.max(0, -vAl) / (P.aPlant * (this.dribbling ? P.ballAgil : 1));
      run = this.travel(vAl, vd, Tm);
    } else run = Math.min(vd, this.speed + 2.5 * T) * T;
    // Stärke so, dass der Spieler den Ball nach Tm wieder am Fuß hat (+ Vorlage L): Roll-Vorhersage mit
    // derselben Verzögerung wie im Ball-Modell (Rasen + Luft).
    const ahead = (ball.p.x - this.x) * sx + (ball.p.z - this.z) * sz;
    const D = Math.max(0.15, run + (P.footAhead - ahead) + L);
    let u = vd < 0.5 ? 1.2 : solveRollSpeed(P, D, Tm);
    u = Math.min(u, 14);
    // Peter 23.12. (fuehrung, params.js): Führ-Kontakt nie viel schneller als der Läufer (sonst springt der Ball weg und der Magnet lässt los)
    if (P.fuehrung && game.human === this.id && !this.charging) u = Math.min(u, Math.max(P.fuehrMin, this.vx * sx + this.vz * sz) + P.fuehrPlus);
    // Nur berühren, wenn nötig: Ball zu nah am Fuß oder läuft falsch
    const ang = bv > 0.2 ? Math.acos(clamp((ball.v.x * sx + ball.v.z * sz) / bv, -1, 1)) : Math.PI;
    // (läuft der Ball richtig, holt der Spieler ihn ein; berührt wird erst am Fuß → echte Vorlagen)
    const fwd = (ball.p.x - this.x - Math.cos(this.face) * P.footAhead) * Math.cos(this.face) + (ball.p.z - this.z - Math.sin(this.face) * P.footAhead) * Math.sin(this.face);
    const need = fd < 0.26 || fwd < 0.12 || ang > 20 * DEG || bv < 0.35 * u;
    if (!need) return false;
    const fast = rel > P.ctrlRel;
    // Nacht 2c: der Magnet macht die Kontakte sauberer (Fehler × 1 − 0,6·Magnetstärke)
    const mg = 1 - 0.6 * ml;
    const errA = P.touchErrDeg * DEG * (1 + 1.5 * sf) * (fast ? 2.5 + (rel - P.ctrlRel) * 0.3 : 1) * rng.gauss() * mg;
    const errS = 1 + P.touchErrSpeed * (1 + sf) * (fast ? 2 : 1) * rng.gauss() * mg;
    const c = Math.cos(errA), s = Math.sin(errA);
    const dx = sx * c - sz * s, dz = sx * s + sz * c;
    u *= errS;
    ball.v.set(dx * u, Math.min(ball.v.y, 0), dz * u);
    ball.w.set(dz * u / ball.r, 0, -dx * u / ball.r); // rollt sofort
    this.afterTouch(game, 0.2, rel);
    return true;
  }

  afterTouch(game, cd, rel) {
    // Peter 26.12.: erster Kontakt eines Passes vom Mitspieler → der Ball bleibt annahmeFest s am Fuß (annahmeHalten)
    const lt = game.lastTouch >= 0 ? game.players[game.lastTouch] : null;
    if (this.P.annahmeFest > 0 && game.match && lt && lt.id !== this.id && lt.team === this.team && !this.slide && !this.fall) {
      this.annT = this.P.annahmeFest * (lt.wt ? lt.wt.fuss : 1); // (Karriere: genaue Pässe kommen besser in den Fuß …)
      if (lt.wt && lt.wt.schwung > 1) { this.schwF = lt.wt.schwung; this.schwT = game.t + 2; } // (… und geben dem Mitspieler 2 s Schwung)
    }
    if (game.passPlan && (game.passPlan.from !== this.id || game.t > game.passPlan.t - 0.2)) game.passPlan = null; // Pass angekommen/abgefangen
    this.touchCd = cd;
    this.lastTouchT = game.t;
    if (game.match) game.rules.touch(this);
    this.touchT = 0;
    this.kickFoot = -this.kickFoot;
    game.ball.reseedKnuckle(game.rng);
    game.events.push({ type: 'touch', player: this.id, rel, x: game.ball.p.x, y: game.ball.p.y, z: game.ball.p.z });
  }

  // Luftball versuchen (Schuss gedrückt): Plan aus air.js übernehmen → true
  tryAir(game, tPress, purpose = 'shot', aim = null, out = null) {
    if (game.match && game.abstoss && game.rules.abstossSperre(this)) return false; // n16 C
    if (purpose === 'shot' && game.match && game.rules.schussSperre(this)) purpose = 'pass'; // Peter 11.12.: Schusssperre nach Abstoß → Volley-/Kopfpass
    const plan = this.P.timinghilfe > 0 && !this.P.laden ? planAirHelp(game, this, this.P.timinghilfe, purpose, aim, out) : planAir(game, this, { tPress, purpose, aim });
    if (!plan) return false;
    if (this.pending && this.pending.immer) plan.immer = true; // n15: Kick-Druck – Kontakt etwas großzügiger
    this.air = plan; this.pending = null; this.charging = false;
    return true;
  }

  // n15 E6: Einfach-Modus. Ball am Fuß (selbst zuletzt berührt, ≤ 1 m, flach), kein Druck vorgemerkt: alle easyTakt s prüfen – Tor nah und vorn →
  // Schuss; ein Mitspieler ≥ easyVorteil m näher am Tor, ≥ easyFrei m frei, sicherer Passweg → Pass (Empfänger nimmt direkt ab). Empfänger eines
  // solchen Passes: Abschluss beim Ankommen (gemerkter Schuss-Druck).
  easyStep(game) {
    const P = this.P, b = game.ball, gx = goalX(game, this);
    if (this.easyAb && (game.t > this.easyAb || game.lastTouch === this.id)) this.easyAb = 0;
    if (this.easyAb && !this.pending && !this.air && game.lastTouch !== this.id && Math.hypot(b.p.x - this.x, b.p.z - this.z) < 3.5) {
      this.pending = { kind: 'shot', mode: 'auto', power: null, stick: null, dir: [Math.cos(this.face), Math.sin(this.face)], cx: 0, cy: 0, age: 0, t: game.t, locked: false, tap: true, btn: 'shot', immer: !!P.kickimmer, easy: true };
      this.easyAb = 0; return;
    }
    if (this.pending || this.air || game.lastTouch !== this.id || b.p.y > 0.4 || Math.hypot(b.p.x - this.x, b.p.z - this.z) > 1.0) return;
    if (game.t < (this.easyT || 0)) return;
    this.easyT = game.t + P.easyTakt;
    const D = Math.hypot(gx - b.p.x, b.p.z), vorn = (gx - b.p.x) * Math.cos(this.face) - b.p.z * Math.sin(this.face) > 0.3 * D;
    const R = game.rules;
    if (D <= P.easySchuss && vorn) { this.easyKick(game, 'shot', -1); return; }
    let best = null;
    for (const m of game.players) {
      if (m.team !== this.team || m.id === this.id || (R && R.keeper[this.team] === m.id && R.inBox(this.team, m.x, m.z))) continue;
      const Dm = Math.hypot(gx - m.x, m.z);
      if (Dm > D - P.easyVorteil || Dm > 11) continue;
      let frei = 9; for (const o of game.players) if (o.team !== this.team) frei = Math.min(frei, Math.hypot(o.x - m.x, o.z - m.z));
      if (frei < P.easyFrei) continue;
      if (!best || Dm < best.Dm) best = { m, Dm };
    }
    if (!best) return;
    const plan = planPass(game, this, { to: best.m.id });
    if (!plan || plan.to !== best.m.id || plan.unsicher || (plan.hoch && (plan.slack ?? -1) < P.hochSicher + P.easySicher)) return;
    this.easyKick(game, 'pass', best.m.id);
  }
  easyKick(game, kind, to) {
    const m = to >= 0 ? game.players[to] : null, st = m ? [m.x - this.x, m.z - this.z] : null, l = st ? Math.hypot(st[0], st[1]) || 1 : 1;
    this.pending = { kind, mode: 'auto', power: null, stick: st ? [st[0] / l, st[1] / l] : null, dir: st ? [st[0] / l, st[1] / l] : [Math.cos(this.face), Math.sin(this.face)], cx: 0, cy: 0, age: 0, t: game.t, locked: false, tap: true, btn: kind, easy: true, easyTo: to };
    game.events.push({ type: 'easy', kind, player: this.id, to });
  }

  // n15 E1: Kick-Druck bleibt vorgemerkt, solange der Ball frei ist (höchstens immerMax s)
  immerHalten(game) {
    return this.pending.age < this.P.immerMax && game.ball.held < 0;
  }
  // n15 E1: Druck während Grätsche/Fallen merken (Kick nach Lage, sobald er wieder steht)
  vorDruck(inp, game) {
    for (const e of inp.gest) {
      if (e.type !== 'start' || e.mode !== 'std' || e.btn !== 'shot') continue;
      const m = Math.hypot(inp.mx || 0, inp.mz || 0), st = m > 0.12 ? [inp.mx / m, inp.mz / m] : null;
      this.pending = { kind: 'shot', mode: 'auto', power: null, stick: st, dir: st || [Math.cos(this.face), Math.sin(this.face)], cx: 0, cy: 0, age: 0, t: game.t, locked: false, tap: true, btn: 'shot', immer: true };
      game.events.push({ type: 'kickvor', player: this.id, human: game.human === this.id });
    }
  }
  // n15 E1: Laufziel zum Ball – Abfangpunkt auf der Rollbahn, sonst wo der Ball in ~0,3 s ist
  immerZiel(game) {
    const b = game.ball;
    const ip = b.p.y < 0.5 && Math.hypot(b.v.x, b.v.z) > 2 ? this.interceptPoint(game) : null;
    return ip ? [ip[0], ip[1]] : [b.p.x + b.v.x * 0.3, b.p.z + b.v.z * 0.3];
  }
  // n15 E1: kein guter Luftball für den Kick-Druck → lieber ein unsauberer Kontakt (Kopfball, Volley, … mit niedrigem Planwert) als keiner,
  // genommen im letzten sinnvollen Moment; ohne Mitspieler für den Direktpass weggeschlagen
  notLuft(game, purpose, aim, lw) {
    if (!this.pending || !this.pending.immer || (lw && lw.wait) || this.P.treffpunkt) return false;
    let plan = planAir(game, this, { tPress: game.t, purpose, aim, minScore: 0.03 });
    // (Peter 09.12., vorwaerts K2: in der gegnerischen Hälfte statt Wegschlagen aufs Tor)
    if (!plan && purpose === 'pass') plan = planAir(game, this, { tPress: game.t, purpose: vorStufe(game, this) === 2 ? 'shot' : 'clear', minScore: 0.03 });
    if (!plan || plan.t > AIR_TECH[plan.tech].lead[0] + 0.1) return false;
    plan.tq = Math.max(plan.tq, 0.5); plan.immer = true;
    this.air = plan; this.pending = null; this.charging = false;
    return true;
  }

  // Gesten-Ereignisse des Menschen (Game.humanInput → stepGestures): start/pause/tap/release/cancel
  gestures(inp, game, aimDir, stick) {
    const P = this.P;
    if (!P.laden && !P.treffpunkt) { this.taps(inp, game, aimDir, stick); return; }
    for (const e of inp.gest) {
      if (e.type === 'start') {
        this.pending = null; this.charging = true; this.chargeKind = e.btn; this.chargeMode = e.mode; this.charge = 0;
        this.armed = null; this.clearT = 0; this.chargeT0 = game.t;
        if (e.btn === 'shot' && !P.treffpunkt && this.tryAir) this.airPress = this.tryAir(game, game.t);
      } else if (e.type === 'pause') {
        this.charging = false; this.armed = e.btn;
      } else if (e.type === 'tap' || e.type === 'release') {
        this.armed = null;
        if (e.btn === 'shot' && this.airPress) { this.airPress = false; this.charging = false; continue; } // Luftball läuft
        const kind = e.btn === 'pass' ? 'pass' : 'shot';
        // Pass: Einzeltipp bzw. Doppeltipp (zweiter Druck kurz) = automatische Stärke, sonst Stärke aus der Haltedauer
        const power = kind === 'pass' && (e.type === 'tap' || e.dur < P.tapMax) ? null : clamp(e.dur / P.chargeT, 0, 1);
        this.pending = { kind, mode: e.mode, power, stick: stick(), dir: aimDir(), cx: clamp(inp.cx || 0, -1, 1), cy: clamp(inp.cy || 0, -1, 1), age: 0, t: this.chargeT0 ?? game.t };
        this.charging = false; this.charge = 0; this.clearT = 0;
      } else if (e.type === 'cancel') {
        if (this.chargeKind === e.btn) this.charging = false;
        if (e.btn === 'shot') this.airPress = false;
      }
    }
    if (this.charging && inp.gview && !inp.gview.wait) this.charge = inp.gview.dur;
  }

  // Tipp-Grammatik (Nacht 2c, Standard): der erste Druck merkt den Kick sofort vor – gesperrt, der Spieler läuft schon
  // zum Ball –, frei, sobald der Modus feststeht (Einzeltipp: Loslassen + doppel, Doppeltipp: zweiter Druck). Stärke
  // automatisch: Pass in den Laufweg, Schuss nach Lage und Entfernung (shot.js autoShotPower). Ball in der Luft →
  // Luftball-Technik (Timing-Hilfe). Der Stick zählt bis zum Kick (letzte deutliche Richtung).
  taps(inp, game, aimDir, stick) {
    for (const e of inp.gest) {
      const kind = e.btn === 'pass' ? 'pass' : 'shot';
      const mine = this.pending && this.pending.tap && (this.pending.btn || this.pending.kind) === kind;
      const auto = this.P.autotech;
      if (e.type === 'start' && e.mode === 'std') {
        this.armed = null; this.charging = false; this.clearT = 0; this.airPress = false;
        // n15 E1: jeder Druck wird sichtbar quittiert (Puls am Spieler), auch wenn der Kick erst beim Ankommen am Ball kommt
        const immer = !!(this.P.kickimmer && this.P.einknopf && auto && game.match);
        if (immer) game.events.push({ type: 'kickvor', player: this.id, human: game.human === this.id });
        // n11 Ein-Knopf-Kick (Standard seit Peter 13.11., ?einknopf=0 = aus): der Schuss-Knopf ist der Kick – Schuss oder Pass nach
        // Lage; nur mit autotech (sonst zeigt das HUD ohnehin zwei Knöpfe)
        const k2 = this.P.einknopf && auto && kind === 'shot' ? einKnopfArt(game, this, stick()) : kind;
        this._eilDruck = immer; // n15: Luftball aus dem Kick-Druck – früher Kontakt bevorzugt
        if (k2 === 'shot' && this.tryAir(game, game.t)) { this._eilDruck = false; this.airPress = true; this.pending = null; if (immer) this.air.immer = true; continue; }
        if (auto && k2 === 'pass' && this.tryAir(game, game.t, 'pass', stick())) { this._eilDruck = false; this.airPress = true; this.pending = null; if (immer) this.air.immer = true; continue; }
        this._eilDruck = false;
        if (this.tackleOk(game)) { this.startTackle(game, k2, stick()); this.pending = null; continue; } // Grätsche
        // n11 (autotech): ein Tipp, alles automatisch – kein Warten auf einen Doppeltipp, der Kick ist sofort frei
        this.pending = { kind: k2, mode: auto ? 'auto' : 'std', power: null, stick: stick(), dir: aimDir(), cx: 0, cy: 0, age: 0, t: game.t, locked: !auto, tap: true, btn: kind, immer };
      } else if (e.type === 'start') { // zweiter Druck: Zweitfunktion
        if (mine && !auto) this.pending.mode = 'var';
      } else if (e.type === 'tap' || e.type === 'release') {
        if (this.airPress) { this.airPress = false; continue; }
        if (mine) this.pending.locked = false;
      } else if (e.type === 'cancel') {
        if (mine && this.pending.locked) this.pending = null;
        if (kind === 'shot') this.airPress = false;
      }
    }
    if (this.pending && this.pending.tap) { const s = stick(); if (s) { this.pending.stick = s; this.pending.dir = aimDir(); } }
    // Nacht 2e: Empfänger-Hysterese – der beim Tipp gewählte (und angezeigte) Empfänger bleibt bis zum Kontakt, solange der
    // Stick nicht deutlich (> 25°) anders zeigt
    const pd = this.pending;
    if (this.P.passfix && pd && pd.tap && pd.kind === 'pass' && game.match) {
      const s = pd.stick || [Math.cos(this.face), Math.sin(this.face)];
      if (!pd.lock || s[0] * pd.lock.s[0] + s[1] * pd.lock.s[1] < Math.cos(25 * DEG)) { const lp = planPass(game, this, { mode: pd.mode, power: null, stick: pd.stick }); pd.lock = { s: [s[0], s[1]], to: lp.to, bank: lp.bank || 0 }; }
    }
    this.armed = this.pending && this.pending.tap && this.pending.locked ? this.pending.kind : null;
  }

  // ---------------- Grätsche (Nacht 2c) ----------------
  // Darf der Spieler jetzt grätschen? Nicht am Ball, Ball flach und ≤ tackleReach, ein Gegner näher am Ball bzw. ≤ 1,2 m
  // dran (freier Ball: hinlaufen wie bisher), nicht als Tormann mit Händen, nicht schon am Boden/in der Luft.
  tackleOk(game) {
    const P = this.P, b = game.ball;
    if (!P.graetsche || !game.match || b.held >= 0 || this.air || this.fall || this.slide || this.hand.mode !== 'none') return false;
    if (b.p.y > 0.6 || game.rules.handsOk(this)) return false;
    const [fx, fz] = this.footPoint();
    if (Math.hypot(b.p.x - fx, b.p.z - fz) < P.reach + 0.1) return false;     // am Ball: normaler Pass/Schuss
    // Nacht 2e: eigener Ball (zuletzt selbst berührt, z. B. beim Führen etwas vorgelegt) → Pass/Schuss, keine Grätsche
    if (P.passfix && game.lastTouch === this.id && game.t - this.lastTouchT < 1.5) return false;
    const d = Math.hypot(b.p.x - this.x, b.p.z - this.z);
    if (d > P.tackleReach) return false;
    if (P.graetschKlug && game.human === this.id) return this.klugOk(game, d); // Peter 16.11.: gesteuerter Spieler nur noch, wenn sinnvoll
    for (const o of game.players) {
      if (o.team === this.team) continue;
      const od = Math.hypot(b.p.x - o.x, b.p.z - o.z);
      if (od < d || od < 1.2) return true;
    }
    return false;
  }
  // n15 E1: freier flacher Ball ≤ tackleReach, der Spieler läuft schon ≥ 0,3 s hin und kommt kaum näher (< 1,5 m/s) → Spitzel-Grätsche
  // Peter 16.11. („keine ständigen Auto-Grätschen“, ?graetschklug=0 = vorher): der gesteuerte Spieler grätscht nur, wenn ein Gegner den Ball
  // führt (zuletzt berührt ≤ 1 s, Ball ≤ 1 m vor seinem Fuß), der Ball ≤ klugReach m entfernt ist und er nicht von hinten kommt (> 120° hinter
  // der Blickrichtung des Führenden). Freier Ball → hinlaufen und kicken (keine Spitzel-Grätsche).
  klugOk(game, d) {
    const P = this.P, b = game.ball, o = game.lastTouch >= 0 ? game.players[game.lastTouch] : null;
    if (d > P.klugReach || !o || o.team === this.team || game.t - o.lastTouchT > 1.0) return false;
    const [ofx, ofz] = o.footPoint();
    if (Math.hypot(b.p.x - ofx, b.p.z - ofz) > 1.0) return false;
    const dx = this.x - o.x, dz = this.z - o.z, l = Math.hypot(dx, dz) || 1;
    return (dx * Math.cos(o.face) + dz * Math.sin(o.face)) / l >= -0.5;
  }
  spitzelOk(game) {
    const P = this.P, b = game.ball, pd = this.pending;
    if (P.graetschKlug && game.human === this.id) return false;
    if (!P.graetsche || !game.match || !pd || pd.age < 0.3 || b.held >= 0 || this.air || this.fall || this.slide || this.hand.mode !== 'none' || b.p.y > 0.5) return false;
    if (game.rules.handsOk(this)) return false;
    const dx = b.p.x - this.x, dz = b.p.z - this.z, d = Math.hypot(dx, dz);
    const [fx, fz] = this.footPoint();
    // (wartet der Druck schon ≥ 0,8 s, auch aus etwas weiterer Entfernung: lieber eine Grätsche zum Ball als nichts)
    const spaet = pd.age >= 0.8;
    if (d > P.tackleReach + (spaet ? 1 : 0) || d < (spaet ? 0.8 : 1.0) || Math.hypot(b.p.x - fx, b.p.z - fz) < P.reach + P.immerLunge) return false;
    const closing = -((b.v.x - this.vx) * dx + (b.v.z - this.vz) * dz) / d;
    return spaet || closing < 1.5;
  }
  // Grätsche starten: Richtung auf den Ball in ~0,15 s, Tempo mindestens slideSpeed. kind = Knopf ('pass'|'shot').
  startTackle(game, kind = 'shot', stick = null) {
    const P = this.P, b = game.ball;
    let dx = b.p.x + b.v.x * 0.15 - this.x, dz = b.p.z + b.v.z * 0.15 - this.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const v0 = Math.max(P.slideSpeed, this.vx * dx + this.vz * dz);
    this.slide = { t: 0, dx, dz, v0, kind, stick, phase: 'slide', done: false };
    this.face = Math.atan2(dz, dx); this.hx = dx; this.hz = dz;
    this.pending = null; this.charging = false; this.armed = null;
    this.tech = 'graetsche'; this.techT = 0;
    game.events.push({ type: 'tackle', phase: 'start', player: this.id, x: this.x, z: this.z });
  }
  stepSlide(dt, game) {
    const P = this.P, sl = this.slide, b = game.ball;
    sl.t += dt;
    this.plant = 0;
    if (sl.phase === 'slide') {
      const v = sl.v0 * Math.max(0.2, 1 - 0.75 * sl.t / P.slideT);
      this.vx = sl.dx * v; this.vz = sl.dz * v;
      if (!sl.done) this.tackleContact(game);
      if (sl.t >= P.slideT) { sl.phase = 'ground'; sl.t = 0; }
    } else {
      const f = Math.exp(-dt * 10); this.vx *= f; this.vz *= f;
      if (sl.t >= P.slideGroundT * (this.pending && this.pending.immer ? 0.5 : 1)) { this.slide = null; this.techT = 99; } // (n15: mit Kick-Druck schneller auf)
    }
    this.x += this.vx * dt; this.z += this.vz * dt;
    const lx = game.cage.hx - P.bodyR, lz = game.cage.hz - P.bodyR;
    this.x = clamp(this.x, -lx, lx); this.z = clamp(this.z, -lz, lz);
    clampCorner(game.cage, this, P.bodyR); // n7 E5
    this.speed = Math.hypot(this.vx, this.vz);
    this.gait += this.speed * dt / 1.1;
    // flach am Boden: nur tiefe Bälle prallen am Körper ab (wie nach dem Seitfallzieher)
    if (this.slide && sl.phase === 'ground' && b.held < 0 && b.p.y < 0.4) this.bodyCollision(game);
  }
  // Wer zuerst? Ball im Bereich der gestreckten Beine (Körper → 0,95 m voraus, 0,35 m breit) oder ein Gegner (0,45 m)
  tackleContact(game) {
    const P = this.P, sl = this.slide, b = game.ball;
    const seg = (px, pz) => { const rx = px - this.x, rz = pz - this.z, t = clamp(rx * sl.dx + rz * sl.dz, 0, 0.95); return { t, d: Math.hypot(rx - sl.dx * t, rz - sl.dz * t) }; };
    const bs = b.held < 0 && b.p.y < 0.45 && !(game.match && game.abstoss && game.rules.abstossSperre(this)) ? seg(b.p.x, b.p.z) : null; // (n16 C)
    let opp = null;
    for (const o of game.players) {
      if (o.team === this.team || o.slide || (o.skill2 && o.skill2.ok && !o.skill2.frei)) continue; // (n15 E4: ausgewichen; n16: freier Trick schützt nicht)
      const s = seg(o.x, o.z);
      if (s.d < 0.45 && (!opp || s.t < opp.s.t)) opp = { o, s };
    }
    const ballHit = bs && bs.d < 0.35 * (this.wt ? this.wt.reich : 1);
    // (n14 schirm: der Körper des abschirmenden Führenden ist eher zuerst dran – Ball zählt nur bis tackleBall − 0,2·(schirm − 1) m hinter ihm)
    const tB = P.abschirmen ? Math.max(0.1, P.tackleBall - 0.2 * Math.max(0, P.schirm - 1)) : P.tackleBall;
    if (ballHit && (!opp || bs.t <= opp.s.t + tB)) {
      // Ball erwischt: Pass-Knopf → Pass zum Mitspieler im Stick-Kegel; Schuss-Knopf → in Tornähe aufs Tor, sonst klären
      sl.done = true;
      this.face = Math.atan2(sl.dz, sl.dx);
      const rel = Math.hypot(b.v.x - this.vx, b.v.z - this.vz);
      const gx = goalX(game, this), Dg = Math.hypot(gx - b.p.x, b.p.z);
      let mate = null;
      if (sl.kind === 'pass') this.applyPlan(planPass(game, this, { mode: 'std', power: null, stick: sl.stick || [sl.dx, sl.dz] }), game, Math.min(rel, P.ctrlRel));
      else if (Dg < P.tackleShotD && !(game.match && game.rules.schussSperre(this))) this.applyPlan(planShot(game, this, { mode: 'std', power: null, stick: sl.stick }), game, Math.min(rel, P.ctrlRel));
      // Peter 13.11. („Der Grätschenschuss muss aufhören“, tackleShotD 0): Schuss-Knopf (auch Ein-Knopf) → Pass zum freien Mitspieler
      // (mit Stick ±90° um die Stick-Richtung, ohne Stick jeder; direkter Weg frei) wie mit dem Pass-Knopf, sonst klären wie bisher
      else if (P.tackleShotD <= 0 && (mate = passCandidates(game, this, sl.stick || [sl.dx, sl.dz], [b.p.x, b.p.z], sl.stick ? 90 : 180).find((c) => !c.bank && !c.virtual && c.lane >= 0.6)))
        this.applyPlan(planPass(game, this, { mode: 'std', power: null, to: mate.id, stick: sl.stick || [sl.dx, sl.dz] }), game, Math.min(rel, P.ctrlRel));
      // Peter 09.12. (vorwaerts, K2): Kick-Knopf in der gegnerischen Hälfte – nicht klären (ginge oft zurück), Flanke/Bande nach vorne
      else if (vorStufe(game, this) === 2) this.applyPlan(planPass(game, this, { mode: 'std', power: null, stick: sl.stick || [sl.dx, sl.dz] }), game, Math.min(rel, P.ctrlRel));
      else this.kick({ kind: 'clear', api: true, target: [gx * 0.45, b.p.z * 0.4 + (Math.abs(b.p.z) < 1 ? 3 * Math.sign(sl.dz || game.seite) : 0)], technique: 'vollspann', speed: 16, elev: 18, noise: 1.2, dir: [sl.dx, sl.dz], age: 0 }, game, 0);
      this.tech = 'graetsche'; this.techT = 0;
      game.events.push({ type: 'tackle', phase: 'hit', result: 'ball', kind: sl.kind, player: this.id, human: game.human === this.id, x: b.p.x, y: b.p.y, z: b.p.z });
    } else if (opp) {
      // Gegner zuerst getroffen (kein Foul, Kinderspiel): Ball springt frei, der Gegner stolpert kurz
      sl.done = true;
      const o = opp.o;
      // n14 (Peter 13.11.: „Ballmagnet zum ballabschirmen verstärken“): trifft die Grätsche zuerst den Körper eines Führenden, der den Ball
      // eng am Fuß abschirmt, behält er ihn mit der Chance schirmKoerper·(schirm − 1) (höchstens 0,9) – er wankt nur kurz. Gemessen war fast
      // jeder Ballverlust beim Führen gegen Bots eine Grätsche, die Hälfte davon traf zuerst den Körper (Ball sprang frei). Grätschen,
      // die den Ball zuerst treffen, erobern weiter.
      const [ofx, ofz] = o.footPoint();
      const schirmt = P.abschirmen && P.schirm > 1 && game.lastTouch === o.id && game.t - o.lastTouchT <= P.schirmT * 1.5 && b.held < 0 && b.p.y < 0.5 &&
        Math.hypot(b.p.x - ofx, b.p.z - ofz) <= P.schirmNah && o.hand.mode === 'none' && !o.air && !o.fall;
      if (schirmt && game.rng.next() < Math.min(0.9, P.schirmKoerper * (P.schirm - 1) * (o.wt ? o.wt.schirm : 1))) {
        o.stumbleT = 0.15; o.tech = 'stolpern'; o.techT = 0;
        game.events.push({ type: 'tackle', phase: 'hit', result: 'schirm', player: this.id, human: game.human === this.id, victim: o.id, x: o.x, z: o.z });
        return;
      }
      o.stumbleT = 0.6; o.pending = null; o.charging = false; o.air = null;
      o.tech = 'stolpern'; o.techT = 0;
      if (b.held < 0 && Math.hypot(b.p.x - o.x, b.p.z - o.z) < 1.3 && b.p.y < 0.8) {
        const r = game.rng, a = Math.atan2(sl.dz, sl.dx) + r.range(-0.9, 0.9), sp = r.range(2.5, 5);
        b.v.set(Math.cos(a) * sp, r.range(0.5, 2), Math.sin(a) * sp); b.w.set(0, 0, 0); b.contact = false;
        game.lastTouch = -1; game.lastTouchT = game.t; game.passPlan = null;
        if (game.match) game.rules.lastTouchTeam = -1;
      }
      game.events.push({ type: 'tackle', phase: 'hit', result: 'player', player: this.id, human: game.human === this.id, victim: o.id, x: o.x, z: o.z });
    }
  }

  // Pass oder Schuss ausführen
  // Gibt false zurück, wenn der Kick (noch) nicht gespielt wird – n11: kein freier Pass, der Spieler behält den Ball, der Tipp bleibt
  // vorgemerkt (geht, sobald ein Weg frei ist)
  kick(pd, game, rel) {
    // n15 E1: der Druck liegt schon eine Weile zurück (Spieler ist erst hingelaufen) → Schuss oder Pass nach der Lage beim Kontakt
    if (pd.immer && pd.btn === 'shot' && pd.age > 0.3 && this.P.einknopf) pd.kind = einKnopfArt(game, this, pd.stick);
    // n15 E2: aus der eigenen Hälfte kein Torschuss (Mensch und Bots) – Befreiung ins mittlere Drittel bzw. in eine gegnerische Ecke
    if (this.P.eigenhaelfte && ((pd.kind === 'shot' && !this.P.treffpunkt) || (pd.api && pd.befreien)) && eigeneHaelfte(game, this)) return this.befreien(game, pd, rel);
    // Peter 11.12.: Schusssperre nach dem gegnerischen Abstoß → Pass zum anspielbaren Mitspieler, sonst Ball behalten (einmal Hinweis)
    if (pd.kind === 'shot' && game.match && game.rules.schussSperre(this)) {
      const b = game.ball, st = pd.stick || null;
      const c = !pd.keinSchuss && passCandidates(game, this, st || [Math.cos(this.face), Math.sin(this.face)], [b.p.x, b.p.z], 180).find((m) => !m.virtual && m.lane >= 0.4);
      if (!pd.sperreGemeldet) { pd.sperreGemeldet = true; game.events.push({ type: 'schusssperre', player: this.id, human: game.human === this.id }); }
      if (c) return this.kick({ ...pd, kind: 'pass', keinSchuss: true, to: pd.api ? c.id ?? pd.to : pd.to }, game, rel);
      pd.age = 99; return false;
    }
    // n13 Schusskegel (spektakel.js): außerhalb ±schusskegel kein Vollspann/Innen-/Außenrist – Lupfer-Pass, Jonglier-Fallrückzieher,
    // Megaferse oder blitzschnelle Drehung zum Tor
    if (pd.kind === 'shot' && (pd.mode === 'auto' || (pd.api && this.P.autotech)) && game.ball.p.y < 0.6) {
      const w = schussWahl(game, this);
      if (w && w.art === 'fallrueck') return jongliere(game, this);
      if (w && w.art === 'megaferse') {
        const plan = this.applyPlan(planMegaferse(game, this), game, rel);
        game.ueberrascht = { team: this.team, bis: game.t + 0.6, dt: this.P.jonglUeberrascht }; // Fersenschuss rückwärts: Tormann überrascht
        if (this.P.megafersecut) game.events.push({ type: 'comic', text: 'MEGAFERSE!', art: 'megaferse', player: this.id, human: game.human === this.id }); // n15 E3: Standard ohne Einblendung
        return plan;
      }
      if (w && w.art === 'lupfer') {
        w.plan.tech = 'lupfer';
        const plan = this.applyPlan(w.plan, game, rel);
        lupferGespielt(game, this, w.plan);
        return plan;
      }
      if (w && w.art === 'drehen') { // Drehung zum Tor (Pirouette), danach der normale Schuss im Kegel
        const gx = game.vor(this.team) * game.cage.hx;
        this.face = Math.atan2(-game.ball.p.z, gx - game.ball.p.x);
        game.events.push({ type: 'drehschuss', player: this.id, ang: w.ang });
      }
    }
    // n11 (autotech): Schuss-Technik automatisch (Vollspann, Innen-/Außenrist mit Effet, Hacke) nach Erfolgschance + Spektakel
    // W2112 (Peter 21.12.): Rabona-Torschuss bzw. -Flanke statt des normalen Kicks (rabona.js) – true = er holt dazu aus
    const rabonaSchuss = (opts) => {
      if (!this.P.rabona || !(pd.mode === 'auto' || (pd.api && this.P.autotech))) return false;
      const foot = rabonaSchussBein(game, this);
      if (!foot || !rabonaWurf(game, this, 'schuss')) return false;
      const b = game.ball, gx = game.vor(this.team) * game.cage.hx;
      return rabonaStart(game, this, 'schuss', foot, gx - b.p.x, -b.p.z, (p) => p.applyPlan(planShot(game, p, { mode: 'var', ...opts, tech: 'rabona', foot }), game, 0));
    };
    const rabonaFlanke = (plan, neu) => {
      if (!this.P.rabona) return false;
      const foot = rabonaFlankeBein(game, this, plan);
      if (!foot || !rabonaWurf(game, this, 'flanke')) return false;
      // (beim Kontakt neu gerechnet – der Empfänger ist weitergelaufen –, derselbe Empfänger; ist die Bahn inzwischen zu, gilt der alte Plan)
      return rabonaStart(game, this, 'flanke', foot, plan.dir[0], plan.dir[1], (p) => {
        const n = neu(plan.to >= 0 ? plan.to : undefined), gut = n && n.hoch && !n.unsicher && !n.vorSperre;
        p.applyPlan(alsRabonaFlanke(game, p, gut ? n : plan, foot), game, 0);
      });
    };
    const shotOpts = (stick) => {
      if (pd.mode !== 'auto' && !(pd.api && this.P.autotech)) return { mode: pd.mode };
      const a = autoShot(game, this, stick);
      return { mode: a.mode, tech: a.tech === 'ferse' ? 'ferse' : undefined };
    };
    if (pd.api && (pd.lead || pd.auto)) {
      if (pd.kind === 'shot' && rabonaSchuss({ power: pd.power, noiseMul: pd.noise, skill: pd.skill })) return true;
      const plan = pd.kind === 'shot' ? planShot(game, this, { ...shotOpts(null), power: pd.power, noiseMul: pd.noise, skill: pd.skill })
        : planPass(game, this, { mode: pd.mode, to: pd.to, noiseMul: pd.noise, power: null });
      if (plan.vorSperre) { pd.age = 99; return false; } // Peter 09.12. (vorwaerts): Treffpunkt inzwischen hinter der Mittellinie → Ball behalten
      if (plan.hoch && plan.slack < pd.minSlack) { pd.age = 99; return false; } // n11: Weg inzwischen zu → Ball behalten
      if (pd.kind === 'pass' && rabonaFlanke(plan, () => planPass(game, this, { mode: pd.mode, to: pd.to, noiseMul: pd.noise, power: null }))) return true;
      return this.applyPlan(plan, game, rel);
    }
    if (!pd.api && !this.P.treffpunkt) {
      if (pd.kind === 'shot' && rabonaSchuss({ power: pd.power, stick: pd.stick })) return true;
      let plan = pd.kind === 'pass' ? planPass(game, this, pd.easyTo >= 0 ? { to: pd.easyTo } : { mode: pd.mode, power: pd.power, stick: pd.stick, prefer: pd.lock || null })
        : planShot(game, this, { ...shotOpts(pd.stick), power: pd.power, stick: pd.stick });
      // Peter 09.12. (vorwaerts, K2): Kick-Knopf in der gegnerischen Hälfte und kein sicherer Pass nach vorne (planPass: unsicher bzw. schon
      // der Ersatz) → Ersatzfolge ohne Warten: Schuss, wenn das Tor im Schussfächer liegt; sonst Bande in den eigenen Lauf bzw. Flanke vors
      // Tor, wenn sicher; sonst Schuss (Megaferse bzw. Drehung zum Tor wie beim Schuss-Tipp, schussWahl). Nie ein Ball nach hinten.
      // (Nacharbeit vorZone: ein sicherer Plan der Mittelfeld-Folge – plan.vorMf – wird gespielt, auch wenn das Tor im Schussfächer liegt)
      if (pd.kind === 'pass' && !pd.easy && !plan.vorMf && (plan.vorErsatz || plan.unsicher) && vorStufe(game, this) === 2) {
        // Peter 11.12. abends: neben dem Tor (Eckzone) trotzdem die Flanke vor das Tor – auch mit dem Tor im Schussfächer und ohne volle
        // Zeitreserve (der Schuss aus dem spitzen Winkel traf im Selbstspiel 0 von 18); keine Flanke möglich → Schuss wie bisher
        const ef = eckFlanke(game, this);
        const fach = !ef && torImFaecher(game, this);
        if (!fach && (!plan.vorErsatz || (ef && plan.unsicher))) plan = planPass(game, this, { mode: pd.mode, power: pd.power, stick: pd.stick, nurErsatz: true, eckFlanke: ef });
        if (fach || plan.unsicher) return this.kick({ ...pd, kind: 'shot', immer: false }, game, rel);
      }
      if (plan.vorSperre && pd.easy) { pd.age = 99; return false; } // (vorwaerts: der feste Easy-Empfänger fiel wegen der Regel weg → Ball behalten)
      if (plan.unsicher) {
        // n15 E1: Kick-Druck und kein freier Pass → nach immerSperre s trotzdem ein Kick (Schuss in der gegnerischen Hälfte, sonst Befreiung)
        if (pd.immer && pd.age >= this.P.immerSperre) {
          const vorn = (goalX(game, this) > 0) === (game.ball.p.x > 0);
          if (!vorn) return this.befreien(game, pd, rel);
          plan = planShot(game, this, { ...shotOpts(pd.stick), power: null, stick: pd.stick });
        } else {
          if (!pd.sperre) { pd.sperre = true; game.events.push({ type: 'passsperre', player: this.id, human: game.human === this.id, x: this.x, z: this.z }); }
          return false;
        }
      }
      if (pd.kind === 'pass' && !pd.easy && plan.kind === 'pass' && rabonaFlanke(plan, (to) => planPass(game, this, to != null ? { to } : { mode: pd.mode, power: pd.power, stick: pd.stick }))) return true;
      // n15 E6: Einfach-Pass – der Empfänger nimmt direkt ab (Luft-Technik, sonst Schuss beim Ankommen)
      if (pd.easy && plan.kind === 'pass' && plan.to >= 0 && !plan.unsicher) {
        const r = game.players[plan.to];
        if (r) { r.direktAuf = { from: this.id, until: game.t + (plan.T || 1.2) + 0.6 }; r.easyAb = game.t + (plan.T || 1.2) + 1.0; }
      }
      // n15 E1: Kontakt über Fußhöhe (Spitzel/Knie) – als Volley gezeigt
      if (pd.immer && game.ball.p.y > this.P.reachH + 0.05 && !AIR_TECH[plan.tech]) plan.tech = game.ball.p.y > 1.4 ? (plan.kind === 'pass' ? 'kopfpass' : 'kopf') : plan.kind === 'pass' ? 'volleypass' : 'volley';
      return this.applyPlan(plan, game, rel);
    }
    const P = this.P, ball = game.ball, rng = game.rng;
    let [dx, dz] = pd.dir;
    let speed, elev, spinSide = 0, spinBack = 0, noiseDeg;
    const sprintPen = this.sprinting ? 1.5 : 0;
    if (pd.api) {
      // Ziel → Richtung ab der Ballposition beim Kontakt
      const tx = pd.target[0] - ball.p.x, tz = pd.target[1] - ball.p.z;
      const D = Math.hypot(tx, tz) || 1;
      dx = tx / D; dz = tz / D;
      if (pd.kind === 'pass') {
        speed = pd.speed ?? passSpeedFor(P, D, 3.5 * passScharf(P)); // n10: schärfer mit ?pass=
        elev = (pd.elev ?? 1.5) * DEG;
        noiseDeg = (1.0 + sprintPen) * pd.noise;
      } else if (pd.kind === 'clear') {
        speed = pd.speed ?? 20;
        elev = (pd.elev ?? 24) * DEG;
        noiseDeg = (3 + sprintPen) * pd.noise;
      } else { // Schuss
        speed = pd.speed ?? 26;
        const h = pd.target[2] ?? 0.5;
        // Abflugwinkel für die Zielhöhe (Fallkurve grob ausgeglichen)
        elev = pd.elev != null ? pd.elev * DEG : Math.atan2(h - ball.p.y + 0.5 * P.g * (D / speed) ** 2, D);
        if (pd.technique === 'innen') spinSide = pd.spinY || 0;
        if (pd.technique === 'heber') { spinBack = 5 * 2 * Math.PI; }
        noiseDeg = (0.8 + 1.2 * (speed / P.shotMax) ** 2 + sprintPen) * pd.noise;
      }
      spinSide = pd.spinY ? pd.spinY : spinSide;
      spinBack = pd.spinBack ? pd.spinBack : spinBack;
      // Ziel hinter dem Spieler (> 100° zur Blickrichtung): nur Hacke/Sohle möglich → kurz und flach
      const back = Math.cos(this.face) * dx + Math.sin(this.face) * dz < Math.cos(100 * DEG);
      if (back) { speed = Math.min(speed, 6.5); elev = 2 * DEG; spinSide = 0; spinBack = 0; noiseDeg = Math.max(noiseDeg, 6); }
    } else if (pd.kind === 'pass') {
      speed = P.passSpeed * (1 + 0.03 * rng.gauss());
      elev = 1.5 * DEG;
      noiseDeg = 1.2 + sprintPen;
    } else {
      const f = pd.power;
      let cx = pd.cx, cy = pd.cy;
      const cl = Math.hypot(cx, cy);
      if (cl > 1) { cx /= cl; cy /= cl; }
      speed = (P.shotMin + (P.shotMax - P.shotMin) * f) * (1 - 0.18 * (cx * cx + cy * cy)) * P.wucht; // Nacht 2d: Wucht auch hier
      elev = (5 + 18 * Math.max(0, -cy) - 3 * Math.max(0, cy) - (f < 0.3 ? 2 : 0) + rng.gauss()) * DEG;
      // Innenseite (Treffpunkt seitlich): Drall um die Hochachse, bis spinMax U/s
      spinSide = cx * P.spinMax * 2 * Math.PI * Math.min(1, speed / 25);
      // unter der Mitte: Rückdrall (Heber), über der Mitte: Vorwärtsdrall
      spinBack = -cy * P.backspinMax * 2 * Math.PI * Math.min(1, speed / 20);
      noiseDeg = 0.8 + 2.5 * f * f + sprintPen;
    }
    if (rel > P.ctrlRel) noiseDeg += (rel - P.ctrlRel) * 0.8;
    // W2012: Gold-Boost für Schüsse und Befreiungen/Abschläge (Pässe unverändert)
    if (game.sonder && pd.kind !== 'pass') { speed *= game.sonder.gbFaktor(this.team, 'schuss'); noiseDeg *= game.sonder.gbFaktor(this.team, 'ziel'); }
    if (this.wt && game.human === this.id) { if (pd.kind === 'pass') noiseDeg *= this.wt.pass; else { speed *= this.wt.wucht; noiseDeg *= this.wt.ziel; } }
    const e = noiseDeg * DEG * rng.gauss();
    const c = Math.cos(e), s = Math.sin(e);
    [dx, dz] = [dx * c - dz * s, dx * s + dz * c];
    const ce = Math.cos(elev), se = Math.sin(elev);
    ball.v.set(dx * speed * ce, speed * se, dz * speed * ce);
    const bxA = -dz, bzA = dx; // d × ŷ = (d.y·0 − d.z·1, d.z·0 − d.x·0, d.x·1 − d.y·0) = (−dz, 0, dx)
    // Vollspann (Treffpunkt Mitte): kaum Drall (± 0,06 U/s) → Flatterball
    // (W2: Zufallsdrall in Weltachsen x/z dreht mit der Seite – zweite Halbzeit = erste, um 180° gedreht)
    ball.w.set(bxA * spinBack + game.seite * 0.4 * rng.gauss(), spinSide + 0.4 * rng.gauss(), bzA * spinBack + game.seite * 0.4 * rng.gauss());
    if (pd.kind === 'pass' && !pd.spinY) { // Pass: leichter Vorwärtsdrall (rutscht kurz, rollt dann)
      ball.w.set(dz * speed / ball.r * 0.3, 0, -dx * speed / ball.r * 0.3);
    }
    if (ball.p.y < ball.r + 0.02) ball.p.y = ball.r + 0.002;
    ball.contact = elev < 2.5 * DEG && ball.p.y < ball.r + 0.01;
    ball.reseedKnuckle(rng);
    this.touchCd = 0.35;
    this.bodyOffT = 0.3; // der eigene Körper blockt den eigenen Schuss nicht
    this.lastTouchT = game.t;
    this.kickT = 0; this.touchT = 0; this.selfKick = pd.to === this.id;
    this.kickFoot = -this.kickFoot;
    let techL = pd.kind === 'pass' ? (Math.cos(this.face) * dx + Math.sin(this.face) * dz < Math.cos(100 * DEG) ? 'ferse' : 'innen') : pd.kind === 'clear' ? 'vollspann' : (Math.abs(spinSide) > 3 ? 'innenrist' : spinBack > 10 ? 'chip' : 'vollspann');
    if (P.ristfix) { // Peter 31.12.2026 (Rist vertauscht): Fuß nach Balllage, Technik nach der Seite des Balls bzw. dem Drall
      const c = Math.cos(this.face), sn = Math.sin(this.face), rechts = -dx * sn + dz * c, bs = -(ball.p.x - this.x) * sn + (ball.p.z - this.z) * c;
      const f = passFuss(rechts, bs, this.strong || 1);
      if (techL === 'innen') { if (Math.abs(rechts) > 0.42 && rechts * f > 0) techL = 'aussen'; }
      else if (techL === 'innenrist' && Math.sign(spinSide) !== f) techL = 'aussenrist';
      this.kickFoot = techL === 'ferse' ? -(this.strong || 1) : f;
    }
    this.tech = techL; this.techT = 0;
    this.lastKick = { kind: pd.kind, tech: techL, speed, spinRps: Math.hypot(ball.w.x, ball.w.y, ball.w.z) / (2 * Math.PI), sideRps: spinSide / (2 * Math.PI), elevDeg: elev / DEG, power: pd.power ?? 0, cx: pd.cx ?? 0, cy: pd.cy ?? 0, t: game.t };
    // Empfänger merken (Spielerwechsel zum Empfänger, Bots laufen dem Ball entgegen)
    let to = pd.to ?? -1;
    if (to < 0 && pd.kind === 'pass' && game.match) {
      let best = 0.9;
      for (const m of game.players) {
        if (m.team !== this.team || m.id === this.id) continue;
        const mx = m.x - ball.p.x, mz = m.z - ball.p.z, ml = Math.hypot(mx, mz) || 1;
        const c = (mx * dx + mz * dz) / ml;
        if (c > best) { best = c; to = m.id; }
      }
    }
    if (game.match) { game.rules.touch(this); game.rules.tormannAbspiel(this); game.passTo = pd.kind === 'pass' ? to : -1; if (pd.to !== this.id) game.rules.markKick(this, dx, dz, to); }
    game.passPlan = null;
    game.events.push({ type: 'kick', kind: pd.kind, tech: techL, player: this.id, human: game.human === this.id, speed, x: ball.p.x, y: ball.p.y, z: ball.p.z, dx, dz, to });
  }

  // n15: hoher Befreiungsschlag ins mittlere Drittel (|x| ≤ ein Sechstel der Feldlänge, eher zur Angriffsseite), Landepunkt möglichst frei von
  // Gegnern und nah bei Mitspielern; Abflug 55° (Scheitel bei 8–10 m Weite ≈ 3 m), der Körper dreht sich dafür kurz zum Ziel
  befreien(game, pd, rel) {
    const P = this.P, b = game.ball, s = goalX(game, this) > 0 ? 1 : -1, third = P.fieldL / 6;
    let best = null;
    const cand = [];
    // (W2: Kandidaten quer zum Feld in gedrehter Reihenfolge · seite – jeder Kandidat bekommt nach dem Seitenwechsel dieselbe Zufallszahl)
    for (const fx of [-0.6, -0.2, 0.2, 0.6, 0.9]) for (const fz of [-0.6, -0.3, 0, 0.3, 0.6]) cand.push({ x: s * fx * third, z: game.seite * fz * (game.cage.hz - 1), ecke: false, fx });
    // (oder in eine gegnerische Ecke – dort lauern die Abpraller; flacher und härter)
    for (const sz of [-1, 1]) cand.push({ x: s * (game.cage.hx - 1.8), z: game.seite * sz * (game.cage.hz - 1.6), ecke: true, fx: 1 });
    for (const c of cand) {
      const D = Math.hypot(c.x - b.p.x, c.z - b.p.z);
      if (D < 4) continue;
      let dO = 9, dM = 9;
      for (const o of game.players) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (o.team === this.team) { if (o.id !== this.id) dM = Math.min(dM, d); } else dO = Math.min(dO, d); }
      const w = Math.min(dO, 5) - 0.3 * Math.min(dM, 5) + 0.3 * c.fx + (c.ecke ? 0.4 - 0.08 * Math.max(0, D - 16) : 0) + 0.3 * game.rng.next();
      if (!best || w > best.w) best = { w, x: c.x, z: c.z, D, ecke: c.ecke };
    }
    if (!best) best = { x: s * third * 0.5, z: -b.p.z * 0.3, D: Math.hypot(s * third * 0.5 - b.p.x, b.p.z) };
    const el = best.ecke ? 32 : 55, sp = clamp(Math.sqrt(best.D * P.g / Math.sin(2 * el * DEG)) * (best.ecke ? 1.2 : 1.12), 8, best.ecke ? 26 : 20);
    this.face = Math.atan2(best.z - b.p.z, best.x - b.p.x);
    this.kick({ kind: 'clear', api: true, target: [best.x, best.z], technique: 'vollspann', speed: sp, elev: el, noise: 1, dir: [Math.cos(this.face), Math.sin(this.face)], age: 0 }, game, rel);
    this.tech = 'vollspann'; this.techT = 0;
    game.events.push({ type: 'befreiung', player: this.id, human: game.human === this.id, x: best.x, z: best.z, ecke: !!best.ecke });
    return true;
  }

  // Geplanten Pass/Schuss/Luftball ausführen: Streuung (Richtung, Höhe, Tempo) aus dem Seed, Anfangsbedingungen per
  // setKick – danach fliegt der Ball mit der normalen Physik.
  applyPlan(plan, game, rel) {
    const P = this.P, ball = game.ball, rng = game.rng;
    let [dx, dz] = plan.dir;
    let noise = plan.noiseDeg;
    if (rel > P.ctrlRel && !plan.sonntag) noise += (rel - P.ctrlRel) * 0.8;
    const e = noise * DEG * rng.gauss();
    const c = Math.cos(e), s = Math.sin(e);
    [dx, dz] = [dx * c - dz * s, dx * s + dz * c];
    const flat = plan.kind === 'pass' && !plan.chip;
    const el = plan.elRad + (flat ? 0 : (plan.chip ? 0.25 : 0.5) * noise * DEG * rng.gauss());
    const speed = plan.speed * (1 + (plan.kind === 'pass' ? 0.03 : 0.02) * rng.gauss());
    const back = plan.kind === 'pass' && !plan.chip ? -0.3 * speed / ball.r : plan.back || 0;
    setKick(ball, dx, dz, speed, el, back, plan.side || 0);
    if (plan.tech === 'vollspann' || plan.tech === 'volley' || plan.tech === 'dropkick') { // kaum Drall → Flatterball
      ball.w.x += game.seite * 0.4 * rng.gauss(); ball.w.y += 0.4 * rng.gauss(); ball.w.z += game.seite * 0.4 * rng.gauss(); // (W2: · seite wie in kick)
    }
    ball.reseedKnuckle(rng);
    if (plan.sonntag) game.sonder.sonntagWeg(this, plan.aim[2]); // Peter 26.12.: „zufällig“ unhaltbar
    this.touchCd = 0.35;
    this.bodyOffT = 0.3;
    this.lastTouchT = game.t;
    this.kickT = 0; this.touchT = 0; this.selfKick = plan.to === this.id;
    this.tech = plan.tech; this.techT = 0;
    const bs = -(ball.p.x - this.x) * Math.sin(this.face) + (ball.p.z - this.z) * Math.cos(this.face);
    this.kickFoot = plan.foot || (plan.tech === 'ferse' ? -(this.strong) : bs >= 0 ? 1 : -1);
    const sideRps = (plan.side || 0) / (2 * Math.PI);
    this.lastKick = { kind: plan.kind, tech: plan.tech, mode: plan.mode, speed, q: plan.q ?? null, factors: plan.factors || null, power: plan.power ?? null,
      spinRps: Math.hypot(ball.w.x, ball.w.y, ball.w.z) / (2 * Math.PI), sideRps, elevDeg: el / DEG, to: plan.to ?? -1, bank: plan.bank || 0, chip: !!plan.chip,
      aim: plan.aim || null, meet: plan.meet || null, T: plan.T ?? null, t: game.t, timing: plan.timing ?? null, planElDeg: plan.elRad / DEG,
      planDir: plan.dir ? [plan.dir[0], plan.dir[1]] : null };
    let to = plan.kind === 'pass' ? (plan.to ?? -1) : -1;
    if (to < -1) to = -1; // Challenge-Ziel (virtuell)
    if (game.match) { game.rules.touch(this); game.rules.tormannAbspiel(this); game.passTo = to; if (plan.tech !== 'kopf' && plan.tech !== 'flugkopf' && plan.to !== this.id) game.rules.markKick(this, dx, dz, to); }
    game.passPlan = plan.kind === 'pass' && plan.meet ? { to: plan.to ?? -1, from: this.id, x: plan.meet[0], z: plan.meet[1], t: game.t + (plan.T || 1), chip: !!plan.chip, bank: plan.bank || 0, hoch: !!plan.hoch, h: plan.hArr ?? 0 } : null;
    this.lastKick.hoch = !!plan.hoch; this.lastKick.hArr = plan.hArr ?? null; this.lastKick.slack = plan.slack ?? null; this.lastKick.apex = plan.apex ?? null; this.lastKick.raum = !!plan.raum;
    game.events.push({ type: 'kick', kind: plan.kind === 'air' ? 'shot' : plan.kind, tech: plan.tech, player: this.id, human: game.human === this.id, speed, x: ball.p.x, y: ball.p.y, z: ball.p.z, dx, dz, to, q: plan.q ?? null, perfekt: !!plan.perfekt, kurve: Math.abs(plan.side || 0) > 18, hoch: !!plan.hoch, ...(plan.sonntag ? { sonntag: true } : {}) });
    if (game.match && plan.kind === 'pass') {
      perfektPass(game, this, plan, ball.p.x, ball.p.z); // n7 E3: Traumpass?
      game.lastPass = { from: this.id, to: plan.to ?? -1, t: game.t }; // n7 E3: für Geben und Gehen
    }
    return plan;
  }

  // Körper als senkrechter Zylinder (Radius 0,22 m, bis 1,85 m Höhe): Ball prallt weich ab (e = 0,35 relativ
  // zum Spieler). Nur waagrecht – ein Ball kann nie auf einem Spieler liegen bleiben (rutscht vom Kopf ab).
  bodyCollision(game) {
    const ball = game.ball, r = ball.r;
    // n7 E1: blockender Tormann (Beine gespreizt) – flache Bälle prallen an einem breiteren Körper ab (blockSpreiz m)
    const R = this.block && ball.p.y < 0.7 && game.rules && game.rules.keeper[this.team] === this.id ? Math.max(0.22, game.P.blockSpreiz / 2) : 0.22;
    if (ball.held >= 0 || ball.p.y > (this.fall ? 0.35 : 1.85 + this.jumpY) + r) return;
    // Über der Bande einen langsamen Ball nicht gegen die Netze drücken (sonst klemmt er dort fest)
    if (ball.p.y > game.cage.bH && ball.v.len() < 2) return;
    const nx = ball.p.x - this.x, nz = ball.p.z - this.z;
    const d = Math.hypot(nx, nz);
    if (d >= r + R) return;
    const ux = d > 1e-6 ? nx / d : Math.cos(this.face), uz = d > 1e-6 ? nz / d : Math.sin(this.face);
    ball.p.x = this.x + ux * (r + R); ball.p.z = this.z + uz * (r + R);
    const rvx = ball.v.x - this.vx, rvz = ball.v.z - this.vz;
    const vn = rvx * ux + rvz * uz;
    if (vn < 0) {
      if (game.match && vn < -1 && game.rules.backPass >= 0 && game.rules.backPass !== this.team) game.rules.clearBackPass();
      const j = (1 + 0.35) * vn;
      ball.v.x -= j * ux; ball.v.z -= j * uz;
      ball.w.scale(0.6);
      if (-vn > 1.5) game.events.push({ type: 'body', player: this.id, speed: -vn, x: ball.p.x, y: ball.p.y, z: ball.p.z });
      if (this.block && R > 0.22 && -vn > 3) game.events.push({ type: 'block', player: this.id, speed: -vn, x: ball.p.x, z: ball.p.z }); // n7 E1
    }
  }

  snapshot() {
    return { x: this.x, z: this.z, vx: this.vx, vz: this.vz, face: this.face, speed: this.speed, assistW: this.assistW, charging: this.charging, charge: this.charge, hand: this.hand.mode, team: this.team };
  }
}

// Starttempo, mit dem ein rollender Ball in der Zeit T die Strecke D schafft (Rasen-Rollwiderstand + Luft,
// Luftkraft beim Rollen geteilt durch 1 + k wie in ball.js). Bisektion, 12 Schritte × 16 Teilschritte.
function rollDist(P, u, T) {
  const n = 16, h = T / n, A = Math.PI * P.ballR * P.ballR;
  let v = u, x = 0;
  for (let i = 0; i < n && v > 0; i++) {
    const Re = v * 2 * P.ballR / P.nu;
    const cd = P.cdSuper + (P.cdSub - P.cdSuper) / (1 + Math.exp((Re - P.reMid) / P.reWidth));
    const a = P.turfRoll0 + P.turfRoll1 * v + 0.5 * P.rho * A * cd * v * v / (P.ballM * (1 + P.ballK));
    const v2 = Math.max(0, v - a * h);
    x += (v + v2) / 2 * h; v = v2;
  }
  return x;
}
// Pass-Tempo, mit dem ein flach gespielter Ball nach D Metern noch vArr m/s hat (Rollmodell wie oben)
export function passSpeedFor(P, D, vArr = 3.5) {
  let lo = vArr, hi = 25;
  for (let i = 0; i < 16; i++) {
    const u = (lo + hi) / 2;
    let v = u, x = 0;
    const A = Math.PI * P.ballR * P.ballR, h = 0.02;
    while (v > vArr && x < D + 1) {
      const Re = v * 2 * P.ballR / P.nu;
      const cd = P.cdSuper + (P.cdSub - P.cdSuper) / (1 + Math.exp((Re - P.reMid) / P.reWidth));
      const a = P.turfRoll0 + P.turfRoll1 * v + 0.5 * P.rho * A * cd * v * v / (P.ballM * (1 + P.ballK));
      x += v * h; v -= a * h;
    }
    if (x < D) lo = u; else hi = u;
  }
  return (lo + hi) / 2 * 1.06; // + Gleitphase direkt nach dem Kontakt
}

export function solveRollSpeed(P, D, T) {
  let lo = 0, hi = 20;
  for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (rollDist(P, mid, T) < D) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
