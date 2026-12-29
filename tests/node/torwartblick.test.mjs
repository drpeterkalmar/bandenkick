// W1 (Peter 02.12.: „torwart soll im torraum auch seitlich und rückwärts gehen können und immer weg vom tor sehen“): Torwartblick.
// Die letzte Hand im eigenen Torraum schaut ins Feld (Körper höchstens tbKegel° neben der Richtung weg vom eigenen Tor) und geht
// seitlich und rückwärts, ohne den Körper zu drehen – mit Stick (Mensch) und als Bot; ?torwartblick=0 = wie bisher.
// Teile: 1) Kegel je Lage, 2) Stick-Szenen seitlich/rückwärts (an/aus), 3) Ausnahme Ball hinter ihm, 3b) Torwart-Übungen,
// 4) Bot-Spiele (Kegel, Gangarten), 5) Figur: der stehende Fuß gleitet beim Seitschritt/Rückwärtsgehen nicht (Gangart der Figur),
// 6) Gegentore/Fangquote aus der Vergleichsmessung (tests/node/torwartblick_messung.mjs, 30 Spiele je Variante, falls vorhanden).
// Aufruf: node tests/node/torwartblick.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { EMPTY_INPUT } from '../../src/sim/player.js';
import { blickSpiel, addiere, leer, kurz, GNADE } from './torwartblick_probe.mjs';
import { report } from './report.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rows = [];
const check = (name, value, lo, hi, unit, target, note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target, ok, note }); return ok; };
const DEG = 180 / Math.PI;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const P0 = makeParams('');

// Szene: Tormann (Spieler 1, Mannschaft 1, eigenes Tor bei +x) dx m vor dem Tor, Feldspieler weit weg, Ball liegt im Feld (bx m vor dem Tor)
function szene(qs = '', dx = 1.6, dz = 0, bx = 7) {
  const g = new Game(makeParams(qs), 3, { match: true, human: -1, perTeam: [1, 1], bots: false });
  g.rules.phase = 'play';
  const kp = g.players[1], gx = g.rules.goalX(1), v = g.vor(1);
  kp.place(gx + v * dx, dz, v > 0 ? 0 : Math.PI); g.players[0].place(-gx * 0.6, 4, 0); g.rules.updateKeepers(0, true);
  g.ball.place(gx + v * bx, g.P.ballR, 0); g.ball.v.set(0, 0, 0);
  return { g, kp, gx, v, basis: v > 0 ? 0 : Math.PI };
}
// Stick (mx, mz) für T s; Rückgabe: größter Winkel Blick ↔ weg vom Tor, Weg, Tempo am Ende, Blick-Zustand
function stick(qs, mx, mz, T = 0.8, dx = 1.6, dz = 0) {
  const s = szene(qs, dx, dz), { g, kp } = s;
  const x0 = kp.x, z0 = kp.z; let wMax = 0, w = 0;
  for (let i = 0; i < T / DT; i++) {
    g.step([EMPTY_INPUT, { ...EMPTY_INPUT, mx: mx * s.v, mz }]);
    w = Math.abs(wrap(kp.face - s.basis)) * DEG; wMax = Math.max(wMax, w);
  }
  return { wMax, w, weg: Math.hypot(kp.x - x0, kp.z - z0), dx: (kp.x - x0) * s.v, dz: kp.z - z0, v: kp.speed, blick: kp.blick, inBox: g.rules.inBox(1, kp.x, kp.z) };
}

// 1) Kegel je Lage
{
  const { g, kp, gx, v } = szene();
  check('Kegel im Torraum', kp.blickKegel(g) * DEG, P0.tbKegel - 0.01, P0.tbKegel + 0.01, '°', P0.tbKegel);
  kp.place(gx + v * (P0.torraum + P0.tbRand / 2), 0, 0);
  check('… halb im Übergang (tbRand/2 vor dem Torraum)', kp.blickKegel(g) * DEG, (P0.tbKegel + 180) / 2 - 0.01, (P0.tbKegel + 180) / 2 + 0.01, '°', (P0.tbKegel + 180) / 2);
  kp.place(gx + v * (P0.torraum + P0.tbRand + 0.1), 0, 0);
  check('… weiter draußen frei', kp.blickKegel(g) * DEG, 180, 180, '°', 180);
  kp.place(gx + v * 1.5, 0, 0);
  check('Feldspieler im eigenen Torraum: frei', g.players[0].blickKegel(g) * DEG, 180, 180, '°', 180);
  g.rules.handsOffTeam = 1;
  check('Übung ohne Hände (handsOffTeam): frei', kp.blickKegel(g) * DEG, 180, 180, '°', 180);
  const a = szene('torwartblick=0');
  check('?torwartblick=0: frei', a.kp.blickKegel(a.g) * DEG, 180, 180, '°', 180);
}

