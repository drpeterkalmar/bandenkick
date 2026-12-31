// Tor-Wiederholung (Nacht 2d, Peter: „nach tor Actionreplay mit extrem zoom und effekt fan cam slo mo im moment des
// Ballkontaktes und im Torbereich“). Ohne DOM und ohne three.js (läuft auch in Node):
//  - ReplayRecorder: Ringpuffer der letzten REC_SECS s, nur der Darstellungs-Zustand je Spieltakt (Positionen, Blick,
//    Posen-Zustand: Luftball, am Boden, Grätsche, Hände/Hechten, Technik, Schussbein, Laufphase; Ball mit Drehlage und
//    Drall) und die Ereignisse. Er liest die Simulation nur – sie bleibt unberührt und deterministisch.
//  - ReplayDirector: Ablauf der Wiederholung als Abschnitte in Spielzeit mit Abspieltempo und Kamera:
//    Aufbau (Echtzeit, TV-Kamera) → Ballkontakt (Zeitlupe 0,2 ×, extremer Zoom auf Fuß und Ball, Blitz und Druckwelle)
//    → Flug (Echtzeit) → Torbereich als Fan-Cam hinter dem Tor (Zeitlupe) → zurück zum Jubel. Tippen überspringt.
//  - Kameras als reine Rechnung (Position, Blickpunkt, Öffnungswinkel), die Grafik setzt sie nur um.
//  - n5 TV-Regie (Peter: „replays sehr janky“): Tempo-Rampen statt Tempo-Sprüngen, kein Mini-Abschnitt „Flug“, Kamera
//    folgt einem vorausschauend geglätteten Ball (die Aufzeichnung liegt komplett vor) und einer kritisch gedämpften Feder;
//    Schnitte nur beim Kamerawechsel. opts.regie = false (?rcam=alt) = Ablauf wie Nacht 2d.
import { federKritVek } from '../render/glatt.js';
import { perspektive, waehleKameras, NEUE_KAMERAS } from './replaykams.js';

export const REC_SECS = 10;     // s Ringpuffer (n6: 10 statt 8 – der Fan-Edit braucht Anlauf und Jubel)
export const REC_HZ = 120;      // je Spieltakt (DT = 1/120 s)
const TECHS = ['', 'volley', 'dropkick', 'seitfall', 'fallrueck', 'kopf', 'flugkopf', 'vollspann', 'innenrist', 'aussenrist',
  'innen', 'aussen', 'ferse', 'chip', 'brust', 'oberschenkel', 'graetsche', 'stolpern', 'heber',
  'salto', 'lupfer', 'kurve', 'kopfpass', 'volleypass', // n11 (hinten angehängt: alte Aufzeichnungen behalten ihre Nummern)
  // Peter 19.12.2026 („in den Highlights dieselbe Animation wie beim Tor“): bis 0.17.7 fehlten n13/n15-Techniken → in der Wiederholung
  // Nummer 0 = keine Technik-Pose (Meia Lua, Tornado … sahen anders aus als im Spiel). Nur hinten anhängen.
  'megaferse', 'jongl', 'parade', 'fausten', 'blocken',
  'butterfly', 'tornado', 'k540', 'rad', 'aerial', 'flash', 'korken', 'webster', 'whirlwind', 'dollyo', 'neryo', 'twio', 'hook', 'yop',
  'mawashi', 'teep', 'knie', 'meialua', 'armada', 'queixada', 'martelo', 'schere',
  'rabona', 'rabonaaus']; // W2112 (rabonaaus = Ausholen)
const TECH_ID = Object.fromEntries(TECHS.map((t, i) => [t, i]));
const HAND = ['none', 'hold', 'dive', 'ground'];
const HAND_ID = { none: 0, hold: 1, dive: 2, ground: 3 };
const SLIDE = ['', 'slide', 'ground'];
const KEEP_EV = new Set(['kick', 'air', 'airstart', 'goal', 'catch', 'parry', 'dive', 'post', 'net', 'board', 'tackle']);

// Felder je Spieler (Reihenfolge im Puffer)
const PF = ['x', 'z', 'face', 'speed', 'vx', 'vz', 'kickT', 'kickFoot', 'plant', 'jumpY', 'techT', 'tech', 'hand', 'handT', 'handTT',
  'handDx', 'handDz', 'air', 'airGo', 'airT0', 'airTc', 'airCy', 'fall', 'fallT', 'fallDur', 'slide', 'slideT', 'keeper'];
const NPF = PF.length;
const HF = 20; // Kopf: t, Ball x y z, Drehlage q0…q3, v x y z, gehalten, Seite (W2: game.seite, vorher frei), Netz-Ausbeulung (Tiefe, x y z, Normale)

