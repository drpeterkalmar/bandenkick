// Spielstile und Schwierigkeitsstufen der Gegner (ohne DOM).
// Peter 26.12.2026: „bau verschiedene schwierigkeitslevel und situative gegnerstrategien ein (kontermannschaft, tici taca,
// gegenpressing usw)“
// Ein Stil ist ein Satz Zahlen, die an wenigen Stellen in bots.js eingreifen (decide, chase, roles, mannDecken, supportSpot, carrier).
// Mit den neutralen Werten rechnet bots.js bitgleich wie ohne Stil. „Situativ“: Spielstand und Restzeit mischen den eigenen Stil mit
// einem zweiten (Rückstand → mehr Pressing, knappe Führung → Riegel), der Ballgewinn löst Konter oder Gegenpressing aus.

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Stufen des Gegners. id = Schlüssel in LEVELS (bots.js); 1–3 sind die bisherigen Bots ?bots=1…3
export const STUFEN = [
  { id: 0, name: 'Kuschelig', icon: '🧸', satz: 'Zum Reinkommen' },
  { id: 1, name: 'Leicht', icon: '🌱', satz: 'Lässt dir Platz' },
  { id: 2, name: 'Mittel', icon: '⚽', satz: 'Hält gut mit' },
  { id: 3, name: 'Schwer', icon: '🔥', satz: 'Nützt jeden Fehler' },
  { id: 4, name: 'Weltklasse', icon: '👑', satz: 'Champions-League-Niveau' },
];

// pass, schuss, dribbel, bande, klaeren   Faktor auf den Nutzwert der Option in decide()
// abstand     Faktor auf den Abstand, mit dem der Angreifer den Ballführer stellt (1,3 m)
// linie       m vor der Mitte: liegt der Ball weiter vorn, wird nur gestellt statt gepresst (14 = überall pressen)
// biss        Faktor auf L.tackle: kleiner = greift früher an
// graetsche   Faktor auf L.slide
// doppelT     s nach dem Ballverlust, in denen ein zweiter Mann mit auf den Ball geht
// doppelVorn  m vor der Mitte: liegt der Ball weiter vorn, pressen immer zwei (14 = nie)
// hatz        1 = den Ballführer im vollen Lauf anlaufen statt im Trab stellen
// tief        Anteil des Wegs zum eigenen Tor, um den die Decker tiefer stehen (negativ = höher)
// station     m Wunschabstand der Anspielstation zum Ball
// vorw        Gewicht des Raumgewinns bei der Anspielstation
// konterT     s nach dem Ballgewinn, in denen alle nach vorne sprinten
export const NEUTRAL = Object.freeze({
  pass: 1, schuss: 1, dribbel: 1, bande: 1, klaeren: 1, abstand: 1, linie: 14, biss: 1, graetsche: 1, doppelT: 0, doppelVorn: 14, hatz: 0, tief: 0,
  station: 6, vorw: 0.12, konterT: 0,
});

export const STILE = {
  ausgewogen: { name: 'Ausgewogen', icon: '⚖️', satz: 'Von allem etwas', werte: {} },
  konter: { name: 'Konter', icon: '⚡', satz: 'Steht tief, rennt dann los',
    werte: { schuss: 1.15, dribbel: 1.15, abstand: 1.35, linie: 0, graetsche: 0.8, tief: 0.22, vorw: 0.2, konterT: 3.5 } },
  tikitaka: { name: 'Tiki-Taka', icon: '🔁', satz: 'Kurze Pässe bis zur Lücke',
    werte: { pass: 1.7, schuss: 0.75, dribbel: 0.8, bande: 0.8, station: 4.5, vorw: 0.05 } },
  gegenpressing: { name: 'Gegenpressing', icon: '🐝', satz: 'Jagt den Ball sofort zu zweit',
    werte: { schuss: 1.1, abstand: 0.6, biss: 0.75, graetsche: 1.2, doppelT: 3, hatz: 1, tief: -0.04 } },
  riegel: { name: 'Abwehrriegel', icon: '🧱', satz: 'Parkt den Bus vor dem Tor',
    werte: { schuss: 0.85, klaeren: 1.4, biss: 0.75, abstand: 0.8, tief: 0.14, vorw: 0.02, dribbel: 0.7, hatz: 1 } },
  bande: { name: 'Bandenzauber', icon: '🪄', satz: 'Spielt über die Bande',
    werte: { bande: 2.2, dribbel: 0.9 } },
};

