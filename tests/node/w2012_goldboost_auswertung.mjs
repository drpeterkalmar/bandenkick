// W2012: Auswertung der Szenario-Probe (w2012_goldboost_probe.mjs) – JSON-Zeilen je Lauf → Tabelle je Stand/Art/Variante.
// Aufruf: node tests/node/w2012_goldboost_auswertung.mjs <datei.jsonl> [...]
import { readFileSync } from 'node:fs';
const L = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((z) => JSON.parse(z)));
const grp = new Map();
for (const r of L) { const k = `${r.st.join(':')} ${r.art} ${r.variante}${r.extra ? ' ' + r.extra : ''}`; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(r); }
const pc = (a, f) => (100 * a.filter(f).length / a.length).toFixed(1).padStart(5) + ' %';
console.log('Stand  Art     Variante  n    ≤1 Tor   Ausgl.   Führung  Tore B-Team Ø  Gegentore Ø  Wechsel(Läufe)  Gleichstand-Ticks  faults');
for (const [k, a] of [...grp].sort()) {
  const seeds = new Set(a.map((r) => r.seed)).size;
  const tor = (r, t) => r.tore.filter((x) => x.team === t).length;
  console.log(k.padEnd(34), String(a.length).padStart(4), `(${seeds} Seeds)`, pc(a, (r) => r.heran), pc(a, (r) => r.ausgleich), pc(a, (r) => r.fuehrung),
    (a.reduce((s, r) => s + tor(r, 0), 0) / a.length).toFixed(2).padStart(6), (a.reduce((s, r) => s + tor(r, 1), 0) / a.length).toFixed(2).padStart(8),
    String(a.filter((r) => r.wechsel > 0).length).padStart(8), String(a.reduce((s, r) => s + r.gleichAktiv + r.ohneGold, 0)).padStart(10), a.reduce((s, r) => s + r.faults, 0));
}
