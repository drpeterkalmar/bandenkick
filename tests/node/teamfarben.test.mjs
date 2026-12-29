// Wunsch 09.12.2026 (Peter: „Und mehr Teamfarben wählbar oder zufall.“) – Logik ohne Browser:
//  1) Palette: mindestens 8 Farben mit deutschem Namen, eindeutig; Standard Orange gegen Blau mit genau den Werten von vorher
//  2) Farbmathematik: CIEDE2000 gegen Prüfwerte (Sharma, Wu, Dalal 2005), Rot-Grün-Simulation
//  3) jede Farbe hebt sich vom Rasen und von den Tormann-Handschuhen ab; Grün fällt am Rasen durch; Fell gemessen (Info)
//  4) Paar-Prüfung über alle Paare (Tabelle): gesperrt sind genau die erwarteten Paare, symmetrisch, jede Farbe hat Gegner
//  5) Zufall: zieht nur zulässige Paare, alle kommen vor, je Seed gleich (eigener Strom, nicht game.rng), feste Seite bleibt
//  6) Wahl: URL (?farben=…), Speicher (bk_farben), unzulässiges festes Paar → eigene Farbe bleibt, Gegner passend
//  7) Namen und Farben in Texten: Regel-Zeile, Penalty-Schluss, CSS-Variablen, Konfetti/Rückennummer-Werte, Hörer; zurück auf
//     Standard = alles wie vorher
//  8) Suche: außer der Palette kein festes „Orange“/„Blau“ bzw. ff6a13/1f6fff/ff8a3d/5d9bff/6aa3ff in Spieltexten und Farben
//     (Kommentare und die Trainings-Hütchen ausgenommen; Bandenwerbung hat keine dieser Farben)
// Aufruf: node tests/node/teamfarben.test.mjs   (≈ 1 s)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FARBEN, STANDARD, ZUFALL, GRENZEN, RASEN, TORMANN, farbe, lab, labSicht, dE00, abstand, farbePruefen, paarPruefen, paarOk, zulaessigePaare,
  passenderGegner, kennung, wahlAusUrl, wahlLaden, wahlSpeichern, farbRng, paarFuerSpiel, AKTIV, TEAM_COLORS, TEAM_NAMES, teamFarbe, cssWerte,
  setzeTeamFarben, beiFarbwechsel } from '../../src/render/teamfarben.js';
import { penaltySchluss } from '../../src/ui/penalty_anzeige.js';
import { report } from './report.mjs';
await import('./three_hook.mjs'); // three wie im Browser (lib/three), dann die Darstellungs-Module
const { TEAM_COLORS: AV_COLORS, TEAM_NAMES: AV_NAMES } = await import('../../src/render/avatars.js');
const { regelZeile } = await import('../../src/render/sonder.js');

const rows = [];
const check = (name, value, lo, hi, unit = '', target = null, note = '') => { const ok = value >= lo && value <= hi; rows.push({ name, value, lo, hi, unit, target, ok, note }); return ok; };
const ja = (name, cond, note = '') => check(name, cond ? 1 : 0, 1, 1, '', null, note);
const info = (name, value, unit = '', note = '') => rows.push({ name, value, lo: -Infinity, hi: Infinity, unit, target: null, ok: true, note });
const r0 = (x) => Math.round(x);

