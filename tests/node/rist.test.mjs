// Peter 31.12.2026 („Innen und außenrist sind immer noch vertauscht“): Die gezeichnete Figur trifft mit dem Bein der Simulation und mit der
// richtigen Fußseite (Innenrist: Zehen nach außen, Außenrist: Zehen nach innen). Vor der Korrektur: 47 % falsches Bein, 41 % falsche Seite.
import './testplatz.mjs';
import { report } from './report.mjs';
process.env.BILD = '3';
const { messe } = await import('./rist_bild.mjs');
const r = messe(4), rows = [], A = r.filter((o) => !o.innen);
const check = (name, value, lo, hi, unit = '') => rows.push({ name, value, lo, hi, unit, target: null, ok: value >= lo && value <= hi, note: '' });
const pr = (a, f) => (100 * a.filter(f).length) / a.length;
check('Ballkontakte mit Innen-/Außenrist', r.length, 40, 1e9);
check('… davon Außenrist', A.length, 5, 1e9);
check('Figur schießt mit dem falschen Bein', pr(r, (o) => o.beinFalsch), 0, 1, '%');
check('Ball fliegt zur falschen Fußseite', pr(r, (o) => (o.innen ? o.aussen > 0.15 : o.aussen < -0.15)), 0, 8, '%');
check('Fuß zeigt die falsche oder keine klare Seite', pr(r, (o) => (o.innen ? o.zeh < 20 : o.zeh > -8)), 0, 8, '%');
process.exit(report('Rist im Bild: richtiges Bein, richtige Fußseite', rows) ? 0 : 1);
