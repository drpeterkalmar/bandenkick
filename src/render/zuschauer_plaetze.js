// Wunsch 09.12.2026 (Peter: „Und mehr Zuschauer“): Plätze der Zuschauer rund um den Käfig und ihre Sichtbarkeit in der
// Spielkamera. Reine Rechnung ohne three.js und ohne DOM – dieselben Funktionen laufen im Spiel (deko.js, zuschauer.js) und im
// Node-Test (tests/node/zuschauer.test.mjs).
//
// Aufstellung (Standard 72, ?zuschauerZahl=20 = die alten 20 festen Plätze SPOTS wie bisher): zwei bis drei lockere Reihen je
// Seite, aus einem festen Zufallsstrom gezogen, je Platz mindestens ABSTAND_MIN zum nächsten (keine zwei übereinander):
//   fern       ferne Längsseite (z < 0) direkt hinter Bande und Netz, zwei Reihen – im Querbild oben durch die durchsichtige
//              Bande zu sehen (die Querkamera steht immer an der Längsseite +z, auch nach dem Seitenwechsel)
//   fernHinten ferne Längsseite hinter der Hecke (wie die alten Plätze; Menü und Wiederholung)
//   nah        Längsseite der Querkamera, hinter der Hecke (im Spiel ausgeblendet, im Menü und in der Wiederholung zu sehen)
//   torLinks/torRechts  hinter den Toren, hinter dem Standplatz der Fan-Cam (Wiederholung) und neben Bank, Taschen, Büschen
// Im Spiel ausgeblendet (sichtbarkeit): quer die Kameraseite (z > hz + 0,3), hochkant hinter dem Tor unter der Kamera (auch nach
// dem Seitenwechsel), dazu jeder, dessen Bild Spielstand oder Menüknopf berührt (mit Schwelle gegen Flackern, HUD_AUS/HUD_EIN).
// Kinder kleiner wie bisher (0,66), Personen bzw. Kuscheltiere so verteilt, dass Nachbarn verschieden sind.

export const ALT_ZAHL = 20;        // bis zu so vielen: die alten festen Plätze (zuschauer.js SPOTS), Verhalten wie bisher
export const ABSTAND_MIN = 0.8;    // m zwischen zwei Zuschauern
export const MENUE_R = 19.4;       // m: höchster Abstand von der Platzmitte – der Rundflug der Menü-Kamera (R ≈ 23 m) bleibt frei
export const KIND_ANTEIL = 0.2;    // wie bei den alten Plätzen (4 von 20)
export const FIGUR_BREITE = 0.7;   // Anteil der Atlas-Zelle, den eine Figur in der Breite wirklich füllt (Prüfung Spielstand/Menü)
export const FIGUR_HOEHE = 0.9;    // … und in der Höhe (die Zelle lässt über erhobenen Armen und Ohren Luft)
export const ARTEN = 8;            // Tiere im Publikum (Peter 31.12.2026: „abwechslungsreicher“; vorher sechs, ohne Löwe und Pinguin)
export const SPRUNG = 0.24;        // m höchster Hüpfer beim Torjubel (zuschauer.js Vertex-Shader)
// Abstand zu Spielstand und Menüknopf in px: wer näher kommt, ist weg; wieder da erst ab HUD_EIN (kein Flackern beim Wackeln
// der Kamera). Hart statt weich: ein Punktraster-Auflösen am Rand ließ im Hochformat die ganze Reihe hinter dem Tor löchrig
// wirken (Foto 09.12.).
export const HUD_AUS = 4, HUD_EIN = 14;

