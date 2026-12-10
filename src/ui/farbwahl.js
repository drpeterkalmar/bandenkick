// Wunsch 09.12.2026 (Peter: „Und mehr Teamfarben wählbar oder zufall.“): Wahl der Teamfarben am Startbild und im Pause-Menü.
// Je Karte zwei Reihen großer Farbpunkte (48 px, ohne Lesen bedienbar): „Meine Farbe“ und „Gegner“, dazu je ein Punkt 🎲 (Zufall).
// Gegner-Punkte, die mit der eigenen Farbe schlecht zu unterscheiden sind, sind ausgegraut und durchgestrichen (Paar-Prüfung in
// src/render/teamfarben.js); wählt man eine eigene Farbe, die den bisherigen Gegner ausschließt, springt der Gegner auf eine passende.
// Die Wahl wirkt ab dem nächsten Spiel; Zustand und Speicher (localStorage bk_farben) hält main.js. Eigene Datei, eigener Klick-Weg
// (kein data-act), Stil hier als <style> (so lädt ihn der Service-Worker mit src/; tools/update_sw.py nimmt aus css/ nur style.css).
import { FARBEN, ZUFALL, farbe, paarOk, passenderGegner, AKTIV } from '../render/teamfarben.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const BUNT = `conic-gradient(${[...FARBEN, FARBEN[0]].map((f) => hex(f.leib)).join(', ')})`;
const STIL = `
.fw { margin: 4px 0 6px; display: flex; flex-direction: column; gap: 8px; text-align: left; }
.fw-reihe { display: flex; flex-direction: column; gap: 4px; }
.fw-lbl { font-size: 13px; font-weight: 800; opacity: .85; letter-spacing: .3px; }
.fw-punkte { display: flex; flex-wrap: wrap; gap: 6px; }
.fw-p { position: relative; flex: none; width: 48px; height: 48px; min-width: 48px; padding: 0; border: 0; border-radius: 50%; cursor: pointer;
  background: var(--c); color: var(--auf); font: 900 22px/1 system-ui, "Segoe UI", sans-serif; touch-action: pan-y;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .45), 0 2px 6px rgba(0, 0, 0, .35); }
.fw-p.an { box-shadow: 0 0 0 3px #0c1e15, 0 0 0 6px #ffe27a, 0 2px 8px rgba(0, 0, 0, .5); } /* gelber Ring: auch um den weißen Punkt sichtbar (Bildprüfung) */
.fw-p.an::after { content: '✓'; position: absolute; inset: 0; display: grid; place-items: center; }
.fw-p.fw-z { background: ${BUNT}; }
.fw-p.fw-z span { position: absolute; inset: 9px; border-radius: 50%; background: rgba(12, 30, 21, .82); display: grid; place-items: center; font-size: 19px; }
.fw-p.fw-z.an::after { content: ''; }
.fw-p.fw-z.an span { box-shadow: 0 0 0 2px #fff; }
.fw-p:disabled { opacity: .25; cursor: default; }
/* Bildprüfung: mit der ganzen Fläche auf 25 % war auch der Strich kaum zu sehen – Fläche abdunkeln, Strich voll deckend */
@supports (background: color-mix(in srgb, red 50%, blue)) {
  .fw-p:disabled { opacity: 1; background: color-mix(in srgb, var(--c) 28%, #0c1e15); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .14); }
}
.fw-p:disabled::before { content: ''; position: absolute; left: 3px; right: 3px; top: calc(50% - 2.5px); height: 5px; border-radius: 3px; background: #fff;
  transform: rotate(-45deg); box-shadow: 0 0 2px #000; }
.fw-hinweis { font-size: 12px; opacity: .75; min-height: 14px; }
.fw-hinweis:empty { display: none; }
.card .sub .paar b { white-space: nowrap; }
/* Startbild quer am Handy: Farbwahl rechts neben Titel und Knöpfen (passt ohne Rollen in 390 px Höhe) */
@media (orientation: landscape) and (max-height: 540px) {
  .card.start-simpel.mitfarben { width: min(680px, 100%); display: grid; grid-template-columns: minmax(240px, 1fr) auto; column-gap: 22px; align-items: center; }
  .card.start-simpel.mitfarben > * { grid-column: 1; }
  .card.start-simpel.mitfarben > .fw { grid-column: 2; grid-row: 1 / span 6; max-width: 282px; margin: 0; }
  .card.start-simpel.mitfarben .sub { margin-bottom: 10px; }
}
`;

