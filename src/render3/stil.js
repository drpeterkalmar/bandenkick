// Optik 3 – Stil-Vorgaben an einer Stelle. Die Teile (fell.js, kulisse.js, platz.js) lesen von hier.
// Seit 0.15.0 der Standard (Peter 02.12.2026: „ins Live-Spiel“). ?optik=2 = Optik 2, ?optik=1 = Aussehen wie 0.14.1;
// auch ?optik=-teil (einzelne Teile von Optik 2 aus, render/optik.js) schaltet Optik 3 ab. Ohne Deko (?deko=0) ist sie aus.
// Bildidee: später Nachmittag im Park. Tiefe, warme Sonne schräg von hinten, lange Schatten zur Kamera, blauer Himmel mit
// Wolken über einer dichten Baumkulisse mit Dunst in der Tiefe; die Kuscheltiere stehen im Gegenlicht und haben einen
// leuchtenden Flausch-Rand. Abend: blaue Stunde, der Platz als Lichtinsel unter Flutlicht, warme Laternen am Heckenrand.
// Stil-Vorlage (Peter: „so wie die stuntbahn“): tiefe Schatten, Luftperspektive, dichte Umgebung, satte Farbe nur in Akzenten.
// Kein Bildgenerator, kein Google-Dienst: die Vorlage sind Fotos der Stuntbahn (tests/grafik_vergleich.py montiert).
// kam: 'nah' (Standard) = Hochkant-Kamera näher und flacher (Figuren größer), Quer-Kamera wie Optik 2; 'tv' = Quer-Kamera flach wie im
// Fernsehen (Park im Bild, dafür verdeckt die nahe Bande mehr Feld) – zum Ausprobieren ?o3kam=tv; 'alt' = beide Kameras wie Optik 2.
export const OPTIK3 = { an: false, kam: 'nah' };
export function optik3Flag(qs, deko = true) {
  const v = qs && qs.get ? qs.get('optik') : null;
  OPTIK3.an = !!deko && (v == null || v === '' || v === '3');
  const k = qs && qs.get ? qs.get('o3kam') : null; OPTIK3.kam = k === 'tv' || k === 'alt' ? k : 'nah';
  return OPTIK3.an;
}
// Richtungen zeigen ZUR Lichtquelle (wie sun.position). Quer-Kamera schaut nach −z, Hoch-Kamera nach +x.
// Farben linear (0–1), Stärken wie three.js-Lichtstärken; am Foto abgestimmt (tests/grafik_fotos.py, tests/grafik_farben.py).
export const STIL = {
  tag: {
    sonne: [0.331, 0.588, -0.738],        // 36° hoch, 66° zur Längsseite: Schatten ≈ 1,4 Figurenhöhen, fallen zur Kamera (31° gab einen 1,7 m breiten Bandenschatten quer durchs Hochkant-Bild)
    sonneFarbe: [1.0, 0.78, 0.52], sonneStaerke: 5.0, umgebung: 0.34, schattenKante: 1.8,
    himmelslicht: [0.38, 0.56, 1.0], himmelslichtStaerke: 3.3, rueckstrahl: [0.55, 0.50, 0.25],   // blaue Aufhellung von oben, warmer Rückstrahl vom Rasen
    himmelOben: [0.13, 0.32, 0.70], himmelHorizont: [0.74, 0.84, 0.94], dunst: [0.60, 0.71, 0.84], dunstAb: 30, dunstBis: 240,
  },
  abend: {
    sonne: [0.5, 0.2, -0.84],             // nur Restlicht am Horizont; das Führungslicht kommt vom Flutlicht (deko.setLicht)
    sonneFarbe: [1.0, 0.55, 0.32], flutFarbe: [0.90, 0.95, 1.0], umgebung: 0.85,
    himmelslicht: [0.20, 0.30, 0.72], himmelslichtStaerke: 0.6, rueckstrahl: [0.10, 0.14, 0.12],
    himmelOben: [0.03, 0.05, 0.14], himmelHorizont: [0.62, 0.34, 0.22], dunst: [0.10, 0.11, 0.19], dunstAb: 22, dunstBis: 160,
  },
};
// Laternen am Heckenrand [x, z]: abends warme Lichtinseln auf Wiese und Weg (platz.js) und leuchtende Köpfe (kulisse.js).
// Nur an der hinteren Längsseite: vorn stünde der Mast außerhalb des Querbilds, sein Schein am unteren Bildrand las sich als Fehler.
export const LATERNEN = [[-9, -10.0], [0, -10.0], [9, -10.0]];
// nur der Schein am Boden, ohne Mast (hinter den Toren stünde der Mast hochkant im Bild)
export const LATERNEN_SCHEIN = [[-16.2, -4.8], [-16.2, 4.8], [16.2, -4.8], [16.2, 4.8]];
