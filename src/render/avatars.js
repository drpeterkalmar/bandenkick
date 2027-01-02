// Menschen (Microsoft Rocketbox, MIT): 6 Avatare + Rocketbox-Bewegungen (Skelett „Bip01“, siehe tools/rb_to_glb.py).
// Laufen/Sprint als Blend nach Tempo, alle Laufzyklen phasengleich (linker Fuß vorn = Phase 0) und mit dem
// gemessenen Schrittweg abgespielt → kein Fußgleiten. Darüber prozedurale Schichten: Stemmschritt (Körper
// stemmt sich gegen die alte Laufrichtung), Schuss/Pass (Bein schwingt), Tormann (Bereitschaft, Ball halten,
// Hechtsprung, am Boden), Jubel/Klatschen. Trainingsleibchen in Teamfarbe wird aus dem Körpermesh erzeugt
// (Torso-Dreiecke, 2 cm nach außen, gleiche Knochen) → sitzt auf jeder Figur und bewegt sich mit.
import * as THREE from 'three';
import { OPTIK } from './optik.js';
import { RANDLICHT_GLSL } from './schoen.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { AUGFORM } from '../aussehen.js';
import { Bau, kopfForm, haarNetz } from './haare.js';
import { hutNetz, schalNetz, halsSchmuck, handNetz, SCHLUESSEL } from './fanartikel.js';
import { AIR_POSE } from '../sim/technique.js';
import { figureShadowTexture, figureShadowGeometry } from './stimmung.js';
import { KTX2_AVATARE } from './avatar_ktx2.js';
import { zweiKnochen, bodenHub, kickGewicht, kickZiel, KICK_AN } from './ik.js';
import { kontaktTeil, zielFuerTeil, begrenzeZiel, GRENZEN_RABONA } from './gelenke.js';
import { AKRO2 } from '../sim/technique.js';
import { rabonaPunkt } from '../sim/rabona.js';
// W1712: Körperteil der Akrobatik-Kontakte laut Tabelle (AKRO2.teil: Spann, Ferse, Sohle, Innenseite, Außenrist, Knie) – bis 0.17.7 traf die
// Fuß-IK bei allen mit dem Spann
const spezialTeil = (tech) => {
  const T = AKRO2[tech];
  if (!T) return kontaktTeil(tech);
  const t = T.teil.toLowerCase();
  return t.startsWith('ferse') ? 'ferse' : t === 'sohle' ? 'sohle' : t === 'knie' ? 'knie' : t === 'innenseite' ? 'innenseite' : t.startsWith('außen') ? 'aussenrist' : 'spann';
};
// Peter 17.12.: „bei Kopfbällen wird oft zusätzlich in der Luft getreten“ – Kopf, Brust und Oberschenkel treffen den Ball ohne Fuß:
// kein Fuß-Griff zum Ball (fussIK) und kein Schuss-Schwung. ?kopfTritt=1 = Stand 0.17.6
const OHNE_FUSS = new Set(['kopf', 'brust', 'oberschenkel']);
export const fussKontakt = (tech) => !OHNE_FUSS.has(kontaktTeil(tech || ''));
import { federKrit, federKritVek } from './glatt.js';

// Wunsch 09.12. (Peter: „Und mehr Teamfarben wählbar oder zufall.“): Leibchenfarben und Namen der laufenden Paarung kommen aus
// src/render/teamfarben.js (eine Stelle; Standard Orange / Blau). TEAM_COLORS/TEAM_NAMES sind dort lebende Felder.
import { TEAM_COLORS, TEAM_NAMES, teamFarbe } from './teamfarben.js';
export { TEAM_COLORS, TEAM_NAMES };
// Aufstellung: je Mannschaft drei Figuren (Mannschaft 0 = links, Mensch)
export const ROSTER = [['Sports_Male_02', 'Sports_Female_02', 'Male_Adult_10'], ['Sports_Male_03', 'Female_Adult_12', 'Sports_Male_04']];
// n9 (Peter 01.11.2026: „ersetze alle menschen (auch spieler) durch kuscheltiere“): Stofftiere auf denselben Skeletten
// (tools/build_kuscheltiere.mjs). Name → Bewegungs-Satz der Rocketbox-Vorlage. Orange = warme Felle (Teddy, Fuchs, Katze),
// Blau = kühle Felle (Hase, Panda, Elefant). ?figuren=menschen = Rocketbox-Menschen wie bis 0.6.x
// Peter 02.12. („optional drei Feldspieler“): für 4 gegen 4 zwei neue Tiere – Löwe (warm, Orange) und Pinguin (kühl, Blau); roster4 =
// Aufstellung mit vier je Mannschaft. Bei 3 gegen 3 spielen weiter nur die sechs aus roster.
export const KUSCHELTIERE = { Teddy: 'm', Fuchs: 'f', Katze: 'm', Hase: 'm', Panda: 'f', Elefant: 'm', Loewe: 'm', Pinguin: 'f' };
export const SAETZE = {
  menschen: { roster: ROSTER, ordner: 'assets/avatars', boundR: 1.25 },
  kuscheltiere: { roster: [['Teddy', 'Fuchs', 'Katze'], ['Hase', 'Panda', 'Elefant']], roster4: [['Teddy', 'Fuchs', 'Katze', 'Loewe'], ['Hase', 'Panda', 'Elefant', 'Pinguin']], ordner: 'assets/kuscheltiere', boundR: 1.4 },
};
// Peter 02.12.: die beiden neuen Tiere gibt es erst ab der Form von 0.16 – mit ?tierform=0/1/2 kommen sie aus ORDNER_TIERFORM3 (09.12.)
export const NEUE_TIERE = new Set(['Loewe', 'Pinguin']);
// n10 (Peter 02.11.: „tiere haben größere köpfe und kürzere ärmchen und beinchen“): Kindchenschema-Figuren in
// assets/kuscheltiere, die n9-Proportionen (0.7.0) für ?tierform=0 in assets/kuscheltiere_n9
export const ORDNER_TIERFORM0 = 'assets/kuscheltiere_n9';
// n13 (Peter 07.11.: „noch niedlicher“): zweite Stufe in assets/kuscheltiere, die n10-Figuren (0.8.0–0.9.x) für ?tierform=1
export const ORDNER_TIERFORM1 = 'assets/kuscheltiere_n10';
// n14 (Peter 13.11.: „Spielfiguren bekommen kürzeren Torso“): Standard 3 = kürzerer Rumpf in assets/kuscheltiere, die n13-Figuren
// (0.9.4–0.10.0) für ?tierform=2
export const ORDNER_TIERFORM2 = 'assets/kuscheltiere_n13';
// Peter 09.12.: „Und mach den torso der Spieler 50% kürzer“ – Standard 4 = Rumpf halb so lang (tools/kuscheltiere_formen.mjs, rumpf
// 0,385 statt 0,77) in assets/kuscheltiere; die Figuren bis 0.16.x (alle acht) für ?tierform=3
export const ORDNER_TIERFORM3 = 'assets/kuscheltiere_n16';
// Peter 23.12. („und mach die spielfiguren schöner und ihre bewegungen besser“): Standard 5 = große Augen, Nase, Mund, Wangen; ?tierform=4 = 0.17–0.24
export const ORDNER_TIERFORM4 = 'assets/kuscheltiere_n24';
export const ORDNER_TIERFORM = [ORDNER_TIERFORM0, ORDNER_TIERFORM1, ORDNER_TIERFORM2, ORDNER_TIERFORM3, ORDNER_TIERFORM4];
// Ordner einer Figur: Kuscheltiere nach tierform (0–3 = frühere Stufen, sonst Standard), Löwe und Pinguin vor 0.16 aus ORDNER_TIERFORM3
export function figurOrdner(satz, tierform, name) {
  if (satz !== 'kuscheltiere' || !ORDNER_TIERFORM[tierform]) return SAETZE[satz].ordner;
  return NEUE_TIERE.has(name) && tierform < 3 ? ORDNER_TIERFORM3 : ORDNER_TIERFORM[tierform];
}
export function figurenSatz(wert) { return wert === 'menschen' ? 'menschen' : 'kuscheltiere'; }
export const istKuscheltier = (name) => name in KUSCHELTIERE;
const LOCO = ['walk', 'jog', 'run', 'sprint'];
export const BOUND_R = 1.25; // m: Begrenzungskugel der Figuren um die Hüfte (Node-Test: schlimmste Pose füllt ~84 %)
const TORSO = new Set(['Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_L_Clavicle', 'Bip01_R_Clavicle', 'Bip01_Pelvis']);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const _qk = new THREE.Quaternion(), _vk = new THREE.Vector3(), _qs = new THREE.Quaternion();
// Peter 09.12. (Rumpf halb so lang): Abspreizen der Oberarme bei Stufe 4 (rad, ≈ 12°: Pfote ~7 cm weiter außen, neben statt in den Oberschenkeln; 15° wirkte auf den Fotos steif)
const ARM_SPREIZ = 0.21;
// Fuß-IK (n4): Hilfswerte ohne Neuanlage je Bild
const IK = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), z: new THREE.Vector3(), p: new THREE.Vector3(), s: new THREE.Vector3(),
  qT: new THREE.Quaternion(), qC: new THREE.Quaternion(), qF: new THREE.Quaternion(), qP: new THREE.Quaternion(), qH: new THREE.Quaternion(), qK: new THREE.Quaternion(),
  hip: new THREE.Quaternion(), knee: new THREE.Quaternion() };
const BALL_R = 0.11;
// n5 (Peter: „Figurenbewegungen sehr abgehackt“): Lauf-Tempo für die Clip-Gewichte über eine kritisch gedämpfte Feder
// (Eigenkreisfrequenz W_LAUF 1/s: halber Weg nach ~0,055 s, kein Überschwingen; länger ließe die Füße rutschen) statt hart aus dem momentanen Tempo
const W_LAUF = 30;
const W_DREH = 30;   // Blickrichtung: Feder 1/s (halber Weg ~0,06 s) – Bots kehren die Drehung teils von Takt zu Takt um
const W_TECH = 25;   // Technik-Pose: Werte folgen dem Ziel über eine Feder 1/s (Wechsel Luftball → Schuss → am Boden ohne Sprung)
const W_AUS_HOCH = 50; // hohe Bälle (Kopfball, Flugkopfball): schneller, sonst bleibt der Kopf zu weit vom Ball weg (w1712)
const W_AUS = 22;    // Ausfallschritt zum Ball (Körper folgt dem Treffpunkt, ~0,1 s)
const W_IK = 30;     // Fuß-IK beim Ballkontakt: Versatz zum Ball über eine Feder (Dribbel-Kontakte folgen im 0,3-s-Takt) …
const IK_MAX = 0.35; // … und höchstens 0,35 m weit: weiter in 2–3 Bildern zum Ball zu greifen ist selbst ein Sprung
const IK_MAX_SPEZIAL = 1.0; // W1712
const IK_MAX_LUFT = 0.6; // n11: Luftball (Volley, Fallrückzieher, Salto-Hacke) – die Pose bringt das Bein nur grob hin
const IKZ = [0, 0, 0];
// W1 (Peter 02.12.): Nachstellschritt des Torwarts – Anteil des Zyklus je Schwungbein (Rest: beide Füße am Boden), Phase der
// geschlossenen Stellung (Start), engster Knöchelabstand quer, Hub des Schwungfußes und längster Querweg je Zyklus (alle × Beinlänge;
// schneller wird dann nur die Schrittfolge – breiter als ~1,2 Beinlängen steht kein Torwart), Körper tiefer um (SS_TIEF + SS_WIPP ×
// Spreizung) × Querweg (Knie bleiben gebeugt, im weiten Stand am tiefsten)
const SS_Q = 0.4, SS_RUHE = 0.9, SS_ENG = 0.42, SS_HUB = 0.2, SS_SMAX = 0.7, SS_TIEF = 0.16, SS_WIPP = 0.15;
const ss01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Spreizung der Füße im Nachstellschritt bei Phase u: 0 = engste Stellung, 1 = weiteste (Führungsfuß eben aufgesetzt)
const ssSpreiz = (u) => (u < SS_Q ? ease(u / SS_Q) : u < 2 * SS_Q ? 1 - ease((u - SS_Q) / SS_Q) : 0);
// Sicherheitsnetz (Inertialisierung, n5 im Spiel aus – kostet am Handy-Profil ~1 fps quer, ?traeg=1 schaltet es zu; Node-
// Tests nutzen es weiter): springt ein Knochen (lokale Drehung) in einem Bild weiter als TR_GRENZE rad je 1/60 s
// bzw. der Körperschwerpunkt (Neigungs-Gruppe) weiter als TR_WEG m, hält die Figur die alte Pose als Versatz und baut ihn mit TR_TAU s ab – egal, welche
// Schicht gesprungen ist (Technik, Tormann-Rolle, IK an/aus). Echte schnelle Bewegungen bleiben darunter. Läuft nur in Bildern
// mit prozeduralen Schichten und im ersten Bild danach (reine Clips sind durch die geglätteten Gewichte schon stetig).
// Nur Beine (+ Neigungs-Gruppe): dort entstehen die großen Sprünge (Schuss, Technik, IK); Rumpf und Arme folgen ohnehin
// geglätteten Schichten – das halbiert die Kosten des Netzes (am Handy ~0,15 ms je Bild für 6 Figuren gespart)
const TR_KNOCHEN = ['Bip01_L_Thigh', 'Bip01_L_Calf', 'Bip01_L_Foot', 'Bip01_R_Thigh', 'Bip01_R_Calf', 'Bip01_R_Foot'];
const TR_GRENZE = 0.45, TR_WEG = 0.08, TR_TAU = 0.04;
const _qi = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _va = new THREE.Vector3();
const GLOVE_GRAU = new THREE.Color(0x5f625a); // n7 E1: Handschuhe eines müden Tormanns
const TECH_WERTE = ['twist2', 'pitch', 'roll', 'drop', 'thigh', 'calf', 'twist', 'thigh2', 'calf2', 'arms', 'nod', 'spreiz', 'hop',
  'yaw', 'ldreh', 'armK', 'armA', 'armS', 'abd', 'abd2']; // W1712: Körper um die Hochachse/Längsachse, Arme einzeln/seitlich, Bein seitlich
const WINKEL_WERTE = new Set(['pitch', 'roll', 'yaw', 'ldreh']);
const ACHSE_Y = new THREE.Vector3(0, 1, 0);
const KERN = new Set([...LOCO, 'idle', 'crouch']);
const _bwA = new THREE.Quaternion(), _bwB = new THREE.Quaternion(), _bwC = new THREE.Quaternion();
const BW_RUECKEN = ['Bip01_Spine1', 'Bip01_Spine2']; // Peter 01.01.2027: geschmeidig() – ohne Bip01_Spine, daran hängen die Oberschenkel
const BW_KNOCHEN = [...BW_RUECKEN.map((n) => [n, 1.4, 0.3]), ...['L', 'R'].flatMap((s) => [[`Bip01_${s}_Clavicle`, 0.4, 0.28], [`Bip01_${s}_UpperArm`, 0.6, 0.85], [`Bip01_${s}_Forearm`, 0.2, 0.8]])]; // Knochen, Verstärkung, bis zu diesem Ausschlag (rad): Tiere, die schon viel schwingen (Pinguin), bekommen nichts dazu
// Knochennamen je Seite (statt je Bild per Zeichenkette zusammengesetzt)
const BN = Object.fromEntries(['L', 'R'].map((sd) => [sd, Object.fromEntries(['Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm'].map((k) => [k, `Bip01_${sd}_${k}`]))]));

