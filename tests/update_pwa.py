# Aktualisierung der App am Home-Bildschirm (Peter 22.12.): Zurückkehren holt die neue Version, neu geladen wird nur im Startmenü.
# Geprüft werden index.html und sw.js; statt des Spiels läuft ein Platzhalter mit denselben data-mode-Werten (schnell, ohne Grafikkarte).
# Aufruf: python3 tests/update_pwa.py [alter-git-stand]
import os, re, shutil, subprocess, sys, tempfile, threading, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import ROOT, ARGS, KLEIN_HOCH, Quiet, ThreadingHTTPServer, sync_playwright
fails = []
def ok(c, m):
    print(('  ✅ ' if c else '  ❌ ') + m, flush=True)
    if not c: fails.append(m)

TMP = tempfile.mkdtemp(prefix='bk_update_')
def stand(name, ref=None, nummer=None):
    z = os.path.join(TMP, name); os.makedirs(z)
    if ref: subprocess.run(f'git archive {ref} | tar -x -C {z}', shell=True, check=True, cwd=ROOT)
    else:
        for d in ('src', 'lib', 'css', 'icons', 'assets', 'tools'): shutil.copytree(os.path.join(ROOT, d), os.path.join(z, d))
        for f in ('index.html', 'manifest.webmanifest', 'package.json'): shutil.copy(os.path.join(ROOT, f), z)
    p = os.path.join(z, 'index.html'); s = open(p, encoding='utf-8').read()
    open(p, 'w', encoding='utf-8').write(s.replace("location.protocol === 'https:'", 'true'))  # localhost ist auch ohne https sicher
    open(os.path.join(z, 'src/main.js'), 'w').write("import './build.js'; window.setMode = (m) => { document.body.dataset.mode = m; }; setTimeout(() => setMode('menu'), 200);\n")
    if nummer:
        p = os.path.join(z, 'package.json'); s = open(p).read()
        open(p, 'w').write(re.sub(r'"version": "[^"]+"', f'"version": "{nummer}"', s, count=1))
    subprocess.run([sys.executable, 'tools/update_sw.py'], cwd=z, check=True, capture_output=True)
    return z

class H(Quiet):
    wurzel = None
    def translate_path(self, path):
        self.directory = H.wurzel
        return super().translate_path(path)

NR = "import('./src/build.js').then(m => m.VERSION)"
WACH = "document.dispatchEvent(new Event('visibilitychange'))"
def modus(pg): return pg.evaluate('document.body.dataset.mode')
def menue(pg): pg.wait_for_function("document.body.dataset.mode === 'menu'", timeout=90000)
def start(b, url, wurzel):
    H.wurzel = wurzel
    cx = b.new_context(**KLEIN_HOCH); pg = cx.new_page(); pg.goto(url); menue(pg)
    pg.evaluate('navigator.serviceWorker.ready.then(() => 1)')
    pg.reload(); menue(pg)  # zweiter Start: der Service-Worker bedient die Seite
    assert pg.evaluate('!!navigator.serviceWorker.controller')
    pg.wait_for_timeout(8000)  # die eigene Update-Suche des Browsers nach dem Start abwarten
    pg.evaluate('window.__marke = 1')
    return cx, pg
def neu(pg, s):
    try: pg.wait_for_function('!window.__marke', timeout=s * 1000); menue(pg); return True
    except Exception: return False
setze = lambda pg, m: pg.evaluate(f"setMode('{m}')")

try:
    v1, v2 = stand('v1'), stand('v2', nummer='9.9.9')
    v0 = stand('v0', ref=sys.argv[1]) if len(sys.argv) > 1 else None
    srv = ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_port}/'
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=ARGS)
        if v0:
            print('Alter Stand'); cx, pg = start(b, url, v0); H.wurzel = v1
            pg.evaluate(WACH); ok(not neu(pg, 15), 'Zurückkehren holt nichts (Fehler nachgestellt)')
            pg.goto(url); pg.evaluate('window.__marke = 1'); neu(pg, 30); menue(pg)
            ok(pg.evaluate(NR) == re.search(r'"version": "([^"]+)"', open(os.path.join(v1, 'package.json')).read()).group(1), f'ganz neu geöffnet: {pg.evaluate(NR)}'); cx.close()
        print('Startmenü'); cx, pg = start(b, url, v1)
        pg.evaluate(WACH); ok(not neu(pg, 6), 'nichts Neues: lädt nicht neu')
        H.wurzel = v2; pg.evaluate(WACH); ok(neu(pg, 40) and pg.evaluate(NR) == '9.9.9', f'Zurückkehren holt die neue Version ({pg.evaluate(NR)})'); cx.close()
        print('Im Spiel'); cx, pg = start(b, url, v1)
        setze(pg, 'play')
        H.wurzel = v2; pg.evaluate(WACH); ok(not neu(pg, 15) and modus(pg) == 'play', 'neue Version stört das Spiel nicht')
        setze(pg, 'pause'); ok(not neu(pg, 4), 'Pause lädt nicht neu, das Spiel bleibt')
        setze(pg, 'play'); ok(pg.evaluate('typeof window.bkSuchen') == 'function', 'Suche nach dem Abpfiff vorhanden')
        setze(pg, 'menu'); ok(neu(pg, 40) and pg.evaluate(NR) == '9.9.9', f'zurück im Startmenü: neue Version ({pg.evaluate(NR)})'); cx.close()
        print('Neues Spiel (Peter 26.12.)'); cx, pg = start(b, url, v1)
        setze(pg, 'play'); ok(pg.evaluate('window.bkNeu()') is False and not neu(pg, 3), 'nichts Neues: kein Neuladen')
        H.wurzel = v2; pg.evaluate('window.bkSuchen()'); ok(not neu(pg, 15), 'nach dem Abpfiff geholt, stört nicht')
        try: pg.evaluate('window.bkNeu()')
        except Exception: pass
        ok(neu(pg, 40) and pg.evaluate(NR) == '9.9.9' and pg.evaluate("sessionStorage.getItem('bk_weiter')") == '1', f'„Neues Spiel“ lädt die neue Version ({pg.evaluate(NR)})'); cx.close()
        b.close()
finally: shutil.rmtree(TMP, ignore_errors=True)
print('ALLES OK' if not fails else f'{len(fails)} Fehler'); sys.exit(bool(fails))
