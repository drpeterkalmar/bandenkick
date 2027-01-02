// Spielregeln 3 gegen 3 (ohne DOM): „letzte Hand“, Torraum, Fangen/Hechten/Abwurf, Zeitregel (Nacht 2e: 3 s), Anstoß in der Mitte
// nach Tor (Peter 30.09.; ?anstoss=0 = Schnellstart: Tormann des Gegentors hat den Ball), Spielzeit 2 × dauer min, Golden Goal.
// Mannschaft 0 verteidigt das linke Tor (x = −L/2) und spielt nach rechts, Mannschaft 1 umgekehrt.
import { PenaltySchiessen } from './penalty.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// Abwurf-Tempo nach Entfernung (kommt mit ~6 m/s beim Mitspieler an)
export const throwSpeedFor = (P, D) => clamp(Math.sqrt(49 + 3 * D), 8, P.throwSpeed + 3);

export class Rules {
  constructor(game) {
    this.g = game;
    const P = game.P;
    this.keeper = [-1, -1];             // „letzte Hand“ je Mannschaft (Spieler-Index)
    this.chal = [{ id: -1, t: 0 }, { id: -1, t: 0 }];
    this.clock = 0;                     // gespielte Zeit (s), läuft nur im Spiel
    this.half = 1;
    this.halfLen = Math.max(0.25, P.dauer) * 60;
    this.phase = 'kickoff';             // kickoff | play | goal | halftime | out | end
    this.phaseT = 0;
    this.kickoffTeam = 0;
    this.golden = false;                // Golden-Goal-Verlängerung läuft
    this.verl = 0;                      // begrenzte Verlängerung (P.verlZeit): Länge in s, bleibt nach ihrem Ende gesetzt
    this.lastTouchTeam = -1;
    this.lastPlay = -1;                 // letzter absichtlicher Ballkontakt (Schuss, Pass, Fangen …), keine Parade
    this.lastDeflect = -1;              // Spieler, dessen Parade der letzte Kontakt war (sonst -1)
    this.goals = [];                    // [{t, team, scorer, own, saved}]
    this.winner = -1;
    this.handsOffTeam = -1;             // Training: diese Mannschaft darf keine Hände nehmen
    this.backPass = -1;                 // Nacht 2e: Mannschaft, deren Spieler den Ball zuletzt absichtlich Richtung eigenes Tor gespielt hat
    this.backPassFrom = -1;             // … und wer (der Tormann selbst zählt nicht)
    this.bpTold = false;                // Hinweis „Rückpass – keine Hände“ für diesen Ball schon gemeldet
    this.energy = [100, 100];           // n7 E1: Tormann-Energie je Mannschaft (Müdigkeit)
    this.pen = null;                    // Wunsch 09.12.: laufendes/beendetes Penalty-Schießen (src/sim/penalty.js)
  }

  // ---------- Geometrie ----------
  goalX(team) { return -this.g.vor(team) * this.g.cage.hx; }
  lineDist(pl) { return this.g.cage.hx + this.g.vor(pl.team) * pl.x; }
  // Liegt (x, z) im Torraum der Mannschaft? Halbkreis Radius torraum um die Tormitte, feldseitig.
  inBox(team, x, z, tol = 0) {
    const gx = this.goalX(team), R = this.g.P.torraum + tol;
    const dx = x - gx;
    if (dx * this.g.vor(team) < -0.05) return false;
    return dx * dx + z * z <= R * R;
  }
  // Darf dieser Spieler gerade die Hände benutzen? Nur die letzte Hand, nur im eigenen Torraum.
  handsOk(pl) {
    if (this.handsOffTeam === pl.team) return false; // Schützen-Challenges: keine Hände
    if (this.backPassBlock(pl)) return false;        // Nacht 2e: Rückpass vom eigenen Mitspieler – mit dem Fuß spielen
    return this.keeper[pl.team] === pl.id && this.inBox(pl.team, pl.x, pl.z) && this.phase !== 'end';
  }

  // n13 (Peter 07.11.: „Ballmagnet noch stärker“): Führt ein Gegner den Ball eng am Fuß (zuletzt berührt ≤ schirmHandT s, Ball flach
  // ≤ schirmHand m vor seinem Fuß, nicht weggeschossen), greifen die Hände des Tormanns nicht hinein – wie beim Abschirmen gegen Füße.
  // Er muss den Ball mit dem Fuß spielen, grätschen oder auf die nächste Vorlage warten. Ein Viertel der Ballverluste beim Führen im
  // Bot-Spiel waren Tormänner, die den Ball vom Fuß des Dribblers aufhoben.
  handShield(pl) {
    const g = this.g, P = g.P, b = g.ball;
    if (!(P.schirmHand > 0) || g.lastTouch < 0 || g.challenge) return false;
    if (this.phase === 'penalty' && !P.penSchirm) return false; // Wunsch 09.12.: im Penalty-Schießen nimmt der Tormann den Ball im Torraum auch vom Fuß
    const c = g.players[g.lastTouch];
    if (!c || c.team === pl.team || c.slide || c.fall || c.stumbleT > 0 || c.hand.mode !== 'none' || g.t - c.lastTouchT > P.schirmHandT || (c.kickT < 0.5 && !c.selfKick)) return false;
    if (b.p.y > 0.5 || Math.hypot(b.v.x - c.vx, b.v.z - c.vz) > P.ctrlRel) return false;
    const [cx, cz] = c.footPoint();
    return Math.hypot(b.p.x - cx, b.p.z - cz) <= P.schirmHand;
  }