export const stilWerte = (id) => (STILE[id] ? { ...NEUTRAL, ...STILE[id].werte } : NEUTRAL);

export function mische(a, b, w) {
  if (!(w > 0)) return a;
  const o = {};
  for (const k in NEUTRAL) o[k] = a[k] + (b[k] - a[k]) * w;
  return o;
}

// Welcher zweite Stil mischt sich gerade ein? vorn = eigene Tore − Gegentore, rest = verbleibender Anteil der Spielzeit (1 … 0)
// → { stil, w } oder null
export function lageStil(id, vorn, rest) {
  if (vorn < 0) { // Rückstand: Pressing, bei zwei Toren früher
    const ab = vorn <= -2 ? 0.6 : 0.35, w = clamp((ab - rest) / 0.2, 0, 1) * 0.6;
    return w > 0 && id !== 'gegenpressing' ? { stil: 'gegenpressing', w } : null;
  }
  if (vorn > 0) { // Führung: gegen Ende absichern; Tiki-Taka hält stattdessen den Ball
    const w = clamp((0.3 - rest) / 0.2, 0, 1) * 0.6;
    return w > 0 && id !== 'riegel' && id !== 'tikitaka' ? { stil: 'riegel', w } : null;
  }
  return null;
}

export class Taktik {
  // stile = [Stil von Mannschaft 0, Stil von Mannschaft 1], null = ohne Stil
  constructor(stile) {
    this.stil = [0, 1].map((t) => (stile && STILE[stile[t]] ? stile[t] : null));
    this.basis = this.stil.map(stilWerte);
    this.T = this.basis.slice();
    this.lage = [null, null];   // eingemischter zweiter Stil (für Anzeige und Tests)
    this.besitz = -1; this.seit = -99; this.erobert = false; this.next = 0;
  }

  // Peter 31.12.2026: „im Pause Menü die Taktik der eigenen Mannschaft schnell umstellen“ – gilt ab dem nächsten Takt
  setze(team, id) {
    if (!STILE[id]) return false;
    this.stil[team] = id; this.basis[team] = stilWerte(id); this.T[team] = this.basis[team]; this.lage[team] = null; this.next = 0;
    return true;
  }

  // einmal je Takt aus Bots.update(): Ballbesitzwechsel merken, zweimal je Sekunde die Lage neu bewerten
  takt(t, ownerTeam, stand, rest) {
    if (ownerTeam >= 0 && ownerTeam !== this.besitz) { this.erobert = this.besitz >= 0; this.besitz = ownerTeam; this.seit = t; }
    if (t < this.next) return;
    this.next = t + 0.5;
    for (let team = 0; team < 2; team++) {
      if (!this.stil[team]) continue;
      const l = lageStil(this.stil[team], stand[team] - stand[1 - team], rest);
      this.lage[team] = l ? l.stil : null;
      this.T[team] = l ? mische(this.basis[team], stilWerte(l.stil), l.w) : this.basis[team];
    }
  }

  // Nach einem Tor oder zum Anstoß: kein Konter und kein Gegenpressing aus dem alten Ballbesitz
  neu() { this.besitz = -1; this.seit = -99; this.erobert = false; }

  konter(team, t) { return this.erobert && this.besitz === team && t - this.seit < this.T[team].konterT; }
  // zu zweit pressen: kurz nach dem Ballverlust überall, in der gegnerischen Hälfte bis zur Linie doppelVorn immer
  doppel(team, t, ballVorn = -99) { const T = this.T[team]; return this.besitz === 1 - team && (ballVorn > T.doppelVorn || (this.erobert && t - this.seit < T.doppelT)); }
  abstand(team, ballVorn) { const T = this.T[team]; return T.abstand * (ballVorn > T.linie ? 2.2 : 1); }
  tiefe(team, x, torX) { return x + (torX - x) * this.T[team].tief; }

  // Nutzwerte der Optionen aus decide() gewichten; negative Werte werden durch den Faktor geteilt (beliebter = weniger schlecht)
  nutzen(team, opts) {
    const T = this.T[team];
    for (const o of opts) {
      const f = o.kind === 'pass' || o.kind === 'chip' ? T.pass : o.kind === 'shot' ? T.schuss : o.kind === 'dribble' ? T.dribbel
        : o.kind === 'bank' || o.kind === 'wall' ? T.bande : o.kind === 'clear' ? T.klaeren : 1;
      if (f !== 1) o.u = o.u > 0 ? o.u * f : o.u / f;
    }
  }
}