// 2) Stick: seitlich und rückwärts ohne Körperdrehung (Stick halb: 0,5 × Lauftempo)
{
  const vS = 0.5 * P0.vRun;
  const s = stick('', 0, 0.5), sL = stick('', 0, -0.5), r = stick('', -0.5, 0, 0.6, 2.7);
  check('Stick seitlich (rechts): Körper bleibt zum Feld (größter Winkel)', s.wMax, 0, 25, '°', 0, `Weg quer ${s.dz.toFixed(2)} m, längs ${s.dx.toFixed(2)} m`);
  check('… quer gelaufen', s.dz, 1.2, Infinity, 'm', null);
  check('… Tempo seitlich = tbSeit × Stick-Tempo', s.v, vS * P0.tbSeit * 0.95, vS * P0.tbSeit * 1.05, 'm/s', vS * P0.tbSeit);
  check('Stick seitlich (links): Körper bleibt zum Feld', sL.wMax, 0, 25, '°', 0, `Weg quer ${sL.dz.toFixed(2)} m`);
  check('Stick rückwärts: Körper bleibt zum Feld', r.wMax, 0, 10, '°', 0, `Weg zum Tor ${(-r.dx).toFixed(2)} m, im Torraum: ${r.inBox}`);
  check('… rückwärts gelaufen', -r.dx, 0.8, Infinity, 'm', null);
  check('… Tempo rückwärts = tbRueck × Stick-Tempo', r.v, vS * P0.tbRueck * 0.95, vS * P0.tbRueck * 1.05, 'm/s', vS * P0.tbRueck);
  check('… Blick-Zustand 1 (Blick ins Feld)', r.blick, 1, 1, '', 1);
  const s0 = stick('torwartblick=0', 0, 0.5), r0 = stick('torwartblick=0', -0.5, 0, 0.6, 2.7);
  check('?torwartblick=0 seitlich: dreht wie bisher zur Laufrichtung', s0.w, 80, 100, '°', 90, `Tempo ${s0.v.toFixed(2)} m/s (ohne Abschlag)`);
  check('?torwartblick=0 rückwärts: dreht wie bisher (Rücken zum Feld)', r0.w, 170, 180, '°', 180);
  check('?torwartblick=0: volles Tempo', s0.v, vS * 0.95, vS * 1.05, 'm/s', vS);
  // Ball seitlich vor ihm: schaut zum Ball, aber nie weiter als der Kegel (Ball fast an der Grundlinie)
  const b = szene('', 1.6, 0, 7); b.g.ball.place(b.gx + b.v * 0.3, P0.ballR, 2.8);
  for (let i = 0; i < 0.6 / DT; i++) b.g.step([]);
  check('Ball seitlich hinter der Torraum-Mitte: Körper an der Kegelgrenze', Math.abs(wrap(b.kp.face - b.basis)) * DEG, P0.tbKegel - 1, P0.tbKegel + 0.01, '°', P0.tbKegel);
}

// 3) Ausnahme: Ball liegt nah hinter ihm und er muss ihn mit dem Fuß spielen (Pass vorgemerkt) – dann darf er sich drehen
{
  const a = szene('', 2.2, 0, 7); a.g.ball.place(a.gx + a.v * 1.1, P0.ballR, 0.15);
  let w2 = 0, z2 = 0;
  for (let i = 0; i < 0.7 / DT; i++) {
    a.g.step([EMPTY_INPUT, { ...EMPTY_INPUT, pass: i === 0 }]);
    if (a.kp.blick === 2) z2++;
    w2 = Math.max(w2, Math.abs(wrap(a.kp.face - a.basis)) * DEG);
  }
  check('Ausnahme: Ball hinter ihm + Pass vorgemerkt → Blick frei (Zustand 2)', z2 * DT, 0.05, Infinity, 's', null);
  check('… dreht sich über den Kegel hinaus zum Ball', w2, P0.tbKegel + 10, 180, '°', null);
  const b = szene('', 2.2, 0, 7); b.g.ball.place(b.gx + b.v * 1.1, P0.ballR, 0.15);
  let w1 = 0;
  for (let i = 0; i < 0.7 / DT; i++) { b.g.step([EMPTY_INPUT, EMPTY_INPUT]); w1 = Math.max(w1, Math.abs(wrap(b.kp.face - b.basis)) * DEG); }
  check('… ohne Kick: bleibt im Kegel (Ball hinter ihm)', w1, 0, P0.tbKegel + 0.01, '°', P0.tbKegel);
}

