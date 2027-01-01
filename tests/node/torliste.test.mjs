// Wunsch 09.12.2026 (Peter: „Und mehr Highlights. Und jedes Tor als replay verfügbar machen“) – Logik ohne Browser:
//  1) Clip-Speicher: höchstens hlSpeicher Clips, darüber fällt der rangniedrigste heraus (Szene < Eigentor < Tor), alte Regel mit 0
//  2) Reihenfolgen: Halbzeit bis hlHalb (nur 1. HZ, bestes zuerst), Abpfiff bis hlEnde (bestes zuletzt = „Tor des Spiels“), 0 = alle,
//     Szenen ohne Tor füllen nur auf; Alt-Schalter ?hlHalb=2&hlEnde=3 = Ablauf bis 08.12.
//  3) Tor-Liste: Einträge = Tore (Spielreihenfolge, Stand nach dem Tor, Spielminute, auch Eigentor, ×2), ohne Tor leer, Penalty-Tore nicht;
//     angezeigt wird die Spielzeit als m:ss (Entscheidung des Auftraggebers 09.12.: mehrere Tore je Minute bei 1,5 min je Halbzeit)
//  4) H4 Szenen ohne Tor: Parade (Ball wäre ins Tor), Pfosten/Latte ab Mindesttempo; Rang hinter allen Toren, nicht in der Liste
//  5) Bot-Spiele wie im Spiel (Kopie der Aufzeichnung EDIT_DELAY s nach jedem Tor bzw. jeder Szene, merkeClip mit P.hlSpeicher): jedes
//     Tor hat einen Clip, Liste = rules.goals, Stand = Spielstand, Eigentor eines echten Spiels, Szenen füllen auf; Speicher je Clip; Dauer
//     der Folge mit 4 und 6 Clips (TV-Wiederholung und Fan-Edit laufen aus ihrer Kopie durch); drei Spiele hintereinander: kein Anwachsen
// Aufruf: node tests/node/torliste.test.mjs   (≈ 25 s)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import v8 from 'node:v8';
import vm from 'node:vm';
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { ReplayRecorder, ReplayDirector, findContact } from '../../src/sim/replay.js';
import { FanEdit, EDIT_DELAY } from '../../src/sim/fanedit.js';
import { merkeClip, merkeTor, besteTore, besterTorClip, highlightFolge, torWert, torListe, torNummer, torAngaben, szeneAus, szeneZiel, recKopie, clipBytes, hlRang } from '../../src/sim/highlights.js';
import { spielzeit } from '../../src/ui/torliste.js';
import { report } from './report.mjs';

v8.setFlagsFromString('--expose_gc');
const gc = vm.runInNewContext('gc');
// Peter 23.12. (alle Tore und Paraden, Torwart steht schneller auf): hier die Werte vom 09.12.; die neuen prüft w2312.test.mjs
const ALT_HL = 'hlSpeicher=12&hlHalb=4&hlEnde=6&hlReihe=0&hlParadeKmh=50&hlFang=1';
const rows = [];
const check = (name, value, lo, hi, unit = '', target = null, note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target, ok, note }); return ok; };
const ja = (name, cond, note = '') => check(name, cond ? 1 : 0, 1, 1, '', null, note);
const info = (name, value, unit = '', note = '') => rows.push({ name, value, lo: -Infinity, hi: Infinity, unit, target: null, ok: true, note });

