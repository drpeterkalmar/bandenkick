// Statistiken der Karriere (Peter 31.12.2026: „Mehr Statistiken zu allen Ligen, Spielern und Mannschaften“). Ohne Spielphysik bis auf ein Spiel am Ende.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import * as K from '../../src/karriere/karriere.js';
import * as S from '../../src/karriere/statistik.js';
import { ICH } from '../../src/karriere/vereine.js';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Spielzahlen, bericht } from '../../src/sim/spielzahlen.js';

let gut = 0, schlecht = 0;
const ok = (n, b, info = '') => { b ? gut++ : schlecht++; console.log(`${b ? '✅' : '❌'} ${n}${info !== '' ? ' · ' + info : ''}`); };
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);

{ const f = { runde: 0, heimgast: 0, verlauf: 0, zahlen: 0, treffer: 0, jaeger: 0, buch: 0, duell: 0, bericht: 0 }, noten = []; let tage = 0, groesse = 0, chronik = true, ewig = true;
  for (let i = 0; i < 20; i++) {
    const k = K.neueKarriere({ name: 'Test' }, 'stat' + i);
    for (let sa = 0; sa < 5; sa++) {
      let tore = 0;
      while (K.naechstes(k)) {
        const s = K.naechstes(k), r = K.schnell(k, 3), e = K.eintragen(k, r); tage++;
        const z = e.buch; if (!z || z.g !== s.gegner || z.e.join() !== r.tore.join() || z.z.length !== 3) f.buch++;
        if (s.art === 'L') tore += r.tore[0];
        const t = S.tierWerte(k, (a, b) => a === k.saison && b === 'L'); if (sum(t, (x) => x.tore) !== tore) f.buch++;
        const [a, b] = z.tm; if (a[1] > a[0] || a[2] > a[3] || b[1] > b[0] || b[2] > b[3] || a[5] + b[5] !== 100) f.bericht++;
        z.z.forEach((x) => noten.push(x[1] / 10));
        for (const w of [0, 1, 2, 'a', 'b']) {
          const b2 = S.bewerb(k, w); if (!b2 || !b2.spiele.length) continue;
          for (const q of S.runden(b2)) if (new Set(q.flatMap((x) => [x[0], x[1]])).size !== b2.ids.length) f.runde++;
          const ges = S.tabelleWo(k, b2), h = S.tabelleWo(k, b2, 'heim'), g = S.tabelleWo(k, b2, 'gast'), v = S.platzVerlauf(k, b2);
          ges.forEach((q, p) => { const x = h.find((y) => y.id === q.id), y = g.find((c) => c.id === q.id); for (const n of ['sp', 's', 'u', 'n', 'tore', 'gegen', 'pkt']) if (x[n] + y[n] !== q[n]) f.heimgast++; if (v.get(q.id).at(-1) !== p + 1) f.verlauf++; });
          const q = S.bewerbZahlen(k, b2); if (q.heim + q.gast + q.remis !== q.spiele || q.tore !== sum(ges, (x) => x.tore)) f.zahlen++;
          for (const x of b2.spiele) for (const id of [x[0], x[1]]) if (id !== ICH && S.treffer(k, w, x, id).length !== (x[0] === id ? x[2] : x[3])) f.treffer++;
          if (!b2.cl) { const l = S.torjaeger(k, w); if (l.ohne !== 0 || sum(l.liste, (x) => x.tore) !== q.tore) f.jaeger++; }
        }
      }
      const d = S.duell(k, k.ligen[k.liga].find((x) => x !== ICH)); if (d.s + d.u + d.n < 1) f.duell++;
      const vor = S.ewigeTabelle(k), a = K.saisonAbschluss(k), nach = S.ewigeTabelle(k), c = k.st.chronik.at(-1);
      if (c.sa !== a.saison || c.p !== a.platz || c.t[a.liga][a.platz - 1][0] !== ICH || c.t.some((t, l) => t[0][0] !== a.meister[l])) chronik = false;
      if (vor.map((x) => x.id + x.pkt).join() !== nach.map((x) => x.id + x.pkt).join()) ewig = false;
    }
    if (!K.pruefe(k) || !S.buchOk(k.st)) f.buch++; groesse = Math.max(groesse, JSON.stringify(k).length);
  }
  ok('Jeder Spieltag vollständig, jeder Verein genau einmal', !f.runde, `${tage} Spieltage`);
  ok('Heim- und Auswärtstabelle ergeben zusammen die Gesamttabelle', !f.heimgast);
  ok('Platzverlauf endet am aktuellen Tabellenplatz', !f.verlauf);
  ok('Ligazahlen stimmen mit der Tabelle überein', !f.zahlen);
  ok('Gegnertore haben genau so viele Schützen wie Tore', !f.treffer);
  ok('Torjägerliste: Summe aller Tore = Tore der Liga', !f.jaeger);
  ok('Buch: eigene Tore, Gegner und Stand stimmen in jedem Spiel', !f.buch);
  ok('Spielbericht: Schüsse aufs Tor ≤ Schüsse, angekommen ≤ Pässe, Ballbesitz zusammen 100 %', !f.bericht);
  ok('Direkter Vergleich findet die Saisonspiele', !f.duell);
  ok('Chronik hält Platz und Meister jeder Saison richtig fest', chronik);
  ok('Ewige Tabelle ändert sich beim Saisonwechsel nicht', ewig);
  const m = sum(noten, (x) => x) / noten.length; ok('Noten liegen zwischen 3 und 10, im Schnitt um 6 bis 7,5', noten.every((x) => x >= 3 && x <= 10) && m > 6 && m < 7.5, `Schnitt ${m.toFixed(2)}, stark (ab 7,5) ${(100 * noten.filter((x) => x >= 7.5).length / noten.length).toFixed(0)} %, schwach (unter 5) ${(100 * noten.filter((x) => x < 5).length / noten.length).toFixed(0)} %`);
  ok('Spielstand bleibt klein (fünf Saisonen unter 150 kB)', groesse < 150000, `${Math.round(groesse / 1000)} kB`); }

