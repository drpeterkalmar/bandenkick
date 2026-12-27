// Karriere-Bildschirme (Peter 26.12.2026: „managermodus mit ligasystem und champions league … mach es richtig cute“).
// Rechnet nichts selbst, alles kommt aus src/karriere/karriere.js. Knöpfe tragen data-act="kar" und data-k="…".
import * as K from '../karriere/karriere.js';
import { LIGEN, CL, ICH, WAPPEN, vereinVon } from '../karriere/vereine.js';
import { STILE, STUFEN } from '../sim/taktik.js';
import { STADIEN, stadionVon } from '../stadien.js';
import { kachelName } from '../spielwahl.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Kurzer Name für die Spielstandsanzeige: Wappen und längstes Wort
export const kurz = (icon, name) => `${icon} ${name.split(/[\s-]+/).reduce((a, b) => (b.length > a.length ? b : a), '').slice(0, 11)}`;
const REITER = [['tabelle', '📋', 'Tabelle'], ['training', '💪', 'Training'], ['taktik', '🧠', 'Taktik'], ['album', '📖', 'Album']];
const TITEL = { liga0: ['🌼', 'Meister der Wiesenliga'], liga1: ['🌲', 'Meister der Waldliga'], liga2: ['⭐', 'Meister der Sternenliga'], cl: ['🏆', 'Champions-League-Sieger'] };

export class KarriereUi {
  // el = Overlay, speicher = localStorage, starten(plan) startet ein Spiel, zeigen() öffnet den Karriere-Bildschirm
  constructor(el, { speicher, starten, zeigen }) {
    Object.assign(this, { el, speicher, starten, zeigen });
    this.k = K.laden(speicher); this.reiter = 'tabelle'; this.sicht = 'heim'; this.wahl = WAPPEN[0]; this.letztes = null; this.saison = null; this.weg = false;
    el.innerHTML = '<div class="card wide kar"></div>'; this.box = el.firstChild;
  }

  oeffnen() { this.weg = false; if (this.sicht !== 'ergebnis' && this.sicht !== 'saison') this.sicht = 'heim'; this.male(); this.zeigen(); }
  sichern() { K.speichern(this.speicher, this.k); }

  klick(d) {
    const k = this.k;
    if (d.k !== 'weg') this.weg = false;
    if (d.k === 'wappen') { const n = this.box.querySelector('input'); this.name = n ? n.value : ''; this.wahl = d.id; }
    else if (d.k === 'gruenden') { this.k = K.neueKarriere({ name: this.box.querySelector('input').value, wappen: this.wahl }); this.sicht = 'heim'; this.reiter = 'tabelle'; this.sichern(); }
    else if (d.k === 'reiter') this.reiter = d.id;
    else if (d.k === 'anpfiff') { this.anpfiff(); return; }
    else if (d.k === 'auslassen') { K.auslassen(k); this.sichern(); this.pruefeSaison(); }
    else if (d.k === 'training') { if (K.trainieren(k, d.id)) this.sichern(); }
    else if (d.k === 'stil') { k.stil = d.id; this.sichern(); }
    else if (d.k === 'stadion') { k.stadion = d.id; this.sichern(); }
    else if (d.k === 'weiter') { this.sicht = 'heim'; this.letztes = null; this.pruefeSaison(); }
    else if (d.k === 'neuesaison') { this.sicht = 'heim'; this.saison = null; this.reiter = 'tabelle'; }
    else if (d.k === 'weg') { if (this.weg) { this.k = null; this.weg = false; try { this.speicher.removeItem(K.KARRIERE_KEY); } catch (_) { /* privater Modus */ } } else this.weg = true; }
    this.male();
  }