// ---------- 1) Palette ----------
{
  const ids = FARBEN.map((f) => f.id), namen = FARBEN.map((f) => f.name);
  check('Palette: Zahl der Farben', FARBEN.length, 8, Infinity, '', null, namen.join(', '));
  ja('Palette: Kennungen und Namen eindeutig, jede mit deutschem Namen', new Set(ids).size === ids.length && new Set(namen).size === namen.length && namen.every((n) => /^[A-ZÄÖÜ][a-zäöüß]+$/.test(n)));
  ja('Palette: alle Felder (leib, hell, fahne, text, nameText, glow, nummer, auf)', FARBEN.every((f) => Number.isInteger(f.leib) && Number.isInteger(f.hell) && /^#[0-9a-f]{6}$/.test(f.fahne) && /^#[0-9a-f]{6}$/.test(f.text) && /^#[0-9a-f]{6}$/.test(f.nameText) && /^rgba\(/.test(f.glow) && f.nummer >= 0 && f.nummer <= 1 && /^#(111|fff)$/.test(f.auf)));
  const o = farbe('orange'), b = farbe('blau');
  ja('Standard: Orange gegen Blau, Werte wie vor dem Wunsch (Leibchen 0xff6a13/0x1f6fff, Konfetti 0xff9a3c/0x5d9bff, Spielstand #ff8a3d/#6aa3ff, Startbild/Penalty #ff8a3d/#5d9bff, Tor-Liste #ffb27d/#a9c8ff, Banner-Leuchten)',
    STANDARD.join() === 'orange,blau' && o.leib === 0xff6a13 && b.leib === 0x1f6fff && o.hell === 0xff9a3c && b.hell === 0x5d9bff && o.text === '#ff8a3d' && b.text === '#6aa3ff'
    && o.fahne === '#ff8a3d' && b.fahne === '#5d9bff' && o.nameText === '#ffb27d' && b.nameText === '#a9c8ff' && o.glow === 'rgba(255, 128, 40, .95)' && b.glow === 'rgba(70, 140, 255, .95)');
  ja('Standard: Rückennummer weiß wie bisher (0,92), Knopf „Neues Spiel“ Orange mit dunkler Schrift wie bisher', o.nummer === 0.92 && b.nummer === 0.92 && o.auf === '#111');
  ja('Start: laufende Paarung Orange/Blau, avatars.js liest dieselben lebenden Felder', AKTIV.join() === 'orange,blau' && TEAM_COLORS[0] === 0xff6a13 && TEAM_COLORS[1] === 0x1f6fff
    && TEAM_NAMES.join() === 'Orange,Blau' && AV_COLORS === TEAM_COLORS && AV_NAMES === TEAM_NAMES);
  ja('Grün ist nicht in der Palette (auf dem Rasen zu schwach, siehe 3)', !farbe('gruen'));
}

// ---------- 2) Farbmathematik ----------
{
  // Prüfwerte aus Sharma, Wu, Dalal (2005), Tabelle 1: Paare 1, 7, 17, 25 → 2,0425 / 0 / 27,1492 / 1,2644
  const T = [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, 0, 0], [50, -1, 2], 2.3669], [[50, 2.5, 0], [56, -27, -3], 31.903], [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644]];
  const fehl = T.map(([a, b, d]) => Math.abs(dE00(a, b) - d));
  check('CIEDE2000 gegen Prüfwerte (größte Abweichung)', Math.max(...fehl), 0, 1e-3, '', 0, T.map(([a, b]) => dE00(a, b).toFixed(4)).join(' / '));
  const wL = lab(0xffffff), sL = lab(0x000000);
  ja('CIELAB: Weiß L* 100, Schwarz L* 0', Math.abs(wL[0] - 100) < 0.01 && Math.abs(sL[0]) < 0.01 && Math.abs(wL[1]) < 0.01 && Math.abs(wL[2]) < 0.02);
  const rg = (x, y) => Math.min(dE00(labSicht(x, 'protan'), labSicht(y, 'protan')), dE00(labSicht(x, 'deutan'), labSicht(y, 'deutan')));
  ja('Rot-Grün-Simulation: Rot/Grün normal weit, bei Rot-Grün-Schwäche nah; Blau/Gelb bleibt weit', dE00(labSicht(0xe3121d), labSicht(0x22b03a)) > 60 && rg(0xe3121d, 0x22b03a) < 25 && rg(0x1f6fff, 0xffc000) > 60,
    `Rot/Grün normal ${r0(dE00(labSicht(0xe3121d), labSicht(0x22b03a)))}, rg ${r0(rg(0xe3121d, 0x22b03a))} · Blau/Gelb rg ${r0(rg(0x1f6fff, 0xffc000))}`);
}

