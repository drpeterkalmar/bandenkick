// Verschönerung (Deko, Peter 05.10.: „mehr Details und Eye Candy“, reine Optik): bündelt Umgebung (umgebung.js),
// Zuschauer (zuschauer.js) und Effekte. Läuft in der vorhandenen Spielschleife (kein eigener Takt; versteckter Tab = keine
// Bilder = alles pausiert). ?deko=0 erzeugt nichts davon.
import { buildUmgebung } from './umgebung.js';
import * as THREE from 'three';
import { spectatorBake, Zuschauer, zuschauerAufstellung, FANS_ALLE } from './zuschauer.js';
import { Konfetti, BallSpur, Rutschspuren, Blitzlichter } from './effekte.js';
import { nightEnvironment, poolTexture, Flutlicht, SpielerSchatten, MAST_H } from './abend.js';
import { OPTIK, INSEL_ALT, INSEL_NEU, inselBox, FLUT_MAST, FLUT_LICHT, FLUT_UMGEBUNG } from './optik.js';
import { LAYOUT } from './umgebung.js';
import { Schoen, WOLKEN_U } from './schoen.js';
import { teamFarbe } from './teamfarben.js';

const C = (hex) => new THREE.Color(hex);
// Wunsch 09.12. (Peter: „Und mehr Teamfarben wählbar oder zufall.“): Konfetti je Mannschaft [Leibchen, hell] aus der laufenden Paarung
// (src/render/teamfarben.js; Standard Orange/Blau wie bisher)
const TEAM = (t) => { const f = teamFarbe(t === 1 ? 1 : 0); return [C(f.leib), C(f.hell)]; };
const WHITE = C(0xf4f4f0), GOLD = C(0xffd84a);
const TURF = [C(0x0d0d0c), C(0x2f6a22), C(0x5f9a3a)]; // Gummigranulat, Faser dunkel, Faser hell
// Objekt und Kinder: Matrizen einmal rechnen, danach nicht mehr je Bild (sie bewegen sich nie als Ganzes)
const freeze = (root) => root.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; o.updateMatrixWorld(true); });

