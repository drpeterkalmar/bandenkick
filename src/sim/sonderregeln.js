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
//  • W2012 geheimer Gold-Boost (Peter 20.12., ?goldBoost=0): im Goldenen Ball spielt die Mannschaft mit weniger Toren unsichtbar stärker
//    (Tempo, Ballmagnet, Schuss, Tormann des Gegners) – goldBoost()/gbFaktor() unten, Regler in params.js. Ändert als einzige Regel hier
//    das Spiel selbst (ab dem ersten Rückstand, über beide Halbzeiten steigend, voll in der Gold-Zeit; ohne Boost sind alle Faktoren genau 1).
// Höchstens 2 Punkte je Tor (Gründe werden nur aufgezählt). Zufall: eigener Strom (nicht game.rng → Bots/Physik unberührt).
import { Rng } from './rng.js';
import { LEVELS, feldLevel, keeperLevel } from './bots.js';

const mischen = (a, b, f) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * f : a[k]; return o; };

export class Sonderregeln {
  constructor(game) {
    const P = game.P;
    this.g = game; this.P = P;
    this.rng = new Rng('sonder-' + game.seed);
    this.halfLen = game.rules.halfLen;
    // Zeiten wachsen mit der Halbzeitlänge (Bezug 2 min; Standard seit 31.12. 1 min → alles die Hälfte; ?dauer=0.5 → ein Viertel)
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
    this.mild = false;            // Boost ohne sichtbares Extra (params.js boostMild), unten nach baseL gesetzt
    this.aufholStufe = 0;         // 0 | 0,5 | 1 (Stufen, die Blau schwächer spielt)
    this.baseL = game.bots ? game.bots.L[1] : null;
    this.baseK = game.bots ? game.bots.K[1] : null;
    this.mild = P.boostMild > 0 && this.baseLevel() >= P.boostMild;
    this.stats = { sterne: 0, sterneGeholt: 0, karten: 0, doppel: 0, gbWechsel: 0, sonntag: [0, 0], sonntagTor: [0, 0] };
    this.gb = [0, 0];             // W2012 geheimer Gold-Boost: Stärke je Mannschaft 0…1 (geglättet)
    this.gbZiel = -1;             // Mannschaft, die gerade geboostet wird (−1: niemand)
    this.so = [{ ab: Infinity, d: 0 }, { ab: Infinity, d: 0 }]; this.soRng = new Rng('sonntag-' + game.seed); this.soLetzt = null; // Sonntagsschuss (26.12.)
    this.gbLetzt = -1;            // zuletzt geboostete Mannschaft (für die Zählung „Boost wechselt“)
  }

  // W2012 (Peter 20.12., params.js goldBoost): geheimer Aufhol-Boost im Goldenen Ball. Ziel = Mannschaft mit weniger Toren (angezeigter
  // Stand, Doppeltore doppelt), Gleichstand/kein Goldener Ball/Golden Goal → niemand. Nach jedem Tor sofort neu bestimmt; die Stärke folgt
  // mit goldBoostGlatt s Zeitkonstante (kein Ruck), bei Gleichstand blendet sie im Torjubel aus. Kein game.rng → Bots/Physik sonst gleich.
  // Peter 25.12.: davor schon ab Beginn der 2. Halbzeit, gleichmäßig steigend bis goldBoostHz2; 26.12.: auch in der 1. Halbzeit (goldBoostHz1)
  gbSoll() {
    const P = this.P, R = this.g.rules, L = this.halfLen; if (this.gold) return 1;
    if (R.half === 1) return P.goldBoostHz1 > 0 ? P.goldBoostHz1Von + (P.goldBoostHz1 - P.goldBoostHz1Von) * Math.min(1, Math.max(0, R.clock / L)) : 0; // Peter 26.12.
    if (!(P.goldBoostHz2 > 0) || R.half !== 2 || R.clock >= 2 * L) return 0;
    const dauer = P.goldEnde > 0 ? Math.max(1, L - P.goldEnde) : L;
    const u = Math.min(1, Math.max(0, (R.clock - L) / dauer)), von = Math.min(P.goldBoostHz2Von, P.goldBoostHz2);
    return von + (P.goldBoostHz2 - von) * u;
  }
  goldBoost() {
    const g = this.g, P = this.P, R = g.rules, soll = P.goldBoost && !g.fair ? this.gbSoll() : 0; // (fair: beim Zuschauen in der Karriere, Peter 28.12.2026)
    let ziel = -1;
    if (soll > 0 && !R.golden && !R.pen && R.phase !== 'end') {
      const d = g.score[0] - g.score[1];
      if (d) ziel = d < 0 ? 0 : 1;
    }
    if (ziel >= 0 && ziel !== this.gbLetzt) { if (this.gbLetzt >= 0) this.stats.gbWechsel++; this.gbLetzt = ziel; }
    this.gbZiel = ziel;
    const k = 1 - Math.exp(-(1 / 120) / Math.max(1e-3, P.goldBoostGlatt)); // (Takt DT = 1/120 s)
    for (let t = 0; t < 2; t++) {
      const w = this.gb[t] + ((t === ziel ? soll : 0) - this.gb[t]) * k;
      this.gb[t] = w < 1e-3 && t !== ziel ? 0 : w;
    }
  }

