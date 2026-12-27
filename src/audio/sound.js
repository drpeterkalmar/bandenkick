// Ton (Peter 23.12.2026: „Bei Bandenkick wird es Zeit für einen guten Sound … abwechslungsreiche Soundeffekte“). Bis 0.23.1 stumm, weil der
// alte, zur Laufzeit gerechnete Ton am iPhone „brutzelte“ (03.10.). Deshalb jetzt: nur fertige Aufnahmen, kein Synthesizer, ein einziger
// AudioContext in der Abtastrate des Geräts, begrenzte Stimmenzahl, alles über einen Begrenzer. Quellen: LICENSES.md.
// Der Kontext entsteht erst beim ersten Tippen. Regler und Schalter: Pause-Menü (Musik, Geräusche, Lied), ?ton=0 = ganz stumm.
import { LIEDER, EFFEKTE } from './tonliste.js';

const MARKE = 0.1;           // s: Klick am Anfang von effekte.mp3, gleicht den je Browser verschiedenen MP3-Vorlauf aus
const STIMMEN = 18, MUSIK = 0.34, FX = 0.8, RAND = 0.2;
// Peter 27.12.2026: „Bitte Lautstärke regler“ – Musik und Geräusche getrennt, 0–100 %. NORMAL = Lautstärke bis 0.36.0; quadratisch, damit der
// Regler gleichmäßig wirkt (100 % = rund doppelte, 35 % = ein Viertel der bisherigen Verstärkung). Der Begrenzer am Ausgang bleibt.
export const NORMAL = 70;
export const pegel = (p) => (p / NORMAL) ** 2;
const G = { // Gruppen: aus jeder Gruppe zufällig, nie zweimal hintereinander dieselbe Aufnahme
  kick: ['kick1', 'kick2', 'kick3', 'kick4', 'kick5', 'kick6'], boden: ['boden1', 'boden2', 'boden3', 'boden4'], zaun: ['zaun1', 'zaun2', 'zaun3', 'zaun4'],
  pfosten: ['pfosten1', 'pfosten2'], fang: ['fang1', 'fang2', 'fang3', 'fang4'],
  wusch: ['wusch1', 'wusch2'], jubel: ['jubel1', 'jubel2', 'jubel3', 'jubel4'], ooh: ['ooh1', 'ooh2', 'ooh3'], knall: ['knall3', 'knall4'], horn: ['horn1', 'horn2'],
};
const klemm = (x, a, b) => Math.min(b, Math.max(a, x));

