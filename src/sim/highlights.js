// Highlights (Peter 13.11.: „Spiel zur Halbzeit und nach Abpfiff die schönsten Tore ab“; 22.11. sinngemäß: zur Halbzeit und am
// Spielende alle Wiederholungen, als normale Wiederholung, wenn die Fan-Cam abgewählt ist; 09.12.: „Und mehr Highlights. Und jedes
// Tor als replay verfügbar machen“). Ohne DOM/Three – Node-Tests: tests/node/highlights.test.mjs, tests/node/torliste.test.mjs
//  - Clip-Speicher (merkeClip): je Tor des Spiels (auch Gegentore und Eigentore) eine Kopie der Aufzeichnung (recKopie, ≈ 1 MB je
//    Clip) mit wert (km/h + Technik-Bonus wie n6 „Tor des Spiels“) und Halbzeit; höchstens hlSpeicher Clips, darüber fällt das
//    rangniedrigste heraus. Eigentore rangieren hinter allen anderen Toren, Szenen ohne Tor hinter allen Toren.
//    hlSpeicher = 0: wie bis 08.12. je Halbzeit nur die besten PRO_HALBZEIT (merkeTor).
//  - Highlight-Folge (highlightFolge): zur Halbzeit die besten hlHalb Clips der 1. Halbzeit (bestes zuerst), nach dem Abpfiff die
//    besten hlEnde des Spiels, das beste Tor zuletzt als „Tor des Spiels“ (0 = alle; bis 08.12.: 2 und 3).
//  - Tor-Liste (torListe): je Tor des Spiels (rules.goals, Spielreihenfolge) ein Eintrag mit Spielminute, Stand nach dem Tor,
//    Mannschaft, Schütze, Technik, km/h und dem Clip (solange er gespeichert ist).
export const PRO_HALBZEIT = 3;
export const TECH_BONUS = { fallrueck: 60, seitfall: 50, flugkopf: 45, volley: 35, dropkick: 25, innenrist: 20, aussenrist: 25, ferse: 30, rabona: 40 };
export const torWert = (kmh, tech) => (kmh || 0) + (TECH_BONUS[tech] || 0);
// Rang: Wert; Eigentore hinter allen anderen Toren, Szenen ohne Tor (Parade, Pfosten) hinter allen Toren
export const hlRang = (x) => x.wert - (x.szene ? 2000 : x.own ? 1000 : 0);
const rang = hlRang;
// Titel der Szenen ohne Tor (H4)
export const SZENE_TITEL = { parade: '🧤 GLANZPARADE', pfosten: '💥 PFOSTEN' };
// Peter 26.12.: mehrere Paraden bzw. Pfostentreffer hintereinander = ein Clip (goal.serie = [{szene, t, kmh, player}…])
export function serienText(serie) {
  const p = serie.filter((x) => x.szene === 'parade').length, q = serie.length - p;
  return [p ? (p > 1 ? `${p} Paraden` : 'Parade') : '', q ? (q > 1 ? `${q}× Pfosten` : 'Pfosten') : ''].filter(Boolean).join(' + ');
}
export function serienTitel(serie) {
  const p = serie.filter((x) => x.szene === 'parade').length, q = serie.length - p;
  if (!q && p === 2) return '🧤🧤 DOPPELPARADE';
  if (!q && p === 3) return '🧤🧤🧤 DREIFACHPARADE';
  return `${p ? '🧤' : ''}${q ? '💥' : ''} ${serienText(serie).toUpperCase()}`;
}
const alsSerie = (x) => (x.goal && x.goal.serie ? serienTitel(x.goal.serie) : '');
export const GLANZ_KMH = 50; // darunter heißt sie schlicht „PARADE“ (Peter 23.12.: alle Paraden, ab hlParadeKmh)

// alt (bis 08.12., hlSpeicher = 0): Tor eintragen (x: {wert, halbzeit, own, ...}); behält je Halbzeit die besten n (Reihenfolge der
// Liste: nach Tor-Zeit)
export function merkeTor(liste, x, n = PRO_HALBZEIT) {
  liste.push(x);
  const h = liste.filter((y) => y.halbzeit === x.halbzeit);
  if (h.length > n) {
    const raus = h.reduce((a, b) => (rang(b) < rang(a) ? b : a));
    liste.splice(liste.indexOf(raus), 1);
  }
  return liste;
}