  anpfiff() {
    const k = this.k, s = K.naechstes(k); if (!s) return;
    const g = vereinVon(s.gegner);
    this.starten({ stufe: s.stufe, stil: s.stil, stadion: s.stadion, zerst: s.zerst, penalty: s.penalty, titel: s.titel,
      eigenerStil: k.stil, eigene: { feld: k.feld, tor: k.tor }, namen: [kurz(k.verein.wappen, k.verein.name), kurz(g.icon, g.name)],
      onEnde: (r) => {
        if (this.k !== k) return; // Karriere inzwischen neu begonnen
        const e = K.eintragen(k, r); if (!e) return;
        this.letztes = { ...e, r }; this.sicht = 'ergebnis'; this.sichern();
      } });
  }

  pruefeSaison() { if (!K.naechstes(this.k)) { this.saison = K.saisonAbschluss(this.k); this.sicht = 'saison'; this.sichern(); } }

  male() {
    const sel = ['.karroll', '.karrechts'], y = sel.map((q) => { const e = this.box.querySelector(q); return e ? e.scrollTop : 0; });
    this.box.innerHTML = !this.k ? this.gruendung() : this.sicht === 'ergebnis' && this.letztes ? this.ergebnis() : this.sicht === 'saison' && this.saison ? this.saisonende() : this.heim();
    sel.forEach((q, i) => { const e = this.box.querySelector(q); if (e) e.scrollTop = y[i]; });
  }

  gruendung() {
    return `<h2>Gründe deinen Verein</h2><div class="karroll"><p>Aus der Wiesenliga bis zum Champions-League-Titel: Jedes Spiel spielst du selbst.</p>
      <h3>Wie heißt ihr?</h3><input class="karname" maxlength="22" placeholder="FC Kuschelbär" value="${esc(this.name || '')}" aria-label="Vereinsname">
      <h3>Euer Wappen</h3><div class="fchips stufen acht">${WAPPEN.map((w) => `<button class="fchip${w === this.wahl ? ' an' : ''}" data-act="kar" data-k="wappen" data-id="${w}" aria-pressed="${w === this.wahl}"><span class="fi">${w}</span></button>`).join('')}</div></div>
      <div class="row stick"><button class="btn" data-act="kar" data-k="gruenden">Los geht's</button><button class="btn sec" data-act="title">Zurück</button></div>`;
  }

  heim() {
    const k = this.k, s = K.naechstes(k), g = s && vereinVon(s.gegner), st = s && STUFEN[s.stufe];
    const spiel = s ? `<div class="karspiel${s.zerst ? ' krawall' : ''}"><small>${esc(s.titel)}</small>
        <div class="karduell"><div><span class="wap">${k.verein.wappen}</span><b>${esc(k.verein.name)}</b></div><i>${s.zerst ? '💥' : 'gegen'}</i><div><span class="wap">${g.icon}</span><b>${esc(g.name)}</b></div></div>
        <div class="karinfo"><span>${st.icon} ${st.name}</span><span>${STILE[s.stil].icon} ${STILE[s.stil].name}</span><span>${stadionVon(s.stadion).icon} ${stadionVon(s.stadion).name}</span></div>
        ${s.zerst ? '<p>Freiwilliges Sonderspiel mit Riesenexplosionen, Kratern und brennendem Feld. Ein Sieg bringt 5 Sterne.</p>' : ''}</div>` : '';
    return `<div class="karkopf"><span class="wap">${k.verein.wappen}</span><div><b>${esc(k.verein.name)}</b><small>${LIGEN[k.liga].icon} ${LIGEN[k.liga].name} · Saison ${k.saison}</small></div><span class="sterne">⭐ ${k.sterne}</span></div>
      <div class="karroll zwei"><div class="karlinks">${spiel}</div><div class="karrechts"><div class="karreiter">${REITER.map(([id, i, n]) => `<button class="${id === this.reiter ? 'an' : ''}" data-act="kar" data-k="reiter" data-id="${id}" aria-pressed="${id === this.reiter}"><span>${i}</span>${n}</button>`).join('')}</div>${this[this.reiter]()}</div></div>
      <div class="row stick"><button class="btn" data-act="kar" data-k="anpfiff">Anpfiff</button>${s && s.art === 'K' ? '<button class="btn sec" data-act="kar" data-k="auslassen">Auslassen</button>' : ''}<button class="btn sec" data-act="title">Zurück</button></div>`;
  }

