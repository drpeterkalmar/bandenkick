// Bandenkick – Start, Spielschleife (Physik fest 120 Hz, Grafik interpoliert), Debug-API window.__game.
// Standard: 4 gegen 4 mit Bots (Mensch = Orange, Mannschaft 0), wählbar 3 gegen 3 (?spieler=3, Pause-Menü). „Training (allein)“ bzw. ?solo=1: Nacht-1-Modus.
import * as THREE from 'three';
import * as Wahl from './spielwahl.js';
import { Gelaende } from './render/gelaende.js';
import { KarriereUi } from './ui/karriere_ui.js';
import { Spielzahlen, bericht } from './sim/spielzahlen.js';
import { stadionBasis, stadionSetzen, stadionVon } from './stadien.js';
import { passVorrechnen } from './sim/hochpass.js';
import { Stadien } from './render/stadien.js';
import { STILE } from './sim/taktik.js';
import { ARTEN } from './karriere/kader.js';
import { buildVorstellung } from './ui/vorstellung.js';
import { makeParams } from './sim/params.js';
import { Game, DT } from './sim/step.js';
import { EMPTY_INPUT } from './sim/player.js';
import { previewShot, autoShotPower, attackGoalX } from './sim/shot.js';
import { autoShot } from './sim/akro.js';
import { planAir } from './sim/air.js';
import { planPass } from './sim/pass.js';
import { predictBall } from './sim/kickplan.js';
import { ZuschauLeiste } from './ui/zuschau.js';
import { SPIELZEIT } from './karriere/chance.js';
import { techName, CHALLENGES, challengeDef } from './sim/challenges.js';
import { TrainingProps, AimMarkers } from './render/training.js';
import { createRenderer, loadEnvironment, makeSky, makeSun, dirFromUV, sonnenSchatten, schattenExt } from './render/scene.js';
import { makeSkyDeko, STIMMUNG } from './render/stimmung.js';
import { schoenFlags } from './render/schoen.js';
import { BK_GRADES } from './render/kino_logik.js';
import { Deko } from './render/deko.js';
import { buildField } from './render/field.js';
import { makeBall, makeBlob, poseBlob, makePlayer, posePlayer, Granulate, setSchwere as setSchwereKrumen } from './render/actors.js';
import { setSchwere as setSchwereSpur } from './render/effekte.js';
import { TorKnall } from './render/torknall.js';
import { Bravo } from './render/bravo.js';
import { TorBruch } from './render/torbruch.js';
import { Krater, FeldSchaden } from './render/krater.js';
import { DruckRing } from './render/druckring.js';
import { comicVon } from './sim/druckwelle.js';
import { einschlag, schadenBei, schaeden, feldschaden, endphase, uhrBei, flammen } from './sim/bodenschaden.js';
import { FeldFeuer } from './render/feldfeuer.js';
import { alleWuerfe, flugLage, torBricht, nachKnallDauer, bravoVon, fanKraft } from './sim/druckwelle.js';
import { wuchtVon, wuchtAusRec, mitDruck, einschlagJetzt, lochNach } from './sim/torwucht.js';
import { mannschaftsBild } from './aussehen.js';
import { spielFarben } from './karriere/vereinsfarben.js';
import { russEintrag, russVon } from './sim/russ.js';
import { Qualm } from './render/qualm.js';
import { loadAvatarAssets, Avatar, SAETZE, figurenSatz, TEAM_NAMES, AV_SCHOEN } from './render/avatars.js';
import { GameCamera } from './render/camera.js';
import { Input } from './input/input.js';
import { buildHud } from './ui/hud.js';
import { Sound } from './audio/sound.js';
import { ReplayRecorder, ReplayDirector, ReplayKamera, findContact } from './sim/replay.js';
import { NEUE_KAMERAS } from './sim/replaykams.js';
import { merkeClip, besterTorClip, highlightFolge, torWert, torListe, torNummer, torAngaben, SzenenFaenger, recKopie, clipBytes } from './sim/highlights.js';
import { buildTorListe, spielzeit } from './ui/torliste.js'; // Wunsch 09.12.: Tor-Liste, Knopf „Überspringen“ der Highlight-Folge
import { FanEdit, editCamera, editCameraFx, jubelRichtung, waehleWinkel, EDIT_DELAY } from './sim/fanedit.js';
import { ActionRegie, bewerte } from './sim/action.js';
import { mischeBesetzung, besetzungsRng, tierName, anzeigeTier } from './sim/besetzung.js';
import { tanzFolge, tanzPose, trauerPose, aufstellung, tanzKamera, welcherTanz } from './sim/siegtanz.js'; // Peter 26.12.: Siegestänze
import { PenaltyAnzeige, penaltySchluss } from './ui/penalty_anzeige.js'; // Wunsch 09.12.: Penalty-Schießen bei Unentschieden
import { TEAM_COLORS, AKTIV, STANDARD, setzeTeamFarben, paarFuerSpiel, farbRng, wahlAusUrl, wahlLaden, wahlSpeichern } from './render/teamfarben.js'; // Wunsch 09.12.: Teamfarben
import { buildFarbwahl } from './ui/farbwahl.js';
import { ReplayFx } from './render/replayfx.js';
import { BUILD } from './build.js';
import { makeKino, kinoLicht, kinoStufeSetzen, KontaktSchatten } from './render/kino.js';
import { kinoOptionen, replayDof } from './render/kino_logik.js';
import { GrafikSteuerung, stufenWerte, skalaBereich, startStufe, startSkala, ladeStufe, merkeStufe } from './render/grafik.js';
import { geraeteSchluessel, ladeGeraet, merkeGeraet, messeBilder } from './render/kern/startprobe.js';
import { bildFlaeche, schattenAusschnitt, randPunkte } from './render/schatten.js';
import { RuckMessung } from './render/ruckmess.js';
import { OPTIK, optikFlags, SONNE_NEU } from './render/optik.js';
import { OPTIK3, STIL, optik3Flag, optik3Bauen, optik3Licht, optik3Update } from './render3/index.js';
import { SonderBild, regelZeile } from './render/sonder.js';

const qs = new URLSearchParams(location.search);
const P = makeParams(location.search);
// Peter 02.12. („optional drei Feldspieler“): 3 gegen 3 oder 4 gegen 4 (Standard, siehe unten) – ?spieler=3|4 (Kurzform für perTeam), sonst die Wahl
// im Pause-Menü (localStorage bk_spieler, wirkt ab dem nächsten Spiel). Höchstens FIG_PRO je Mannschaft (acht Figuren).
const FIG_PRO = 4;
// Peter 02.12. abends: „stell 4v4 auf standard“ – ohne Schalter und ohne gespeicherte Wahl 4 gegen 4 (?spieler=3 = 3 gegen 3; der Wert
// perTeam in params.js bleibt 3, damit Node-Tests und Messreihen vergleichbar bleiben)
if (!qs.has('spieler') && !qs.has('perTeam')) { const s = localStorage.getItem('bk_spieler'); P.perTeam = s === '3' || s === '4' ? +s : 4; }
P.perTeam = Math.max(1, Math.min(FIG_PRO, Math.round(P.perTeam) || 3));
setSchwereKrumen(P.g); setSchwereSpur(P.g); // n13: Effekte fallen mit derselben Schwerkraft wie der Ball (?g=)
// Verschönerung (Deko, ab 06.10.): ?deko=0 = Aussehen wie Nacht 2e (A/B)
const DEKO = !!P.deko;
// n2-Verschönerung (Peter 28.11.: „die Grafik überall verschönern“): ?schoen=0 = Look 0.14.0, ?schoen=-teil,… einzelne Teile aus
const SCHOEN = schoenFlags(qs, DEKO);
// Optik 2 (Peter 01.12.: „aufs nächste Grafik-Level“): Licht-Regie, ?optik=1 = Aussehen wie 0.14.1 (render/optik.js)
Object.assign(OPTIK, optikFlags(qs, DEKO)); optik3Flag(qs, DEKO); // Optik 3 (src/render3) ist der Standard und baut auf Optik 2 auf; ?optik=2 oder ?optik=1 schaltet sie ab
const FIG_AB = OPTIK.schatten ? 1 : 2, STUFEN_OPT = { figurenAb: FIG_AB, radius: OPTIK.schatten ? 1 : 3 };
STIMMUNG.himmel = SCHOEN.himmel; STIMMUNG.wolken = SCHOEN.wolken; AV_SCHOEN.randlicht = SCHOEN.randlicht;
// n9: Figuren-Satz – Standard Kuscheltiere, ?figuren=menschen = Rocketbox-Menschen wie bis 0.6.x
const FIGUREN = figurenSatz(qs.get('figuren'));
// n10: Kuscheltiere im Kindchenschema (größerer Kopf, kürzere Arme/Beine), ?tierform=0 = Proportionen wie 0.7.0;
// n13: Standard 2 = noch niedlicher, ?tierform=1 = wie 0.9.1
// n14: Standard 3 = kürzerer Rumpf, ?tierform=2 = wie 0.10.0
// Peter 09.12. („Und mach den torso der Spieler 50% kürzer“): Standard 4 = Rumpf halb so lang, ?tierform=3 = Figuren bis 0.16.x
// Peter 23.12. („mach die spielfiguren schöner“): Standard 5 = große Augen, Wangen, Fell; ?tierform=4 = Figuren von 0.17–0.24
const TIERFORM = ['0', '1', '2', '3', '4'].includes(qs.get('tierform')) ? +qs.get('tierform') : 5;
// Fell-Schichten nach Bildgröße der Figur (Abstand × Bildwinkel) und Grafikstufe; ?fell=0 = aus
const FELL = qs.get('fell') !== '0' && TIERFORM === 5;
const FELL_FEST = +qs.get('fell') || 0; // ?fell=6 = immer sechs Schichten (Prüfstand)
// 0.26 (Peter 24.12.: „fluffiger“): Fell auch in der Spielansicht mit wenigen Schichten; wird das Gerät langsam, schaltet der
// Autopilot es mit der Deko als Erstes ab. ?fellweit=0 = nur Nahaufnahmen (wie 0.25), ?fell=0 = ganz ohne
const FELL_WEIT = qs.get('fellweit') !== '0';
const fellStufe = (d) => {
  if (FELL_FEST) return FELL_FEST;
  if (quality.level < 1) return 0;
  const weit = FELL_WEIT && (!grafik || grafik.dekoAn);
  return quality.level < 2 ? (d < 1.6 ? 8 : weit ? 4 : 0) : d < 2 ? 14 : d < 3 ? 8 : weit ? 5 : 0; // Peter 25.12. („plüschiger / fransiger“): längeres Fell braucht mehr Schichten (0.26: 6/3, 10/6/4)
};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let deko = null;
// Deko-Licht: Tag oder Abend mit Flutlicht. 'auto' = nach Uhrzeit (ab kurz vor Sonnenuntergang, Mitteleuropa, bis 6:30),
// im Pause-Menü umschaltbar (localStorage bk_licht), ?licht=tag|abend|auto
const SUNSET_H = [16.6, 17.4, 18.1, 19.9, 20.6, 21.0, 20.9, 20.3, 19.3, 18.3, 16.6, 16.2];
let lichtPref = ['tag', 'abend', 'auto'].includes(qs.get('licht')) ? qs.get('licht') : (localStorage.getItem('bk_licht') || 'auto');
const autoLicht = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h >= SUNSET_H[d.getMonth()] - 0.4 || h < 6.5 ? 'abend' : 'tag'; };
let kulissen = null; // Stadien (render/stadien.js); jedes außer dem Park bringt sein eigenes Licht mit
let heimAbend = false, lichtIst = ''; // Karriere: Heimspiel unter eigenem Flutlicht
const lichtMode = () => (kulissen && kulissen.lichtFest) || (lichtPref === 'auto' ? (heimAbend ? 'abend' : autoLicht()) : lichtPref);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
// n4 Qualitäts-Autopilot (Audit #2, render/grafik.js): ?autopilot=0 = alte Automatik (nur abwärts), ?q= = feste Stufe.
// Startstufe: ?q= > zuletzt gefahrene Stufe dieses Geräts > Touch 1 / Desktop 2. ?schattenkam=0 = Schattenkarte über den
// ganzen Käfig wie bisher (sonst folgt sie dem Bildausschnitt, render/schatten.js), ?schatten2=1024 = kleinere Karte auf Stufe 2.
const AUTOPILOT = qs.get('autopilot') !== '0';
// n4 (Audit #8): Figuren außerhalb des Bildes nicht zeichnen und nur jedes 2. Bild animieren; ?cull=0 = wie bisher
const AV_CULL = qs.get('cull') !== '0';
// n4 (Audit #5): Fuß-IK (Boden + Ballkontakt), ?ik=0 = aus
const AV_IK = qs.get('ik') !== '0';
// n5: flüssige Figuren (geglättete Lauf-Gewichte, Sonderbewegungen ohne Gewichtsloch, Blickrichtung zwischen den Takten
// interpoliert, Schnitt beim Wechsel Spiel ↔ Wiederholung); ?glatt=0 = wie n4
const GLATT = qs.get('glatt') !== '0';
// n5: Wiederholung als TV-Regie (Tempo-Rampen, geglättete Kamera, keine Mini-Abschnitte); ?rcam=alt = wie Nacht 2d
const RCAM_ALT = qs.get('rcam') === 'alt';
const VORGRIFF = qs.get('vorgriff') !== '0'; // n5: Fuß greift in der Wiederholung schon vor dem Kontakt zum Ball
const SCHATTENKAM = qs.get('schattenkam') !== '0';
const SCHATTEN2 = qs.get('schatten2') === '1024' ? 1024 : 2048;
const START = startStufe({ q: qs.has('q') ? qs.get('q') : null, gemerkt: AUTOPILOT && !qs.has('q') ? ladeStufe(localStorage) : null, touch: isTouch, autopilot: AUTOPILOT });
const qLevel = START.stufe;
// Stufen: 0 niedrig (DPR 1, keine Schattenkarte), 1 mittel (Handy: Blob-Schatten unter den Menschen, Schattenkarte
// nur für Ball/Käfig), 2 hoch (Desktop: Echtzeit-Schatten auch für die Menschen, 2048²)
const quality = stufenWerte(qLevel, { dpr: devicePixelRatio || 1, schatten2: SCHATTEN2, ...STUFEN_OPT });
if (isTouch) document.body.classList.add('touch');
if (DEKO) document.body.classList.add('deko');
if (P.zeitgross) document.body.classList.add('zeitgross'); // Spielspaß-Prüfung 28.11. [?zeitgross=0]
if (P.trickplatz) document.body.classList.add('trickplatz'); // n2: Trickname weicht dem Banner aus [?trickplatz=0]
if (P.treffpunkt) document.body.classList.add('treffpunkt');
if (P.sprintfrei) document.body.classList.add('sprintfrei'); // n7: kein Sprint-Knopf, Knöpfe neu angeordnet
if (P.wechsel) document.body.classList.add('wechselknopf'); // n8: ⇄-Knopf nur noch mit ?wechsel=1
if (qs.has('debug')) document.body.classList.add('debug');
Avatar.ikMessen = qs.has('debug'); // n5: IK-Zeitmessung nur im Debug (kostet je Bild)
Avatar.beweg = qs.has('beweg') ? Math.max(0, Math.min(2, +qs.get('beweg') || 0)) : 1; // Peter 01.01.2027: geschmeidigere Figuren [?beweg=0 = Stand 0.50]
Avatar.animVor = P.animvor; // Peter 19.12.: Schuss-Animationen früher [?animvor=0 = Stand 0.17.7]
const urlSolo = qs.has('solo') || qs.get('modus') === 'training';
let solo = urlSolo;
document.body.classList.toggle('solo', solo);

const canvas = document.getElementById('c');
const hud = buildHud(document.getElementById('ui'), canvas);
hud.setHowto(isTouch, !!P.sprintfrei, !!P.wechsel, !!P.autotech, !!(P.kickimmer && P.einknopf && P.autotech));
const loadMsg = document.createElement('div');
loadMsg.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;font:600 18px system-ui;color:#fff;background:#10251a';
loadMsg.textContent = 'Bandenkick lädt …';
document.body.append(loadMsg);

// n4 Kino-Look (Audit #1): Endbild mit Renderskala + Hochskalieren/Nachschärfen, Bloom, TV-Farbkorrektur, Vignette,
// Kontaktschatten; Tiefenschärfe nur in der Wiederholung. ?kino=0 = direktes Zeichnen wie bis n3.
const KO = kinoOptionen(qs);
// Mit Kino-Look glätten Stufe 1/2 im Endbild (FXAA-Art bzw. MSAA im Render-Target) → Canvas ohne MSAA (spart am Handy das
// Auflösen eines 4-fach-Bildschirmpuffers); Stufe 0 glättete schon bisher nicht.
const renderer = createRenderer(canvas, { ...quality, aa: quality.aa && !(KO.on && KO.look !== 0) });
if (SCHOEN.licht) Object.assign(BK_GRADES.tv, { sat: 1.1, vib: 0.18, contrast: 0.17, high: [0.014, 0.007, -0.008] }); // n2: Farbe etwas lebendiger
if (OPTIK.farbe) {
  Object.assign(BK_GRADES.tv, { wb: [1.015, 1.0, 0.985], sat: 1.14, vib: 0.2, contrast: 0.2, shadow: [-0.012, 0.0, 0.018], high: [0.02, 0.01, -0.012] });
  Object.assign(BK_GRADES.tvAbend, { lift: [0.002, 0.004, 0.012], gamma: [0.98, 0.98, 0.97], gain: [1.06, 1.05, 1.06], shadow: [-0.014, 0.0, 0.034], high: [0.016, 0.01, -0.006], sat: 1.12, vib: 0.16, contrast: 0.15 });
}
const kino = KO.on ? makeKino(renderer, quality.level, KO) : null;
if (kino) renderer.info.autoReset = false; // mehrere Durchgänge je Bild → Zähler je Bild selbst zurücksetzen
// ?skala=0.7…1: feste Renderskala des Kino-Looks (Vergleiche/Tests; der Autopilot regelt sonst selbst)
const SKALA_FEST = qs.has('skala') ? Math.max(0.5, Math.min(1, +qs.get('skala') || 1)) : null;
if (kino && SKALA_FEST) kino.renderScale = SKALA_FEST;
let kontakt = null;
const scene = new THREE.Scene();
const seed = qs.get('seed') || String(Date.now() % 100000);
// Mensch = Mitte der Mannschaft Orange (stößt an); danach automatischer Wechsel zum ballnächsten Mitspieler
// Challenge (Training): eigene Spielwelt aus src/sim/challenges.js
let challengeId = qs.get('challenge') && challengeDef(qs.get('challenge')) ? qs.get('challenge') : null;
// Peter 26.12.: Stufe, Spielstil und Zerstörung aus dem Freundschaftsspiel (src/spielwahl.js); ?bots=, ?stil= und ?zerstoerung= gehen vor
// plan = Spiel mit festen Vorgaben (Karriere): { stufe, stil, stadion, zerst, penalty, titel, onEnde({ tore:[ich, gegner], sieger, pen }) };
// null = Freundschaftsspiel nach der gespeicherten Wahl. Start über G.spielStarten(plan)
let freund = Wahl.laden(localStorage), gegnerStil = null, plan = null, stadion = 'park';
const zerstBasis = Wahl.zerstBasis(P), stadBasis = stadionBasis(P), penBasis = P.penalty, verlBasis = P.verlZeit;
const newGame = () => {
  const spiel = !challengeId && !solo, w = (spiel && plan) || freund;
  stadion = spiel ? qs.get('stadion') || w.stadion || 'park' : 'park';
  stadionSetzen(P, stadBasis, stadion); passVorrechnen(P); setSchwereKrumen(P.g); setSchwereSpur(P.g);
  P.penalty = spiel && plan && plan.penalty !== undefined ? plan.penalty : penBasis;
  P.verlZeit = spiel && plan && plan.verl !== undefined ? plan.verl : verlBasis; // Karriere: keine Remis (Peter 28.12.2026)
  Wahl.zerstSetzen(P, zerstBasis, !spiel || !!P.zerstoerung || (w.zerst && !qs.has('zerstoerung')));
  if (challengeId) return new Game(P, seed + '_' + challengeId + '_' + (Date.now() % 1000), { challenge: challengeId });
  if (solo) return new Game(P, seed);
  gegnerStil = STILE[qs.get('stil')] ? qs.get('stil') : qs.has('play') ? null : Wahl.stilWuerfeln(w.stil, gegnerStil);
  const g = new Game(P, seed, { match: true, human: spiel && plan && plan.zuschauen ? -1 : 1, botLevel: qs.has('bots') ? P.botLevel : w.stufe, stile: gegnerStil ? [(plan && plan.eigenerStil) || null, gegnerStil] : null, sonder: true,
    ...(plan && plan.werte && !qs.has('bots') ? { werte: plan.werte, botLevels: [plan.eigeneStufe, w.stufe], torLevels: [plan.eigeneStufe, w.stufe] } : null) }); // n2: Sonderregeln (Stern, Regel-Karten, Aufholen)
  if (g.human < 0) g.fair = true; // Zuschauen (Peter 28.12.): ohne Aufholhilfen
  return g;
};
let game = newGame();
// Zuschauen, Übernehmen, Abgeben, Rest simulieren im Karrierespiel (Peter 28.12.2026). Ist ein Mensch am Ball, läuft alles in normalem Tempo
const zs = { tempo: 1, t: 0, chance: null, stand: '' };
const karSpiel = () => !!(plan && plan.rest && game.match && !game.challenge && !solo);
const zuschauen = () => karSpiel() && game.human < 0;
const zTempo = () => (zuschauen() ? zs.tempo : 1);
const zFest = () => !game.rules || !!(game.rules.pen || (game.rules.golden && !game.rules.verl) || game.rules.phase === 'end'); // (in der Verlängerung geht der Wechsel noch) Penalty-Schießen und Abpfiff: kein Wechsel mehr
const zRest = () => { const R = game.rules, ganz = 2 * R.halfLen; return { stand: [...game.score], rest: Math.max(0, ganz - R.clock) * SPIELZEIT / ganz, ...(R.golden && R.verl ? { verl: Math.max(0, ganz + R.verl - R.clock) } : null) }; };
const torFolge = () => game.rules.goals.map((x) => ({ t: Math.min(x.t, 2 * game.rules.halfLen) * SPIELZEIT / (2 * game.rules.halfLen) + Math.max(0, x.t - 2 * game.rules.halfLen), team: x.team, pts: x.pts, own: !!x.own, wer: !x.own && x.scorer >= 0 ? rufname(x.scorer) || (x.team && besetzung ? anzeigeTier(besetzung[x.scorer]) : null) : null }));
// Statistik (Peter 31.12.2026): zählt nach jedem Simulationsschritt mit, ändert am Spiel nichts
let zahlen = null;
const zaehle = (ev) => { if (!karSpiel()) return; if (!zahlen || zahlen.g !== game) zahlen = new Spielzahlen(game); zahlen.schritt(ev); };
const zahlenJetzt = () => (zahlen && zahlen.g === game ? bericht(zahlen, proTeam()) : null);
function zuschauBild(dt) {
  const art = mode !== 'play' || rp.dir || hlLaeuft() || !karSpiel() ? '' : zuschauen() ? 'zu' : 'selbst';
  if (art === 'zu' && !zFest()) {
    const st = game.score.join(':'); zs.t -= dt;
    if (zs.t <= 0 || st !== zs.stand || !zs.chance) { zs.t = 0.5; zs.stand = st; zs.chance = plan.chance(zRest()); }
  } else zs.chance = null;
  zLeiste.zeige(art, zs.tempo, zs.chance, zFest());
}
function restSimulieren() {
  if (!karSpiel() || zFest()) return;
  const p = plan, vorher = torFolge(), r = p.rest(zRest()); if (!r) return;
  if (rp.dir) endReplay(); torSichern(); rp.wait = -1; rp.hl = null; rp.hlFang = null; if (aktion.moment) { aktion.abbrechen(); amEnde(); }
  const e = { ...r, folge: [...vorher, ...r.folge], zahlen: zahlenJetzt(), restAb: vorher.length }; berichtSpiel = { r: e, game, bis: vorher.length }; p.onEnde(e); kar.oeffnen();
}
// Peter 31.12.2026: „toll wenn man hier gleich ein torreplay bekommt wenn man auf ein tor auf der liste tippt“ – Spielbericht der Karriere. Die Clips
// des letzten Spiels bleiben bis zum nächsten Anpfiff im Speicher; ausgewürfelte Tore (Rest simuliert, Schnell-Ergebnis) haben keinen.
let berichtSpiel = null;
const torSichern = () => { if (rp.hlFang && rp.hlFang.game === game) { hlMerken(); rp.hlFang = null; } }; // Tor kurz vor dem Verlassen des Spiels
const berichtClip = (r, i) => { const b = berichtSpiel; return b && b.r === r && b.game === game && rp.hlGame === game && i < b.bis ? rp.hlListe.find((x) => !x.szene && x.nr === i && x.rec) || null : null; };
function berichtTor(r, i) {
  const c = berichtClip(r, i); if (!c || rp.dir) return;
  rp.hl = null; rp.hlAbbruch = false; rp.wait = -1; hud.editVorbereiten(false); setMode('play');
  spieleClip(c, `⚽ TOR ${i + 1}`, HL_EDIT_IMMER || replayArt === 'edit' ? 'edit' : 'klassisch');
  if (rp.dir) rp.bericht = true; else kar.oeffnen();
}
const gcam = new GameCamera(innerWidth / innerHeight, game.cage);
const zLeiste = new ZuschauLeiste(hud);
const input = new Input(hud);
input.sprintfrei = !!P.sprintfrei;
const sound = new Sound({ an: qs.get('ton') !== '0', speicher: localStorage }); // Peter 23.12.: Musik + Effekte (src/audio/sound.js) [?ton=0]

