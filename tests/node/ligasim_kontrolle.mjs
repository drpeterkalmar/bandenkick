// Gegenprobe zur Siegchance (Peter 28.12.2026): echte Karriere-Vereine (gemischte Tiere, müde, eigener Stil) gegen echte Gegner mit Stil und Stadion,
// also Spiele, an die nicht angepasst wurde. Aufruf: node ligasim_kontrolle.mjs <von> <bis>  → je Zeile { stufe, chance-Eingaben, tore }
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { Game } from '../../src/sim/step.js';
import { makeParams } from '../../src/sim/params.js';
import { stadionBasis, stadionSetzen } from '../../src/stadien.js';
import { zerstBasis, zerstSetzen } from '../../src/spielwahl.js';
import * as T from '../../src/karriere/kader.js';
import { VEREINE, EUROPA } from '../../src/karriere/vereine.js';
const STILE = ['ausgewogen', 'tikitaka', 'gegenpressing', 'konter', 'riegel', 'bande'], alle = [...VEREINE, ...EUROPA];
for (let i = +process.argv[2]; i < +process.argv[3]; i++) {
  const r = T.wuerfel('kontrolle', i), k = { kader: T.startKader('kn' + i, 0.2 + r() * 3.4, 0.2 + r() * 3.4), elf: [] };
  for (const s of k.kader) s.frische = Math.round(40 + r() * 60); T.besteElf(k);
  const elf = k.elf.map((id) => T.tier(k, id)), n = elf.reduce((a, x, j) => a + (j ? T.feldNote(x) : T.torNote(x)) * T.frischeFaktor(x), 0) / elf.length, st = Math.max(0, Math.min(4, (n - 20) / 20));
  const nah = alle.filter((v) => Math.abs(v.staerke - st) < 1.6), g = nah[Math.floor(r() * nah.length)], heim = r() < 0.5, stil = STILE[Math.floor(r() * 6)], stadion = heim ? 'park' : g.stadion;
  const P = makeParams('penalty=0&perTeam=4'); stadionSetzen(P, stadionBasis(P), stadion); zerstSetzen(P, zerstBasis(P), false);
  const werte = elf.map(T.imSpiel); for (const w of werte) for (const x of T.WERT_IDS) w[x] = Math.max(1, Math.min(99, w[x] + (heim ? 2 : -2)));
  const s = new Game(P, 'kt' + i, { match: true, human: -1, botLevel: g.staerke, stile: [stil, g.stil], sonder: true, werte, botLevels: [st, g.staerke], torLevels: [st, g.staerke] }); s.fair = true;
  while (s.rules.phase !== 'end' && s.t < 900) s.step([]);
  console.log(JSON.stringify({ i, eigen: +st.toFixed(3), stufe: g.staerke, heim, stadion, eigenerStil: stil, stil: g.stil, tore: s.score, tl: s.rules.goals.map((x) => [Math.round(x.t), x.team, x.pts]) }));
}
