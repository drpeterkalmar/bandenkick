// W1 (Peter 02.12.: „torwart soll im torraum auch seitlich und rückwärts gehen können und immer weg vom tor sehen“): Messwerkzeug
// für den Torwartblick im Bot-Selbstspiel. Je Spiel (playGame aus selfplay.mjs, 2 × 4 min, Stufe 2 gegen 2 bzw. LEVELS) zählt es Tore,
// Schüsse, Fangen/Abwehren/Hechten, Hänger und Numerik-Fehler und verfolgt jede letzte Hand im eigenen Torraum (Spiel läuft, steht
// auf den Füßen): Winkel Blick ↔ Richtung „weg vom eigenen Tor“ (Rücken zum Feld = > 90°), Zustand player.blick (1 Blick ins
// Feld, 2 Ausnahme), Bewegung relativ zum Blick (vorwärts / seitlich / rückwärts, Tempo).
// Aufruf: node tests/node/torwartblick_probe.mjs [Spiele=6] [Query] [Seed-Start=1]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { playGame } from './selfplay.mjs';
import { DT } from '../../src/sim/step.js';
import { pathToFileURL } from 'node:url';

const DEG = 180 / Math.PI;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const GNADE = 0.5; // s: so lange darf er sich nach Beginn des Blicks (neuer Tormann, Ausnahme vorbei, aufgestanden) ins Feld drehen

export function leer() {
  return { games: 0, goals: 0, shots: 0, catch: 0, parry: 0, dive: 0, stuck: 0, faults: 0, stuckList: [],
    boxT: 0, rueckenT: 0, rueckenBlickT: 0, maxWinkel: 0, ausnahmeT: 0, blickT: 0, ueberT: 0, ueberMax: 0, ueberWo: null,
    gang: { vor: 0, seit: 0, rueck: 0, steht: 0 }, vSeit: [], vRueck: [], vVor: [] };
}

// Ein Bot-Spiel messen; kegel = P.tbKegel (°) für die Prüfung „im Kegel“
export function blickSpiel(seed, qs = '', levels = [2, 2]) {
  const r = leer();
  const lauf = [{ id: -1, t: 0 }, { id: -1, t: 0 }]; // je Mannschaft: Tormann und Zeit seit Beginn des Blicks (Zustand 1, steht)
  let kegel = 80;
  const st = playGame(seed, { qs, levels, onStep: (g, ev) => {
    const R = g.rules;
    kegel = g.P.tbKegel;
    for (const e of ev) {
      if (e.type === 'kick' && e.kind === 'shot') r.shots++;
      else if (e.type === 'catch') r.catch++;
      else if (e.type === 'parry') r.parry++;
      else if (e.type === 'dive') r.dive++;
    }
    if (R.phase !== 'play') { lauf[0].t = lauf[1].t = 0; return; }
    for (let team = 0; team < 2; team++) {
      const kp = g.players[R.keeper[team]];
      if (!kp) continue;
      const L = lauf[team];
      if (L.id !== kp.id) { L.id = kp.id; L.t = 0; }
      const steht = kp.hand.mode === 'none' || kp.hand.mode === 'hold';
      const frei = steht && !kp.air && !kp.fall && !kp.slide && !(kp.skill2 && !kp.skill2.frei);
      L.t = frei && kp.blick === 1 ? L.t + DT : 0;
      if (!R.inBox(team, kp.x, kp.z) || !frei) continue;
      const basis = g.vor(team) > 0 ? 0 : Math.PI, w = Math.abs(wrap(kp.face - basis)) * DEG;
      r.boxT += DT;
      if (w > 90) { r.rueckenT += DT; if (kp.blick === 1 && L.t >= GNADE) r.rueckenBlickT += DT; }
      r.maxWinkel = Math.max(r.maxWinkel, w);
      if (kp.blick === 2) r.ausnahmeT += DT;
      if (kp.blick === 1) {
        r.blickT += DT;
        if (L.t >= GNADE && w > kegel + 0.5) {
          r.ueberT += DT;
          if (w - kegel > r.ueberMax) { r.ueberMax = w - kegel; r.ueberWo = { seed, t: +g.t.toFixed(2), team, w: +w.toFixed(1), x: +kp.x.toFixed(2), z: +kp.z.toFixed(2), seit: +L.t.toFixed(2) }; }
        }
      }
      // Bewegung relativ zum Blick
      const v = Math.hypot(kp.vx, kp.vz);
      if (v < 0.3) { r.gang.steht += DT; continue; }
      const c = (kp.vx * Math.cos(kp.face) + kp.vz * Math.sin(kp.face)) / v;
      if (c > 0.7) { r.gang.vor += DT; if (g.tick % 6 === 0) r.vVor.push(v); }
      else if (c < -0.7) { r.gang.rueck += DT; if (g.tick % 6 === 0) r.vRueck.push(v); }
      else { r.gang.seit += DT; if (g.tick % 6 === 0) r.vSeit.push(v); }
    }
  } });
  r.games = 1; r.goals = st.goals[0] + st.goals[1]; r.stuck = st.stuck.length; r.faults = st.faults; r.stuckList = st.stuck;
  return r;
}

