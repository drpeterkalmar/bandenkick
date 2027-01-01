// Statistiken der Karriere (Peter 31.12.2026: „Mehr Statistiken zu allen Ligen, Spielern und Mannschaften - alles was die Daten hergeben“,
// „Orientiere dich hier an bekannten Fußballmanager Simulationen“). Reine Rechenlogik ohne DOM.
// Alles über die laufende Saison wird aus den gespeicherten Ergebnissen berechnet (k.spiele, k.cl.spiele), gilt also auch für alte Spielstände.
import { VEREINE, EUROPA, LIGEN, CL, ICH, vereinVon } from './vereine.js';
import { wuerfel, tier } from './kader.js';
import { tabelle, siegerVon } from './karriere.js';
import { SPIELZEIT } from './chance.js';
import { eigenerName } from './namen.js';

// ---------- Bewerb: Liga 0|1|2 oder Champions-League-Gruppe 'a'|'b' ----------
export function bewerb(k, w) {
  const cl = w === 'a' || w === 'b', ids = cl ? k.cl && k.cl[w] : k.ligen[w];
  if (!ids) return null;
  return { w, cl, ids, spiele: cl ? k.cl.spiele[w] : k.spiele[w], jeRunde: ids.length / 2, icon: cl ? CL.icon : LIGEN[w].icon, name: cl ? `${CL.name}, Gruppe ${w.toUpperCase()}` : LIGEN[w].name };
}
// Die Ergebnisse stehen Spieltag für Spieltag hintereinander
export function runden(b) { const l = []; for (let i = 0; i < b.spiele.length; i += b.jeRunde) l.push(b.spiele.slice(i, i + b.jeRunde)); return l; }
export const spieleVon = (b, id) => b.spiele.map((s, i) => ({ s, runde: Math.floor(i / b.jeRunde) })).filter((x) => x.s[0] === id || x.s[1] === id);

// Ein Spiel aus Sicht eines Vereins → { gegner, heim, tore, gegen, knapp: ''|'V'|'P', art: 'S'|'U'|'N' }
export function sicht(s, id) {
  const heim = s[0] === id, w = siegerVon(s);
  return { gegner: heim ? s[1] : s[0], heim, tore: heim ? s[2] : s[3], gegen: heim ? s[3] : s[2], knapp: s[4] || '', art: w === id ? 'S' : w === null ? 'U' : 'N' };
}
export const form = (b, id, n = 5) => spieleVon(b, id).slice(-n).map((x) => sicht(x.s, id));

// Heim- und Auswärtstabelle: nur die Spiele der jeweiligen Seite zählen
export function tabelleWo(k, b, wo = 'alle') {
  const z = new Map(tabelle(b.ids, b.spiele, k).map((x) => [x.id, x]));
  if (wo === 'alle') return [...z.values()];
  const l = [...z.values()].map(({ id }) => {
    const e = { id, sp: 0, s: 0, u: 0, n: 0, sk: 0, nk: 0, tore: 0, gegen: 0, pkt: 0 };
    for (const { s } of spieleVon(b, id)) { const x = sicht(s, id); if (x.heim !== (wo === 'heim')) continue;
      e.sp++; e.tore += x.tore; e.gegen += x.gegen;
      if (x.art === 'S') { e.s++; e.pkt += x.knapp ? 2 : 3; if (x.knapp) e.sk++; } else if (x.art === 'U') { e.u++; e.pkt++; } else { e.n++; if (x.knapp) { e.nk++; e.pkt++; } } }
    return e;
  });
  return l.sort((p, q) => q.pkt - p.pkt || (q.tore - q.gegen) - (p.tore - p.gegen) || q.tore - p.tore); // Gleichstand: Reihenfolge der Gesamttabelle bleibt
}
// Platz jedes Vereins nach jedem Spieltag → Map id → [Platz, …]
export function platzVerlauf(k, b) {
  const v = new Map(b.ids.map((id) => [id, []])), n = Math.floor(b.spiele.length / b.jeRunde);
  for (let r = 1; r <= n; r++) tabelle(b.ids, b.spiele.slice(0, r * b.jeRunde), k).forEach((x, i) => v.get(x.id).push(i + 1));
  return v;
}

// Serien: laufend und längste der Saison
const laenge = (l, ok) => { let max = 0, n = 0; for (const x of l) { n = ok(x) ? n + 1 : 0; max = Math.max(max, n); } return { jetzt: n, max }; };
export function serien(b, id) {
  const l = spieleVon(b, id).map((x) => sicht(x.s, id));
  return { siege: laenge(l, (x) => x.art === 'S'), ungeschlagen: laenge(l, (x) => x.art !== 'N'), niederlagen: laenge(l, (x) => x.art === 'N'), zuNull: laenge(l, (x) => x.gegen === 0), getroffen: laenge(l, (x) => x.tore > 0) };
}

// Zahlen und Rekorde eines Bewerbs in dieser Saison
export function bewerbZahlen(k, b) {
  const sp = b.spiele, n = sp.length; if (!n) return null;
  const tore = sp.reduce((a, s) => a + s[2] + s[3], 0), sieger = sp.map(siegerVon), tab = tabelle(b.ids, sp, k);
  const meist = (l, wert) => l.reduce((a, x) => (a === null || wert(x) > wert(a) ? x : a), null);
  const beste = (art) => { const l = b.ids.map((id) => ({ id, n: serien(b, id)[art].max })), m = Math.max(...l.map((x) => x.n)); return { n: m, ids: l.filter((x) => x.n === m).map((x) => x.id) }; };
  const zuNull = b.ids.map((id) => ({ id, n: spieleVon(b, id).filter((x) => sicht(x.s, id).gegen === 0).length })), zMax = Math.max(...zuNull.map((x) => x.n));
  return {
    spiele: n, tore, schnitt: tore / n,
    heim: sp.filter((s, i) => sieger[i] === s[0]).length, gast: sp.filter((s, i) => sieger[i] === s[1]).length, remis: sieger.filter((x) => x === null).length,
    verlaengert: sp.filter((s) => s[4] === 'V').length, penalty: sp.filter((s) => s[4] === 'P').length,
    hoechster: meist(sp, (s) => Math.abs(s[2] - s[3]) * 100 + s[2] + s[3]), torreich: meist(sp, (s) => s[2] + s[3]),
    angriff: meist(tab, (x) => x.tore), abwehr: meist(tab, (x) => -x.gegen),
    siegSerie: beste('siege'), ungeschlagen: beste('ungeschlagen'), zuNull: { n: zMax, ids: zuNull.filter((x) => x.n === zMax).map((x) => x.id) },
  };
}

