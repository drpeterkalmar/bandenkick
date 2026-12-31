// Wunsch 09.12.2026 (Peter: „Und mehr Zuschauer“, „Und mach die Bande 75% transparent“): Plätze der Zuschauer (Anzahl,
// Abstand, keiner im Feld, frei von Anlage und Kameras), Sichtbarkeit in der Spielkamera (Kameraseite frei, nichts hinter
// Spielstand und Menüknopf, kein Zuschauer verdeckt das Feld) und die Schalter ?zuschauerZahl= / ?bandeDeck=.
// Peter 13.12. („Bitte auch mehr jubelnde Zuschauertiere“): 110 Zuschauer, 85 % Jubler (?zuschauerZahl=72&zuschauerJubel=0.55 = 0.17.5).
// Aufruf: node tests/node/zuschauer.test.mjs   (Ausgabe als Tabelle, JSON unter tests/out/zuschauer.json)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { report } from './report.mjs';
await import('./three_hook.mjs');
const THREE = await import('three');
const { makeParams } = await import('../../src/sim/params.js');
const { Game } = await import('../../src/sim/step.js');
const { OPTIK, optikFlags } = await import('../../src/render/optik.js');
const { optik3Flag } = await import('../../src/render3/stil.js');
const { GameCamera } = await import('../../src/render/camera.js');
const Z = await import('../../src/render/zuschauer_plaetze.js');
const { SPOTS, zuschauerAufstellung, ZELLE } = await import('../../src/render/zuschauer.js');
const { LAYOUT } = await import('../../src/render/umgebung.js');
const { LATERNEN } = await import('../../src/render3/stil.js');

const rows = [];
const check = (name, value, lo, hi, unit = '', target = null, note = '') => rows.push({ name, value, lo, hi, unit, target, ok: value >= lo && value <= hi, note });
const yes = (name, ok, note = '') => rows.push({ name, value: ok ? 1 : 0, lo: 1, hi: 1, unit: '', target: 1, ok: !!ok, note });
const info = (name, value, unit = '', note = '') => rows.push({ name, value, lo: -Infinity, hi: Infinity, unit, target: null, ok: true, note });

const qs = new URLSearchParams('');
Object.assign(OPTIK, optikFlags(qs, true)); optik3Flag(qs, true);   // Standard im Browser: Optik 2 + Optik 3
const P = makeParams('');
const cage = new Game(P, 1, { match: true, human: 0 }).cage;

// 1) Schalter
{
  check('zuschauerZahl Standard', P.zuschauerZahl, 190, 190, '', 190, 'Peter 25.12.: „mehr Zuschauer“ (0.26: 110, 0.17.5: 72, vor 09.12.: 20)');
  check('?zuschauerZahl=72 → wie 0.17.5', makeParams('zuschauerZahl=72').zuschauerZahl, 72, 72, '', 72);
  check('zuschauerJubel Standard (Anteil Jubler beim Tor)', P.zuschauerJubel, 0.85, 0.85, '', 0.85, 'Peter 13.12.; 0.17.5: 0.55');
  check('?zuschauerJubel=0.55 → wie 0.17.5', makeParams('zuschauerJubel=0.55').zuschauerJubel, 0.55, 0.55, '', 0.55);
  // Jubler wirklich im Spiel: Anteil im Zuschauer-Objekt (iA.w = 1 → hüpft mit erhobenen Armen beim Tor)
  const { Zuschauer } = await import('../../src/render/zuschauer.js');
  const atlas = { tex: null, cols: 7, rows: 6, zelle: ZELLE.kuscheltiere };
  const anteil = (jubel) => { const f = new Zuschauer(atlas, { spots: zuschauerAufstellung(P.zuschauerZahl, cage), jubel }); const a = f.mesh.geometry.attributes.iA.array; let j = 0; for (let i = 0; i < f.n; i++) j += a[i * 4 + 3]; return { j, n: f.n }; };
  const jNeu = anteil(P.zuschauerJubel), jAlt = anteil(undefined);
  check('Jubler beim Tor (Standard)', jNeu.j / jNeu.n, 0.75, 0.95, '', 0.85, `${jNeu.j} von ${jNeu.n}; 0.17.5: ${Math.round(0.55 * 72)} von 72 (ca.)`);
  check('ohne Angabe Jubler-Anteil wie bisher (0.55)', jAlt.j / jAlt.n, 0.4, 0.7, '', 0.55);
  check('?zuschauerZahl=20 → 20', makeParams('zuschauerZahl=20').zuschauerZahl, 20, 20, '', 20);
  check('bandeDeck Standard (Deckkraft der Bande)', P.bandeDeck, 0.25, 0.25, '', 0.25, 'Peter 09.12.: „Und mach die Bande 75% transparent“');
  check('?bandeDeck=1 → deckend wie bisher', makeParams('bandeDeck=1').bandeDeck, 1, 1, '', 1);
  info('Handlauf-Deckkraft bandeKante', P.bandeKante);
  info('Zuschauer auf der niedrigsten Stufe (zuschauerSpar)', P.zuschauerSpar);
  const alt = zuschauerAufstellung(20, cage);
  yes('?zuschauerZahl=20: genau die alten 20 Plätze (SPOTS) in alter Reihenfolge', alt.length === 20 && alt.every((s, i) => s === SPOTS[i]));
}