// ---------- 3) jede Farbe gegen Rasen, Tormann, Fell ----------
{
  const P = FARBEN.map((f) => [f, farbePruefen(f.id)]);
  ja(`jede Farbe hebt sich vom Rasen ab (CIEDE2000 ≥ ${GRENZEN.rasen}) und von den Tormann-Handschuhen (≥ ${GRENZEN.tormann})`, P.every(([, p]) => p.ok),
    P.map(([f, p]) => `${f.name} ${r0(p.werte.rasen)}/${r0(p.werte.tormann)}`).join(' · '));
  const gr = Math.min(...RASEN.map((r) => abstand(0x22e04a, r).normal));
  ja('Gegenprobe: ein kräftiges Grün (0x22e04a) fiele am Rasen durch', gr < GRENZEN.rasen, `Grün gegen helle Rasenfaser ${r0(gr)}`);
  info('Fell: Tiere mit schwachem Abstand (< 12) je Farbe (nur gemessen – Orange am Fuchs gab es schon)', P.filter(([, p]) => p.werte.fell.length).length, 'Farben',
    P.filter(([, p]) => p.werte.fell.length).map(([f, p]) => `${f.name}: ${p.werte.fell.join(', ')}`).join(' · '));
  info('Tormann-Handschuhe (Bezug, avatars.js gloveMat)', 1, '', '0x' + TORMANN.toString(16));
}

// ---------- 4) Paar-Prüfung über alle Paare ----------
const GESPERRT = ['orange|rot', 'orange|gelb', 'blau|violett', 'blau|pink', 'rot|pink', 'gelb|weiss', 'violett|pink'];
{
  const tab = [], gesperrt = [];
  let sym = true;
  for (let i = 0; i < FARBEN.length; i++) for (let j = i + 1; j < FARBEN.length; j++) {
    const a = FARBEN[i].id, b = FARBEN[j].id, p = paarPruefen(a, b), q = paarPruefen(b, a);
    if (p.ok !== q.ok || paarOk(a, b) !== paarOk(b, a)) sym = false;
    tab.push(`${FARBEN[i].name}/${FARBEN[j].name} ${r0(p.werte.normal)}/${r0(p.werte.rg)}/${r0(p.werte.hell)}${p.ok ? '' : ' ✕'}`);
    if (!p.ok) gesperrt.push(`${a}|${b}`);
  }
  info('Tabelle aller Paare (Farbabstand normal / Rot-Grün-Schwäche / Helligkeit ΔL*, ✕ = gesperrt)', tab.length, 'Paare', tab.join(' · '));
  ja(`gesperrt sind genau die erwarteten Paare (Grenzen: normal ≥ ${GRENZEN.paar}, Rot-Grün ≥ ${GRENZEN.paarRG})`, gesperrt.join() === GESPERRT.join(), gesperrt.join(', '));
  ja('Prüfung ist symmetrisch, gleiche Farbe nie zulässig', sym && FARBEN.every((f) => !paarOk(f.id, f.id)));
  const w = paarPruefen('orange', 'blau').werte;
  ja('Orange gegen Blau zulässig (Standard)', paarOk('orange', 'blau'), `normal ${r0(w.normal)}, Rot-Grün ${r0(w.rg)}, Helligkeit ${r0(w.hell)}`);
  const partner = FARBEN.map((f) => [f.name, FARBEN.filter((g) => paarOk(f.id, g.id)).length]);
  check('jede Farbe hat zulässige Gegner (wenigste)', Math.min(...partner.map((x) => x[1])), 3, Infinity, '', null, partner.map((x) => `${x[0]} ${x[1]}`).join(', '));
  check('zulässige Paare (Mensch, Gegner)', zulaessigePaare().length, 2 * (FARBEN.length * (FARBEN.length - 1) / 2 - GESPERRT.length), 2 * (FARBEN.length * (FARBEN.length - 1) / 2 - GESPERRT.length), '');
}

