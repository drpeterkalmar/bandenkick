// Karriere (Peter 26.12.2026): Spielplan, Tabellen, Auf-/Abstieg, Champions League, Training, Speichern. Ohne Spielphysik, läuft in Sekunden.
import * as K from '../../src/karriere/karriere.js';
import { VEREINE, EUROPA, KRAWALL, ICH, vereinVon } from '../../src/karriere/vereine.js';
import * as T from '../../src/karriere/kader.js';
import * as V from '../../src/karriere/verein.js';
import { readFileSync } from 'node:fs';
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
        const vor = k.geld, e = K.eintragen(k, { tore: t, sieger: gleich ? (x.penalty ? (r() < 0.5 ? 0 : 1) : -1) : t[0] > t[1] ? 0 : 1 }); spiele++;
        if (k.geld !== vor + e.geld || !(e.geld > 0)) fehler.push('Kassa');
        // Manager spielen: Sponsor, Training, Transfers, Ausbau, Aufstellung – alles zufällig, nichts darf den Spielstand kaputt machen
        if (!k.sponsor) V.sponsorWaehlen(k, ['sicher', 'sieg', 'aufstieg'][Math.floor(r() * 3)]);
        if (K.naechstes(k)) { const v = K.trainingVorschlag(k), l = K.trainieren(k, v.einheit, v.ids); if (!l || !l.length) fehler.push('Vorschlag geht nicht'); if (K.trainieren(k, v.einheit, v.ids)) fehler.push('zweimal trainiert'); }
        if (r() < 0.3 && k.markt[0]) V.kaufen(k, k.markt[Math.floor(r() * k.markt.length)].s.id);
        if (r() < 0.2) V.verkaufen(k, k.kader[Math.floor(r() * k.kader.length)].id);
        if (k.anfrage) V.anfrageAntwort(k, r() < 0.5);
        if (r() < 0.4) V.bauen(k, ['tribuene', 'licht', 'imbiss'][Math.floor(r() * 3)]);
        if (r() < 0.5) T.aufstellen(k, Math.floor(r() * 4), k.kader[Math.floor(r() * k.kader.length)].id); else T.besteElf(k);
        if (k.geld < 0) fehler.push('Schulden');
        if (new Set(k.elf.map((id) => T.tier(k, id).art)).size !== T.ELF) fehler.push('Aufstellung doppelt'); if (!K.pruefe(k)) fehler.push('Spielstand ungültig');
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
{ const k = K.neueKarriere({}, 'y'); while (K.naechstes(k)) K.eintragen(k, { tore: [0, 4], sieger: 1 }); const a = K.saisonAbschluss(k); ok('Immer Niederlage: Letzter, bleibt in der Wiesenliga', a.platz === 8 && a.neu === 'bleibt' && !!K.naechstes(k), `${k.geld} Taler`); }

// Krawallspiel = Zerstörung, sonst nie; Liga darf unentschieden enden, K.-o.-Spiele nicht
{ const k = K.neueKarriere({}, 'z'), arten = {}; k.clQuali = true; k.ligen = [k.ligen[0].slice(), k.ligen[1], k.ligen[2]]; const x = []; while (K.naechstes(k)) { const s = K.naechstes(k); x.push(s); arten[s.art] = 1; K.eintragen(k, { tore: [3, 1], sieger: 0 }); }
  ok('Zerstörung nur im Krawallspiel, Penaltys nur dort und in K.-o.-Spielen', x.filter((s) => s.zerst).length === 1 && x.every((s) => s.zerst === (s.art === 'K') && !!s.penalty === ['K', 'H', 'F'].includes(s.art)), Object.keys(arten).join('')); }

// Speichern: gleicher Stand → gleiche Ergebnisse; Müll wird abgelehnt
{ const m = new Map(), sp = { getItem: (a) => m.get(a) ?? null, setItem: (a, b) => m.set(a, b) }, k = K.neueKarriere({ name: 'S' }, 'q');
  K.eintragen(k, { tore: [2, 2], sieger: -1 }); K.speichern(sp, k); const l = K.laden(sp), z = (y) => { K.eintragen(y, { tore: [1, 0], sieger: 0 }); return JSON.stringify(y); };
  ok('Laden ergibt denselben Fortgang', z(k) === z(l));
  const kaputt = ['null', '{', '{"v":1}', JSON.stringify({ ...k, ligen: [[], [], []] }), JSON.stringify({ ...k, ligen: k.ligen.map((a) => a.map(() => 'hase')) })];
  ok('Beschädigter Spielstand wird abgelehnt statt abzustürzen', kaputt.every((t) => { m.set(K.KARRIERE_KEY, t); return K.laden(sp) === null; })); }
