// Kameraperspektiven der Tor-Wiederholung (Peter 22.12.2026: „verschiedene und wechselnde Kameraperspektiven bei den
// Torwiederholungen“). Reine Rechnung ohne DOM/three.js – Test: tests/node/replaykams.test.mjs. Zurück: ?rkamera=0
//  - perspektive(): sieben neue Kameras zu 'tv' und 'zoom' (replay.js), alle ruhig (kein Wackeln, Fan-Cam bleibt aus)
//  - waehleKameras(): je Abschnitt die am längsten nicht gezeigte Kamera, in der Ball (und Schütze) wirklich frei im Bild sind;
//    innerhalb einer Wiederholung nie zweimal dieselbe
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const NEUE_KAMERAS = ['seite', 'schulter', 'gegen', 'hintertor', 'torkamera', 'ecke', 'drohne', 'knall'];
// Auswahl je Abschnitt; die erste ist der Rückfall (Ablauf bis 0.19.2)
export const KAMERA_WAHL = {
  aufbau: ['tv', 'seite', 'drohne', 'hintertor', 'ecke'],
  kontakt: ['zoom', 'schulter', 'gegen', 'seite'],
  fancam: ['tv', 'hintertor', 'torkamera', 'ecke', 'schulter', 'seite'],
  // Peter 26.12.: mehrere Paraden/Pfostentreffer – eine Kamera für die ganze Folge, nur solche, die Ball UND beide Pfosten zeigen
  // (gemessen in 24 Bot-Spielen: quer 78–94 %, hochkant knall 85 %, tv 68 %, alle anderen unter 45 %; Drohne quer: Tor nur zu 84 % ganz im Bild)
  serie: ['ecke', 'knall', 'tv', 'seite', 'hintertor'],
  serieHoch: ['knall', 'tv'],
  nochmal: ['hintertor', 'torkamera', 'ecke', 'drohne', 'schulter', 'tv'],
};

