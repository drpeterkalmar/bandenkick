// Peter 09.12.2026 (Teil K, vorwaerts): „Und die Spieler sollen nicht mehr aus der gegnerischen Hälfte in die eigene Hälfte zurückpassen
// können, beim kick knopf in der gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande oder Torschuss möglich.“
// Messwerkzeuge (vorher = ?vorwaerts=0, nachher = Standard; gleiche Seeds):
//  botSpiele(qs, N):     Bot-Spiele – je Pass (Kick „pass“ zu einem anderen bzw. in den freien Raum) Ort beim Abspiel und GEPLANTER Treffpunkt
//                        (game.passPlan nach applyPlan, sonst Zielpunkt des Tritts; bei Bandenpässen der Empfänger): Pässe aus der
//                        gegnerischen Hälfte mit Treffpunkt in der eigenen Hälfte, angekommen/abgefangen (nächste Berührung), Tore,
//                        Ballbesitz-Anteil in der gegnerischen Hälfte (letzte Berührung, Ball im Spiel), Hänger.
//  skriptDruecke(qs, n): Skript-Mensch – n Kick-Drücke in der gegnerischen Hälfte aus gestreuten Lagen (Mitte, Flügel, Ecke; Stick nach
//                        vorne/quer/hinten; mit und ohne anspielbaren Mitspieler vorne), Bots spielen mit. Je Druck die erste Ballaktion
//                        des Spielers (≤ 1,6 s): Schuss | Flanke (hoher Pass) | Bande | anderes (flacher Pass, Klären …) | keine;
//                        bei Pässen Treffpunkt nach vorne (vorwaerts.js nachVorne) und abgefangen (nächste Berührung durch den Gegner).
// Aufruf: node tests/node/vorwaerts_probe.mjs [Spiele je Stand = 6] [Drücke je Stand = 648] [Größen = 3,4]
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { fileURLToPath } from 'node:url';
import { makeParams } from '../../src/sim/params.js';
import { Game } from '../../src/sim/step.js';
import { Player, EMPTY_INPUT } from '../../src/sim/player.js';
import { Rng } from '../../src/sim/rng.js';
import { nachVorne } from '../../src/sim/vorwaerts.js';
import { playGame } from './selfplay.mjs';

const BERUEHRT = ['touch', 'kick', 'control', 'catch', 'parry', 'body', 'air', 'jongl'];

// Haken: geplanter Treffpunkt je Tritt (applyPlan: Plan; kick: Zielpunkt der API-Tritte); nach dem Lauf wieder ab
function haken() {
  const ap = Player.prototype.applyPlan, ki = Player.prototype.kick;
  Player.prototype.applyPlan = function (plan, game, rel) {
    this._vorPlan = { meet: plan.meet || null, hoch: !!(plan.hoch || plan.chip), bank: plan.bank || 0, ersatz: plan.vorErsatz || null, t: game.t, mf: plan.vorMf || 0,
      quelle: plan.vorErsatz ? 'ersatz-' + plan.vorErsatz : plan.raum ? (plan.bank ? 'raum-bande' : 'raum') : plan.flach ? 'flach' : plan.hoch ? 'hoch' : plan.chip ? 'chip' : plan.bank ? 'bande' : 'direkt',
      slack: plan.slack ?? null, to: plan.to ?? -1, tech: plan.tech };
    return ap.call(this, plan, game, rel);
  };
  Player.prototype.kick = function (pd, game, rel) {
    if (pd && pd.api && !pd.lead && !pd.auto && pd.target) this._vorPlan = { meet: [pd.target[0], pd.target[1]], hoch: (pd.elev ?? 1.5) > 8, bank: Math.abs(pd.target[1]) > game.cage.hz - 0.6 ? 1 : 0, ersatz: null, t: game.t, api: true };
    return ki.call(this, pd, game, rel);
  };
  return () => { Player.prototype.applyPlan = ap; Player.prototype.kick = ki; };
}
// Treffpunkt eines eben gespielten Passes (Bandenpass der API: beim Empfänger, nicht an der Bande)
function treffpunkt(g, e) {
  const p = g.players[e.player], vp = p._vorPlan;
  if (!vp || g.t - vp.t > 0.05) return null;
  if (vp.api && vp.bank && e.to >= 0 && e.to !== e.player) return [g.players[e.to].x, g.players[e.to].z];
  return vp.meet;
}

