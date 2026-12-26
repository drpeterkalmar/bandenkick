// Karriere (Peter 26.12.2026): Spielplan, Tabellen, Auf-/Abstieg, Champions League, Training, Speichern. Ohne Spielphysik, läuft in Sekunden.
import * as K from '../../src/karriere/karriere.js';
import { VEREINE, EUROPA, KRAWALL, ICH, vereinVon } from '../../src/karriere/vereine.js';
import { STILE, STUFEN } from '../../src/sim/taktik.js';
import { STADIEN } from '../../src/stadien.js';

let gut = 0, schlecht = 0;
const ok = (n, b, info = '') => { b ? gut++ : schlecht++; console.log(`${b ? '✅' : '❌'} ${n}${info ? ' · ' + info : ''}`); };
const zufall = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

// Daten
const alle = [...VEREINE, ...EUROPA, KRAWALL];
ok('23 Vereine in den Ligen, 7 in der Champions League, Kennungen und Namen eindeutig', VEREINE.length === 23 && EUROPA.length === 7 && new Set(alle.map((x) => x.id)).size === 31 && new Set(alle.map((x) => x.name)).size === 31);
ok('Jeder Verein hat gültigen Stil, gültiges Stadion, Stärke 0–4', alle.every((x) => STILE[x.stil] && STADIEN.some((s) => s.id === x.stadion) && x.staerke >= 0 && x.staerke <= 4));
ok('Alle fünf Stufen und alle sechs Stile kommen vor', STUFEN.every((s) => alle.some((x) => Math.round(x.staerke) === s.id)) && Object.keys(STILE).every((s) => alle.some((x) => x.stil === s)));