  tafel(zeilen, auf, ab) {
    const k = this.k;
    return `<ol class="kartab"><li class="kopf"><span>Verein</span><small>Tore</small><b>Pkt</b></li>${zeilen.map((z, i) => `<li class="${z.id === ICH ? 'ich ' : ''}${i < auf ? 'auf' : i >= zeilen.length - ab ? 'ab' : ''}"><i>${i + 1}</i><span>${K.wappen(k, z.id)} ${esc(K.name(k, z.id))}</span><small>${z.tore}:${z.gegen}</small><b>${z.pkt}</b></li>`).join('')}</ol>`;
  }

  tabelle() {
    const k = this.k, l = k.liga;
    const cl = k.cl ? `<h3>${CL.icon} ${CL.name}</h3>${k.cl.stand === 'gruppe' || k.cl.tag < 3 ? this.tafel(K.clTabelle(k), 2, 0) : `<p>${this.clStand()}</p>`}` : '';
    return `${cl}<h3>${LIGEN[l].icon} ${LIGEN[l].name}</h3>${this.tafel(K.ligaTabelle(k), l < 2 ? K.AUF : K.CL_PLAETZE, l > 0 ? K.AB : 0)}
      <p class="small">${l < 2 ? `Die ersten ${K.AUF} steigen auf.` : `Die ersten ${K.CL_PLAETZE} spielen nächste Saison Champions League.`}${l > 0 ? ` Die letzten ${K.AB} steigen ab.` : ''}</p>`;
  }

  clStand() {
    const c = this.k.cl, n = (id) => `${K.wappen(this.k, id)} ${esc(K.name(this.k, id))}`;
    return c.stand === 'halb' ? `Halbfinale gegen ${n(c.halb)}` : c.stand === 'finale' ? `Finale gegen ${n(c.finale)}` : c.stand === 'sieg' ? 'Ihr habt den Pokal!' : `Ausgeschieden. Den Pokal holt ${n(c.sieger)}.`;
  }

  training() {
    const k = this.k;
    return `<p class="small">Sterne gibt es für jedes Spiel: 3 für den Sieg, 2 fürs Unentschieden, 1 für die Niederlage.</p>${Object.entries(K.TRAINING).map(([id, t]) => {
      const p = K.trainingKosten(k, id), voll = (k[id] - K.T_MIN) / (K.T_MAX - K.T_MIN);
      return `<div class="kartrain"><span class="fi">${t.icon}</span><div><b>${t.name}</b><small>${t.satz}</small><div class="balken"><i style="width:${Math.round(6 + 94 * voll)}%"></i></div></div>
        <button class="btn${p == null || k.sterne < p ? ' sec' : ''}" data-act="kar" data-k="training" data-id="${id}"${p == null || k.sterne < p ? ' disabled' : ''}>${p == null ? 'Top!' : `${k.sterne < p ? 'Ab' : 'Verbessern'} ⭐ ${p}`}</button></div>`;
    }).join('')}`;
  }

  taktik() {
    const k = this.k;
    return `<p class="small">So spielen deine Mitspieler: ${esc(STILE[k.stil].satz)}.</p><div class="fchips stile sechs">${Object.entries(STILE).map(([id, s]) => `<button class="fchip${id === k.stil ? ' an' : ''}" data-act="kar" data-k="stil" data-id="${id}" aria-pressed="${id === k.stil}"><span class="fi">${s.icon}</span><b>${kachelName(s.name)}</b></button>`).join('')}</div>`;
  }