export function botSpiele(qs, N, dauer = 1.5, seed0 = 1) {
  const ab = haken();
  const s = { spiele: N, paesse: 0, ausGegner: 0, rueck: 0, an: 0, abg: 0, tore: 0, besitzG: 0, besitz: 0, haenger: 0, numerik: 0 };
  try {
    for (let i = 0; i < N; i++) {
      let offen = null;
      const st = playGame('vw' + (seed0 + i), { qs: `dauer=${dauer}&` + qs, onStep: (g, ev) => {
        for (const e of ev) {
          const p = e.player != null && e.player >= 0 ? g.players[e.player] : null;
          if (offen && p && BERUEHRT.includes(e.type) && g.t > offen.t && e.player !== offen.from) {
            if (p.team === offen.team) s.an++; else s.abg++;
            offen = null;
          }
          if (e.type === 'goal' || e.type === 'out') offen = null;
          if (e.type !== 'kick' || e.kind !== 'pass' || !p || e.to === e.player) continue;
          s.paesse++;
          offen = { from: e.player, team: p.team, t: g.t };
          const v = g.vor(p.team);
          if (v * e.x <= 0) continue;
          s.ausGegner++;
          const m = treffpunkt(g, e);
          if (m && v * m[0] < 0) s.rueck++;
        }
        if (g.rules.phase === 'play' && g.lastTouch >= 0 && g.ball.held < 0) {
          const t = g.players[g.lastTouch].team;
          s.besitz++; if (g.vor(t) * g.ball.p.x > 0) s.besitzG++;
        }
      } });
      s.tore += st.goals[0] + st.goals[1]; s.haenger += st.stuck.length; s.numerik += st.faults;
    }
  } finally { ab(); }
  return { ...s, rueckJeSpiel: s.rueck / N, toreJeSpiel: s.tore / N, anProz: 100 * s.an / Math.max(1, s.paesse), abProz: 100 * s.abg / Math.max(1, s.paesse), besitzGProz: 100 * s.besitzG / Math.max(1, s.besitz) };
}

// Lagen (in Angriffsrichtung: x vor der Mittellinie, 12 = Grundlinie): Zone × Stick × Mitspieler
const ZONEN = { mitte: (R) => [R.range(1.5, 9.5), R.range(-3, 3)], fluegel: (R) => [R.range(1.5, 9), (R.next() < 0.5 ? -1 : 1) * R.range(4.5, 6.6)], ecke: (R) => [R.range(9, 11), (R.next() < 0.5 ? -1 : 1) * R.range(4, 6.6)] };
const STICKS = { vorne: 0, quer: 90, hinten: 180 };
export const LAGEN = [];
for (const z of Object.keys(ZONEN)) for (const s of Object.keys(STICKS)) for (const m of ['mit', 'ohne']) LAGEN.push({ zone: z, stick: s, mates: m });