// ---------- Mannschaften der Gegner ----------
// Die Gegner hatten bisher keine Namen. Wie die Ergebnisse fremder Spiele hängen sie nur am Würfel des Spielstands: immer dieselben vier je Verein
const NAMEN = ['Pünktchen', 'Rübe', 'Keks', 'Wuschel', 'Socke', 'Pfeffer', 'Zimt', 'Krümel', 'Flitz', 'Muffin', 'Knopf', 'Schoko', 'Brösel', 'Fussel', 'Nuss', 'Mütze', 'Pixel', 'Waffel', 'Kiesel', 'Tapsi', 'Murmel', 'Brezel', 'Lakritz', 'Rakete',
  'Möhre', 'Schnuffi', 'Karamell', 'Pudding', 'Zottel', 'Klecks', 'Paprika', 'Blitz', 'Honig', 'Strudel', 'Pommes', 'Trüffel', 'Dotter', 'Fleck', 'Toffee', 'Bommel', 'Kringel', 'Mango', 'Ziegel', 'Pogo', 'Holunder', 'Kakao', 'Stups', 'Wirbel',
  'Gurke', 'Schnipsel', 'Mokka', 'Knödel', 'Pistazie', 'Turbo', 'Rosine', 'Quaste', 'Kastanie', 'Popcorn', 'Ingwer', 'Flocke', 'Radieschen', 'Zwirbel', 'Limo', 'Marille'];
export const ROLLEN = ['Tor', 'Abwehr', 'Mitte', 'Angriff'];
const TOR_GEWICHT = [0.04, 0.7, 1.3, 2.1], VORL_GEWICHT = [0.25, 0.9, 1.9, 1];
const VORLAGE = 0.5; // Anteil der Tore mit Vorlage (in echten Computerspielen 0,3 bis 0,6)
const ALLE = [...VEREINE, ...EUROPA];
export function gegnerKader(k, id) {
  const i = ALLE.findIndex((x) => x.id === id); if (i < 0) return [];
  const l = NAMEN.slice(), r = wuerfel(k.seed, 'namen'); for (let a = l.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [l[a], l[b]] = [l[b], l[a]]; }
  const w = wuerfel(k.seed, 'kader', id);
  return ROLLEN.map((rolle, p) => ({ id: `${id}:${p}`, verein: id, name: eigenerName(k, 's', `${id}:${p}`) || l[(i * 4 + p) % l.length], original: l[(i * 4 + p) % l.length], rolle, tor: TOR_GEWICHT[p] * (0.7 + 0.6 * w()), vorl: VORL_GEWICHT[p] * (0.7 + 0.6 * w()) }));
}
const zieh = (l, gew, r) => { let z = r() * l.reduce((a, x) => a + gew(x), 0); for (const x of l) if ((z -= gew(x)) <= 0) return x; return l[l.length - 1]; };
// Wer hat für einen Gegner getroffen und vorgelegt? Hängt nur an der Paarung → [{ wer, vor }] (vor = null: ohne Vorlage)
export function treffer(k, w, s, id, l = gegnerKader(k, id)) {
  const n = s[0] === id ? s[2] : s[3], e = l.length ? imBuch(k, w, s, id) : null;
  if (e) { // gegen euch gespielt: die echten Schützen. Doppelt gezählte Tore stehen zweimal da, Eigentore ohne Schützen
    const t = e.f.filter((x) => x[1] === 1).flatMap((x) => Array.from({ length: x[2] }, () => ({ wer: l[x[3] - 1] || null, vor: l[x[4] - 1] || null, bekannt: x[3] !== 0 })));
    if (t.length === n && t.every((x) => x.bekannt)) return t;
  }
  const r = wuerfel(k.seed, k.saison, 'treffer', w, s[0], s[1], id);
  return Array.from({ length: l.length ? n : 0 }, () => { const wer = zieh(l, (x) => x.tor, r), mit = r() < VORLAGE; const vor = zieh(l.filter((x) => x !== wer), (x) => x.vorl, r); return { wer, vor: mit ? vor : null }; });
}

// Peter 31.12.2026 („Den Namen der Torschützen der Gegner scheinen nicht auf“): wer vom Gegner am Feld steht, in der Reihenfolge der Plätze (Platz 0 = Tor)
const ELF = { 1: [0], 2: [0, 3], 3: [0, 1, 3], 4: [0, 1, 2, 3] };
export const gegnerElf = (k, id, pro = 3) => { const l = gegnerKader(k, id); return l.length ? ELF[Math.max(1, Math.min(4, pro))].map((i) => l[i]) : []; };
const imBuch = (k, w, s, id) => ((s[0] === ICH || s[1] === ICH) && k.st ? k.st.spiele.find((x) => x.sa === k.saison && x.g === id && x.art === (typeof w === 'string' ? 'C' : 'L')) || null : null);

