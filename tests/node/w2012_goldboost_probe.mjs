// W2012 (Peter 20.12.2026): Szenario-Probe für den geheimen Gold-Boost. Start 2 s vor dem Goldenen Ball (letzte goldEnde s der
// 2. Halbzeit, nach dem Seitenwechsel) mit Rückstand von Orange (Mannschaft 0), Anstoß Orange; gespielt bis zum Abpfiff.
//   art „bot“:    Bot gegen Bot (kein Mensch, kein Aufholen)
//   art „mensch“: Mensch-Ersatz auf Orange (human 1, einfacher Test-Spieler wie n2_probe: zum Ball, Stick aufs Tor, alle 0,5 s Kick),
//                 Mitspieler und Blau Bots – wie im echten Spiel inkl. Aufholen-Regel
// Je Lauf eine JSON-Zeile (an eine Datei angehängt, damit lange Messungen in kurzen Teilen laufen können).
// Aufruf: node tests/node/w2012_goldboost_probe.mjs <stand z. B. 0:2> <bot|mensch> <alt|neu> <seedVon> <seedBis> [datei] [query]
//   alt = ?goldBoost=0 (Stand 0.17.9), neu = Standardwerte; query hängt weitere Regler an (Feinjustieren)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { appendFileSync } from 'node:fs';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';

export const VOR = 2; // s Vorlauf vor dem Goldenen Ball

// einfacher Test-Spieler (Mensch-Ersatz): zum Ball laufen, am Ball Stick aufs gegnerische Tor (W2: Seite beachten) und alle 0,5 s Kick
export function einfach(g) {
  const me = g.players[g.human], b = g.ball, gx = g.vor(me.team) * g.cage.hx;
  const dx = b.p.x - me.x, dz = b.p.z - me.z, d = Math.hypot(dx, dz) || 1;
  if (d > 0.9) return { ...EMPTY_INPUT, mx: dx / d, mz: dz / d, passDown: false, shotDown: false };
  const tx = gx - me.x, tz = -me.z, t = Math.hypot(tx, tz) || 1;
  return { ...EMPTY_INPUT, mx: tx / t, mz: tz / t, passDown: false, shotDown: (g.tick % 60) < 6 };
}

// Spiel kurz vor dem Goldenen Ball mit Stand st = [Orange, Blau] aufsetzen
export function goldStart(qs, seed, st, art) {
  const P = makeParams(qs);
  const g = new Game(P, seed, { match: true, human: art === 'mensch' ? 1 : -1, sonder: true });
  const R = g.rules, end = 2 * R.halfLen;
  if (P.seitenwechsel) { g.seite = -1; if (g.sonder) g.sonder.seitenwechsel(); }
  R.half = 2; R.firstKickoff = 1;
  R.clock = Math.max(R.halfLen, end - P.goldEnde - VOR);
  g.score[0] = st[0]; g.score[1] = st[1];
  R.kickoff(0);
  g.events.length = 0;
  return g;
}

export function lauf(qs, seed, st, art) {
  const g = goldStart(qs, seed, st, art), R = g.rules, S = g.sonder, end = 2 * R.halfLen;
  const tore = []; let gleichAktiv = 0, gbTicks = [0, 0], gbMax = 0, ohneGold = 0;
  while (g.t < 120) {
    const inp = [];
    if (art === 'mensch' && R.phase === 'play') inp[g.human] = einfach(g);
    g.step(inp);
    for (const e of g.events) if (e.type === 'goal') tore.push({ t: +R.clock.toFixed(2), team: e.team, pts: e.pts || 1 });
    if (S) {
      const w0 = S.gbW(0), w1 = S.gbW(1);
      if (R.phase === 'play' && g.score[0] === g.score[1] && Math.max(w0, w1) > 0.01) gleichAktiv++;
      if (R.phase === 'play' && !S.gold && Math.max(w0, w1) > 0.01) ohneGold++;
      if (w0 > 0.5) gbTicks[0]++; if (w1 > 0.5) gbTicks[1]++;
      gbMax = Math.max(gbMax, w0, w1);
    }
    if (R.phase === 'end' || R.golden || R.pen || R.clock >= end) break;
  }
  const d = g.score[1] - g.score[0];
  return { seed, st, art, end: [...g.score], d, heran: d <= 1, ausgleich: d <= 0, fuehrung: d < 0, tore,
    wechsel: S ? S.stats.gbWechsel : 0, gleichAktiv, ohneGold, gbS: gbTicks.map((n) => +(n / 120).toFixed(2)), gbMax: +gbMax.toFixed(3), faults: g.faults };
}

if (process.argv[1] && process.argv[1].endsWith('w2012_goldboost_probe.mjs')) {
  const [stand = '0:2', art = 'bot', variante = 'neu', von = '1', bis = '5', datei = '', extra = ''] = process.argv.slice(2);
  const st = stand.split(':').map(Number);
  const qs = [variante === 'alt' ? 'goldBoost=0' : '', extra].filter(Boolean).join('&');
  const t0 = Date.now(), zeit = +(process.env.ZEIT || 0); // ZEIT=s: danach keinen neuen Lauf mehr beginnen (Messung in kurzen Teilen)
  for (let s = +von; s <= +bis; s++) {
    if (zeit && (Date.now() - t0) / 1000 > zeit) break;
    const r = { variante, extra, ...lauf(qs, s, st, art) };
    if (datei) appendFileSync(datei, JSON.stringify(r) + '\n'); else console.log(JSON.stringify(r));
  }
}
