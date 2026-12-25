// Wunsch 09.12.2026 (Peter: „Bandenkick: bei unentschieden eishockey-artiges penalty shootout mit anlauf von der Mittellinie“):
// Anzeige des Penalty-Schießens im Spiel. Eigene Datei; main.js hängt sie nur an wenigen Stellen ein (Ereignisse, je Bild `update`,
// Schlusszeile des Abpfiff-Banners). Oben in der Mitte, nie unter den Knöpfen: Titel, je Mannschaft eine Reihe großer Punkte
// (grün ✓ = Tor, rot ✕ = verschossen, leerer Ring = offen) in der Farbe der Mannschaft, ▶ vor der Mannschaft, die gerade schießt,
// darunter der Schütze (Tiername) und die Restzeit des Versuchs als Zahl und als schrumpfender Balken – für Kinder ohne Lesen
// verständlich. Liest nur den Penalty-Stand (rules.pen.snapshot()), verändert das Spiel nicht. Stil hier (kein Eingriff in css/).
import { GRUND_TEXT } from '../sim/penalty.js';
import { teamFarbe, AKTIV } from '../render/teamfarben.js';

// Wunsch 09.12. (Teamfarben): Farbe je Mannschaft aus der laufenden Paarung (src/render/teamfarben.js, Standard Orange/Blau wie bisher);
// dunkle Farben (Schwarz) bekommen einen hellen Rand bzw. Schein, sonst verschwinden sie auf dem dunklen Grund
const FARBE = (t) => teamFarbe(t).fahne;
const RAND = (t) => (teamFarbe(t).kontur ? '0 0 0 2px rgba(255, 255, 255, .8)' : '');
const MAX_PUNKTE = 6;                 // mehr Runden (Sudden Death): die letzten 5 und davor „…“

