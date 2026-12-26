// Stadien (Peter 26.12.2026: „verschiedene stadien (kann auch ganz verrückte locations auf der erde haben, kannst auch von der
// Schmetterlingswiese stehlen oder von ähnlichen pittoresken Hintergründen, gerne auch unter Wasser oder im Weltraum mit entsprechender
// Physik.)“). Ohne DOM/Three: Liste und Physik. Die Kulissen baut src/render/stadien/.
// physik = Regler aus src/sim/params.js, die das Stadion überschreibt; der Park ist das Spiel wie bisher (keine Überschreibung).
// fertig: false = noch ohne Kulisse, wird in der Auswahl nicht angeboten
export const STADIEN = [
  { id: 'park', name: 'Stadtpark', icon: '🌳', satz: 'Der gute alte Käfig', physik: {}, fertig: true },
  { id: 'tal', name: 'Gemaltes Tal', icon: '🦋', satz: 'Blumenwiese wie gemalt', physik: {}, fertig: false },
  { id: 'riff', name: 'Korallenriff', icon: '🐠', satz: 'Unter Wasser schwebt der Ball', physik: { g: 3.2, rho: 5 }, fertig: false },
  { id: 'mond', name: 'Mond', icon: '🌙', satz: 'Kaum Schwerkraft, keine Luft', physik: { g: 2.6, rho: 0 }, fertig: false },
  { id: 'eis', name: 'Eisscholle', icon: '🐧', satz: 'Der Ball rutscht ewig', physik: { turfMuSlide: 0.12, turfRoll0: 0.18, turfRoll1: 0.03 }, fertig: false },
  { id: 'dach', name: 'Hochhausdach', icon: '🌃', satz: 'Neonlichter über der Stadt', physik: {}, fertig: false },
  { id: 'vulkan', name: 'Vulkaninsel', icon: '🌋', satz: 'Es brodelt nebenan', physik: {}, fertig: false },
  { id: 'wueste', name: 'Pyramiden', icon: '🐪', satz: 'Heißer Sand, dünne Luft', physik: { rho: 0.9 }, fertig: false },
];
export const stadionVon = (id) => STADIEN.find((s) => s.id === id) || STADIEN[0];
export const FERTIGE = () => STADIEN.filter((s) => s.fertig);

// Physik des Stadions in die Regler schreiben. basis = Werte beim Start (aus der Adresszeile), alles nicht Überschriebene kommt von dort
const REGLER = [...new Set(STADIEN.flatMap((s) => Object.keys(s.physik)))];
export const stadionBasis = (P) => Object.fromEntries(REGLER.map((k) => [k, P[k]]));
export function stadionSetzen(P, basis, id) { Object.assign(P, basis, stadionVon(id).physik); }
