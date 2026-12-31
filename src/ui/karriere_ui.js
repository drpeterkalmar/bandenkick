// Karriere-Bildschirme (Peter 26.12.2026: „managermodus mit ligasystem und champions league … mach es richtig cute“; 27.12.2026:
// „Karriere checke ich nicht … Wo training, Management? Stadion? Sponsoren? Transfers? Usw“ → Vereinsgelände als Startbild).
// Rechnet nichts selbst, alles kommt aus src/karriere/*.js. Knöpfe tragen data-act="kar" und data-k="…".
import * as K from '../karriere/karriere.js';
import * as T from '../karriere/kader.js';
import * as V from '../karriere/verein.js';
import * as TV from '../karriere/tv.js';
import { chance, prozent, HEIM } from '../karriere/chance.js';
import { LIGEN, CL, ICH, WAPPEN, vereinVon } from '../karriere/vereine.js';
import { STILE, STUFEN } from '../sim/taktik.js';
import { STADIEN, stadionVon } from '../stadien.js';
import { kachelName } from '../spielwahl.js';
import { StatistikUi } from './statistik_ui.js';
import { gegnerElf } from '../karriere/statistik.js';
import { vorstellung } from '../karriere/vorstellung.js';
import { NAME_MAX } from '../karriere/namen.js';
import { FARBEN } from '../render/teamfarben.js';
import { STAMM, vereinsFarbe, farbeSetzen, punktFarbe } from '../karriere/vereinsfarben.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Kurzer Name für die Spielstandsanzeige: Wappen und längstes Wort
export const kurz = (icon, name) => `${icon} ${name.split(/[\s-]+/).reduce((a, b) => (b.length > a.length ? b : a), '').slice(0, 11)}`;
const TITEL = { liga0: ['🌼', 'Meister der Wiesenliga'], liga1: ['🌲', 'Meister der Waldliga'], liga2: ['⭐', 'Meister der Sternenliga'], cl: ['🏆', 'Champions-League-Sieger'] };
export const ORTE = { training: ['💪', 'Training'], kabine: ['👕', 'Kabine'], markt: ['🤝', 'Transfers'], stadion: ['🏟️', 'Stadion'], buero: ['💼', 'Büro'] };
const zahl = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '.'), taler = (x) => `🪙\u00a0${zahl(x)}`, komma = (x) => String(x).replace('.', ',');
const knopf = (k, text, { id = '', art = '', aus = false } = {}) => `<button class="btn ${art}" data-act="kar" data-k="${k}"${id !== '' ? ` data-id="${id}"` : ''}${aus ? ' disabled' : ''}>${text}</button>`;
const chip = (k, id, icon, name, an, aus = false) => `<button class="fchip${an ? ' an' : ''}" data-act="kar" data-k="${k}" data-id="${id}" aria-pressed="${an}"${aus ? ' disabled' : ''}><span class="fi">${icon}</span><b>${name}</b></button>`;

