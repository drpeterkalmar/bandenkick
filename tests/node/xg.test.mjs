// xG (Peter 31.12.2026: „xG wären noch interessant“): Formel, Zählung im Spiel, Buch, Ligavergleich, alte Spielstände
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import * as K from '../../src/karriere/karriere.js';
import * as S from '../../src/karriere/statistik.js';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Spielzahlen, bericht } from '../../src/sim/spielzahlen.js';
import { xgVon } from '../../src/sim/xg.js';
let gut = 0, schlecht = 0;
const ok = (n, b, info = '') => { b ? gut++ : schlecht++; console.log(`${b ? '✅' : '❌'} ${n}${info !== '' ? ' · ' + info : ''}`); };
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), nah = (a, b, e) => Math.abs(a - b) <= e;

{ // Formel: gestelltes Bild, Tor bei x = 10
  const g = (tw, ...gegner) => ({ players: [{ team: 0, x: 0, z: 0 }, { team: 1, ...tw }, ...gegner.map((p) => ({ team: 1, ...p }))], rules: { goalX: (t) => (t ? 10 : -10), keeper: [-1, 1] } }), T = { x: 9.5, z: 0 };
  const mitte = xgVon(g(T), 0, 5, 0), weit = xgVon(g(T), 0, -6, 0), spitz = xgVon(g(T), 0, 9, 5), leer = xgVon(g({ x: -5, z: 4 }), 0, 5, 0), zu = xgVon(g(T, { x: 7, z: 0 }), 0, 5, 0), kopf = xgVon(g(T), 0, 5, 0, true), links = xgVon(g({ x: 9.5, z: 0.5 }), 0, 5, 2), rechts = xgVon(g({ x: 9.5, z: -0.5 }), 0, 5, -2);
  ok('Nah vor dem Tor mehr als weit weg und als aus spitzem Winkel', mitte > 2 * weit && mitte > 2 * spitz, [mitte, weit, spitz].map((x) => x.toFixed(2)).join(' / '));
  ok('Gegner im Weg und Kopfball senken die Chance', zu < mitte && kopf < mitte, [zu, kopf].map((x) => x.toFixed(2)).join(' / '));
  ok('Tormann neben der Schusslinie: größere Chance als davor', xgVon(g({ x: 9.5, z: 1.4 }), 0, 5, 0) > mitte); ok('Leeres Tor: viel größere Chance als mit Tormann', leer > mitte + 0.15 && leer > 0.8, `${leer.toFixed(2)} statt ${mitte.toFixed(2)}`); ok('Links und rechts gleich', nah(links, rechts, 1e-9));
  ok('Immer zwischen 0 und 1', [mitte, weit, spitz, leer, zu, kopf].every((x) => x > 0 && x < 1)); }

