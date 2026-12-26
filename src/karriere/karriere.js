// Karriere: Ligen, Auf- und Abstieg, Champions League, Training (Peter 26.12.2026). Reine Rechenlogik ohne DOM.
// Der Spielstand k ist ein einfaches JSON-Objekt. Fremde Spiele werden gewürfelt; der Würfel hängt nur an seed, Saison und Paarung,
// ein neu geladener Spielstand ergibt also dieselben Ergebnisse.
import { VEREINE, EUROPA, KRAWALL, LIGEN, CL, ICH, WAPPEN, vereinVon } from './vereine.js';
import { STILE } from '../sim/taktik.js';
import { stadionVon } from '../stadien.js';

export const KARRIERE_KEY = 'bk_karriere';
export const AUF = 2, AB = 2, CL_PLAETZE = 3;
// Saison: L = Ligaspiel, C = Champions-League-Gruppe, H/F = Halbfinale/Finale, K = Krawallspiel (Zerstörung, freiwillig)
export const KALENDER = ['L', 'L', 'C', 'L', 'K', 'L', 'C', 'L', 'L', 'C', 'L', 'H', 'F'];
export const TRAINING = {
  feld: { name: 'Feldspieler', icon: '👟', satz: 'Mitspieler laufen und passen besser' },
  tor: { name: 'Tormann', icon: '🧤', satz: 'Hält mehr' },
};
export const T_MIN = 1, T_MAX = 4, T_SCHRITT = 0.5;

