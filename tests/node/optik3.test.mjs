// Optik 3: Schalter, Stil-Vorgaben und Fehlertoleranz der Teile. node tests/node/optik3.test.mjs
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { OPTIK3, STIL, optik3Flag, optik3Bauen, optik3Licht, optik3Update } from '../../src/render3/index.js';
import { optikFlags, OPTIK_TEILE } from '../../src/render/optik.js';
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; else console.log('FEHLER', name, info); };
const qs = (s) => new URLSearchParams(s);
t('Standard (ohne Schalter): Optik 3 an', optik3Flag(qs('')) === true && OPTIK3.an === true);
t('?optik=2, ?optik=1 und ?optik=0: aus', !optik3Flag(qs('optik=2')) && !optik3Flag(qs('optik=1')) && !optik3Flag(qs('optik=0')) && OPTIK3.an === false);
t('?optik=-insel (Teile von Optik 2 einzeln aus): Optik 3 aus', !optik3Flag(qs('optik=-insel')) && !optik3Flag(qs('optik=-nah,-banden')));
t('ohne Deko: aus, auch ohne Schalter', optik3Flag(qs(''), false) === false);
t('?optik=3: an', optik3Flag(qs('optik=3')) === true && OPTIK3.an === true);
t('?optik=3 ohne Deko: aus', optik3Flag(qs('optik=3'), false) === false);
t('?optik=3 und der Standard lassen alle Teile von Optik 2 an', OPTIK_TEILE.every((k) => optikFlags(qs('optik=3'))[k] && optikFlags(qs(''))[k]));
for (const m of ['tag', 'abend']) {
  const s = STIL[m].sonne, L = Math.hypot(...s), h = Math.asin(s[1] / L) * 180 / Math.PI;
  t(m + ': Sonne vor der Quer-Kamera (z < 0) und nicht hinter der Hoch-Kamera (x > 0)', s[2] / L < -0.3 && s[0] / L > 0.2, s.join());
  t(m + ': Dunst beginnt hinter dem Käfig (≥ 20 m)', STIL[m].dunstAb >= 20 && STIL[m].dunstBis > STIL[m].dunstAb);
  if (m === 'tag') t('tag: Sonnenhöhe 25–40° (Schatten 1,2–2,1 Figurenhöhen)', h > 25 && h < 40, h);
}
const ctx = optik3Bauen({ qs: qs('o3=-fell'), figs: [] });
t('?o3=-fell schaltet nur das Fell ab', ctx.aus.fell === 'abgeschaltet' && !ctx.aus.platz && !ctx.aus.kulisse);
t('Licht und Update laufen ohne Szene nicht in einen Fehler, der das Spiel stoppt', (() => { try { optik3Licht(ctx, 'abend'); optik3Update(ctx, 0.016, {}); return ctx.modus === 'abend'; } catch (e) { return false; } })());
console.log(ok === n ? `ALLE GRÜN (${ok}/${n})` : `${n - ok} FEHLER von ${n}`); process.exit(ok === n ? 0 : 1);
