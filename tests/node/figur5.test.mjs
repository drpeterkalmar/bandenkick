// Figuren Stufe 5 (Peter 23.12.: „und mach die spielfiguren schöner und ihre bewegungen besser“): Augen mit Iris und Lidschlag, Fell-Hülle,
// lebendige Bewegungen (Federn, Neigen, Blick zum Ball). Reine Optik. Aufruf: node tests/node/figur5.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { report } from './report.mjs';
const { ladeAvatare } = await import('./avatar_node.mjs');
const NAMEN = ['Teddy', 'Fuchs', 'Katze', 'Hase', 'Panda', 'Elefant', 'Loewe', 'Pinguin'];
const { A, THREE } = await ladeAvatare(NAMEN);
const { Avatar } = await import('../../src/render/avatars.js');
const rows = [];
const check = (name, value, lo, hi, unit = '', note = '') => { rows.push({ name, value, lo, hi, unit, target: null, ok: value >= lo && value <= hi, note }); };
const yes = (name, c, note = '') => check(name, c ? 1 : 0, 1, 1, '', note);
const sp = (o = {}) => ({ face: 0, speed: 0, vx: 0, vz: 0, plant: 0, kickT: 9, kickFoot: 1, techT: 9, tech: '', hand: { mode: 'none', dx: 0, dz: 0, t: 0, T: 0.38 }, jumpY: 0, air: null, fall: null, slide: null, P: {}, ...o });
const DT = 1 / 60, neu = (n, o = {}) => new Avatar(A, n, 0, { shadows: false, ...o });
const lauf = (av, n, f) => { let t = 0; for (let i = 0; i < n; i++, t += DT) { const [pl, st] = f(t, i); av.update(DT, pl, { x: 0, z: 0, keeper: false, t, ball: [3, 0.11, 0], ...st }); } };
const v = new THREE.Vector3(), kopf = (av) => { av.root.updateMatrixWorld(true); return av.bones.Bip01_Head.getWorldQuaternion(new THREE.Quaternion()); };