// 2) Aufstellung
const PL = zuschauerAufstellung(P.zuschauerZahl, cage);
{
  check('Anzahl Plätze (Standard)', PL.length, P.zuschauerZahl, P.zuschauerZahl, '', P.zuschauerZahl);
  const zonen = {}; for (const p of PL) zonen[p.zone] = (zonen[p.zone] || 0) + 1;
  info('je Zone', PL.length, '', Object.entries(zonen).map(([k, v]) => `${k} ${v}`).join(', '));
  let dmin = Infinity; for (let i = 0; i < PL.length; i++) for (let j = i + 1; j < PL.length; j++) dmin = Math.min(dmin, Math.hypot(PL[i].x - PL[j].x, PL[i].z - PL[j].z));
  check('kleinster Abstand zweier Zuschauer (keine zwei übereinander)', dmin, Z.ABSTAND_MIN, Infinity, 'm', Z.ABSTAND_MIN);
  const imFeld = PL.filter((p) => Math.abs(p.x) < cage.hx + cage.gD + 0.6 && Math.abs(p.z) < cage.hz + Z.KAEFIG_RAND).length;
  check('keiner im Käfig (Tore + 0,6 m, Bande + 0,4 m: hinter Gestell und Netz)', imFeld, 0, 0, '', 0);
  check('keiner auf Bank, Busch, Laterne, Weg, Fan-Cam, Hecke', PL.filter((p) => !Z.platzFrei(p.x, p.z, cage)).length, 0, 0, '', 0);
  check('größter Abstand zur Platzmitte (Rundflug der Menü-Kamera frei)', Math.max(...PL.map((p) => Math.hypot(p.x, p.z))), 0, Z.MENUE_R, 'm');
  const kids = PL.filter((p) => p.kid).length;
  check('Kinder (kleiner, Größe 0,66)', kids / PL.length, 0.1, 0.3, '', 0.2, `${kids} von ${PL.length}; alt 4 von 20`);
  yes('Kinder kleiner als Erwachsene', PL.every((p) => (p.kid ? p.g === 0.66 : p.g >= 0.93 && p.g <= 1.05)));
  const arts = new Array(Z.ARTEN).fill(0); for (const p of PL) arts[p.art]++;
  check('Personen/Tiere gleichmäßig (seltenste / häufigste)', Math.min(...arts) / Math.max(...arts), 0.7, 1, '', 1, arts.join('/'));
  let gleich = 0; for (let i = 0; i < PL.length; i++) for (let j = i + 1; j < PL.length; j++) if (PL[i].art === PL[j].art && Math.hypot(PL[i].x - PL[j].x, PL[i].z - PL[j].z) < 1.2) gleich++;
  check('Nachbarn (< 1,2 m) mit gleicher Person/gleichem Tier', gleich, 0, 2, 'Paare', 0);
  const b = JSON.stringify(zuschauerAufstellung(P.zuschauerZahl, cage)) === JSON.stringify(PL);
  yes('fester Zufallsstrom: zweimal gezogen = gleich', b);
  // Peter 31.12.2026 („Publikum bitte auch abwechslungsreicher gestalten“): acht Tiere, drei Ausführungen, Fans beider Mannschaften
  const { Zuschauer, FANS_ALLE } = await import('../../src/render/zuschauer.js'), { KLEIDER } = await import('../../src/render/fanartikel.js');
  const f = new Zuschauer({ tex: null, cols: 21, rows: 8, varianten: 3, zelle: ZELLE.kuscheltiere }, { spots: PL, jubel: 0.85 }), d = f.mesh.geometry.attributes.iD.array, va = [0, 0, 0], team = [0, 0], bild = new Set(), tor = { l: [0, 0], r: [0, 0] };
  PL.forEach((p, i) => { va[d[i * 3] / 7]++; team[d[i * 3 + 1]]++; bild.add([p.art, d[i * 3], d[i * 3 + 1]].join()); if (Math.abs(p.x) > 12) tor[p.x < 0 ? 'l' : 'r'][d[i * 3 + 1]]++; });
  check('verschiedene Zuschauer (Tier × Ausführung × Mannschaft)', bild.size, 40, 48, '', 48); check('ohne Fanartikel', va[0] / PL.length, 0.1, 0.3, '', 0.2, va.join('/'));
  check('Fans der ersten Mannschaft', team[0] / PL.length, 0.38, 0.62, '', 0.5, team.join('/')); yes('hinter jedem Tor überwiegt eine Mannschaft', tor.l[0] > tor.l[1] * 1.5 && tor.r[1] > tor.r[0] * 1.5, JSON.stringify(tor));
  yes('jedes Tier hat Kleider für beide Ausführungen, keine zwei gleich', FANS_ALLE.every((x) => KLEIDER[1][x] && KLEIDER[2][x]) && new Set([1, 2].flatMap((v) => FANS_ALLE.map((x) => KLEIDER[v][x].join()))).size >= 14);
  // Anfang der Liste (niedrigste Grafikstufe) rundum verteilt
  const spar = PL.slice(0, P.zuschauerSpar), sz = {}; for (const p of spar) sz[p.zone] = (sz[p.zone] || 0) + 1;
  yes(`niedrigste Stufe: die ersten ${P.zuschauerSpar} decken alle Zonen ab`, Object.keys(sz).length === Object.keys(zonen).length, Object.entries(sz).map(([k, v]) => `${k} ${v}`).join(', '));
  // Hindernisliste stimmt mit der Anlage überein
  const hat = (x, z) => Z.HINDERNISSE.some(([a, b]) => Math.abs(a - x) < 0.01 && Math.abs(b - z) < 0.01);
  yes('Hindernisse = Bänke + nahe Büsche aus umgebung.js LAYOUT, Laternen aus render3', LAYOUT.benches.every(([x, z]) => hat(x, z)) && LAYOUT.bushes.filter(([x, z]) => Math.hypot(x, z) < 22 && Math.abs(x) < 18).every(([x, z]) => hat(x, z)) && LATERNEN.every(([x, z]) => hat(x, z)));
  // andere Feldgrößen: keiner im Käfig
  let schlecht = 0;
  for (const feld of ['20x13', '30x18', '16x10']) {
    const c2 = new Game(makeParams('feld=' + feld), 1, { match: true, human: 0 }).cage;
    for (const p of zuschauerAufstellung(72, c2)) if (Math.abs(p.x) < c2.hx + c2.gD + 0.6 && Math.abs(p.z) < c2.hz + Z.KAEFIG_RAND) schlecht++;
  }
  check('?feld=20x13/30x18/16x10: keiner im Käfig', schlecht, 0, 0);
}