// Feste Teile der Anlage, an denen niemand steht: [x, z, r] (Werte aus umgebung.js LAYOUT und render3/stil.js LATERNEN; der
// Node-Test vergleicht sie mit dort). Bänke und Büsche großzügig, Taschen/Flaschen/Mülleimer knapp.
export const HINDERNISSE = [
  // Bänke (Länge 1,8 m)
  [16.7, -5.6, 1.4], [-16.7, 5.6, 1.4], [-5, 12.6, 1.4], [6, -12.8, 1.4],
  // Taschen, Flaschen, Ballnetz, Mülleimer
  [17.0, -6.9, 0.7], [17.3, -6.4, 0.7], [16.3, -4.5, 0.6], [16.4, -4.3, 0.6], [-17.0, 6.9, 0.7], [-16.4, 7.2, 0.7], [-16.3, 4.5, 0.6],
  [-6.4, 12.9, 0.7], [-3.8, 12.3, 0.6], [7.3, -13.1, 0.7], [17.0, -4.2, 0.6], [-17.0, 4.2, 0.6], [-7.2, 12.8, 0.6],
  // Büsche an den Käfigenden
  [17.4, -7.6, 1.4], [17.6, 7.4, 1.3], [-17.5, 7.5, 1.4], [-17.4, -7.7, 1.4],
  // Laternen (Optik 3)
  [-9, -10, 0.6], [0, -10, 0.6], [9, -10, 0.6],
];
// Wege (Mittellinie, halbe Breite): Ausgang der Anlage, Trampelpfad
export const WEGE = [
  [[4, 9.1], [6, 18], [8, 26.5], 1.3],
  [[14.9, 6.5], [23, 13], [32, 21.5], 0.8],
];
// Fan-Cam der Wiederholung: hinter dem Tor auf Zuschauerhöhe (replay.js: x = ±(hx + gD + 2,6), z = ±(gw + 1,6)), mit dem
// weiteren Abstand der n14-Wiederholung (× 1,25) bis gut 1 m weiter draußen – der ganze Weg bleibt frei
export function fanCamPunkte(cage) {
  const out = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const x0 = cage.hx + cage.gD + 2.6, z0 = cage.gw + 1.6;
    out.push([sx * x0, sz * z0, 1.0], [sx * (x0 + 1.1), sz * (z0 + 0.8), 1.0]);
  }
  return out;
}

// Zonen (käfigbezogen; Standardkäfig hx 12, hz 7,5, gD 1): n = Ziel-Anzahl bei 72, reihen = z-Mitten der Reihen (± zitter)
// nah (Peter 25.12.2026: „Zuschauer können auch von Anfang an nähe hinter dem Tor stehen“, „Näher“): dichte Reihen direkt hinter dem Tornetz
export function zonen(cage, nah = 1) {
  const { hx, hz, gD } = cage, xe = hx + gD;
  const vorn = nah ? [{ name: 'torNahRechts', n: 9, x: [xe + 0.65, xe + 2.4], z: [-5.6, 5.6] }, { name: 'torNahLinks', n: 9, x: [-(xe + 2.4), -(xe + 0.65)], z: [-5.6, 5.6] }] : [];
  return [
    ...vorn,
    // dicht an Bande und Netz: der obere Bildrand der Querkamera liegt nur 1,5–4,5 m hinter der fernen Bande (Kopf sonst angeschnitten)
    { name: 'fern', n: 28, x: [-(hx + 2.2), hx + 2.2], reihen: [-(hz + 0.55), -(hz + 1.3), -(hz + 2.05)], zitter: 0.1 },
    { name: 'fernHinten', n: 8, x: [-(hx + 1.5), hx + 1.5], z: [-(hz + 5.8), -(hz + 4.2)] },
    { name: 'nah', n: 8, x: [-(hx + 1.5), hx + 1.5], z: [hz + 4.2, hz + 5.8] },
    // hinter den Toren dicht hinter dem Standplatz der Fan-Cam (deren Blickkegel zeigt aufs Tor, nicht hierher): im Hochformat
    // bleiben die Köpfe so unter Spielstand und Menüknopf (Foto 09.12.: weiter hinten fielen sie fast alle der HUD-Regel zum Opfer)
    { name: 'torRechts', n: nah ? 8 : 14, x: [xe + 3.0, xe + 6.3], z: [-6.6, 6.6] },
    { name: 'torLinks', n: nah ? 8 : 14, x: [-(xe + 6.3), -(xe + 3.0)], z: [-6.6, 6.6] },
  ];
}

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const abstandStrecke = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
export const KAEFIG_RAND = 0.4;    // m Abstand zur Bandenebene (Gestell und Netz stehen 0,12 m dahinter)
// frei? (Käfig, Hindernisse, Wege, Fan-Cam, Rundflug, Hecke)
export function platzFrei(x, z, cage) {
  const { hx, hz, gD } = cage;
  if (Math.abs(x) < hx + gD + 0.6 && Math.abs(z) < hz + KAEFIG_RAND) return false;     // Käfig mit Toren, Gestell und Netz
  if (Math.hypot(x, z) > MENUE_R) return false;
  if (Math.abs(x) < hx + 3 && Math.abs(Math.abs(z) - (hz + 3.3)) < 0.75) return false;   // Hecke (Optik 3) an den Längsseiten
  for (const [hx0, hz0, r] of HINDERNISSE) if (Math.hypot(x - hx0, z - hz0) < r) return false;
  for (const [hx0, hz0, r] of fanCamPunkte(cage)) if (Math.hypot(x - hx0, z - hz0) < r) return false;
  for (const w of WEGE) for (let i = 0; i + 1 < w.length - 1; i++) if (abstandStrecke(x, z, w[i], w[i + 1]) < w[w.length - 1]) return false;
  return true;
}