{ // Echte Spiele
  let xg = 0, tore = 0, f = 0, schuesse = 0, tx = 0; const k = K.neueKarriere({ name: 'X' }, 'xgspiel'); let letzter = null, lz = null;
  for (let i = 0; i < 24; i++) {
    const g = new Game(makeParams('perTeam=3&penalty=0&dauer=1'), 'xg' + i, { match: true, human: -1, botLevel: 1 + i % 3, sonder: true }), z = new Spielzahlen(g); // alle drei Tormannstufen: xG gilt für den Durchschnitt
    while (g.rules.phase !== 'end' && g.t < 400) z.schritt(g.step([]));
    const b = bericht(z, 3), [a, c] = [z.sp.slice(0, 3), z.sp.slice(3)];
    if (!nah(sum(a, (x) => x.xg), sum(c, (x) => x.xgg), 1e-6) || !nah(sum(c, (x) => x.xg), sum(a, (x) => x.xgg), 1e-6) || !nah(b.er.xg, sum(c, (x) => x.xg), 1e-9)) f++;
    if (z.sp.some((x) => x.xg > x.schuss || x.xg < 0) || sum(z.sp, (x) => x.xgt) !== sum(z.sp, (x) => x.tore)) f++;
    xg += sum(z.sp, (x) => x.xg); tore += sum(z.sp, (x) => x.tore); schuesse += sum(z.sp, (x) => x.schuss); tx += z.tore.filter((t) => t.wer >= 0 && !(t.xg > 0)).length;
    const namen = k.elf.slice(0, 3).map((id) => k.kader.find((x) => x.id === id).name);
    if (i === 0) { const s = K.naechstes(k), ge = S.gegnerElf(k, s.gegner, 3), folge = g.rules.goals.map((x) => ({ t: x.t, team: x.team, pts: x.pts, own: x.own, wer: x.own || x.scorer < 0 ? null : x.team ? ge[x.scorer - 3].name : namen[x.scorer] })); letzter = K.eintragen(k, { tore: [...g.score], sieger: g.score[0] > g.score[1] ? 0 : 1, pro: 3, folge, zahlen: b }).buch; lz = { z, s }; }
  }
  ok('Chancen der einen = Chancen gegen den Tormann der anderen, höchstens 1 je Schuss', !f, f);
  ok('xG und Tore liegen über 24 Spiele beisammen', xg / tore > 0.8 && xg / tore < 1.25, `${xg.toFixed(1)} xG, ${tore} Tore, ${schuesse} Schüsse`);
  ok('Fast jedes Tor hat eine Chance in Prozent', tx <= 0.1 * tore, `${tx} ohne`);
  const { z, s } = lz, w = S.spielerWerte(k, k.liga), er = w.filter((x) => x.verein === s.gegner), wir = w.filter((x) => x.tier != null);
  ok('Spielbericht: xG beider Mannschaften', nah(letzter.xg[0] / 100, sum(z.sp.slice(0, 3), (x) => x.xg), 0.01) && nah(letzter.xg[1] / 100, sum(z.sp.slice(3), (x) => x.xg), 0.01), letzter.xg.join(' : '));
  ok('Liga: gemessene xG für beide, samt Torhütern', nah(sum(er, (x) => x.xg), letzter.xg[1] / 100, 0.03) && nah(sum(wir, (x) => x.xg), letzter.xg[0] / 100, 0.03) && nah(sum(er, (x) => x.xgg), z.sp[3].xgg, 0.03) && nah(sum(wir, (x) => x.xgg), z.sp[0].xgg, 0.03)); }

{ // Schnell-Ergebnisse gegen euch: jeder Gegner hat in jedem Spiel xG, Summen wie im Spielbericht
  const k = K.neueKarriere({ name: 'S' }, 'xgschnell'); let f = 0, n = 0; while (K.naechstes(k)) { K.eintragen(k, K.schnell(k, 3)); const w = S.spielerWerte(k, k.liga), er = w.filter((x) => x.tier == null); f += er.filter((x) => x.sp !== x.xsp || (x.tw || 0) !== x.xtw).length; n++; }
  ok('Liga: xG für jedes Spiel jedes Gegners, auch nach Schnell-Ergebnissen', n > 3 && !f, `${n} Spieltage, ${f} Abweichungen`);
  const k2 = K.neueKarriere({ name: 'S' }, 'xgschnell2'), geg = K.naechstes(k2).gegner, e = K.eintragen(k2, K.schnell(k2, 3)).buch, er = S.spielerWerte(k2, k2.liga).filter((x) => x.verein === geg);
  ok('Schnell-Ergebnis: xG des Gegners wie im Spielbericht', nah(sum(er, (x) => x.xg), e.xg[1] / 100, 0.03) && nah(sum(er, (x) => x.xgg), e.xg[0] / 100, 0.03), `${sum(er, (x) => x.xg).toFixed(2)} / ${e.xg[1] / 100}`); }