const CSS = `
#penalty { position: absolute; left: 50%; top: calc(env(safe-area-inset-top, 0px) + 6px); transform: translateX(-50%); z-index: 6;
  background: rgba(8, 20, 14, 0.86); border-radius: 14px; padding: 5px 12px 8px; color: #fff; font-weight: 800; text-align: center;
  pointer-events: none; display: none; min-width: 210px; box-shadow: 0 4px 18px rgba(0, 0, 0, .35); line-height: 1.1; }
body.hoch #penalty { top: calc(env(safe-area-inset-top, 0px) + 66px); }
#penalty.on { display: block; }
#penalty .titel { font-size: 13px; letter-spacing: 1px; text-transform: uppercase; opacity: .9; margin-bottom: 2px; }
#penalty .titel.sieg { font-size: 20px; letter-spacing: 0; text-transform: none; opacity: 1; }
#penalty .reihe { display: flex; align-items: center; justify-content: center; gap: 6px; height: 31px; border-radius: 9px; padding: 0 4px; }
#penalty .reihe.gewinnt { background: rgba(255, 226, 122, .22); }
#penalty .pfeil { width: 14px; font-size: 15px; color: #ffe27a; visibility: hidden; }
#penalty .reihe.dran .pfeil { visibility: visible; animation: penpuls .7s ease-in-out infinite alternate; }
#penalty .fahne { width: 13px; height: 23px; border-radius: 4px; flex: none; }
#penalty .punkte { display: flex; gap: 5px; align-items: center; }
#penalty .p { width: 25px; height: 25px; border-radius: 50%; border: 3px solid rgba(255, 255, 255, .78); box-sizing: border-box;
  display: inline-flex; align-items: center; justify-content: center; font-size: 15px; line-height: 1; color: #fff; }
#penalty .p.tor { background: #2fc85a; border-color: #2fc85a; }
#penalty .p.weg { background: #e0383b; border-color: #e0383b; }
#penalty .p.jetzt { border-color: #ffe27a; animation: penpuls .6s ease-in-out infinite alternate; }
#penalty .mehr { font-size: 14px; opacity: .75; }
#penalty .zahl { min-width: 20px; font-size: 22px; text-align: right; }
#penalty .schuetze { font-size: 16px; margin-top: 3px; white-space: nowrap; display: flex; gap: 6px; align-items: center; justify-content: center; }
#penalty .schuetze .fahne { width: 10px; height: 16px; border-radius: 3px; }
#penalty .schuetze .zeit { font-size: 20px; color: #ffe27a; min-width: 18px; }
#penalty .schuetze.ergebnis { font-size: 20px; }
#penalty .schuetze.ergebnis.tor { color: #5dff8a; }
#penalty .schuetze.ergebnis.weg { color: #ff8a8a; }
#penalty .balken { height: 6px; border-radius: 3px; background: rgba(255, 255, 255, .2); margin-top: 4px; overflow: hidden; }
#penalty .balken i { display: block; height: 100%; width: 100%; background: #ffe27a; transform-origin: left center; }
/* Handy quer (niedriges Bild): flach und zweispaltig – das hohe Feld (127 px) verdeckte beim Anlauf an der Mittellinie zwei Drittel des
   Schützen (Foto p1_start_quer, 844×390). Ohne Titelzeile, beide Mannschaften nebeneinander (Klasse breit ab der 4. Runde: untereinander). */
@media (max-height: 560px) {
  body.quer #penalty { padding: 4px 10px 5px; min-width: 0; }
  body.quer #penalty.on { display: grid; grid-template-columns: auto auto; justify-items: center; align-items: center; column-gap: 10px; }
  body.quer #penalty.on.breit { grid-template-columns: auto; } /* ab der 4. Runde (Sudden Death) untereinander */
  body.quer #penalty .titel { display: none; }
  body.quer #penalty .titel.sieg { display: block; grid-column: 1 / -1; font-size: 17px; }
  body.quer #penalty .reihe { height: 26px; gap: 4px; padding: 0 3px; }
  body.quer #penalty .punkte { gap: 4px; }
  body.quer #penalty .p { width: 21px; height: 21px; border-width: 3px; font-size: 12px; }
  body.quer #penalty .zahl { font-size: 18px; min-width: 14px; }
  body.quer #penalty .schuetze { grid-column: 1 / -1; font-size: 14px; margin-top: 1px; }
  body.quer #penalty .schuetze .zeit { font-size: 16px; }
  body.quer #penalty .schuetze.ergebnis { font-size: 16px; }
  body.quer #penalty .balken { grid-column: 1 / -1; justify-self: stretch; height: 4px; margin-top: 3px; }
}
/* Peter 26.12.2026: „Beim Penalty Schießen verdeckt die Anzeige das Spielfeld“ – eine Zeile ganz oben links am Platz des Spielstands:
   ▶ Mannschaft, Punkte, Tore, rechts die Restzeit, darunter der Balken. Ergebnis und Name stehen im kleinen Banner unten. [?penSchmal=0] */
body #penalty.schmal { left: calc(env(safe-area-inset-left, 0px) + 10px); top: calc(env(safe-area-inset-top, 0px) + 6px); transform: none; min-width: 0; padding: 3px 8px 5px; border-radius: 10px; background: rgba(8, 20, 14, .6); }
body #penalty.schmal.on, body #penalty.schmal.on.breit { display: flex; align-items: center; gap: 8px; }
body #penalty.schmal .titel, body #penalty.schmal .titel.sieg { display: none; }
body #penalty.schmal .reihe { height: 20px; gap: 4px; padding: 0 2px; border-radius: 6px; }
body #penalty.schmal .pfeil { width: 9px; font-size: 10px; }
body #penalty.schmal .fahne { width: 8px; height: 15px; border-radius: 3px; }
body #penalty.schmal .punkte { gap: 3px; }
body #penalty.schmal .p { width: 14px; height: 14px; border-width: 2px; font-size: 9px; }
body #penalty.schmal.breit .p { width: 12px; height: 12px; font-size: 8px; } body #penalty.schmal.breit .punkte { gap: 2px; }
body #penalty.schmal .mehr { font-size: 10px; }
body #penalty.schmal .zahl { font-size: 16px; min-width: 10px; }
body #penalty.schmal .schuetze { margin: 0; min-width: 14px; font-size: 16px; }
body #penalty.schmal .schuetze .fahne, body #penalty.schmal .schuetze .name, body #penalty.schmal .schuetze.ergebnis { display: none; }
body #penalty.schmal .schuetze .zeit { font-size: 16px; min-width: 12px; }
body #penalty.schmal .balken { position: absolute; left: 8px; right: 8px; bottom: 2px; height: 2px; margin: 0; }
body.penschmal .score { display: none; }
body.penschmal.quer .banner, body.penschmal.quer.deko .banner { top: 88%; font-size: 26px; letter-spacing: 1px; }
body.penschmal.hoch .banner, body.penschmal.hoch.deko .banner { top: 76%; font-size: 30px; letter-spacing: 1px; }
body.penschmal .banner small { font-size: 14px; margin-top: 0; }
@keyframes penpuls { from { opacity: .35; } to { opacity: 1; } }
body.penalty .kickinfo { visibility: hidden; }
body.penalty.quer .banner { top: 52%; }
body.replaying #penalty { visibility: hidden; }
@media (prefers-reduced-motion: reduce) { #penalty .reihe.dran .pfeil, #penalty .p.jetzt { animation: none; } }
`;

