// Sonderregeln (Spielspaß n2, Peter 28.11.2026: „alles umsetzen“ – Ideen aus der Spielspaß-Prüfung n1). Ohne DOM, nur im
// echten Spiel (Game mit opts.sonder; Training/Challenges/Node-Tests ohne opts.sonder bleiben unverändert). Physik und
// Ballgefühl ändern sich nicht, nur die Wertung (Tor zählt 1 oder 2) und – beim Aufholen – die Stärke der blauen Bots.
//
//  • Bonus-Stern (D1 „Entscheidung in der ersten Minute“, ?stern=0): ab sternT0 s Spielzeit schwebt alle sternAbst s für
//    sternDauer s ein goldener Stern in der Hälfte vor dem Tor, auf das Orange spielt (W2: nach dem Seitenwechsel die andere Hälfte). Wer den Ball hindurchführt oder -spielt
//    (letzte Berührung), dessen nächstes Tor binnen sternBonus s zählt doppelt. Umweg zum Stern = Risiko (Ball verlieren,
//    Zeit) gegen Belohnung. Ersatz für die Idee „Wagnis-Schuss durch langes Halten“: Peters Vorgabe „keine Drück-Dauer-
//    Steuerung“ und „aus dem Mittelfeld Flanke statt Schuss“ (n17) schließen Halten und Fernschuss-Wahl aus.
// Stand 02.12. abends (Peter): Bonus-Stern standardmäßig aus (stern 0); Goldener Ball nur noch in den letzten goldEnde = 30 s der zweiten
// Halbzeit bis zum Abpfiff, keine Karten zur Mitte der Halbzeiten, kein „Bandentor ×2“ (goldEnde 0 = Karten wie unten beschrieben).
//  • Regel-Karten (D2 „Neues alle 1–2 min“, ?regelkarten=0): zur Hälfte jeder Halbzeit „Goldener Ball“ (goldDauer s lang zählt
//    jedes Tor doppelt), mit Beginn der 2. Halbzeit „Bandentore zählen doppelt“ (bis zur Hälfte der 2. Halbzeit).
//  • Aufholen (Balance für Einsteiger, ?aufholen=0): liegt Orange (Mensch) mit 2 Toren hinten, spielen die blauen Bots eine
//    halbe Stufe schwächer, ab 3 Toren eine ganze (Stufe −1, mind. 1), und Tore von Blau zählen dann nie doppelt. Läuft
//    Orange wieder heran, kehrt die Stufe zurück.
// Höchstens 2 Punkte je Tor (Gründe werden nur aufgezählt). Zufall: eigener Strom (nicht game.rng → Bots/Physik unberührt).
import { Rng } from './rng.js';
import { LEVELS, keeperLevel } from './bots.js';

const mischen = (a, b, f) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * f : a[k]; return o; };

export class Sonderregeln {
  constructor(game) {
    const P = game.P;
    this.g = game; this.P = P;
    this.rng = new Rng('sonder-' + game.seed);
    this.halfLen = game.rules.halfLen;
    // Zeiten wachsen mit der Halbzeitlänge (Bezug 2 min; W2: Standard jetzt 1,5 min → alles drei Viertel; ?dauer=0.5 → ein Viertel)
    this.k = this.halfLen / 120;
    this.stern = null;            // {x, z, bis} sichtbarer Stern
    this.sternNext = P.stern ? P.sternT0 * this.k : Infinity;
    this.bonus = [null, null];    // je Mannschaft {bis} – nächstes Tor zählt doppelt
    this.gold = null;             // {bis} Goldener Ball
    this.bande = null;            // {bis} Bandentore doppelt
    // Peter 02.12. (goldEnde): Goldener Ball nur in den letzten goldEnde Sekunden der zweiten Halbzeit, bis zum Abpfiff (frühestens ab
    // deren Beginn); keine Karte zur Mitte der Halbzeiten, kein „Bandentor doppelt“. goldEnde 0 = Karten wie bis 0.16.1
    this.karten = !P.regelkarten ? [] : P.goldEnde > 0 ? [
      { t: Math.max(this.halfLen, 2 * this.halfLen - P.goldEnde), id: 'gold', bis: 2 * this.halfLen },
    ] : [
      { t: this.halfLen * 0.5, id: 'gold' },
      { t: this.halfLen, id: 'bande' },
      { t: this.halfLen * 1.5, id: 'gold' },
    ];
    this.kick = null;             // letzter Schuss/Pass {team, bande}
    this.aufholStufe = 0;         // 0 | 0,5 | 1 (Stufen, die Blau schwächer spielt)
    this.baseL = game.bots ? game.bots.L[1] : null;
    this.baseK = game.bots ? game.bots.K[1] : null;
    this.stats = { sterne: 0, sterneGeholt: 0, karten: 0, doppel: 0 };
  }

  // Spielzeit (gespielt, ohne Pausen)
  get clock() { return this.g.rules.clock; }

