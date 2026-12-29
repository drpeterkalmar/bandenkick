// W3 (Peter 02.12.2026: „optional drei Feldspieler“): wählbar 4 gegen 4 = Tormann + drei Feldspieler je Mannschaft, Standard bleibt
// 3 gegen 3. Prüft ohne Browser:
//  - Schalter: ?spieler=4 (Kurzform für perTeam), Standard 3; 3 gegen 3 unverändert (Prüfsummen der Richtungs-Probe wie vorher),
//    4 gegen 4 deterministisch,
//  - Anstoß-Aufstellung mit vier je Mannschaft (beide Anstoß-Seiten), „letzte Hand“ = hinterster von vier,
//  - Bot-Rollen mit drei Feldspielern: nie zwei am Ball (Pressing/Jagd/Ballführer höchstens einer), bei Gegnerbesitz zwei Decker auf
//    verschiedenen Gegnern, Verteilung der Feldspieler (nicht zu dritt am Ball),
//  - Bot-Spiele 4 gegen 4 neben 3 gegen 3: keine Hänger, keine Numerik-Notbremsen, Tore/Pässe/Ballbesitzwechsel je Spiel,
//  - Zufallsteams mit acht Tieren (4 Orange, 4 Blau, jedes Tier in beiden Farben), Anzeigename „Löwe“,
//  - Wiederholung (Aufzeichnung, Regie, Kameras), Fan-Edit und Highlights mit acht Spielern,
//  - die zwei neuen Kuscheltiere (Löwe warm/Orange, Pinguin kühl/Blau) an den echten Bewegungen wie tests/node/kuscheltiere.test.mjs,
//    Dreiecke und Zeichenaufrufe der Figuren 6 gegen 8.
// Aufruf: node tests/node/vier.test.mjs [Bot-Spiele je Modus = 6]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { statSync, readFileSync } from 'node:fs';
import { makeParams } from '../../src/sim/params.js';
import { Game, DT } from '../../src/sim/step.js';
import { ReplayRecorder, ReplayDirector, replayCamera, findContact } from '../../src/sim/replay.js';
import { FanEdit, editCamera, EDIT_DELAY } from '../../src/sim/fanedit.js';
import { merkeTor, highlightFolge, torWert } from '../../src/sim/highlights.js';
import { mischeBesetzung, besetzungsRng, tierName } from '../../src/sim/besetzung.js';
import { pruefsumme, ALT_QS, istBasis } from './richtung_probe.mjs';
import { playGame } from './selfplay.mjs';
import { messeSpiel, zusammen } from './vier_probe.mjs';
import { spieler } from './avatar_spieler.mjs';
import { report } from './report.mjs';

const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target: null, ok, note }); return ok; };
const yes = (name, cond, note = '') => check(name, cond ? 1 : 0, 1, 1, '', note);
const info = (name, value, unit = '', note = '') => check(name, value, -Infinity, Infinity, unit, note);
const N = +(process.argv[2] || 6);

// ---------------------------------------------------------------- 1) Schalter, 3 gegen 3 unverändert
yes('Standard 3 je Mannschaft, ?spieler=4 → 4, ?spieler=3 → 3, ?perTeam=4 → 4',
  makeParams('').perTeam === 3 && makeParams('spieler=4').perTeam === 4 && makeParams('spieler=3').perTeam === 3 && makeParams('perTeam=4').perTeam === 4);
// (zusammengeführt mit W1/W2 und den Wünschen vom Abend: Vergleich mit dem Basis-Stand nur mit allen Alt-Schaltern, ALT_QS)
const a1 = pruefsumme('a1', 'dauer=1&' + ALT_QS), b2 = pruefsumme('b2', 'dauer=1&' + ALT_QS), a1s3 = pruefsumme('a1', 'dauer=1&spieler=3&' + ALT_QS);
yes('3 gegen 3 unverändert: Prüfsumme a1 (dauer=1)', istBasis('a1', a1), a1.summe);
yes('3 gegen 3 unverändert: Prüfsumme b2 (dauer=1)', istBasis('b2', b2), b2.summe);
yes('?spieler=3 = Standard (Prüfsumme a1)', a1s3.summe === a1.summe, a1s3.summe);
const v1 = pruefsumme('a1', 'dauer=0.25&spieler=4'), v2 = pruefsumme('a1', 'dauer=0.25&spieler=4');
yes('4 gegen 4 deterministisch (gleicher Seed → gleiche Prüfsumme)', v1.summe === v2.summe && v1.summe !== pruefsumme('a1', 'dauer=0.25').summe, `${v1.summe}, Stand ${v1.stand}`);

