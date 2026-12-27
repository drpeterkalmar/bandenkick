// Ausgebautes Heimstadion im Spiel (Peter 27.12.2026, Karriere: „man sieht den Ausbau im Spiel“): Tribünen hinter beiden Toren und an der
// fernen Längsseite, Flutlichtmasten, Imbissstände. Gleiche Bausteine wie die Stadien (Bau), ein Draw-Call für alles Feste, einer fürs Licht.
// Plätze rechnet tribuenenPlaetze() ohne THREE: die Zuschauer sitzen auf den Stufen, so viele, wie wirklich gekommen sind.
import { fanCamPunkte } from './zuschauer_plaetze.js';
import { mulberry32 } from './stimmung.js';

export const REIHEN = [0, 2, 3, 4, 5], STUFE_T = 0.9, STUFE_H = 0.4; // Reihen je Ausbaustufe, Tiefe und Höhe einer Stufe (m)
const TOR_X = 3.9, TOR_AB = 2.9, FERN_AB = 3.4;                       // Torseite: vorderste Stufe ab hx + gD + 2,9; Längsseite ab hz + 3,4
// Tribünen: Mitte der Stufen läuft entlang u von a bis b; nach außen: raus(v) → [x, z]
export function tribuenen(cage, stufe) {
  if (!stufe) return [];
  const X = cage.hx + cage.gD + TOR_AB, Z = -(cage.hz + FERN_AB), e = cage.hx - 0.6;
  return [
    { id: 'rechts', a: -TOR_X, b: TOR_X - 0.4, ort: (u, v) => [X + v, u] }, { id: 'links', a: -TOR_X + 0.4, b: TOR_X, ort: (u, v) => [-(X + v), u] },
    { id: 'fern1', a: -e, b: -0.9, quer: true, ort: (u, v) => [u, Z - v] }, { id: 'fern2', a: 0.9, b: e, quer: true, ort: (u, v) => [u, Z - v] },
  ];
}
export const staende = (n) => [[17.3, 4.95, 1], [-17.3, -4.95, -1], [12.9, -10.2, 0], [-12.9, -10.2, 0]].slice(0, [0, 1, 2, 4][n] || 0);
export const masten = (n) => [[15.8, -6.7], [-15.8, 6.7], [16.1, 6.6], [-16.1, -6.6]].slice(0, [0, 2, 4][n] || 0);

// Plätze: ein Teil der üblichen Zuschauer am Feld (soweit dort nichts gebaut ist) und die Sitze, gefüllt nach Besuch. besuch = Anteil 0…1
export function tribuenenPlaetze(basis, cage, bau, besuch, arten = 8) {
  const R = mulberry32(4711), T = tribuenen(cage, bau.tribuene), n = REIHEN[bau.tribuene], cams = fanCamPunkte(cage), S = staende(bau.imbiss), M = masten(bau.licht);
  const frei = (x, z) => !S.some(([a, b]) => Math.hypot(a - x, b - z) < 1.7) && !M.some(([a, b]) => Math.hypot(a - x, b - z) < 0.6);
  const verbaut = (x, z) => T.some((t) => { const [x0, z0] = t.ort(0, 0); return t.quer ? z < z0 + 0.4 : Math.sign(x) === Math.sign(x0) && Math.abs(x) > Math.abs(x0) - 0.4 && Math.abs(z) < TOR_X + 0.5; });
  const boden = basis.filter((p) => frei(p.x, p.z) && !verbaut(p.x, p.z)).slice(0, Math.round((45 + 30 * bau.tribuene) * (0.4 + 0.6 * besuch)));
  const sitze = [];
  for (const t of T) for (let r = 0; r < n; r++) for (let u = t.a + 0.5 + (r % 2) * 0.4; u < t.b - 0.35; u += 0.95) {
    const [x, z] = t.ort(u + (R() - 0.5) * 0.16, (r + 0.5) * STUFE_T);
    if (cams.some(([a, b]) => Math.hypot(a - x, b - z) < 1.05) || !frei(x, z)) continue;
    sitze.push({ x, y: STUFE_H * (r + 1), z, zone: 'tribuene', kid: R() < 0.2 ? 1 : 0, g: 0, schatten: 0, art: sitze.length * 5 % arten, w: R() });
  }
  for (const s of sitze) s.g = s.kid ? 0.7 : 0.92 + s.w * 0.1;
  const voll = sitze.slice().sort((a, b) => a.w - b.w).slice(0, Math.round(sitze.length * besuch));
  // abwechselnd Rand und Tribüne: auf der niedrigsten Grafikstufe werden nur die ersten gezeichnet
  const out = []; for (let i = 0; i < Math.max(boden.length, voll.length); i++) { if (i < voll.length) out.push(voll[i]); if (i < boden.length) out.push(boden[i]); }
  return out;
}