export class ReplayRecorder {
  constructor(nPlayers, secs = REC_SECS) {
    this.n = nPlayers;
    this.cap = Math.round(secs * REC_HZ);
    this.stride = HF + NPF * nPlayers;
    this.buf = new Float32Array(this.cap * this.stride);
    this.tAbs = new Float64Array(this.cap); // Spielzeit genau (Float32 reicht nach Minuten nicht mehr)
    this.head = 0; this.count = 0;
    this.events = [];
  }
  reset() { this.head = 0; this.count = 0; this.events.length = 0; }
  // Nach jedem Spieltakt: Zustand und Ereignisse dieses Takts aufnehmen
  record(game, events = []) {
    if (game.players.length !== this.n) return;
    const i = this.head, o = i * this.stride, B = this.buf, b = game.ball;
    this.tAbs[i] = game.t;
    B[o] = 0; B[o + 1] = b.p.x; B[o + 2] = b.p.y; B[o + 3] = b.p.z;
    B[o + 4] = b.q[0]; B[o + 5] = b.q[1]; B[o + 6] = b.q[2]; B[o + 7] = b.q[3];
    B[o + 8] = b.v.x; B[o + 9] = b.v.y; B[o + 10] = b.v.z; B[o + 11] = b.held;
    B[o + 12] = game.seite || 1; // W2: Seite zur Zeit der Aufnahme – Highlights der 1. Halbzeit laufen nach dem Seitenwechsel
    const nt = b.net;
    B[o + 13] = nt ? nt.depth : 0;
    if (nt && nt.depth > 0) { B[o + 14] = nt.x; B[o + 15] = nt.y; B[o + 16] = nt.z; B[o + 17] = nt.n[0]; B[o + 18] = nt.n[1]; B[o + 19] = nt.n[2]; }
    const R = game.match ? game.rules : null;
    for (let k = 0; k < this.n; k++) {
      const p = game.players[k], q = o + HF + k * NPF, a = p.air, f = p.fall, s = p.slide;
      B[q] = p.x; B[q + 1] = p.z; B[q + 2] = p.face; B[q + 3] = p.speed; B[q + 4] = p.vx; B[q + 5] = p.vz;
      B[q + 6] = Math.min(p.kickT, 99); B[q + 7] = p.kickFoot; B[q + 8] = p.plant || 0; B[q + 9] = p.jumpY || 0;
      B[q + 10] = Math.min(p.techT, 99); B[q + 11] = TECH_ID[p.tech] || 0;
      B[q + 12] = HAND_ID[p.hand.mode] || 0; B[q + 13] = p.hand.t; B[q + 14] = p.hand.T || 0; B[q + 15] = p.hand.dx; B[q + 16] = p.hand.dz;
      B[q + 17] = a ? TECH_ID[a.tech] || 0 : 0; B[q + 18] = a && a.go ? 1 : 0; B[q + 19] = a && a.t0 != null ? a.t0 - game.t : 0;
      B[q + 20] = a ? a.tc - game.t : 0; B[q + 21] = a ? a.cy : f && f.cy != null ? f.cy : 0; // (n11: nach dem Treffpunkt die Höhe für die Treff-Pose)
      B[q + 22] = f ? TECH_ID[f.tech] || 0 : 0; B[q + 23] = f ? f.t : 0; B[q + 24] = f ? f.dur : 0;
      B[q + 25] = s ? (s.phase === 'slide' ? 1 : 2) : 0; B[q + 26] = s ? s.t : 0;
      B[q + 27] = R && R.keeper[p.team] === p.id && R.handsOffTeam !== p.team ? (p.blick === 1 ? 2 : 1) : 0; // W1: 2 = Tormann mit Blick ins Feld (Gangart der Figur)
    }
    this.head = (this.head + 1) % this.cap;
    if (this.count < this.cap) this.count++;
    // Ereignisse geschehen zu Beginn des Takts (Ball noch am Fuß) → Zeit des vorigen Takts
    for (const e of events) if (KEEP_EV.has(e.type)) this.events.push({ ...e, t: game.t - 1 / REC_HZ });
    const tMin = game.t - this.cap / REC_HZ;
    let cut = 0; while (cut < this.events.length && this.events[cut].t < tMin) cut++;
    if (cut) this.events.splice(0, cut);
  }
  get tFirst() { return this.count ? this.tAbs[(this.head - this.count + this.cap) % this.cap] : 0; }
  get tLast() { return this.count ? this.tAbs[(this.head - 1 + this.cap) % this.cap] : 0; }
  // Index (im Ring) des Takts ≤ t und Anteil zum nächsten
  locate(t) {
    if (!this.count) return null;
    const t0 = this.tFirst, f = Math.max(0, Math.min(this.count - 1, (t - t0) * REC_HZ));
    const k = Math.floor(f), a = k >= this.count - 1 ? 0 : f - k;
    const i0 = (this.head - this.count + k + this.cap) % this.cap, i1 = (i0 + 1) % this.cap;
    return { i0, i1, a, t: this.tAbs[i0] + a / REC_HZ };
  }
  // Darstellungs-Zustand zur Spielzeit t (zwischen zwei Takten interpoliert) in out = {t, ball, players}. Die Spieler
  // haben dieselben Felder, die die Grafik am echten Spieler liest (avatars.js update/techPose, actors.js posePlayer).
  frameAt(t, out, P = null) {
    const L = this.locate(t);
    if (!L) return null;
    const B = this.buf, o0 = L.i0 * this.stride, o1 = L.i1 * this.stride, a = L.a;
    const lerp = (j) => B[o0 + j] + (B[o1 + j] - B[o0 + j]) * a;
    out.t = L.t;
    const ball = out.ball || (out.ball = { p: { x: 0, y: 0, z: 0 }, q: [1, 0, 0, 0], v: { x: 0, y: 0, z: 0 }, held: -1 });
    ball.p.x = lerp(1); ball.p.y = lerp(2); ball.p.z = lerp(3);
    // Drehlage: normalisierter Lerp (die Schritte je Takt sind klein); Vorzeichen angleichen
    let d = 0; for (let j = 0; j < 4; j++) d += B[o0 + 4 + j] * B[o1 + 4 + j];
    const s1 = d < 0 ? -a : a;
    let ql = 0; for (let j = 0; j < 4; j++) { ball.q[j] = B[o0 + 4 + j] * (1 - a) + B[o1 + 4 + j] * s1; ql += ball.q[j] ** 2; }
    ql = Math.sqrt(ql) || 1; for (let j = 0; j < 4; j++) ball.q[j] /= ql;
    ball.v.x = lerp(8); ball.v.y = lerp(9); ball.v.z = lerp(10); ball.held = B[o0 + 11];
    out.seite = B[o0 + 12] || 1; // W2: game.seite zur Zeit der Aufnahme (+1: Mannschaft 0 spielt nach +x)
    const net = ball.net || (ball.net = { depth: 0, x: 0, y: 0, z: 0, n: [0, 1, 0] });
    // Netz-Ausbeulung: zwischen zwei Takten am selben Netz mitwandern, sonst der nähere Takt mit Delle (bis 0.34.1 zählte immer der tiefere –
    // das Loch lag in der Wiederholung bis 17 cm neben dem echten)
    const d0 = B[o0 + 13] > 0, d1 = B[o1 + 13] > 0, eins = d0 && d1 && B[o0 + 17] === B[o1 + 17] && B[o0 + 18] === B[o1 + 18] && B[o0 + 19] === B[o1 + 19];
    const oN = d0 && (!d1 || a < 0.5) ? o0 : o1, nl = (j) => (eins ? lerp(j) : B[oN + j]);
    net.depth = lerp(13); net.x = nl(14); net.y = nl(15); net.z = nl(16);
    net.n[0] = B[oN + 17]; net.n[1] = B[oN + 18]; net.n[2] = B[oN + 19];
    const ps = out.players || (out.players = []);
    for (let k = 0; k < this.n; k++) {
      const q0 = o0 + HF + k * NPF, q1 = o1 + HF + k * NPF;
      const L2 = (j) => B[q0 + j] + (B[q1 + j] - B[q0 + j]) * a;
      const p = ps[k] || (ps[k] = { id: k, P, hand: { mode: 'none', t: 0, T: 0, dx: 1, dz: 0 }, air: null, fall: null, slide: null, ghost: true });
      p.P = P || p.P;
      p.x = L2(0); p.z = L2(1);
      let df = B[q1 + 2] - B[q0 + 2]; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI;
      p.face = B[q0 + 2] + df * a;
      p.speed = L2(3); p.vx = L2(4); p.vz = L2(5); p.kickT = B[q0 + 6] + a / REC_HZ; p.kickFoot = B[q0 + 7]; p.plant = L2(8); p.jumpY = L2(9);
      p.techT = B[q0 + 10] + a / REC_HZ; p.tech = TECHS[B[q0 + 11]] || '';
      p.hand.mode = HAND[B[q0 + 12]] || 'none'; p.hand.t = B[q0 + 13] + a / REC_HZ; p.hand.T = B[q0 + 14]; p.hand.dx = B[q0 + 15]; p.hand.dz = B[q0 + 16];
      if (B[q0 + 17]) {
        const ar = p._air || (p._air = {});
        ar.tech = TECHS[B[q0 + 17]]; ar.go = !!B[q0 + 18]; ar.t0 = out.t + B[q0 + 19] - a / REC_HZ; ar.tc = out.t + B[q0 + 20] - a / REC_HZ; ar.cy = B[q0 + 21];
        if (!ar.go) ar.t0 = null;
        p.air = ar;
      } else p.air = null;
      if (B[q0 + 22]) { const fl = p._fall || (p._fall = {}); fl.tech = TECHS[B[q0 + 22]]; fl.t = B[q0 + 23] + a / REC_HZ; fl.dur = B[q0 + 24]; fl.auf = 0.35 + 0.25 * ((P || p.P || {}).akroLiegen ?? 1); fl.cy = !B[q0 + 17] && B[q0 + 21] ? B[q0 + 21] : null; p.fall = fl; } else p.fall = null;
      if (B[q0 + 25]) { const sl = p._slide || (p._slide = {}); sl.phase = SLIDE[B[q0 + 25]]; sl.t = B[q0 + 26] + a / REC_HZ; p.slide = sl; } else p.slide = null;
      p.keeper = !!B[q0 + 27]; p.blick = B[q0 + 27] === 2 ? 1 : 0;
    }
    return out;
  }
  // n5: nächster Ballkontakt (Schuss/Pass/Luftball) eines Spielers in (t, t + fenster] mit Schussbein aus dem Takt danach –
  // die Wiederholung kennt die Zukunft, der Fuß darf schon vor dem Kontakt zum Ball greifen
  naechsterKick(player, t, fenster, out) {
    for (const e of this.events) {
      if ((e.type !== 'kick' && e.type !== 'air') || e.player !== player || e.t < t - 1e-6 || e.t > t + fenster) continue;
      const L = this.locate(e.t + 1.5 / REC_HZ);
      out = out || {};
      out.dt = e.t - t; out.x = e.x; out.y = e.y; out.z = e.z; out.tech = e.tech || ''; // n11: Technik → Körperteil der Schuss-IK
      out.fuss = L ? this.buf[L.i1 * this.stride + HF + player * NPF + 7] : 1;
      return out;
    }
    return null;
  }
  // n5: Ballmitte zur Spielzeit t, geglättet über ±halb s (Gauß, 9 Stützstellen) – auch nach vorn, die Zukunft liegt vor
  ballGlatt(t, halb, out) {
    out = out || { x: 0, y: 0, z: 0 };
    const B = this.buf, n = halb > 0 ? 9 : 1;
    let sx = 0, sy = 0, sz = 0, sw = 0;
    for (let k = 0; k < n; k++) {
      const u = n > 1 ? (k / (n - 1)) * 2 - 1 : 0, w = Math.exp(-u * u * 2);
      const L = this.locate(t + u * halb);
      if (!L) return out;
      const o = L.i0 * this.stride, o1 = L.i1 * this.stride, a = L.a;
      sx += w * (B[o + 1] + (B[o1 + 1] - B[o + 1]) * a); sy += w * (B[o + 2] + (B[o1 + 2] - B[o + 2]) * a); sz += w * (B[o + 3] + (B[o1 + 3] - B[o + 3]) * a); sw += w;
    }
    out.x = sx / sw; out.y = sy / sw; out.z = sz / sw;
    return out;
  }
  // n6: Lage und Blick eines Spielers zur Spielzeit t, geglättet über ±halb s (wie ballGlatt; Kamera auf den Schützen)
  spielerGlatt(k, t, halb, out) {
    out = out || { x: 0, z: 0, face: 0 };
    const B = this.buf, n = halb > 0 ? 7 : 1;
    let sx = 0, sz = 0, cx = 0, cz = 0, sw = 0;
    for (let j = 0; j < n; j++) {
      const u = n > 1 ? (j / (n - 1)) * 2 - 1 : 0, w = Math.exp(-u * u * 2);
      const L = this.locate(t + u * halb);
      if (!L) return out;
      const q = L.i0 * this.stride + HF + k * NPF, q1 = L.i1 * this.stride + HF + k * NPF, a = L.a;
      sx += w * (B[q] + (B[q1] - B[q]) * a); sz += w * (B[q + 1] + (B[q1 + 1] - B[q + 1]) * a);
      cx += w * Math.cos(B[q + 2]); cz += w * Math.sin(B[q + 2]); sw += w;
    }
    out.x = sx / sw; out.z = sz / sw; out.face = Math.atan2(cz, cx);
    return out;
  }
  // n6: steht der Spieler zur Spielzeit t (kein Luftball, kein Fallen/Hechten, keine Grätsche, nicht im Sprung)?
  aufrecht(k, t) {
    const L = this.locate(t);
    if (!L) return false;
    const B = this.buf, q = L.i0 * this.stride + HF + k * NPF;
    return !B[q + 17] && !B[q + 22] && !B[q + 25] && B[q + 9] < 0.12;
  }
  // Ballbahn der letzten `back` s bis t (für die Ballspur), höchstens n Punkte
  trail(t, back, n, out = []) {
    out.length = 0;
    for (let k = n - 1; k >= 0; k--) {
      const L = this.locate(t - back * k / (n - 1));
      if (!L) break;
      const o = L.i0 * this.stride, o1 = L.i1 * this.stride, B = this.buf, a = L.a;
      out.push([B[o + 1] + (B[o1 + 1] - B[o + 1]) * a, B[o + 2] + (B[o1 + 2] - B[o + 2]) * a, B[o + 3] + (B[o1 + 3] - B[o + 3]) * a]);
    }
    return out;
  }
}