// Siegchance als dreigeteilter Balken mit Text (Spielkarte und Leiste beim Zuschauen)
export function chanceBalken(c) {
  const p = prozent(c), l = [['s', 'Sieg', p.sieg], ...(c.remis > 0 ? [['r', 'Remis', p.remis]] : []), ['n', 'Niederlage', p.nieder]];
  return `<span class="chtext">${l.map(([a, n, x]) => `<b class="${a}">${n} ${x}\u00a0%</b>`).join('')}</span><span class="chbalken">${l.map(([a, , x]) => `<i class="${a}" style="flex-grow:${x}"></i>`).join('')}</span>`;
}
const uhr = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class KarriereUi {
  // el = Overlay, speicher = localStorage, starten(plan) startet ein Spiel, zeigen() öffnet den Karriere-Bildschirm, pro() = Spieler je Mannschaft
  constructor(el, { speicher, starten, zeigen, pro = () => 3, meinFarbe = () => null, torClip = () => false, torSpielen = () => {} }) { // meinFarbe() = „Meine Farbe“ der Einstellungen, solange der Verein keine eigene hat
    Object.assign(this, { el, speicher, starten, zeigen, pro, meinFarbe, torClip, torSpielen });
    this.k = K.laden(speicher); this.sicht = 'heim'; this.ort = null; this.wahl = WAPPEN[0]; this.letztes = null; this.saison = null; this.weg = false;
    this.platz = 0; this.einheit = null; this.wer = []; this.bericht = null; this.verkauf = 0; this.stat = new StatistikUi(this);
    el.innerHTML = '<div class="card wide kar"></div>'; this.box = el.firstChild;
  }

  oeffnen() { this.weg = false; this.verkauf = 0; if (this.sicht !== 'ergebnis' && this.sicht !== 'saison') this.sicht = 'heim'; this.male(); this.zeigen(); const e = this.rollY && this.box.querySelector('.karroll'); if (e) e.scrollTop = this.rollY; this.rollY = 0; }
  sichern() { K.speichern(this.speicher, this.k); }
  gelaendeAn() { return !!this.k && this.sicht === 'heim'; } // main.js zeichnet dann das Vereinsgelände statt des Spielfelds

  klick(d) {
    const k = this.k, id = +d.id;
    if (d.k !== 'weg') this.weg = false;
    if (d.k !== 'verkaufen') this.verkauf = 0;
    const tu = (gut) => { if (gut) this.sichern(); };
    switch (d.k) {
      case 'wappen': { const n = this.box.querySelector('input'); this.name = n ? n.value : ''; this.wahl = d.id; break; }
      case 'gruenden': this.k = K.neueKarriere({ name: this.box.querySelector('input').value, wappen: this.wahl, farbe: this.gfarbe || this.meinFarbe() }); this.gfarbe = null; this.sicht = 'heim'; this.bericht = null; this.stat.neu(); this.sichern(); break;
      case 'st': { const oben = d.id === 'zurueck' ? (this.stat.zurueck(), true) : this.stat.setze(d.id); if (this.sicht !== 'ort' || this.ort !== 'tabelle') { this.sicht = 'ort'; this.ort = 'tabelle'; } this.male(oben); return; }
      case 'ort': if (d.id === 'tabelle') this.stat.neu(); this.sicht = 'ort'; this.ort = d.id; this.platz = 0; if (d.id === 'buero' && k.tv.neu) { delete k.tv.neu; this.sichern(); } if (d.id === 'training') this.vorschlag(); break;
      case 'namen': this.nvon = [this.sicht, this.ort]; this.nid = d.id; this.nfeld = null; this.nfarbe = this.nalt = vereinsFarbe(k, d.id) || this.meinFarbe(); this.nfehler = ''; this.sicht = 'namen'; break;
      case 'farbe': if (!k) { this.name = this.box.querySelector('input').value; this.gfarbe = d.id; break; } this.nfeld = this.eingaben(); this.nfarbe = d.id; break;
      case 'namenweg': [this.sicht, this.ort] = this.nvon || ['heim', null]; this.male(true); return;
      case 'namenreset': this.nfeld = Object.fromEntries(K.namenListe(k, this.nid).map((x) => [x.feld, x.original])); this.nfarbe = STAMM[this.nid]; this.nfehler = ''; break;
      case 'namenok': this.nfeld = this.eingaben(); this.nfehler = K.namenSetzen(k, this.nid, this.nfeld);
        if (!this.nfehler) { if (this.nfarbe !== this.nalt) farbeSetzen(k, this.nid, this.nfarbe); this.sichern(); [this.sicht, this.ort] = this.nvon || ['heim', null]; this.male(true); return; } break;
      case 'gelaende': this.sicht = 'heim'; if (k.umgezogen) { delete k.umgezogen; this.sichern(); } break;
      case 'anpfiff': this.anpfiff(); return;
      case 'zuschauen': this.anpfiff(true); return;
      case 'schnell': { const r = K.schnell(k, this.pro()); if (r) this.fertig(k, r); this.male(true); return; }
      case 'auslassen': K.auslassen(k); this.bericht = null; this.sichern(); this.pruefeSaison(); break;
      case 'einheit': this.einheit = d.id; break;
      case 'wer': this.wer = this.wer.includes(id) ? this.wer.filter((x) => x !== id) : [...this.wer, id].slice(-T.T_TIERE); break;
      case 'vorschlag': this.vorschlag(); break;
      case 'trainieren': { const l = K.trainieren(k, this.einheit, this.wer); if (l) { this.bericht = l; this.sichern(); } break; }
      case 'platz': this.platz = id; break;
      case 'rein': tu(T.aufstellen(k, this.platz, id)); break;
      case 'beste': T.besteElf(k); this.sichern(); break;
      case 'stil': k.stil = d.id; this.sichern(); break;
      case 'stadion': k.stadion = d.id; this.sichern(); break;
      case 'kaufen': tu(V.kaufen(k, id)); break;
      case 'verkaufen': if (this.verkauf === id) { this.verkauf = 0; tu(V.verkaufen(k, id)); } else this.verkauf = id; break;
      case 'anfrage': tu(V.anfrageAntwort(k, d.id === 'ja')); break;
      case 'bauen': { const gut = V.bauen(k, d.id); if (gut && d.id === 'kamera' && k.bau.kamera === 1) k.tv.neu = true; tu(gut); break; }
      case 'aboPreis': if (TV.PREISE[d.id]) { k.tv.preis = d.id; this.sichern(); } break;
      case 'sponsor': tu(V.sponsorWaehlen(k, d.id)); break;
      case 'torwdh': { const e = this.box.querySelector('.karroll'); this.rollY = e ? e.scrollTop : 0; if (this.letztes) this.torSpielen(this.letztes.r, id); return; } // Tor-Wiederholung, danach wieder hierher
      case 'weiter': this.sicht = 'heim'; this.letztes = null; this.pruefeSaison(); break;
      case 'neuesaison': this.sicht = 'heim'; this.saison = null; break;
      case 'weg': if (this.weg) { this.k = null; this.weg = false; this.sicht = 'heim'; try { this.speicher.removeItem(K.KARRIERE_KEY); } catch (_) { /* privater Modus */ } } else this.weg = true; break;
    }
    this.male(['ort', 'gelaende', 'weiter', 'neuesaison', 'gruenden', 'namen'].includes(d.k));
  }
  vorschlag() { const v = K.trainingVorschlag(this.k); this.einheit = v.einheit; this.wer = v.ids.slice(); }

  fertig(k, r) { // Ergebnis eintragen, egal ob gespielt, zugeschaut oder simuliert
    if (this.k !== k) return; // Karriere inzwischen neu begonnen
    const e = K.eintragen(k, r); if (!e) return;
    this.letztes = { ...e, r }; this.bericht = null; this.sicht = 'ergebnis'; this.sichern();
  }
  anpfiff(zuschauen = false) {
    const k = this.k, s = K.naechstes(k); if (!s) return;
    const g = vereinVon(s.gegner), elf = k.elf.map((id) => T.tier(k, id));
    const pro = this.pro(), rt = K.spielRaten(k, s, pro), werte = elf.map(T.imSpiel), plus = zuschauen ? (s.heim ? 20 : -20) * HEIM : 0; // Heimvorteil steckt in der Chance, also auch im Spiel ohne dich
    if (plus) for (const w of werte) for (const n of T.WERT_IDS) w[n] = Math.max(1, Math.min(99, w[n] + plus));
    this.starten({ zuschauen, chance: (ab) => chance({ raten: rt, penalty: !!s.penalty, verl: s.verl, ...ab }), rest: (ab) => K.schnell(k, pro, ab), stufe: s.stufe, stil: s.stil, stadion: s.stadion, zerst: s.zerst, penalty: s.penalty, verl: s.verl, titel: s.titel,
      eigenerStil: k.stil, eigeneStufe: K.staerke(k, ICH), werte, tiere: elf.map((x) => x.art), rufnamen: elf.map((x) => x.name), gegnerNamen: gegnerElf(k, s.gegner, pro).map((p) => p.name),
      namen: [kurz(k.verein.wappen, k.verein.name), kurz(g.icon, K.name(k, s.gegner))], aussehen: elf.map((x) => `${k.seed}|${x.id}`), gegnerKey: `${k.seed}|${s.gegner}`, farben: [vereinsFarbe(k, ICH), vereinsFarbe(k, s.gegner)],
      ausbau: s.heim ? { ...k.bau } : null, besuch: s.heim ? V.zuschauer(k, s.art) / V.PLAETZE[k.bau.tribuene] : 1, abend: s.heim && k.bau.licht > 0,
      vorstellung: vorstellung(k, s, pro), onEnde: (r) => this.fertig(k, r) });
  }

  pruefeSaison() { if (!K.naechstes(this.k)) { this.saison = K.saisonAbschluss(this.k); this.bericht = null; this.sicht = 'saison'; this.sichern(); } }

  male(oben = false) {
    const e0 = this.box.querySelector('.karroll'), y = e0 && !oben ? e0.scrollTop : 0;
    this.box.innerHTML = !this.k ? this.gruendung() : this.sicht === 'ergebnis' && this.letztes ? this.ergebnis() : this.sicht === 'saison' && this.saison ? this.saisonende() : this.sicht === 'namen' ? this.namen() : this.sicht === 'ort' ? this.ortBild() : this.heim();
    this.el.classList.toggle('gelaende', this.gelaendeAn()); this._ort = '';
    const e = this.box.querySelector('.karroll'); if (e) e.scrollTop = y;
    for (const r of this.box.querySelectorAll('.sreihe.rollt')) { const a = r.querySelector('.an'); if (a) r.scrollLeft = a.offsetLeft - r.offsetLeft - (r.clientWidth - a.offsetWidth) / 2; }
  }

  gruendung() {
    return `<h2>Gründe deinen Verein</h2><div class="karroll"><p>Du bist Trainer und Manager: Trainiere deine Tiere, hol neue, bau das Stadion aus und führe sie bis in die Champions League.</p>
      <h3>Wie heißt ihr?</h3><input class="karname" maxlength="22" placeholder="FC Kuschelbär" value="${esc(this.name || '')}" aria-label="Vereinsname">
      <h3>Eure Farbe</h3>${this.farbreihe(this.gfarbe || this.meinFarbe() || 'orange')}
      <h3>Euer Wappen</h3><div class="fchips stufen acht">${WAPPEN.map((w) => `<button class="fchip${w === this.wahl ? ' an' : ''}" data-act="kar" data-k="wappen" data-id="${w}" aria-pressed="${w === this.wahl}"><span class="fi">${w}</span></button>`).join('')}</div></div>
      <div class="row stick">${knopf('gruenden', 'Los geht\'s')}<button class="btn sec" data-act="title">Zurück</button></div>`;
  }

  // ---------- Namen ändern (Peter 31.12.2026: „alle Namen editieren … Spieler und Vereine , nicht nur eigene“) ----------
  eingaben() { return Object.fromEntries([...this.box.querySelectorAll('input[data-feld]')].map((e) => [e.dataset.feld, e.value])); }
  farbreihe(an) { return `<div class="vfarben" role="group" aria-label="Vereinsfarbe">${FARBEN.map((f) => `<button type="button" class="vfarbe${f.id === an ? ' an' : ''}" data-act="kar" data-k="farbe" data-id="${f.id}" aria-label="${f.name}" aria-pressed="${f.id === an}" style="--c:${punktFarbe(f.id)};--auf:${f.auf}"></button>`).join('')}</div>`; }
  namen() {
    const k = this.k, id = this.nid, l = K.namenListe(k, id), w = (x) => (this.nfeld && x.feld in this.nfeld ? this.nfeld[x.feld] : x.name);
    const feld = (x) => `<label class="nfeld"><small>${x.icon ? `${x.icon} ` : ''}${esc(x.info)}</small><input class="karname" data-feld="${esc(x.feld)}" maxlength="${NAME_MAX[x.feld === 'v' ? 'v' : 's']}" value="${esc(w(x))}" placeholder="${esc(x.original || x.name)}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>`;
    return `<div class="karkopf"><button class="btn sec zurueck" data-act="kar" data-k="namenweg" aria-label="Zurück ohne Speichern">‹</button><div><b>Namen &amp; Farbe</b></div><span class="wap">${K.wappen(k, id)}</span></div>
      <div class="karroll">${this.nfehler ? `<p class="nfehler" role="alert">${esc(this.nfehler)}</p>` : ''}${feld(l[0])}<h3>Vereinsfarbe</h3>${this.farbreihe(this.nfarbe)}<p class="small">${id === ICH ? 'So spielt ihr in der Karriere. Trägt ein Gegner fast dieselbe Farbe, weicht er aus, meist auf Weiß.' : 'Ist die Farbe eurer zu ähnlich, weicht der Verein gegen euch aus, meist auf Weiß.'}</p>${l.length > 1 ? `<h3>Spieler</h3><div class="nfelder">${l.slice(1).map(feld).join('')}</div>` : ''}</div>
      <div class="row stick">${knopf('namenok', 'Speichern')}${id === ICH ? '' : knopf('namenreset', 'Original', { art: 'sec' })}</div>`;
  }

  // ---------- Vereinsgelände: 3D-Bild (render/gelaende.js), darauf ein Schild je Gebäude ----------
  offen() { // wo gibt es gerade etwas zu tun?
    const k = this.k, m = K.mannschaft(k, this.pro());
    return { training: !k.trainiert, kabine: m.some(T.muede) && k.kader.some((x) => !m.includes(x) && !T.muede(x)), markt: !!k.anfrage, stadion: Object.keys(V.BAU).some((b) => { const p = V.bauKosten(k, b); return p != null && k.geld >= p && (b !== 'kamera' || TV.kameraLohnt(k)); }), buero: !k.sponsor || !!k.tv.neu };
  }
  tipp() {
    const k = this.k, o = this.offen();
    if (k.umgezogen) return ['kabine', 'Neu: Deine Mannschaft hat jetzt Namen und eigene Werte. Deine Sterne sind Taler geworden.'];
    if (!k.sponsor) return ['buero', 'Such dir im Büro einen Sponsor aus.'];
    if (k.tv.neu) return ['buero', 'Tier-TV ist auf Sendung! Im Büro bestimmst du, was ein Abo kostet.'];
    if (o.training) return ['training', 'Vor dem Spiel ist ein Training frei.'];
    if (o.kabine) return ['kabine', 'Jemand in der Mannschaft ist müde. Willst du tauschen?'];
    if (o.markt) return ['markt', `${K.name(k, k.anfrage.verein)} möchte ${T.tier(k, k.anfrage.id).name} kaufen.`];
    if (o.stadion) return ['stadion', 'Das Geld reicht für einen Ausbau im Stadion.'];
    return null;
  }
  heim() {
    const k = this.k, s = K.naechstes(k), g = vereinVon(s.gegner), st = STUFEN[s.stufe], o = this.offen(), t = this.tipp();
    return `<div class="karkopf"><span class="wap">${k.verein.wappen}</span><div><b>${esc(k.verein.name)}</b><small>${LIGEN[k.liga].icon} ${LIGEN[k.liga].name}, Saison\u00a0${k.saison}</small></div><span class="sterne">${taler(k.geld)}</span></div>
      <div class="karorte">${Object.entries(ORTE).map(([id, [i, n]]) => `<button class="ort" data-act="kar" data-k="ort" data-id="${id}"><span>${i}</span>${n}${t && t[0] === id ? '<em aria-label="hier ist jetzt etwas zu tun">!</em>' : o[id] ? '<u aria-label="hier gibt es etwas zu tun"></u>' : ''}</button>`).join('')}</div>
      <div class="karfuss">${t ? `<button class="kartipp" data-act="kar" data-k="ort" data-id="${t[0]}"><span>💡</span>${esc(t[1])}<i>›</i></button>` : ''}
        <div class="karnaechst${s.zerst ? ' krawall' : ''}"><span class="wap">${g.icon}</span><div><small>${esc(s.titel)}, ${s.zerst ? 'freiwillig' : s.heim ? 'daheim' : 'auswärts'}</small><b>${esc(K.name(k, s.gegner))}</b><small>${st.icon} ${st.name} · ${stadionVon(s.stadion).icon} ${stadionVon(s.stadion).name}</small></div><button class="btn sec tab" data-act="kar" data-k="ort" data-id="tabelle">📊<small>Statistik</small></button></div>
        <div class="staerken" aria-label="Stärke der Mannschaften">${[[k.verein.wappen, k.verein.name, K.elfStaerke(k, this.pro())], [g.icon, K.name(k, s.gegner), K.vereinsStaerke(k, s.gegner)]].map(([i, n, v]) => `<span aria-label="${esc(n)} ${v}"><i>${i}</i><b>${v}</b></span>`).join('<small>Stärke</small>')}</div>
        <div class="chance" aria-label="Chance, wenn deine Tiere allein spielen">${chanceBalken(K.spielChance(k, this.pro()))}<small>wenn deine Tiere allein spielen</small></div>
        <div class="row">${knopf('anpfiff', 'Selbst spielen')}${s.art === 'K' ? knopf('auslassen', 'Auslassen', { art: 'sec' }) : ''}<button class="btn sec" data-act="title">Menü</button></div>
        <div class="row simreihe">${knopf('zuschauen', '👀 Zuschauen', { art: 'sec' })}${knopf('schnell', '⚡ Schnell-Ergebnis', { art: 'sec' })}</div></div>`;
  }
  // Schilder an die Gebäude setzen; orte = { id: [x, y] } in Bildpunkten (render/gelaende.js)
  platziere(orte) {
    const s = JSON.stringify(orte); if (s === this._ort) return; this._ort = s;
    const feld = this.box.querySelector('.karorte'), br = feld ? feld.clientWidth : 0;
    for (const e of this.box.querySelectorAll('.karorte .ort')) { const p = orte[e.dataset.id], h = e.offsetWidth / 2; if (p) { e.style.left = Math.max(h, Math.min(br - h, p[0])) + 'px'; // auf schmalen Handys nicht über den Rand
      e.style.top = p[1] + 'px'; } }
    const r = this.box.querySelector('.karorte'); if (r) r.classList.add('fest');
  }

  ortBild() {
    const k = this.k, [i, n] = ORTE[this.ort] || ['📊', 'Statistik'], tief = this.ort === 'tabelle' && this.stat.tiefer;
    return `<div class="karkopf"><button class="btn sec zurueck" data-act="kar" ${tief ? 'data-k="st" data-id="zurueck" aria-label="Zurück zur Liste"' : 'data-k="gelaende" aria-label="Zurück zum Vereinsgelände"'}>‹</button><div><b>${i} ${n}</b></div><span class="sterne">${taler(k.geld)}</span></div><div class="karroll">${this[this.ort]()}</div>${this.ort === 'training' ? this.trainingFuss() : ''}`;
  }

  // ---------- Bausteine für ein Tier ----------
  werte(s, nur = null) { return `<span class="tw">${T.WERT_IDS.map((n) => { const v = Math.round(s.w[n]); return `<i class="${v >= 65 ? 'gut' : v >= 45 ? 'mitt' : ''}${n === nur ? ' an' : ''}" title="${T.WERTE[n].name}">${T.WERTE[n].icon}<b>${v}</b></i>`; }).join('')}</span>`; }
  // Gesamtstärke als große Zahl; platz = null: bester Platz des Tiers, sonst genau dieser (0 = Tor)
  // heute: mit Müdigkeit (Kabine, Training); am Transfermarkt zählt der ausgeruhte Wert
  gesamt(s, platz = null, heute = true) { const tor = platz == null ? T.istTormann(s) : platz === 0, v = heute ? T.heuteNote(s, platz) : platz == null ? T.note(s) : T.platzNote(s, platz); return `<span class="gesamt${v >= 65 ? ' gut' : ''}" title="Gesamtstärke ${tor ? 'im Tor' : 'am Feld'}"><b>${v}</b><small>${tor ? 'Tor' : 'Feld'}</small></span>`; }
  frisch(s, platz = null, kurz = false) { const v = platz == null ? T.note(s) : T.platzNote(s, platz), rest = !kurz && v > T.heuteNote(s, platz) ? `ausgeruht ${v}` : ''; return `<span class="tf${T.muede(s) ? ' matt' : ''}"><span><i style="width:${Math.round(s.frische)}%"></i></span>${T.muede(s) || rest ? `<small>${[T.muede(s) ? 'müde' : '', rest].filter(Boolean).join(', ')}</small>` : ''}</span>`; }
  rolle(s) { const p = this.k.elf.indexOf(s.id); return p === 0 ? 'im Tor' : p > 0 && p < this.pro() ? 'am Feld' : 'Bank'; }
  luft(s) { const l = s.talent - T.note(s); return s.alter < 21 && l >= 20 ? '🌱 großes Talent' : l >= 10 ? 'kann noch wachsen' : 'fast ausgelernt'; }
  zeile(s, { k = '', an = false, unter = '', rechts = '', nur = null, frisch = true, platz = null } = {}) {
    const a = k ? `button class="tier${an ? ' an' : ''}" data-act="kar" data-k="${k}" data-id="${s.id}" aria-pressed="${an}"` : 'div class="tier"';
    return `<${a}><span class="tk"><span class="fi">${T.ARTEN[s.art].icon}</span>${this.gesamt(s, platz, frisch)}<span class="tn"><b>${esc(s.name)}</b>${frisch ? `<small>${unter}</small>` : ''}</span>${an ? '<span class="da">✓</span>' : ''}${rechts}</span>${frisch ? '' : `<small class="tunter">${unter}</small>`}${this.werte(s, nur)}${frisch ? this.frisch(s, platz) : ''}</${k ? 'button' : 'div'}>`;
  }
  legende(balken = true) { return `<p class="small werteliste"><span>Große Zahl: ${balken ? 'Stärke heute' : 'Gesamtstärke'}</span>${T.WERT_IDS.map((n) => `<span>${T.WERTE[n].icon} ${T.WERTE[n].name}</span>`).join('')}${balken ? '<span><i></i> ausgeruht</span>' : ''}</p>`; }

  // ---------- Trainingsplatz ----------
  training() {
    const k = this.k;
    if (k.trainiert) { const E = T.EINHEITEN[k.trainiert], l = this.bericht || [];
      return `<div class="karspiel"><span class="wap gross hupf">${E.icon}</span><b class="karkrone">${E.name} erledigt</b><p>Nach dem nächsten Spiel ist wieder ein Training frei.</p></div>
        ${l.length ? `<h3>Das hat es gebracht</h3>${l.map((e) => { const s = T.tier(k, e.id); return s ? this.zeile(s, { nur: e.wert || null, rechts: `<strong class="plus">${e.wert ? `+${komma(e.plus)}` : `+${e.frisch}\u00a0%`}</strong>` }) : ''; }).join('')}` : ''}`; }
    const E = T.EINHEITEN[this.einheit];
    return `${this.legende()}<h3>1. Was üben wir?</h3><div class="fchips sechs">${Object.entries(T.EINHEITEN).map(([id, e]) => chip('einheit', id, e.icon, e.name, id === this.einheit)).join('')}</div>
      <p class="small">${E.wert ? `${T.WERTE[E.wert].name}: Wer hier besser wird, ${T.WERTE[E.wert].satz}. Training macht müde.` : 'Baden, dösen, Honigbrot: Müde Tiere werden wieder fit.'}</p>
      <h3>2. Wer macht mit? <small>${this.wer.length} von ${T.T_TIERE} gewählt</small></h3>${k.kader.map((s) => this.zeile(s, { k: 'wer', an: this.wer.includes(s.id), nur: E.wert, unter: this.rolle(s), rechts: `<strong class="plus">${E.wert ? `${T.WERTE[E.wert].icon} +${komma(T.zuwachs(s, E.wert))}` : `+${Math.min(T.PAUSE_FRISCH, 100 - s.frische)}\u00a0%`}</strong>` })).join('')}`;
  }
  trainingFuss() { return this.k.trainiert ? `<div class="row stick">${knopf('gelaende', 'Fertig')}</div>` : `<div class="row stick">${knopf('trainieren', 'Trainieren', { aus: !this.wer.length })}${knopf('vorschlag', 'Vorschlag', { art: 'sec' })}</div>`; }

  // ---------- Kabine: Aufstellung und Spielstil ----------
  kabine() {
    const k = this.k, pro = this.pro(), pl = k.elf.map((id) => T.tier(k, id)), auf = pl[this.platz], st = K.elfStaerke(k, pro), voll = K.vereinsStaerke(k, ICH, pro);
    return `${this.legende()}<h3>Aufstellung</h3><p class="elfstark">Mannschaftsstärke <b>${st}</b><small>stärkste Aufstellung ${voll}</small></p><div class="karelf">${pl.slice(0, pro).map((s, i) => `<button class="${i === this.platz ? 'an' : ''}" data-act="kar" data-k="platz" data-id="${i}" aria-pressed="${i === this.platz}"><small>${i ? 'Feld' : '🧤 Tor'}</small><span class="wap">${T.ARTEN[s.art].icon}</span><b>${esc(s.name)}</b><strong>${T.heuteNote(s, i)}</strong>${this.frisch(s, i, true)}</button>`).join('')}</div>
      <p class="small">Platz antippen, dann unten das Tier dafür. Müde Tiere laufen langsamer und treffen schlechter.</p>
      <div class="row">${knopf('beste', 'Beste Aufstellung', { art: 'sec' })}${knopf('namen', '✏️ Namen und Farbe', { id: ICH, art: 'sec' })}</div>
      <h3>Wer spielt ${this.platz ? 'hier am Feld' : 'im Tor'}?</h3>${k.kader.slice().sort((a, b) => (this.platz ? T.feldNote(b) * T.frischeFaktor(b) - T.feldNote(a) * T.frischeFaktor(a) : T.torNote(b) * T.frischeFaktor(b) - T.torNote(a) * T.frischeFaktor(a))).map((s) => this.zeile(s, { k: 'rein', an: s === auf, nur: this.platz ? null : 'tor', platz: this.platz, unter: `${this.rolle(s)}, ${s.alter} Jahre<br>${this.luft(s)}` })).join('')}
      <h3>Spielstil</h3><div class="fchips stile sechs">${Object.entries(STILE).map(([id, s]) => chip('stil', id, s.icon, kachelName(s.name), id === k.stil)).join('')}</div><p class="small">So spielen deine Mitspieler: ${esc(STILE[k.stil].satz)}.</p>`;
  }

  preis(p) { const f = p - this.k.geld; return f > 0 ? `${taler(p)}</small><small class="fehlt">${zahl(f)} fehlen` : taler(p); }

  // ---------- Transfermarkt ----------
  markt() {
    const k = this.k, voll = k.kader.length >= T.KADER_MAX, a = k.anfrage, as = a && T.tier(k, a.id), av = a && vereinVon(a.verein);
    return `${as ? `<div class="karspiel"><small>Anfrage</small><p>${av.icon} ${esc(K.name(k, a.verein))} bietet <b>${taler(a.preis)}</b> für ${T.ARTEN[as.art].icon} ${esc(as.name)} (Stärke\u00a0${T.note(as)}).</p><div class="row">${knopf('anfrage', 'Verkaufen', { id: 'ja' })}${knopf('anfrage', 'Behalten', { id: 'nein', art: 'sec' })}</div></div>` : ''}
      ${this.legende(false)}<h3>Zu haben</h3>${k.markt.map(({ s, preis }) => this.zeile(s, { frisch: false, unter: `${T.ARTEN[s.art].name}, ${s.alter} Jahre · ${this.luft(s)}${k.kader.some((x) => x.art === s.art) ? ` · ${T.ARTEN[s.art].name} habt ihr schon` : ''}`, rechts: knopf('kaufen', `${voll ? 'Kader voll' : `Kaufen<small>${this.preis(preis)}</small>`}`, { id: s.id, aus: voll || k.geld < preis, art: 'preis' }) })).join('') || '<p>Heute ist niemand mehr da.</p>'}
      <p class="small">Nach jedem Spiel kommen neue Tiere. In der Mannschaft kann jede Tierart nur einmal spielen.</p>
      <h3>Dein Kader <small>${k.kader.length} von ${T.KADER_MAX}</small></h3>${k.kader.map((s) => { const geht = T.entbehrlich(k, s.id); return this.zeile(s, { frisch: false, unter: `${T.ARTEN[s.art].name}, ${s.alter} Jahre · ${this.rolle(s)} · ${this.luft(s)}`, rechts: knopf('verkaufen', !geht ? 'Bleibt' : this.verkauf === s.id ? 'Sicher?' : `Verkaufen<small>+${taler(V.verkaufsPreis(s))}</small>`, { id: s.id, aus: !geht, art: 'preis sec' }) }); }).join('')}
      <p class="small">Vier verschiedene Tierarten müssen immer bleiben.</p>`;
  }

  // ---------- Stadion ----------
  stadion() {
    const k = this.k, da = STADIEN.filter((s) => s.fertig), will = V.andrang(k), passt = V.PLAETZE[k.bau.tribuene];
    return `<div class="karinfo"><span>🎟️ ${passt} Plätze</span><span>🧸 ${will} Fans wollen kommen</span></div><p class="small">${will > passt ? 'Viele Fans müssen draußen bleiben. Eine größere Tribüne bringt mehr Geld.' : 'Alle Fans haben Platz. Siege und Flutlicht locken mehr an.'}</p>
      ${Object.entries(V.BAU).map(([id, b]) => { const st = k.bau[id], p = V.bauKosten(k, id); return `<div class="kartrain"><span class="fi">${b.icon}</span><div><b>${b.name}: ${b.stufen[st]}</b><small>${b.satz}</small><span class="punkte">${b.kosten.map((_, i) => `<i class="${i < st ? 'an' : ''}"></i>`).join('')}</span>${p != null ? `<small>Als Nächstes: ${b.stufen[st + 1]}<br><b class="nutzen">${id === 'kamera' ? TV.kameraNutzen(k) : V.bauNutzen(k, id)}</b></small>` : ''}</div>${knopf('bauen', p == null ? 'Fertig' : `Bauen<small>${this.preis(p)}</small>`, { id, aus: p == null || k.geld < p, art: 'preis' })}</div>`; }).join('')}
      <h3>Wo spielt ihr daheim?</h3><div class="fchips stile">${da.map((s) => { const frei = k.album.includes(s.id); return chip('stadion', s.id, frei ? s.icon : '🔒', kachelName(s.name), s.id === k.stadion, !frei); }).join('')}</div>
      <p class="small">Ein Ort wird frei, sobald ihr dort gespielt habt. Eure Tribünen nehmt ihr überallhin mit.</p>`;
  }

  // ---------- Büro: Sponsor, Titel, Neubeginn ----------
  vertrag(s) { return `${taler(s.tag)} je Spiel${s.sieg ? ` · ${taler(s.sieg)} je Sieg` : ''}${s.ziel ? ` · ${taler(s.ziel)} bei Erfolg` : ''}`; }
  tierTv() {
    const k = this.k, t = k.tv, p = TV.PREISE[t.preis], ziel = TV.aboZiel(k);
    if (!k.bau.kamera) return `<h3>📺 Tier-TV</h3><div class="kartrain"><span class="fi">📹</span><div><b>Noch keine Kamera</b><small>Mit einer Kamera schauen Fans online zu und zahlen nach jedem Spiel, auch auswärts.</small></div>${knopf('ort', 'Zum Stadion', { id: 'stadion', art: 'sec' })}</div>`;
    const lage = ziel > t.abos ? `Mit Siegen und Toren können es etwa ${ziel} Abos werden.` : ziel < t.abos ? 'Zurzeit kündigen einige. Siege oder ein kleinerer Preis helfen.' : ziel >= TV.REICHWEITE[k.bau.kamera] && k.bau.kamera < 3 ? 'Mehr schafft eure Kamera nicht. Im Stadion gibt es eine bessere.' : 'Das sind gerade alle, die ein Abo wollen.';
    return `<h3>📺 Tier-TV</h3><div class="karinfo"><span>📺 ${t.abos} von höchstens ${TV.REICHWEITE[k.bau.kamera]} Abos</span><span>${taler(TV.tvGeld(t.abos, t.preis))} je Spiel</span></div><p class="small">${lage}</p>
      <h3>Was kostet ein Abo je Spiel?</h3><div class="fchips abo">${Object.entries(TV.PREISE).map(([id, x]) => chip('aboPreis', id, x.icon, `${x.name}<small>${komma(x.je)} Taler</small>`, id === t.preis)).join('')}</div>
      <p class="small">${p.satz}.${p.je > TV.PREISE[t.zuletzt].je && t.abos ? ' Wem das zu teuer ist, der kündigt nach dem nächsten Spiel.' : ''}</p>`;
  }
  buero() {
    const k = this.k, s = k.sponsor;
    return `<h3>Sponsor für Saison ${k.saison}</h3>${s ? `<div class="kartrain"><span class="fi">${s.icon}</span><div><b>${esc(s.name)}</b><small>${esc(s.satz)}</small><small>${this.vertrag(s)}</small></div></div><p class="small">Der Vertrag gilt bis zum Ende der Saison.</p>`
      : `<p class="small">Du kannst einen Vertrag wählen, er gilt die ganze Saison.</p>${V.sponsorAngebote(k).map((a) => `<div class="kartrain"><span class="fi">${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.satz)}</small><small>${this.vertrag(a)}</small></div>${knopf('sponsor', 'Nehmen', { id: a.art })}</div>`).join('')}`}
      ${this.tierTv()}
      <h3>Titel</h3>${k.titel.length ? `<ul class="kartitel">${k.titel.map((t) => `<li>${TITEL[t.was][0]} ${TITEL[t.was][1]} <small>Saison ${t.saison}</small></li>`).join('')}</ul>` : '<p>Noch keiner. Das ändert sich!</p>'}
      <p class="small">Bilanz: ${k.bilanz[0]} Siege, ${k.bilanz[1] ? `${k.bilanz[1]} Unentschieden, ` : ''}${k.bilanz[2]} Niederlagen.</p>
      <div class="row">${knopf('weg', this.weg ? 'Wirklich alles löschen?' : 'Karriere neu beginnen', { art: 'sec' })}</div>`;
  }

  // ---------- Tabelle ----------
  tafel(zeilen, auf, ab) {
    const k = this.k;
    return `<ol class="kartab"><li class="kopf"><span>Verein</span><small>Tore</small><b>Pkt</b></li>${zeilen.map((z, i) => `<li class="${z.id === ICH ? 'ich ' : ''}${i < auf ? 'auf' : i >= zeilen.length - ab ? 'ab' : ''}"><i>${i + 1}</i><span>${K.wappen(k, z.id)} ${esc(K.name(k, z.id))}</span><small>${z.tore}:${z.gegen}</small><b>${z.pkt}</b></li>`).join('')}</ol>`;
  }
  tabelle() { return this.stat.bild(); } // Statistikzentrum (ui/statistik_ui.js)
  kurztabelle() {
    const k = this.k, l = k.liga;
    const cl = k.cl ? `<h3>${CL.icon} ${CL.name}</h3>${k.cl.stand === 'gruppe' || k.cl.tag < 3 ? this.tafel(K.clTabelle(k), 2, 0) : `<p>${this.clStand()}</p>`}` : '';
    return `${cl}<h3>${LIGEN[l].icon} ${LIGEN[l].name}</h3>${this.tafel(K.ligaTabelle(k), l < 2 ? K.AUF : K.CL_PLAETZE, l > 0 ? K.AB : 0)}
      <p class="small">🟢 ${l < 2 ? `Die ersten ${K.AUF} steigen auf.` : `Die ersten ${K.CL_PLAETZE} spielen nächste Saison Champions League.`}${l > 0 ? ` 🔴 Die letzten ${K.AB} steigen ab.` : ''}</p>
      <p class="small">Sieg 3 Punkte. Entscheidet erst Verlängerung oder Penalty-Schießen: Sieger 2, Verlierer 1.</p>`;
  }
  clStand() {
    const c = this.k.cl, n = (id) => `${K.wappen(this.k, id)} ${esc(K.name(this.k, id))}`;
    return c.stand === 'halb' ? `Halbfinale gegen ${n(c.halb)}` : c.stand === 'finale' ? `Finale gegen ${n(c.finale)}` : c.stand === 'sieg' ? 'Ihr habt den Pokal!' : `Ausgeschieden. Den Pokal holt ${n(c.sieger)}.`;
  }

  // ---------- nach dem Spiel und am Saisonende ----------
  kassa(zeilen) { return `<ul class="karkassa">${zeilen.map((z) => `<li><span>${z.icon} ${esc(z.text)}</span><b>+${zahl(z.betrag)}</b></li>`).join('')}<li class="summe"><span>Zusammen</span><b>${taler(zeilen.reduce((a, z) => a + z.betrag, 0))}</b></li></ul>`; }
  torfolge(e) {
    const l = e.r.folge; if (!l || !l.length) return '';
    const z = [...(e.r.ab || [0, 0])], g = vereinVon(e.spiel.gegner);
    const wd = l.map((_, i) => this.torClip(e.r, i));
    return `<h3>Die Tore</h3>${wd.some(Boolean) ? '<p class="small">Tipp auf ein Tor und sieh es dir noch einmal an.</p>' : ''}<ol class="torfolge">${l.map((t, i) => { z[t.team] += t.pts; return `<li class="${t.team ? 'er' : 'ich'}${wd[i] ? ' wdh' : ''}">${wd[i] ? `<button type="button" data-act="kar" data-k="torwdh" data-id="${i}" aria-label="Tor ${i + 1} noch einmal ansehen">` : ''}<small>${uhr(t.t)}</small><b>${z[0]} : ${z[1]}</b><span>${t.team ? `${g.icon} ${esc(this.stat.gegnerTor(e, i) || t.wer || K.name(this.k, e.spiel.gegner))}` : `${this.k.verein.wappen} ${esc(t.wer || 'Eigentor des Gegners')}`}${this.stat.vorlage(e, i)}${t.pts > 1 ? ' <em>zählt doppelt</em>' : ''}</span>${wd[i] ? '<i class="spiel">▶</i></button>' : ''}</li>`; }).join('')}</ol>`;
  }
  ergebnis() {
    const k = this.k, e = this.letztes, g = vereinVon(e.spiel.gegner), s = e.r.sieger, f = e.folgen.map((x) => [T.tier(k, x.id), x]).filter((x) => x[0]);
    return `<h2>${s === 0 ? 'Gewonnen! 🎉' : s === 1 ? 'Verloren' : 'Unentschieden'}</h2><div class="karroll"><div class="karspiel"><small>${esc(e.spiel.titel)}</small>
      <div class="karduell"><div><span class="wap${s === 0 ? ' hupf' : ''}">${k.verein.wappen}</span><b>${esc(k.verein.name)}</b></div><i class="stand">${e.r.tore[0]} : ${e.r.tore[1]}${e.knapp ? `<small>n. ${e.knapp}.</small>` : ''}</i><div><span class="wap${s === 1 ? ' hupf' : ''}">${g.icon}</span><b>${esc(K.name(k, e.spiel.gegner))}</b></div></div>${e.knapp ? `<p class="small">${e.knapp === 'V' ? 'In der Verlängerung' : 'Im Penalty-Schießen'} ${e.sieg ? 'gewonnen' : 'verloren'}${e.punkte == null ? '' : `: ${e.punkte} ${e.punkte === 1 ? 'Punkt' : 'Punkte'} für euch`}</p>` : ''}</div>
      ${this.torfolge(e)}${this.stat.bericht(e)}
      <h3>In die Vereinskasse</h3>${this.kassa(e.zeilen)}${e.tv && (e.tv.plus || e.tv.minus) ? `<p class="small">📺 Tier-TV: ${[e.tv.plus ? `${e.tv.plus} neue Abos` : '', e.tv.minus ? `${e.tv.minus} gekündigt` : ''].filter(Boolean).join(', ')}</p>` : ''}
      ${f.length ? `<h3>Dazugelernt</h3><p>${f.map(([x, y]) => `${T.ARTEN[x.art].icon} ${esc(x.name)} ${T.WERTE[y.wert].icon} +${komma(y.plus)}`).join('<br>')}</p>` : ''}
      ${e.spiel.art === 'K' ? '' : this.kurztabelle()}</div>
      <div class="row stick">${knopf('weiter', 'Weiter')}</div>`;
  }
  saisonende() {
    const k = this.k, a = this.saison, n = (id) => `${K.wappen(k, id)} ${esc(K.name(k, id))}`, w = a.gewachsen.map((x) => [T.tier(k, x.id), x.plus]).filter((x) => x[0]);
    const kopf = a.cl && a.cl.stand === 'sieg' ? ['🏆', 'Champions-League-Sieger!'] : a.platz === 1 ? [LIGEN[a.liga].icon, 'Meister!'] : a.neu === 'auf' ? ['🎈', 'Aufstieg!'] : a.neu === 'ab' ? ['🌧️', 'Abstieg'] : ['🧸', `Platz ${a.platz}`];
    return `<h2>Saison ${a.saison} ist vorbei</h2><div class="karroll"><div class="karspiel"><span class="wap gross hupf">${kopf[0]}</span><b class="karkrone">${kopf[1]}</b>
      <p>${esc(k.verein.name)} wird ${a.platz}. in der ${LIGEN[a.liga].name}${a.neu === 'auf' ? ` und steigt in die ${LIGEN[k.liga].name} auf` : a.neu === 'ab' ? ` und muss in die ${LIGEN[k.liga].name}` : ''}.${a.clQuali ? ' Nächste Saison wartet die Champions League!' : ''}</p></div>
      <h3>In die Vereinskasse</h3>${this.kassa(a.zeilen)}
      ${w.length ? `<h3>Über den Sommer gewachsen</h3><p>${w.map(([x, p]) => `${T.ARTEN[x.art].icon} ${esc(x.name)} +${p}`).join('<br>')}</p>` : ''}
      <h3>Die Meister</h3><ul class="kartitel">${a.meister.map((id, l) => `<li>${LIGEN[l].icon} ${LIGEN[l].name}: ${n(id)}</li>`).join('')}${a.cl ? `<li>${CL.icon} ${CL.name}: ${n(a.cl.sieger)}</li>` : ''}</ul></div>
      <div class="row stick">${knopf('neuesaison', `Saison ${k.saison} beginnen`)}</div>`;
  }
}