  // ---------- Rückpass (Nacht 2e, Peter: „erlaube keinen Rückpass“) ----------
  // Ein Spieler kickt den Ball absichtlich (Pass, Schuss, Befreiung, Volley – kein Kopfball): zählt als Rückpass, wenn er
  // zum eigenen Tormann geht, Richtung eigenes Tor rollt oder nah am eigenen Torraum gespielt wird. Danach darf die letzte
  // Hand dieser Mannschaft keine Hände nehmen, bis ein anderer Spieler den Ball berührt (auch ein Abpraller am Gegner).
  markKick(pl, dx, dz, to = -1) {
    const g = this.g, P = g.P;
    if (P.rueckpass || g.challenge || this.keeper[pl.team] === pl.id) return;
    const gx = this.goalX(pl.team), side = g.vor(pl.team), b = g.ball;
    const near = Math.hypot(b.p.x - gx, b.p.z) < P.torraum + 3;
    if (to === this.keeper[pl.team] || dx * side < -0.2 || near) { this.backPass = pl.team; this.backPassFrom = pl.id; this.bpTold = false; }
  }
  backPassBlock(pl) { return this.backPass === pl.team && this.backPassFrom !== pl.id && !this.g.P.rueckpass; }
  clearBackPass() { this.backPass = -1; this.backPassFrom = -1; this.bpTold = false; }
  // Ist m als Pass-Empfänger tabu? Eigene letzte Hand im (oder knapp vor dem) Torraum – im Spiel, nicht im Training
  isBackPassTarget(m) {
    const g = this.g;
    if (this.phase === 'penalty') return true; // Wunsch 09.12.: im Penalty-Schießen ist niemand anspielbar (die anderen stehen an der Bande)
    return !g.P.rueckpass && !g.challenge && this.keeper[m.team] === m.id && this.inBox(m.team, m.x, m.z, 1.0);
  }

  // ---------- „Letzte Hand“ mit Hysterese ----------
  // Karriere (Peter 27.12.): der aufgestellte Tormann (g.stammTor) hat kaderTor m Vorsprung, damit auch wirklich er im Tor steht
  updateKeepers(dt, force = false) {
    const g = this.g, ld = (p) => this.lineDist(p) - (p.id === g.stammTor ? g.P.kaderTor : 0);
    for (let team = 0; team < 2; team++) {
      const pls = g.players.filter((p) => p.team === team);
      if (!pls.length) { this.keeper[team] = -1; continue; }
      let best = pls[0];
      for (const p of pls) if (ld(p) < ld(best)) best = p;
      const cur = g.players[this.keeper[team]];
      if (force || !cur || cur.team !== team) { this.keeper[team] = best.id; this.chal[team] = { id: -1, t: 0 }; continue; }
      // Hält oder hechtet der Tormann, bleibt er es
      if (cur.hand.mode !== 'none' || g.ball.held === cur.id) { this.chal[team] = { id: -1, t: 0 }; continue; }
      const c = this.chal[team];
      if (best.id !== cur.id && ld(cur) - ld(best) >= g.P.keeperDist) {
        if (c.id === best.id) c.t += dt; else { c.id = best.id; c.t = dt; }
        if (c.t >= g.P.keeperT - 1e-9) {
          this.keeper[team] = best.id; this.chal[team] = { id: -1, t: 0 };
          g.events.push({ type: 'keeper', team, player: best.id });
        }
      } else { c.id = -1; c.t = 0; }
    }
  }

