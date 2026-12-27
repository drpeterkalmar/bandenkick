// Wahl für das Freundschaftsspiel (Peter 26.12.2026): Stufe, Spielstil des Gegners, Zerstörung. Ohne DOM/Three.
import { STUFEN, STILE } from './sim/taktik.js';
import { STADIEN } from './stadien.js';

export const WAHL_KEY = 'bk_freund';
export const STANDARD = Object.freeze({ stufe: 2, stil: 'zufall', stadion: 'park', zerst: false });
export const ZUFALL = { name: 'Überraschung', icon: '🎲', satz: 'Jedes Mal anders' };
export const stufeVon = (id) => STUFEN.find((s) => s.id === id) || STUFEN[2];
export const stilVon = (id) => STILE[id] || ZUFALL;

export function gueltig(w) {
  const o = { ...STANDARD, ...(w && typeof w === 'object' ? w : {}) };
  if (!STUFEN.some((s) => s.id === o.stufe)) o.stufe = STANDARD.stufe;
  if (o.stil !== 'zufall' && !STILE[o.stil]) o.stil = STANDARD.stil;
  if (!STADIEN.some((s) => s.fertig && s.id === o.stadion)) o.stadion = STANDARD.stadion;
  return { stufe: o.stufe, stil: o.stil, stadion: o.stadion, zerst: !!o.zerst };
}
export function laden(speicher) { try { return gueltig(JSON.parse(speicher.getItem(WAHL_KEY) || 'null')); } catch (_) { return { ...STANDARD }; } }
export function speichern(speicher, w) { try { speicher.setItem(WAHL_KEY, JSON.stringify(gueltig(w))); } catch (_) { /* privater Modus */ } }

// Stil für das nächste Spiel: „Überraschung“ würfelt, nie zweimal hintereinander denselben
export function stilWuerfeln(wahl, letzter, zufall = Math.random) {
  if (wahl !== 'zufall') return wahl;
  const l = Object.keys(STILE).filter((k) => k !== letzter);
  return l[Math.min(l.length - 1, Math.floor(zufall() * l.length))];
}

// Zerstörung an/aus: aus heißt Tore wie bis 0.23 (Netz reißt ab 100 km/h, kleiner Knall ab 120), ohne Druckwelle und bleibende Schäden
export const ZERST_REGLER = ['torGross', 'torDruck', 'bodenSchaden', 'umgebungKaputt', 'feldSchaden', 'feldBrand', 'zuschauerFlug'];
export const zerstBasis = (P) => Object.fromEntries(ZERST_REGLER.map((k) => [k, P[k]]));
export function zerstSetzen(P, basis, an) { for (const k of ZERST_REGLER) P[k] = an ? basis[k] : 0; }

// Lange Namen auf den Kacheln an der Wortfuge trennen (Freundschaftsspiel und Karriere)
export const kachelName = (n) => n.replace(/^(Vulkan|Gegen|Hochhaus|Banden|Abwehr|Welt|Korallen)(?=[a-z])/, '$1&shy;');
