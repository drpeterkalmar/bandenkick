// Optik 2 (Peter 01.12.2026: „unser Spiel aufs nächste Grafik-Level heben“). Kein neues Beiwerk, sondern Licht-Regie:
// der Bildprüfer nannte bei Tag und Abend dieselben Mängel zuerst – flaches Licht, Figuren ohne gerichteten Schatten,
// verrauschter Bandenschatten, abends ist die Umgebung so hell wie der Platz.
//   schatten  Figuren werfen schon auf Stufe 1 (Handy) echte Schatten; Schattenkante schmaler (1,25 statt 3) – die breite
//             Kante der Schattenkarte rauschte sichtbar (Ecken, Bandenfuß). Der Autopilot nimmt sie bei Bedarf wieder weg.
//   sonne     Tag: mehr Sonne, weniger Himmelslicht → erkennbare Lichtrichtung, Figuren stehen auf dem Rasen
//   insel     Abend: der Käfig ist eine Lichtinsel – Wiese, Weg und Bauten fallen hinter den Bänken ins Dunkel
//   flut      Abend: Flutlicht-Schatten der Figuren kürzer und kräftiger (auf die Höhe der Kuscheltiere gerechnet)
//   farbe     Farbkorrektur: Tag kontrastreicher und wärmer, Abend kühle Tiefen und warme Lichter
//   nah       Quer-Kamera tiefer (flacherer Blick wie im Fernsehen): Figuren höher im Bild; hochkant unverändert
//   banden    Bandenwerbung wie im Fernsehen (erfundene Marken, eine Textur, kein Draw-Call mehr), heller Handlauf;
//             abends leuchten die Banden wie LED-Banden
// ?optik=1 = Aussehen wie 0.14.1, ?optik=-insel,-farbe = einzelne Teile aus. Ohne Deko (?deko=0) ist alles aus.
export const OPTIK_TEILE = ['schatten', 'sonne', 'insel', 'flut', 'farbe', 'banden', 'nah'];
export const OPTIK = { an: false };
for (const k of OPTIK_TEILE) OPTIK[k] = false;
export function optikFlags(qs, deko = true) {
  const v = qs && qs.get ? qs.get('optik') : null, F = {};
  for (const k of OPTIK_TEILE) F[k] = !!deko && v !== '1' && v !== '0';
  if (v && !/^[012]$/.test(v)) for (const x of v.split(',')) { const k = x.replace(/^[-+]/, ''); if (k in F) F[k] = !!deko && !x.startsWith('-'); }
  F.an = OPTIK_TEILE.some((k) => F[k]);
  return F;
}
// Abend, Lichtinsel: [ab, bis, Resthelligkeit]. Alt: Abstand von der Platzmitte (Ellipse 0,8 × 1) – der Weg an der Längsseite
// lag damit noch im vollen Licht. Neu: Abstand vom Käfig-Rechteck (OPTIK.box, setzt field.js), dunkel nach 4,2 m, Abfall
// quadratisch (alles, was die Spielkamera außerhalb zeigt, liegt höchstens 9 m neben dem Käfig – mit 9 m blieb es hell).
export const INSEL_ALT = [14, 44, 0.16], INSEL_NEU = [0, 4.2, 0.06];
OPTIK.box = [12.8, 8.3];
export const inselBox = () => (OPTIK.insel ? [OPTIK.box[0], OPTIK.box[1], 1] : [0, 0, 0]);
// Helligkeitsfaktor als GLSL-Ausdruck (xz = Name der Welt-xz-Variable) und dieselbe Rechnung in JS (Test, Abstand d in m)
export const inselGLSL = (xz) => `(uInsel.z + (1.0 - uInsel.z) * (uInselBox.z > 0.5
  ? pow(1.0 - smoothstep(uInsel.x, uInsel.y, length(max(abs(${xz}) - uInselBox.xy, 0.0))), 2.0)
  : 1.0 - smoothstep(uInsel.x, uInsel.y, length(${xz} * vec2(0.8, 1.0)))))`;
export function inselHell([a, b, r], d, neu = true) {
  const x = Math.min(1, Math.max(0, (d - a) / (b - a))), s = 1 - x * x * (3 - 2 * x);
  return r + (1 - r) * (neu ? s * s : s);
}
// Tag: Sonne schräg von hinten rechts (quer) bzw. vorn rechts (hoch) – Schatten fallen zur Kamera hin und sind lesbar.
// Bisher stand sie hinter der Kamera (aus dem Himmelsfoto, 51° hoch): Schatten kurz und hinter den Figuren versteckt.
// Richtung 66° zur Längsseite: mindestens 20° neben jeder Bandenrichtung (0°, 45°, 90°), damit kein Bandenschatten zu einem
// schmalen Keil längs der Bande wird.
// Abend, Flutlicht: der Mast schräg gegenüber der Kamera führt (echter Schatten, volle Stärke), die drei anderen Masten
// geben je Figur einen schwachen weichen Schatten. Führungslicht kräftig, Aufhellung schwach – sonst wirkt der Platz taghell.
// Verworfen nach Foto (Note 4 → 3,5): echter Schatten auf 60 % + weiche auf 40 % („Doppelschatten-Artefakt“) und ein
// Lichtschein als Ebene am oberen Bildrand („Schleier/Fehler“).
export const FLUT_KREUZ = 0.26, FLUT_MAST = 1, FLUT_LICHT = 3.3, FLUT_UMGEBUNG = 1.2;
export const SONNE_NEU = [0.30, 0.66, -0.69];