// ---------------------------------------------------------------- 2) Anstoß-Aufstellung, letzte Hand
{
  const g = new Game(makeParams('spieler=4'), 7, { match: true, human: -1 });
  const R = g.rules;
  yes('8 Spieler, 4 je Mannschaft', g.players.length === 8 && [0, 1].every((t) => g.players.filter((p) => p.team === t).length === 4));
  let eigeneHaelfte = true, gegnerAbstand = 99, paarMin = 99, hinterster = true;
  for (const team of [0, 1]) {
    g.setupKickoff(team); R.updateKeepers(0, true);
    for (const p of g.players) {
      if (g.vor(p.team) * p.x > 1e-6) eigeneHaelfte = false;
      if (p.team !== team) gegnerAbstand = Math.min(gegnerAbstand, Math.hypot(p.x - g.ball.p.x, p.z - g.ball.p.z));
    }
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) paarMin = Math.min(paarMin, Math.hypot(g.players[i].x - g.players[j].x, g.players[i].z - g.players[j].z));
    for (const t of [0, 1]) {
      const pls = g.players.filter((p) => p.team === t), k = R.keeper[t];
      if (k !== pls[0].id || pls.some((p) => R.lineDist(p) < R.lineDist(g.players[k]))) hinterster = false;
    }
  }
  yes('Anstoß (beide Seiten): alle in der eigenen Hälfte', eigeneHaelfte);
  check('Anstoß: Gegner Abstand zum Ball (Regel ≥ 2 m)', gegnerAbstand, 2, 99, 'm');
  check('Anstoß: engstes Spielerpaar', paarMin, 1.5, 99, 'm');
  yes('Anstoß: letzte Hand = hinterster von vier (Tormann-Platz)', hinterster);
}

// ---------------------------------------------------------------- 3) Rollen und Verteilung im Bot-Spiel 4 gegen 4
{
  let takte = 0, zweiJaeger = 0, gegnerBesitz = 0, zweiDecker = 0, gleicherGegner = 0, keeperWechsel = 0, keeperFalsch = 0;
  for (const seed of [1, 2]) {
    playGame(seed, {
      qs: 'dauer=1&spieler=4',
      onStep(g, ev) {
        const R = g.rules;
        for (const e of ev) if (e.type === 'keeper') { keeperWechsel++; const pls = g.players.filter((p) => p.team === e.team); if (pls.some((p) => R.lineDist(p) < R.lineDist(g.players[e.player]) - 1e-9)) keeperFalsch++; }
        if (R.phase !== 'play' || g.tick % 4) return;
        for (let team = 0; team < 2; team++) {
          const feld = g.players.filter((p) => p.team === team && p.id !== R.keeper[team]);
          if (feld.length !== 3) continue;
          takte++;
          const br = feld.map((p) => g.bots.brain[p.id]);
          if (br.filter((b) => b.role === 'press' || b.role === 'chase' || b.role === 'carrier').length > 1) zweiJaeger++;
          if (g.bots.ownerTeam === 1 - team) {
            gegnerBesitz++;
            const dk = br.filter((b) => b.role === 'cover');
            if (dk.length === 2) { zweiDecker++; if (dk[0].mark != null && dk[0].mark === dk[1].mark) gleicherGegner++; }
          }
        }
      },
    });
  }
  check('Takte mit zwei Spielern am Ball (Pressing/Jagd/Ballführer) je Mannschaft', zweiJaeger / takte * 100, 0, 0, '%', `${takte} Stichproben`);
  check('Gegner am Ball: zwei Decker (Rest presst)', zweiDecker / Math.max(1, gegnerBesitz) * 100, 90, 100, '%', `${gegnerBesitz} Stichproben`);
  check('zwei Decker auf demselben Gegner', gleicherGegner / Math.max(1, zweiDecker) * 100, 0, 1, '%');
  yes('letzte Hand wechselt im Spiel nur zum hintersten der vier', keeperWechsel > 0 && keeperFalsch === 0, `${keeperWechsel} Wechsel`);
}

