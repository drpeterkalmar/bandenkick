// Statistiken der Karriere (Peter 31.12.2026: „Mehr Statistiken zu allen Ligen, Spielern und Mannschaften“). Ohne Spielphysik bis auf ein Spiel am Ende.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import * as K from '../../src/karriere/karriere.js';
import * as S from '../../src/karriere/statistik.js';
import { ICH } from '../../src/karriere/vereine.js';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Spielzahlen, bericht, neu as neuWert } from '../../src/sim/spielzahlen.js';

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

{ // Spielervergleich, ewige Listen und Torhüter (Peter 31.12.2026)
  const k = K.neueKarriere({ name: 'Vergleich' }, 'vergleich'); let fz = 0, fe = 0, fw = 0, n = 0; const ewig = new Map();
  const los = () => { while (K.naechstes(k)) K.eintragen(k, K.schnell(k, 3)); };
  for (let sa = 0; sa < 4; sa++) {
    los(); for (const w of [0, 1, 2]) {
      const l = S.spielerWerte(k, w), tj = S.torjaeger(k, w).liste, b = S.bewerb(k, w); n += l.length;
      for (const x of l) { const y = tj.find((q) => q.id === x.id); if (!y || y.tore !== x.tore || y.vorl !== x.vorl || y.sp !== x.sp) fz++; if (x.an > x.pass || x.aufs > x.schuss || x.tore > x.aufs && x.tier == null || x.hart > 45 || x.top > 11) fw++; ewig.set(w + x.id, (ewig.get(w + x.id) || 0) + x.tore); }
      if (sum(l, (x) => x.geg) !== sum(b.spiele, (s) => s[2] + s[3]) || sum(l, (x) => x.tw) !== 2 * b.spiele.length) fe++;
    }
    if (JSON.stringify(S.spielerWerte(k, 0)) !== JSON.stringify(S.spielerWerte(k, 0))) fw++;
    if (sa < 3) K.saisonAbschluss(k);
  }
  const e = [0, 1, 2].flatMap((w) => S.spielerWerte(k, w, 'ewig').map((x) => [w + x.id, x.tore])), a = S.spielerWerte(k, 'alle', 'ewig');
  ok('Spielervergleich stimmt mit der Torjägerliste überein', !fz, `${n} Einträge`); ok('Werte sind möglich und bleiben beim zweiten Ansehen gleich', !fw, fw);
  ok('Torhüter: Gegentore und Spiele ergeben die ganze Liga', !fe, fe);
  ok('Ewige Liste = Summe der vier Saisonen je Liga', e.length === ewig.size && e.every(([id, t]) => ewig.get(id) === t), `${e.length} Spieler`);
  ok('Alle Ligen zusammen: jeder Spieler einmal', new Set(a.map((x) => x.id)).size === a.length && sum(a, (x) => x.tore) >= sum(e, (x) => x[1]));
  const r = S.ligaRekorde(k, 0); ok('Ewige Ligarekorde vorhanden', r.sieg && r.torreich && r.punkte.n > 0 && r.tore.n > 0 && sum(r.meister, (x) => x[1]) === 3, JSON.stringify(r.tore));
  const q = l => Math.max(...l) - Math.min(...l), pq = S.spielerWerte(k, 0, 'ewig').filter((x) => x.pass > 40).map((x) => x.an / x.pass); ok('Passquoten unterscheiden sich sichtbar', q(pq) > 0.1, `${Math.min(...pq).toFixed(2)} bis ${Math.max(...pq).toFixed(2)}`);
  delete k.st.tw; ok('Torhüter werden aus einem älteren Buch aufgebaut', S.torwartWerte(k).reduce((s, x) => s + x.tw, 0) === k.st.spiele.length);
}

