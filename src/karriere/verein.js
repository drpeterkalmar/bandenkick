// Geld, Stadion, Sponsoren und Transfermarkt der Karriere (Peter 27.12.2026: „Wo training, Management? Stadion? Sponsoren? Transfers?“).
// Reine Rechenlogik; k = Spielstand aus karriere.js. Geld wird nie negativ, Training kostet nichts: man kann nicht festhängen.
import { wuerfel, neuesTier, wertvoll, entbehrlich, elfRichten, tier, ART_IDS, KADER_MAX } from './kader.js';

export const START_GELD = 200;
// ---------- Stadion ----------
export const BAU = {
  tribuene: { name: 'Tribüne', icon: '🏟️', kosten: [250, 500, 900, 1500], stufen: ['Wiese', 'Holzbänke', 'Kleine Tribüne', 'Große Tribüne', 'Arena'], satz: 'Platz für mehr Zuschauer' },
  licht: { name: 'Flutlicht', icon: '💡', kosten: [300, 700], stufen: ['Keines', 'Zwei Masten', 'Vier Masten'], satz: 'Mehr Fans wollen kommen, Heimspiele am Abend' },
  imbiss: { name: 'Imbiss', icon: '🥨', kosten: [150, 400, 800], stufen: ['Keiner', 'Brezenstand', 'Würstelhütte', 'Schlemmermeile'], satz: 'Jeder Zuschauer lässt mehr Geld da' },
  kamera: { name: 'Tier-TV', icon: '📹', kosten: [250, 700, 1500], stufen: ['noch aus', 'Handy am Stativ', 'Drei Kameras', 'Übertragungswagen'], satz: 'Fans schauen online zu und zahlen ein Abo' },
};
export const PLAETZE = [40, 90, 160, 260, 400], JE_KOPF = [0, 0.4, 0.7, 1];
const LIGA_K = [1, 1.7, 2.6];
export const bauKosten = (k, was) => (BAU[was] && k.bau[was] < BAU[was].kosten.length ? BAU[was].kosten[k.bau[was]] : null);
// Was die nächste Stufe bringt, in Zahlen
export function bauNutzen(k, was) {
  if (bauKosten(k, was) == null) return '';
  const n = structuredClone(k); n.bau[was]++;
  if (was === 'tribuene') return `${PLAETZE[k.bau.tribuene]} → ${PLAETZE[n.bau.tribuene]} Plätze`;
  if (was === 'licht') return `${andrang(k)} → ${andrang(n)} Fans wollen kommen${andrang(k) >= PLAETZE[k.bau.tribuene] ? `, aber ihr habt nur ${PLAETZE[k.bau.tribuene]} Plätze` : ''}`;
  const z = zuschauer(k); return `+${Math.round(z * JE_KOPF[n.bau.imbiss]) - Math.round(z * JE_KOPF[k.bau.imbiss])} Taler je Heimspiel`;
}
export function bauen(k, was) { const p = bauKosten(k, was); if (p == null || k.geld < p) return false; k.geld -= p; k.bau[was]++; return true; }
// Wie viele wollen kommen? Liga, letzte drei Ergebnisse, Flutlicht, Wichtigkeit des Spiels
export const andrang = (k, art = 'L') => Math.round([62, 135, 250][k.liga] * (0.75 + 0.12 * k.form.reduce((a, x) => a + x, 0)) * (1 + 0.2 * k.bau.licht) * ({ C: 1.4, H: 1.8, F: 2, K: 1.3 }[art] || 1));
export const zuschauer = (k, art = 'L') => Math.min(PLAETZE[k.bau.tribuene], andrang(k, art));

// ---------- Sponsoren: drei Angebote je Saison ----------
const FIRMEN = { sicher: [['🍯', 'Honigtopf & Söhne'], ['🧦', 'Sockenhaus Kuschel'], ['🍞', 'Bäckerei Brösel']], sieg: [['🥕', 'Karotten-Express'], ['🛹', 'Rollbrett Raser'], ['🍋', 'Limo Spritzig']], aufstieg: [['🌠', 'Sternschnuppe Reisen'], ['🎈', 'Ballon Himmelhoch'], ['🚀', 'Raketen Zisch']] };
export const VERTRAG = { sicher: { tag: 45, sieg: 0, ziel: 0, satz: 'Sicheres Geld nach jedem Spiel' }, sieg: { tag: 10, sieg: 75, ziel: 0, satz: 'Viel Geld, aber nur für Siege' }, aufstieg: { tag: 10, sieg: 0, ziel: 650, satz: 'Großer Bonus, wenn ihr aufsteigt' } };
export function sponsorAngebote(k) {
  const r = wuerfel(k.seed, k.saison, 'sponsor'), f = LIGA_K[k.liga];
  return Object.entries(VERTRAG).map(([art, v]) => { const [icon, name] = FIRMEN[art][Math.floor(r() * 3)], z = (x) => Math.round(x * f / 5) * 5;
    return { art, icon, name, tag: z(v.tag), sieg: z(v.sieg), ziel: z(v.ziel), satz: art === 'aufstieg' && k.liga === 2 ? 'Großer Bonus für einen Platz unter den ersten drei' : v.satz }; });
}
export function sponsorWaehlen(k, art) { if (k.sponsor) return false; const s = sponsorAngebote(k).find((x) => x.art === art); if (!s) return false; k.sponsor = s; return true; }

