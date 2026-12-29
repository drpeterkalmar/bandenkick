// Peter 29.12.2026: „schau dass die Spielfiguren auch wirklich den Ball berühren, manchmal ist der Kopf oder der Fuß meterweit daneben beim Schuss
// oder Pass“. Live erfährt die Figur vom Kick erst im Kontakt-Takt – bis der Fuß dort ist, war der Ball schon weg (gemessen: 87 % der Kicks über
// 10 cm daneben, bis 1,15 m, tests/node/kontakt_probe.mjs). Nur Bild, die Simulation bleibt bitgleich: Der GEZEICHNETE Ball bleibt WARTE s am
// Kontaktpunkt (das Bein greift sofort hin), rückt den Rest der Lücke zum Körperteil und holt die Bahn danach in AUF s ein. ?ballKontakt=0 = aus
import { TRICKBILD, SICHT, trickBall } from './trickbild.js';
export const WARTE = 0.05, WARTE_MAX = 0.12, AUF = 0.1, ZUG_MAX = 0.8;
const ss = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export class BallBild {
  constructor() { this.k = null; this.T = null; this.bild = 1 / 60; this.tBild = null; this.kontaktAn = this.trickAn = true; this.o = { x: 0, y: 0, z: 0, dt: 0, dauer: WARTE, tech: '', fuss: 1, rate: 1, live: true }; this.aus = [0, 0, 0]; }
  weg() { this.k = this.T = null; }
  // Ereignisse des Takts: ein Kick setzt den Kontakt (der letzte zählt)
  ereignisse(ev, game) {
    for (const e of ev) {
      if (e.type === 'skill' && this.trickAn && (e.ok || !TRICKBILD[e.id]?.hoch) /* der misslungene Regenbogen bleibt am Boden */ && TRICKBILD[e.id]) { const p = game.players[e.player], s = p.skill2; this.T = { id: e.id, p, t0: game.t, dur: TRICKBILD[e.id].dur || Math.max(SICHT, p.skillDur || 0), seite: (s && s.seite) || (e.player % 2 ? 1 : -1), /* misslungen: skill2 ist schon weg, die Fußarbeit ist trotzdem zu sehen */ dreh: !!(s && s.dreh), u: 0, w: 0, x: p.x, z: p.z, fx: 1, fz: 0, ab: 0 }; }
      const T = this.T; if (T && !T.ab && (e.type === 'kick' || ((e.type === 'touch' || e.type === 'tackle') && e.player !== T.p.id))) { T.ab = game.t; T.grund = e.type; } // Kick oder Gegner: Trick endet
      if (e.type === 'kick' && this.kontaktAn && e.x != null && e.player >= 0) this.k = { id: e.player, t: game.t, warte: Math.max(WARTE, Math.min(WARTE_MAX, this.bild > 0.02 ? this.bild * 3 : 0)), /* langsames Handy: etwa drei Bilder am Ball */ p: [e.x, e.y, e.z], c: T && T.w > 0.05 && T.p.id === e.player ? [...this.aus] : [e.x, e.y, e.z], tech: e.tech || '', fuss: game.players[e.player].kickFoot > 0 ? 1 : -1 };
      else if (e.type === 'restart' || e.type === 'halftime') this.weg();
    }
  }
  // gezeichnete Lage des Balls; wahr = [x, y, z] aus der Simulation (interpoliert), t = gezeichnete Spielzeit
  lage(wahr, t) {
    if (this.tBild !== null && t > this.tBild) this.bild += (Math.min(0.1, t - this.tBild) - this.bild) * 0.3; // Spielzeit je gezeichnetem Bild
    this.tBild = t;
    const k = this.k, a = this.aus; a[0] = wahr[0]; a[1] = wahr[1]; a[2] = wahr[2];
    if (!k) return this.trick(t, a);
    const s = t - k.t;
    if (s >= k.warte + AUF || s < -0.05 || Math.hypot(wahr[0] - k.p[0], wahr[1] - k.p[1], wahr[2] - k.p[2]) > 9) { this.k = null; return a; }
    const w = ss((s - k.warte) / AUF);
    for (let i = 0; i < 3; i++) a[i] = k.c[i] + (wahr[i] - k.c[i]) * w;
    return a;
  }
  // laufender Trick: x/z = gezeichnete Lage der Figur setzt trickLage (main.js), Gewicht weich ein und aus
  trick(t, a) {
    const T = this.T; if (!T) return a;
    const s = t - T.t0, p = T.p; T.u = Math.max(0, Math.min(1, s / T.dur));
    if (!T.ab && ((a[1] > 0.6 && !TRICKBILD[T.id].hoch) || p.air || p.slide || p.fall || p.stumbleT > 0 || (p.hand && p.hand.mode !== 'none') || Math.hypot(a[0] - p.x, a[2] - p.z) > (TRICKBILD[T.id].hoch ? 3 : 1.7))) { T.ab = t; T.grund = 'lage'; }
    const raus = T.ab ? 1 - ss((t - T.ab) / 0.1) : 1;
    if (s >= T.dur || s < -0.05 || raus <= 0) { this.T = null; return a; }
    T.w = ss(T.u / 0.16) * (1 - ss((T.u - 0.8) / 0.2)) * raus;
    const v = Math.hypot(p.vx, p.vz), r = T.dreh && v > 0.5 ? Math.atan2(p.vz, p.vx) : p.face; T.fx = Math.cos(r); T.fz = Math.sin(r);
    return trickBall(T, [a[0], a[1], a[2]], a);
  }
  trickLage(x, z) { if (this.T) { this.T.x = x; this.T.z = z; } }
  trickVon(id) { return this.T && !this.k && this.T.p.id === id && this.T.w > 0.01 ? this.T : null; }
  // für die Figur: Kontakt steht bevor (dt s bis der gezeichnete Ball losfliegt) oder null
  kontakt(id, t) {
    const k = this.k, s = k ? t - k.t : 9; if (!k || k.id !== id || s >= k.warte) return null;
    const o = this.o; o.x = k.c[0]; o.y = k.c[1]; o.z = k.c[2]; o.dt = Math.max(0, k.warte - Math.max(0, s)); o.dauer = k.warte; o.tech = k.tech; o.fuss = k.fuss; return o;
  }
  // Rest der Lücke (Vektor Balloberfläche → Körperteil, nach der Fuß-IK): der gezeichnete Ball rückt höchstens ZUG_MAX hin
  rest(id, v) {
    const k = this.k; if (!k || k.id !== id || !v) return;
    let d = [k.c[0] + v[0] - k.p[0], k.c[1] + v[1] - k.p[1], k.c[2] + v[2] - k.p[2]]; const l = Math.hypot(...d); if (l > ZUG_MAX) d = d.map((x) => x * ZUG_MAX / l);
    for (let i = 0; i < 3; i++) k.c[i] = k.p[i] + d[i]; k.c[1] = Math.max(0.11, k.c[1]);
  }
}