// ---------- 1) Clip-Speicher ----------
{
  const L = [], raus = [];
  // 13 Tore (Wert 10…130, abwechselnd Halbzeit 1/2), dazwischen ein Eigentor mit hohem Wert und eine Szene
  const neu = [];
  for (let i = 0; i < 13; i++) neu.push({ id: 'T' + i, wert: 10 + 10 * i, halbzeit: i < 7 ? 1 : 2, own: false });
  neu.splice(3, 0, { id: 'E', wert: 999, halbzeit: 1, own: true });
  neu.splice(6, 0, { id: 'S', wert: 500, halbzeit: 1, szene: 'parade' });
  for (const x of neu) { const r = merkeClip(L, x, 12); if (r) raus.push(r.id); }
  check('Speicher: höchstens 12 Clips', L.length, 12, 12, 'Clips', 12);
  ja('Speicher: zuerst fällt die Szene, dann das Eigentor, dann das schwächste Tor', raus.join() === 'S,E,T0', `raus: ${raus.join(', ')}`);
  ja('Speicher: Reihenfolge der Liste bleibt die Zeit', L.map((x) => x.id).join() === neu.filter((x) => !raus.includes(x.id)).map((x) => x.id).join());
  const L2 = []; for (const x of [{ id: 'a', wert: 50, halbzeit: 1 }, { id: 'b', wert: 99, halbzeit: 1, own: true }]) merkeClip(L2, x, 12);
  ja('Speicher: Eigentor bleibt, solange Platz ist', L2.length === 2);
  // alte Regel (hlSpeicher = 0): je Halbzeit die besten 3, wie merkeTor
  const A = [], B = [];
  for (const x of neu) { merkeClip(A, { ...x }, 0); merkeTor(B, { ...x }); }
  ja('Speicher: hlSpeicher = 0 = je Halbzeit die besten 3 (bis 08.12.)', A.map((x) => x.id).join() === B.map((x) => x.id).join() && A.filter((x) => x.halbzeit === 1).length === 3, A.map((x) => x.id).join(' '));
  ja('Rang: Szene < Eigentor < Tor (auch bei höherem Wert)', hlRang({ wert: 900, szene: 'pfosten' }) < hlRang({ wert: 5, own: true }) && hlRang({ wert: 900, own: true }) < hlRang({ wert: 1 }));
}

// ---------- 2) Reihenfolgen ----------
{
  const L = [];
  for (const [w, h] of [[50, 1], [80, 1], [30, 1], [60, 1], [95, 1], [70, 2], [40, 2], [85, 2]]) L.push({ wert: w, halbzeit: h });
  L.push({ wert: 99, halbzeit: 1, own: true });
  const fH = highlightFolge(L, 'halbzeit', { halb: 4, ende: 6 });
  ja('Halbzeit: 4 Clips, nur 1. HZ, bestes zuerst', fH.length === 4 && fH.map((f) => f.x.wert).join() === '95,80,60,50' && fH[0].titel === '⭐ HALBZEIT-HIGHLIGHTS 1/4', fH.map((f) => f.x.wert).join());
  const fE = highlightFolge(L, 'ende', { halb: 4, ende: 6 });
  ja('Abpfiff: 6 Clips aufsteigend, bestes zuletzt = TOR DES SPIELS', fE.length === 6 && fE.map((f) => f.x.wert).join() === '50,60,70,80,85,95' && fE[5].titel === '🏆 TOR DES SPIELS' && fE[0].titel === '⭐ HIGHLIGHTS 1/6', fE.map((f) => f.x.wert + ' ' + f.titel).join(' | '));
  ja('0 = alle: Halbzeit alle 6 der 1. HZ (Eigentor zuletzt), Abpfiff alle 9', highlightFolge(L, 'halbzeit', { halb: 0 }).length === 6 && highlightFolge(L, 'halbzeit', { halb: 0 })[5].x.own && highlightFolge(L, 'ende', { ende: 0 }).length === 9);
  const P = makeParams(ALT_HL), ALT = makeParams('hlHalb=2&hlEnde=3&hlSpeicher=0&torliste=0');
  ja('Werte: hlSpeicher 12, hlHalb 4, hlEnde 6, torliste 1', P.hlSpeicher === 12 && P.hlHalb === 4 && P.hlEnde === 6 && P.torliste === 1);
  const alt = (art) => highlightFolge(L, art, { halb: ALT.hlHalb, ende: ALT.hlEnde }).map((f) => f.titel + f.x.wert).join();
  ja('Alt-Schalter ?hlHalb=2&hlEnde=3: Ablauf bis 08.12. (2 bzw. 3, gleiche Titel)', alt('halbzeit') === highlightFolge(L, 'halbzeit').map((f) => f.titel + f.x.wert).join() && alt('ende') === highlightFolge(L, 'ende').map((f) => f.titel + f.x.wert).join() && ALT.hlSpeicher === 0 && ALT.torliste === 0, alt('ende'));
  // Szenen füllen nur auf, Titel der Szene, nie „Tor des Spiels“
  const S = [{ wert: 40, halbzeit: 1 }, { wert: 70, halbzeit: 2 }, { wert: 300, halbzeit: 1, szene: 'parade' }, { wert: 200, halbzeit: 2, szene: 'pfosten' }, { wert: 100, halbzeit: 2, szene: 'parade' }];
  const fS = highlightFolge(S, 'ende', { ende: 6 });
  ja('Szenen: füllen auf, vor den Toren, bestes Tor zuletzt', fS.length === 5 && fS.slice(0, 3).every((f) => f.x.szene) && fS[4].x.wert === 70 && fS[4].titel === '🏆 TOR DES SPIELS' && fS[0].titel === '🧤 GLANZPARADE' && fS[1].titel === '💥 PFOSTEN', fS.map((f) => f.titel).join(' | '));
  ja('Szenen: bei genug Toren keine Szene; Halbzeit Szene hinter dem Tor', highlightFolge([...S, ...[1, 2, 3, 4, 5].map((i) => ({ wert: i, halbzeit: 1 }))], 'ende', { ende: 6 }).every((f) => !f.x.szene) && highlightFolge(S, 'halbzeit', { halb: 4 }).map((f) => f.x.szene || 'tor').join() === 'tor,parade');
  ja('Tor des Spiels (Knopf): bestes Tor, nie eine Szene', besterTorClip(S).wert === 70 && besterTorClip([{ wert: 1, szene: 'parade' }]) === null);
}