// 3b) Torwart-Übungen (Mensch ist letzte Hand, Stick hin und her): Blick ins Feld wie im Spiel
for (const id of ['tw_serie', 'tw_reaktion', 'tw_1gegen1']) {
  const g = new Game(makeParams(''), 7, { challenge: id });
  let box = 0, b1 = 0, wMax = 0;
  for (let i = 0; i < 12 / DT; i++) {
    g.step([{ ...EMPTY_INPUT, mx: (i * DT) % 4 < 1 ? -0.4 : 0, mz: Math.sin(i * DT * 2.1) * 0.6 }]);
    const me = g.players[g.human], R = g.rules;
    if (R.keeper[me.team] !== me.id || !R.inBox(me.team, me.x, me.z) || me.hand.mode === 'dive' || me.hand.mode === 'ground') continue;
    box++; if (me.blick === 1) b1++;
    wMax = Math.max(wMax, Math.abs(wrap(me.face - (g.vor(me.team) > 0 ? 0 : Math.PI))) * DEG);
  }
  check(`Übung ${id}: Blick ins Feld (Anteil der Torraum-Zeit)`, 100 * b1 / Math.max(1, box), 95, 100, '%', 100, `${(box * DT).toFixed(1)} s im Torraum`);
  check(`… größter Winkel Körper ↔ weg vom Tor`, wMax, 0, P0.tbKegel + 2, '°', P0.tbKegel);
}

// 4) Bot-Spiele (Stufe 2 gegen 2, 2 × 1 min, 3 Seeds): im Torraum nie mit dem Rücken zum Feld, Kegel gehalten, Seitschritt und Rückwärtsgehen
{
  const s = leer();
  for (const seed of [11, 12, 13]) { const r = blickSpiel(seed, 'dauer=1'); r.seed = seed; addiere(s, r); }
  const k = kurz(s);
  check('Bot: Zeit im Torraum (letzte Hand auf den Füßen)', k.torraumS, 60, Infinity, 's', null);
  check(`Bot: über dem Kegel (Blick ins Feld, ab ${GNADE} s nach Aufstehen/Ausnahme)`, k.ueberMax, 0, 2, '°', 0, `${k.ueberS.toFixed(2)} s; Ausnahme ${k.ausnahmeAnteil.toFixed(2)} % der Zeit`);
  check('Bot: Rücken zum Feld (> 90°) außerhalb Ausnahme/Aufstehen', s.rueckenBlickT, 0, 0, 's', 0, `insgesamt ${k.rueckenAnteil.toFixed(2)} % (Ausnahme, erste ${GNADE} s nach Hechten/Aufstehen)`);
  check('Bot: Seitschritt-Anteil der Torraum-Zeit', k.gang.seit, 10, Infinity, '%', null, `Median ${k.tempo.seitMed.toFixed(2)} m/s, p90 ${k.tempo.seitP90.toFixed(2)} m/s`);
  check('Bot: Rückwärts-Anteil', k.gang.rueck, 3, Infinity, '%', null, `Median ${k.tempo.rueckMed.toFixed(2)} m/s`);
  check('Bot: Hänger / Numerik', k.haenger + k.fehler, 0, 0, '', 0);
  const s0 = leer();
  for (const seed of [11, 12, 13]) { const r = blickSpiel(seed, 'dauer=1&torwartblick=0'); r.seed = seed; addiere(s0, r); }
  const k0 = kurz(s0);
  check('?torwartblick=0 (Vergleich): Rücken zum Feld wie bisher', k0.rueckenAnteil, 10, 100, '%', null, `Seitschritt ${k0.gang.seit.toFixed(1)} %, rückwärts ${k0.gang.rueck.toFixed(1)} %`);
}

