// Karriere: Ligen, Auf- und Abstieg, Champions League (Peter 26.12.2026), Kader, Training, Geld (27.12.2026, kader.js und verein.js).
// Reine Rechenlogik ohne DOM.
// Der Spielstand k ist ein einfaches JSON-Objekt. Fremde Spiele werden gewürfelt; der Würfel hängt nur an seed, Saison und Paarung,
// ein neu geladener Spielstand ergibt also dieselben Ergebnisse.
import { VEREINE, EUROPA, KRAWALL, LIGEN, CL, ICH, WAPPEN, vereinVon } from './vereine.js';
import { STILE } from '../sim/taktik.js';
import { stadionVon } from '../stadien.js';
import * as T from './kader.js';
import * as V from './verein.js';
import * as TV from './tv.js';
import { wuerfel } from './kader.js';
import { raten, chance, auswuerfeln, VERL, SPIELZEIT } from './chance.js';
import * as S from './statistik.js';
import * as N from './namen.js';
import { farbenOk, farbeSetzen } from './vereinsfarben.js';

export const KARRIERE_KEY = 'bk_karriere';
export const AUF = 2, AB = 2, CL_PLAETZE = 3;
// Saison: L = Ligaspiel, C = Champions-League-Gruppe, H/F = Halbfinale/Finale, K = Krawallspiel (Zerstörung, freiwillig)
export const KALENDER = ['L', 'L', 'C', 'L', 'K', 'L', 'C', 'L', 'L', 'C', 'L', 'H', 'F'];
const klon = (o) => JSON.parse(JSON.stringify(o));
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

// Stärke der eigenen Elf auf der Stufen-Skala 0…4 (20 Punkte = 0, 40 = Leicht, 100 = Weltklasse)
export const mannschaft = (k, pro = 3) => k.elf.slice(0, pro).map((id) => T.tier(k, id)).filter(Boolean);
export const elfNote = (k, pro = 3) => { const m = mannschaft(k, pro); return m.length ? m.reduce((a, x, i) => a + (i ? T.feldNote(x) : T.torNote(x)) * T.frischeFaktor(x), 0) / m.length : 0; };
export const staerke = (k, id) => (id === ICH ? Math.max(0, Math.min(4, (elfNote(k) - 20) / 20)) : vereinVon(id).staerke);
export const name = (k, id) => (id === ICH ? k.verein.name : N.eigenerName(k, 'v', id) || vereinVon(id).name);
const festName = (k, id) => (id === ICH ? k.verein.name : vereinVon(id).name); // Gleichstand in der Tabelle: umbenannte Gegner behalten ihren Platz
export const wappen = (k, id) => (id === ICH ? k.verein.wappen : vereinVon(id).icon);
const heimStadion = (k, id) => { const s = stadionVon(id === ICH ? k.stadion : vereinVon(id).stadion); return s.fertig ? s.id : 'park'; };

// Spielzeile: [heim, gast, Tore heim, Tore gast] und bei knappem Ausgang (Peter 28.12.2026: „keine Remis […] ein Sieg bringt dann nur 2 Punkte
// und für den Verlierer 1 Punkt ähnlich zum Hockey“) dazu 'V' (Verlängerung) oder 'P', Sieger 0|1 (Penalty-Schießen, der Stand bleibt gleich).
// Remis aus Spielständen bis 0.41 haben kein Zeichen und zählen weiter je 1 Punkt.
export const siegerVon = (s) => (s[4] === 'P' ? s[s[5]] : s[2] > s[3] ? s[0] : s[2] < s[3] ? s[1] : null);
function simuliere(k, a, b, wo) {
  const r = wuerfel(k.seed, k.saison, wo, a, b), d = staerke(k, a) - staerke(k, b), m = (x) => Math.max(0.4, Math.min(6, x));
  const t = [poisson(m(2.6 + 0.8 * d), r), poisson(m(2.4 - 0.8 * d), r)];
  if (t[0] !== t[1]) return [a, b, t[0], t[1]];
  const w = r() < 0.5 + 0.08 * d ? 0 : 1; if (r() >= 0.7) return [a, b, t[0], t[1], 'P', w]; // rund 7 von 10 entscheidet schon die Verlängerung
  t[w]++; return [a, b, t[0], t[1], 'V'];
}