// ---------- 3) Tor-Liste (künstlich) ----------
{
  const goals = [{ t: 30, team: 0, scorer: 1, own: false, pts: 1 }, { t: 75, team: 1, scorer: -1, own: true, pts: 1 }, { t: 130, team: 0, scorer: 2, own: false, pts: 2 }, { t: 140, team: 1, scorer: 4, pen: true }];
  const infos = [{ tech: 'volley', kmh: 82 }, { tech: '', kmh: 40, ownBy: 1 }, { tech: 'vollspann', kmh: 95 }];
  const clips = [{ nr: 0, rec: {} }, { nr: 2, rec: {} }, { nr: 1, szene: 'parade' }];
  const T = torListe(goals, infos, clips);
  ja('Liste: ein Eintrag je Tor (Penalty-Tor nicht)', T.length === 3 && T.map((e) => e.n).join() === '1,2,3');
  ja('Liste: Stand nach dem Tor (×2 zählt doppelt), Spielminute', T.map((e) => e.stand.join(':')).join() === '1:0,1:1,3:1' && T.map((e) => e.minute).join() === '1,2,3', T.map((e) => `${e.minute}' ${e.stand.join(':')}`).join(', '));
  const uhr = (t) => spielzeit(t);
  ja('Anzeige: Spielzeit m:ss statt Minute (0:00, 0:30, 0:59, 1:15, 2:10, 12:05; negativ/fehlend = 0:00)', [0, 30, 59.99, 75, 130.7, 725].map(uhr).join() === '0:00,0:30,0:59,1:15,2:10,12:05' && uhr(-3) === '0:00' && uhr(undefined) === '0:00',
    goals.slice(0, 3).map((g) => uhr(g.t)).join(', '));
  const zwei = torListe([{ t: 61, team: 0, scorer: 1 }, { t: 89.5, team: 1, scorer: 4 }]);
  ja('Anzeige: zwei Tore in derselben Minute sind unterscheidbar', zwei[0].minute === zwei[1].minute && uhr(61) !== uhr(89.5), `Minute ${zwei[0].minute}' beide, m:ss ${uhr(61)} / ${uhr(89.5)}`);
  ja('Liste: Eigentor zählt für die andere Mannschaft, mit Spieler', T[1].own && T[1].team === 1 && T[1].ownBy === 1 && T[1].scorer === -1);
  ja('Liste: Clip je Tor (Szene zählt nicht als Clip des Tors)', !!T[0].clip && T[1].clip === null && !!T[2].clip && T[0].tech === 'volley' && T[2].kmh === 95);
  ja('Liste: ohne Tor leer (auch ohne rules.goals)', torListe([]).length === 0 && torListe(undefined).length === 0);
  ja('Tor-Nummer: letztes Tor der Mannschaft mit gleichem Eigentor-Kennzeichen', torNummer(goals.slice(0, 3), { team: 0, own: false }) === 2 && torNummer(goals.slice(0, 2), { team: 1, own: true }) === 1 && torNummer([], { team: 0 }) === -1);
}

