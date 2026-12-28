// Leiste beim Zuschauen in der Karriere (Peter 28.12.2026: „langsamere sim mit Möglichkeit ins spiel ein und auszusteigen“): oben die Siegchance,
// unten Tempo, Übernehmen und Rest simulieren; beim Selbstspielen nur der Knopf „Abgeben“ neben dem Menü. Entscheidet nichts selbst.
import { chanceBalken } from './karriere_ui.js';

export const TEMPI = [1, 2, 4];

export class ZuschauLeiste {
  constructor(hud) {
    const neu = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
    this.oben = neu('zchance', '');
    this.unten = neu('zleiste', `<div class="ztempo" role="group" aria-label="Tempo">${TEMPI.map((t) => `<button data-act="ztempo" data-id="${t}">${t}×</button>`).join('')}</div>
      <button class="zknopf haupt" data-act="zrein">🎮 Übernehmen</button><button class="zknopf" data-act="zrest">⏩ Rest simulieren</button>`);
    const ab = document.createElement('button'); ab.className = 'iconbtn zab'; ab.dataset.act = 'zraus'; ab.textContent = '👀 Abgeben';
    hud.menuBtn.after(ab); hud.root.append(this.oben, this.unten);
    this.alt = ''; this.text = '';
  }
  // art: '' = aus, 'zu' = zuschauen, 'selbst' = selbst spielen; fest = kein Wechsel möglich (Penalty-Schießen, Abpfiff)
  zeige(art, tempo, chance, fest) {
    const neu = `${art}|${tempo}|${fest}`;
    if (neu !== this.alt) {
      this.alt = neu; const c = document.body.classList;
      c.toggle('zuschau', art === 'zu'); c.toggle('zselbst', art === 'selbst' && !fest); c.toggle('zfest', !!fest);
      for (const b of this.unten.querySelectorAll('[data-act="ztempo"]')) { const an = +b.dataset.id === tempo; b.classList.toggle('an', an); b.setAttribute('aria-pressed', an); }
    }
    const t = art === 'zu' && chance ? chanceBalken(chance) : '';
    if (t !== this.text) { this.text = t; this.oben.innerHTML = t; }
  }
}