// 3) Spielkamera: Kameraseite frei, kein Zuschauer verdeckt das Feld, nichts hinter Spielstand und Menüknopf
// HUD wie in css/style.css: Spielstand oben links (10 px Rand, ≈ 175 × 52 px), Menüknopf oben rechts (48 × 48 px, 10 px Rand) –
// hier großzügig; im Spiel misst deko.js die echten Rechtecke.
const hudFuer = (w) => [[6, 4, 204, 66], [w - 62, 4, w - 6, 60]];
const kam = (form, W, H, blick, ball, pl) => {
  const c = new GameCamera(W / H, cage); c.setAspect(W / H, form); c.blick = blick;
  for (let i = 0; i < 300; i++) c.update(1 / 60, { x: ball[0], z: ball[1], vx: 0, vz: 0 }, { x: pl[0], z: pl[1] }, 'play');
  c.cam.updateMatrixWorld(); c.cam.updateProjectionMatrix(); c.cam.matrixWorldInverse.copy(c.cam.matrixWorld).invert();
  return c.cam;
};
const pvVon = (cam) => new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
for (const satz of ['kuscheltiere', 'menschen']) {
  const zelle = ZELLE[satz];
  let verdeckt = 0, kameraseite = 0, hinterHud = 0, faelle = 0, flackern = 0;
  const imBild = { quer: [], hoch: [] }, fernImBild = [];
  for (const [form, W, H] of [['quer', 844, 390], ['quer', 915, 412], ['hoch', 390, 844], ['hoch', 412, 915]]) {
    for (const blick of form === 'hoch' ? [1, -1] : [1]) {
      for (const bx of [-11, -8, -4, 0, 4, 8, 11]) for (const bz of [-6.5, -3, 0, 3, 6.5]) {
        const ball = [bx * blick, bz * blick], cam = kam(form, W, H, blick, ball, [ball[0] - blick, ball[1]]);
        const s = { an: true, hoch: form === 'hoch', seite: blick, cage, cam: cam.position.toArray(), pv: pvVon(cam), w: W, h: H, hud: hudFuer(W) };
        const v = Z.sichtbarkeit(new Float32Array(PL.length), PL, zelle, s);
        // Wackeln (Torjubel): Kamera 20 Bilder lang ±2 cm seitlich – mit der Schwelle (aus < HUD_AUS, an ≥ HUD_EIN) wechselt keiner hin und her
        { const w = Float32Array.from(v), w2 = new Float32Array(PL.length), wechsel = new Int32Array(PL.length);
          for (let k = 0; k < 20; k++) {
            const c2 = cam.clone(); c2.position.x += k % 2 ? 0.02 : -0.02; c2.updateMatrixWorld(); c2.matrixWorldInverse.copy(c2.matrixWorld).invert();
            Z.sichtbarkeit(w2, PL, zelle, { ...s, cam: c2.position.toArray(), pv: pvVon(c2) }, w);
            for (let i = 0; i < PL.length; i++) { if (w2[i] !== w[i]) wechsel[i]++; w[i] = w2[i]; }
          }
          for (const x of wechsel) if (x > 1) flackern++; }
        let n = 0, nf = 0; faelle++;
        const C = cam.position;
        PL.forEach((p, i) => {
          if (v[i] <= 0) return;
          const r = Z.bildRechteck(p, zelle, s);
          if (!r || r[2] < 0 || r[0] > W || r[3] < 0 || r[1] > H) return;   // nicht im Bild
          n++; if (p.zone === 'fern') nf++;
          if (form === 'quer' ? p.z > cage.hz + 0.3 : p.x * blick < -(cage.hx + cage.gD)) kameraseite++;
          for (const hr of s.hud) if (r[0] < hr[2] && r[2] > hr[0] && r[1] < hr[3] && r[3] > hr[1]) hinterHud++;
          // Strahl Kamera → Kopf bzw. Körpermitte weiter bis zum Boden: landet er im Feld, verdeckt der Zuschauer Spielfeld
          for (const y of [zelle[1] * (p.g || 1), 0.5 * zelle[1] * (p.g || 1)]) {
            if (y >= C.y) continue;
            const k = C.y / (C.y - y), gx = C.x + (p.x - C.x) * k, gz = C.z + (p.z - C.z) * k;
            if (Math.abs(gx) < cage.hx && Math.abs(gz) < cage.hz) { verdeckt++; break; }
          }
        });
        imBild[form].push(n); if (form === 'quer') fernImBild.push(nf);
      }
    }
  }
  const sat = satz === 'kuscheltiere' ? 'Kuscheltiere' : 'Menschen';
  check(`${sat}: sichtbarer Zuschauer auf der Kameraseite (${faelle} Kamerastellungen quer/hoch, beide Seiten)`, kameraseite, 0, 0, '', 0);
  check(`${sat}: sichtbarer Zuschauer verdeckt das Spielfeld (Strahl Kamera → Kopf/Mitte endet im Feld)`, verdeckt, 0, 0, '', 0);
  check(`${sat}: sichtbarer Zuschauer hinter Spielstand oder Menüknopf`, hinterHud, 0, 0, '', 0);
  info(`${sat}: Zuschauer im Querbild (min/Mittel/max je Kamerastellung)`, imBild.quer.reduce((a, b) => a + b, 0) / imBild.quer.length, '', `${Math.min(...imBild.quer)}/${(imBild.quer.reduce((a, b) => a + b, 0) / imBild.quer.length).toFixed(1)}/${Math.max(...imBild.quer)}; davon ferne Längsseite Mittel ${(fernImBild.reduce((a, b) => a + b, 0) / fernImBild.length).toFixed(1)}`);
  info(`${sat}: Zuschauer im Hochbild (min/Mittel/max)`, imBild.hoch.reduce((a, b) => a + b, 0) / imBild.hoch.length, '', `${Math.min(...imBild.hoch)}/${(imBild.hoch.reduce((a, b) => a + b, 0) / imBild.hoch.length).toFixed(1)}/${Math.max(...imBild.hoch)}`);
  check(`${sat}: Wackeln der Kamera (±2 cm, 20 Bilder): Zuschauer, die mehr als einmal wechseln`, flackern, 0, 0, '', 0, `Schwelle aus < ${Z.HUD_AUS} px, an ≥ ${Z.HUD_EIN} px`);
}
// Vergleich: die alten 20 Plätze in derselben Rechnung (wie viele waren im Spielbild?)
{
  const zelle = ZELLE.kuscheltiere, alt = SPOTS.map((s) => ({ ...s, g: s.kid ? 0.66 : 1 }));
  const imBild = [];
  for (const bx of [-11, -8, -4, 0, 4, 8, 11]) for (const bz of [-6.5, -3, 0, 3, 6.5]) {
    const cam = kam('quer', 844, 390, 1, [bx, bz], [bx - 1, bz]);
    const s = { an: false, cam: cam.position.toArray(), pv: pvVon(cam), w: 844, h: 390 };
    imBild.push(alt.filter((p) => { const r = Z.bildRechteck(p, zelle, s); return r && r[2] > 0 && r[0] < 844 && r[3] > 0 && r[1] < 390 && p.z < cage.hz; }).length);
  }
  info('alte 20 Plätze: davon im Querbild (Mittel, ferne Seite + Tore)', imBild.reduce((a, b) => a + b, 0) / imBild.length, '', `min ${Math.min(...imBild)}, max ${Math.max(...imBild)}`);
  // Hochformat (altes Ausblenden hinter dem Tor unter der Kamera: x·Seite < −13); die alten Plätze kannten Spielstand und Menüknopf nicht
  const hoch = [], hochFrei = [], hud = hudFuer(390);
  for (const blick of [1, -1]) for (const bx of [-11, -8, -4, 0, 4, 8, 11]) for (const bz of [-6.5, -3, 0, 3, 6.5]) {
    const ball = [bx * blick, bz * blick], cam = kam('hoch', 390, 844, blick, ball, [ball[0] - blick, ball[1]]);
    const s = { an: false, cam: cam.position.toArray(), pv: pvVon(cam), w: 390, h: 844 };
    let a = 0, f = 0;
    for (const p of alt) {
      if (p.x * blick < -13) continue;
      const r = Z.bildRechteck(p, zelle, s);
      if (!r || r[2] < 0 || r[0] > 390 || r[3] < 0 || r[1] > 844) continue;
      a++; if (!hud.some((h) => r[0] < h[2] && r[2] > h[0] && r[1] < h[3] && r[3] > h[1])) f++;
    }
    hoch.push(a); hochFrei.push(f);
  }
  const m = (l) => l.reduce((x, y) => x + y, 0) / l.length;
  info('alte 20 Plätze: im Hochbild (Mittel; davon nicht hinter Spielstand/Menüknopf)', m(hoch), '', `${m(hoch).toFixed(1)}, frei ${m(hochFrei).toFixed(1)}`);
}
// Sichtbarkeit außerhalb des Spiels (Menü, Wiederholung, Test-Kamera): alle
{
  const v = Z.sichtbarkeit(new Float32Array(PL.length), PL, ZELLE.kuscheltiere, { an: false });
  yes('Menü/Wiederholung/Test-Kamera: alle sichtbar', v.every((x) => x === 1));
}

const ok = report('Zuschauer und Bande (Wunsch 09.12. Teil O)', rows, 'zuschauer');
process.exit(ok ? 0 : 1);
