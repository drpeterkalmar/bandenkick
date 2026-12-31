// Vereinsgelände der Karriere (Peter 27.12.2026: „Wo training, Management? Stadion? Sponsoren? Transfers?“; freigegeben: „Vereinsgelände als
// Startbild: Trainingsplatz, Kabine, Transfermarkt, Stadion und Büro zum Antippen“). Eigene kleine Szene, wird nur im Startbild der Karriere
// gezeichnet (main.js gelaendeBild). Je Gebäude ein Netz, die Tiere sind Bildtafeln aus dem Zuschauer-Atlas. Die Schilder sind HTML-Knöpfe
// (ui/karriere_ui.js platziere); zeichne() liefert ihre Lage in Bildpunkten.
import * as THREE from 'three';
import { Bau, kugel, klein, kegel, kasten, rohr, pyramide } from './stadien.js';
import { mulberry32 } from './stimmung.js';
import { Zuschauer, FANS_ALLE } from './zuschauer.js';

const Z0 = -40; // alles liegt bei z < 0: so schauen die Tiere (Zuschauer.js: Blick zur Feldmitte) in die Kamera
export const LAGE = { hoch: { stadion: [0, -13], training: [-5.3, -2.2], kabine: [5.4, -2.6], markt: [-5, 8], buero: [5, 8] }, quer: { stadion: [0, -9.8], training: [-13.1, -5.4], kabine: [13.8, -5.4], markt: [-6.4, 6.6], buero: [6.4, 6.6] } };
const GROSS = { stadion: 1.42 };
const MASS = { stadion: [6.6, 5.4, 5], training: [3.1, 1.4, 2.7], kabine: [2.7, 3.4, 2.5], markt: [2.6, 2.9, 2], buero: [2.2, 4.6, 2.3] }; // halbe Breite, Höhe, Tiefe nach vorn

