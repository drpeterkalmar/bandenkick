// Tor-Liste und „Überspringen“ der Highlight-Folge (Wunsch 09.12.2026, Peter: „Und mehr Highlights. Und jedes Tor als replay
// verfügbar machen“). Eigene Elemente unter dem HUD (hud.js bleibt unverändert):
//  - Knopf „⚽ Tore“ (Halbzeitpause, nach dem Abpfiff unter „↻ Neues Spiel“) und derselbe Eintrag im Pause-Menü (☰)
//  - Liste: je Tor eine Zeile (Spielzeit m:ss, Stand nach dem Tor, Schütze als Tier-Bild + Name in Mannschaftsfarbe, Technik, km/h, ▶),
//    Knöpfe ≥ 48 px; quer am Handy (≤ 540 px hoch) rollt nur die Liste, Kopf mit Schließen-Knopf bleibt stehen. Ohne Tor: „Noch kein Tor“.
//  - Knopf „Überspringen“ während der Highlight-Folge (beendet die ganze Folge; Tippen sonst = nächster Clip)
// Der Stil steht hier (wird beim Laden als <style> eingesetzt): so lädt ihn der Service-Worker mit src/ (tools/update_sw.py nimmt aus
// css/ nur style.css). Logik und Zustand: src/main.js (Abschnitt „Tor-Liste“), Einträge: src/sim/highlights.js torListe.
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
// Tier-Bild je Kuscheltier (Dateiname wie in der Besetzung, auch der Anzeigename)
export const TIER_BILD = { Teddy: '🧸', Fuchs: '🦊', Katze: '🐱', Loewe: '🦁', 'Löwe': '🦁', Hase: '🐰', Panda: '🐼', Elefant: '🐘', Pinguin: '🐧' };
// Spielzeit des Tors als m:ss (gespielte Zeit seit dem Anstoß, wie rules.clock). Entscheidung des Auftraggebers zum Wunsch 09.12.: statt
// der Spielminute – bei 1 min je Halbzeit fallen sonst mehrere Tore in dieselbe Minute.
export const spielzeit = (t) => { const s = Math.max(0, Math.floor(Number(t) || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const STIL = `
.tl-knopf { display: none; position: absolute; left: 50%; top: 180px; translate: -50% 0; z-index: 5; pointer-events: auto; border: 0; border-radius: 999px;
  min-height: 52px; background: #fff; color: #111; font: 900 18px/1 system-ui, "Segoe UI", sans-serif; padding: 16px 24px; box-shadow: 0 4px 16px rgba(0,0,0,.45); cursor: pointer; }
body.tlhalb .tl-knopf { top: 64px; }
body.tlknopf[data-mode="play"]:not(.replaying):not(.banneran):not(.tloffen) .tl-knopf { display: block; }
.hl-skip { display: none; position: absolute; right: calc(env(safe-area-inset-right, 0px) + 12px); bottom: calc(9% + 10px); z-index: 6; pointer-events: auto;
  min-height: 48px; min-width: 48px; padding: 0 18px; border: 0; border-radius: 999px; background: rgba(0,0,0,.6); color: #fff; font: 800 15px/1 system-ui, "Segoe UI", sans-serif;
  box-shadow: 0 2px 10px rgba(0,0,0,.45), inset 0 0 0 2px rgba(255,255,255,.5); cursor: pointer; }
body.hoch .hl-skip { bottom: calc(7% + 10px); }
body.hoch.hlfolge.replaying .rp-skip { left: calc(env(safe-area-inset-left, 0px) + 14px); right: auto; transform: none; text-align: left; } /* hochkant lag der Hinweis unter dem Knopf */
body.hlfolge.replaying[data-mode="play"] .hl-skip { display: block; }
.tl { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; padding: 12px; z-index: 20; pointer-events: auto;
  background: linear-gradient(180deg, rgba(6,16,11,.45), rgba(6,16,11,.8)); }
body.tloffen[data-mode="play"]:not(.replaying) .tl { display: flex; }
body.tloffen #touch, body.tloffen .hud-top, body.tloffen .tds, body.tloffen .endbtn, body.tloffen .clipagain { visibility: hidden; }
.tl-karte { display: flex; flex-direction: column; width: min(560px, 100%); max-height: 100%; background: rgba(12,30,21,.95); border: 1px solid rgba(255,255,255,.12);
  border-radius: 18px; box-shadow: 0 10px 40px rgba(0,0,0,.45); overflow: hidden; color: #fff; }
.tl-kopf { flex: none; display: flex; align-items: center; gap: 10px; padding: 10px 10px 8px 18px; border-bottom: 1px solid rgba(255,255,255,.12); }
.tl-kopf h2 { margin: 0; font-size: 20px; flex: 1; }
.tl-kopf .tl-zahl { font-size: 14px; font-weight: 700; opacity: .75; }
.tl-zu { flex: none; width: 48px; height: 48px; border: 0; border-radius: 14px; background: rgba(255,255,255,.16); color: #fff; font: 800 22px/1 system-ui, sans-serif; cursor: pointer; }
.tl-rollen { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; padding: 8px 10px 10px; }
.tl-liste { display: flex; flex-direction: column; gap: 6px; }
.tl-z { display: grid; grid-template-columns: 3.1em 4.2em minmax(0, 1fr) 48px; grid-template-areas: "min stand wer play" "min stand tech play"; align-items: center;
  column-gap: 8px; row-gap: 1px; width: 100%; min-height: 58px; padding: 4px 6px 4px 10px; border: 0; border-radius: 14px; background: rgba(255,255,255,.09); color: #fff;
  text-align: left; font: inherit; cursor: pointer; touch-action: pan-y; } /* (button sonst touch-action: none – die Liste muss sich mit dem Finger rollen lassen) */
.tl-z:active { background: rgba(255,255,255,.18); }
.tl-z:disabled { opacity: .55; cursor: default; }
.tl-min { grid-area: min; font-weight: 800; font-size: 16px; opacity: .85; }
.tl-stand { grid-area: stand; font-weight: 900; font-size: 19px; white-space: nowrap; }
/* Mannschaftsfarben: CSS-Variablen am <html> aus src/render/teamfarben.js (Wunsch 09.12. Teamfarben; Standard Orange/Blau wie bisher) */
.tl-stand .t0 { color: var(--t0-text); text-shadow: var(--t0-kontur); background: var(--t0-schild); box-shadow: 0 0 0 3px var(--t0-schild); border-radius: 4px; } .tl-stand .t1 { color: var(--t1-text); text-shadow: var(--t1-kontur); background: var(--t1-schild); box-shadow: 0 0 0 3px var(--t1-schild); border-radius: 4px; }
.tl-stand .neu { text-decoration: underline 3px; text-underline-offset: 4px; }
.tl-wer { grid-area: wer; display: flex; align-items: center; gap: 7px; min-width: 0; font-weight: 800; font-size: 16px; white-space: nowrap; }
.tl-wer b { overflow: hidden; text-overflow: ellipsis; }
.tl-wer i { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 18px;
  background: var(--t0-bg); box-shadow: inset 0 0 0 2px var(--t0-text), 0 0 0 1.5px var(--t0-rand); }
.tl-wer.t1 i { background: var(--t1-bg); box-shadow: inset 0 0 0 2px var(--t1-text), 0 0 0 1.5px var(--t1-rand); }
.tl-wer.t0 b { color: var(--t0-name); text-shadow: var(--t0-kontur); } .tl-wer.t1 b { color: var(--t1-name); text-shadow: var(--t1-kontur); }
.tl-wer small { flex: none; font-size: 11.5px; font-weight: 800; background: #e8484a; color: #fff; border-radius: 6px; padding: 2px 6px; }
.tl-tech { grid-area: tech; font-size: 12.5px; font-weight: 600; opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tl-play { grid-area: play; justify-self: end; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: #ffd84a; color: #1a1a1a; font-size: 18px; }
.tl-z:disabled .tl-play { background: rgba(255,255,255,.2); color: #fff; }
.tl-leer { margin: 0; padding: 26px 8px; text-align: center; font-size: 19px; font-weight: 800; opacity: .85; }
@media (orientation: landscape) and (max-height: 540px) {
  .tl { padding: 8px 12px; }
  .tl-karte { width: min(620px, 100%); }
  .tl-kopf { padding: 4px 6px 4px 16px; }
  .tl-rollen { padding: 6px 8px 8px; }
  .tl-z { min-height: 52px; }
}
`;

// root = HUD-Wurzel, menuKarte = Pause-Menü (hud.menu), cb = {auf, aufMenu, zu, spiele(nr), ueberspringen}
export function buildTorListe(root, menuKarte, cb) {
  if (!document.getElementById('torliste-stil')) { const st = h('style'); st.id = 'torliste-stil'; st.textContent = STIL; document.head.append(st); }
  const knopf = h('button', 'tl-knopf', '⚽ Tore'); knopf.type = 'button';
  const skip = h('button', 'hl-skip', 'Überspringen ⏭'); skip.type = 'button'; skip.dataset.act = 'hlskip'; // (main.js: kein „nächster Clip“ beim Druck darauf)
  const ov = h('div', 'tl', '<div class="tl-karte" role="dialog" aria-modal="true" aria-label="Tore des Spiels"><div class="tl-kopf"><h2>⚽ Tore</h2><span class="tl-zahl"></span>' +
    '<button class="tl-zu" type="button" aria-label="Schließen">✕</button></div><div class="tl-rollen"><div class="tl-liste"></div></div></div>');
  const liste = ov.querySelector('.tl-liste'), zahl = ov.querySelector('.tl-zahl'), rollen = ov.querySelector('.tl-rollen');
  root.append(knopf, skip, ov);
  // Pause-Menü: in die erste Zeile (Weiter, Neu starten, Steuerung)
  const menuKnopf = h('button', 'btn sec tl-menu', '⚽ Tore'); menuKnopf.type = 'button'; menuKnopf.hidden = true;
  const zeile = menuKarte && menuKarte.querySelector('.row');
  if (zeile) zeile.append(menuKnopf);
  knopf.addEventListener('click', () => cb.auf());
  menuKnopf.addEventListener('click', () => cb.aufMenu());
  skip.addEventListener('click', () => cb.ueberspringen());
  ov.querySelector('.tl-zu').addEventListener('click', () => cb.zu());
  liste.addEventListener('click', (e) => { const z = e.target.closest('.tl-z'); if (z && !z.disabled) cb.spiele(+z.dataset.nr); });
  const titelEl = root.querySelector('#replay .rp-label b');
  const B = document.body;
  let kn = null, mn = null, ha = null;
  return {
    // eintraege: [{nr, n, t (Spielzeit s), minute, stand, team, own, name, tier, wteam, techName, kmh, clip}] (main.js tlEintraege)
    zeige(eintraege) {
      zahl.textContent = eintraege.length ? `${eintraege.length} ${eintraege.length === 1 ? 'Tor' : 'Tore'}` : '';
      liste.innerHTML = eintraege.length ? eintraege.map((e) => {
        const bild = TIER_BILD[e.tier] || '⚽', wt = e.wteam ?? e.team, tech = [e.techName, e.kmh ? `${e.kmh} km/h` : ''].filter(Boolean).join(' · ');
        const st = `<b class="t0${e.team === 0 ? ' neu' : ''}">${e.stand[0]}</b> : <b class="t1${e.team === 1 ? ' neu' : ''}">${e.stand[1]}</b>`;
        const uhr = e.t != null ? spielzeit(e.t) : `${e.minute}'`;
        const titel = `Tor ${e.n} (${uhr}): ${e.own ? 'Eigentor ' : ''}${e.name}, ${e.stand[0]} zu ${e.stand[1]}${e.clip ? ', Wiederholung ansehen' : ' (Wiederholung nicht gespeichert)'}`;
        return `<button class="tl-z" type="button" data-nr="${e.nr}"${e.clip ? '' : ' disabled'} aria-label="${esc(titel)}"><span class="tl-min">${uhr}</span>` +
          `<span class="tl-stand">${st}</span><span class="tl-wer t${wt}"><i>${bild}</i><b>${esc(e.name)}</b>${e.own ? '<small>Eigentor</small>' : ''}${e.pts > 1 ? '<small style="background:#c99a00">×2</small>' : ''}</span>` +
          `<span class="tl-tech">${esc(tech || (e.own ? 'Eigentor' : ''))}</span><span class="tl-play">${e.clip ? '▶' : '–'}</span></button>`;
      }).join('') : '<p class="tl-leer">Noch kein Tor</p>';
      if (!B.classList.contains('tloffen')) { B.classList.add('tloffen'); rollen.scrollTop = 0; }
    },
    verberge() { B.classList.remove('tloffen'); },
    // Highlight-Folge läuft (Knopf „Überspringen“)
    folge(on) { B.classList.toggle('hlfolge', !!on); },
    // Knopf „⚽ Tore“ zeigen (on), Eintrag im Pause-Menü (menu), Halbzeitpause (halb: Knopf oben)
    knopf(on, menu, halb = false) {
      if (on !== kn) { kn = on; B.classList.toggle('tlknopf', !!on); }
      if (halb !== ha) { ha = halb; B.classList.toggle('tlhalb', !!halb); }
      if (menu !== mn) { mn = menu; menuKnopf.hidden = !menu; }
    },
    // Titel der TV-Wiederholung („WIEDERHOLUNG“, bei Highlights und aus der Liste deren Titel)
    titel(t) { if (titelEl) titelEl.textContent = t || 'WIEDERHOLUNG'; },
    // Tests: was ist zu sehen
    zustand() {
      const sicht = (el) => !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
      return { zeilen: liste.querySelectorAll('.tl-z').length, mitClip: liste.querySelectorAll('.tl-z:not(:disabled)').length, leer: !!liste.querySelector('.tl-leer'),
        listeSichtbar: sicht(ov), knopfSichtbar: sicht(knopf), skipSichtbar: sicht(skip), menuKnopf: !menuKnopf.hidden };
    },
  };
}
