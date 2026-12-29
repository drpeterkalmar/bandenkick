// Peter 02.12. („optional drei Feldspieler“): Messung 4 gegen 4 neben 3 gegen 3 im Bot-Selbstspiel (selfplay.mjs, Zeitraffer).
// Je Spiel: Tore, Pässe (Kick-Ereignisse „pass“, angekommen = nächster Kontakt durch einen Mitspieler), Ballbesitzwechsel im Spiel
// (Mannschaft am Ball wechselt; Anstoß/Abwurf nach Unterbrechung zählt nicht), Hänger, Numerik-Notbremsen, Rechenzeit je Takt.
// Verteilung der Feldspieler (nur im laufenden Spiel, Ball frei): Anteil der Zeit „alle Feldspieler einer Mannschaft ≤ 3 m am Ball“,
// mittlerer Abstand der Feldspieler untereinander, kleinster Abstand zweier Mitspieler, Rollen der Bots.
// Aufruf: node tests/node/vier_probe.mjs [Spiele=30] [qs='dauer=2'] [ab=1]  → misst qs + '&spieler=3' und qs + '&spieler=4'
//   (ab = erster Seed). Ergebnis zusätzlich als JSON in tests/out/vier_probe.json.
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { DT } from '../../src/sim/step.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function messeSpiel(seed, qs) {
  const m = { paesse: 0, paesseAn: 0, wechsel: 0, ticks: 0, alleAmBall: 0, abstand: 0, nahMin: 0, nahUnter1: 0, rollen: {}, felder: 0 };
  let besitz = -1, offenerPass = null, lastTouch = -1;
  const t0 = performance.now();
  const st = playGame(seed, {
    qs,
    onStep(g, ev) {
      const R = g.rules, b = g.ball;
      for (const e of ev) if (e.type === 'kick' && e.kind === 'pass' && e.player != null && e.to !== e.player) { m.paesse++; offenerPass = { from: e.player, team: g.players[e.player].team }; }
      if (g.lastTouch !== lastTouch) {
        if (offenerPass && g.lastTouch >= 0 && g.lastTouch !== offenerPass.from) { if (g.players[g.lastTouch].team === offenerPass.team) m.paesseAn++; offenerPass = null; }
        lastTouch = g.lastTouch;
      }
      if (R.phase !== 'play') { besitz = -1; return; }
      const ot = g.bots.ownerTeam;
      if (ot >= 0) { if (besitz >= 0 && ot !== besitz) m.wechsel++; besitz = ot; }
      if (b.held >= 0 || g.tick % 6) return;
      for (let team = 0; team < 2; team++) {
        const feld = g.players.filter((p) => p.team === team && p.id !== R.keeper[team]);
        if (feld.length < 2) continue;
        m.ticks++;
        if (feld.every((p) => Math.hypot(p.x - b.p.x, p.z - b.p.z) <= 3)) m.alleAmBall++;
        let s = 0, n = 0, mn = 99;
        for (let i = 0; i < feld.length; i++) for (let j = i + 1; j < feld.length; j++) { const d = Math.hypot(feld[i].x - feld[j].x, feld[i].z - feld[j].z); s += d; n++; mn = Math.min(mn, d); }
        m.abstand += s / n; m.nahMin += mn; if (mn < 1) m.nahUnter1++;
        const key = feld.map((p) => g.bots.brain[p.id].role).sort().join('+');
        m.rollen[key] = (m.rollen[key] || 0) + 1;
      }
    },
  });
  const ms = performance.now() - t0;
  return {
    seed, tore: st.goals[0] + st.goals[1], stand: st.score.join(':'), haenger: st.stuck.length, stuck: st.stuck.slice(0, 3), fehler: st.faults,
    paesse: m.paesse, paesseAn: m.paesseAn, wechsel: m.wechsel, spielzeit: st.t, usTakt: ms * 1000 / (st.t / DT), torwartWechsel: st.keeperSwitches,
    alleAmBall: m.alleAmBall / Math.max(1, m.ticks), abstand: m.abstand / Math.max(1, m.ticks), nahMin: m.nahMin / Math.max(1, m.ticks), nahUnter1: m.nahUnter1 / Math.max(1, m.ticks),
    rollen: m.rollen, schuesse: st.kicks.shot || 0, phase: st.phase,
  };
}

export function zusammen(liste) {
  const mw = (k) => liste.reduce((a, r) => a + r[k], 0) / liste.length;
  const rollen = {};
  for (const r of liste) for (const [k, v] of Object.entries(r.rollen)) rollen[k] = (rollen[k] || 0) + v;
  const summe = Object.values(rollen).reduce((a, b) => a + b, 0) || 1;
  const top = Object.entries(rollen).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${(100 * v / summe).toFixed(0)} %`);
  return {
    spiele: liste.length, tore: mw('tore'), paesse: mw('paesse'), paesseAn: mw('paesseAn'), quote: liste.reduce((a, r) => a + r.paesseAn, 0) / Math.max(1, liste.reduce((a, r) => a + r.paesse, 0)),
    wechsel: mw('wechsel'), schuesse: mw('schuesse'), torwartWechsel: mw('torwartWechsel'), haenger: liste.reduce((a, r) => a + r.haenger, 0), fehler: liste.reduce((a, r) => a + r.fehler, 0),
    nichtFertig: liste.filter((r) => r.phase !== 'end').length, usTakt: mw('usTakt'), alleAmBall: mw('alleAmBall'), abstand: mw('abstand'), nahMin: mw('nahMin'), nahUnter1: mw('nahUnter1'), rollen: top,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = +(process.argv[2] || 30), qs = process.argv[3] || 'dauer=2', ab = +(process.argv[4] || 1);
  const out = {};
  for (const sp of [3, 4]) {
    const liste = [];
    for (let s = ab; s < ab + n; s++) {
      const r = messeSpiel(s, `${qs}&spieler=${sp}`);
      liste.push(r);
      if (r.haenger || r.fehler || r.phase !== 'end') console.log(`  ${sp} gegen ${sp}, Spiel ${s}: Hänger ${r.haenger} ${JSON.stringify(r.stuck)}, Fehler ${r.fehler}, Phase ${r.phase}`);
    }
    const z = zusammen(liste);
    out[sp] = { z, spiele: liste };
    console.log(`${sp} gegen ${sp} (${n} Spiele, ${qs}): Tore ${z.tore.toFixed(2)}, Schüsse ${z.schuesse.toFixed(1)}, Pässe ${z.paesse.toFixed(1)} (angekommen ${(100 * z.quote).toFixed(0)} %), Ballbesitzwechsel ${z.wechsel.toFixed(1)} je Spiel, Wechsel der letzten Hand ${z.torwartWechsel.toFixed(1)}; Hänger ${z.haenger}, Fehler ${z.fehler}, nicht fertig ${z.nichtFertig}; ` +
      `alle Feldspieler ≤ 3 m am Ball ${(100 * z.alleAmBall).toFixed(1)} %, Abstand der Feldspieler ${z.abstand.toFixed(2)} m, engstes Paar ${z.nahMin.toFixed(2)} m (< 1 m: ${(100 * z.nahUnter1).toFixed(1)} %), ${z.usTakt.toFixed(0)} µs/Takt`);
    console.log('   Rollen der Feldspieler (je Mannschaft):', z.rollen.join(' · '));
  }
  try { mkdirSync(new URL('../out/', import.meta.url), { recursive: true }); writeFileSync(new URL('../out/vier_probe.json', import.meta.url), JSON.stringify(out, null, 1)); } catch { /* nur Ausgabe */ }
}
