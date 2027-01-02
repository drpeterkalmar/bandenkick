// Aussehen der Spieler (Peter 31.12.2026: „Spieler abwechslungsreicher machen (Farbe, Augen, Frisur)“): Fellfarbe, Augen, Frisur und
// Kleinkram je Spieler, fest aus einem Schlüssel gewürfelt – dasselbe Tier sieht in jedem Spiel gleich aus. Ohne DOM/Three.
// Augen: Knopfaugen bleiben einfarbig dunkel mit einem Glanzpunkt (Peter 24.12.: „Kulleraugen … sehr gruselig“) – nur dunkle Töne, Form, Größe.
// Fell: [Name, Farbe]; null = Farbe der Tierart. Nur der Grundton wechselt, Bauch, Schnauze und Flecken bleiben (render/avatars.js)
export const FELLE = {
  Teddy: [null, ['honig', 0xd9a14a], ['schoko', 0x5a3420], ['grau', 0x9a9a9e], ['creme', 0xe9d8b4], ['rosa', 0xe39bab], ['mint', 0x86bfa6], ['himmel', 0x8fb4d9], ['lavendel', 0xb7a0d6], ['kirsch', 0xa8394a], ['zitrone', 0xe8d25e], ['schnee', 0xeceae6]],
  Fuchs: [null, ['silber', 0x8f979f], ['schnee', 0xe8e8ea], ['rost', 0xa03c1c], ['nacht', 0x4a4a58], ['gold', 0xe0a53a], ['polar', 0xa9c9dd], ['pflaume', 0x7a4470], ['himbeer', 0xd1546f], ['schoko', 0x5c3a28], ['moos', 0x7f9150]],
  Katze: [null, ['rot', 0xd98544], ['grau', 0x8b8f98], ['creme', 0xe8d3ae], ['schwarz', 0x3c3a40], ['flieder', 0xb59bcb], ['braun', 0x7d5638], ['himmel', 0x8db2d4], ['rosa', 0xe5a3b8], ['mint', 0x8fc7ae], ['schnee', 0xefede8], ['gold', 0xdfae45]],
  Loewe: [null, ['weiss', 0xe9e2d2], ['bronze', 0xb57a35], ['karamell', 0xc98f56], ['rose', 0xdf9f8c], ['sand', 0xe3c98a], ['himmel', 0x9dbdd8], ['flieder', 0xb9a2d2], ['kastanie', 0x8a4b2c], ['oliv', 0xa3a35a], ['rauch', 0x868a92]],
  Hase: [null, ['braun', 0x9a6e4a], ['grau', 0x9da2aa], ['creme', 0xe9d6b0], ['rosa', 0xeab0c0], ['himmel', 0x9fc3de], ['schoko', 0x5f3d2a], ['flieder', 0xbda6da], ['mint', 0xa3d6bd], ['pfirsich', 0xf0b48c], ['nacht', 0x45465a], ['zitrone', 0xeadb7c]],
  Panda: [null, ['creme', 0xe9d5a8], ['rosa', 0xeab4c2], ['braun', 0xb98d62], ['mint', 0xa5d3bd], ['himmel', 0xa9c8e2], ['flieder', 0xc6b2e0], ['pfirsich', 0xf0bc98], ['zitrone', 0xeadd8c], ['grau', 0xb4b8be], ['gold', 0xdcab4e]],
  Elefant: [null, ['blau', 0x7f9fc6], ['rosa', 0xdc9db0], ['sand', 0xbfa883], ['flieder', 0xa593c6], ['mint', 0x8dbdaa], ['himbeer', 0xc9617c], ['pfirsich', 0xe2a47c], ['nacht', 0x525a78], ['gold', 0xd6b054], ['himmel', 0x9cc6df]],
  Pinguin: [null, ['blau', 0x2f5a94], ['braun', 0x6b4a34], ['violett', 0x5c437f], ['petrol', 0x1f6a6c], ['grau', 0x70767f], ['himbeer', 0x8e2f4c], ['moos', 0x4a6b36], ['orange', 0xc46a2a], ['rosa', 0xd98aa6], ['himmel', 0x6aa5cf], ['schwarz', 0x1f2228]],
};
export const AUGEN = [['schwarz', 0x120d0b], ['braun', 0x3b1c0c], ['blau', 0x10274f], ['gruen', 0x12391f], ['violett', 0x2f1846]];
export const AUGFORM = { normal: [1, 1], gross: [1.16, 1.16], klein: [0.86, 0.86], hoch: [0.95, 1.2], breit: [1.17, 0.9] };
export const HAARE = [['schwarz', 0x25211f], ['braun', 0x5a3219], ['blond', 0xe6c25a], ['rot', 0xb8431c], ['weiss', 0xeeeae2], ['tuerkis', 0x1fa9a4], ['pink', 0xe2528f], ['violett', 0x7a45b5], ['blau', 0x2c62c4], ['gruen', 0x4f9a35], ['orange', 0xe8792a], ['grau', 0x8d9096], ['bordeaux', 0x6e1a30], ['mint', 0x8fdcbc], ['flieder', 0xc3a6ea], ['kupfer', 0x96502a]];
export const FRISUREN = ['keine', 'iro', 'stachel', 'schopf', 'locken', 'zoepfe', 'dutt', 'pony', 'wuschel', 'schleife', 'afro', 'zopf', 'tolle', 'topf', 'rasta', 'puschel', 'federn'];
export const EXTRAS = ['keins', 'brille', 'brauen', 'sonnenbrille', 'schnurrbart', 'herzen'];
// Peter 02.01.2027: „Accessoires, frisuren und fellfarben abwechslungsreicher machen“
export const HUETE = ['muetze', 'kappe', 'stirnband', 'hut', 'krone', 'kopfhoerer', 'blumen', 'zauber', 'party'];
export const HALS = ['schal', 'halstuch', 'fliege', 'kette', 'gloeckchen'];
export const MUSTER = ['ohne', 'streifen', 'tupfen', 'socken', 'flecken', 'verlauf']; // Stelle = Nummer im Shader (render/avatars.js plMuster)