{ // Ausgewürfelte Spiele: über viele Spiele gilt xG = Tore
  const G = [0, 1].map(() => ({ t: 0, x: 0, gt: 0, gx: 0 })); let nan = 0;
  for (let i = 0; i < 12; i++) { const k = K.neueKarriere({ name: 'W' }, 'xgw' + i); for (let sa = 0; sa < 3; sa++) { while (K.naechstes(k)) K.eintragen(k, K.schnell(k, 3)); for (const w of [0, 1, 2]) for (const x of S.spielerWerte(k, w)) { const g = G[x.tier != null ? 0 : 1]; g.t += x.xtore; g.x += x.xg; g.gt += x.xgt; g.gx += x.xgg; } K.saisonAbschluss(k); } nan += ['alle', 0, 1, 2].flatMap((w) => S.spielerWerte(k, w, 'ewig')).filter((x) => Object.values(x).some((v) => typeof v === 'number' && !Number.isFinite(v))).length; }
  ok('Simulierte Spiele: xG passt zu den Toren, vorne und im Tor', G.every((g) => nah(g.x / g.t, 1, 0.08) && nah(g.gx / g.gt, 1, 0.08)), G.map((g) => `${g.x.toFixed(0)}/${g.t}, Tor ${g.gx.toFixed(0)}/${g.gt}`).join(' · ')); ok('Ewige Liste ohne Rechenfehler', !nan); }

{ // Stand aus 0.49: Buch und ewige Werte ohne xG
  const k = K.neueKarriere({ name: 'Alt' }, 'xgalt'), los = (n) => { for (let i = 0; i < n && K.naechstes(k); i++) K.eintragen(k, K.schnell(k, 3)); };
  los(99); K.saisonAbschluss(k); los(5); delete k.st.xg; for (const s of k.st.spiele) { delete s.xg; delete s.gx; } for (const s of Object.values(k.st.ewig)) for (const id of Object.keys(s)) s[id] = s[id].slice(0, 13);
  const txt = JSON.stringify(k), n = K.laden({ getItem: () => txt, setItem() {} }), vor = S.tierWerte(n); ok('Alter Stand lädt, xG beginnt bei null', !!n && S.buchOk(n.st) && vor.length > 0 && vor.every((x) => x.xsp === 0 && x.xg === 0));
  K.eintragen(n, K.schnell(n, 3)); const t = S.tierWerte(n, (sa) => sa === n.saison); ok('… und zählt nur neue Spiele', t.every((x) => x.xsp <= 1 && x.xsp < x.sp) && t.some((x) => x.xg > 0 || x.xgg > 0));
  while (K.naechstes(n)) K.eintragen(n, K.schnell(n, 3)); K.saisonAbschluss(n); ok('Ewige Werte aus altem Stand bleiben Zahlen', [0, 1, 2, 'alle'].flatMap((w) => S.spielerWerte(n, w, 'ewig')).every((x) => Number.isFinite(x.xg) && Number.isFinite(x.xgg) && Number.isFinite(x.xsp))); }

{ // Nach dem Tor ins Netz nachgeschossen (0.49 zählte das als eigenen Schuss)
  const f = { t: 0, players: [0, 0, 0, 1, 1, 1].map((team) => ({ team, x: 0, z: 0, vx: 0, vz: 0 })), rules: { phase: 'play', lastPlay: 1, keeper: [0, 3], goalX: (t) => (t ? 12 : -12) }, lastTouch: 1 }, y = new Spielzahlen(f), schuss = (x) => ({ type: 'kick', kind: 'shot', player: 1, speed: 20, x, y: 0.2, z: 0 });
  y.schritt([schuss(8)]); f.t += 0.1; f.rules.phase = 'goal'; y.schritt([{ type: 'goal', team: 0, scorer: 1 }]); f.t += 0.5; y.schritt([schuss(12.5)]); const a = y.sp[1].schuss, x = y.sp[1].xg; f.t += 3; f.rules.phase = 'kickoff'; y.schritt([{ type: 'restart' }]); f.t += 0.1; f.rules.phase = 'play'; y.schritt([]); f.t += 0.1; y.schritt([schuss(6)]);
  ok('Nachschuss ins Netz zählt nicht, nach dem Anstoß wird wieder gezählt', a === 1 && y.sp[1].schuss === 2 && y.sp[1].tore === 1 && y.sp[1].xg > x && y.tore[0].xg > 0, `${a}, dann ${y.sp[1].schuss}`); }

console.log(schlecht ? `FEHLER (${schlecht})` : `ALLE GRÜN (${gut}/${gut})`); process.exit(schlecht ? 1 : 0);