export class Deko {
  // zuschauer: Zahl der Zuschauer (P.zuschauerZahl, Wunsch 09.12.; ohne Angabe die alten 20 Plätze), spar: höchstens so viele auf Stufe 0
  constructor({ scene, renderer, field, sunDir, quality, A, reduceMotion, sun, sky, figs = [], schoen = null, cage = null, zuschauer = 20, spar = 40, jubel = 0.55, nah = 1 }) {
    this.scene = scene; this.quality = quality; this.reduce = !!reduceMotion; this.t = 0;
    this.field = field; this.sun = sun; this.sky = sky; this.figs = figs; this.sunDir = sunDir.clone();
    const t0 = performance.now(); this.timing = {};
    const aa = !!quality.aa;
    // Wunsch 09.12. (Peter: „Und mehr Zuschauer“): Plätze für Zuschauer, Boden (Trampelstellen, Schatten) und Blitzlichter
    this.cage = cage || { hx: 12, hz: 7.5, gD: 1, gw: 1.5 };
    this.plaetze = zuschauerAufstellung(zuschauer, this.cage, nah); this.plaetze0 = this.plaetze; this.spar = spar; this.jubel = jubel; // Peter 13.12.: Jubler-Anteil
    this.env = buildUmgebung({ aa, sunDir, spots: this.plaetze });
    scene.add(this.env.group);
    this.timing.umgebung = performance.now() - t0;
    // Außenboden: Betonsockel, Wege und Schatten aus der Detail-Textur
    const gu = field.outer.material.userData.u;
    if (gu) { gu.uDetail.value = this.env.detail.tex; gu.uDetailBox.value.copy(this.env.detail.box); gu.uDetailOn.value = 1; }
    // Zuschauer: Atlas erst nach den ersten Bildern (der Start wartet nicht darauf), dann sanft einblenden
    this.fans = null; this._A = A; this._fanJob = A ? { renderer, aa, frames: 0, state: 'wait' } : null;
    // Effekte (Etappe 3): Konfetti, Ballspur, Rutschspuren, Blitzlichter; Mengen nach Qualität und reduzierter Bewegung
    this.amount = (quality.level >= 1 ? 1 : 0.6) * (this.reduce ? 0.3 : 1);
    this.konfetti = new Konfetti(640, schoen && schoen.konfetti ? { life: 5 } : {}); // n2: Konfetti liegt 5 statt 9 s
    this.F = schoen;
    this.schoen = schoen && schoen.an && cage ? new Schoen(scene, schoen, { cage, quality, reduceMotion }) : null;
    if (schoen && schoen.wolken) WOLKEN_U.uWolkeK.value = 0.17; this.spur = new BallSpur(); this.spuren = new Rutschspuren(); this.blitze = new Blitzlichter(this.plaetze);
    // Rasenfetzen: Gummigranulat (schwarz) und Faserstücke (grün), klein und schwer, nach 1,6 s weg
    this.fetzen = new Konfetti(240, { w: 0.045, h: 0.03, k: 3.2, vt: 3.5, flut: 0.0, life: 1.6 });
    scene.add(this.konfetti.mesh, this.spur.mesh, this.spuren.mesh, this.blitze.points, this.fetzen.mesh);
    this.gran = null; this.prevSlide = []; this.prevHand = []; this.slideTick = 0; this.paused = false;
    this.renderer = renderer;
    if (quality.level < 1) this.setLite(); // niedrigste Stufe: schlanke Effekte wie bei der Auto-Drosselung
    // Abend (Etappe 4): Flutlicht-Kegel/Glanz (nur Menü/Wiederholung, liegt bei den fernen Teilen), Flutlicht-Schatten
    this.flut = new Flutlicht(this.env.lamps); this.env.far.add(this.flut.group);
    this.schatten = new SpielerSchatten(LAYOUT.masts, sunDir, Math.max(6, figs.length)); scene.add(this.schatten.mesh); // (Peter 02.12.: bis acht Figuren, 4 gegen 4)
    this.day = { envI: scene.environmentIntensity, env: scene.environment, fog: scene.fog ? scene.fog.color.clone() : null, sunCol: sun ? sun.color.clone() : null, sunI: sun ? sun.intensity : 1,
      amb: field.outer.material.userData.u ? field.outer.material.userData.u.uAmb.value.clone() : null, sheen: field.turf.material.userData.u ? field.turf.material.userData.u.uSheen.value.clone() : null };
    this.night = 0; this.licht = 'tag';
    // feste Teile: keine Matrix-Neuberechnung je Bild (die Zuschauer kommen später dazu, siehe _stepFans)
    for (const root of [this.env.group, this.konfetti.mesh, this.spur.mesh, this.spuren.mesh, this.blitze.points, this.fetzen.mesh, this.schatten.mesh]) freeze(root);
    this.timing.gesamt = performance.now() - t0;
  }
  // Spielereignisse (aus der Simulation) → Reaktionen der Zuschauer und Effekte; game für Ball/Käfig
  onEvent(e, game) {
    const f = this.fans;
    if (e.type === 'kick' || e.type === 'board' || e.type === 'post' || e.type === 'net' || e.type === 'body' || e.type === 'parry'
      || e.type === 'touch' || e.type === 'control' || e.type === 'catch' || e.type === 'ground' || e.type === 'goal') this.spur.contact();
    if (e.type === 'goal' && !e.challenge && game) this.goalConfetti(e, game);
    if (this.schoen) this.schoen.onEvent(e, game);
    if (e.type === 'challenge' && e.ok && game) this.puff(game.ball.p.x, Math.max(0.3, game.ball.p.y), game.ball.p.z, 0);
    if (!f) return;
    if (e.type === 'goal') { if (e.challenge) f.applause(0.8, 1.6); else f.goal(); }
    else if (e.type === 'post' && e.speed > 8) f.applause(0.55, 1.3);
    else if (e.type === 'parry') f.applause(0.4, 1.0);
    else if (e.type === 'challengeEnd') f.applause(1, 3);
    else if (e.type === 'end') f.applause(1, 5);
  }
  // Tor: zwei Konfetti-Kanonen hinter dem Tor (schießen über das Tor ins Feld) und ein Regen über dem Torraum
  goalConfetti(e, game) {
    const s = e.side > 0 ? 1 : -1, hx = game.cage.hx, a = this.amount, team = TEAM(e.team);
    const cols = [team[0], team[0], team[1], WHITE, GOLD];
    for (const z of [-2.4, 2.4]) this.konfetti.burst(s * (hx + 1.4), 0.5, z, -s * 6.5, 7.5, -Math.sign(z) * 1.6, Math.round(150 * a), 2.4, cols);
    this.konfetti.burst(s * (hx - 3.2), 5.0, 0, -s * 0.4, 0.3, 0, Math.round(80 * a), 1.0, cols, 5.5);
  }
  // kleiner Erfolg (Training): Schnipsel am Ball
  puff(x, y, z, team) {
    const t = TEAM(team);
    this.konfetti.burst(x, y, z, 0, 3.2, 0, Math.round(45 * this.amount), 1.8, [t[0], WHITE, GOLD, GOLD]);
  }
  // Ergebnis mit Sternen (Training): Konfetti vor der Kamera (im nächsten Bild, wenn die Menü-Kamera fährt), je mehr Sterne,
  // desto mehr
  celebrate(stars) { if (stars) this.pendingStars = stars; }
  _celebrateNow(cam) {
    const stars = this.pendingStars; this.pendingStars = 0;
    const d = new THREE.Vector3(); cam.getWorldDirection(d);
    const x = cam.position.x + d.x * 6, z = cam.position.z + d.z * 6, y = cam.position.y + 3.2;
    this.konfetti.burst(x, y, z, 0, 0.8, 0, Math.round((90 + 70 * stars) * this.amount), 1.4, [TEAM(0)[0], TEAM(1)[0], WHITE, GOLD, GOLD], 6);
  }
  // Wiederholung: Konfetti hält an und ist unsichtbar (es fliegt nach dem Tor, nicht im Rückblick)
  replay(on) { if (this.schoen) this.schoen.replay(on); this.paused = on; this.konfetti.mesh.visible = !on && this.konfetti.t < this.konfetti.alive; if (on) this.spur.reset(); }
  // Rasenfetzen: n Teile ab (x, z) in Richtung (dx, dz) mit Tempo v
  spray(x, z, dx, dz, n, v) {
    const l = Math.hypot(dx, dz) || 1, cols = [TURF[0], TURF[0], TURF[1], TURF[2]];
    this.fetzen.burst(x, 0.06, z, dx / l * v, 2.6 + v * 0.25, dz / l * v, Math.max(3, Math.round(n * this.amount)), 1.3, cols, 0.25);
  }
  // Grätschen und Hechtsprünge: Rasenfetzen (Granulat + Fasern) und Rutschspur
  watchPlayers(game) {
    this.slideTick++;
    game.players.forEach((p, i) => {
      const sl = p.slide && p.slide.phase === 'slide' ? p.slide : null, was = this.prevSlide[i];
      if (sl && !was) {
        const l = Math.hypot(sl.dx, sl.dz) || 1;
        this.spuren.add(p.x - sl.dx / l * 0.2, p.z - sl.dz / l * 0.2, sl.dx, sl.dz, 2.2, 0.5, 0.5);
        this.spray(p.x + sl.dx / l * 0.5, p.z + sl.dz / l * 0.5, sl.dx, sl.dz, 34, 3.2);
        if (this.schoen) this.schoen.rutsch(p.x + sl.dx / l * 0.5, p.z + sl.dz / l * 0.5, sl.dx, sl.dz);
      } else if (sl && this.slideTick % 3 === 0) {
        const l = Math.hypot(sl.dx, sl.dz) || 1;
        this.spray(p.x + sl.dx / l * 0.7, p.z + sl.dz / l * 0.7, sl.dx, sl.dz, 7, 2.6);
      }
      this.prevSlide[i] = !!sl;
      const hm = p.hand ? p.hand.mode : 'none';
      if (hm === 'ground' && this.prevHand[i] === 'dive') {
        const dx = p.hand.dx || 0, dz = p.hand.dz || 0, l = Math.hypot(dx, dz) || 1;
        this.spuren.add(p.x - dx / l * 0.6, p.z - dz / l * 0.6, dx, dz, 1.3, 0.75, 0.15);
        this.spray(p.x, p.z, dx, dz, 30, 2.4);
      }
      this.prevHand[i] = hm;
    });
  }
  // Tests/Fotos: Atlanten als Bild (Bäume, Zuschauer, Boden-Details)
  debugImages(renderer) {
    const out = { baeume: this.env.treeCanvas.toDataURL('image/png'), boden: this.env.detail.canvas.toDataURL('image/png') };
    if (this.atlas) {
      const { rt, W, H } = this.atlas, px = new Uint8Array(W * H * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'), img = g.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      g.putImageData(img, 0, 0); out.fans = c.toDataURL('image/png');
    }
    return out;
  }
  // Licht: 'tag' oder 'abend' (Flutlicht). Schaltet Himmel, Umgebungslicht, Lichtfarbe/-richtung, Nebel, Rasen-Lichtfeld,
  // Außenboden, Bäume/Bauten/Zuschauer-Helligkeit, Lampen, Fenster und Schatten um (keine Überblendung nötig)
  setLicht(mode) {
    const k = mode === 'abend' ? 1 : 0;
    this.licht = k ? 'abend' : 'tag'; this.night = k;
    const sc = this.scene, tu = this.field.turf.material.userData.u, gu = this.field.outer.material.userData.u;
    if (k && !this.nightEnv) { this.nightEnv = nightEnvironment(this.renderer, LAYOUT.masts); this.pool = poolTexture(LAYOUT.masts); }
    sc.environment = k ? this.nightEnv : this.day.env;
    sc.environmentIntensity = k ? (OPTIK.flut ? FLUT_UMGEBUNG : 1.8) : this.day.envI; // Abend: auf die Tageshelligkeit des Rasens abgeglichen (≈ 88 %, Spieler ≈ 95 %)
    if (sc.fog && this.day.fog) sc.fog.color.copy(k ? new THREE.Color(0.028, 0.03, 0.05) : this.day.fog);
    if (this.sun) {
      const [mx, mz] = LAYOUT.masts[OPTIK.flut ? FLUT_MAST : 0]; // Optik 2: der Mast schräg gegenüber der Kamera führt → Schatten fallen ins Bild
      const dir = k ? new THREE.Vector3(mx, MAST_H * (OPTIK.flut ? 1.8 : 1), mz).normalize() : this.sunDir; // Optik 2: steiler → kürzere, klarere Schatten
      this.sun.position.copy(dir).multiplyScalar(40);
      this.sun.color.copy(k ? new THREE.Color(0.88, 0.94, 1.0) : this.day.sunCol); // LED-Flutlicht, kühles Weiß
      this.sun.intensity = k ? (OPTIK.flut ? FLUT_LICHT : 2.0) : this.day.sunI;
    }
    if (this.sky) this.sky.material.uniforms.uNight.value = k;
    if (this.F && this.F.wolken) WOLKEN_U.uWolkeK.value = k ? 0 : (OPTIK.sonne ? 0.08 : 0.17); // n2: abends keine Wolkenschatten
    if (tu) { tu.uPoolOn.value = k; if (this.pool) { tu.uPool.value = this.pool.tex; tu.uPoolBox.value.copy(this.pool.box); } tu.uSheen.value.copy(this.day.sheen).multiplyScalar(k ? 0.45 : 1); }
    if (gu) { if (!this.day.add) this.day.add = gu.uAdd.value.clone(); gu.uAdd.value.copy(this.day.add).multiplyScalar(k && OPTIK.insel ? 0.35 : 1); gu.uNightK.value = k; if (gu.uInsel) { gu.uInsel.value.set(...(OPTIK.insel ? INSEL_NEU : INSEL_ALT)); gu.uInselBox.value.set(...inselBox()); } gu.uAmb.value.copy(this.day.amb).multiplyScalar(k ? 0.32 : 1); }
    this.env.setNight(k);
    { const bm = this.field.boards && this.field.boards.material; if (bm && bm.emissiveMap) bm.emissiveIntensity = k ? 1.35 : 0.1; } // Optik 2: LED-Banden
    if (this.fans) { const f = OPTIK.insel ? 1.75 : 1; this.fans.mat.uniforms.uLight.value.setRGB(1 - 0.36 * f * k, 1 - 0.35 * f * k, 1 - 0.27 * f * k); } // Optik 2: Zuschauer stehen im Streulicht, nicht im vollen Licht
    this._fansLight = k;
    for (const f of this.figs) if (f.setNight) f.setNight(!!k, this.quality.avatarShadows);
  }
  // Auto-Drosselung (main.js autoQuality): weniger Konfetti und Rasenfetzen, keine Blitzlichter
  setLite() { this.lite = true; this.amount = Math.min(this.amount, 0.35); this.blitzeOff = true; if (this.schoen) this.schoen.setLite(true); this._fanZahl(); }
  // n4 Qualitäts-Autopilot: wieder volle Effekte (wie im Konstruktor), wenn Luft ist
  setFull() { this.lite = false; this.amount = (this.quality.level >= 1 ? 1 : 0.6) * (this.reduce ? 0.3 : 1); this.blitzeOff = false; if (this.schoen) this.schoen.setLite(false); this._fanZahl(); }
  // Wunsch 09.12.: auf der niedrigsten Grafikstufe nur die ersten `spar` Zuschauer der neuen Aufstellung (rundum verteilt)
  _fanZahl() {
    const neu = this.plaetze.length > 0 && this.plaetze[0].art != null;
    const n = neu && this.quality.level < 1 ? Math.min(this.plaetze.length, this.spar) : this.plaetze.length;
    this.fanZahl = n;
    if (this.fans) this.fans.setCount(n);
    if (this.blitze && neu) this.blitze.points.geometry.setDrawRange(0, n);
  }
  // fertig: Zuschauer gerendert und ganz eingeblendet (Tests warten darauf)
  get ready() { return !this._fanJob && (!this.fans || this.fans.mat.uniforms.uAppear.value >= 1); }
  // Wunsch 09.12.: Lage für die Sichtbarkeit der Zuschauer (zuschauer_plaetze.js sichtbarkeit) – Spielkamera, Kameraseite und die
  // Rechtecke von Spielstand und Menüknopf (aus dem DOM, alle 20 Bilder neu gemessen)
  _sicht(ctx) {
    const s = this._s || (this._s = { an: false, cage: this.cage, cam: [0, 0, 0], pv: null, w: 1, h: 1, hud: [], m: new THREE.Matrix4() });
    const cam = ctx.cam;
    s.an = !!ctx.inGame && !!cam;
    s.nahWeg = ctx.hinterTor || 0;
    if (!s.an) { this._hudN = 0; return s; }
    s.hoch = !!ctx.hoch; s.seite = ctx.hochSeite || 1;
    cam.updateMatrixWorld();
    s.m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix); s.pv = s.m.elements;
    s.cam[0] = cam.position.x; s.cam[1] = cam.position.y; s.cam[2] = cam.position.z;
    if (!(this._hudN-- > 0)) {
      this._hudN = 20; s.hud.length = 0;
      const el = this.renderer.domElement, c = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (c && c.width > 0 && typeof document !== 'undefined') {
        s.w = c.width; s.h = c.height;
        for (const sel of ['.hud-top .score', '.hud-top .iconbtn']) {
          const e = document.querySelector(sel); if (!e || e.offsetParent === null) continue;
          const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
          s.hud.push([r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top]);
        }
      }
    }
    return s;
  }
  // Karriere: andere Aufstellung (Tribünen, mehr oder weniger Besuch); null = wieder die übliche
  setPlaetze(p) {
    p = p || this.plaetze0; if (p === this.plaetze) return; this.plaetze = p;
    const alt = this.blitze, neu = this.blitze = new Blitzlichter(p); this.scene.remove(alt.points); alt.points.geometry.dispose(); alt.mat.dispose(); neu.t = alt.t; this.scene.add(neu.points); freeze(neu.points);
    if (this.fans) {
      const f = this.fans; this.scene.remove(f.mesh); f.mesh.geometry.dispose(); f.mat.dispose();
      this.fans = new Zuschauer(this.atlas, { aa: !!this.quality.aa, calm: this.reduce, spots: p, jubel: this.jubel }); this.fans.mat.uniforms.uAppear.value = f.mat.uniforms.uAppear.value; this.fans.mat.uniforms.uLight.value.copy(f.mat.uniforms.uLight.value);
      this.scene.add(this.fans.mesh); freeze(this.fans.mesh);
    }
    this._fanZahl();
  }
  _stepFans() {
    const j = this._fanJob;
    if (j.state === 'wait' && ++j.frames >= 3) {
      const t0 = performance.now();
      j.bake = spectatorBake(this._A, j.renderer, this.scene, undefined, this._A.satz === 'kuscheltiere' ? FANS_ALLE : null); // (alle acht Tiere: fürs Vereinsgelände der Karriere)
      j.state = 'compile';
      j.bake.prepare().then(() => { j.state = 'render'; j.c = 0; });
      this.timing.zuschauerStart = performance.now() - t0;
    } else if (j.state === 'render') {
      // eine Pose je Bild (kein langer Einzelschritt), danach Zuschauer einblenden
      const t0 = performance.now();
      j.bake.pose(j.c++);
      this.timing.zuschauerBild = Math.max(this.timing.zuschauerBild || 0, performance.now() - t0);
      if (j.c >= j.bake.count) {
        this.atlas = j.bake.finish();
        this.fans = new Zuschauer(this.atlas, { aa: j.aa, calm: this.reduce, spots: this.plaetze, jubel: this.jubel });
        this.scene.add(this.fans.mesh); freeze(this.fans.mesh);
        this._fanJob = null; this._fanZahl();
        if (this._fansLight) this.fans.mat.uniforms.uLight.value.setRGB(0.64, 0.65, 0.73);
      }
    }
  }
  // ctx.inGame: Spielkamera im Spiel/Pause (keine Wiederholung, keine Test-Kamera); ctx.hoch: Hochformat-Kamera;
  // ctx.hochSeite (W2): +1 Hochformat-Kamera hinter dem linken Tor (wie bisher), −1 nach dem Seitenwechsel hinter dem rechten
  update(dt, ctx = {}) {
    if (this._fanJob) this._stepFans();
    this.t += dt;
    this.env.update(dt, this.t, !!ctx.inGame, !!ctx.hoch, ctx.hochSeite || 1);
    if (this.schoen) {
      if (!this.reduce) WOLKEN_U.uWolkeT.value = this.t;
      const h = this.renderer.getDrawingBufferSize(this._v2s || (this._v2s = new THREE.Vector2())).y;
      this.schoen.update(dt, { inGame: !!ctx.inGame, hoch: !!ctx.hoch, cam: ctx.cam, sieg: !!ctx.sieg, px: (ctx.cam ? h / (2 * Math.tan(ctx.cam.fov * Math.PI / 360)) / 900 : 1) * (ctx.pxK || 1) });
    }
    if (this.fans) this.fans.update(dt, ctx.inGame && ctx.hoch ? -13 : -1e4, ctx.hochSeite || 1, this.fans.plaetze ? this._sicht(ctx) : null, ctx.knall || null);
    if (this.fans && this.fans.visNeu) { this.fans.visNeu = false; this.blitze.vis.array.set(this.fans.vis); this.blitze.vis.needsUpdate = true; } // Wunsch 09.12.
    if (this.pendingStars && ctx.cam && !ctx.live) this._celebrateNow(ctx.cam);
    if (!this.paused && !ctx.paused) { this.konfetti.update(dt); this.fetzen.update(dt); }
    this.spuren.update(dt);
    if (ctx.game && ctx.live) this.watchPlayers(ctx.game);
    const b = ctx.ball;
    if (b && ctx.cam) this.spur.update(dt, b.p, b.v, ctx.cam, !!ctx.live && !this.paused, !!ctx.still, !!ctx.gold);
    if (ctx.cam) {
      // n4: ctx.pxK = Renderskala des Kino-Looks (Punkte werden im kleineren Render-Target gezeichnet)
      const h = this.renderer.getDrawingBufferSize(this._v2 || (this._v2 = new THREE.Vector2())).y, px = h / (2 * Math.tan(ctx.cam.fov * Math.PI / 360)) * (ctx.pxK || 1);
      this.blitze.update(dt, this.fans && !this.blitzeOff ? Math.min(1, this.fans.ex * 1.4) : 0, px);
      if (this.night) this.flut.set(this.night, px);
    }
    // Spieler-Schatten: tags nur, wenn die Menschen keine Echtzeit-Schatten werfen (Stufe 2), abends immer
    this.schatten.mesh.visible = this.figs.length > 0 && (!!this.night || !this.quality.avatarShadows);
    if (this.schatten.mesh.visible) { this.schatten.echt = !!this.night && OPTIK.flut && this.quality.avatarShadows; this.schatten.update(this.figs, this.night); }
  }
}