// n4 (Audit #7): KTX2-Texturen, wenn tools/build_ktx2_avatars.mjs sie erzeugt hat (avatar_ktx2.js) und nicht ?ktx=0 –
// KTX2Loader mit detectSupport (ETC2/ASTC/BC je Gerät), bei Fehlern je Figur Rückfall auf die WebP-Fassung.
async function ktx2Lader(renderer) {
  const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js');
  return new KTX2Loader().setTranscoderPath('lib/three/addons/libs/basis/').detectSupport(renderer);
}
export async function loadAvatarAssets(onProgress = () => {}, opts = {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const satz = SAETZE[opts.satz] ? opts.satz : 'menschen';
  const names = [...new Set((SAETZE[satz].roster4 || SAETZE[satz].roster).flat())]; // (Peter 02.12.: alle acht Tiere, 4 gegen 4 ist im Menü wählbar)
  const pfad = (n) => `${opts.ordner || figurOrdner(satz, opts.tierform, n)}/${n}.glb`; // (09.12.: ?tierform=3 = Figuren bis 0.16.x; opts.ordner nur für den Prüfstand)
  let ktx = null;
  if (KTX2_AVATARE && opts.ktx !== false && opts.renderer) { try { ktx = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(await ktx2Lader(opts.renderer)); } catch (e) { ktx = null; } }
  const ladeFigur = (n) => (ktx && KTX2_AVATARE[n] ? ktx.loadAsync(KTX2_AVATARE[n]).then((g) => ((g.userData.ktx2 = true), g)).catch(() => loader.loadAsync(pfad(n))) : loader.loadAsync(pfad(n)));
  let done = 0;
  const tick = () => onProgress(++done / (names.length + 2));
  const [anims, meta, avatars] = await Promise.all([
    Promise.all(['m', 'f'].map((s) => loader.loadAsync(`assets/anims/${s}.glb`).then((g) => (tick(), g)))),
    Promise.all(['m', 'f'].map((s) => fetch(`assets/anims/${s}.json`).then((r) => r.json()))),
    Promise.all(names.map((n) => ladeFigur(n).then((g) => (tick(), [n, g])))),
  ]);
  const A = { avatars: Object.fromEntries(avatars), clips: {}, meta: { m: meta[0], f: meta[1] }, phase: {}, satz, roster: SAETZE[satz].roster, roster4: SAETZE[satz].roster4 || null };
  if (satz === 'kuscheltiere') for (const g of Object.values(A.avatars)) plueschMaterial(g.scene, opts);
  A.ktx2 = avatars.filter(([, g]) => g.userData.ktx2).length;
  ['m', 'f'].forEach((s, i) => { A.clips[s] = Object.fromEntries(anims[i].animations.map((c) => [c.name, c])); });
  // Phase der Laufzyklen einmal je Geschlecht messen: Zeitpunkt, an dem der linke Fuß am weitesten vorn ist
  for (const s of ['m', 'f']) {
    const name = names.find((n) => sexOf(n) === s);
    const model = SkeletonUtils.clone(A.avatars[name].scene);
    const mixer = new THREE.AnimationMixer(model);
    const bones = boneMap(model);
    A.phase[s] = {};
    for (const c of LOCO) {
      const clip = A.clips[s][c];
      const act = mixer.clipAction(clip); act.play();
      let best = -1e9, bt = 0;
      for (let k = 0; k < 40; k++) {
        const t = clip.duration * k / 40;
        mixer.setTime(t); model.updateMatrixWorld(true);
        bones.Bip01_L_Foot.getWorldPosition(_v); bones.Bip01_Pelvis.getWorldPosition(_w);
        const fwd = _v.z - _w.z; // Modell blickt in +z
        if (fwd > best) { best = fwd; bt = k / 40; }
      }
      A.phase[s][c] = bt;
      act.stop();
    }
  }
  return A;
}

// n9 Plüsch: ein gemeinsames Material für alle Kuscheltiere (1 Shader). Farben stecken in den Punkten (build_kuscheltiere.mjs):
// color.rgb = Stoff außen, color.a = Plüsch-Anteil (+0,5 = Naht an der Fleck-Kante), _innen.rgb = Farbe des aufgenähten
// Flecks (Wurzel-kodiert), _innen.a = Abstand zur Fleck-Kante (±5 cm). Im Shader: scharfe Kante + dunkle Nahtrille, Fell-
// Struktur (kleine Normalen-Kachel, dreiachsig im Ruhe-Raum, nur ab Stufe mittel), samtiger Randschimmer (Sheen-Näherung:
// heller am Umriss, in der Mitte etwas matter) und glänzende Knopfaugen (Plüsch-Anteil 0 → glatt).
const RUSS_GLSL = `uniform vec2 uRuss; float ruH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float ruN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ruH(i), ruH(i + vec3(1, 0, 0)), f.x), mix(ruH(i + vec3(0, 1, 0)), ruH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ruH(i + vec3(0, 0, 1)), ruH(i + vec3(1, 0, 1)), f.x), mix(ruH(i + vec3(0, 1, 1)), ruH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float ruW = 0.0, ruG = 0.0;
  void ruRechne(vec3 m) { if (uRuss.x < 0.005) return; float n = 0.5 * ruN(m * 4.5) + 0.3 * ruN(m * 13.0) + 0.2 * ruN(m * 41.0), s = 1.0 - 0.95 * uRuss.x; ruW = smoothstep(s - 0.42, s + 0.2, n); float k = 4.0 * ruW * (1.0 - ruW); ruG = uRuss.y * k * k * k * smoothstep(0.5, 0.75, ruN(m * 34.0)); }`; // Rußflecken: Anteil, glimmender Rand
// Fell umfärben (src/aussehen.js): nur der Grundton uHaupt der Tierart wechselt, Schattierung bleibt; Bauch, Schnauze, Flecken nicht
const FARB_GLSL = `uniform vec4 uFarbe; uniform vec3 uHaupt; const vec3 PLL = vec3(0.2126, 0.7152, 0.0722);
uniform vec4 uMuster; uniform vec3 uMusF; uniform vec3 uVers; float plMus = 0.0;
  // Fellmuster (Peter 02.01.2027): q = Ruhepose in Metern (y oben, x seitlich). 1 Streifen, 2 Tupfen, 3 Socken, 4 Flecken, 5 Verlauf
  void plMuster(vec3 q) { if (uMuster.x < 0.5) return; vec3 s = q + uMuster.y; float n = ruN(s * 9.0);
    if (uMuster.x < 1.5) plMus = smoothstep(0.1, 0.42, sin((q.y * 52.0 + abs(q.x) * 34.0) + n * 5.0));
    else if (uMuster.x < 2.5) { vec3 g = s * 11.0, z = floor(g); float d = 1.0; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { vec3 o = vec3(float(a), float(b), float(c)), h = z + o; d = min(d, length(o + 0.25 + 0.5 * vec3(ruH(h), ruH(h + 7.1), ruH(h + 3.7)) - fract(g))); } plMus = 1.0 - smoothstep(0.3, 0.38, d); }
    else if (uMuster.x < 3.5) plMus = max(1.0 - smoothstep(0.17, 0.2, q.y + 0.03 * n), smoothstep(0.33, 0.36, abs(q.x) + 0.03 * n) * (1.0 - smoothstep(0.85, 0.9, q.y)));
    else if (uMuster.x < 4.5) plMus = smoothstep(0.53, 0.57, ruN(s * 5.0));
    else plMus = smoothstep(0.35, 1.25, q.y + 0.12 * (n - 0.5)); plMus *= uMuster.z; }
  vec3 plUm(vec3 c) { if (uFarbe.a < 0.5 && uMuster.x < 0.5) return c; float w = 1.0 - smoothstep(0.17, 0.33, distance(sqrt(max(c, 0.0)), sqrt(uHaupt))), h = clamp(dot(c, PLL) / max(dot(uHaupt, PLL), 0.004), 0.45, 1.5); vec3 f = uFarbe.a < 0.5 ? c : uFarbe.rgb * h; return mix(c, mix(f, uMusF * h, plMus), w); }`;
// Werte je Figur, von Haut, Fell und Leibchen gemeinsam benutzt
const lookWerte = () => ({ uMuster: { value: new THREE.Vector4(0, 0, 1, 0) }, uMusF: { value: new THREE.Vector3(1, 1, 1) }, uVers: { value: new THREE.Vector3() }, uFarbe: { value: new THREE.Vector4(1, 1, 1, 0) }, uHaupt: { value: new THREE.Vector3(1, 1, 1) }, uAuge: { value: new THREE.Vector2(-1, -1) }, uAugF: { value: new THREE.Vector4(0, 0, 0, 0) }, uRuss: { value: new THREE.Vector2(0, 0) }, uRussLeib: { value: new THREE.Vector2(0, 0) }, uMass: { value: 1 } });
let _plMat = null, _fellTex = null;
function fellTextur() { // Fasern als Höhenfeld → Normalen (RG) + Helligkeit (B), kachelbar
  if (_fellTex) return _fellTex;
  const N = 64, hgt = new Float32Array(N * N);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let f = 0; f < 900; f++) { // kurze, leicht gebogene Fasern
    let x = rnd() * N, y = rnd() * N, a = rnd() * 6.283; const h = 0.4 + rnd() * 0.6, l = 3 + rnd() * 5;
    for (let t = 0; t < l; t += 0.5) { const i = ((Math.floor(x) % N) + N) % N, j = ((Math.floor(y) % N) + N) % N; hgt[j * N + i] = Math.max(hgt[j * N + i], h * (1 - t / l * 0.5)); x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5; a += (rnd() - 0.5) * 0.4; }
  }
  const data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const H = (u, v) => hgt[((v + N) % N) * N + ((u + N) % N)];
    const dx = (H(i + 1, j) - H(i - 1, j)) * 1.6, dy = (H(i, j + 1) - H(i, j - 1)) * 1.6;
    const k = (j * N + i) * 4;
    data[k] = Math.round((0.5 - dx * 0.5) * 255); data[k + 1] = Math.round((0.5 - dy * 0.5) * 255); data[k + 2] = Math.round(H(i, j) * 255); data[k + 3] = 255;
  }
  _fellTex = new THREE.DataTexture(data, N, N);
  _fellTex.wrapS = _fellTex.wrapT = THREE.RepeatWrapping; _fellTex.magFilter = THREE.LinearFilter; _fellTex.minFilter = THREE.LinearMipmapLinearFilter;
  _fellTex.generateMipmaps = true; _fellTex.needsUpdate = true;
  return _fellTex;
}
export function plueschMaterial(scene, opts = {}) {
  if (!_plMat) _plMat = plueschNeu(opts, lookWerte());
  scene.traverse((o) => { if ((o.isSkinnedMesh || o.isMesh) && o.material.name !== 'leibchen') o.material = _plMat; });
}
function plueschNeu(opts, look) { // je Figur ein eigenes Material mit eigenen Werten (derselbe Shader, wird nur einmal übersetzt)
  {
    // Stufe 5: kurz geschorenes Fell um Augen und Mund (0,15) bleibt matter Plüsch, nur echte Knopfteile (0) glänzen
    const billig = !!opts.billig, kurz = !((opts.tierform ?? 5) < 5);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, name: 'plush_body' });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uFell = { value: fellTextur() }; Object.assign(sh.uniforms, look);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _innen; varying vec4 vInnen; varying vec3 vRest; varying vec3 vRestN; varying float vFa; varying float vAuge; uniform vec2 uAuge;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInnen = _innen; vRest = position; vRestN = normal; vAuge = dot(skinWeight, vec4(lessThan(abs(skinIndex - uAuge.x), vec4(0.5))) + vec4(lessThan(abs(skinIndex - uAuge.y), vec4(0.5)))); vFa = clamp((color.a - 0.5 * step(0.475, color.a)) / 0.45, 0.0, 1.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          uniform sampler2D uFell; varying vec4 vInnen; varying vec3 vRest; varying vec3 vRestN; varying float vFa; varying float vAuge; uniform vec4 uAugF; uniform float uMass; float plFell;
${RUSS_GLSL}
${FARB_GLSL}`)
        .replace('#include <color_fragment>', `
          float plA = vColor.a; float plNaht = step(0.475, plA); plFell = ${kurz ? 'smoothstep(0.02, 0.14, vFa)' : 'clamp((plA - 0.5 * plNaht) / 0.45, 0.0, 1.0)'};
          ${kurz ? 'float plRuhe = mix(0.15, 1.0, smoothstep(0.2, 0.75, vFa));' : ''} // geschorene Stellen ohne Faserstriche
          float plD = (vInnen.a - 0.5) * 0.1;                   // Abstand zur Fleck-Kante in m
          float plW = fwidth(plD) + 1e-5;
          vec3 plCol = mix(vColor.rgb, vInnen.rgb * vInnen.rgb, 1.0 - smoothstep(-plW, plW, plD));
          plMuster(vRest * uMass + uVers); plCol = plUm(plCol); ruRechne(vRest * uMass); if (uAugF.a > 0.5 && vAuge > 0.5 && dot(plCol, PLL) < 0.2) plCol = uAugF.rgb; // Knopfaugen: dunkler Ton, Glanzpunkt bleibt weiß
          float plLinie = plNaht * (1.0 - smoothstep(0.0009, 0.0009 + plW * 1.5, abs(plD)));
          plCol *= 1.0 - 0.5 * plLinie;
          ${billig ? '' : `vec3 plB = abs(vRestN); plB = plB * plB; plB = plB * plB; plB /= dot(plB, vec3(1.0));
          vec3 plP = vRest * 22.0;
          vec4 plX = texture2D(uFell, plP.zy), plY = texture2D(uFell, plP.xz), plZ = texture2D(uFell, plP.xy);
          float plH = plX.b * plB.x + plY.b * plB.y + plZ.b * plB.z;
          plCol *= mix(1.0, 0.86 + 0.26 * plH, plFell${kurz ? ' * plRuhe' : ''});`}
          plCol = mix(plCol, vec3(0.016, 0.0145, 0.0135), 0.94 * ruW * plFell);
          diffuseColor.rgb *= plCol;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.6, 0.32, 0.03) * ruG * plFell;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.16, 1.0, plFell);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          ${billig ? '' : `{ vec2 plN = (plX.rg * plB.x + plY.rg * plB.y + plZ.rg * plB.z) * 2.0 - 1.0;
            vec3 plT = normalize(cross(normal, vec3(0.0, 1.0, 0.13)));
            normal = normalize(normal + plFell${kurz ? ' * plRuhe' : ''} * 0.35 * (plT * plN.x + cross(normal, plT) * plN.y)); }`}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          { float plV = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
            float plRand = pow(1.0 - plV, 2.4);
            vec3 plIrr = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.03));
            vec3 plSheen = mix(diffuseColor.rgb, vec3(1.0), 0.45);
            reflectedLight.directDiffuse *= mix(1.0, 0.86 + 0.14 * plRand, plFell);
            reflectedLight.indirectDiffuse += plFell * plRand * 0.5 * plSheen * min(plIrr, vec3(4.0)) * 0.6; }`);
    };
    mat.customProgramCacheKey = () => 'plueschA' + (billig ? '0' : '1') + (kurz ? 'k' : '');
    mat.userData.opts = opts; return mat;
  }
}

// Peter 23.12.: echtes Fell – dieselbe Haut n-mal leicht nach außen versetzt (ein Draw-Call je Figur, gl_InstanceID = Schicht), jede Schicht
// zeigt nur die Härchen, die so lang sind. Nur nahe Figuren (main.js fellStufe); ?fell=0 = aus
export const FELL_LAENGE = 0.056; // Peter 25.12. („noch plüschiger / fransiger“); 0.26: 0,03, 0.25: 0,017
let _haarTex = null;
function haarTextur() { // 32 × 32 Härchen je Kachel: Höhe fällt vom Mittelpunkt nach außen
  if (_haarTex) return _haarTex;
  const Z = 32, N = 128, q = N / Z, d = new Uint8Array(N * N * 4); let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) {
    const cx = (i + 0.25 + rnd() * 0.5) * q, cy = (j + 0.25 + rnd() * 0.5) * q, h = 0.45 + 0.55 * rnd(), r = q * 0.72;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const a = 1 - ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2) / (r * r); if (a <= 0) continue;
      const k = (((y + N) % N) * N + ((x + N) % N)) * 4, v = Math.round(255 * h * Math.sqrt(a)); if (v > d[k]) { d[k] = v; d[k + 1] = Math.round(255 * rnd()); }
    }
  }
  _haarTex = new THREE.DataTexture(d, N, N); _haarTex.wrapS = _haarTex.wrapT = THREE.RepeatWrapping; _haarTex.magFilter = THREE.LinearFilter;
  _haarTex.minFilter = THREE.LinearMipmapLinearFilter; _haarTex.generateMipmaps = true; _haarTex.needsUpdate = true;
  return _haarTex;
}
function fellMaterial(S, look) { // S = Meter je Einheit der (quantisierten) Punkte; je Figur ein eigenes, sonst hätten zwei Pinguine dieselbe Farbe (Shader wird geteilt)
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, name: 'plush_fell' }), uN = { value: 6 }, uH = { value: 1.9 }, uW = { value: 0 }, uHand = { value: new THREE.Vector3(-1, -1, 0) }; // uH: Härchen so hell wie die Haut darunter (gemessen 24.12.: ohne Ausgleich ein Drittel dunkler)
  mat.userData.uN = uN; mat.userData.uH = uH; mat.userData.uW = uW; mat.userData.uHand = uHand;
  mat.alphaToCoverage = true; // Härchen mit weicher Kante statt ausgefranster Pixel (Kino-Look und Canvas glätten mehrfach)
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, look, { uHaar: { value: haarTextur() }, uL: { value: FELL_LAENGE / S }, uS: { value: S }, uN, uH, uW, uHand });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _innen; varying vec4 vInnen; varying vec3 vRest; varying vec3 vRestN; varying float vT; varying float vFa; uniform float uL; uniform float uN; uniform float uW; uniform vec3 uHand; uniform vec2 uRuss;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vInnen = _innen; vRest = position; vRestN = normal; vT = (float(gl_InstanceID) + 1.0) / uN;
        { float fa = clamp((color.a - 0.5 * step(0.475, color.a)) / 0.45, 0.0, 1.0); fa = clamp((fa - 0.17) / 0.83, 0.0, 1.0); 
          vec4 ha = vec4(lessThan(abs(skinIndex - uHand.x), vec4(0.5))) + vec4(lessThan(abs(skinIndex - uHand.y), vec4(0.5)));
          fa *= 1.0 - uHand.z * smoothstep(0.05, 0.5, dot(skinWeight, ha)); // unter den Tormann-Handschuhen kein Fell
          vFa = fa; fa *= 1.0 - 0.4 * uRuss.x; transformed += normal * uL * mix(0.65, 1.0, smoothstep(0.45, 0.95, fa)) * (1.0 + 0.4 * uW) * vT * fa; } // Gesicht und Trikotrand so kurz wie bisher`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        mvPosition.xyz += (viewMatrix * vec4(0.0, -${(FELL_LAENGE * 0.45).toFixed(4)}, 0.0, 0.0)).xyz * vT * vT * vFa; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHaar; uniform float uS; uniform float uH; uniform float uW; varying vec4 vInnen; varying vec3 vRest; varying vec3 vRestN; varying float vT; varying float vFa;\n' + RUSS_GLSL + '\n' + FARB_GLSL)
      .replace('#include <color_fragment>', `
        float plFell = vFa; // je Eckpunkt entschlüsselt: zwischen Naht- und Nicht-Naht-Punkten ergäbe vColor.a falsche Längen
        if (plFell < 0.01) discard;
        vec3 plB = abs(vRestN), plP = vRest * uS * 6.6;
        vec2 plU = plB.x > plB.y && plB.x > plB.z ? plP.zy : plB.y > plB.z ? plP.xz : plP.xy;
        plU += 0.022 * vT * vT * sin(plP.yz * 9.0 + plP.zx * 5.0);                    // Spitzen leicht gewellt
        vec4 plHa = texture2D(uHaar, plU); float plBu = texture2D(uHaar, plU * 0.21 + 0.37).r; // Büschel: grobe Kuppen
        // von Weitem grobe Büschel statt feiner Härchen (die wären dort kleiner als ein Pixel und flimmerten)
        float plHo = uW > 0.99 ? 0.0 : plHa.r * (0.42 + 0.95 * plBu);
        if (uW > 0.01) plHo = mix(plHo, 0.25 + 0.95 * texture2D(uHaar, plU * 0.42 + 0.11).r, uW);
        plHo -= vT + 0.55 * (1.0 - smoothstep(0.0, 0.55, plFell));
        float plAl = clamp(plHo / max(fwidth(plHo), 0.02) + 0.5, 0.0, 1.0); if (plAl < 0.25) discard; diffuseColor.a = plAl; // läuft um Augen und Mund weich aus: kürzer und schütterer
        float plD = (vInnen.a - 0.5) * 0.1; float plW = fwidth(plD) + 1e-5;
        vec3 plCol = mix(vColor.rgb, vInnen.rgb * vInnen.rgb, 1.0 - smoothstep(-plW, plW, plD));
        plMuster(vRest * uS + uVers); plCol = plUm(plCol); ruRechne(vRest * uS); plCol = mix(plCol, vec3(0.016, 0.0145, 0.0135) * (1.0 + 1.2 * vT), 0.94 * ruW);
        diffuseColor.rgb *= plCol * uH * mix(1.0, mix(0.7, 1.16, vT) * (0.86 + 0.2 * plBu), smoothstep(0.1, 0.7, plFell)) * (0.93 + 0.14 * plHa.g);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.8, 0.36, 0.03) * ruG * vT;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float plV = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          vec3 plIrr = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.03));
          reflectedLight.indirectDiffuse += plV * plV * vT * 0.32 * mix(diffuseColor.rgb, vec3(1.0), 0.4) * min(plIrr, vec3(4.0)); }`);
  };
  mat.customProgramCacheKey = () => 'plueschFellA';
  return mat;
}
const massstab = (body) => { // Meter je Einheit der (quantisierten) Punkte
  const p = body.geometry.attributes.position; let top = body; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const pt = (i) => body.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(body.matrixWorld), a = pt(0); let far = 0, ib = 0;
  for (let i = 1; i < p.count; i += 7) { const d = pt(i).distanceTo(a); if (d > far) { far = d; ib = i; } }
  return far / Math.max(1e-6, Math.hypot(p.getX(ib) - p.getX(0), p.getY(ib) - p.getY(0), p.getZ(ib) - p.getZ(0)));
};
const versatz = (body, S) => { const p = body.geometry.attributes.position; return body.getVertexPosition(0, new THREE.Vector3()).applyMatrix4(body.matrixWorld).sub(new THREE.Vector3().fromBufferAttribute(p, 0).multiplyScalar(S)); }; // Ruhepose = Punkt × S + Versatz
const musterSetzen = (L, A) => { const m = (A && A.muster) || 0; L.uMuster.value.set(m, m ? (A.samen % 97) * 0.13 : 0, m === 5 ? 0.9 : 1, 0); if (m) { const c = new THREE.Color(A.musterFarbe); L.uMusF.value.set(c.r, c.g, c.b); } };
const _kopf = new Map();
// Randpunkte der Haut: je Knochen die äußersten Punkte in 14 Richtungen (Ruhepose), einmal je Tierart – für den tiefsten Punkt im Liegen
const _rand = new Map(), _lh = new THREE.Vector3();
function randPunkte(name, body) {
  if (_rand.has(name)) return _rand.get(name);
  const p = body.geometry.attributes.position, si = body.geometry.attributes.skinIndex, sw = body.geometry.attributes.skinWeight, R = [], best = new Map();
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const n = Math.abs(x) + Math.abs(y) + Math.abs(z); if (n === 1 || n === 3) R.push([x, y, z]); }
  for (let i = 0; i < p.count; i++) {
    let b = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, b)) b = k;
    b = si.getComponent(i, b);
    let B = best.get(b); if (!B) best.set(b, B = R.map(() => [-Infinity, -1]));
    for (let r = 0; r < R.length; r++) { const d = p.getX(i) * R[r][0] + p.getY(i) * R[r][1] + p.getZ(i) * R[r][2]; if (d > B[r][0]) B[r] = [d, i]; }
  }
  const I = [...new Set([...best.values()].flat().map((e) => e[1]))]; _rand.set(name, I); return I;
}
function kopfMessen(name, body, bones) { // Kopfform je Tierart einmal in der Ruhepose vermessen; inv: Figuren-Raum → Kopfknochen
  if (_kopf.has(name)) return _kopf.get(name);
  let top = body; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const ih = body.skeleton.bones.indexOf(bones.Bip01_Head), si = body.geometry.attributes.skinIndex, sw = body.geometry.attributes.skinWeight, pts = [];
  for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === ih) w += sw.getComponent(i, k); if (w > 0.6) pts.push(body.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(body.matrixWorld)); }
  const augen = ['Auge_L', 'Auge_R'].map((n) => bones[n] && bones[n].getWorldPosition(new THREE.Vector3())).filter(Boolean);
  const K = { form: pts.length > 20 ? kopfForm(pts, augen) : null, inv: bones.Bip01_Head.matrixWorld.clone().invert() }; _kopf.set(name, K); return K;
}
// Halsumfang je Tierart einmal in der Ruhepose aus dem Rumpf messen, ohne Kopf und Arme (Schal, Halstuch, Fliege). b = Knochen dieser Figur
const _hals = new Map();
function halsMessen(name, body, bones) {
  const b = bones.Bip01_Spine2 || bones.Bip01_Spine1 || bones.Bip01_Neck, K = kopfMessen(name, body, bones); if (!bones.Bip01_Neck || !K.form) return null;
  if (!_hals.has(name)) {
    let top = body; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
    const h = bones.Bip01_Neck.getWorldPosition(new THREE.Vector3()), si = body.geometry.attributes.skinIndex, sw = body.geometry.attributes.skinWeight, p = []; h.y -= 0.02;
    for (let i = 0; i < si.count; i += 2) { let w = 0; for (let k = 0; k < 4; k++) if (/Spine|Neck|Pelvis/.test(body.skeleton.bones[si.getComponent(i, k)].name)) w += sw.getComponent(i, k); if (w < 0.6) continue; const q = body.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(body.matrixWorld); if (Math.abs(q.y - h.y) < 0.06) p.push(q.sub(h)); }
    const r = (w) => { const d = [Math.sin(w), Math.cos(w)], l = p.filter((q) => q.x * d[0] + q.z * d[1] > 0.85 * Math.hypot(q.x, q.z)).map((q) => Math.hypot(q.x, q.z)); return Math.min(K.form.R * 0.95, Math.max(K.form.R * 0.45, ...l) + 0.012); };
    _hals.set(name, { h, r, dick: K.form.R * 0.17, inv: b.matrixWorld.clone().invert() });
  }
  return { ..._hals.get(name), b };
}
// Zuschauer (31.12.2026): einen frischen Klon wie einen Spieler einfärben und frisieren, dazu Fanartikel. A = aussehen(…) oder null,
// kleid = [Hut, Schal, Leibchen, Hand]. Gibt zurück, was nach dem Zeichnen weg muss.
export function fanAnziehen(model, name, A, kleid = []) {
  const weg = []; let body = null, leib = null; model.updateMatrixWorld(true);
  model.traverse((o) => { if (o.isSkinnedMesh) { if (o.material.name === 'leibchen') leib = o; else if (!body || /body/.test(o.material.name)) body = o; } });
  if (!body || !body.material.userData.opts) return weg;
  const bones = boneMap(model), ix = (n) => body.skeleton.bones.findIndex((b) => b.name === n), c = new THREE.Color(), L = lookWerte(), K = kopfMessen(name, body, bones), kopf = bones.Bip01_Head;
  const [hut, schal, trikot, hand] = kleid, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, name: 'haar' }); weg.push(mat);
  const an = (g, bone, inv) => { if (!g) return; const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.matrix.copy(inv); m.frustumCulled = false; bone.add(m); weg.push(g); }, inv = (b) => b.matrixWorld.clone().invert();
  const pt = (i) => body.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(body.matrixWorld), ort = (b) => b.getWorldPosition(new THREE.Vector3());
  if (A) {
    body.material = plueschNeu(body.material.userData.opts, L); weg.push(body.material); L.uMass.value = massstab(body); L.uVers.value.copy(versatz(body, L.uMass.value)); musterSetzen(L, A); L.uHaupt.value.copy(hauptFarbe(name, body)); L.uAuge.value.set(ix('Auge_L'), ix('Auge_R'));
    if (A.fell != null) { c.setHex(A.fell); L.uFarbe.value.set(c.r, c.g, c.b, 1); } c.setHex(A.auge); L.uAugF.value.set(c.r, c.g, c.b, 1);
    if (K.form) an(haarNetz(K.form, A), kopf, K.inv);
  }
  if (hut && K.form) an(hutNetz(K.form, hut), kopf, K.inv);
  if (schal) { const H = halsMessen(name, body, bones); if (H) an(schalNetz(H.h, H.r, H.dick), H.b, H.inv); }
  if (trikot && leib) { leib.visible = true; leib.material = new THREE.MeshStandardMaterial({ color: SCHLUESSEL, roughness: 1, metalness: 0, name: 'leibchen' }); weg.push(leib.material); }
  if (hand && bones.Bip01_R_Hand) { const b = bones.Bip01_R_Hand, p = ort(b), d = p.clone().sub(ort(bones.Bip01_R_Forearm)).normalize(); an(handNetz(p.clone().addScaledVector(d, 0.06), d, 0.12), b, inv(b)); }
  return weg;
}
// Peter 02.01.2027 („Bitte Leibchen reparieren“): Haut tief unter dem Stoff wird nicht gezeichnet, nahe am Rand ohne Fell; neben den Öffnungen läuft das lange Fell
// weich aus, statt über den Saum zu hängen. Einmal je Tierart in der Ruhepose, eigene Kopie der Punkte (die Zuschauer tragen teils kein Leibchen).
const _unter = new WeakMap(); export const UNTER = { rand: 0.02, an: true };
function unterLeibchen(name, body, leib) {
  if (_unter.has(body.geometry)) return _unter.get(body.geometry); // je Körpernetz, nicht je Name
  let top = body; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const g0 = body.geometry, p = g0.attributes.position, no = g0.attributes.normal, c = g0.attributes.color, n = p.count, lg = leib.geometry, ra = lg.attributes._rand, Z = 0.05;
  const gitter = new Map(), key = (x, y, z) => Math.floor(x / Z) * 73856093 ^ Math.floor(y / Z) * 19349663 ^ Math.floor(z / Z) * 83492791, rand = [], v = new THREE.Vector3();
  for (let i = 0; i < lg.attributes.position.count; i++) { leib.getVertexPosition(i, v).applyMatrix4(leib.matrixWorld); const q = [v.x, v.y, v.z]; if (ra && ra.getX(i) > 0.25) { rand.push(q); continue; } const k = key(v.x, v.y, v.z); if (!gitter.has(k)) gitter.set(k, []); gitter.get(k).push(q); }
  const bedeckt = new Uint8Array(n), tief = new Uint8Array(n), C = new Float32Array(n * 4), weich = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) {
    body.getVertexPosition(i, v).applyMatrix4(body.matrixWorld); const x = v.x, y = v.y, z = v.z; v.set(no.getX(i), no.getY(i), no.getZ(i)).normalize();
    let drin = false, dr = 9;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) for (const q of gitter.get(key(x + a * Z, y + b * Z, z + e * Z)) || []) { // Stoff liegt außen davor?
      const X = q[0] - x, Y = q[1] - y, W = q[2] - z, l = X * v.x + Y * v.y + W * v.z, d2 = X * X + Y * Y + W * W; if (l > -0.004 && l < 0.05 && d2 - l * l < 0.0012) drin = true; }
    for (const q of rand) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < dr) dr = d; } dr = Math.sqrt(dr); tief[i] = drin && dr > UNTER.rand ? 1 : 0;
    bedeckt[i] = drin && dr > 0.012 ? 1 : 0;
    const al = c.getW(i), naht = al >= 0.475 ? 0.5 : 0, lang = (al - naht) / 0.45, kurz = drin ? 0 : lang > 0.2 ? 0.2 + (lang - 0.2) * weich(0.01, 0.07, dr) : lang;
    C[i * 4] = c.getX(i); C[i * 4 + 1] = c.getY(i); C[i * 4 + 2] = c.getZ(i); C[i * 4 + 3] = naht + 0.45 * Math.min(lang, kurz);
  }
  const g = new THREE.BufferGeometry(), I = []; for (let t = 0; t < g0.index.count; t += 3) { const a = g0.index.getX(t), b = g0.index.getX(t + 1), e = g0.index.getX(t + 2); if (!(tief[a] && tief[b] && tief[e])) I.push(a, b, e); } // tief unter dem Stoff wird gar nichts gezeichnet
  g.setIndex(I); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]);
  g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.boundingSphere = g0.boundingSphere; g.boundingBox = g0.boundingBox; g.userData.bedeckt = bedeckt; _unter.set(g0, g); return g;
}
const _haupt = new Map();
function hauptFarbe(name, body) { // häufigste Fellfarbe der Tierart (linear)
  if (_haupt.has(name)) return _haupt.get(name);
  const c = body.geometry.attributes.color, topf = new Map();
  for (let i = 0; i < c.count; i++) { const a = c.getW(i), fell = (a - (a >= 0.475 ? 0.5 : 0)) / 0.45; if (fell < 0.5) continue; const q = [c.getX(i), c.getY(i), c.getZ(i)], k = q.map((x) => Math.round(Math.sqrt(x) * 9)).join(); const t = topf.get(k) || [0, 0, 0, 0]; t[0]++; q.forEach((x, j) => { t[j + 1] += x; }); topf.set(k, t); }
  const b = [...topf.values()].sort((x, y) => y[0] - x[0])[0] || [1, 1, 1, 1], v = new THREE.Vector3(b[1] / b[0], b[2] / b[0], b[3] / b[0]); _haupt.set(name, v); return v;
}
function fellHuelle(body, look) {
  const g0 = body.geometry, p = g0.attributes.position; if (!g0.attributes._innen) return null;
  let top = body; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const pt = (i) => body.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(body.matrixWorld), a = pt(0); let far = 0, ib = 0;
  for (let i = 1; i < p.count; i += 7) { const d = pt(i).distanceTo(a); if (d > far) { far = d; ib = i; } }
  const S = far / Math.max(1e-6, Math.hypot(p.getX(ib) - p.getX(0), p.getY(ib) - p.getY(0), p.getZ(ib) - p.getZ(0)));
  const g = new THREE.InstancedBufferGeometry(); g.index = g0.index; for (const n in g0.attributes) g.setAttribute(n, g0.attributes[n]);
  g.instanceCount = 6;
  const m = new THREE.SkinnedMesh(g, fellMaterial(look.uMass.value || S, look)); m.name = 'fell'; m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale);
  m.bind(body.skeleton, body.bindMatrix); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = body.receiveShadow; m.visible = false; m.raycast = () => {};
  return m;
}

export function sexOf(name) { return KUSCHELTIERE[name] || (/Female/.test(name) ? 'f' : 'm'); }
function boneMap(root) { const b = {}; root.traverse((o) => { if (o.isBone) b[o.name] = o; }); return b; }

