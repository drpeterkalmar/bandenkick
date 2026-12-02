// Optik 3: neue Darstellung aus einem Guss, seit 0.15.0 der Standard (?optik=2 = Optik 2, ?optik=1 = Aussehen wie 0.14.1).
// Spiellogik (src/sim) bleibt unberührt; die Teile hängen sich an die fertige Szene. Ein Fehler in einem Teil legt das
// Spiel nicht lahm: er wird gemeldet (window.__errors) und der Teil bleibt aus.
import * as fell from './fell.js';
import * as kulisse from './kulisse.js';
import * as platz from './platz.js';
import { OPTIK3, STIL, optik3Flag } from './stil.js';
export { OPTIK3, STIL, optik3Flag };
const TEILE = { platz, kulisse, fell }; // Reihenfolge: erst Licht und Platz, dann Kulisse, dann Figuren
function ruf(ctx, was, ...a) {
  for (const [name, t] of Object.entries(TEILE)) {
    if (ctx.aus[name] || typeof t[was] !== 'function') continue;
    try { const r = t[was](ctx, ...a); if (was === 'bauen') ctx.teile[name] = r || {}; }
    catch (e) { ctx.aus[name] = String(e && e.stack || e); (globalThis.__errors || (globalThis.__errors = [])).push('optik3 ' + name + '.' + was + ': ' + (e && e.message || e)); if (globalThis.console) console.error('optik3', name, was, e); }
  }
}
// ?o3=-fell,-kulisse nimmt einzelne Teile weg (Vergleichsfotos)
export function optik3Bauen(ctx) {
  ctx.teile = {}; ctx.aus = {};
  const v = ctx.qs && ctx.qs.get ? ctx.qs.get('o3') : null;
  if (v) for (const x of v.split(',')) if (x.startsWith('-') && x.slice(1) in TEILE) ctx.aus[x.slice(1)] = 'abgeschaltet';
  ruf(ctx, 'bauen'); return ctx;
}
export function optik3Licht(ctx, modus) { ctx.modus = modus === 'abend' ? 'abend' : 'tag'; ruf(ctx, 'licht', ctx.modus); }
export function optik3Update(ctx, dt, info) { ruf(ctx, 'update', dt, info || {}); }
