// Statistikzentrum der Karriere (Peter 31.12.2026: „Mehr Statistiken zu allen Ligen, Spielern und Mannschaften - alles was die Daten hergeben“,
// „Orientiere dich hier an bekannten Fußballmanager Simulationen“). Nur Anzeige, gerechnet wird in src/karriere/statistik.js.
// Knöpfe: data-act="kar" data-k="st" data-id="feld=wert" (mehrere mit |); setze() merkt sich die Auswahl
import { farbe } from '../render/teamfarben.js';
import { vereinsFarbe, punktFarbe, linienFarbe } from '../karriere/vereinsfarben.js';
import * as K from '../karriere/karriere.js';
import * as T from '../karriere/kader.js';
import * as S from '../karriere/statistik.js';
import { LIGEN, CL, ICH, VEREINE, EUROPA, KRAWALL, vereinVon } from '../karriere/vereine.js';
import { STILE } from '../sim/taktik.js';
import { stadionVon } from '../stadien.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const komma = (x, n = 1) => x.toFixed(n).replace('.', ','), proz = (a, b) => (b ? `${Math.round(100 * a / b)}\u00a0%` : '–'), kmh = (x) => (x ? `${Math.round(x * 3.6)}\u00a0km/h` : '–');
const wahl = (id, text, an, art = 'swahl') => `<button class="${art}${an ? ' an' : ''}" data-act="kar" data-k="st" data-id="${esc(id)}" aria-pressed="${an}">${text}</button>`;
const reihe = (feld, l, an, art = '') => `<div class="sreihe ${art}">${l.map(([id, t]) => wahl(`${feld}=${id}`, t, String(an) === String(id))).join('')}</div>`;
const punkt = (x) => `<i class="fp ${x.art}" title="${x.art === 'S' ? 'Sieg' : x.art === 'N' ? 'Niederlage' : 'Unentschieden'} ${x.tore}:${x.gegen}">${x.art}</i>`;
const kachel = (wert, text) => `<div><b>${wert}</b><small>${text}</small></div>`;
const kacheln = (l) => `<div class="skacheln">${l.map(([w, t]) => kachel(w, t)).join('')}</div>`;
const plus = (x) => (Math.abs(x) < 0.05 ? '0,0' : `${x > 0 ? '+' : '−'}${komma(Math.abs(x))}`);
const noteArt = (n) => (n >= 7.5 ? 'gut' : n >= 6 ? 'mitt' : 'schwach'), noteBild = (n) => `<em class="snote ${noteArt(n)}">${komma(n)}</em>`;
const REITER = [['liga', '📋', 'Ligen'], ['verein', '🛡️', 'Vereine'], ['tier', '🐾', 'Spieler'], ['chronik', '🏆', 'Chronik']];
// Ranglisten der eigenen Tiere: [Name, Wert, Anzeige, Mindestspiele]
export const LISTEN = {
  schnitt: ['Note', (x) => x.schnitt, (x) => noteBild(x.schnitt)], tore: ['Tore', (x) => x.tore], vorl: ['Vorlagen', (x) => x.vorl], punkte: ['Tore + Vorlagen', (x) => x.tore + x.vorl], sp: ['Spiele', (x) => x.sp], mvp: ['Tier des Spiels', (x) => x.mvp],
  par: ['Paraden', (x) => x.par], zu: ['Zu null', (x) => x.zu], schuss: ['Schüsse', (x) => x.schuss], quote: ['Aufs Tor', (x) => (x.schuss ? x.aufs / x.schuss : 0), (x) => proz(x.aufs, x.schuss)],
  pass: ['Pässe', (x) => x.an], passq: ['Passquote', (x) => (x.pass ? x.an / x.pass : 0), (x) => proz(x.an, x.pass)], gew: ['Ballgewinne', (x) => x.gew], meter: ['Laufweg', (x) => x.meter, (x) => `${komma(x.meter / 1000)}\u00a0km`], top: ['Tempo', (x) => x.top, (x) => kmh(x.top)], hart: ['Schusskraft', (x) => x.hart, (x) => kmh(x.hart)],
};

// Bestenlisten aller Spieler (Ligen → Spieler): quote = Mindestspiele, null = auch der Wert 0 zählt, dann = bei Gleichstand
const LIGALISTEN = {
  tore: { name: 'Tore', wert: (x) => x.tore, dann: (x) => x.vorl, info: '⚽ Tore, 🎯 Vorlagen.' }, vorl: { name: 'Vorlagen', wert: (x) => x.vorl, dann: (x) => x.tore, info: '⚽ Tore, 🎯 Vorlagen.' },
  passq: { name: 'Passquote', kopf: 'Quote', wert: (x) => (x.pass ? x.an / x.pass : 0), zeig: (x) => proz(x.an, x.pass), dann: (x) => x.an, quote: true, info: 'So viele Pässe kommen beim Mitspieler an.' }, pass: { name: 'Pässe', wert: (x) => x.an, info: 'Angekommene Pässe.' },
  hart: { name: 'Schusskraft', kopf: 'Schuss', wert: (x) => x.hart, zeig: (x) => kmh(x.hart), info: 'Der härteste Schuss.' }, quote: { name: 'Zielgenau', kopf: 'aufs Tor', wert: (x) => (x.schuss ? x.aufs / x.schuss : 0), zeig: (x) => proz(x.aufs, x.schuss), dann: (x) => x.aufs, quote: true, info: 'Anteil der Schüsse, die aufs Tor gehen.' }, schuss: { name: 'Schüsse', wert: (x) => x.schuss },
  xg: { name: 'xG', kopf: 'xG/Sp', wert: (x) => (x.xsp ? x.xg / x.xsp : 0), zeig: (x) => komma(x.xg / x.xsp, 2), quote: true, info: 'xG = Tore, die bei diesen Chancen zu erwarten waren, je Spiel. Eure Spiele zählen dafür ab Version 0.50.' },
  kalt: { name: 'Eiskalt', kopf: 'Tore − xG', wert: (x) => (x.xsp ? x.xtore - x.xg : -99), zeig: (x) => plus(x.xtore - x.xg), quote: true, null: true, info: 'Tore mehr (+) oder weniger (−), als bei den Chancen zu erwarten waren. Eure Spiele zählen dafür ab Version 0.50.' },
  top: { name: 'Tempo', wert: (x) => x.top, zeig: (x) => kmh(x.top), info: 'Der schnellste Lauf.' },
  tw: { name: 'Torhüter', kopf: 'Tore/Sp', wert: (x) => (x.tw ? -x.geg / x.tw : -99), zeig: (x) => komma(x.geg / x.tw), dann: (x) => x.zu, quote: true, null: true, info: 'Gegentore je Spiel, wenige sind besser.' }, zu: { name: 'Zu null', wert: (x) => x.zu, info: 'Spiele ohne Gegentor.' }, par: { name: 'Paraden', wert: (x) => x.par },
  verh: { name: 'Verhindert', kopf: 'Tore', wert: (x) => (x.xtw ? x.xgg - x.xgt : -99), zeig: (x) => plus(x.xgg - x.xgt), quote: true, null: true, info: 'Verhinderte Tore: Gegentore, die bei den Chancen zu erwarten waren, minus echte Gegentore. Eure Spiele zählen dafür ab Version 0.50.' },
};