export function schluesselRng(text) { // FNV-1a → mulberry32
  let h = 2166136261; for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255], abstand = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i]));
const NATUR = { Teddy: 0x9c6b3f, Fuchs: 0xd9702a, Katze: 0xb0a08c, Loewe: 0xd8a24a, Hase: 0xe9e4da, Panda: 0xf0ece4, Elefant: 0x98a0ab, Pinguin: 0x2b303a }; // nur zum Vergleich mit der Haarfarbe
// weg = was in dieser Mannschaft schon vergeben ist (nur für ausgewürfelte Gegner): { frisur: [], fell: [art+Name], hut: [] }
export function aussehen(schluessel, art, weg = {}) {
  const r = schluesselRng(`${schluessel}|${art}`), zieh = (l) => l[Math.floor(r() * l.length)], ohne = (l, w, n = (x) => x) => { const f = l.filter((x) => !(w || []).includes(n(x))); return f.length ? f : l; };
  const fell = zieh(ohne(FELLE[art] || [null], weg.fell, (f) => art + (f ? f[0] : 'natur'))), auge = zieh(AUGEN), form = zieh(Object.keys(AUGFORM));
  const grund = fell ? fell[1] : NATUR[art] || 0x888888, passt = (l) => l.filter((h) => abstand(h[1], grund) > 95);
  // Gut ein Viertel trägt einen Hut statt einer Frisur: Haare stächen durch
  const mitHut = r() < 0.28, hut = mitHut ? zieh(ohne(art === 'Loewe' ? HUETE.filter((h) => h !== 'zauber') : HUETE, weg.hut)) : 'keins', frisur = mitHut ? 'keine' : zieh(ohne(art === 'Loewe' ? FRISUREN.filter((f) => !['rasta', 'topf', 'afro', 'tolle', 'zopf', 'zoepfe', 'dutt', 'pony', 'wuschel'].includes(f)) : FRISUREN, weg.frisur)); // unter der Mähne stechen Topf, Afro und alles mit Haarkappe durch
  const haar = zieh(ohne(passt(HAARE), weg.haar, (h) => h[0])), haar2 = r() < 0.3 ? zieh(HAARE.filter((h) => abstand(h[1], haar[1]) > 110))[1] : null, w = r();
  const gesicht = ['Elefant', 'Pinguin', 'Fuchs'].includes(art) ? EXTRAS.filter((e) => e !== 'schnurrbart') : EXTRAS, extra = w < 0.42 ? 'keins' : zieh(gesicht.slice(1)); // Schnurrbart nicht auf Rüssel, Schnabel und langer Schnauze
  const extraFarbe = zieh(HAARE)[1], hals = r() < 0.34 ? zieh(HALS) : 'keins', m = r(), muster = m < 0.48 ? 0 : 1 + Math.floor(r() * 5), hell = (h) => rgb(h).reduce((a, b) => a + b) / 3;
  // Musterfarbe: eine andere Fellfarbe derselben Tierart, deutlich heller oder dunkler
  const mf = (FELLE[art] || []).filter((f) => f && Math.abs(hell(f[1]) - hell(grund)) > 45), musterFarbe = mf.length ? zieh(mf)[1] : hell(grund) > 128 ? 0x6b4a34 : 0xece4d4;
  const bunt = HAARE.filter((h) => abstand(h[1], grund) > 80);
  return { fell: fell ? fell[1] : null, fellName: fell ? fell[0] : 'natur', auge: auge[1], augeName: auge[0], form, frisur, haar: haar[1], haarName: haar[0], haar2, extra, extraFarbe, hut, hutFarbe: zieh(bunt)[1], hutFarbe2: 0xf4f1ea, hals, halsFarbe: zieh(bunt)[1], muster, musterFarbe, samen: Math.floor(r() * 1e9) };
}
// Eine Mannschaft: schluessel = [je Spieler] (Karriere: die eigenen Tiere) oder ein gemeinsamer Text → lauter verschiedene Frisuren, Hüte und Farben
export function mannschaftsBild(schluessel, arten) {
  const weg = { frisur: [], fell: [], hut: [], haar: [] }; return arten.map((art, i) => { const a = Array.isArray(schluessel) && schluessel[i] ? aussehen(schluessel[i], art) : aussehen(`${schluessel}|${i}`, art, weg); if (a.hut === 'keins') weg.frisur.push(a.frisur); weg.fell.push(art + a.fellName); weg.haar.push(a.haarName); if (a.hut !== 'keins') weg.hut.push(a.hut); return a; });
}