// Clip eintragen (Reihenfolge der Liste: nach Zeit); höchstens max Clips im Spiel, darüber fällt das rangniedrigste heraus (bei
// gleichem Rang das ältere). Rückgabe: der herausgefallene Eintrag (auch x selbst) oder null – der Aufrufer gibt ihn frei.
// max ≤ 0: alte Regel (je Halbzeit die besten PRO_HALBZEIT)
export function merkeClip(liste, x, max = 12) {
  if (!(max > 0)) {
    const vor = new Set(liste);
    merkeTor(liste, x);
    if (!liste.includes(x)) return x;
    for (const y of vor) if (!liste.includes(y)) return y;
    return null;
  }
  liste.push(x);
  if (liste.length <= max) return null;
  const raus = liste.reduce((a, b) => (rang(b) < rang(a) ? b : a));
  liste.splice(liste.indexOf(raus), 1);
  return raus;
}

// die schönsten max Einträge (halbzeit: nur diese Halbzeit, sonst alle; max ≤ 0 = alle), nach Rang absteigend
export function besteTore(liste, max, halbzeit = 0) {
  const b = liste.filter((y) => !halbzeit || y.halbzeit === halbzeit).sort((a, b) => rang(b) - rang(a));
  return max > 0 ? b.slice(0, max) : b;
}
// bestes Tor des Spiels (keine Szene) – Knopf „Tor des Spiels“
export const besterTorClip = (liste) => besteTore(liste.filter((y) => !y.szene), 1)[0] || null;

// Ablauf: Halbzeit höchstens halb (bestes zuerst, „⭐ HALBZEIT-HIGHLIGHTS i/n“); Abpfiff höchstens ende, aufsteigend nach Rang, das
// beste zuletzt als „🏆 TOR DES SPIELS“. 0 = alle gespeicherten. Szenen ohne Tor füllen nur auf (Rang hinter allen Toren) und
// tragen ihren eigenen Titel. Standard der Funktion = Werte bis 08.12. (2 und 3); das Spiel übergibt P.hlHalb / P.hlEnde.
// reihe (Peter 23.12.: „alle Highlights … am besten alle Paraden und Tore“): Tore und Szenen in der Reihenfolge des Spiels, jeder Clip
// mit i/n im Titel; nach dem Abpfiff kommt das beste Tor als Letztes. Eine Höchstzahl wählt weiter nach Rang aus.
export function highlightFolge(liste, art, { halb = 2, ende = 3, reihe = 0 } = {}) {
  if (reihe) {
    const hz = art === 'halbzeit', b = besteTore(liste, hz ? halb : ende, hz ? 1 : 0).sort((x, y) => x.goal.t - y.goal.t);
    const top = hz ? null : besterTorClip(b);
    if (top) { b.splice(b.indexOf(top), 1); b.push(top); }
    return b.map((x, i) => {
      const nr = `${i + 1}/${b.length}`;
      if (x === top) return { x, titel: '🏆 TOR DES SPIELS' };
      if (alsSerie(x)) return { x, titel: `${alsSerie(x)} · ${nr}` };
      if (x.szene) return { x, titel: `${x.szene === 'parade' && x.wert < GLANZ_KMH ? '🧤 PARADE' : SZENE_TITEL[x.szene] || '⭐ HIGHLIGHT'} ${nr}` };
      return { x, titel: `${hz ? '⭐ HALBZEIT-HIGHLIGHTS' : '⭐ HIGHLIGHTS'} ${nr}` };
    });
  }
  const titelSzene = (x) => alsSerie(x) || SZENE_TITEL[x.szene] || '⭐ HIGHLIGHT';
  if (art === 'halbzeit') {
    const b = besteTore(liste, halb, 1);
    return b.map((x, i) => ({ x, titel: x.szene ? titelSzene(x) : `⭐ HALBZEIT-HIGHLIGHTS ${i + 1}/${b.length}` }));
  }
  const b = besteTore(liste, ende).reverse();
  return b.map((x, i) => ({ x, titel: x.szene ? titelSzene(x) : i === b.length - 1 ? '🏆 TOR DES SPIELS' : `⭐ HIGHLIGHTS ${i + 1}/${b.length}` }));
}