const BIB_NUMS = [[7, 10, 4, 8], [9, 11, 5, 6]]; // Deko: Rückennummern der Leibchen je Platz (Mensch = Orange Mitte → 10; 4. Platz nur bei 4 gegen 4)
// n13 Zufallsteams (Peter 07.11.): bei jedem neuen Match die Tiere neu auf die Plätze verteilen (3 Orange, 3 Blau, auch welches
// der Mensch steuert); Leibchen/Nummer folgen dem Platz. ?zufallsteams=0 = feste Besetzung wie 0.9.x, ?seed= = reproduzierbar.
// Peter 02.12. (4 gegen 4): acht Tiere (SAETZE.kuscheltiere.roster4: dazu Löwe und Pinguin), 4 Orange, 4 Blau; bei 3 gegen 3 werden
// wie bisher die sechs alten Tiere gemischt, die beiden neuen stehen unsichtbar daneben.
// besetzung[platz] = Tiername (null ohne Kuscheltiere: dann bleiben die alten Namen)
const ZUFALLSTEAMS = qs.get('zufallsteams') !== '0';
let besetzung = null, matchNr = 0, figNach = null; // figNach: Tiername → Avatar (je Tier einmal gebaut)
// Peter 02.01.2027 („Meinetwegen können auch 4 Pinguine am Platz stehen“): figMehr = Tiername → weitere Figuren derselben Art, erst bei Bedarf gebaut
const figMehr = {}; let neueFigur = null;
function figurenFuer(namen) {
  const z = {};
  return namen.map((x) => {
    const n = z[x] = (z[x] || 0) + 1; if (n === 1) return figNach[x];
    const l = figMehr[x] || (figMehr[x] = []);
    if (!l[n - 2]) { const f = l[n - 2] = neueFigur(x, 0, 0); f.root.visible = false; scene.add(f.root); if (f.setContact && kontakt) f.setContact(true); }
    return l[n - 2];
  });
}
// Schatten, Abendlicht und Stoff-Licht rechnen mit höchstens acht Figuren: immer die, die gerade spielen (stehen in figs vorne)
function figurenAnmelden() {
  const l = figs.filter((f) => f.root).slice(0, 2 * FIG_PRO);
  if (deko) { deko.figs = l; for (const f of figs) if (f.setNight) f.setNight(!!deko.night, quality.avatarShadows); }
  if (kontakt) kontakt.figs = l;
  if (G.o3) G.o3.figs = l;
}
// Figuren je Mannschaft (Reihenfolge = Plätze) und die übrigen (ungenutzten) Figuren. figs = [Mannschaft 0 auf 0 … n−1, Mannschaft 1 auf
// n … 2n−1, Rest unsichtbar] mit n = Spieler je Mannschaft (figPro) – so bleibt figs[i] die Figur von game.players[i].
let figTeam = null, figRest = [], figPro = 3;
const proTeam = () => (game.challenge || !game.match ? 3 : Math.min(FIG_PRO, Math.max(1, ...[0, 1].map((t) => game.players.filter((p) => p.team === t).length))));
function ordneFiguren(n) {
  if (!figTeam) return;
  figPro = Math.max(1, Math.min(FIG_PRO, n));
  const rest = [];
  figs.length = 0;
  for (let t = 0; t < 2; t++) figTeam[t].forEach((f, k) => { if (k < figPro) { figs[t * figPro + k] = f; if (f.setTeam) f.setTeam(t, BIB_NUMS[t][k]); else if (f.capsule) f.capsule.bib.material.color.setHex(TEAM_COLORS[t]); if (f.schnitt) f.schnitt(); } else rest.push(f); }); // (Wunsch 09.12.: Kapseln in der Teamfarbe)
  for (let i = 0; i < 2 * figPro; i++) if (!figs[i]) figs[i] = rest.shift() || figRest.find((f) => !figs.includes(f)); // (zu wenige Figuren: nur Lückenfüller)
  for (const f of [...rest, ...figRest]) if (!figs.includes(f)) figs.push(f);
  besetzung = figNach ? figs.slice(0, 2 * figPro).map((f) => f.name) : null; aussehenSetzen(); if (figNach) figurenAnmelden();
  G.besetzung = besetzung;
}
// Peter 31.12.2026: „Spieler abwechslungsreicher machen (Farbe, Augen, Frisur)“ – Karriere: jedes Tier hat sein festes Aussehen, sonst je Spiel neu
function aussehenSetzen() {
  if (!besetzung) return; const karr = plan && plan.aussehen && game.match && !game.challenge;
  for (let t = 0; t < 2; t++) { const l = figs.slice(t * figPro, (t + 1) * figPro), A = P.aussehen ? mannschaftsBild(karr ? (t ? plan.gegnerKey : plan.aussehen) : `${qs.get('seed') ?? spielSamen}|${matchNr}|${t}`, l.map((f) => f.name)) : []; l.forEach((f, i) => { if (f.setAussehen) f.setAussehen(A[i] || null); }); }
}
const spielSamen = Math.floor(Math.random() * 1e9);
function mischeTeams() {
  const n = proTeam();
  if (figNach) {
    const R = n > 3 ? SAETZE.kuscheltiere.roster4 : SAETZE.kuscheltiere.roster;
    let alle = mischeBesetzung(R, besetzungsRng(qs.get('seed'), matchNr++), ZUFALLSTEAMS); const h = alle.length / 2;
    if (plan && plan.tiere && game.match && !game.challenge) { const mein = plan.tiere.slice(0, h), rest = mischeBesetzung(SAETZE.kuscheltiere.roster4, besetzungsRng(qs.get('seed'), matchNr), ZUFALLSTEAMS).filter((x) => !mein.includes(x)); alle = [...mein, ...rest.slice(0, h)]; } // Karriere: die aufgestellten Tiere
    const f8 = figurenFuer(alle); figTeam = [f8.slice(0, h), f8.slice(h)];
    figRest = [...Object.values(figNach), ...Object.values(figMehr).flat()].filter((f) => !figTeam[0].includes(f) && !figTeam[1].includes(f));
  }
  ordneFiguren(n);
}
// Karriere (Peter 27.12.): eigene Tiere heißen wie im Kader
const rufname = (i) => (plan && plan.rufnamen && game.match && !game.challenge ? (i < figPro ? plan.rufnamen[i] : (plan.gegnerNamen || [])[i - figPro]) || null : null); // (Peter 31.12.2026: auch die Gegner heißen im Spiel wie in der Statistik)
const anzeigeName = (pl, gross = false) => { const r = pl && besetzung && rufname(pl.id); if (r) return (gross ? r.toUpperCase() : r) + (pl.id === game.human ? (gross ? ' (DU)' : ' (du)') : ''); return besetzung && pl ? tierName(besetzung, pl.id, { gross, du: pl.id === game.human }) : null; };
const G = window.__game = {
  ready: false, frames: 0, build: BUILD, P, quality, errors: window.__errors,
  get game() { return game; },
};

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  gcam.setAspect(w / h, G.forceMode);
  document.body.classList.toggle('hoch', gcam.mode === 'hoch');
  document.body.classList.toggle('quer', gcam.mode !== 'hoch');
  input.resetStick && input.resetStick();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 120));

let mode = 'load';
function setMode(m) {
  if (m === 'pause' && rp.bericht) { endReplay(); return; } // Tor aus dem Spielbericht: statt Pause zurück zum Bericht
  mode = m;
  document.body.dataset.mode = m;
  const card = { menu: hud.start, pause: hud.menu, credits: hud.credits, train: hud.train, hint: hud.hint, result: hud.result, help: hud.help, freund: hud.freund, karriere: hud.karriere, einst: hud.einst }[m];
  hud.show(card || null);
  if (m === 'menu') hud.gegnerZeile(freund);
  if (m === 'pause') hud.menu.querySelector('[data-act="title"]').textContent = plan && game && game.match && !game.challenge ? 'Zum Verein' : 'Startbild';
  if (m === 'pause') { hud.menu.querySelector('.zpause').hidden = !karSpiel() || zFest(); pauseTaktik(); }
  if (m === 'einst' || m === 'freund') { lastShotLine(); spielerLabel(); if (farbUi) farbLabel(); }
}
// Eigene Taktik im Pausemenü (Peter 31.12.2026); gilt für dieses Spiel, der Spielstil im Verein bleibt
const pauseTaktik = () => hud.pauseTaktik(game && game.match && !game.challenge && game.bots && game.rules.phase !== 'end' ? game.bots.stilVon(me().team) : null);
// Bestwerte der Challenges (localStorage bk_ch_<id> = {best, stars})
const records = {};
for (const c of CHALLENGES) { try { records[c.id] = JSON.parse(localStorage.getItem('bk_ch_' + c.id) || '{}'); } catch (_) { records[c.id] = {}; } }
const fmtScore = (def, v) => (v == null ? '–' : def.unit === 's' ? `${Number(v).toFixed(1).replace('.', ',')} s` : `${v} ${def.unit}`);
// n6 Action-Momente (ersetzt die Zeitlupe aus Nacht 2): Aus / Selten / Oft – ?action=0|1|2 (aus/selten/oft); ?zeitlupe=0 = Aus.
// n13 (Peter 07.11.: „Actionszenen default aus“): Standard Aus; die Wahl im Pause-Menü merkt sich localStorage bk_action13 (die alte
// Einstellung bk_action aus 0.9.1 zählt nicht mehr, sonst bliebe bei allen, die nie umgeschaltet haben, „Selten“ stehen)
const ACTION_STUFEN = ['aus', 'selten', 'oft'];
const qa = qs.get('action');
let actionStufe = !P.zeitlupe ? 'aus' : qa != null ? (qa === '0' || qa === 'aus' ? 'aus' : qa === '2' || qa === 'oft' ? 'oft' : 'selten')
  : ACTION_STUFEN.includes(localStorage.getItem('bk_action174')) ? localStorage.getItem('bk_action174') : 'aus';
// Peter 13.12. („Zeitlupe aus dem Spiel heraus … abschalten“): neuer Schlüssel bk_action174 → wer „Selten/Oft“ gewählt hatte, ist wieder auf Aus
const aktion = new ActionRegie(actionStufe);
// Zeile in den Einstellungen: links der Name, rechts der Wert (vorgelesen und in Tests „Name: Wert“)
const zeile = (b, name, wert) => { b.innerHTML = `<span>${name}<i>: </i></span><b>${wert}</b>`; };
let einstBack = 'menu';
const slowBtn = hud.einst.querySelector('[data-act="slowmo"]');
const slowLabel = () => { zeile(slowBtn, 'Zeitlupe im Spiel', { aus: 'aus', selten: 'selten', oft: 'oft' }[actionStufe]); };
slowLabel();
// Tor-Wiederholung (Nacht 2d): im Pause-Menü, ?replay=0. n6: Art Fan-Edit / Klassisch (ruhige TV-Wiederholung wie n5) / Aus,
// ?edit=0 = Klassisch, ?edit=1 = Fan-Edit. n13 (Peter 07.11.: „Fancam default aus“): Standard Klassisch, und die Fan-Cam hinter dem
// Tor fällt auch dort weg (TV-Kamera in Zeitlupe, P.fancam); ?fancam=1 bzw. „Fan-Cam“ im Pause-Menü = Fan-Edit mit allen Fan-Kameras.
// Gemerkt in localStorage bk_replay_art13 (bk_replay_art aus 0.9.1 zählt nicht mehr; nur ein altes „Aus“ bleibt Aus)
const REPLAY_ARTEN = ['klassisch', 'edit', 'aus'];
const qfan = qs.get('fancam') ?? qs.get('edit');
let replayArt = !P.replay ? 'aus' : qfan === '0' ? 'klassisch' : qfan === '1' ? 'edit'
  : REPLAY_ARTEN.includes(localStorage.getItem('bk_replay_art13')) ? localStorage.getItem('bk_replay_art13') : localStorage.getItem('bk_replay') === '0' ? 'aus' : 'klassisch';
let replayOn = replayArt !== 'aus';
const replayBtn = hud.einst.querySelector('[data-act="replay"]');
const replayLabel = () => { zeile(replayBtn, 'Tor-Wiederholung', { edit: 'mit Fan-Cam', klassisch: 'normal', aus: 'aus' }[replayArt]); };
replayLabel();
// n6 Verträglichkeit: „Blitze reduzieren“ (localStorage bk_blitze, Standard nach Systemeinstellung „Bewegung reduzieren“,
// ?blitze=sanft|voll): Flashes → sanftes Aufhellen, kein RGB-Zucken, weniger Wackler
let blitzeSanft = qs.has('blitze') ? qs.get('blitze') === 'sanft' : localStorage.getItem('bk_blitze') ? localStorage.getItem('bk_blitze') === '1' : reduceMotion;
const blitzBtn = hud.einst.querySelector('[data-act="blitze"]');
const tonBtn = (a) => hud.tonbox.querySelector(`[data-act="${a}"]`);
const tonZeilen = Object.fromEntries([...hud.tonbox.querySelectorAll('.tonregler')].map((box) => [box.dataset.ton, { box, schiene: box.querySelector('.schiene'), regler: box.querySelector('input'), zahl: box.querySelector('b') }]));
for (const [a, { schiene, regler }] of Object.entries(tonZeilen)) { // Tippen oder Ziehen irgendwo auf der Leiste (am iPhone nähme der Browser-Regler nur den Knopf selbst)
  let finger = null, vorher = 0; const setze = (p) => { sound.laut(a, p); tonLabel(); };
  const ziehe = (e) => { const r = schiene.getBoundingClientRect(), k = 14; setze(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left - k) / (r.width - 2 * k))) * 20) * 5); };
  schiene.addEventListener('pointerdown', (e) => { finger = e.pointerId; vorher = sound.lautZeigen(a); try { schiene.setPointerCapture(e.pointerId); } catch (_) { /* Test */ } ziehe(e); });
  schiene.addEventListener('pointermove', (e) => { if (e.pointerId === finger) ziehe(e); });
  for (const n of ['pointerup', 'pointercancel']) schiene.addEventListener(n, (e) => { if (e.pointerId !== finger) return; finger = null; if (!sound.lautZeigen(a)) sound.lautMerken(a, vorher); });
  regler.addEventListener('input', () => setze(+regler.value)); regler.addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End)/.test(e.code)) e.stopPropagation(); }); // Pfeiltasten nicht ans Spiel
}
const tonLabel = () => { // Peter 23.12.: Ton
  for (const [a, z] of Object.entries(tonZeilen)) { // Peter 27.12.: Lautstärkeregler
    const p = sound.lautZeigen(a); z.box.classList.toggle('stumm', !p); z.box.style.setProperty('--p', p / 100); z.regler.value = p; z.zahl.textContent = p ? `${p} %` : 'aus';
  }
  tonBtn('lied').textContent = sound.lied && sound.musikAn ? `Nächstes Lied (${sound.lied.stil}: ${sound.lied.titel})` : 'Nächstes Lied';
  hud.tonbox.hidden = !sound.an;
};
sound.onLied = tonLabel; tonLabel();
const blitzLabel = () => { zeile(blitzBtn, 'Blitze reduzieren', blitzeSanft ? 'an' : 'aus'); };
blitzLabel();
// n6 „Clip im Hochformat“: Fan-Edit auf Querformat-Bildschirmen als 9:16-Ausschnitt (localStorage bk_cliphoch, ?clip=hoch|quer)
let clipHoch = qs.has('clip') ? qs.get('clip') === 'hoch' : localStorage.getItem('bk_cliphoch') === '1';
const clipBtn = hud.einst.querySelector('[data-act="cliphoch"]');
const clipLabel = () => { zeile(clipBtn, 'Clip im Hochformat', clipHoch ? 'an' : 'aus'); };
clipLabel();
// n11 Ein-Knopf-Kick: Schalter im Pause-Menü, seit Peter 13.11. Standard an (?einknopf=0 = zwei Knöpfe). An: der Schuss-Knopf ist
// der Kick (Schuss oder Pass nach Lage), der Pass-Knopf verschwindet. Neuer Speicher-Schlüssel bk_einknopf2, damit ein früher
// gespeichertes „aus“ (bk_einknopf) den neuen Standard nicht überschreibt – es gilt nur, was ab jetzt im Menü umgeschaltet wird.
// n15 E1 (Peter 14.11.: „der eine kick button ist die einzige option (kein passknopf mehr)“): mit ?kickimmer=1 (Standard) gibt es keinen
// Pass-Knopf und keinen Menü-Schalter mehr; ?einknopf=0 bleibt nur als versteckter Test-Regler, ein gespeichertes „aus“ zählt nicht mehr
if (!qs.has('einknopf') && !P.kickimmer) { const s = localStorage.getItem('bk_einknopf2'); if (s === '0') P.einknopf = 0; else if (s === '1') P.einknopf = 1; }
const einBtn = hud.einst.querySelector('[data-act="einknopf"]');
const einLabel = () => { zeile(einBtn, 'Ein Kick-Knopf', P.einknopf ? 'an' : 'aus'); einBtn.style.display = P.autotech && !P.kickimmer ? '' : 'none'; hud.setEinknopf(!!P.einknopf && !!P.autotech); input.einKick = !!(P.kickimmer && P.einknopf && P.autotech); };
einLabel();
// n15 E6: Einfach-Modus (Pause-Menü, localStorage bk_easy, ?easy=1; Standard aus)
if (!qs.has('easy')) P.easy = localStorage.getItem('bk_easy') === '1' ? 1 : 0;
const easyBtn = hud.einst.querySelector('[data-act="easy"]');
const easyLabel = () => { zeile(easyBtn, 'Einfacher Modus', P.easy ? 'an' : 'aus'); };
easyLabel();
// Peter 02.12. („optional drei Feldspieler“): Spieler je Mannschaft – Pause-Menü (bk_spieler) und Unterzeile des Startbildschirms;
// die Wahl gilt ab dem nächsten Spiel (P.perTeam liest erst der nächste new Game)
function spielerLabel() {
  const n = P.perTeam, laeuft = game && game.match && !game.challenge ? proTeam() : n;
  const btn = hud.einst.querySelector('[data-act="spieler"]');
  if (btn) zeile(btn, 'Spieler', `${n} gegen ${n}` + (laeuft !== n ? ' (ab dem nächsten Spiel)' : ''));
  const sub = hud.start.querySelector('.anzahl'); if (sub) sub.textContent = `${n} gegen ${n}`;
}
spielerLabel();
// Wunsch 09.12. (Peter: „Und mehr Teamfarben wählbar oder zufall.“): Wahl „Meine Farbe“ / „Gegner“ am Startbild und im Pause-Menü
// (src/ui/farbwahl.js, localStorage bk_farben), wirkt ab dem nächsten Spiel; ?farben=rot,blau | ?farben=zufall (eine Farbe allein = gegen
// Zufall); ?farbwahl=0 = ohne Wahl, Orange gegen Blau wie bis 0.16.x. Gewürfelt wird nur bei einem neuen Spiel (nicht zur Halbzeit,
// nicht nach Toren) aus einem eigenen Strom der Darstellung (mit ?seed= reproduzierbar), nie aus game.rng. Palette und Paar-Prüfung:
// src/render/teamfarben.js. Übungen nehmen die gewählte eigene Farbe.
const FARBWAHL = qs.get('farbwahl') !== '0';
let farbWahl = FARBWAHL ? wahlAusUrl(qs.get('farben')) || wahlLaden(localStorage) : { mein: STANDARD[0], gegner: STANDARD[1] }, farbNr = 0;
const farbUi = FARBWAHL ? buildFarbwahl([{ karte: hud.freund.querySelector('.farbplatz'), paar: hud.start.querySelector('.sub .paar') }, { karte: hud.einst.querySelector('.farbplatz'), pause: true }],
{ wahl: () => farbWahl, setze: (w) => { farbWahl = w; wahlSpeichern(localStorage, w); farbLabel(); } }) : null;
function karriereFarben() { return !!(game && game.match && !game.challenge && plan && plan.farben && FARBWAHL && !qs.get('farben')); }
function farbLabel() { if (farbUi) farbUi.zeige(farbWahl, !!(game && game.match && !game.challenge && mode !== 'menu'), !!(game && game.match && mode !== 'menu') && karriereFarben()); }
function farbenNeuesSpiel() {
  const w = karriereFarben() ? spielFarben(plan.farben[0] || farbWahl.mein, plan.farben[1]) : null; // Peter 31.12.: „Und Vereinsfarben editierbar“ (karriere/vereinsfarben.js)
  const [a, b] = paarFuerSpiel(w ? { mein: w[0], gegner: w[1] } : farbWahl, farbRng(qs.get('seed'), farbNr++));
  setzeTeamFarben(a, b);
  if (figTeam) ordneFiguren(figPro); // Leibchen, Rückennummern, Kapseln in der neuen Paarung (gleiche Besetzung)
  farbLabel();
}
farbLabel();
// Tests (Wunsch 09.12.): laufende Paarung, Wahl, Zustand der Farbpunkte; farbWahl(w) wählt wie ein Tipp (gespeichert, ab dem nächsten Spiel)
Object.assign(G, {
  farben: () => ({ aktiv: [...AKTIV], namen: [...TEAM_NAMES], leib: [...TEAM_COLORS], wahl: { ...farbWahl }, an: FARBWAHL, ui: farbUi ? farbUi.zustand() : null }),
  farbWahl(w) { farbWahl = { ...farbWahl, ...w }; wahlSpeichern(localStorage, farbWahl); farbLabel(); return { ...farbWahl }; },
});
for (const e of hud.root.querySelectorAll('.farbtitel')) e.hidden = !FARBWAHL;
const lichtBtn = hud.einst.querySelector('[data-act="licht"]');
function lichtLabel() { if (lichtBtn) zeile(lichtBtn, 'Licht', lichtPref === 'auto' ? `automatisch (${lichtMode() === 'abend' ? 'Abend' : 'Tag'})` : lichtPref === 'abend' ? 'Abend' : 'Tag'); }
let helpBack = 'menu', helpThen = null;
// Steuerungskarte beim ersten Start (danach über ☰ / Startbildschirm)
function withHelp(then) {
  if (localStorage.getItem('bk_hilfe') === '1' || qs.has('play') || qs.has('nohelp')) { then(); return; }
  helpThen = then; helpBack = mode; setMode('help');
}
function startChallenge(id) {
  challengeId = id; setSolo(false);
  if (rp.dir) endReplay();
  rp.wait = -1; hud.editVorbereiten(false);
  document.body.classList.add('challenge');
  game = newGame(); stadionBild(); resetPrev(); challengeDone = false; if (aktion.moment) { aktion.abbrechen(); amEnde(); }
  farbenNeuesSpiel(); // Wunsch 09.12.: Übungen in der gewählten eigenen Farbe
  ordneFiguren(3); // Peter 02.12.: Übungen stellen die Figuren wie 3 gegen 3 (nach einem Spiel 4 gegen 4 umordnen, nicht neu mischen)
  if (props) props.dispose();
  props = new TrainingProps(scene, { kuschel: FIGUREN === 'kuscheltiere', tierform: TIERFORM });
  setMode('play');
}
function leaveChallenge() {
  if (!challengeId) return;
  challengeId = null; document.body.classList.remove('challenge');
  document.body.classList.remove('spielende');
  if (props) { props.dispose(); props = null; }
}
// Spiel mit festen Vorgaben starten (Karriere, Sonderspiele); zurück zum Freundschaftsspiel über den Startbildschirm
function spielStarten(p) { leaveChallenge(); plan = p; setSolo(false); startPlay(true); }
const kar = new KarriereUi(hud.karriere, { speicher: localStorage, starten: (p) => withHelp(() => spielStarten(p)), zeigen: () => setMode('karriere'), pro: () => P.perTeam, meinFarbe: () => farbWahl.mein, torClip: (r, i) => !!berichtClip(r, i), torSpielen: berichtTor });
// Peter 27.12.: Vereinsgelände (render/gelaende.js) statt Spielfeld, solange das Startbild der Karriere offen ist
let gelaende = null, gelT = 0;
function gelaendeBild(now) {
  if (!gelaende) gelaende = new Gelaende({ schatten: quality.shadows, ruhig: reduceMotion });
  if (deko && deko._fanJob) deko._stepFans();
  const k = kar.k, el = kar.box.querySelector('.karorte'); if (!el) return false;
  gelaende.setze({ bau: k.bau, tiere: k.kader.map((x) => x.art), atlas: (deko && deko.atlas) || null });
  kar.platziere(gelaende.zeichne(renderer, Math.min(0.1, now - gelT), el.getBoundingClientRect(), innerWidth, innerHeight)); gelT = now;
  return true;
}
Object.assign(G, { spielStarten, spielPlan: () => plan, stadion: () => stadion, karriere: kar, gelaende: () => gelaende });
function lastShotLine() {
  const k = me() && me().lastKick;
  const el = hud.einst.querySelector('.lastshot');
  if (!k || k.kind === 'pass') { el.textContent = ''; return; }
  const q = k.q != null ? ` · Lage q ${k.q.toFixed(2).replace('.', ',')} (${k.q > 0.75 ? 'gut' : k.q > 0.45 ? 'mittel' : 'schlecht'})` : '';
  el.textContent = `Letzter Schuss: ${techName(k.tech)} · ${Math.round(k.speed * 3.6)} km/h${q}${k.timing != null ? ` · Timing ${Math.round(k.timing * 100)} %` : ''}`;
}
let creditsBack = 'menu';
// Licht Tag/Abend: Deko (Himmel, Flutlicht …) und n4 Kino-Look (Farbkorrektur, Bloom-Schwelle) und Kontaktschatten
function setLicht(m) {
  lichtIst = m;
  if (deko) deko.setLicht(m);
  kinoLicht(kino, m);
  if (G.o3) optik3Licht(G.o3, m);
  if (kontakt) kontakt.night = m === 'abend';
  if (kulissen) kulissen.licht();
}
// Kulisse passend zum laufenden Spiel (oder zur Auswahl im Menü) zeigen
function stadionBild(id = stadion) {
  if (!kulissen) return;
  const heim = plan && plan.ausbau && game && game.match && !game.challenge ? plan : null; heimAbend = !!(heim && heim.abend);
  const neu = kulissen.zeige(id), bau = kulissen.ausbau(heim ? heim.ausbau : null, heim ? heim.besuch : 1);
  if (neu || bau || lichtMode() !== lichtIst) { setLicht(lichtMode()); lichtLabel(); }
}
// Kameraflug vor dem Anpfiff: die Spielkamera sieht fast nur den Platz, hier sieht man das Stadion. Tippen oder Taste überspringt ihn
let vorT = 0; const vorst = buildVorstellung(hud.root); // Mannschaftsvorstellung: Restzeit in s
function flugEnde() { vorT = 0; if (!vorst.el.hidden) vorst.zu(); /* 0.51.1: auch nach Ablauf (vorT schon ≤ 0) schließen, sonst blieb die Übersicht stehen */ if (kulissen && kulissen.flugAus()) { gcam.override = null; gcam.sofort = true; } document.body.classList.remove('flug'); }
function flugBild(dt) {
  if (vorT > 0) { if (mode !== 'play' && mode !== 'pause') { flugEnde(); return; } if (mode === 'play' && !rp.dir && (vorT -= dt) <= 0) { flugEnde(); return; } }
  if (!kulissen || kulissen.flugT < 0) return;
  if (mode !== 'play' && mode !== 'pause') { flugEnde(); return; }
  if (mode === 'pause' || rp.dir) return;
  const f = kulissen.flug(dt, gcam.mode === 'hoch');
  if (f) gcam.override = f; else { gcam.override = null; gcam.sofort = true; if (!(vorT > 0)) document.body.classList.remove('flug'); }
}
hud.root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'play') { plan = null; leaveChallenge(); setSolo(urlSolo); withHelp(() => startPlay(true)); }
  if (a === 'karriere') kar.oeffnen();
  if (a === 'ztempo') { zs.tempo = +b.dataset.id; return; }
  if (a === 'zrein' || a === 'zraus') { if (karSpiel() && !zFest() && game.steuern(a === 'zrein')) { edgeQ.length = 0; btnLvl.pass = btnLvl.shot = false; } return; }
  if (a === 'zrest') { restSimulieren(); return; }
  if (a === 'pstil') { if (game.match && game.bots && game.bots.stilSetzen(me().team, b.dataset.id)) pauseTaktik(); return; }
  if (a === 'kar') { kar.klick(b.dataset); return; }
  if (a === 'freund') { hud.buildFreund(freund); setMode('freund'); }
  if (a === 'fstufe' || a === 'fstil' || a === 'fstadion' || a === 'fzerst') {
    freund = Wahl.gueltig({ ...freund, ...(a === 'fstufe' ? { stufe: +b.dataset.id } : a === 'fstil' ? { stil: b.dataset.id } : a === 'fstadion' ? { stadion: b.dataset.id } : { zerst: !freund.zerst }) });
    Wahl.speichern(localStorage, freund); hud.buildFreund(freund);
    if (a === 'fstadion') stadionBild(freund.stadion);
  }
  if (a === 'training' || a === 'free') { leaveChallenge(); setSolo(true); withHelp(() => startPlay(true)); }
  if (a === 'trainmenu') { hud.buildTraining(CHALLENGES, records, fmtScore); setMode('train'); }
  if (a === 'challenge') { pendingCh = b.dataset.id; hud.showHint(challengeDef(pendingCh), records[pendingCh], fmtScore); setMode('hint'); }
  if (a === 'chgo') { const id = pendingCh; withHelp(() => startChallenge(id)); }
  if (a === 'chagain') startChallenge(challengeId || pendingCh);
  if (a === 'help') { helpBack = mode; helpThen = null; setMode('help'); }
  if (a === 'helpok') { localStorage.setItem('bk_hilfe', '1'); if (helpThen) { const f = helpThen; helpThen = null; f(); } else setMode(helpBack); }
  if (a === 'slowmo') { actionStufe = ACTION_STUFEN[(ACTION_STUFEN.indexOf(actionStufe) + 1) % 3]; aktion.stufe = actionStufe; aktion.abbrechen(); localStorage.setItem('bk_action174', actionStufe); slowLabel(); }
  if (a === 'replay') {
    replayArt = REPLAY_ARTEN[(REPLAY_ARTEN.indexOf(replayArt) + 1) % 3]; replayOn = replayArt !== 'aus';
    localStorage.setItem('bk_replay_art13', replayArt); localStorage.setItem('bk_replay', replayOn ? '1' : '0'); replayLabel();
  }
  if (a === 'musik') { sound.musik(!sound.musikAn); tonLabel(); }
  if (a === 'effekte') { sound.effekte(!sound.fxAn); tonLabel(); if (sound.fxAn) sound.spiel('kick', 0.9); }
  if (a === 'lied') { if (!sound.musikAn) sound.musik(true); else sound.naechstesLied(); tonLabel(); }
  if (a === 'blitze') { blitzeSanft = !blitzeSanft; localStorage.setItem('bk_blitze', blitzeSanft ? '1' : '0'); blitzLabel(); }
  if (a === 'easy') { P.easy = P.easy ? 0 : 1; localStorage.setItem('bk_easy', P.easy ? '1' : '0'); easyLabel(); }
  if (a === 'spieler') { P.perTeam = P.perTeam >= 4 ? 3 : 4; localStorage.setItem('bk_spieler', String(P.perTeam)); spielerLabel(); } // Peter 02.12.: ab dem nächsten Spiel
  if (a === 'einknopf') { P.einknopf = P.einknopf ? 0 : 1; localStorage.setItem('bk_einknopf2', P.einknopf ? '1' : '0'); einLabel(); }
  if (a === 'cliphoch') { clipHoch = !clipHoch; localStorage.setItem('bk_cliphoch', clipHoch ? '1' : '0'); clipLabel(); }
  if (a === 'clipnochmal') clipNochmal();
  if (a === 'tordesspiels') torDesSpiels();
  if (a === 'licht' && deko) {
    lichtPref = { auto: 'tag', tag: 'abend', abend: 'auto' }[lichtPref] || 'auto';
    localStorage.setItem('bk_licht', lichtPref); setLicht(lichtMode()); lichtLabel();
  }
  if (a === 'resume') setMode('play');
  if (a === 'credits') { creditsBack = mode; setMode('credits'); }
  if (a === 'back') setMode(creditsBack);
  if (a === 'einst') { einstBack = mode; setMode('einst'); }
  if (a === 'einstzu') setMode(einstBack);
  if (a === 'title' && mode === 'pause' && plan && game.match && !game.challenge) { if (rp.dir) endReplay(); kar.oeffnen(); return; } // Karriere: zurück zum Verein, das Spiel zählt nicht
  if (a === 'title') { leaveChallenge(); setMode('menu'); }
  if (a === 'newgame' && plan && game.rules && game.rules.phase === 'end') { if (rp.dir) endReplay(); torSichern(); document.body.classList.remove('tordesspiels', 'spielende'); kar.oeffnen(); return; }
  if (a === 'newgame') { if (!challengeId && window.bkNeu && window.bkNeu()) return; if (challengeId) startChallenge(challengeId); else startPlay(true); }
  if (a === 'kickoff') { game.kickoff(); setMode('play'); }
  if (a === 'fetch') { const pl = me(); game.ball.place(pl.x + Math.cos(pl.face) * 0.6, game.ball.r, pl.z + Math.sin(pl.face) * 0.6); game.state = 'play'; setMode('play'); }
});
let pendingCh = null, challengeDone = false, props = null, markers = null;
hud.menuBtn.addEventListener('click', () => setMode(mode === 'play' ? 'pause' : mode === 'pause' ? 'play' : mode));
addEventListener('keydown', (e) => { if (e.code === 'Escape') setMode(mode === 'play' ? 'pause' : mode === 'pause' ? 'play' : mode); });
function setSolo(s) {
  if (s === solo) return;
  solo = s; document.body.classList.toggle('solo', solo);
}
function startPlay(fresh = false) {
  rp.hl = null; rp.hlFang = null;
  if (rp.dir) endReplay();
  document.body.classList.remove('tordesspiels', 'spielende');
  rp.wait = -1; hud.editVorbereiten(false);
  if (fresh || game.match === solo) { game = newGame(); stadionBild(); resetPrev(); if (aktion.moment) { aktion.abbrechen(); amEnde(); } farbenNeuesSpiel(); if (plan && plan.namen) plan.namen.forEach((n, t) => { TEAM_NAMES[t] = n; }); hud.endBtn.textContent = plan ? 'Weiter' : '↻ Neues Spiel'; if (game.match) mischeTeams(); } // n13: kein Action-/Comic-Moment aus dem alten Spiel; neues Match → neu gemischt (Wunsch 09.12.: und neue Teamfarben)
  setMode('play');
  if (!game.match && (game.state !== 'play' || game.t < 0.01)) game.kickoff();
  // n13: Aufstellung des neuen Matches kurz einblenden (wer in welcher Farbe spielt; bis 0.36.0 „Du bist Elefant“)
  flugEnde(); const vor = fresh && besetzung && game.match && plan && plan.vorstellung && P.vorstellung > 0 && P.stadionFlug;
  if (vor) {
    vorT = P.vorstellung; document.body.classList.add('flug');
    vorst.auf({ teams: plan.vorstellung, titel: plan.titel, icons: [0, 1].map((t) => besetzung.slice(t * figPro, (t + 1) * figPro).map((x) => (ARTEN[x] || {}).icon)), stil: [plan.eigenerStil, gegnerStil].map((x) => (STILE[x] ? `${STILE[x].icon} ${STILE[x].name}` : '')) });
  } else if (fresh && besetzung && ZUFALLSTEAMS && game.match) {
    const tiere = (t) => besetzung.slice(t * figPro, (t + 1) * figPro).map((x, i) => rufname(t * figPro + i) || anzeigeTier(x)).join(', '), stil = gegnerStil ? `<span class="tz">Spielstil ${TEAM_NAMES[1 - me().team]}: ${STILE[gegnerStil].icon}\u00a0${STILE[gegnerStil].name}</span>` : '', ich = me().team;
    if (P.teamText) hud.flash('Dein Team', `<span class="tz t${ich}">${TEAM_NAMES[ich]}: ${tiere(ich)}</span><span class="tz">gegen ${TEAM_NAMES[1 - ich]}: ${tiere(1 - ich)}</span>${stil}`, 2.8);
    else hud.flash(`Du bist ${anzeigeTier(besetzung[Math.max(0, game.human)])}`, `${TEAM_NAMES[0]}: ${besetzung.slice(0, figPro).map(anzeigeTier).join(', ')} · ${TEAM_NAMES[1]}: ${besetzung.slice(figPro).map(anzeigeTier).join(', ')}${gegnerStil ? ` · Gegner:\u00a0${STILE[gegnerStil].icon}\u00a0${STILE[gegnerStil].name}` : ''}`, 2.8);
  }
  spielerLabel();
  if (fresh && game.match && kulissen && P.stadionFlug && kulissen.flugStart(vor ? P.vorstellung : undefined)) document.body.classList.add('flug');
}
addEventListener('pointerdown', () => { if (mode === 'play') flugEnde(); });
addEventListener('keydown', () => { if (mode === 'play') flugEnde(); });
const me = () => game.players[Math.max(0, game.human)];
{
  const f = (v, d = 2) => v.toFixed(d).replace('.', ',');
  hud.einst.querySelector('.physics').innerHTML =
    `Feld ${f(P.fieldL, 0)} × ${f(P.fieldW, 0)} m · Bande ${f(P.boardH, 1)} m · ${P.roof ? `Dachnetz ${f(P.roofH, 1)} m` : `ohne Dach, Netz bis ${f(P.netTop, 1)} m`} · Torraum ${f(P.torraum, 1)} m<br>` +
    `Kunstrasen nach FIFA Quality Pro: Abprall 0,72 m · schräg 52 % · Rollen 6,0 m<br>` +
    `${P.sprintfrei ? `Lauftempo ${f(P.vRun, 1)} m/s (kein Sprint)` : `Sprint ${f(P.vSprint, 1)} m/s`} · Wende: Kurve ${f(P.aLat, 0)} m/s², Stemmschritt ${f(P.aPlant, 0)} m/s²${P.zack ? '' : ' (altes Modell)'} · Schuss bis ${Math.round(P.shotMax * P.wucht * 3.6)} km/h (Wucht ${f(P.wucht, 1)}) · Bots Stufe ${P.botLevel} · ${f(P.dauer, 0)} min je Halbzeit · Version ${BUILD}`;
}