// ---------------------------------------------------------------- 4) Bot-Spiele 4 gegen 4 neben 3 gegen 3
const Z = {};
for (const sp of [3, 4]) {
  const liste = [];
  for (let s = 1; s <= N; s++) liste.push(messeSpiel(s, `dauer=1&spieler=${sp}`));
  Z[sp] = zusammen(liste);
}
for (const sp of [3, 4]) {
  const z = Z[sp];
  check(`${sp} gegen ${sp}: Hänger + Numerik-Notbremsen + nicht beendet (${N} Spiele, dauer=1)`, z.haenger + z.fehler + z.nichtFertig, 0, 0);
  info(`${sp} gegen ${sp}: Tore / Pässe / Ballbesitzwechsel je Spiel`, z.tore, 'Tore', `Pässe ${z.paesse.toFixed(1)} (${(100 * z.quote).toFixed(0)} % angekommen), Wechsel ${z.wechsel.toFixed(1)}, ${z.usTakt.toFixed(0)} µs/Takt`);
}
check('4 gegen 4: Tore je Spiel (dauer=1)', Z[4].tore, 1, 30);
check('4 gegen 4: Pässe je Spiel (dauer=1)', Z[4].paesse, 3, 200);
check('4 gegen 4: alle drei Feldspieler ≤ 3 m am Ball (Anteil)', Z[4].alleAmBall * 100, 0, 10, '%', `3 gegen 3, beide Feldspieler: ${(100 * Z[3].alleAmBall).toFixed(1)} %`);
check('4 gegen 4: mittlerer Abstand der Feldspieler untereinander', Z[4].abstand, 4, 99, 'm', `3 gegen 3: ${Z[3].abstand.toFixed(2)} m`);

// ---------------------------------------------------------------- 5) Zufallsteams mit acht Tieren
// (avatar_node.mjs zuerst: meldet den Auflöser für 'three' an und stellt die Canvas-Attrappe – erst danach avatars.js laden)
const { ladeAvatare } = await import('./avatar_node.mjs');
{
  const { SAETZE } = await import('../../src/render/avatars.js');
  const R4 = SAETZE.kuscheltiere.roster4, R3 = SAETZE.kuscheltiere.roster;
  yes('roster (3 gegen 3) unverändert: Teddy, Fuchs, Katze / Hase, Panda, Elefant', JSON.stringify(R3) === JSON.stringify([['Teddy', 'Fuchs', 'Katze'], ['Hase', 'Panda', 'Elefant']]));
  yes('roster4: dazu Löwe (warm, Orange) und Pinguin (kühl, Blau)', R4[0].length === 4 && R4[1].length === 4 && R4[0].includes('Loewe') && R4[1].includes('Pinguin') && R3.flat().every((n) => R4.flat().includes(n)));
  const farben = {};
  let ok8 = 0;
  for (let i = 0; i < 40; i++) {
    const b = mischeBesetzung(R4, besetzungsRng('vier', i));
    if (new Set(b).size === 8 && b.length === 8) ok8++;
    b.forEach((t, k) => (farben[t] = farben[t] || new Set()).add(k < 4 ? 0 : 1));
  }
  check('Zufallsteams 4 gegen 4: acht verschiedene Tiere je Match', ok8, 40, 40, '/40');
  check('Zufallsteams 4 gegen 4: jedes Tier spielt in beiden Farben', Object.values(farben).filter((s) => s.size === 2).length, 8, 8, 'Tiere');
  yes('?zufallsteams=0 mit vier: feste Besetzung = roster4', JSON.stringify(mischeBesetzung(R4, null, false)) === JSON.stringify(R4.flat()));
  yes('Anzeigename „Löwe“ (Datei Loewe.glb), Mensch mit (DU)', tierName(['Teddy', 'Loewe'], 1) === 'Löwe' && tierName(['Teddy', 'Loewe'], 1, { gross: true, du: true }) === 'LÖWE (DU)');
}

