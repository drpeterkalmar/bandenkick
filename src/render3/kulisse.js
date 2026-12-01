// Optik 3, Teil „kulisse“ – noch leer. Schnittstelle: bauen(ctx) einmal nach dem Aufbau der Szene, licht(ctx, modus) bei jedem
// Wechsel Tag/Abend (modus = 'tag' | 'abend'), update(ctx, dt, info) je Bild (info: cam, modus 'quer'|'hoch', inGame).
// ctx: { THREE, scene, renderer, kino, gcam, sun, sky, sunDir, field, deko, figs, quality, P, cage, game, qs, reduceMotion, teile }
import { OPTIK3, STIL } from './stil.js';
export function bauen(ctx) { return null; }
export function licht(ctx, modus) {}
export function update(ctx, dt, info) {}