const klon = (o) => JSON.parse(JSON.stringify(o));
function wuerfel(...teile) { // Zufallsgenerator aus Text (FNV-1a + mulberry32)
  let h = 2166136261;
  for (const c of teile.join('|')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poisson(l, r) { const g = Math.exp(-l); let n = 0, p = r(); while (p > g && n < 12) { n++; p *= r(); } return n; }

// Jeder gegen jeden, einmal (Kreisverfahren) → Runden mit [heim, gast]
export function spielplan(ids) {
  const n = ids.length, l = ids.slice(), runden = [];
  for (let r = 0; r < n - 1; r++) {
    const sp = [];
    for (let i = 0; i < n / 2; i++) { const a = l[i], b = l[n - 1 - i]; sp.push((r + i) % 2 ? [b, a] : [a, b]); }
    runden.push(sp); l.splice(1, 0, l.pop());
  }
  return runden;
}

export const training = (k) => (k.feld + k.tor) / 2;
export const staerke = (k, id) => (id === ICH ? training(k) : vereinVon(id).staerke);
export const name = (k, id) => (id === ICH ? k.verein.name : vereinVon(id).name);
export const wappen = (k, id) => (id === ICH ? k.verein.wappen : vereinVon(id).icon);
const heimStadion = (k, id) => { const s = stadionVon(id === ICH ? k.stadion : vereinVon(id).stadion); return s.fertig ? s.id : 'park'; };

function simuliere(k, a, b, wo, entscheiden = false) {
  const r = wuerfel(k.seed, k.saison, wo, a, b), d = staerke(k, a) - staerke(k, b), m = (x) => Math.max(0.4, Math.min(6, x));
  const t = [poisson(m(2.6 + 0.8 * d), r), poisson(m(2.4 - 0.8 * d), r)];
  if (entscheiden && t[0] === t[1]) t[r() < 0.5 + 0.08 * d ? 0 : 1]++;
  return [a, b, t[0], t[1]];
}

export function tabelle(ids, spiele, k) {
  const z = new Map(ids.map((id) => [id, { id, sp: 0, s: 0, u: 0, n: 0, tore: 0, gegen: 0, pkt: 0 }]));
  for (const [a, b, ta, tb] of spiele) for (const [id, x, y] of [[a, ta, tb], [b, tb, ta]]) {
    const e = z.get(id); e.sp++; e.tore += x; e.gegen += y;
    if (x > y) { e.s++; e.pkt += 3; } else if (x === y) { e.u++; e.pkt++; } else e.n++;
  }
  return [...z.values()].sort((p, q) => q.pkt - p.pkt || (q.tore - q.gegen) - (p.tore - p.gegen) || q.tore - p.tore || name(k, p.id).localeCompare(name(k, q.id), 'de'));
}
export const ligaTabelle = (k, liga = k.liga) => tabelle(k.ligen[liga], k.spiele[liga], k);
export const clTabelle = (k, g = 'a') => tabelle(k.cl[g], k.cl.spiele[g], k);

function saisonStart(k) {
  k.pos = 0; k.tag = 0; k.spiele = [[], [], []]; k.krawall = null; k.cl = null;
  k.liga = k.ligen.findIndex((l) => l.includes(ICH));
  if (k.clQuali) {
    const r = wuerfel(k.seed, k.saison, 'auslosung'), l = EUROPA.map((x) => x.id);
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    k.cl = { a: [ICH, ...l.slice(0, 3)], b: l.slice(3), spiele: { a: [], b: [] }, tag: 0, stand: 'gruppe', halb: null, finale: null, sieger: null };
  }
  k.clQuali = false;
  return k;
}

export function neueKarriere({ name: n = '', wappen: w = WAPPEN[0], stil = 'ausgewogen' } = {}, seed = String(Date.now())) {
  const k = { v: 1, seed, saison: 1, verein: { name: String(n).trim().slice(0, 22) || 'FC Kuschelbär', wappen: WAPPEN.includes(w) ? w : WAPPEN[0] },
    stil: STILE[stil] ? stil : 'ausgewogen', stadion: 'park', feld: 1, tor: 1, sterne: 0,
    ligen: [[ICH, ...VEREINE.slice(0, 7).map((x) => x.id)], VEREINE.slice(7, 15).map((x) => x.id), VEREINE.slice(15).map((x) => x.id)],
    clQuali: false, titel: [], album: ['park'], bilanz: [0, 0, 0] };
  return saisonStart(k);
}

function gueltigePos(k) { // Termine überspringen, die es für mich nicht gibt
  while (k.pos < KALENDER.length) {
    const a = KALENDER[k.pos];
    if (a === 'L' || a === 'K' || (k.cl && ((a === 'C' && k.cl.stand === 'gruppe') || (a === 'H' && k.cl.stand === 'halb') || (a === 'F' && k.cl.stand === 'finale')))) return a;
    k.pos++;
  }
  return null;
}

// Nächstes eigenes Spiel oder null (Saison vorbei → saisonAbschluss)
export function naechstes(k) {
  const art = gueltigePos(k);
  if (!art) return null;
  let paar, titel, penalty = 0;
  if (art === 'L') { paar = spielplan(k.ligen[k.liga])[k.tag].find((p) => p.includes(ICH)); titel = `${LIGEN[k.liga].name}, ${k.tag + 1}. Spieltag`; }
  else if (art === 'C') { paar = spielplan(k.cl.a)[k.cl.tag].find((p) => p.includes(ICH)); titel = `${CL.name}, ${k.cl.tag + 1}. Gruppenspiel`; }
  else if (art === 'H') { paar = [ICH, k.cl.halb]; titel = `${CL.name}, Halbfinale`; penalty = 1; }
  else if (art === 'F') { paar = [k.cl.finale, ICH]; titel = `${CL.name}, Finale`; penalty = 1; }
  else { paar = [ICH, KRAWALL.id]; titel = 'Krawallspiel'; penalty = 1; }
  const heim = paar[0] === ICH, gegner = heim ? paar[1] : paar[0], g = vereinVon(gegner);
  const st = art === 'K' ? k.liga + 1 : g.staerke;
  return { art, gegner, heim, titel, penalty, stufe: Math.max(0, Math.min(4, Math.round(st))), stil: g.stil, stadion: heimStadion(k, paar[0]), zerst: art === 'K' };
}

function clWeiter(k) { // Gruppe fertig: Halbfinale über Kreuz
  const a = clTabelle(k, 'a').map((x) => x.id), b = clTabelle(k, 'b').map((x) => x.id), platz = a.indexOf(ICH), sieg = (s) => (s[2] > s[3] ? s[0] : s[1]);
  if (platz === 0) { k.cl.stand = 'halb'; k.cl.halb = b[1]; k.cl.finale = sieg(simuliere(k, b[0], a[1], 'cl-halb', true)); }
  else if (platz === 1) { k.cl.stand = 'halb'; k.cl.halb = b[0]; k.cl.finale = sieg(simuliere(k, a[0], b[1], 'cl-halb', true)); }
  else { k.cl.stand = 'aus'; k.cl.sieger = sieg(simuliere(k, sieg(simuliere(k, a[0], b[1], 'cl-halb', true)), sieg(simuliere(k, b[0], a[1], 'cl-halb', true)), 'cl-finale', true)); }
}

// Ergebnis des eigenen Spiels eintragen: r = { tore: [ich, gegner], sieger: 0 ich | 1 gegner | -1 } → { sterne, sieg, text }
export function eintragen(k, r) {
  const s = naechstes(k);
  if (!s) return null;
  const [ich, er] = r.tore, sieger = r.sieger === 0 || r.sieger === 1 ? r.sieger : ich > er ? 0 : ich < er ? 1 : -1;
  const zeile = s.heim ? [ICH, s.gegner, ich, er] : [s.gegner, ICH, er, ich];
  if (s.art === 'L') {
    k.ligen.forEach((ids, l) => { for (const [a, b] of spielplan(ids)[k.tag]) k.spiele[l].push(l === k.liga && (a === ICH || b === ICH) ? zeile : simuliere(k, a, b, 'liga' + k.tag)); });
    k.tag++;
  } else if (s.art === 'C') {
    for (const g of ['a', 'b']) for (const [a, b] of spielplan(k.cl[g])[k.cl.tag]) k.cl.spiele[g].push(a === ICH || b === ICH ? zeile : simuliere(k, a, b, 'cl' + k.cl.tag));
    if (++k.cl.tag === 3) clWeiter(k);
  } else if (s.art === 'H') {
    if (sieger === 0) k.cl.stand = 'finale';
    else { k.cl.stand = 'aus'; const f = simuliere(k, s.gegner, k.cl.finale, 'cl-finale', true); k.cl.sieger = f[2] > f[3] ? f[0] : f[1]; }
  } else if (s.art === 'F') {
    k.cl.stand = sieger === 0 ? 'sieg' : 'aus'; k.cl.sieger = sieger === 0 ? ICH : s.gegner;
    if (sieger === 0) k.titel.push({ saison: k.saison, was: 'cl' });
  } else k.krawall = sieger === 0;
  const sterne = (sieger === 0 ? 3 : sieger < 0 ? 2 : 1) + (s.art === 'F' && sieger === 0 ? 5 : s.art === 'K' && sieger === 0 ? 2 : 0);
  k.sterne += sterne; k.bilanz[sieger === 0 ? 0 : sieger < 0 ? 1 : 2]++;
  if (!k.album.includes(s.stadion)) k.album.push(s.stadion);
  k.pos++; gueltigePos(k);
  return { sterne, sieg: sieger === 0, spiel: s };
}

// Das Krawallspiel ist freiwillig
export function auslassen(k) { if (gueltigePos(k) !== 'K') return false; k.pos++; gueltigePos(k); return true; }

export const trainingKosten = (k, was) => (k[was] >= T_MAX ? null : Math.round(4 + (k[was] - T_MIN) * 4));
export function trainieren(k, was) {
  const p = TRAINING[was] ? trainingKosten(k, was) : null;
  if (p == null || k.sterne < p) return false;
  k.sterne -= p; k[was] = Math.min(T_MAX, k[was] + T_SCHRITT);
  return true;
}

// Saison abrechnen und die nächste beginnen → { platz, liga, neu: 'auf'|'ab'|'bleibt', meister, cl }
export function saisonAbschluss(k) {
  if (naechstes(k)) return null;
  const tab = k.ligen.map((_, l) => ligaTabelle(k, l).map((x) => x.id)), alt = k.liga, platz = tab[alt].indexOf(ICH) + 1;
  if (platz === 1) k.titel.push({ saison: k.saison, was: 'liga' + alt });
  k.clQuali = alt === 2 && platz <= CL_PLAETZE;
  const neu = tab.map((t) => t.slice());
  for (let l = 0; l < 2; l++) { // unten die letzten zwei von Liga l+1, oben die ersten zwei von Liga l
    const auf = tab[l].slice(0, AUF), ab = tab[l + 1].slice(-AB);
    neu[l] = neu[l].filter((x) => !auf.includes(x)).concat(ab); neu[l + 1] = neu[l + 1].filter((x) => !ab.includes(x)).concat(auf);
  }
  k.ligen = neu;
  const cl = k.cl ? { stand: k.cl.stand, sieger: k.cl.sieger } : null, saison = k.saison;
  k.saison++; saisonStart(k);
  return { saison, platz, liga: alt, neu: k.liga > alt ? 'auf' : k.liga < alt ? 'ab' : 'bleibt', meister: tab.map((t) => t[0]), cl, clQuali: !!k.cl };
}

export function pruefe(k) { // brauchbarer Spielstand?
  try {
    if (!k || k.v !== 1 || !k.verein || !Array.isArray(k.ligen) || k.ligen.length !== 3) return false;
    const alle = k.ligen.flat();
    if (alle.length !== 24 || new Set(alle).size !== 24 || !alle.includes(ICH) || !alle.every((id) => id === ICH || vereinVon(id))) return false;
    naechstes(klon(k)); ligaTabelle(k);
    return true;
  } catch (_) { return false; }
}
export function laden(speicher) { try { const k = JSON.parse(speicher.getItem(KARRIERE_KEY) || 'null'); return pruefe(k) ? k : null; } catch (_) { return null; } }
export function speichern(speicher, k) { try { speicher.setItem(KARRIERE_KEY, JSON.stringify(k)); return true; } catch (_) { return false; } }
