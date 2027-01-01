// Zählt im laufenden Spiel mit (Peter 31.12.2026: „Mehr Statistiken zu allen Ligen, Spielern und Mannschaften“): Schüsse, Pässe, Vorlagen,
// Paraden, Ballgewinne, Laufweg, Ballbesitz. Liest nur mit und ändert am Spiel nichts (kein Zufall, kein Schreiben in game).
// Aufruf nach jedem Simulationsschritt: zahlen.schritt(ereignisse)
import { xgVon } from './xg.js';
// xg = Summe der eigenen Torchancen; als Tormann: xgg = Chancen des Gegners, xgt = Gegentore ohne Eigentore (xgg − xgt = verhinderte Tore)
export const neu = () => ({ tore: 0, vorl: 0, schuss: 0, aufs: 0, pass: 0, an: 0, par: 0, gew: 0, geg: 0, eigen: 0, meter: 0, top: 0, hart: 0, xg: 0, xgg: 0, xgt: 0 });
const VORLAGE_T = 8; // s: länger zurück liegt keine Vorlage mehr

export class Spielzahlen {
  constructor(g) {
    this.g = g; this.t = g.t; this.aus = false; // aus = der Ball ist nach Tor oder Pfiff nicht mehr im Spiel
    this.sp = g.players.map(neu); this.besitz = [0, 0]; this.tore = [];
    this.neuerBall();
  }
  neuerBall() { this.am = -1; this.vor = -1; this.vorT = -99; this.pass = null; this.schuss = null; this.ab = null; }
  team(i) { return this.g.players[i].team; }

  // Der Ball ist bei Spieler i: angekommener Pass, Fehlpass oder Ballgewinn. Ein Pass zählt erst, wenn ihn ein anderer bekommt: Fast die Hälfte
  // der Zuspiele holt sich der Passgeber selbst wieder (Bande, Vorlegen), das ist kein Pass (Messung 31.12.2026)
  bei(i) {
    if (i < 0 || i === this.am) return;
    const p = this.pass, gleich = this.am >= 0 && this.team(this.am) === this.team(i);
    if (p && p.von !== i) { this.sp[p.von].pass++; if (this.team(p.von) === this.team(i)) this.sp[p.von].an++; else this.sp[i].gew++; this.pass = null; }
    this.vor = gleich ? this.am : -1; this.vorT = this.g.t; this.am = i;
  }
  gehalten(i) { // Tormann hat einen Schuss des Gegners gefangen oder abgewehrt (je Schuss einmal)
    const s = this.schuss; if (!s || this.team(s.von) === this.team(i)) return;
    this.sp[s.von].aufs++; this.sp[i].par++; this.schuss = null;
    this.ab = { von: s.von, tw: i, vor: s.vor, vorT: s.vorT, xg: s.xg }; // geht der Ball von hier ins Tor, war es keine Parade (siehe tor)
  }
  chance(e, s, luft) { // xG des Schusses s dem Schützen und dem Tormann gutschreiben (beim zweiten Melden eines Luftschusses nur den Unterschied)
    if (!Number.isFinite(e.x) || !Number.isFinite(e.z)) return;
    const q = xgVon(this.g, s.von, e.x, e.z, luft), tw = this.g.rules.keeper[1 - this.team(s.von)], mehr = q - s.xg;
    if (!Number.isFinite(mehr)) return;
    this.sp[s.von].xg += mehr; if (tw >= 0) this.sp[tw].xgg += mehr; s.xg = q;
  }
  schussVon(i, tempo = 0, e = null) {
    const luft = !!e && e.type === 'air';
    if (this.schuss && this.schuss.von === i && this.schuss.t === this.g.t) { if (luft) this.chance(e, this.schuss, true); return; } // ein Luftschuss meldet sich zweimal (kick und air)
    this.bei(i); this.sp[i].schuss++; this.sp[i].hart = Math.max(this.sp[i].hart, tempo); this.schuss = { von: i, t: this.g.t, vor: this.vor, vorT: this.vorT, xg: 0 }; this.pass = null; this.ab = null;
    if (e) this.chance(e, this.schuss, luft);
  }

