// Stadien (Peter 26.12.2026: „verschiedene stadien (kann auch ganz verrückte locations auf der erde haben, kannst auch von der
// Schmetterlingswiese stehlen oder von ähnlichen pittoresken Hintergründen, gerne auch unter Wasser oder im Weltraum mit entsprechender
// Physik.)“). Ohne DOM/Three: Liste und Physik. Die Kulissen baut src/render/stadien.js.
// physik = Regler aus src/sim/params.js, die das Stadion überschreibt; der Park ist das Spiel wie bisher (keine Überschreibung).
// fertig: false = noch ohne Kulisse, wird in der Auswahl nicht angeboten
export const STADIEN = [
  { id: 'park', name: 'Stadtpark', icon: '🌳', satz: 'Der gute alte Käfig', physik: {}, fertig: true },
  { id: 'tal', name: 'Gemaltes Tal', icon: '🦋', satz: 'Blumenwiese wie gemalt', physik: {}, fertig: true },
  // mit g 3,2 / rho 5 fielen nur 3 Tore bei 6,5 Pässen, so 4,7 Tore bei 10,5 Pässen (je 6 Bot-Spiele)
  { id: 'riff', name: 'Korallenriff', icon: '🐠', satz: 'Unter Wasser schwebt der Ball', physik: { g: 5.5, rho: 3 }, fertig: true },
  // halbe Park-Schwerkraft; als Mond (g 2,6) war der Ball 53 % der Zeit über 1,5 m und es fielen nur 2,5 Tore (je 6 Bot-Spiele)
  { id: 'mars', name: 'Mars', icon: '🪐', satz: 'Halbe Schwerkraft, roter Staub', physik: { g: 4.4, rho: 0.6 }, fertig: true },
  { id: 'eis', name: 'Eisscholle', icon: '🐧', satz: 'Der Ball rutscht ewig', physik: { turfMuSlide: 0.12, turfRoll0: 0.18, turfRoll1: 0.03 }, fertig: true },
  { id: 'dach', name: 'Hochhausdach', icon: '🌃', satz: 'Neonlichter über der Stadt', physik: {}, fertig: true },
  { id: 'vulkan', name: 'Vulkaninsel', icon: '🌋', satz: 'Es brodelt nebenan', physik: {}, fertig: true },
  { id: 'wueste', name: 'Pyramiden', icon: '🐪', satz: 'Heißer Sand, dünne Luft', physik: { rho: 0.9 }, fertig: true },
];
export const stadionVon = (id) => STADIEN.find((s) => s.id === id) || STADIEN[0];
export const FERTIGE = () => STADIEN.filter((s) => s.fertig);

// Physik des Stadions in die Regler schreiben. basis = Werte beim Start (aus der Adresszeile), alles nicht Überschriebene kommt von dort
const REGLER = [...new Set(STADIEN.flatMap((s) => Object.keys(s.physik)))];
export const stadionBasis = (P) => Object.fromEntries(REGLER.map((k) => [k, P[k]]));
export function stadionSetzen(P, basis, id) { Object.assign(P, basis, stadionVon(id).physik); }