// ---------------------------------------------------------------- 6) Wiederholung, Fan-Edit, Highlights mit acht Spielern
{
  const P = makeParams('spieler=4');
  let tore = 0, posErr = 0, camOk = 0, editOk = 0, regieOk = 0;
  for (const seed of [3, 7, 11]) {
    const g = new Game(P, seed, { match: true, human: -1, botLevels: [2, 2] });
    const rec = new ReplayRecorder(g.players.length);
    let goal = null, snap = null;
    while (!goal && g.t < 600) {
      const ev = g.step([]); rec.record(g, ev);
      for (const e of ev) if (e.type === 'goal') goal = { ...e, t: g.t - DT };
      if (goal && !snap) snap = { t: g.t, p: g.players.map((p) => [p.x, p.z]) }; // (im Ringpuffer: REC_SECS vor dem Ende der Aufzeichnung)
    }
    for (let i = 0; i < EDIT_DELAY / DT && goal; i++) rec.record(g, g.step([]));
    if (!goal) continue;
    tore++;
    const f0 = rec.frameAt(snap.t, {}, P);
    for (let k = 0; k < 8; k++) posErr = Math.max(posErr, Math.hypot(f0.players[k].x - snap.p[k][0], f0.players[k].z - snap.p[k][1]));
    if (f0.players.length !== 8) posErr = 99;
    const D = new ReplayDirector(rec, goal), c = D.contact, out = {};
    let fin = true, n = 0;
    while (!D.done && n < 3000) {
      const t = D.update(1 / 60), f = rec.frameAt(t, out, P);
      const cam = replayCamera(D.cur.cam, f, { cage: g.cage, mode: n % 2 ? 'hoch' : 'quer', contact: c, goal: { side: goal.side }, time: D.real, frac: D.segFrac(), side: 1 });
      if (![...cam.pos, ...cam.look, cam.fov].every(Number.isFinite) || f.players.length !== 8) fin = false;
      n++;
    }
    if (D.done && n > 60) regieOk++;
    if (fin) camOk++;
    const E = new FanEdit(rec, goal, { seed, cage: g.cage });
    let m = 0;
    while (!E.done && m < 3000) { E.update(1 / 60); m++; }
    // Kameras aller Einstellungen wie tests/node/fanedit.test.mjs (Schütze kann jetzt Platz 0–7 sein)
    const c2 = E.contact;
    let side = 1;
    if (c2) { const dl = Math.hypot(c2.dx, c2.dz) || 1, nx = -c2.dz / dl, nz = c2.dx / dl; side = nx * -c2.x + nz * -c2.z >= 0 ? 1 : -1; }
    const fI = rec.frameAt(E.ti, {}, P);
    const ctx = { cage: g.cage, hoch: false, contact: c2, goal: { side: goal.side }, side, makroDir: E.makroDir, impact: [fI.ball.p.x, fI.ball.p.y, fI.ball.p.z], jubelDir: 0, u: 0, dur: 1 };
    let efin = true;
    for (let rr = 0; rr < E.realTotal; rr += 1 / 60) {
      const s = E.shots[E.shotAt(rr)], t = E.spielzeit(rr), f = rec.frameAt(t, {}, P);
      ctx.u = rr - s.t0; ctx.dur = s.t1 - s.t0; ctx.ball = rec.ballGlatt(t, 0.06); ctx.schuetze = E.schuetze >= 0 ? rec.spielerGlatt(E.schuetze, t, 0.08) : null;
      const cam = editCamera(s.cam, f, ctx);
      if (![...cam.pos, ...cam.look, cam.fov].every(Number.isFinite) || f.players.length !== 8) efin = false;
    }
    if (E.done && efin && m > 60) editOk++;
  }
  check('Tore mit acht Spielern untersucht', tore, 2, 3);
  check('Aufzeichnung: acht Spieler, Positionen wie in der Simulation', posErr, 0, 1e-4, 'm');
  check('Wiederholung (Regie) läuft durch', regieOk, tore, tore, `/${tore}`);
  check('Wiederholungs-Kameras endlich, acht Spieler je Bild', camOk, tore, tore, `/${tore}`);
  check('Fan-Edit läuft durch, Kameras endlich', editOk, tore, tore, `/${tore}`);
  // Highlights: Bot-Spiel mit kurzen Halbzeiten bis zum Abpfiff, Clips aus der Kopie (wie tests/node/highlights.test.mjs)
  const recKopie = (r) => Object.assign(Object.create(Object.getPrototypeOf(r)), r, { buf: r.buf.slice(), tAbs: r.tAbs.slice(), events: r.events.map((x) => ({ ...x })) });
  let hl = null;
  for (const seed of [3, 7, 11, 19, 23]) {
    const g = new Game(makeParams('dauer=0.6&spieler=4'), seed, { match: true, human: -1, botLevels: [2, 2] });
    const rec = new ReplayRecorder(g.players.length), liste = [];
    let fang = null, ende = false;
    while (g.t < 300 && !(ende && !fang)) {
      const ev = g.step([]); rec.record(g, ev);
      for (const e of ev) { if (e.type === 'goal') fang = { goal: { ...e, t: g.t - DT }, t: g.t + EDIT_DELAY, halbzeit: g.rules.half }; if (e.type === 'end') ende = true; }
      if (fang && g.t >= fang.t) { const k = recKopie(rec), c = findContact(k, fang.goal); merkeTor(liste, { rec: k, goal: fang.goal, wert: torWert(Math.round((c ? c.speed || fang.goal.speed : fang.goal.speed || 0) * 3.6), c && c.tech), halbzeit: fang.halbzeit, own: !!fang.goal.own }); fang = null; }
    }
    const folge = highlightFolge(liste, 'ende');
    if (ende && folge.length) { hl = { seed, folge }; break; }
  }
  let hlOk = !!hl;
  if (hl) for (const f of hl.folge) { const D = new FanEdit(f.x.rec, f.x.goal, { seed: 5 }); D.pov = f.titel; let n = 0; while (!D.done && n < 3000) { D.update(1 / 60); n++; } hlOk = hlOk && D.done && n > 60; }
  yes('Highlights nach dem Abpfiff (4 gegen 4): Clips laufen aus ihrer Kopie durch', hlOk, hl ? `Seed ${hl.seed}, ${hl.folge.length} Clip(s)` : 'kein Spiel mit Tor');
}