// Bauten in zwei Netze: b = im Licht, L = selbst leuchtend. K = { kasten, rohr, kugel }
// seiten = { links, rechts }: eigene Netze für die Tribünen hinter den Toren (hochkant liegt eine davon unter Joystick und Schussknopf → aus)
export function ausbauBauen(b, L, K, cage, bau, seiten = {}) {
  const { kasten, rohr, kugel } = K, n = REIHEN[bau.tribuene], holz = bau.tribuene === 1, sitz = [0xff8fbd, 0xffd84a, 0x9be0c4, 0xc9a6f0];
  for (const t of tribuenen(cage, bau.tribuene)) {
    const B = seiten[t.id] || b, m = (t.a + t.b) / 2, l = t.b - t.a;
    for (let r = 0; r < n; r++) {
      const y = STUFE_H * (r + 1), [x, z] = t.ort(m, (r + 0.5) * STUFE_T), [x2, z2] = t.ort(m, (r + 0.72) * STUFE_T);
      B.teil(kasten, holz ? 0xb9834f : 0xd9d3c6, x, 0, z, { sx: t.quer ? l : STUFE_T, sy: y, sz: t.quer ? STUFE_T : l, oben: holz ? 0xcf9a62 : 0xece7dc });
      B.teil(kasten, holz ? 0xe0ae76 : sitz[(r + (t.quer ? 1 : 0)) % 4], x2, y, z2, { sx: t.quer ? l - 0.2 : 0.36, sy: 0.12, sz: t.quer ? 0.36 : l - 0.2 });
    }
    // Rückwand mit Fahnen, ab der großen Tribüne; Arena: Dach über der Längsseite (hinter den Toren bleibt es offen, dort schaut die Kamera von oben)
    const y = STUFE_H * n, [x, z] = t.ort(m, n * STUFE_T + 0.08);
    B.teil(kasten, holz ? 0x9c6b3c : 0xf4f0e6, x, 0, z, { sx: t.quer ? l : 0.14, sy: y + 0.75, sz: t.quer ? 0.14 : l });
    if (bau.tribuene >= 2) for (let i = 0; i < (t.quer ? 5 : 4); i++) {
      const [fx, fz] = t.ort(t.a + 0.4 + i * (l - 0.8) / (t.quer ? 4 : 3), n * STUFE_T + 0.2), c = sitz[i % 4];
      B.teil(rohr, 0xf6f6f2, fx, 0, fz, { sx: 0.05, sy: y + 2.6, sz: 0.05 }).teil(kasten, c, fx + (t.quer ? 0.45 : 0), y + 2, fz + (t.quer ? 0 : 0.45), { sx: t.quer ? 0.9 : 0.05, sy: 0.55, sz: t.quer ? 0.05 : 0.9 });
    }
    if (bau.tribuene === 4 && t.quer) { const teile = 10, [, dz] = t.ort(m, n * STUFE_T * 0.55); for (let i = 0; i < teile; i++) B.teil(kasten, i % 2 ? 0xffffff : 0xff8fbd, t.a + (i + 0.5) * l / teile, y + 2.7, dz, { sx: l / teile, sy: 0.14, sz: n * STUFE_T, rx: 0.12 });
      for (let q = 0; q < 4; q++) { const [px, pz] = t.ort(t.a + 0.25 + q * (l - 0.5) / 3, n * STUFE_T - 0.12); B.teil(rohr, 0xf6f6f2, px, 0, pz, { sx: 0.1, sy: y + 2.95, sz: 0.1 }); } } // Dachstützen an der Rückwand
  }
  for (const [x, z] of masten(bau.licht)) {
    const s = Math.sign(x), H = 6.3; // Strahler schauen zur Feldmitte
    b.teil(rohr, 0x5f7480, x, 0, z, { sx: 0.11, sy: H, sz: 0.11 }).teil(kasten, 0x46565f, x - s * 0.06, H - 0.35, z, { sx: 0.16, sy: 1.05, sz: 1.7, rz: s * 0.3 });
    for (const a of [-0.55, 0, 0.55]) for (const h of [0, 0.5]) L.teil(kugel, 0xfffbe0, x - s * (0.2 + 0.08 * (1 - h)), H - 0.08 + h, z + a, { sx: 0.12, sy: 0.21, sz: 0.23 });
  }
  for (const [x, z, s] of staende(bau.imbiss)) { // s = Seite der Theke (0 = zur Kamera hin)
    const B = (s && seiten[x > 0 ? 'rechts' : 'links']) || b, w = 1.7, d = 1.1, sx = s ? d : w, sz = s ? w : d, dx = s ? -s : 0, dz = s ? 0 : 1;
    B.teil(kasten, 0xffd84a, x, 0, z, { sx, sy: 0.95, sz, oben: 0xffe88f }).teil(kasten, 0xffffff, x + dx * 0.1, 0.95, z + dz * 0.1, { sx: sx + 0.18, sy: 0.08, sz: sz + 0.18 });
    for (const a of [-1, 1]) for (const c of [-1, 1]) B.teil(rohr, 0xf6f6f2, x + a * (sx / 2 - 0.06), 0.95, z + c * (sz / 2 - 0.06), { sx: 0.04, sy: 1.1, sz: 0.04 });
    for (let i = 0; i < 6; i++) { const q = (i - 2.5) * (w + 0.4) / 6; B.teil(kasten, i % 2 ? 0xffffff : 0xff5b8d, x + (s ? dx * 0.15 : q), 2.05, z + (s ? q : 0.15), { sx: s ? d + 0.6 : (w + 0.4) / 6, sy: 0.09, sz: s ? (w + 0.4) / 6 : d + 0.6, rz: s ? -dx * 0.16 : 0, rx: s ? 0 : 0.16 }); }
    B.teil(kugel, 0xf0c070, x, 2.55, z, { sx: s ? 0.28 : 0.75, sy: 0.25, sz: s ? 0.75 : 0.28 }).teil(kugel, 0xc8452f, x, 2.74, z, { sx: s ? 0.17 : 0.92, sy: 0.17, sz: s ? 0.92 : 0.17 }); // Würstel am Dach
  }
}