// ---------- 4) H4 Szenen (künstlich) ----------
{
  const cage = { hx: 10, gw: 1.5, gH: 2 }, ball = (px, py, pz, vx, vy, vz) => ({ p: { x: px, y: py, z: pz }, v: { x: vx, y: vy, z: vz } });
  const pf = szeneAus({ type: 'post', tag: 'post', x: 10 }, ball(9, 1, 1.4, 20, 0, 1), cage), la = szeneAus({ type: 'post', tag: 'bar', x: -10 }, ball(-9, 1.9, 0, -15, 1, 0), cage);
  ja('Szene Pfosten/Latte ab 40 km/h, Bande nicht, langsam nicht', pf && pf.szene === 'pfosten' && pf.kmh === 72 && la && la.latte && !szeneAus({ type: 'post', tag: 'board' }, ball(9, 1, 1, 20, 0, 0), cage) && !szeneAus({ type: 'post', tag: 'post', x: 10 }, ball(9, 1, 1.4, 8, 0, 1), cage), `Pfosten ${pf && pf.kmh} km/h`);
  const pa = szeneAus({ type: 'parry', player: 3 }, ball(8.5, 0.8, 0.2, 22, 1, 0.5), cage);
  ja('Szene Parade: Ball wäre ins Tor (ab 50 km/h); daneben, zu langsam, vom Tor weg: keine', pa && pa.szene === 'parade' && !szeneAus({ type: 'parry' }, ball(8.5, 0.8, 0.2, 22, 1, 25), cage)
    && !szeneAus({ type: 'catch' }, ball(8.5, 0.8, 0.2, 12, 0, 0), cage) && !szeneAus({ type: 'parry' }, ball(8.5, 0.8, 0.2, -22, 0, 0), cage) && !!szeneAus({ type: 'catch' }, ball(-8, 1, -0.5, -25, 2, 0), cage, { fang: 1 }) && !szeneAus({ type: 'catch' }, ball(-8, 1, -0.5, -25, 2, 0), cage));
  const rec = { events: [{ type: 'kick', player: 5, t: 9.2 }, { type: 'kick', player: 2, t: 9.6 }, { type: 'post', t: 10 }] }, players = [0, 1, 2, 3, 4, 5].map((i) => ({ id: i, team: i < 3 ? 0 : 1 }));
  const zP = szeneZiel(pf, { type: 'post' }, 10, rec, players), zA = szeneZiel(pa, { type: 'parry', player: 4 }, 10, rec, players);
  ja('Szenen-Clip: Pfosten → letzter Schütze, Parade → Tormann, Seite des Tors', zP.scorer === 2 && zP.team === 0 && zP.side === 1 && zA.scorer === 4 && zA.team === 1 && zA.szene === 'parade');
}

