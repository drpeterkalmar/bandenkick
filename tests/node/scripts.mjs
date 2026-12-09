// Skript-Spieler für die Challenges (headless): liefern je Takt die Eingabe des Menschen – mit den echten Gesten
// (Knopf-Pegel passDown/shotDown) und dem Stick, genau wie Touch/Tastatur. Damit testen die Challenges Gesten, Pass,
// Schuss, Luftbälle und Tormann-Knöpfe. Tormann-Skript = Tormann-Logik der Bots (Stufe 2) für den Menschen.
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { planAir } from '../../src/sim/air.js';
import { Bots, HUMAN_KEEPER, keeperLevel } from '../../src/sim/bots.js';

const H = (o = {}) => ({ ...EMPTY_INPUT, mx: 0, mz: 0, passDown: false, shotDown: false, ...o });
const norm = (x, z, m = 1) => { const l = Math.hypot(x, z) || 1; return [x / l * m, z / l * m]; };

// Zustand je Versuch zurücksetzen
function perAttempt(st, C) { if (st.att !== C.attempt) { st.att = C.attempt; st.t0 = null; st.k = {}; } }

export function makeScript(id, opts = {}) {
  const st = { att: -1, k: {} };
  const mode = opts.mode || 'std';
  switch (id) {
    case 'torwand': return (g, C) => {
      perAttempt(st, C); const k = st.k;
      if (C.phase !== 'run' || C.attemptT < 0.25) return H();
      const me = g.players[0], t = C.targets.find((tt) => tt.lit), hold = 0.65;
      if (k.t0 == null) k.t0 = g.t;
      const dt = g.t - k.t0;
      // Nacht 2c (Tipp-Grammatik): Tipp = Vollspann, Doppeltipp = angeschnitten; ?laden=1: halten bzw. tipp + halten
      const laden = g.P.laden;
      const seq = laden ? (mode === 'var' ? [[0, 0.07], [0.17, 0.17 + hold]] : [[0, hold]]) : (mode === 'var' ? [[0, 0.06], [0.14, 0.2]] : [[0, 0.07]]);
      const end = laden ? seq[seq.length - 1][1] : mode === 'var' ? 0.14 : 0.07 + g.P.doppel; // Moment, in dem der Schuss feststeht
      const down = seq.some(([a, b]) => dt >= a && dt < b);
      // Stick erst, wenn der Schuss feststeht: seitlich = flache Ecke, schräg nach vorn = hohe Ecke (Tor bei +x, rechts = +z)
      const rel = dt >= end - (laden ? 0 : 0.03) && dt < end + 0.05;
      const [sx, sz] = t.y > 1 ? norm(1, Math.sign(t.z), 0.2) : norm(0.08, Math.sign(t.z), 0.2);
      void me;
      return H({ shotDown: down, ...(rel ? { mx: sx, mz: sz } : {}) });
    };
    case 'volley': return (g, C) => {
      perAttempt(st, C); const k = st.k;
      const me = g.players[0];
      // Test: fester Druck-Zeitpunkt relativ zum Abschuss (Maschine schießt bei 1,4 s im Versuch), z. B. −0,3 = zu früh
      if (opts.pressAt != null) { if (C.phase === 'run' && k.press == null && C.attemptT >= 1.4 + opts.pressAt) k.press = g.t; }
      else if (C.phase === 'run' && C.fired && !me.air && k.press == null && g.ball.held < 0) {
        const plan = planAir(g, me, { tPress: g.t });
        if (plan && plan.tq >= 0.999 && plan.score >= 0.85 * plan.maxScore) k.press = g.t;
      }
      return H({ shotDown: k.press != null && g.t - k.press < 0.08 });
    };
    case 'bande': return (g, C) => {
      perAttempt(st, C); const k = st.k;
      if (C.phase !== 'run' || C.attemptT < 0.3) return H();
      const z = C.zones[0], b = g.ball, s = Math.sign(z.z) || 1;
      const mz = 2 * s * g.cage.hz - z.z; // Spiegelbild an der Längsbande
      if (k.t0 == null) k.t0 = g.t;
      const dt = g.t - k.t0;
      const [sx, sz] = norm(z.x - b.p.x, mz - b.p.z, 0.16);
      return H({ passDown: dt < 0.06, ...(dt < 0.45 ? { mx: sx, mz: sz } : {}) });
    };
    case 'dribbel': return (g, C) => {
      perAttempt(st, C); const k = st.k;
      if (C.phase !== 'run') return H();
      const me = g.players[0], b = g.ball;
      const gate = C.gates[C.next];
      // Dribbel-Regler: Richtung Ziel, aber höchstens 30° neben dem Ball (Hilfe und Kontakte bleiben aktiv);
      // Ball verloren (> 1,5 m) → holen, erst unter 0,9 m wieder Richtung Ziel (Hysterese)
      const bd = Math.hypot(b.p.x - me.x, b.p.z - me.z);
      if (bd > 1.5) k.fetch = true; else if (bd < 0.9) k.fetch = false;
      if (k.fetch && k.shot == null) { const [sx, sz] = norm(b.p.x + b.v.x * 0.3 - me.x, b.p.z + b.v.z * 0.3 - me.z, 1); return H({ mx: sx, mz: sz }); }
      // opts.naive (Nacht 2c, „Kinderhand“): Stick voll direkt aufs nächste Tor, ohne Rücksicht auf die Lage des Balls
      const steer = (tx, tz, m) => {
        let a = Math.atan2(tz - me.z, tx - me.x);
        const ab = Math.atan2(b.p.z - me.z, b.p.x - me.x);
        let d = a - ab; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        if (bd > 0.35 && !opts.naive) a = ab + Math.max(-0.52, Math.min(0.52, d));
        // n8: das Skript führt mit festem Tempo (¾ Stick bei n7-Lauftempo 6,0 = 4,5 m/s), nicht mit fester Stick-Stellung –
        // mit 7,0 m/s und ¾ Stick verpasste es sonst Slalom-Tore (ein Mensch nimmt den Daumen etwas zurück); opts.voll = ¾ Stick
        const mm = opts.naive ? 1 : opts.voll ? m : m * Math.min(1, 6.0 / g.P.vRun);
        return H({ mx: Math.cos(a) * mm, mz: Math.sin(a) * mm, sprint: !!opts.sprint });
      };
      if (gate) return steer(gate.x + (opts.naive ? 0.2 : 0.4), gate.z, 0.75); // Nacht 2c: 0,4 statt 1,0 m hinter dem Tor (verpasste sonst 2 Tore)
      // alle Tore durch: aufs Tor, schießen sobald nah genug
      if (k.shot == null && me.x > 3.8 + C.ox && bd < 1.2) k.shot = g.t;
      const down = k.shot != null && g.t - k.shot < 0.45;
      if (k.shot != null && g.t - k.shot > 1.6) k.shot = null; // daneben: nochmal
      if (down) return H({ shotDown: true });
      return steer(g.cage.hx, 0, 0.8);
    };
    case 'elfmeter': return (g, C) => {
      perAttempt(st, C); const k = st.k;
      if (C.phase !== 'run' || C.attemptT < 0.4) return H();
      if (k.t0 == null) k.t0 = g.t;
      const dt = g.t - k.t0, side = C.attempt % 2 ? 1 : -1, hold = 0.8;
      const v = C.attempt % 3 === 0, laden = g.P.laden;
      const seq = laden ? (v ? [[0, 0.07], [0.17, 0.17 + hold]] : [[0, hold]]) : (v ? [[0, 0.06], [0.14, 0.2]] : [[0, 0.07]]);
      const end = laden ? seq[seq.length - 1][1] : v ? 0.14 : 0.07 + g.P.doppel;
      const [sx, sz] = norm(0.08, side, 0.2);
      return H({ shotDown: seq.some(([a, b]) => dt >= a && dt < b), ...(dt >= end - (laden ? 0 : 0.03) && dt < end + 0.05 ? { mx: sx, mz: sz } : {}) });
    };
    case 'doppelpass': return (g, C) => {
      perAttempt(st, C); const k = st.k;
      if (C.phase !== 'run' || C.attemptT < 0.3) return H();
      const me = g.players[0], wall = g.players[1], b = g.ball;
      if (k.t0 == null) k.t0 = g.t;
      const dt = g.t - k.t0;
      if (dt < 0.45) { const [sx, sz] = norm(wall.x - b.p.x, wall.z - b.p.z, 0.16); return H({ passDown: dt < 0.06, mx: sx, mz: sz }); }
      // loslaufen Richtung Tor; kommt der Rückpass, übernimmt die Empfänger-Hilfe (Stick los)
      const pp = g.passPlan;
      if (pp && pp.to === 0) return H();
      if (g.lastTouch === 0 && C.wallTouched) {
        // Ball im Lauf angenommen: Richtung Tor dribbeln, ab ~6 m abschließen
        if (k.shot == null && me.x > C.ox && Math.hypot(b.p.x - me.x, b.p.z - me.z) < 1.0) k.shot = g.t;
        if (k.shot != null) { const [sx, sz] = norm(b.p.x - me.x, b.p.z - me.z, 1); return H({ shotDown: g.t - k.shot < 0.8, mx: sx, mz: sz }); }
        const bd = Math.hypot(b.p.x - me.x, b.p.z - me.z);
        const [sx, sz] = bd > 1.3 ? norm(b.p.x - me.x, b.p.z - me.z, 0.9) : norm(9 + C.ox - me.x, -me.z * 0.7, 0.9);
        return H({ mx: sx, mz: sz });
      }
      const [sx, sz] = norm(5.5 + C.ox - me.x, -me.z * 0.6, 0.85);
      return H({ mx: sx, mz: sz });
    };
    // Wunsch 09.12. (Penalty): Anlauf von der Mittellinie – schräg auf eine Seite dribbeln, abschließen (Tipp, Ecke automatisch weg vom
    // Tormann), sobald der Tormann nah ist oder der Ball wenige Meter vor dem Tor liegt. 'penalty_spiel' = im Penalty-Schießen des Spiels
    // (der Mensch steuert den Schützen seiner Mannschaft; im Tor tut er nichts – die Automatik hält)
    case 'penalty': case 'penalty_spiel': return (g, C) => {
      const pen = g.rules && g.rules.pen, V = C && C.v ? C.v : pen ? pen.v : null;
      if (!V || V.phase !== 'frei' || V.schuetze !== g.human) return H();
      if (st.v !== V) { st.v = V; st.k = { seite: opts.seite ?? (V.nr % 2 ? 1 : -1) }; }
      const k = st.k, me = g.players[g.human], b = g.ball, kp = g.players[V.tormann], s = V.s, gx = s * g.cage.hx;
      const bd = Math.hypot(b.p.x - me.x, b.p.z - me.z), dTor = Math.hypot(gx - b.p.x, b.p.z), dK = Math.hypot(kp.x - b.p.x, kp.z - b.p.z);
      if (k.shot != null) return H({ shotDown: g.t - k.shot < 0.07 });
      if (bd > 1.5) { const [sx, sz] = norm(b.p.x + b.v.x * 0.3 - me.x, b.p.z + b.v.z * 0.3 - me.z, 1); return H({ mx: sx, mz: sz }); }
      if (dK < (opts.nah ?? 2.6) || dTor < (opts.tor ?? 5.5)) { k.shot = g.t; return H({ shotDown: true }); }
      // Anlauf: schräg auf die Seite k.seite (Stick höchstens 30° neben dem Ball, sonst läuft er vom Ball weg)
      const tx = gx - s * 5, tz = k.seite * (opts.breit ?? 1.8);
      let a = Math.atan2(tz - me.z, tx - me.x);
      const ab = Math.atan2(b.p.z - me.z, b.p.x - me.x);
      let d = a - ab; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      if (bd > 0.35) a = ab + Math.max(-0.52, Math.min(0.52, d));
      return H({ mx: Math.cos(a) * 0.85, mz: Math.sin(a) * 0.85 });
    };
    default: { // Tormann-Challenges: Tormann-Logik der Bots steuert den Menschen
      let bots = null;
      return (g, C) => {
        // Tormann-Werte des Auto-Torwarts (= alte Stufe 2, Nacht 2b); die CPU-Tormänner sind seit Nacht 2c schwächer
        // (Wunsch 09.12., Penalty halten: Stellungsspiel des stärksten Bot-Tormanns, Stufe 3, mit den Händen des Auto-Torwarts)
        if (!bots || bots.g !== g) { bots = new Bots(g, opts.level || 2); bots.K[0] = id === 'tw_penalty' ? { ...keeperLevel(g.P, 3), catchSkill: HUMAN_KEEPER.catchSkill, fumble: HUMAN_KEEPER.fumble, diveReach: 1, catchRel: null, tip: 0, reach: 1, posErr: 0 } : HUMAN_KEEPER; }
        bots.update();
        const pl = g.players[0];
        bots.brain[0].role = 'keeper';
        const inp = bots.input(0);
        void C;
        return { ...inp, mx: inp.mx, mz: inp.mz };
      };
    }
  }
}

// Challenge komplett abspielen: Spiel mit Skript bis zum Ende. Gibt Ergebnis + Ereignisse zurück.
export function playChallenge(Game, P, id, { seed = 1, script = null, maxT = 400, onEvent = null } = {}) {
  const g = new Game(P, seed, { challenge: id });
  const sc = script === false ? null : script || makeScript(id);
  const C = g.challenge;
  while (!C.done && g.t < maxT) {
    const ev = g.step([sc ? sc(g, C) : undefined]);
    if (onEvent) for (const e of ev) onEvent(e, g, C);
  }
  return { g, C, res: C.result(), done: C.done };
}
