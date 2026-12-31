// Vereinsfarben (Peter 31.12.2026: „Und Vereinsfarben editierbar“). Jeder Verein trägt eine der geprüften Teamfarben
// (render/teamfarben.js: heben sich vom Rasen ab, darum kein Grün). k.farben = { Verein: Farbe } enthält nur Geändertes. Ohne DOM.
import { FARBEN, ZUFALL, farbe, paarOk, passenderGegner } from '../render/teamfarben.js';
import { ICH, vereinVon } from './vereine.js';
// je Liga möglichst verschiedene
export const STAMM = {
  hase: 'pink', kueken: 'gelb', schnecke: 'violett', dachs: 'weiss', hummel: 'schwarz', igel: 'rot', maus: 'blau',
  eichhorn: 'weiss', biber: 'blau', frosch: 'gelb', eule: 'violett', wildsau: 'pink', waschbaer: 'schwarz', fuchs: 'orange', kaefer: 'rot',
  alpaka: 'weiss', koala: 'pink', elefant: 'violett', panda: 'schwarz', robbe: 'blau', affe: 'rot', tiger: 'orange', loewe: 'gelb',
  krake: 'pink', kamel: 'gelb', pinguin: 'schwarz', gecko: 'orange', marshase: 'weiss', drache: 'rot', einhorn: 'violett', dino: 'schwarz',
};
const eigen = (k, id) => (k.farben && Object.hasOwn(k.farben, id) ? k.farben[id] : null);
// null nur beim eigenen Verein ohne Wahl: dann gilt „Meine Farbe“ aus den Einstellungen
export const vereinsFarbe = (k, id) => eigen(k, id) || STAMM[id] || null;
export function farbeSetzen(k, id, f) { // f = null oder Stammfarbe → Eintrag weg
  if (id !== ICH && !vereinVon(id)) return; if (f && !farbe(f)) return;
  const l = k.farben || (k.farben = {}); if (!f || f === STAMM[id]) delete l[id]; else l[id] = f;
  if (!Object.keys(l).length) delete k.farben;
}
export const farbenOk = (l) => l === undefined || !!(l && typeof l === 'object' && !Array.isArray(l) && Object.entries(l).every(([id, f]) => (id === ICH || vereinVon(id)) && typeof f === 'string' && farbe(f)));
// Farben im Spiel: die eigene bleibt immer; ist die des Gegners zu ähnlich, trägt er das Ausweichtrikot (Weiß, sonst Blau …)
export const spielFarben = (mein, gegner) => (mein === ZUFALL || !farbe(mein) || paarOk(mein, gegner) ? [mein, gegner] : [mein, passenderGegner(mein, 'weiss')]);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const punktFarbe = (f) => (farbe(f) ? hex(farbe(f).leib) : null);
// Linie im Saisonverlauf: nur geänderte Farben, sonst die feineren Töne aus vereine.js (acht Linien, alle verschieden)
export const linienFarbe = (k, id) => { const f = farbe(eigen(k, id)); return f ? (f.kontur ? hex(f.hell) : f.fahne) : id === ICH ? '#ffd84a' : vereinVon(id).farbe; };