export class StatistikUi {
  constructor(ui) { this.ui = ui; this.neu(); }
  neu() { this.s = { r: 'liga', w: null, a: 'tab', wo: 'alle', tag: null, v: null, t: null, zeit: 'saison', f: 'schnitt', e: 'tore', lz: 'saison' }; }
  get k() { return this.ui.k; }
  // Auswahl merken → true, wenn die Seite oben beginnen soll
  setze(id) {
    const s = this.s, vor = [s.r, s.w, s.a, s.v, s.t].join();
    for (const x of id.split('|')) { const [f, w] = x.split('='); if (!(f in s)) continue; s[f] = f === 'w' ? (w === 'cl' ? 'cl' : +w) : f === 't' || f === 'tag' ? (w === '' ? null : +w) : w || null; if (f === 'w' || f === 'a') s.tag = null; if (f === 'r') { s.v = null; s.t = null; } }
    return vor !== [s.r, s.w, s.a, s.v, s.t].join();
  }
  get tiefer() { return this.s.v != null || this.s.t != null; }
  zurueck() { this.s.v = null; this.s.t = null; }
  zeigeVerein(id) { this.s.r = 'verein'; this.s.v = id; this.s.t = null; }
  bild() {
    const s = this.s; if (s.w === null || (s.w === 'cl' && !this.k.cl)) s.w = this.k.liga;
    this.nav = ''; const inhalt = this[s.r]();
    return `<div class="sbild"><div class="snav"><div class="karreiter">${REITER.map(([id, i, n]) => `<button class="${s.r === id ? 'an' : ''}" data-act="kar" data-k="st" data-id="r=${id}" aria-pressed="${s.r === id}"><span>${i}</span>${n}</button>`).join('')}</div>${this.nav}</div><div class="sinh">${inhalt}</div></div>`;
  }

  // ---------- gemeinsame Bausteine ----------
  name(id) { return `${K.wappen(this.k, id)} ${esc(K.name(this.k, id))}`; }
  fpunkt(id) { const f = farbe(vereinsFarbe(this.k, id) || this.ui.meinFarbe()); return f ? `<i class="vpunkt" style="--c:${punktFarbe(f.id)}"></i> ${f.name}` : 'wechselt'; }
  vknopf(id, mehr = '') { return id === KRAWALL.id ? `<span>${this.name(id)}${mehr}</span>` : `<button class="slink" data-act="kar" data-k="st" data-id="r=verein|v=${id}">${this.name(id)}${mehr}</button>`; }
  spiel(s, ich = null) { // eine Ergebniszeile
    const w = K.siegerVon(s); return `<li class="${s[0] === ICH || s[1] === ICH ? 'ich' : ''}"><span class="${w === s[0] ? 'sieg' : ''}">${this.vknopf(s[0])}</span><b>${s[2]}:${s[3]}${s[4] ? `<small>n.${s[4]}.</small>` : ''}</b><span class="${w === s[1] ? 'sieg' : ''}">${this.vknopf(s[1])}</span></li>`;
  }
  leer(t) { return `<p class="sleer">${t}</p>`; }