const BAUTEN = {
  training(b) {
    b.teil(kasten, 0x63c24b, 0, 0.01, 0, { sx: 5.8, sy: 0.07, sz: 3.7 });
    for (const [x, z, sx, sz] of [[0, -1.7, 5.4, 0.08], [0, 1.7, 5.4, 0.08], [-2.7, 0, 0.08, 3.4], [2.7, 0, 0.08, 3.4], [0, 0, 0.08, 3.4]]) b.teil(kasten, 0xffffff, x, 0.07, z, { sx, sy: 0.03, sz });
    for (const z of [-0.8, 0.8]) b.teil(rohr, 0xffffff, -2.7, 0, z, { sx: 0.07, sy: 1.1, sz: 0.07 });
    b.teil(kasten, 0xffffff, -2.7, 1.05, 0, { sx: 0.13, sy: 0.13, sz: 1.72 });
    for (let i = 0; i < 5; i++) b.teil(kegel, 0xff8a2b, -1.2 + i * 0.75, 0.07, 1.15 - (i % 2) * 0.55, { sx: 0.17, sy: 0.42, sz: 0.17, oben: 0xffc27a });
    for (const [x, z] of [[1.6, -0.9], [1.95, -0.65], [1.7, -0.5]]) b.teil(kugel, 0xffffff, x, 0.24, z, { s: 0.17 });
    for (let i = 0; i < 3; i++) { b.teil(kasten, 0xffd84a, -0.6 + i * 0.8, 0.07, -1.1, { sx: 0.5, sy: 0.05, sz: 0.06 }); b.teil(kasten, 0xffd84a, -0.6 + i * 0.8, 0.42, -1.1, { sx: 0.5, sy: 0.07, sz: 0.06 }); for (const d of [-0.23, 0.23]) b.teil(kasten, 0xffd84a, -0.6 + i * 0.8 + d, 0.07, -1.1, { sx: 0.05, sy: 0.38, sz: 0.06 }); }
  },
  kabine(b) {
    b.teil(kasten, 0xfff1da, 0, 0, 0, { sx: 4.2, sy: 1.9, sz: 2.6, oben: 0xffe3bd });
    for (const s of [-1, 1]) b.teil(kasten, 0xef6a56, 0, 2.32, s * 0.78, { sx: 4.7, sy: 0.16, sz: 1.9, rx: s * 0.62, oben: 0xff8a72 });
    b.teil(kasten, 0xffe3bd, 0, 1.85, 0, { sx: 4.1, sy: 0.75, sz: 0.9 });
    b.teil(kasten, 0x8a5a3a, 0, 0, 1.31, { sx: 0.8, sy: 1.35, sz: 0.08 }); b.teil(klein, 0xffd84a, 0.25, 0.7, 1.38, { s: 0.06 });
    for (const x of [-1.35, 1.35]) { b.teil(kasten, 0xffffff, x, 0.6, 1.3, { sx: 0.95, sy: 0.8, sz: 0.06 }); b.teil(kasten, 0x8fd6f7, x, 0.68, 1.33, { sx: 0.78, sy: 0.64, sz: 0.06 }); }
    b.teil(rohr, 0xc9d2d8, 1.5, 2.3, -0.5, { sx: 0.2, sy: 1, sz: 0.2 });
    [0xff8fbd, 0xffd84a, 0x7cc7ff].forEach((c, i) => { const x = -3.8 + i * 0.52; b.teil(kasten, c, x, 0.95, 1, { sx: 0.4, sy: 0.5, sz: 0.06 }); b.teil(kasten, c, x, 1.3, 1, { sx: 0.6, sy: 0.17, sz: 0.06 }); }); // Leibchen auf der Leine
    for (const x of [-4.15, -2.4]) b.teil(rohr, 0x9a6b43, x, 0, 1, { sx: 0.05, sy: 1.55, sz: 0.05 }); b.teil(kasten, 0xffffff, -3.27, 1.46, 1, { sx: 1.8, sy: 0.03, sz: 0.03 });
  },
  markt(b) {
    b.teil(kasten, 0xb97b48, 0, 0, 0.35, { sx: 3.6, sy: 0.95, sz: 0.9, oben: 0xd79a60 }); b.teil(kasten, 0xf0c48c, 0, 0.95, 0.35, { sx: 3.8, sy: 0.1, sz: 1.05 });
    for (const x of [-1.75, 1.75]) for (const z of [-0.8, 0.85]) b.teil(rohr, 0xfff1da, x, 0, z, { sx: 0.08, sy: 2.1, sz: 0.08 });
    for (let i = 0; i < 8; i++) b.teil(kasten, i % 2 ? 0xffffff : 0xff6fa8, -1.75 + i * 0.5, 2.15, 0.05, { sx: 0.5, sy: 0.1, sz: 2.4, rx: 0.24 });
    [0xff5b4d, 0xffd84a, 0x7ed957, 0xff9a3d].forEach((c, i) => { for (let j = 0; j < 3; j++) b.teil(klein, c, -1.3 + i * 0.85 + (j - 1) * 0.2, 1.17 + (j === 1 ? 0.12 : 0), 0.4, { s: 0.15 }); });
    for (const [x, c] of [[-2.35, 0xc98a52], [2.4, 0xb97b48]]) { b.teil(kasten, c, x, 0, 0.7, { sx: 0.7, sy: 0.6, sz: 0.7 }); b.teil(klein, 0x7ed957, x, 0.68, 0.7, { s: 0.24 }); }
    for (let i = 0; i < 9; i++) b.teil(kegel, [0x7cc7ff, 0xffd84a, 0xff8fbd][i % 3], -2 + i * 0.5, 2.72 - Math.sin(i / 8 * Math.PI) * 0.25, -0.9, { sx: 0.14, sy: 0.32, sz: 0.04, rx: Math.PI });
  },
  buero(b) {
    b.teil(kasten, 0xe3f3ff, 0, 0, 0, { sx: 3, sy: 3, sz: 2.5, oben: 0xc7e6ff });
    b.teil(pyramide, 0x5b8def, 0, 2.95, 0, { sx: 2.45, sy: 1.35, sz: 2.15, ry: Math.PI / 4, oben: 0x8fb4ff });
    b.teil(kasten, 0x3f5fa8, 0, 0, 1.27, { sx: 0.8, sy: 1.25, sz: 0.08 }); b.teil(kasten, 0xffd84a, 0, 1.32, 1.42, { sx: 1.25, sy: 0.1, sz: 0.5 });
    for (const x of [-0.95, 0, 0.95]) for (const y of [0.5, 1.8]) if (x || y > 1) { b.teil(kasten, 0xffffff, x, y, 1.26, { sx: 0.62, sy: 0.78, sz: 0.06 }); b.teil(kasten, 0xffe9a3, x, y + 0.07, 1.29, { sx: 0.48, sy: 0.63, sz: 0.06 }); }
    b.teil(rohr, 0xffc531, 1.95, 0, 0.95, { sx: 0.05, sy: 1.6, sz: 0.05 }); b.teil(rohr, 0xffc531, 1.95, 1.95, 0.9, { sx: 0.42, sy: 0.12, sz: 0.42, rx: Math.PI / 2 }); b.teil(rohr, 0xffe48a, 1.95, 1.95, 0.96, { sx: 0.3, sy: 0.1, sz: 0.3, rx: Math.PI / 2 }); // Münze
  },
  // Das Stadion wächst mit dem Ausbau: Tribünen ringsum, Flutlicht, Imbiss
  stadion(b, bau) {
    const n = bau.tribuene, farben = [0xff8fbd, 0xffd84a, 0x7cc7ff, 0xa6e36b];
    b.teil(kasten, 0x57b944, 0, 0.01, 0, { sx: 5.4, sy: 0.08, sz: 3.2 });
    for (const [x, z, sx, sz] of [[0, -1.5, 5, 0.07], [0, 1.5, 5, 0.07], [-2.5, 0, 0.07, 3], [2.5, 0, 0.07, 3], [0, 0, 0.07, 3]]) b.teil(kasten, 0xffffff, x, 0.08, z, { sx, sy: 0.03, sz });
    for (const s of [-1, 1]) { for (const z of [-0.5, 0.5]) b.teil(rohr, 0xffffff, s * 2.5, 0.05, z, { sx: 0.07, sy: 0.85, sz: 0.07 }); b.teil(kasten, 0xffffff, s * 2.5, 0.86, 0, { sx: 0.13, sy: 0.13, sz: 1.14 }); }
    for (const x of [-3, 3]) if (n < 4) { b.teil(rohr, 0xffffff, x, 0, -2.1, { sx: 0.05, sy: 2.5, sz: 0.05 }); b.teil(kasten, x < 0 ? 0xff5b8d : 0x4aa8ff, x + 0.48, 2, -2.1, { sx: 0.95, sy: 0.5, sz: 0.04 }); } // Fahnen: schon die Wiese ist euer Stadion
    // Eingangsbogen mit Ball: schon ohne Tribüne als Stadion zu erkennen
    for (const x of [-1.1, 1.1]) b.teil(kasten, 0xff5b8d, x, 0, 3.1, { sx: 0.3, sy: 1.15, sz: 0.3, oben: 0xff9fc0 }); b.teil(kasten, 0xffd84a, 0, 1.1, 3.1, { sx: 2.7, sy: 0.42, sz: 0.32 }); b.teil(kugel, 0xffffff, 0, 1.85, 3.1, { s: 0.36 }); for (const [x, y] of [[0, 1.85], [-0.2, 2.07], [0.2, 2.07], [0, 1.61]]) b.teil(klein, 0x23352b, x, y, 3.4, { s: 0.09 });
    // Bande rundum in Vereinsfarben, vorne offen für den Eingang
    for (const [x, z, sx, sz, c] of [[-2.15, 2.15, 2.1, 0.12, 0xff5b8d], [2.15, 2.15, 2.1, 0.12, 0x4aa8ff], [-3.15, 0.05, 0.12, 4.3, 0xffd84a], [3.15, 0.05, 0.12, 4.3, 0xffd84a]]) if (Math.abs(x) < 3 || n < 3) b.teil(kasten, c, x, 0, z, { sx, sy: 0.38, sz });
    const reihen = [0, 1, 3, 4, 6][n], seiten = [[], ['n'], ['n'], ['n', 'o', 'w'], ['n', 'o', 'w']][n], h = 0.34, t = 0.42;
    for (const s of seiten) for (let i = 0; i < reihen; i++) {
      const y = (i + 1) * h, d = i * t, c = farben[(i + (s === 'n' ? 0 : 1)) % 4];
      if (s === 'n') { b.teil(kasten, n === 1 ? 0xc98a52 : 0xe9e4da, 0, 0, -2.05 - d, { sx: 5.4 + (n > 2 ? i * t * 1.2 : 0), sy: y, sz: t }); b.teil(kasten, n === 1 ? 0xdba06a : c, 0, y, -2.05 - d, { sx: 5.2 + (n > 2 ? i * t * 1.2 : 0), sy: 0.08, sz: t * 0.7 }); }
      else { const q = s === 'o' ? 1 : -1; b.teil(kasten, 0xe9e4da, q * (3.15 + d), 0, -0.2, { sx: t, sy: y, sz: 3.3 }); b.teil(kasten, c, q * (3.15 + d), y, -0.2, { sx: t * 0.7, sy: 0.08, sz: 3.1 }); }
    }
    if (n === 4) { for (let i = 0; i < 9; i++) b.teil(kasten, i % 2 ? 0xffffff : 0xff8fbd, (i - 4) * 0.96, 3.05, -3.75, { sx: 0.96, sy: 0.14, sz: 2.3, rx: 0.12 }); for (const x of [-4, -1.4, 1.4, 4]) { b.teil(rohr, 0xd7dde2, x, 0, -4.7, { sx: 0.1, sy: 3.1, sz: 0.1 }); b.teil(rohr, 0xffffff, x, 3.1, -4.6, { sx: 0.04, sy: 0.9, sz: 0.04 }); b.teil(kasten, farben[Math.abs(Math.round(x)) % 4], x + 0.3, 3.65, -4.6, { sx: 0.6, sy: 0.34, sz: 0.04 }); } }
    if (!n) for (let i = 0; i < 9; i++) { b.teil(kasten, 0xffffff, -2.6 + i * 0.65, 0, -2, { sx: 0.09, sy: 0.42, sz: 0.09 }); if (i < 8) b.teil(kasten, 0xffffff, -2.27 + i * 0.65, 0.26, -2, { sx: 0.6, sy: 0.07, sz: 0.05 }); }
    const masten = [[], [[-3.4, -2.2], [3.4, -2.2]], [[-4.6, -4.6], [4.6, -4.6], [-5.5, 1.9], [5.5, 1.9]]][bau.licht];
    for (const [x, z] of masten) { b.teil(rohr, 0x5f7480, x, 0, z, { sx: 0.1, sy: 4, sz: 0.1 }); b.teil(kasten, 0x5f7480, x, 3.75, z, { sx: 1.25, sy: 0.85, sz: 0.12, rx: 0.3 }); for (const [a, c] of [[-0.3, 0.12], [0.3, 0.12], [-0.3, 0.47], [0.3, 0.47]]) b.teil(kugel, 0xfff06a, x + a, 3.86 + c, z + 0.16 + c * 0.25, { s: 0.2 }); }
    if (bau.kamera) for (const [x, z] of [[-3.7, 3.2], [-5, 2.5], [-2.4, 3.7]].slice(0, [0, 1, 3, 3][bau.kamera])) { // Tier-TV: Kameras neben dem Eingang, zuletzt der Übertragungswagen
      for (const d of [-0.2, 0.2]) b.teil(rohr, 0xf6f6f2, x + d, 0, z, { sx: 0.07, sy: 1, sz: 0.07, rz: d * 1.1 });
      b.teil(kasten, 0xffd84a, x, 0.95, z, { sx: 0.95, sy: 0.62, sz: 0.5, ry: 0.35 }); b.teil(kugel, 0x2f3b42, x + 0.12, 1.26, z + 0.3, { sx: 0.24, sy: 0.24, sz: 0.12, ry: 0.35 }); b.teil(klein, 0x8fd6f7, x + 0.14, 1.27, z + 0.42, { s: 0.14 }); b.teil(klein, 0xff2a2a, x - 0.3, 1.66, z, { s: 0.12 });
    }
    if (bau.kamera === 3) { const X = 5.2, Z = 1.6; b.teil(kasten, 0xffffff, X, 0.25, Z, { sx: 1.9, sy: 1.05, sz: 0.95 }); b.teil(kasten, 0xff5b8d, X, 0.55, Z, { sx: 1.93, sy: 0.25, sz: 0.98 }); b.teil(kasten, 0x8fd6f7, X + 0.75, 0.75, Z, { sx: 0.45, sy: 0.35, sz: 0.99 }); for (const d of [-0.6, 0.6]) b.teil(klein, 0x2f3b42, X + d, 0.25, Z + 0.45, { s: 0.25 }); b.teil(rohr, 0x8a98a3, X - 0.4, 1.3, Z, { sx: 0.05, sy: 0.4, sz: 0.05 }); b.teil(kugel, 0xe9eef2, X - 0.4, 1.85, Z, { sx: 0.45, sy: 0.45, sz: 0.14, rx: -0.6 }); }
    if (bau.imbiss) { const w = 0.8 + bau.imbiss * 0.5; const X = 3.5, Z = 3.3; b.teil(kasten, 0xffd84a, X, 0, Z, { sx: w, sy: 0.95, sz: 0.8 }); for (let i = 0; i < 4; i++) b.teil(kasten, i % 2 ? 0xffffff : 0xff9a3d, X + (i - 1.5) * w / 4, 1.05, Z + 0.1, { sx: w / 4, sy: 0.08, sz: 1.15, rx: 0.2 });
      b.teil(kugel, 0xf0c070, X, 1.62, Z, { sx: 0.62, sy: 0.24, sz: 0.27 }); b.teil(kugel, 0xc8452f, X, 1.8, Z, { sx: 0.78, sy: 0.16, sz: 0.16 }); } // Würstel am Dach
  },
};

