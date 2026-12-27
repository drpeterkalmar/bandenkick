// Tier-TV: Online-Abos als dritte Einnahme (Peter 27.12.2026: „Der Verein könnte Einkommen zusätzlich zu Sponsoren und Eintrittskarten durch
// online-Zuschauerabos generieren“). Die Kamera ist ein Ausbau (verein.js BAU.kamera), Abos gewinnt und verliert man mit jedem Spiel, der Preis
// ist frei wählbar. Geld kommt nach jedem Spiel, auch auswärts. Reine Rechenlogik; k.tv = { abos, preis, zuletzt (Preis beim letzten Spiel) }.
import { andrang, PLAETZE } from './verein.js';

export const REICHWEITE = [0, 60, 190, 480]; // so viele Abos schafft die Kamera höchstens
// je = Taler je Abo und Spiel, reiz = wie viele dafür zahlen wollen, form = wie sehr das von den letzten Ergebnissen abhängt, treu = Anteil, der je
// Niederlage in Folge kündigt
export const PREISE = {
  guenstig: { name: 'Günstig', icon: '🐣', je: 0.6, reiz: 1.5, form: 0.5, treu: 0.02, satz: 'Viele Abos, und die Fans bleiben auch nach Niederlagen' },
  normal: { name: 'Normal', icon: '📺', je: 1, reiz: 1, form: 1, treu: 0.07, satz: 'Mittlerer Preis, mittelviele Abos' },
  teuer: { name: 'Teuer', icon: '💎', je: 1.6, reiz: 0.66, form: 1.8, treu: 0.16, satz: 'Viel Geld je Abo, aber nach Niederlagen kündigen viele' },
};
export const tvNeu = () => ({ abos: 0, preis: 'normal', zuletzt: 'normal' });
export const tvOk = (t) => !!t && Number.isInteger(t.abos) && t.abos >= 0 && t.abos <= REICHWEITE[REICHWEITE.length - 1] && !!PREISE[t.preis] && !!PREISE[t.zuletzt];

// Wie viele wollen zuschauen? Liga, letzte Ergebnisse, Champions League und Fans, die im Stadion keinen Platz finden
export function interesse(k, preis = k.tv.preis) {
  const p = PREISE[preis], f = Math.pow(0.75 + 0.12 * k.form.reduce((a, x) => a + x, 0), p.form), europa = k.cl && !['aus', 'sieg'].includes(k.cl.stand) ? 1.25 : 1;
  return Math.round(([20, 70, 250][k.liga] * f * europa + 0.4 * Math.max(0, andrang(k) - PLAETZE[k.bau.tribuene])) * p.reiz);
}
export const aboZiel = (k, preis = k.tv.preis) => Math.min(REICHWEITE[k.bau.kamera], interesse(k, preis));
// Was die nächste Kamera bringt; lohnt = es wollen schon deutlich mehr zuschauen, als die jetzige schafft (sonst riete das Gelände zu +1 Taler)
export const kameraLohnt = (k) => k.bau.kamera < REICHWEITE.length - 1 && interesse(k) > REICHWEITE[k.bau.kamera] * 1.2;
export function kameraNutzen(k) {
  const n = k.bau.kamera, will = interesse(k);
  if (!kameraLohnt(k)) return `Bis zu ${REICHWEITE[n + 1]} Abos, aber derzeit wollen nur etwa ${will} Fans eines`;
  return `etwa +${tvGeld(Math.min(REICHWEITE[n + 1], will) - Math.min(REICHWEITE[n], will), k.tv.preis)} Taler je Spiel, bis zu ${REICHWEITE[n + 1]} Abos`;
}
export const tvGeld = (abos, preis) => Math.round(abos * PREISE[preis].je);
const pech = (k) => { let n = 0; for (let i = k.form.length - 1; i >= 0 && k.form[i] < 0; i--) n++; return n; }; // Niederlagen in Folge

// Nach einem Spiel (k.form enthält es schon): s = Spiel aus naechstes(k), sieger 0 ich | 1 gegner | −1 → { abos, plus, minus, betrag } oder null
export function tvSpieltag(k, s, sieger, tore = 0) {
  if (!k.bau.kamera) return null;
  const t = k.tv, ziel = aboZiel(k), teurer = PREISE[t.preis].je > PREISE[t.zuletzt].je, vor = t.abos; let plus = 0, minus = 0;
  if (vor > ziel) minus = Math.ceil((vor - ziel) * (teurer ? 1 : 0.35)); // teurer gemacht: wem es zu viel ist, der ist gleich weg
  else plus = Math.ceil((ziel - vor) * Math.min(1, (sieger === 0 ? 0.4 : sieger < 0 ? 0.25 : 0.12) * (1 + 0.12 * Math.max(0, Math.min(4, tore - 2))) * (s.art === 'L' ? 1 : 1.5)));
  minus += Math.round((vor - minus) * Math.min(0.5, PREISE[t.preis].treu * pech(k)));
  t.abos = Math.max(0, vor + plus - minus); t.zuletzt = t.preis;
  const betrag = tvGeld(t.abos, t.preis);
  return { abos: t.abos, plus, minus, betrag };
}