// Trainingsleibchen aus dem Körpermesh: Dreiecke mit überwiegend Rumpf-Gewichten, 2 cm entlang der Normalen.
// Deko: num = Rückennummer (zylindrische Koordinaten um den Rumpf, Rücken = −z in der Ruhepose)
function makeBib(body, color, num = 0, fertig = null) {
  if (fertig) return bibAusFertig(fertig, color, num);
  const geo = body.geometry, pos = geo.attributes.position, nrm = geo.attributes.normal;
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, bones = body.skeleton.bones;
  const n = pos.count;
  // Ruhepose (frischer Klon, noch nicht animiert): Welt-Positionen für Maßstab und Zuschnitt. Achtung: nicht
  // skeleton.pose() aufrufen – die Entquantisierung steckt in den inversen Bind-Matrizen und landete sonst als
  // Skalierung in den Knochen (Figur schrumpft auf Zentimeter).
  let top = body; while (top.parent) top = top.parent;
  top.updateMatrixWorld(true);
  const world = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { body.getVertexPosition(i, _v).applyMatrix4(body.matrixWorld); world[i * 3] = _v.x; world[i * 3 + 1] = _v.y; world[i * 3 + 2] = _v.z; }
  let ia = 0, ib = 0, far = 0;
  for (let i = 1; i < n; i += 7) { const d = Math.hypot(world[i * 3] - world[0], world[i * 3 + 1] - world[1], world[i * 3 + 2] - world[2]); if (d > far) { far = d; ib = i; } }
  const qd = Math.hypot(pos.getX(ib) - pos.getX(ia), pos.getY(ib) - pos.getY(ia), pos.getZ(ib) - pos.getZ(ia));
  const S = far / Math.max(qd, 1e-6); // Meter je quantisierter Einheit
  const pelvisY = bones.find((b) => b.name === 'Bip01_Pelvis').getWorldPosition(_w).y;
  const neckY = bones.find((b) => b.name === 'Bip01_Neck').getWorldPosition(_w).y;
  const keep = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let torso = 0, arm = 0, leg = 0, head = 0;
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k); if (!w) continue;
      const nm = bones[si.getComponent(i, k)].name;
      if (TORSO.has(nm)) torso += w;
      else if (/UpperArm|Forearm|Hand|Finger/.test(nm)) arm += w;
      else if (/Thigh|Calf|Foot|Toe/.test(nm)) leg += w;
      else if (/Neck|Head|Ohr|Schwanz/.test(nm)) head += w; // n9: Ohren/Schwanz der Kuscheltiere nie ins Leibchen
    }
    const y = world[i * 3 + 1];
    keep[i] = torso >= 0.62 && arm <= 0.22 && leg <= 0.3 && head <= 0.25 && y > pelvisY - 0.1 && y < neckY - 0.02 ? 1 : 0;
  }
  const idx = geo.index ? geo.index.array : null;
  const tri = [];
  const T = idx ? idx.length : n;
  for (let t = 0; t < T; t += 3) {
    const a = idx ? idx[t] : t, b = idx ? idx[t + 1] : t + 1, c = idx ? idx[t + 2] : t + 2;
    if (keep[a] && keep[b] && keep[c]) tri.push(a, b, c);
  }
  const used = [...new Set(tri)], map = new Map(used.map((v, i) => [v, i]));
  const m = used.length;
  let cxm = 0, czm = 0; for (const i of used) { cxm += world[i * 3]; czm += world[i * 3 + 2]; } cxm /= m || 1; czm /= m || 1;
  const NUM = num ? new Float32Array(m * 2) : null, yNum = (pelvisY + neckY) / 2 + 0.03;
  const P = new Float32Array(m * 3), N = new Float32Array(m * 3), UV = new Float32Array(m * 2), SI = new Uint16Array(m * 4), SW = new Float32Array(m * 4);
  const off = 0.021 / S;
  for (let j = 0; j < m; j++) {
    const i = used[j];
    _v.set(nrm.getX(i), nrm.getY(i), nrm.getZ(i)).normalize();
    const y = world[i * 3 + 1];
    const flare = y < pelvisY + 0.06 ? 1.6 : 1; // unten etwas weiter (lose Stoff-Kante)
    P[j * 3] = pos.getX(i) + _v.x * off * flare; P[j * 3 + 1] = pos.getY(i) + _v.y * off * flare; P[j * 3 + 2] = pos.getZ(i) + _v.z * off * flare;
    N[j * 3] = _v.x; N[j * 3 + 1] = _v.y; N[j * 3 + 2] = _v.z;
    // Stoff-Muster zylindrisch um den Rumpf (Weltmaß, 1 Kachel ≈ 12 cm)
    UV[j * 2] = Math.atan2(world[i * 3], world[i * 3 + 2]) / (2 * Math.PI) * 5.5; UV[j * 2 + 1] = y / 0.12;
    if (NUM) { // Rückennummer: ±0,45 rad um die Rückenmitte, 24 cm hoch
      let th = Math.atan2(world[i * 3] - cxm, world[i * 3 + 2] - czm) - Math.PI; while (th < -Math.PI) th += 2 * Math.PI;
      NUM[j * 2] = 0.5 + th / 0.9; NUM[j * 2 + 1] = (y - (yNum - 0.12)) / 0.24;
    }
    for (let k = 0; k < 4; k++) { SI[j * 4 + k] = si.getComponent(i, k); SW[j * 4 + k] = sw.getComponent(i, k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  g.setIndex(tri.map((v) => map.get(v)));
  if (NUM) g.setAttribute('aNum', new THREE.BufferAttribute(NUM, 2));
  const bib = new THREE.SkinnedMesh(g, bibMaterial(color, num));
  bib.name = 'bib';
  bib.position.copy(body.position); bib.quaternion.copy(body.quaternion); bib.scale.copy(body.scale);
  bib.bind(body.skeleton, body.bindMatrix);
  bib.frustumCulled = false;
  return bib;
}

// n9: Leibchen der Kuscheltiere liegt fertig im GLB (tools/build_kuscheltiere.mjs: Hülle über dem Rumpf mit sauberem Saum) –
// hier nur Stoff-Muster (zylindrisch um den Rumpf) und Rückennummer wie oben
// Rückennummer-Feld am Rücken: Mitte y, Höhe h (m), Breite als Winkel (rad). Bis 0.16.x 26 cm hoch, 5 cm über der Rumpfmitte; Peter
// 09.12. (Rumpf halb so lang): bei kurzem Rumpf (Becken → Hals unter 42 cm) kleiner und tiefer – höchstens 62 % der Rumpflänge,
// Seitenverhältnis bleibt (Breite mit), damit sie unter dem Halsloch und über dem Saum lesbar bleibt.
// Nacharbeit 09.12. (langes Leibchen bis zum Beinansatz): nf = [Mitte über dem Becken, Höhe, Breite] aus den GLB-Extras (Bip01.nummer,
// tools/build_kuscheltiere.mjs) – wieder 26 cm hoch und so breit wie bis 0.16.x, auch zweistellig
export function nummerFeld(pelvisY, neckY, nf = null) {
  if (Array.isArray(nf) && nf.length === 3) return { y: pelvisY + nf[0], h: nf[1], breit: nf[2] };
  const h = Math.min(0.26, 0.62 * (neckY - pelvisY)), k = h / 0.26;
  return { y: (pelvisY + neckY) / 2 + 0.05 * k, h, breit: 1.0 * k };
}
function bibAusFertig(mesh, color, num) {
  const g = mesh.geometry, n = g.attributes.position.count;
  let top = mesh; while (top.parent) top = top.parent;
  top.updateMatrixWorld(true);
  const bones = mesh.skeleton.bones;
  const pelvisY = bones.find((b) => b.name === 'Bip01_Pelvis').getWorldPosition(_w).y;
  const neckY = bones.find((b) => b.name === 'Bip01_Neck').getWorldPosition(_w).y;
  const world = new Float32Array(n * 3);
  let cxm = 0, czm = 0, nm = 0;
  const ra0 = g.attributes._rand; // (Feinschliff 10.12.: Umschlag-Streifen zählen für die Mitte der Rückennummer nicht – wie im Bau)
  for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, _v).applyMatrix4(mesh.matrixWorld); world.set([_v.x, _v.y, _v.z], i * 3); if (!ra0 || ra0.getX(i) <= 0.25) { cxm += _v.x; czm += _v.z; nm++; } }
  cxm /= nm || 1; czm /= nm || 1;
  const UV = new Float32Array(n * 2), NUM = num ? new Float32Array(n * 2) : null, NF = nummerFeld(pelvisY, neckY, (top.getObjectByName('Bip01') || { userData: {} }).userData.nummer);
  // Feinschliff 10.12. (langes Leibchen): Umschlag-Streifen an den Öffnungen (_rand > 0, tools/build_kuscheltiere.mjs) – glatter Stoff
  // (Muster-Zeile ohne Löcher und Querstreifen) und keine Rückennummer
  const ra = g.attributes._rand;
  for (let i = 0; i < n; i++) {
    const x = world[i * 3], y = world[i * 3 + 1], z = world[i * 3 + 2], um = ra && ra.getX(i) > 0.25;
    UV[i * 2] = Math.atan2(x, z) / (2 * Math.PI) * 5.5; UV[i * 2 + 1] = um ? 0.5 : y / 0.12;
    if (NUM) {
      let th = Math.atan2(x - cxm, z - czm) - Math.PI; while (th < -Math.PI) th += 2 * Math.PI;
      // vorn springt der Winkel von +π auf −π – dort y weit außerhalb, sonst zöge die Nummer einen Streifen über die Brust
      NUM[i * 2] = 0.5 + th / NF.breit; NUM[i * 2 + 1] = um || Math.abs(th) > 1.5 ? -5 : (y - (NF.y - NF.h / 2)) / NF.h;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  if (NUM) g.setAttribute('aNum', new THREE.BufferAttribute(NUM, 2));
  mesh.material = bibMaterial(color, num, !!ra);
  mesh.name = 'bib';
  return mesh;
}

// n2-Verschönerung (schoen.js „randlicht“): main.js setzt den Schalter vor dem Laden der Figuren
export const AV_SCHOEN = { randlicht: false };
function bibMaterial(color, num, innenHell = false) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, map: bibTexture(), side: THREE.DoubleSide });
  const rl = AV_SCHOEN.randlicht;
  if (rl && !num) {
    mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', RANDLICHT_GLSL + '\n#include <lights_fragment_begin>'); };
    mat.customProgramCacheKey = () => 'bibRand';
  }
  if (num) {
    const numU = { value: numberTexture(num) }; // n13: Rückennummer zur Laufzeit tauschbar (Zufallsteams), ohne Neukompilieren
    // Wunsch 09.12. (Teamfarben): Helligkeit der Nummer je Leibchenfarbe (teamfarben.js nummer: weiß, auf Gelb/Weiß dunkel)
    const numF = { value: 0.92 };
    mat.userData.numU = numU; mat.userData.numF = numF;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uNum = numU; sh.uniforms.uNumF = numF;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aNum; varying vec2 vNum;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvNum = aNum;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNum; uniform float uNumF; varying vec2 vNum;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          if (vNum.x > 0.0 && vNum.x < 1.0 && vNum.y > 0.0 && vNum.y < 1.0 && fwidth(vNum.x) < 0.25) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(uNumF), texture2D(uNum, vNum).a * 0.95);`);
      if (rl) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', RANDLICHT_GLSL + '\n#include <lights_fragment_begin>');
    };
    mat.customProgramCacheKey = () => 'bibNum' + (rl ? 'R' : '');
  }
  // Feinschliff 10.12. (langes Leibchen mit Umschlag an den Öffnungen): die Innenseite des Stoffs – mit dem Umschlag nur noch in Posen
  // durch Falten zu sehen (tests/node/leibchen_innen_probe.mjs: 0–0,3 % der sichtbaren Leibchen-Fläche) – wie die Außenseite beleuchten,
  // die Normale also nicht umdrehen; bisher war sie von innen beleuchtet und erschien als „dunkle, rote Dreiecke“. Beidseitig bleibt das
  // Material trotzdem: einseitig wären diese Stellen Löcher.
  if (innenHell) {
    const vor = mat.onBeforeCompile, k0 = mat.customProgramCacheKey;
    mat.onBeforeCompile = (sh, r) => { vor.call(mat, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); };
    mat.customProgramCacheKey = () => k0.call(mat) + 'I';
  }
  return mat;
}

function bibRuss(mat, look, mass) { // Rußflecken auch am Leibchen, schwächer: die Mannschaft bleibt erkennbar
  const vor = mat.onBeforeCompile, k0 = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => { vor.call(mat, sh, r); sh.uniforms.uRuss = look.uRussLeib; sh.uniforms.uMassL = { value: mass };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRuP; uniform float uMassL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRuP = position * uMassL;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRuP;\n' + RUSS_GLSL).replace('#include <color_fragment>', '#include <color_fragment>\nruRechne(vRuP); diffuseColor.rgb *= 1.0 - 0.9 * ruW; diffuseColor.rgb += vec3(0.012, 0.009, 0.007) * ruW;'); };
  mat.customProgramCacheKey = () => k0.call(mat) + 'Ru';
}

// Rückennummer als kleine Textur (weiß, Rest durchsichtig); n13: je Nummer einmal (Zufallsteams tauschen nur die Textur)
const _numTex = new Map();
function numberTexture(num) {
  if (!_numTex.has(num)) _numTex.set(num, numberTexture0(num));
  return _numTex.get(num);
}
function numberTexture0(num) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const two = num > 9;
  g.font = `900 ${two ? 74 : 86}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
  g.save(); g.translate(32, 50); if (two) g.scale(0.62, 1); g.fillText(String(num), 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  return t;
}

let _bibTex = null;
function bibTexture() { // Netzstoff: helle Grundfarbe mit feinen Löchern (Farbe kommt aus material.color)
  if (_bibTex) return _bibTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#9a9a9a';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 8 + 4 + (y % 2) * 4, y * 8 + 4, 1.6, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 60, 64, 4);
  _bibTex = new THREE.CanvasTexture(c);
  _bibTex.wrapS = _bibTex.wrapT = THREE.RepeatWrapping; _bibTex.colorSpace = THREE.SRGBColorSpace; _bibTex.anisotropy = 4;
  return _bibTex;
}

// Blob-Schatten (Stufe mittel/niedrig) und Tormann-Bodenring
let _blobTex = null;
function blobTexture() {
  if (_blobTex) return _blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _blobTex = new THREE.CanvasTexture(c);
  return _blobTex;
}