  // ---------- Hände: Fangen, Abwehren, Hechten, Halten, Abwurf/Abschlag ----------
  // inputs: je Spieler {hand (Fangen gedrückt/gehalten), dive (Flanke), throw (Flanke), punt (Flanke), mx, mz}
  hands(dt, inputOf) {
    const g = this.g, P = g.P, b = g.ball;
    for (let team = 0; team < 2; team++) {
      const pl = g.players[this.keeper[team]];
      if (!pl) continue;
      const inp = inputOf(pl.id);
      const ok = this.handsOk(pl);
      // Hechtsprung auslösen (nur im Torraum, nicht mit Ball in der Hand; n7: nicht gestolpert)
      if (inp.dive && ok && pl.hand.mode === 'none' && b.held < 0 && !(pl.stumbleT > 0)) {
        let dx = inp.diveX ?? inp.mx ?? 0, dz = inp.diveZ ?? inp.mz ?? 0;
        let l = Math.hypot(dx, dz);
        if (l < 0.2) { // Hechtrichtung-Hilfe: zum Ball
          dx = b.p.x - pl.x; dz = b.p.z - pl.z;
          // Peter 01.01.2027: nicht dem Schuss entgegen, sondern seitlich dorthin, wo der Ball an ihm vorbei aufs Tor geht
          const tc = (pl.x - b.p.x) / (b.v.x || 1e-6);
          if (P.hechtVor < 0.25 && tc > 0 && tc < 1.2) { const q = b.p.z + b.v.z * tc - pl.z; dx = Math.sign(dx) * P.hechtVor; dz = q < 0 ? -1 : 1; }
          l = Math.hypot(dx, dz) || 1;
        }
        // seitlich so weit wie bis 0.53 (damals ging ein Teil nach vorn): sonst hielte er durch hechtVor = 0 mehr
        const q = P.hechtVor < 0.25 ? Math.hypot(1, P.hechtVor) / Math.hypot(1, 0.25) : 1;
        pl.startDive(dx / l, dz / l, inp.diveT, q < 1 ? (inp.diveSp || P.diveSpeed) * q : inp.diveSp);
        g.events.push({ type: 'dive', player: pl.id });
      }
      if (b.held === pl.id) { this.holding(dt, pl, inp); continue; }
      if (pl.stumbleT > 0) continue; // n7 E1: gestolpert (Heber) – keine Hände
      // Rückpass: Ball kommt in Reichweite der Hände, Hände tabu → einmal Hinweis (kein Freistoß, nur Info)
      if (!this.bpTold && b.held < 0 && this.backPassBlock(pl) && this.keeper[team] === pl.id && this.inBox(team, pl.x, pl.z) && this.inBox(team, b.p.x, b.p.z, 0.4) && this.phase === 'play') {
        const H = this.handReach(pl, inp);
        if (H.d < P.catchReach + 0.3 && b.p.y < H.hi) { this.bpTold = true; g.events.push({ type: 'rueckpass', team, player: pl.id, from: this.backPassFrom }); }
      }
      if (b.held >= 0 || !ok || g.t < pl.catchCd) continue;
      if (g.sonder && g.sonder.sonntagGegen(team)) continue; // Sonntagsschuss: er springt, kommt aber nicht hin
      if (this.abstossSperre(pl)) continue; // n16 C: gegnerischer Abstoß – nicht fangen
      // Fangen: Ball in Reichweite der Hände
      const want = inp.hand || pl.hand.mode === 'dive' || inp.autoCatch;
      if (!want) continue;
      if (pl.hand.mode === 'ground') continue;
      const { dx, dz, d, reach, hi } = this.handReach(pl, inp);
      if (d > reach || b.p.y > hi || b.p.y < 0) continue;
      if (!this.inBox(team, b.p.x, b.p.z, 0.4)) continue;
      if (this.handShield(pl)) { // n13: Ball klebt am Fuß eines dribbelnden Gegners – höchstens schirmHandMax s am Stück (Gedränge löst sich)
        pl.handSchirmT = (pl.handSchirmT || 0) + dt;
        if (pl.handSchirmT < P.schirmHandMax * Math.max(1, P.schirm ?? 1)) continue; // (n14: × schirm)
      } else pl.handSchirmT = 0;
      const rel = Math.hypot(b.v.x - pl.vx, b.v.y, b.v.z - pl.vz);
      const skill = inp.catchSkill ?? 1;
      // Nur mit den Fingerspitzen dran (äußerer Anteil inp.tip der Reichweite, Nacht 2c: CPU-Tormänner): ein
      // scharfer Ball wird nur abgefälscht und fliegt weiter – vielleicht trotzdem ins Tor
      // Maß ist der Vorbeiflug-Abstand (Ballbahn relativ zu Körper bzw. Händen), nicht der Eintrittspunkt am Rand
      let dPass = d;
      if (inp.tip) {
        const ext = this.diveExt(pl, inp);
        const ex = pl.hand.mode === 'dive' ? dx - pl.hand.dx * clamp(dx * pl.hand.dx + dz * pl.hand.dz, 0, ext) : dx;
        const ez = pl.hand.mode === 'dive' ? dz - pl.hand.dz * clamp(dx * pl.hand.dx + dz * pl.hand.dz, 0, ext) : dz;
        const rx = b.v.x - pl.vx, rz = b.v.z - pl.vz, rl = Math.hypot(rx, rz);
        dPass = rl > 1 ? Math.abs(ex * rz - ez * rx) / rl : d;
      }
      if (inp.tip && dPass > reach * (1 - inp.tip) && rel > 13) {
        const out = this.g.vor(team), k = 0.55 + 0.25 * clamp((dPass / reach - (1 - inp.tip)) / inp.tip, 0, 1);
        b.v.set(b.v.x * k + out * 1.2, b.v.y * k + 0.8, b.v.z * k);
        b.w.scale(0.5); b.contact = false;
        pl.touchCd = 0.4; pl.catchCd = g.t + 0.35;
        this.tire(team, pl.hand.mode === 'dive' ? P.muedeHecht : P.muedeAbwehr);
        this.touch(pl, true);
        g.events.push({ type: 'parry', tip: true, player: pl.id, speed: rel, x: b.p.x, y: b.p.y, z: b.p.z });
        continue;
      }
      let parry = rel > (inp.catchRel ?? P.catchMaxRel * (0.8 + 0.2 * skill)) || (inp.fumble && rel > 13);
      // n7 Etappe 0: eine Fanggrenze für alle – scharfe Bälle klatscht er ab, nur direkt auf den Körper ab und zu gefangen
      // n7 E1: müde (Energie < muedeFang) → Fanggrenze für mittlere Bälle niedriger
      const fm = P.fangMax - (P.muede && P.fangMax > 0 ? P.muedeSenk * clamp((P.muedeFang - this.energy[team]) / P.muedeFang, 0, 1) : 0);
      if (P.fangMax > 0 && !parry && rel > fm) {
        // Körperball: die Ballbahn (relativ zum Tormann) geht höchstens fangKoerper m an der Körpermitte vorbei
        const rx = b.v.x - pl.vx, rz = b.v.z - pl.vz, rl = Math.hypot(rx, rz);
        const body = pl.hand.mode !== 'dive' && (rl > 1 ? Math.abs(dx * rz - dz * rx) / rl : d) <= P.fangKoerper;
        const top = P.fangKoerperMax - (P.fangMax - fm);
        const pc = body ? P.fangKoerperP * clamp((top - rel) / Math.max(0.5, top - fm), 0, 1) : 0;
        parry = !(pc > 0 && g.rng.next() < pc);
      }
      if (parry) {
        // Abwehren: Ball prallt von den Händen ab (weg vom Tor, gedämpft)
        const out = this.g.vor(team), high = b.p.y >= P.faustH;
        if (P.fangMax > 0) {
          // n7: Abklatschen bzw. Fausten – zur Seite, an der der Ball am Körper vorbeikommt (mittig: zufällig), schräg nach vorn
          // in den Torraum, nie zurück ins Tor und nicht immer genau zum Schützen
          // (W2: zufällige Seite · seite – nach dem Seitenwechsel dieselbe Seite aus Sicht des Tormanns)
          const dzb = b.p.z - pl.z, sd = Math.abs(dzb) > 0.08 ? Math.sign(dzb) : (g.rng.next() < 0.5 ? -1 : 1) * g.seite;
          const a = (P.abprallW0 + (P.abprallW1 - P.abprallW0) * g.rng.next()) * Math.PI / 180;
          const sp = rel * (P.abprallMin + (P.abprallMax - P.abprallMin) * g.rng.next()) * (high ? 1.15 : 1);
          b.v.set(out * sp * Math.cos(a), high ? 3 + g.rng.next() * 2 : 0.8 + g.rng.next() * 1.6, sd * sp * Math.sin(a));
        } else {
          const sp = rel * 0.32;
          const side = g.seite * g.rng.range(-0.8, 0.8);
          const l = Math.hypot(1, side);
          b.v.set(out * sp / l, 1.5 + g.rng.next() * 2, (side * sp) / l + b.v.z * 0.2);
        }
        b.w.scale(0.3); b.contact = false;
        pl.touchCd = 0.4;
        if (P.fangMax > 0) pl.catchCd = g.t + P.nachfassen; // n7: Abpraller nicht sofort wieder fangen
        // n7 E1: Glanzparade trotz Müdigkeit → Ereignis für die Action-Momente (n6)
        if (P.muede && this.energy[team] < P.muedeFang && rel > 14) g.events.push({ type: 'glanzparade', player: pl.id, team, speed: rel, energie: this.energy[team], x: b.p.x, y: b.p.y, z: b.p.z });
        this.tire(team, pl.hand.mode === 'dive' ? P.muedeHecht : P.muedeAbwehr);
        if (pl.hand.mode !== 'dive') { pl.tech = high ? 'fausten' : 'parade'; pl.techT = 0; } // n7: Parade sichtbar (Arme)
        this.touch(pl, true);
        g.events.push({ type: 'parry', player: pl.id, speed: rel, high, x: b.p.x, y: b.p.y, z: b.p.z });
        continue;
      }
      b.held = pl.id; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.contact = false;
      if (rel > 6) this.tire(team, pl.hand.mode === 'dive' ? P.muedeHecht : P.muedeFangK); // (aufgehobene Roller kosten nichts)
      pl.hand.mode = pl.hand.mode === 'dive' ? 'dive' : 'hold';
      pl.holdT = 0; pl.pending = null; pl.charging = false;
      this.touch(pl);
      g.events.push({ type: 'catch', player: pl.id, speed: rel, x: b.p.x, y: b.p.y, z: b.p.z });
    }
  }