yes('Alle acht Tiere: eigene Augen-Knochen links und rechts', NAMEN.every((n) => neu(n).augen.length === 2));
{ // Lidschlag
  let zu = 1, n = 0, war = false; const av = neu('Teddy');
  lauf(av, 1800, () => { const y = av.augen[0].scale.y; zu = Math.min(zu, y); if (y < 0.5 && !war) n++; war = y < 0.5; return [sp(), {}]; });
  check('Lidschläge in 30 s Stehen', n, 4, 18); check('Auge beim Blinzeln fast zu (Höhe)', zu, 0.02, 0.35);
}
{ // Federn: Absprung streckt, Landung staucht, danach Ruhe
  const av = neu('Fuchs'); let hoch = 0, tief = 0, ende = 0;
  lauf(av, 240, (t) => { const y = t > 1 && t < 1.6 ? 3 * (t - 1) - 5 * (t - 1) ** 2 : 0; const s = av.leib.scale.y - 1; if (t > 1 && t < 1.4) hoch = Math.max(hoch, s); if (t > 1.6 && t < 2.1) tief = Math.min(tief, s); if (t > 3.4) ende = Math.max(ende, Math.abs(s)); return [sp({ jumpY: Math.max(0, y) }), {}]; });
  check('Absprung streckt', hoch * 100, 2, 13.1, '%'); check('Landung staucht', -tief * 100, 4, 15.1, '%'); check('1,8 s später wieder ruhig', ende * 100, 0, 2.5, '%');
}
{ // Neigen im Antritt nach vorn, beim Bremsen zurück
  const av = neu('Katze'); let vor = 0, rueck = 1;
  lauf(av, 180, (t) => { const s = t < 0.5 ? 0 : t < 1 ? (t - 0.5) * 12 : t < 2 ? 6 : Math.max(0, 6 - (t - 2) * 18); if (t > 0.5 && t < 1.2) vor = Math.max(vor, av.leib.rotation.x); if (t > 2) rueck = Math.min(rueck, av.leib.rotation.x); return [sp({ speed: s, vx: s }), {}]; });
  check('Antritt: Vorlage', vor * 57.3, 5, 12, '°'); check('Bremsen: Rücklage', rueck * 57.3, -8, -1.5, '°');
}
for (const [seite, z] of [['links', -3], ['rechts', 3]]) { // Kopf dreht zum Ball
  const a = neu('Panda'), b = neu('Panda', { leben: false }); lauf(a, 90, () => [sp(), { ball: [2, 0.11, z] }]); lauf(b, 90, () => [sp(), { ball: [2, 0.11, z] }]);
  // Blickrichtung = Welt-Vorwärts der Ruhepose; Unterschied zur Figur ohne „leben“ als Drehung um die Hochachse
  const q = kopf(a).multiply(kopf(b).invert()); v.set(1, 0, 0).applyQuaternion(q);
  check(`Kopf schaut zum Ball ${seite}`, Math.atan2(v.z, v.x) * 57.3 * Math.sign(z), 25, 60, '°');
}
{ // nichts Unendliches in schneller Folge, auch bei Bildaussetzern
  let ok = true; for (const n of NAMEN) { const av = neu(n); let t = 0; for (let i = 0; i < 300; i++) { const dt = [1 / 60, 1 / 30, 0.1, 0.004][i % 4]; t += dt; av.update(dt, sp({ speed: (i * 7) % 9, vx: (i * 7) % 9, face: Math.sin(i) * 3, jumpY: i % 50 < 10 ? 0.5 : 0, kickT: (i % 40) / 60 }), { x: 0, z: 0, keeper: i % 90 > 60, t, ball: [Math.sin(i) * 5, 0.3, Math.cos(i) * 5] }); const e = av.leib.matrix.compose(av.leib.position, av.leib.quaternion, av.leib.scale).elements; if (!e.every(Number.isFinite) || av.leib.scale.y < 0.84 || av.leib.scale.y > 1.14) ok = false; } }
  yes('Härtefall: endlich, Streckung bleibt in 0,85–1,13', ok);
}
{ const av = neu('Hase', { leben: false }); lauf(av, 60, () => [sp({ speed: 5, vx: 5 }), {}]); yes('?leben=0: Körper starr wie 0.24', av.leib.scale.y === 1 && av.leib.rotation.x === 0 && av.augen.length === 0); }
{ const a = neu('Loewe', { fell: true }), b = neu('Loewe'); a.setFell(6); const an = a.fell.visible && a.fell.geometry.instanceCount === 6; a.setFell(0); yes('Fell-Hülle: ein Netz je Figur, 0 Schichten = unsichtbar, ohne Schalter keine', an && !a.fell.visible && b.fell === null); }
{ // Aussparung: Fell rund um Mund, Nase und Augen kurz (die Hülle läuft bis 0,17 aus)
  const lang = []; for (const n of NAMEN) {
    const av = neu(n, { fell: true }), b = av.fell, C = b.geometry.attributes.color, I = b.geometry.index, N = C.count, P = []; av.root.updateMatrixWorld(true);
    for (let i = 0; i < N; i++) P.push(b.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(b.matrixWorld));
    const fe = (i) => { const a = C.getW(i); return (a - (a >= 0.475 ? 0.5 : 0)) / 0.45; }, p = [...Array(N).keys()], w = (x) => { while (p[x] !== x) x = p[x]; return x; };
    for (let t = 0; t < I.count; t += 3) { p[w(I.getX(t))] = w(I.getX(t + 1)); p[w(I.getX(t + 1))] = w(I.getX(t + 2)); }
    const T = {}; for (let i = 0; i < N; i++) (T[w(i)] = T[w(i)] || []).push(i);
    const alle = Object.values(T).filter((t) => t.length > 8 && P[t[0]].y > 0.7), glatt = alle.filter((t) => t.every((i) => fe(i) < 0.02)).flat(), kopf = alle.filter((t) => t.length > 500 && t.some((i) => fe(i) > 0.9)).flat();
    let k = 0, z = 0; for (const i of kopf) if (glatt.some((j) => P[i].distanceTo(P[j]) < 0.018)) { k++; if (fe(i) > 0.3) z++; } lang.push([n, k ? z / k : 1]);
  }
  check('Fell rund um Augen, Nase, Mund ausgespart (Anteil zu langer Punkte, schlechtestes Tier)', Math.max(...lang.map((x) => x[1])) * 100, 0, 5, '%', lang.map(([n, x]) => `${n} ${(x * 100).toFixed(0)}`).join(', '));
}
{ // 0.26: Ball beim Schuss außer Reichweite – der Ausfallschritt darf den Körper nicht in einem Bild versetzen (0.25.0: bis 20 cm)
  const sprung = (fliess) => { const av = neu('Teddy', { fliess }); let alt = null, max = 0;
    lauf(av, 110, (t, i) => { const y = av.root.position.clone(); if (alt && i > 65) max = Math.max(max, y.distanceTo(alt)); alt = y; const kt = i < 70 ? 9 : (i - 70) / 60; return [sp({ kickT: kt, techT: kt, tech: i < 70 ? '' : 'vollspann' }), { ball: [1.3, 0.11, 0] }]; });
    return max * 100; };
  check('Schuss: Körperversatz je Bild', sprung(true), 0.5, 7, ' cm'); check('Gegenprobe ?fliess=0 springt', sprung(false), 10, 25, ' cm');
}
process.exit(report('Figuren Stufe 5', rows, 'figur5') ? 0 : 1);