// ---------------- Szene aufbauen ----------------
// Peter 01.01.2027: „Mach den Fußball nur optisch etwas größer“, „Mach ihn gleich doppelt so groß“, „Stell Ballgröße auf 1,5“ – nur das Bild, Physik und Trefferprüfung rechnen weiter mit P.ballR [?ballGross=1 = Stand 0.51.1]
const BALLBILD = qs.has('ballGross') ? Math.max(1, Math.min(3, +qs.get('ballGross') || 1)) : 1.5;
let ballHub = 0; // am Boden so weit anheben, dass der größere Ball nicht im Rasen steckt; ab 5,5 cm Höhe 0
let field, ballMesh, blob, gran, marker, figs = [], capsule = null, figSlot = null, goldRing = null, kickPuls = 0, landeDot = null, sonderBild = null;
async function boot() {
  const texLoader = new THREE.TextureLoader();
  const tl = (u) => texLoader.loadAsync(u);
  const avatarsP = qs.get('figur') === 'kapsel' ? Promise.resolve(null) : loadAvatarAssets((p) => { loadMsg.textContent = `Bandenkick lädt … Spieler ${Math.round(p * 100)} %`; }, { renderer, ktx: qs.get('ktx') !== '0', satz: FIGUREN, tierform: TIERFORM, billig: quality.level < 1 }).catch((e) => { window.__errors.push('Avatare: ' + e.message); return null; });
  const [env, skyTex, skyInfo, turfColor, turfNormal, grassColor, grassNormal, A] = await Promise.all([
    loadEnvironment(renderer), tl('assets/hdri/sky.jpg'), fetch('assets/hdri/sky.json').then((r) => r.json()),
    tl('assets/tex/turf_color.jpg'), tl('assets/tex/turf_normal.jpg'), tl('assets/tex/grass_color.jpg'), tl('assets/tex/grass_normal.jpg'), avatarsP,
  ]);
  scene.environment = env;
  scene.environmentIntensity = 1.0;
  const sunDir = OPTIK3.an ? new THREE.Vector3(...STIL.tag.sonne).normalize() : OPTIK.sonne ? new THREE.Vector3(...SONNE_NEU).normalize() : dirFromUV(skyInfo.u, skyInfo.v); // Optik 3: tiefe Sonne (31°), lange Schatten zur Kamera
  const sky = DEKO ? makeSkyDeko(skyTex, skyInfo, sunDir) : makeSky(skyTex, skyInfo);
  scene.add(sky);
  const fogCol = new THREE.Color().setRGB(...skyInfo.ground, THREE.SRGBColorSpace).lerp(new THREE.Color().setRGB(...skyInfo.horizon, THREE.SRGBColorSpace), 0.35);
  scene.fog = new THREE.Fog(fogCol, 45, 140);
  const { sun } = makeSun(skyInfo, quality, game.cage);
  if (SCHOEN.licht) { sun.color.setRGB(1.0, 0.9, 0.76); sun.intensity = 1.45; } // n2: wärmere, kräftigere Sonne (Wolkenlücken)
  if (OPTIK.sonne) { sun.position.copy(sunDir).multiplyScalar(40); sun.intensity = 2.5; scene.environmentIntensity = 0.72; } // Optik 2: Sonne schräg von hinten, kräftiger
  if (OPTIK3.an) { // Optik 3: warme tiefe Sonne, weniger Himmelslicht, Dunst – vor dem Aufbau der Deko, die sich die Tageswerte merkt
    const S = STIL.tag; sun.position.copy(sunDir).multiplyScalar(40); sun.color.setRGB(...S.sonneFarbe); sun.intensity = S.sonneStaerke; scene.environmentIntensity = S.umgebung;
    scene.fog.color.setRGB(...S.dunst); scene.fog.near = S.dunstAb; scene.fog.far = S.dunstBis;
  }
  scene.add(sun, sun.target);
  G.sun = sun; G.sky = sky;
  field = buildField(P, game.cage, { turfColor, turfNormal, grassColor, grassNormal }, renderer, { deko: DEKO });
  scene.add(field.group);
  ballMesh = makeBall(P.ballR * BALLBILD);
  blob = makeBlob();
  scene.add(ballMesh, blob);
  // Menschen: 6 Rocketbox-Avatare (Rückfall: Kapsel-Figuren aus Nacht 1)
  capsule = makePlayer(TEAM_COLORS[0]); // (Wunsch 09.12.: Teamfarbe statt fest Orange)
  marker = capsule.marker;
  scene.add(marker);
  // n7 E3: goldener Ring unter dem Empfänger eines Traumpasses
  goldRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.66, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0.9, depthWrite: false }));
  goldRing.position.y = 0.03; goldRing.visible = false; goldRing.renderOrder = 3; goldRing.name = 'traumpass';
  scene.add(goldRing);
  // Peter 22.11.: kleiner weißer Punkt, wo ein sehr hoher Ball aufsetzen wird [?landepunkt=0 = aus]
  // 31.12.2026 (Schmetterlingswiese: „weiße Markierungspunkt Nicht von den liegenden Blütenblättern zu unterscheiden“): dunkler Rand und ein Ring, der
  // sich zuzieht, bis der Ball unten ist
  // Peter 31.12.: „ganz gut. Vielleicht kannst du sie halbtransparent machen“ → alle Teile mit halber Deckkraft
  landeDot = new THREE.Group(); landeDot.position.y = 0.025; landeDot.visible = false; landeDot.name = 'landepunkt';
  { const teil = (g, farbe, o, r) => { const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: o * 0.5, depthWrite: false })); m.renderOrder = r; return m; };
    const ring = new THREE.Group(); ring.name = 'landering'; ring.add(teil(new THREE.RingGeometry(0.33, 0.49, 40), 0x0c1a2e, 0.75, 3), teil(new THREE.RingGeometry(0.37, 0.45, 40), 0xffffff, 0.95, 4));
    landeDot.add(teil(new THREE.CircleGeometry(0.23, 28), 0x0c1a2e, 0.85, 3), teil(new THREE.CircleGeometry(0.15, 24), 0xffffff, 0.95, 4), ring); landeDot.userData.ring = ring; }
  scene.add(landeDot);
  sonderBild = new SonderBild(scene, { reduceMotion }); // n2: Bonus-Stern, Goldener Ball
  if (A) {
    if (A.satz === 'kuscheltiere') figNach = {};
    // Peter 02.12.: je Mannschaft FIG_PRO Figuren (4 gegen 4); Kuscheltiere aus roster4 (acht verschiedene Tiere), die Menschen
    // (?figuren=menschen, nur sechs) stellen den vierten Platz doppelt
    const R = A.roster4 || A.roster || SAETZE.menschen.roster;
    neueFigur = (name, team, platz) => {
      return new Avatar(A, name, team, { shadows: quality.avatarShadows, cull: AV_CULL, ik: AV_IK, fell: FELL, leben: qs.get('leben') !== '0', fliess: qs.get('fliess') !== '0', gelenke: qs.get('gelenke') !== '0' && !!P.akro, kopfTritt: qs.get('kopfTritt') === '1', akroPose: qs.get('akroPose') !== '0' /* W1712: ?akroPose=0 = Spezialkick-Posen von 0.17.7 */, glatt: GLATT, traeg: qs.get('traeg') === '1' /* n5: Sicherheitsnetz nur auf Wunsch (Bildrate) */, deko: DEKO ? { sunDir, num: BIB_NUMS[team][platz], extShadow: true } : null });
    };
    figTeam = [[], []];
    for (let team = 0; team < 2; team++) for (let i = 0; i < FIG_PRO; i++) {
      const name = R[team][i % R[team].length];
      const av = neueFigur(name, team, i);
      figTeam[team].push(av); scene.add(av.root);
      if (figNach) figNach[name] = av;
    }
  } else {
    figTeam = [[], []];
    for (let team = 0; team < 2; team++) for (let i = 0; i < FIG_PRO; i++) { const c = team || i ? makePlayer(TEAM_COLORS[team]) : capsule; figTeam[team].push({ capsule: c }); scene.add(c.group); }
  }
  farbenNeuesSpiel(); // Wunsch 09.12.: Teamfarben des ersten Spiels
  if (game.match) mischeTeams(); else ordneFiguren(3); // n13: erstes Match (Zufallsteams)
  G.avatars = !!A; G.ktx2 = A ? A.ktx2 || 0 : 0; G.figs = figs;
  if (DEKO) {
    deko = new Deko({ scene, renderer, field, sunDir, quality, A, reduceMotion, sun, sky, figs: figs.filter((f) => f.root), schoen: SCHOEN, cage: game.cage,
      zuschauer: P.zuschauerZahl, spar: P.zuschauerSpar, jubel: P.zuschauerJubel, nah: P.zuschauerNah }); // Wunsch 09.12.: mehr Zuschauer
    setLicht(lichtMode()); lichtLabel(); G.deko = deko;
    if (OPTIK3.an) { G.o3 = optik3Bauen({ THREE, scene, renderer, kino, gcam, sun, sky, sunDir, field, deko, figs: figs.filter((f) => f.root), quality, P, cage: game.cage, game, qs, reduceMotion }); optik3Licht(G.o3, lichtMode()); }
    kulissen = G.kulissen = new Stadien({ scene, field, deko, sun, o3: G.o3, reduceMotion, cage: game.cage }); stadionBild();
  }
  // n4: Kontaktschatten unter Ball und Figuren (ein Draw-Call), ersetzt Ball-Blob und runde Figuren-Flecken
  if (kino && kino.stages.contact && A) {
    kontakt = new KontaktSchatten(figs.filter((f) => f.root), P.ballR * BALLBILD);
    kontakt.night = !!(deko && deko.night);
    scene.add(kontakt.mesh); blob.visible = false;
    for (const f of figs) if (f.setContact) f.setContact(true);
  }
  gran = new Granulate();
  scene.add(gran.points);
  if (deko) deko.gran = gran;
  markers = new AimMarkers(scene);
  rp.fx = new ReplayFx(scene);
  resize();
  input.resetStick();
  if (AUTOPILOT && !START.fest) await startGrafik();
  // n6: Endbild-Varianten von Fan-Edit, Wiederholung und Action-Momenten (Tiefenschärfe, RGB-Versatz/Zoom-Unschärfe,
  // Wischschwenk) schon beim Laden übersetzen – beim Tor kostete das am Handy-Profil bis über 1 s
  if (kino && kino.vorwaermen) { const d = { k: 1 }, w = { len: 0.05 }; G.vorgewaermt = kino.vorwaermen([{ edit: 1 }, { edit: 1, whip: w }, { edit: 1, dof: d }, { edit: 1, dof: d, whip: w }, { dof: d }]); }
  loadMsg.remove();
  let gleich = qs.has('play'); // Peter 26.12.: „Neues Spiel“ hat die neue Version geladen (index.html bkNeu) → gleich weiterspielen
  try { if (sessionStorage.getItem('bk_weiter')) { sessionStorage.removeItem('bk_weiter'); gleich = true; } } catch (_) { /* privat */ }
  setMode(gleich ? 'play' : 'menu');
  if (challengeId) startChallenge(challengeId);
  else if (gleich) startPlay(true);
  if (qs.get('penaltytest') === '1') penaltyStart(); // Wunsch 09.12.: Test-/Foto-Einstieg ins Penalty-Schießen
  G.ready = true;
}

// ---------------- Schleife ----------------
let acc = 0, last = performance.now() / 1000;
const prev = { bx: 0, by: 0, bz: 0, px: new Float64Array(2 * FIG_PRO), pz: new Float64Array(2 * FIG_PRO), pf: new Float64Array(2 * FIG_PRO) };
function resetPrev() { const b = game.ball; prev.bx = b.p.x; prev.by = b.p.y; prev.bz = b.p.z; game.players.forEach((p, i) => { prev.px[i] = p.x; prev.pz[i] = p.z; prev.pf[i] = p.face; }); }
const edgeQ = [], btnLvl = { pass: false, shot: false };
// Gesten-Folge der Tests je Spieltakt auswerten (nicht je Bild: ein Bild kann 0,1 s Spielzeit umfassen)
const seqDown = (btn) => { if (!pressSeq) return false; const tt = game.t - pressSeq.t0; return pressSeq.seq.some(([a, b, k]) => k === btn && tt >= a && tt < b); };
let lastFrameT = performance.now() / 1000;
let testInput = null, testUntil = 0, frozen = false, heldPrev = false, passPrev = false, lastContact = [0, 0], chargeHold = 0, pressSeq = null;
const gl = renderer.getContext();
const gpuExt = qs.has('gpu') ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null;
const gpuQ = [], gpuMs = [];
function gpuPoll() {
  while (gpuQ.length) {
    const q = gpuQ[0];
    if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
    if (!gl.getParameter(gpuExt.GPU_DISJOINT_EXT)) gpuMs.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
    gl.deleteQuery(q); gpuQ.shift();
  }
  if (gpuMs.length > 240) gpuMs.splice(0, gpuMs.length - 240);
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
const rnd = (() => { let s = 12345; return () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296); })();
const perf = { ft: [], raf: [], lastRaf: 0, av: [], rd: [], sim: [] };

// Wunsch 09.12. (Peter: „bei unentschieden eishockey-artiges penalty shootout mit anlauf von der Mittellinie“): Anzeige des
// Penalty-Schießens (ui/penalty_anzeige.js) und Test-/Foto-Einstieg (?penaltytest=1, __game.penalty()): laufendes Spiel (sonst ein
// neues) auf Gleichstand nach der 2. Halbzeit stellen (Seitenwechsel wie nach der Halbzeit) und das Penalty-Schießen starten
let penAnz = null;
const penAnzeige = () => penAnz || (penAnz = new PenaltyAnzeige(document.getElementById('ui'), { namen: TEAM_NAMES, name: (id) => anzeigeName(game.players[id]) }));
function penaltyStart() {
  if (!game.match || game.challenge || mode !== 'play') startPlay(true);
  const R = game.rules;
  if (R.half === 1 && P.seitenwechsel) game.seite = -game.seite;
  R.half = 2; R.clock = 2 * R.halfLen; R.golden = false; game.score[1] = game.score[0]; game.ball.held = -1;
  document.body.classList.remove('spielende', 'tordesspiels');
  R.startPenalty();
  handleEvents(game.events.splice(0));
}

// Ist der gesteuerte Spieler gerade die letzte Hand im eigenen Torraum? → '' | 'box' | 'hold'
function keeperMode() {
  if (!game.match || game.human < 0) return '';
  const pl = me(), R = game.rules;
  if (game.ball.held === pl.id) return 'hold';
  // Nacht 2c: im Spiel fängt und hechtet der Auto-Torwart selbst (keine grünen Knöpfe); Training-Torwart und
  // ?autotorwart=0 behalten Fangen/Hechten auf den Knöpfen
  if (R.keeper[pl.team] === pl.id && R.inBox(pl.team, pl.x, pl.z) && R.handsOffTeam !== pl.team && (!P.autoTorwart || game.challenge || R.phase === 'penalty')) return 'box'; // (Wunsch 09.12.: Penalty wie Torwart-Übungen)
  return '';
}