// f = Zustand (Ball geglättet), ctx wie replayCamera; null = keine der neuen Kameras
export function perspektive(kind, f, ctx) {
  if (!NEUE_KAMERAS.includes(kind)) return null;
  const { cage, goal } = ctx, hoch = ctx.mode === 'hoch', b = f.ball.p;
  const sx = goal.side, gx = sx * cage.hx, by = clamp(b.y, 0.3, 2.5);
  const c = ctx.contact || { x: b.x, y: 0.11, z: b.z, dx: gx - b.x, dz: -b.z };
  // Schussrichtung; geht der Schuss nicht Richtung Tor (Abpraller, Bande), zählt der Weg zum Tor
  let ux = c.dx || 0, uz = c.dz || 0, l = Math.hypot(ux, uz);
  if (l < 0.5 || ux * sx < 0.3 * l) { ux = gx - c.x; uz = -c.z; l = Math.hypot(ux, uz); }
  ux /= l || 1; uz /= l || 1;
  const sd = ctx.side || 1, nx = -uz * sd, nz = ux * sd; // quer zum Schuss, zur Feldmitte hin
  const zs = c.z >= 0 ? -1 : 1; // Seite gegenüber dem Schützen
  if (kind === 'seite') // knapp über der Bande (steiler Blick darüber hinweg), fährt mit dem Ball mit
    return { pos: [clamp(b.x * 0.75, -cage.hx, cage.hx), 2.5, cage.hz + 1.1], look: [b.x, by * 0.5 + 0.45, b.z], fov: hoch ? 62 : 40 };
  if (kind === 'schulter') // hinter dem Schützen, über Kopfhöhe, Blick aufs Tor
    return { pos: [clamp(c.x - ux * 4.6 + nx * 1.3, -cage.hx - 2, cage.hx + 2), 2.9, clamp(c.z - uz * 4.6 + nz * 1.3, -cage.hz - 2, cage.hz + 2)],
      look: [b.x * 0.75 + gx * 0.25, by * 0.5 + 0.4, b.z * 0.85], fov: hoch ? 62 : 42 };
  if (kind === 'gegen') { // vor dem Schützen: er schießt an der Kamera vorbei
    const D = clamp(Math.abs(gx - c.x) - 0.5, 4.5, 7.5);
    return { pos: [clamp(c.x + ux * D + nx * 2.4, -cage.hx + 0.3, cage.hx - 0.3), 1.35, clamp(c.z + uz * D + nz * 2.4, -cage.hz + 0.3, cage.hz - 0.3)],
      look: [c.x * 0.5 + b.x * 0.5, 0.45 + by * 0.4, c.z * 0.5 + b.z * 0.5], fov: hoch ? 66 : 42 };
  }
  if (kind === 'hintertor') // erhöht hinter dem Tor, der Ball kommt auf die Kamera zu
    return { pos: [gx + sx * (cage.gD + 3.4), 3.5, zs * 1.2], look: [b.x * 0.8 + gx * 0.2, by * 0.6 + 0.2, b.z * 0.9], fov: hoch ? 60 : 40 };
  if (kind === 'torkamera') // im Tor unter der Latte, in der Ecke gegenüber dem Schützen
    return { pos: [gx + sx * (cage.gD - 0.15), cage.gH - 0.2, zs * cage.gw * 0.5], look: [b.x, by * 0.8 + 0.1, b.z], fov: hoch ? 78 : 60 };
  // Peter 25.12. abends („länger nach der Explosion mit der Kamera draufbleiben (auch im Replay)“): steht fest im Feld, Blick aufs ganze Tor,
  // darüber Pilzwolke und Trümmer, dahinter das fliegende Publikum
  if (kind === 'knall') return hoch ? { pos: [gx - sx * 12.5, 4.6, zs * 1.6], look: [gx, 2.3, 0], fov: 68 } : { pos: [gx - sx * 9.5, 3.5, zs * 3.6], look: [gx + sx * 0.8, 2.0, 0], fov: 54 };
  if (kind === 'ecke') // im Käfig oben in der Ecke neben dem Tor (weit genug vor der Torlinie, damit die Toröffnung zu sehen ist)
    return { pos: [gx - sx * 3.6, 2.8, zs * (cage.hz - 0.4)], look: [b.x * 0.85 + gx * 0.15, by * 0.6 + 0.2, b.z * 0.9], fov: hoch ? 62 : 40 };
  // Drohne: schräg von oben; Hochformat in Längsrichtung (Schuss läuft im Bild nach oben)
  if (hoch) return { pos: [b.x - sx * 4.5, 8.6, b.z * 0.6], look: [b.x + sx * 0.8, 0.3, b.z * 0.9], fov: 56 };
  return { pos: [b.x * 0.9, 9.0, b.z * 0.5 + 4.6], look: [b.x, 0.3, b.z * 0.9], fov: 42 };
}

// Bildlage eines Punkts: x/y in −1…1 (Rand), d = Abstand vor der Linse; asp = Breite/Höhe
export function bildlage(cam, p, asp) {
  let fx = cam.look[0] - cam.pos[0], fy = cam.look[1] - cam.pos[1], fz = cam.look[2] - cam.pos[2];
  const n = Math.hypot(fx, fy, fz) || 1; fx /= n; fy /= n; fz /= n;
  const h = Math.hypot(fx, fz) || 1e-6, rx = -fz / h, rz = fx / h; // rechts
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;       // oben = rechts × vorn
  const dx = p[0] - cam.pos[0], dy = p[1] - cam.pos[1], dz = p[2] - cam.pos[2];
  const d = dx * fx + dy * fy + dz * fz, k = Math.tan(cam.fov * Math.PI / 360);
  if (d <= 0.05) return { x: 9, y: 9, d };
  return { x: (dx * rx + dz * rz) / (d * k * asp), y: (dx * ux + dy * uy + dz * uz) / (d * k), d };
}
// Steht jemand zwischen Kamera und Punkt? Figur = Zylinder 0,4 m × 1,75 m; der Schütze zählt schmäler, aber auch direkt am Ball
export function verdeckt(pos, p, players, schuetze = -1) {
  const vx = p[0] - pos[0], vy = p[1] - pos[1], vz = p[2] - pos[2], L2 = vx * vx + vz * vz || 1e-6;
  for (let j = 0; j < players.length; j++) {
    const ich = j === schuetze, q = players[j], u = ((q.x - pos[0]) * vx + (q.z - pos[2]) * vz) / L2;
    if (u <= 0 || u >= 1 || Math.sqrt(L2) * (1 - u) < (ich ? 0.25 : 0.7)) continue; // wer am Ball steht, verdeckt nicht
    if (Math.hypot(q.x - pos[0] - vx * u, q.z - pos[2] - vz * u) < (ich ? 0.22 : 0.4) && pos[1] + vy * u < 1.75 + (q.jumpY || 0)) return true;
  }
  return false;
}
// klein = Mindestgröße des Balls (Anteil an der kürzeren Bildseite; TV-Kamera quer beim Einschlag nur 0,015 = 6 Pixel)
export const BALL_MIN = 0.02;
// Ein Bild gut? Ball im Bild, nicht direkt vor der Linse, nicht verdeckt; am Ballkontakt auch der Schütze
export function bildGut(cam, f, asp, schuetze = -1, klein = 0) {
  const b = f.ball.p, B = bildlage(cam, [b.x, b.y, b.z], asp);
  if (Math.abs(B.x) > 0.92 || Math.abs(B.y) > 0.9 || B.d < 0.8 || 0.11 / (B.d * Math.tan(cam.fov * Math.PI / 360) * Math.min(1, asp)) < klein || verdeckt(cam.pos, [b.x, b.y, b.z], f.players, schuetze)) return false;
  if (schuetze >= 0 && f.players[schuetze]) {
    const s = f.players[schuetze], S = bildlage(cam, [s.x, 0.9 + (s.jumpY || 0), s.z], asp);
    if (Math.abs(S.x) > 0.9 || Math.abs(S.y) > 0.9 || S.d < 2) return false;
  }
  return true;
}

