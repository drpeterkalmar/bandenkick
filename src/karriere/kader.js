// Kader der Karriere (Peter 27.12.2026: „Wo training, Management? Stadion? Sponsoren? Transfers? Usw“): Tiere mit Namen, Werten 1–99,
// Frische und Talent. Ohne DOM und ohne Spielphysik; was die Werte im Spiel bewirken, steht in src/sim/werte.js.
export function wuerfel(...teile) { // Zufallsgenerator aus Text (FNV-1a + mulberry32)
  let h = 2166136261;
  for (const c of teile.join('|')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const klemme = (x, a, b) => Math.max(a, Math.min(b, x)), eins = (x) => Math.round(x * 10) / 10;

export const WERTE = {
  tempo: { name: 'Tempo', icon: '👟', satz: 'läuft schneller' },
  schuss: { name: 'Schuss', icon: '⚽', satz: 'schießt härter und genauer' },
  pass: { name: 'Pass', icon: '🎯', satz: 'weniger Fehlpässe, Mitspieler nehmen Schwung mit' },
  zwei: { name: 'Zweikampf', icon: '💪', satz: 'erobert und behauptet den Ball' },
  tor: { name: 'Tormann', icon: '🧤', satz: 'hält mehr, wenn er im Tor steht' },
};
export const WERT_IDS = Object.keys(WERTE);
// Die acht Tiere des Spiels (Namen = Figuren in src/render/avatars.js, SAETZE.kuscheltiere.roster4); plus = Neigung der Tierart
export const ARTEN = {
  Teddy: { name: 'Teddy', icon: '🧸', plus: {} },
  Fuchs: { name: 'Fuchs', icon: '🦊', plus: { pass: 6, tempo: 3, zwei: -5 } },
  Katze: { name: 'Katze', icon: '🐱', plus: { tempo: 5, tor: 5, zwei: -6 } },
  Loewe: { name: 'Löwe', icon: '🦁', plus: { schuss: 7, pass: -4 } },
  Hase: { name: 'Hase', icon: '🐰', plus: { tempo: 9, zwei: -7 } },
  Panda: { name: 'Panda', icon: '🐼', plus: { zwei: 6, pass: 2, tempo: -5 } },
  Elefant: { name: 'Elefant', icon: '🐘', plus: { zwei: 8, schuss: 5, tempo: -9 } },
  Pinguin: { name: 'Pinguin', icon: '🐧', plus: { tor: 7, pass: 3, schuss: -5 } },
};
export const ART_IDS = Object.keys(ARTEN);
const NAMEN = ['Fridolin', 'Krümel', 'Flocke', 'Rosalie', 'Oskar', 'Hugo', 'Lotte', 'Emil', 'Frieda', 'Bommel', 'Socke', 'Kasimir', 'Wilma', 'Theo', 'Nelli', 'Karlchen',
  'Pauli', 'Mimi', 'Knut', 'Tilda', 'Rudi', 'Fips', 'Toni', 'Lilo', 'Muffin', 'Keks', 'Momo', 'Zottel', 'Purzel', 'Schnuffel', 'Wuschel', 'Tapsi', 'Filou', 'Peppi',
  'Gusti', 'Resi', 'Franzl', 'Seppi', 'Pünktchen', 'Knopf', 'Hummel', 'Brösel', 'Nudel', 'Trixi', 'Mokka', 'Pippa', 'Anton', 'Berta'];
export const KADER_MAX = 8, ELF = 4; // ELF: Tor + drei Feldplätze; bei 3 gegen 3 bleibt der letzte Platz auf der Bank

export const feldNote = (s) => 0.28 * s.w.tempo + 0.26 * s.w.schuss + 0.24 * s.w.pass + 0.22 * s.w.zwei;
export const torNote = (s) => 0.8 * s.w.tor + 0.1 * s.w.tempo + 0.1 * s.w.zwei;
export const istTormann = (s) => torNote(s) > feldNote(s);
export const note = (s) => Math.round(Math.max(feldNote(s), torNote(s))); // Gesamtstärke 1–99 auf dem besten Platz
export const platzNote = (s, platz) => Math.round(platz ? feldNote(s) : torNote(s)); // Gesamtstärke genau dort: Platz 0 = Tor, sonst Feld
// Müde Tiere bringen weniger: bei 0 % Frische fehlt ein Viertel
export const frischeFaktor = (s) => 0.75 + 0.25 * s.frische / 100;
// Stärke von heute mit Müdigkeit (Peter 31.12.2026: „die Ermüdung in die gesamtstärke der Spieler mit einzubeziehen“); platz = null: bester Platz
export const heuteNote = (s, platz = null) => Math.round((platz == null ? Math.max(feldNote(s), torNote(s)) : platz ? feldNote(s) : torNote(s)) * frischeFaktor(s));
export const muede = (s) => s.frische < 50;
export const imSpiel = (s) => Object.fromEntries(WERT_IDS.map((n) => [n, eins(s.w[n] * frischeFaktor(s))]));

// Neues Tier. niveau = mittlerer Wert, tor = Tormann, jung = Talent mit viel Luft nach oben
export function neuesTier(r, id, { art, niveau, tor = false, jung = false, namen = [] }) {
  const w = {}, p = ARTEN[art].plus, frei = NAMEN.filter((n) => !namen.includes(n)), basis = niveau - (jung ? 9 : 0);
  for (const n of WERT_IDS) w[n] = klemme(Math.round(basis + (p[n] || 0) + (r() - 0.5) * 12 + (n === 'tor' ? (tor ? 6 : -20) : tor ? -9 : 0)), 8, 97);
  const alter = jung ? 16 + Math.floor(r() * 3) : 21 + Math.floor(r() * 9), s = { id, name: (frei.length ? frei : NAMEN)[Math.floor(r() * (frei.length || NAMEN.length))], art, alter, w, frische: 100 };
  s.talent = klemme(Math.round(note(s) + (jung ? 26 + r() * 16 : 6 + r() * 16)), 30, 99);
  return s;
}

export const wertvoll = (s) => { // Marktwert in Talern
  const n = note(s), luft = Math.max(0, s.talent - n), jung = klemme((26 - s.alter) / 8, 0, 1);
  return Math.max(30, Math.round((38 * Math.exp((n - 20) / 18) * (1 - 0.05 * Math.max(0, s.alter - 28)) + luft * jung * 5) / 5) * 5);
};

// ---------- Training: eine Einheit je Spieltag ----------
export const EINHEITEN = {
  tempo: { name: 'Sprints', icon: '👟', wert: 'tempo' }, schuss: { name: 'Torschuss', icon: '⚽', wert: 'schuss' }, pass: { name: 'Passspiel', icon: '🎯', wert: 'pass' },
  zwei: { name: 'Zweikampf', icon: '💪', wert: 'zwei' }, tor: { name: 'Tormann', icon: '🧤', wert: 'tor' }, pause: { name: 'Ausruhen', icon: '🛁', wert: null },
};
export const T_TIERE = 3, T_MUEDE = 14, PAUSE_FRISCH = 30;
export function zuwachs(s, wert) { // Punkte aus einer Einheit; nahe am Talent wird es weniger
  const luft = klemme((s.talent + (s.art && ARTEN[s.art].plus[wert] || 0) - s.w[wert]) / 22, 0, 1);
  return eins(3.4 * luft * (s.alter < 21 ? 1.35 : s.alter > 28 ? 0.7 : 1) * (muede(s) ? 0.5 : 1));
}
export function trainiere(s, einheit) {
  const E = EINHEITEN[einheit];
  if (!E.wert) { const vor = s.frische; s.frische = Math.min(100, s.frische + PAUSE_FRISCH); return { id: s.id, frisch: s.frische - vor }; }
  const plus = zuwachs(s, E.wert); s.w[E.wert] = eins(Math.min(99, s.w[E.wert] + plus)); s.frische = Math.max(0, s.frische - T_MUEDE);
  return { id: s.id, wert: E.wert, plus };
}
// Nach dem Spieltag: Einsatz macht müde und bringt Erfahrung, die Bank erholt sich
export function spieltagFolgen(s, gespielt, r) {
  s.frische = Math.round(klemme(s.frische + (gespielt ? -10 : 28), 0, 100));
  if (!gespielt) return null;
  const n = WERT_IDS[Math.floor(r() * 4)], w = istTormann(s) ? 'tor' : n, plus = eins(zuwachs(s, w) * 0.25);
  if (!plus) return null;
  s.w[w] = eins(Math.min(99, s.w[w] + plus)); return { id: s.id, wert: w, plus };
}
// Saisonende: ein Jahr älter und ausgeruht; junge Talente wachsen von selbst, ab 31 lässt das Tempo nach
export function aelter(s) {
  if (s.alter < 21) for (const n of WERT_IDS) if (n !== 'tor' || istTormann(s)) s.w[n] = eins(Math.min(99, s.w[n] + zuwachs(s, n) * 0.8));
  s.alter++; s.frische = 100; if (s.alter > 30) s.w.tempo = Math.max(8, eins(s.w.tempo - 2));
}

// ---------- Aufstellung: elf[0] = Tor, dann Feld; jede Tierart höchstens einmal (es gibt je Tier nur eine Figur) ----------
export const tier = (k, id) => k.kader.find((s) => s.id === id) || null;
export function elfRichten(k) { // Lücken und Doppelte schließen
  const elf = [], arten = new Set(), nimm = (s) => { elf.push(s.id); arten.add(s.art); };
  for (let p = 0; p < ELF; p++) {
    const alt = tier(k, (k.elf || [])[p]);
    if (alt && !elf.includes(alt.id) && !arten.has(alt.art)) { nimm(alt); continue; }
    const spaeter = (k.elf || []).slice(p + 1), wahl = k.kader.filter((s) => !elf.includes(s.id) && !arten.has(s.art) && !spaeter.includes(s.id));
    const pool = wahl.length ? wahl : k.kader.filter((s) => !elf.includes(s.id) && !arten.has(s.art));
    pool.sort((a, b) => (p ? feldNote(b) - feldNote(a) : torNote(b) - torNote(a)));
    if (pool[0]) nimm(pool[0]);
  }
  k.elf = elf; return k;
}
export function aufstellen(k, platz, id) {
  const s = tier(k, id), e = k.elf; if (!s || !(platz >= 0 && platz < ELF) || e[platz] === id) return false;
  let q = e.indexOf(id); if (q < 0) q = e.findIndex((x, i) => i !== platz && tier(k, x).art === s.art);
  if (q >= 0) e[q] = e[platz];
  e[platz] = id; elfRichten(k); return true;
}
// Beste Aufstellung (Peter 31.12.2026: „soll ermüdete Spieler weniger berücksichtigen“): Müdigkeit zählt bei der Auswahl doppelt so stark wie im
// Spiel. So sind die Besten über die Saison öfter ausgeruht (Messung über 60 Saisonen: mit acht Tieren im Schnitt +0,3 bis +0,5 Stärke je Spiel)
const wahlFrische = (s) => 0.5 + 0.5 * s.frische / 100;
export function besteElf(k) {
  const g = (s, f) => f(s) * wahlFrische(s), da = k.kader.slice(), elf = [], arten = new Set();
  for (let p = 0; p < ELF; p++) { const l = da.filter((s) => !elf.includes(s.id) && !arten.has(s.art)).sort((a, b) => (p ? g(b, feldNote) - g(a, feldNote) : g(b, torNote) - g(a, torNote))); if (l[0]) { elf.push(l[0].id); arten.add(l[0].art); } }
  k.elf = elf; return elfRichten(k);
}
// Verkaufen geht, solange vier verschiedene Tierarten bleiben (sonst stünde keine Mannschaft auf dem Platz)
export const entbehrlich = (k, id) => new Set(k.kader.filter((s) => s.id !== id).map((s) => s.art)).size >= ELF;

export function startKader(seed, feld = 1, tor = 1) { // feld/tor = alte Trainingsstufe 1…4 (Spielstände bis 0.37), 1 = Anfang
  const r = wuerfel(seed, 'kader'), arten = ART_IDS.slice(), l = [];
  for (let i = arten.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arten[i], arten[j]] = [arten[j], arten[i]]; }
  for (let i = 0; i < 5; i++) l.push(neuesTier(r, i + 1, { art: arten[i], niveau: 20 + 20 * (i ? feld : tor) + (i === 4 ? -2 : 2), tor: i === 0, jung: i === 4, namen: l.map((s) => s.name) }));
  return l;
}
export function tierOk(s) { return !!(s && s.id > 0 && ARTEN[s.art] && typeof s.name === 'string' && s.frische >= 0 && s.frische <= 100 && s.talent > 0 && s.alter > 0 && s.w && WERT_IDS.every((n) => s.w[n] > 0 && s.w[n] <= 99)); }