function worldInput(inp) {
  const ax = gcam.groundAxes();
  let mx = inp.sx * ax.rx + inp.sy * ax.fx, mz = inp.sx * ax.rz + inp.sy * ax.fz;
  // n8 Etappe 2: Stick bildschirmtreu – zeigt auf dem Feld dorthin, wohin er im Bild vom eigenen Spieler aus zeigt (?stickBild=0 = alt)
  if (P.stickBild && (inp.sx || inp.sy) && !gcam.override && game.human >= 0) {
    const pl0 = me(), w = gcam.stickWelt(pl0.x, pl0.z, inp.sx, inp.sy);
    if (w) { mx = w[0]; mz = w[1]; }
  }
  if (inp.wx !== undefined) { mx = inp.wx; mz = inp.wz; } // Tests: Richtung direkt in Weltkoordinaten
  // Knopf-Pegel → Gesten im Spieltakt (halten / tipp + halten); cx/cy nur für ?treffpunkt=1
  const o = { mx, mz, sprint: inp.sprint, passDown: !!inp.passDown, shotDown: !!inp.shotDown, cx: inp.cx, cy: inp.cy, aim: false, aimX: 0, aimZ: 0, switch: !!inp.switch };
  const pl = me();
  if (inp.mouseAim) {
    ndc.set(input.mouse.x / innerWidth * 2 - 1, -(input.mouse.y / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, gcam.cam);
    if (ray.ray.intersectPlane(ground, hit)) {
      const dx = hit.x - pl.x, dz = hit.z - pl.z;
      if (Math.hypot(dx, dz) > 0.5) { o.aim = true; o.aimX = dx; o.aimZ = dz; }
    }
  }
  // Letzte Hand im Torraum: Knöpfe werden zu Fangen/Hechten bzw. mit Ball zu Abwurf/Abschlag – sofort auf den Druck
  // (Flanken, keine Gesten: beim Tormann zählt die Reaktion)
  const km = keeperMode();
  if (km) {
    const st = Math.hypot(mx, mz) > 0.3;
    const dirX = o.aim ? o.aimX : mx, dirZ = o.aim ? o.aimZ : mz, dl = Math.hypot(dirX, dirZ) || 1;
    if (km === 'hold') {
      const manual = !P.autoTorwart || game.challenge; // Nacht 2c: Abschlag auf Druck mit voller Weite, kein Aufladen
      o.throw = inp.passPress;
      o.punt = manual ? inp.shotRelease : inp.shotPress;
      // n15 E1: ein Kick-Knopf – Druck = Abwurf zum freien Mitspieler (mit Stick: in Stick-Richtung), sonst Abschlag; halten (Training) = Abschlag
      if (input.einKick && inp.shotPress && !manual) { const frei = st || game.rules.bestMate(pl, true); o.throw = !!frei; o.punt = !frei; }
      else if (input.einKick && manual) { o.throw = inp.shotRelease && chargeHold < 0.25 && !!(st || game.rules.bestMate(pl, true)); o.punt = inp.shotRelease && !o.throw; }
      o.power = manual ? Math.min(1.15, 0.45 + chargeHold) : 1;
      if (st || o.aim) { o.aimX = pl.x + dirX / dl * 9; o.aimZ = pl.z + dirZ / dl * 9; } else { o.aimX = undefined; o.aimZ = undefined; }
    } else {
      o.dive = inp.passPress; o.diveX = st ? mx : 0; o.diveZ = st ? mz : 0;
      o.hand = inp.shotDown || inp.shotRelease;
      if (input.einKick && inp.shotPress && st) o.dive = true; // n15 E1: Kick-Knopf mit Stick = Hechten in Stick-Richtung, ohne Stick = Fangen
      if (P.fanghilfe) { o.autoCatch = true; o.autoReach = 0.55; } // Ball auf den Körper fängt er von selbst
    }
    delete o.passDown; delete o.shotDown; // keine Gesten, der Feldspieler-Schuss lädt nicht nebenher
  }
  return o;
}

function handleEvents(ev) {
  zaehle(ev); // vor der Auswertung: beim Abpfiff braucht die Karriere schon die fertigen Zahlen
  const R = game.match ? game.rules : null;
  for (const e of ev) {
    sound.event(e, game);
    if (deko) deko.onEvent(e, game);
    if (sonderBild) sonderBild.onEvent(e);
    // n2 Sonderregeln: Regel-Karten, Bonus-Stern
    if (e.type === 'regel' && R) {
      // (Peter 02.12., goldEnde: nur noch in den letzten 30 s der zweiten Halbzeit, bis zum Abpfiff)
      if (e.id === 'gold') hud.flash('Goldener Ball', P.goldEnde > 0 ? `Letzte ${Math.round(e.bis - R.clock)} Sekunden: jedes Tor zählt doppelt` : `Jedes Tor zählt ${Math.round(e.bis - R.clock)} s lang doppelt`, 2.6, DEKO ? 'regel' : '');
      else hud.flash('Bandentor ×2', 'Tor über die Bande zählt doppelt', 2.6, DEKO ? 'regel' : '');
    } else if (e.type === 'stern' && R && !game.sternGesagt) {
      game.sternGesagt = true; // nur beim ersten Stern ein Banner, danach reicht der Stern selbst
      hud.flash('★ Bonus-Stern', 'Spiel den Ball durch den Stern: dein nächstes Tor zählt doppelt', 2.6, DEKO ? 'regel' : '');
    } else if (e.type === 'sterngeholt' && R) {
      hud.flash(e.team === me().team ? '★ Stern!' : `★ Stern für ${TEAM_NAMES[e.team]}`, `${TEAM_NAMES[e.team]}: nächstes Tor zählt doppelt`, 1.6, DEKO ? 'regel' : '');
    }
    // n13 Comic-Spektakel (Megaferse, Jonglier-Fallrückzieher, Direktabnahme nach dem Lupfer): Einblendung + kurze Zeitlupe mit
    // Kamera-Ruck genau im Trefferpunkt – auch wenn die Action-Momente aus sind (kurz, im Spiel); „Blitze reduzieren“ wird respektiert
    if (e.type === 'comic' && !rp.dir && rp.wait < 0 && mode === 'play') {
      hud.comic(e.text, blitzeSanft);
      const k = ev.find((x) => x.type === 'kick' && x.player === e.player);
      const b = k ? bewerte(k, game) : null;
      if (b && P.comicZeitlupe && !aktion.moment) { aktion.moment = { ...b, w: 1, art: 'ramp', grund: 'comic', t: 0, tSpiel: game.t, real: 0, rueck: 0.12, langsam: 0.2 }; aktion.zahl++; }
    }
    if (P.trickname && e.type === 'skill' && (e.player === game.human || e.human)) { hud.skillInfo(e.ok ? `${e.name} ✓` : `${e.name} misslungen`); if (e.ok) hud.trickName(e.name); } // Peter 29.12.: Tricks nicht beschreiben [?trickname=1 = an]
    if (P.trickname && e.type === 'rabona' && e.human) hud.trickName('✦ Rabona'); // W2112
    if (e.type === 'kickvor' && e.human) { kickPuls = 1; hud.kickPuls(); } // n15 E1: Quittung für jeden Kick-Druck
    if (e.type === 'kick') {
      const k = game.players[e.player].lastKick;
      if (k && (e.player === game.human || e.human)) hud.kickInfo({ ...k, name: techName(k.tech), kurz: !P.trickname }); // e.human: nach dem Pass wechselt die Steuerung sofort
      gran.emit(e.x, e.z, e.dx, e.dz, Math.min(1, e.speed / 26), rnd);
    } else if (e.type === 'ground' && e.speed > 4) {
      gran.emit(e.x, e.z, game.ball.v.x, game.ball.v.z, Math.min(0.5, e.speed / 20), rnd);
    } else if ((e.type === 'board' || e.type === 'post') && e.speed > 11) {
      if (!(DEKO && reduceMotion)) gcam.shake = Math.min(1, e.speed / 25); // Deko: „Bewegung reduzieren“ → kein Wackeln
    } else if (e.type === 'goal' && e.challenge) {
      // Challenge meldet selbst (Treffer/gehalten)
    } else if (e.type === 'restart') {
      if (P.nachKnall && game.match && !game.challenge) { resetPrev(); if (GLATT) for (const f of figs) if (f.schnitt) f.schnitt(); gcam.sofort = true; } // Peter 25.12.: harter Schnitt zum Anstoß
    } else if (e.type === 'goal') {
      const wv = R && P.nachKnall ? wuchtVon(e, P) : null, nach = wv && wv.gross ? nachKnallDauer(wv.druck, P) : 0; // s draufbleiben
      if (R && replayOn && zTempo() === 1 && rp.rec && rp.recGame === game && game.players.length === rp.rec.n) {
        rp.goal = { ...e, t: game.t - DT }; rp.wait = replayArt === 'edit' ? Math.max(P.replayDelay, EDIT_DELAY) : P.replayDelay; rp.bisT = nach ? game.t + nach : -1;
        // n6: Endbild-Varianten der Wiederholung jetzt übersetzen (im Live-Jubel), nicht mitten im Clip
        if (kino && kino.vorwaermen) { const d = { k: 1 }, w = { len: 0.05 }; G.vorgewaermt = kino.vorwaermen(replayArt === 'edit' ? [{ edit: 1 }, { edit: 1, dof: d }, { edit: 1, whip: w }, { edit: 1, dof: d, whip: w }] : [{ dof: d }]); }
        // (n6-Messung: die ganze Szene in ein eigenes Ziel zu zeichnen übersetzte alle Materialien neu – 1,7 s Hänger am
        // Handy-Profil; deshalb nur die Endbild-Varianten und das Overlay)
        if (replayArt === 'edit') hud.editVorbereiten(true);
      }
      if (nach && P.anstoss) { game.jubelSteht = true; game.jubelT = nach + (rp.goal && rp.wait > 0 ? 0.6 : 0); }
      // Highlights: Kopie der Aufzeichnung EDIT_DELAY s nach dem Tor (mit Jubel) für die Bestenliste, unabhängig von der Wiederholung
      if (R && P.highlights && rp.rec && rp.recGame === game) rp.hlFang = { goal: { ...e, t: game.t - DT }, t: game.t + Math.max(EDIT_DELAY, nach - 0.05), halbzeit: R.half, game };
      if (R) {
        const mine = e.team === me().team;
        const tn = !e.own && e.scorer >= 0 ? anzeigeName(game.players[e.scorer]) : null; // n13: Torschütze heißt wie sein Tier
        const x2 = e.pts > 1 ? `×2 ${e.gruende.map((x) => ({ stern: 'Stern', gold: 'Goldener Ball', bande: 'Bandentor' })[x]).join(' + ')} · ` : ''; // n2
        hud.flash(mine ? (e.pts > 1 ? 'TOR! ×2' : 'TOR!') : (e.pts > 1 ? 'Gegentor ×2' : 'Gegentor'), `${x2}${tn ? tn + ' · ' : ''}${TEAM_NAMES[e.team]} · ${Math.round(e.speed * 3.6)} km/h${e.own ? ' · Eigentor' : e.saved ? ' · Tormann war noch dran' : ''}`, 2.4, DEKO ? `tor t${e.team}` : '');
      } else { hud.flash('TOR!', `${Math.round(e.speed * 3.6)} km/h`, 2.2, DEKO ? 'tor t0' : ''); hud.setScore(game.score); }
    } else if (e.type === 'out') { // Peter 22.11.: kleine Meldungen im Spiel aus [?meldungen=1 = an]
      if (P.meldungen) hud.flash('Aus', R ? 'Abwurf' : 'Ball kommt zurück', 1.2);
    } else if (e.type === 'halftime') {
      hud.flash('Halbzeit', `${TEAM_NAMES[0]} ${e.score[0]} : ${e.score[1]} ${TEAM_NAMES[1]}${e.seitenwechsel ? ' · Seitenwechsel' : ''}`, 2.8); // W2: Unterzeile
      if (R && P.highlights && zTempo() === 1) rp.hl = { art: 'halbzeit', i: -1, warte: 1.2, folge: null, game }; // schönste Tore der 1. Halbzeit
    } else if (e.type === 'golden') {
      if (e.verl) hud.flash('Verlängerung', `${e.verl} Sekunden, das erste Tor entscheidet`, 2.8); else hud.flash('Golden Goal', 'Das nächste Tor entscheidet', 2.5);
    } else if (e.type === 'end') {
      if (window.bkSuchen) window.bkSuchen(); // neue Version für das nächste Spiel holen
      if (plan && plan.onEnde && game.match && !game.challenge) { const f = plan.onEnde, me1 = me().team, erg = { tore: [e.score[me1], e.score[1 - me1]], sieger: e.winner < 0 ? -1 : e.winner === me1 ? 0 : 1, pen: !!e.pen, nv: !!R.verl && !e.pen, pro: proTeam(), folge: plan.rest ? torFolge() : null, zahlen: zahlenJetzt() }; berichtSpiel = { r: erg, game, bis: 1e9 }; f(erg); }
      // Knopf „↻ Neues Spiel“ erst nach dem 6-s-Banner „Abpfiff“ (sonst verdeckt er quer die Ergebniszeile); während Highlights versteckt
      if (R && P.endknopf) { const gEnde = game; setTimeout(() => { if (game === gEnde && gEnde.rules.phase === 'end') document.body.classList.add('spielende'); }, zTempo() > 1 ? 2500 : 6000); }
      if (R && P.siegtanz && e.winner >= 0) Object.assign(tanz, { game, warte: R.golden && P.torDruck ? 3.6 : 1.8, t: -1, kam: false, weiter: false, taste: true });
      if (R && P.highlights && zTempo() === 1) rp.hl = { art: 'ende', i: -1, warte: R.golden && P.torDruck ? 3.6 : 2.0, folge: null, game }; // schönste Tore des Spiels, danach der Knopf
      else if (rp.besterClip && rp.besterClip.game === game) document.body.classList.add('tordesspiels'); // n6: „Tor des Spiels“ ansehen
      const abpfiff = (dauer) => hud.flash('Abpfiff', e.winner < 0 ? `Unentschieden ${e.score[0]} : ${e.score[1]}` : `${TEAM_NAMES[e.winner]} gewinnt ${e.score[0]} : ${e.score[1]}${R && R.verl && !e.pen ? ' n. V.' : ''}`, dauer);
      // Peter 25.12.: Golden Goal – erst die Explosion zeigen, dann das Ergebnis
      if (R && R.golden && !e.pen && P.torDruck && !reduceMotion) { const gE = game; setTimeout(() => { if (game === gE && gE.rules.phase === 'end') abpfiff(4.4); }, 1700); } else abpfiff(6);
    } else if (e.type === 'schusssperre' && e.human) {
      if (P.meldungen) hud.flash('Noch kein Torschuss', 'Nach dem Abstoß 2 s Schusssperre', 1.0); // Peter 11.12.
    } else if (e.type === 'passsperre' && e.human) {
      if (P.meldungen) hud.flash('Kein freier Pass', 'Ball bleibt am Fuß – der Pass geht, sobald ein Weg frei ist', 1.0); // n11
    } else if (e.type === 'tackle' && e.phase === 'hit' && e.human) {
      if (P.meldungen) hud.flash('Grätsche!', e.result === 'ball' ? 'Ball erobert' : 'Ball frei', 0.9);
    } else if (e.type === 'rueckpass' && R && e.team === me().team && !game.bpToast) {
      game.bpToast = true; // Nacht 2e: einmal je Spiel, kein Freistoß
      if (P.meldungen) hud.flash('Rückpass – keine Hände', 'Torwart spielt mit dem Fuß', 1.8);
    } else if (e.type === 'catch' && e.player === game.human) {
      if (P.meldungen) hud.flash('Gefangen', 'Abwurf oder Abschlag', 1.0);
    }
    // Wunsch 09.12.: Penalty-Schießen – Banner zu Start und Ergebnis; der Abpfiff danach zeigt „Orange gewinnt 2 : 2 (3 : 2 n. P.)“
    // (überschreibt das Abpfiff-Banner der Kette oben)
    // nach einem Treffer mit Explosion: harter Schnitt zum nächsten Anlauf, niemand rutscht zurück
    if (R && P.penGold && e.type === 'penalty_versuch' && wucht.game === game && wucht.eff) { wucht.stufe = wucht.gross = 0; wucht.eff = null; resetPrev(); if (GLATT) for (const f of figs) if (f.schnitt) f.schnitt(); gcam.sofort = true; }
    if (R && (e.type === 'penalty_start' || e.type === 'penalty_ergebnis')) penAnzeige().ereignis(e, hud, DEKO);
    if (R && e.type === 'end' && e.pen) hud.flash('Abpfiff', penaltySchluss(e, TEAM_NAMES), 6);
  }
}

// Aufladering: Knopf, Modus (Farbe + Symbol), Stärke, erwartete Technik – fachlich aus denselben Planern wie der Schuss
const MODE_LOOK = {
  vollspann: ['⚡', '#ffc83d', 'Vollspann'], innenrist: ['↪', '#4fd6ff', 'Innenrist'], aussenrist: ['↩', '#ff6fd8', 'Außenrist'],
  flach: ['→', '#ffffff', 'flach'], chip: ['⌒', '#7dff6a', 'hoch (Chip)'],
};
// Tipp-Grammatik (Nacht 2c): nach dem ersten Druck zeigt der Ring den Modus (Standard; nach dem Doppeltipp die
// Zweitfunktion) mit voller Stärke (automatisch) – ohne Aufladen
const tapPower = (pl) => autoShotPower(Math.hypot(attackGoalX(game, pl) - game.ball.p.x, game.ball.p.z));
// n11 (autotech): kein Ring – über den Knöpfen steht, was ein Tipp gerade spielen würde (alle 0,2 s aus denselben Planern)
const AUTO_SYM = { vollspann: '⚡', innenrist: '↪', aussenrist: '↩', ferse: '🦶', lupfer: '⌒', aussen: '↩', kurve: '↪', chip: '⌒',
  volley: '✦', dropkick: '✦', seitfall: '✦', fallrueck: '✦', kopf: '●', flugkopf: '✦', salto: '✦', rabona: '✦', rabonaaus: '✦', innen: '→' };
const autoV = { t: -9, shot: null, pass: null };
function autoFrame(pl, raw) {
  if (!P.autotech || mode !== 'play' || game.human < 0 || keeperMode() || rp.dir) { hud.setAuto(null, null); return; }
  if (game.t - autoV.t < 0.2 && autoV.t <= game.t) { hud.setAuto(autoV.shot, autoV.pass); return; }
  autoV.t = game.t;
  const b = game.ball, d = Math.hypot(b.p.x - pl.x, b.p.z - pl.z), w = worldInput(raw), st = Math.hypot(w.mx, w.mz) > 0.12 ? [w.mx, w.mz] : null;
  const v = (tech, warn = false) => ({ sym: warn ? '✋' : AUTO_SYM[tech] || '•', label: warn ? 'kein freier Pass' : techName(tech), warn });
  autoV.shot = autoV.pass = null;
  if (pl.air) autoV.shot = v(pl.air.tech);
  else if (pl.rabona) autoV.shot = v('rabona');
  else if (b.held < 0 && d < 6 && (b.p.y > 0.45 || !b.contact)) {
    const ps = planAir(game, pl, { purpose: 'shot' }); if (ps) autoV.shot = v(ps.tech);
    const pp = game.match ? planAir(game, pl, { purpose: 'pass', aim: st }) : null; if (pp) autoV.pass = v(pp.tech === 'kopf' || pp.tech === 'flugkopf' ? 'kopf' : pp.tech);
  } else if (b.held < 0 && d < 1.6 && b.p.y < 0.5 && (game.lastTouch === pl.id || game.lastTouch < 0)) {
    autoV.shot = v(autoShot(game, pl, st).tech);
    if (game.match) { const pp = planPass(game, pl, { stick: st, power: null }); autoV.pass = v(pp.tech, !!pp.unsicher); }
  }
  hud.setAuto(autoV.shot, autoV.pass);
}
function chargeView(pl, raw) {
  if (pl.air) return { kind: 'shot', p: 1, sym: '✦', color: '#ffe27a', label: techName(pl.air.tech), air: true };
  if (P.autotech) return null; // n11: kein Lade-Ring (Vorschau über dem Knopf, autoFrame)
  if (!P.laden && !P.treffpunkt) {
    const pd = pl.pending && pl.pending.tap ? pl.pending : null;
    if (!pd) return null;
    if (pd.kind === 'pass') { const [sym, color, label] = MODE_LOOK[pd.mode === 'var' ? 'chip' : 'flach']; return { kind: 'pass', p: 1, sym, color, label }; }
    const pv = previewShot(game, pl, pd.mode, pd.stick, tapPower(pl));
    const [sym, color, label] = MODE_LOOK[pv.tech] || MODE_LOOK.vollspann;
    return { kind: 'shot', p: 1, sym, color, label, q: pv.q };
  }
  if (pl.armed) return { kind: pl.armed, p: 0, wait: true };
  if (!pl.charging) return null;
  const p = Math.min(1, pl.charge / P.chargeT);
  if (pl.chargeKind === 'pass') { const [sym, color, label] = MODE_LOOK[pl.chargeMode === 'var' ? 'chip' : 'flach']; return { kind: 'pass', p, sym, color, label }; }
  if (P.treffpunkt) return { kind: 'shot', p, sym: '', color: '#ffd84a', label: 'Schuss' };
  const ms = raw.mx !== undefined ? raw : null; void ms;
  const pv = previewShot(game, pl, pl.chargeMode, null, p);
  const [sym, color, label] = MODE_LOOK[pv.tech] || MODE_LOOK.vollspann;
  return { kind: 'shot', p, sym, color, label, q: pv.q };
}

// n6 Action-Momente (aus der Zeitlupe von Nacht 2 entstanden): Tempo der Simulation je Bild (Speed-Ramp, Bullet-Time
// = 0), Zoom-Punch der Spielkamera auf die Szene, Kreisfahrt in der Bullet-Time, Effekte. Die Simulation läuft mit
// festen Takten weiter – nur weniger/mehr Takte je Bild bzw. keine (pausiert, setzt exakt fort).
const am = { an: false, orbit: null, v: null, kmax: 0, halt: null };
function slowScale(dt) {
  const m = aktion.moment;
  const gehalten = am.halt != null && m && !(m.real + dt < am.halt);
  if (gehalten) dt = Math.max(0, am.halt - m.real); // Tests: genau anhalten (Simulation steht dann auch)
  const v = m ? aktion.bild(dt, blitzeSanft) : null;
  am.v = v;
  if (!v) { if (am.an) amEnde(); return 1; }
  if (!am.an) { am.an = true; hud.aktion(true); if (kino && kino.grade !== 'edit') { am.gradeVor = kino.grade; } }
  const M = aktion.moment;
  // Rückblick aus der Aufzeichnung (Simulation steht): Spielzeit läuft von tSpiel − rueck bis tSpiel
  am.rf = null;
  if (v.rueck >= 0 && M.rueck > 0 && rp.rec && rp.recGame === game && rp.rec.tFirst < M.tSpiel - M.rueck) {
    const tR = M.tSpiel - M.rueck * (1 - v.rueck);
    am.rate = dt > 0 && am.tR != null ? Math.max(0, (tR - am.tR) / dt) : 0.3; am.tR = tR;
    am.rf = rp.rec.frameAt(tR, am.frame || (am.frame = {}), P);
  } else am.tR = null;
  const bb = am.rf ? am.rf.ball.p : game.ball.p;
  // Bildmitte zwischen Oberkörper des Schützen und Ball (läuft mit, auch im Rückblick)
  const sp = M.spieler >= 0 && !M.nah ? (am.rf ? am.rf.players[M.spieler] : game.players[M.spieler]) : null;
  const nachK = M.kontakt && (am.rf ? am.rf.t : game.t) > M.kontakt.t, ws = v.flug != null ? 0.5 - 0.42 * v.flug : nachK ? 0.6 : 0.5; // nach dem Kontakt: Schütze bleibt im Bild; actionSchuss: die Kamera geht mit dem Ball
  const fp = sp ? [sp.x * ws + bb.x * (1 - ws), 0.8, sp.z * ws + bb.z * (1 - ws)] : M.fokus;
  gcam.fokus = { mitte: !!sp, p: fp, k: v.punch, dir: M.dir, vor: M.vor, nah: M.nah, drift: v.drift, flug: v.flug || 0, schuss: M.art === 'schuss' ? M : null, ball: [bb.x, bb.y, bb.z] };
  gcam.zoom = (gcam.mode === 'hoch' ? -0.6 : 1) * v.punch; // quer: enger (mehr Tele), hoch: weit (Schütze und Ball bleiben im Bild)
  // Wucht: Druckwelle am Kontakt, Kometenschweif und Leuchten am Ball (Effekte der Wiederholung, live)
  if (rp.fx && M.kontakt) {
    const tNow = am.rf ? am.rf.t : game.t, k = tNow - M.kontakt.t, B0 = am.rf ? am.rf.ball.p : game.ball.p;
    rp.fx.setRing(M.kontakt, k);
    const komet = k > 0 && k < 0.6 && rp.rec && rp.recGame === game;
    rp.fx.setTrailFarbe([1.0, 0.5, 0.12]);
    rp.fx.setTrail(komet ? rp.rec.trail(Math.min(tNow, rp.rec.tLast), Math.min(0.3, k), 20, rp.trail) : null, gcam.cam, komet ? 1 : 0, 0.2);
    rp.fx.setGlow(0, k > -0.05 ? [B0.x, B0.y, B0.z] : null, 0.75, 0.8);
  }
  if (v.shake > gcam.shake) gcam.shake = v.shake;
  if (v.orbit >= 0) {
    // Bullet-Time: Halbkreis um den Moment (Start: Richtung der Spielkamera), Blick auf den Fokus
    if (!am.orbit) am.orbit = bulletBahn(M);
    const B = am.orbit, a = B.a0 + B.dir * Math.PI * (0.15 * v.orbit + 0.85 * v.orbitLin), R = B.R(a);
    gcam.override = { pos: [B.z[0] + Math.cos(a) * R, 1.05 + 0.25 * Math.sin(Math.PI * v.orbit), B.z[2] + Math.sin(a) * R], look: [B.z[0], 0.8, B.z[2]] };
    if (Math.abs(gcam.cam.fov - 46) > 0.01) { gcam.cam.fov = 46; gcam.cam.updateProjectionMatrix(); }
  } else if (am.orbit) { am.orbit = null; gcam.override = null; gcam.setAspect(gcam.cam.aspect, G.forceMode); } // ruckartig zurück
  if (kino) kino.grade = v.sat > 0.4 ? 'aktion' : am.gradeVor || kino.grade;
  hud.aktionBild(v, !(kino && kino.pipeline));
  return gehalten || am.rf ? 0 : v.rate;
}
// Bullet-Time-Bahn: Mitte zwischen Ball und nächstem Spieler, Halbkreis ab der Richtung der Spielkamera in die Richtung,
// die im Käfig bleibt; Radius schrumpft an der Bande (höchstens 4,4 m, mindestens 2 m) – ganze Figuren im Bild
function bulletBahn(M) {
  const b = game.ball.p, f = M.fokus;
  let q = null, dq = 9;
  for (const p of game.players) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < dq) { dq = d; q = p; } }
  const z = q && dq < 3 ? [b.x * 0.55 + q.x * 0.45, 0.75, b.z * 0.55 + q.z * 0.45] : [f[0], 0.85, f[2]]; // zwischen Ball und Spieler
  const c = gcam.cam.position, a0 = Math.atan2(c.z - z[2], c.x - z[0]), cg = game.cage;
  const R = (a) => { let r = 2.9; const cx = Math.cos(a), cz = Math.sin(a); if (cx) r = Math.min(r, ((cx > 0 ? cg.hx : -cg.hx) - 0.35 * Math.sign(cx) - z[0]) / cx); if (cz) r = Math.min(r, ((cz > 0 ? cg.hz : -cg.hz) - 0.35 * Math.sign(cz) - z[2]) / cz); return Math.max(1.8, r); };
  const guete = (d) => { let s = 0; for (let i = 0; i <= 8; i++) s += R(a0 + d * Math.PI * i / 8); return s; };
  return { z, a0, dir: guete(1) >= guete(-1) ? 1 : -1, R };
}
function amEnde() {
  am.rf = null; am.tR = null;
  if (rp.fx && !rp.dir) rp.fx.hide();
  am.an = false; am.v = null; gcam.fokus = null; gcam.zoom = 0;
  if (am.orbit) { am.orbit = null; gcam.override = null; gcam.setAspect(gcam.cam.aspect, G.forceMode); }
  if (kino && am.gradeVor) { kino.grade = am.gradeVor; am.gradeVor = null; }
  hud.aktion(false);
}
// Challenge: Status oben, Meldungen, Ende → Ergebnis mit Sternen und Bestwert
let lastChMsg = '';
function challengeFrame() {
  const C = game.challenge;
  if (!C) return;
  hud.setStatus(C.status().replace(' · ', '<small>') + '</small>');
  if (C.msgT > 0 && C.msg && C.msg !== lastChMsg) { hud.flash(C.msg, '', 1.4); }
  lastChMsg = C.msgT > 0 ? C.msg : '';
  if (props) props.update(C, 1 / 60, game.t);
  if (C.done && !challengeDone && mode === 'play') {
    challengeDone = true;
    const def = challengeDef(C.id), res = C.result(), rec = records[C.id] || {};
    // Spielspaß-Prüfung 28.11.: 0 Treffer ist kein „Neuer Bestwert!“ (vorher auch beim ersten Versuch mit 0) [?endknopf=0 = alt]
    const better = res.score != null && (rec.best == null ? !(P.endknopf && def.better === 'hi' && res.score <= 0) : (def.better === 'lo' ? res.score < rec.best : res.score > rec.best));
    if (P.endknopf && rec.best == null && res.score != null) rec.best = res.score;
    if (better) rec.best = res.score;
    rec.stars = Math.max(rec.stars || 0, res.stars);
    records[C.id] = rec;
    try { localStorage.setItem('bk_ch_' + C.id, JSON.stringify(rec)); } catch (_) { /* privat */ }
    hud.showResult(def, res, rec, better, fmtScore);
    G.lastResult = res;
    setTimeout(() => { setMode('result'); if (deko) deko.celebrate(res.stars); }, 900);
  }
}
// Anzeigehilfen beim Aufladen: Pass → Empfänger + Treffpunkt im Laufweg, Schuss → Zielpunkt im Tor mit Streuung
function aimFrame(pl, raw, km) {
  if (!markers) return;
  const tap = !P.laden && pl.pending && pl.pending.tap ? pl.pending : null;
  if (mode !== 'play' || km || game.human < 0 || P.treffpunkt || !P.zielhilfe) { markers.hide(); return; } // Peter 20.11.: Zielmarker aus [?zielhilfe=1 = an]
  if (!(pl.charging || pl.armed || tap)) {
    // Nacht 2e (passfix): Pass unterwegs → Ring am Empfänger (pulsierend), bis er den Ball hat; eigener Ball am Fuß → schwacher
    // Ring an dem Mitspieler, der den Pass jetzt bekäme (wohin der Pass geht, sieht man vor dem Tippen)
    const b = game.ball, pp = game.passPlan;
    if (P.passfix && game.match && !rp.dir) {
      if (pp && pp.to >= 0 && game.players[pp.to] && b.held < 0 && game.t < pp.t + 0.6) {
        const r = game.players[pp.to];
        markers.show({ pass: { recv: [r.x, r.z], meet: pp.chip || pp.bank ? null : [pp.x, pp.z], color: pp.chip ? 0x7dff6a : 0xffffff, pulse: true } });
        return;
      }
      if (game.lastTouch === pl.id && b.held < 0 && b.p.y < 0.5 && Math.hypot(b.p.x - pl.x, b.p.z - pl.z) < 1.2) {
        const w = worldInput(raw), st = Math.hypot(w.mx, w.mz) > 0.12 ? [w.mx, w.mz] : null;
        const pv = planPass(game, pl, { mode: 'std', power: null, stick: st });
        if (pv.to >= 0) { const r = game.players[pv.to]; markers.show({ pass: { recv: [r.x, r.z], dim: true, color: 0xffffff } }); return; }
      }
    }
    markers.hide(); return;
  }
  const w = worldInput(raw), st = Math.hypot(w.mx, w.mz) > 0.12 ? [w.mx, w.mz] : tap ? tap.stick : null;
  const kind = tap ? tap.kind : pl.charging ? pl.chargeKind : pl.armed;
  const md = tap ? tap.mode : pl.charging ? pl.chargeMode : 'std';
  if (kind === 'pass') {
    const pp = planPass(game, pl, { mode: md, power: null, stick: st, prefer: tap && tap.lock ? tap.lock : null });
    const recv = pp.to >= 0 ? [game.players[pp.to].x, game.players[pp.to].z] : pp.to < -1 ? pp.meet : null;
    markers.show({ pass: { recv, meet: pp.meet, bank: pp.bank ? pp.target : null, color: md === 'var' ? 0x7dff6a : 0xffffff } });
  } else {
    const p = tap ? tapPower(pl) : Math.min(1, pl.charge / P.chargeT);
    const pv = previewShot(game, pl, md, st, p);
    markers.show({ shot: { aim: pv.aim, sigma: 0.12 + pv.dist * Math.tan(pv.noiseDeg * Math.PI / 180), color: (MODE_LOOK[pv.tech] || MODE_LOOK.vollspann)[1] } });
  }
}

