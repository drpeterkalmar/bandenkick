// Eigene Namen (Peter 31.12.2026: „Cool wäre wenn man alle Namen editieren könnte (Spieler und Vereine , nicht nur eigene)“).
// k.namen = { v: { Verein: Name }, s: { 'Verein:Platz': Name } } liegt nur über der Anzeige; Ergebnisse und Würfel hängen an den Kennungen.
// Eigene Tiere und der eigene Verein tragen ihren Namen selbst (kader, verein). Ohne DOM.
export const NAME_MAX = { v: 22, s: 14 };
export const sauber = (t, max) => [...String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim();
export const eigenerName = (k, art, id) => (k && k.namen && k.namen[art] && Object.hasOwn(k.namen[art], id) ? k.namen[art][id] : null);
// name leer oder wie das Original → Eintrag weg
export function setzeName(k, art, id, name, original) {
  const n = sauber(name, NAME_MAX[art]), N = k.namen || (k.namen = {}), l = N[art] || (N[art] = {});
  if (!n || n === original) delete l[id]; else l[id] = n;
  if (!Object.keys(l).length) delete N[art]; if (!Object.keys(N).length) delete k.namen;
}
const text = (o, max) => o === undefined || (o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every((x) => typeof x === 'string' && x.length > 0 && x.length <= max * 2));
export const namenOk = (n) => n === undefined || !!(n && typeof n === 'object' && !Array.isArray(n) && text(n.v, NAME_MAX.v) && text(n.s, NAME_MAX.s));