export class Avatar {
  constructor(A, name, team, opts = {}) {
    this.name = name; this.team = team; this.sex = sexOf(name); this.num = (opts.deko && opts.deko.num) || 0;
    this.model = SkeletonUtils.clone(A.avatars[name].scene);
    this.root = new THREE.Group(); this.root.name = 'avatar_' + name;
    this.tilt = new THREE.Group(); // Neigung (Hechtsprung, Stemmschritt) um den Körperschwerpunkt
    this.leib = new THREE.Group(); // Peter 23.12. („ihre bewegungen besser“): Federn und Neigen des ganzen Körpers um die Füße (lebendig)
    this.tilt.add(this.model); this.leib.add(this.tilt); this.root.add(this.leib);
    this.leben = opts.leben !== false && istKuscheltier(name);
    this.bones = boneMap(this.model);
    // n10: Kindchenschema – das Skelett ist um senken m abgesenkt (kürzere Beine, build_kuscheltiere.mjs), bein = Beinlänge-Faktor.
    // Der Dreh- und Absenkpunkt (Hüfte, bei den Menschen 0,95 m) wandert mit; liegend bleibt der Körper so hoch wie vorher.
    const ex = (this.bones.Bip01 || this.model.getObjectByName('Bip01') || {}).userData || {};
    this.kopfSenk = ex.rumpfSenk || 0; // n14: Kopf so viel tiefer (kürzerer Rumpf) – der Kopfball-Hüpfer gleicht es mit aus
    this.senk = ex.senken || 0; this.beinF = ex.bein || 1; this.schrittF = ex.schritt || this.beinF; this.armF = ex.arm || 1;
    // n13: so viel näher zeichnet main.js den gehaltenen Ball (kürzere Ärmchen der zweiten Stufe: 0,07 m bei Arm 0,75, mehr darunter)
    this.ballNah = this.senk ? 0.07 + Math.max(0, 0.75 - this.armF) * 0.6 : 0; // n13: Schrittweg eigens (Fuß bleibt lang)
    this.hh = 0.95 - this.senk;
    this.tilt.position.y = this.hh; this.model.position.y = -this.hh + 0.015; // Sohle liegt in der Ruhepose 1,5 cm tief
    this.meshes = [];
    let leib = null;
    this.model.traverse((o) => { if (o.isSkinnedMesh) { if (o.material.name === 'leibchen') leib = o; else this.meshes.push(o); o.frustumCulled = false; } });
    this.cull = opts.cull !== false; // n4 (Audit #8): Sichtbarkeitsprüfung wieder an, ?cull=0 = aus wie bisher
    const body = this.meshes.find((m) => /body/.test(m.material.name)) || this.meshes[0];
    this.look = lookWerte();
    if (istKuscheltier(name) && body.material.userData.opts) { const ix = (n) => body.skeleton.bones.findIndex((b) => b.name === n); body.material = plueschNeu(body.material.userData.opts, this.look); this.look.uMass.value = massstab(body); this.look.uVers.value.copy(versatz(body, this.look.uMass.value)); this.look.uHaupt.value.copy(hauptFarbe(name, body)); this.look.uAuge.value.set(ix('Auge_L'), ix('Auge_R')); this.kopfPunkte = body; }
    this.bib = makeBib(body, TEAM_COLORS[team], opts.deko && opts.deko.num, leib);
    if (istKuscheltier(name)) bibRuss(this.bib.material, this.look, massstab(body));
    if (!leib) body.parent.add(this.bib);
    this.meshes.push(this.bib);
    if (this.kopfPunkte) { const K = kopfMessen(name, body, this.bones); this.kopfForm = K.form; this.kopfInv = K.inv; }
    if (this.kopfPunkte) this.hals = halsMessen(name, body, this.bones);
    if (leib && this.kopfPunkte && UNTER.an && opts.unter !== false) body.geometry = unterLeibchen(name, body, leib); // erst nach den Messungen an der unveränderten Haut
    this.fell = opts.fell && istKuscheltier(name) ? fellHuelle(body, this.look) : null; this.fellN = 6; this.fellW = 0;
    if (this.fell) { // Werte dieser Figur unmittelbar vor dem Zeichnen setzen
      const F = this.fell, U = F.material.userData, ix = (n) => F.skeleton.bones.findIndex((b) => b.name === n), hL = ix('Bip01_L_Hand'), hR = ix('Bip01_R_Hand');
      body.parent.add(F);
      F.onBeforeRender = () => { U.uN.value = this.fellN; U.uW.value = this.fellW; U.uHand.value.set(hL, hR, this.gloves[0].visible ? 1 : 0); F.material.uniformsNeedUpdate = true; };
    }
    // Tormann: leuchtende Handschuhe + Bodenring
    const gm = new THREE.MeshStandardMaterial({ color: 0xe8ff6a, emissive: 0xa8f000, emissiveIntensity: 1.25, roughness: 0.6 });
    this.gloveMat = gm;
    this.kuschel = istKuscheltier(name);
    this.gloves = ['Bip01_L_Hand', 'Bip01_R_Hand'].map((b) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 8), gm); // Knochen-Raum ist in cm (Skalierung 0,01)
      if (this.kuschel) { s.scale.set(2.3, 1.95, 1.95); s.position.set(6.4, 0, 0); } // n9: dicker Fäustling über der Pfote
      else { s.scale.set(1.55, 0.7, 1.15); s.position.set(6.5, 0, 0); } // flach wie eine Hand mit Handschuh
      this.bones[b].add(s); s.visible = false; return s;
    });
    // n9: Ohren und Schwanz der Kuscheltiere wackeln beim Laufen (eigene Knochen, keine Animation fasst sie an).
    // Drehachsen einmal in der Ruhepose aus dem Figuren-Raum in den Knochen-Raum umrechnen.
    this.dicke = this.kuschel ? 0.07 : 0; // liegend: Plüsch ist dicker als der Mensch → Körper etwas höher (kein Einsinken)
    if (this.kuschel && ex.kopf > 1) this.dicke += 0.25 * (ex.kopf - 1); // n10: größerer Kopf (bäuchlings: Rüssel, Schnauze) → +2,75 cm
    this.wackel = [];
    if (this.kuschel) {
      this.root.updateMatrixWorld(true);
      for (const [n, art] of [['Ohr_L', 1], ['Ohr_R', -1], ['Schwanz', 0]]) {
        const b = this.bones[n]; if (!b) continue;
        const qw = b.getWorldQuaternion(new THREE.Quaternion()).invert();
        const ax = (v) => new THREE.Vector3(...v).applyQuaternion(qw).normalize();
        this.wackel.push({ b, art, ruhe: b.quaternion.clone(), a1: ax(art ? [0, 0, 1] : [0, 1, 0]), a2: ax([1, 0, 0]), ph: Math.random() * 6.28 });
      }
      // Peter 09.12. („Und mach den torso der Spieler 50% kürzer“): mit halbem Rumpf sitzen die Schultern ~20 cm tiefer, die Ärmchen (gleich
      // lang) hingen dann an den Oberschenkeln. Oberarme je nach Kürzung (GLB-Extras rumpf: 0,77 → 0, 0,385 → ganz) um ARM_SPREIZ rad
      // abgespreizt – Achse = Blickrichtung in der Ruhepose, im Knochen-Raum (bleibt beim Vor-/Zurückschwingen seitlich). ?tierform=3: 0
      const sk = Math.min(1, Math.max(0, (0.77 - (ex.rumpf ?? 1)) / 0.385));
      this.armSpreiz = sk > 0 && opts.armSpreiz !== false ? ['L', 'R'].map((s) => { const b = this.bones[BN[s].UpperArm]; const qw = b.getWorldQuaternion(new THREE.Quaternion()).invert();
        return { b, achse: new THREE.Vector3(0, 0, 1).applyQuaternion(qw).normalize(), w: (s === 'L' ? 1 : -1) * ARM_SPREIZ * sk, vor: new THREE.Quaternion(), q: null }; }) : null;
    }
    this.wT = Math.random() * 10; this.augX = this.augY = 1;
    this.augen = this.leben ? ['Auge_L', 'Auge_R'].map((n) => this.bones[n]).filter(Boolean) : [];
    this.L = { arm: 0, armV: 0, ab: 0, abV: 0, s: 0, sv: 0, vor: 0, vorV: 0, quer: 0, querV: 0, gier: 0, gierV: 0, nick: 0, nickV: 0, ohr: 0, ohrV: 0, y: 0, vy: 0, v: 0, a: 0, frei: 1, blinz: 1 + Math.random() * 3, auf: 1 };
    if (this.leben) { this.root.updateMatrixWorld(true); const qk = this.bones.Bip01_Head.getWorldQuaternion(new THREE.Quaternion()).invert(); this.kopfA = [[0, 1, 0], [1, 0, 0]].map((v) => new THREE.Vector3(...v).applyQuaternion(qk).normalize()); }
    if (this.leben) { // Peter 01.01.2027: Figuren-Achsen im Elternknochen (Ruhepose) für biege()
      this.bwA = {}; for (const n of [...BW_RUECKEN, ...['L', 'R'].flatMap((sd) => [BN[sd].UpperArm, BN[sd].Forearm])]) { const b = this.bones[n]; if (b) this.bwA[n] = { b, q: b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(this.root.getWorldQuaternion(new THREE.Quaternion())) }; }
    }
    const rm = new THREE.MeshBasicMaterial({ color: 0xd9ff3a, transparent: true, opacity: 0.75, depthWrite: false });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 40).rotateX(-Math.PI / 2), rm);
    this.ring.position.y = 0.014; this.ring.renderOrder = 3; this.ring.visible = false;
    this.root.add(this.ring);
    // Deko: weicher Schatten in Lichtrichtung (dunkler Kern an den Füßen, Schweif vom Licht weg) statt runder Fleck
    const dk = opts.deko;
    this.blob = new THREE.Mesh(dk ? figureShadowGeometry() : new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: dk ? figureShadowTexture() : blobTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.blob.position.y = 0.006; this.blob.renderOrder = 1;
    this.shadowYaw = dk ? Math.atan2(dk.sunDir.z, -dk.sunDir.x) : null; // +x der Schattenebene zeigt vom Licht weg
    this.extShadow = !!(dk && dk.extShadow); // Deko: Schatten aller Spieler zeichnet abend.js in einem Draw-Call
    this.root.add(this.blob);
    // Animation
    this.mixer = new THREE.AnimationMixer(this.model);
    this.clips = A.clips[this.sex]; this.meta = A.meta[this.sex]; this.phase0 = A.phase[this.sex];
    this.act = {};
    for (const [n, c] of Object.entries(this.clips)) { const a = this.mixer.clipAction(c); a.enabled = true; a.setEffectiveWeight(0); a.play(); this.act[n] = a; }
    for (const c of LOCO) this.act[c].timeScale = 0; // Zeit wird von Hand geführt (Phase)
    this.phase = Math.random();
    this.special = null; this.specialW = 0; this.specialName = '';
    this.ready = 0; this.lean = 0; this.leanSide = 0; this.dive = 0;
    if (this.kuschel) { this.haut = this.meshes.find((m) => /body/.test(m.material.name)) || this.meshes[0]; randPunkte(name, this.haut); } // schon beim Laden (einmal 7 ms), nicht erst beim ersten Hechtsprung
    this.prevFace = 0; this.turnRate = 0;
    // n5: glatt = geglättete Lauf-Gewichte, je Sonderbewegung eigenes Gewicht, geglättete Stemm-Neigung; ?glatt=0 = wie n4
    this.glatt = opts.glatt !== false;
    this.vGl = null; this.vGlV = 0; this.sonderW = {}; this.leanP = 0; this.leanR = 0; this.sofort = false;
    this.yawGl = null; this.yawV = 0; this.tpGl = null;
    this.fliess = opts.fliess !== false; this.ausO = [0, 0, 0]; this.ausV = [0, 0, 0]; this.ausZ = [0, 0, 0];
    this.ikOff = { L: [0, 0, 0], R: [0, 0, 0] }; this.ikVel = { L: [0, 0, 0], R: [0, 0, 0] };
    this.tr = null; this.trNeu = true; this.trN = 0; this.trAn = 0; this.diveSeite = null; this.kickVor = null; this.vorKick = false; this.traeg = opts.traeg !== false;
    this.sonderNamen = Object.keys(this.act).filter((n) => !KERN.has(n));
    // n5: Listen und Knochen einmal ablegen statt je Bild (Object.entries, Namen per Zeichenkette zusammensetzen)
    this.actListe = Object.entries(this.act).filter(([n]) => !LOCO.includes(n) && n !== 'idle' && n !== 'crouch');
    this.bein = Object.fromEntries(['L', 'R'].map((sd) => [sd, ['Thigh', 'Calf', 'Foot', 'Toe0'].map((k) => this.bones[`Bip01_${sd}_${k}`])]));
    this.knochenWurzel = this.glatt ? Object.values(this.bones).find((b) => !b.parent || !b.parent.isBone) || null : null;
    this.procN = 0; this.bildN = 0; // Anteil der Bilder mit prozeduralen Schichten (teuer: Matrix-Update des Skeletts)
    this.touched = new Map(); // Knochen mit prozeduraler Zusatzdrehung → Mischer-Wert davor
    this.setShadows(!!opts.shadows);
    this.sparDt = 0; this.sparN = 0;
    if (this.cull) this.setBounds();
    // n4 Fuß-IK (Audit #5): Ruhehöhen von Knöchel und Zehen (Sohle auf dem Rasen) einmal messen; ?ik=0 = aus
    const beine = ['L', 'R'].every((s) => this.bones[`Bip01_${s}_Thigh`] && this.bones[`Bip01_${s}_Calf`] && this.bones[`Bip01_${s}_Foot`] && this.bones[`Bip01_${s}_Toe0`]);
    this.ik = opts.ik !== false && beine;
    this.akroPose = opts.akroPose !== false; // W1712 (Peter 17.12.): eigene Silhouette je Spezialkick; false = Posen von 0.17.7 (?akroPose=0)
    this.kopfTritt = opts.kopfTritt === true; // Peter 17.12.: true = Fuß greift auch bei Kopfball/Brust/Oberschenkel zum Ball (Stand 0.17.6)
    this.gelenke = opts.gelenke !== false; // n11: Schuss-IK je Körperteil + Gelenkgrenzen (?gelenke=0 = wie 0.8.0)
    if (beine) {
      this.root.updateMatrixWorld(true);
      const h = (n) => (this.bones[`Bip01_L_${n}`].getWorldPosition(_v).y + this.bones[`Bip01_R_${n}`].getWorldPosition(_w).y) / 2;
      this.ruhe = { knoechel: h('Foot'), zeh: h('Toe0') };
    }
    this.kickPunkt = null; this.ktPrev = 9; this.ikZeit = 0; this.ikN = 0;
    this.tbS = 0; this.ssU = SS_RUHE; this.ssS = 0.3; this.beinLen = 0; // W1: Gewicht, Phase und Schrittweg des Nachstellschritts
  }

  // n4 (Audit #8): Begrenzungskugel je Teil-Mesh aus der Ruhepose, auf mindestens BOUND_R Meter (Welt) vergrößert, damit
  // Hechtsprung, Fallrückzieher und ausgestreckte Beine nicht abgeschnitten werden; danach prüft three.js je Bild (auch
  // für die Schattenkarte) per Kugel statt die Figur immer zu zeichnen. Die Kugel dreht und springt mit der Figur mit.
  setBounds(R = this.kuschel ? SAETZE.kuscheltiere.boundR : BOUND_R) {
    this.root.updateMatrixWorld(true);
    for (const m of this.meshes) {
      m.computeBoundingSphere();
      const sc = m.matrixWorld.getMaxScaleOnAxis() || 1;
      m.boundingSphere.radius = Math.max(m.boundingSphere.radius, R / sc);
      m.frustumCulled = true;
    }
  }
  setShadows(on) { this.shadowsOn = on; for (const m of this.meshes) m.castShadow = on; this.blob.visible = !on && !this.night && !this.extShadow && !this.contact; }
  // n4 Kino-Look: Kontaktschatten aller Figuren in einem Draw-Call (kino.js) statt des eigenen runden Flecks
  setContact(on) { this.contact = !!on; this.setShadows(!!this.shadowsOn); }
  // Deko-Abend: eigene Flutlicht-Schatten (abend.js) statt Fleck/Schattenkarte
  // n13 Zufallsteams: Leibchen der Mannschaft team mit Rückennummer num (Farbe + Nummern-Textur tauschen, kein Neuaufbau)
  setTeam(team, num = this.num) {
    this.team = team; this.num = num;
    const m = this.bib && this.bib.material;
    if (!m) return;
    m.color.setHex(TEAM_COLORS[team]);
    if (m.userData.numF) m.userData.numF.value = teamFarbe(team).nummer; // Wunsch 09.12.: Nummer hell/dunkel je Leibchen
    if (m.userData.numU && num) m.userData.numU.value = numberTexture(num);
  }
  // Peter 31.12.2026: Fellfarbe, Augen, Frisur je Spieler (src/aussehen.js); null = wie die Tierart
  setAussehen(A) {
    if (!this.kuschel || !this.kopfPunkte) return; const key = JSON.stringify(A); if (key === this._ausKey) return; this._ausKey = key; this.aussehen = A;
    const L = this.look, c = new THREE.Color(), kopf = this.bones.Bip01_Head;
    if (A && A.fell != null) { c.setHex(A.fell); L.uFarbe.value.set(c.r, c.g, c.b, 1); } else L.uFarbe.value.w = 0;
    if (A) { c.setHex(A.auge); L.uAugF.value.set(c.r, c.g, c.b, 1); } else L.uAugF.value.w = 0;
    [this.augX, this.augY] = A ? AUGFORM[A.form] : [1, 1]; for (const n of ['Auge_L', 'Auge_R']) if (this.bones[n]) this.bones[n].scale.set(this.augX, this.augY, 1);
    if (this.haar) { this.haar.parent.remove(this.haar); this.haar.geometry.dispose(); this.haar = null; }
    if (this.halsNetz) { this.halsNetz.parent.remove(this.halsNetz); this.halsNetz.geometry.dispose(); this.halsNetz = null; }
    musterSetzen(L, A); if (!A || !kopf || !this.kopfForm) return;
    this.haarMat = this.haarMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, name: 'haar' });
    const H = this.hals, hg = A.hals && A.hals !== 'keins' && H ? halsSchmuck(A.hals, H.h, H.r, H.dick, A.halsFarbe, A.hutFarbe2) : null;
    if (hg) { const m = this.halsNetz = new THREE.Mesh(hg, this.haarMat); m.name = 'hals'; m.matrixAutoUpdate = false; m.matrix.copy(H.inv); m.castShadow = m.receiveShadow = false; m.raycast = () => {}; H.b.add(m); }
    const B = new Bau(); haarNetz(this.kopfForm, A, B); if (A.hut && A.hut !== 'keins') hutNetz(this.kopfForm, A.hut, B, A.hutFarbe, A.hutFarbe2);
    const g = B.p.length ? B.fertig() : null; if (!g) return;
    this.haar = new THREE.Mesh(g, this.haarMat); this.haar.name = 'haar'; this.haar.matrixAutoUpdate = false; this.haar.matrix.copy(this.kopfInv); this.haar.castShadow = false; this.haar.receiveShadow = false; this.haar.raycast = () => {}; kopf.add(this.haar);
  }
  // Ruß 0…0,9 und Glut 0…1 (src/sim/russ.js): Flecken im Fell, kürzere Härchen, Haare verkohlen
  setRuss(russ, glut) {
    if (!this.look || (russ === this._russ && glut === this._glut)) return; this._russ = russ; this._glut = glut;
    this.look.uRuss.value.set(russ, glut); this.look.uRussLeib.value.set(russ * 0.95, 0); if (this.haarMat) { this.haarMat.color.setScalar(1 - 0.93 * Math.min(1, russ * 1.25)); this.haarMat.emissive.setRGB(0.5 * glut, 0.09 * glut, 0); }
  }
  setNight(on, shadows) { this.night = on; this.setShadows(on && !OPTIK.flut ? false : shadows); } // Optik 2: auch abends echte Schatten

  // Figur für den Sim-Zustand stellen. st: {x, z, face, speed, vx, vz, plant, plantX, plantZ, kickT, kickFoot,
  // hand, handT, holding, keeper, ready, cheer, human}
  // n5: Schnitt (Wiederholung beginnt/endet) – Glättungen springen im nächsten Bild direkt auf den neuen Zustand, statt
  // aus der alten Szene herüberzublenden (z. B. Jubel-Pose in den Anlauf der Wiederholung)
  schnitt() { this.vorKick = false; this.kickVor = null; this.sofort = true; this.vGl = null; this.yawGl = null; this.tpGl = null; this.ikNull(); this.trNeu = true; this.diveSeite = null; this.diveW = null; this.vGlV = 0; this.sonderW = {}; this.prevFace = null; this.turnRate = 0; this.kickPunkt = null; this.ktPrev = 9; this.tbS = 0; this.ssU = SS_RUHE; }
  ikNull() { this.ausO.fill(0); this.ausV.fill(0); for (const s of ['L', 'R']) { this.ikOff[s].fill(0); this.ikVel[s].fill(0); } }
  update(dt, pl, st) {
    let face = st.face ?? pl.face; // n5: zwischen den Spieltakten interpoliert (main.js), sonst Stand des letzten Takts
    if (this.glatt) {
      if (this.yawGl === null) { this.yawGl = face; this.yawV = 0; }
      const ziel = this.yawGl + wrap(face - this.yawGl);
      const f = federKrit(this.yawGl, this.yawV, ziel, dt, W_DREH); this.yawGl = f[0]; this.yawV = f[1];
      face = this.yawGl;
    }
    // n4 (Audit #8): nicht im Bild (st.sparen) → Mischer und prozedurale Schichten nur jedes 2. Bild, die Zeit sammelt sich
    // (Phase, Drehrate und Überblendungen laufen mit der Summe weiter); Lage und Blickrichtung jedes Bild
    if (st.sparen) {
      this.sparDt += dt;
      this.sparN = (this.sparN + 1) % 2;
      if (this.sparN === 1) {
        this.root.position.set(st.x, pl.jumpY || 0, st.z); this.root.rotation.y = Math.PI / 2 - face;
        this.gespart = (this.gespart || 0) + 1; this.gespartBild = true;
        return;
      }
      dt = this.sparDt;
    }
    this.sparDt = 0; this.gespartBild = false;
    // Prozedurale Drehungen vom letzten Bild zurücknehmen: der Mischer schreibt einen Knochen nur, wenn sich sein
    // Animationswert ändert – bei statischen Spuren würde sich die Zusatzdrehung sonst Bild für Bild aufaddieren.
    for (const [b, q] of this.touched) b.quaternion.copy(q);
    this.touched.clear();
    this.root.position.set(st.x, 0, st.z);
    this.root.rotation.y = Math.PI / 2 - face;
    const sofort = this.sofort; this.sofort = false;
    const ds = sofort ? 1 : dt; // Glättungen: nach einem Schnitt sofort am Ziel
    const turn = this.prevFace === null ? 0 : wrap(face - this.prevFace) / Math.max(dt, 1e-3); this.prevFace = face;
    this.turnRate += (turn - this.turnRate) * Math.min(1, ds * 8);
    // Peter 02.12. (W1): Torwart im Torraum geht rückwärts (Gehzyklus rückwärts) und seitlich (Nachstellschritt, seitschritt),
    // ohne den Körper zu drehen; null = wie bisher (?torwartblick=0, Feldspieler)
    const tb = this.torwartGang(pl, st, face, ds, dt);
    // ---- Lauf-Blend nach Tempo ----
    // (W2112: bei der Rabona steht das Standbein – kein Laufschritt unter der Pose, danach blendet er wieder ein)
    const rab = pl.tech === 'rabonaaus' ? 1 : pl.tech === 'rabona' && !pl.air ? 1 - ease((pl.techT - 0.3) / 0.3) : 0;
    const v = tb ? tb.v : pl.speed * (1 - 0.9 * rab), M = this.meta;
    // n10: kürzere Beine (beinF) → kürzere Schritte: Gangart und Schrittweg je Zyklus × beinF (höhere Schrittfrequenz, kein Gleiten)
    const bf = this.schrittF, sp = this._sp || (this._sp = { walk: M.walk.speed * bf, jog: M.jog.speed * bf, run: M.run.speed * bf, sprint: M.sprint.speed * bf });
    const w = laufGewichte(0, sp, this._w || (this._w = {}));
    const vRoh = Math.max(v, Math.min(1.2, Math.abs(this.turnRate) * 0.35)); // auf der Stelle drehen = Trippeln
    let vEff = vRoh;
    if (this.glatt) {
      if (this.vGl === null) { this.vGl = vRoh; this.vGlV = 0; }
      const f = federKrit(this.vGl, this.vGlV, vRoh, dt, W_LAUF); this.vGl = Math.max(0, f[0]); this.vGlV = f[1];
      vEff = this.vGl;
    }
    laufGewichte(vEff, sp, w);
    // (W1: rückwärts höchstens im Trab-Zyklus – schneller wird nur die Schrittfolge, rückwärts gesprintet wird nicht)
    const rueckDeckel = tb && tb.rueck ? sp.jog : Infinity;
    if (vEff > rueckDeckel) laufGewichte(rueckDeckel, sp, w);
    // Schrittweg je Zyklus (gemessenes Clip-Tempo × Dauer) → Phase so, dass die Füße nicht gleiten. n5: Phase wie n4 aus dem
    // echten Tempo und der Schrittlänge dazu (Füße bleiben stehen), nur die Pose-Gewichte sind geglättet
    const wP = vEff === vRoh && vRoh <= rueckDeckel ? w : laufGewichte(Math.min(vRoh, rueckDeckel), sp, this._wP || (this._wP = {}));
    let cyc = 0, ws = 0;
    for (const c of LOCO) { cyc += wP[c] * sp[c] * M[c].duration; ws += wP[c]; }
    if (ws > 0.01) { cyc /= ws; const dp = vRoh * dt / Math.max(0.3, cyc); this.phase = tb && tb.rueck ? (this.phase + 1 - (dp % 1)) % 1 : (this.phase + dp) % 1; }
    // Sonderbewegung (Jubel, Klatschen, Warten, Tormann bereit) überblendet alles
    const want = st.special || null;
    if (want !== this.specialName) {
      if (want && this.act[want]) { this.act[want].reset(); this.act[want].setLoop(THREE.LoopRepeat); }
      this.prevSpecial = this.specialName; this.specialName = want;
    }
    let sw;
    if (this.glatt) {
      // n5: je Sonderbewegung ein eigenes Gewicht – die alte blendet mit aus, statt sofort auf 0 zu fallen (vorher war die
      // Summe aller Gewichte beim Ende von Jubel/Klatschen kurz < 1 → Figur zog Richtung Ruhepose)
      let sum = 0;
      for (const n of this.sonderNamen) {
        const w0 = this.sonderW[n] || 0, ziel = n === want ? 1 : 0;
        const w1 = w0 + (ziel - w0) * Math.min(1, ds * 6);
        this.sonderW[n] = !ziel && w1 < 1e-3 ? 0 : w1; sum += this.sonderW[n];
      }
      if (sum > 1) { for (const n in this.sonderW) this.sonderW[n] /= sum; sum = 1; }
      this.specialW = sw = sum;
    } else {
      const target = want ? 1 : 0;
      this.specialW += (target - this.specialW) * Math.min(1, dt * 6);
      sw = this.specialW;
    }
    const lw = 1 - sw;
    for (const c of LOCO) { const a = this.act[c]; a.time = ((this.phase + this.phase0[c]) % 1) * this.clips[c].duration; a.setEffectiveWeight(w[c] * lw); }
    // Tormann-Bereitschaft: etwas in die Hocke (crouch-Clip leicht beigemischt); W1: im Torraum immer eine Grundhaltung (tb.grund)
    this.ready += ((st.ready ? 1 : tb ? tb.grund : 0) - this.ready) * Math.min(1, ds * 5);
    this.act.idle.setEffectiveWeight(w.idle * lw * (1 - this.ready * 0.4));
    this.act.crouch.setEffectiveWeight(w.idle * lw * this.ready * 0.4);
    for (const [n, a] of this.actListe) {
      a.setEffectiveWeight(this.glatt ? this.sonderW[n] || 0 : n === this.specialName ? sw : 0);
    }
    // n6: Sonderbewegung an fester Stelle des Clips (Fan-Edit: Jubel in Zeitlupe zeigt gleich die hochgerissenen Arme)
    if (st.specialZeit != null && want && this.act[want]) { const a = this.act[want]; a.time = st.specialZeit % a.getClip().duration; }
    this.mixer.update(dt);
    // ---- prozedurale Schichten (nach dem Mischer, im Weltraum der Figur) – nur wenn aktiv (spart Matrix-Updates) ----
    // Stemmschritt: Körper lehnt sich gegen die alte Laufrichtung (bis 22°), Hechtsprung: Rolle
    const plantK = Math.min(1, pl.plant || 0);
    this.lean += (plantK * 0.45 - this.lean) * Math.min(1, ds * 12);
    const diveMode = pl.hand && (pl.hand.mode === 'dive' || pl.hand.mode === 'ground');
    // Peter 02.01.2027: Aufstehen läuft in 0,12 s weich an (vorher am schnellsten im ersten Bild → Ruck vom Rasen weg)
    this.aufT = diveMode ? 0 : (this.aufT ?? 9) + ds;
    const anlauf = pl.P && pl.P.hechtLiegt > 0 ? Math.min(1, 0.25 + this.aufT / 0.16) : 1;
    this.dive += ((diveMode ? 1 : 0) - this.dive) * Math.min(1, ds * (diveMode ? 9 : ((pl.P && pl.P.aufstehRate) || 4) * anlauf));
    if (this.armLang && !(this.dive > 0.01)) this.armStreck(1); // hier, weil die Schichten unten im Stand nicht mehr laufen
    const hold = st.holding ? 1 : 0;
    this.holdW = (this.holdW || 0) + (hold - (this.holdW || 0)) * Math.min(1, ds * 8);
    const kt = pl.kickT ?? 9;
    // n4: Ballkontakt merken (kickT springt auf ~0) → Ziel für die Fuß-IK des Schussbeins
    // n5 Wiederholung: Kontakt steht bevor (st.kickBald aus der Aufzeichnung) → Ziel ist der Ball beim Kontakt, der Fuß greift
    // schon vorher hin; danach klingt die IK vom vollen Gewicht aus (this.vorKick)
    const kb = this.glatt ? st.kickBald || this.spezialVorgriff(pl, st) : null;
    this.kickVor = kb ? kb.dt : null;
    if (kb) {
      this.kickPunkt = [kb.x, kb.y, kb.z]; this.kickVon = [st.x, 0, st.z]; this.kickFussVor = kb.fuss; this.vorKick = true;
      this.kontaktT = (st.t ?? 0) + kb.dt; this.kickWeit = !(kb.rate < 0.5); // Echtzeit: Reichweite begrenzt wie im Spiel
    } else if (kt < this.ktPrev - 1e-4 && kt < 0.05 && st.ball && !sofort && !this.vorKick) { this.kickPunkt = [st.ball[0], st.ball[1], st.ball[2]]; this.kickVon = [st.x, 0, st.z]; this.kickTech = pl.tech || ''; }
    if (kb) this.kickTech = kb.tech || pl.tech || '';
    // nach dem Kontakt zählt die Zeit ab dem Kontakt-Ereignis (der aufgezeichnete Schuss-Takt kann einen Takt daneben liegen)
    this.seitKontakt = this.vorKick && !kb ? (st.t ?? 0) - this.kontaktT : -1;
    if (this.vorKick && !kb && this.seitKontakt > 0.2) this.vorKick = false;
    const beinSoll = pl.air || pl.fall ? 0 : kb ? kb.fuss : !this.vorKick && kt < this.ktPrev - 1e-4 && kt < 0.05 ? pl.kickFoot : 0; // neuer Ballkontakt am Boden: Bein der Simulation (Luft: Bein des Plans)
    this.ktPrev = kt;
    // Technik-Pose (Nacht 2b, prozedural bis zu den Mixamo-Clips): Luftball im Anflug, am Boden danach, Kick-Arten
    const tp = techPose(pl, st.t ?? 0, this.beinF, this.akroPose);
    this.tpW = (this.tpW || 0) + ((tp ? 1 : 0) - (this.tpW || 0)) * Math.min(1, ds * (tp ? 14 : 5));
    if (beinSoll && Avatar.beinFix !== false) this.beinWechsel(beinSoll > 0 ? 'R' : 'L');
    if (tp && this.glatt) {
      // n5: Ziel-Pose glätten – beim Ballkontakt wechselt z. B. die Luftball-Pose (Bein oben) in die Schuss-Pose (Bein
      // unten), vorher in einem Bild
      if (!this.tpGl || ds === 1 || this.tpW < 0.05) { this.tpGl = { ...tp }; this.tpV = {}; this.techBein = ((this.akroPose && pl.air && pl.air.foot) || pl.kickFoot) > 0 ? 'R' : 'L'; } // (W1712: Bein des Plans – die Pose beginnt vor dem Absprung)
      const g = this.tpGl, gv = this.tpV;
      for (const n of TECH_WERTE) {
        // W1712: Drehwinkel (Salto, Rad, Schraube) laufen über ganze Umdrehungen – die Feder nimmt den kurzen Weg und der Wert bleibt in ±π
        // (sonst drehte die Figur nach einer ganzen Umdrehung beim Ausblenden wieder zurück)
        if (WINKEL_WERTE.has(n)) { const z = (g[n] || 0) + wrap((tp[n] || 0) - (g[n] || 0)), f = federKrit(g[n] || 0, gv[n] || 0, z, dt, W_TECH); g[n] = wrap(f[0]); gv[n] = f[1]; continue; }
        const f = federKrit(g[n] || 0, gv[n] || 0, tp[n] || 0, dt, W_TECH); g[n] = f[0]; gv[n] = f[1];
      }
      g.legs = tp.legs; this.tp = g;
    } else if (tp) { this.tp = tp; for (const n of WINKEL_WERTE) if (tp[n]) tp[n] = wrap(tp[n]); }
    this.root.position.y = pl.jumpY || 0;
    const proc = plantK > 0.01 || this.lean > 0.01 || this.trAn > 0 || this.kickVor !== null || this.vorKick || (this.schwung || 0) > 0.01 || Math.abs(this.leanP) + Math.abs(this.leanR) > 0.01 || this.dive > 0.01 || kt < 0.4 || this.holdW > 0.01 || this.ready > 0.05 || this.tpW > 0.01 || (st.armeHoch || 0) > 0.01 || !!st.tanz || this.tbS > 0.01; // n6: Jubel-Arme brauchen die prozeduralen Schichten (W1: Nachstellschritt)
    this.gloves[0].visible = this.gloves[1].visible = !!st.keeper;
    // n7 E1: Handschuhe leuchten mit der Tormann-Energie (müde: matter, unter 60 deutlich schwächer und grauer)
    if (st.keeper && st.energie !== this.gloveE) {
      const en = st.energie ?? 1, k = en >= 0.6 ? 0.6 + 0.4 * (en - 0.6) / 0.4 : 0.02 + 0.58 * (en / 0.6) ** 1.5, u = 1 - k; this.gloveE = st.energie;
      this.gloveMat.emissiveIntensity = 1.25 * k; this.gloveMat.color.setHex(0xe8ff6a).lerp(GLOVE_GRAU, u); // matt grau statt gelb
    }
    this.ring.visible = !!st.keeper && st.ring !== false; // Peter 21.11.: Tormann-Bodenring nur mit ?marker=1
    if (this.ring.visible) this.ring.material.opacity = 0.55 + 0.25 * Math.sin(performance.now() / 180);
    this.blob.scale.setScalar(1 + this.dive * 0.8);
    if (this.shadowYaw !== null) { this.blob.rotation.y = this.shadowYaw - this.root.rotation.y; this.blob.position.y = 0.006 - this.root.position.y; }
    if (this.wackel.length) this.wackeln(dt, vEff);
    if (this.armSpreiz) this.armeSpreizen();
    if (this.leben) this.lebendig(dt, pl, st, vEff, face, sofort);
    if (this.leben && Avatar.beweg > 0) this.geschmeidig(dt, pl, st, vEff, sofort);
    this.procN += proc ? 1 : 0; this.bildN++;
    if (!proc) this.rlZiel = 0;
    if (!proc) { this.tilt.rotation.set(0, 0, 0); this.tilt.position.y = this.hh; if (this.glatt) { this.ikNull(); if (this.traeg && this.procVor) this.traegheit(dt, ds === 1); else { this.trNeu = true; this.trAn = 0; } } this.procVor = false; return; }
    this.procVor = true;
    let roll = 0, pitch = 0;
    if (plantK > 0.01 || this.lean > 0.01) {
      // Neigung: nach hinten gegen die alte Bewegung (Körper-Koordinaten)
      const f = pl.face, vx = pl.vx, vz = pl.vz;
      const along = vx * Math.cos(f) + vz * Math.sin(f), side = -vx * Math.sin(f) + vz * Math.cos(f);
      const l = Math.hypot(along, side) || 1;
      // Oberkörper gegen die (alte) Geschwindigkeit: Füße stemmen vor dem Schwerpunkt (bis 26°)
      pitch = -this.lean * (along / l); roll = -this.lean * (side / l);
    }
    if (this.glatt) {
      // n5: Neigung als Vektor glätten – beim Stemmschritt kehrt sich die Bewegung um (Tempo geht durch 0), die Richtung
      // sprang dann in einem Bild von „nach hinten“ auf „nach vorn“
      const k = Math.min(1, ds * 12);
      this.leanP += (pitch - this.leanP) * k; this.leanR += (roll - this.leanR) * k;
      pitch = this.leanP; roll = this.leanR;
    }
    if (this.dive > 0.01) {
      const dx = pl.hand.dx, dz = pl.hand.dz;
      const side = -dx * Math.sin(pl.face) + dz * Math.cos(pl.face); // + = links der Blickrichtung
      // Nacht 2d: ausgestreckt – im Flug hebt der Körper im Bogen ab und liegt waagrecht (Rolle bis ~88°), danach flach
      // am Boden; Flugdauer je Hechtsprung (hand.T)
      const h = pl.hand, fl = h.mode === 'dive' ? Math.sin(Math.PI * Math.min(1, h.t / (h.T || 0.38))) : 0;
      // Peter 02.01.2027: sauber am Rasen landen. Ab etwa einem Drittel der Flugzeit sinkt er auf den Boden und liegt dort ganz flach
      // (vorher 72° gekippt und 11–15 cm über dem Rasen); beim Aufstehen klingt beides mit this.dive aus
      if (diveMode) { const u = h.mode === 'dive' ? Math.max(0, Math.min(1, (h.t / (h.T || 0.38) - 0.35) / 0.65)) : 1; this.landW = u * u * (3 - 2 * u); }
      const la = pl.P && pl.P.hechtLiegt > 0 ? this.landW || 0 : 0, flach = 1.25 + 0.28 * (fl + la - fl * la);
      // n5: Seite beim Absprung merken – beim Aufstehen dreht der Tormann sich, die Seite kippte dann in einem Bild um
      const PP = pl.P;
      if (PP && PP.hechtfeld) {
        // Peter 03.12.: Körper fällt in Flugrichtung und weg vom eigenen Tor (Feld = Richtung zur Mittellinie, der Tormann hechtet nur im
        // eigenen Torraum). Fallrichtung beim Absprung in Weltkoordinaten merken (Aufstehen dreht den Tormann), je Bild in den Körper
        // umrechnen: Kopf zeigt exakt in Fallrichtung w, gekippt um A (Euler YXZ: roll = −asin(sin A·links), pitch = atan2(sin A·vor, cos A))
        if (!this.glatt || this.diveW === null || this.diveW === undefined || (this.dive < 0.05 && diveMode)) {
          const nx = pl.x > 0 ? -1 : 1, dn = dx * nx;
          let wx = dx - Math.min(0, dn) * nx + (PP.hechtFeld ?? 0.45) * nx, wz = dz;
          const wl = Math.hypot(wx, wz) || 1; this.diveW = [wx / wl, wz / wl];
        }
        const f = pl.face, wx = this.diveW[0], wz = this.diveW[1];
        const vor = wx * Math.cos(f) + wz * Math.sin(f), links = wx * Math.sin(f) - wz * Math.cos(f);
        const A = flach * this.dive, sA = Math.sin(A);
        roll = -Math.asin(Math.max(-1, Math.min(1, sA * links))); pitch = Math.atan2(sA * vor, Math.cos(A));
      } else {
        let seite = side >= 0 ? -1 : 1;
        if (this.glatt) { if (this.diveSeite === null || (this.dive < 0.05 && diveMode)) this.diveSeite = seite; seite = this.diveSeite; }
        roll = seite * flach * this.dive;
      }
      this.tilt.position.y = this.hh - 0.55 * this.dive + 0.32 * fl;
    } else this.tilt.position.y = this.hh - 0.08 * this.lean / 0.45; // im Stemmschritt leicht in die Knie
    if (this.tbS > 0.01) this.tilt.position.y -= this.tbS * this.ssS * (SS_TIEF + SS_WIPP * ssSpreiz(this.ssU)); // W1: im Nachstellschritt tiefer (Knie gebeugt)
    // Technik-Pose überblendet Neigung/Absenken
    const T = this.tp, tw = this.tpW;
    if (T && tw > 0.01) {
      pitch = pitch * (1 - tw) + wrap(T.pitch) * tw; roll = roll * (1 - tw) + wrap(T.roll) * tw;
      this.tilt.position.y = this.tilt.position.y * (1 - tw) + (this.hh + T.drop + (this.senk + this.kopfSenk) * (T.hop || 0)) * tw; // n10: Kopfball mit Hüpfer (n14: + tieferer Kopf)
    }
    // n9: liegend (Hechtsprung, Grätsche, Fallrückzieher) den dickeren Plüsch-Körper anheben, damit er nicht im Rasen steckt
    const kippW = this.dive > 0.01 && pl.P && pl.P.hechtfeld ? Math.acos(Math.cos(pitch) * Math.cos(roll)) : Math.max(Math.abs(pitch), Math.abs(roll)); // Peter 03.12.: schräg gekippt zählt der echte Winkel
    const liegt = Math.min(1, Math.max(0, (kippW - 0.45) / 0.8));
    this.tilt.position.y += this.senk * liegt; // n10: liegend so hoch wie mit langen Beinen (Rumpf ist gleich dick)
    if (this.dicke) {
      this.tilt.position.y += this.dicke * liegt;
      this.rlZiel = Math.min(1, Math.max(0, (-pitch - 0.35) / 0.45)); // Rückenlage: Schwanz zieht sich ein (wackeln)
    }
    const Z = st.tanz;
    if (Z) { pitch += Z.pitch; roll += Z.roll; this.tilt.position.y += Z.drop * this.hh / 0.5; }
    this.tilt.position.x = Z ? Z.quer : 0;
    this.tilt.rotation.set(pitch, (T && tw > 0.01 && T.yaw ? wrap(T.yaw) * tw : 0) + (Z ? Z.yaw : 0), roll, 'YXZ');
    if (T && tw > 0.01 && T.ldreh) this.tilt.quaternion.multiply(_qs.setFromAxisAngle(ACHSE_Y, wrap(T.ldreh) * tw)); // W1712: Schraube um die Längsachse
    // n5: nur Kette root → tilt → model und den Knochenbaum aktualisieren – die Meshes (Körper, Leibchen, Handschuhe,
    // Schatten) braucht hier niemand, das erledigt das Zeichnen ohnehin (spart je Bild mit Zusatzschichten die Hälfte)
    if (this.knochenWurzel) {
      this.root.updateWorldMatrix(false, false); this.leib.updateWorldMatrix(false, false); this.tilt.updateWorldMatrix(false, false); this.model.updateWorldMatrix(false, false);
      for (let p = this.knochenWurzel.parent; p && p !== this.model; p = p.parent) p.updateWorldMatrix(false, false);
      this.knochenWurzel.updateMatrixWorld(true);
    } else this.root.updateMatrixWorld(true);
    // n5: solange eine Technik-Pose läuft, bleibt ihr Bein (die Sim wechselt das Schussbein teils erst im Kontakt-Takt)
    const leg = this.glatt && this.techBein && this.tpW > 0.05 ? this.techBein : pl.kickFoot > 0 ? 'R' : 'L', other = leg === 'R' ? 'L' : 'R';
    if (this.glatt) {
      // n5: Technik-Beine und Schuss-Schwung mischen statt umschalten – vorher setzte der Schwung schlagartig ein, sobald
      // die Technik-Pose unter 1 % ausgeblendet war (und verschwand schlagartig, wenn eine Technik einsetzte)
      const tl = T && T.legs && tw > 0.01 ? tw : 0;
      if (tl) {
        this.rotBoneWorld(BN[leg].Thigh, 'side', T.thigh * tl);
        if (T.calf) this.rotBoneWorld(BN[leg].Calf, 'side', T.calf * tl);
        if (T.twist) this.rotBoneWorld(BN[leg].Thigh, 'up', T.twist * (leg === 'R' ? 1 : -1) * tl);
        if (T.twist2) this.rotBoneWorld(BN[other].Thigh, 'up', T.twist2 * (other === 'R' ? 1 : -1) * tl);
        if (T.thigh2) this.rotBoneWorld(BN[other].Thigh, 'side', T.thigh2 * tl);
        if (T.calf2) this.rotBoneWorld(BN[other].Calf, 'side', T.calf2 * tl);
        this.armePose(T, tl, leg);
        if (T.nod) this.rotBoneWorld('Bip01_Head', 'side', T.nod * tl);
        if (T.spreiz) for (const sd of ['L', 'R']) this.rotBoneWorld(BN[sd].Thigh, 'fwd', (sd === 'L' ? 1 : -1) * T.spreiz * tl); // n7: Beine seitlich
        if (T.abd) this.rotBoneWorld(BN[leg].Thigh, 'fwd', (leg === 'L' ? 1 : -1) * T.abd * tl); // W1712: Schussbein seitlich ab
        if (T.abd2) this.rotBoneWorld(BN[other].Thigh, 'fwd', (other === 'L' ? 1 : -1) * T.abd2 * tl);
      }
      // Schwung geglättet: beim Dribbeln setzt der nächste Kontakt ein, bevor der alte Schwung zu Ende ist (Bein schnappte zurück)
      // Peter 19.12.: Schwung läuft Avatar.animVor s vor (Bein beim Kontakt schon fast vorn, nicht erst 0,2 s danach)
      const ktv = kt + (Avatar.animVor || 0);
      const kZiel = ktv < 0.4 && (this.kopfTritt || fussKontakt(pl.tech)) ? Math.sin(Math.min(1, ktv / 0.4) * Math.PI) * (1 - tl) : 0, cZiel = ktv < 0.4 ? kZiel * (1 - ktv / 0.4) : 0;
      const kk = Math.min(1, ds * 30);
      this.schwung = (this.schwung || 0) + (kZiel - (this.schwung || 0)) * kk; this.schwungC = (this.schwungC || 0) + (cZiel - (this.schwungC || 0)) * kk;
      if (this.schwung > 0.01) {
        this.rotBoneWorld(BN[leg].Thigh, 'side', -0.95 * this.schwung);
        this.rotBoneWorld(BN[leg].Calf, 'side', 0.5 * this.schwungC);
      }
    } else if (T && tw > 0.01 && T.legs) {
      // Beine/Arme der Technik (Schussbein hoch, Hacke nach hinten, Arme zum Ausgleich)
      this.rotBoneWorld(BN[leg].Thigh, 'side', T.thigh * tw);
      if (T.calf) this.rotBoneWorld(BN[leg].Calf, 'side', T.calf * tw);
      if (T.twist) this.rotBoneWorld(BN[leg].Thigh, 'up', T.twist * (leg === 'R' ? 1 : -1) * tw);
      if (T.thigh2) this.rotBoneWorld(BN[other].Thigh, 'side', T.thigh2 * tw);
      if (T.calf2) this.rotBoneWorld(BN[other].Calf, 'side', T.calf2 * tw);
      this.armePose(T, tw, leg);
      if (T.nod) this.rotBoneWorld('Bip01_Head', 'side', T.nod * tw);
      if (T.spreiz) for (const sd of ['L', 'R']) this.rotBoneWorld(BN[sd].Thigh, 'fwd', (sd === 'L' ? 1 : -1) * T.spreiz * tw);
      if (T.abd) this.rotBoneWorld(BN[leg].Thigh, 'fwd', (leg === 'L' ? 1 : -1) * T.abd * tw);
      if (T.abd2) this.rotBoneWorld(BN[other].Thigh, 'fwd', (other === 'L' ? 1 : -1) * T.abd2 * tw);
    } else if (kt < 0.4) {
      // Schuss/Pass: Schussbein schwingt nach vorn
      const k = Math.sin(Math.min(1, kt / 0.4) * Math.PI);
      this.rotBoneWorld(BN[leg].Thigh, 'side', -0.95 * k);
      this.rotBoneWorld(BN[leg].Calf, 'side', 0.5 * k * (1 - kt / 0.4));
    }
    // Arme: Ball halten (vor der Brust), Hechtsprung (gestreckt über dem Kopf), bereit (leicht geöffnet)
    if (this.holdW > 0.01 || this.dive > 0.01 || this.ready > 0.05) {
      const locker = this.dive > 0.01 && this.kuschel && pl.P && pl.P.hechtLocker > 0;
      const seitl = pl.P && pl.P.torwartArme, bw = seitl ? this.ready * (1 - this.dive) * (1 - this.holdW) : 0; // Peter 25.12.: Hände seitlicher
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1;
        const up = (locker ? 0 : this.dive * 2.4) + this.holdW * 0.72 * (locker ? 1 - this.dive : 1) + this.ready * (seitl ? 0.3 : 0.45) * (1 - this.dive);
        this.rotBoneWorld(BN[s].UpperArm, 'side', -up);
        this.rotBoneWorld(BN[s].UpperArm, 'fwd', sg * (this.holdW * 0.12 + (seitl ? 0.95 * bw : this.ready * 0.35)));
        if (this.holdW > 0.01) { this.rotBoneWorld(BN[s].Forearm, 'side', -0.55 * this.holdW); this.rotBoneWorld(BN[s].Forearm, 'up', sg * -0.38 * this.holdW); }
      }
      if (locker) this.hechtPose(st, ds); else this.armZ = null;
    }
    // n6 Fan-Edit: Jubel mit hochgerissenen Armen (V über dem Kopf), st.armeHoch 0…1
    const ah = st.armeHoch || 0;
    if (ah > 0.01) for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; this.rotBoneWorld(BN[s].UpperArm, 'side', -2.55 * ah); this.rotBoneWorld(BN[s].UpperArm, 'fwd', sg * 0.5 * ah); this.rotBoneWorld(BN[s].Forearm, 'side', -0.25 * ah); }
    if (st.tanz) this.tanzen(st.tanz); // Peter 26.12.: Siegestanz
    if (this.ik && this.tbS > 0.01) this.seitschritt(); // W1: Nachstellschritt (vor der Boden-IK, die den Fuß nur anhebt)
    if (this.ik && this.gelenke && !(this.akroPose && this.spezialHub(pl, st, ds))) this.ausfall(kt, dt);
    this.tanzLuft = !!(st.tanz && Math.abs(st.tanz.pitch) > 0.6); // im Salto keine Füße zum Boden ziehen
    if (this.dive > 0.01 && this.kuschel && pl.P && pl.P.hechtLiegt > 0) this.liegHub(); // vor der Boden-IK: sie übernimmt beim Aufrichten weich
    if (this.ik) this.fussIK(pl, kt, dt);
    if (this.glatt && Avatar.beinFix !== false) this.ristDrehen(pl, kt, ds, kb);
    if (this.glatt && this.traeg) this.traegheit(dt, ds === 1);
  }

  // n5 Sicherheitsnetz (siehe TR_GRENZE): Eingang = fertige Pose dieses Bildes, Ausgang = Pose mit abklingendem Versatz
  traegheit(dt, neu) {
    const ziele = this._trZiele || (this._trZiele = [...TR_KNOCHEN.map((n) => this.bones[n]).filter(Boolean), this.tilt]);
    if (!this.tr) this.tr = ziele.map(() => ({ ein: new THREE.Quaternion(), aus: new THREE.Quaternion(), ausV: new THREE.Quaternion(), off: new THREE.Quaternion(), an: false, pEin: new THREE.Vector3(), pOff: new THREE.Vector3(), pAus: new THREE.Vector3(), pAusV: new THREE.Vector3() }));
    if (this.trNeu || neu) { // (wieder) aufsetzen ohne Neuanlage: alles auf die jetzige Pose
      for (let i = 0; i < ziele.length; i++) {
        const b = ziele[i], z = this.tr[i];
        z.ein.copy(b.quaternion); z.aus.copy(b.quaternion); z.ausV.copy(b.quaternion); z.off.identity(); z.an = false;
        z.pEin.copy(b.position); z.pAus.copy(b.position); z.pAusV.copy(b.position); z.pOff.set(0, 0, 0);
      }
      this.trNeu = false; this.trAn = 0;
      return;
    }
    // Sprung, wenn der Winkel zur letzten Eingabe > Grenze: |q·q'| < cos(Grenze/2) (ohne acos)
    const f60 = Math.max(1, dt * 60), cG = Math.cos(Math.min(3, TR_GRENZE * f60) / 2);
    const weg2 = (TR_WEG * f60) ** 2, abkl = Math.exp(-dt / TR_TAU);
    let an = 0;
    for (let i = 0; i < ziele.length; i++) {
      const b = ziele[i], z = this.tr[i], q = b.quaternion, e = z.ein;
      const dot = Math.abs(e.x * q.x + e.y * q.y + e.z * q.z + e.w * q.w);
      const sprung = dot < cG;
      const tilt = b === this.tilt, pSprung = tilt && z.pEin.distanceToSquared(b.position) > weg2; // Höhe/Absenken des Körpers
      e.copy(q);
      // Versatz = die alte Bewegung ein Bild weitergeführt (Ausgabe + letzte Änderung) relativ zur neuen Pose – so bleibt die
      // Geschwindigkeit stetig, die Figur hält nicht kurz an
      if (sprung) { _qa.copy(z.aus).multiply(_qi.copy(z.ausV).invert()).multiply(z.aus); z.off.copy(_qa).multiply(_qi.copy(q).invert()); z.an = true; this.trN++; }
      if (pSprung) { z.pOff.copy(z.pAus).multiplyScalar(2).sub(z.pAusV).sub(b.position); z.an = true; this.trN++; }
      if (tilt) z.pEin.copy(b.position);
      if (z.an) {
        z.off.slerp(_qa.identity(), 1 - abkl); z.pOff.multiplyScalar(abkl);
        if (z.off.w > 0.99995 && z.pOff.lengthSq() < 1e-6) { z.off.identity(); z.pOff.set(0, 0, 0); z.an = false; }
        else {
          if (!tilt && !this.touched.has(b)) this.touched.set(b, q.clone());
          q.premultiply(z.off);
          if (tilt) b.position.add(z.pOff);
          an++;
        }
      }
      z.ausV.copy(z.aus); z.aus.copy(q);
      if (tilt) { z.pAusV.copy(z.pAus); z.pAus.copy(b.position); }
    }
    this.trAn = an; // klingt noch ein Versatz aus, bleiben die Schichten an (sonst fiele er mit dem Netz weg)
  }


  // n4 Fuß-IK (Audit #5), nur wenn prozedurale Schichten aktiv sind (sonst stehen die Clips von selbst auf dem Boden):
  //  • Boden: aufrecht (kein Hechtsprung/Grätsche/Luftball/Liegen) dürfen Knöchel und Zehen nicht unter ihre Ruhehöhe –
  //    Stemmschritt und Rücklage drückten die Füße bisher in den Rasen. Nur anheben, nie herunterziehen.
  //  • Ballkontakt: das Schussbein (wie die Schwung-Schicht: kickFoot) greift beim Kontakt zum Kontaktpunkt aus der Simulation
  //    (Ball beim Sprung von kickT auf 0) und blendet in KICK_T = 0,12 s aus – der Fuß trifft den Ball sichtbar.
  // Peter 31.12.2026 („Innen und außenrist sind immer noch vertauscht“): Die Pose behielt das Bein der vorigen Bewegung (Dribbeln), die Figur
  // schoss dann mit dem anderen Bein, und aus dem Innenrist wurde im Bild ein Außenrist. Jetzt gilt beim Ballkontakt immer das Bein der
  // Simulation. Die Winkel wandern mit (Schussbein ↔ anderes Bein), damit kein Bein springt; die Feder zieht sie dann in die neue Pose.
  beinWechsel(neu) {
    const alt = this.techBein; if (alt === neu) return; this.techBein = neu;
    if (!alt || !this.tpGl) return;
    const sw = this.schwung || 0, tw = this.tpW || 0;
    for (const o of [this.tpGl, this.tpV]) for (const [a, b] of [['thigh', 'thigh2'], ['calf', 'calf2'], ['twist', 'twist2'], ['abd', 'abd2'], ['armK', 'armA']]) { const x = o[a] || 0; o[a] = o[b] || 0; o[b] = x; }
    if (sw > 0.01 && tw > 0.2) { this.tpGl.thigh2 -= 0.95 * sw / tw; this.tpGl.calf2 += 0.5 * (this.schwungC || 0) / tw; } // laufender Schwung des alten Beins klingt dort aus
    this.schwung = this.schwungC = 0;
  }
  // Zweiter Teil: Die Oberschenkel-Drehung der Pose kommt über Feder und Einblendung erst nach dem Kontakt (beim Treffen ~3°), Innen- und
  // Außenrist sahen gleich aus. Der Fuß dreht deshalb beim Kontakt selbst: Innenrist Zehen 45° nach außen, Außenrist 30° nach innen.
  ristDrehen(pl, kt, ds, kb) {
    const tech = kb ? kb.tech || '' : kt < 0.22 && (pl.techT ?? 9) < 0.3 ? pl.tech : '', innen = tech === 'innen' || tech === 'innenrist' || tech === 'kurve', aussen = tech === 'aussen' || tech === 'aussenrist';
    const an = (innen || aussen) && !pl.fall && !pl.slide && !(pl.air && pl.air.go);
    if (an) { this.ristSoll = innen ? 0.785 : -0.524; this.ristBein = kb ? (kb.fuss > 0 ? 'R' : 'L') : this.techBein || (pl.kickFoot > 0 ? 'R' : 'L'); }
    this.ristW = (this.ristW || 0) + ((an ? 1 : 0) - (this.ristW || 0)) * Math.min(1, ds * (an ? 32 : 9));
    if (this.ristW < 0.02) { this.ristW = 0; return; }
    const s = this.ristBein, sg = s === 'R' ? 1 : -1, [, , F, Z] = this.bein[s], yaw = this.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), c = Math.cos(this.ristSoll), n = Math.sin(this.ristSoll) * sg;
    IK.c.setFromMatrixPosition(F.matrixWorld); IK.z.setFromMatrixPosition(Z.matrixWorld).sub(IK.c); const l = IK.z.length() || 1; IK.z.divideScalar(l);
    // ganze Fußrichtung (Knöchel → Zehen), nicht nur die Hochachse: im Lauf zeigt der Fuß beim Kontakt oft noch nach unten oder hinten
    const y = Math.max(-0.7, Math.min(0, (this.ruhe.zeh - this.ruhe.knoechel) / l)), h = Math.sqrt(1 - y * y);
    _v.set((fx * c - fz * n) * h, y, (fz * c + fx * n) * h); // rechts der Figur = (−fz, fx)
    if (!this.touched.has(F)) this.touched.set(F, F.quaternion.clone());
    IK.qK.setFromUnitVectors(IK.z, _v); IK.qH.identity().slerp(IK.qK, this.ristW);
    F.matrixWorld.decompose(IK.p, IK.qF, IK.s); F.parent.matrixWorld.decompose(IK.p, IK.qP, IK.s);
    F.quaternion.copy(IK.qP.invert().multiply(IK.qH.multiply(IK.qF))); F.updateMatrixWorld(true);
  }
  fussIK(pl, kt, dt = 1 / 60) {
    const t0 = Avatar.ikMessen ? performance.now() : 0; // Zeitmessung nur in Tests (performance.now kostet am Handy)
    const aufrecht = !this.tanzLuft && this.dive < 0.2 && !pl.slide && !pl.fall && !(pl.air && pl.air.go);
    // Gewicht: vor dem Kontakt (nur Wiederholung) weich ein, danach vom vollen Gewicht weich aus; sonst Kontakt-Kurve
    const ein = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    const sp = this.gelenke ? 1 : 0.85; // n11: mit Gelenkgrenzen trifft das Körperteil ganz
    const kw = !this.kickPunkt || (!this.kopfTritt && !fussKontakt(this.kickTech)) ? 0 : this.kickVor !== null ? sp * ein(1 - this.kickVor / 0.12)
      : this.vorKick ? (this.seitKontakt < 0.15 ? sp * (1 - ein(Math.max(0, this.seitKontakt) / 0.15)) : 0) : kickGewicht(kt, this.glatt ? KICK_AN : 0, sp);
    const vorher = this.kickVor !== null || this.vorKick; // Ziel bewegt sich schon stetig → ohne Feder (die liefe hinterher)
    const rest = this.glatt && (this.ikOff.L[0] || this.ikOff.L[1] || this.ikOff.L[2] || this.ikOff.R[0] || this.ikOff.R[1] || this.ikOff.R[2]);
    if (!aufrecht && kw <= 0 && !rest) return;
    const R = this.ruhe, yaw = this.root.rotation.y, pol = [Math.sin(yaw), 0, Math.cos(yaw)];
    const kickSeite = this.vorKick ? (this.kickFussVor > 0 ? 'R' : 'L') : this.glatt && this.techBein && this.tpW > 0.05 ? this.techBein : pl.kickFoot > 0 ? 'R' : 'L';
    for (const s of ['L', 'R']) {
      const [T, C, F, Z] = this.bein[s];
      // Matrizen sind aktuell (updateMatrixWorld vor den Schichten, rotBoneWorld/IK aktualisieren ihre Teilbäume) → direkt
      // lesen statt getWorldPosition (das rechnet je Aufruf die ganze Elternkette neu: am Handy ~1 ms für 6 Figuren)
      IK.a.setFromMatrixPosition(T.matrixWorld); IK.b.setFromMatrixPosition(C.matrixWorld); IK.c.setFromMatrixPosition(F.matrixWorld);
      let tx = IK.c.x, ty = IK.c.y, tz = IK.c.z, an = false;
      const kick = kw > 0 && s === kickSeite;
      if (this.glatt) {
        // n5: Versatz zum Ball folgt einer Feder – bei Dribbel-Kontakten im 0,3-s-Takt und weit entferntem Ball sprang
        // der Fuß sonst in 1–2 Bildern bis 1 m
        if (kick) {
          const k = this.kickZielTeil(s, R);
          IKZ[0] = (k[0] - tx) * kw; IKZ[1] = (k[1] - ty) * kw; IKZ[2] = (k[2] - tz) * kw;
          // (n11: Luftball-Treffer dürfen weiter greifen – die Pose bringt das Bein nur grob hin)
          // (W1712: Spezialkicks mit den neuen Posen bis 1 m – die Pose zeigt die Bewegung, das Körperteil muss am Ball sein)
          const iM = this.gelenke && this.kickPunkt[1] > 0.45 ? (this.akroPose && SPEZIAL_POSE[this.kickTech] ? IK_MAX_SPEZIAL : IK_MAX_LUFT) : IK_MAX;
          const l = Math.hypot(IKZ[0], IKZ[1], IKZ[2]); if (l > iM && !(vorher && !this.kickWeit)) { IKZ[0] *= iM / l; IKZ[1] *= iM / l; IKZ[2] *= iM / l; }
        } else IKZ[0] = IKZ[1] = IKZ[2] = 0;
        const o = this.ikOff[s], ov = this.ikVel[s];
        if (vorher) { o[0] = IKZ[0]; o[1] = IKZ[1]; o[2] = IKZ[2]; ov.fill(0); }
        else if (kick || o[0] || o[1] || o[2] || ov[0] || ov[1] || ov[2]) federKritVek(o, ov, IKZ, dt, W_IK);
        // ausgeklungen (< 8 mm, kaum noch Tempo) → IK aus (spart die Bein-Lösung, die Kante ist unsichtbar)
        if (!kick && Math.abs(o[0]) + Math.abs(o[1]) + Math.abs(o[2]) < 0.008 && Math.abs(ov[0]) + Math.abs(ov[1]) + Math.abs(ov[2]) < 0.15) { o.fill(0); ov.fill(0); }
        if (Math.abs(o[0]) + Math.abs(o[1]) + Math.abs(o[2]) > 0.001) { tx += o[0]; ty += o[1]; tz += o[2]; an = true; }
      } else if (kick) {
        const k = this.kickZielTeil(s, R);
        tx += (k[0] - tx) * kw; ty += (k[1] - ty) * kw; tz += (k[2] - tz) * kw; an = true;
      }
      if (aufrecht && !kick && !(this.glatt && an && ty > IK.c.y + 0.02)) {
        IK.z.setFromMatrixPosition(Z.matrixWorld);
        const hub = bodenHub(IK.c.y, IK.z.y, R.knoechel - 0.01, R.zeh - 0.01, 0);
        if (hub > 0.002) { ty += hub; an = true; }
      }
      if (!an) continue;
      // n11: Gelenkgrenzen (gelenke.js) – Hüfte (Beugung, Abspreizen) und Knie bleiben in der Tabelle
      if (this.gelenke) { const z = begrenzeZiel(IK.a.toArray(), IK.a.distanceTo(IK.b), IK.b.distanceTo(IK.c), [tx, ty, tz], this.koerperAchsen(), s === 'R' ? 1 : -1, kick && this.kickTech === 'rabona' ? GRENZEN_RABONA : undefined); tx = z[0]; ty = z[1]; tz = z[2]; }
      const L = zweiKnochen(IK.a.toArray(), IK.b.toArray(), IK.c.toArray(), [tx, ty, tz], this.koerperAchsen().fwd);
      for (const b of [T, C, F]) if (!this.touched.has(b)) this.touched.set(b, b.quaternion.clone());
      T.matrixWorld.decompose(IK.p, IK.qT, IK.s); C.matrixWorld.decompose(IK.p, IK.qC, IK.s); F.matrixWorld.decompose(IK.p, IK.qF, IK.s);
      T.parent.matrixWorld.decompose(IK.p, IK.qP, IK.s);
      IK.qH.fromArray(L.qHuefte); IK.qK.fromArray(L.qKnie);
      IK.hip.multiplyQuaternions(IK.qH, IK.qT);                        // Oberschenkel neu (Welt)
      IK.knee.multiplyQuaternions(IK.qH, IK.qK).multiply(IK.qC);        // Unterschenkel neu (Welt)
      T.quaternion.copy(IK.qP.invert().multiply(IK.hip));
      C.quaternion.copy(IK.qP.copy(IK.hip).invert().multiply(IK.knee));
      F.quaternion.copy(IK.qP.copy(IK.knee).invert().multiply(IK.qF));  // Fuß behält seine Welt-Ausrichtung
      T.updateMatrixWorld(true);
      this.ikN++;
    }
    if (t0) this.ikZeit += performance.now() - t0;
  }

  // n11 Ausfallschritt: liegt der Treffpunkt beim Kontakt weiter weg, als das kurze Kuscheltier-Bein reicht, rückt die ganze Figur
  // bis 0,2 m zum Ball (nur Grafik, so lange der Kontakt dauert) – die Sim-Reichweite ist für die alten, längeren Beine gebaut
  ausfall(kt, dt = 1 / 60) {
    // 0.26: live erfährt die Figur den Treffpunkt erst im Kontaktbild – der volle Versatz sprang dort in einem Bild bis 20 cm.
    // Jetzt folgt er einer Feder; die Wiederholung kennt den Treffpunkt vorher und blendet weiter selbst ein (kickVor/vorKick).
    const o = this.ausO, ov = this.ausV, Z = this.ausZ; Z[0] = Z[1] = Z[2] = 0;
    this.ausfallZiel(kt, Z);
    if (this.kickVor !== null || this.vorKick || !this.fliess) { o[0] = Z[0]; o[1] = Z[1]; o[2] = Z[2]; ov.fill(0); }
    else if (Z[0] || Z[1] || Z[2] || o[0] || o[1] || o[2]) {
      federKritVek(o, ov, Z, dt, this.kickPunkt && this.kickPunkt[1] > 0.9 ? W_AUS_HOCH : W_AUS);
      if (!(Z[0] || Z[1] || Z[2]) && Math.hypot(o[0], o[1], o[2]) < 0.001 && Math.hypot(ov[0], ov[1], ov[2]) < 0.03) { o.fill(0); ov.fill(0); }
    }
    if (!(o[0] || o[1] || o[2])) return;
    this.root.position.x += o[0]; this.root.position.y += Math.max(0, o[1]); this.root.position.z += o[2];
    this.root.updateMatrixWorld(true);
  }
  ausfallZiel(kt, Z) {
    if (!this.kickPunkt) return;
    const kv = this.kickVor, w = kv !== null ? 1 - kv / 0.12 : this.vorKick ? Math.max(0, 1 - this.seitKontakt / 0.15) : kt < 0.15 ? 1 - kt / 0.15 : 0;
    if (w <= 0) return;
    const [T, C, F] = this.bein.R;
    if (!this.beinL) { IK.a.setFromMatrixPosition(T.matrixWorld); IK.b.setFromMatrixPosition(C.matrixWorld); IK.c.setFromMatrixPosition(F.matrixWorld); this.beinL = IK.a.distanceTo(IK.b) + IK.b.distanceTo(IK.c); }
    IK.a.setFromMatrixPosition(T.matrixWorld);
    const dx = this.kickPunkt[0] - IK.a.x, dy = this.kickPunkt[1] - IK.a.y, dz = this.kickPunkt[2] - IK.a.z, d = Math.hypot(dx, dy, dz);
    const need = Math.min(0.2, Math.max(0, d - (this.beinL + BALL_R + 0.04)));
    if (need < 0.005) return;
    const k = need * w / (d || 1);
    Z[0] = dx * k; Z[1] = Math.max(0, dy) * k; Z[2] = dz * k;
  }

  // W1 (Peter 02.12.: „torwart soll im torraum auch seitlich und rückwärts gehen können und immer weg vom tor sehen“): Gangart der
  // letzten Hand im Torraum. An mit ?torwartblick (pl.P) für den Tormann im Blick-Zustand (pl.blick === 1 – live aus der Sim, in der
  // Wiederholung aus der Aufzeichnung), solange er auf den Füßen ist. Bewegung relativ zum gezeichneten Körper:
  // entlang a (vorn +), quer l (zur rechten Seite der Figur +). Rückgabe {v: Tempo der Lauf-Clips = |a|, rueck: Clips rückwärts,
  // grund: Grundhaltung 0…1} oder null (aus: alles wie bisher). Nebenbei this.tbS = Gewicht des Nachstellschritts (quer ab 30°
  // neben der Blickrichtung ein, ab 53° ganz, ab 0,12 m/s quer), this.ssU = seine Phase (läuft mit dem Querweg vor oder zurück –
  // Richtungswechsel ohne Sprung), this.ssS = Querweg je Zyklus (mit dem Tempo länger, höchstens SS_SMAX Beinlängen).
  torwartGang(pl, st, face, ds, dt) {
    const hm = pl.hand ? pl.hand.mode : 'none';
    const an = !!(pl.P && pl.P.torwartblick) && !!st.keeper && pl.blick === 1 && hm !== 'dive' && hm !== 'ground' &&
      !pl.slide && !pl.fall && !(pl.air && pl.air.go);
    let ziel = 0, out = null, l = 0;
    if (an) {
      const c = Math.cos(face), s = Math.sin(face), vx = pl.vx || 0, vz = pl.vz || 0;
      const a = vx * c + vz * s, v = Math.hypot(vx, vz);
      l = -vx * s + vz * c;
      if (this.ik && v > 1e-3) ziel = ss01(0.5, 0.8, Math.abs(l) / v) * ss01(0.12, 0.35, Math.abs(l));
      out = { v: Math.abs(a), rueck: a < -0.05, grund: st.holding ? 0 : 0.7 };
    }
    this.tbS += (ziel - this.tbS) * Math.min(1, ds * 8);
    if (this.tbS < 2e-3 && !ziel) { this.tbS = 0; this.ssU = SS_RUHE; return out; }
    if (!this.beinLen) this.beinLaenge();
    this.ssS = this.beinLen * Math.min(SS_SMAX, 0.45 + 0.25 * Math.abs(l));
    this.ssU = (((this.ssU + l * dt / this.ssS) % 1) + 1) % 1;
    return out;
  }
  beinLaenge() {
    const [T, C, F] = this.bein.R;
    this.root.updateMatrixWorld(true);
    IK.a.setFromMatrixPosition(T.matrixWorld); IK.b.setFromMatrixPosition(C.matrixWorld); IK.c.setFromMatrixPosition(F.matrixWorld);
    this.beinLen = IK.a.distanceTo(IK.b) + IK.b.distanceTo(IK.c);
  }
  // W1: Nachstellschritt über die Bein-IK (nach Clips und Arm-Schichten, vor der Boden-IK). Querachse e = zur rechten Seite der Figur.
  // Je Zyklus (Phase u): rechter Fuß schwingt in [0, q), linker in [q, 2q), danach stehen beide (Nachstellen). Ein stehender Fuß wandert
  // relativ zum Körper genau mit dem Querweg zurück – er steht auf dem Rasen, kein Gleiten –, der schwingende setzt x1 neben seiner
  // Grundstellung wieder auf und hebt dabei bis SS_HUB Beinlängen ab. Nach rechts führt so der rechte Fuß (Seitschritt), der linke
  // stellt nach; läuft die Phase rückwärts (Bewegung nach links), wird derselbe Ablauf zum Nachstellschritt nach links. Kein
  // Überkreuzen: die Füße kommen sich höchstens bis auf die Spur der Grundhaltung nahe (mindestens SS_ENG Beinlängen zwischen den Knöcheln),
  // weitester Stand = Spur + Querweg je Zyklus. Ausgang ist die Pose der Clips (Grundhaltung), Gewicht this.tbS.
  seitschritt() {
    const w = this.tbS, u = this.ssU, S = this.ssS, q = SS_Q;
    const yaw = this.root.rotation.y, ex = -Math.cos(yaw), ez = Math.sin(yaw); // rechts der Figur (Welt)
    const FR = this.bein.R[2], FL = this.bein.L[2];
    IK.a.setFromMatrixPosition(FR.matrixWorld); IK.b.setFromMatrixPosition(FL.matrixWorld);
    const breit = (IK.a.x - IK.b.x) * ex + (IK.a.z - IK.b.z) * ez; // Fußabstand quer in der Pose der Clips
    const D = q * S + Math.max(0, SS_ENG * this.beinLen - breit), lauf = (1 - q) * S, hub = SS_HUB * this.beinLen;
    const x1R = lauf / 2 + D / 2, x1L = lauf / 2 - D / 2;
    // (Schwung: in Weltlage weich von Abheben bis Aufsetzen – Weg S, davon q·S vom Körper mitgenommen –, sonst schleifte der Fuß
    // beim Abheben und Aufsetzen mit dem Körpertempo über den Rasen; quer erst, wenn er abgehoben hat, und vor dem Aufsetzen fertig)
    const swing = (x1, k) => x1 - lauf + S * ease((k - 0.12) / 0.76) - q * S * k;
    let oR, oL, hR = 0, hL = 0;
    if (u < q) { const k = u / q; oR = swing(x1R, k); hR = hub * Math.sin(Math.PI * k); } else oR = x1R - (u - q) * S;
    if (u >= q && u < 2 * q) { const k = (u - q) / q; oL = swing(x1L, k); hL = hub * Math.sin(Math.PI * k); } else oL = x1L - ((u - 2 * q + 1) % 1) * S;
    this.ssLage = { R: oR, L: oL, hR, hL }; // (Tests)
    // Höhe: Knöchel auf dem Rasen (die Pose der Clips steht in der Hocke tiefer, die Boden-IK höbe den Fuß danach nur bis zum Boden –
    // der Hub ginge verloren), Körper ist um tief abgesenkt, dazu der Hub des Schwungfußes
    const tief = w * S * (SS_TIEF + SS_WIPP * ssSpreiz(u)), boden = this.ruhe.knoechel - 0.005;
    IK.c.setFromMatrixPosition(FR.matrixWorld);
    this.beinAuf('R', IK.c.x + ex * oR * w, Math.max(IK.c.y + tief, boden) + hR * w, IK.c.z + ez * oR * w);
    IK.c.setFromMatrixPosition(FL.matrixWorld);
    this.beinAuf('L', IK.c.x + ex * oL * w, Math.max(IK.c.y + tief, boden) + hL * w, IK.c.z + ez * oL * w);
  }
  // W1: Bein s mit dem Knöchel auf (tx, ty, tz) (Welt) stellen – Zwei-Knochen-IK mit Gelenkgrenzen wie fussIK, der Fuß behält seine
  // Welt-Ausrichtung
  beinAuf(s, tx, ty, tz) {
    const [T, C, F] = this.bein[s];
    IK.a.setFromMatrixPosition(T.matrixWorld); IK.b.setFromMatrixPosition(C.matrixWorld); IK.c.setFromMatrixPosition(F.matrixWorld);
    if (this.gelenke) { const z = begrenzeZiel(IK.a.toArray(), IK.a.distanceTo(IK.b), IK.b.distanceTo(IK.c), [tx, ty, tz], this.koerperAchsen(), s === 'R' ? 1 : -1); tx = z[0]; ty = z[1]; tz = z[2]; }
    const L = zweiKnochen(IK.a.toArray(), IK.b.toArray(), IK.c.toArray(), [tx, ty, tz], this.koerperAchsen().fwd);
    for (const b of [T, C, F]) if (!this.touched.has(b)) this.touched.set(b, b.quaternion.clone());
    T.matrixWorld.decompose(IK.p, IK.qT, IK.s); C.matrixWorld.decompose(IK.p, IK.qC, IK.s); F.matrixWorld.decompose(IK.p, IK.qF, IK.s);
    T.parent.matrixWorld.decompose(IK.p, IK.qP, IK.s);
    IK.qH.fromArray(L.qHuefte); IK.qK.fromArray(L.qKnie);
    IK.hip.multiplyQuaternions(IK.qH, IK.qT);
    IK.knee.multiplyQuaternions(IK.qH, IK.qK).multiply(IK.qC);
    T.quaternion.copy(IK.qP.invert().multiply(IK.hip));
    C.quaternion.copy(IK.qP.copy(IK.hip).invert().multiply(IK.knee));
    F.quaternion.copy(IK.qP.copy(IK.knee).invert().multiply(IK.qF));
    T.updateMatrixWorld(true);
  }
  // Knochen um eine Drehung in Weltkoordinaten weiterdrehen
  drehWelt(b, Q) {
    if (!this.touched.has(b)) this.touched.set(b, b.quaternion.clone());
    b.parent.matrixWorld.decompose(_w, _q, _s);
    b.quaternion.premultiply(_q).premultiply(Q).premultiply(_q.invert()); b.updateMatrixWorld(true);
  }
  // Peter 02.01.2027: im Hechtsprung und am Boden locker statt wie ein Brett: Arme gestreckt über den Kopf zum Ball, oberes Knie
  // angewinkelt. Achsen des gekippten Körpers (vorher Achsen der stehenden Figur → die Arme blieben im Liegen an der Hüfte)
  hechtPose(st, ds) {
    const H = this._hp || (this._hp = { q: new THREE.Quaternion(), qi: new THREE.Quaternion(), Q: new THREE.Quaternion(), R: new THREE.Quaternion(), S: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3() });
    const w = ease(this.dive), land = this.landW || 0;
    H.q.copy(this.root.quaternion).multiply(this.tilt.quaternion); H.qi.copy(H.q).invert(); H.S.set(1, 0, 0).applyQuaternion(H.q);
    if (!this.armZ) this.armZ = { L: [new THREE.Vector3(0.3, 1, 0.4), new THREE.Vector3(0, 1, 0.3)], R: [new THREE.Vector3(-0.3, 1, 0.4), new THREE.Vector3(0, 1, 0.3)] };
    this.armStreck(1 + 0.65 * w); this.root.updateMatrixWorld(true);
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, oben = Math.max(0, sg * H.S.y), arm = this.bones[BN[s].UpperArm], ua = this.bones[BN[s].Forearm], hand = this.bones[`Bip01_${s}_Hand`];
      this.drehWelt(arm, H.Q.setFromAxisAngle(H.S, -2.4 * w));
      for (const t of [0, 1]) { // Oberarm am großen Kopf vorbei (oberer seitlich, unterer vor dem Gesicht), Unterarm darüber hinaus; ist der Ball nah, zu ihm
        const b = t ? ua : arm, kind = t ? hand : ua;
        H.a.setFromMatrixPosition(b.matrixWorld);
        if (t) H.d.set(sg * -0.45 * oben, 1, 0.3); else H.d.set(sg * (0.05 + 0.37 * oben), 1, 0.65 - 0.4 * oben);
        H.d.normalize();
        if (st.ball) {
          H.b.set(st.ball[0], st.ball[1], st.ball[2]).sub(H.a); const l = H.b.length(), k = Math.max(0, Math.min(1, (1.7 - l) / 0.7));
          if (k > 0 && l > 0.05) { H.b.divideScalar(l).applyQuaternion(H.qi); H.b.y = Math.max(0.6, H.b.y); H.d.lerp(H.b.normalize(), (t ? 0.8 : 0.35) * k); }
        }
        const Z = this.armZ[s][t].lerp(H.d.normalize(), Math.min(1, ds * 14)); H.d.copy(Z).normalize().applyQuaternion(H.q);
        H.d.y = Math.max(H.d.y, -1 + land * 0.75); H.d.normalize(); // am Boden nicht in den Rasen greifen
        H.b.setFromMatrixPosition(kind.matrixWorld).sub(H.a).normalize();
        this.drehWelt(b, H.Q.identity().slerp(H.R.setFromUnitVectors(H.b, H.d), w));
      }
      const knie = w * (0.45 + 0.55 * land) * (0.15 + 0.85 * oben);
      H.b.set(0, 0, 1).applyQuaternion(H.q); // oberes Bein zusätzlich abgespreizt, damit man das Knie auch von vorne sieht
      this.drehWelt(this.bones[BN[s].Thigh], H.Q.setFromAxisAngle(H.b, sg * 0.55 * (1 - land) * oben * w)); this.drehWelt(this.bones[BN[s].Thigh], H.Q.setFromAxisAngle(H.S, -(1.35 + 0.25 * land) * knie)); this.drehWelt(this.bones[BN[s].Calf], H.Q.setFromAxisAngle(H.S, (2.0 + 0.4 * land) * knie));
    }
  }
  // Arme strecken wie im Zeichentrick (die Plüsch-Ärmchen reichen sonst nicht über den Kopf); 1 = normale Länge
  armStreck(k) {
    const B = this._arm0 || (this._arm0 = ['L', 'R'].flatMap((s) => [this.bones[BN[s].Forearm], this.bones[`Bip01_${s}_Hand`]]).map((b) => [b, b.position.clone()]));
    for (const [b, p] of B) b.position.copy(p).multiplyScalar(k);
    this.armLang = k > 1;
  }
  // Peter 02.01.2027: Landung nach dem Hechtsprung. Tiefster Punkt der fertigen Haltung (wenige Randpunkte der Haut + Handschuhe):
  // gelandet liegt er genau am Rasen, beim Abspringen und Aufstehen steckt nichts darin
  liegHub() {
    const body = this.haut, I = randPunkte(this.name, body);
    let low = 9;
    for (let k = 0; k < I.length; k++) low = Math.min(low, body.getVertexPosition(I[k], _lh).applyMatrix4(body.matrixWorld).y);
    for (const g of this.gloves) if (g.visible) low = Math.min(low, _lh.setFromMatrixPosition(g.matrixWorld).y - 0.082);
    low += 0.015; // Plüsch drückt sich leicht in den Rasen
    const w = (this.landW || 0) * Math.min(1, this.dive * 1.25), u = Math.min(1, this.dive / 0.25), hub = low < 0 ? -low * u * u * (3 - 2 * u) : -low * w;
    if (Math.abs(hub) < 0.0005) return;
    this.tilt.position.y += hub; this.root.updateMatrixWorld(true);
  }
  // W1712: Spezialkick – die Sim plant den Treffpunkt für die alten, langen Beine (Ball bis ~2 m hoch). Damit das Körperteil der
  // Kuscheltier-Figur sichtbar am Ball ist, hebt/schiebt die Grafik den ganzen Körper über den Flug weich zum Ball (wie der Ausfallschritt,
  // aber bis 0,8 m und schon ab dem Absprung; danach 0,35 s zurück). true = aktiv (statt ausfall).
  spezialHub(pl, st, ds) {
    const a = pl.air, kb = st.kickBald;
    let w = 0;
    if (a && a.go && SPEZIAL_POSE[a.tech] && st.t != null) {
      const u = Math.min(1, Math.max(0, (st.t - a.t0) / Math.max(0.05, a.tc - a.t0)));
      if (a.cx != null) { this.hubZiel = [a.cx, a.cy, a.cz]; w = ease(u / 0.9); }
      else if (kb) { this.hubZiel = [kb.x, kb.y, kb.z]; w = ease(1 - kb.dt / 0.12); } // Wiederholung: Treffpunkt erst kurz vorher bekannt
      this.hubNach = 0; this.hubTech = a.tech;
    } else if (this.hubZiel && (this.hubNach += ds) < 0.35 && (pl.tech === this.hubTech || (pl.fall && pl.fall.tech === this.hubTech))) w = 1 - ease(this.hubNach / 0.35);
    else { this.hubZiel = null; this.hubW = 0; return false; }
    if (!this.hubZiel) return false;
    const [T] = this.bein[this.techBein || (pl.kickFoot > 0 ? 'R' : 'L')];
    if (!this.beinL) this.beinLaenge(), (this.beinL = this.beinLen);
    IK.a.setFromMatrixPosition(T.matrixWorld);
    const Z = this.hubZiel, dx = Z[0] - IK.a.x, dy = Z[1] - IK.a.y, dz = Z[2] - IK.a.z, d = Math.hypot(dx, dy, dz);
    const need = Math.min(0.8, Math.max(0, d - (this.beinL + BALL_R + 0.02)));
    this.hubW = w;
    if (need < 0.005 || w <= 0) return true;
    const k = need * w / (d || 1);
    this.root.position.x += dx * k; this.root.position.y += Math.max(0, dy) * k; this.root.position.z += dz * k;
    this.root.updateMatrixWorld(true);
    return true;
  }
  // W1712: Spezialkick im laufenden Spiel – der Treffpunkt steht im Plan (pl.air.cx/cy/cz), also greift das Körperteil wie in der
  // Wiederholung schon 0,12 s vor dem Kontakt zum Ball (sonst erst danach, der Ball ist dann schon weg). Nur mit den neuen Posen.
  spezialVorgriff(pl, st) {
    const a = pl.air, rb = pl.rabona;
    if (rb && rb.T - rb.t < 0.12) { // W2112 Rabona: der Fuß greift schon im Ausholen hinter dem Standbein durch zum Ball
      const o = this._vg || (this._vg = {}), dt = Math.max(0, rb.T - rb.t), Z = rabonaPunkt(pl, rb.foot, rb.face);
      o.dt = dt; o.x = Z[0] + pl.vx * dt; o.y = BALL_R; o.z = Z[1] + pl.vz * dt; o.tech = 'rabona'; o.fuss = rb.foot; o.rate = 1;
      return o;
    }
    if (!this.akroPose || !a || !a.go || a.cx == null || !SPEZIAL_POSE[a.tech] || st.t == null) return null;
    const dtc = a.tc - st.t;
    if (dtc < 0 || dtc > 0.12) return null;
    const o = this._vg || (this._vg = {});
    o.dt = dtc; o.x = a.cx; o.y = a.cy; o.z = a.cz; o.tech = a.tech; o.fuss = a.foot || pl.kickFoot; o.rate = 1;
    return o;
  }
  // n11: Körperachsen (Welt) aus root + tilt: vorn, oben, rechts (Becken-Rahmen für die Gelenkgrenzen)
  koerperAchsen() {
    const q = _qk.copy(this.root.quaternion).multiply(this.tilt.quaternion);
    const f = _vk.set(0, 0, 1).applyQuaternion(q).toArray(), u = _vk.set(0, 1, 0).applyQuaternion(q).toArray(), l = _vk.set(1, 0, 0).applyQuaternion(q).toArray();
    return { fwd: f, up: u, right: [-l[0], -l[1], -l[2]] };
  }
  // n11: Knöchel-Ziel beim Ballkontakt je Technik: das passende Körperteil (Innenseite, Außenrist, Spann, Ferse) an der
  // Balloberfläche; ohne ?gelenke (Standard an) wie n4 der Spann hinter dem Ball
  kickZielTeil(s, R) {
    if (!this.gelenke) return kickZiel(this.kickPunkt, this.kickVon, BALL_R, R.knoechel);
    const teil = this.akroPose ? spezialTeil(this.kickTech) : kontaktTeil(this.kickTech);
    if (teil === 'kopf' || teil === 'brust' || teil === 'oberschenkel') return kickZiel(this.kickPunkt, this.kickVon, BALL_R, R.knoechel);
    if (teil === 'knie') { // W1712: Flying Knee – Knöchel so setzen, dass das Knie (nicht der Fuß) an der Balloberfläche ist
      const [, C, F] = this.bein[s], P = this.kickPunkt;
      IK.b.setFromMatrixPosition(C.matrixWorld); IK.c.setFromMatrixPosition(F.matrixWorld);
      const nx = P[0] - IK.b.x, ny = P[1] - IK.b.y, nz = P[2] - IK.b.z, nl = Math.hypot(nx, ny, nz) || 1;
      return [P[0] - nx / nl * BALL_R + IK.c.x - IK.b.x, P[1] - ny / nl * BALL_R + IK.c.y - IK.b.y, P[2] - nz / nl * BALL_R + IK.c.z - IK.b.z];
    }
    const hoch = this.kickPunkt[1] > 0.45;
    return zielFuerTeil(this.kickPunkt, this.kickVon, BALL_R, R.knoechel, teil, this.koerperAchsen(), s === 'R' ? 1 : -1, hoch);
  }

  // Peter 09.12. (Rumpf halb so lang): Oberarme abspreizen (siehe Konstruktor), nach dem Clip und vor den Arm-Schichten. Beim Ball-Halten,
  // in der Tormann-Bereitschaft und im Hechtsprung nicht (dort setzen die Schichten eigene Ziele: Pfoten am Ball, Arme gestreckt).
  armeSpreizen() {
    const k = 1 - Math.min(1, Math.max(this.holdW || 0, this.ready || 0, this.dive || 0));
    for (const c of this.armSpreiz) {
      const q = c.b.quaternion;
      if (c.q && q.equals(c.q)) q.copy(c.vor); // der Clip hat den Knochen in diesem Bild nicht gesetzt: nicht aufsummieren
      c.vor.copy(q);
      if (k > 0.001) q.multiply(_qs.setFromAxisAngle(c.achse, c.w * k));
      (c.q || (c.q = new THREE.Quaternion())).copy(q);
    }
  }

  // n9: Ohren wippen im Laufschritt (2 Schläge je Zyklus) und wehen nach hinten, der Schwanz wedelt; im Stand leises Schaukeln.
  // Nur Zier – setzt die Knochen absolut (Ruhe × Drehung), nichts sammelt sich auf.
  // Peter 23.12. („ihre bewegungen besser“): reine Optik über Clips und Technik-Posen – der Körper federt (Absprung streckt, Landung und
  // Schuss stauchen, Laufschritt wippt, im Stand atmet er), neigt sich in Antritt, Bremsen und Kurve, der Kopf schaut zum Ball, die Augen
  // blinzeln, Ohren und Schwanz schwingen nach. ?leben=0 = aus
  lebendig(dt, pl, st, v, face, sofort) {
    const L = this.L, h = Math.min(0.05, Math.max(1e-3, dt)), y = pl.jumpY || 0;
    if (sofort) { L.s = L.sv = L.vor = L.vorV = L.quer = L.querV = L.gier = L.gierV = L.nick = L.nickV = L.ohr = L.ohrV = L.vy = L.a = 0; L.v = v; L.y = y; }
    const ruhig = 1 - Math.min(1, Math.max(this.dive, this.tpW || 0, this.lean * 2)), k = Math.min(1, v / 5);
    const vy = Math.max(-6, Math.min(6, (y - L.y) / h)), a = Math.max(-14, Math.min(14, (v - L.v) / h));
    if (L.y > 0.04 && y <= 0.04 && !sofort) L.sv -= Math.min(2.6, 0.9 + 0.5 * Math.abs(L.vy)); // Landung
    // Ballkontakt: Körper ruhig, sonst verschiebt das Federn den Fuß gegen den Ball (gelenke.test.mjs)
    const schuss = (pl.kickT ?? 9) < 0.22 || this.vorKick || this.kickVor !== null || !!pl.air; L.frei = schuss ? (sofort || (!this.fliess && (pl.kickT ?? 9) < 0.08) ? 0 : Math.max(0, L.frei - h * (this.fliess ? 14 : 24))) : Math.min(1, L.frei + h * 6);
    L.y = y; L.v = v; L.vy += (vy - L.vy) * Math.min(1, h * 20); L.a += (a - L.a) * Math.min(1, h * 7);
    const jubel = this.specialName === 'cheer' || this.specialName === 'cheer2' ? this.specialW : 0;
    const fern = st.ball ? Math.max(0, Math.min(1, (Math.hypot(st.ball[0] - st.x, st.ball[2] - st.z) - 0.8) / 0.6)) : 1; // Ball am Fuß: nicht atmen
    const zS = 0.02 * L.vy + ruhig * (0.03 * k * Math.sin(this.phase * Math.PI * 4 + 0.8) + 0.009 * (1 - k) * fern * Math.sin(this.wT * 2.3)) + 0.05 * jubel * Math.sin(this.wT * 10);
    for (let i = 0; i < 2; i++) { L.sv += ((zS - L.s) * 330 - L.sv * 15) * h / 2; L.s += L.sv * h / 2; L.ohrV += ((-0.05 * L.a - 0.12 * L.vy - L.ohr) * 120 - L.ohrV * 7) * h / 2; L.ohr += L.ohrV * h / 2; }
    L.s = Math.max(-0.15, Math.min(0.13, L.s)); L.ohr = Math.max(-0.7, Math.min(0.7, L.ohr));
    const sf = L.s * L.frei; this.leib.scale.set(1 - 0.55 * sf, 1 + sf, 1 - 0.55 * sf);
    const f = (n, ziel, w) => { const r = federKrit(L[n], L[n + 'V'], ziel, dt, w); L[n] = r[0]; L[n + 'V'] = r[1]; };
    f('vor', ruhig * Math.max(-0.13, Math.min(0.2, 0.012 * v + 0.016 * L.a)), 9);
    f('quer', ruhig * Math.max(-0.17, Math.min(0.17, 0.011 * this.turnRate * v)), 9);
    this.leib.rotation.set(L.vor * L.frei, 0, L.quer * L.frei);
    // Kopf zum Ball (nicht hinter den Rücken)
    let zg = 0, zn = 0;
    if (st.ball && !this.specialName) {
      const dx = st.ball[0] - st.x, dz = st.ball[2] - st.z, d = Math.hypot(dx, dz), w = wrap(Math.atan2(dz, dx) - face), kw = ruhig * Math.min(1, d / 0.8) * Math.min(1, Math.max(0, (2.7 - Math.abs(w)) / 0.7));
      zg = -Math.max(-0.95, Math.min(0.95, w)) * kw; zn = Math.max(-0.5, Math.min(0.32, Math.atan2(1.0 + y - st.ball[1], Math.max(0.7, d)) * 0.7)) * kw;
    }
    f('gier', zg, 11); f('nick', zn - 0.6 * L.vor * L.frei, 11);
    const b = this.bones.Bip01_Head; if (!this.touched.has(b)) this.touched.set(b, b.quaternion.clone());
    b.quaternion.multiply(_qs.setFromAxisAngle(this.kopfA[0], L.gier)).multiply(_qs.setFromAxisAngle(this.kopfA[1], L.nick));
    if (this.fliess) {
      const fr = ruhig * (1 - Math.min(1, this.holdW + this.ready));
      const zA = Math.max(-0.4, Math.min(0.4, 0.028 * L.a)) * fr, zB = Math.max(0, Math.min(0.45, 0.06 * Math.abs(L.vy) + 0.012 * Math.abs(this.turnRate * v))) * fr;
      for (let i = 0; i < 2; i++) { L.armV += ((zA - L.arm) * 90 - L.armV * 9) * h / 2; L.arm += L.armV * h / 2; L.abV += ((zB - L.ab) * 90 - L.abV * 9) * h / 2; L.ab += L.abV * h / 2; }
      if (sofort) L.arm = L.armV = L.ab = L.abV = 0;
      if (Math.abs(L.arm) + Math.abs(L.ab) > 0.004) for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1;
        this.rotBoneWorld(BN[s].UpperArm, 'side', L.arm); this.rotBoneWorld(BN[s].UpperArm, 'fwd', sg * L.ab); this.rotBoneWorld(BN[s].Forearm, 'side', 0.6 * L.arm);
      }
    }
    // Augen: blinzeln, bei Jubel groß, im Hechtsprung zusammengekniffen
    L.blinz -= dt; if (L.blinz < -0.15) L.blinz = 1.6 + Math.random() * 4;
    const lid = L.blinz < 0 ? 1 - 0.92 * Math.sin(Math.PI * Math.min(1, -L.blinz / 0.15)) : 1;
    L.auf += ((1 + 0.1 * jubel - 0.35 * this.dive) - L.auf) * Math.min(1, dt * 10);
    for (const e of this.augen) e.scale.set(this.augX, L.auf * lid * this.augY, 1);
  }
  // Peter 01.01.2027 („weniger steif und unbeweglich“): Gemessen bewegte sich im Stand kein Gelenk über 1°, der Rücken lief als Block mit und beim
  // Schuss schwang nur das Bein. Jetzt: (1) eigene Drehung der Lauf-Clips in Rücken, Schultern und Armen verstärken (Takt bleibt der des Clips),
  // (2) im Stand Gewicht verlagern, (3) Rücken federt in Kurve, Antritt und Schuss nach. Beine und Füße bleiben unberührt (Ballkontakt).
  geschmeidig(dt, pl, st, v, sofort) {
    const L = this.L, B = this.B || (this.B = { m: BW_KNOCHEN.map(([n, g, max]) => ({ n, g, max, b: this.bones[n], q: new THREE.Quaternion(), neu: true })), dr: 0, drV: 0, be: 0, beV: 0, se: 0, seV: 0, ph: this.bwStart ?? Math.random() * 40, st: 0 });
    const h = Math.min(0.05, Math.max(1e-3, dt)), s = Avatar.beweg, kt = pl.kickT ?? 9, luft = pl.air || pl.fall || (pl.slide ? 1 : 0);
    const frei = luft || this.specialName || st.tanz ? 0 : (1 - Math.min(1, Math.max(this.dive, this.holdW || 0, this.lean))) * (1 - 0.7 * Math.min(1, this.ready || 0));
    B.frei = sofort ? frei : (B.frei ?? frei) + (frei - (B.frei ?? frei)) * Math.min(1, h * 10);
    const k = B.frei * s, lauf = Math.min(1, v / 2.5);
    // Kopf: Haltung der Kette Spine1 → Spine2 → Hals vorher merken, am Ende gleicht der Kopf 75 % der Zusatzdrehung aus (Blick bleibt ruhig)
    const s1 = this.bones.Bip01_Spine1, s2 = this.bones.Bip01_Spine2, hals = this.bones.Bip01_Neck, kopf = this.bones.Bip01_Head;
    _bwA.copy(s1.quaternion).multiply(s2.quaternion).multiply(hals.quaternion);
    const blick = () => { _bwB.copy(s1.quaternion).multiply(s2.quaternion).multiply(hals.quaternion).invert().multiply(_bwA); _bwC.identity().slerp(_bwB, 0.75); if (!this.touched.has(kopf)) this.touched.set(kopf, kopf.quaternion.clone()); kopf.quaternion.premultiply(_bwC); };
    // (1) Abweichung vom gleitenden Mittel des Clips vergrößern
    const gl = sofort ? 1 : 1 - Math.exp(-h / 0.45);
    for (const m of B.m) {
      if (!m.b) continue; const q = m.b.quaternion;
      if (m.neu || sofort) { m.q.copy(q); m.neu = false; continue; }
      m.q.slerp(q, gl); if (k * lauf < 0.01) continue;
      _qa.copy(m.q).invert().multiply(q); if (_qa.w < 0) _qa.set(-_qa.x, -_qa.y, -_qa.z, -_qa.w);
      const w = 2 * Math.acos(Math.min(1, _qa.w)); if (w < 1e-3) continue;
      const mehr = Math.max(0, Math.min(m.max - w, w * m.g)) * k * lauf; if (mehr < 1e-3) continue;
      const sn = Math.sin(w / 2), si = Math.sin(mehr / 2) / sn;
      if (!this.touched.has(m.b)) this.touched.set(m.b, q.clone());
      q.multiply(_qi.set(_qa.x * si, _qa.y * si, _qa.z * si, Math.cos(mehr / 2)));
    }
    // (2) Stand: Gewicht von einem Bein aufs andere, Schultern halten dagegen, Blick und Arme wandern mit
    const nah = st.ball ? Math.max(0, Math.min(1, (Math.hypot(st.ball[0] - st.x, st.ball[2] - st.z) - 0.8) / 0.6)) : 1; // Ball am Fuß: ruhig stehen
    const zSt = kt > 0.5 && !this.vorKick && this.kickVor === null ? (1 - Math.min(1, v / 0.8)) * nah : 0; B.st += (zSt - B.st) * (sofort ? 1 : Math.min(1, h * (zSt < B.st ? 14 : 4))); B.ph += h;
    const u = B.ph, ge = Math.sin(u * 1.15) * 0.75 + Math.sin(u * 0.47 + 1) * 0.35, ru = B.st * k, at = Math.sin(this.wT * 2.3);
    this.leib.rotation.z += 0.085 * ge * ru * L.frei;
    // (3) Rücken: Kurve eindrehen, Antritt/Bremsen biegen, Schuss ausholen und durchschwingen (Schulter gegen das Schussbein)
    const sg = pl.kickFoot > 0 ? 1 : -1, sch = kt < 0.5 ? Math.sin(Math.PI * Math.min(1, (kt + 0.06) / 0.5)) : 0, hol = this.kickVor !== null ? Math.max(0, 1 - this.kickVor / 0.25) : pl.charging ? 0.7 : 0;
    const zDr = Math.max(-0.5, Math.min(0.5, -0.07 * this.turnRate)) * lauf + sg * (0.6 * sch - 0.4 * hol * (1 - sch)) + 0.26 * Math.sin(u * 0.61) * B.st;
    const zBe = Math.max(-0.22, Math.min(0.28, 0.02 * L.a)) + 0.26 * sch - 0.12 * hol * (1 - sch) + 0.05 * at * B.st, zSe = Math.max(-0.22, Math.min(0.22, 0.02 * this.turnRate * v * 0.5)) - 0.22 * ge * B.st;
    for (let i = 0; i < 2; i++) { B.drV += ((zDr - B.dr) * 150 - B.drV * 13) * h / 2; B.dr += B.drV * h / 2; B.beV += ((zBe - B.be) * 130 - B.beV * 12) * h / 2; B.be += B.beV * h / 2; B.seV += ((zSe - B.se) * 110 - B.seV * 12) * h / 2; B.se += B.seV * h / 2; }
    if (sofort) { B.dr = zDr; B.be = zBe; B.se = zSe; B.drV = B.beV = B.seV = 0; }
    if (k < 0.01) return;
    for (const n of BW_RUECKEN) this.biege(n, B.be * k / 2, B.dr * k / 2, B.se * k / 2);
    blick();
    for (const sd of ['L', 'R']) {
      const g = sd === 'L' ? 1 : -1, p = u * 1.15 + (g > 0 ? 0 : 0.9), gegen = sd === (sg > 0 ? 'L' : 'R') ? 1 : -0.7; // Arm gegenüber dem Schussbein schwingt nach vorn
      this.biege(BN[sd].UpperArm, (-0.75 * gegen * sch + 0.26 * Math.sin(p) * B.st) * k, 0, g * (0.45 * sch + (0.13 + 0.07 * at) * B.st) * k);
      this.biege(BN[sd].Forearm, -(0.25 * sch + (0.3 + 0.2 * Math.sin(p + 0.8)) * B.st) * k, 0, 0);
    }
  }
  // Knochen drehen um Querachse (vor), Hochachse (dreh) und Längsachse (seit) der Figur, mit den Achsen der Ruhepose im Elternknochen: eine einzige
  // Drehung und keine Matrizen (rotBoneWorld rechnet je Aufruf das halbe Skelett neu; 18 Aufrufe kosteten 0,1 ms je Figur)
  biege(name, vor, dreh, seit) {
    const A = this.bwA[name], w = Math.hypot(vor, dreh, seit); if (!A || w < 1e-4) return;
    const b = A.b, q = b.quaternion; if (!this.touched.has(b)) this.touched.set(b, q.clone());
    q.premultiply(_qs.setFromAxisAngle(_va.set(vor / w, dreh / w, seit / w).applyQuaternion(A.q), w));
  }
  // Fell-Schichten dieser Figur (0 = aus), je Bild von main.js nach Abstand und Grafikstufe
  // n Schichten (0 = aus), weit 0…1: 1 = Spielansicht (längere, grobe Büschel), 0 = Nahaufnahme (feine Härchen)
  setFell(n, weit = 0) {
    const F = this.fell; if (!F) return;
    F.visible = n > 0; this.fellN = n; this.fellW = weit; if (n > 0) F.geometry.instanceCount = n;
  }
  wackeln(dt, v) {
    this.wT += dt;
    const k = Math.min(1, v / 4), ph = this.phase * Math.PI * 4;
    this.rl = (this.rl || 0) + ((this.rlZiel || 0) - (this.rl || 0)) * Math.min(1, dt * 12);
    for (const w of this.wackel) {
      let a1, a2;
      const ex = this.leben ? this.L.ohr : 0;
      if (w.art) { a1 = w.art * (0.07 * Math.sin(this.wT * 1.7 + w.ph) * (1 - k) + 0.16 * k * Math.sin(ph + 0.6)); a2 = -0.1 * Math.sin(this.wT * 1.3 + w.ph) * (1 - k) - k * (0.22 + 0.1 * Math.sin(ph + 1.2)) + ex; }
      else { a1 = (0.25 * Math.sin(this.wT * 2.2 + w.ph) * (1 - k) + 0.35 * k * Math.sin(ph * 0.5)) * (1 - this.rl); a2 = -0.12 * k - 0.6 * ex; w.b.scale.setScalar(1 - 0.7 * this.rl); } // Rückenlage: Schwanz zieht sich ein (sonst steckt er im Rasen)
      w.b.quaternion.copy(w.ruhe).multiply(_q2.setFromAxisAngle(w.a1, a1)).multiply(_q.setFromAxisAngle(w.a2, a2));
    }
  }

  // Arme der Technik-Pose: arms = beide nach vorn/oben (+) bzw. hinten (−); W1712: armK/armA = Arm auf der Seite des Schussbeins bzw. der
  // andere einzeln (statt arms), armS = beide seitlich hoch (T-Haltung)
  armePose(T, w, leg) {
    for (const sd of ['L', 'R']) {
      const a = sd === leg ? T.armK ?? T.arms : T.armA ?? T.arms;
      if (a) this.rotBoneWorld(BN[sd].UpperArm, 'side', -a * w);
      if (T.armS) this.rotBoneWorld(BN[sd].UpperArm, 'fwd', (sd === 'L' ? 1 : -1) * T.armS * w);
    }
  }
  // Knochen um eine Achse im Figuren-Raum drehen (unabhängig von den lokalen Achsen des Biped-Skeletts):
  // side = Querachse (Beugen/Strecken nach vorn), fwd = Längsachse, up = Hochachse
  // Siegestanz (sim/siegtanz.js): Winkel der Haltung auf Arme, Beine und Kopf legen – Achsen drehen mit dem gekippten Körper mit
  tanzen(Z) {
    this.tanzQ = this.tilt.quaternion;
    for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1, a = Z['a' + s], b = Z['b' + s];
      this.rotBoneWorld(BN[s].Thigh, 'side', -b[0]); this.rotBoneWorld(BN[s].Thigh, 'fwd', g * b[1]); this.rotBoneWorld(BN[s].Calf, 'side', b[2]);
      this.rotBoneWorld(BN[s].UpperArm, 'side', -a[0]); this.rotBoneWorld(BN[s].UpperArm, 'fwd', g * a[1]); this.rotBoneWorld(BN[s].UpperArm, 'hoch', -g * (a[4] || 0)); this.rotBoneWorld(BN[s].Forearm, 'side', -a[2]); this.rotBoneWorld(BN[s].Forearm, 'fwd', -g * (a[3] || 0));
    }
    if (Z.nick) this.rotBoneWorld('Bip01_Head', 'side', Z.nick);
    this.tanzQ = null;
  }
  rotBoneWorld(name, axis, ang) {
    const b = this.bones[name]; if (!b || !ang) return;
    if (!this.touched.has(b)) this.touched.set(b, b.quaternion.clone());
    const ax = axis === 'side' ? _v.set(1, 0, 0) : axis === 'fwd' ? _v.set(0, 0, 1) : _v.set(0, 1, 0);
    if (this.tanzQ) ax.applyQuaternion(this.tanzQ);
    ax.applyQuaternion(this.root.quaternion); // Figuren-Achse in Welt (root hängt direkt in der Szene)
    b.parent.matrixWorld.decompose(_w, _q, _s); // Matrizen sind aktuell (updateMatrixWorld vor den Schichten)
    const local = ax.applyQuaternion(_q.invert());
    b.quaternion.premultiply(_q2.setFromAxisAngle(local.normalize(), ang));
    b.updateMatrixWorld(true);
  }
}