  // Zentrale Stelle: Boost-Stärke der Mannschaft (0…1). Lauf, Magnet und Schuss holen ihre Faktoren nur hier ab (gbFaktor).
  // Im Penalty-Schießen nie (dort läuft update() nicht mehr).
  gbW(team) { return this.gb[team] && !this.g.rules.pen ? this.gb[team] * this.hilfe(team) : 0; }
  // art: 'lauf' (Tempo, Antritt), 'magnet' (eigener Ballmagnet × Abzug des Gegner-Boosts), 'schuss' (Tempo), 'ziel' (Zielfehler),
  // 'schirm' (Anteil, um den der Magnet-Verlust unter Gegnerdruck kleiner wird)
  gbFaktor(team, art) {
    const P = this.P, w = this.gbW(team);
    switch (art) {
      case 'lauf': return this.mild ? 1 : 1 + P.goldBoostLauf * w;
      case 'magnet': return (1 + P.goldBoostMagnet * w) * (1 - P.goldBoostGegner * this.gbW(1 - team));
      case 'schuss': return this.mild ? 1 : 1 + P.goldBoostSchuss * w;
      case 'ziel': return Math.max(0, 1 - P.goldBoostZiel * w);
      case 'schirm': return Math.min(1, P.goldBoostSchirm * w);
      case 'mut': return 1 + P.goldBoostMut * w;
      default: return 1;
    }
  }
  // Abwehr gegen das Boost-Team (Nachtrag 22.36: „die gegnerische … Abwehr gegen das Boost-Team darf leicht sinken“): Tormann-Werte K der
  // Mannschaft `team`, wenn der Gegner geboostet wird – Reaktion × (1 + a), Reichweite/Hechten × (1 − a/2), Fangsicherheit × (1 − a),
  // a = goldBoostTorwart · w(Gegner). Ohne Boost dasselbe Objekt (nichts ändert sich).
  gbTorwart(K, team) {
    // Sonntagsschuss (26.12.): er springt richtig, aber zu spät und zu kurz
    if (this.soLetzt && this.soLetzt.team !== team && this.g.t - this.soLetzt.t < 0.9) return { ...K, reach: (K.reach ?? 1) * 0.6, diveReach: (K.diveReach ?? 1) * 0.6, tip: 0 };
    const a = this.mild ? 0 : this.P.goldBoostTorwart * this.gbW(1 - team);
    if (!(a > 0)) return K;
    return { ...K, react: K.react * (1 + a), reach: (K.reach ?? 1) * (1 - a / 2), diveReach: (K.diveReach ?? 1) * (1 - a / 2), dive: K.dive * (1 - a / 2), catchSkill: K.catchSkill * (1 - a) };
  }