let halfRate = false, fxWarm = false;
function frame() {
  requestAnimationFrame(frame);
  const t0 = performance.now();
  const rafDt = perf.lastRaf ? (t0 - perf.lastRaf) / 1000 : 0;
  // Tests (tests/test_autopilot.py): künstliche Arbeit je Bild in ms, zählt zur CPU-Zeit des Bildes
  if (G.testLast > 0) { const tE = t0 + G.testLast; while (performance.now() < tE); }
  if (perf.lastRaf) { perf.raf.push(t0 - perf.lastRaf); if (perf.raf.length > 240) perf.raf.shift(); }
  perf.lastRaf = t0;
  if (!G.ready) return;
  // Deko: Menüs und Karten (Szene läuft nur als Hintergrund) mit halber Bildrate – spart Akku und Wärme
  if (DEKO && mode !== 'play' && !rp.dir) { halfRate = !halfRate; if (halfRate) { G.frames++; return; } }
  if (mode === 'karriere' && kar.gelaendeAn() && gelaendeBild(t0 / 1000)) { last = t0 / 1000; G.frames++; return; }
  if (kino) renderer.info.reset();
  const now = t0 / 1000;
  const dt = Math.min(0.1, now - last); last = now;
  let raw = input.sample(now);
  if (testInput && game.t < testUntil) raw = { ...raw, ...testInput };
  else if (testInput) { testInput = null; }
  // Tests mit alten Feldern: pass = Tipp, shootHeld = halten → Knopf-Pegel (Spielzeit)
  raw.testPass = !!raw.pass || (testInput && !!testInput.passDown); raw.testShot = !!raw.shootHeld || (testInput && !!testInput.shotDown);
  if (raw.pass) raw.passDown = true;
  if (raw.shootHeld) raw.shotDown = true;
  // Tests: Gesten-Folge (__game.press) in Spielzeit, z. B. Tipp + halten
  if (pressSeq) {
    const tt = game.t - pressSeq.t0;
    for (const [a, b, btn] of pressSeq.seq) if (tt >= a && tt < b) raw[btn === 'pass' ? 'passDown' : 'shotDown'] = true;
    if (pressSeq.stick && tt < pressSeq.stickT) { raw.wx = pressSeq.stick[0]; raw.wz = pressSeq.stick[1]; }
    if (tt > Math.max(...pressSeq.seq.map((x) => x[1])) + 0.5) pressSeq = null;
  }
  // Flanken (Tormann-Knöpfe) und Treffpunkt beim Loslassen (Profi) einheitlich für echte und Test-Eingaben
  raw.passPress = raw.passDown && !passPrev;
  raw.shotRelease = heldPrev && !raw.shotDown;
  raw.shotPress = raw.shotDown && !heldPrev;
  if (raw.shotDown) { lastContact = [raw.cx, raw.cy]; chargeHold += dt; }
  else if (raw.shotRelease) { raw.cx = lastContact[0]; raw.cy = lastContact[1]; }
  heldPrev = raw.shotDown; passPrev = raw.passDown;
  const b = game.ball;
  const tS = performance.now();
  if (mode === 'play' && !frozen && !rp.dir && !hlLaeuft() && !(vorT > 0) && !(kulissen && kulissen.flugT >= 0)) {
    const zt = zTempo(), maxS = zt > 1 ? 48 : 24; acc += dt * slowScale(dt) * zt;
    let first = true, steps = 0;
    // Knopf-Flanken mit echtem Zeitstempel auf die Takte dieses Bildes verteilen (Tipp-Dauer unabhängig von der
    // Bildrate); Test-Eingaben (Spielzeit) kommen als Pegel dazu
    edgeQ.push(...raw.edges); edgeQ.sort((a, b) => a.t - b.t);
    const nowR = performance.now() / 1000; // Ereignis-Zeitbasis (rAF-Zeit liegt vor den Handlern dieses Bildes)
    const nSteps = Math.min(maxS, Math.floor(acc / DT)), testPass = !!raw.testPass, testShot = !!raw.testShot;
    while (acc >= DT && steps < maxS) {
      resetPrev();
      const tStep = lastFrameT + (steps + 1) / Math.max(1, nSteps) * (nowR - lastFrameT);
      const pulse = { pass: false, shot: false };
      while (edgeQ.length && edgeQ[0].t <= tStep) {
        const e = edgeQ[0];
        if (!e.down && pulse[e.btn]) break; // Druck + Loslassen im selben Takt: mindestens einen Takt gedrückt
        if (e.down) pulse[e.btn] = true;
        btnLvl[e.btn] = e.down; edgeQ.shift();
      }
      raw.passDown = btnLvl.pass || testPass || seqDown('pass'); raw.shotDown = btnLvl.shot || testShot || seqDown('shot');
      const wi = G.scriptFn ? G.scriptFn(game, game.challenge) : worldInput(raw); // Tests: Skript-Spieler (Challenges)
      if (!first) { wi.switch = false; wi.throw = false; wi.punt = false; wi.dive = false; }
      const ins = [];
      if (!zuschauen()) ins[Math.max(0, game.human)] = wi;
      const evs = game.step(ins);
      handleEvents(evs);
      recordReplay(evs);
      if (!rp.dir && (rp.wait < 0 || aktion.moment)) aktion.pruefe(evs, game); // n6 Action-Moment? (nicht nach einem Tor)
      first = false;
      acc -= DT; steps++;
      if (G.freezeFn && G.freezeFn(game)) { frozen = true; G.freezeFn = null; acc = 0; break; } // Tests: im richtigen Takt anhalten
    }
    if (steps >= maxS) acc = 0;
  } else { resetPrev(); acc = 0; edgeQ.length = 0; btnLvl.pass = input.lvl.pass; btnLvl.shot = input.lvl.shot; }
  sound.tick(dt, game, mode === 'play', !!rp.dir);
  lastFrameT = performance.now() / 1000;
  perf.sim.push(performance.now() - tS); if (perf.sim.length > 240) perf.sim.shift();
  if (!raw.shotDown && !raw.shotRelease) chargeHold = 0;
  autoQuality(dt);
  const a = mode === 'play' ? Math.min(1, acc / DT) : 1;
  // Tor-Wiederholung: nach dem Live-Jubel starten; läuft sie, zeigt die Grafik den aufgezeichneten Zustand
  if (rp.wait > 0 && mode === 'play' && !frozen) { rp.wait = Math.max(rp.wait - dt, (rp.bisT ?? -1) - game.t); if (rp.wait <= 0) { rp.liveTor = game; startReplay(); if (!rp.dir) anstossGleich(); } }
  const rdt = mode === 'play' && !((rp.hold || rp.haltBei != null) && rp.held) ? dt : 0;
  let rf = rp.dir && (mode === 'play' || mode === 'pause') ? replayFrame(rdt, raw) : null;
  if (rp.hl && !rp.dir && mode === 'play' && !frozen) { hlFrame(dt); if (rp.dir) rf = replayFrame(0, null); }
  tanzFrame(dt, raw);
  tlBild(); // Wunsch 09.12.: Knopf „⚽ Tore“
  if (!rf && am.rf && mode === 'play') { rf = am.rf; rp.rate = am.rate; } // n6 Action-Moment: Rückblick
  let bx = prev.bx + (b.p.x - prev.bx) * a, by = prev.by + (b.p.y - prev.by) * a, bz = prev.bz + (b.p.z - prev.bz) * a;
  if (rf) { bx = rf.ball.p.x; by = rf.ball.p.y; bz = rf.ball.p.z; ballMesh.quaternion.set(rf.ball.q[1], rf.ball.q[2], rf.ball.q[3], rf.ball.q[0]); }
  else ballMesh.quaternion.set(b.q[1], b.q[2], b.q[3], b.q[0]);
  // n10: Ball in der Hand eines Kindchenschema-Tormanns (kürzere Beine und Arme) tiefer und näher am Körper zeichnen – die Sim
  // trägt ihn in Menschen-Brusthöhe (rules.carry)
  if (!rf && b.held >= 0 && figs[b.held] && figs[b.held].senk && by > 0.6) {
    const h = game.players[b.held], f = figs[b.held];
    by -= f.senk * 0.75 + (f.kopfSenk || 0) * 0.6; bx -= Math.cos(h.face) * f.ballNah; bz -= Math.sin(h.face) * f.ballNah; // n13: ballNah wächst mit kürzeren Ärmchen; n14: Brust tiefer (kürzerer Rumpf)
  }
  ballHub = Math.max(0, (BALLBILD - 1) * P.ballR - Math.max(0, by - P.ballR));
  ballMesh.position.set(bx, by + ballHub, bz);
  poseBlob(blob, bx, by, bz, P.ballR * BALLBILD);
  if (kontakt) blob.visible = false;
  const tA = performance.now();
  drawPlayers(rf ? rdt * rp.rate : dt, a, rf);
  if (rf && rp.dir && rp.dir.edit) editNachFiguren();
  else if (rf && rp.dir && NEUE_KAMERAS.includes(rp.dir.cur.cam) && gcam.override) { // wer direkt vor der Linse steht, wird ausgeblendet
    const cp = gcam.override.pos;
    for (const f of figs) if (f.root && f.root.visible && (cp[1] < 2.6 || rp.dir.cur.cam === 'knall') && Math.hypot(f.root.position.x - cp[0], f.root.position.z - cp[2]) < (rp.dir.cur.cam === 'knall' ? 2.6 : 1.1)) f.root.visible = false;
  }
  else if (am.an) { // n6 Action-Moment: Figuren direkt vor der Linse ausblenden (Zoom-Punch, Bullet-Time), Ringe weg
    const cp = gcam.cam.position;
    // (auch wer auf der Sichtlinie dicht vor der Linse steht)
    const lk = gcam.override ? gcam.override.look : gcam.fokus ? gcam.fokus.p : null;
    for (const f of figs) {
      if (f.ring) f.ring.visible = false;
      if (!f.root || !f.root.visible) continue;
      const fx = f.root.position.x - cp.x, fz = f.root.position.z - cp.z, d = Math.hypot(fx, fz);
      let weg = d < 1.3;
      if (!weg && lk && d < 3.5) { const lx = lk[0] - cp.x, lz = lk[2] - cp.z, L = Math.hypot(lx, lz) || 1, u = (fx * lx + fz * lz) / L; weg = u > 0 && u < L - 0.8 && Math.abs(fx * lz - fz * lx) / L < 0.6; }
      if (weg) f.root.visible = false;
    }
    marker.visible = false;
  }
  if (kontakt) kontakt.update(bx, by, bz);
  perf.av.push(performance.now() - tA); if (perf.av.length > 240) perf.av.shift();
  const pl = me();
  const nurBall = zuschauen(); // Zuschauen: die Kamera folgt dem Ball statt einem Spieler
  const px = nurBall ? bx : prev.px[pl.id] + (pl.x - prev.px[pl.id]) * a, pz = nurBall ? bz : prev.pz[pl.id] + (pl.z - prev.pz[pl.id]) * a;
  flugBild(dt);
  gcam.blick = game.seite || 1; // W2: Hochformat-Kamera dreht mit dem Seitenwechsel (Mannschaft 0 spielt im Bild weiter nach oben)
  { const E = wucht.game === game && !rp.dir && !reduceMotion ? wucht.eff : null, al = E ? game.t - E.t : 9, halt = P.nachKnall && jubelPhase() ? nachKnallDauer((E && E.druck) || 1, P) + 0.3 : 0; // Peter 25.12.: große Explosion – Kamera fährt kurz zurück
    const cf = E ? comicVon(E.druck, P.torComic) : 0; // Comic-Flug: weiter zurück und Richtung Feldmitte, damit die Figuren im Bild bleiben
    gcam.knall = E && E.druck && al < Math.max(2.1, halt) ? { x: E.x * (1 - 0.45 * cf), k: Math.min(1.5, E.druck) + (0.8 + 0.5 * P.flugHoch) * cf + 0.9 * bravoVon(E.druck) } : null; gcam.haltX = E ? E.x * (1 - 0.35 * cf) : 0;
    gcam.halt = E && E.gross && al < halt ? E : null; } // Kamera hält aufs Tor, auch wenn der Ball wieder ins Feld springt
  if (gcam.halt) gcam.update(dt, { x: gcam.haltX, z: gcam.halt.z, vx: 0, vz: 0 }, { x: gcam.haltX * 0.8, z: gcam.halt.z * 0.5 }, mode === 'play' || mode === 'pause' ? 'play' : 'menu');
  else gcam.update(dt, { x: bx, z: bz, vx: b.v.x, vz: b.v.z }, { x: px, z: pz }, mode === 'play' || mode === 'pause' ? 'play' : 'menu');
  wuchtBild(rf);
  field.update(rf ? rf.ball.net : b.net, gcam.cam, !!(rf && rp.dir && (rp.dir.cur.cam === 'fan' || rp.dir.cur.cam === 'torkamera' || (rp.dir.edit && ED_NAHFADE.has(rp.dir.cur.cam)))));
  gran.update(dt);
  // n4: Punkt-Größen in Pixeln gelten für den Bildschirm – im verkleinerten Render-Target des Kino-Looks mitskalieren
  const pxK = kino && kino.pipeline && kino.stages.scale ? kino.renderScale : 1;
  gran.points.material.size = 0.05 * pxK;
  if (kulissen && kulissen.bauten) kulissen.ausbauSicht((mode === 'play' || mode === 'pause') && !rf && !gcam.override && gcam.mode === 'hoch' ? gcam.blick || 1 : 0);
  if (deko) deko.update(dt, { pxK, inGame: (mode === 'play' || mode === 'pause') && !rf && !gcam.override, hoch: gcam.mode === 'hoch', hochSeite: gcam.blick,
    live: mode === 'play' && !rf, paused: mode === 'pause', still: frozen || mode === 'pause', game, cam: gcam.cam, ball: { p: ballMesh.position, v: b.v }, gold: !rf && !!traumpass(),
    knall: fanKnall, hinterTor: gcam.override && (gcam.override.pos[1] < 5 || (rp.dir && rp.dir.cur.cam === 'hintertor')) && Math.abs(gcam.override.pos[0]) > game.cage.hx + game.cage.gD ? Math.sign(gcam.override.pos[0]) : 0,
    sieg: !rf && game.match && !game.challenge && game.rules.phase === 'end' && game.rules.winner === me().team && document.body.classList.contains('spielende') }); // n2: Siegesfeuerwerk
  if (G.o3) optik3Update(G.o3, dt, { cam: gcam.cam, modus: gcam.mode, pxK, inGame: (mode === 'play' || mode === 'pause') && !rf && !gcam.override });
  if (kulissen && kulissen.akt) kulissen.update(dt, { still: frozen || mode === 'pause', px: renderer.domElement.height * pxK / (2 * Math.tan(gcam.cam.fov * Math.PI / 360)) });
  if (sonderBild) sonderBild.update(dt, game.sonder ? game.sonder.view() : null, ballMesh.position, (mode === 'play' || mode === 'pause') && !rf && !am.an, pxK);
  hud.tick(dt); zuschauBild(dt);
  const touchUI = document.body.classList.contains('touch');
  const km = keeperMode();
  hud.setKeeperMode(km, !P.autoTorwart || !!game.challenge);
  hud.setCharge(km === 'hold' ? (raw.shotDown && (!P.autoTorwart || game.challenge) ? { kind: 'shot', p: Math.min(1, chargeHold / 0.7), sym: '🦶', color: '#d9ff3a', label: 'Abschlag' } : null) : chargeView(pl, raw), touchUI);
  if (touchUI && P.treffpunkt) hud.setContact(raw.shotDown ? raw.cx : 0, raw.shotDown ? raw.cy : 0);
  challengeFrame();
  aimFrame(pl, raw, km);
  autoFrame(pl, raw);
  if (game.match && !game.challenge) {
    const R = game.rules;
    const rest = R.half === 1 ? R.halfLen - R.clock : 2 * R.halfLen + (R.golden && R.verl) - R.clock;
    const endText = P.endknopf && R.phase === 'end' ? (R.winner < 0 ? 'Unentschieden' : R.winner === pl.team ? 'Sieg!' : 'Niederlage') : '';
    hud.setMatch(game.score, rest, R.half, R.golden && R.verl ? 'verl' : R.golden, R.phase === 'end', endText, game.sonder ? regelZeile(game.sonder.view(), pl.team, P.goldZeit) : '');
    const holder = b.held >= 0 ? game.players[b.held] : null;
    hud.setHold(holder && holder.team === pl.team && holder.id === game.human ? holder.holdT / P.holdMax : -1, holder ? P.holdMax - holder.holdT : 0);
  }
  if (penAnz || (game.match && game.rules.pen)) penAnzeige().update(game, !rf && mode === 'play'); // Wunsch 09.12.: Anzeige des Penalty-Schießens (nur im laufenden Spiel)
  let q = null;
  if (gpuExt && !(grafik && grafik.gpu && grafik.gpu.ok)) { gpuPoll(); q = gl.createQuery(); gl.beginQuery(gpuExt.TIME_ELAPSED_EXT, q); }
  const tR = performance.now();
  schattenFolgen();
  const gz = grafik && grafik.gpu && grafik.gpu.ok ? grafik.gpu : null;
  if (gz) gz.anfang();
  // n6: Materialien, die erst in Clip/Wiederholung/Action-Moment sichtbar werden (Ballspur, Druckwelle, Leuchten), einmal
  // im echten Render-Weg zeichnen (unsichtbar übermalt) – sonst wartet das erste Clip-Bild ≈ 170 ms auf den Shader
  if (!fxWarm && G.ready && rp.fx) {
    fxWarm = true;
    // (dazu die Deko-Effekte, die erst beim ersten harten Schuss/Tor erscheinen: Konfetti, Rutschspuren, Blitzlichter)
    const deko = ['konfetti', 'rutschspuren', 'blitzlichter'].map((n) => scene.getObjectByName(n)).filter(Boolean);
    const an = [rp.fx.trail, rp.fx.ring, ...rp.fx.glows, ...deko].filter((o) => !o.visible);
    for (const o of an) o.visible = true;
    try { if (kino) kino.render(scene, gcam.cam, { dt: 0 }); else renderer.render(scene, gcam.cam); } catch (_) { /* nur Vorwärmen */ }
    for (const o of an) o.visible = false;
  }
  zeichne(dt, rf);
  if (gz) { gz.ende(); if (gpuExt && gz.ms != null && gz.ms !== gpuLast) { gpuLast = gz.ms; gpuMs.push(gz.ms); if (gpuMs.length > 240) gpuMs.shift(); } }
  perf.rd.push(performance.now() - tR); if (perf.rd.length > 240) perf.rd.shift();
  if (q) { gl.endQuery(gpuExt.TIME_ELAPSED_EXT); gpuQ.push(q); }
  if (G.ruck) G.ruck.bild(t0, rafDt, gcam.cam, figs, rf ? 'r_' + rp.dir.phase : mode === 'play' ? 'live' : mode, rf ? rp.rate : 1, rf ? rf.t : game.t, figSlot || []); // n5: Ruckel-Messung (Tests)
  G.frames++;
  const ft = performance.now() - t0;
  perf.ft.push(ft); if (perf.ft.length > 240) perf.ft.shift();
  // n4 Autopilot: nur Bilder im Spiel (auch Wiederholung) zählen – Menüs laufen mit halber Bildrate; nach dem Wechsel ins
  // Spiel 1,5 s Schonzeit
  if (grafik) {
    if (mode === 'play') { if (apMode !== 'play') grafik.schonen(1.5); grafik.bild(rafDt, ft); }
    apMode = mode;
  }
  if (document.body.classList.contains('debug') && (G.frames % 15 === 0)) {
    const i = renderer.info.render;
    hud.dbg.textContent = `${(1000 / avg(perf.raf)).toFixed(0)} fps · CPU ${avg(perf.ft).toFixed(1)} ms · ${i.calls} DC · ${(i.triangles / 1000).toFixed(0)}k △ · ${gcam.mode} · v ${b.v.len().toFixed(1)} m/s`;
  }
}
const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const winkelDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---------------- Tor-Wiederholung (Nacht 2d) ----------------
// Aufzeichnung je Spieltakt (nur im Spiel), nach einem Tor P.replayDelay s Live-Jubel, dann Wiederholung: die Simulation
// steht so lange still (sie wird nicht verändert), die Grafik zeigt den aufgezeichneten Zustand mit eigener Kamera.
// Tippen, Taste oder Knopf überspringt; danach läuft der Jubel weiter und es folgt der Anstoß wie gewohnt.
const rp = { hl: null, hlFang: null, hlListe: [], hlGame: null, hlAbbruch: false, torInfo: [], tlOffen: null, bericht: false, merk: {}, rec: null, recGame: null, dir: null, wait: -1, goal: null, frame: {}, rate: 1, trail: [], hold: null, held: false, fx: null, label: '', ctx: null, dof: null, kinoFx: null, edit: null, letzterEdit: null };
// ---------------- Harte Tore (Peter 23.12.): Loch im Netz, ab torKnallKmh kleine Explosion ----------------
// Live: Tor (Spiel, Training, Penalty-Schießen) mit genug Tempo → Einschlag beim ersten Netzkontakt; das Loch bleibt, bis der Ball
// wieder im Feld ist. Wiederholung: Einschlag aus der Aufzeichnung, Bild allein aus der Spielzeit (Zeitlupe, zweiter Blick).
const wucht = { game: null, stufe: 0, t: 0, eff: null, von: null, rec: null, effRec: null };
let meLage = null, knall = null, bruch = null, fanKnall = null, krater = null, feldSch = null, feldFeuer = null, druckRing = null, bravo = null;
const russ = { game: null, liste: [] }; let qualm = null; // Peter 31.12.2026: angesengte Spieler, gilt für ein Spiel (src/sim/russ.js)
const boden = { game: null, liste: [], uhrVon: null, uhr: [] }; // Peter 25.12.: Schaden am Boden, gilt für ein Spiel
// Tor gefallen, noch kein Anstoß; mit penGold auch die Pause nach einem Treffer im Penalty-Schießen
function jubelPhase() {
  const R = game.rules, p = R && R.phase; if (p === 'goal' || p === 'end') return true;
  return !!(P.penGold && p === 'penalty' && R.pen && R.pen.phase === 'pause' && R.pen.v && R.pen.v.ende && R.pen.v.ende.tor);
}
function wuchtTakt(evs) {
  if (!P.torwucht) return;
  if (P.feldBrand && game.match && !game.challenge && game.rules) { // Peter 26.12.: gespielte Zeit je Sekunde merken (Wiederholungen: Brand von damals)
    if (boden.uhrVon !== game) { boden.uhrVon = game; boden.uhr = []; }
    const S = boden.uhr; if (!S.length || game.t - S[S.length - 2] >= 1) S.push(game.t, game.rules.clock);
  }
  for (const e of evs) {
    if (e.type !== 'goal' && !(e.type === 'penalty_ergebnis' && e.tor)) continue;
    const pg = e.type !== 'goal' && P.penGold && game.match && !game.challenge; // Peter 26.12.: Penalty-Treffer wie ein Tor mit Goldenem Ball
    const w = wuchtVon(e.type === 'goal' ? e : pg ? { speed: game.ball.v.len(), zeit: 1, golden: true, team: e.team } : { speed: game.ball.v.len() }, P);
    if (w.stufe || w.gross) Object.assign(wucht, { game, stufe: w.stufe, gross: w.gross, druck: w.druck, team: e.team ?? -1, netz: !pg && (e.type !== 'goal' || e.zeit === undefined), t: game.t, eff: null });
  }
  if (!wucht.stufe && !wucht.gross) return;
  if (wucht.game !== game) { wucht.stufe = wucht.gross = 0; wucht.eff = null; return; }
  if (!wucht.eff) {
    wucht.eff = einschlagJetzt(wucht, game.ball, game.t, game.cage, P);
    if (!wucht.eff && game.t - wucht.t > 0.8) wucht.stufe = wucht.gross = 0;
    mitDruck(wucht.eff, wucht.druck, game.players);
    if (wucht.eff && wucht.eff.druck && P.ansengen && game.match && !game.challenge) { if (russ.game !== game) { russ.game = game; russ.liste = []; } russ.liste.push(russEintrag(wucht.eff, wucht.eff.wuerfe || (wucht.eff.wuerfe = alleWuerfe(wucht.eff, game.cage, P.torComic, P.flugHoch)))); }
    if (wucht.eff && wucht.gross && !wucht.netz && P.bodenSchaden && game.match && !game.challenge) { if (boden.game !== game) { boden.game = game; boden.liste = []; } boden.liste.push(einschlag(wucht.eff)); }
    if (wucht.eff && wucht.gross) { if (!reduceMotion) gcam.shake = Math.min(1.7, 0.3 + 0.7 * wucht.gross) + 2 * Math.min(1.4, wucht.druck); sound.knall(wucht.gross, wucht.eff.x / game.cage.hx); }
  } else if (lochNach(wucht.eff, game.ball, game.t, game.cage), game.t - wucht.eff.t > (game.challenge && wucht.eff.druck ? 2.6 : 1.5) && !((wucht.eff.druck || P.nachKnall) && game.rules && jubelPhase()) && Math.abs(game.ball.p.x) < game.cage.hx - 0.5) { wucht.stufe = wucht.gross = 0; wucht.eff = null; }
}
// Peter 25.12.: Lage der Figur in der Druckwelle (null = wie in der Simulation). Live nur im Jubel – der Anstoß stellt alle neu auf.
// Fan-Edit: der Schütze bleibt für die Jubel-Einstellungen stehen
function druckLage(id, x, z, rf) {
  const E = rf ? (rp.dir && wucht.von === rp.goal && wucht.rec === rp.rec ? wucht.effRec : null) : wucht.game === game ? wucht.eff : null;
  if (!E || !E.druck || reduceMotion) return null;
  if (!rf && !jubelPhase()) return null;
  if (rf && rp.dir.edit && id === rp.dir.schuetze && (rp.dir.cur.cam === 'jubel' || rp.dir.cur.cam === 'jubel2')) return null;
  const alter = (rf ? rf.t : game.t) - E.t; if (alter < 0) return null;
  const W = E.wuerfe || (E.wuerfe = alleWuerfe(E, game.cage, P.torComic, P.flugHoch));
  return flugLage(W[id], alter, x, z, !!P.nachKnall);
}
const _fa = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fv = new THREE.Vector3();
function flugPose(f, L) { // Körper um die Hüfte kippen, liegend auf Bauchdicke absenken
  const h = f.hh || 0.6, s = Math.abs(Math.sin(L.kipp)), y = L.streck || 1, q = 1 / Math.sqrt(y); f.root.scale.set(q, y, q);
  _fq.setFromAxisAngle(_fa.set(L.dz, 0, -L.dx), L.kipp); f.root.quaternion.premultiply(_fq);
  _fv.set(0, h * y, 0).applyQuaternion(_fq); f.root.position.set(L.x - _fv.x, L.y + h + (Math.min(h, 0.36) - h) * s - _fv.y, L.z - _fv.z);
  f.geflogen = true;
}
function wuchtBild(rf) {
  if (!P.torwucht) return;
  if (!knall) knall = new TorKnall(scene);
  if (rp.dir && (wucht.von !== rp.goal || wucht.rec !== rp.rec)) { wucht.von = rp.goal; wucht.rec = rp.rec; wucht.effRec = wuchtAusRec(rp.rec, rp.goal, P, game.cage); }
  if (!rp.dir) wucht.von = wucht.rec = null; // (hält keine Aufzeichnung fest)
  const E = rp.dir ? wucht.effRec : wucht.game === game ? wucht.eff : null, alter = E ? (rf ? rf.t : game.t) - E.t : -1;
  const weg = torBricht(E) && alter >= 0; if (weg && !bruch) bruch = new TorBruch(scene, field.stangen, field.goalMat);
  field.torWeg(weg ? (E.x > 0 ? 1 : -1) : 0); if (bruch) bruch.zeig(weg ? E : null, alter);
  const lo = E && E.sofort ? E.loch : E; field.loch(lo, lo ? (rf ? rf.t : game.t) - lo.t : -1); knall.zeig(E, alter, blitzeSanft, E && E.team >= 0 ? TEAM_COLORS[E.team] : null);
  if (P.torComic && E && E.druck && !druckRing) druckRing = new DruckRing(scene);
  if (druckRing) druckRing.zeig(E, alter, blitzeSanft || reduceMotion, P.torComic);
  if (!bravo && P.torBravo && (E && bravoVon(E.druck) || game.match && !game.challenge && game.rules && game.rules.half === 2)) { bravo = new Bravo(scene); bravo.vorwaermen(renderer, gcam.cam, scene); }
  if (bravo) bravo.zeig(E, alter, blitzeSanft || reduceMotion, gcam.cam, deko && deko.fans ? deko.fans.mat.uniforms.uLight.value.g : 1);
  if (rp.dir && E && E.gross && alter >= 0 && !(wucht.repAlter >= 0) && alter < 0.3) sound.knall(E.gross, E.x / game.cage.hx, 0.75); // Wiederholung: Knall passend zum Bild
  wucht.repAlter = rp.dir ? alter : -1;
  // Publikum: fliegt bei jedem Tor im Spiel, mit der Größe der Explosion immer weiter; bis zum Schnitt zum Anstoß
  fanKnall = P.zuschauerFlug && !reduceMotion && E && E.gross > 0 && alter >= 0 && game.match && !game.challenge && (rp.dir || jubelPhase())
    ? { x: E.x, z: E.z, k: fanKraft(E, P), alter, steil: P.flugHoch } : null;
  const spur = P.bodenSchaden && boden.game === game && boden.liste.length > 0, tb = rf ? rf.t : game.t;
  // Peter 26.12.2026: „gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“
  const ende = spur && P.feldBrand && P.feldSchaden && boden.uhrVon === game ? Math.min(1, P.feldBrand * endphase(uhrBei(boden.uhr, tb), game.rules.halfLen, P.goldEnde || 30)) : 0;
  const ballOrt = rf ? rf.ball.p : game.ball.p, ich = !rf && game.human >= 0 ? game.players[game.human] : null;
  if (spur && !krater) krater = new Krater(scene);
  if (krater) for (const s of [1, -1]) krater.zeig(s, !spur ? [] : P.kraterEinzeln ? schaeden(boden.liste, s, tb, game.cage) : [schadenBei(boden.liste, s, tb, game.cage)].filter(Boolean), ende);
  if (spur && P.feldSchaden && !feldSch) feldSch = new FeldSchaden(scene, game.cage);
  if (feldSch) feldSch.zeig(spur ? feldschaden(boden.liste, tb, game.cage, ende) : [], ende, tb * (blitzeSanft || reduceMotion ? 0.3 : 1), ballOrt, ich);
  if (!feldFeuer && P.feldBrand && P.feldSchaden && P.bodenSchaden && game.match && !game.challenge && game.rules && game.rules.half === 2) { feldFeuer = new FeldFeuer(scene); feldFeuer.vorwaermen(renderer, gcam.cam, scene); }
  if (feldFeuer) feldFeuer.zeig(ende > 0 ? flammen(boden.liste, tb, ende, game.cage) : [], tb, ballOrt, blitzeSanft || reduceMotion, ich);
  if (deko && deko.env && deko.env.zerstoere) deko.env.zerstoere(spur && P.umgebungKaputt && !reduceMotion ? boden.liste : null, tb, game.cage);
  G.boden = boden;
  G.wucht = { stufe: E ? E.stufe : 0, gross: E ? E.gross : 0, druck: E ? E.druck || 0 : 0, alter, live: !rp.dir };
}
function recordReplay(evs) {
  wuchtTakt(evs);
  if (!game.match || game.challenge) { rp.recGame = null; if (rp.hlGame && rp.hlGame !== game) hlFreigeben(); return; } // n6: auch ohne Wiederholung (Rückblick der Action-Momente)
  if (rp.recGame !== game || !rp.rec || rp.rec.n !== game.players.length) { rp.rec = new ReplayRecorder(game.players.length); rp.recGame = game; rp.wait = -1; if (rp.hlGame !== game) hlFreigeben(game); }
  rp.rec.record(game, evs);
  if (P.hlszenen && P.highlights) szenen.takt(evs, game, rp.rec); // H4: Parade, Pfosten/Latte
  if (rp.hlFang && game.t >= rp.hlFang.t) { if (rp.hlFang.game === game) hlMerken(); rp.hlFang = null; }
  szenen.faellig(game, rp.rec);
}
// Peter 25.12.: so lange zeigt die Wiederholung die Explosion (s nach dem Tor); null = wie 0.27
function nachBild(goal) { const w = P.nachKnall ? wuchtVon(goal, P) : null; return w && w.gross ? { druck: reduceMotion ? 0 : w.druck, bis: w.druck ? nachKnallDauer(w.druck, P) - 0.15 : 1.5 } : null; }
// nach der Wiederholung sofort zum Anstoß – niemand wird zurückgezogen (nur Tore mit Explosion)
function anstossGleich() {
  if (rp.liveTor !== game) return; rp.liveTor = null;
  if (!P.nachKnall || !game.jubelSteht || !game.rules || game.rules.phase !== 'goal') return;
  if (rp.hlFang && rp.hlFang.game === game) { hlMerken(); rp.hlFang = null; }
  game.rules.phaseT = 99;
  const evs = game.step([]); handleEvents(evs); recordReplay(evs); resetPrev(); acc = 0; // noch in diesem Bild, sonst blitzt der Torjubel kurz auf
}
function startReplay() {
  rp.wait = -1;
  hud.editVorbereiten(false);
  if (aktion.moment) { aktion.abbrechen(); amEnde(); }
  if (!rp.rec || !rp.goal || rp.recGame !== game || mode !== 'play') return;
  if (replayArt === 'edit') { startEdit(); return; }
  startKlassisch();
}
const kontaktSeite = (c, v) => { const dl = Math.hypot(v.x, v.z) || 1; return (-v.z * -c.x + v.x * -c.z) / dl >= 0 ? 1 : -1; };
// Wunsch 09.12.: klassische TV-Wiederholung von rp.rec/rp.goal (auch für Highlights und die Tor-Liste); titel ersetzt „WIEDERHOLUNG“
function startKlassisch(titel = '') {
  // Peter 22.12.: wechselnde Kameras – Gedächtnis rp.merk über alle Tore, damit sich die Perspektiven nicht wiederholen
  const wechsel = P.rkamera && !P.fancam && !RCAM_ALT, k0 = findContact(rp.rec, rp.goal), kf = k0 ? rp.rec.frameAt(k0.t + 1 / 60, {}, P) : null;
  const D = new ReplayDirector(rp.rec, rp.goal, { regie: !RCAM_ALT, fancam: !!P.fancam, kameras: wechsel ? { merk: rp.merk, zweit: !!P.rzweit && !rp.hl, P, nach: nachBild(rp.goal),
    ctx: { cage: game.cage, mode: gcam.mode, goal: { side: rp.goal.side }, side: kf ? kontaktSeite(k0, kf.ball.v) : 1, weit: P.replayweit, asp: innerWidth / innerHeight } } : null });
  rp.kam = new ReplayKamera(rp.rec, !RCAM_ALT);
  if (D.done) return;
  rp.dir = D; rp.held = false;
  const c = D.contact, g = rp.goal;
  // Kamera beim Kontakt auf der Feldseite (nicht hinter dem Zaun), Text: Schütze · Technik · km/h
  const side = c ? kontaktSeite(c, { x: c.dx, z: c.dz }) : 1;
  rp.ctx = { cage: game.cage, mode: gcam.mode, contact: c, goal: { side: g.side }, time: 0, frac: 0, side, calm: DEKO && reduceMotion, weit: P.replayweit, fanH: SCHOEN.replaykam ? 2.25 : 0 };
  const sc = g.scorer >= 0 ? game.players[g.scorer] : null;
  const idx = sc ? game.players.filter((p) => p.team === sc.team).indexOf(sc) + 1 : 0;
  const who = g.own ? 'Eigentor' : sc ? (anzeigeName(sc) || `${TEAM_NAMES[sc.team]} ${idx}${sc.id === game.human ? ' (du)' : ''}`) : TEAM_NAMES[g.team];
  const tech = c && c.tech ? techName(c.tech) : '';
  rp.label = [who, tech ? tech + (c.tech === 'fallrueck' || c.tech === 'seitfall' || c.tech === 'flugkopf' || c.tech === 'rabona' ? '!' : '') : '', c && c.speed ? `${Math.round(c.speed * 3.6)} km/h` : ''].filter(Boolean).join(' · ');
  if (g.serie) rp.label = [who, `bis ${Math.max(...g.serie.map((x) => x.kmh))} km/h`].join(' · '); // Peter 26.12.
  hud.replayShow(true, rp.label);
  tl.titel(titel);
  markers && markers.hide();
  if (GLATT) for (const f of figs) if (f.schnitt) f.schnitt(); // n5: harter Schnitt, nicht aus dem Jubel herüberblenden
  if (deko) deko.replay(true);
}
// ---------------- n6 Fan-Edit (TikTok-Stil) ----------------
// Spitznamen je Platz (Mannschaft × Platz wie die Figuren), der Mensch heißt „DU“
const EDIT_NAMEN = [['MIKA', 'LENI', 'JONAS', 'EMMA'], ['TIM', 'ELIF', 'NOAH', 'LUCA']]; // (4. Platz: Peter 02.12., 4 gegen 4)
const ED_BALL = { x: 0, y: 0, z: 0 }, ED_SCH = { x: 0, z: 0, face: 0 }, ED_V = new THREE.Vector3();
const ED_NAHFADE = new Set(['keeper', 'netz', 'ecke', 'pfosten']); // Kameras am Netz: Netz nicht ausblenden
const ED_KNOCHEN = ['Bip01_Head', 'Bip01_Pelvis', 'Bip01_L_Hand', 'Bip01_R_Hand', 'Bip01_L_Foot', 'Bip01_R_Foot'];
function startEdit(D0 = null) {
  const g = rp.goal;
  const D = D0 || new FanEdit(rp.rec, g, { reduce: blitzeSanft, cage: game.cage, weit: P.replayweit, seed: Math.round(g.t * 997) + game.score[0] * 7 + game.score[1] * 13 });
  if (D.done) return;
  rp.dir = D; rp.held = false; rp.kam = null;
  const c = D.contact;
  let side = 1;
  if (c) { const dl = Math.hypot(c.dx, c.dz) || 1, nx = -c.dz / dl, nz = c.dx / dl; side = nx * -c.x + nz * -c.z >= 0 ? 1 : -1; }
  const hochClip = clipHoch && gcam.mode !== 'hoch';
  const fI = rp.rec.frameAt(D.ti, {}, P);
  const nJ = D.shots.length, hochJ = gcam.mode === 'hoch' || hochClip;
  const jub = D.schuetze >= 0 ? jubelRichtung(rp.rec, D.schuetze, D.shots[nJ - 2].keys, hochJ ? 3.0 : 2.4, 0, game.cage) : null;
  const jub2 = D.schuetze >= 0 ? jubelRichtung(rp.rec, D.schuetze, D.shots[nJ - 1].keys, hochJ ? 1.7 : 1.9, 0.45, game.cage) : null;
  // Standbild: Nahaufnahme von vorn-seitlich (Richtung zum Tor ± frei von Verdeckung)
  const sF = D.shots.find((s) => s.freeze), Sf = D.schuetze >= 0 && sF ? rp.rec.spielerGlatt(D.schuetze, D.ti, 0.05) : null;
  const freezeDir = Sf ? jubelRichtung(rp.rec, D.schuetze, sF.keys, hochJ ? 3.0 : 2.7, Math.atan2(fI.ball.p.z - Sf.z, fI.ball.p.x - Sf.x) - Sf.face + 0.6, game.cage) : null;
  rp.ctx = { cage: game.cage, hoch: gcam.mode === 'hoch' || hochClip, contact: c, goal: { side: g.side }, side, makroDir: D.makroDir, weit: P.replayweit, impact: [fI.ball.p.x, fI.ball.p.y, fI.ball.p.z],
    jubelDir: jub != null ? jub : 0, jubel2Dir: jub2, freezeDir, kopfY: null, u: 0, dur: 1, ball: null, schuetze: null };
  const sc = D.schuetze >= 0 ? game.players[D.schuetze] : null;
  const idx = sc ? game.players.filter((p) => p.team === sc.team).indexOf(sc) : 0;
  const name = sc ? (anzeigeName(sc, true) || (sc.id === game.human ? 'DU' : EDIT_NAMEN[sc.team][idx] || 'NR. ' + BIB_NUMS[sc.team][idx])) : TEAM_NAMES[g.team].toUpperCase(); // n13: Tiername
  // ×1–×3: die drei Winkel mit Ball im Bild und großem, unverdecktem Schützen (einmal je Clip gerechnet)
  if (!D0 || !D.winkelGewaehlt) {
    const W = waehleWinkel(D, rp.rec, rp.ctx, hochJ ? (hochClip ? 9 / 16 : innerWidth / innerHeight) : innerWidth / innerHeight);
    if (W) { D.shots.filter((s) => s.name.startsWith('winkel')).forEach((s, i) => { s.cam = W.winkel[i]; }); D.winkelGewaehlt = true; G.winkelWert = W.wert; }
  }
  rp.edit = { hochClip, name };
  rp.letzterEdit = { D, goal: g, recGame: game };
  // n6 „Tor des Spiels“: bestes Tor des Spiels (Tempo + Technik) mit eigener Kopie der Aufzeichnung merken (≈ 1 MB)
  // (mit Highlights kommt es aus der Bestenliste, hlMerken)
  if (!rp.recSicher && !P.highlights) {
    const wert = torWert(D.kmh, c && c.tech);
    const B = rp.besterClip;
    if (!B || B.game !== game || wert > B.wert) rp.besterClip = { rec: recKopie(rp.rec), goal: g, wert, game };
  }
  hud.editStart({ events: D.events, total: D.realTotal, seed: D.seed, dist: D.dist, wort: D.wort, hook: D.hook, farbe: D.farbe, titel: D.titel, variante: D.variante, pov: D.pov, tech: D.tech, kmh: D.kmh || Math.round((g.speed || 0) * 3.6),
    name: sc ? `${name} #${BIB_NUMS[sc.team][idx]}` : name, team: TEAM_NAMES[sc ? sc.team : g.team].toUpperCase(), gag: D.gag, own: !!g.own,
    hoch: hochClip, reduce: blitzeSanft, cssFlash: !(kino && kino.pipeline) });
  hud.replayShow(true, '');
  markers && markers.hide();
  if (GLATT) for (const f of figs) if (f.schnitt) f.schnitt();
  if (deko) deko.replay(true);
  if (kino && kino.grade !== 'edit') { rp.gradeVor = kino.grade; kino.grade = 'edit'; }
}
// n6 „Tor des Spiels“ nach dem Abpfiff: der gemerkte Clip aus seiner eigenen Aufzeichnung
function torDesSpiels() { spieleClip(rp.besterClip, '🏆 TOR DES SPIELS'); }
// Wunsch 09.12. (Peter 22.11. sinngemäß: ist die Fan-Cam abgewählt, laufen die Highlights als normale Wiederholung): Art eines
// gemerkten Clips nach der Einstellung „Tor-Wiederholung“ – „mit Fan-Cam“ = Fan-Edit, sonst die TV-Wiederholung (bei „Aus“ nur, wenn
// ausdrücklich angetippt: Knopf „Tor des Spiels“, Tor-Liste). ?hlart=edit = jeder Clip als Fan-Edit wie bis 08.12.
const HL_EDIT_IMMER = qs.get('hlart') === 'edit';
const clipArt = () => (HL_EDIT_IMMER || replayArt === 'edit' ? 'edit' : 'klassisch');
function spieleClip(B, titel, art = clipArt()) {
  if (!B || !B.rec || B.game !== game || rp.dir || mode !== 'play') return;
  rp.recSicher = rp.rec; rp.rec = B.rec; rp.goal = B.goal;
  if (art === 'edit' && !B.szene) { // (Szenen ohne Tor immer als TV-Wiederholung: der Fan-Edit feiert ein Tor – GOLAZO!, Jubel)
    const D = new FanEdit(B.rec, B.goal, { reduce: blitzeSanft, cage: game.cage, weit: P.replayweit, seed: Math.round(B.goal.t * 997) + 5 });
    D.pov = titel;
    startEdit(D);
  } else startKlassisch(titel);
  if (!rp.dir) { rp.rec = rp.recSicher; rp.recSicher = null; }
}
// ---------------- Highlights (Peter 13.11., Wunsch 09.12.) ----------------
// Clip-Speicher je Spiel (src/sim/highlights.js): je Tor (auch Gegen- und Eigentore) eine Kopie der Aufzeichnung, höchstens
// P.hlSpeicher (darüber fällt die rangniedrigste heraus); beim neuen Spiel wird alles freigegeben. Zur Halbzeit laufen die schönsten
// Tore der 1. Halbzeit (bis P.hlHalb), nach dem Abpfiff die des ganzen Spiels (bis P.hlEnde, das beste zuletzt als „Tor des Spiels“),
// als Fan-Edit oder TV-Wiederholung nach der Einstellung, bei „Aus“ keine. Solange sie laufen, steht die Simulation still (die
// Halbzeitpause wartet). Tippen/Schuss/Pass = nächster Clip, Knopf „Überspringen“ = ganze Folge vorbei.
// ?highlights=0 = nur der Knopf „Tor des Spiels“ wie n6.
function hlMerken() {
  const F = rp.hlFang, R = game.rules;
  if (rp.hlGame !== game) hlFreigeben(game);
  const kopie = recKopie(rp.rec), k = findContact(kopie, F.goal), info = torAngaben(F.goal, k, game.players), wert = torWert(info.kmh, k && k.tech);
  const nr = torNummer(R.goals, F.goal); // Nummer in rules.goals (Tor-Liste)
  if (nr >= 0) rp.torInfo[nr] = info;
  const raus = merkeClip(rp.hlListe, { rec: kopie, goal: F.goal, wert, game, halbzeit: F.halbzeit, own: !!F.goal.own, nr }, P.hlSpeicher);
  if (raus) raus.rec = null; // rangniedrigster Clip über der Grenze: Aufzeichnung freigeben
  rp.besterClip = besterTorClip(rp.hlListe);
  if (rp.tlOffen) tl.zeige(tlEintraege());
}
// neues Spiel (oder Training): alle Clips und Tor-Angaben des alten Spiels freigeben – kein Anwachsen über mehrere Spiele
function hlFreigeben(g = null) {
  for (const x of rp.hlListe) x.rec = null;
  rp.hlListe = []; rp.torInfo = []; rp.hlGame = g; rp.besterClip = null; rp.hlAbbruch = false; szenen.reset();
  if (rp.letzterEdit && rp.letzterEdit.recGame !== g) rp.letzterEdit = null;
  if (rp.tlOffen) tlZu();
}
// H4 (Wunsch 09.12.): Szenen ohne Tor – starke Parade(n) oder Treffer an Pfosten/Latte (src/sim/highlights.js SzenenFaenger)
const szenen = new SzenenFaenger(P, { dt: DT, delay: EDIT_DELAY }, (x, ersetzt) => {
  if (rp.hlGame !== game) hlFreigeben(game);
  if (ersetzt) { const i = rp.hlListe.indexOf(ersetzt); if (i >= 0) rp.hlListe.splice(i, 1); ersetzt.rec = null; } // im neuen Clip enthalten
  const raus = merkeClip(rp.hlListe, x, P.hlSpeicher);
  if (raus) raus.rec = null;
}, (x) => { const i = rp.hlListe.indexOf(x); if (i >= 0) rp.hlListe.splice(i, 1); x.rec = null; }); // Peter 27.12.: Parade, nach der es doch einschlägt
// Highlight-Folge läuft oder die Tor-Liste ist offen: Simulation steht still, kein „Clip nochmal“
// ---------------- Siegestanz (Peter 26.12.: „Die Gewinner könnten noch ein paar Siegestänze machen“) ----------------
const tanz = { game: null, warte: 0, t: -1, kam: false, weiter: false, taste: true, folge: null, pose: null, dx: 0, dz: 1, hoch: false, n: 0 };
const tanzAn = () => tanz.game === game && tanz.t >= 0 && game.match && game.rules.phase === 'end';
const TANZBLICK = [0, 0, 0];
// Kopf: Gewinner in die Kamera statt zum Ball, Verlierer vor sich auf den Boden
function tanzBlick(sieger) { const c = gcam.cam.position; TANZBLICK[0] = sieger ? c.x : tanz.dx * 9; TANZBLICK[1] = sieger ? c.y : 0; TANZBLICK[2] = sieger ? c.z : tanz.dz * 9; return TANZBLICK; }
function tanzStart() {
  const v = new THREE.Vector3(); gcam.cam.getWorldDirection(v);
  tanz.hoch = gcam.mode === 'hoch'; tanz.dx = tanz.hoch ? (v.x > 0 ? -1 : 1) : 0; tanz.dz = tanz.hoch ? 0 : v.z > 0 ? -1 : 1; // Blickrichtung der Spielkamera behalten
  const w = game.rules.winner, S = game.players.filter((p) => p.team === w), V = game.players.filter((p) => p.team !== w), A = aufstellung(S.length, V.length, tanz.dx, tanz.dz, tanz.hoch, game.cage), f = Math.atan2(tanz.dz, tanz.dx);
  S.forEach((p, i) => p.place(...A.tanz[i], f)); V.forEach((p, i) => p.place(...A.trauer[i], f));
  game.ball.held = -1; game.ball.place(A.ball[0], game.ball.r, A.ball[1]); game.siegtanz = true;
  tanz.n = S.length; tanz.platz = {}; S.forEach((p, i) => { tanz.platz[p.id] = i; }); V.forEach((p, i) => { tanz.platz[p.id] = -1 - i; });
  tanz.folge = tanzFolge(); tanz.t = 0; tanz.taste = true;
  if (wucht.game === game && wucht.eff) { wucht.stufe = wucht.gross = 0; wucht.eff = null; } // harter Schnitt wie im Penalty-Schießen: niemand fliegt mehr
  resetPrev(); if (GLATT) for (const g of figs) if (g.schnitt) g.schnitt();
}
addEventListener('pointerdown', (e) => { if (tanzAn() && mode === 'play' && !rp.dir && tanz.t > 1.2 && !(e.target.closest && e.target.closest('button, a, .panel'))) tanz.weiter = true; });
function tanzFrame(dt, raw) {
  const c = tanzAn() && !rp.dir; if (c !== tanz.klasse) { tanz.klasse = c; document.body.classList.toggle('siegtanz', c); } // Knöpfe unter die Tänzer
  const im = tanz.game === game && game.match && game.rules.phase === 'end' && (mode === 'play' || mode === 'pause');
  if (!im || rp.dir) { if (tanz.kam) { tanz.kam = false; if (!rp.dir) { gcam.override = null; gcam.sofort = true; } } if (!im && tanz.game !== game) tanz.game = null; return; }
  if (mode === 'play' && !frozen) {
    if (tanz.t < 0) { if (rp.wait > 0 || (rp.hlFang && rp.hlFang.game === game) || (tanz.warte -= dt) > 0) return; tanzStart(); } else tanz.t += dt;
    const d = !!(raw && (raw.passDown || raw.shotDown)); if (d && !tanz.taste && tanz.t > 1.2) tanz.weiter = true; tanz.taste = d; // Tippen: gleich zu den Highlights
  }
  if (tanz.t < 0) return;
  gcam.override = tanzKamera(tanz.t, tanz.n, tanz.dx, tanz.dz, gcam.mode === 'hoch', gcam.cam.fov, gcam.cam.aspect, reduceMotion); tanz.kam = true;
}
const hlLaeuft = () => !!((rp.hl && rp.hl.i >= 0 && rp.hl.game === game) || rp.tlOffen);
function hlFrame(dt) {
  const H = rp.hl;
  if (H.game !== game || !game.match) { rp.hl = null; tl.folge(false); return; }
  if (H.i < 0) {
    if (rp.wait > 0 || (rp.hlFang && rp.hlFang.game === game)) return; // Wiederholung bzw. Kopie des letzten Tors (Golden Goal) abwarten
    if (H.art === 'ende' && tanz.game === game && !tanz.weiter && tanz.t < P.siegTanzT) return; // Peter 26.12.: erst tanzen die Gewinner
    if (tanz.game === game && tanz.weiter) H.warte = 0;
    if ((H.warte -= dt) > 0) return; // erst „Halbzeit“/„Abpfiff“ lesen lassen
    // „Tor-Wiederholung: Aus“: keine Folge von selbst (die Clips bleiben für „Tor des Spiels“ und die Tor-Liste)
    H.folge = replayArt === 'aus' && !HL_EDIT_IMMER ? [] : highlightFolge(rp.hlGame === game ? rp.hlListe : [], H.art, { halb: P.hlHalb, ende: P.hlEnde, reihe: P.hlReihe });
    rp.hlAbbruch = false;
  } else if (rp.hlAbbruch) { hlEnde(); return; } // „Überspringen“: ganze Folge vorbei (Tippen = nur dieser Clip)
  if (++H.i >= H.folge.length) { hlEnde(); return; }
  tl.folge(true);
  spieleClip(H.folge[H.i].x, H.folge[H.i].titel);
}
function hlEnde() {
  const H = rp.hl;
  rp.hl = null; rp.hlAbbruch = false; tl.folge(false);
  if (H.art === 'ende' && rp.besterClip && rp.besterClip.game === game) document.body.classList.add('tordesspiels');
}
// Knopf „Überspringen“: laufenden Clip beenden, danach keine weiteren
function hlUeberspringen() { if (!rp.hl || rp.hl.i < 0) return; rp.hlAbbruch = true; if (rp.dir) rp.dir.skip(); }
// ---------------- Tor-Liste (Wunsch 09.12.: „jedes Tor als replay verfügbar machen“) ----------------
// Knopf „⚽ Tore“ in der Halbzeitpause und nach dem Abpfiff (nach den Highlights, nicht über dem Banner) und im Pause-Menü (☰): je
// Tor eine Zeile (Spielzeit m:ss, Stand nach dem Tor, Schütze, Technik, km/h) mit ▶. Antippen spielt die Wiederholung dieses Tors
// (Fan-Edit oder TV-Wiederholung nach der Einstellung, bei „Aus“ TV-Wiederholung), danach zurück in die Liste. Solange Liste oder
// Wiederholung offen sind, steht die Simulation still (hlLaeuft). Ansicht und Stil: src/ui/torliste.js. ?torliste=0 = ohne.
const TL_AN = !!(P.torliste && P.highlights);
const tl = buildTorListe(hud.root, hud.menu, { auf: () => tlAuf('spiel'), aufMenu: () => tlAuf('pause'), zu: () => tlZu(), spiele: (nr) => tlSpiele(nr), ueberspringen: () => hlUeberspringen() });
function tlEintraege() {
  const R = game.match && !game.challenge ? game.rules : null;
  if (!R) return [];
  const eigen = rp.hlGame === game;
  return torListe(R.goals, eigen ? rp.torInfo : [], eigen ? rp.hlListe : []).map((e) => {
    // Schütze; Eigentor: der Spieler der anderen Mannschaft mit dem letzten Schuss, sonst nur diese Mannschaft
    const sc = e.scorer >= 0 ? game.players[e.scorer] : e.ownBy >= 0 ? game.players[e.ownBy] : null, wteam = sc ? sc.team : e.own ? 1 - e.team : e.team;
    const idx = sc ? game.players.filter((p) => p.team === sc.team).indexOf(sc) + 1 : 0;
    const name = sc ? (anzeigeName(sc) || `${TEAM_NAMES[sc.team]} ${idx}${sc.id === game.human ? ' (du)' : ''}`) : TEAM_NAMES[wteam];
    // t = Spielzeit des Tors in s (rules.goals; die Liste zeigt m:ss statt der Minute – mehrere Tore je Minute bei 1 min je Halbzeit)
    return { ...e, t: R.goals[e.nr] ? R.goals[e.nr].t : null, name, tier: sc && besetzung ? besetzung[sc.id] : null, wteam, techName: e.tech ? techName(e.tech) : '' };
  });
}
function tlAuf(von) {
  if (!TL_AN || !game.match || game.challenge) return;
  if (rp.dir) endReplay();
  if (rp.hl) hlEnde();
  rp.wait = -1; hud.editVorbereiten(false); // (eine anstehende Tor-Wiederholung entfällt)
  if (aktion.moment) { aktion.abbrechen(); amEnde(); }
  rp.tlOffen = { von, game };
  if (mode !== 'play') setMode('play');
  tl.zeige(tlEintraege());
}
function tlZu() {
  const L = rp.tlOffen;
  rp.tlOffen = null; tl.verberge();
  if (rp.dir) endReplay();
  if (L && L.von === 'pause' && mode === 'play') setMode('pause');
}
function tlSpiele(nr) {
  const e = rp.tlOffen ? tlEintraege().find((x) => x.nr === nr) : null;
  if (!e || !e.clip || rp.dir) return;
  spieleClip(e.clip, `⚽ TOR ${e.n}`, HL_EDIT_IMMER || replayArt === 'edit' ? 'edit' : 'klassisch');
}
// je Bild: Knopf „⚽ Tore“ (Halbzeitpause, nach dem Abpfiff) und Eintrag im Pause-Menü (nur im Spiel, nicht im Training); eine
// Liste des vorigen Spiels schließt (neues Spiel aus dem Pause-Menü), „Überspringen“ nur während der Folge
function tlBild() {
  const R = game.match && !game.challenge ? game.rules : null;
  if (rp.tlOffen && rp.tlOffen.game !== game) { rp.tlOffen = null; tl.verberge(); }
  tl.folge(!!(rp.hl && rp.hl.i >= 0 && rp.hl.game === game));
  tl.knopf(TL_AN && !!R && !rp.dir && !rp.hl && !rp.tlOffen && rp.wait < 0 && (R.phase === 'halftime' || R.phase === 'end'), TL_AN && !!R, !!R && R.phase === 'halftime');
}
// Tests (Wunsch 09.12.): Tor-Liste, Highlight-Folge überspringen, Clip-Speicher
Object.assign(G, {
  torliste() { return { an: TL_AN, offen: !!rp.tlOffen, eintraege: tlEintraege().map((e) => ({ nr: e.nr, n: e.n, minute: e.minute, uhr: e.t != null ? spielzeit(e.t) : null, stand: e.stand, team: e.team, name: e.name, own: e.own, tech: e.tech, kmh: e.kmh, clip: !!e.clip })), ...tl.zustand() }; },
  torlisteAuf(von = 'spiel') { tlAuf(von); return !!rp.tlOffen; },
  torlisteZu() { tlZu(); },
  torlisteSpiele(nr) { tlSpiele(nr); return !!rp.dir; },
  hlUeberspringen() { hlUeberspringen(); },
  hlSpeicher() { const L = rp.hlGame === game ? rp.hlListe : []; return { clips: L.length, szenen: L.filter((x) => x.szene).map((x) => ({ szene: x.szene, kmh: x.wert, halbzeit: x.halbzeit, t: x.goal.t, scorer: x.goal.scorer, serie: x.goal.serie ? x.goal.serie.map((y) => [y.szene, +y.t.toFixed(2)]) : null })), bytes: L.reduce((s, x) => s + clipBytes(x), 0), max: P.hlSpeicher, art: clipArt(), hlGameAktuell: rp.hlGame === game }; },
});
// „Clip nochmal“: läuft der Clip, von vorn; kurz danach den letzten Clip neu starten (solange die Aufzeichnung reicht)
function clipNochmal() {
  if (rp.dir && rp.dir.edit) { rp.dir.nochmal(); return; }
  const L = rp.letzterEdit;
  if (!L || rp.dir || mode !== 'play' || L.recGame !== game || !rp.rec) return;
  if (L.D.rec !== rp.rec) { rp.recSicher = rp.rec; rp.rec = L.D.rec; } // („Tor des Spiels“ hat eine eigene Aufzeichnung)
  else if (rp.rec.tFirst > L.D.shots[0].keys[0][1]) return;
  L.D.nochmal(); rp.goal = L.goal; startEdit(L.D);
  if (!rp.dir && rp.recSicher) { rp.rec = rp.recSicher; rp.recSicher = null; }
}
// Ein Bild des Fan-Edits: Clip-Zeit weiter, Spielzeit über die Tempo-Kurve der Einstellung, Kamera mit Effekten
function editFrame(dt, raw) {
  const D = rp.dir;
  if (raw && (raw.passDown || raw.shotDown) && D.real > 0.3) D.skip();
  if (rp.haltBei != null && !rp.held && D.real + dt >= rp.haltBei) { dt = Math.max(0, rp.haltBei - D.real); rp.held = true; } // Tests: genau anhalten
  if (rp.hold && !D.done && D.phase === rp.hold.phase && D.segFrac() >= rp.hold.frac) rp.held = true; // Tests (perf_gate): wie Klassisch
  const i0 = D.i, tVor = D.t;
  const t = D.update(dt);
  if (D.done) { endReplay(); return null; }
  const schnitt = D.i !== i0;
  rp.rate = schnitt || dt <= 0 ? D.rateAt() : Math.max(0, (t - tVor) / dt);
  if (schnitt && GLATT) for (const f of figs) if (f.schnitt) f.schnitt(); // harter Schnitt: Figuren nicht herüberblenden
  if (G.editMess) G.editMess.push([D.real, D.i, t, performance.now()]);
  const f = rp.rec.frameAt(t, rp.frame, P);
  const s = D.shots[D.i], ctx = rp.ctx;
  ctx.u = D.real - s.t0; ctx.dur = s.t1 - s.t0; ctx.hoch = gcam.mode === 'hoch' || rp.edit.hochClip;
  ctx.ball = rp.rec.ballGlatt(t, 0.06, ED_BALL);
  ctx.schuetze = D.schuetze >= 0 ? rp.rec.spielerGlatt(D.schuetze, t, s.cam === 'jubel' || s.cam === 'tief' ? 0.25 : 0.08, ED_SCH) : null;
  const fx = rp.edit.fx = D.fx();
  const cam = editCameraFx(editCamera(s.cam, f, ctx), fx, D.real, D.seed);
  gcam.override = { pos: cam.pos, look: cam.look };
  if (Math.abs(gcam.cam.fov - cam.fov) > 0.01) { gcam.cam.fov = cam.fov; gcam.cam.updateProjectionMatrix(); }
  // Tiefenschärfe: Makro (Fuß + Ball), hinter dem Tor (Ball scharf, Netz davor weich), Jubel (Schütze scharf)
  const bp = [f.ball.p.x, f.ball.p.y, f.ball.p.z];
  rp.dof = s.cam === 'makro' ? replayDof('zoom', cam.pos, cam.look, bp) : s.cam === 'netz' || s.cam === 'pfosten' ? replayDof('fan', cam.pos, cam.look, bp) : s.cam === 'jubel' || s.cam === 'jubel2' ? replayDof('fan', cam.pos, cam.look, null) : null;
  rp.kinoFx = { white: fx.white, whip: fx.whip > 0.01 ? { len: 0.08 * fx.whip, ang: 0 } : null,
    edit: { ca: 1.4 * fx.ca, grain: blitzeSanft ? 0.035 : fx.grain, zoom: 0.07 * fx.punch, mono: 0.2 * fx.freeze } };
  const c = D.contact, k = c ? t - c.t : -1;
  if (rp.fx) {
    // Druckwelle am Kontakt, Kometenschweif vom Kontakt bis kurz nach dem Einschlag, Leuchten um den Ball
    rp.fx.setRing(c, k);
    const komet = k > 0 && t < D.ti + 0.3;
    rp.fx.setTrailFarbe([1.0, 0.5, 0.12]);
    const dCam = Math.hypot(f.ball.p.x - cam.pos[0], f.ball.p.y - cam.pos[1], f.ball.p.z - cam.pos[2]);
    rp.fx.setTrail(komet ? rp.rec.trail(t, Math.min(0.35, k), 24, rp.trail) : null, gcam.cam, komet ? 1 : 0, Math.max(0.24, dCam * 0.028));
    rp.fx.setGlow(0, fx.glow ? [f.ball.p.x, f.ball.p.y, f.ball.p.z] : null, Math.max(0.8, dCam * 0.13) * (1 + 0.3 * fx.puls), 0.8);
  }
  return f;
}
// nach dem Stellen der Figuren: Schuhe des Schützen leuchten, Kontur um den Schützen (Standbild), HUD
function editNachFiguren() {
  const D = rp.dir, fx = rp.edit.fx;
  if (!fx) return;
  let fig = null;
  if (figSlot) for (let i = 0; i < figSlot.length; i++) if (figSlot[i] && figSlot[i].id === D.schuetze) fig = figs[i];
  if (fig && fig.bones && fig.bones.Bip01_Head) { fig.bones.Bip01_Head.getWorldPosition(ED_V); rp.ctx.kopfY = ED_V.y; } // für die Jubel-Kamera
  // andere Figuren direkt vor der Linse ausblenden (sonst füllt ein unscharfer Rücken das Bild)
  const cp = gcam.override && gcam.override.pos;
  if (cp) for (const f of figs) { if (f.ring) f.ring.visible = false; if (f !== fig && f.root && f.root.visible && Math.hypot(f.root.position.x - cp[0], f.root.position.z - cp[2]) < 1.25) f.root.visible = false; } // Torwart-Ringe aus
  for (let k = 0; k < 2; k++) {
    const bn = fig && fig.bones ? fig.bones[k ? 'Bip01_R_Foot' : 'Bip01_L_Foot'] : null;
    if (bn && rp.fx) { bn.getWorldPosition(ED_V); rp.fx.setGlow(1 + k, [ED_V.x, ED_V.y, ED_V.z], 0.42 + 0.12 * fx.puls, fx.freeze ? 0.9 : 0.6); }
    else if (rp.fx) rp.fx.setGlow(1 + k, null, 0, 0);
  }
  let ring = null;
  if (fx.freeze && fig && fig.root) {
    // Kontur um die ganze Figur (auch liegend): Rechteck um Kopf, Becken, Hände, Füße im Bild
    const cam = gcam.cam, R = hud.editRahmen(), W = innerWidth, H = innerHeight;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const n of ED_KNOCHEN) {
      const bn = fig.bones && fig.bones[n];
      if (bn) bn.getWorldPosition(ED_V); else ED_V.set(fig.root.position.x, n === 'Bip01_Head' ? 1.8 : 0.1, fig.root.position.z);
      ED_V.project(cam);
      const x = (ED_V.x + 1) / 2 * W - R.left, y = (1 - ED_V.y) / 2 * H - R.top;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    ring = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  }
  hud.editFrame(D.real, fx, ring);
}
function endReplay() {
  const warEdit = !!(rp.dir && rp.dir.edit);
  rp.dir = null; rp.goal = null; rp.held = false; rp.dof = null; rp.kinoFx = null;
  if (rp.recSicher) { rp.rec = rp.recSicher; rp.recSicher = null; } // nach „Tor des Spiels“: laufende Aufzeichnung zurück
  if (warEdit) { hud.editEnd(hlLaeuft() || rp.bericht ? 0 : 3); rp.edit = null; if (kino && rp.gradeVor) { kino.grade = rp.gradeVor; rp.gradeVor = null; } }
  if (deko) deko.replay(false);
  gcam.override = null;
  if (GLATT) for (const f of figs) if (f.schnitt) f.schnitt();
  hud.replayShow(false); hud.replayState(false, 0);
  if (rp.fx) rp.fx.hide();
  resetPrev(); acc = 0;
  if (rp.bericht) { rp.bericht = false; kar.oeffnen(); return; }
  anstossGleich();
}
function skipReplay() { if (rp.dir) { rp.dir.skip(); } }
// Ein Bild der Wiederholung: Zeit weiter, Zustand, Kamera, Effekte → Zustand (oder null, wenn zu Ende)
function replayFrame(dt, raw) {
  const D = rp.dir;
  if (D.edit) return editFrame(dt, raw);
  if (raw && (raw.passDown || raw.shotDown) && D.real > 0.3) D.skip();
  const s0 = D.cur, tVor = D.t;
  const t = D.update(dt);
  // Abspieltempo dieses Bildes (Figuren laufen mit): n5 tatsächlich vergangene Spielzeit je Echtzeit (Rampen)
  rp.rate = D.done ? 1 : RCAM_ALT ? s0.rate : dt > 0 ? (t - tVor) / dt : D.rateAt(t);
  if (rp.hold && !D.done && D.phase === rp.hold.phase && D.segFrac() >= rp.hold.frac) { rp.held = true; }
  if (D.done) { endReplay(); return null; }
  if (t < tVor) { rp.rate = D.rateAt(t); if (GLATT) for (const g of figs) if (g.schnitt) g.schnitt(); } // zweiter Blick: Zeitsprung zurück
  const f = rp.rec.frameAt(t, rp.frame, P);
  const ctx = rp.ctx; ctx.time = D.real; ctx.frac = D.segFrac(); ctx.mode = gcam.mode;
  const cam = rp.kam.bild(D.cur.cam, f, ctx, dt, rp.rate);
  gcam.override = { pos: cam.pos, look: cam.look };
  rp.dof = replayDof(D.cur.cam, cam.pos, cam.look, [f.ball.p.x, f.ball.p.y, f.ball.p.z]); // n4: Tiefenschärfe nur im Replay (Zoom, Fan-Cam)
  if (Math.abs(gcam.cam.fov - cam.fov) > 0.01) { gcam.cam.fov = cam.fov; gcam.cam.updateProjectionMatrix(); }
  const c = D.contact, k = c ? t - c.t : -1;
  // Blitz und Druckwelle beim Kontakt, Ballspur danach (je Tempo), Fan-Cam-Abzeichen
  const flash = c && D.phase === 'kontakt' ? Math.max(0, 1 - Math.abs(k) / 0.05) * 0.75 : 0;
  hud.replayState(D.cur.cam === 'fan', flash);
  if (rp.fx) {
    rp.fx.setRing(c, k);
    const sp = Math.hypot(f.ball.v.x, f.ball.v.y, f.ball.v.z);
    rp.fx.setTrail(k > 0 ? rp.rec.trail(t, Math.min(0.22, k), 20, rp.trail) : null, gcam.cam, Math.min(1, Math.max(0, (sp - 6) / 20)));
  }
  return f;
}
addEventListener('pointerdown', (e) => {
  if (e.target && e.target.closest && e.target.closest('[data-act="clipnochmal"], [data-act="tordesspiels"], [data-act="hlskip"]')) return; // n6: Knopf statt überspringen (09.12.: „Überspringen“ = ganze Folge)
  if (rp.dir && mode === 'play' && rp.dir.real > 0.3) skipReplay();
}, true);
addEventListener('keydown', (e) => { if (rp.dir && mode === 'play' && e.code !== 'Escape' && rp.dir.real > 0.3) skipReplay(); });

