// Kameras je Format: quer = Tribünenblick von der Längsseite (Tore links/rechts), hoch = hinter dem
// linken Tor mit Blick über das Feld (Tore unten/oben). Folgt Ball und Spieler weich; Menü: langsamer Rundflug.
// W2: Hochformat nach dem Seitenwechsel hinter dem rechten Tor (blick = game.seite) – der Mensch spielt weiter nach oben.
import * as THREE from 'three';
import { OPTIK } from './optik.js';
import { OPTIK3 } from '../render3/stil.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const _v = new THREE.Vector3(), _n = new THREE.Vector3();

export class GameCamera {
  constructor(aspect, cage) {
    this.cam = new THREE.PerspectiveCamera(44, aspect, 0.1, 1200);
    this.cage = cage;
    this.mode = aspect < 0.95 ? 'hoch' : 'quer';
    this.tx = 0; this.tz = 0;   // geglätteter Blickpunkt
    this.menuT = 0;
    this.override = null;       // Test/Debug: feste Kamera
    this.shake = 0;
    this.knall = null; this.knallK = 0; // Peter 25.12.: {x, k} – bei der großen Torexplosion fährt die Kamera kurz zurück (Pilzwolke, Trümmer und Flug im Bild)
    this.zoom = 0;              // 0…1 Kurz-Zoom (Zeitlupe bei spektakulären Luftbällen)
    this.fokus = null;          // n6 Action-Moment: { p: [x, y, z], k: 0…1 } – Zoom-Punch: Kamera fährt auf die Szene zu
    this.baseFov = 44;
    this.blick = 1;             // W2: Hochformat – +1 hinter dem Tor bei −x, Blick nach +x (wie bisher); −1 hinter dem Tor bei +x (2. Halbzeit)
  }

  setAspect(aspect, force) {
    this.cam.aspect = aspect;
    const m = force || (aspect < 0.95 ? 'hoch' : 'quer');
    this.mode = m;
    this.cam.fov = this.baseFov = m === 'hoch' ? 56 : aspect > 1.9 ? 40 : 46;
    this.cam.updateProjectionMatrix();
  }

  // Neigung β und Kamera-z so, dass die Strahlen am unteren/oberen Bildrand den Boden bei zNear/zFar treffen
  fit(H, zNear, zFar) {
    const a = this.cam.fov * Math.PI / 360, span = zNear - zFar;
    let lo = a + 0.02, hi = Math.PI / 2 - 0.02;
    const f = (b) => H / Math.tan(b - a) - H / Math.tan(b + a) - span;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    const beta = (lo + hi) / 2;
    return { beta, zc: zNear + H / Math.tan(beta + a) };
  }

  // Bodenachsen für den Stick: rechts und vorwärts (Bildschirm oben) in Weltkoordinaten
  groundAxes() {
    const e = this.cam.matrixWorld.elements;
    let rx = e[0], rz = e[2];
    let fx = -e[8], fz = -e[10];
    const lr = Math.hypot(rx, rz) || 1, lf = Math.hypot(fx, fz) || 1;
    return { rx: rx / lr, rz: rz / lr, fx: fx / lf, fz: fz / lf };
  }

  // n8 (Peter 26.10.: „Pässe gehen irgendwohin“): Stick bildschirmtreu. Die Bodenachsen oben bilden den Stick linear auf den Boden ab –
  // durch die schräge Kamera ist ein Mitspieler, der im Bild „rechts oben“ steht, auf dem Feld aber steiler/flacher (die Tiefe ist
  // im Bild gestaucht, nach hinten laufen die Linien zusammen; quer bis 15° daneben, gemessen in tests/node/stickbild.test.mjs).
  // Hier: vom Spieler im Bild einen kleinen Schritt in Stick-Richtung gehen und diesen Bildpunkt auf den Boden zurückwerfen – gerade
  // Linien bleiben im Bild gerade, also zeigt der Stick genau auf den Mitspieler, auf den das Kind im Bild zeigt. Stärke bleibt.
  // sx = rechts, sy = oben (Bildschirm); gibt [x, z] in Weltkoordinaten oder null (Strahl über dem Horizont).
  stickWelt(px, pz, sx, sy) {
    const m = Math.hypot(sx, sy);
    if (m < 1e-6) return [0, 0];
    const c = this.cam, v = _v.set(px, 0, pz).project(c), k = 0.05; // Schritt = 5 % der Bildhöhe
    _n.set(v.x + 2 * k * sx / m / c.aspect, v.y + 2 * k * sy / m, 0.5).unproject(c);
    const o = c.position, dy = _n.y - o.y;
    if (dy > -1e-6) return null;
    const t = -o.y / dy, hx = o.x + (_n.x - o.x) * t - px, hz = o.z + (_n.z - o.z) * t - pz, l = Math.hypot(hx, hz);
    return l > 1e-6 ? [hx / l * m, hz / l * m] : null;
  }