// ---------- 5) Zufall ----------
{
  const N = 4000, z = farbRng('1234', 0), haeufig = new Map();
  let schlecht = 0;
  for (let i = 0; i < N; i++) { const [a, b] = paarFuerSpiel({ mein: ZUFALL, gegner: ZUFALL }, z); if (!paarOk(a, b)) schlecht++; haeufig.set(a + '|' + b, (haeufig.get(a + '|' + b) || 0) + 1); }
  const P = zulaessigePaare().length, h = [...haeufig.values()];
  check('Zufall (beide Seiten): unzulässige Paare', schlecht, 0, 0, '', 0, `${N} Spiele`);
  check('Zufall: verschiedene Paare (alle zulässigen kommen vor)', haeufig.size, P, P, '', P);
  check('Zufall: seltenstes/häufigstes Paar je erwartet', +(Math.min(...h) / (N / P)).toFixed(2), 0.6, Infinity, '', 1, `häufigstes ${(Math.max(...h) / (N / P)).toFixed(2)}`);
  const folge = (seed) => Array.from({ length: 12 }, (_, nr) => paarFuerSpiel({ mein: ZUFALL, gegner: ZUFALL }, farbRng(seed, nr)).join('-')).join(' ');
  ja('Zufall: je Seed und Spielnummer dieselbe Folge (reproduzierbar), anderer Seed andere Folge', folge('77') === folge('77') && folge('77') !== folge('78'), folge('77').split(' ').slice(0, 4).join(' ') + ' …');
  ja('Zufall ohne Seed: Math.random (kein Strom der Simulation)', farbRng(null, 3) === Math.random && farbRng('', 1) === Math.random);
  let fest = true, gegnerFest = true;
  for (let i = 0; i < 500; i++) {
    const [a, b] = paarFuerSpiel({ mein: 'rot', gegner: ZUFALL }, z); if (a !== 'rot' || !paarOk(a, b)) fest = false;
    const [c, d] = paarFuerSpiel({ mein: ZUFALL, gegner: 'weiss' }, z); if (d !== 'weiss' || !paarOk(c, d)) gegnerFest = false;
  }
  ja('Zufall nur für eine Seite: die feste Farbe bleibt, die andere passt immer', fest && gegnerFest);
  ja('feste Wahl ohne Zufall: Paar genau so (Orange/Blau, Weiß/Schwarz)', paarFuerSpiel({ mein: 'orange', gegner: 'blau' }).join() === 'orange,blau' && paarFuerSpiel({ mein: 'weiss', gegner: 'schwarz' }).join() === 'weiss,schwarz');
}

