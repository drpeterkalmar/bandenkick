# Baut eine Probe-Fassung für einen eigenen GitHub-Pages-Ordner: nur die Spieldateien, ohne Service-Worker.
# Warum ohne: Probe und Live-Spiel liegen auf derselben Herkunft (drpeterkalmar.github.io); beide Service-Worker würden
# sich gegenseitig die Caches „bandenkick-…“ löschen, und das installierte Live-Spiel verlöre seinen Offline-Stand.
# Aufruf: python3 tools/probe_bauen.py <zielordner> [kennung] [optik]   (optik = 3: die Probe startet ohne Schalter in Optik 3, ?optik=2 zeigt den Vergleich)
import os, sys, shutil, hashlib, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ziel = os.path.abspath(sys.argv[1]); kennung = sys.argv[2] if len(sys.argv) > 2 else 'probe'
for n in os.listdir(ziel) if os.path.isdir(ziel) else []:
    if n in ('.git', 'README.md'): continue   # die Lies-mich-Datei des Probe-Repos bleibt
    p = os.path.join(ziel, n)
    shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(ziel, exist_ok=True)
for d in ('src', 'lib', 'css', 'icons', 'assets'):
    shutil.copytree(os.path.join(ROOT, d), os.path.join(ziel, d))
shutil.copy(os.path.join(ROOT, 'LICENSES.md'), ziel); shutil.copy(os.path.join(ROOT, 'LICENSE'), ziel)
h = hashlib.sha256()
for dp, dn, fn in sorted(os.walk(ziel)):
    dn.sort()
    if '.git' in dp.split(os.sep): continue
    for f in sorted(fn):
        if f == 'build.js': continue
        h.update(open(os.path.join(dp, f), 'rb').read())
ver = kennung + '-' + h.hexdigest()[:8]
open(os.path.join(ziel, 'src', 'build.js'), 'w', encoding='utf-8').write("export const BUILD = '%s';\n" % ver)
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
a = "if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search) && location.protocol === 'https:') {"
assert s.count(a) == 1, 'Service-Worker-Zeile in index.html nicht gefunden'
s = s.replace(a, "if (false) { // Probe-Fassung: kein Service-Worker (siehe tools/probe_bauen.py)")
s = re.sub(r'\s*<link rel="manifest"[^>]*>', '', s)   # nicht als zweite App installierbar
if len(sys.argv) > 3 and sys.argv[3].isdigit():   # Standard-Optik der Probe: Schalter in die Adresse setzen, bevor das Spiel sie liest
    k = '<script>if (!/[?&]optik=/.test(location.search)) history.replaceState(null, "", location.pathname + (location.search ? location.search + "&" : "?") + "optik=%s" + location.hash);</script>' % sys.argv[3]
    assert s.count('<head>') == 1; s = s.replace('<head>', '<head>\n' + k)
open(os.path.join(ziel, 'index.html'), 'w', encoding='utf-8').write(s)
open(os.path.join(ziel, '.nojekyll'), 'w').write('')
n = sum(len(fn) for dp, dn, fn in os.walk(ziel) if '.git' not in dp.split(os.sep))
gr = sum(os.path.getsize(os.path.join(dp, f)) for dp, dn, fn in os.walk(ziel) if '.git' not in dp.split(os.sep) for f in fn)
print('Probe', ver, '→', ziel, '|', n, 'Dateien,', round(gr / 1e6, 1), 'MB')