const titel = { mein: 'Meine Farbe', gegner: 'Gegner' };
// karten = [Element, …] (Startbild- und Pause-Karte), cb = {wahl() → {mein, gegner}, setze(wahl)}; vor = Kind, vor dem die Wahl steht
export function buildFarbwahl(ziele, cb) {
  if (!document.getElementById('farbwahl-stil')) { const st = document.createElement('style'); st.id = 'farbwahl-stil'; st.textContent = STIL; document.head.append(st); }
  const boxen = [];
  for (const { karte, vor, pause } of ziele) {
    if (!karte) continue;
    const box = document.createElement('div'); box.className = 'fw';
    box.innerHTML = ['mein', 'gegner'].map((s) => `<div class="fw-reihe" data-seite="${s}"><span class="fw-lbl">${titel[s]}</span><div class="fw-punkte">` +
      FARBEN.map((f) => `<button type="button" class="fw-p" data-fw="${s}" data-id="${f.id}" aria-label="${titel[s]}: ${f.name}" title="${f.name}" style="--c:${hex(f.leib)};--auf:${f.auf}"></button>`).join('') +
      `<button type="button" class="fw-p fw-z" data-fw="${s}" data-id="${ZUFALL}" aria-label="${titel[s]}: Zufall" title="Zufall"><span>🎲</span></button></div></div>`).join('') +
      (pause ? '<div class="fw-hinweis"></div>' : '');
    karte.insertBefore(box, vor && vor.parentNode === karte ? vor : null);
    if (!pause) karte.classList.add('mitfarben');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.fw-p');
      if (!b || b.disabled) return;
      const w = { ...cb.wahl() }, id = b.dataset.id;
      if (b.dataset.fw === 'mein') {
        w.mein = id;
        if (id !== ZUFALL && w.gegner !== ZUFALL && !paarOk(id, w.gegner)) w.gegner = passenderGegner(id); // Gegner passt nicht mehr
      } else w.gegner = id;
      cb.setze(w);
    });
    boxen.push({ box, karte, pause, hinweis: box.querySelector('.fw-hinweis') });
  }
  const api = {
    // Punkte markieren, unzulässige Gegner ausgrauen; Startbild: „Orange gegen Blau“ der Wahl; Pause: Hinweis, wenn erst das nächste
    // Spiel die Wahl zeigt (laeuft = ein Spiel läuft mit der Paarung AKTIV)
    zeige(w, laeuft = false) {
      for (const { box, karte, pause, hinweis } of boxen) {
        for (const b of box.querySelectorAll('.fw-p')) {
          const s = b.dataset.fw, id = b.dataset.id, an = w[s] === id;
          b.classList.toggle('an', an); b.setAttribute('aria-pressed', an ? 'true' : 'false');
          b.disabled = s === 'gegner' && id !== ZUFALL && w.mein !== ZUFALL && !paarOk(w.mein, id);
        }
        if (!pause) {
          const paar = karte.querySelector('.sub .paar');
          const nm = (id) => { const f = farbe(id); return f ? `<b style="color:${f.fahne};text-shadow:${f.kontur || 'none'}">${f.name}</b>` : '<b>🎲 Zufall</b>'; };
          if (paar) paar.innerHTML = `${nm(w.mein)} gegen ${nm(w.gegner)}`;
        }
        if (hinweis) hinweis.textContent = laeuft && (w.mein !== AKTIV[0] || w.gegner !== AKTIV[1]) ? 'Neue Farben ab dem nächsten Spiel' : '';
      }
    },
    // Tests: Zustand der Punkte je Karte
    zustand() {
      return boxen.map(({ box, pause, hinweis }) => ({ pause, an: [...box.querySelectorAll('.fw-p.an')].map((b) => `${b.dataset.fw}:${b.dataset.id}`),
        aus: [...box.querySelectorAll('.fw-p:disabled')].map((b) => b.dataset.id), punkte: box.querySelectorAll('.fw-p').length,
        groesse: Math.min(...[...box.querySelectorAll('.fw-p')].map((b) => Math.min(b.offsetWidth, b.offsetHeight))), hinweis: hinweis ? hinweis.textContent : '' }));
    },
  };
  return api;
}