  // Sonntagsschuss (Peter 26.12.2026, params.js sonntag): Uhr je Mannschaft. Hinten liegend läuft eine Wartezeit; danach ist der nächste gute
  // Fernschuss ein Traumtor. Neuer Rückstand oder verbrauchter Schuss → neue Wartezeit; nicht mehr hinten → aus. Eigener Zufall (nicht game.rng)
  sonntagUhr() {
    const g = this.g, P = this.P, L = this.halfLen / 90; if (!(P.sonntag > 0) || g.human < 0) return;
    for (let t = 0; t < 2; t++) {
      const s = this.so[t], d = g.score[1 - t] - g.score[t];
      if (d <= 0) { s.ab = Infinity; s.d = 0; } else if (s.d !== Math.min(2, d) || s.ab === Infinity) { s.d = Math.min(2, d); s.ab = this.clock + (this.mild ? (d > 1 ? P.sonntagMild2 : P.sonntagMild1) : d > 1 ? P.sonntagWarte2 : P.sonntagWarte1) * L * (0.6 + 0.8 * this.soRng.next()); }
    }
    if (this.soLetzt) for (const e of g.events) if (e.type === 'goal' && e.team === this.soLetzt.team && g.t - this.soLetzt.t < 2) { this.stats.sonntagTor[e.team]++; this.soLetzt = null; break; }
  }
  // Ist für pl gerade ein Sonntagsschuss drin? → Ecke {x, y, z, lat} oder null. zs = gewünschte Seite (Stick des Menschen, 0 = weiter weg vom Tormann)
  sonntagEcke(pl, zs = 0) {
    const g = this.g, P = this.P, R = g.rules, b = g.ball, t = pl.team, d = g.score[1 - t] - g.score[t];
    if (!(P.sonntag > 0) || this.hilfe(t) < 0.5 || g.human < 0 || R.phase !== 'play' || R.golden || R.pen || this.clock < this.so[t].ab || d < (this.gold ? 2 : 1)) return null;
    if (R.keeper[t] === pl.id || b.p.y > 0.6 || R.schussSperre(pl)) return null;
    const gx = g.vor(t) * g.cage.hx, D = Math.hypot(gx - b.p.x, b.p.z); if (D < (P.sonntagTw ? P.sonntagNah : P.sonntagVon) || (P.sonntagTw ? Math.abs(gx - b.p.x) > g.cage.hx * 2 / 3 : D > P.sonntagBis) || Math.abs(b.p.z) > 0.9 * Math.abs(gx - b.p.x)) return null;
    const K = g.players[R.keeper[1 - t]], z0 = g.cage.gw - 0.36, z = z0 * (zs || (K && Math.abs(K.z) > 0.05 ? -Math.sign(K.z) : this.soRng.next() < 0.5 ? 1 : -1));
    // Peter 02.01.2027: nur, wenn er auch hechten kann (steht im Torraum auf den Beinen, zwischen Ball und Tor)
    if (P.sonntagTw && K && (!R.handsOk(K) || K.hand.mode !== 'none' || K.stumbleT > 0 || (gx - K.x) * (K.x - b.p.x) <= 0)) return null;
    // Tormann schon nah an der Schusslinie (< 0,9 m): kein Sonntagsschuss, sonst flöge der Ball sichtbar durch ihn durch
    if (K) { const ax = gx - b.p.x, az = z - b.p.z, u = Math.min(1, Math.max(0, ((K.x - b.p.x) * ax + (K.z - b.p.z) * az) / (ax * ax + az * az))); if (Math.hypot(K.x - b.p.x - ax * u, K.z - b.p.z - az * u) < (P.sonntagTw ? P.sonntagFrei : 0.9)) return null; }
    // Weg frei: kein Feldspieler näher als 0,55 m an der Schusslinie, solange der Ball unter Kopfhöhe ist (erste 60 %)
    const ex = gx - b.p.x, ez = z - b.p.z, l2 = ex * ex + ez * ez;
    for (const o of g.players) { if (o.id === pl.id || (K && o.id === K.id)) continue; const u = ((o.x - b.p.x) * ex + (o.z - b.p.z) * ez) / l2; if (u > 0 && u < 0.6 && Math.hypot(o.x - b.p.x - ex * u, o.z - b.p.z - ez * u) < 0.55) return null; }
    const dl = Math.sqrt(ex * ex + b.p.z * b.p.z) || 1;
    return { s: 9, x: gx, y: g.cage.gH - 0.34, z, high: true, lat: (ex * b.p.z + ex * (z - b.p.z)) / dl };
  }
  // Geschossen: Wartezeit neu, Tormann des Gegners kommt zu spät
  sonntagWeg(pl, z = 0) {
    const g = this.g; this.so[pl.team].ab = Infinity; this.stats.sonntag[pl.team]++; this.soLetzt = { team: pl.team, t: g.t, z };
    if (!this.P.sonntagTw) g.ueberrascht = { team: pl.team, bis: g.t + 0.6, dt: this.P.sonntagSpaet };
  }

  // Fliegt gerade ein Sonntagsschuss auf das Tor von `team`? → {t, z} (Schusszeit, Ecke) oder null. Nach jeder weiteren Berührung vorbei
  sonntagGegen(team) {
    const s = this.soLetzt, g = this.g;
    return s && this.P.sonntagTw && s.team !== team && g.t - s.t < 0.9 && g.lastTouchT <= s.t + 0.02 ? s : null;
  }