  update(dt, ball, player, state) {
    const c = this.cam, cage = this.cage;
    if (this.override) {
      c.position.set(...this.override.pos); c.lookAt(...this.override.look); c.updateMatrixWorld();
      return;
    }
    if (this.sofort) { this.sofort = false; dt = 9; this.knall = null; this.shake = 0; } // Peter 25.12.: harter Schnitt zum Anstoß, kein Schwenk
    if (state === 'menu') {
      this.menuT += dt;
      const a = -0.6 + this.menuT * 0.06;
      const R = Math.max(cage.hx, cage.hz) + 11;
      c.position.set(Math.cos(a) * R, 3.2, Math.sin(a) * R);
      c.lookAt(0, 1.6, 0);
      c.updateMatrixWorld();
      return;
    }
    // Blickpunkt: Mischung aus Ball und Spieler, Ball etwas vorausgesagt
    const bx = ball.x + ball.vx * 0.25, bz = ball.z + ball.vz * 0.25;
    let gx = 0.7 * bx + 0.3 * player.x, gz = 0.7 * bz + 0.3 * player.z;
    const k = 3.2;
    if (this.mode === 'quer') {
      const hx = cage.hx, hz = cage.hz;
      // Optik 2: tiefer – flacherer Blick wie im Fernsehen, Figuren höher im Bild. Der flachere Strahl braucht hinten mehr
      // Boden (4,2 statt 3,1 m hinter der Bande), sonst schneidet der Bildrand die hintere Bande an (zweimal fotografiert).
      const nah = OPTIK.nah;
      const lim = Math.max(0, hx + cage.gD - (nah ? 5.8 : 7.0));
      gx = Math.max(-lim, Math.min(lim, gx));
      this.tx = damp(this.tx, gx, k, dt);
      this.tz = damp(this.tz, Math.max(-1.5, Math.min(1.5, gz * 0.2)), k, dt);
      // Zwei-Strahlen-Einpassung: unterer Bildrand trifft den Boden knapp vor der nahen Bande,
      // oberer Rand knapp hinter der fernen Bande (Netz sichtbar). Höhe fest, Neigung/Abstand gerechnet.
      // Nacht 2c (Feld 24 × 15): mit dem breiteren Feld etwas höher und weiter weg → Figuren ≈ 17 % kleiner im Bild,
      // bei 20 × 13 wie bisher
      const ex = Math.max(0, hz - 6.5);
      const H = nah ? 7.4 + ex * 1.0 : 8.6 + ex * 1.3;
      const fit = nah ? this.fit(H, hz + 0.3 + this.tz, -hz - 4.2 - ex * 0.3 + this.tz) : this.fit(H, hz + 0.45 + ex * 0.2 + this.tz, -hz - 2.2 - ex * 0.9 + this.tz);
      c.position.set(this.tx, H, fit.zc);
      this._l = [this.tx, 0, fit.zc - H / Math.tan(fit.beta)];
      if (OPTIK3.an && OPTIK3.kam === 'tv') { // Optik 3, Versuch: flach wie im Fernsehen – der obere Bildrand liegt am Horizont, Park und Dunst kommen ins Bild
        const a = c.fov * Math.PI / 360, Ht = 6.0 + ex, beta = a + 0.012, zn = hz + 0.3 + this.tz, zc = zn + Ht / Math.tan(beta + a);
        c.position.set(this.tx, Ht, zc); this._l = [this.tx, 0, zc - Ht / Math.tan(beta)];
      }
    } else {
      // W2 (Seitenwechsel): die Kamera steht hinter dem Tor, von dem aus Mannschaft 0 angreift, und blickt in deren Angriffsrichtung.
      // Gerechnet in der um 180° gedrehten Ebene (x, z) · s; der geglättete Blickpunkt (tx, tz) bleibt in Weltkoordinaten – beim
      // Wechsel ein Schnitt ans andere Ende, kein Schwenk über das Feld. s = 1: bitgleich wie bisher. Der Stick bleibt bildschirmtreu
      // (groundAxes/stickWelt lesen die Kamera).
      const hx = cage.hx, hz = cage.hz, s = this.blick < 0 ? -1 : 1;
      const limX = Math.max(0, hx - 3.2), limZ = Math.max(0, hz - 4.6);
      let lx = s * gx, lz = s * gz;
      // Spieler nie tiefer als 3 m unter dem Blickpunkt (unten rechts liegen die Knöpfe)
      lx = Math.min(lx, s * player.x + 3.0);
      lx = Math.max(-limX, Math.min(limX, lx));
      lz = Math.max(-limZ, Math.min(limZ, lz));
      this.tx = damp(this.tx, s * lx, k, dt);
      this.tz = damp(this.tz, s * lz, k * 0.8, dt);
      const tx = s * this.tx, tz = s * this.tz;
      // Blickpunkt 2,6 m vor dem Geschehen → Ball/Spieler sitzen im oberen Bilddrittel, frei von den Knöpfen unten
      // Nacht 2c: Abstand wächst mit der Feldbreite (24 × 15: × 1,2 → Figuren ≈ 17 % kleiner; 20 × 13 wie bisher)
      // Optik 3: näher und flacher – Figuren rund ein Fünftel größer, der Blick reicht weiter nach vorn (?o3kam=alt = wie bisher)
      const o3 = OPTIK3.an && OPTIK3.kam !== 'alt';
      const D = (o3 ? 15.0 : 17.5) * (1 + 0.2 * Math.max(0, hz - 6.5)), pitch = (o3 ? 50 : 56) * Math.PI / 180, lead = 2.6;
      c.position.set(s * (tx - lead - Math.cos(pitch) * D), Math.sin(pitch) * D, s * (tz * 0.85));
      this._l = [s * (tx - lead), 0, s * tz];
    }
    // n6 Zoom-Punch: Kamera fährt aus ihrer Richtung tief an die Szene heran (≈ 5 m, 2,4 m hoch), Blick auf den Fokus
    const F = this.fokus, l = this._l;
    if (F && F.k > 0.001) {
      const k = Math.min(1, F.k), p = F.p;
      let dx = c.position.x - p[0], dz = c.position.z - p[2]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      // Richtung der Szene (quer zum Schuss / vor dem Torwart), auf der Seite der Spielkamera
      // (Torwart: immer vom Feld her, nie von hinter dem Tor)
      let ziel = null;
      if (F.dir) {
        let ex = F.dir[0], ez = F.dir[1]; if (!F.nah && ex * dx + ez * dz < 0) { ex = -ex; ez = -ez; }
        if (F.schuss) { // actionSchuss: quer zum Schuss, im Flug weiter hinter den Ball (das Tor kommt ins Bild); die Seite bleibt den ganzen Moment gleich
          const K = F.schuss.kontakt, kl = Math.hypot(K.dx, K.dz) || 1, ux = K.dx / kl, uz = K.dz / kl;
          if (F.schuss.seite == null) { // Seite der Spielkamera; geht der Schuss am Tor vorbei, die Seite, von der aus er beim Schwenk nicht im Bild kippt
            const zx = Math.sign(ux || 1) * this.cage.hx - K.x, zz = -K.z, q = (zx * uz - zz * ux) / (Math.hypot(zx, zz) || 1);
            F.schuss.seite = Math.abs(q) > 0.2 ? Math.sign(q) : -uz * dx + ux * dz < 0 ? -1 : 1;
          }
          // Ziel = Mitte des Tors, auf das geschossen wird; die Achse dreht im Flug vom Schuss zur Linie Ball → Tor
          const f = F.flug, X = Math.sign(ux || 1) * this.cage.hx, gx = X - p[0], gz = -p[2], gl = Math.hypot(gx, gz) || 1;
          let vx = ux + (gx / gl - ux) * f, vz = uz + (gz / gl - uz) * f; const vl = Math.hypot(vx, vz) || 1; vx /= vl; vz /= vl;
          const w = 0.4 - 1.4 * f, q = (1 - (this.mode === 'hoch' ? 0.75 : 0.5) * f) * F.schuss.seite;
          ex = -vz * q + vx * w; ez = vx * q + vz * w; ziel = [X, 0.8, 0];
        } else if (F.vor) { ex += 0.4 * F.vor[0]; ez += 0.4 * F.vor[1]; } // Schuss: seitlich leicht von vorn (Gesicht, Fuß und Ball; der Ball fliegt nicht sofort auf die Kamera zu)
        const el = Math.hypot(ex, ez) || 1; dx = ex / el; dz = ez / el;
      }
      // langsame Fahrt heran und leichtes Kreisen während der Zeitlupe
      const dr = F.drift || 0, a = 0.3 * dr * (ziel ? 1 - F.flug : 1), ca = Math.cos(a), sa = Math.sin(a), rx = dx * ca - dz * sa, rz = dx * sa + dz * ca;
      const D = (F.nah ? 3.8 - 0.6 * dr : 4.5 - 1.0 * dr) * (this.mode === 'hoch' ? (ziel ? 1.25 : 1) : 0.85) * (1 + 0.6 * (F.flug || 0)), cage = this.cage;
      let zy = Math.max(1.1, p[1] + (F.nah ? 0.6 : 0.9)); const zx = Math.max(-cage.hx - 1, Math.min(cage.hx + 1, p[0] + rx * D)), zz = Math.max(-cage.hz + 0.3, Math.min(cage.hz - 0.3, p[2] + rz * D));
      if (ziel) zy += 0.7 * Math.max(0, D - Math.hypot(zx - p[0], zz - p[2])); // Bande im Weg: dafür höher
      c.position.x += (zx - c.position.x) * k; c.position.y += (zy - c.position.y) * k; c.position.z += (zz - c.position.z) * k;
      // Hochformat: Szene etwas nach oben links (unten rechts liegen die Knöpfe)
      // Blick zwischen Szene und Ball (der Ball bleibt im Bild); Torwart: ganze Figur (Kopf nicht anschneiden)
      const hy = this.mode === 'hoch' && !F.nah ? -0.35 : 0, hs = this.mode === 'hoch' ? 0.4 * (ziel ? 1 - F.flug : 1) : 0, bw = F.ball && !F.nah && !F.mitte ? 0.55 : 0;
      let px = p[0] + (F.ball ? (F.ball[0] - p[0]) * bw : 0), pz = p[2] + (F.ball ? (F.ball[2] - p[2]) * bw : 0);
      if (ziel) { const m = (this.mode === 'hoch' ? 0.25 : 0.4) * F.flug * Math.max(0, Math.min(1, (Math.hypot(zx - F.ball[0], zz - F.ball[2]) - 1.8) / 1.6)); // Abpraller zur Kamera hin: beim Ball bleiben
        px += (ziel[0] - px) * m; pz += (ziel[2] - pz) * m; }
      l[0] += (px - rz * hs - l[0]) * k; l[1] += (p[1] + hy + (ziel ? 0.5 * F.flug * Math.max(0, F.ball[1] - p[1]) : 0) - l[1]) * k; l[2] += (pz + rx * hs - l[2]) * k;
    }
    this.knallK = damp(this.knallK, this.knall ? this.knall.k : 0, this.knall ? 7 : 3, dt);
    if (this.knall) this.knallX = this.knall.x;
    if (this.knallK > 0.004) {
      const q = this.knallK, sx = (this.knallX * 0.75 - l[0]) * 0.55 * q, w = 0.32 * q;
      if (this.mode === 'quer') { l[0] += sx; c.position.x += sx; }
      c.position.x += (c.position.x - l[0]) * w; c.position.y += (c.position.y - l[1]) * w; c.position.z += (c.position.z - l[2]) * w;
      l[1] += 1.7 * q;
    }
    c.lookAt(l[0], l[1], l[2]);
    const fov = this.baseFov * (1 - 0.16 * this.zoom);
    if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.5);
      const s = this.shake * 0.05;
      c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s;
    }
    c.updateMatrixWorld();
  }
}