// Plätze für n Zuschauer (n > ALT_ZAHL). Gibt [{ x, z, kid, g (Größe), art (Person/Tier, 0…7), zone }] in gemischter Reihenfolge
// zurück: jeder Anfang der Liste ist rundum verteilt (niedrigste Grafikstufe zeigt nur die ersten zuschauerSpar).
export function zuschauerPlaetze(n, cage, seed = 912, nah = 1) {
  const R = rng(seed), Z = zonen(cage, nah), ziel = Z.reduce((s, z) => s + z.n, 0), out = [];
  const passt = (x, z) => platzFrei(x, z, cage) && out.every((p) => Math.hypot(p.x - x, p.z - z) >= ABSTAND_MIN + (nah ? 0.002 : 0));
  // Anzahl je Zone anteilig (72 = Zielwerte), Rest der Reihe nach
  const soll = Z.map((zz) => Math.floor(zz.n * n / ziel));
  for (let i = 0, rest = n - soll.reduce((s, v) => s + v, 0); rest > 0; i = (i + 1) % Z.length, rest--) soll[i]++;
  Z.forEach((zz, k) => {
    let gesetzt = 0;
    for (let versuch = 0; gesetzt < soll[k] && versuch < 4000; versuch++) {
      const x = zz.x[0] + R() * (zz.x[1] - zz.x[0]);
      const z = zz.reihen ? zz.reihen[Math.floor(R() * zz.reihen.length)] + (R() * 2 - 1) * zz.zitter : zz.z[0] + R() * (zz.z[1] - zz.z[0]);
      if (!passt(x, z)) continue;
      out.push({ x: +x.toFixed(3), z: +z.toFixed(3), zone: zz.name }); gesetzt++;
    }
  });
  // mischen (Fisher-Yates), dann Kinder, Größe und Person/Tier: Nachbarn (≤ 2 m) möglichst verschieden, insgesamt gleich oft
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  const zahl = new Array(ARTEN).fill(0);
  out.forEach((p, i) => {
    p.kid = i % Math.round(1 / KIND_ANTEIL) === 2 ? 1 : 0;   // jedes fünfte (Reihenfolge ist gemischt) – wie bei den alten Plätzen 4 von 20
    p.g = p.kid ? 0.66 : +(0.93 + R() * 0.12).toFixed(3);
    // eingebackener Schattenfleck am Boden (umgebung.js) halb so stark wie bei den alten Plätzen: ist ein Zuschauer vor Spielstand
    // oder Menüknopf ausgeblendet, bleibt sonst ein dunkler Fleck ohne Figur stehen
    p.schatten = 0.25;
    let best = 0, bw = Infinity;
    for (let a = 0; a < ARTEN; a++) {
      let w = zahl[a] + R() * 0.5;
      for (let j = 0; j < i; j++) if (out[j].art === a && Math.hypot(out[j].x - p.x, out[j].z - p.z) < 2.0) w += Math.hypot(out[j].x - p.x, out[j].z - p.z) < 1.25 ? 100 : 10; // direkt daneben zählt mehr (Peter 25.12.: dichtere Reihen)
      if (w < bw) { bw = w; best = a; }
    }
    p.art = best; zahl[best]++;
  });
  return out;
}