export class Gelaende {
  constructor({ schatten = true, ruhig = false } = {}) {
    this.ruhig = ruhig; this.t = 0; this.schluessel = ''; this.netze = {}; this.fans = null; this.lage = '';
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0xaee3ff); s.fog = new THREE.Fog(0xaee3ff, 62, 150);
    this.cam = new THREE.PerspectiveCamera(30, 1, 1, 260);
    s.add(new THREE.HemisphereLight(0xffffff, 0x9fcf7a, 1.75));
    const l = this.sonne = new THREE.DirectionalLight(0xfff0d0, 2.3); l.position.set(-14, 24, Z0 + 15); l.target.position.set(0, 0, Z0); s.add(l, l.target);
    l.castShadow = schatten; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 1, far: 70 }); l.shadow.bias = -0.002; l.shadow.normalBias = 0.05; l.shadow.autoUpdate = false;
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    // Wiese, Hügel, Bäume, Blumen: ein Netz, für beide Anordnungen frei von Gebäuden
    const b = new Bau(), R = mulberry32(38), orte = Object.values(LAGE).flatMap((x) => Object.values(x));
    for (const [x, z, r, h, c] of [[-26, -44, 24, 7, 0x8fd46f], [18, -52, 30, 9, 0x7ec963], [44, -40, 22, 6, 0x98da78], [-52, -56, 30, 10, 0x7ec963]]) b.teil(kugel, c, x, -1, z, { sx: r, sy: h, sz: r * 0.7 });
    for (let i = 0, n = 0; i < 700 && n < 64; i++) {
      const x = (R() - 0.5) * 62, z = -34 + R() * 48, nah = orte.some(([a, c], j) => Math.hypot(x - a, (z - c) * 1.1) < (j % 5 ? 4.6 : 8.6)) || (Math.abs(x) < 5 && z > -6);
      if (nah || (z > 10 && Math.abs(x) < 17)) continue; n++;
      const g = 0.75 + R() * 0.7, c = [0x4fae4a, 0x67bf52, 0x3f9d56, 0xff9fc6][R() < 0.12 ? 3 : Math.floor(R() * 3)];
      b.teil(rohr, 0x9a6b43, x, 0, z, { sx: 0.16 * g, sy: 1.1 * g, sz: 0.16 * g }); b.teil(kugel, c, x, 1.75 * g, z, { sx: 0.95 * g, sy: 1.05 * g, sz: 0.95 * g }); b.teil(kugel, c, x + 0.45 * g, 1.35 * g, z + 0.2, { s: 0.6 * g }); b.teil(kugel, c, x - 0.45 * g, 1.4 * g, z + 0.1, { s: 0.55 * g });
    }
    for (let i = 0; i < 150; i++) { const x = (R() - 0.5) * 34, z = -16 + R() * 28; if (!orte.some(([a, c]) => Math.hypot(x - a, z - c) < 3.6)) b.teil(klein, [0xffffff, 0xffd84a, 0xff8fbd, 0xc9a6ff][i % 4], x, 0.09, z, { s: 0.07 + R() * 0.05 }); }
    const deko = b.netz(this.mat, 'gel_natur'); deko.position.z = Z0; deko.updateMatrix(); deko.castShadow = deko.receiveShadow = true; s.add(deko);
    const wiese = new THREE.Mesh(new THREE.CircleGeometry(130, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x86d266 })); wiese.position.z = Z0; wiese.receiveShadow = true; s.add(wiese);
    this.wolken = new THREE.Group(); const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    for (let i = 0; i < 6; i++) { const w = new THREE.Group(); for (const [x, y, r] of [[0, 0, 2.2], [2, -0.3, 1.6], [-2.1, -0.4, 1.5], [0.8, 0.8, 1.5]]) { const m = new THREE.Mesh(kugel, wm); m.position.set(x, y, 0); m.scale.set(r, r * 0.7, r); w.add(m); } w.position.set(-50 + i * 20, 15 + (i % 3) * 4, Z0 - 60); this.wolken.add(w); }
    s.add(this.wolken);
  }

  // Stand des Vereins zeigen; baut nur um, was sich geändert hat
  setze({ bau, tiere, atlas }) {
    const k = JSON.stringify([bau, tiere, !!atlas]); if (k === this.schluessel) return; this.schluessel = k; this.tiere = tiere; this.atlas = atlas;
    for (const id of Object.keys(BAUTEN)) {
      if (this.netze[id] && id !== 'stadion') continue;
      if (this.netze[id]) { this.scene.remove(this.netze[id]); this.netze[id].geometry.dispose(); }
      const b = new Bau(); BAUTEN[id](b, bau); const m = this.netze[id] = b.netz(this.mat, 'gel_' + id); m.castShadow = m.receiveShadow = true; this.scene.add(m);
    }
    this.lage = '';
  }
  _aufstellen(q) { // Gebäude, Wege und Tiere für Hoch- oder Querformat
    const L = LAGE[q ? 'quer' : 'hoch'], b = new Bau(), mitte = [0, q ? 1 : 3];
    for (const [id, m] of Object.entries(this.netze)) { m.position.set(L[id][0], 0, Z0 + L[id][1]); m.scale.setScalar(GROSS[id] || 1); m.updateMatrix(); }
    b.teil(rohr, 0xf4dcae, mitte[0], 0.004, mitte[1], { sx: 2.1, sy: 0.02, sz: 2.1 });
    for (const [id, [x, z]] of Object.entries(L)) { const zz = z + MASS[id][2] * 0.6, dx = x - mitte[0], dz = zz - mitte[1], l = Math.hypot(dx, dz); b.teil(kasten, 0xf4dcae, mitte[0] + dx / 2, 0.002, mitte[1] + dz / 2, { sx: 1.15, sy: 0.018, sz: l, ry: Math.atan2(dx, dz) }); }
    // Brunnen am Platz
    b.teil(rohr, 0xdfe6ea, mitte[0], 0, mitte[1], { sx: 0.95, sy: 0.42, sz: 0.95 }); b.teil(rohr, 0x6cc6f2, mitte[0], 0.36, mitte[1], { sx: 0.78, sy: 0.08, sz: 0.78 }); b.teil(rohr, 0xdfe6ea, mitte[0], 0.3, mitte[1], { sx: 0.14, sy: 0.75, sz: 0.14 }); b.teil(kugel, 0xffd84a, mitte[0], 1.15, mitte[1], { s: 0.22 });
    // Eure Tiere: drei trainieren, die anderen stehen bei den Gebäuden
    const T = L.training, K = L.kabine, M = L.markt, B = L.buero;
    const pl = [[T[0] - 1.7, T[1] + 0.3], [T[0] + 0.2, T[1] + 0.9], [T[0] + 2, T[1] + 0.4], [K[0] - 3.3, K[1] + 2.4], [mitte[0] + 1.7, mitte[1] + 1.2], [B[0] - 2.3, B[1] + 1.5], [M[0] + 0.7, M[1] - 0.5], [mitte[0] - 1.8, mitte[1] + 0.9]];
    const spots = this.tiere.slice(0, 8).map((a, i) => ({ x: pl[i][0], z: Z0 + pl[i][1], art: Math.max(0, FANS_ALLE.indexOf(a)), g: 1.08, va: 0 }));
    for (const s of spots) b.teil(rohr, 0x55923f, s.x, 0.075, s.z - Z0, { sx: 0.52, sy: 0.012, sz: 0.3 });
    if (this.wege) { this.scene.remove(this.wege); this.wege.geometry.dispose(); }
    const w = this.wege = b.netz(this.mat, 'gel_wege'); w.position.z = Z0; w.updateMatrix(); w.receiveShadow = w.castShadow = true; this.scene.add(w);
    if (this.fans) { this.scene.remove(this.fans.mesh); this.fans.mesh.geometry.dispose(); this.fans.mat.dispose(); this.fans = null; }
    if (this.atlas && spots.length) { this.fans = new Zuschauer(this.atlas, { aa: false, calm: this.ruhig, spots, jubel: 1 }); this.fans.mesh.frustumCulled = false; this.scene.add(this.fans.mesh); }
    this.sonne.shadow.needsUpdate = true;
  }
  _punkt(x, y, z, w, h) { const p = (this._p || (this._p = new THREE.Vector3())).set(x, y, Z0 + z).project(this.cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; }
  _kamera(r, w, h) { // so nah wie möglich, alle Gebäude im freien Rechteck r (dort, wo keine Karte liegt)
    const q = r.width > r.height * 1.05, L = LAGE[q ? 'quer' : 'hoch'], c = this.cam, P = [];
    this._aufstellen(q);
    for (const [id, [x, z]] of Object.entries(L)) { const [b, hoch, t] = MASS[id]; P.push([x - b, 0, z + t], [x + b, 0, z + t], [x, hoch, z]); }
    c.aspect = w / h; c.setViewOffset(w, h, w / 2 - (r.left + r.width / 2), h / 2 - (r.top + r.height / 2), w, h);
    const steil = q ? 0.62 : 0.86, lz = q ? -0.6 : -2, n = Math.hypot(1, steil);
    for (let d = 18; d < 150; d += 0.75) {
      c.position.set(0, 0.6 + d * steil / n, Z0 + lz + d / n); c.lookAt(0, 0.6, Z0 + lz); c.updateMatrixWorld(true);
      if (P.every(([x, y, z]) => { const [a, b] = this._punkt(x, y, z, w, h); return a > r.left + 6 && a < r.right - 6 && b > r.top + 4 && b < r.bottom - (y ? 0 : 34); })) break;
    }
    this.orte = Object.fromEntries(Object.entries(L).map(([id, [x, z]]) => { const [a, b] = this._punkt(x, 0, z + MASS[id][2] + (id === 'stadion' ? 0.3 : 0), w, h); return [id, [Math.round(a - r.left), Math.round(b - r.top)]]; }));
  }
  feier() { if (this.fans) this.fans.goal(); }
  zeichne(renderer, dt, r, w, h) {
    const l = [r.left, r.top, r.width, r.height, w, h].map(Math.round).join(); if (l !== this.lage && r.width > 40 && r.height > 40) { this.lage = l; this._kamera(r, w, h); }
    this.t += dt; if (!this.ruhig) this.wolken.position.x = Math.sin(this.t * 0.02) * 12;
    if (this.fans) this.fans.update(dt, -1e4, 1, { an: false, hud: [] });
    const ziel = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(null); renderer.autoClear = true;
    renderer.render(this.scene, this.cam); renderer.autoClear = ac; renderer.setRenderTarget(ziel);
    return this.orte || {};
  }
}