// Manager (Peter 27.12.2026: „Wo training, Management? Stadion? Sponsoren? Transfers? Usw“)
{ const k = K.neueKarriere({}, 't'), x = T.tier(k, k.elf[1]), vor = x.w.schuss, f = x.frische, l = K.trainieren(k, 'schuss', [x.id]);
  ok('Training: Wert steigt, Tier wird müde, nur eine Einheit je Spieltag', l && x.w.schuss > vor && x.frische < f && K.trainieren(k, 'tempo', [x.id]) === null, `Schuss ${vor} → ${x.w.schuss}, Frische ${f} → ${x.frische}`);
  K.eintragen(k, { tore: [1, 0], sieger: 0 }); ok('Nach dem Spiel ist wieder ein Training frei, wer gespielt hat, ist müder', !k.trainiert && x.frische < f - 14);
  x.frische = 20; const e = T.imSpiel(x); ok('Müde Tiere bringen im Spiel weniger', e.tempo < x.w.tempo * 0.85, `Tempo ${x.w.tempo} → ${e.tempo}`);
  K.trainieren(k, 'pause', [x.id]); ok('Ausruhen macht wieder fit', x.frische === 50); }
{ const k = K.neueKarriere({}, 'm'); k.geld = 5000; const a = k.markt[0], n = k.kader.length; ok('Transfers: kaufen kostet und bringt das Tier in den Kader', V.kaufen(k, a.s.id) && k.kader.length === n + 1 && k.geld === 5000 - a.preis && !!T.tier(k, a.s.id));
  const g = k.geld; ok('Transfers: verkaufen bringt Geld, die Mannschaft bleibt vollständig', V.verkaufen(k, k.elf[0]) && k.geld > g && k.elf.length === T.ELF && K.pruefe(k));
  for (let i = 0; i < 9; i++) V.verkaufen(k, k.kader[0].id); ok('Es bleiben immer vier verschiedene Tierarten', new Set(k.kader.map((s) => s.art)).size === T.ELF && K.pruefe(k));
  k.geld = 0; ok('Ohne Geld kein Kauf und kein Ausbau', !V.kaufen(k, k.markt[0].s.id) && !V.bauen(k, 'tribuene') && k.geld === 0); }
{ const jung = [], alt = []; for (let s = 0; s < 40; s++) { const k = K.neueKarriere({}, 'j' + s); for (const m of k.markt) (m.s.alter < 21 ? jung : alt).push(m.s); }
  const w = (l) => l.reduce((a, s) => { const c = structuredClone(s), v = T.note(c); for (let i = 0; i < 10; i++) { c.frische = 100; T.trainiere(c, T.istTormann(c) ? 'tor' : ['tempo', 'schuss', 'pass', 'zwei'][i % 4]); } return a + T.note(c) - v; }, 0) / l.length;
  ok('Junge Talente werden schneller besser als fertige Tiere', jung.length > 20 && w(jung) > 1.5 * w(alt), `nach 10 Einheiten +${w(jung).toFixed(1)} gegen +${w(alt).toFixed(1)}`); }
{ const lauf = (art, auf) => { const k = K.neueKarriere({}, 'sp'), g0 = k.geld; V.sponsorWaehlen(k, art); while (K.naechstes(k)) K.eintragen(k, { tore: auf ? [3, 1] : [1, 3], sieger: auf ? 0 : 1 }); const n = V.sponsorAngebote(k).length; K.saisonAbschluss(k); return [k.geld - g0, n, k.sponsor]; };
  const si = lauf('sicher', false), au = lauf('aufstieg', false), siA = lauf('sicher', true), auA = lauf('aufstieg', true);
  ok('Sponsoren: sicher lohnt sich beim Verlieren, der Aufstiegsvertrag beim Aufsteigen; danach neue Wahl', si[1] === 3 && si[0] > au[0] && auA[0] > siA[0] && !si[2], `verloren ${si[0]} gegen ${au[0]}, aufgestiegen ${siA[0]} gegen ${auA[0]} Taler`); }
{ const k = K.neueKarriere({}, 'st'); k.form = [1, 1, 1]; const vor = V.zuschauer(k); k.geld = 9999; V.bauen(k, 'tribuene'); const n = V.zuschauer(k), a = V.andrang(k); V.bauen(k, 'licht'); k.bau.imbiss = 0; const s = { art: 'L', heim: true }, b = structuredClone(k); b.bau.imbiss = 3; const sum = (y) => V.abrechnen(y, s, 0).reduce((q, z) => q + z.betrag, 0);
  ok('Stadion: Tribüne bringt mehr Zuschauer, Flutlicht mehr Andrang, Imbiss mehr Geld', n > vor && V.andrang(k) > a && sum(b) > sum(k), `${vor} → ${n} Zuschauer`); }
// Verein aus 0.37 übernehmen (Spielstand mit dem damaligen Code erzeugt)
{ const roh = readFileSync(new URL('./daten/karriere_037.json', import.meta.url), 'utf8'), a = JSON.parse(roh), k = K.laden({ getItem: () => roh });
  ok('Verein aus 0.37 bleibt: Name, Wappen, Liga, Saison, Tabelle, Titel, Bilanz', !!k && ['name', 'wappen'].every((n) => k.verein[n] === a.verein[n]) && k.liga === a.liga && k.saison === a.saison && k.tag === a.tag && JSON.stringify([k.ligen, k.spiele, k.titel, k.bilanz, k.album]) === JSON.stringify([a.ligen, a.spiele, a.titel, a.bilanz, a.album]) && JSON.stringify(K.naechstes(k)) === JSON.stringify(K.naechstes({ ...k })), k ? `${k.verein.wappen} ${k.verein.name}, Saison ${k.saison}, ${k.geld} Taler aus ${a.sterne} Sternen` : 'nicht geladen');
  const st = (a.feld + a.tor) / 2, neu = k ? K.staerke(k, ICH) : 0; ok('… und ist ungefähr so stark wie vorher', Math.abs(neu - st) < 0.6, `${st} → ${neu.toFixed(2)}`); }

console.log(schlecht ? `FEHLER (${gut}/${gut + schlecht})` : `OK (${gut}/${gut})`);
process.exit(schlecht ? 1 : 0);