  album() {
    const k = this.k, da = STADIEN.filter((s) => s.fertig);
    return `<h3>Titel</h3>${k.titel.length ? `<ul class="kartitel">${k.titel.map((t) => `<li>${TITEL[t.was][0]} ${TITEL[t.was][1]} <small>Saison ${t.saison}</small></li>`).join('')}</ul>` : '<p>Noch keiner. Das ändert sich!</p>'}
      <h3>Euer Heimstadion</h3><div class="fchips stile">${da.map((s) => { const frei = k.album.includes(s.id); return `<button class="fchip${s.id === k.stadion ? ' an' : ''}" data-act="kar" data-k="stadion" data-id="${s.id}"${frei ? '' : ' disabled'}><span class="fi">${frei ? s.icon : '🔒'}</span><b>${kachelName(s.name)}</b></button>`; }).join('')}</div>
      <p class="small">Ein Stadion wird frei, sobald ihr dort gespielt habt. Bilanz: ${k.bilanz[0]} Siege, ${k.bilanz[1]} Unentschieden, ${k.bilanz[2]} Niederlagen.</p>
      <button class="btn sec" data-act="kar" data-k="weg">${this.weg ? 'Wirklich alles löschen?' : 'Karriere neu beginnen'}</button>`;
  }

  ergebnis() {
    const k = this.k, e = this.letztes, g = vereinVon(e.spiel.gegner), s = e.r.sieger;
    return `<h2>${s === 0 ? 'Gewonnen! 🎉' : s === 1 ? 'Verloren' : 'Unentschieden'}</h2><div class="karroll"><div class="karspiel"><small>${esc(e.spiel.titel)}</small>
      <div class="karduell"><div><span class="wap${s === 0 ? ' hupf' : ''}">${k.verein.wappen}</span><b>${esc(k.verein.name)}</b></div><i class="stand">${e.r.tore[0]} : ${e.r.tore[1]}${e.r.pen ? '<small>nach Penaltys</small>' : ''}</i><div><span class="wap${s === 1 ? ' hupf' : ''}">${g.icon}</span><b>${esc(g.name)}</b></div></div>
      <div class="karinfo"><span>⭐ +${e.sterne}</span></div></div>${e.spiel.art === 'K' ? '' : this.tabelle()}</div>
      <div class="row stick"><button class="btn" data-act="kar" data-k="weiter">Weiter</button></div>`;
  }

  saisonende() {
    const k = this.k, a = this.saison, n = (id) => `${K.wappen(k, id)} ${esc(K.name(k, id))}`;
    const kopf = a.cl && a.cl.stand === 'sieg' ? ['🏆', 'Champions-League-Sieger!'] : a.platz === 1 ? [LIGEN[a.liga].icon, 'Meister!'] : a.neu === 'auf' ? ['🎈', 'Aufstieg!'] : a.neu === 'ab' ? ['🌧️', 'Abstieg'] : ['🧸', `Platz ${a.platz}`];
    return `<h2>Saison ${a.saison} ist vorbei</h2><div class="karroll"><div class="karspiel"><span class="wap gross hupf">${kopf[0]}</span><b class="karkrone">${kopf[1]}</b>
      <p>${esc(k.verein.name)} wird ${a.platz}. in der ${LIGEN[a.liga].name}${a.neu === 'auf' ? ` und steigt in die ${LIGEN[k.liga].name} auf` : a.neu === 'ab' ? ` und muss in die ${LIGEN[k.liga].name}` : ''}.${a.clQuali ? ' Nächste Saison wartet die Champions League!' : ''}</p></div>
      <h3>Die Meister</h3><ul class="kartitel">${a.meister.map((id, l) => `<li>${LIGEN[l].icon} ${LIGEN[l].name}: ${n(id)}</li>`).join('')}${a.cl ? `<li>${CL.icon} ${CL.name}: ${n(a.cl.sieger)}</li>` : ''}</ul></div>
      <div class="row stick"><button class="btn" data-act="kar" data-k="neuesaison">Saison ${k.saison} beginnen</button></div>`;
  }
}