// Ballkontakt des Torschusses: letztes Schuss-Ereignis (Schuss, Luftball, auch Pass/Klärung – manchmal fällt ein Tor
// aus einem Pass) des Torschützen vor dem Tor; ohne Schützen (Eigentor) der letzte Kontakt vor dem Tor überhaupt.
export function findContact(rec, goal) {
  const ev = rec.events, tg = goal.t;
  let any = null;
  for (let i = ev.length - 1; i >= 0; i--) {
    const e = ev[i];
    if (e.t > tg + 1e-6 || e.t < tg - 5) continue;
    const kick = e.type === 'kick' || e.type === 'air';
    if (!kick) continue;
    if (!any) any = e;
    if (goal.scorer >= 0 && e.player === goal.scorer) return e;
  }
  return any;
}

// Ablauf. opts: {aufbau: s Echtzeit vor dem Kontakt, maxReal: s gesamt}
export const REPLAY_SHOTS = { kontaktRate: 0.2, kontaktVor: 0.15, kontaktNach: 0.2, fanRate: 0.3, fanVor: 0.3, fanNach: 0.5, aufbau: 2.2, maxReal: 7.0,
  nochmalVor: 0.55, nochmalNach: 0.35, nochmalRate: 0.45,
  serieVor: 0.22, serieDanach: 0.3, serieRate: 0.35, serieNach: 0.8, serieAufbau: 1.2 }; // Peter 22.12.: zweiter Blick auf den Einschlag (~2 s zusätzlich)