// Pose je Technik (Winkel in rad: pitch + = vorn über, roll + = zur rechten Seite; drop = Absenken des Schwerpunkts;
// thigh − = Oberschenkel nach vorn/oben, + = nach hinten; calf + = Unterschenkel beugen). null = keine Sonderpose.
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// n15 E5: Posen der neuen Akrobatik-/Tricking-/Kampfsport-Kontakte (u = 0 Absprung … 1 Treffpunkt; Drehungen um die Hochachse macht die Sim
// über die Blickrichtung). Schwungbein: thigh < 0 = nach vorn/oben, > 0 = nach hinten (Ferse), twist = Bein seitlich gedreht (Halbkreis-Tritt),
// roll = Körper seitlich gekippt (Seittritt, Rad), pitch = vor (+) / zurück (−), drop = Hüfte tiefer, hop = Sprung, spreiz = Beine gespreizt
const AKRO2_POSE = {
  butterfly: (u, s) => ({ pitch: 1.0 * u, roll: -s * 0.5 * u, drop: 0, hop: u, legs: true, thigh: -1.2 * u, thigh2: 0.8 * u, twist: 0.8 * u, arms: 1.2 * u, spreiz: 0.6 * u }),
  tornado: (u, s) => ({ pitch: -0.3 * u, roll: -s * 0.6 * u, drop: 0, hop: u, legs: true, thigh: -1.8 * u, twist: 1.0 * u, calf: 0.2, arms: 0.9 * u }),
  k540: (u, s) => ({ pitch: -0.4 * u, roll: -s * 0.9 * u, drop: 0, hop: u, legs: true, thigh: -2.0 * u, thigh2: -0.4 * u, twist: 1.1 * u, arms: 1.0 * u }),
  rad: (u, s) => ({ pitch: 0.2 * u, roll: -s * 2.4 * u, drop: -0.2 * u, legs: true, thigh: -1.4 * u, thigh2: 0.9 * u, spreiz: 0.9 * u, arms: 1.6 * u }),
  aerial: (u, s) => ({ pitch: 1.6 * u, roll: -s * 0.4 * u, drop: 0, hop: u, legs: true, thigh: 0.9 * u, thigh2: -0.9 * u, spreiz: 0.6 * u, arms: 0.4 * u }),
  flash: (u) => ({ pitch: -2.6 * u, roll: 0, drop: -0.1 * u, hop: u, legs: true, thigh: -2.0 * u, thigh2: -0.6 * u, calf: 0.2, arms: 1.2 * u }),
  korken: (u, s) => ({ pitch: -0.9 * u, roll: -s * 1.1 * u, drop: 0, hop: u, legs: true, thigh: -1.9 * u, twist: 0.7 * u, arms: 1.0 * u }),
  webster: (u) => ({ pitch: 2.2 * u, roll: 0, drop: 0, hop: u, legs: true, thigh: -1.6 * u, thigh2: 0.6 * u, calf: 0.2, arms: -0.4 * u, nod: -0.3 * u }),
  whirlwind: (u, s) => ({ pitch: 0.4 * u, roll: -s * 0.5 * u, drop: 0, hop: u, legs: true, thigh: -1.7 * u, twist: -1.0 * u, arms: 1.3 * u }),
  dollyo: (u, s) => ({ pitch: -0.45 * u, roll: s * 0.8 * u, drop: -0.05 * u, legs: true, thigh: -2.1 * u, twist: 1.4 * u, calf: 0.4 * (1 - u), arms: 0.8 * u }),
  neryo: (u) => ({ pitch: -0.2 * u, roll: 0, drop: 0, hop: 0.4 * u, legs: true, thigh: -2.4 * Math.sin(Math.PI * Math.min(1, u * 0.85)) - 0.6 * u, calf: 0.1, arms: 0.5 * u }), // Axt: hoch, dann von oben auf den Ball
  twio: (u, s) => ({ pitch: 0.7 * u, roll: s * 0.2 * u, drop: 0, hop: u, legs: true, thigh: 1.6 * u, calf: 0.3, arms: -0.6 * u, nod: 0.3 * u }),
  hook: (u, s) => ({ pitch: 0.5 * u, roll: s * 0.9 * u, drop: -0.05 * u, legs: true, thigh: 1.4 * u, twist: -1.4 * u, calf: 1.3 * u, arms: 0.8 * u }),
  yop: (u, s) => ({ pitch: 0.1 * u, roll: s * 1.1 * u, drop: 0, hop: u, legs: true, thigh: -1.5 * u, thigh2: 1.0 * u, calf: 0.1, twist: 0.6 * u, arms: 0.9 * u }), // „Bruce Lee“: seitlich in der Luft, Bein gestreckt
  mawashi: (u, s) => ({ pitch: -0.4 * u, roll: s * 0.75 * u, drop: 0, legs: true, thigh: -2.0 * u, twist: 1.4 * u, calf: 0.6 * (1 - u), arms: 0.7 * u }),
  teep: (u) => ({ pitch: -0.25 * u, roll: 0, drop: 0, legs: true, thigh: -1.3 * u, calf: 1.4 * (1 - u), arms: 0.3 * u }),             // Vorstoß: Knie hoch, Sohle schiebt
  knie: (u) => ({ pitch: 0.1 * u, roll: 0, drop: 0, hop: u, legs: true, thigh: -1.7 * u, calf: 2.2 * u, arms: 0.9 * u, nod: 0.2 * u }), // Ball mit dem Knie
  meialua: (u, s) => ({ pitch: 0.9 * u, roll: s * 0.3 * u, drop: -0.15 * u, legs: true, thigh: 1.5 * u, twist: -0.8 * u, arms: -0.7 * u }),
  armada: (u, s) => ({ pitch: 0.55 * u, roll: s * 0.7 * u, drop: 0, hop: 0.4 * u, legs: true, thigh: 1.9 * u, twist: -1.3 * u, arms: 0.9 * u }),
  queixada: (u, s) => ({ pitch: -0.35 * u, roll: -s * 0.7 * u, drop: 0, legs: true, thigh: -2.1 * u, twist: -1.3 * u, arms: 0.8 * u }),
  martelo: (u, s) => ({ pitch: -0.45 * u, roll: s * 0.8 * u, drop: 0, legs: true, thigh: -1.9 * u, twist: 1.4 * u, calf: 0.5 * (1 - u), arms: 0.7 * u }),
  schere: (u) => ({ pitch: 2.9 * u, roll: 0, drop: -0.35 * u, legs: true, thigh: -1.0 * u, thigh2: 0.9 * u, spreiz: 1.0 * u, arms: 2.6 * u }), // Handstand: Hände am Boden, Beine scheren
};
// W1712 (Peter 17.12.: „Die Bandenkick Spezialkicks aufs Tor sehen sich teilweise recht ähnlich“): jede Spezialtechnik bekommt eine eigene,
// grobe Silhouette über den ganzen Ablauf – aus der Spielkamera am Handy erkennbar. Eine Zeile je Technik: Erkennungsmerkmal, Zwischenpose M
// (Ausholen, bei mBei des Flugs), Kontaktpose K, Landung N (nach dem Kontakt), Drehung rot (ganze Salti/Räder/Schrauben, nur Grafik). Werte
// wie oben (pitch vor +, roll zur Schussbeinseite +, yaw/ldreh = Drehung um Hoch-/Längsachse; abd = Schussbein seitlich ab, armK/armA = Arm
// auf Schussbein-/anderer Seite, armS = Arme seitlich hoch). u 0…1 = Absprung … Kontakt, 1…2 = danach (am Boden bzw. Nachklingen).
// ?akroPose=0 = Posen von 0.17.7 (AKRO2_POSE). Messung/Belege: tests/node/w1712_posen.mjs, W1712_SPEZIALKICKS_BERICHT.md
const ab01 = (x, a, b) => ease((x - a) / (b - a));
const TAU = 2 * Math.PI;
export const SPEZIAL_POSE = {
  butterfly: { merkmal: 'flache Scheibe: waagrecht bäuchlings, dreht sich, Beine gespreizt, Arme seitlich (T)',
    M: { pitch: 0.9, thigh: -0.3, armS: 0.7 }, K: { pitch: 1.45, thigh: 0.5, thigh2: -0.6, spreiz: 0.45, armS: 1.35, arms: 0.2, calf: 0.1 } },
  tornado: { merkmal: 'aufrecht drehend, gestrecktes Bein schwingt vorn hoch, Arme ungleich (einer hoch, einer unten), Knie angezogen',
    M: { thigh: -0.8, calf: 1.2, thigh2: -0.6, calf2: 1.2, armK: 1.2, armA: 0.8 }, K: { pitch: -0.15, roll: 0, thigh: -2.3, twist: 0.9, thigh2: -1.3, calf2: 2.0, armK: 2.8, armA: -0.6 } },
  k540: { merkmal: 'höchster Sprung, 1½ Drehungen, weit zurückgelehnt, beide Knie angehockt, Arme hoch (V), landet seitlich',
    M: { pitch: -0.3, thigh: -1.5, calf: 2.0, thigh2: -1.5, calf2: 2.2, arms: 2.0 }, mBei: 0.5,
    K: { pitch: -1.0, roll: -0.5, thigh: -2.0, calf: 0.1, thigh2: -1.6, calf2: 2.3, arms: 2.8, armS: 0.5 },
    N: { roll: -1.45, drop: -0.45, thigh: -0.6, thigh2: -0.3, arms: 0.4 } },
  rad: { merkmal: 'Rad mit Händen: dreht seitlich über Kopf (ganze Umdrehung), Beine weit gegrätscht (V), Arme gestreckt zum Boden',
    K: { arms: 3.0, armS: 0.5, spreiz: 1.45, thigh: -0.2, drop: -0.3 }, N: { spreiz: 0.6, arms: 1.0 },
    rot: (f, v, s) => ({ roll: s * (Math.PI * 0.95 * ab01(f, 0, 1) + Math.PI * 1.05 * ab01(v, 0, 0.55)) }) },
  aerial: { merkmal: 'Rad ohne Hände: dreht seitlich über Kopf, Arme an der Brust, Beine vorn/hinten gespreizt',
    K: { arms: 0.9, armS: -0.2, thigh: -1.2, thigh2: 0.8, calf2: 0.6 },
    rot: (f, v, s) => ({ roll: -s * (Math.PI * 0.8 * ab01(f, 0, 1) + Math.PI * 1.2 * ab01(v, 0, 0.6)) }) },
  flash: { merkmal: 'ganzer Rückwärtssalto, beim Kontakt kopfüber, Bein über dem Kopf, landet in der Hocke auf den Füßen',
    K: { thigh: -1.9, thigh2: -0.4, calf: 0.1, arms: 2.6 }, N: { drop: -0.35, thigh: -1.2, thigh2: -1.2, calf: 1.6, calf2: 1.6, arms: 1.4 },
    rot: (f, v) => ({ pitch: -(Math.PI * 0.9 * ab01(f, 0.05, 1) + Math.PI * 1.1 * ab01(v, 0, 0.55)) }) },
  korken: { merkmal: 'Schraube: liegt rücklings schräg in der Luft und rollt einmal um die Längsachse, landet seitlich',
    K: { pitch: -1.2, roll: -0.4, thigh: -1.7, thigh2: -1.0, calf2: 1.4, arms: 1.1, armS: -0.3 }, N: { roll: 1.45, drop: -0.45, thigh: -0.6, arms: 0.4 },
    rot: (f, v, s) => ({ ldreh: s * TAU * ab01(f, 0.1, 1) }) },
  webster: { merkmal: 'ganzer Vorwärtssalto im Spagat, Arme seitlich (T), landet auf den Füßen',
    K: { thigh: 0.9, thigh2: -1.0, spreiz: 0.2, armS: 1.3, arms: 0.3 },
    rot: (f, v) => ({ pitch: Math.PI * 1.15 * ab01(f, 0.05, 1) + Math.PI * 0.85 * ab01(v, 0, 0.6) }) },
  whirlwind: { merkmal: 'drehend weit vornüber gebeugt, Bein kreist innen hoch, eine Hand schlägt zum Fuß',
    M: { pitch: 0.5, thigh: -0.8, armA: 1.0 }, K: { pitch: 0.85, roll: 0.3, thigh: -1.9, twist: -1.2, armA: 2.2, armK: -0.6, thigh2: 0.6 } },
  dollyo: { merkmal: 'Halbkreis-Tritt im Stand: Rumpf kippt weit weg, Rumpf und Bein bilden eine waagrechte Linie (T)',
    M: { roll: -0.5, thigh: -1.5, calf: 1.9, abd: 0.8 }, K: { roll: -1.15, thigh: -0.35, abd: 1.45, twist: 0.5, calf: 0.05, armK: 0.4, armA: 1.5, armS: 0.2 } },
  mawashi: { merkmal: 'aufrechter Karate-Tritt: Knie hoch angezogen, dann schnalzt der Unterschenkel, Fäuste vor dem Gesicht',
    M: { thigh: -2.0, calf: 2.2, abd: 0.6, twist: 0.8, arms: 1.6 }, mBei: 0.6, K: { pitch: -0.15, roll: -0.4, thigh: -2.0, abd: 0.7, twist: 1.2, calf: 0, arms: 1.7, nod: -0.1 } },
  martelo: { merkmal: 'Martelo do chão: tief, Körper kippt seitlich auf eine Hand, Bein tritt von unten hoch',
    K: { roll: -1.35, drop: -0.4, thigh: -1.4, abd: 1.0, twist: 0.6, armS: 1.4 } },
  neryo: { merkmal: 'Axt-Tritt: gestrecktes Bein senkrecht über den Kopf, dann von oben auf den Ball, Arme seitlich',
    M: { thigh: -3.1, calf: 0, pitch: -0.6, armS: 1.4 }, mBei: 0.6, K: { thigh: -1.9, calf: 0, pitch: -0.1, armS: 1.0, arms: 0.4 } },
  teep: { merkmal: 'Vorstoß: weit zurückgelehnt, Sohle schiebt waagrecht nach vorn, ein Arm schwingt nach hinten',
    M: { thigh: -1.7, calf: 2.1, pitch: -0.2, armA: 1.4, armK: 0.3 }, mBei: 0.5, K: { thigh: -1.5, calf: 0, pitch: -0.85, armA: 1.6, armK: -1.0, nod: 0.3 } },
  knie: { merkmal: 'fliegendes Knie: Knie hoch vor der Brust, Körper im Hohlkreuz, beide Arme hoch (V), Bein hinten',
    M: { thigh: -1.2, calf: 1.5, arms: 1.2 }, K: { pitch: -0.5, thigh: -1.9, calf: 2.4, thigh2: 0.7, calf2: 0.3, arms: 2.9, armS: 0.4, nod: 0.25 } },
  twio: { merkmal: 'Rückwärts-Tritt: Rumpf weit vorgebeugt, gestrecktes Bein stößt waagrecht nach hinten, Blick über die Schulter',
    K: { pitch: 1.25, thigh: 1.7, calf: 0, thigh2: -0.4, calf2: 0.6, arms: -0.4, nod: -0.5 } },
  hook: { merkmal: 'Dreh-Hakentritt: Rumpf kippt seitlich, Bein seitlich hoch gestreckt, dann hakt die Ferse ein',
    M: { roll: -0.5, thigh: -1.4, abd: 1.0, calf: 0.1 }, mBei: 0.65, K: { roll: -0.9, thigh: -0.9, abd: 1.2, calf: 1.5, twist: -0.4, armK: 1.4, armA: 0.6, armS: 0.5 } },
  armada: { merkmal: 'Capoeira-Drehung aufrecht, beide Arme hoch (V), gestrecktes Bein schwingt hinten-seitlich hoch',
    M: { thigh: 0.5, arms: 2.0, armS: 0.6 }, K: { pitch: -0.2, thigh: 1.6, abd: 0.9, calf: 0, arms: 2.7, armS: 1.1 } },
  meialua: { merkmal: 'Meia Lua: Oberkörper tief, Hände am Boden, gestrecktes Bein fegt hinten hoch',
    K: { pitch: 1.35, drop: -0.3, thigh: 2.0, abd: 0.5, calf: 0.1, armA: 2.6, armK: 1.2, nod: -0.3 } },
  queixada: { merkmal: 'aufrecht, gestrecktes Bein schwingt seitlich-außen über Kopfhöhe (Y), Arme seitlich (T)',
    M: { thigh: -1.2, abd: 1.2 }, K: { pitch: -0.25, thigh: -2.4, abd: 0.85, twist: -1.0, calf: 0, armS: 1.45 } },
  yop: { merkmal: 'fliegender Seittritt: Körper schräg in der Luft, Bein gestreckt zur Seite, anderes Knie eng angezogen, landet in der Hocke',
    K: { pitch: -0.3, roll: -1.05, thigh: -0.3, abd: 1.5, calf: 0, thigh2: -1.7, calf2: 2.4, armK: 1.7, armA: 2.2 },
    N: { drop: -0.3, thigh: -1.0, thigh2: -1.0, calf: 1.5, calf2: 1.5, arms: 0.9 } },
  schere: { merkmal: 'Handstand: kopfüber auf den Händen, Beine scheren vorn/hinten, fällt danach auf den Rücken',
    K: { thigh: -1.5, thigh2: 1.5, arms: 3.0, drop: -0.5 }, N: { thigh: -0.9, thigh2: -0.5, arms: 0.5, drop: -0.72 },
    rot: (f, v) => ({ pitch: Math.PI * ab01(f, 0, 0.45) + (Math.PI * 0.55) * ab01(v, 0.2, 0.5) }) },
};
const SP_DAUER = 0.4; // s vor dem Treffpunkt
// Pose einer Spezialtechnik bei u (0…2), s = Seite des Schussbeins
export function spezialPoseU(tech, u, s) {
  const D = SPEZIAL_POSE[tech];
  if (!D) return null;
  const f = Math.min(1, u), v = Math.max(0, u - 1), m = D.mBei ?? 0.4, o = { legs: true };
  const sg = (k) => (k === 'roll' || k === 'yaw' || k === 'ldreh' ? s : 1);
  const keys = new Set([...Object.keys(D.K), ...Object.keys(D.M || {}), ...Object.keys(D.N || {}), 'pitch', 'roll', 'drop']);
  for (const k of keys) {
    const K = D.K[k] ?? 0, M = D.M ? D.M[k] ?? 0 : null, N = D.N ? D.N[k] ?? 0 : null;
    let x;
    if (u <= 1) x = M === null ? K * ab01(f, 0, 0.85) : f < m ? M * ab01(f, 0, m) : M + (K - M) * ab01(f, m, 0.9);
    else if (N === null) x = K * (1 - ab01(v, 0.3, 1)); // (Kontaktpose hält gut 0,15 s, klingt dann aus)
    else x = v < 0.6 ? K + (N - K) * ab01(v, 0.08, 0.4) : N * (1 - ab01(v, 0.6, 1));
    o[k] = x * sg(k);
  }
  if (D.rot) { const r = D.rot(f, v, s); for (const k in r) o[k] = (o[k] || 0) + r[k]; }
  return o;
}
// techPose-Zweig: Flug (pl.air.go), am Boden nach dem Kontakt (pl.fall) bzw. Nachklingen (techT); undefined = keine Spezialtechnik
function spezialPose(pl, t, side) {
  const a = pl.air;
  // (die Bewegung beginnt 0,4 s vor dem Treffpunkt – auch schon im Anlauf vor dem Absprung –, sonst blieben Tritten aus dem Stand nur 0,2 s)
  if (a && a.tc != null && SPEZIAL_POSE[a.tech] && (a.go || a.tc - t < SP_DAUER)) return spezialPoseU(a.tech, Math.min(1, Math.max(0, 1 - (a.tc - t) / SP_DAUER)), a.foot ? (a.foot > 0 ? 1 : -1) : side);
  const f = pl.fall;
  if (f && SPEZIAL_POSE[f.tech]) return spezialPoseU(f.tech, 1 + Math.min(1, f.t / Math.max(0.1, f.dur)), side);
  const k = pl.techT ?? 9;
  if (!f && !(a && a.go) && SPEZIAL_POSE[pl.tech] && k < 0.5) return spezialPoseU(pl.tech, 1 + k / 0.5, side);
  return undefined;
}
// W2112 (Peter 21.12.: „Rabona flanken und Torschüsse“): Rabona – Standbein vorn mit gebeugtem Knie, das Schussbein holt hinten aus und schwingt
// hinter dem Standbein durch (Beine überkreuzt), Rumpf zur Standbeinseite gedreht und etwas zurückgelehnt, Arme weit zur Balance.
// A = Ausholen, K = Kontakt, D = Durchschwung (Fuß kommt auf der anderen Seite des Standbeins hoch). u 0…1 = Ausholen, danach k s nach dem Kontakt.
const RABONA_POSE = {
  A: { pitch: 0.12, roll: 0.10, drop: -0.03, thigh: 0.75, calf: 1.15, abd: 0.25, thigh2: -0.35, calf2: 0.35, abd2: 0, armS: 0.9, armK: 0.5, armA: -0.4, yaw: 0 },
  K: { pitch: 0.0, roll: 0.22, drop: -0.07, thigh: 0.3, calf: 0.3, abd: -1.0, thigh2: -0.5, calf2: 0.45, abd2: -0.12, armS: 1.25, armK: -0.3, armA: 0.6, yaw: 0.15 },
  D: { pitch: -0.05, roll: 0.34, drop: -0.06, thigh: 0.25, calf: 0.4, abd: -1.05, thigh2: -0.45, calf2: 0.4, abd2: -0.05, armS: 1.35, armK: -0.5, armA: 0.9, yaw: 0.3 },
};
const RABONA_NACH = 0.65; // s nach dem Kontakt, bis die Pose ausgeklungen ist
function rabonaPose(u, k, side) {
  const { A, K, D } = RABONA_POSE, o = { legs: true };
  for (const n in A) {
    let x;
    if (k < 0) x = u < 0.5 ? A[n] * ease(u / 0.5) : A[n] + (K[n] - A[n]) * ease((u - 0.5) / 0.45);
    else x = (K[n] + (D[n] - K[n]) * ease((k - 0.02) / 0.13)) * (1 - ease((k - 0.32) / (RABONA_NACH - 0.32)));
    o[n] = n === 'roll' || n === 'yaw' ? x * side : x;
  }
  return o;
}
const AKRO2_FALL = { flash: 'rueck', schere: 'rueck', k540: 'seit', korken: 'seit', rad: 'seit', yop: 'seit' };
function techPose(pl, t, beinF = 1, neu = false) {
  const side = pl.kickFoot > 0 ? 1 : -1; // Schussbein rechts → Körper kippt nach links
  const sl = pl.slide;
  // W1712: neue Spezialkick-Posen über den ganzen Ablauf (Absprung → Kontakt → Landung), u 0…1 Flug, 1…2 danach
  if (neu && !sl) { const r = spezialPose(pl, t, side); if (r !== undefined) return r; }
  if (sl) { // Grätsche (Nacht 2c): zurückgelehnt, tief, führendes Bein gestreckt voraus, danach liegen und aufstehen
    if (sl.phase === 'slide') { const u = ease(sl.t / 0.12); return { pitch: -0.95 * u, roll: -side * 0.2 * u, drop: -0.62 * u, legs: true, thigh: -1.4 * u, calf: 0.05, thigh2: -0.45 * u, arms: 0.7 * u }; }
    const lie = 1 - ease((sl.t - ((pl.P && pl.P.slideGroundT) || 0.6) + 0.3) / 0.3);
    return { pitch: -0.95 * lie, roll: -side * 0.2 * lie, drop: -0.62 * lie, legs: true, thigh: -1.2 * lie, thigh2: -0.4 * lie, arms: 0.55 * lie };
  }
  const a = pl.air;
  // n11: kurz nach dem Treffpunkt (fall.t < 0,12 s) bleibt die Treff-Pose stehen – das Kontaktbild zeigt das Körperteil am Ball
  const fk = pl.fall && pl.fall.t < 0.12 && pl.fall.cy != null ? pl.fall : null;
  if ((a && a.go) || fk) {
    const u = fk ? 1 : ease((t - a.t0) / Math.max(0.05, a.tc - a.t0)); // 0 Absprung … 1 Treffpunkt
    const tech = fk ? fk.tech : a.tech, cy = fk ? fk.cy : a.cy;
    switch (tech) {
      case 'fallrueck': { // Hüfte so tief, dass der Fuß des über den Kopf schwingenden Beins den Ball trifft
        const A = AIR_POSE.fallrueck, drop = (cy ?? 1.4) - A.hipBelow * beinF - 0.95 - (pl.jumpY || 0); // n10: kürzeres Bein → Hüfte näher am Ball
        return { pitch: A.pitch * u, roll: 0, drop: drop * u, legs: true, thigh: -2.12 * u, thigh2: -0.6 * u, calf: 0.1, arms: 0.9 * u };
      }
      case 'seitfall': { const A = AIR_POSE.seitfall, dz = -Math.max(0, 0.75 - beinF) * 0.9; /* n13: noch kürzeres Bein → Hüfte tiefer, Spann am Ball */ return { pitch: A.pitch * u, roll: -side * A.roll * u, drop: (A.drop + dz) * u, legs: true, thigh: -0.5 - 1.3 * u, thigh2: -0.3 * u, arms: 0.7 * u }; }
      case 'flugkopf': { const A = AIR_POSE.flugkopf; return { pitch: A.pitch * u, roll: 0, drop: A.drop * u, legs: true, thigh: 0.35 * u, thigh2: 0.35 * u, arms: -0.4 * u, nod: -0.3 * u }; }
      case 'kopf': return { pitch: -0.25 * (1 - u) + 0.35 * u, roll: 0, drop: 0, hop: u, legs: true, thigh: -0.3 * u, arms: 0.8 * (1 - u) + 0.3, nod: 0.45 * u };
      // n11 Salto-Hacke (Skorpion-Kick): Vorwärtssalto – kopfüber nach vorn, beide Knie stark gebeugt, die Fersen schlagen hinter dem
      // Rücken nach oben an den Ball; Arme nach vorn unten (fangen die Landung ab). Rocketbox hat keinen Clip: prozedural
      case 'salto': { const A = AIR_POSE.salto, w = u * u * (3 - 2 * u); return { pitch: 1.35 * u + (A.pitch - 1.35) * w * w, roll: 0, drop: -0.1 * u, legs: true, thigh: 0.55 * u, thigh2: 0.45 * u, calf: 2.0 * u, calf2: 1.8 * u, arms: -1.5 * u, nod: -0.5 * u }; }
      default: {
        const k2 = AKRO2_POSE[tech];
        if (k2) return k2(u, side);
        return { pitch: -0.3 * u, roll: -side * 0.15 * u, drop: -0.05 * u, legs: true, thigh: 0.4 - 1.7 * u, calf: 0.9 * (1 - u), arms: 0.5 * u }; // Volley/Dropkick: ausholen, durchziehen
      }
    }
  }
  const f = pl.fall;
  if (f) { // am Boden nach dem Luftball, zum Schluss aufstehen
    const auf = f.auf || 0.35, up = ease((f.t - (f.dur - auf)) / auf), lie = 1 - up;
    if (f.tech === 'fallrueck') return { pitch: -1.5 * lie, roll: 0, drop: -0.72 * lie, legs: true, thigh: -0.9 * lie, thigh2: -0.5 * lie, arms: 0.5 * lie };
    if (f.tech === 'seitfall') return { pitch: 0, roll: -side * 1.45 * lie, drop: -0.72 * lie, legs: true, thigh: -0.6 * lie, arms: 0.4 * lie };
    if (f.tech === 'salto') { // Peter 31.12.2026 („Die Salto Hacke ist nur ein halber Salto“): nach dem Treffer vorwärts weiter bis auf den Rücken, liegen, über 2π aufstehen
      const A = AIR_POSE.salto.pitch, r = Math.min(1, Math.max(0, (f.t - 0.12) / 0.36)), d = r * r * (3 - 2 * r), n = ease((f.t - 0.24) / 0.24) * lie;
      return { pitch: A + (2 * Math.PI - 1.5 - A) * d + 1.5 * up, roll: 0, drop: -0.1 * (1 - d) - 0.72 * n, legs: true, thigh: (0.55 - 1.45 * d) * lie, thigh2: (0.45 - 0.95 * d) * lie, calf: (2 - 1.5 * d) * lie, calf2: (1.8 - 1.2 * d) * lie, arms: (-1.5 + 2 * d) * lie, nod: -0.5 * (1 - d) };
    }
    const fl = AKRO2_FALL[f.tech]; // n15 E5: nach Flash-Kick/Handstand-Schere rücklings, nach 540/Corkscrew/Rad/Yop seitlich
    if (fl === 'rueck') return { pitch: -1.5 * lie, roll: 0, drop: -0.72 * lie, legs: true, thigh: -0.9 * lie, thigh2: -0.5 * lie, arms: 0.5 * lie };
    if (fl === 'seit') return { pitch: 0, roll: -side * 1.45 * lie, drop: -0.72 * lie, legs: true, thigh: -0.6 * lie, arms: 0.4 * lie };
    return { pitch: 1.5 * lie, roll: 0, drop: -0.74 * lie, legs: true, thigh: 0.2 * lie, arms: -0.6 * lie }; // Flugkopfball: bäuchlings
  }
  const k = pl.techT ?? 9;
  // n15 E4: Skill-Moves (prozedural): Übersteiger = Bein kreist über den Ball, Elastico/Croqueta = Außen-/Innenrist-Wechsel (Hüfte dreht),
  // Roulette/McGeady/Zieher = Sohle zieht, Körper dreht, Regenbogen/Hacke-Hacke = Ferse schlägt hinten hoch, Tunnel/Sohlenroller = Sohle rollt quer
  // n16: Pose über die ganze Trickdauer (freie Dribbeltricks 0,45 … 0,8 s) und ausladender (× 1,4), damit sie aus der Handy-Kamera erkennbar ist
  const skD = pl.skillDur || 0.55;
  if (pl.tech && pl.tech.startsWith('skill_') && k < skD + 0.05) {
    const id = pl.tech.slice(6), u = Math.min(1, k / skD), w = 1.4 * Math.sin(u * Math.PI), osz = 1.4 * Math.sin(u * Math.PI * 2);
    switch (id) {
      case 'uebersteiger': return { pitch: 0.1 * w, roll: side * 0.25 * osz, drop: -0.08 * w, legs: true, thigh: -0.7 * w, calf: 0.6 * w, twist: 0.7 * osz, arms: 0.5 * w };
      case 'elastico': case 'croqueta': return { pitch: 0.08 * w, roll: side * 0.18 * osz, drop: -0.06 * w, legs: true, thigh: -0.45 * w, calf: 0.25 * w, twist: 0.8 * osz, arms: 0.45 * w };
      case 'roulette': case 'mcgeady': case 'zieher': return { pitch: 0.15 * w, roll: -side * 0.1 * w, drop: -0.1 * w, legs: true, thigh: -0.55 * w, calf: 0.7 * w, twist: -0.5 * w, arms: 0.7 * w };
      case 'regenbogen': case 'hackehacke': return { pitch: 0.25 * w, roll: 0, drop: -0.05 * w, legs: true, thigh: 0.6 * w, calf: 1.8 * w, arms: 0.6 * w, nod: -0.15 * w };
      default: return { pitch: 0.12 * w, roll: side * 0.2 * w, drop: -0.08 * w, legs: true, thigh: -0.5 * w, calf: 0.4 * w, twist: 0.4 * w, arms: 0.4 * w }; // Tunnel, Sohlenroller
    }
  }
  // W2112: Rabona – Ausholen (Technik rabonaaus, dauert rabonaAushol s) und Durchschwung
  if (pl.tech === 'rabonaaus' && k < 0.4) return rabonaPose(Math.min(1, k / ((pl.P && pl.P.rabonaAushol) || 0.17)), -1, side);
  if (pl.tech === 'rabona' && k < RABONA_NACH) return rabonaPose(1, k, side);
  // n7: Abklatschen/Fausten – die Sim setzt die Technik erst im Kontakt-Takt, deshalb Arme in 0,05 s ganz oben, dann 0,4 s zurück
  if ((pl.tech === 'parade' || pl.tech === 'fausten') && k < 0.45) {
    const u = k < 0.05 ? k / 0.05 : Math.max(0, 1 - (k - 0.05) / 0.4);
    return pl.tech === 'parade' ? { pitch: -0.12 * u, roll: 0, drop: -0.1 * u, legs: true, thigh: -0.25 * u, calf: 0.3 * u, arms: 1.7 * u }
      : { pitch: -0.2 * u, roll: 0, drop: 0.05 * u, legs: true, thigh: -0.35 * u, arms: 2.6 * u, nod: -0.2 * u };
  }
  if (k < 0.45) {
    // Peter 19.12.: Bodenschuss-Posen laufen Avatar.animVor s vor (die Sim setzt die Technik erst im Kontakt-Takt); Akrobatik-Kontakte unten mit k
    const kv = k + (Avatar.animVor || 0), u = kv < 0.45 ? Math.sin(kv / 0.45 * Math.PI) : 0;
    switch (pl.tech) {
      case 'ferse': return { pitch: 0.1 * u, roll: 0, drop: 0, legs: true, thigh: 0.75 * u, calf: 1.3 * u };
      // n13: Megaferse – übertrieben: Oberkörper weit vor, Ferse schlägt hoch hinter den Po, Arme reißen nach vorn oben
      case 'megaferse': return { pitch: 0.45 * u, roll: side * 0.1 * u, drop: -0.06 * u, legs: true, thigh: 1.15 * u, calf: 2.0 * u, arms: 1.1 * u, nod: -0.25 * u };
      // n13: Jongliertrick – Fußspitze lupft den Ball senkrecht hoch (Knie hoch, Unterschenkel schnellt nach oben)
      case 'jongl': return { pitch: -0.12 * u, roll: 0, drop: 0, legs: true, thigh: -1.35 * u, calf: 0.35 * (1 - u), arms: 0.45 * u, nod: 0.25 * u };
      case 'chip': case 'lupfer': return { pitch: -0.12 * u, roll: 0, drop: -0.03 * u, legs: true, thigh: -0.75 * u, calf: 0.25 * u, twist: -0.35 * u };
      case 'aussen': case 'aussenrist': return { pitch: -0.05 * u, roll: side * 0.12 * u, drop: 0, legs: true, thigh: -0.9 * u, twist: 0.55 * u, calf: 0.3 * u };
      case 'innen': case 'innenrist': case 'kurve': return { pitch: -0.05 * u, roll: -side * 0.12 * u, drop: 0, legs: true, thigh: -0.9 * u, twist: -0.6 * u, calf: 0.3 * u };
      case 'vollspann': return { pitch: -0.12 * u, roll: 0, drop: -0.03 * u, legs: true, thigh: -1.15 * u, calf: 0.5 * u * (1 - k / 0.45), arms: 0.35 * u };
      case 'brust': return { pitch: -0.32 * u, roll: 0, drop: -0.04 * u, legs: true, thigh: 0, arms: 0.6 * u };
      case 'oberschenkel': return { pitch: -0.08 * u, roll: 0, drop: 0, legs: true, thigh: -1.0 * u, calf: 0.9 * u };
      case 'kopf': return { pitch: 0.3 * u, roll: 0, drop: 0, hop: u, legs: true, thigh: 0, nod: 0.4 * u, arms: 0.3 * u }; // n10: hop = Hüpfer um senken (kürzere Beine)
      case 'volley': case 'dropkick': return { pitch: -0.3 * u, roll: -side * 0.15 * u, drop: -0.05 * u, legs: true, thigh: -1.3 * u, arms: 0.5 * u };
      // n15 E5: nach dem Kontakt hält die Treff-Pose der neuen Kontakte kurz und klingt ab (Kontaktbild zeigt das Körperteil am Ball)
      case 'butterfly': case 'tornado': case 'k540': case 'rad': case 'aerial': case 'flash': case 'korken': case 'webster': case 'whirlwind': case 'dollyo': case 'neryo':
      case 'twio': case 'hook': case 'yop': case 'mawashi': case 'teep': case 'knie': case 'meialua': case 'armada': case 'queixada': case 'martelo': case 'schere':
        return AKRO2_POSE[pl.tech](k < 0.08 ? 1 : Math.max(0, 1 - (k - 0.08) / 0.37), side);
      case 'blocken': return { pitch: 0.2, roll: 0, drop: -0.2, legs: true, thigh: -0.15, thigh2: -0.15, calf: 0.35, spreiz: 0.55, arms: 0.9 }; // n7 E1: Beine seitlich gespreizt, tief
      case 'stolpern': return { pitch: 0.5 * u, roll: side * 0.15 * u, drop: -0.12 * u, legs: true, thigh: 0.35 * u, calf: 0.6 * u, arms: 0.9 * u }; // nach Grätsche des Gegners
      default: return null;
    }
  }
  return null;
}

// IK-Zeit messen (info().figuren.ikMs, Node-Test): in Node immer, im Browser nur mit ?debug (main.js)
Avatar.beweg = 1; // [?beweg=0 = Stand 0.50]
Avatar.ikMessen = typeof window === 'undefined';
// Gewichte der Lauf-Clips nach Tempo (idle → walk → jog → run → sprint, je zwei Nachbarn linear)
function laufGewichte(v, sp, w) {
  w.idle = w.walk = w.jog = w.run = w.sprint = 0;
  if (v < 0.15) w.idle = 1;
  else if (v < sp.walk) { const k = v / sp.walk; w.idle = 1 - k; w.walk = k; }
  else if (v < sp.jog) { const k = (v - sp.walk) / (sp.jog - sp.walk); w.walk = 1 - k; w.jog = k; }
  else if (v < sp.run) { const k = (v - sp.jog) / (sp.run - sp.jog); w.jog = 1 - k; w.run = k; }
  else if (v < sp.sprint) { const k = (v - sp.run) / (sp.sprint - sp.run); w.run = 1 - k; w.sprint = k; }
  else w.sprint = 1;
  return w;
}
function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
void _m;
