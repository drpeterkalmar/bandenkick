// Aussehen der Spieler (Peter 31.12.2026: „Spieler abwechslungsreicher machen (Farbe, Augen, Frisur)“): Fellfarbe, Augen, Frisur und
// Kleinkram je Spieler, fest aus einem Schlüssel gewürfelt – dasselbe Tier sieht in jedem Spiel gleich aus. Ohne DOM/Three.
// Augen: Knopfaugen bleiben einfarbig dunkel mit einem Glanzpunkt (Peter 24.12.: „Kulleraugen … sehr gruselig“) – nur dunkle Töne, Form, Größe.
// Fell: [Name, Farbe]; null = Farbe der Tierart. Nur der Grundton wechselt, Bauch, Schnauze und Flecken bleiben (render/avatars.js)
export const FELLE = {
  Teddy: [null, ['honig', 0xd9a14a], ['schoko', 0x5a3420], ['grau', 0x9a9a9e], ['creme', 0xe9d8b4], ['rosa', 0xe39bab], ['mint', 0x86bfa6]],
  Fuchs: [null, ['silber', 0x8f979f], ['schnee', 0xe8e8ea], ['rost', 0xa03c1c], ['nacht', 0x4a4a58], ['gold', 0xe0a53a]],
  Katze: [null, ['rot', 0xd98544], ['grau', 0x8b8f98], ['creme', 0xe8d3ae], ['schwarz', 0x3c3a40], ['flieder', 0xb59bcb], ['braun', 0x7d5638]],
  Loewe: [null, ['weiss', 0xe9e2d2], ['bronze', 0xb57a35], ['karamell', 0xc98f56], ['rose', 0xdf9f8c]],
  Hase: [null, ['braun', 0x9a6e4a], ['grau', 0x9da2aa], ['creme', 0xe9d6b0], ['rosa', 0xeab0c0], ['himmel', 0x9fc3de], ['schoko', 0x5f3d2a]],
  Panda: [null, ['creme', 0xe9d5a8], ['rosa', 0xeab4c2], ['braun', 0xb98d62], ['mint', 0xa5d3bd], ['himmel', 0xa9c8e2]],
  Elefant: [null, ['blau', 0x7f9fc6], ['rosa', 0xdc9db0], ['sand', 0xbfa883], ['flieder', 0xa593c6], ['mint', 0x8dbdaa]],
  Pinguin: [null, ['blau', 0x2f5a94], ['braun', 0x6b4a34], ['violett', 0x5c437f], ['petrol', 0x1f6a6c], ['grau', 0x70767f]],
};
export const AUGEN = [['schwarz', 0x120d0b], ['braun', 0x3b1c0c], ['blau', 0x10274f], ['gruen', 0x12391f], ['violett', 0x2f1846]];
export const AUGFORM = { normal: [1, 1], gross: [1.16, 1.16], klein: [0.86, 0.86], hoch: [0.95, 1.2], breit: [1.17, 0.9] };
export const HAARE = [['schwarz', 0x25211f], ['braun', 0x5a3219], ['blond', 0xe6c25a], ['rot', 0xb8431c], ['weiss', 0xeeeae2], ['tuerkis', 0x1fa9a4], ['pink', 0xe2528f], ['violett', 0x7a45b5], ['blau', 0x2c62c4], ['gruen', 0x4f9a35]];
export const FRISUREN = ['keine', 'iro', 'stachel', 'schopf', 'locken', 'zoepfe', 'dutt', 'pony', 'wuschel', 'schleife'];
export const EXTRAS = ['keins', 'brille', 'brauen'];

export function schluesselRng(text) { // FNV-1a → mulberry32
  let h = 2166136261; for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255], abstand = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i]));
const NATUR = { Teddy: 0x9c6b3f, Fuchs: 0xd9702a, Katze: 0xb0a08c, Loewe: 0xd8a24a, Hase: 0xe9e4da, Panda: 0xf0ece4, Elefant: 0x98a0ab, Pinguin: 0x2b303a }; // nur zum Vergleich mit der Haarfarbe
// weg = Frisuren, die in dieser Mannschaft schon vergeben sind (nur für ausgewürfelte Gegner)
export function aussehen(schluessel, art, weg = []) {
  const r = schluesselRng(`${schluessel}|${art}`), zieh = (l) => l[Math.floor(r() * l.length)], fell = zieh(FELLE[art] || [null]);
  const auge = zieh(AUGEN), form = zieh(Object.keys(AUGFORM)), frei = FRISUREN.filter((f) => !weg.includes(f)), frisur = zieh(frei.length ? frei : FRISUREN);
  const grund = fell ? fell[1] : NATUR[art] || 0x888888, haar = zieh(HAARE.filter((h) => abstand(h[1], grund) > 95)), w = r();
  const extra = w < 0.5 ? 'keins' : w < 0.76 ? 'brauen' : 'brille';
  return { fell: fell ? fell[1] : null, fellName: fell ? fell[0] : 'natur', auge: auge[1], augeName: auge[0], form, frisur, haar: haar[1], haarName: haar[0], extra, extraFarbe: zieh(HAARE)[1], samen: Math.floor(r() * 1e9) };
}
// Eine Mannschaft: schluessel = [je Spieler] (Karriere: die eigenen Tiere) oder ein gemeinsamer Text → lauter verschiedene Frisuren
export function mannschaftsBild(schluessel, arten) {
  const weg = []; return arten.map((art, i) => { const a = Array.isArray(schluessel) && schluessel[i] ? aussehen(schluessel[i], art) : aussehen(`${schluessel}|${i}`, art, weg); weg.push(a.frisur); return a; });
}
