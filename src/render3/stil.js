// Optik 3 – Stil-Vorgaben an einer Stelle (Schalter ?optik=3). Die Teile (fell.js, kulisse.js, platz.js) lesen von hier.
// Bildidee: später Nachmittag im Park. Tiefe, warme Sonne schräg von hinten, lange Schatten zur Kamera, blauer Himmel mit
// Wolken über einer dichten Baumkulisse mit Dunst in der Tiefe; die Kuscheltiere stehen im Gegenlicht und haben einen
// leuchtenden Flausch-Rand. Abend: Dämmerungshimmel, Flutlicht an den vier Käfigecken sichtbar im Bild.
// Stil-Vorlage (Peter: „so wie die stuntbahn“): tiefe Schatten, Luftperspektive, dichte Umgebung, satte Farbe nur in Akzenten.
// Kein Bildgenerator, kein Google-Dienst: die Vorlage sind Fotos der Stuntbahn (tests/grafik_vergleich.py montiert).
export const OPTIK3 = { an: false };
export function optik3Flag(qs, deko = true) { OPTIK3.an = !!deko && !!qs && qs.get('optik') === '3'; return OPTIK3.an; }
// Richtungen zeigen ZUR Lichtquelle (wie sun.position). Quer-Kamera schaut nach −z, Hoch-Kamera nach +x.
// Farben linear (0–1), Stärken wie three.js-Lichtstärken. Startwerte – platz.js stimmt sie am Foto ab.
export const STIL = {
  tag: {
    sonne: [0.35, 0.515, -0.78],          // 31° hoch, 66° zur Längsseite: Schatten ≈ 1,7 Figurenhöhen, fallen zur Kamera
    sonneFarbe: [1.0, 0.87, 0.68], sonneStaerke: 3.2, umgebung: 0.5,
    himmelOben: [0.13, 0.32, 0.70], himmelHorizont: [0.74, 0.84, 0.94], dunst: [0.60, 0.71, 0.84], dunstAb: 30, dunstBis: 240,
  },
  abend: {
    sonne: [0.5, 0.2, -0.84],             // nur Restlicht am Horizont; das Führungslicht kommt von den Eckmasten
    sonneFarbe: [1.0, 0.55, 0.32], sonneStaerke: 0.35, umgebung: 0.22,
    himmelOben: [0.03, 0.05, 0.14], himmelHorizont: [0.62, 0.34, 0.22], dunst: [0.10, 0.11, 0.19], dunstAb: 22, dunstBis: 160,
    flutFarbe: [0.90, 0.95, 1.0], flutStaerke: 3.0, mastHoehe: 9,
  },
};