const CULL = { f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(new THREE.Vector3(), 1.5) };
const BALLPOS = [0, 0, 0]; // n4: Ball (wie gezeichnet) für die Fuß-IK beim Kontakt
const KICKBALD = [];
// Menschen zeichnen: Position interpoliert, Pose aus dem Sim-Zustand (Blend nach Tempo, Tormann, Jubel)
function drawPlayers(dt, a, rf = null) {
  const R = game.match ? game.rules : null, b = rf ? rf.ball : game.ball;
  const n = game.players.length;
  BALLPOS[0] = ballMesh.position.x; BALLPOS[1] = ballMesh.position.y - ballHub; BALLPOS[2] = ballMesh.position.z;
  // Figur je Spieler: Mannschaft × Platz (Challenges haben weniger Spieler, Farbe muss passen); Wiederholung: Geister
  const slot = figSlot || (figSlot = []), cnt = [0, 0];
  // n4: Sichtbarkeit je Figur mit der Kamera des letzten Bildes (Kugel 1,5 m um die Hüfte – etwas größer als die Zeichen-Kugel, damit am Bildrand nichts im Halbtakt zuckt); nicht in der Wiederholung
  const sparen = AV_CULL && !rf && G.ready;
  if (sparen) { CULL.m.multiplyMatrices(gcam.cam.projectionMatrix, gcam.cam.matrixWorldInverse); CULL.f.setFromProjectionMatrix(CULL.m); }
  slot.length = 0; let qualmN = 0;
  for (const p of game.players) slot[p.team * figPro + cnt[p.team]++] = rf ? Object.assign(rf.players[p.id], { team: p.team }) : p; // (Peter 02.12.: figPro = 3 oder 4 je Mannschaft)
  for (let i = 0; i < figs.length; i++) {
    const f = figs[i], pl = slot[i];
    const vis = !!pl;
    if (f.capsule) { f.capsule.group.visible = vis; } else f.root.visible = vis;
    if (!vis) continue;
    const x = rf ? pl.x : prev.px[pl.id] + (pl.x - prev.px[pl.id]) * a, z = rf ? pl.z : prev.pz[pl.id] + (pl.z - prev.pz[pl.id]) * a;
    let face = rf || !GLATT ? pl.face : prev.pf[pl.id] + winkelDiff(pl.face, prev.pf[pl.id]) * a; // n5: wie die Lage interpoliert
    if (!rf && pl.skill2 && pl.skill2.frei && pl.skill2.yaw) face += pl.skill2.yaw; // n16: Roulette/McGeady drehen nur im Bild
    // n6 Fan-Edit: im Jubel dreht sich der Schütze zur Kamera
    if (rf && rp.dir && rp.dir.edit && (rp.dir.cur.cam === 'jubel' || rp.dir.cur.cam === 'jubel2') && pl.id === rp.dir.schuetze && gcam.override) face = Math.atan2(gcam.override.pos[2] - z, gcam.override.pos[0] - x);
    if (f.capsule) { posePlayer(f.capsule, pl, x, z); continue; }
    if (f.geflogen) { f.root.rotation.set(0, 0, 0); f.root.scale.set(1, 1, 1); f.geflogen = false; }
    const lage = P.torDruck ? druckLage(pl.id, x, z, rf) : null; // Peter 25.12.: Druckwelle
    const keeper = rf ? pl.keeper : R ? R.keeper[pl.team] === pl.id && R.phase !== 'end' && R.handsOffTeam !== pl.team : false;
    let special = null, specialZeit = null, armeHoch = 0;
    if (R && !rf) {
      if (R.phase === 'goal' && pl.speed < 0.8) special = R.scoredTeam === pl.team ? ((R.goals.length ? R.goals[R.goals.length - 1].scorer : game.lastTouch) === pl.id ? 'cheer' : 'clap') : 'wait';
      else if (R.phase === 'end' && pl.speed < 0.8) special = R.winner < 0 ? 'clap' : R.winner === pl.team ? 'cheer2' : 'wait';
      else if (R.phase === 'halftime' && pl.speed < 0.8) special = 'wait';
    } else if (rf && rp.dir && rp.dir.edit && rf.t > rp.dir.goal.t + 0.15 && pl.speed < (pl.id === rp.dir.schuetze ? 2.5 : 1.2)) {
      // n6 Fan-Edit: im Jubel jubelt der Schütze, die Mitspieler klatschen (wie live nach dem Tor)
      // erste Jubel-Einstellung: Arme hoch (V), zweite: Faust ballen/küssen
      const v = pl.id === rp.dir.schuetze && rp.dir.cur.cam !== 'jubel2';
      special = pl.id === rp.dir.schuetze ? (v ? 'wait' : G.jubelClip || rp.dir.jubelClip) : pl.team === rp.dir.goal.team ? 'clap' : 'wait';
      specialZeit = rf.t - rp.dir.goal.t + (G.jubelVersatz ?? rp.dir.jubelVersatz);
      if (v) armeHoch = 0.9 + 0.1 * Math.sin(rp.dir.real * Math.PI * 2 / 0.46875);
    }
    // W2: in der Wiederholung das eigene Tor zur Zeit der Aufnahme (Highlights der 1. Halbzeit laufen nach dem Seitenwechsel)
    const ownGoalX = R ? R.goalX(pl.team) * (rf && rf.seite && rf.seite !== game.seite ? -1 : 1) : -99;
    const ready = keeper && b.held < 0 && Math.hypot(b.p.x - ownGoalX, b.p.z) < 9 && pl.speed < 2.5 && pl.hand.mode === 'none';
    if (lage && !lage.steht) { special = null; armeHoch = lage.luft ? 0.75 + 0.25 * Math.sin((rf ? rf.t : game.t) * 17 + pl.id) : 0; }
    if (sparen) CULL.s.center.set(lage ? lage.x : x, 1.0 + (lage ? lage.y : pl.jumpY || 0), lage ? lage.z : z);
    // n5: Wiederholung – nächster Ballkontakt dieses Spielers (≤ 0,12 s), damit der Fuß schon vorher zum Ball greift
    const kickBald = rf && GLATT && VORGRIFF && rp.rec ? rp.rec.naechsterKick(pl.id, rf.t, 0.12, KICKBALD[i] || (KICKBALD[i] = {})) : null;
    if (kickBald) kickBald.rate = rp.rate;
    if (f.fell) { const d = Math.hypot(gcam.cam.position.x - x, gcam.cam.position.y - 0.7, gcam.cam.position.z - z) * Math.tan(gcam.cam.fov * Math.PI / 360); f.setFell(fellStufe(d), Math.max(0, Math.min(1, (d - 1.6) / 1.6))); }
    let fp = pl, tz = null;
    if (!rf && tanzAn()) { const k = tanz.platz[pl.id]; special = null; armeHoch = 0; face = Math.atan2(tanz.dz, tanz.dx); /* der Tormann schaut in der Simulation immer zum Ball */ tz = k >= 0 ? tanzPose(tanz.folge, tanz.t, k, tanz.n) : trauerPose(tanz.t, -k); fp = f.tanzPl && Object.getPrototypeOf(f.tanzPl) === pl ? f.tanzPl : (f.tanzPl = Object.create(pl, { jumpY: { value: 0, writable: true }, speed: { value: 0 }, vx: { value: 0 }, vz: { value: 0 } })); fp.jumpY = tz.hop; }
    // gelandet: Beine stehen still, auch wenn der Spieler in der Simulation noch ausläuft
    if (lage && lage.ruhe) { fp = f.ruhePl && Object.getPrototypeOf(f.ruhePl) === pl ? f.ruhePl : (f.ruhePl = Object.create(pl, { speed: { value: 0 }, vx: { value: 0 }, vz: { value: 0 } })); }
    f.update(dt, fp, { x, z, keeper, energie: !rf && R && R.energy && P.muede ? R.energy[pl.team] / 100 : 1, holding: b.held === pl.id, ring: !!P.marker, ready, special, specialZeit, armeHoch, tanz: tz, t: rf ? rf.t : game.t, face, kickBald, sparen: sparen && !CULL.f.intersectsSphere(CULL.s), ball: tz ? tanzBlick(tanz.platz[pl.id] >= 0) : BALLPOS });
    if (lage) flugPose(f, lage);
    if (f.setRuss) { const q = russ.game === game && russ.liste.length ? russVon(russ.liste, pl.id, rf ? rf.t : game.t) : null; f.setRuss(q ? q.russ : 0, q && !blitzeSanft ? q.glut : 0); if (q && q.qualm >= 0) { if (!qualm) qualm = new Qualm(scene); if (!qualmN++) qualm.beginn(); const steht = lage && lage.ruhe; qualm.von(f.bones && f.bones.Bip01_Head ? f.bones.Bip01_Head.getWorldPosition(qualm.ort) : f.root.position, f.bones && f.bones.Bip01_Head ? 0.22 : 1.0, steht ? 0 : pl.vx || 0, steht ? 0 : pl.vz || 0, q.qualm, q.stark, pl.id); } }
    if (pl.id === game.human) meLage = lage;
  }
  if (qualm) { if (!qualmN) qualm.beginn(); qualm.ende(); } G.russ = russ;
  landePunkt(rf);
  if (rf) { marker.visible = false; return; }
  void n;
  const pl = me();
  const mx = prev.px[pl.id] + (pl.x - prev.px[pl.id]) * a, mz = prev.pz[pl.id] + (pl.z - prev.pz[pl.id]) * a;
  marker.position.set(meLage ? meLage.x : mx, 0, meLage ? meLage.z : mz); // (geht mit der weggeschleuderten Figur mit)
  marker.rotation.y = -pl.face;
  // n15 E1: Kick-Druck vorgemerkt → Ring pulst kurz auf (danach leicht größer, solange der Druck wartet)
  kickPuls = Math.max(0, kickPuls - dt * 4);
  marker.scale.setScalar(1 + 0.6 * kickPuls * kickPuls + (pl.pending && pl.pending.immer ? 0.12 : 0));
  marker.visible = !tanzAn() && !(meLage && !meLage.ruhe) && (!!P.marker || !!P.spielerring) && mode === 'play' && game.human >= 0; // Peter 21.11.: Marker aus [?marker=1 = an]; Spieler-Ring bleibt [?spielerring=0 = aus]
  if (marker.children[1]) marker.children[1].visible = !!P.marker; // Richtungspfeil nur mit ?marker=1
  // n7 E3: Traumpass läuft → goldener Ring (pulsierend) unter dem Empfänger
  const pf = traumpass();
  if (goldRing) {
    goldRing.visible = !!P.marker && !!pf;
    if (pf) {
      const r = game.players[pf.to], rx = prev.px[r.id] + (r.x - prev.px[r.id]) * a, rz = prev.pz[r.id] + (r.z - prev.pz[r.id]) * a;
      goldRing.position.set(rx, 0.03, rz); goldRing.scale.setScalar(1 + 0.12 * Math.sin(performance.now() / 90));
    }
  }
}
// Peter 22.11. (landepunkt): Ball frei in der Luft und Scheitel ≥ landeH m → Punkt am ersten Aufsetzer (Vorhersage im Käfig, alle 5 Bilder
// neu); aus, sobald der Ball gehalten/berührt wird oder fast unten ist
const LANDE = { an: false, touch: -1, n: 0, buf: [] };
function landePunkt(rf) {
  if (!landeDot) return;
  const b = game.ball, g0 = 9.81;
  const frei = !rf && P.landepunkt && mode === 'play' && b.held < 0 && !game.challenge;
  if (!frei) { LANDE.an = false; landeDot.visible = false; return; }
  if (LANDE.an && (game.lastTouchT !== LANDE.touch || b.p.y < 0.35)) LANDE.an = false;
  if (!LANDE.an && b.p.y > 0.5) {
    const scheitel = b.p.y + Math.max(0, b.v.y) ** 2 / (2 * g0);
    if (scheitel >= P.landeH) { LANDE.an = true; LANDE.touch = game.lastTouchT; LANDE.n = 0; }
  }
  if (LANDE.an && LANDE.n++ % 5 === 0) {
    const s = predictBall(P, game.cage, b, 4.0, 2, LANDE.buf);
    let hit = null;
    for (let i = 1; i < s.length; i++) if (s[i].bounce || (s[i].y <= b.r + 0.03 && s[i].vy <= 0)) { hit = s[i]; break; }
    if (hit) landeDot.position.set(hit.x, 0.025, hit.z); else LANDE.an = false;
  }
  landeDot.visible = LANDE.an; if (LANDE.an) landeDot.userData.ring.scale.setScalar(0.62 + 0.42 * Math.min(4, Math.max(0, b.p.y - 0.3)));
}
landePunkt.zustand = () => ({ an: LANDE.an, x: landeDot ? landeDot.position.x : null, z: landeDot ? landeDot.position.z : null, sicht: !!(landeDot && landeDot.visible) });
// n7 E3: laufender Traumpass (Ball unterwegs zum Empfänger) oder null
function traumpass() {
  const pf = game.perfekt;
  return mode === 'play' && pf && !pf.used && game.lastTouch === pf.from && game.ball.held < 0 && game.t <= pf.t + pf.T ? pf : null;
}