// Tor-Liste: goals = rules.goals ({t: gespielte Zeit in s, team, scorer, own, saved, pts}), infos[nr] = {tech, kmh, ownBy} (beim
// Merken des Clips gesammelt, bleibt auch ohne Clip), clips = Clip-Speicher (Einträge mit nr = Index in goals).
// Penalty-Tore (Teil P: eigenes Ereignis, nicht in rules.goals) gehören vorerst nicht hinein; Einträge mit pen/penalty überspringt sie.
export function torListe(goals, infos = [], clips = []) {
  const stand = [0, 0], out = [];
  (goals || []).forEach((g, nr) => {
    if (!g || g.pen || g.penalty || (g.team !== 0 && g.team !== 1)) return;
    stand[g.team] += g.pts || 1;
    const i = infos[nr] || {};
    out.push({ nr, n: out.length + 1, minute: Math.floor(Math.max(0, g.t || 0) / 60) + 1, stand: [stand[0], stand[1]], team: g.team, scorer: g.scorer ?? -1,
      own: !!g.own, pts: g.pts || 1, tech: i.tech || '', kmh: i.kmh || 0, ownBy: i.ownBy ?? -1, clip: clips.find((c) => !c.szene && c.nr === nr) || null });
  });
  return out;
}

// Nummer eines Tor-Ereignisses (goal) in rules.goals: das letzte Tor dieser Mannschaft mit gleichem Eigentor-Kennzeichen – der Clip
// wird EDIT_DELAY s nach dem Tor gemerkt, bis dahin fällt kein weiteres. −1, wenn keins passt.
export function torNummer(goals, e) {
  for (let nr = (goals || []).length - 1; nr >= 0; nr--) if (goals[nr].team === e.team && !!goals[nr].own === !!e.own) return nr;
  return -1;
}
// Angaben eines Tors für die Tor-Liste (bleiben auch ohne Clip): Technik und km/h des Torschusses (Kontakt aus findContact, sonst
// Balltempo beim Tor), bei Eigentoren der Spieler der anderen Mannschaft, der zuletzt am Ball war (sonst −1)
export function torAngaben(e, kontakt, players) {
  const kmh = Math.round((kontakt ? kontakt.speed || e.speed : e.speed || 0) * 3.6);
  const pk = kontakt && kontakt.player >= 0 ? players[kontakt.player] : null;
  return { tech: (kontakt && kontakt.tech) || '', kmh, ownBy: e.own && pk && pk.team !== e.team ? pk.id : -1 };
}

