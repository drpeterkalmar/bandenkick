// Peter 13.12.2026: (1) „Die 2 sek Schusssperre für den Gegenspieler nach Torwartabspiel funktioniert auch noch nicht.“ (?tormannSperre=0)
// (2) „Ball Kontrolle geht noch immer sehr schlecht, wenn ich mit dem Ball stehen bleibe rollt er mir einfach von den Füßen weg.“ (?ballStopp=0)
// Messungen: sperre_luecke_probe.mjs (Selbstspiel), ballstopp_probe.mjs (Lauf, dann Stick los). Aufruf: node tests/node/w1312.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { luecke } from './sperre_luecke_probe.mjs';
import { stoppSerie, duell } from './ballstopp_probe.mjs';
import { dribbleLosses } from './dribble_probe.mjs';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', 1, note);
const P = makeParams('');

// 1 Schusssperre nach jedem Abspiel des Tormanns
yes('1: Standard tormannSperre 1, ?tormannSperre=0 = aus', P.tormannSperre === 1 && makeParams('tormannSperre=0').tormannSperre === 0);
{
  // Tormann spielt den Ball mit dem Fuß (Befreiung) – vorher keine Sperre
  const fuss = (qs) => {
    const g = new Game(makeParams(qs), 7, { match: true, human: -1 }); g.rules.phase = 'play'; g.bots = null;
    const R = g.rules, kp = g.players[R.keeper[0]], o = g.players.find((p) => p.team === 1 && p.id !== R.keeper[1]), m = g.players.find((p) => p.team === 0 && p.id !== kp.id);
    const s = Math.sign(-R.goalX(0)) || 1;
    kp.place(kp.x, 0, s > 0 ? 0 : Math.PI); g.ball.place(kp.x + s * 0.45, g.ball.r, 0); g.lastTouch = kp.id; kp.kickT = 9;
    kp.kick({ kind: 'clear', api: true, target: [0, 2], technique: 'vollspann', speed: 14, elev: 20, noise: 1, dir: [s, 0], age: 0 }, g, 0);
    const gekickt = g.events.some((e) => e.type === 'kick' && e.player === kp.id);
    const t0 = g.t, r = { gekickt, sofort: R.schussSperre(o), eigen: R.schussSperre(m) };
    g.t = t0 + 1.9; r.t19 = R.schussSperre(o);
    g.t = t0 + 2.05; r.t205 = R.schussSperre(o);
    return r;
  };
  const a = fuss(''), b = fuss('tormannSperre=0');
  yes('1: Tormann-Abspiel mit dem Fuß → Gegner 2 s gesperrt (sofort, +1,9 s ja, +2,05 s nein), eigenes Team nie',
    a.gekickt && a.sofort && a.t19 && !a.t205 && !a.eigen, JSON.stringify(a));
  yes('1: ?tormannSperre=0 (0.17.4) → nach Fuß-Abspiel keine Sperre', b.gekickt && !b.sofort && !b.t19, JSON.stringify(b));
  // Abwurf, Mitspieler nimmt sofort an (Schutz endet nach 0,1 s): Sperre mindestens 2 s ab dem Abspiel und 2 s ab Schutz-Ende
  const g = new Game(makeParams(''), 5, { match: true, human: -1 }); g.rules.phase = 'play'; g.bots = null;
  const R = g.rules, kp = g.players[R.keeper[0]], m = g.players.find((p) => p.team === 0 && p.id !== kp.id), o = g.players.find((p) => p.team === 1 && p.id !== R.keeper[1]);
  g.ball.held = kp.id; kp.hand.mode = 'hold';
  const t0 = g.t;
  R.release(kp, m.x, m.z, 'throw', 1);
  g.t = t0 + 0.1; R.touch(m);
  g.t = t0 + 2.05; const t205 = R.schussSperre(o);
  g.t = t0 + 2.2; const t22 = R.schussSperre(o);
  yes('1: Abwurf, Mitspieler berührt nach 0,1 s → Gegner bis 2,1 s gesperrt', t205 && !t22, `+2,05 s ${t205}, +2,2 s ${t22}`);
}
{
  // Selbstspiel (Seed 1300, die Fuß-Klärungen mit Gegner-Schuss nach 0,41 und 0,62 s lagen in diesem Spiel)
  // rabona=0, groundT=0.5: Rabona (0.21.0) und schnelleres Aufstehen des Tormanns (0.23.0) verändern den Spielverlauf – dieses Spiel hätte
  // sonst auch ohne Sperre keinen solchen Schuss mehr und prüfte nichts
  // 26.12.: dasselbe für die Regler aus 0.35.0 (Anstoß, enge Mitnahme, Passannahme, Aufholhilfen)
  const spiel = 'rabona=0&groundT=0.5&anstossKreis=0&anstossGut=0&mitnahmeEng=0&sonntag=0&annahmeFest=0&empfLauf=0&goldBoostHz1=0&aufholBlau=0&aufholTor=0&boostMild=0&torwartLinie=0&botSchuss=1&ristfix=0&akroLiegen=0'; // 31.12.: ebenso der Tormann auf der Linie (0.44.0) und 0.49
  const alt = luecke(spiel + '&tormannSperre=0', 1), neu = luecke(spiel, 1);
  check('1: Selbstspiel: Gegner-Schüsse ≤ 2 s nach einem Abspiel des Tormanns', neu.bis2s, 0, 0, '', 0, `0.17.4 ${alt.bis2s} (${JSON.stringify(alt.nachAbspiel)}), jetzt ${neu.bis2s}; Schüsse gesamt ${alt.schuesse} → ${neu.schuesse}`);
  check('… ebenso im Standard (mit Rabona)', luecke('', 1).bis2s, 0, 0, '', 0);
  check('… 0.17.4 hatte solche Schüsse (Probe misst)', alt.bis2s, 1, Infinity, '', null);
}