// n5 Regie: Rampen in Spielzeit-s (abbremsen vor dem Zeitlupen-Abschnitt, beschleunigen danach), kürzester Flug-Abschnitt
// (kürzer → direkt in die Fan-Cam statt zwei Schnitten in 0,2 s), Glättungsfenster des Balls (±s Spielzeit; Zoom ohne: am
// Kontakt muss der Ball noch am Fuß im Bild sein, nicht schon dort, wo er gleich hinfliegt) und Feder (1/s)
// je Kamera
export const REGIE = { rampeLangsam: 0.15, rampeSchnell: 0.12, flugMin: 0.45, ballFenster: { tv: 0.7, zoom: 0, fan: 0.4, seite: 0.3, schulter: 0.2, gegen: 0.05, hintertor: 0.3, torkamera: 0.15, ecke: 0.3, drohne: 0.4, knall: 0 },
  feder: { tv: 2.5, zoom: 7, fan: 4, seite: 4, schulter: 5, gegen: 7, hintertor: 4, torkamera: 6, ecke: 4, drohne: 3.5, knall: 6 } };
const ss = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export class ReplayDirector {
  constructor(rec, goal, opts = {}) {
    const S = { ...REPLAY_SHOTS, ...opts };
    this.rec = rec; this.goal = goal; this.S = S; this.regie = opts.regie !== false;
    const e = findContact(rec, goal);
    // Kontakt mit Schussrichtung aus der Aufzeichnung (Luftball-Ereignisse haben keine Richtung)
    let c = null;
    if (e) {
      const f = rec.frameAt(e.t + 1 / 60, {});
      const v = f ? f.ball.v : { x: e.dx || 1, z: e.dz || 0 };
      c = { t: e.t, x: e.x, y: e.y, z: e.z, dx: v.x, dz: v.z, speed: e.speed || 0, tech: e.tech || '', player: e.player, type: e.type };
    }
    this.contact = c;
    if (goal.serie && goal.serie.length > 1 && this.regie) { this.serie(opts); return; }
    const tg = goal.t, tc = c ? c.t : tg - 0.5;
    const k0 = Math.max(rec.tFirst, tc - S.kontaktVor), k1 = Math.min(tg, tc + S.kontaktNach);
    let f0 = Math.max(k1, tg - S.fanVor);
    const f1 = Math.min(rec.tLast, tg + S.fanNach);
    if (this.regie && f0 - k1 < REGIE.flugMin) f0 = k1; // n5: zu kurzer Flug → gleich in die Fan-Cam
    // Aufbau so lang, dass alles in maxReal passt
    const fixed = (k1 - k0) / S.kontaktRate + (f0 - k1) + (f1 - f0) / S.fanRate;
    const aufbau = Math.max(0.8, Math.min(S.aufbau, S.maxReal - fixed));
    let a0 = Math.max(rec.tFirst, k0 - aufbau);
    this.segs = [
      { name: 'aufbau', t0: a0, t1: k0, rate: 1, cam: 'tv' },
      { name: 'kontakt', t0: k0, t1: k1, rate: S.kontaktRate, cam: 'zoom' },
      { name: 'flug', t0: k1, t1: f0, rate: 1, cam: 'tv' },
      { name: 'fancam', t0: f0, t1: f1, rate: S.fanRate, cam: opts.fancam === false ? 'tv' : 'fan' }, // n13: ohne Fan-Cam TV-Kamera in Zeitlupe
    ].filter((s) => s.t1 - s.t0 > 1e-3);
    this.seg = 0;
    this.realTotal = this.dauer();
    if (this.regie && this.segs.length && this.segs[0].name === 'aufbau' && this.realTotal > S.maxReal) {
      // Rampen kosten etwas Echtzeit → Aufbau entsprechend kürzen (Echtzeit-Tempo 1)
      this.segs[0].t0 = Math.min(this.segs[0].t1 - 0.3, this.segs[0].t0 + (this.realTotal - S.maxReal));
      this.realTotal = this.dauer();
    }
    // Peter 22.12.: wechselnde Kameras – opts.kameras = {ctx, merk, zweit, P}; danach der Einschlag noch einmal aus einem anderen Winkel
    // (Zeitsprung zurück: seg.sprung). Ohne opts.kameras Ablauf wie 0.19.2
    if (opts.kameras && this.regie && this.segs.length) {
      const K = opts.kameras;
      if (K.zweit !== false) {
        const n0 = Math.max(this.segs[0].t0, tg - S.nochmalVor), n1 = Math.min(rec.tLast, tg + S.nochmalNach);
        const N = K.nach; // Peter 25.12.: {druck, bis} – Explosion mit Druckwelle: statt des kurzen zweiten Blicks die ganze Explosion aus einer festen Kamera
        if (N && N.druck > 0 && rec.tLast > tg + 1) this.segs.push({ name: 'knall', t0: Math.max(this.segs[0].t0, tg - 0.3), t1: Math.min(rec.tLast, tg + N.bis), rate: 0.7, cam: 'knall', sprung: true });
        else if (n1 - n0 > 0.4) this.segs.push({ name: 'nochmal', t0: n0, t1: n1, rate: S.nochmalRate, cam: 'tv', sprung: true });
      }
      waehleKameras(rec, this.segs, { ...K.ctx, contact: c }, replayCamera, K.merk || {}, K.P || null);
      if (K.nach) { // sonst hält die letzte Einstellung weiter drauf (aus dem Tor heraus sähe man nur Rauch → feste Kamera)
        const l = this.segs[this.segs.length - 1], n1 = Math.min(rec.tLast, tg + K.nach.bis);
        if (l.name !== 'knall' && n1 - l.t1 > 0.2) this.segs.push({ name: 'nachhall', t0: l.t1, t1: n1, rate: 0.8, cam: l.cam === 'torkamera' || K.nach.druck > 0 ? 'knall' : l.cam });
      }
      this.realTotal = this.dauer();
    }
    this.seg = 0; this.t = this.segs.length ? this.segs[0].t0 : tg; this.real = 0; this.done = !this.segs.length; this.skipped = false;
    void a0;
  }
  // Peter 26.12.: „Mehrere aufeinanderfolgende Paraden als 1 Highlight“ – Aufbau bis zum ersten Schuss, dann die ganze Folge am Stück: jede
  // Parade und jeder Pfostentreffer in Zeitlupe, dazwischen normales Tempo, eine Kamera ohne Schnitt
  serie(opts) {
    const { rec, goal, S } = this, T = goal.serie, t1 = T[0].t, tn = T[T.length - 1].t, tor = new Set(T.filter((x) => x.szene === 'parade').map((x) => x.player));
    let k = null; // erster Schuss: letzter Kontakt vor der ersten Parade, der nicht vom Tormann ist
    for (const e of rec.events) if ((e.type === 'kick' || e.type === 'air') && e.t < t1 && e.t > t1 - 2 && !tor.has(e.player)) k = e;
    const f = k ? rec.frameAt(k.t + 1 / 60, {}) : null;
    this.contact = k ? { t: k.t, x: k.x, y: k.y, z: k.z, dx: f.ball.v.x, dz: f.ball.v.z, speed: k.speed || 0, tech: k.tech || '', player: k.player, type: k.type } : null;
    const tS = Math.max(rec.tFirst, Math.min(k ? k.t - 0.25 : t1 - 0.8, t1 - 0.5)), ende = Math.min(rec.tLast, tn + S.serieNach);
    const lang = []; // Zeitlupen-Fenster, dicht aufeinanderfolgende verschmelzen
    for (const x of T) { const a = Math.max(tS, x.t - S.serieVor), b = Math.min(ende, x.t + S.serieDanach), l = lang[lang.length - 1]; if (l && a - l[1] < 0.25) l[1] = b; else lang.push([a, b]); }
    const folge = []; let t = tS;
    for (const [a, b] of lang) { if (a - t > 1e-3) folge.push({ name: 'flug', t0: t, t1: a, rate: 1 }); folge.push({ name: 'parade', t0: a, t1: b, rate: S.serieRate }); t = b; }
    if (ende - t > 1e-3) folge.push({ name: 'nachlauf', t0: t, t1: ende, rate: 1 });
    const auf = { name: 'aufbau', t0: Math.max(rec.tFirst, tS - S.serieAufbau), t1: tS, rate: 1, cam: 'tv' }, ganz = { name: 'serie', t0: tS, t1: ende, cam: 'tv' };
    const segs = auf.t1 - auf.t0 > 0.3 ? [auf] : (folge[0].t0 = ganz.t0 = auf.t0, []);
    if (opts.kameras) waehleKameras(rec, [...segs, ganz], { ...opts.kameras.ctx, contact: this.contact }, replayCamera, opts.kameras.merk || {}, opts.kameras.P || null);
    for (const s of folge) s.cam = ganz.cam;
    this.segs = [...segs, ...folge]; this.gut = ganz.gut; this.seg = 0; this.realTotal = this.dauer(); this.t = this.segs[0].t0; this.real = 0; this.done = false; this.skipped = false;
  }
  // Abspieltempo zur Spielzeit t. n5 Regie: stetig – vor einem langsameren Abschnitt abbremsen, nach einem langsameren
  // beschleunigen (Rampen REGIE.rampeLangsam/-Schnell, weich), die Zeitlupen-Abschnitte selbst bleiben ganz langsam
  // (nach einem Zeitsprung liegt dieselbe Spielzeit in zwei Abschnitten → es zählt der laufende, i = Abschnitt)
  rateAt(t, i = null) {
    const S = this.segs; if (!S.length) return 1;
    if (i == null) {
      i = 0;
      if (S.some((s, k) => s.sprung && k <= this.seg)) i = Math.min(this.seg, S.length - 1);
      else while (i < S.length - 1 && t >= S[i].t1 && !S[i + 1].sprung) i++;
    }
    const s = S[i]; let r = s.rate;
    if (!this.regie) return r;
    const nx = S[i + 1] && !S[i + 1].sprung ? S[i + 1] : null, pv = s.sprung ? null : S[i - 1];
    if (nx && nx.rate < s.rate) { const w = Math.min(REGIE.rampeLangsam, s.t1 - s.t0), u = (t - (s.t1 - w)) / w; if (u > 0) r = Math.min(r, s.rate + (nx.rate - s.rate) * ss(u)); }
    if (pv && pv.rate < s.rate) { const w = Math.min(REGIE.rampeSchnell, s.t1 - s.t0), u = (t - s.t0) / w; if (u < 1) r = Math.min(r, pv.rate + (s.rate - pv.rate) * ss(u)); }
    return r;
  }
  dauer() {
    if (!this.segs.length) return 0;
    if (!this.regie) return this.segs.reduce((a, s) => a + (s.t1 - s.t0) / s.rate, 0);
    const h = 1 / 600;
    let real = 0;
    this.segs.forEach((s, i) => { for (let t = s.t0; t < s.t1 - 1e-9; t += h) { const w = Math.min(h, s.t1 - t); real += w / this.rateAt(t + w / 2, i); } });
    return real;
  }
  get phase() { return this.done ? 'ende' : this.segs[this.seg].name; }
  get cur() { return this.segs[Math.min(this.seg, this.segs.length - 1)]; }
  // Echtzeit dt weiter → aktuelle Spielzeit der Wiederholung
  update(dt) {
    if (this.done) return this.t;
    this.real += dt;
    let rem = dt;
    if (this.regie) {
      // n5: Tempo stetig (rateAt), in kleinen Schritten integriert
      while (rem > 1e-9 && !this.done) {
        const h = Math.min(rem, 1 / 240); rem -= h;
        this.t += h * this.rateAt(this.t);
        while (!this.done && this.t >= this.segs[this.seg].t1 - 1e-9) {
          this.seg++;
          if (this.seg >= this.segs.length) { this.done = true; this.t = this.segs[this.segs.length - 1].t1; }
          else if (this.segs[this.seg].sprung) this.t = this.segs[this.seg].t0;
        }
      }
      return this.t;
    }
    while (rem > 0 && !this.done) {
      const s = this.segs[this.seg], need = (s.t1 - this.t) / s.rate;
      if (rem < need) { this.t += rem * s.rate; rem = 0; }
      else { rem -= need; this.t = s.t1; this.seg++; if (this.seg >= this.segs.length) this.done = true; }
    }
    return this.t;
  }
  skip() { this.done = true; this.skipped = true; }
  // Anteil 0…1 im laufenden Abschnitt
  segFrac() { const s = this.cur; return Math.max(0, Math.min(1, (this.t - s.t0) / Math.max(1e-6, s.t1 - s.t0))); }
}