// Sichtbarkeit je Zuschauer im aktuellen Bild (0 = aus, 1 = sichtbar). s = {
//   an: Spielkamera im Spiel (sonst alle sichtbar: Menü, Wiederholung, Test-Kamera), hoch, seite (+1/−1, Hochformat),
//   cage { hx, hz, gD }, cam [x, y, z], pv: Projektion × Ansicht (16 Zahlen, spaltenweise wie three.js), w, h: Bildgröße in px,
//   hud: [[links, oben, rechts, unten], …] in px (Spielstand, Menüknopf) }. zelle = Atlas-Zelle [Breite, Höhe] in m.
// vorher: Sichtbarkeit des letzten Bildes (Schwelle mit Abstand: aus unter HUD_AUS px, wieder an ab HUD_EIN px)
export function sichtbarkeit(out, plaetze, zelle, s, vorher = null) {
  const n = plaetze.length;
  if (!s || !s.an) {
    out.fill(1, 0, n); // nahWeg = ±1: Kamera steht hinter diesem Tor → die Reihen direkt am Netz stünden vor der Linse
    if (s && s.nahWeg) for (let i = 0; i < n; i++) if (plaetze[i].x * s.nahWeg > 0 && (plaetze[i].zone || '').startsWith('torNah')) out[i] = 0;
    return out;
  }
  const { hx, hz, gD } = s.cage, seite = s.seite < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const p = plaetze[i];
    if (s.hoch ? p.x * seite < -(hx + gD) : p.z > hz + 0.3) { out[i] = 0; continue; } // Kameraseite
    let v = 1;
    if (s.hud && s.hud.length && s.pv) {
      const r = bildRechteck(p, zelle, s), grenze = vorher && vorher[i] < 0.5 ? HUD_EIN : HUD_AUS;
      if (r) for (const h of s.hud) {
        if (!h || h[2] <= h[0]) continue;
        if (Math.max(h[0] - r[2], r[0] - h[2], h[1] - r[3], r[1] - h[3]) < grenze) { v = 0; break; }
      }
    }
    out[i] = v;
  }
  return out;
}

// Bildrechteck [links, oben, rechts, unten] (px) der Figur eines Zuschauers (Tafel dreht sich waagrecht zur Kamera wie im Shader),
// null, wenn eine Ecke hinter der Kamera liegt
export function bildRechteck(p, zelle, s) {
  const g = p.g || 1, hw = 0.5 * zelle[0] * g * FIGUR_BREITE, H = zelle[1] * g * FIGUR_HOEHE + SPRUNG, m = s.pv;
  let tx = s.cam[0] - p.x, tz = s.cam[2] - p.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
  const rx = tz * hw, rz = -tx * hw;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const y0p = p.y || 0; // (Tribüne: Füße auf der Stufe)
  for (const [ex, ey, ez] of [[p.x - rx, y0p, p.z - rz], [p.x + rx, y0p, p.z + rz], [p.x - rx, y0p + H, p.z - rz], [p.x + rx, y0p + H, p.z + rz]]) {
    const cw = m[3] * ex + m[7] * ey + m[11] * ez + m[15];
    if (cw < 0.05) return null;
    const X = ((m[0] * ex + m[4] * ey + m[8] * ez + m[12]) / cw + 1) / 2 * s.w, Y = (1 - (m[1] * ex + m[5] * ey + m[9] * ez + m[13]) / cw) / 2 * s.h;
    if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
  }
  return [x0, y0, x1, y1];
}
