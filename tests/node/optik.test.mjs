// Optik 2: Schalter und Stufenwerte. node tests/node/optik.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { optikFlags, OPTIK_TEILE, INSEL_ALT, INSEL_NEU, inselGLSL, inselHell, SONNE_NEU, OPTIK, inselBox, FLUT_KREUZ, FLUT_MAST, FLUT_LICHT, FLUT_UMGEBUNG } from '../../src/render/optik.js';
import { stufenWerte } from '../../src/render/grafik.js';

let ok = 0, n = 0;
const t = (name, cond, info = '') => { n++; if (cond) ok++; else console.log('FEHLER', name, info); };
const qs = (s) => new URLSearchParams(s);
const an = (F) => OPTIK_TEILE.filter((k) => F[k]).join(',');

t('Standard: alle Teile an', an(optikFlags(qs(''))) === OPTIK_TEILE.join(','), an(optikFlags(qs(''))));
t('?optik=2 wie Standard', an(optikFlags(qs('optik=2'))) === OPTIK_TEILE.join(','));
t('?optik=1 = Aussehen wie 0.14.1 (alles aus)', an(optikFlags(qs('optik=1'))) === '' && optikFlags(qs('optik=1')).an === false);
t('?optik=0 ebenfalls aus', an(optikFlags(qs('optik=0'))) === '');
t('?optik=-insel,-farbe nimmt nur diese weg', an(optikFlags(qs('optik=-insel,-farbe'))) === OPTIK_TEILE.filter((k) => k !== 'insel' && k !== 'farbe').join(','));
t('ohne Deko alles aus', an(optikFlags(qs(''), false)) === '');
t('unbekanntes Teil wird ignoriert', an(optikFlags(qs('optik=-gibtsnicht'))) === OPTIK_TEILE.join(','));

// Stufenwerte: ohne Angabe wie bisher (Figurenschatten erst auf Stufe 2, Schattenkante 3)
const alt = [0, 1, 2].map((l) => stufenWerte(l, { dpr: 3 }));
t('alt: Figurenschatten nur Stufe 2', alt.map((w) => +w.avatarShadows).join('') === '001');
t('alt: Schattenkante 3', alt.every((w) => w.schattenRadius === 3));
const neu = [0, 1, 2].map((l) => stufenWerte(l, { dpr: 3, figurenAb: 1, radius: 1.25 }));
t('neu: Figurenschatten ab Stufe 1 (Handy)', neu.map((w) => +w.avatarShadows).join('') === '011');
t('neu: Stufe 0 bleibt ohne Schattenkarte', neu[0].shadows === false && neu[0].avatarShadows === false);
t('neu: Schattenkante 1,25', neu.every((w) => w.schattenRadius === 1.25));

t('übrige Werte unverändert', [0, 1, 2].every((l) => ['level', 'dpr', 'aa', 'shadows', 'shadowSize'].every((k) => alt[l][k] === neu[l][k])));

// Lichtinsel: neu fällt das Licht dicht am Käfig ab, alt erst weit draußen; Resthelligkeit > 0 (nichts wird schwarz)
t('neu: 5 m neben dem Käfig nur noch Restlicht', inselHell(INSEL_NEU, 5) <= 0.07, inselHell(INSEL_NEU, 5));
t('neu: an der Bande volles Licht', inselHell(INSEL_NEU, 0) > 0.99);
t('neu: 1,5 m daneben (Weg an der Bande) 45–60 %', inselHell(INSEL_NEU, 1.5) > 0.45 && inselHell(INSEL_NEU, 1.5) < 0.6, inselHell(INSEL_NEU, 1.5));
t('neu: 3 m daneben höchstens 20 %', inselHell(INSEL_NEU, 3) <= 0.2, inselHell(INSEL_NEU, 3));
t('alt: 9 m neben der Platzmitte-Ellipse noch volles Licht (der Mangel)', inselHell(INSEL_ALT, 9, false) > 0.99);
t('Resthelligkeit 3–20 %', [INSEL_ALT, INSEL_NEU].every((v) => v[2] >= 0.03 && v[2] <= 0.2));
t('GLSL kennt beide Abstandsmaße', inselGLSL('p').includes('uInselBox.xy') && inselGLSL('p').includes('vec2(0.8, 1.0)') && inselGLSL('p').includes('pow('));
OPTIK.insel = false; t('inselBox aus → altes Maß', inselBox()[2] === 0);
OPTIK.insel = true; OPTIK.box = [12.8, 8.3]; t('inselBox an → Rechteck', inselBox().join() === '12.8,8.3,1');

// Sonne: steht vor beiden Spielkameras (quer schaut nach −z, hoch nach +x), 35–48° hoch → Schatten 0,9–1,4 Figurenhöhen
const L = Math.hypot(...SONNE_NEU), s = SONNE_NEU.map((v) => v / L), hoehe = Math.asin(s[1]) * 180 / Math.PI;
t('Sonne vor der Quer-Kamera (z < 0)', s[2] < -0.3, s[2]);
t('Sonne nicht hinter der Hoch-Kamera (x > 0,2: Seitenlicht, leicht von vorn)', s[0] > 0.2, s[0]);
t('Sonnenhöhe 35–48°', hoehe > 35 && hoehe < 48, hoehe);
const sch = 1 / Math.tan(hoehe * Math.PI / 180);
t('Schattenlänge 0,9–1,4 Figurenhöhen', sch > 0.9 && sch < 1.4, sch);
// Licht nie fast längs einer Bande (Längsseite 0°, Stirnseite 90°, Eckschrägen ±45°): sonst wird der Bandenschatten ein Keil
const az = Math.atan2(s[2], s[0]) * 180 / Math.PI;
const neben = Math.min(...[0, 45, 90, 135, 180, -45, -90, -135, -180].map((b) => Math.abs(((az - b + 540) % 360) - 180)));
t('Sonne mindestens 20° neben jeder Bandenrichtung', neben >= 20, neben);

// Flutlicht: Führungslicht deutlich stärker als die Aufhellung (0.14.1: 2,0 zu 1,8 – der Platz wirkte taghell und flach)
t('Flutlicht: Führungslicht mindestens 2,5-mal die Aufhellung', FLUT_LICHT / FLUT_UMGEBUNG >= 2.5, FLUT_LICHT / FLUT_UMGEBUNG);
t('Flutlicht: weiche Nebenschatten schwach (höchstens 30 %)', FLUT_KREUZ > 0 && FLUT_KREUZ <= 0.3);
t('Flutlicht: führender Mast ist einer der vier', [0, 1, 2, 3].includes(FLUT_MAST));

console.log(ok === n ? `ALLE GRÜN (${ok}/${n})` : `${n - ok} FEHLER von ${n}`);
process.exit(ok === n ? 0 : 1);