// ---------------- Kameras (reine Rechnung) ----------------
// mode 'hoch' | 'quer'; cage aus world.js; f = Zustand (frameAt), c = Kontakt, goal = {side: ±1}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// n14 (Peter 13.11.: „Wiederholungen sind noch weiter herausgezoomt“): über replayweit 2 (0.10.0) rücken alle übrigen Replay-Kameras
// (TV, Fan-Cam, Fan-Edit-Einstellungen) vom Blickpunkt weg – Abstand × 1 + (weit − 2)/6 (3,5 → × 1,25; mit × 1,5 waren die Tiere in der TV-Totale am Handy winzig), Öffnungswinkel × 1 + 0,1·(weit − 2)/1,5,
// nie tiefer als vorher und nicht ins Unendliche (bis 12 bzw. 16 m hinter Bande/Netz). Zoom/Makro wachsen schon selbst mit weit (Abstand × weit).
// Torwart-Sicht (im Tor) und Netz-Kamera (direkt hinter dem Netz) bleiben – sonst wäre das Netz bzw. der Tormann nicht mehr im Vordergrund.
const WEIT_FIX = new Set(['zoom', 'makro', 'keeper', 'netz', ...NEUE_KAMERAS]); // (neue Kameras stehen schon im Abstand von 0.11)
export function weiterWeg(cam, kind, ctx) {
  const W = ctx.weit || 1;
  if (!(W > 2) || WEIT_FIX.has(kind) || !ctx.cage) return cam;
  const kD = 1 + (W - 2) / 6, kF = 1 + 0.1 * (W - 2) / 1.5, cage = ctx.cage;
  const p = cam.pos, l = cam.look;
  const pos = [l[0] + (p[0] - l[0]) * kD, Math.max(p[1], l[1] + (p[1] - l[1]) * kD), l[2] + (p[2] - l[2]) * kD];
  pos[0] = clamp(pos[0], -cage.hx - 12, cage.hx + 12); pos[2] = clamp(pos[2], -cage.hz - 16, cage.hz + 16);
  return { ...cam, pos, fov: Math.min(80, cam.fov * kF) };
}
export function replayCamera(kind, f, ctx) { return weiterWeg(replayCamera0(kind, f, ctx), kind, ctx); }
function replayCamera0(kind, f, ctx) {
  const { cage, mode, contact: c, goal, time } = ctx;
  const b = f.ball.p, hoch = mode === 'hoch';
  const neu = perspektive(kind, f, ctx); if (neu) return neu;
  if (kind === 'zoom' && c) {
    // Extremer Zoom auf Fuß und Ball: seitlich zur Schussrichtung, knapp über dem Boden, langsames Kreisen; nach dem
    // Kontakt zieht die Kamera mit dem Ball mit (Blick zwischen Kontaktpunkt und Ball, etwas weiter weg)
    const dl = Math.hypot(c.dx || 1, c.dz || 0) || 1, ux = (c.dx || 1) / dl, uz = (c.dz || 0) / dl;
    const sd = ctx.side || 1, orbit = 0.35 * (ctx.frac - 0.5);
    const ca = Math.cos(orbit), sa = Math.sin(orbit);
    const nx = -uz * sd, nz = ux * sd; // quer zur Schussrichtung
    const ox = nx * ca - ux * sa, oz = nz * ca - uz * sa;
    const run = Math.max(0, (b.x - c.x) * ux + (b.z - c.z) * uz); // Weg des Balls seit dem Kontakt
    // n13: ctx.weit × Abstand (Standard 2, 1 = 0.9.1), Blick etwas höher (Körpermitte), Winkel etwas weiter – Schütze ganz im Bild
    const W = Math.max(0.5, ctx.weit || 1), wu = clamp(W - 1, 0, 1.5);
    const fx = c.x + ux * (0.1 + run * 0.55), fz = c.z + uz * (0.1 + run * 0.55), fy = Math.max(0.2, c.y + (b.y - c.y) * 0.5) + 0.35 * Math.min(1, wu);
    if (hoch) { // Hochformat: knapp hinter und neben dem Schützen, Blick über den Fuß dem Ball nach in die Tiefe
      const lx = c.x + ux * (0.6 + run * 0.85), lz = c.z + uz * (0.6 + run * 0.85);
      return { pos: [c.x - ux * 1.5 * W + nx * 0.45 * W, Math.max(0.35, c.y + 0.3) + 0.5 * wu, c.z - uz * 1.5 * W + nz * 0.45 * W], look: [lx, Math.max(0.15, c.y + (b.y - c.y) * 0.8), lz], fov: 42 * (1 + 0.1 * wu) };
    }
    const D = (2.0 + run * 0.45) * W, h = Math.max(0.3, fy + 0.18);
    return { pos: [fx + ox * D, h, fz + oz * D], look: [fx, fy, fz], fov: 22 * (1 + 0.25 * wu) };
  }
  if (kind === 'fan') {
    // Fan-Cam: Handkamera außerhalb des Käfigs schräg hinter dem Tor auf Zuschauerhöhe, Blick durch Netz und Zaun
    const sx = goal.side, gx = sx * cage.hx;
    const zs = c && c.z < 0 ? 1 : -1; // von der Seite gegenüber dem Schützen: Ball fliegt auf die Kamera zu
    const px = gx + sx * (cage.gD + 2.6), pz = zs * (cage.gw + 1.6), py = ctx.fanH || 1.65; // n2 (?schoen=-replaykam): fanH 2,25 m = Blick über die Bande
    const wa = ctx.calm ? 0.2 : 1; // Deko: „Bewegung reduzieren“ → kaum Wackeln
    const w = (s, k) => (Math.sin(time * s + k) * 0.5 + Math.sin(time * s * 2.3 + k * 1.7) * 0.25) * wa; // Wackeln
    const lx = clamp(b.x, gx - sx * 6, gx + sx * 0.6), lz = clamp(b.z, -cage.gw - 1, cage.gw + 1);
    return { pos: [px + w(1.9, 0.3) * 0.05, py + w(2.6, 1.1) * 0.05, pz + w(1.4, 2.2) * 0.05],
      look: [lx * 0.7 + gx * 0.3 + w(2.2, 0.7) * 0.12, clamp(b.y, 0.4, 1.8) * 0.7 + 0.3, lz * 0.8 + w(1.7, 2.9) * 0.1], fov: hoch ? 62 : 44 };
  }
  // TV-Kamera: von der Längsseite erhöht, folgt dem Ball (hoch: vom Tor her über das Feld)
  if (hoch) {
    const gx = goal.side * cage.hx;
    return { pos: [gx + goal.side * 3.5, 7.5, clamp(b.z * 0.4, -3, 3)], look: [b.x, 0.6, b.z * 0.8], fov: 58 };
  }
  return { pos: [clamp(b.x * 0.85, -cage.hx, cage.hx), 6.2, cage.hz + 8.5], look: [b.x, 0.7, b.z * 0.6], fov: 32 };
}