  // ---------- Ligen ----------
  liga() {
    const k = this.k, s = this.s, cl = s.w === 'cl', bs = (cl ? ['a', 'b'] : [s.w]).map((x) => S.bewerb(k, x)).filter(Boolean);
    this.nav = reihe('w', [...LIGEN.map((l, i) => [i, `${l.icon} ${l.name.replace('liga', '')}`]), ...(k.cl ? [['cl', `${CL.icon} CL`]] : [])], s.w, 'gleich') + reihe('a', [['tab', 'Tabelle'], ['tage', 'Spiele'], ['jaeger', 'Spieler'], ['verlauf', 'Verlauf'], ['zahlen', 'Rekorde']], s.a, 'gleich');
    return (s.a === 'jaeger' ? this.jaeger() : bs.map((b) => `${cl ? `<h3>${b.icon} Gruppe ${b.w.toUpperCase()}</h3>` : ''}${this[s.a](b)}`).join('')) + (cl && s.a === 'tab' ? this.clRest() : '');
  }
  tab(b) {
    const k = this.k, s = this.s, kraft = s.wo === 'kraft', st = (id) => K.vereinsStaerke(k, id, this.ui.pro()), l = kraft ? S.tabelleWo(k, b, 'alle').sort((x, y) => st(y.id) - st(x.id)) : S.tabelleWo(k, b, s.wo === 'form' ? 'alle' : s.wo), g = b.w, auf = b.cl ? 2 : g < 2 ? K.AUF : K.CL_PLAETZE, ab = !b.cl && g > 0 ? K.AB : 0, bunt = s.wo === 'alle' || s.wo === 'form', f = s.wo === 'form';
    if (b.w !== 'b') this.nav += reihe('wo', [['alle', 'Gesamt'], ['heim', 'Daheim'], ['gast', 'Auswärts'], ['form', 'Form'], ['kraft', 'Stärke']], s.wo, 'klein');
    return `<ol class="kartab stab"><li class="kopf"><i></i><span>Verein</span>${kraft ? '' : f ? '<small class="form">Letzte fünf</small>' : '<small>Sp</small><small>S</small><small>N</small><small class="t">Tore</small>'}<b>${kraft ? '💪' : 'Pkt'}</b></li>${l.map((z, i) => `<li class="${z.id === ICH ? 'ich ' : ''}${!bunt ? '' : i < auf ? 'auf' : i >= l.length - ab ? 'ab' : ''}"><i>${i + 1}</i><span>${this.vknopf(z.id)}</span>${kraft ? '' : f ? `<small class="form">${S.form(b, z.id).map(punkt).join('') || '–'}</small>` : `<small>${z.sp}</small><small>${z.s}</small><small>${z.n}</small><small class="t">${z.tore}:${z.gegen}</small>`}<b>${kraft ? st(z.id) : z.pkt}</b></li>`).join('')}</ol>
      ${kraft ? '<p class="small">Vereinsstärke mit der stärksten Aufstellung, ausgeruht.</p>' : b.w === 'a' ? '' : `<p class="small">${b.cl ? '🟢 Die ersten zwei kommen ins Halbfinale.' : `🟢 ${g < 2 ? `Die ersten ${K.AUF} steigen auf.` : `Die ersten ${K.CL_PLAETZE} spielen nächste Saison Champions League.`}${g > 0 ? ` 🔴 Die letzten ${K.AB} steigen ab.` : ''}`}</p><p class="small">Sieg 3 Punkte. Entscheidet erst Verlängerung oder Penalty-Schießen: Sieger 2, Verlierer 1. Verein antippen für mehr.</p>`}`;
  }
  clRest() { return this.k.cl.stand === 'gruppe' ? '' : `<h3>Endrunde</h3><p>${this.ui.clStand()}</p>`; }
  tage(b) {
    const k = this.k, r = S.runden(b), plan = K.spielplan(b.ids), n = plan.length, t = Math.max(0, Math.min(n - 1, this.s.tag ?? Math.max(0, r.length - 1)));
    if (b.w !== 'b') this.nav += reihe('tag', plan.map((_, i) => [i, i + 1]), t, 'tage'); const tore = r[t] ? r[t].reduce((a, s) => a + s[2] + s[3], 0) : 0;
    return `<h3>${t + 1}. Spieltag${r[t] ? ` <small>${tore} Tore</small>` : ' <small>noch nicht gespielt</small>'}</h3><ul class="sspiele">${r[t] ? r[t].map((s) => this.spiel(s)).join('') : plan[t].map(([a, c]) => `<li class="${a === ICH || c === ICH ? 'ich' : ''}"><span>${this.vknopf(a)}</span><b>–</b><span>${this.vknopf(c)}</span></li>`).join('')}</ul>`;
  }
  jaeger() { // Bestenliste aller Spieler einer Liga (Peter 31.12.2026: „wer die genausten Pässe oder die härtesten Schüsse hat“, „ewige Torschützenliste, bester Torwart“)
    const k = this.k, s = this.s, w = s.w, L = LIGALISTEN[s.e] || LIGALISTEN.tore, tor = s.e === 'tw' || s.e === 'zu' || s.e === 'par' || s.e === 'verh', beide = s.e === 'tore' || s.e === 'vorl', alle = S.spielerWerte(k, s.lz === 'alle' ? 'alle' : w, s.lz === 'saison' ? 'saison' : 'ewig').map((x) => (tor ? { ...x, sp: x.tw } : x)).filter((x) => x.sp > 0);
    this.nav += reihe('lz', [['saison', 'Diese Saison'], ['ewig', 'Ewig'], ['alle', 'Ewig, alle Ligen']], s.lz, 'klein') + reihe('e', Object.entries(LIGALISTEN).map(([id, x]) => [id, x.name]), s.e, 'rollt');
    const min = L.quote ? Math.max(1, Math.ceil(Math.max(0, ...alle.map((x) => x.sp)) / 3)) : 1, l = alle.filter((x) => x.sp >= min && L.wert(x) > -99 && (L.null || L.wert(x) > 0)).sort((a, b) => L.wert(b) - L.wert(a) || (L.dann ? L.dann(b) - L.dann(a) : 0) || a.sp - b.sp || a.name.localeCompare(b.name, 'de'));
    if (!l.length) return this.leer(s.e === 'tore' ? 'Noch kein Tor in diesem Bewerb.' : 'Dazu gibt es noch keine Werte.');
    const b = (x) => (beide ? `<b class="${s.e === 'vorl' ? 'blass' : ''}">${x.tore}</b><b class="${s.e === 'vorl' ? '' : 'blass'}">${x.vorl}</b>` : `<b>${L.zeig ? L.zeig(x) : L.wert(x)}</b>`);
    const z = (x, i) => `<li class="${x.verein === ICH ? 'ich' : ''}"><i>${i + 1}</i><span>${x.tier != null ? `<button class="slink" data-act="kar" data-k="st" data-id="r=tier|t=${x.tier}">${esc(x.name)}</button>` : esc(x.name)}<em>${this.vknopf(x.verein)}</em></span><small>${x.sp}</small>${b(x)}</li>`;
    const ohne = s.e === 'tore' && s.lz === 'saison' ? S.torjaeger(k, w).ohne : 0, info = [L.info, L.quote && min > 1 ? `Ab ${min} Spielen.` : '', w === 'cl' && beide ? 'Bei euch zählen auch Halbfinale und Finale.' : '', ohne ? `${ohne} eurer Tore sind von früher, da wurden die Schützen noch nicht notiert.` : ''].filter(Boolean).join(' ');
    return `<ol class="kartab stab zwei${beide ? '' : ' breit'}"><li class="kopf"><i></i><span>${tor ? 'Torhüter' : 'Spieler'}</span><small>Sp</small>${beide ? '<b>⚽</b><b>🎯</b>' : `<b>${L.kopf || L.name}</b>`}</li>${l.slice(0, 15).map(z).join('')}${l.map((x, i) => ({ x, i })).filter(({ x, i }) => x.verein === ICH && i >= 15).map(({ x, i }) => z(x, i)).join('')}</ol>${info ? `<p class="small">${info}</p>` : ''}`;
  }
  gegnerTor(e, i) { const f = e.buch && e.buch.f[i]; if (!f || !f[1]) return ''; const p = f[3] > 0 ? S.gegnerKader(this.k, e.spiel.gegner)[f[3] - 1] : null; return p ? p.name : f[3] < 0 ? `Eigentor für ${K.name(this.k, e.spiel.gegner)}` : ''; }
  verlauf(b) {
    const v = S.platzVerlauf(this.k, b), n = K.spielplan(b.ids).length, m = b.ids.length; if (!b.spiele.length) return this.leer('Nach dem ersten Spieltag geht es hier los.');
    const B = 340, X = (i) => 20 + i * (B - 62) / Math.max(1, n - 1), Y = (p) => 16 + (p - 1) * 27, da = Math.floor(b.spiele.length / b.jeRunde);
    const linien = [...v].sort((a) => (a[0] === ICH ? 1 : -1)).map(([id, l]) => { const c = linienFarbe(this.k, id); return `<polyline points="${l.map((p, i) => `${X(i).toFixed(1)},${Y(p)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${id === ICH ? 5 : 2.5}" stroke-opacity="${id === ICH ? 1 : 0.8}" stroke-linejoin="round" stroke-linecap="round"/>${l.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p)}" r="${id === ICH ? 5 : 3}" fill="${c}"/>`).join('')}<text x="${(X(da - 1) + 11).toFixed(1)}" y="${Y(l.at(-1)) + 6}" font-size="17">${K.wappen(this.k, id)}</text>`; }).join('');
    return `<h3>Platz nach jedem Spieltag</h3><svg class="sverlauf" viewBox="0 0 ${B} ${Y(m) + 34}" role="img" aria-label="Platzverlauf">${Array.from({ length: m }, (_, i) => `<text x="2" y="${Y(i + 1) + 4}" class="ax">${i + 1}</text><line x1="14" x2="${B - 36}" y1="${Y(i + 1)}" y2="${Y(i + 1)}" class="gi"/>`).join('')}${Array.from({ length: n }, (_, i) => `<text x="${X(i).toFixed(1)}" y="${Y(m) + 28}" class="ax" text-anchor="middle">${i + 1}</text>`).join('')}${linien}</svg>`;
  }
  zahlen(b) {
    const z = S.bewerbZahlen(this.k, b); if (!z) return this.leer('Nach dem ersten Spieltag stehen hier die Rekorde.');
    const wer = (x) => (x.n < 1 ? '–' : x.ids.length > 2 ? `${x.ids.length} Vereine` : x.ids.map((id) => this.vknopf(id)).join('')), zeile = (t, w, n) => `<li><small>${t}</small><span>${w}</span><b>${n}</b></li>`;
    return `${kacheln([[z.spiele, 'Spiele'], [z.tore, 'Tore'], [komma(z.schnitt), 'Tore je Spiel'], [proz(z.heim, z.spiele), 'Heimsiege'], [z.verlaengert, 'Verlängerungen'], [z.penalty, 'Penalty-Schießen']])}
      <h3>Rekorde der Saison</h3><ul class="srek">${zeile('Bester Angriff', this.vknopf(z.angriff.id), `${z.angriff.tore} Tore`)}${zeile('Beste Abwehr', this.vknopf(z.abwehr.id), `${z.abwehr.gegen} Gegentore`)}${zeile('Längste Siegesserie', wer(z.siegSerie), z.siegSerie.n)}${zeile('Am längsten ungeschlagen', wer(z.ungeschlagen), z.ungeschlagen.n)}${zeile('Zu null gespielt', wer(z.zuNull), z.zuNull.n)}</ul>
      <h3>Höchster Sieg</h3><ul class="sspiele">${this.spiel(z.hoechster)}</ul><h3>Meiste Tore in einem Spiel</h3><ul class="sspiele">${this.spiel(z.torreich)}</ul>${this.ewigeRekorde(b)}`;
  }

  ewigeRekorde(b) {
    if (b.cl) return ''; const k = this.k, r = S.ligaRekorde(k, b.w), sp = (t, x) => (x ? `<h3>${t} <small>Saison ${x.sa}</small></h3><ul class="sspiele">${this.spiel(x.s)}</ul>` : '');
    if (!S.buch(k).chronik.length) return `<h3>Ewige Rekorde</h3>${this.leer(`Ab Saison ${k.saison + 1} stehen hier die Rekorde aller Saisonen.`)}`;
    return `<h3>Ewige Rekorde der ${LIGEN[b.w].name}</h3><ul class="srek">${r.meister.slice(0, 3).map(([id, n], i) => `<li><small>${i ? '' : 'Rekordmeister'}</small><span>${this.vknopf(id)}</span><b>${n}×</b></li>`).join('')}${r.punkte ? `<li><small>Meiste Punkte</small><span>${this.vknopf(r.punkte.id)}Saison ${r.punkte.sa}</span><b>${r.punkte.n}</b></li>` : ''}${r.tore ? `<li><small>Meiste Tore in einer Saison</small><span>${K.wappen(k, r.tore.verein)} ${esc(r.tore.name)}, Saison ${r.tore.sa}</span><b>${r.tore.n}</b></li>` : ''}</ul>${sp('Höchster Sieg', r.sieg)}${sp('Meiste Tore in einem Spiel', r.torreich)}`;
  }

  // ---------- Vereine ----------
  verein() {
    if (this.s.v && (this.s.v === ICH || (vereinVon(this.s.v) && this.s.v !== KRAWALL.id))) return this.einVerein(this.s.v);
    const k = this.k, feld = (ids) => `<div class="svereine">${ids.map((id) => `<button class="${id === ICH ? 'an' : ''}" data-act="kar" data-k="st" data-id="v=${id}"><span>${K.wappen(k, id)}</span><b>${esc(K.name(k, id))}</b><em class="vst" aria-label="Stärke">${K.vereinsStaerke(k, id, this.ui.pro())}</em></button>`).join('')}</div>`;
    const eu = k.cl ? EUROPA.filter((x) => k.cl.a.includes(x.id) || k.cl.b.includes(x.id)).map((x) => x.id) : [];
    return '<p class="small">Die Zahl ist die Vereinsstärke mit der stärksten Aufstellung. Verein antippen: alle Werte, dort kannst du auch Namen und Farbe ändern.</p>' + k.ligen.map((_, l) => [l, k.ligen[l]]).sort((a, b) => (a[0] === k.liga ? -1 : b[0] === k.liga ? 1 : a[0] - b[0])).map(([l]) => `<h3>${LIGEN[l].icon} ${LIGEN[l].name}</h3>${feld(K.ligaTabelle(k, l).map((x) => x.id))}`).join('') + (eu.length ? `<h3>${CL.icon} Aus Europa</h3>${feld(eu)}` : '') + `<h3>Krawallspiel</h3><div class="svereine"><button data-act="kar" data-k="namen" data-id="${KRAWALL.id}" aria-label="${esc(K.name(k, KRAWALL.id))}, Namen und Farbe"><span>${KRAWALL.icon}</span><b>${esc(K.name(k, KRAWALL.id))} ✏️</b><em class="vst" aria-label="Stärke">${K.vereinsStaerke(k, KRAWALL.id)}</em></button></div>`;
  }
  bewerbVon(id) { const k = this.k, l = k.ligen.findIndex((x) => x.includes(id)); return S.bewerb(k, l >= 0 ? l : k.cl && k.cl.a.includes(id) ? 'a' : k.cl && k.cl.b.includes(id) ? 'b' : -1); }
  einVerein(id) {
    const k = this.k, ich = id === ICH, g = ich ? null : vereinVon(id), b = this.bewerbVon(id), tab = b ? S.tabelleWo(k, b) : [], z = tab.find((x) => x.id === id), platz = tab.findIndex((x) => x.id === id) + 1;
    const wo = (w) => S.tabelleWo(k, b, w).find((x) => x.id === id), bil = (x) => `${x.s} S${x.u ? ` · ${x.u} U` : ''} · ${x.n} N`, se = b && z.sp ? S.serien(b, id) : null, weg = S.vereinsWeg(k, id), d = ich ? null : S.duell(k, id);
    const kopf = `<div class="karspiel skopf"><span class="wap gross">${K.wappen(k, id)}</span><b class="karkrone">${esc(K.name(k, id))}</b><p>${b ? `${z.sp ? `${platz}. Platz, ` : ''}${b.icon} ${b.name}` : 'Diese Saison nicht dabei'}</p><p class="vstark">Vereinsstärke <b>${K.vereinsStaerke(k, id, this.ui.pro())}</b></p><p class="small">Vereinsfarbe ${this.fpunkt(id)}</p>${ich ? `<p class="small">Stärkste Aufstellung: ${K.staerksteElf(k, this.ui.pro()).ids.map((x, i) => { const t = T.tier(k, x); return `${i ? '' : '🧤 '}${T.ARTEN[t.art].icon} ${esc(t.name)}`; }).join(', ')}</p>` : `<p class="small">${esc(STILE[g.stil].name)} · ${stadionVon(g.stadion).icon} ${esc(stadionVon(g.stadion).name)}</p>`}<div class="row"><button class="btn sec" data-act="kar" data-k="namen" data-id="${id}">✏️ Namen und Farbe</button></div></div>`;
    const saison = !b ? '' : !z.sp ? this.leer('Diese Saison noch kein Spiel.') : `${kacheln([[z.pkt, 'Punkte'], [`${z.tore}:${z.gegen}`, 'Tore'], [komma(z.tore / z.sp), 'Tore je Spiel'], [komma(z.gegen / z.sp), 'Gegentore je Spiel'], [z.sk + z.nk, 'knappe Spiele'], [spieleZuNull(b, id), 'zu null']])}
      <ul class="srek"><li><small>Gesamt</small><span>${bil(z)}</span><b>${z.pkt} Pkt</b></li><li><small>Daheim</small><span>${bil(wo('heim'))}</span><b>${wo('heim').pkt} Pkt</b></li><li><small>Auswärts</small><span>${bil(wo('gast'))}</span><b>${wo('gast').pkt} Pkt</b></li></ul>
      <h3>Serien <small>jetzt / längste</small></h3><ul class="srek">${[['Siege', se.siege], ['Ungeschlagen', se.ungeschlagen], ['Mit eigenem Tor', se.getroffen], ['Zu null', se.zuNull], ['Niederlagen', se.niederlagen]].map(([n, x]) => `<li><small>${n}</small><span></span><b>${x.jetzt} / ${x.max}</b></li>`).join('')}</ul>
      <h3>Spiele</h3><ul class="sspiele kurz">${S.spieleVon(b, id).map(({ s, runde }) => { const x = S.sicht(s, id); return `<li>${punkt(x)}<small>${runde + 1}. ${x.heim ? 'daheim' : 'auswärts'}</small><span>${this.vknopf(x.gegner)}</span><b>${x.tore}:${x.gegen}${x.knapp ? `<small>n.${x.knapp}.</small>` : ''}</b></li>`; }).join('')}</ul>`;
    const elf = ich ? '' : this.kader(id, b), dt = d && d.s + d.u + d.n ? `<h3>Gegen euch</h3>${kacheln([[d.s, d.s === 1 ? 'Sieg für euch' : 'Siege für euch'], [d.n, d.n === 1 ? 'Niederlage' : 'Niederlagen'], [`${d.tore}:${d.gegen}`, 'Tore']])}<ul class="sspiele kurz">${d.letzte.slice().reverse().map((x) => this.buchzeile(x)).join('')}</ul>` : d ? `<h3>Gegen euch</h3>${this.leer('Seit es das Statistikbuch gibt, habt ihr noch nicht gegeneinander gespielt.')}` : '';
    return `${kopf}${ich ? `<div class="row">${`<button class="btn sec" data-act="kar" data-k="st" data-id="r=tier">🐾 Unsere Spieler</button>`}</div>` : ''}${saison}${elf}${dt}${weg.length ? `<h3>Frühere Saisonen</h3><ul class="srek">${weg.slice().reverse().map((x) => `<li><small>Saison ${x.sa}</small><span>${LIGEN[x.l].icon} ${LIGEN[x.l].name}</span><b>${x.p}. Platz</b></li>`).join('')}</ul>` : ''}`;
  }
  kader(id, b) {
    const w = b && (b.cl ? 'cl' : b.w), l = b ? S.torjaeger(this.k, w).liste.filter((x) => x.verein === id) : [], m = S.gegnerKader(this.k, id);
    return `<h3>Mannschaft</h3><ol class="kartab stab zwei"><li class="kopf"><span>Spieler</span><b>⚽</b><b>🎯</b></li>${m.map((p) => { const x = l.find((y) => y.id === p.id) || { tore: 0, vorl: 0 }; return `<li><span>${esc(p.name)}<em>${p.rolle}</em></span><b>${x.tore}</b><b>${x.vorl}</b></li>`; }).join('')}</ol>`;
  }
  buchzeile(x) { // eigenes Spiel aus dem Buch
    return `<li>${punkt({ art: x.si === 0 ? 'S' : x.si === 1 ? 'N' : 'U', tore: x.e[0], gegen: x.e[1] })}<small>${x.art === 'L' ? `Saison ${x.sa}` : x.art === 'K' ? 'Krawall' : `${CL.icon} ${x.art === 'H' ? 'Halbfinale' : x.art === 'F' ? 'Finale' : 'Gruppe'}`}</small><span>${this.vknopf(x.g)}</span><b>${x.e[0]}:${x.e[1]}${x.kn ? `<small>n.${x.kn}.</small>` : ''}</b></li>`;
  }

  // ---------- Spieler ----------
  tier() {
    const k = this.k, s = this.s; if (s.t != null) return this.einTier(s.t);
    const l = S.tierWerte(k, s.zeit === 'saison' ? (sa) => sa === k.saison : undefined), F = LISTEN[s.f] || LISTEN.schnitt, sort = l.slice().sort((a, b) => F[1](b) - F[1](a) || b.sp - a.sp);
    this.nav = reihe('zeit', [['saison', 'Diese Saison'], ['alles', 'Ganze Karriere']], s.zeit, 'klein') + reihe('f', Object.entries(LISTEN).map(([id, x]) => [id, x[0]]), s.f, 'rollt');
    if (!l.length) return this.leer('Ab dem nächsten Spiel wird mitgeschrieben: Tore, Vorlagen, Paraden, Noten und mehr.');
    return `<div class="stiere">${sort.map((x, i) => `<button data-act="kar" data-k="st" data-id="t=${x.id}"><i>${i + 1}</i><span class="fi">${T.ARTEN[x.art].icon}</span><span class="tn"><b>${esc(x.name)}</b><small>${x.sp} ${x.sp === 1 ? 'Spiel' : 'Spiele'}${x.da ? '' : ', verkauft'}</small></span><strong>${F[2] ? F[2](x) : F[1](x)}</strong></button>`).join('')}</div>
      <p class="small">${s.f === 'schnitt' ? 'Note: 6 ist in Ordnung, ab 7,5 stark, 10 ist perfekt.' : 'Tier antippen für alle Werte.'}</p>`;
  }
  einTier(id) {
    const k = this.k, ges = S.tierWerte(k).find((x) => x.id === id), da = T.tier(k, id); if (!ges) return this.leer(da ? `${esc(da.name)} hat noch kein Spiel im Statistikbuch.` : 'Dazu gibt es keine Werte.');
    const jetzt = S.tierWerte(k, (sa) => sa === k.saison).find((x) => x.id === id), x = this.s.zeit === 'saison' && jetzt ? jetzt : ges, sp = S.buch(k).spiele.map((q) => ({ q, z: q.z.find((y) => y[0] === id) })).filter((y) => y.z), tor = x.par > x.schuss;
    const je = (n) => komma(n / x.sp), saisonen = [...new Set(Object.keys(S.buch(k).tiere[id].s).map((q) => parseInt(q, 10)))].sort((a, b) => b - a);
    const bewerbe = [['L', '📋 Liga'], ['C', `${CL.icon} Champions League`], ['K', '🦖 Krawall']].map(([a, n]) => [n, S.tierWerte(k, (sa, b) => b === a && (x !== jetzt || sa === k.saison)).find((y) => y.id === id)]).filter((y) => y[1]);
    const zeile = (n, y) => `<li><span>${n}</span><small>${y.sp}</small><b>${y.tore}</b><b>${y.vorl}</b><b>${y.par}</b>${noteBild(y.schnitt)}</li>`, kopf = '<li class="kopf"><span></span><small>Sp</small><b>⚽</b><b>🎯</b><b>🧤</b><em class="snote">Note</em></li>';
    if (jetzt) this.nav = reihe('zeit', [['saison', 'Diese Saison'], ['alles', 'Ganze Karriere']], this.s.zeit, 'klein');
    return `<div class="karspiel skopf"><span class="wap gross">${T.ARTEN[ges.art].icon}</span><b class="karkrone">${esc(ges.name)}</b><p>${T.ARTEN[ges.art].name}${da ? `, ${da.alter} Jahre · Stärke ${T.note(da)}` : ', verkauft'}</p></div>
      ${kacheln([[noteBild(x.schnitt), 'Note'], [x.sp, 'Spiele'], [x.mvp, 'Tier des Spiels'], [x.tore, 'Tore'], [x.vorl, 'Vorlagen'], [tor ? x.zu : je(x.tore), tor ? 'zu null' : 'Tore je Spiel']])}
      <ul class="srek"><li><small>Schüsse</small><span>${x.aufs} aufs Tor (${proz(x.aufs, x.schuss)})</span><b>${x.schuss}</b></li>${x.xsp && !tor ? `<li><small>xG</small><span>${x.xtore} ${x.xtore === 1 ? 'Tor' : 'Tore'} daraus (${plus(x.xtore - x.xg)})</span><b>${komma(x.xg)}</b></li>` : ''}${x.xtw ? `<li><small>Verhinderte Tore</small><span>${komma(x.xgg)} erwartet, ${x.xgt} bekommen</span><b>${plus(x.xgg - x.xgt)}</b></li>` : ''}<li><small>Pässe</small><span>${x.an} angekommen (${proz(x.an, x.pass)})</span><b>${x.pass}</b></li><li><small>Paraden</small><span>${x.par || x.geg ? `${proz(x.par, x.par + x.geg)} gehalten` : ''}</span><b>${x.par}</b></li><li><small>Ballgewinne</small><span>${je(x.gew)} je Spiel</span><b>${x.gew}</b></li><li><small>Laufweg</small><span>${Math.round(x.meter / x.sp)} m je Spiel</span><b>${komma(x.meter / 1000)} km</b></li><li><small>Schnellster Lauf</small><span></span><b>${kmh(x.top)}</b></li><li><small>Härtester Schuss</small><span></span><b>${kmh(x.hart)}</b></li></ul>
      ${sp.length > 1 ? `<h3>Noten <small>letzte ${Math.min(12, sp.length)} Spiele</small></h3><div class="snoten">${sp.slice(-12).map(({ z }) => `<span><i class="${noteArt(z[1] / 10)}" style="height:${Math.round((z[1] / 10 - 2) * 9)}px"></i><small>${komma(z[1] / 10)}</small></span>`).join('')}</div>` : ''}
      ${bewerbe.length > 1 ? `<h3>Nach Bewerb</h3><ol class="kartab stab zwei">${kopf}${bewerbe.map(([n, y]) => zeile(n, y)).join('')}</ol>` : ''}
      <h3>Nach Saison</h3><ol class="kartab stab zwei">${kopf}${saisonen.map((sa) => zeile(`Saison ${sa}`, S.tierWerte(k, (q) => q === sa).find((y) => y.id === id))).join('')}</ol>`;
  }

  besteTorhueter() {
    const l = S.torwartWerte(this.k); if (!l.length) return ''; const min = Math.ceil(Math.max(...l.map((x) => x.tw)) / 3), z = (n, li, zeig) => (li.length ? `<li><small>${n}</small><span>${li.slice(0, 3).map((x) => `<button class="slink" data-act="kar" data-k="st" data-id="r=tier|t=${x.id}">${x.art ? T.ARTEN[x.art].icon : ''} ${esc(x.name)} <b>${zeig(x)}</b></button>`).join('')}</span></li>` : '');
    return z('Torhüter, Gegentore je Spiel', l.filter((x) => x.tw >= min).sort((a, b) => a.geg / a.tw - b.geg / b.tw), (x) => komma(x.geg / x.tw)) + z('Zu null', l.filter((x) => x.zu).sort((a, b) => b.zu - a.zu), (x) => x.zu) + z('Paraden', l.filter((x) => x.par).sort((a, b) => b.par - a.par), (x) => x.par);
  }
  // ---------- Vereinschronik ----------
  chronik() {
    const k = this.k, st = S.buch(k), c = st.chronik.slice().reverse(), r = st.rek, alle = S.tierWerte(k), ges = k.bilanz[0] + k.bilanz[1] + k.bilanz[2];
    const best = (n, wert, zeig = wert) => { const l = alle.filter((x) => wert(x) > 0).sort((a, b) => wert(b) - wert(a)).slice(0, 3); return l.length ? `<li><small>${n}</small><span>${l.map((x) => `<button class="slink" data-act="kar" data-k="st" data-id="r=tier|t=${x.id}">${T.ARTEN[x.art].icon} ${esc(x.name)} <b>${zeig(x)}</b></button>`).join('')}</span></li>` : ''; };
    const rek = (n, x, wert) => (x ? `<li><small>${n}</small><span>${x.wer ? `${T.ARTEN[x.art].icon} ${esc(x.wer)}, ` : ''}${x.e[0]}:${x.e[1]} gegen ${this.vknopf(x.g)}</span><b>${wert ? wert(x) : ''}</b></li>` : ''), lauf = r.lauf;
    const ew = S.ewigeTabelle(k), TITEL = { liga0: LIGEN[0], liga1: LIGEN[1], liga2: LIGEN[2], cl: CL }, tz = Object.entries(TITEL).map(([id, x]) => [x, k.titel.filter((t) => t.was === id)]).filter((x) => x[1].length);
    return `${kacheln([[ges, 'Spiele'], [k.bilanz[0], 'Siege'], [proz(k.bilanz[0], ges), 'gewonnen'], [k.titel.length, 'Titel'], [k.saison, 'Saisonen'], [lauf ? lauf.sMax : 0, 'Siege in Folge']])}
      <h3>Pokalschrank</h3>${tz.length ? `<ul class="srek">${tz.map(([x, l]) => `<li><small>${x.icon} ${x.name}</small><span>Saison ${l.map((t) => t.saison).join(', ')}</span><b>${l.length}×</b></li>`).join('')}</ul>` : this.leer('Noch leer. Das ändert sich!')}
      <h3>Alle Saisonen</h3>${c.length ? `<ul class="srek schmal">${c.map((x) => `<li><small>Saison ${x.sa}</small><span>${LIGEN[x.l].icon} ${LIGEN[x.l].name}${x.cl ? `<br>${CL.icon} ${x.cl[0] === 'sieg' ? 'gewonnen!' : 'dabei'}` : ''}${x.tj[x.l] ? `<br>⚽ ${K.wappen(k, x.tj[x.l][1])} ${esc(x.tj[x.l][0])}, ${x.tj[x.l][2]} Tore` : ''}</span><b>${x.p}. Platz</b></li>`).join('')}</ul>` : this.leer(`Nach Saison ${k.saison} steht hier der erste Eintrag.`)}
      ${alle.length ? `<h3>Ewige Bestenliste</h3><ul class="srek best">${best('Tore', (x) => x.tore)}${best('Vorlagen', (x) => x.vorl)}${best('Spiele', (x) => x.sp)}${best('Tier des Spiels', (x) => x.mvp)}${this.besteTorhueter()}</ul>` : ''}
      ${r.torreich ? `<h3>Vereinsrekorde</h3><ul class="srek">${rek('Höchster Sieg', r.sieg)}${rek('Höchste Niederlage', r.niederlage)}${rek('Meiste Tore', r.torreich)}${rek('Tore eines Tiers', r.tore, (x) => x.wert)}${rek('Paraden', r.paraden, (x) => x.wert)}${rek('Härtester Schuss', r.hart, (x) => `${x.wert}\u00a0km/h`)}${rek('Schnellster Lauf', r.top, (x) => `${Math.round(x.wert)}\u00a0km/h`)}${lauf ? `<li><small>Ungeschlagen</small><span>jetzt ${lauf.u}</span><b>${lauf.uMax}</b></li>` : ''}</ul>` : ''}
      <h3>Letzte Spiele</h3>${st.spiele.length ? `<ul class="sspiele kurz">${st.spiele.slice(-10).reverse().map((x) => this.buchzeile(x)).join('')}</ul>` : this.leer('Ab dem nächsten Spiel wird mitgeschrieben.')}
      <h3>Ewige Tabelle <small>alle Ligen</small></h3><ol class="kartab stab"><li class="kopf"><i></i><span>Verein</span><small>S</small><small>N</small><small class="t">Tore</small><b>Pkt</b></li>${ew.map((z, i) => ({ z, i })).filter(({ z, i }) => i < 10 || z.id === ICH).map(({ z, i }) => `<li class="${z.id === ICH ? 'ich' : ''}"><i>${i + 1}</i><span>${this.vknopf(z.id)}</span><small>${z.s}</small><small>${z.n}</small><small class="t">${z.tore}:${z.gegen}</small><b>${z.pkt}</b></li>`).join('')}</ol>`;
  }

  // ---------- Spielbericht nach dem Abpfiff ----------
  bericht(e) {
    const x = e.buch; if (!x) return ''; const k = this.k, [a, b] = x.tm, q = (l) => (l[3] ? Math.round(100 * l[2] / l[3]) : null), w = (x, e) => (x === null ? '–' : `${x}${e}`);
    const z = (n, p, r, einheit = '', zeig = (v) => w(v, einheit)) => { const s = p + r || 1; return `<li><b>${zeig(p)}</b><small>${n}</small><b>${zeig(r)}</b><span><i style="flex-grow:${p / s}"></i><i class="er" style="flex-grow:${r / s}"></i></span></li>`; };
    return `<h3>Spielbericht</h3><ul class="sbericht">${z('Schüsse', a[0], b[0])}${z('Aufs Tor', a[1], b[1])}${x.xg ? z('xG', x.xg[0] / 100, x.xg[1] / 100, '', (v) => komma(v)) : ''}${z('Ballbesitz', a[5], b[5], '\u00a0%')}${z('Passquote', q(a), q(b), '\u00a0%')}${z('Ballgewinne', a[4], b[4])}</ul>${x.xg ? '<p class="small">xG: So viele Tore waren bei diesen Chancen zu erwarten.</p>' : ''}
      <h3>Noten</h3><div class="stiere">${x.z.map(([id, note, tore, vorl, par]) => { const t = T.tier(k, id); return t ? `<div><span class="fi">${T.ARTEN[t.art].icon}</span><span class="tn"><b>${esc(t.name)}${id === x.b ? ' 👑' : ''}</b><small>${[tore ? `${tore} ${tore === 1 ? 'Tor' : 'Tore'}` : '', vorl ? `${vorl} ${vorl === 1 ? 'Vorlage' : 'Vorlagen'}` : '', par ? `${par} ${par === 1 ? 'Parade' : 'Paraden'}` : ''].filter(Boolean).join(', ') || (id === x.b ? 'Tier des Spiels' : 'fleißig gelaufen')}</small></span><strong>${noteBild(note / 10)}</strong></div>` : ''; }).join('')}</div>`;
  }
  // Wer hat vorgelegt? i = Nummer des Tors in der Torfolge
  vorlage(e, i) { const f = e.buch && e.buch.f[i], t = f && f[4] ? (f[1] ? S.gegnerKader(this.k, e.spiel.gegner)[f[4] - 1] : T.tier(this.k, f[4])) : null; const l = [t ? `Vorlage ${esc(t.name)}` : '', f && f[5] ? `Chance ${Math.max(1, Math.min(99, f[5]))}\u00a0%` : ''].filter(Boolean); return l.length ? ` <small class="svor">${l.map((x) => `<span>${x}</span>`).join(' ')}</small>` : ''; }
}
const spieleZuNull = (b, id) => S.spieleVon(b, id).filter((x) => S.sicht(x.s, id).gegen === 0).length;