const H = (o = {}) => ({ ...EMPTY_INPUT, mx: 0, mz: 0, passDown: false, shotDown: false, ...o });
function aufstellung(g, R, lage) {
  const v = g.vor(0), me = g.players.find((p) => p.team === 0 && p.id !== g.rules.keeper[0]);
  const W = (x, z) => [v * x, z];
  const [bx, bz] = ZONEN[lage.zone](R);
  // Stick: vorne = Richtung Tor (±25°), quer = zur Seite (zur Feldmitte oder zur Bande), hinten = zurück (±30°)
  const sz = bz === 0 ? 1 : Math.sign(bz);
  let a = STICKS[lage.stick] * Math.PI / 180 + R.range(-0.45, 0.45);
  if (lage.stick === 'quer') a = (R.next() < 0.5 ? 1 : -1) * Math.PI / 2 + R.range(-0.35, 0.35);
  if (lage.stick === 'vorne') { const tg = Math.atan2(-bz, 12 - bx); a = tg + R.range(-0.4, 0.4); }
  const st = [Math.cos(a), Math.sin(a)]; // (Angriffsrichtung = +x)
  const face = Math.atan2(st[1], v * st[0]);
  const [mx0, mz0] = W(bx - 0.35 * st[0], bz - 0.35 * st[1]);
  me.place(mx0, mz0, face);
  const speed = R.range(0, 2.5); me.vx = Math.cos(face) * speed; me.vz = Math.sin(face) * speed; me.speed = speed;
  g.ball.place(v * bx, g.ball.r, bz); g.ball.held = -1; g.ball.v.set(me.vx, 0, me.vz);
  const mates = g.players.filter((p) => p.team === 0 && p !== me && p.id !== g.rules.keeper[0]);
  const opps = g.players.filter((p) => p.team === 1 && p.id !== g.rules.keeper[1]);
  g.players[g.rules.keeper[0]].place(...W(-10.8, 0), v > 0 ? 0 : Math.PI);
  g.players[g.rules.keeper[1]].place(...W(10.8, R.range(-0.6, 0.6)), v > 0 ? Math.PI : 0);
  mates.forEach((p, i) => {
    let x, z;
    if (lage.mates === 'mit' && i === 0) { x = Math.min(10.5, bx + R.range(2.5, 7)); z = R.range(-6, 6); if (Math.abs(x) > 8.6 && Math.abs(z) < 3.6) z = Math.sign(z || 1) * R.range(3.6, 6); }
    else { x = bx - R.range(3, 9); z = R.range(-6.5, 6.5); }
    p.place(...W(x, z), 0);
  });
  opps.forEach((p, i) => {
    let x, z;
    if (i === 0 && R.next() < 0.6) { const w = R.range(0, 2 * Math.PI), d = R.range(1.3, 2.8); x = bx + Math.cos(w) * d; z = bz + Math.sin(w) * d; }
    else { x = R.range(Math.max(-2, bx - 3), 10); z = R.range(-6.5, 6.5); }
    p.place(...W(Math.max(-11, Math.min(11, x)), Math.max(-7, Math.min(7, z))), v > 0 ? Math.PI : 0);
  });
  return { me, st: [v * st[0], st[1]], bx, bz };
}