// Qualitäts-Automatik (nur ohne ?q=): liegt der Bildabstand im Spiel 3 s lang über 24 ms (< ~42 fps), erst die
// Auflösung in 0,25er-Schritten bis 1,0 senken, dann Echtzeit-Schatten der Menschen aus (Blob), dann (Deko) weniger
// Effekte, dann alle Schatten aus.
const autoQ = { on: !qs.has('q') && !AUTOPILOT, t: 0, sum: 0, n: 0, steps: [] };
function autoQuality(dt) {
  if (!autoQ.on || mode !== 'play') return;
  autoQ.t += dt; autoQ.sum += dt; autoQ.n++;
  if (autoQ.t < 3) return;
  const ms = autoQ.sum / autoQ.n * 1000;
  autoQ.t = autoQ.sum = autoQ.n = 0;
  if (ms <= 24) return;
  const d = renderer.getPixelRatio();
  if (d > 1.01) { renderer.setPixelRatio(Math.max(1, d - 0.25)); resize(); autoQ.steps.push('dpr ' + renderer.getPixelRatio()); }
  else if (quality.avatarShadows) { quality.avatarShadows = false; for (const f of figs) if (f.setShadows) f.setShadows(false); autoQ.steps.push('menschen blob'); }
  else if (deko && !deko.lite) { deko.setLite(); autoQ.steps.push('deko einfach'); }
  else if (renderer.shadowMap.enabled) {
    renderer.shadowMap.enabled = false;
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    autoQ.steps.push('schatten aus');
  } else autoQ.on = false;
}