// 2 Ball unter der Sohle
{
  const alt = stoppSerie('ballStopp=0'), neu = stoppSerie(''), altZ = stoppSerie('ballStopp=0', { zufall: true }), neuZ = stoppSerie('', { zufall: true });
  yes('2: Standard ballStopp 1, ?ballStopp=0 = aus', P.ballStopp === 1 && makeParams('ballStopp=0').ballStopp === 0);
  check('2: Lauf (6,4 m/s), Stick los: Balltempo nach 0,3 s (Ø)', neu.v03, 0, 1.2, 'm/s', null, `0.17.4 ${alt.v03} m/s`);
  check('… Abstand Ball–Fuß nach 1 s (größter von 36)', neu.d1max, 0, 0.5, 'm', null, `0.17.4 ${alt.d1max} m; nach 2 s ${alt.d2max} → ${neu.d2max} m`);
  check('… Ballverluste (Ball > 1,5 m vom Fuß)', neu.verluste, 0, 0, '', 0, `0.17.4 ${alt.verluste}`);
  check('2: Kinderhand-Führen, dann Stick los: Balltempo nach 0,3 s (Ø)', neuZ.v03, 0, 1.2, 'm/s', null, `0.17.4 ${altZ.v03} m/s`);
  check('… Abstand nach 1 s (größter von 90)', neuZ.d1max, 0, 0.5, 'm', null, `0.17.4 ${altZ.d1max} m`);
  check('… Ballverluste', neuZ.verluste, 0, 0, '', 0, `0.17.4 ${altZ.verluste}`);
  const dA = duell('ballStopp=0'), dN = duell('');
  check('2: Zweikampf – Bot erobert den Ball des stehenden Menschen (40 Versuche, 8 s) wie bisher', dN.won, Math.max(1, dA.won - 4), dA.won + 8, '', null, `0.17.4 ${dA.won} (Ø ${dA.t} s), jetzt ${dN.won} (Ø ${dN.t} s)`);
  const lA = dribbleLosses('ballStopp=0', 1), lN = dribbleLosses('', 1);
  check('2: Selbstspiel (Bots, 1 Spiel): Ballverluste beim Führen je Minute nicht schlechter', lN.losses / lN.minutes, 0, lA.losses / lA.minutes + 1e-9, '/min', null, `0.17.4 ${(lA.losses / lA.minutes).toFixed(2)}, jetzt ${(lN.losses / lN.minutes).toFixed(2)}`);
}

process.exit(report('Wünsche 13.12. (Schusssperre nach jedem Tormann-Abspiel, Ball unter der Sohle)', rows) ? 0 : 1);