// ---------- Spielervergleich aller Vereine (Peter 31.12.2026: „wer die genausten Pässe oder die härtesten Schüsse hat“) ----------
// Spiele gegen euch: im Spiel gemessen (Buch, gz). Spiele der anderen untereinander: Würfel nach dem Können (Vereinsstärke, Rolle, eigene Begabung)
const GF = ['pass', 'an', 'schuss', 'aufs', 'par', 'hart', 'top'], GMAX = ['hart', 'top'];
const ROLLEN_PLUS = [{ pass: -8, schuss: -25, tempo: -12, tor: 0 }, { pass: 2, schuss: -10, tempo: -2, tor: -60 }, { pass: 9, schuss: 0, tempo: 2, tor: -60 }, { pass: -3, schuss: 10, tempo: 6, tor: -60 }];
export function koennen(k, p, rolle) {
  const v = ALLE.find((x) => x.id === p.verein), r = wuerfel(k.seed, 'koennen', p.id), basis = 25 + 16 * (v ? v.staerke : 1);
  return Object.fromEntries(['pass', 'schuss', 'tempo', 'tor'].map((f) => [f, Math.max(3, Math.min(97, basis + ROLLEN_PLUS[rolle][f] + 26 * (r() - 0.5))) / 100]));
}
function gegnerZahlen(q, rolle, tore, anteil, r) {
  const f = rolle ? 1 : 0, x = { pass: anzahl((f ? 5.6 : 1.6) * anteil, r), an: 0, schuss: 0, aufs: 0, par: 0, hart: 0, top: 0 };
  for (let j = 0; j < x.pass; j++) if (r() < 0.4 + 0.35 * q.pass) x.an++;
  x.aufs = tore + anzahl((f ? 1.5 : 0.1) * (0.4 + q.schuss) * anteil, r); x.schuss = x.aufs + anzahl((f ? 0.8 : 0.1) * anteil, r);
  x.par = anzahl((f ? 0.05 : 3.2 + 2.6 * q.tor) * anteil, r); x.hart = x.schuss ? 17 + 10 * q.schuss + 4 * r() : 0; x.top = (f ? 6.4 : 5.4) + 1.8 * q.tempo + 0.5 * r();
  return x;
}
// xG für ausgewürfelte Spiele: aus Schüssen und Toren, mit eigenem Würfel, damit sich an den übrigen Werten nichts ändert
// Mittlere Chance bei Tor (gemessen 0,47) und bei vergebenem Schuss: so gewählt, dass über viele Spiele xG = Tore gilt (die Würfel geben je Tor verschieden viele Schüsse)
const XG_TOR = 0.47, XG_DANEBEN = { gegner: 0.198, tormann: 0.241, eigen: 0.375, wir: 0.351 };
const xgWurf = (schuss, tore, r, art) => { let s = 0; for (let j = 0; j < Math.max(schuss, tore); j++) s += (j < tore ? XG_TOR : XG_DANEBEN[art]) * (0.4 + 1.2 * r()); return s; };
const hundert = (x) => Math.round(100 * (x || 0));
// Werte einer Gegnermannschaft in einem Spiel → [{ p, tore, vorl, pass, …, geg, zu }]; nur, wer am Feld war
function gegnerSpiel(k, w, s, id, l, qs) {
  const e = imBuch(k, w, s, id), t = treffer(k, w, s, id, l), gegen = s[0] === id ? s[3] : s[2], r = wuerfel(k.seed, k.saison, 'werte', w, s[0], s[1], id), da = e && e.gz ? ELF[e.gz.length] : ELF[4], rx = wuerfel(k.seed, k.saison, 'xg', w, s[0], s[1], id);
  const xg = (x, i, n, tore) => { // gegen euch gemessen (gx); gemessene Spiele vor 0.50 haben keine xG und zählen dafür nicht mit
    if (e && e.gz) return e.gx ? { xsp: 1, xtore: e.gx.t[n], xg: e.gx.s[n] / 100, xtw: i ? 0 : 1, xgg: i ? 0 : e.gx.g / 100, xgt: i ? 0 : e.gx.gt } : {};
    return { xsp: 1, xtore: tore, xg: xgWurf(x.schuss, tore, rx, 'gegner'), xtw: i ? 0 : 1, xgg: i ? 0 : xgWurf(gegen + x.par + 1, gegen, rx, 'tormann'), xgt: i ? 0 : gegen };
  };
  const aus = da.map((i, n) => {
    const p = l[i], tore = t.filter((x) => x.wer === p).length, x = e && e.gz ? Object.fromEntries(GF.map((f, j) => [f, e.gz[n][j]])) : gegnerZahlen(qs[i], i, tore, 1, r);
    return { p, ...x, ...xg(x, i, n, tore), tore, vorl: t.filter((y) => y.vor === p).length, geg: i ? 0 : gegen, zu: !i && !gegen ? 1 : 0, tw: i ? 0 : 1, sp: 1 };
  });
  if (e && !e.gz) { // Schnell-Ergebnis gegen euch: gleiche Summen wie im Spielbericht
    const su = aus.reduce((a, x) => a + x.xg, 0), feld = aus.filter((x) => !x.tw), soll = e.xg ? e.xg[1] / 100 : su;
    for (const x of aus) { if (su > 0) x.xg *= soll / su; else if (!x.tw) x.xg = soll / feld.length; if (x.tw) { if (e.xg) x.xgg = e.xg[0] / 100; x.xgt = e.f.filter((f) => !f[1]).length; } }
  }
  return aus;
}
// Spiele mit xG, Tore darin (jedes einmal), xG; als Tormann: Spiele, xG des Gegners, Gegentore ohne Eigentore
const XF = ['xsp', 'xtore', 'xg', 'xtw', 'xgg', 'xgt'], XKOMMA = ['xg', 'xgg'];
const WF = ['sp', 'tore', 'vorl', ...GF, 'geg', 'zu', 'tw', ...XF]; // so stehen die Werte in k.st.ewig (tw = Spiele im Tor)
const leerWert = () => Object.fromEntries(WF.map((f) => [f, 0]));
const plusWert = (o, x) => { for (const f of WF) o[f] = GMAX.includes(f) ? Math.max(o[f], x[f] || 0) : o[f] + (x[f] || 0); return o; };
function gegnerSaison(k, w) { // Map Kennung → { p, …Werte } der laufenden Saison
  const m = new Map(), mann = new Map();
  for (const b of (w === 'cl' ? ['a', 'b'] : [w]).map((x) => bewerb(k, x)).filter(Boolean)) for (const s of b.spiele) for (const id of [s[0], s[1]]) {
    if (id === ICH) continue; if (!mann.has(id)) { const l = gegnerKader(k, id); mann.set(id, [l, l.map((p, i) => koennen(k, p, i))]); }
    const [l, q] = mann.get(id); for (const x of gegnerSpiel(k, b.w, s, id, l, q)) { if (!m.has(x.p.id)) m.set(x.p.id, leerWert()); plusWert(m.get(x.p.id), x); }
  }
  return m;
}
// Eure Tiere im Tor: { '3L': { Kennung: [Spiele, Gegentore, zu null, Paraden] } }; wird bei älteren Ständen aus dem Buch aufgebaut
const TWF = ['tw', 'geg', 'zu', 'par'];
const twDazu = (tw, key, id, geg, par) => { const s = tw[key] || (tw[key] = {}), l = s[id] || (s[id] = [0, 0, 0, 0]); l[0]++; l[1] += geg; l[2] += geg ? 0 : 1; l[3] += par; };
const imTor = (k) => { const st = buch(k); if (!st.tw) { st.tw = {}; for (const x of st.spiele) if (x.z[0]) twDazu(st.tw, x.sa + ART[x.art], x.z[0][0], x.e[1], x.z[0][4]); } return st.tw; };
export function torwartWerte(k, filter = () => true) { // [{ id, name, art, da, tw, geg, zu, par }]
  const m = new Map(); for (const [key, s] of Object.entries(imTor(k))) if (filter(parseInt(key, 10), key.slice(-1))) for (const [id, l] of Object.entries(s)) { const o = m.get(id) || { tw: 0, geg: 0, zu: 0, par: 0 }; TWF.forEach((f, i) => { o[f] += l[i]; }); m.set(id, o); }
  return [...m].map(([id, o]) => { const da = tier(k, +id), t = buch(k).tiere[id]; return { id: +id, name: da ? da.name : t ? t.n : '?', art: da ? da.art : t && t.a, da: !!da, ...o }; });
}
// w = 0|1|2|'cl'|'alle', zeit = 'saison'|'ewig' → [{ id, name, verein, tier (nur eigene), …WF }]
export function spielerWerte(k, w, zeit = 'saison') {
  const ws = w === 'alle' ? [0, 1, 2, 'cl'] : [w], st = buch(k), m = new Map(), liga = new Map(st.chronik.map((c) => [c.sa, c.l])); liga.set(k.saison, k.liga);
  const rein = (id, x) => plusWert(m.get(id) || m.set(id, leerWert()).get(id), x), sa = (s) => zeit === 'ewig' || s === k.saison;
  for (const q of ws) {
    for (const [id, x] of gegnerSaison(k, q)) rein(id, x);
    if (zeit === 'ewig') for (const [id, l] of Object.entries((st.ewig || {})[q] || {})) rein(id, Object.fromEntries(WF.map((f, i) => [f, l[i]])));
  }
  const kader = new Map(), l = [...m].map(([id, x]) => { const v = id.split(':')[0]; if (!kader.has(v)) kader.set(v, gegnerKader(k, v)); const p = kader.get(v).find((y) => y.id === id); return p ? { id, name: p.name, verein: v, ...x } : null; }).filter(Boolean);
  const mein = (s, a) => sa(s) && ws.some((q) => (q === 'cl' ? a === 'C' : a === 'L' && liga.get(s) === q)), tor = new Map(torwartWerte(k, mein).map((x) => [x.id, x]));
  for (const t of tierWerte(k, mein)) { const g = tor.get(t.id) || { tw: 0, geg: 0, zu: 0, par: 0 }; l.push({ id: 't' + t.id, name: t.name, verein: ICH, tier: t.id, ...Object.fromEntries(WF.map((f) => [f, t[f] || 0])), ...Object.fromEntries(TWF.map((f) => [f, g[f]])) }); }
  return l;
}
// Rekorde einer Liga über alle Saisonen → { sieg, torreich: { s, sa }, punkte, tore: { id|name, verein, n, sa }, meister: [[id, n]] } (Einträge fehlen, solange es nichts gibt)
const abstand = (s) => Math.abs(s[2] - s[3]) * 100 + s[2] + s[3], summe = (s) => s[2] + s[3], top = (l, f) => l.reduce((a, s) => (!a || f(s) > f(a) ? s : a), null);
export function ligaRekorde(k, w) {
  const c = buch(k).chronik, b = bewerb(k, w), o = {}, best = (n, f, l) => { const x = top(l.filter((y) => y && y.s), (y) => f(y.s)); if (x) o[n] = x; };
  for (const [n, f] of [['sieg', abstand], ['torreich', summe]]) best(n, f, [...c.map((x) => (x.rk && x.rk[w] ? { s: x.rk[w][n === 'sieg' ? 0 : 1], sa: x.sa } : null)), { s: top(b.spiele, f), sa: k.saison }]);
  const pkt = top(c.map((x) => ({ id: x.t[w][0][0], n: x.t[w][0][1], sa: x.sa })), (x) => x.n); if (pkt) o.punkte = pkt;
  const jetzt = spielerWerte(k, w).sort((a, z) => z.tore - a.tore)[0], tj = top([...c.map((x) => (x.tj[w] ? { name: x.tj[w][0], verein: x.tj[w][1], n: x.tj[w][2], sa: x.sa } : null)), jetzt && jetzt.tore ? { name: jetzt.name, verein: jetzt.verein, n: jetzt.tore, sa: k.saison } : null].filter(Boolean), (x) => x.n); if (tj) o.tore = tj;
  const m = new Map(); for (const x of c) m.set(x.t[w][0][0], (m.get(x.t[w][0][0]) || 0) + 1); o.meister = [...m].sort((a, z) => z[1] - a[1]);
  return o;
}
function ewigDazu(k) { // am Saisonende: Werte der Gegner zu den ewigen legen, danach sind die Ergebnisse weg
  const st = buch(k), e = st.ewig || (st.ewig = {});
  for (const w of [0, 1, 2, 'cl']) for (const [id, x] of gegnerSaison(k, w)) { const s = e[w] || (e[w] = {}), alt = s[id] ? Object.fromEntries(WF.map((f, i) => [f, s[id][i] || 0])) : leerWert(), n = plusWert(alt, x); s[id] = WF.map((f) => (GMAX.includes(f) ? eins(n[f]) : XKOMMA.includes(f) ? hundert(n[f]) / 100 : n[f])); }
}