// 5) Figur (Node, echte Avatare): Seitschritt und Rückwärtsgehen ohne Gleiten der Füße
{
  let A = null, THREE = null, Avatar = null;
  try { ({ A, THREE } = await (await import('./avatar_node.mjs')).ladeAvatare(['Fuchs'])); ({ Avatar } = await import('../../src/render/avatars.js')); } catch (e) { rows.push({ name: 'Figur laden', value: 0, lo: 1, hi: 1, unit: '', target: 1, ok: false, note: String(e).slice(0, 120) }); }
  if (A) {
    const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
    // Figur wie im Spiel (Sicherheitsnetz traeg aus – im Spiel nur mit ?traeg=1; es glättet schnelle Beinbewegungen nach). Ein Fuß
    // gilt als stehend, solange sein Knöchel höchstens 1,2 cm über seinem tiefsten Stand im Lauf ist; gemessen wird sein Tempo am Boden.
    const gang = (vx, vz, tb) => {
      const av = new Avatar(A, 'Fuchs', 1, { shadows: false, traeg: false });
      const fr = []; let minAbst = 9, hubMax = 0;
      for (let i = 0; i < 180; i++) {
        const t = i / 60;
        const pl = { face: 0, speed: Math.hypot(vx, vz), vx, vz, plant: 0, kickT: 9, kickFoot: 1, techT: 9, tech: '', hand: { mode: 'none', dx: 0, dz: 0, t: 0, T: 0.38 }, jumpY: 0, air: null, fall: null, slide: null, P: { slideGroundT: 0.6, torwartblick: tb }, blick: tb ? 1 : 0 };
        av.update(1 / 60, pl, { x: vx * t, z: vz * t, t, keeper: true, face: 0 });
        av.root.updateMatrixWorld(true);
        if (i >= 60) fr.push(['L', 'R'].map((s) => av.bones[`Bip01_${s}_Foot`].getWorldPosition(new THREE.Vector3())));
      }
      const sp = [];
      for (let k = 0; k < 2; k++) {
        const minY = Math.min(...fr.map((f) => f[k].y));
        hubMax = Math.max(hubMax, Math.max(...fr.map((f) => f[k].y)) - minY);
        for (let i = 1; i < fr.length; i++) if (fr[i][k].y <= minY + 0.012 && fr[i - 1][k].y <= minY + 0.012) sp.push(Math.hypot(fr[i][k].x - fr[i - 1][k].x, fr[i][k].z - fr[i - 1][k].z) * 60);
      }
      for (const f of fr) minAbst = Math.min(minAbst, f[0].distanceTo(f[1]));
      return { gleit: med(sp), n: sp.length, minAbst, hubMax, tbS: av.tbS };
    };
    for (const v of [1.4, 2.5]) {
      const s = gang(0, v, 1), sL = gang(0, -v, 1), r = gang(-v, 0, 1), s0 = gang(0, v, 0), r0 = gang(-v, 0, 0), vor = gang(v, 0, 1);
      check(`Figur seitlich ${v} m/s: stehender Fuß gleitet (Median)`, Math.max(s.gleit, sL.gleit), 0, 0.1, 'm/s', 0, `ohne Gangart ${s0.gleit.toFixed(2)} m/s; Nachstellschritt ${s.tbS.toFixed(2)}, ${s.n} Proben`);
      check(`… Schwungfuß hebt ab (${v} m/s seitlich)`, s.hubMax, 0.04, Infinity, 'm', null);
      check(`… Knöchel überkreuzen nicht (${v} m/s seitlich)`, Math.min(s.minAbst, sL.minAbst), 0.1, Infinity, 'm', null);
      // (rückwärts läuft der Gehzyklus der Clips rückwärts – er gleitet so wenig wie vorwärts, Toleranz 0,3 m/s)
      check(`Figur rückwärts ${v} m/s: stehender Fuß gleitet (Median)`, r.gleit, 0, vor.gleit + 0.3, 'm/s', vor.gleit, `vorwärts ${vor.gleit.toFixed(2)} m/s; ohne Gangart (Vorwärts-Zyklus, „Moonwalk“) ${r0.gleit.toFixed(2)} m/s`);
    }
  }
}

// 6) Vergleichsmessung (tests/node/torwartblick_messung.mjs 30 1 → tests/out/torwartblick_messung_30_1.json), falls vorhanden
{
  const f = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'torwartblick_messung_30_1.json');
  if (existsSync(f)) {
    const m = JSON.parse(readFileSync(f, 'utf8')), a = m.varianten.an, b = m.varianten.aus;
    if (a && b) {
      check('Messung 30 Spiele: Gegentore je Spiel an/aus', 100 * (a.toreJeSpiel / b.toreJeSpiel - 1), -10, 10, '%', 0, `${a.toreJeSpiel.toFixed(2)} gegen ${b.toreJeSpiel.toFixed(2)}`);
      check('… Fangquote an/aus', 100 * (a.fangquote / b.fangquote - 1), -10, 10, '%', 0, `${a.fangquote.toFixed(1)} % gegen ${b.fangquote.toFixed(1)} %`);
      check('… Hänger (an)', a.haenger, 0, b.haenger, '', 0);
    }
  } else rows.push({ name: 'Vergleichsmessung (30 Spiele) nicht vorhanden – node tests/node/torwartblick_messung.mjs', value: 0, lo: -Infinity, hi: Infinity, unit: '', target: null, ok: true, note: 'Info' });
}
process.exit(report('Torwartblick (W1, Peter 02.12.)', rows, 'torwartblick') ? 0 : 1);