// ---------- H4: Szenen ohne Tor ----------
// Peter 25.12.: gefangene Bälle (catch) sind keine Parade-Szene mehr, nur abgeklatschte (parry); fang = 1 wie bis 0.28
// Szene aus einem Ereignis: starke Parade (parry, mit fang auch catch; der Ball wäre laut seiner Bahn vor der Parade ins Tor gegangen, ab paradeKmh)
// oder Treffer an Pfosten/Latte (post mit tag post/bar, Ball vorher ab pfostenKmh). vor = Ball einen Takt vor dem Ereignis ({p, v}
// aus der Aufzeichnung), cage = Käfig (hx, gw, gH). Rückgabe {szene: 'parade'|'pfosten', kmh, x, latte} oder null.
export function szeneAus(e, vor, cage, { paradeKmh = 50, pfostenKmh = 40, fang = 0 } = {}) {
  if (!e || !vor || !cage) return null;
  const v = vor.v, p = vor.p, kmh = Math.round(Math.hypot(v.x, v.y, v.z) * 3.6);
  if (e.type === 'post') {
    if (e.tag !== 'post' && e.tag !== 'bar') return null;
    return kmh >= pfostenKmh ? { szene: 'pfosten', kmh, x: e.x, latte: e.tag === 'bar' } : null;
  }
  if ((e.type !== 'parry' && !(fang && e.type === 'catch')) || kmh < paradeKmh) return null;
  const side = Math.sign(p.x) || 1, X = side * cage.hx;
  if (v.x * side < 1) return null; // fliegt nicht aufs Tor
  const tt = (X - p.x) / v.x;
  if (tt < 0 || tt > 1.2) return null;
  const y = p.y + v.y * tt - 4.9 * tt * tt, z = p.z + v.z * tt; // Wurfbahn ohne Luft bis zur Torlinie
  return Math.abs(z) < cage.gw && y < cage.gH && y > -0.2 ? { szene: 'parade', kmh, x: p.x } : null;
}
// Angaben eines Szenen-Clips wie ein Tor-Ereignis (für die TV-Wiederholung): t = Zeitpunkt der Szene, scorer = Tormann (Parade) bzw.
// der letzte Schütze vor dem Pfosten (Kick in den 5 s davor), side = Tor der Szene
export function szeneZiel(s, e, tEv, rec, players) {
  let scorer = -1;
  if (s.szene === 'parade') scorer = e.player ?? -1;
  else for (let i = rec.events.length - 1; i >= 0; i--) { const k = rec.events[i]; if (k.t <= tEv + 1e-6 && k.t >= tEv - 5 && (k.type === 'kick' || k.type === 'air')) { scorer = k.player; break; } }
  const pl = scorer >= 0 ? players[scorer] : null;
  return { t: tEv, team: pl ? pl.team : 0, scorer, own: false, saved: false, side: Math.sign(s.x) || 1, speed: s.kmh / 3.6, pts: 0, szene: s.szene };
}