// ---------- 6) Wahl: URL, Speicher, unzulässig ----------
{
  const u = (v) => JSON.stringify(wahlAusUrl(v));
  ja('URL ?farben=rot,blau / zufall / Weiß,Schwarz / rot / unbekannt', u('rot,blau') === '{"mein":"rot","gegner":"blau"}' && u('zufall') === '{"mein":"zufall","gegner":"zufall"}'
    && u('Weiß,Schwarz') === '{"mein":"weiss","gegner":"schwarz"}' && u('rot') === '{"mein":"rot","gegner":"zufall"}' && wahlAusUrl('gruen,blau') === null && wahlAusUrl('') === null && wahlAusUrl(null) === null,
  `rot,gruen → ${u('rot,gruen')}`);
  ja('Namen: Umlaute und Kurzformen (weiß, WEISS, lila, rosa)', kennung('weiß') === 'weiss' && kennung('WEISS') === 'weiss' && kennung('lila') === 'violett' && kennung('rosa') === 'pink' && kennung('blauu') === null);
  const M = new Map(), sp = { getItem: (k) => (M.has(k) ? M.get(k) : null), setItem: (k, v) => M.set(k, String(v)) };
  const leer = JSON.stringify(wahlLaden(sp));
  wahlSpeichern(sp, { mein: 'pink', gegner: ZUFALL });
  const zur = JSON.stringify(wahlLaden(sp));
  M.set('bk_farben', '{kaputt'); const kaputt = JSON.stringify(wahlLaden(sp));
  ja('Speicher bk_farben: leer = Orange/Blau, gespeichert = wieder gelesen, kaputt = Orange/Blau', leer === '{"mein":"orange","gegner":"blau"}' && zur === '{"mein":"pink","gegner":"zufall"}' && kaputt === leer, zur);
  ja('unzulässiges festes Paar (Orange/Rot aus der URL): eigene Farbe bleibt, Gegner Blau', paarFuerSpiel({ mein: 'orange', gegner: 'rot' }).join() === 'orange,blau'
    && paarFuerSpiel({ mein: 'blau', gegner: 'violett' }).join() === 'blau,orange', paarFuerSpiel({ mein: 'blau', gegner: 'violett' }).join());
  ja('passender Gegner: bevorzugt Blau, sonst Orange', passenderGegner('rot') === 'blau' && passenderGegner('violett') === 'orange' && passenderGegner('pink', 'schwarz') === 'schwarz');
}

// ---------- 7) Namen und Farben in Texten ----------
{
  const gerufen = [];
  const ab = beiFarbwechsel((a) => gerufen.push(a.join('-')));
  const e = { winner: 0, score: [2, 2], pen: [3, 2] };
  const v = { gold: 0, bande: 0, bonus: [12, 7] };
  const vorher = { pen: penaltySchluss(e, TEAM_NAMES), regel: regelZeile(v, 0), css0: cssWerte(0), css1: cssWerte(1) };
  ja('Standard-Texte wie vorher: „Orange gewinnt 2 : 2 (3 : 2 n. P.)“, Regel-Zeile „★ Orange ×2“/„★ Blau ×2“', vorher.pen === 'Orange gewinnt 2 : 2 (3 : 2 n. P.)' && vorher.regel.includes('<b>★ Orange ×2</b>') && vorher.regel.includes('<i>★ Blau ×2</i>'), vorher.pen);
  ja('Standard-CSS wie vorher (Spielstand, Tor-Liste, Banner, Knopf)', vorher.css0['--t0-text'] === '#ff8a3d' && vorher.css1['--t1-text'] === '#6aa3ff' && vorher.css0['--t0-bg'] === 'rgba(255, 138, 61, 0.3)'
    && vorher.css1['--t1-bg'] === 'rgba(93, 155, 255, 0.3)' && vorher.css0['--t0-glow'] === 'rgba(255, 128, 40, .95)' && vorher.css1['--t1-glow'] === 'rgba(70, 140, 255, .95)'
    && vorher.css0['--t0-name'] === '#ffb27d' && vorher.css1['--t1-name'] === '#a9c8ff' && vorher.css0['--t0-fahne'] === '#ff8a3d' && vorher.css0['--t0-auf'] === '#111' && vorher.css0['--t0-kontur'] === 'none');
  const neu = setzeTeamFarben('rot', 'weiss');
  const e1 = { winner: 1, score: [1, 1], pen: [2, 4], los: true };
  ja('neue Paarung Rot/Weiß: Namen überall (lebende Felder), Penalty-Schluss, Regel-Zeile', neu && TEAM_NAMES.join() === 'Rot,Weiß' && AV_NAMES.join() === 'Rot,Weiß'
    && penaltySchluss(e1, TEAM_NAMES) === 'Weiß gewinnt 1 : 1 (2 : 4 n. P., Los)' && regelZeile(v, 0).includes('★ Rot ×2') && regelZeile(v, 0).includes('★ Weiß ×2'), penaltySchluss(e1, TEAM_NAMES));
  ja('neue Paarung: Leibchen, Rückennummer (Weiß → dunkle Nummer), CSS-Farben', TEAM_COLORS[0] === 0xe3121d && TEAM_COLORS[1] === 0xf2f2ee && AV_COLORS[1] === 0xf2f2ee
    && teamFarbe(1).nummer < 0.1 && teamFarbe(0).nummer === 0.92 && cssWerte(0)['--t0-text'] === '#ff5c5c' && cssWerte(1)['--t1-text'] === '#ffffff');
  setzeTeamFarben('rot', 'weiss');
  setzeTeamFarben('schwarz', 'gelb');
  ja('Schwarz: Schrift mit hellem Schein (sonst auf dunklem Grund unsichtbar), Gelb: dunkle Nummer', cssWerte(0)['--t0-kontur'] !== 'none' && cssWerte(0)['--t0-rand'] !== 'transparent' && teamFarbe(1).nummer < 0.1 && teamFarbe(0).nummer === 0.92);
  setzeTeamFarben('orange', 'orange');
  ja('gleiche Farbe für beide wird nie gesetzt (Gegner → passend)', AKTIV.join() === 'orange,blau');
  setzeTeamFarben('orange', 'blau');
  ja('Hörer: je echter Wechsel genau ein Aufruf (gleiches Paar nochmal = keiner)', gerufen.join(' ') === 'rot-weiss schwarz-gelb orange-blau', gerufen.join(' '));
  ab();
  ja('zurück auf Standard: Texte und CSS wie vorher', penaltySchluss(e, TEAM_NAMES) === vorher.pen && regelZeile(v, 0) === vorher.regel && JSON.stringify(cssWerte(0)) === JSON.stringify(vorher.css0) && JSON.stringify(cssWerte(1)) === JSON.stringify(vorher.css1));
}