  // Reichweite der Hände (auch für den Vorrang der Hände vor dem Fuß, Player.step): Abstand d Ball ↔ Körper bzw.
  // ausgestreckte Hände im Hechtsprung, Reichweite reach, höchste Fanghöhe hi
  handReach(pl, inp) {
    const P = this.g.P, b = this.g.ball;
    const dx = b.p.x - pl.x, dz = b.p.z - pl.z;
    // Fanghilfe (Mensch ohne Knopf): nur Bälle, die ohnehin auf den Körper kommen (autoReach).
    // Reichweite im Stand nach Höhe (Nacht 2b): Hüfte bis Kopf voll, flache Bälle nur mit Bücken (sonst hechten)
    const hB = b.p.y, rH = hB < 0.7 ? 0.55 + 0.45 * clamp((hB - 0.12) / 0.58, 0, 1) : hB > 1.9 ? 1 - 0.25 * clamp((hB - 1.9) / 0.45, 0, 1) : 1;
    let reach = Math.min(!inp.hand && inp.autoReach ? inp.autoReach : P.catchReach, P.catchReach * rH) * (inp.reachMul ?? 1), hi = P.catchHigh, d = Math.hypot(dx, dz);
    if (pl.hand.mode === 'dive') { // im Flug: Strecke Körper → ausgestreckte Hände (Nacht 2c: je Tormann-Stufe)
      const t = clamp(dx * pl.hand.dx + dz * pl.hand.dz, 0, this.diveExt(pl, inp));
      d = Math.hypot(dx - pl.hand.dx * t, dz - pl.hand.dz * t);
      reach = 0.42; hi = 1.75;
    }
    return { dx, dz, d, reach, hi };
  }

  // Strecke Körper → Hände im Hechtsprung. Nacht 2d: die Arme fahren erst aus (P.diveArmT s von 35 % auf 100 %) – sonst
  // erreichte ein Tormann, der erst springt, wenn der Ball schon fast da ist, sofort 1,3 m weit (jeder Elfmeter gehalten)
  diveExt(pl, inp) {
    const P = this.g.P, full = P.diveReach * (inp.diveReach ?? 1) * (P.hechtVor < 0.25 ? Math.hypot(1, P.hechtVor) / Math.hypot(1, 0.25) : 1);
    return P.diveArmT > 0 ? full * clamp(0.35 + 0.65 * pl.hand.t / P.diveArmT, 0.35, 1) : full;
  }

  // Nimmt der Tormann den Ball gleich mit den Händen? Er will fangen, darf es, und der Ball ist in Reichweite der
  // Hände oder fliegt in ≤ 0,3 s hinein → der Fuß bleibt weg (Nacht 2c: vorher lenkte der Fuß flache Schüsse ab)
  handsFirst(pl, inp) {
    const g = this.g, b = g.ball;
    if (!(inp.hand || inp.autoCatch) || b.held >= 0 || g.t < pl.catchCd || pl.hand.mode === 'ground' || !this.handsOk(pl)) return false;
    if (!this.inBox(pl.team, b.p.x, b.p.z, 0.4)) return false;
    const H = this.handReach(pl, inp);
    if (b.p.y > H.hi) return false;
    if (H.d <= H.reach) return true;
    const rx = b.v.x - pl.vx, rz = b.v.z - pl.vz, r2 = rx * rx + rz * rz;
    if (r2 < 2.25 || pl.hand.mode === 'dive') return false;
    const tc = -(H.dx * rx + H.dz * rz) / r2;
    return tc > 0 && tc < 0.3 && Math.hypot(H.dx + rx * tc, H.dz + rz * tc) <= H.reach;
  }

  holding(dt, pl, inp) {
    const g = this.g, P = g.P;
    pl.holdT += dt;
    if (pl.hand.mode === 'dive' || pl.hand.mode === 'ground') return; // erst aufstehen
    pl.hand.mode = 'hold';
    // Im Torraum bleiben
    const gx = this.goalX(pl.team), R = P.torraum - 0.35;
    let dx = pl.x - gx, dz = pl.z;
    const side = this.g.vor(pl.team);
    if (dx * side < 0.35) dx = 0.35 * side;
    const l = Math.hypot(dx, dz);
    if (l > R) { dx *= R / l; dz *= R / l; }
    pl.x = gx + dx; pl.z = dz;
    const auto = pl.holdT >= P.holdMax;
    if (auto && !inp.throw && !inp.punt && P.halten > 0 && !this.bestMate(pl, true, 1.2, 1.5, true)) {
      // Nacht 2e: Zwangsabwurf ohne freien Mitspieler → weit in die freiere Hälfte statt in einen zugestellten Weg
      const [ax, az] = this.freeHalfAim(pl);
      this.release(pl, ax, az, 'punt', 1);
      g.events.push({ type: 'sixsec', player: pl.id });
      return;
    }
    if (inp.throw || inp.punt || auto) {
      let tx = inp.aimX, tz = inp.aimZ;
      let kind = inp.punt ? 'punt' : 'throw';
      // n15 E9: ohne Zielrichtung (Kick-Knopf ohne Stick) in den Lauf des Vorstürmers
      const az = tx === undefined && P.anspiel && g.bots ? g.bots.anspielZiel(pl) : null;
      if (az) { tx = az[0]; tz = az[1]; kind = az[2]; }
      else if (tx === undefined || (Math.hypot(tx - pl.x, tz - pl.z) < 1 && !inp.punt)) {
        // Ziel-Hilfe: freiester Mitspieler, sonst geradeaus
        const mate = this.bestMate(pl);
        if (mate) { tx = mate.x + mate.vx * 0.6; tz = mate.z + mate.vz * 0.6; }
        else { tx = pl.x + side * 10; tz = pl.z; }
      }
      this.release(pl, tx, tz, kind, inp.power ?? 1);
      if (auto) g.events.push({ type: 'sixsec', player: pl.id });
    }
  }