export function tabelle(ids, spiele, k) {
  const z = new Map(ids.map((id) => [id, { id, sp: 0, s: 0, u: 0, n: 0, sk: 0, nk: 0, tore: 0, gegen: 0, pkt: 0 }]));
  for (const sp of spiele) { const [a, b, ta, tb, knapp] = sp, w = siegerVon(sp); for (const [id, x, y] of [[a, ta, tb], [b, tb, ta]]) {
    const e = z.get(id); e.sp++; e.tore += x; e.gegen += y;
    if (w === id) { e.s++; e.pkt += knapp ? 2 : 3; if (knapp) e.sk++; } else if (w === null) { e.u++; e.pkt++; } else { e.n++; if (knapp) { e.nk++; e.pkt++; } }
  } }
  return [...z.values()].sort((p, q) => q.pkt - p.pkt || (q.tore - q.gegen) - (p.tore - p.gegen) || q.tore - p.tore || festName(k, p.id).localeCompare(festName(k, q.id), 'de'));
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

export function neueKarriere({ name: n = '', wappen: w = WAPPEN[0], stil = 'ausgewogen', farbe = null } = {}, seed = String(Date.now())) {
  const k = { v: 2, seed, saison: 1, verein: { name: String(n).trim().slice(0, 22) || 'FC Kuschelbär', wappen: WAPPEN.includes(w) ? w : WAPPEN[0] },
    stil: STILE[stil] ? stil : 'ausgewogen', stadion: 'park',
    ligen: [[ICH, ...VEREINE.slice(0, 7).map((x) => x.id)], VEREINE.slice(7, 15).map((x) => x.id), VEREINE.slice(15).map((x) => x.id)],
    clQuali: false, titel: [], album: ['park'], bilanz: [0, 0, 0] };
  vereinStart(k); saisonStart(k); V.marktNeu(k); if (farbe) farbeSetzen(k, ICH, farbe);
  return k;
}
function vereinStart(k, feld = 1, tor = 1, geld = V.START_GELD) { // alles, was seit 0.38 dazugehört
  Object.assign(k, { geld, kader: T.startKader(k.seed, feld, tor), elf: [], naechsteId: 6, bau: { tribuene: 0, licht: 0, imbiss: 0, kamera: 0 }, tv: TV.tvNeu(), sponsor: null, markt: [], anfrage: null, form: [], tagNr: 0, trainiert: false });
  T.elfRichten(k);
}
// Spielstand bis 0.37 (v 1: Sterne und zwei Trainingsbalken) übernehmen: Verein, Liga, Tabellen und Titel bleiben, Sterne werden Taler,
// der Trainingsstand steckt in den Werten der Tiere
export function uebernehmen(k) {
  if (k && k.v === 2 && k.bau && (k.bau.kamera == null || !k.tv)) { const n = klon(k); n.bau.kamera ??= 0; n.tv ??= TV.tvNeu(); return n; } // bis 0.38: noch ohne Tier-TV
  if (!k || k.v !== 1) return k;
  const n = klon(k), z = (x) => Math.max(1, Math.min(4, +x || 1));
  vereinStart(n, z(k.feld), z(k.tor), V.START_GELD + Math.max(0, Math.min(200, +k.sterne || 0)) * 25);
  delete n.feld; delete n.tor; delete n.sterne; n.v = 2; n.umgezogen = true; V.marktNeu(n);
  return n;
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
  let paar, titel;
  if (art === 'L') { paar = spielplan(k.ligen[k.liga])[k.tag].find((p) => p.includes(ICH)); titel = `${LIGEN[k.liga].name}, ${k.tag + 1}. Spieltag`; }
  else if (art === 'C') { paar = spielplan(k.cl.a)[k.cl.tag].find((p) => p.includes(ICH)); titel = `${CL.name}, ${k.cl.tag + 1}. Gruppenspiel`; }
  else if (art === 'H') { paar = [ICH, k.cl.halb]; titel = `${CL.name}, Halbfinale`; }
  else if (art === 'F') { paar = [k.cl.finale, ICH]; titel = `${CL.name}, Finale`; }
  else { paar = [ICH, KRAWALL.id]; titel = 'Krawallspiel'; }
  const heim = paar[0] === ICH, gegner = heim ? paar[1] : paar[0], g = vereinVon(gegner);
  const st = art === 'K' ? k.liga + 1 : g.staerke;
  return { art, gegner, heim, titel, penalty: 1, verl: VERL, stufe: Math.max(0, Math.min(4, Math.round(st))), stil: g.stil, stadion: heimStadion(k, paar[0]), zerst: art === 'K' };
}

function clWeiter(k) { // Gruppe fertig: Halbfinale über Kreuz
  const a = clTabelle(k, 'a').map((x) => x.id), b = clTabelle(k, 'b').map((x) => x.id), platz = a.indexOf(ICH), sieg = siegerVon;
  if (platz === 0) { k.cl.stand = 'halb'; k.cl.halb = b[1]; k.cl.finale = sieg(simuliere(k, b[0], a[1], 'cl-halb')); }
  else if (platz === 1) { k.cl.stand = 'halb'; k.cl.halb = b[0]; k.cl.finale = sieg(simuliere(k, a[0], b[1], 'cl-halb')); }
  else { k.cl.stand = 'aus'; k.cl.sieger = sieg(simuliere(k, sieg(simuliere(k, a[0], b[1], 'cl-halb')), sieg(simuliere(k, b[0], a[1], 'cl-halb')), 'cl-finale')); }
}

// Ergebnis des eigenen Spiels eintragen: r = { tore: [ich, gegner], sieger: 0 ich | 1 gegner, nv: in der Verlängerung, pen: im Penalty-Schießen }
export function eintragen(k, r) {
  const s = naechstes(k);
  if (!s) return null;
  const [ich, er] = r.tore, sieger = r.sieger === 0 || r.sieger === 1 ? r.sieger : ich > er ? 0 : ich < er ? 1 : -1;
  const knapp = sieger < 0 ? '' : r.pen || ich === er ? 'P' : r.nv ? 'V' : '', eng = knapp && sieger === 1; // eng = knapp verloren: Prämie, Fans und Form wie früher beim Remis
  const zeile = [...(s.heim ? [ICH, s.gegner, ich, er] : [s.gegner, ICH, er, ich]), ...(knapp === 'P' ? ['P', s.heim ? sieger : 1 - sieger] : knapp ? [knapp] : [])];
  if (s.art === 'L') {
    k.ligen.forEach((ids, l) => { for (const [a, b] of spielplan(ids)[k.tag]) k.spiele[l].push(l === k.liga && (a === ICH || b === ICH) ? zeile : simuliere(k, a, b, 'liga' + k.tag)); });
    k.tag++;
  } else if (s.art === 'C') {
    for (const g of ['a', 'b']) for (const [a, b] of spielplan(k.cl[g])[k.cl.tag]) k.cl.spiele[g].push(a === ICH || b === ICH ? zeile : simuliere(k, a, b, 'cl' + k.cl.tag));
    if (++k.cl.tag === 3) clWeiter(k);
  } else if (s.art === 'H') {
    if (sieger === 0) k.cl.stand = 'finale';
    else { k.cl.stand = 'aus'; k.cl.sieger = siegerVon(simuliere(k, s.gegner, k.cl.finale, 'cl-finale')); }
  } else if (s.art === 'F') {
    k.cl.stand = sieger === 0 ? 'sieg' : 'aus'; k.cl.sieger = sieger === 0 ? ICH : s.gegner;
    if (sieger === 0) k.titel.push({ saison: k.saison, was: 'cl' });
  } else k.krawall = sieger === 0;
  const buch = S.merken(k, s, r, sieger, knapp); // Statistik (Peter 31.12.2026)
  k.form = [...k.form, sieger === 0 ? 1 : sieger < 0 || eng ? 0 : -1].slice(-3);
  const zeilen = V.abrechnen(k, s, sieger, eng), tv = TV.tvSpieltag(k, s, eng ? -1 : sieger, ich), voll = s.heim ? V.zuschauer(k, s.art) : 0; // (Zuschauer nach dem Ergebnis: Siege locken schon heute Laufkundschaft)
  if (tv && tv.betrag > 0) { zeilen.push({ icon: '📺', text: `${tv.abos} Abos bei Tier-TV`, betrag: tv.betrag }); k.geld += tv.betrag; }
  k.bilanz[sieger === 0 ? 0 : sieger < 0 ? 1 : 2]++;
  if (!k.album.includes(s.stadion)) k.album.push(s.stadion);
  const rz = wuerfel(k.seed, k.saison, k.tagNr, 'folgen'), da = k.elf.slice(0, r.pro || 3);
  const folgen = k.kader.map((x) => T.spieltagFolgen(x, da.includes(x.id), rz)).filter(Boolean);
  k.pos++; gueltigePos(k); naechsterTag(k);
  return { zeilen, geld: zeilen.reduce((x, z) => x + z.betrag, 0), folgen, tv, zuschauer: voll, sieg: sieger === 0, knapp, punkte: s.art === 'L' || s.art === 'C' ? (sieger === 0 ? (knapp ? 2 : 3) : sieger < 0 || eng ? 1 : 0) : null, spiel: s, buch };
}
// ---------- Siegchance, Zuschauen, Schnell-Ergebnis (Peter 28.12.2026) ----------
export const eigeneStufe = (k, pro = 3) => Math.max(0, Math.min(4, (elfNote(k, pro) - 20) / 20));
// Mannschaftsstärke zum Anzeigen (Peter 28.12.2026: „gesamtstärke jedes spielers (durchschnitt)“), gleiche Skala wie die Tiere und wie die
// Stufen in chance.js: Schnitt der Aufstellung samt Müdigkeit; beim Gegner die Stufe, mit der er wirklich spielt (Leicht 40 … Weltklasse 99)
export const elfStaerke = (k, pro = 3) => Math.round(elfNote(k, pro));
export const elfAusgeruht = (k, pro = 3) => { const m = mannschaft(k, pro); return m.length ? Math.round(m.reduce((a, x, i) => a + (i ? T.feldNote(x) : T.torNote(x)), 0) / m.length) : 0; };
export const gegnerStaerke = (s) => Math.min(99, 20 + 20 * s.stufe);
// Vereinsstärke (Peter 31.12.2026: „Vereinsstärke (stärkste Aufstellung) anzeigen“): eigener Verein = beste mögliche Aufstellung, ausgeruht;
// die anderen haben einen festen Wert, das Krawallspiel richtet sich nach der eigenen Liga
export function staerksteElf(k, pro = 3) { // alle Aufstellungen durchrechnen: ein Tier im Tor, der Rest am Feld, jede Tierart einmal → { ids, note }
  let best = { ids: [], note: 0 }; const feld = k.kader.slice().sort((a, b) => T.feldNote(b) - T.feldNote(a));
  for (const tor of k.kader) {
    const arten = new Set([tor.art]), ids = [tor.id]; let sum = T.torNote(tor);
    for (const s of feld) if (ids.length < pro && !arten.has(s.art)) { arten.add(s.art); ids.push(s.id); sum += T.feldNote(s); }
    const note = ids.length === pro ? sum / pro : 0; if (note > best.note) best = { ids, note };
  }
  return best;
}
export const vereinsStaerke = (k, id, pro = 3) => (id === ICH ? Math.round(staerksteElf(k, pro).note) : Math.min(99, Math.round(20 + 20 * (id === KRAWALL.id ? k.liga + 1 : vereinVon(id).staerke))));

// ---------- Namen ändern ----------
export function namenListe(k, id) { // [{ feld, name, original, info }] – zuerst der Verein, dann die Spieler
  if (id === ICH) return [{ feld: 'v', name: k.verein.name, original: null, info: 'Verein' }, ...k.kader.map((s) => ({ feld: String(s.id), name: s.name, original: null, info: T.ARTEN[s.art].name, icon: T.ARTEN[s.art].icon }))];
  return [{ feld: 'v', name: name(k, id), original: vereinVon(id).name, info: 'Verein' }, ...S.gegnerKader(k, id).map((p) => ({ feld: p.id, name: p.name, original: p.original, info: p.rolle }))];
}
// werte = { feld: neuer Name }; leer = Original (eigene: bleibt wie bisher). → '' oder ein Satz, was nicht geht (dann wird nichts geändert)
export function namenSetzen(k, id, werte) {
  const l = namenListe(k, id).map((x) => ({ ...x, neu: (x.feld in werte ? N.sauber(werte[x.feld], N.NAME_MAX[x.feld === 'v' ? 'v' : 's']) : x.name) || x.original || x.name })), sp = l.slice(1);
  const doppelt = sp.find((x, i) => sp.findIndex((y) => y.neu.toLowerCase() === x.neu.toLowerCase()) !== i); // Tore werden im Spiel über den Namen gezählt
  if (doppelt) return `${doppelt.neu} gibt es in dieser Mannschaft schon.`;
  for (const x of l) {
    if (x.neu === x.name) continue;
    if (id !== ICH) N.setzeName(k, x.feld === 'v' ? 'v' : 's', x.feld === 'v' ? id : x.feld, x.neu, x.original);
    else if (x.feld === 'v') k.verein.name = x.neu;
    else { T.tier(k, +x.feld).name = x.neu; S.umbenannt(k, +x.feld, x.name, x.neu); }
  }
  return '';
}
export const spielRaten = (k, s, pro) => raten({ eigen: eigeneStufe(k, pro), stufe: s.stufe, pro, heim: s.heim, stil: s.stil, eigenerStil: k.stil, stadion: s.stadion });
export const spielChance = (k, pro = 3) => { const s = naechstes(k); return s ? chance({ raten: spielRaten(k, s, pro), penalty: !!s.penalty, verl: s.verl }) : null; };
// Wer trifft? Gewichtet nach Schuss, der Tormann fast nie; beim Gegner null (nur der Verein wird genannt)
const schuetzeVon = (k, pro) => (team, r) => {
  if (team) return null;
  const g = mannschaft(k, pro).map((x, i) => [x.name, (i ? 1 : 0.04) * (10 + x.w.schuss)]); let z = r() * g.reduce((a, x) => a + x[1], 0);
  for (const [n, w] of g) if ((z -= w) <= 0) return n;
  return g.length ? g[g.length - 1][0] : null;
};
// Ergebnis (ab = { stand, rest } oder ganzes Spiel) → r für eintragen(). Der Würfel hängt nur am Spieltag: neu laden ändert nichts
export function schnell(k, pro = 3, ab = null) {
  const s = naechstes(k); if (!s) return null;
  const r = ab ? wuerfel(k.seed, k.saison, k.tagNr, 'rest', ab.stand.join(':'), Math.round(ab.rest), ...(ab.verl == null ? [] : ['verl', Math.round(ab.verl)])) : wuerfel(k.seed, k.saison, k.tagNr, 'schnell');
  return { ...auswuerfeln({ raten: spielRaten(k, s, pro), penalty: !!s.penalty, verl: s.verl, schuetze: schuetzeVon(k, pro), ...(ab || {}) }, r), pro, rest: ab ? ab.rest / SPIELZEIT : 1 };
}

function naechsterTag(k) { k.tagNr++; k.trainiert = false; V.marktNeu(k); }

// Das Krawallspiel ist freiwillig; wer auslässt, hat einen Ruhetag
export function auslassen(k) { if (gueltigePos(k) !== 'K') return false; k.kader.forEach((x) => { x.frische = Math.min(100, x.frische + 28); }); k.pos++; gueltigePos(k); naechsterTag(k); return true; }

// Eine Einheit je Spieltag für höchstens drei Tiere → Liste { id, wert, plus } oder null
export function trainieren(k, einheit, ids) {
  const l = [...new Set(ids)].map((id) => T.tier(k, id)).filter(Boolean).slice(0, T.T_TIERE);
  if (k.trainiert || !T.EINHEITEN[einheit] || !l.length || !naechstes(k)) return null;
  k.trainiert = einheit;
  return l.map((x) => T.trainiere(x, einheit));
}
// Vorschlag des Co-Trainers: Müde ausruhen, sonst üben, was am meisten bringt
export function trainingVorschlag(k) {
  const m = k.elf.slice(0, 3).map((id) => T.tier(k, id)).filter(Boolean), matt = k.kader.filter((x) => x.frische < 60).sort((a, b) => a.frische - b.frische);
  if (matt.length >= 2) return { einheit: 'pause', ids: matt.slice(0, T.T_TIERE).map((x) => x.id) };
  const pool = [...m, ...k.kader.filter((x) => !m.includes(x))]; let best = null;
  for (const [id, e] of Object.entries(T.EINHEITEN)) { if (!e.wert) continue;
    const l = pool.filter((x) => (e.wert === 'tor') === (x.id === k.elf[0]) && x.frische >= 50).map((x) => [x.id, T.zuwachs(x, e.wert) * (m.includes(x) ? 1 : 0.7) * (1.4 - x.w[e.wert] / 100)]).sort((a, b) => b[1] - a[1]).slice(0, T.T_TIERE), sum = l.reduce((a, x) => a + x[1], 0);
    if (l.length && (!best || sum > best.sum)) best = { sum, einheit: id, ids: l.map((x) => x[0]) }; }
  return best && best.sum > 0.5 ? { einheit: best.einheit, ids: best.ids } : { einheit: 'pause', ids: k.kader.slice().sort((a, b) => a.frische - b.frische).slice(0, 3).map((x) => x.id) };
}

// Saison abrechnen und die nächste beginnen → { platz, liga, neu: 'auf'|'ab'|'bleibt', meister, cl }
export function saisonAbschluss(k) {
  if (naechstes(k)) return null;
  const tab = k.ligen.map((_, l) => ligaTabelle(k, l).map((x) => x.id)), alt = k.liga, platz = tab[alt].indexOf(ICH) + 1;
  if (platz === 1) k.titel.push({ saison: k.saison, was: 'liga' + alt });
  S.saisonMerken(k, platz);
  k.clQuali = alt === 2 && platz <= CL_PLAETZE;
  const neu = tab.map((t) => t.slice());
  for (let l = 0; l < 2; l++) { // unten die letzten zwei von Liga l+1, oben die ersten zwei von Liga l
    const auf = tab[l].slice(0, AUF), ab = tab[l + 1].slice(-AB);
    neu[l] = neu[l].filter((x) => !auf.includes(x)).concat(ab); neu[l + 1] = neu[l + 1].filter((x) => !ab.includes(x)).concat(auf);
  }
  k.ligen = neu;
  const cl = k.cl ? { stand: k.cl.stand, sieger: k.cl.sieger } : null, saison = k.saison;
  const zeilen = V.saisonGeld(k, platz, alt === 2 ? platz <= CL_PLAETZE : platz <= AUF, !!cl && cl.stand === 'sieg');
  const vorher = new Map(k.kader.map((x) => [x.id, T.note(x)])); k.kader.forEach(T.aelter);
  k.sponsor = null; k.saison++; saisonStart(k); k.trainiert = false; V.marktNeu(k);
  const gewachsen = k.kader.map((x) => ({ id: x.id, plus: T.note(x) - vorher.get(x.id) })).filter((x) => x.plus > 0);
  return { zeilen, gewachsen, saison, platz, liga: alt, neu: k.liga > alt ? 'auf' : k.liga < alt ? 'ab' : 'bleibt', meister: tab.map((t) => t[0]), cl, clQuali: !!k.cl };
}

export function pruefe(k) { // brauchbarer Spielstand?
  try {
    if (!k || k.v !== 2 || !k.verein || !Array.isArray(k.ligen) || k.ligen.length !== 3) return false;
    const alle = k.ligen.flat();
    if (alle.length !== 24 || new Set(alle).size !== 24 || !alle.includes(ICH) || !alle.every((id) => id === ICH || vereinVon(id))) return false;
    if (!Array.isArray(k.kader) || k.kader.length < T.ELF || k.kader.length > T.KADER_MAX || !k.kader.every(T.tierOk) || new Set(k.kader.map((x) => x.id)).size !== k.kader.length) return false;
    if (!Array.isArray(k.elf) || k.elf.length !== T.ELF || !k.elf.every((id) => T.tier(k, id)) || new Set(k.elf).size !== T.ELF) return false;
    if (!(k.geld >= 0) || !k.bau || !Object.keys(V.BAU).every((b) => k.bau[b] >= 0 && k.bau[b] <= V.BAU[b].kosten.length) || !Array.isArray(k.markt) || !k.markt.every((x) => x.preis > 0 && T.tierOk(x.s)) || !Array.isArray(k.form) || !TV.tvOk(k.tv) || !N.namenOk(k.namen) || !farbenOk(k.farben)) return false;
    naechstes(klon(k)); ligaTabelle(k);
    return true;
  } catch (_) { return false; }
}
export function laden(speicher) { try { const k = uebernehmen(JSON.parse(speicher.getItem(KARRIERE_KEY) || 'null')); if (k && !S.buchOk(k.st)) delete k.st; return pruefe(k) ? k : null; } catch (_) { return null; } }
export function speichern(speicher, k) { try { speicher.setItem(KARRIERE_KEY, JSON.stringify(k)); return true; } catch (_) { return false; } }