// ---------- Transfermarkt: vier Angebote, nach jedem Spieltag neue ----------
export function marktNeu(k) {
  const r = wuerfel(k.seed, k.saison, k.tagNr, 'markt'), namen = k.kader.map((s) => s.name), habe = new Set(k.kader.map((s) => s.art)), arten = ART_IDS.slice().sort(() => r() - 0.5);
  arten.sort((a, b) => (habe.has(a) ? 1 : 0) - (habe.has(b) ? 1 : 0)); // zuerst Tiere, die noch fehlen
  const basis = [40, 54, 70][k.liga];
  k.markt = [0, 1, 2, 3].map((i) => { const s = neuesTier(r, k.naechsteId++, { art: arten[i], niveau: basis + (i === 0 ? 2 : (r() - 0.35) * 18), tor: i === 2, jung: i === 1, namen }); namen.push(s.name); return { s, preis: Math.round(wertvoll(s) * (0.95 + r() * 0.3) / 5) * 5 }; });
  // ab und zu will ein anderer Verein eines eurer Tiere kaufen
  const kann = k.kader.filter((s) => entbehrlich(k, s.id)); k.anfrage = null;
  if (kann.length && k.tagNr > 1 && r() < 0.35) { const s = kann[Math.floor(r() * kann.length)], ids = k.ligen[k.liga].filter((x) => x !== 'ich'); k.anfrage = { id: s.id, verein: ids[Math.floor(r() * ids.length)], preis: Math.round(wertvoll(s) * (1.05 + r() * 0.45) / 5) * 5 }; }
}
export function kaufen(k, id) {
  const i = k.markt.findIndex((x) => x.s.id === id), a = k.markt[i];
  if (!a || k.geld < a.preis || k.kader.length >= KADER_MAX) return false;
  for (let n = 2, alt = a.s.name; k.kader.some((x) => x.name.toLowerCase() === a.s.name.toLowerCase()); n++) a.s.name = `${[...alt].slice(0, 11).join('')} ${n}`; // seit Namen änderbar sind: nie zweimal derselbe
  k.geld -= a.preis; k.markt.splice(i, 1); k.kader.push(a.s); return true;
}
export const verkaufsPreis = (s) => Math.round(wertvoll(s) * 0.75 / 5) * 5;
function weg(k, id, preis) { k.geld += preis; k.kader = k.kader.filter((s) => s.id !== id); if (k.anfrage && k.anfrage.id === id) k.anfrage = null; elfRichten(k); return true; }
export function verkaufen(k, id) { const s = tier(k, id); return s && entbehrlich(k, id) ? weg(k, id, verkaufsPreis(s)) : false; }
export function anfrageAntwort(k, ja) { const a = k.anfrage; if (!a) return false; if (ja && entbehrlich(k, a.id)) return weg(k, a.id, a.preis); k.anfrage = null; return true; }

// ---------- Abrechnung nach einem Spiel: s = Spiel aus naechstes(k), sieger 0 ich | 1 gegner | −1 → Zeilen fürs Kassabuch ----------
export function abrechnen(k, s, sieger, eng = false) { // eng = erst in Verlängerung oder Penalty-Schießen verloren
  const z = [], f = LIGA_K[k.liga] * ({ C: 1.6, H: 2.2, F: 3 }[s.art] || 1), plus = (icon, text, betrag) => { betrag = Math.round(betrag); if (betrag > 0) z.push({ icon, text, betrag }); };
  if (s.heim) { const n = zuschauer(k, s.art); plus('🎟️', `${n} Zuschauer`, n); plus('🥨', BAU.imbiss.stufen[k.bau.imbiss], n * JE_KOPF[k.bau.imbiss]); } else plus('🚌', 'Anteil vom Auswärtsspiel', 25 * f);
  plus('⚽', sieger === 0 ? 'Siegprämie' : eng ? 'Prämie fürs knappe Spiel' : sieger < 0 ? 'Prämie fürs Unentschieden' : 'Trostpreis', (sieger === 0 ? 40 : sieger < 0 || eng ? 22 : 12) * f);
  if (s.art === 'K' && sieger === 0) plus('💥', 'Krawall-Preisgeld', 120 * LIGA_K[k.liga]);
  if (k.sponsor) plus(k.sponsor.icon, k.sponsor.name, k.sponsor.tag + (sieger === 0 ? k.sponsor.sieg : 0));
  k.geld += z.reduce((a, x) => a + x.betrag, 0);
  return z;
}
// Saisonende: Preisgeld nach Platz und der große Sponsorenbonus
export function saisonGeld(k, platz, geschafft, clSieg) {
  const z = [], plus = (icon, text, betrag) => { betrag = Math.round(betrag); if (betrag > 0) z.push({ icon, text, betrag }); };
  plus('🏅', `Preisgeld für Platz ${platz}`, (9 - platz) * 30 * LIGA_K[k.liga]); if (clSieg) plus('🏆', 'Champions-League-Preisgeld', 1500);
  if (k.sponsor && k.sponsor.ziel && geschafft) plus(k.sponsor.icon, `Bonus von ${k.sponsor.name}`, k.sponsor.ziel);
  k.geld += z.reduce((a, x) => a + x.betrag, 0); return z;
}