  // Anspielbarer Mitspieler für den Abwurf: frei (Abstand zum nächsten Gegner), Passweg frei, eher vorn.
  // Gibt null zurück, wenn niemand sinnvoll anspielbar ist (dann Abschlag weit).
  bestMate(pl, needLane = false, minLane = 1.2, minFree = 1.5, strict = false) {
    const g = this.g;
    let best = null, bs = -1e9;
    for (const m of g.players) {
      if (m.team !== pl.team || m.id === pl.id) continue;
      let free = 9, lane = 9;
      const ex = m.x - pl.x, ez = m.z - pl.z, L2 = ex * ex + ez * ez || 1;
      for (const o of g.players) {
        if (o.team === pl.team) continue;
        free = Math.min(free, Math.hypot(o.x - m.x, o.z - m.z));
        const t = clamp(((o.x - pl.x) * ex + (o.z - pl.z) * ez) / L2, 0, 1);
        lane = Math.min(lane, Math.hypot(o.x - pl.x - ex * t, o.z - pl.z - ez * t));
      }
      if (needLane && (lane < minLane || free < minFree || ((minLane > 1.5 || strict) && this.interceptable(pl, m)))) continue;
      const fwd = this.g.vor(pl.team) * m.x;
      const s = Math.min(free, 5) * 1.2 + Math.min(lane, 3) * 1.5 + fwd * 0.15 - Math.abs(Math.sqrt(L2) - 8) * 0.2;
      if (s > bs) { bs = s; best = m; }
    }
    return best;
  }

  // Nacht 2e: Abschlag in die freiere Hälfte – Zielpunkt in der gegnerischen Hälfte auf der Seite (z), auf der weniger
  // Gegner stehen (bei Gleichstand die Seite des am weitesten vorn stehenden Mitspielers)
  freeHalfAim(pl) {
    const g = this.g, side = g.vor(pl.team), hz = g.cage.hz;
    let cnt = 0, mz = 0, best = -1e9;
    for (const o of g.players) {
      if (o.team !== pl.team) cnt += o.z > 0 ? 1 : o.z < 0 ? -1 : -g.seite; // (W2: z = 0 · seite)
      else if (o.id !== pl.id && side * o.x > best) { best = side * o.x; mz = o.z; }
    }
    const zs = cnt > 0 ? -1 : cnt < 0 ? 1 : (mz > 0 ? 1 : mz < 0 ? -1 : g.seite);
    return [side * 6, zs * (hz - 2.5)];
  }

  // Kann ein Gegner einen Abwurf von pl zu m abfangen? Für Punkte entlang des Wegs: Gegner (Höchsttempo vTop, 0,3 s Reaktion,
  // 0,45 m Reichweite) deutlich früher dort als der Ball (Abwurf-Tempo wie in release)?
  interceptable(pl, m) {
    const g = this.g, P = g.P;
    const ex = m.x - pl.x, ez = m.z - pl.z, D = Math.hypot(ex, ez) || 1;
    const v = throwSpeedFor(P, D);
    for (const o of g.players) {
      if (o.team === pl.team) continue;
      for (let s = 1; s < D; s += 0.5) {
        const px = pl.x + ex / D * s, pz = pl.z + ez / D * s;
        const to = Math.max(0, Math.hypot(o.x - px, o.z - pz) - 0.45) / P.vTop + 0.3;
        if (to < s / v - 0.05) return true;
      }
    }
    return false;
  }

  // Ball aus der Hand abgeben: Abwurf (flach, auf den Mitspieler) oder Abschlag (hoch und weit)
  release(pl, tx, tz, kind = 'throw', power = 1) {
    const g = this.g, P = g.P, b = g.ball;
    let dx = tx - pl.x, dz = tz - pl.z;
    const D = Math.hypot(dx, dz) || 1; dx /= D; dz /= D;
    // n16 C: flacher Abwurf, den ein Gegner abfangen könnte → hoher Abschlag über ihn hinweg zum selben Ziel
    if (P.abstoss && kind === 'throw' && D > 3 && this.interceptable(pl, { x: tx, z: tz })) kind = 'punt';
    b.held = -1;
    const hx = pl.x + dx * 0.45, hz = pl.z + dz * 0.45;
    if (kind === 'punt') {
      const el = 32 * Math.PI / 180;
      let sp = P.punt * clamp(power, 0.4, 1.15);
      // n13: Abschlag so stark, dass er am Ziel landet (Wurfweite + Luft-Zuschlag) statt immer mit voller Kraft über das Netz
      if (P.puntZiel && D > 4) sp = Math.min(sp, Math.max(10, Math.sqrt(D * P.g / Math.sin(2 * el)) * P.puntZiel));
      b.p.set(hx, 0.55, hz);
      b.v.set(dx * sp * Math.cos(el), sp * Math.sin(el), dz * sp * Math.cos(el));
      b.w.set(-dz * 20, 0, dx * 20); // leichter Rückdrall
    } else {
      // flach geworfen (Nacht 2b: zügiger, 8–14 m/s – ein gerollter 6-m/s-Abwurf wurde zu 3/4 abgefangen)
      const sp = throwSpeedFor(P, D);
      b.p.set(hx, 1.25, hz);
      b.v.set(dx * sp, -1.2, dz * sp);
      b.w.set(dz * sp / b.r * 0.3, 0, -dx * sp / b.r * 0.3);
    }
    b.contact = false; b.reseedKnuckle(g.rng);
    pl.hand.mode = 'none'; pl.holdT = 0; pl.touchCd = 0.45; pl.kickT = 0;
    pl.catchCd = g.t + 1.0; // den eigenen Abwurf nicht gleich wieder fangen
    pl.lastKick = { kind, speed: Math.hypot(b.v.x, b.v.y, b.v.z), spinRps: 0, sideRps: 0, elevDeg: 0, t: g.t };
    this.touch(pl);
    g.abstoss = P.abstoss ? { team: pl.team, keeper: pl.id, t: g.t } : null; // n16 C: Schutz bis zur ersten Mitspieler-Berührung
    g.abstossSchuss = null; // (Peter 11.12.: Sperre eines früheren Abstoßes endet)
    this.tormannAbspiel(pl); // Peter 13.12.: Schusssperre gilt auch ab dem Abspiel selbst (mindestens abstossSchuss s)
    g.events.push({ type: kind, player: pl.id, speed: Math.hypot(b.v.x, b.v.z), x: b.p.x, y: b.p.y, z: b.p.z, dx, dz });
  }