// Kameras der Abschnitte festlegen (schreibt seg.cam). bild(kind, f, ctx) = Kamera-Rechnung (replayCamera), merk = Gedächtnis
// über die Tore eines Spiels hinweg {nr, zuletzt: {Abschnitt: {Kamera: Tor-Nr.}}}
export const GUT_AB = 0.8;
export function waehleKameras(rec, segs, ctx, bild, merk, P = null) {
  merk.nr = (merk.nr || 0) + 1; merk.zuletzt = merk.zuletzt || {};
  const benutzt = new Set(), asp = ctx.asp || (ctx.mode === 'hoch' ? 0.46 : 2.1);
  for (const s of segs) {
    const wahl = KAMERA_WAHL[s.name === 'serie' && ctx.mode === 'hoch' ? 'serieHoch' : s.name], N = s.name === 'serie' ? 31 : 9;
    if (!wahl) continue; // 'flug' folgt unten
    const Z = merk.zuletzt[s.name] || (merk.zuletzt[s.name] = {});
    // Flug und Einschlag sind eine Einstellung: beide zusammen prüfen
    const flug = s.name === 'fancam' ? segs.find((x) => x.name === 'flug') : null, t0 = flug ? flug.t0 : s.t0;
    const sch = s.name === 'kontakt' && ctx.contact ? ctx.contact.player ?? -1 : -1;
    const proben = Array.from({ length: N }, (_, k) => rec.frameAt(t0 + (s.t1 - t0) * k / (N - 1), {}, P)).filter(Boolean); // einmal je Abschnitt
    const klein = s.name === 'fancam' || s.name === 'nochmal' ? BALL_MIN : 0;
    let best = null;
    wahl.forEach((kind, i) => {
      if (benutzt.has(kind)) return;
      let gut = 0;
      proben.forEach((f, k) => { if (bildGut(bild(kind, f, { ...ctx, frac: k / (N - 1), time: 0 }), f, asp, sch, klein)) gut++; });
      gut /= N;
      // erst brauchbar, dann am längsten nicht gezeigt, dann Reihenfolge der Liste (je Tor versetzt)
      const rang = [gut >= GUT_AB ? 1 : gut - 1, -(Z[kind] || 0), -((i + merk.nr * 2) % wahl.length)];
      const besser = !best || rang[0] > best.rang[0] || (rang[0] === best.rang[0] && (rang[1] > best.rang[1] || (rang[1] === best.rang[1] && rang[2] > best.rang[2])));
      if (besser) best = { kind, rang, gut };
    });
    s.cam = best.kind; s.gut = best.gut; Z[best.kind] = merk.nr; benutzt.add(best.kind);
    if (flug) { flug.cam = s.cam; flug.gut = s.gut; }
  }
  // zweiter Blick nur, wenn er wirklich etwas zeigt
  const i = segs.findIndex((s) => s.name === 'nochmal');
  if (i >= 0 && segs[i].gut < 0.6) segs.splice(i, 1);
  return segs;
}
