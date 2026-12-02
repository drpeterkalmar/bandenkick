# Live-Prüfung per Prüfsumme: jede Datei aus der Precache-Liste von sw.js (plus sw.js selbst) wird von der veröffentlichten
# Fassung geholt und mit der lokalen Datei verglichen. Eine fehlende Datei ließe die Installation des Service-Workers scheitern
# (installierte Apps blieben dann auf dem alten Stand). Aufruf: python3 tests/live_pruefsummen.py [URL]   Exit 1 bei Abweichung.
import hashlib, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = (sys.argv[1] if len(sys.argv) > 1 else 'https://drpeterkalmar.github.io/bandenkick/').rstrip('/') + '/'
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
liste = re.search(r'const ASSETS = \[(.*?)\];', sw, re.S).group(1)
dateien = ['sw.js'] + [('index.html' if f == './' else f) for f in re.findall(r"'([^']+)'", liste)]
dateien = sorted(set(dateien))
def hole(f):
    fehler = ''
    for versuch in range(3):
        try:
            r = urllib.request.urlopen(urllib.request.Request(URL + f + '?t=%d' % time.time(), headers={'User-Agent': 'bandenkick-live-check', 'Cache-Control': 'no-cache'}), timeout=40)
            return f, r.status, hashlib.sha256(r.read()).hexdigest()
        except Exception as e:
            fehler = str(e)[:80]; time.sleep(2)
    return f, fehler, None
with ThreadPoolExecutor(8) as ex: erg = list(ex.map(hole, dateien))
schlecht = []
for f, status, h in erg:
    lokal = hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()
    if status != 200 or h != lokal: schlecht.append('%s: HTTP %s, %s' % (f, status, 'Prüfsumme anders' if h and h != lokal else 'nicht geholt' if not h else 'gleich'))
ver = re.search(r"const VERSION = '(\w+)'", sw).group(1)
print('%s | Version %s | %d Dateien geprüft | %d abweichend' % (URL, ver, len(erg), len(schlecht)))
for x in schlecht[:20]: print('  ❌', x)
sys.exit(1 if schlecht else 0)