// Schlusszeile des Abpfiff-Banners: „Orange gewinnt 2 : 2 (3 : 2 n. P.)“ (n. P. = nach Penalty-Schießen; entschied das Los: „…, Los“)
export function penaltySchluss(e, namen) {
  return `${namen[e.winner]} gewinnt ${e.score[0]} : ${e.score[1]} (${e.pen[0]} : ${e.pen[1]} n. P.${e.los ? ', Los' : ''})`;
}

export class PenaltyAnzeige {
  // parent: Element für die Anzeige; namen: Mannschaftsnamen; name(id): Tiername des Spielers (oder null)
  constructor(parent, { namen, name }) {
    this.namen = namen; this.name = name || (() => null);
    if (!document.getElementById('penalty-stil')) {
      const st = document.createElement('style'); st.id = 'penalty-stil'; st.textContent = CSS; document.head.append(st);
    }
    const el = this.el = document.createElement('div'); el.id = 'penalty';
    el.innerHTML = '<div class="titel"></div>'
      + [0, 1].map((t) => `<div class="reihe r${t}"><span class="pfeil">▶</span><span class="fahne"></span><span class="punkte"></span><span class="zahl">0</span></div>`).join('')
      + '<div class="schuetze"></div><div class="balken"><i></i></div>';
    parent.append(el);
    this.titel = el.querySelector('.titel'); this.reihen = [0, 1].map((t) => el.querySelector('.r' + t));
    this.schuetze = el.querySelector('.schuetze'); this.balken = el.querySelector('.balken'); this.fuell = this.balken.firstChild;
    this.key = ''; this.an = false;
  }