// ---------- Eigene Tiere: Werte je Spiel, Saison und Bewerb (werden seit dieser Version mitgeschrieben) ----------
// k.st = { v, ab: [Saison, Spieltag des ersten Eintrags], tiere: { id: { n, a, s: { '3L': [...FELDER] } } }, spiele: [...], rek: {...}, chronik: [...] }
export const FELDER = ['sp', 'tore', 'vorl', 'schuss', 'aufs', 'pass', 'an', 'par', 'gew', 'geg', 'zu', 'meter', 'note', 'mvp', 'top', 'hart']; // note = Summe × 10
const MAXIMA = ['top', 'hart'], SPIELE_MAX = 60, CHRONIK_MAX = 100, NULL = ['schuss', 'aufs', 'pass', 'an', 'par', 'gew', 'geg', 'meter', 'top', 'hart', 'tore', 'vorl'];
const ART = { L: 'L', C: 'C', H: 'C', F: 'C', K: 'K' };
export function buch(k) { return k.st || (k.st = { v: 1, ab: [k.saison, k.tagNr], tiere: {}, spiele: [], rek: {}, chronik: [] }); }
export const buchOk = (st) => st == null || !!(st.v === 1 && Array.isArray(st.ab) && st.tiere && Object.values(st.tiere).every((t) => t && typeof t.n === 'string' && t.s && Object.values(t.s).every((x) => Array.isArray(x) && x.length === FELDER.length && x.every(Number.isFinite))) && Array.isArray(st.spiele) && (st.xg == null || typeof st.xg === 'object') && st.rek && Array.isArray(st.chronik));