// ---------- 8) Suche nach festen Farben und Namen ----------
{
  const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const dateien = [];
  const lauf = (d) => { for (const n of readdirSync(d)) { const p = join(d, n), st = statSync(p); if (st.isDirectory()) { if (n !== 'lib') lauf(p); } else if (/\.(js|mjs|css|html)$/.test(n)) dateien.push(p); } };
  lauf(join(ROOT, 'src')); dateien.push(join(ROOT, 'css', 'style.css'), join(ROOT, 'index.html'));
  const HEX = /(ff6a13|1f6fff|ff8a3d|5d9bff|6aa3ff)/i, WORT = /['"`][^'"`]*\b(Orange|Blau)\b/;
  // erlaubt: die Palette selbst; Trainings-Hütchen bleiben orange (Auftrag: „Bleibt gleich: Trainings-Hütchen“)
  const ERLAUBT = [['src/render/teamfarben.js', /./], ['src/render/training.js', /this\.cones = new THREE\.InstancedMesh/]];
  const treffer = [], erlaubt = [];
  for (const p of dateien) {
    const rel = relative(ROOT, p).replace(/\\/g, '/'), css = p.endsWith('.css');
    readFileSync(p, 'utf8').split('\n').forEach((zeile, i) => {
      let z = zeile.replace(/\/\*.*?\*\//g, '');
      if (!css) z = z.replace(/(^|[\s;,{}()])\/\/.*$/, '$1');
      if (!HEX.test(z) && !WORT.test(z)) return;
      (ERLAUBT.some(([f, re]) => f === rel && re.test(z)) ? erlaubt : treffer).push(`${rel}:${i + 1}`);
    });
  }
  check('Suche: feste Orange/Blau-Namen oder -Farbwerte außerhalb der Palette (ohne Kommentare)', treffer.length, 0, 0, 'Stellen', 0, treffer.join(', ') || `${dateien.length} Dateien durchsucht; erlaubt: ${erlaubt.filter((x) => !x.startsWith('src/render/teamfarben')).join(', ')}`);
}

const ok = report('Wunsch 09.12. F – Teamfarben: Palette, Paar-Prüfung, Zufall, Texte', rows, 'teamfarben');
process.exit(ok ? 0 : 1);