export function skriptDruecke(qs, n = 324, seed0 = 1, perLage = null) {
  const ab = haken();
  const P = makeParams('dauer=4&' + qs);
  const r = { n: 0, eigen: 0, schuss: 0, flanke: 0, bande: 0, anderes: 0, keine: 0, paesse: 0, vorne: 0, an: 0, abg: 0, ersatz: 0, jeLage: {}, liste: [], jeZone: {}, druecke: [] };
  try {
    for (let k = 0; k < n; k++) {
      const lage = LAGEN[k % LAGEN.length];
      const g = new Game(P, 'vd' + (seed0 + k), { match: true, human: 1, botLevel: 2 });
      const R = new Rng('vdr' + (seed0 + k));
      g.rules.phase = 'play';
      const { me, st } = aufstellung(g, R, lage);
      g.setHuman ? g.setHuman(me.id) : (g.human = me.id);
      g.human = me.id; g.switchT = 9;
      g.lastTouch = me.id; me.lastTouchT = g.t; g.rules.updateKeepers(0, true);
      const t0 = g.t, from = [g.ball.p.x, g.ball.p.z];
      // Zone beim Druck (Nacharbeit 10.12.): Mittelfeld = Ball ≥ mfX m vor der gegnerischen Grundlinie, sonst Tor
      const zone = Math.abs(g.vor(me.team) * g.cage.hx - from[0]) >= P.mfX ? 'mittelfeld' : 'tor';
      let art = null, offen = null, pass = null;
      while (g.t - t0 < 4.5) {
        const dt = g.t - t0;
        const inp = art ? H() : H({ mx: st[0], mz: st[1], shotDown: dt < 0.07 });
        const ins = []; ins[g.human] = inp;
        const ev = g.step(ins);
        for (const e of ev) {
          const p = e.player != null && e.player >= 0 ? g.players[e.player] : null;
          if (offen && p && BERUEHRT.includes(e.type) && g.t > offen.t && (e.player !== offen.from || offen.selbst)) {
            if (p.team === offen.team) { r.an++; pass.erg = 'an'; } else { r.abg++; pass.erg = 'ab'; }
            offen = null;
          }
          if (e.type === 'goal' || e.type === 'out') offen = null;
          if (art || !p || p.id !== me.id || dt > 1.6) continue;
          if (e.type === 'jongl') { art = 'schuss'; continue; }
          if (e.type !== 'kick') continue;
          if (g.vor(me.team) * e.x <= 0) { art = 'eigen'; continue; } // (Ball beim Abspiel schon in der eigenen Hälfte: zählt nicht)
          if (e.kind === 'shot') art = 'schuss';
          else if (e.kind === 'pass') {
            const vp = me._vorPlan && g.t - me._vorPlan.t < 0.05 ? me._vorPlan : null;
            art = vp && vp.bank ? 'bande' : vp && vp.hoch ? 'flanke' : 'anderes';
            const m = treffpunkt(g, e) || [e.x + e.dx * 5, e.z + e.dz * 5];
            pass = { vorne: nachVorne(g, me, [e.x, e.z], m), erg: null, lage: `${lage.zone}/${lage.stick}/${lage.mates}`, quelle: vp ? vp.quelle : 'api', slack: vp ? vp.slack : null,
              to: e.to, D: Math.hypot(m[0] - e.x, m[1] - e.z), k, zone, art, mf: vp ? vp.mf : 0 };
            r.liste.push(pass);
            if (vp && vp.ersatz) r.ersatz++;
            r.paesse++; if (pass.vorne) r.vorne++;
            offen = { from: me.id, team: me.team, t: g.t, selbst: e.to === me.id };
          } else art = 'anderes';
        }
        if (!art && dt > 1.6) art = 'keine';
        if (art && !offen && dt > 1.7) break;
      }
      if (!art) art = 'keine';
      r.n++; r[art]++;
      const key = `${lage.zone}/${lage.stick}/${lage.mates}`;
      const L = r.jeLage[key] || (r.jeLage[key] = { n: 0, eigen: 0, schuss: 0, flanke: 0, bande: 0, anderes: 0, keine: 0, ab: 0, p: 0 });
      L.n++; L[art]++; if (pass) { L.p++; if (pass.erg === 'ab') L.ab++; }
      const Z = r.jeZone[zone] || (r.jeZone[zone] = { n: 0, eigen: 0, schuss: 0, flanke: 0, bande: 0, anderes: 0, keine: 0, paesse: 0, vorne: 0, abg: 0 });
      Z.n++; Z[art]++; if (pass) { Z.paesse++; if (pass.vorne) Z.vorne++; if (pass.erg === 'ab') Z.abg++; }
      r.druecke.push({ zone, lage: key, art, erg: pass ? pass.erg : null });
      void from; void perLage;
    }
  } finally { ab(); }
  const q = (x) => 100 * x / Math.max(1, r.n - r.eigen); // (Anteile an den Drücken mit Abspiel in der gegnerischen Hälfte)
  return { ...r, schussProz: q(r.schuss), flankeProz: q(r.flanke), bandeProz: q(r.bande), anderesProz: q(r.anderes), keineProz: q(r.keine),
    vorneProz: 100 * r.vorne / Math.max(1, r.paesse), abProz: 100 * r.abg / Math.max(1, r.paesse) };
}