// Eigene Tiere, xG: st.xg = { '3L': { Kennung: [Werte wie XF, xG in Hundertsteln] } }. Eigene Ablage, weil FELDER in alten Ständen eine feste Länge hat
function xgDazu(st, key, id, x) { const a = st.xg || (st.xg = {}), s = a[key] || (a[key] = {}), l = s[id] || (s[id] = XF.map(() => 0)); XF.forEach((f, i) => { l[i] += XKOMMA.includes(f) ? hundert(x[f]) : x[f] || 0; }); }
function xgWerte(k, id, filter) {
  const o = Object.fromEntries(XF.map((f) => [f, 0]));
  for (const [key, s] of Object.entries(buch(k).xg || {})) if (s[id] && filter(parseInt(key, 10), key.slice(-1))) XF.forEach((f, i) => { o[f] += s[id][i] / (XKOMMA.includes(f) ? 100 : 1); });
  return o;
}

const eins = (x) => Math.round(x * 10) / 10;
function anzahl(l, r) { const g = Math.exp(-l); let n = 0, p = r(); while (p > g && n < 30) { n++; p *= r(); } return n; }
// Note 3,0 … 10 wie im Fußballmanager: 6 = in Ordnung, ab 7,5 stark
export function noteVon(x, tor, sieger) {
  const quote = x.pass >= 3 ? x.an / x.pass - 0.5 : 0, erg = sieger === 0 ? 0.4 : sieger === 1 ? -0.4 : 0;
  const n = 6 + erg + 0.7 * Math.min(5, x.tore) + 0.5 * x.vorl + quote + (tor ? 0.22 * x.par - 0.3 * x.geg + (x.geg ? 0 : 0.8) : 0.1 * Math.max(0, x.aufs - x.tore) + 0.12 * x.gew + 0.15 * x.par - 0.25);
  return eins(Math.max(3, Math.min(10, n)));
}
// Zahlen für ein ausgewürfeltes Spiel (oder den Rest davon); Mittelwerte aus 16 echten Computerspielen zu 2 × 1 min, dazu die Werte der Tiere
function wuerfeln(k, elf, folge, anteil, r) {
  const x = elf.map(() => Object.fromEntries(NULL.map((f) => [f, 0]))), er = { schuss: 0, aufs: 0, pass: 0, an: 0, gew: 0 }, w = (i, n) => elf[i].w[n] / 100, vor = [];
  const verteile = (n, gew, tu) => { const l = elf.map((_, i) => ({ i, g: gew(i) })); for (let j = 0; j < n; j++) tu(x[zieh(l, (q) => q.g, r).i]); };
  for (const t of folge) {
    if (t.team) { x[0].geg++; er.aufs++; er.schuss++; vor.push(-1); continue; }
    const i = elf.findIndex((s) => s.name === t.wer); if (i < 0) { vor.push(-1); continue; }
    x[i].tore++; x[i].aufs++; x[i].schuss++;
    const v = elf.length > 1 && r() < VORLAGE ? zieh(elf.map((_, j) => ({ j, g: j === i ? 0 : (j ? 1 : 0.25) * (0.4 + w(j, 'pass')) })), (q) => q.g, r).j : -1; if (v >= 0) x[v].vorl++; vor.push(v);
  }
  const mal = anteil * (elf.length - 1) / 2;
  verteile(anzahl(4.6 * anteil, r), (i) => (i ? 1 : 0.25) * (0.3 + w(i, 'schuss')), (e) => { e.aufs++; e.schuss++; });
  verteile(anzahl(2.2 * anteil, r), (i) => (i ? 1 : 0.4) * (0.3 + w(i, 'schuss')), (e) => { e.schuss++; });
  verteile(anzahl(4.6 * anteil, r), (i) => (i ? 0.1 : 1.8), (e) => { e.par++; er.aufs++; er.schuss++; }); er.schuss += anzahl(2.2 * anteil, r);
  elf.forEach((s, i) => {
    x[i].pass = anzahl((i ? 5.6 : 1) * anteil, r); for (let j = 0; j < x[i].pass; j++) if (r() < 0.4 + 0.35 * w(i, 'pass')) x[i].an++;
    x[i].gew = anzahl((i ? 2.8 : 0.7) * anteil * (0.6 + 0.8 * w(i, 'zwei')), r); x[i].meter = (i ? 458 : 205) * anteil * (0.88 + 0.24 * r());
    x[i].top = (i ? 6.4 : 5.4) + 1.8 * w(i, 'tempo') + 0.5 * r(); x[i].hart = x[i].schuss ? 17 + 10 * w(i, 'schuss') + 4 * r() : 0;
  });
  er.pass = anzahl(11 * mal, r); for (let j = 0; j < er.pass; j++) if (r() < 0.55) er.an++; er.gew = anzahl(6.3 * mal, r);
  return { x, er, vor, besitz: 0.5 + 0.16 * (r() - 0.5) };
}