  // Ball in der Hand folgt den Händen
  carry() {
    const g = this.g, b = g.ball, pl = g.players[b.held];
    if (!pl) { b.held = -1; return; }
    const f = pl.face, lying = pl.hand.mode === 'dive' || pl.hand.mode === 'ground';
    const r = lying ? 0.7 : 0.4;
    b.p.set(pl.x + Math.cos(f) * r, lying ? 0.25 : 1.13, pl.z + Math.sin(f) * r);
    b.v.set(pl.vx, 0, pl.vz); b.w.set(0, 0, 0); b.contact = false;
  }

  // deflect = Tormann-Parade (Fingerspitzen/Abwehren): zählt für „letzte Hand“ und Aus, macht den Tormann aber nicht
  // zum Torschützen. Geht der Ball trotzdem rein, bekommt der Schütze das Tor (Peter 30.09.: „es steht Eigentor, wenn
  // ich ein reguläres Tor schieße“ – vorher war jedes 3. Tor im Selbstspiel so ein falsches Eigentor).
  // n16 C: läuft ein geschützter Abstoß und gehört pl zum Gegner → kein Ballkontakt (Schutz endet mit der ersten Berührung eines
  // Mitspielers, Ball tot/in der Hand oder nach abstossT s)
  abstossSperre(pl) {
    const g = this.g, a = g.abstoss;
    if (!a) return false;
    if (this.phase !== 'play' || g.ball.held >= 0 || g.t - a.t > g.P.abstossT) { this.abstossEnde(); return false; }
    return pl.team !== a.team;
  }
  // Peter 11.12.: Abstoß-Schutz endet → Schusssperre des Gegners für abstossSchuss s
  abstossEnde() {
    const g = this.g, a = g.abstoss;
    if (a && g.P.abstossSchuss > 0 && this.phase === 'play') this.sperreBis(a.team, g.t + g.P.abstossSchuss);
    g.abstoss = null;
  }
  // Schusssperre gegen die Gegner von team bis zum Zeitpunkt bis (verlängert eine laufende Sperre desselben Teams, kürzt nie)
  sperreBis(team, bis) {
    const g = this.g, s = g.abstossSchuss;
    if (s && s.team === team && s.bis > bis && g.P.tormannSperre) return;
    g.abstossSchuss = { team, bis };
  }
  // Peter 13.12. („Die 2 sek Schusssperre für den Gegenspieler nach Torwartabspiel funktioniert auch noch nicht“): JEDES Abspiel des
  // Tormanns (Abwurf/Abschlag aus der Hand und Kick mit dem Fuß – Pass, Befreiung, Volley) sperrt den Gegner abstossSchuss s ab dem Abspiel
  // (aus der Hand zusätzlich bis abstossSchuss s nach Ende des Abstoß-Schutzes, wie 0.17.1). Aufruf aus release, applyPlan und finishAir.
  tormannAbspiel(pl) {
    const g = this.g, P = g.P;
    if (!P.tormannSperre || !(P.abstossSchuss > 0) || this.phase !== 'play' || this.keeper[pl.team] !== pl.id) return;
    this.sperreBis(pl.team, g.t + P.abstossSchuss);
    g.events.push({ type: 'tormannAbspiel', player: pl.id, team: pl.team });
  }
  // Peter 11.12.: darf pl gerade nicht aufs Tor schießen? (Gegner des Abstoß-Teams: während des Abstoß-Schutzes und abstossSchuss s danach)
  schussSperre(pl) {
    const g = this.g;
    if (!g.P.abstossSchuss || this.phase !== 'play') return false;
    if (g.abstoss && this.abstossSperre(pl)) return true;
    const s = g.abstossSchuss;
    if (!s) return false;
    if (g.t >= s.bis) { g.abstossSchuss = null; return false; }
    return pl.team !== s.team;
  }
  touch(pl, deflect = false) {
    if (this.g.abstoss && pl.id !== this.g.abstoss.keeper) this.abstossEnde(); // n16 C: erste Berührung nach dem Abstoß
    if (this.backPass >= 0 && this.keeper[this.backPass] !== pl.id) this.clearBackPass(); // (ein Kick setzt ihn danach neu)
    // n7: der Empfänger hat den Ball berührt → Pass angekommen (sonst galt er als „unterwegs“, solange der Passgeber den Ball
    // zufällig weiter berührte – im Selbstspiel klemmten so zwei Mitspieler den Ball 8 s an der Bande ein)
    if (this.g.passTo === pl.id && this.g.lastTouch !== pl.id) this.g.passTo = -1;
    if (this.g.lastTouch !== pl.id) pl.besitzT = this.g.t; // n16: neuer Ballbesitz (Dribbeltrick einmal je Besitz)
    this.lastTouchTeam = pl.team; this.g.lastTouch = pl.id; this.g.lastTouchT = this.g.t;
    this.lastDeflect = deflect ? pl.id : -1;
    if (!deflect) this.lastPlay = pl.id;
    const pp = this.g.passPlan;
    if (pp && pp.from !== pl.id) this.g.passPlan = null; // Pass angekommen oder abgefangen
  }