  schritt(ev) {
    const g = this.g, R = g.rules, dt = Math.min(0.1, Math.max(0, g.t - this.t)); this.t = g.t;
    if (!R || R.pen || R.phase === 'penalty') return;
    if (R.phase === 'play' && dt) {
      g.players.forEach((p, i) => { const v = Math.hypot(p.vx, p.vz); this.sp[i].meter += v * dt; if (v > this.sp[i].top) this.sp[i].top = v; });
      if (this.am >= 0) this.besitz[this.team(this.am)] += dt;
    }
    for (const e of ev) {
      if (this.aus && e.type !== 'restart' && e.type !== 'halftime') continue; // nach dem Tor ins Netz nachgeschossen: kein Schuss (0.49 zählte das mit)
      if (e.type === 'kick') { if (e.kind === 'shot') this.schussVon(e.player, e.speed, e); else { this.bei(e.player); this.schuss = null; this.ab = null; this.pass = null; if (e.kind === 'pass') this.pass = { von: e.player }; } }
      else if (e.type === 'air') { if (e.pass) { this.bei(e.player); this.pass = { von: e.player }; this.schuss = null; this.ab = null; } else this.schussVon(e.player, e.speed, e); }
      else if (e.type === 'catch' || e.type === 'parry') this.gehalten(e.player);
      else if (e.type === 'tackle' && e.phase === 'hit' && e.result === 'ball') this.sp[e.player].gew++;
      else if (e.type === 'goal' && !e.challenge) this.tor(e);
      else if (e.type === 'restart' || e.type === 'halftime') this.neuerBall();
    }
    this.aus = R.phase === 'goal' || R.phase === 'halftime' || R.phase === 'end';
    if (R.phase === 'play') this.bei(R.lastPlay);
  }
  tor(e) {
    const R = this.g.rules, tw = R.keeper[1 - e.team]; if (tw >= 0) { this.sp[tw].geg++; if (!e.own && e.scorer >= 0) this.sp[tw].xgt++; }
    let vor = -1, xg = 0;
    if (e.own || e.scorer < 0) { const l = this.g.lastTouch; if (e.own && l >= 0) this.sp[l].eigen++; }
    else {
      const s = this.sp[e.scorer], ab = this.ab && this.ab.von === e.scorer ? this.ab : null; s.tore++;
      xg = ab ? ab.xg : this.schuss && this.schuss.von === e.scorer ? this.schuss.xg : 0;
      if (ab) { this.sp[ab.tw].par--; this.vor = ab.vor; this.vorT = ab.vorT; } // vom Tormann ins eigene Tor abgewehrt: ein Schuss, ein Tor, keine Parade (gemessen: fast jedes fünfte Tor)
      else { this.bei(e.scorer); if (!this.schuss || this.schuss.von !== e.scorer) s.schuss++; s.aufs++; } // auch ein verunglückter Pass im Tor war ein Schuss
      if (this.vor >= 0 && this.g.t - this.vorT < VORLAGE_T) { vor = this.vor; this.sp[vor].vorl++; }
    }
    this.tore.push({ wer: e.own ? -1 : e.scorer, vor, xg }); this.neuerBall();
  }
}

// Für die Karriere (eigene Mannschaft = Team 0, Spieler 0 … pro−1): Werte je Tier, Summe des Gegners, Ballbesitz 0…1, Schütze und Vorlage je Tor
export function bericht(z, pro) {
  const er = { schuss: 0, aufs: 0, pass: 0, an: 0, gew: 0, xg: 0 }, zeit = z.besitz[0] + z.besitz[1];
  z.sp.forEach((x, i) => { if (z.team(i) === 1) for (const f of Object.keys(er)) er[f] += x[f]; });
  return { sp: z.sp.slice(0, pro).map((x) => ({ ...x })), gsp: z.sp.filter((_, i) => z.team(i) === 1).map((x) => ({ ...x })), er, besitz: zeit ? z.besitz[0] / zeit : 0.5, tore: z.tore.map((x) => ({ ...x })) };
}
