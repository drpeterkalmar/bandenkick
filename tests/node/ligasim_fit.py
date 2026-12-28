# Passt die Trefferraten der Siegchance an echte Computerspiele an (Peter 28.12.2026).
# Aufruf: ligasim_fit.py <grund.jsonl> [--schreiben]   (Zeilen aus ligasim_probe.mjs; --schreiben trägt die Zahlen in src/karriere/chance.js ein)
# Modell: ln(Treffer je Spiel) = Zeile[eigene Stufe] + Spalte[Stufe des Gegners] + q·(eigene−2)·(Gegner−2), Poisson-Schätzung durch abwechselndes
# Skalieren. Danach Faktoren für 3 gegen 3, Stile und Stadien; kleine Stichproben zählen gedämpft (Vorwissen: Streuung 0,12 um 0).
import json, sys, math, os, re, collections
X = [json.loads(l) for l in open(sys.argv[1])]
treffer = lambda x, t: sum(1 for g in x['tl'] if g[1] == t)
stufe = lambda x: round((x['wert'] - 20) / 20)
normal = lambda x: x['stadion'] == 'park' and x['eigen'] == x['stil'] == 'ausgewogen'
R5 = range(5)

def fit(t):
    n, s = collections.Counter(), collections.Counter()
    for x in X:
        if x['pro'] == 4 and normal(x): k = (stufe(x), x['stufe']); n[k] += 1; s[k] += treffer(x, t)
    a, b, q = [1.0] * 5, [1.0] * 5, 0.0
    for _ in range(3000):
        w = lambda i, j: math.exp(q * (i - 2) * (j - 2))
        for i in R5: a[i] = sum(s[i, j] for j in R5) / sum(n[i, j] * b[j] * w(i, j) for j in R5)
        for j in R5: b[j] = sum(s[i, j] for i in R5) / sum(n[i, j] * a[i] * w(i, j) for i in R5)
        m = math.exp(sum(map(math.log, b)) / 5); b = [v / m for v in b]; a = [v * m for v in a]
        mu = {(i, j): n[i, j] * a[i] * b[j] * w(i, j) for i in R5 for j in R5}
        q += 0.5 * sum((i - 2) * (j - 2) * (s[i, j] - mu[i, j]) for i in R5 for j in R5) / sum(((i - 2) * (j - 2)) ** 2 * mu[i, j] for i in R5 for j in R5)
    chi = sum((s[k] - mu[k]) ** 2 / mu[k] for k in mu)
    print(f'Team {t}: q {q:+.3f}, chi² {chi:.1f} bei 15 Freiheitsgraden (gemessen / Modell)')
    for i in R5: print('   ', ' '.join(f'{s[i, j] / n[i, j]:5.2f}/{mu[i, j] / n[i, j]:5.2f}' for j in R5))
    return {'eigen': [round(math.log(v), 3) for v in a], 'gegner': [round(math.log(v), 3) for v in b], 'q': round(q, 3)}

F = [fit(0), fit(1)]
soll = lambda x, t: math.exp(F[t]['eigen'][stufe(x)] + F[t]['gegner'][x['stufe']] + F[t]['q'] * (stufe(x) - 2) * (x['stufe'] - 2))
def faktor(name, wahl, daempfen=True):
    g = [x for x in X if wahl(x)]; aus = []
    for t in (0, 1):
        ist = sum(treffer(x, t) for x in g); f, se = math.log(ist / sum(soll(x, t) for x in g)), 1 / math.sqrt(ist)
        aus.append(round(f * (0.12 ** 2 / (0.12 ** 2 + se ** 2) if daempfen else 1), 3)); print(f'  {name:22s} Team {t} n={len(g)}: {f:+.2f} ± {se:.2f}')
    return aus
Z = {'raten': F, 'drei': faktor('3 gegen 3', lambda x: x['pro'] == 3, False),
     'stil': {st: faktor('Gegner ' + st, lambda x: x['pro'] == 4 and x['stil'] == st) for st in ('konter', 'tikitaka', 'gegenpressing', 'riegel', 'bande')},
     'eigenerStil': {st: faktor('eigen ' + st, lambda x: x['pro'] == 4 and x['eigen'] == st) for st in ('tikitaka', 'gegenpressing', 'riegel')},
     'stadion': {st: faktor('Stadion ' + st, lambda x: x['stadion'] == st) for st in ('riff', 'mars', 'eis', 'wueste')}}
if '--schreiben' in sys.argv:
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/karriere/chance.js'); s = open(p, encoding='utf-8').read()
    js = 'export const M = {\n' + ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in Z.items()) + '};'
    s, n = re.subn(r'export const M = \{\n.*?\n\};', lambda _: js, s, count=1, flags=re.S); assert n == 1
    open(p, 'w', encoding='utf-8', newline='\n').write(s); print('eingetragen')