// ---------------- n4: Zeichnen, Qualitäts-Autopilot, enge Schattenkamera ----------------
let grafik = null, grafikKey = null, apMode = 'load', gpuLast = null;
function zeichne(dt, rf = null) {
  const av = (!rf || rf === am.rf) && am.v ? am.v : null; // n6 Action-Moment: Weißblitz, RGB-Versatz, Zoom-Unschärfe
  if (kino) kino.render(scene, gcam.cam, rf && rp.kinoFx ? { dt, dof: rp.dof, ...rp.kinoFx } : av ? { dt, white: av.flash, whip: av.whip > 0.01 ? { len: 0.07 * av.whip, ang: 0 } : null, edit: { ca: av.ca, grain: 0.03, zoom: 0.05 * av.lines, mono: 0 } } : { dt, dof: rf ? rp.dof : null });
  else renderer.render(scene, gcam.cam);
}
// Kurzmessung (Ladebildschirm): Startszene zeichnen wie im Menü
function zeichneProbe() {
  if (kino) renderer.info.reset();
  drawPlayers(1 / 60, 1, null);
  gcam.update(1 / 60, { x: 0, z: 0, vx: 0, vz: 0 }, { x: 0, z: 0 }, 'menu');
  schattenFolgen();
  zeichne(1 / 60, null);
}
// Pixeldichte: Stufe × (ohne Kino-Render-Target) Renderskala des Autopiloten
const kinoSkaliert = () => !!(kino && kino.pipeline && kino.stages.scale);
function pixelDichte() { renderer.setPixelRatio(quality.dpr * (grafik && !kinoSkaliert() ? grafik.skala : 1)); }
function skalaAnwenden(s) { if (kinoSkaliert()) kino.renderScale = s; pixelDichte(); }
function menschenAnwenden() {
  quality.avatarShadows = quality.level >= FIG_AB && (!grafik || grafik.menschenAn);
  for (const f of figs) if (f.setShadows) f.setShadows(quality.avatarShadows && (!f.night || OPTIK.flut));
}
function dekoAnwenden() { if (!deko) return; if (quality.level < 1 || (grafik && !grafik.dekoAn)) deko.setLite(); else deko.setFull(); }
// Grafikstufe zur Laufzeit wechseln (Autopilot): Pixeldichte, Kino-Stufe, Schattenkarte (an/aus = Shader neu), Menschen-
// Schatten, Deko-Effekte. Die Kantenglättung des Canvas bleibt wie beim Start (Stufe 1/2 glätten im Kino-Look selbst).
function stufeAnwenden(l) {
  const w = stufenWerte(l, { dpr: devicePixelRatio || 1, schatten2: SCHATTEN2, ...STUFEN_OPT });
  const wechsel = w.shadows !== renderer.shadowMap.enabled;
  Object.assign(quality, w, { aa: quality.aa });
  kinoStufeSetzen(kino, l);
  pixelDichte();
  if (G.sun) sonnenSchatten(G.sun, quality, game.cage);
  if (wechsel) { renderer.shadowMap.enabled = quality.shadows; scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  menschenAnwenden(); dekoAnwenden();
}
async function startGrafik() {
  const gl = renderer.getContext();
  grafikKey = geraeteSchluessel(gl, { w: screen.width, h: screen.height, dpr: devicePixelRatio });
  grafik = new GrafikSteuerung({ level: quality.level, kino, gl, wirkung: {
    stufe: stufeAnwenden, skala: skalaAnwenden, deko: dekoAnwenden, menschenschatten: menschenAnwenden,
    merke: (z) => { merkeStufe(localStorage, z.level); merkeGeraet(localStorage, grafikKey, { skala: z.skala, stufe: z.level }); },
  } });
  G.grafik = grafik;
  const [lo, hi, st] = skalaBereich(quality.level, kino);
  const mem = ladeGeraet(localStorage, grafikKey);
  let skala = null;
  if (mem && (mem.stufe ?? quality.level) === quality.level) { skala = mem.skala; G.startProbe = { gespeichert: true, skala }; }
  else if (qs.get('startprobe') !== '0') {
    loadMsg.textContent = 'Bandenkick lädt … Grafik einstellen';
    grafik.start(st);
    const r = await messeBilder(() => zeichneProbe(), gl, { bilder: 20, vorlauf: 4 });
    skala = startSkala(r.median, [lo, hi], st);
    G.startProbe = { ...r, skala };
  }
  grafik.start(skala ?? st);
  merkeGeraet(localStorage, grafikKey, { skala: grafik.skala, stufe: grafik.level }); merkeStufe(localStorage, grafik.level);
}
// Schattenkamera folgt dem Bildausschnitt (render/schatten.js). Richtung zur Sonne: wie makeSun/Deko-Abend sie setzen
// (Ziel im Ursprung) – ändert jemand die Sonne von außen, wird die Richtung neu übernommen.
const SCH = { prev: null, dirs: randPunkte(3), vp: new THREE.Matrix4(), d: new THREE.Vector3(), gesetzt: new THREE.Vector3(NaN, 0, 0), v: new THREE.Vector3() };
function schattenFolgen() {
  const sun = G.sun;
  if (!SCHATTENKAM || !sun || !sun.castShadow || !renderer.shadowMap.enabled) return;
  if (!sun.position.equals(SCH.gesetzt)) SCH.d.copy(sun.position).normalize();
  const cam = gcam.cam, cage = game.cage, d = SCH.d;
  sun.userData.schattenkam = true;
  const m = cage.hx + cage.gD + 2.5, box = [-m, m, -(cage.hz + 2.5), cage.hz + 2.5];
  cam.updateMatrixWorld();
  SCH.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const dirs = SCH.dirs.map(([x, y]) => { SCH.v.set(x, y, 0.5).unproject(cam).sub(cam.position).normalize(); return [SCH.v.x, SCH.v.y, SCH.v.z]; });
  const pts = bildFlaeche([cam.position.x, cam.position.y, cam.position.z], dirs, { box, vp: SCH.vp.elements });
  const a = schattenAusschnitt(pts, [d.x, d.y, d.z], { mapSize: sun.shadow.mapSize.x, maxExt: schattenExt(cage), prevExt: SCH.prev });
  SCH.prev = a.ext;
  const sc = sun.shadow.camera;
  if (sc.right !== a.ext) { sc.left = -a.ext; sc.right = a.ext; sc.top = a.ext; sc.bottom = -a.ext; sc.updateProjectionMatrix(); }
  sun.target.position.set(a.target[0], a.target[1], a.target[2]);
  sun.position.set(a.pos[0], a.pos[1], a.pos[2]);
  SCH.gesetzt.copy(sun.position);
  G.schatten = { ext: a.ext, texel: +a.texel.toFixed(4), karte: sun.shadow.mapSize.x };
}

// ---------------- Debug-API für Tests ----------------
Object.assign(G, {
  scene, renderer, gcam, inputs: input, sound, kino,
  start() { startPlay(); },
  mode: () => mode,
  setMode(m) { G.forceMode = m || null; resize(); },
  // opts.bots: Bot gegen Bot (kein Mensch) mit opts.seed (Zahl wie in den Node-Tests) – n6 Fan-Edit-Bildfolgen
  newGame(opts = {}) {
    if (opts.solo !== undefined) setSolo(opts.solo);
    game = opts.bots ? new Game(P, opts.seed ?? seed, { match: true, human: -1, botLevels: opts.botLevels || [2, 2] }) : newGame();
    document.body.classList.remove('tordesspiels'); rp.hl = null; rp.hlFang = null; if (aktion.moment) { aktion.abbrechen(); amEnde(); }
    if (game.match) mischeTeams();
    resetPrev(); setMode('play'); if (!game.match) game.kickoff();
    spielerLabel();
  },
  // n6: Simulation synchron bis zum Ereignis typ (mit Aufzeichnung für die Wiederholung), höchstens maxSec Spielzeit
  simBis(maxSec, typ = 'goal') {
    const n = Math.round(maxSec / DT);
    for (let i = 0; i < n; i++) { const e = game.step([]); handleEvents(e); recordReplay(e); if (e.some((x) => x.type === typ)) break; }
    resetPrev();
    return { t: game.t, score: [...game.score] };
  },
  // n6: Fan-Edit bei Clip-Zeit r (s) anhalten (Bildfolgen), null = weiter
  editHalt(r = null) { rp.haltBei = r; rp.held = false; },
  state() {
    const b = game.ball, pl = me();
    const R = game.match ? game.rules : null;
    return { mode, cam: gcam.mode, t: game.t, state: game.state, score: [...game.score], match: game.match, human: game.human,
      ball: { p: b.p.toArray(), v: b.v.toArray(), w: b.w.toArray(), contact: b.contact, net: b.net.depth, held: b.held },
      player: { x: pl.x, z: pl.z, speed: pl.speed, face: pl.face, charging: pl.charging, assistW: pl.assistW, hand: pl.hand.mode, team: pl.team },
      players: game.players.map((p) => ({ x: p.x, z: p.z, face: p.face, speed: p.speed, team: p.team, hand: p.hand.mode, role: game.bots ? game.bots.brain[p.id].role : '' })),
      rules: R ? R.snapshot() : null, keeperMode: keeperMode(),
      lastKick: pl.lastKick, faults: game.faults, build: BUILD, avatars: !!G.avatars };
  },
  info() {
    const i = renderer.info;
    return { calls: i.render.calls, triangles: i.render.triangles, points: i.render.points, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs ? i.programs.length : null,
      dpr: renderer.getPixelRatio(), size: [renderer.domElement.width, renderer.domElement.height], quality, shadows: renderer.shadowMap.enabled,
      auto: grafik ? { on: true, autopilot: grafik.zustand(), steps: grafik.schritte(), log: grafik.log.slice(-20), startProbe: G.startProbe || null } : { on: autoQ.on, steps: [...autoQ.steps] },
      shadow: G.schatten || null, figuren: { cull: AV_CULL, gespart: figs.reduce((n, f) => n + (f.gespart || 0), 0), ik: AV_IK, ikN: figs.reduce((n, f) => n + (f.ikN || 0), 0), ikMs: +figs.reduce((n, f) => n + (f.ikZeit || 0), 0).toFixed(2), proc: +(figs.reduce((n, f) => n + (f.procN || 0), 0) / Math.max(1, figs.reduce((n, f) => n + (f.bildN || 0), 0))).toFixed(3), traeg: figs.reduce((n, f) => n + (f.trN || 0), 0) },
      kino: kino ? { ...kino.describe(), licht: kino.licht, bloom: [kino.bloomThreshold, kino.bloomStrength], dof: rp.dof, kontakt: !!kontakt } : null };
  },
  perf() {
    const p95 = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length * 0.95)]; };
    return { frameCpuMs: avg(perf.ft), frameCpuP95: p95(perf.ft), rafMs: avg(perf.raf), rafP95: p95(perf.raf), gpuMs: gpuMs.length ? avg(gpuMs) : null, gpuP95: p95(gpuMs), gpuExt: !!gpuExt, n: perf.ft.length,
      avatarMs: avg(perf.av), renderMs: avg(perf.rd), simMs: avg(perf.sim) };
  },
  perfReset() { perf.ft.length = 0; perf.raf.length = 0; gpuMs.length = 0; perf.av.length = 0; perf.rd.length = 0; perf.sim.length = 0; },
  // Challenge starten / Skript-Spieler aus tests/node/scripts.mjs einhängen (nur Tests und Fotos)
  challenge(id) { startChallenge(id); },
  penalty() { penaltyStart(); },
  tanz() { return { an: tanzAn(), t: tanz.t, name: tanz.folge ? welcherTanz(tanz.folge, tanz.t) : null, weiter: tanz.weiter, kam: tanz.kam, hl: rp.hl ? rp.hl.i : null }; },
  tanzZeit(t, name) { if (name) tanz.folge = [name]; tanz.t = t; }, // Tests: Tanz und Zeitpunkt wählen
  // Wunsch 09.12.: direkt ins Penalty-Schießen (Tests, Fotos)
  async autoplay(on = true, opts = {}) {
    if (!on) { G.scriptFn = null; return; }
    const m = await import('../tests/node/scripts.mjs');
    G.scriptFn = m.makeScript(challengeId || (game.match && game.rules.pen ? 'penalty_spiel' : null), opts); // (Wunsch 09.12.: Skript-Schütze)
  },
  // Gesten-Folge für Tests: [[t0, t1, 'pass'|'shot'], …] in Spielzeit ab jetzt; stick = [x, z] (Welt) für stickT s
  press(seq, stick = null, stickT = 0.4) { pressSeq = { t0: game.t, seq, stick, stickT }; },
  // Eingabe für Tests: {sx, sy, sprint, pass, shootHeld, cx, cy, wx, wz, switch} für `sec` Sekunden (Spielzeit)
  input(o, sec = 0.5) { testInput = { sx: 0, sy: 0, sprint: false, pass: false, shootHeld: false, shootRelease: false, cx: 0, cy: 0, mouseAim: false, ...o }; testUntil = game.t + sec; },
  // Ball direkt anstoßen (Tests/Fotos): from [x,y,z], v [vx,vy,vz], w [rad/s]
  kick({ from, v, w = [0, 0, 0] }) {
    const b = game.ball;
    if (from) b.place(from[0], from[1], from[2]);
    b.held = -1; b.contact = false; b.v.set(...v); b.w.set(...w); b.reseedKnuckle(game.rng);
    if (game.match) { if (game.rules.phase !== 'end') game.rules.phase = 'play'; } else game.state = 'play';
  },
  placePlayer(x, z, face = 0, i = -1) { const p = i >= 0 ? game.players[i] : me(); p.place(x, z, face); resetPrev(); },
  placeBall(x, y, z) { game.ball.place(x, y, z); game.ball.held = -1; resetPrev(); },
  human(i) { game.setHuman(i); },
  bots(on) { if (game.match) game.bots = on ? (game._bots || game.bots) : ((game._bots = game.bots), null); },
  freeze(f = true) { frozen = f; },
  markerPfeil() { return !!(marker && marker.visible && marker.children[1] && marker.children[1].visible); }, // Peter 21.11. abends: Test ?spielerring
  landepunkt() { return landePunkt.zustand(); }, // Peter 22.11.: Test ?landepunkt
  markerSicht() { return { spieler: !!(marker && marker.visible), traumpass: !!(goldRing && goldRing.visible), tormann: figs.filter((f) => f.ring && f.ring.visible).length }; }, // Peter 21.11.: Test ?marker
  handschuh(i) { const f = figs[i]; return f && f.gloveMat ? { e: f.gloveMat.emissiveIntensity, c: f.gloveMat.color.getHexString(), gloveE: f.gloveE } : null; }, // n7 E1: Test der Müdigkeits-Anzeige
  kipp(i) { const f = figs[i]; if (!f || !f.tilt) return null; f.root.updateMatrixWorld(true); const e = f.tilt.matrixWorld.elements, l = Math.hypot(e[4], e[5], e[6]) || 1; return [e[4] / l, e[5] / l, e[6] / l]; }, // Peter 03.12. Test: Richtung Füße→Kopf (Hechtsprung weg vom Tor)
  frozen() { return frozen; },
  teams() { return figs.slice(0, 2 * figPro).map((f, i) => ({ platz: i, tier: f.name || null, team: f.team ?? null, farbe: f.bib ? f.bib.material.color.getHex() : null, num: f.num ?? null, name: anzeigeName(game.players[i]) })); }, // n13 Tests (Peter 02.12.: nur die Figuren im Spiel, 6 bzw. 8)
  comicNochmal() { if (hud.comicLetzt) hud.comic(hud.comicLetzt, blitzeSanft); return hud.comicLetzt || ''; }, // n13 Tests: Einblendung fürs Foto erneut
  project(p) { const v = new THREE.Vector3(p[0], p[1], p[2]).project(gcam.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, // n16 Tests: Bildposition
  freezeWhen(src) { G.freezeFn = new Function('g', 'return (' + src + ')'); },
  cam(pos, look) { gcam.override = pos ? { pos, look } : null; },
  // Tor-Wiederholung (Tests/Fotos): Zustand, sofort starten (letztes Tor), anhalten in Abschnitt/Anteil, überspringen
  replay() { const D = rp.dir; return { art: replayArt, edit: D && D.edit ? { i: D.i, beat: +D.beat.toFixed(3), schnitte: D.schnitte, cam: D.cur.cam, ablauf: D.ablauf, tech: D.tech, kmh: D.kmh, schuetze: D.schuetze, tc: D.tc, ti: D.ti, t: D.t } : null, active: !!D, wait: rp.wait, phase: D ? D.phase : null, frac: D ? D.segFrac() : 0, real: D ? D.real : 0, total: D ? D.realTotal : 0, label: rp.label, held: rp.held, contact: D && D.contact ? { ...D.contact } : null, recCount: rp.rec ? rp.rec.count : 0, segs: D ? D.segs.map((x) => x.name) : [], kams: D ? D.segs.map((x) => x.cam) : [], gut: D ? D.segs.map((x) => x.gut ?? null) : [] }; },
  replayHold(phase = null, frac = 0.5) { rp.hold = phase ? { phase, frac } : null; rp.held = false; },
  replaySkip() { skipReplay(); },
  // n6: Art der Wiederholung setzen ('edit' | 'klassisch' | 'aus'), Fan-Edit-Messung (je Bild Clip-Zeit, Einstellung,
  // Spielzeit, Zeitstempel), Clip nochmal, Einstellungen
  replayArt(a) { if (REPLAY_ARTEN.includes(a)) { replayArt = a; replayOn = a !== 'aus'; replayLabel(); } return replayArt; },
  editMessStart() { G.editMess = []; },
  editMessDaten() { const d = G.editMess; G.editMess = null; return d; },
  clipNochmal() { clipNochmal(); },
  torDesSpiels() { torDesSpiels(); return !!(rp.dir && rp.dir.edit); },
  highlights() { const H = rp.hl, D = rp.dir; return { an: !!P.highlights, liste: rp.hlGame === game ? rp.hlListe.map((x) => ({ wert: x.wert, halbzeit: x.halbzeit, own: x.own, t: x.goal.t })) : [], art: H ? H.art : null, i: H ? H.i : -1, n: H && H.folge ? H.folge.length : 0, laeuft: hlLaeuft(), titel: D && D.edit ? D.pov : null }; },
  besterClip() { const B = rp.besterClip; return B ? { wert: B.wert, t: B.goal.t, scorer: B.goal.scorer, sichtbar: document.body.classList.contains('tordesspiels') } : null; },
  // n6 Action-Momente (Tests): Zustand/Zähler, Stufe, Zufall festlegen, Moment bei Echtzeit r anhalten
  aktion() { const m = aktion.moment; return { stufe: aktion.stufe, zahl: aktion.zahl, log: aktion.log.slice(-30), aktiv: !!m, art: m ? m.art : null, grund: m ? m.grund : null, real: m ? m.real : 0, v: am.v ? { ...am.v } : null }; },
  aktionStufe(s) { if (ACTION_STUFEN.includes(s)) { actionStufe = s; aktion.stufe = s; slowLabel(); } return actionStufe; },
  aktionZufall(p = null) { aktion.rnd = p == null ? Math.random : () => p; },
  aktionHalt(r = null) { am.halt = r; },
  // Moment sofort starten (Tests: Eingabe während der Zeitlupe), fokus = [x, y, z]
  aktionStart(art = 'ramp', fokus = null) { const b = game.ball; aktion.moment = { w: 1, art, fokus: fokus || [b.p.x, b.p.y, b.p.z], spieler: -1, grund: 'test', t: 0, tSpiel: game.t, real: 0 }; aktion.zahl++; },
  editOpts(o = {}) { if ('blitze' in o) { blitzeSanft = !!o.blitze; blitzLabel(); } if ('hoch' in o) { clipHoch = !!o.hoch; clipLabel(); } return { blitzeSanft, clipHoch }; },
  // n5 Ruckel-Messung (tests/ruckel.py): Aufzeichnung je Bild starten/abholen
  ruckStart(max = 9000) { G.ruck = new RuckMessung(figs.length, max); },
  ruckDaten() { const d = G.ruck ? G.ruck.daten() : null; G.ruck = null; return d; },
  // Simulation synchron vorspulen (ohne Grafik), z. B. für Schuss-Tests; o = Eingabe des Menschen
  sim(sec, o = null) {
    const n = Math.round(sec / DT); const ev = [];
    for (let i = 0; i < n; i++) {
      const wi = o ? { ...EMPTY_INPUT, mx: 0, mz: 0, ...o } : undefined;
      const ins = []; if (wi) ins[Math.max(0, game.human)] = wi;
      const e = game.step(ins); handleEvents(e); for (const x of e) ev.push({ ...x });
      if (o) { o.pass = false; o.shootRelease = false; o.dive = false; o.throw = false; o.punt = false; o.switch = false; }
    }
    resetPrev();
    return { state: G.state(), events: ev };
  },
});

boot().then(() => requestAnimationFrame(frame)).catch((e) => {
  window.__errors.push('Boot: ' + (e && e.message || e));
  loadMsg.textContent = 'Fehler beim Laden: ' + (e && e.message || e);
  console.error(e);
});
