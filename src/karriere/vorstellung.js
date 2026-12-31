// Mannschaftsvorstellung vor dem Anpfiff (ohne DOM). Peter 31.12.2026: „Zu Spielbeginn wäre auch eine kurze Aufstellung oder Präsentation der
// Mannschaften schön mit dem Starspieler und seinen Statistiken“
import * as K from './karriere.js';
import * as T from './kader.js';
import { ICH } from './vereine.js';
import { gegnerElf, koennen, spielerWerte, tierWerte, ROLLEN } from './statistik.js';

const FELD = [['tempo', '👟', 'Tempo'], ['schuss', '⚽', 'Schuss'], ['pass', '🎯', 'Pass']], TOR = ['tor', '🧤', 'Tormann'];
// die drei besten Werte des Stars; im Tor zählt zuerst der Tormannwert
const beste = (w, imTor) => [...(imTor ? [TOR] : []), ...FELD.slice().sort((a, b) => w[b[0]] - w[a[0]])].slice(0, 3).map(([id, icon, name]) => ({ icon, name, wert: Math.round(w[id]) }));
const zahlen = (x, imTor) => (!x || !x.sp ? [] : [[x.sp, x.sp === 1 ? 'Spiel' : 'Spiele'], ...(imTor ? [[x.par, x.par === 1 ? 'Parade' : 'Paraden']] : []), ...(imTor && !x.tore ? [] : [[x.tore, x.tore === 1 ? 'Tor' : 'Tore']]), ...(imTor ? [] : [[x.vorl, x.vorl === 1 ? 'Vorlage' : 'Vorlagen']])]);

// → [ich, gegner], je { name, wappen, staerke, platz, spieler: [{ name, rolle, star }], star: { platz, name, werte, zahlen } }
export function vorstellung(k, s, pro = 3) {
  const w = s.art === 'L' ? k.liga : s.art === 'K' ? null : 'cl';
  const tab = s.art === 'L' ? K.ligaTabelle(k) : s.art === 'C' ? K.clTabelle(k, 'a') : null;
  const platz = (id) => { const i = tab ? tab.findIndex((x) => x.id === id) : -1; return i >= 0 && tab.some((x) => x.sp > 0) ? i + 1 : null; };
  const elf = K.mannschaft(k, pro), note = elf.map((x, i) => (i ? T.feldNote(x) : T.torNote(x)) * T.frischeFaktor(x)), a = note.indexOf(Math.max(...note)), ich = elf[a];
  const mein = tierWerte(k, (sa) => sa === k.saison).find((x) => x.id === ich.id);
  const g = gegnerElf(k, s.gegner, pro), q = g.map((p) => koennen(k, p, ROLLEN.indexOf(p.rolle)));
  const gn = q.map((x, i) => (i ? 0.35 * x.tempo + 0.35 * x.schuss + 0.3 * x.pass : 0.85 * x.tor + 0.15 * x.tempo)), b = gn.indexOf(Math.max(...gn));
  const sein = g.length && w !== null ? spielerWerte(k, w).find((x) => x.id === g[b].id) : null;
  return [
    { name: k.verein.name, wappen: k.verein.wappen, staerke: K.elfStaerke(k, pro), platz: platz(ICH), spieler: elf.map((x, i) => ({ name: x.name, rolle: i ? 'Feld' : 'Tor', star: i === a })),
      star: { platz: a, name: ich.name, werte: beste(T.imSpiel(ich), !a), zahlen: zahlen(mein, !a) } },
    { name: K.name(k, s.gegner), wappen: K.wappen(k, s.gegner), staerke: K.gegnerStaerke(s), platz: platz(s.gegner), spieler: g.map((p, i) => ({ name: p.name, rolle: i ? 'Feld' : 'Tor', star: i === b })),
      star: g.length ? { platz: b, name: g[b].name, werte: beste(Object.fromEntries(Object.entries(q[b]).map(([f, x]) => [f, 100 * x])), !b), zahlen: zahlen(sein, !b) } : null },
  ];
}
