// Doppelte Reglernamen in params.js überschreiben sich still (26.12.2026: ein zweites mitnahmeV änderte unbemerkt die Mitnahme von Laufpässen)
import './testplatz.mjs'; // läuft am Server im gedeckelten Testplatz
import { readFileSync } from 'node:fs';
const zeilen = readFileSync(new URL('../../src/sim/params.js', import.meta.url), 'utf8').split('\n');
let objekt = null, tiefe = 0, zaehl = {}; const doppelt = []; let n = 0;
for (let i = 0; i < zeilen.length; i++) {
  const z = zeilen[i].replace(/'(?:[^'\\]|\\.)*'/g, "''").replace(/\/\/.*$/, '');
  if (!objekt) { const m = /^(?:export )?const (\w+) = \{/.exec(z); if (!m) continue; objekt = m[1]; tiefe = 0; zaehl = {}; }
  let rest = z.replace(/^(?:export )?const \w+ = /, ' ');
  for (let k = 0; k < rest.length; k++) {
    const c = rest[k];
    if (c === '{' || c === '[' || c === '(') tiefe++; else if (c === '}' || c === ']' || c === ')') { tiefe--; if (!tiefe) { objekt = null; break; } }
    else if (tiefe === 1) { const m = /^(\w+):/.exec(rest.slice(k)); if (m && !/\w/.test(rest[k - 1] || ' ')) { n++; if (zaehl[m[1]]) doppelt.push(`${objekt}.${m[1]} (Zeile ${zaehl[m[1]]} und ${i + 1})`); zaehl[m[1]] = i + 1; k += m[0].length - 1; } }
  }
}
const gut = !doppelt.length && n > 300;
console.log(`${gut ? '✅' : '❌'} Kein Regler steht doppelt in params.js – ${n} Regler${doppelt.length ? ', doppelt: ' + doppelt.join(', ') : ''}`);
process.exit(gut ? 0 : 1);
