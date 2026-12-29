// Spielspaß n2 (Peter 28.11.2026: „alles umsetzen“): Sonderregeln – Bonus-Stern (?stern), Regel-Karten (?regelkarten),
// Aufholen (?aufholen), Trickname-Platz (?trickplatz). Regler und Wirkung im Kleinen; Selbstspiel-Messung: n2_probe.mjs.
// Aufruf: node tests/node/n2.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { LEVELS } from '../../src/sim/bots.js';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const ALT = 'stern=1&goldEnde=0'; // Regeln wie bis 0.16.1 (Peter 02.12.: Stern aus, Goldener Ball nur in den letzten 30 s)
const P = makeParams(ALT);
const neu = (qs = '', seed = 3) => new Game(makeParams(ALT + (qs ? '&' + qs : '')), seed, { match: true, human: 1, botLevel: 2, sonder: true });
const bis = (g, t, f) => { let n = 0; while (g.rules.clock < t && n++ < 120 * 400) { g.step([]); if (f) f(g.events); } };

yes('Standard seit 0.16.2: stern 0, goldEnde 30 (Peter 02.12.)', makeParams('').stern === 0 && makeParams('').goldEnde === 30 && makeParams('').regelkarten === 1);
{ // neuer Standard im Spiel: kein Stern, eine Karte „Goldener Ball“ 30 s vor dem Abpfiff bis zum Ende, kein Bandentor ×2
  const g = new Game(makeParams('dauer=1'), 3, { match: true, human: 1, botLevel: 2, sonder: true }); const ev = [];
  let n = 0; while (g.rules.phase !== 'end' && n++ < 120 * 400) { for (const e of g.step([])) if (['stern', 'regel', 'regelende'].includes(e.type)) ev.push({ ...e, t: g.rules.clock, half: g.rules.half }); if (g.rules.clock >= 119.5) break; }
  const r = ev.filter((e) => e.type === 'regel');
  yes('Standard: kein Stern, genau eine Karte „Goldener Ball“ bei 1:30 von 2:00 (zweite Halbzeit) bis zum Abpfiff, kein Bandentor ×2',
    !ev.some((e) => e.type === 'stern') && r.length === 1 && r[0].id === 'gold' && Math.abs(r[0].t - 90) < 0.1 && r[0].half === 2 && Math.abs(r[0].bis - 120) < 1e-6 && !!g.sonder.gold && !ev.some((e) => e.type === 'regelende'),
    JSON.stringify(r.map((e) => [e.id, +e.t.toFixed(1), e.bis])));
}
yes('alt (stern=1&goldEnde=0): stern 1, regelkarten 1, aufholen 1, trickplatz 1; ?…=0 schaltet aus',
  P.stern === 1 && P.regelkarten === 1 && P.aufholen === 1 && P.trickplatz === 1 &&
  makeParams('stern=0').stern === 0 && makeParams('regelkarten=0').regelkarten === 0 && makeParams('aufholen=0').aufholen === 0 && makeParams('trickplatz=0').trickplatz === 0);
yes('ohne opts.sonder (Tests, Training) und mit allen Reglern aus: keine Sonderregeln',
  !new Game(P, 1, { match: true, human: 1 }).sonder && !neu('stern=0&regelkarten=0&aufholen=0').sonder && !new Game(P, 1, { challenge: 'elfmeter' }).sonder);