// Spiel ins Buch schreiben. s = Spiel aus naechstes(k), r = Ergebnis: folge [{ t, team, pts, wer }], zahlen (aus sim/spielzahlen.js) = im Spiel gezählt,
// rest = Anteil 0…1, der danach nur ausgewürfelt wurde (ab folge[restAb]). Vor dem Weiterstellen des Kalenders aufrufen
export function merken(k, s, r, sieger, knapp) {
  const st = buch(k), elf = k.elf.slice(0, r.pro || 3).map((id) => tier(k, id)).filter(Boolean), w = wuerfel(k.seed, k.saison, k.tagNr, 'zahlen'); if (!elf.length) return null;
  const folge = r.folge ? r.folge.map((t) => ({ ...t })) : [0, 1].flatMap((team) => Array.from({ length: r.tore[team] }, () => ({ t: w() * SPIELZEIT, team, pts: 1, wer: team ? null : zieh(elf.map((x, i) => ({ n: x.name, g: (i ? 1 : 0.04) * (10 + x.w.schuss) })), (q) => q.g, w).n }))).sort((a, b) => a.t - b.t);
  const z = r.zahlen || null, ab = z ? (r.restAb ?? folge.length) : 0, anteil = z ? Math.max(0, Math.min(1, r.rest || 0)) : 1;
  const g = !z || anteil > 0 || folge.length > ab ? wuerfeln(k, elf, folge.slice(ab), anteil, w) : null;
  const x = elf.map((_, i) => { const a = z && z.sp[i], b = g && g.x[i], o = {}; for (const f of NULL) o[f] = MAXIMA.includes(f) ? Math.max(a ? a[f] : 0, b ? b[f] : 0) : (a ? a[f] : 0) + (b ? b[f] : 0); return o; });
  const vor = [...(z ? z.tore.slice(0, ab).map((t) => t.vor) : []), ...(g ? g.vor : [])];
  const er = Object.fromEntries(['schuss', 'aufs', 'pass', 'an', 'gew'].map((f) => [f, (z ? z.er[f] : 0) + (g ? g.er[f] : 0)])), besitz = z && g ? z.besitz * (1 - anteil) + g.besitz * anteil : (z || g).besitz;
  // xG: gemessen, für den ausgewürfelten Teil aus Schüssen und Toren
  const wx = wuerfel(k.seed, k.saison, k.tagNr, 'xg'), zx = (a, f) => (a && a[f]) || 0, gTore = g ? folge.slice(ab).filter((t) => t.team).length : 0;
  const xs = elf.map((_, i) => zx(z && z.sp[i], 'xg') + (g ? xgWurf(g.x[i].schuss, g.x[i].tore, wx, 'eigen') : 0)), gWurf = g ? xgWurf(g.er.schuss, gTore, wx, 'wir') : 0, xEr = zx(z && z.er, 'xg') + gWurf;
  const xEigen = elf.map((_, i) => ({ xsp: 1, xtore: x[i].tore, xg: xs[i], xtw: i ? 0 : 1, xgg: i ? 0 : zx(z && z.sp[0], 'xgg') + gWurf, xgt: i ? 0 : zx(z && z.sp[0], 'xgt') + gTore }));
  // Tore zählen wie am Spielstand: im Goldenen Ball oder mit Stern doppelt
  const punkte = elf.map((e) => folge.reduce((a, t) => a + (!t.team && t.wer === e.name ? t.pts : 0), 0));
  const noten = x.map((e, i) => noteVon(e, i === 0, sieger)), best = noten.indexOf(Math.max(...noten)), key = k.saison + ART[s.art];
  elf.forEach((e, i) => {
    const t = st.tiere[e.id] || (st.tiere[e.id] = { n: e.name, a: e.art, s: {} }), l = t.s[key] || (t.s[key] = FELDER.map(() => 0));
    const v = { ...x[i], sp: 1, tore: punkte[i], zu: i === 0 && r.tore[1] === 0 ? 1 : 0, note: Math.round(noten[i] * 10), mvp: i === best ? 1 : 0 };
    FELDER.forEach((f, j) => { l[j] = MAXIMA.includes(f) ? Math.max(l[j], eins(v[f])) : l[j] + Math.round(v[f]); });
  });
  elf.forEach((e, i) => xgDazu(st, key, e.id, xEigen[i]));
  const sum = (f) => x.reduce((a, e) => a + e[f], 0), bz = Math.round(besitz * 100);
  const eintrag = { sa: k.saison, tag: k.tagNr, art: s.art, g: s.gegner, h: s.heim ? 1 : 0, e: [...r.tore], kn: knapp || '', si: sieger, lauf: z ? 1 : 0,
    z: elf.map((e, i) => [e.id, Math.round(noten[i] * 10), punkte[i], x[i].vorl, x[i].par]), b: elf[best].id,
    tm: [[sum('schuss'), sum('aufs'), sum('an'), sum('pass'), sum('gew'), bz], [er.schuss, er.aufs, er.an, er.pass, er.gew, 100 - bz]], xg: [hundert(xs.reduce((a, q) => a + q, 0)), hundert(xEr)],
    f: folge.map((t, i) => [Math.round(t.t), t.team, t.pts, t.team ? 0 : (elf.find((e) => e.name === t.wer) || { id: 0 }).id, !t.team && vor[i] >= 0 && elf[vor[i]] ? elf[vor[i]].id : 0, ...(z && i < ab && z.tore[i] && z.tore[i].xg ? [hundert(z.tore[i].xg)] : [])]) }; // f[5] = Chance des Tors in %, nur im Spiel gezählt
  // Gegner: Schütze und Vorlage (Nummer im Kader + 1, −1 = Eigentor) und die gemessenen Werte jedes Spielers
  const gk = gegnerKader(k, s.gegner), ge = ELF[Math.max(1, Math.min(4, r.pro || 3))], wg = wuerfel(k.seed, k.saison, k.tagNr, 'gegner');
  if (gk.length) {
    const da = ge.map((i) => gk[i]);
    eintrag.f.forEach((f, i) => {
      if (!f[1]) return; const t = folge[i]; if (t.own) { f[3] = -1; return; }
      const wer = da.find((p) => p.name === t.wer) || zieh(da, (p) => p.tor, wg), echt = z && i < ab ? z.tore[i] : null; f[3] = gk.indexOf(wer) + 1;
      const v = echt ? da[echt.vor - ge.length] : wg() < VORLAGE ? zieh(da.filter((p) => p !== wer), (p) => p.vorl, wg) : null; f[4] = v && v !== wer ? gk.indexOf(v) + 1 : 0;
    });
    if (z && z.gsp && z.gsp.length === da.length) eintrag.gz = da.map((p, n) => { // (Rest simuliert: der fehlende Teil kommt aus dem Würfel dazu)
      const a = z.gsp[n], tore = folge.filter((t, i) => i >= ab && eintrag.f[i][1] && gk[eintrag.f[i][3] - 1] === p).length, b = anteil > 0 || tore ? gegnerZahlen(koennen(k, p, ge[n]), ge[n], tore, anteil, wg) : null;
      return GF.map((f) => (GMAX.includes(f) ? eins(Math.max(a[f], b ? b[f] : 0)) : a[f] + (b ? b[f] : 0)));
    });
  }
  if (eintrag.gz) { // xG des Gegners: s je Spieler (Hundertstel), t Tore je Spieler, g Chancen gegen den Tormann, gt Gegentore ohne Eigentore
    const rest = (n) => folge.filter((t, i) => i >= ab && eintrag.f[i][1] && gk[eintrag.f[i][3] - 1] === gk[ge[n]]).length, mein = g ? xgWurf(g.x.reduce((a, q) => a + q.schuss, 0), folge.slice(ab).filter((t) => !t.team).length, wx, 'eigen') : 0;
    const s0 = z.gsp.map((a) => zx(a, 'xg')), su = s0.reduce((a, q) => a + q, 0), fehlt = xEr - su; // ausgewürfelter Teil: gleichmäßig auf die Feldspieler
    eintrag.gx = { s: s0.map((q, n) => hundert(q + (gWurf && (n || s0.length === 1) ? fehlt / Math.max(1, s0.length - 1) : 0))), t: z.gsp.map((a, n) => zx(a, 'tore') + rest(n)), g: hundert(zx(z.gsp[0], 'xgg') + mein), gt: zx(z.gsp[0], 'xgt') + folge.slice(ab).filter((t) => !t.team).length };
  }
  const tw = imTor(k); if (elf[0]) twDazu(tw, key, elf[0].id, r.tore[1], x[0].par);
  st.spiele.push(eintrag); if (st.spiele.length > SPIELE_MAX) st.spiele.splice(0, st.spiele.length - SPIELE_MAX);
  rekorde(k, st.rek, eintrag, elf, x, punkte);
  return eintrag;
}
function rekorde(k, rek, e, elf, x, punkte) {
  const [a, b] = e.e, neuer = (n, wert, info) => { if (wert > 0 && (!rek[n] || wert > rek[n].wert)) rek[n] = { wert, sa: e.sa, g: e.g, e: [a, b], ...info }; };
  if (e.si === 0) neuer('sieg', (a - b) * 100 + a); if (e.si === 1) neuer('niederlage', (b - a) * 100 + b); neuer('torreich', a + b);
  elf.forEach((s, i) => { const wer = { wer: s.name, art: s.art }; neuer('tore', punkte[i], wer); neuer('paraden', x[i].par, wer); neuer('hart', Math.round(x[i].hart * 3.6), wer); neuer('top', eins(x[i].top * 3.6), wer); });
  const l = rek.lauf || (rek.lauf = { s: 0, sMax: 0, u: 0, uMax: 0 }); l.s = e.si === 0 ? l.s + 1 : 0; l.u = e.si === 1 ? 0 : l.u + 1; l.sMax = Math.max(l.sMax, l.s); l.uMax = Math.max(l.uMax, l.u);
}