export class Sound {
  constructor({ an = true, speicher = null } = {}) {
    this.an = an; this.sp = speicher; this.ctx = null; this.buf = null; this.stimmen = []; this.zuletzt = {}; this.sperre = {}; this.zahl = {};
    this.musikAn = this.lies('bk_musik') !== '0'; this.fxAn = this.lies('bk_effekte') !== '0';
    this.musikLaut = this.liesLaut('bk_musik_laut'); this.fxLaut = this.liesLaut('bk_effekte_laut'); this.probeBis = 0;
    this.lied = null; this.quelle = null; this.liedNr = -1; this.folge = []; this.wunsch = 0; this.ruhig = false; this.onLied = null; this.fehler = null;
    if (!an || typeof window === 'undefined') return;
    const los = () => this.unlock();
    for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, los, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend().catch(() => {}); else this.ctx.resume().catch(() => {}); });
  }
  lies(k) { try { return this.sp && this.sp.getItem(k); } catch (_) { return null; } }
  liesLaut(k) { const v = parseFloat(this.lies(k)); return v > 0 && v <= 100 ? v : NORMAL; }
  merk(k, v) { try { if (this.sp) this.sp.setItem(k, v); } catch (_) { /* privat */ } }

  unlock() {
    if (!this.an || (!this.musikAn && !this.fxAn && !this.ctx)) return;
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) { this.an = false; return; }
      const c = this.ctx = new C({ latencyHint: 'interactive' });
      this.aus = c.createDynamicsCompressor(); // Begrenzer: viele laute Stimmen gleichzeitig übersteuern nicht
      this.aus.threshold.value = -8; this.aus.knee.value = 4; this.aus.ratio.value = 14; this.aus.attack.value = 0.003; this.aus.release.value = 0.18;
      this.aus.connect(c.destination);
      this.fx = c.createGain(); this.fx.gain.value = this.fxZiel(); this.fx.connect(this.aus);
      this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 18000;
      this.duck = c.createGain(); this.mus = c.createGain(); this.mus.gain.value = this.musikZiel();
      this.filter.connect(this.duck); this.duck.connect(this.mus); this.mus.connect(this.aus);
      this.ladeEffekte();
      if (this.musikAn) this.naechstesLied();
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
  }
  async hole(name) {
    const r = await fetch(`assets/ton/${name}.mp3`);
    if (!r.ok) throw new Error(`${name} ${r.status}`);
    const a = await r.arrayBuffer();
    return new Promise((ja, nein) => { const p = this.ctx.decodeAudioData(a, ja, nein); if (p && p.catch) p.catch(nein); });
  }
  async ladeEffekte() {
    try {
      const b = await this.hole('effekte'), d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.3);
      let i = 0; while (i < n && Math.abs(d[i]) < 0.3) i++;
      this.start0 = i < n ? i / b.sampleRate : MARKE; this.buf = b;
      this.rauschen();
    } catch (e) { this.fehler = String(e); }
  }
  // Publikum im Hintergrund (Schleife aus der Aufnahme), Lautstärke in tick()
  rauschen() {
    const c = this.ctx, q = c.createBufferSource(), [ab, len] = EFFEKTE.rauschen;
    this.publikum = c.createGain(); this.publikum.gain.value = 0; this.publikum.connect(this.fx);
    q.buffer = this.buf; q.loop = true; q.loopStart = this.start0 + ab; q.loopEnd = this.start0 + ab + len; q.connect(this.publikum); q.start(0, q.loopStart);
  }

  // name = Aufnahme oder Gruppe. vol 0..2, rate Tonhöhe, pan −1..1, warte s, abstand = kürzester Abstand derselben Art in s
  spiel(name, vol = 1, { rate = 1, pan = 0, warte = 0, abstand = 0.05, streu = 0.08 } = {}) {
    const c = this.ctx;
    if (!c || !this.buf || !this.fxAn || c.state !== 'running' || !(vol > 0.02)) return null;
    const t = c.currentTime;
    if (this.sperre[name] > t) return null;
    this.sperre[name] = t + abstand;
    let id = name; const L = G[name];
    if (L) { let i = Math.floor(Math.random() * L.length); if (L[i] === this.zuletzt[name]) i = (i + 1) % L.length; id = this.zuletzt[name] = L[i]; }
    const [ab, len] = EFFEKTE[id];
    if (this.stimmen.length >= STIMMEN) { const s = this.stimmen.shift(); s.g.gain.setTargetAtTime(0, t, 0.015); try { s.q.stop(t + 0.08); } catch (_) { /* schon aus */ } }
    const q = c.createBufferSource(), g = c.createGain(), s = { q, g, id };
    q.buffer = this.buf; q.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * streu); g.gain.value = vol; q.connect(g);
    let p = null; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = klemm(pan, -1, 1) * 0.55; g.connect(p); p.connect(this.fx); } else g.connect(this.fx);
    q.onended = () => { const i = this.stimmen.indexOf(s); if (i >= 0) this.stimmen.splice(i, 1); q.disconnect(); g.disconnect(); if (p) p.disconnect(); };
    q.start(t + warte, this.start0 + ab, len); this.stimmen.push(s); this.zahl[id] = (this.zahl[id] || 0) + 1;
    return s;
  }
  // Musik kurz leiser (Tor, Pfiff)
  leiser(auf = 0.35, s = 1.2) {
    if (!this.ctx) return;
    const g = this.duck.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(auf, t, 0.03); g.setTargetAtTime(1, t + s, 0.5);
  }

  // Torexplosion: Größe wie im Bild (src/sim/torwucht.js), je größer, desto tiefer, länger und mit Nachknallern
  knall(gross, pan = 0, vol = 1) {
    const v = vol * klemm(0.35 + 0.35 * gross, 0.4, 1.35);
    this.spiel('knall1', v, { rate: klemm(1.25 - 0.22 * gross, 0.6, 1.2), pan, abstand: 0.3 });
    if (gross >= 1) this.spiel('splitter2', 0.3 * vol, { pan, abstand: 0.3 });
    if (gross >= 1.2) this.spiel('knall2', v * 0.8, { rate: klemm(1.2 - 0.15 * gross, 0.7, 1), pan, abstand: 0.3 });
    if (gross >= 2) for (let i = 0; i < 4; i++) this.spiel('knall', 0.5 * vol, { warte: 0.35 + i * 0.28 + Math.random() * 0.12, pan: Math.random() * 2 - 1, abstand: 0, streu: 0.2 });
    if (gross >= 4) { this.spiel('knall2', 1.2 * vol, { rate: 0.5, pan, warte: 0.12, abstand: 0 }); this.spiel('splitter2', 0.5 * vol, { rate: 0.7, pan, warte: 0.5, abstand: 0 }); } // Peter 25.12.: Goldener Ball grollt nach
    if (gross >= 6) { this.spiel('knall2', 1.3 * vol, { rate: 0.4, pan, warte: 0.3, abstand: 0 }); for (let i = 0; i < 3; i++) this.spiel('knall1', 0.8 * vol, { rate: 0.6, warte: 0.55 + i * 0.35, pan: Math.random() * 1.6 - 0.8, abstand: 0 }); } // Peter 25.12. abends: 2. Halbzeit und Goldener Ball noch größer
    this.leiser(gross >= 2 ? 0.12 : 0.35, gross >= 2 ? 2.4 : 1);
  }

  event(e, game) {
    if (!this.ctx || !this.buf) return;
    const hx = game.cage ? game.cage.hx : 12, b = game.ball, pl = e.player >= 0 ? game.players[e.player] : null;
    const pan = (e.x ?? (pl ? pl.x : b ? b.p.x : 0)) / hx, v = e.speed || 0, o = { pan }, ich = e.team === undefined || game.human < 0 || e.team === game.players[game.human].team;
    switch (e.type) {
      case 'kick': {
        const s = klemm(v / 30, 0, 1); this.spiel('kick', 0.3 + 0.85 * s, { pan, rate: 1.18 - 0.35 * s });
        if (v > 24) { this.spiel('knall1', 0.16 + 0.2 * s, { pan, rate: 1.5 }); this.spiel('wusch1', 0.35, { pan, warte: 0.04, abstand: 0.4 }); }
        break;
      }
      case 'throw': case 'punt': this.spiel('wusch2', 0.4, o); break;
      case 'control': case 'touch': this.spiel('kick', 0.13, { pan, rate: 1.35, abstand: 0.12 }); break;
      case 'ground': if (v > 2) this.spiel('boden', klemm(v / 14, 0.1, 0.7), { pan, abstand: 0.09 }); break;
      case 'board': if (v > 2) { this.spiel('kick', klemm(v / 26, 0.12, 0.8), { pan, rate: 0.72 }); if (v > 7) this.spiel('zaun', klemm(v / 34, 0.1, 0.75), { pan, abstand: 0.12 }); } break;
      case 'net': this.spiel(Math.abs(pan) > 0.96 ? 'netz' : 'zaun', klemm(v / 30, 0.12, 0.8), { pan, abstand: 0.15 }); break;
      case 'post': this.spiel('pfosten', klemm(v / 18, 0.25, 1), o); if (v > 10) this.spiel('ooh', 0.55, { warte: 0.15, abstand: 2 }); break;
      // Peter 27.12.: „dieses Geräusch das klingt wie ein Baby Quietschspielzeug … Bitte entfernen“ – kein Quietschen bei Treffer, Rempler, Foul
      case 'body': case 'block': this.spiel('kick', klemm(v / 34, 0.1, 0.5), { pan, rate: 0.85 }); break;
      case 'tackle': if (e.phase === 'start') this.spiel('gleiten', 0.4, { pan, abstand: 0.3 }); else if (e.result === 'ball') this.spiel('kick', 0.6, { pan, rate: 0.9 });
        else { this.spiel('sturz', 0.6, o); if (e.result === 'player') this.spiel('autsch', 0.3, { warte: 0.1, abstand: 5 }); } break;
      case 'stolpern': this.spiel('boing', 0.5, o); this.spiel('sturz', 0.5, { pan, warte: 0.2 }); break;
      case 'dive': this.spiel('wusch2', 0.45, o); this.spiel('sturz', 0.4, { pan, warte: 0.42 }); break;
      case 'catch': this.spiel('fang', klemm(v / 20, 0.35, 1), o); break;
      case 'parry': this.spiel('fang', klemm(v / 18, 0.45, 1), { pan, rate: 0.85 }); if (v > 13) this.spiel('ooh', 0.55, { warte: 0.12, abstand: 2 }); break;
      case 'glanzparade': this.spiel('jubel', 0.4, { warte: 0.2, abstand: 3 }); break;
      case 'skill': this.spiel(e.ok ? 'wusch' : 'kratz', e.ok ? 0.45 : 0.35, { pan, abstand: 0.3 }); break;
      case 'rabona': case 'airstart': this.spiel('wusch', 0.4, { pan, abstand: 0.4 }); break;
      case 'lupfer': case 'jongl': this.spiel('boing', 0.3, { pan, abstand: 0.4 }); break;
      case 'comic': this.spiel('knall', 0.55, o); this.spiel('ooh', 0.5, { warte: 0.1, abstand: 2 }); break;
      case 'perfektpass': if (e.human) this.spiel('wusch1', 0.35, { pan, rate: 1.3 }); break;
      case 'stern': this.spiel('boing', 0.35, { rate: 1.3 }); break;
      case 'sterngeholt': this.spiel('splitter1', 0.35, { pan, rate: 1.4 }); this.spiel('troete', 0.35); break;
      case 'regel': this.spiel(e.id === 'gold' ? 'wirbel' : 'horn1', 0.5, { abstand: 1 }); break;
      case 'goal': this.tor(e, ich); break;
      case 'out': this.spiel('schade', 0.3, { abstand: 3 }); break;
      case 'restart': if (e.mode === 'kickoff') this.spiel('pfiff', 0.55, { streu: 0.02, abstand: 0.5 }); break;
      case 'halftime': this.pfiffe(2); this.spiel('gesang', 0.45, { warte: 1.6 }); break;
      case 'golden': this.spiel('wirbel', 0.7); this.spiel('arena', 0.4, { warte: 1.4 }); this.lade(LIEDER.findIndex((l) => l.id === 'victory')); break;
      case 'end': this.pfiffe(3); this.spiel('jubel', 0.9, { warte: 1.4, abstand: 0 }); this.spiel('gesang', 0.5, { warte: 3.2 }); break;
      case 'penalty_start': this.spiel('gesang', 0.45); break;
      case 'penalty_versuch': this.spiel('wirbel', 0.45, { streu: 0.02 }); break;
      case 'penalty_frei': this.spiel('pfiff', 0.5, { streu: 0.02 }); break;
      case 'penalty_ergebnis': this.spiel(e.tor ? 'jubel' : 'ooh', 0.8, { warte: 0.1 }); break;
      case 'challenge': this.spiel(e.ok ? 'troete' : 'schade', 0.35, { abstand: 0.5 }); break;
      case 'challengeEnd': this.spiel('jubel', 0.7); break;
      default:
    }
  }
  pfiffe(n) { for (let i = 0; i < n; i++) this.spiel(i === n - 1 ? 'pfifflang' : 'pfiff', 0.6, { warte: i * 0.42, abstand: 0, streu: 0.02 }); this.leiser(0.3, 1.5); }
  tor(e, ich) {
    if (e.challenge) return;
    const gold = e.golden || (e.gruende || []).includes('gold');
    this.spiel('jubel', ich ? 1 : 0.55, { warte: 0.15, abstand: 0.5 });
    if (!ich) this.spiel('schade', 0.5, { warte: 0.1 });
    if (e.fuehrung || gold) { this.spiel('arena', 0.75, { warte: 0.25, streu: 0.02 }); this.spiel('jubel', 0.8, { warte: 0.9, abstand: 0 }); } else if (ich) this.spiel(Math.random() < 0.5 ? 'horn' : 'troete', 0.4, { warte: 0.5 });
  }

  // je Bild: Publikum wird lauter, wenn der Ball vors Tor kommt und je länger das Spiel dauert; Pause/Wiederholung: Musik gedämpft
  tick(dt, game, spielt, wdh) {
    const c = this.ctx; if (!c) return;
    this.takt = (this.takt || 0) + dt; if (this.takt < 0.2) return; this.takt = 0;
    const ruhig = (!spielt || wdh) && c.currentTime >= this.probeBis; // am Regler: Musik ungedämpft, so laut wie im Spiel
    if (ruhig !== this.ruhig) { this.ruhig = ruhig; this.filter.frequency.setTargetAtTime(ruhig ? 750 : 18000, c.currentTime, 0.12); }
    if (!this.publikum) return;
    const R = game.match && game.rules, nah = R ? klemm(Math.abs(game.ball.p.x) / game.cage.hx * 1.6 - 0.6, 0, 1) : 0, z = R ? klemm(R.clock / (2 * R.halfLen), 0, 1) : 0;
    this.publikum.gain.setTargetAtTime(!spielt ? 0.05 : R ? 0.22 + 0.4 * nah + 0.25 * z : 0.06, c.currentTime, 0.6);
  }

  // ---- Musik: gemischte Reihenfolge ohne Wiederholung, jedes Lied zwei Durchläufe, dann weich ins nächste
  naechstesLied() {
    if (!this.folge.length) { this.folge = LIEDER.map((_, i) => i).filter((i) => LIEDER[i].id !== 'victory' && i !== this.liedNr); for (let i = this.folge.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.folge[i], this.folge[j]] = [this.folge[j], this.folge[i]]; } }
    return this.lade(this.folge.shift());
  }
  async lade(nr) {
    if (!this.ctx || !LIEDER[nr] || !this.musikAn) return;
    const w = ++this.wunsch, L = LIEDER[nr], c = this.ctx;
    let b; try { b = await this.hole(L.id); } catch (e) { this.fehler = String(e); if (w === this.wunsch) this.spaeter(20); return; }
    if (w !== this.wunsch || !this.musikAn) return;
    this.stopp();
    const q = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.05;
    q.buffer = b; q.loop = true; q.loopStart = RAND; q.loopEnd = RAND + L.len; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.8);
    q.connect(g); g.connect(this.filter); q.start(t, RAND); this.quelle = { q, g }; this.liedNr = nr; this.lied = L;
    this.endeT = t + 2 * L.len; this.spaeter(2 * L.len);
    if (this.onLied) this.onLied(L);
  }
  spaeter(s) { clearTimeout(this.uhr); this.uhr = setTimeout(() => { if (!this.musikAn || !this.ctx) return; const rest = this.ctx.state === 'running' ? (this.endeT || 0) - this.ctx.currentTime : 10; if (rest > 1) this.spaeter(rest); else this.naechstesLied(); }, s * 1000); }
  stopp() { const a = this.quelle; if (!a) return; this.quelle = null; const t = this.ctx.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, 0.25); a.q.onended = () => { a.q.disconnect(); a.g.disconnect(); a.q.buffer = null; }; a.q.stop(t + 1.5); }
  musik(an) {
    this.musikAn = an; this.merk('bk_musik', an ? '1' : '0'); this.unlock(); if (!this.ctx) return;
    this.mus.gain.setTargetAtTime(this.musikZiel(), this.ctx.currentTime, 0.05);
    if (!an) { this.wunsch++; clearTimeout(this.uhr); this.stopp(); this.lied = null; } else if (!this.quelle) this.naechstesLied();
  }
  effekte(an) { this.fxAn = an; this.merk('bk_effekte', an ? '1' : '0'); this.unlock(); if (this.ctx) this.fx.gain.setTargetAtTime(this.fxZiel(), this.ctx.currentTime, 0.03); }
  musikZiel() { return this.musikAn ? MUSIK * pegel(this.musikLaut) : 0; }
  fxZiel() { return this.fxAn ? FX * pegel(this.fxLaut) : 0; }
  // Regler (art 'musik' | 'effekte', p 0–100). 0 = aus; die letzte Lautstärke bleibt gemerkt, Wiedereinschalten holt sie zurück
  laut(art, p) {
    p = Math.round(klemm(+p || 0, 0, 100)); const mus = art === 'musik';
    if (p > 0) { if (mus) this.musikLaut = p; else this.fxLaut = p; this.merk(mus ? 'bk_musik_laut' : 'bk_effekte_laut', String(p)); }
    if ((p > 0) !== (mus ? this.musikAn : this.fxAn)) { if (mus) this.musik(p > 0); else this.effekte(p > 0); }
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (mus) { this.mus.gain.setTargetAtTime(this.musikZiel(), t, 0.03); this.probeBis = t + 2; this.takt = 1; } else { this.fx.gain.setTargetAtTime(this.fxZiel(), t, 0.02); this.spiel('kick', 0.9, { abstand: 0.28 }); } // Hörprobe
  }
  // bis auf 0 gezogen: beim Wiedereinschalten gilt die Lautstärke von vor dem Ziehen (p), nicht der letzte Zwischenwert
  lautMerken(art, p) { if (!(p > 0)) return; const mus = art === 'musik'; if (mus) this.musikLaut = p; else this.fxLaut = p; this.merk(mus ? 'bk_musik_laut' : 'bk_effekte_laut', String(p)); }
  lautZeigen(art) { return art === 'musik' ? (this.musikAn ? this.musikLaut : 0) : this.fxAn ? this.fxLaut : 0; }
  zustand() { return { an: this.an, ctx: this.ctx ? this.ctx.state : null, bereit: !!this.buf, lied: this.lied && this.lied.id, stimmen: this.stimmen.length, zahl: { ...this.zahl }, fehler: this.fehler, start0: this.start0 }; }
}