// eigener Zufall: Ball und Spieler laufen bis zum ersten Stern genau wie ohne Sonderregeln
{
  const a = neu('botTempo=0&goldBoostHz1=0&aufholBlau=0&aufholTor=0&sonntag=0'), b = new Game(makeParams(''), 3, // (W2212: botTempo hebt im echten Spiel bewusst das Bot-Tempo → hier aus; 26.12.: Aufholboost der 1. Halbzeit ebenso)
    { match: true, human: 1, botLevel: 2 });
  let gleich = true; for (let i = 0; i < 120 * 20; i++) { a.step([]); b.step([]); if (a.ball.p.x !== b.ball.p.x || a.ball.p.z !== b.ball.p.z) { gleich = false; break; } }
  yes('Sonderregeln ändern Ball/Bots nicht (20 s Selbstspiel deckungsgleich, eigener Zufallsstrom)', gleich);
}
// Stern erscheint in der ersten Minute, in der Hälfte vor dem blauen Tor; Ball hindurch → nächstes Tor ×2
{
  const g = neu(); let st = null; bis(g, 40, (ev) => { for (const e of ev) if (e.type === 'stern' && !st) st = { ...e, t: g.rules.clock }; });
  yes('Bonus-Stern erscheint vor 60 s Spielzeit, in der blauen Hälfte, mit Abstand zur Bande', st && st.t < 60 && st.x > 0 && st.x < g.cage.hx - 3 && Math.abs(st.z) < g.cage.hz - 1.5, st ? `bei ${st.t.toFixed(1)} s, x ${st.x.toFixed(1)} z ${st.z.toFixed(1)}` : 'keiner');
  const s = g.sonder;
  if (!s.stern) s.stern = { x: 3, z: 0, bis: g.rules.clock + 10 };
  g.ball.held = -1; g.ball.place(s.stern.x, g.ball.r, s.stern.z); g.ball.v.set(0, 0, 0); g.lastTouch = 1; g.rules.phase = 'play';
  const ev = []; g.events.length = 0; s.update(); ev.push(...g.events);
  yes('Ball durch den Stern (letzte Berührung Orange) → Ereignis sterngeholt, Orange-Bonus läuft', ev.some((e) => e.type === 'sterngeholt' && e.team === 0) && s.bonus[0] && !s.stern);
  const vor = g.score[0]; g.events.length = 0; g.rules.onGoal(1);
  const e = g.events.find((x) => x.type === 'goal');
  yes('nächstes Tor von Orange zählt doppelt (Grund „stern“), Bonus danach verbraucht', g.score[0] - vor === 2 && e.pts === 2 && e.gruende.includes('stern') && !s.bonus[0], `+${g.score[0] - vor}`);
}
// Regel-Karten: Goldener Ball zur Hälfte der 1. Halbzeit, Bandentor mit der 2. Halbzeit, wieder Gold zur Hälfte der 2.
{
  const g = neu(); const k = []; bis(g, 2 * g.rules.halfLen - 1, (ev) => { for (const e of ev) if (e.type === 'regel') k.push([e.id, Math.round(g.rules.clock)]); });
  const H = g.rules.halfLen;
  yes('Regel-Karten: gold bei ½ Halbzeit, bande bei Halbzeit 2, gold bei 1½ – höchstens 60 s Abstand', k.length === 3 && k[0][0] === 'gold' && Math.abs(k[0][1] - H / 2) <= 1 && k[1][0] === 'bande' && Math.abs(k[1][1] - H) <= 4 && k[2][0] === 'gold', JSON.stringify(k));
  const h = neu('dauer=0.5'); const k2 = []; bis(h, 2 * h.rules.halfLen - 0.5, (ev) => { for (const e of ev) if (e.type === 'regel') k2.push(Math.round(h.rules.clock)); });
  yes('kurzes Spiel (?dauer=0.5): Karten im selben Takt (Anteil der Halbzeit)', k2.length === 3 && Math.abs(k2[0] - 15) <= 1, k2.join(','));
  check('Regel-Karten aus (?regelkarten=0): keine Karte', (() => { const x = neu('regelkarten=0'); let n = 0; bis(x, 130, (ev) => { for (const e of ev) if (e.type === 'regel') n++; }); return n; })(), 0, 0, '', 0);
}
{
  const g = neu(); const s = g.sonder; g.rules.phase = 'play';
  s.gold = { bis: g.rules.clock + 10 };
  const vor = g.score[1]; g.rules.onGoal(-1);
  yes('Goldener Ball: Tor von Blau zählt doppelt (Stand vorher gleich)', g.score[1] - vor === 2);
  s.gold = null; s.bande = { bis: 999 }; s.kick = { team: 0, bande: true }; g.rules.phase = 'play';
  const v0 = g.score[0]; g.rules.onGoal(1);
  yes('Bandentor-Karte: Schuss von Orange mit Bandenkontakt → 2 Punkte', g.score[0] - v0 === 2);
  s.kick = { team: 0, bande: false }; g.rules.phase = 'play'; const v1 = g.score[0]; g.rules.onGoal(1);
  yes('… ohne Bandenkontakt → 1 Punkt', g.score[0] - v1 === 1);
}
// Aufholen
{
  const g = neu(); const s = g.sonder, b0 = g.bots.L[1];
  g.score = [0, 2]; s.aufholen(); const L2 = g.bots.L[1];
  g.score = [0, 3]; s.aufholen(); const L3 = g.bots.L[1];
  g.score = [2, 3]; s.aufholen(); const L0 = g.bots.L[1];
  yes('Orange 2 hinten → Blau schwächer (Reaktion langsamer), 3 hinten → Stufe 1, aufgeholt → wieder Stufe 2',
    L2.react > b0.react && L2.react < LEVELS[1].react && L3.react === LEVELS[1].react && L0 === b0 && g.bots.L[0] === LEVELS[2], `react ${b0.react} → ${L2.react.toFixed(3)} → ${L3.react} → ${L0.react}`);
  g.score = [0, 2]; s.aufholen(); s.gold = { bis: g.rules.clock + 9 }; g.rules.phase = 'play'; const v = g.score[1]; g.rules.onGoal(-1);
  yes('Schutz: liegt Orange 2 hinten, zählt ein Tor von Blau auch beim Goldenen Ball nur einfach', g.score[1] - v === 1);
  const x = neu('aufholen=0'); x.score = [0, 4]; x.sonder.aufholen();
  yes('?aufholen=0: Blau bleibt gleich stark', x.bots.L[1] === LEVELS[2]);
  const y = new Game(makeParams(''), 3, { match: true, human: -1, botLevel: 2, sonder: true }); y.score = [0, 4]; y.sonder.aufholen();
  yes('nur Bots (kein Mensch): kein Aufholen', y.bots.L[1] === LEVELS[2]);
}
process.exit(report('n2 Sonderregeln (Stern, Regel-Karten, Aufholen)', rows) ? 0 : 1);