  // Spielzeit (gespielt, ohne Pausen)
  get clock() { return this.g.rules.clock; }

  update() {
    this.sonntagUhr();
    const g = this.g, R = g.rules, P = this.P, b = g.ball, ev = g.events, c = this.clock;
    // Schuss/Pass und Bandenkontakte seit dem letzten Schuss
    for (const e of ev) {
      if (e.type === 'kick' && e.player != null && e.player >= 0) this.kick = { team: g.players[e.player].team, bande: false };
      else if (e.type === 'board' && this.kick) this.kick.bande = true;
    }
    if (R.phase === 'end' && (this.stern || this.gold || this.bande || this.bonus[0] || this.bonus[1])) { this.stern = this.gold = this.bande = null; this.bonus = [null, null]; } // Abpfiff: nichts mehr anzeigen
    if (R.phase !== 'play' && R.phase !== 'kickoff') { this.aufholen(); this.goldBoost(); return; }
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
    if (!this.stern && c >= this.sternNext && !(R.golden && R.verl)) {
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
    this.goldBoost();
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
    if (!(this.P.aufholen || this.P.aufholBlau || this.P.aufholTor) || !bots || !this.baseL || g.human < 0) return;
    const d = g.score[1] - g.score[0];
    const st = d > 0 ? (this.P.aufholen ? (d >= 3 ? 1 : d >= 2 ? 0.6 : 0) * this.hilfe(0) : 0) : this.P.aufholBlau || this.P.aufholTor ? Math.max(-3, d) || 0 : 0; // (negativ: Tore, die Blau hinten liegt)
    if (st === this.aufholStufe) return;
    this.aufholStufe = st;
    const lv = this.P.kaderGegner ? this.baseLevel() : Math.round(this.baseLevel()), lo = Math.min(1, lv), hi = Math.max(3, lv); // (Stufen 0 und 4: Peter 26.12.)
    if (st < 0) { // Peter 26.12.: Blau liegt hinten → Feldspieler besser, still (kein Ereignis)
      const z = Math.min(hi, lv + this.P.aufholBlau * this.hilfe(1) * (st <= -2 ? 1 : 0.5)), u = Math.floor(z), kt = (this.mild ? 0 : this.P.aufholTor) * (st <= -3 ? 1 : st === -2 ? 0.5 : 0); bots.L[1] = z === lv ? this.baseL : z === u ? LEVELS[u] : mischen(LEVELS[u], LEVELS[u + 1], z - u);
      bots.K[1] = kt ? keeperLevel(g.P.tormann > 0 ? { tormann: g.P.tormann + kt } : g.P, lv + kt, lo, hi) : this.baseK; return;
    }
    const ziel = Math.max(lo, lv - 1);
    bots.L[1] = st ? mischen(this.baseL, feldLevel(ziel), st) : this.baseL;
    bots.K[1] = st ? mischen(this.baseK, keeperLevel(g.P, lv - st, lo, hi), 1) : this.baseK;
    g.events.push({ type: 'aufholen', stufe: st });
  }
  baseLevel() { for (const k of [0, 1, 2, 3, 4]) if (LEVELS[k] === this.baseL) return k; return this.P.kaderGegner && this.g.bots.stufen ? this.g.bots.stufen[1] : 2; }
  // Aufholhilfe in der Karriere (Peter 31.12.2026): wer viel schwächer ist, wird nicht mehr zurück ins Spiel geholt. 1 = volle Hilfe, 0 = keine
  hilfe(team) { const B = this.g.bots; if (!this.P.kaderGegner || !(this.P.kaderHilfe > 0) || !B || !B.Lp || !B.stufen) return 1; return Math.max(0, Math.min(1, 1 + (B.stufen[team] - B.stufen[1 - team]) / this.P.kaderHilfe)); }

  view() {
    const c = this.clock;
    return {
      stern: this.stern ? { x: this.stern.x, z: this.stern.z, rest: this.stern.bis - c } : null,
      bonus: this.bonus.map((b) => (b ? b.bis - c : 0)),
      gold: this.gold ? this.gold.bis - c : 0,
      bande: this.bande ? this.bande.bis - c : 0,
      aufhol: this.aufholStufe,
      // W2012: geheim – nur mit dem Debug-Schalter ?goldBoostZeigen=1 in der Ansicht
      ...(this.P.goldBoostZeigen ? { gb: [this.gbW(0), this.gbW(1)] } : {}),
    };
  }
}