{ // Echte Schützen des Gegners (Peter 31.12.2026: „Den Namen der Torschützen der Gegner scheinen nicht auf“)
  const k = K.neueKarriere({ name: 'G' }, 'gegner'), s = K.naechstes(k), l = S.gegnerElf(k, s.gegner, 3), W = (o) => ({ ...neuWert(), ...o }), eigen = k.kader.find((x) => x.id === k.elf[1]).name;
  const folge = [{ t: 5, team: 1, pts: 1, own: false, wer: l[2].name }, { t: 9, team: 1, pts: 2, own: false, wer: l[1].name }, { t: 20, team: 0, pts: 1, own: false, wer: eigen }, { t: 30, team: 1, pts: 1, own: true, wer: null }];
  const e = K.eintragen(k, { tore: [1, 4], sieger: 1, pro: 3, folge, zahlen: { sp: [W({ geg: 3 }), W({ tore: 1, schuss: 1, aufs: 1 }), W({})], gsp: [W({ par: 2 }), W({ tore: 1, schuss: 2, aufs: 1, hart: 40 }), W({ tore: 1, schuss: 3, aufs: 2, pass: 8, an: 7 })], er: { schuss: 5, aufs: 3, pass: 8, an: 7, gew: 0 }, besitz: 0.5, tore: [{ wer: 5, vor: 4 }, { wer: 4, vor: -1 }, { wer: 1, vor: -1 }, { wer: -1, vor: -1 }] } });
  const kd = S.gegnerKader(k, s.gegner), f = e.buch.f, w = S.spielerWerte(k, k.liga), x = (p) => w.find((y) => y.id === p.id);
  ok('Gegnertore: Schütze, Vorlage und Eigentor stehen im Buch', kd[f[0][3] - 1].name === l[2].name && kd[f[0][4] - 1].name === l[1].name && kd[f[1][3] - 1].name === l[1].name && f[1][4] === 0 && f[3][3] === -1, JSON.stringify(f));
  ok('… und zählen in der Liga mit den gemessenen Werten', x(l[2]).tore === 1 && x(l[2]).an === 7 && x(l[1]).tore === 2 && x(l[1]).hart === 40 && x(l[1]).vorl === 1 && x(l[0]).par === 2 && w.filter((y) => y.verein === s.gegner).length === 3);
}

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
  { const f = { t: 0, players: [0, 0, 0, 1, 1, 1].map((team) => ({ team, vx: 0, vz: 0 })), rules: { phase: 'play', lastPlay: -1, keeper: [2, 5] }, lastTouch: -1 }, y = new Spielzahlen(f);
    const s = (last, ...ev) => { f.t += 0.1; f.rules.lastPlay = last; y.schritt(ev); }, schuss = { type: 'kick', kind: 'shot', player: 1, speed: 20 };
    s(0, { type: 'kick', kind: 'pass', player: 0 }); s(1); s(1, schuss); s(5, { type: 'parry', player: 5 }); s(5, { type: 'goal', team: 0, scorer: 1 });
    ok('Vom Tormann ins eigene Tor abgewehrt: 1 Schuss, 1 aufs Tor, 1 Tor, 1 Vorlage, keine Parade', y.sp[1].schuss === 1 && y.sp[1].aufs === 1 && y.sp[1].tore === 1 && y.sp[0].vorl === 1 && y.sp[5].par === 0 && y.sp[5].geg === 1, JSON.stringify([y.sp[1].schuss, y.sp[1].aufs, y.sp[1].tore, y.sp[0].vorl, y.sp[5].par, y.sp[5].geg]));
    s(1, schuss, { type: 'air', player: 1, speed: 20 }); s(5, { type: 'parry', player: 5 }); s(1, schuss); s(1, { type: 'goal', team: 0, scorer: 1 });
    ok('Luftschuss zählt einmal; Parade bleibt, wenn erst der Nachschuss trifft', y.sp[1].schuss === 3 && y.sp[1].aufs === 3 && y.sp[1].tore === 2 && y.sp[5].par === 1, JSON.stringify([y.sp[1].schuss, y.sp[1].aufs, y.sp[1].tore, y.sp[5].par])); }
  ok('Zählen ändert am Spiel nichts', g.ball.p.x === h.ball.p.x && g.score.join() === h.score.join());
  const k = K.neueKarriere({ name: 'E' }, 'echt'), namen = k.elf.slice(0, 3).map((id) => k.kader.find((x) => x.id === id).name), folge = g.rules.goals.map((x) => ({ t: x.t, team: x.team, pts: x.pts, wer: x.team === 0 && !x.own && x.scorer >= 0 ? namen[x.scorer] : null }));
  const e = K.eintragen(k, { tore: [...g.score], sieger: g.score[0] > g.score[1] ? 0 : 1, pro: 3, folge, zahlen: bericht(z, 3) }), w = S.tierWerte(k);
  ok('Gespieltes Spiel landet mit den gezählten Werten im Buch', e.buch.lauf === 1 && sum(w, (x) => x.schuss) === sum(t0, (x) => x.schuss) && sum(w, (x) => x.par) === sum(t0, (x) => x.par) && sum(w, (x) => x.tore) === sum(folge, (x) => (x.wer ? x.pts : 0)), `Noten ${e.buch.z.map((x) => x[1] / 10).join(' / ')}`);
  const k2 = K.neueKarriere({ name: 'R' }, 'rest'), r = K.schnell(k2, 3, { stand: [1, 0], rest: 60 }), vorher = [{ t: 20, team: 0, pts: 1, wer: k2.kader.find((x) => x.id === k2.elf[1]).name }];
  const e2 = K.eintragen(k2, { ...r, folge: [...vorher, ...r.folge], restAb: 1, zahlen: { sp: [0, 1, 2].map((i) => ({ tore: i === 1 ? 1 : 0, vorl: 0, schuss: 3, aufs: 2, pass: 4, an: 2, par: 0, gew: 1, geg: 0, meter: 200, top: 7, hart: 20 })), er: { schuss: 4, aufs: 2, pass: 6, an: 3, gew: 2 }, besitz: 0.6, tore: [{ wer: 1, vor: 2 }] } });
  ok('Halb gespielt, Rest simuliert: beide Teile zählen', e2.buch.tm[0][0] >= 9 && e2.buch.f[0][4] === k2.elf[2] && sum(S.tierWerte(k2), (x) => x.tore) === r.tore[0], e2.buch.e.join(':')); }

console.log(schlecht ? `FEHLER (${schlecht})` : `OK (${gut}/${gut})`); process.exit(schlecht ? 1 : 0);