// n5 Kamera-Regie: Kamera der Abschnitte (replayCamera) mit vorausschauend geglättetem Ball (REGIE.ballFenster) und einer
// kritisch gedämpften Feder auf Lage und Blickpunkt (REGIE.feder) – nur ein Kamerawechsel ist ein harter Schnitt. Die Feder
// läuft einem gleichmäßig bewegten Ziel um 2/w s hinterher; deshalb bekommt sie den Ball um genau diese Zeit (× Tempo)
// vorgezogen – die Aufzeichnung kennt die Zukunft, die Kamera hat dann keinen Nachlauf.
// regie = false: Kamera hängt wie in Nacht 2d jedes Bild direkt am Ball.
export class ReplayKamera {
  constructor(rec, regie = true) {
    this.rec = rec; this.regie = regie; this.kind = null; this.schnitte = 0;
    this.pos = [0, 0, 0]; this.vp = [0, 0, 0]; this.look = [0, 0, 0]; this.vl = [0, 0, 0];
    this._b = { x: 0, y: 0, z: 0 }; this._f = { t: 0, ball: { p: this._b, v: null } };
  }
  bild(kind, f, ctx, dt, rate = 1) {
    let src = f;
    if (this.regie) {
      const vor = (2 / (REGIE.feder[kind] || 8)) * rate;
      this.rec.ballGlatt(f.t + vor, REGIE.ballFenster[kind] || 0, this._b);
      this._f.t = f.t; this._f.ball.v = f.ball.v; src = this._f;
    }
    const c = replayCamera(kind, src, ctx);
    const schnitt = kind !== this.kind;
    if (schnitt) { this.kind = kind; this.schnitte++; }
    if (!this.regie || schnitt) {
      for (let i = 0; i < 3; i++) { this.pos[i] = c.pos[i]; this.look[i] = c.look[i]; this.vp[i] = this.vl[i] = 0; }
      if (this.regie) {
        // Nach dem Schnitt gleich eingeschwungen beginnen: Lage beim Ball von JETZT, Geschwindigkeit wie der Ball. (Vorher stand die Kamera
        // beim Ball von f.t + vor, bei tv 0,8 s voraus, und der Ball lag am Anfang des Aufbaus teils außerhalb des Bildes.)
        const h = 0.05, F = REGIE.ballFenster[kind] || 0;
        this.rec.ballGlatt(f.t, F, this._b); const a = replayCamera(kind, src, ctx), ap = [...a.pos], al = [...a.look];
        this.rec.ballGlatt(f.t + h, F, this._b); const b = replayCamera(kind, src, ctx);
        for (let i = 0; i < 3; i++) {
          this.pos[i] = ap[i]; this.look[i] = al[i];
          this.vp[i] = (b.pos[i] - ap[i]) / h * rate; this.vl[i] = (b.look[i] - al[i]) / h * rate;
        }
      }
    } else if (dt > 0) {
      const w = REGIE.feder[kind] || 8;
      federKritVek(this.pos, this.vp, c.pos, dt, w); federKritVek(this.look, this.vl, c.look, dt, w);
    }
    return { pos: this.pos, look: this.look, fov: c.fov, schnitt };
  }
}