{ // Alter Spielstand ohne Buch mitten in der Saison
  const k = K.neueKarriere({ name: 'Alt' }, 'alt'); for (let i = 0; i < 4; i++) K.eintragen(k, { tore: [2, 1], sieger: 0 }); delete k.st;
  const sp = { getItem: () => JSON.stringify(k), setItem() {} }, n = K.laden(sp), l = S.torjaeger(n, 0);
  ok('Alter Spielstand: Tabellen gehen sofort, eigene Tore ohne Namen werden ausgewiesen', !!n && S.tabelleWo(n, S.bewerb(n, 0), 'heim').length === 8 && l.ohne === 2 * n.tag && S.tierWerte(n).length === 0, `${l.ohne} Tore`);
  K.eintragen(n, K.schnell(n, 3)); ok('… und ab dem nächsten Spiel wird mitgeschrieben', S.tierWerte(n).length === 3 && S.buchOk(n.st));
  const kaputt = { ...k, st: { v: 1, tiere: 5 } }, h = K.laden({ getItem: () => JSON.stringify(kaputt) }); ok('Beschädigte Statistik kostet nicht den Verein', !!h && !h.st); }

{ // Verkauftes Tier bleibt in der Statistik
  const k = K.neueKarriere({ name: 'V' }, 'verkauf'); K.eintragen(k, K.schnell(k, 3)); const id = k.elf[1]; k.kader = k.kader.filter((x) => x.id !== id);
  const t = S.tierWerte(k).find((x) => x.id === id); ok('Verkauftes Tier behält seine Werte', t && !t.da && t.sp === 1 && t.name.length > 1); }

{ // Echtes Spiel: Zähler gegen die Spielregeln
  const neu = () => new Game(makeParams('perTeam=3&penalty=0&dauer=0.5'), 'zaehl', { match: true, human: -1, botLevel: 2, sonder: true });
  const g = neu(), z = new Spielzahlen(g), h = neu(); while (g.rules.phase !== 'end' && g.t < 200) { z.schritt(g.step([])); h.step([]); }
  const treff = g.rules.goals.filter((x) => !x.own && x.scorer >= 0), t0 = z.sp.slice(0, 3), t1 = z.sp.slice(3);
  ok('Zähler: Tore je Schütze wie in den Spielregeln', z.sp.every((x, i) => x.tore === treff.filter((t) => t.scorer === i).length) && z.tore.length === g.rules.goals.length, `${treff.length} Tore`);
  ok('Zähler: Schüsse aufs Tor = Paraden + Tore', [[t0, t1], [t1, t0]].every(([a, b]) => sum(a, (x) => x.aufs) === sum(b, (x) => x.par) + sum(a, (x) => x.tore)));
  ok('Zählen ändert am Spiel nichts', g.ball.p.x === h.ball.p.x && g.score.join() === h.score.join());
  const k = K.neueKarriere({ name: 'E' }, 'echt'), namen = k.elf.slice(0, 3).map((id) => k.kader.find((x) => x.id === id).name), folge = g.rules.goals.map((x) => ({ t: x.t, team: x.team, pts: x.pts, wer: x.team === 0 && !x.own && x.scorer >= 0 ? namen[x.scorer] : null }));
  const e = K.eintragen(k, { tore: [...g.score], sieger: g.score[0] > g.score[1] ? 0 : 1, pro: 3, folge, zahlen: bericht(z, 3) }), w = S.tierWerte(k);
  ok('Gespieltes Spiel landet mit den gezählten Werten im Buch', e.buch.lauf === 1 && sum(w, (x) => x.schuss) === sum(t0, (x) => x.schuss) && sum(w, (x) => x.par) === sum(t0, (x) => x.par) && sum(w, (x) => x.tore) === sum(folge, (x) => (x.wer ? x.pts : 0)), `Noten ${e.buch.z.map((x) => x[1] / 10).join(' / ')}`);
  const k2 = K.neueKarriere({ name: 'R' }, 'rest'), r = K.schnell(k2, 3, { stand: [1, 0], rest: 60 }), vorher = [{ t: 20, team: 0, pts: 1, wer: k2.kader.find((x) => x.id === k2.elf[1]).name }];
  const e2 = K.eintragen(k2, { ...r, folge: [...vorher, ...r.folge], restAb: 1, zahlen: { sp: [0, 1, 2].map((i) => ({ tore: i === 1 ? 1 : 0, vorl: 0, schuss: 3, aufs: 2, pass: 4, an: 2, par: 0, gew: 1, geg: 0, meter: 200, top: 7, hart: 20 })), er: { schuss: 4, aufs: 2, pass: 6, an: 3, gew: 2 }, besitz: 0.6, tore: [{ wer: 1, vor: 2 }] } });
  ok('Halb gespielt, Rest simuliert: beide Teile zählen', e2.buch.tm[0][0] >= 9 && e2.buch.f[0][4] === k2.elf[2] && sum(S.tierWerte(k2), (x) => x.tore) === r.tore[0], e2.buch.e.join(':')); }

console.log(schlecht ? `FEHLER (${schlecht})` : `OK (${gut}/${gut})`); process.exit(schlecht ? 1 : 0);
