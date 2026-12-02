// Optik 3 – Stil-Vorgaben an einer Stelle (Schalter ?optik=3). Die Teile (fell.js, kulisse.js, platz.js) lesen von hier.
// Bildidee: später Nachmittag im Park. Tiefe, warme Sonne schräg von hinten, lange Schatten zur Kamera, blauer Himmel mit
// Wolken über einer dichten Baumkulisse mit Dunst in der Tiefe; die Kuscheltiere stehen im Gegenlicht und haben einen
// leuchtenden Flausch-Rand. Abend: Dämmerungshimmel, Flutlicht an den vier Käfigecken sichtbar im Bild.
// Stil-Vorlage (Peter: „so wie die stuntbahn“): tiefe Schatten, Luftperspektive, dichte Umgebung, satte Farbe nur in Akzenten.
// Kein Bildgenerator, kein Google-Dienst: die Vorlage sind Fotos der Stuntbahn (tests/grafik_vergleich.py montiert).
// kam: 'nah' (Standard) = Hochkant-Kamera näher und flacher (Figuren größer), Quer-Kamera wie Optik 2; 'tv' = Quer-Kamera flach wie im
// Fernsehen (Park im Bild, dafür verdeckt die nahe Bande mehr Feld) – zum Ausprobieren ?o3kam=tv; 'alt' = beide Kameras wie Optik 2.
export const OPTIK3 = { an: false, kam: 'nah' };
export function optik3Flag(qs, deko = true) {
  OPTIK3.an = !!deko && !!qs && qs.get('optik') === '3';
  const k = qs && qs.get ? qs.get('o3kam') : null; OPTIK3.kam = k === 'tv' || k === 'alt' ? k : 'nah';
  return OPTIK3.an;
}
// Richtungen zeigen ZUR Lichtquelle (wie sun.position). Quer-Kamera schaut nach −z, Hoch-Kamera nach +x.
// Farben linear (0–1), Stärken wie three.js-Lichtstärken. Startwerte – platz.js stimmt sie am Foto ab.
export const STIL = {
  tag: {
    sonne: [0.331, 0.588, -0.738],        // 36° hoch, 66° zur Längsseite: Schatten ≈ 1,4 Figurenhöhen, fallen zur Kamera (31° gab einen 1,7 m breiten Bandenschatten quer durchs Hochkant-Bild)
    sonneFarbe: [1.0, 0.80, 0.56], sonneStaerke: 4.6, umgebung: 0.42, himmelslicht: [0.48, 0.66, 1.0], himmelslichtStaerke: 1.9,
    himmelOben: [0.13, 0.32, 0.70], himmelHorizont: [0.74, 0.84, 0.94], dunst: [0.60, 0.71, 0.84], dunstAb: 30, dunstBis: 240,
  },
  abend: {
    sonne: [0.5, 0.2, -0.84],             // nur Restlicht am Horizont; das Führungslicht kommt von den Eckmasten
    sonneFarbe: [1.0, 0.55, 0.32], sonneStaerke: 0.35, umgebung: 0.22,
    himmelOben: [0.03, 0.05, 0.14], himmelHorizont: [0.62, 0.34, 0.22], dunst: [0.10, 0.11, 0.19], dunstAb: 22, dunstBis: 160,
    flutFarbe: [0.90, 0.95, 1.0], flutStaerke: 3.0, mastHoehe: 9, himmelslicht: [0.22, 0.28, 0.60], himmelslichtStaerke: 0.55,
  },
};