  // ---------- n7 E1: Müdigkeit und Heber-Stolpern ----------
  tire(team, cost) {
    if (!this.g.P.muede || this.phase === 'penalty') return; // (Wunsch 09.12.: keine Müdigkeit im Penalty-Schießen)
    // Kondition der Stufe (Mensch-Auto-Tormann = 1)
    const g = this.g, hum = g.human >= 0 && g.players[g.human] && g.players[g.human].team === team;
    const k = !hum && g.bots && g.bots.K && g.bots.K[team] ? g.bots.K[team].kond ?? 1 : 1;
    this.energy[team] = Math.max(0, this.energy[team] - cost * k);
    this.g.events.push({ type: 'energie', team, energy: this.energy[team] });
  }
  // Aufsteh-Tempo nach dem Hechtsprung (1 = frisch): zwischen Energie 80 und 20 linear bis muedeAuf
  getUpRate(team) {
    const P = this.g.P;
    return P.muede ? 1 - (1 - P.muedeAuf) * clamp((80 - this.energy[team]) / 60, 0, 1) : 1;
  }
  // Heber (Chip) eines Gegners über den Tormann, der im Torraum steht: mit P.stolpern stolpert er (einmal je Ball)
  chipCheck() {
    const g = this.g, P = g.P;
    if (!P.stolpern) return;
    for (const e of g.events) {
      if (e.type !== 'kick' || e.tech !== 'chip' || e.player == null) continue;
      const sh = g.players[e.player], team = 1 - sh.team, kp = g.players[this.keeper[team]];
      if (!kp || kp.hand.mode !== 'none' || !this.inBox(team, kp.x, kp.z)) continue;
      // fliegt der Ball über ihn Richtung Tor? Schütze vor dem Tormann, Flugrichtung aufs Tor, Tormann nah an der Flugbahn
      const gx = this.goalX(team), toGoal = (gx - e.x) * e.dx > 0, dK = Math.abs((kp.x - e.x) * e.dz - (kp.z - e.z) * e.dx);
      const ahead = (kp.x - e.x) * e.dx + (kp.z - e.z) * e.dz;
      if (!toGoal || dK > 1.5 || ahead < 1 || ahead > 12) continue;
      if (g.rng.next() >= P.stolpern) continue;
      kp.stumbleT = 0.6; kp.tech = 'stolpern'; kp.techT = 0; kp.pending = null;
      g.events.push({ type: 'stolpern', player: kp.id, team, x: kp.x, z: kp.z });
    }
  }

  // ---------- Ablauf: Tor, Aus, Uhr, Halbzeit, Ende ----------
  onGoal(side) {
    const g = this.g;
    const team = side * this.g.vor(0) > 0 ? 0 : 1;   // Ball im Tor, auf das Mannschaft 0 spielt → Mannschaft 0 trifft
    // n2 Sonderregeln (nur im echten Spiel): Stern-Bonus, Goldener Ball, Bandentor → 2 Punkte
    const wert = g.sonder && !(this.golden && this.verl) ? g.sonder.punkte(team) : null, pts = wert ? wert.pts : 1;
    g.score[team] += pts;
    let scorer = g.lastTouch;
    // Tormann war nur mit Fingerspitzen/Händen dran und der Ball ging trotzdem rein → Tor für den Schützen
    const saved = scorer >= 0 && this.lastDeflect === scorer && this.lastPlay >= 0 && g.players[this.lastPlay].team === team;
    if (saved) scorer = this.lastPlay;
    const own = scorer >= 0 && g.players[scorer].team !== team; // Eigentor: zuletzt ein Gegner selbst am Ball (Schuss/Pass/Klärung)
    if (own) scorer = -1;
    this.goals.push({ t: this.clock, team, scorer, own, saved, pts });
    this.phase = 'goal'; this.phaseT = 0;
    this.scoredTeam = team; this.clearBackPass();
    g.events.push({ type: 'goal', side, team, scorer, own, saved, speed: g.ball.v.len(), pts, gruende: wert ? wert.gruende : [],
      // Peter 23.12.: Größe der Torexplosion (src/sim/torwucht.js) – Anteil der Spielzeit, Führung übernommen (nicht beim 1:0), Golden Goal
      rest: this.half === 2 ? Math.max(0, this.halfLen * 2 - this.clock) : undefined, zeit: Math.min(1, this.clock / (this.halfLen * 2)), fuehrung: g.score[1 - team] > 0 && g.score[team] > g.score[1 - team] && g.score[team] - pts <= g.score[1 - team], golden: !!this.golden });
    if (this.golden) this.finish();
  }

  onOut() {
    this.phase = 'out'; this.phaseT = 0;
    this.g.events.push({ type: 'out', x: this.g.ball.p.x, y: this.g.ball.p.y, z: this.g.ball.p.z });
  }

  finish() {
    const g = this.g;
    this.phase = 'end'; this.phaseT = 0;
    this.winner = g.score[0] > g.score[1] ? 0 : g.score[1] > g.score[0] ? 1 : -1;
    // Wunsch 09.12.: nach dem Penalty-Schießen entscheidet dessen Sieger, der Spielstand bleibt (pen = Tore des Penalty-Schießens)
    if (this.pen && this.pen.sieger >= 0) { this.winner = this.pen.sieger; g.events.push({ type: 'end', score: [...g.score], winner: this.winner, pen: [...this.pen.tore], los: this.pen.los }); return; }
    g.events.push({ type: 'end', score: [...g.score], winner: this.winner });
  }

