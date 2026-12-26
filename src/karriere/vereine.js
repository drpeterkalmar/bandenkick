// Vereine und Ligen der Karriere (Peter 26.12.2026: „managermodus mit ligasystem und champions league … mach es richtig cute“).
// Alles erfunden, keine echten Vereine. staerke 0…4 = Stufe des Gegners (taktik.js STUFEN), stil = Spielstil, stadion = Heimstadion.
export const LIGEN = [
  { name: 'Wiesenliga', icon: '🌼' },
  { name: 'Waldliga', icon: '🌲' },
  { name: 'Sternenliga', icon: '⭐' },
];
export const CL = { name: 'Kuschel-Champions-League', icon: '🏆' };

const v = (id, name, icon, farbe, staerke, stil, stadion) => ({ id, name, icon, farbe, staerke, stil, stadion });
export const VEREINE = [
  // Wiesenliga
  v('hase', 'FC Flauschohr', '🐰', '#f4b6c9', 0, 'ausgewogen', 'park'),
  v('kueken', 'Kicker Kükental', '🐥', '#ffd84a', 0, 'tikitaka', 'tal'),
  v('schnecke', 'SV Schneckentempo', '🐌', '#c8a27a', 0.2, 'riegel', 'park'),
  v('dachs', 'Dynamo Dachsbau', '🦡', '#8d99ae', 0.6, 'konter', 'park'),
  v('hummel', 'Hummel 04', '🐝', '#f6c026', 0.8, 'gegenpressing', 'tal'),
  v('igel', 'Igel Rovers', '🦔', '#a9825a', 1, 'riegel', 'tal'),
  v('maus', 'Mäuse Mobil', '🐭', '#b7bcc9', 1.2, 'bande', 'park'),
  // Waldliga
  v('eichhorn', 'Eichhorn Athletic', '🐿️', '#d2691e', 1, 'konter', 'park'),
  v('biber', 'Biberdamm 09', '🦫', '#8b5e3c', 1.2, 'riegel', 'riff'),
  v('frosch', 'Froschteich City', '🐸', '#5fbf5f', 1.4, 'bande', 'tal'),
  v('eule', 'Nachteulen Kauzberg', '🦉', '#6d5a8c', 1.6, 'tikitaka', 'dach'),
  v('wildsau', 'Wacker Wildsau', '🐗', '#7a5548', 1.8, 'gegenpressing', 'park'),
  v('waschbaer', 'Waschbär Wanderers', '🦝', '#607d8b', 2, 'ausgewogen', 'dach'),
  v('fuchs', 'FC Fuchsbau', '🦊', '#f2762e', 2.2, 'konter', 'tal'),
  v('kaefer', 'Käfer Kickers', '🐞', '#d8343f', 2.4, 'gegenpressing', 'tal'),
  // Sternenliga
  v('alpaka', 'AC Alpaka', '🦙', '#e8d3b0', 2.2, 'tikitaka', 'tal'),
  v('koala', 'Koala Kings', '🐨', '#9fb1bd', 2.4, 'riegel', 'park'),
  v('elefant', 'Elefanten-Elf', '🐘', '#7f8fa6', 2.6, 'riegel', 'wueste'),
  v('panda', 'Panda Palace', '🐼', '#3a3f47', 2.8, 'tikitaka', 'dach'),
  v('robbe', 'Robben Eisbucht', '🦭', '#7ec8e3', 3, 'konter', 'eis'),
  v('affe', 'Affenbande', '🐵', '#b5793f', 3.2, 'bande', 'vulkan'),
  v('tiger', 'Tiger Tornados', '🐯', '#ff9f1c', 3.4, 'gegenpressing', 'park'),
  v('loewe', 'Löwenherz 1900', '🦁', '#e0a030', 3.6, 'ausgewogen', 'wueste'),
];
export const EUROPA = [
  v('krake', 'Kraken Korallia', '🐙', '#e85d75', 3, 'bande', 'riff'),
  v('kamel', 'Pharao Kamele', '🐪', '#d9b36c', 3, 'riegel', 'wueste'),
  v('pinguin', 'Kaiserpinguine', '🐧', '#2f4858', 3.2, 'tikitaka', 'eis'),
  v('gecko', 'Neon-Geckos', '🦎', '#39d98a', 3.4, 'konter', 'dach'),
  v('mondhase', 'Mondhasen', '🐇', '#c9c9e8', 3.6, 'konter', 'mond'),
  v('drache', 'Drachen Vulkania', '🐉', '#c0392b', 3.8, 'gegenpressing', 'vulkan'),
  v('einhorn', 'Einhorn Galaxis', '🦄', '#c77dff', 4, 'tikitaka', 'mond'),
];
// Gegner des Krawallspiels (Zerstörung an); die Stärke richtet sich nach der eigenen Liga
export const KRAWALL = v('dino', 'Dino Abriss', '🦖', '#4caf50', 1, 'gegenpressing', 'park');

export const ICH = 'ich';
const NACH_ID = new Map([...VEREINE, ...EUROPA, KRAWALL].map((x) => [x.id, x]));
export const vereinVon = (id) => NACH_ID.get(id) || null;
// Auswahl für den eigenen Verein
export const WAPPEN = ['🧸', '🐻', '🐶', '🐱', '🐹', '🐮', '🐷', '🐺'];