// ---------------------------------------------------------------- 7) die neuen Kuscheltiere
{
  const { SAETZE, Avatar, KUSCHELTIERE, sexOf, NEUE_TIERE } = await import('../../src/render/avatars.js');
  const ALLE = [...new Set(SAETZE.kuscheltiere.roster4.flat())], NEU = ['Loewe', 'Pinguin'];
  const { A, THREE } = await ladeAvatare(ALLE);
  yes('neue Tiere: Bewegungs-Satz wie die Vorlage (m/f), aus assets/kuscheltiere auch bei ?tierform=0/1/2', NEU.every((n) => sexOf(n) === KUSCHELTIERE[n] && NEUE_TIERE.has(n)));
  const bau = JSON.parse(readFileSync(new URL('../../assets/kuscheltiere/kuscheltiere.json', import.meta.url), 'utf8'));
  yes('kuscheltiere.json: Maße der neuen Tiere, gleiche Form wie die sechs', NEU.every((n) => bau[n] && JSON.stringify(bau[n].form) === JSON.stringify(bau.Teddy.form)));
  let fehlend = 0, spuren = 0, wFehler = 0, sohleMin = 9, sohleMax = -9;
  const tris = {};
  for (const n of ALLE) {
    const bones = new Set(); A.avatars[n].scene.traverse((o) => { if (o.isBone) bones.add(o.name); });
    if (NEU.includes(n)) for (const c of Object.values(A.clips[sexOf(n)])) for (const t of c.tracks) { spuren++; if (!bones.has(t.name.split('.')[0])) fehlend++; }
    A.avatars[n].scene.updateMatrixWorld(true);
    tris[n] = 0;
    A.avatars[n].scene.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const g = o.geometry, w = g.attributes.skinWeight, v = new THREE.Vector3();
      tris[n] += (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (!NEU.includes(n)) return;
      for (let i = 0; i < w.count; i++) { const s = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i); if (Math.abs(s - 1) > 0.02) wFehler++; }
      if (o.material.name === 'leibchen') return;
      let lo = 9; for (let i = 0; i < g.attributes.position.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); lo = Math.min(lo, v.y); }
      sohleMin = Math.min(sohleMin, lo); sohleMax = Math.max(sohleMax, lo);
    });
  }
  check('neue Tiere: Animationsspuren ohne Knochen', fehlend, 0, 0, '', `${spuren} Spuren`);
  check('neue Tiere: Hautgewichte nicht normiert (Punkte)', wFehler, 0, 0);
  check('neue Tiere: Sohle in der Ruhepose (wie die sechs: −1,5 cm)', sohleMin * 100, -2.5, -0.5, 'cm', `bis ${(sohleMax * 100).toFixed(1)} cm`);
  const alt = ALLE.filter((n) => !NEU.includes(n)), mAlt = alt.reduce((s, n) => s + tris[n], 0) / alt.length;
  check('neue Tiere: Dreiecke je Tier (Körper + Leibchen)', Math.max(...NEU.map((n) => tris[n])), 5000, 1.3 * mAlt, '', NEU.map((n) => `${n} ${tris[n]}`).join(', ') + `; Mittel der sechs ${mAlt.toFixed(0)}`);
  // Posen: Begrenzungskugel, liegend nicht im Rasen, Wackel-Knochen
  const POSEN = {
    stehen: [spieler(), {}], sprint: [spieler({ speed: 7, vx: 7 }), {}], hechtsprung: [spieler({ hand: { mode: 'dive', dx: 0, dz: 1, t: 0.19, T: 0.38 } }), {}],
    am_boden: [spieler({ hand: { mode: 'ground', dx: 0, dz: -1, t: 0.1, T: 0.38 } }), {}], graetsche: [spieler({ slide: { phase: 'slide', t: 0.2 } }), {}],
    fallrueck: [spieler({ jumpY: 0.4, air: { go: true, tech: 'fallrueck', t0: 0, tc: 0.4, cy: 1.7 } }), { t: 0.4 }],
    vollspann: [spieler({ speed: 3, vx: 3, kickT: 0.18, techT: 0.2, tech: 'vollspann' }), {}], ball_halten: [spieler(), { holding: true, keeper: true }], jubel: [spieler(), { special: 'cheer', armeHoch: 1 }],
  };
  const LIEGEND = new Set(['am_boden', 'graetsche']);
  const _v = new THREE.Vector3(), _c = new THREE.Vector3();
  let schlimmst = 0, wo = '', tief = 9, woT = '', wackel = true, leib = true;
  for (const n of NEU) {
    for (const team of [0, 1]) { const av = new Avatar(A, n, team, { shadows: false }); if (!(av.bib && av.bib.material.color.getHex() === [0xff6a13, 0x1f6fff][team] && av.meshes.length === 2)) leib = false; }
    const av = new Avatar(A, n, 0, { shadows: false });
    if (!(av.bones.Ohr_L && av.bones.Ohr_R && av.bones.Schwanz)) wackel = false;
    for (const [pose, [pl, st]] of Object.entries(POSEN)) {
      for (let i = 0; i < 40; i++) av.update(1 / 60, pl, { x: 0, z: 0, keeper: false, t: st.t ?? 0, ...st });
      av.root.updateMatrixWorld(true);
      let fill = 0, lo = 9;
      for (const m of av.meshes) {
        const s = m.boundingSphere, sc = m.matrixWorld.getMaxScaleOnAxis();
        _c.copy(s.center).applyMatrix4(m.matrixWorld);
        for (let i = 0; i < m.geometry.attributes.position.count; i += 3) { m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld); fill = Math.max(fill, _v.distanceTo(_c) / (s.radius * sc)); lo = Math.min(lo, _v.y); }
      }
      if (fill > schlimmst) { schlimmst = fill; wo = `${n} ${pose}`; }
      if (LIEGEND.has(pose) && lo < tief) { tief = lo; woT = `${n} ${pose}`; }
    }
  }
  check('neue Tiere: Begrenzungskugel über 9 Posen (≤ 1 = ganz drin)', schlimmst, 0, 1, '', wo);
  check('neue Tiere liegend: tiefster Plüsch-Punkt', tief * 100, -9, 99, 'cm', woT);
  yes('neue Tiere: Ohr- und Schwanz-Knochen (wackeln wie bei den sechs)', wackel);
  yes('neue Tiere: Leibchen in Mannschaftsfarbe, 2 Zeichenaufrufe je Figur', leib);
  const kb = (n) => statSync(new URL(`../../assets/kuscheltiere/${n}.glb`, import.meta.url)).size / 1024;
  const kbAlt = alt.reduce((s, n) => s + kb(n), 0) / alt.length;
  check('neue Tiere: Dateigröße gegen das Mittel der sechs', Math.max(...NEU.map(kb)) / kbAlt, 0, 1.3, '', NEU.map((n) => `${n} ${kb(n).toFixed(0)} KB`).join(', ') + `; Mittel ${kbAlt.toFixed(0)} KB; Ladung +${NEU.reduce((s, n) => s + kb(n), 0).toFixed(0)} KB`);
  const t6 = SAETZE.kuscheltiere.roster.flat().reduce((s, n) => s + tris[n], 0), t8 = ALLE.reduce((s, n) => s + tris[n], 0);
  info('Figuren 3 gegen 3 → 4 gegen 4: Dreiecke (Körper + Leibchen, ohne Schatten)', t8, '△', `6 Figuren ${t6} → 8 Figuren ${t8} (+${(100 * (t8 / t6 - 1)).toFixed(0)} %); Zeichenaufrufe 12 → 16`);
}

process.exit(report('W3 4 gegen 4', rows, 'vier') ? 0 : 1);