// Summe je Tier. filter(Saison, Bewerb 'L'|'C'|'K') → [{ id, name, art, da: noch im Verein, sp, tore, …, schnitt: Note }]
export function tierWerte(k, filter = () => true) {
  return Object.entries(buch(k).tiere).map(([id, t]) => {
    const o = Object.fromEntries(FELDER.map((f) => [f, 0]));
    for (const [key, l] of Object.entries(t.s)) if (filter(parseInt(key, 10), key.slice(-1))) FELDER.forEach((f, j) => { o[f] = MAXIMA.includes(f) ? Math.max(o[f], l[j]) : o[f] + l[j]; });
    const da = tier(k, +id); return { id: +id, name: da ? da.name : t.n, art: t.a, da: !!da, ...o, ...xgWerte(k, id, filter), schnitt: o.sp ? eins(o.note / o.sp / 10) : 0 };
  }).filter((x) => x.sp > 0);
}
// Torjägerliste eines Bewerbs (w = 0|1|2 oder 'cl' = beide Gruppen) → { liste: [{ id, name, verein, tore, vorl, sp }], ohne: eigene Tore vor dem ersten Eintrag }
export function torjaeger(k, w) {
  const m = new Map(), bs = (w === 'cl' ? ['a', 'b'] : [w]).map((x) => bewerb(k, x)).filter(Boolean); let ich = 0;
  for (const b of bs) for (const s of b.spiele) for (const id of [s[0], s[1]]) {
    if (id === ICH) { ich += s[0] === ICH ? s[2] : s[3]; continue; }
    const l = gegnerKader(k, id), e = imBuch(k, b.w, s, id), da = e && e.gz ? ELF[e.gz.length] : ELF[4];
    for (const p of l) if (!m.has(p.id)) m.set(p.id, { id: p.id, name: p.name, verein: id, rolle: p.rolle, tore: 0, vorl: 0, sp: 0 });
    for (const i of da) m.get(l[i].id).sp++;
    for (const t of treffer(k, b.w, s, id, l)) { if (!t.wer) continue; m.get(t.wer.id).tore++; if (t.vor) m.get(t.vor.id).vorl++; }
  }
  let mit = 0; if (bs.some((b) => b.ids.includes(ICH))) for (const t of tierWerte(k, (sa, a) => sa === k.saison && a === (w === 'cl' ? 'C' : 'L'))) { mit += t.tore; m.set('t' + t.id, { id: 't' + t.id, name: t.name, verein: ICH, tier: t.id, tore: t.tore, vorl: t.vorl, sp: t.sp }); }
  return { liste: [...m.values()].sort((a, b) => b.tore - a.tore || b.vorl - a.vorl || a.sp - b.sp || a.name.localeCompare(b.name, 'de')), ohne: w === 'cl' ? 0 : Math.max(0, ich - mit) };
}