// ---------- 5) Bot-Spiele wie im Spiel ----------
// wie src/main.js: Aufzeichnung je Takt, EDIT_DELAY s nach dem Tor Kopie + torAngaben + torNummer + merkeClip(P.hlSpeicher)
function spiel(q, seed, zust) {
  const P = makeParams(q);
  const g = new Game(P, seed, { match: true, human: -1, botLevels: [2, 2] });
  const rec = new ReplayRecorder(g.players.length);
  zust.liste = []; zust.infos = []; // neues Spiel: alles des vorigen freigeben (main.js hlFreigeben)
  let fang = null, ende = false, halbzeit = null, hzFaellig = false, sz = null;
  zust.szenen = [];
  while (g.t < 900 && !(ende && !fang)) {
    const ev = g.step([]);
    rec.record(g, ev);
    // H4 wie main.js hlSzenen: Tor im Takt → keine Szene; eine zur selben Zeit; nur im laufenden Spiel; Ball einen Takt vorher
    if (P.hlszenen && P.highlights) {
      if (ev.some((e) => e.type === 'goal')) sz = null;
      else if (!sz && g.rules.phase === 'play' && !(g.rules.clock >= 2 * g.rules.halfLen && !g.rules.golden)) for (const e of ev) {
        if (e.type !== 'parry' && e.type !== 'catch' && e.type !== 'post') continue;
        const vor = rec.frameAt(g.t - DT, {});
        const s = szeneAus(e, vor && vor.ball, g.cage, { paradeKmh: P.hlParadeKmh, pfostenKmh: P.hlPfostenKmh, fang: P.hlFang });
        if (s) { sz = { s, e: { ...e }, tEv: g.t - DT, t: g.t + EDIT_DELAY, halbzeit: g.rules.half }; break; }
      }
    }
    for (const e of ev) {
      if (e.type === 'goal') fang = { goal: { ...e, t: g.t - DT }, t: g.t + EDIT_DELAY, halbzeit: g.rules.half };
      if (e.type === 'halftime') hzFaellig = true;
      if (e.type === 'end') ende = true;
    }
    if (fang && g.t >= fang.t) {
      const kopie = recKopie(rec), k = findContact(kopie, fang.goal), a = torAngaben(fang.goal, k, g.players);
      const nr = torNummer(g.rules.goals, fang.goal);
      zust.infos[nr] = a;
      const raus = merkeClip(zust.liste, { rec: kopie, goal: fang.goal, wert: torWert(a.kmh, k && k.tech), halbzeit: fang.halbzeit, own: !!fang.goal.own, nr }, P.hlSpeicher);
      if (raus) raus.rec = null;
      fang = null;
    }
    if (sz && g.t >= sz.t) {
      const kopie = recKopie(rec), raus = merkeClip(zust.liste, { rec: kopie, goal: szeneZiel(sz.s, sz.e, sz.tEv, kopie, g.players), wert: sz.s.kmh, halbzeit: sz.halbzeit, own: false, szene: sz.s.szene, nr: -1 }, P.hlSpeicher);
      if (raus) raus.rec = null;
      zust.szenen.push({ ...sz.s, t: sz.tEv, halbzeit: sz.halbzeit });
      sz = null;
    }
    // Halbzeit-Folge wie im Spiel erst, wenn die Kopie eines Tors kurz vor der Pause gemerkt ist
    if (hzFaellig && !fang) { halbzeit = highlightFolge(zust.liste, 'halbzeit', { halb: P.hlHalb, ende: P.hlEnde }); hzFaellig = false; }
  }
  return { g, P, liste: zust.liste, infos: zust.infos, szenen: zust.szenen, halbzeit, ende: highlightFolge(zust.liste, 'ende', { halb: P.hlHalb, ende: P.hlEnde }) };
}
const dauer = (folge, P, g) => {
  let tv = 0, fe = 0, alle = true;
  for (const f of folge) {
    const D = new ReplayDirector(f.x.rec, f.x.goal, { regie: true, fancam: !!P.fancam });
    let n = 0; while (!D.done && n < 4000) { D.update(1 / 60); n++; }
    alle = alle && D.done && n > 60;
    tv += D.realTotal;
    if (f.x.szene) { fe += D.realTotal; continue; } // Szenen laufen immer als TV-Wiederholung (main.js spieleClip)
    const E = new FanEdit(f.x.rec, f.x.goal, { cage: g.cage, weit: P.replayweit, seed: Math.round(f.x.goal.t * 997) + 5 });
    let m = 0; while (!E.done && m < 4000) { E.update(1 / 60); m++; }
    alle = alle && E.done && m > 60;
    fe += E.realTotal;
  }
  return { tv, fe, alle };
};
const zust = {};
const arrayMB = () => { gc(); gc(); return process.memoryUsage().arrayBuffers / 1e6; };
const mem = [['vorher', arrayMB()]];
// neues Spiel → alles des vorigen freigeben (wie main.js hlFreigeben: Aufzeichnungen der Clips lösen, Listen leeren)
const freigeben = () => { for (const x of zust.liste || []) x.rec = null; zust.liste = []; zust.infos = []; };
const seeds = [4, 6, 18]; // 4 gegen 4, Halbzeit 1 min: seed 4 = 5:2 (5 Tore in der 1. HZ), seed 6 = 4:1 mit Eigentor, seed 18 = 2:0 (Szenen füllen auf; bis 0.17.8 seed 7)
const spitze = [], frei = [];
for (let s = 0; s < seeds.length; s++) {
  // (zusammengeführt mit Teil K: K ändert das Bot-Spiel – die Seeds sind nach dem Spielverlauf ohne K gewählt, deshalb ?vorwaerts=0)
  let S = spiel(`botSchuss=1&dauer=1&spieler=4&vorwaerts=0&rabona=0&groundT=0.5&annahmeFest=0&empfLauf=0&anstossKreis=0&anstossGut=0&mitnahmeEng=0&sonntag=0&goldBoostHz1=0&aufholBlau=0&aufholTor=0&boostMild=0&torwartLinie=0&${ALT_HL}`, seeds[s], zust);
  const name = `Spiel ${s + 1} (seed ${seeds[s]}, ${S.g.score.join(':')}, ${S.liste.length} Clips)`;
  const goals = S.g.rules.goals, T = torListe(goals, S.infos, S.liste);
  check(`${name}: Einträge der Tor-Liste = Tore`, T.length, goals.length, goals.length, 'Tore', goals.length);
  ja(`${name}: jedes Tor hat einen Clip und Technik/km/h, Stand nach dem letzten Tor = Spielstand`, T.every((e) => e.clip && e.clip.rec && e.kmh > 0) && T.length > 0 && T[T.length - 1].stand.join(':') === S.g.score.join(':'));
  const nS = S.liste.filter((x) => x.szene).length;
  info(`${name}: Szenen ohne Tor (Parade/Pfosten), davon gespeichert`, S.szenen.length, '', `${S.szenen.map((x) => `${x.szene} ${x.kmh} km/h${x.latte ? ' Latte' : ''}`).join(', ') || 'keine'}; gespeichert ${nS}; Techniken der Tore: ${T.map((e) => e.tech || '–').join(', ')}`);
  ja(`${name}: Szenen nicht in der Tor-Liste, Folge = Tore zuerst ausgeschöpft (Szenen nur bei weniger Toren als Plätzen)`, T.every((e) => !e.clip.szene)
    && S.ende.filter((f) => !f.x.szene).length === Math.min(S.P.hlEnde, S.liste.filter((x) => !x.szene).length) && (S.ende.some((f) => f.x.szene) ? S.liste.filter((x) => !x.szene).length < S.P.hlEnde : true));
  if (s === 0) {
    check('Spiel 1: Halbzeit-Highlights (bis 4 der 1. HZ)', S.halbzeit.length, 4, 4, 'Clips', 4, S.halbzeit.map((f) => f.titel).join(' | '));
    check('Spiel 1: Highlights nach dem Abpfiff (bis 6)', S.ende.length, 6, 6, 'Clips', 6);
    ja('Spiel 1: bestes zuletzt als TOR DES SPIELS, Folge = beste 6 aufsteigend', S.ende[5].titel === '🏆 TOR DES SPIELS' && besteTore(S.liste, 6).reverse().every((x, i) => S.ende[i].x === x));
    const dH = dauer(S.halbzeit, S.P, S.g), dE = dauer(S.ende, S.P, S.g);
    ja('Spiel 1: alle Clips laufen aus ihrer Kopie durch (TV-Wiederholung und Fan-Edit)', dH.alle && dE.alle);
    info('Dauer Halbzeit-Folge, 4 Clips: TV-Wiederholung (vorher 1,2 s Warten)', +dH.tv.toFixed(1), 's', `Fan-Edit ${dH.fe.toFixed(1)} s`);
    info('Dauer Folge nach dem Abpfiff, 6 Clips: TV-Wiederholung (vorher 2,0 s Warten)', +dE.tv.toFixed(1), 's', `Fan-Edit ${dE.fe.toFixed(1)} s`);
    const je = S.liste.reduce((a, x) => a + clipBytes(x), 0) / S.liste.length / 1e6;
    info('Speicher je Clip (4 gegen 4, Puffer der Aufzeichnung)', +je.toFixed(3), 'MB', `${S.liste.length} Clips = ${(je * S.liste.length).toFixed(2)} MB; 12 Clips ≈ ${(12 * je).toFixed(1)} MB`);
    // Grenze an echten Clips: mit hlSpeicher = 3 bleiben die 3 besten, die Liste zeigt trotzdem alle Tore
    const L3 = []; for (const x of S.liste) merkeClip(L3, { ...x }, 3);
    const T3 = torListe(goals, S.infos, L3);
    ja('Spiel 1, Grenze 3: 3 Clips (die besten), Liste weiter mit allen Toren', L3.length === 3 && T3.length === goals.length && T3.filter((e) => e.clip).length === 3 && besteTore(S.liste, 3).every((x) => L3.some((y) => y.nr === x.nr)));
    for (const x of L3) x.rec = null; // (Kopien der Einträge: sonst hält der Test selbst 3 Clips fest)
  }
  if (s === 1) {
    const eig = T.filter((e) => e.own);
    ja('Spiel 2: Eigentor steht in der Liste (zählt für die andere Mannschaft, mit Spieler, Clip)', eig.length >= 1 && eig.every((e) => e.scorer === -1 && e.clip && (e.ownBy < 0 || S.g.players[e.ownBy].team !== e.team)), `Eigentore ${eig.length}${eig.length ? `, Spieler ${eig[0].ownBy} (Mannschaft ${eig[0].ownBy >= 0 ? S.g.players[eig[0].ownBy].team : '?'}), Tor für ${eig[0].team}` : ''}`);
  }
  if (s === 2) {
    const sz = S.ende.filter((f) => f.x.szene), tore = S.ende.filter((f) => !f.x.szene);
    ja('Spiel 3 (2 Tore): Szenen füllen die Folge auf, vor den Toren, bestes Tor zuletzt als TOR DES SPIELS', sz.length >= 1 && S.ende.length === Math.min(6, S.liste.length) && S.ende.findIndex((f) => !f.x.szene) === sz.length && S.ende[S.ende.length - 1].titel === '🏆 TOR DES SPIELS' && sz.every((f) => f.titel === '🧤 GLANZPARADE' || f.titel === '💥 PFOSTEN'), S.ende.map((f) => f.titel).join(' | '));
    const dS = dauer(sz, S.P, S.g);
    ja('Spiel 3: Szenen-Clips laufen als TV-Wiederholung durch', dS.alle, `${sz.length} Szenen, zusammen ${dS.tv.toFixed(1)} s`);
    void tore;
  }
  spitze.push(arrayMB()); mem.push([name, spitze[spitze.length - 1]]);
  freigeben(); S = null;
  arrayMB(); await new Promise((r) => setTimeout(r, 300)); // (V8 hält den letzten Clip bis zum nächsten Takt, auch beim Stand 0.53 – kein Leck)
  frei.push(arrayMB()); mem.push([`frei ${s + 1}`, frei[frei.length - 1]]);
}
// (nach dem ersten Spiel bleiben einmalig ≈ 1,4 MB Tabellen der Simulation – auch ohne Aufzeichnung und Clips gemessen –, deshalb
// zählt der Stand nach dem ersten Freigeben als Bezug; der Abstand zu „vorher“ steht im Hinweis)
check('Speicher nach drei Spielen hintereinander: nach dem Freigeben kein Anwachsen (Spiel 2 und 3 gegen Spiel 1)', +(Math.max(...frei) - frei[0]).toFixed(2), -1, 1, 'MB', 0, mem.map((m) => `${m[0]}: ${m[1].toFixed(1)} MB`).join(' · '));
check('Speicher mit Clips am Spielende: Spiel 3 nicht größer als das größte davor + 2 MB', +(spitze[2] - Math.max(spitze[0], spitze[1])).toFixed(2), -Infinity, 2, 'MB', null, spitze.map((x) => x.toFixed(1)).join(' / ') + ' MB');
const ok = report('Wunsch 09.12. H – Clip-Speicher, Highlight-Folge, Tor-Liste', rows, 'torliste');
process.exit(ok ? 0 : 1);
