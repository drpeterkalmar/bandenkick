// Mannschaftsvorstellung vor dem Anpfiff (Peter 31.12.2026): beide Teams mit Wappen, Stärke, Aufstellung und Starspieler. Läuft über dem
// Kameraflug, das Spiel steht so lange; Tippen überspringt (main.js vorT). Daten: src/karriere/vorstellung.js
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// teams = [ich, gegner] aus vorstellung(), icons = Tierbilder je Platz [[…], […]], stil = Text zum Spielstil je Mannschaft
export function buildVorstellung(root) {
  const el = document.createElement('div'); el.className = 'vorst'; el.hidden = true; root.appendChild(el);
  const team = (m, t, icons, stil) => `<section class="vteam v${t}"><header><span class="wap">${m.wappen}</span><b>${esc(m.name)}</b></header>
    <p class="vzahl"><strong>${m.staerke}</strong> Stärke${m.platz ? ` · ${m.platz}. Platz` : ''}</p>
    <ul>${m.spieler.map((x, i) => `<li${x.star ? ' class="star"' : ''}><i>${icons[i] || ''}</i>${esc(x.name)}${i ? '' : ' <small>Tor</small>'}</li>`).join('')}</ul>
    ${m.star ? `<div class="vstar"><h4>⭐ ${esc(m.star.name)}</h4><p class="vwerte">${m.star.werte.map((w) => `<span title="${w.name}" aria-label="${w.name} ${w.wert}">${w.icon} <b>${w.wert}</b></span>`).join('')}</p>
      <p class="vsaison">${m.star.zahlen.length ? m.star.zahlen.map(([n, x]) => `<span>${n} ${x}</span>`).join('') : '<span>Noch keine Zahlen</span>'}</p></div>` : ''}
    ${stil ? `<p class="vstil">${stil}</p>` : ''}</section>`;
  return {
    el,
    auf({ teams, icons, titel, stil }) { el.innerHTML = `<h3>${esc(titel || '')}</h3><div class="vpaar">${team(teams[0], 0, icons[0], stil[0])}${team(teams[1], 1, icons[1], stil[1])}</div><p class="vtipp">Tippen zum Überspringen</p>`; el.hidden = false; },
    zu() { el.hidden = true; el.innerHTML = ''; },
  };
}