  // Tormann der Mannschaft `team` bekommt den Ball in die Hände (Schnellstart, Abwurf nach Aus)
  giveKeeper(team) {
    const g = this.g, P = g.P;
    this.updateKeepers(0, true);
    const pl = g.players[this.keeper[team]];
    if (!pl) return;
    const gx = this.goalX(team), side = this.g.vor(team);
    if (!this.inBox(team, pl.x, pl.z, -0.4)) pl.place(gx + side * 1.4, clamp(pl.z, -1.5, 1.5), side > 0 ? 0 : Math.PI);
    pl.hand.mode = 'hold'; pl.holdT = 0; pl.pending = null; this.clearBackPass();
    pl.face = side > 0 ? 0 : Math.PI;
    g.ball.held = pl.id; g.ball.v.set(0, 0, 0); g.ball.w.set(0, 0, 0);
    this.carry();
    this.touch(pl);
    this.phase = 'play'; this.phaseT = 0;
    g.events.push({ type: 'restart', mode: 'keeper', team, player: pl.id });
    void P;
  }

  kickoff(team) {
    const g = this.g;
    g.setupKickoff(team); g.jubelSteht = false; g.jubelT = 0;
    this.kickoffTeam = team; this.clearBackPass();
    this.phase = 'kickoff'; this.phaseT = 0;
    this.updateKeepers(0, true);
    g.events.push({ type: 'restart', mode: 'kickoff', team });
  }

  post(dt) {
    const g = this.g, P = g.P;
    this.phaseT += dt;
    if (this.phase === 'kickoff') {
      // Anstoß: Spiel läuft, sobald der Ball berührt wird (oder nach 4 s Wartezeit automatisch)
      if (g.ball.v.len() > 0.3 || this.phaseT > 4) { this.phase = 'play'; this.phaseT = 0; }
    }
    if (this.phase === 'play') {
      this.clock += dt;
      if (P.muede) for (let t = 0; t < 2; t++) this.energy[t] = Math.min(100, this.energy[t] + P.muedeErh * dt);
      const end = this.halfLen * 2;
      if (!this.golden && this.half === 1 && this.clock >= this.halfLen) {
        this.phase = 'halftime'; this.phaseT = 0; this.half = 2; this.energy = [100, 100];
        // W2 (Peter 02.12.: „Halbzeit verkürzen, Seitenwechsel“): die Mannschaften tauschen die Tore – game.seite dreht, alles, was eine
        // Seite braucht, fragt game.vor(team). In der Pause laufen alle in ihre neue Hälfte (Bots.formation), die 2. Halbzeit beginnt
        // mit dem Anstoß von den neuen Seiten. Nur hier (1. → 2. Halbzeit) – in der Golden-Goal-Verlängerung kein weiterer Wechsel.
        this.wechsel = !!P.seitenwechsel;
        if (this.wechsel) { g.seite = -g.seite; if (g.sonder && g.sonder.seitenwechsel) g.sonder.seitenwechsel(); }
        g.events.push({ type: 'halftime', score: [...g.score], seitenwechsel: this.wechsel, seite: g.seite });
      } else if (!this.golden && this.half === 2 && this.clock >= end) {
        if (P.verlZeit > 0 && !this.verl && g.score[0] === g.score[1]) { // Peter 28.12.: Verlängerung mit Anstoß (Los), das erste Tor entscheidet
          this.golden = true; this.verl = P.verlZeit; g.events.push({ type: 'golden', verl: this.verl });
          const S = g.sonder; if (S) { S.stern = S.gold = S.bande = null; S.bonus = [null, null]; } // keine Doppeltore mehr
          this.kickoff(g.rng.next() < 0.5 ? 0 : 1);
        } else if (P.golden && g.score[0] === g.score[1]) { this.golden = true; g.events.push({ type: 'golden' }); }
        else if (P.penalty && g.score[0] === g.score[1]) this.startPenalty(); // Wunsch 09.12. (?penalty=0 = Unentschieden wie bisher)
        else this.finish();
      } else if (this.golden && this.verl && this.clock >= end + this.verl) { // kein Tor in der Verlängerung
        this.golden = false; if (P.penalty) this.startPenalty(); else this.finish();
      }
    } else if (this.phase === 'goal' && this.phaseT >= Math.max(P.celebrateT, g.jubelT || 0)) {
      if (this.golden) return;
      const conceding = 1 - this.scoredTeam;
      if (P.anstoss) this.kickoff(conceding); else this.giveKeeper(conceding);
    } else if (this.phase === 'halftime' && this.phaseT >= 3 && (!this.wechsel || this.phaseT >= 7 || this.alleDa())) {
      // (W2: nach dem Seitenwechsel dauert die Pause, bis alle auf ihren Plätzen in der neuen Hälfte sind – höchstens 7 s)
      this.kickoff(1 - this.firstKickoff);
    } else if (this.phase === 'out' && this.phaseT >= 1.2) {
      // Abwurf: Tormann der Mannschaft, die den Ball nicht zuletzt berührt hat
      this.giveKeeper(this.lastTouchTeam === 0 ? 1 : 0);
    }
  }

  // Wunsch 09.12. (Peter: „bei unentschieden eishockey-artiges penalty shootout mit anlauf von der Mittellinie“): Penalty-Schießen
  // (src/sim/penalty.js); Game.stepMatch spielt es im eigenen Takt. Auch Test-Einstieg (__game.penalty(), Node-Tests).
  startPenalty() {
    this.phase = 'penalty'; this.phaseT = 0;
    this.pen = new PenaltySchiessen(this.g);
  }

  // W2: Halbzeitpause nach dem Seitenwechsel – sind alle (fast) auf ihren Anstoß-Plätzen in der neuen Hälfte?
  alleDa() {
    const g = this.g, B = g.bots;
    if (!B || !B.formationSpot) return true;
    return g.players.every((p) => { const [x, z] = B.formationSpot(p.id); return Math.hypot(p.x - x, p.z - z) < 1.0; });
  }

  snapshot() {
    return { phase: this.phase, clock: this.clock, half: this.half, keeper: [...this.keeper], golden: this.golden, ...(this.verl ? { verl: this.verl } : null), winner: this.winner, energy: [...this.energy], pen: this.pen ? this.pen.snapshot() : null };
  }
}