// Nacharbeit 10.12.: Aufteilung nach Zone (Mittelfeld ≥ mfX m vor der Grundlinie / Tor) je Stand – Schuss / Flanke / Bande in Prozent der
// Drücke mit Abspiel in der gegnerischen Hälfte, Pässe absolut, abgefangen
export function zonenTabelle(s) {
  const f = (x) => x.toFixed(1), zeilen = [];
  for (const [name, Z] of [['gesamt', { ...s, abg: s.abg }], ['Zone Mittelfeld', s.jeZone.mittelfeld], ['Zone Tor', s.jeZone.tor]]) {
    if (!Z) { zeilen.push(`${name}: keine Drücke`); continue; }
    const m = Math.max(1, Z.n - Z.eigen), q = (x) => f(100 * x / m);
    zeilen.push(`${name.padEnd(16)} ${String(m).padStart(4)} Drücke: Schuss ${q(Z.schuss)} %, Flanke ${q(Z.flanke)} %, Bande ${q(Z.bande)} %, anderes ${q(Z.anderes)} %, ohne Ballaktion ${q(Z.keine)} % | Pässe ${Z.paesse}: nach vorne ${f(100 * Z.vorne / Math.max(1, Z.paesse))} %, abgefangen ${Z.abg} (${f(100 * Z.abg / Math.max(1, Z.paesse))} %)`);
  }
  return zeilen.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === 'zonen') {
  // node tests/node/vorwaerts_probe.mjs zonen [Drücke = 648] [Größen = 3,4] [Bot-Spiele = 6] [Spiele mit Skript-Mensch = 0] ["Name=qs;Name=qs"]
  const D = +(process.argv[3] || 648), groessen = (process.argv[4] || '3,4').split(','), N = +(process.argv[5] || 6), E = +(process.argv[6] || 0);
  const staende = process.argv[7] ? process.argv[7].split(';').map((x) => x.split('=').length > 1 ? [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)] : [x, ''])
    : [['vorher', 'vorwaerts=0'], ['K wie gebaut', 'vorZone=0&vorSicher=0.15'], ['neu', '']];
  const f = (x) => x.toFixed(1);
  const { spiele } = E > 0 ? await import('./einknopf_probe.mjs') : { spiele: null };
  for (const sp of groessen) for (const [name, qs] of staende) {
    const q = `spieler=${sp}` + (qs ? '&' + qs : '');
    if (D > 0) { const s = skriptDruecke(q, D); console.log(`\n## ${sp} gegen ${sp} | ${name} (${q}) | Skript ${s.n} Drücke, ${s.eigen} erst in der eigenen Hälfte gespielt\n${zonenTabelle(s)}`); }
    if (N > 0) { const b = botSpiele(q, N); console.log(`Bots ${N} Spiele: Tore ${f(b.toreJeSpiel)} je Spiel, Pässe ${b.paesse}: abgefangen ${b.abg} (${f(b.abProz)} %), Rückpässe über die Mittellinie ${b.rueck}, Hänger ${b.haenger}`); }
    if (E > 0) { const e = spiele('einknopf=1&' + q, E); console.log(`Spiele mit Skript-Mensch (einknopf_probe) ${E}: Tipps ${e.tipps}, Pässe ${e.paesse}, abgefangen ${e.ab} (${f(100 * e.ab / Math.max(1, e.paesse))} %), Gegentor ≤ 8 s danach ${e.abTor}, Schüsse ${e.schuesse}, Tore ${e.tore} : ${e.gegentore}, ohne Kick ${e.keinKick}`); }
  }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const N = +(process.argv[2] || 6), D = +(process.argv[3] || 648), groessen = (process.argv[4] || '3,4').split(',');
  const f = (x) => x.toFixed(1);
  for (const sp of groessen) {
    for (const [name, qs] of [['vorher (vorwaerts=0)', 'vorwaerts=0'], ['nachher', ''], ['nachher vorBots=1', 'vorBots=1']]) {
      const q = `spieler=${sp}&` + qs;
      if (N > 0) { const b = botSpiele(q, N); console.log(`${sp} gegen ${sp} | ${name.padEnd(22)} | Bots ${N} Spiele: Rückpässe über die Mittellinie ${f(b.rueckJeSpiel)} je Spiel (${b.rueck} von ${b.ausGegner} Pässen aus der gegn. Hälfte), Tore ${f(b.toreJeSpiel)} je Spiel, Pässe ${b.paesse}: an ${f(b.anProz)} %, abgefangen ${f(b.abProz)} %, Ballbesitz in der gegn. Hälfte ${f(b.besitzGProz)} %, Hänger ${b.haenger}`); }
      if (D > 0 && !qs.includes('vorBots')) { const s = skriptDruecke(q, D); console.log(`${sp} gegen ${sp} | ${name.padEnd(22)} | Skript ${s.n} Drücke (${s.eigen} erst in der eigenen Hälfte gespielt, nicht gezählt): Schuss ${f(s.schussProz)} %, Flanke ${f(s.flankeProz)} %, Bande ${f(s.bandeProz)} %, anderes ${f(s.anderesProz)} %, ohne Ballaktion ${f(s.keineProz)} % | Pässe ${s.paesse}: nach vorne ${f(s.vorneProz)} %, abgefangen ${f(s.abProz)} % (${s.abg}; je Druck ${f(100 * s.abg / Math.max(1, s.n - s.eigen))} %; Ersatz ${s.ersatz})`); }
    }
  }
}