  update() {
    const g = this.g, R = g.rules, P = this.P, b = g.ball, ev = g.events, c = this.clock;
    // Schuss/Pass und Bandenkontakte seit dem letzten Schuss
    for (const e of ev) {
      if (e.type === 'kick' && e.player != null && e.player >= 0) this.kick = { team: g.players[e.player].team, bande: false };
      else if (e.type === 'board' && this.kick) this.kick.bande = true;
    }
    if (R.phase === 'end' && (this.stern || this.gold || this.bande || this.bonus[0] || this.bonus[1])) { this.stern = this.gold = this.bande = null; this.bonus = [null, null]; } // Abpfiff: nichts mehr anzeigen
    if (R.phase !== 'play' && R.phase !== 'kickoff') { this.aufholen(); return; }
    // Regel-Karten
    while (this.karten.length && c >= this.karten[0].t) {
      const k = this.karten.shift();
      if (k.id === 'gold') this.gold = { bis: k.bis ?? c + P.goldDauer * this.k };
      else this.bande = { bis: this.halfLen * 1.5 };
      this.stats.karten++;
      ev.push({ type: 'regel', id: k.id, bis: k.id === 'gold' ? this.gold.bis : this.bande.bis });
    }
    if (this.gold && c >= this.gold.bis) { this.gold = null; ev.push({ type: 'regelende', id: 'gold' }); }
    if (this.bande && c >= this.bande.bis) { this.bande = null; ev.push({ type: 'regelende', id: 'bande' }); }
    for (let t = 0; t < 2; t++) if (this.bonus[t] && c >= this.bonus[t].bis) { this.bonus[t] = null; ev.push({ type: 'sternende', team: t }); }
    // Bonus-Stern
    if (!this.stern && c >= this.sternNext) {
      // (W2: vor dem Tor, auf das Orange spielt – nach dem Seitenwechsel die andere Hälfte, um 180° gedreht: · seite)
      const hx = g.cage.hx, hz = g.cage.hz, s = g.seite;
      const x = s * hx * (0.15 + 0.35 * this.rng.next()), z = s * (hz - 2.5) * 0.7 * (2 * this.rng.next() - 1);
      this.stern = { x, z, bis: c + P.sternDauer * this.k };
      this.sternNext = Infinity; this.stats.sterne++;
      ev.push({ type: 'stern', x, z, bis: this.stern.bis });
    }
    if (this.stern) {
      const s = this.stern, dx = b.p.x - s.x, dz = b.p.z - s.z;
      if (b.held < 0 && b.p.y < 1.4 && dx * dx + dz * dz < P.sternR * P.sternR && g.lastTouch >= 0) {
        const team = g.players[g.lastTouch].team;
        this.bonus[team] = { bis: c + P.sternBonus * this.k };
        this.stern = null; this.sternNext = c + P.sternAbst * this.k; this.stats.sterneGeholt++;
        ev.push({ type: 'sterngeholt', team, player: g.lastTouch, x: s.x, z: s.z, bis: this.bonus[team].bis });
      } else if (c >= s.bis) {
        this.stern = null; this.sternNext = c + P.sternAbst * this.k * 0.5;
        ev.push({ type: 'sternweg', x: s.x, z: s.z });
      }
    }
    this.aufholen();
  }

  // W2: Seitenwechsel zur Halbzeit (rules.post) – ein sichtbarer Stern dreht mit dem Feld und bleibt vor dem Tor, auf das Orange spielt
  seitenwechsel() {
    const s = this.stern;
    if (s) { s.x = -s.x; s.z = -s.z; }
  }

  // Punkte für ein Tor von `team` (vor dem Hochzählen gerufen) + Gründe; verbraucht den Stern-Bonus
  punkte(team) {
    const gruende = [];
    if (this.bonus[team]) { gruende.push('stern'); this.bonus[team] = null; }
    if (this.gold) gruende.push('gold');
    if (this.bande && this.kick && this.kick.team === team && this.kick.bande) gruende.push('bande');
    // Aufholen: liegt Orange (Mensch) schon 2 Tore hinten, zählen Tore von Blau nur einfach (kein Davonziehen durch Doppeltore)
    const schutz = team === 1 && this.P.aufholen && this.g.human >= 0 && this.g.score[1] - this.g.score[0] >= 2;
    const pts = gruende.length && !schutz ? 2 : 1;
    if (pts > 1) this.stats.doppel++;
    return { pts, gruende };
  }

  // Blau schwächer, solange Orange hinten liegt (nur, wenn ein Mensch Orange spielt)
  aufholen() {
    const g = this.g, bots = g.bots;
    if (!this.P.aufholen || !bots || !this.baseL || g.human < 0) return;
    const d = g.score[1] - g.score[0];
    const st = d >= 3 ? 1 : d >= 2 ? 0.6 : 0;
    if (st === this.aufholStufe) return;
    this.aufholStufe = st;
    const lv = Math.max(1, Math.round(this.baseLevel()) );
    const ziel = Math.max(1, lv - 1);
    bots.L[1] = st ? mischen(this.baseL, LEVELS[ziel], st) : this.baseL;
    bots.K[1] = st ? mischen(this.baseK, keeperLevel(g.P, lv - st), 1) : this.baseK;
    g.events.push({ type: 'aufholen', stufe: st });
  }
  baseLevel() { for (const k of [1, 2, 3]) if (LEVELS[k] === this.baseL) return k; return 2; }

  view() {
    const c = this.clock;
    return {
      stern: this.stern ? { x: this.stern.x, z: this.stern.z, rest: this.stern.bis - c } : null,
      bonus: this.bonus.map((b) => (b ? b.bis - c : 0)),
      gold: this.gold ? this.gold.bis - c : 0,
      bande: this.bande ? this.bande.bis - c : 0,
      aufhol: this.aufholStufe,
    };
  }
}