  // je Bild: sichtbar, solange das Spiel im Penalty-Schießen ist oder nach ihm endete (Schlussbild mit Punkten)
  update(game, sichtbar = true) {
    const R = game && game.match && !game.challenge ? game.rules : null, pen = R ? R.pen : null;
    const an = !!(pen && sichtbar && (R.phase === 'penalty' || R.phase === 'end'));
    if (an !== this.an) { this.an = an; this.el.classList.toggle('on', an); document.body.classList.toggle('penalty', an); const sch = !!game.P.penSchmal; this.el.classList.toggle('schmal', sch); document.body.classList.toggle('penschmal', an && sch); this.key = ''; }
    if (!an) return;
    const s = pen.snapshot(), V = s.versuch, ende = R.phase === 'end', P = game.P;
    const laeuft = V && !V.ende && !ende && s.phase !== 'start';
    const liste = [0, 1].map((t) => s.versuche.filter((v) => v.team === t).map((v) => v.tor));
    const runden = Math.max(s.runden, liste[0].length, liste[1].length, laeuft ? V.runde : 0);
    const ab = runden > MAX_PUNKTE ? runden - (MAX_PUNKTE - 1) : 0;
    // Punkte und Titel nur neu, wenn sich der Stand ändert
    const key = JSON.stringify([liste, runden, laeuft ? V.team : -1, ende ? R.winner : -2, s.phase, AKTIV]);
    if (key !== this.key) {
      this.key = key; this.el.classList.toggle('breit', runden > 3);
      if (ende && R.winner >= 0) { this.titel.className = 'titel sieg'; this.titel.style.color = FARBE(R.winner); this.titel.style.textShadow = teamFarbe(R.winner).kontur || ''; this.titel.textContent = `${this.namen[R.winner]} gewinnt!`; }
      else { this.titel.className = 'titel'; this.titel.style.color = ''; this.titel.style.textShadow = ''; this.titel.textContent = s.sudden && !ende ? 'Penalty-Schießen · Sudden Death' : 'Penalty-Schießen'; }
      for (const t of [0, 1]) {
        const row = this.reihen[t], l = liste[t], fl = row.querySelector('.fahne');
        fl.style.background = FARBE(t); fl.style.boxShadow = RAND(t);
        let h = ab ? '<span class="mehr">…</span>' : '';
        for (let k = ab; k < runden; k++) {
          const jetzt = laeuft && V.team === t && k === l.length;
          h += `<span class="p${k < l.length ? (l[k] ? ' tor' : ' weg') : ''}${jetzt ? ' jetzt' : ''}">${k < l.length ? (l[k] ? '✓' : '✕') : ''}</span>`;
        }
        row.querySelector('.punkte').innerHTML = h;
        row.querySelector('.zahl').textContent = String(s.tore[t]);
        row.classList.toggle('dran', laeuft && V.team === t);
        row.classList.toggle('gewinnt', ende && R.winner === t);
      }
    }
    // Schütze und Restzeit (jedes Bild); nach dem Versuch das Ergebnis, am Schluss nichts
    if (ende || !V) { this.schuetze.style.display = 'none'; this.balken.style.display = 'none'; return; }
    this.schuetze.style.display = ''; this.balken.style.display = '';
    const nm = this.name(V.schuetze) || this.namen[V.team];
    if (V.ende) {
      const txt = `${V.ende.tor ? '✓' : '✕'} ${GRUND_TEXT[V.ende.grund] || V.ende.grund}`;
      if (this.schuetze.dataset.t !== txt) { this.schuetze.dataset.t = txt; this.schuetze.className = 'schuetze ergebnis ' + (V.ende.tor ? 'tor' : 'weg'); this.schuetze.textContent = txt; }
      this.fuell.style.transform = 'scaleX(0)';
      return;
    }
    const rest = V.phase === 'frei' ? V.rest : P.penZeit, z = String(Math.ceil(rest - 1e-6));
    const txt = `${V.team}|${nm}|${z}`;
    if (this.schuetze.dataset.t !== txt) {
      this.schuetze.dataset.t = txt; this.schuetze.className = 'schuetze';
      this.schuetze.innerHTML = `<span class="fahne" style="background:${FARBE(V.team)};${RAND(V.team) ? 'box-shadow:' + RAND(V.team) : ''}"></span><span class="name"></span><span class="zeit">${z}</span>`;
      this.schuetze.querySelector('.name').textContent = nm;
    }
    this.fuell.style.transform = `scaleX(${Math.max(0, Math.min(1, rest / P.penZeit)).toFixed(3)})`;
  }

  // Ereignisse des Penalty-Schießens → kurzes Banner (hud.flash); deko = Glüh-Stil der Tor-Banner
  ereignis(e, hud, deko = false) {
    if (e.type === 'penalty_start') hud.flash('Penalty-Schießen', `Anlauf von der Mittellinie · ${this.namen[e.beginnt]} beginnt`, 2.2);
    else if (e.type === 'penalty_ergebnis') {
      const nm = this.name(e.player) || this.namen[e.team];
      if (e.tor) hud.flash('TOR!', `${nm} · ${this.namen[e.team]}`, 1.3, deko ? `tor t${e.team}` : '');
      else hud.flash(GRUND_TEXT[e.grund] || 'Vorbei', `${nm} · ${this.namen[e.team]}`, 1.3);
    }
  }
}
