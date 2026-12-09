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
export const TECH_BONUS = { fallrueck: 60, seitfall: 50, flugkopf: 45, volley: 35, dropkick: 25, innenrist: 20, aussenrist: 25, ferse: 30 };
export const torWert = (kmh, tech) => (kmh || 0) + (TECH_BONUS[tech] || 0);
// Rang: Wert; Eigentore hinter allen anderen Toren, Szenen ohne Tor (Parade, Pfosten) hinter allen Toren
export const hlRang = (x) => x.wert - (x.szene ? 2000 : x.own ? 1000 : 0);
const rang = hlRang;
// Titel der Szenen ohne Tor (H4)
export const SZENE_TITEL = { parade: '🧤 GLANZPARADE', pfosten: '💥 PFOSTEN' };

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
export function highlightFolge(liste, art, { halb = 2, ende = 3 } = {}) {
  const titelSzene = (x) => SZENE_TITEL[x.szene] || '⭐ HIGHLIGHT';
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

// Kopie der Aufzeichnung (ReplayRecorder) für einen Clip: eigener Puffer, gleiche Methoden
export const recKopie = (r) => Object.assign(Object.create(Object.getPrototypeOf(r)), r, { buf: r.buf.slice(), tAbs: r.tAbs.slice(), events: r.events.map((x) => ({ ...x })) });
// Speicher eines Clips in Byte (Puffer der Aufzeichnung; Ereignisse grob je 160 Byte)
export const clipBytes = (x) => (x && x.rec ? x.rec.buf.byteLength + x.rec.tAbs.byteLength + x.rec.events.length * 160 : 0);