// Eigenes Tier heißt ab jetzt anders: auch in Rekorden, Torschützen der Chronik und bei verkauften Tieren (nach der Kennung, nicht nach dem Namen)
export function umbenannt(k, id, alt, neu) {
  const st = k.st, s = tier(k, id); if (!st) return; if (st.tiere[id]) st.tiere[id].n = neu;
  for (const r of Object.values(st.rek)) if (r && r.wer === alt && s && r.art === s.art) r.wer = neu;
  for (const c of st.chronik) for (const t of c.tj || []) if (t && t[1] === ICH && t[0] === alt) t[0] = neu;
}

// ---------- Chronik: am Saisonende festhalten, danach sind die Ergebnisse weg ----------
export function saisonMerken(k, platz) {
  const st = buch(k);
  st.chronik.push({ sa: k.saison, l: k.liga, p: platz, t: k.ligen.map((_, l) => tabelle(k.ligen[l], k.spiele[l], k).map((x) => [x.id, x.pkt, x.tore, x.gegen, x.s, x.u, x.n])),
    tj: k.ligen.map((_, l) => { const x = torjaeger(k, l).liste[0]; return x ? [x.name, x.verein, x.tore] : null; }), cl: k.cl ? [k.cl.stand, k.cl.sieger] : null,
    rk: k.ligen.map((_, l) => [top(k.spiele[l], abstand), top(k.spiele[l], summe)]) }); // höchster Sieg, torreichstes Spiel
  ewigDazu(k);
  if (st.chronik.length > CHRONIK_MAX) st.chronik.shift();
}
// Ewige Tabelle: alle abgeschlossenen Saisonen seit dem ersten Eintrag und die laufende, alle drei Ligen zusammen
export function ewigeTabelle(k) {
  const m = new Map(), dazu = ([id, pkt, tore, gegen, s, u, n], sa) => { const e = m.get(id) || { id, pkt: 0, tore: 0, gegen: 0, s: 0, u: 0, n: 0, saisonen: 0 }; e.pkt += pkt; e.tore += tore; e.gegen += gegen; e.s += s; e.u += u; e.n += n; e.saisonen += sa; m.set(id, e); };
  for (const c of buch(k).chronik) c.t.flat().forEach((z) => dazu(z, 1));
  k.ligen.forEach((ids, l) => tabelle(ids, k.spiele[l], k).forEach((x) => dazu([x.id, x.pkt, x.tore, x.gegen, x.s, x.u, x.n], x.sp ? 1 : 0)));
  return [...m.values()].sort((a, b) => b.pkt - a.pkt || (b.tore - b.gegen) - (a.tore - a.gegen));
}
// Platz eines Vereins in jeder Saison der Chronik → [{ sa, l, p }]
export const vereinsWeg = (k, id) => buch(k).chronik.map((c) => { const l = c.t.findIndex((t) => t.some((z) => z[0] === id)); return l < 0 ? null : { sa: c.sa, l, p: c.t[l].findIndex((z) => z[0] === id) + 1 }; }).filter(Boolean);
// Alle bekannten Spiele gegen einen Verein (Buch und laufende Saison) → { s, u, n, tore, gegen, letzte: [...] }
export function duell(k, id) {
  const l = buch(k).spiele.filter((x) => x.g === id), o = { s: 0, u: 0, n: 0, tore: 0, gegen: 0, letzte: l.slice(-5) };
  for (const x of l) { o[x.si === 0 ? 's' : x.si === 1 ? 'n' : 'u']++; o.tore += x.e[0]; o.gegen += x.e[1]; } return o;
}