// Szenen ohne Tor im laufenden Spiel einfangen (bis 0.33 hlSzenen in main.js). takt() nach jedem Spieltakt (nach rec.record), faellig()
// danach. Die Kopie entsteht delay s nach der Szene; fällt vorher ein Tor oder kommt die nächste Szene, gleich (ab SZENE_MIN s danach;
// früher zeigt sie der folgende Clip ohnehin im Aufbau). merken(x, ersetzt): x = Clip für merkeClip, ersetzt = früherer Clip, der in x enthalten ist (oder null).
// Serie (P.hlSerie, Peter 26.12.: „Mehrere aufeinanderfolgende Paraden als 1 Highlight“, „Und auch paraden und pfosten“): die nächste Szene
// auf dasselbe Tor verlängert die laufende bzw. ersetzt den schon gemerkten Clip. Tor oder gefangener Ball beendet die Serie.
export const SZENE_MIN = 0.6;
export class SzenenFaenger {
  // weg(x): Clip x wieder entfernen (Tor bald nach der Parade)
  constructor(P, { dt, delay }, merken, weg = null) { this.P = P; this.dt = dt; this.delay = delay; this.merken = merken; this.weg = weg; this.frame = {}; this.reset(); }
  reset() { this.fang = null; this.letzt = null; this.frisch = []; }
  // Peter 27.12.: Tor auf Seite side zur Zeit t – war die letzte Parade dieser Szenen höchstens hlTorT s davor?
  umsonst(teile, side, sideTor, t) { const p = [...teile].reverse().find((y) => y.s.szene === 'parade'); return !!p && side === sideTor && t - p.t <= this.P.hlTorT; }
  // Szenen, an die eine neue auf Seite side zur Zeit t anschließt ({teile, ersetzt}) oder null
  basis(t, side, halbzeit) {
    const P = this.P, y = this.fang || this.letzt;
    return P.hlSerie && y && !y.zu && y.side === side && y.halbzeit === halbzeit && t - y.teile[y.teile.length - 1].t <= P.hlSerieT && t - y.teile[0].t <= P.hlSerieMax ? y : null;
  }
  takt(evs, game, rec) {
    const R = game.rules, P = this.P, t = game.t;
    const fertig = () => { const F = this.fang; if (F && F.game === game && (t - F.tEv >= SZENE_MIN || F.teile.length > 1)) this.speichern(game, rec); this.fang = null; };
    const tor = evs.find((e) => e.type === 'goal');
    if (tor) {
      if (this.weg && P.hlTorT > 0) { // Parade, die doch zum Tor führt: gar nicht erst merken bzw. den schon gemerkten Clip entfernen
        const F = this.fang; if (F && this.umsonst(F.teile, F.side, tor.side, t)) { if (F.ersetzt) this.weg(F.ersetzt); this.fang = null; }
        for (const y of this.frisch) if (y.game === game && this.umsonst(y.teile, y.side, tor.side, t)) this.weg(y.x);
      }
      fertig(); this.letzt = null; this.frisch = []; return;
    }
    if (!R || R.phase !== 'play') return;
    if (R.clock >= 2 * R.halfLen && !R.golden) return; // nach der regulären Spielzeit ohne Golden Goal (Penalty-Schießen) keine Szenen
    for (const e of evs) {
      if (e.type !== 'parry' && e.type !== 'catch' && e.type !== 'post') continue;
      const vor = rec.frameAt(t - this.dt, this.frame); // Ball vor diesem Takt
      const s = szeneAus(e, vor && vor.ball, game.cage, { paradeKmh: P.hlParadeKmh, pfostenKmh: P.hlPfostenKmh, fang: P.hlFang });
      if (e.type === 'catch' && !s) { if (this.fang) this.fang.zu = true; this.letzt = null; continue; } // gefangen: Serie vorbei
      if (!s) continue;
      const tEv = t - this.dt, side = Math.sign(s.x) || 1, teil = { s, e: { ...e }, t: tEv }, B = this.basis(tEv, side, R.half), v = B && B.teile[B.teile.length - 1];
      if (v && v.s.szene === s.szene && tEv - v.t < 0.2) return; // derselbe Ball noch einmal an den Händen bzw. am Pfosten
      if (!B) { if (this.fang && t - this.fang.tEv < SZENE_MIN) return; fertig(); }
      this.fang = { tEv, t: t + this.delay, halbzeit: R.half, side, game, teile: B ? [...B.teile, teil] : [teil], ersetzt: B ? B.ersetzt : null, zu: e.type === 'catch' };
      return;
    }
  }
  faellig(game, rec) { if (this.fang && game.t >= this.fang.t) { if (this.fang.game === game) this.speichern(game, rec); this.fang = null; } }
  speichern(game, rec) {
    const F = this.fang, T = F.teile, h = [...T].reverse().find((y) => y.s.szene === 'parade') || T[T.length - 1]; // Name im Bild: der Tormann, sonst der Schütze
    const kopie = recKopie(rec), goal = szeneZiel(h.s, h.e, F.tEv, kopie, game.players), kmh = Math.max(...T.map((y) => y.s.kmh));
    if (T.length > 1) goal.serie = T.map((y) => ({ szene: y.s.szene, t: y.t, kmh: y.s.kmh, player: y.e.player ?? -1 }));
    const x = { rec: kopie, goal, wert: kmh, game, halbzeit: F.halbzeit, own: false, szene: h.s.szene, nr: -1 };
    this.merken(x, F.ersetzt);
    this.letzt = { teile: T, side: F.side, halbzeit: F.halbzeit, zu: F.zu, ersetzt: x };
    this.frisch = this.frisch.filter((y) => y.x !== F.ersetzt && game.t - y.teile[y.teile.length - 1].t <= this.P.hlTorT); this.frisch.push({ x, teile: T, side: F.side, game });
  }
}

// Kopie der Aufzeichnung (ReplayRecorder) für einen Clip: eigener Puffer, gleiche Methoden
export const recKopie = (r) => Object.assign(Object.create(Object.getPrototypeOf(r)), r, { buf: r.buf.slice(), tAbs: r.tAbs.slice(), events: r.events.map((x) => ({ ...x })) });
// Speicher eines Clips in Byte (Puffer der Aufzeichnung; Ereignisse grob je 160 Byte)
export const clipBytes = (x) => (x && x.rec ? x.rec.buf.byteLength + x.rec.tAbs.byteLength + x.rec.events.length * 160 : 0);