export function addiere(a, b) {
  for (const k of ['games', 'goals', 'shots', 'catch', 'parry', 'dive', 'stuck', 'faults', 'boxT', 'rueckenT', 'rueckenBlickT', 'ausnahmeT', 'blickT', 'ueberT']) a[k] += b[k];
  for (const k of Object.keys(a.gang)) a.gang[k] += b.gang[k];
  a.vSeit.push(...b.vSeit); a.vRueck.push(...b.vRueck); a.vVor.push(...b.vVor);
  a.stuckList.push(...b.stuckList.map((s) => ({ ...s, seed: b.seed })));
  a.maxWinkel = Math.max(a.maxWinkel, b.maxWinkel);
  if (b.ueberMax > a.ueberMax) { a.ueberMax = b.ueberMax; a.ueberWo = b.ueberWo; }
  return a;
}
export function serie(qs = '', n = 6, seed0 = 1, levels = [2, 2]) {
  const s = leer();
  for (let i = 0; i < n; i++) { const r = blickSpiel(seed0 + i, qs, levels); r.seed = seed0 + i; addiere(s, r); }
  return s;
}
const q = (a, p) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * (b.length - 1)))]; };
export function kurz(s) {
  const fq = s.catch + s.parry ? 100 * s.catch / (s.catch + s.parry) : 0, gt = s.gang.vor + s.gang.seit + s.gang.rueck + s.gang.steht || 1;
  return {
    spiele: s.games, toreJeSpiel: s.goals / s.games, schuesseJeSpiel: s.shots / s.games, toreJeSchuss: 100 * s.goals / Math.max(1, s.shots),
    fangquote: fq, fangenJeSpiel: s.catch / s.games, abwehrJeSpiel: s.parry / s.games, hechtenJeSpiel: s.dive / s.games, haenger: s.stuck, fehler: s.faults,
    torraumS: s.boxT, rueckenAnteil: 100 * s.rueckenT / Math.max(1e-9, s.boxT), rueckenBlickS: s.rueckenBlickT, maxWinkel: s.maxWinkel, ausnahmeAnteil: 100 * s.ausnahmeT / Math.max(1e-9, s.boxT),
    ueberS: s.ueberT, ueberMax: s.ueberMax, ueberWo: s.ueberWo,
    gang: { vor: 100 * s.gang.vor / gt, seit: 100 * s.gang.seit / gt, rueck: 100 * s.gang.rueck / gt, steht: 100 * s.gang.steht / gt },
    tempo: { seitMed: q(s.vSeit, 0.5), seitP90: q(s.vSeit, 0.9), rueckMed: q(s.vRueck, 0.5), rueckP90: q(s.vRueck, 0.9), vorMed: q(s.vVor, 0.5), vorP90: q(s.vVor, 0.9) },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = +(process.argv[2] || 6), qs = process.argv[3] || '', s0 = +(process.argv[4] || 1);
  const t0 = performance.now();
  const s = serie(qs, n, s0);
  const k = kurz(s);
  console.log(JSON.stringify({ qs, seeds: [s0, s0 + n - 1], ...k, haengerListe: s.stuckList.slice(0, 5), sek: +((performance.now() - t0) / 1000).toFixed(1) }));
}