// Spielplan
{ const p = K.spielplan(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']), paare = new Set(p.flat().map((x) => x.slice().sort().join()));
  ok('Spielplan: 7 Runden, jeder einmal je Runde, jeder gegen jeden genau einmal', p.length === 7 && p.every((r) => new Set(r.flat()).size === 8) && paare.size === 28 && p.flat().length === 28); }

// Viele ganze Karrieren mit zufälligen Ergebnissen
{ let fehler = [], spiele = 0, auf = 0, ab = 0, clN = 0, clSieg = 0, max = 0, min = 99;
  for (let s = 1; s <= 60; s++) {
    const r = zufall(s * 7919), k = K.neueKarriere({ name: 'Test ' + s }, 'seed' + s);
    for (let sa = 0; sa < 8; sa++) {
      let n = 0, x;
      while ((x = K.naechstes(k))) {
        if (++n > 13) { fehler.push('Saison endet nicht'); break; }
        if (x.gegner === ICH || !vereinVon(x.gegner)) fehler.push('Gegner ' + x.gegner);
        if (x.art === 'K' && r() < 0.5) { K.auslassen(k); continue; }
        const t = [Math.floor(r() * 7), Math.floor(r() * 6)], gleich = t[0] === t[1];
        const vor = k.sterne, e = K.eintragen(k, { tore: t, sieger: gleich ? (x.penalty ? (r() < 0.5 ? 0 : 1) : -1) : t[0] > t[1] ? 0 : 1 }); spiele++;
        if (k.sterne !== vor + e.sterne) fehler.push('Sterne');
        while (K.trainieren(k, r() < 0.5 ? 'feld' : 'tor'));
      }
      min = Math.min(min, n); max = Math.max(max, n);
      for (let l = 0; l < 3; l++) { const tab = K.ligaTabelle(k, l); if (tab.length !== 8 || !tab.every((z) => z.sp === 7) || tab.reduce((a, z) => a + z.tore - z.gegen, 0)) fehler.push('Tabelle ' + l); }
      if (k.cl) { clN++; if (!k.cl.sieger) fehler.push('CL ohne Sieger'); if (k.cl.sieger === ICH) clSieg++; }
      const a = K.saisonAbschluss(k); if (a.neu === 'auf') auf++; if (a.neu === 'ab') ab++;
      if (!K.pruefe(k)) fehler.push('Spielstand ungültig nach Saison ' + a.saison);
    }
  }
  ok('60 Karrieren zu 8 Saisonen ohne Widerspruch', !fehler.length, `${spiele} Spiele, ${min}–${max} je Saison, ${auf} Aufstiege, ${ab} Abstiege, ${clN}× Champions League, ${clSieg} Titel ${[...new Set(fehler)].slice(0, 4).join(', ')}`);
  ok('Auf- und Abstieg und Champions League kommen vor', auf > 20 && ab > 5 && clN > 5); }

// Wer alles gewinnt, holt in der 4. Saison die Champions League
{ const k = K.neueKarriere({ name: 'Sieger' }, 'x'), l = []; let n = 0;
  for (let s = 0; s < 4; s++) { while (K.naechstes(k)) { K.eintragen(k, { tore: [5, 2], sieger: 0 }); n++; } l.push(K.saisonAbschluss(k)); }
  ok('Immer Sieg: zwei Aufstiege, Meister, dann Champions-League-Sieger', l[0].neu === 'auf' && l[1].neu === 'auf' && l[2].platz === 1 && l[2].clQuali && l[3].cl.sieger === ICH && k.titel.length === 5, `${n} Spiele, Titel ${k.titel.map((t) => t.was).join(' ')}`); }
// Wer alles verliert, bleibt unten und kann weiterspielen
{ const k = K.neueKarriere({}, 'y'); while (K.naechstes(k)) K.eintragen(k, { tore: [0, 4], sieger: 1 }); const a = K.saisonAbschluss(k); ok('Immer Niederlage: Letzter, bleibt in der Wiesenliga', a.platz === 8 && a.neu === 'bleibt' && !!K.naechstes(k), `${k.sterne} Sterne`); }

// Krawallspiel = Zerstörung, sonst nie; Liga darf unentschieden enden, K.-o.-Spiele nicht
{ const k = K.neueKarriere({}, 'z'), arten = {}; k.clQuali = true; k.ligen = [k.ligen[0].slice(), k.ligen[1], k.ligen[2]]; const x = []; while (K.naechstes(k)) { const s = K.naechstes(k); x.push(s); arten[s.art] = 1; K.eintragen(k, { tore: [3, 1], sieger: 0 }); }
  ok('Zerstörung nur im Krawallspiel, Penaltys nur dort und in K.-o.-Spielen', x.filter((s) => s.zerst).length === 1 && x.every((s) => s.zerst === (s.art === 'K') && !!s.penalty === ['K', 'H', 'F'].includes(s.art)), Object.keys(arten).join('')); }

// Speichern: gleicher Stand → gleiche Ergebnisse; Müll wird abgelehnt
{ const m = new Map(), sp = { getItem: (a) => m.get(a) ?? null, setItem: (a, b) => m.set(a, b) }, k = K.neueKarriere({ name: 'S' }, 'q');
  K.eintragen(k, { tore: [2, 2], sieger: -1 }); K.speichern(sp, k); const l = K.laden(sp), z = (y) => { K.eintragen(y, { tore: [1, 0], sieger: 0 }); return JSON.stringify(y); };
  ok('Laden ergibt denselben Fortgang', z(k) === z(l));
  const kaputt = ['null', '{', '{"v":1}', JSON.stringify({ ...k, ligen: [[], [], []] }), JSON.stringify({ ...k, ligen: k.ligen.map((a) => a.map(() => 'hase')) })];
  ok('Beschädigter Spielstand wird abgelehnt statt abzustürzen', kaputt.every((t) => { m.set(K.KARRIERE_KEY, t); return K.laden(sp) === null; })); }
// Training
{ const k = K.neueKarriere({}, 't'); ok('Training kostet Sterne und endet bei Stufe 4', !K.trainieren(k, 'feld') && (k.sterne = 200, true) && [1, 2, 3, 4, 5, 6].every(() => K.trainieren(k, 'feld')) && k.feld === 4 && !K.trainieren(k, 'feld') && K.trainingKosten(k, 'feld') === null, `bis zum Ende ${200 - k.sterne} Sterne`); }

console.log(schlecht ? `FEHLER (${gut}/${gut + schlecht})` : `OK (${gut}/${gut})`);
process.exit(schlecht ? 1 : 0);
