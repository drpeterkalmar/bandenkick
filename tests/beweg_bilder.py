# Vorher/Nachher der Figurenbewegung (Peter 01.01.2027: „weniger steif und unbeweglich“): je Lage eine Zeile je Stufe (?beweg=0 zuerst), Spalten = Zeit
# Aufruf: WEBGL=swiftshader python3 tests/beweg_bilder.py <zielordner>
import testplatz
import sys, os, io
sys.path.insert(0, 'tests')
from util import *
from PIL import Image
Z = sys.argv[1]; os.makedirs(Z, exist_ok=True); NAMEN = ['Teddy', 'Pinguin']; STUFEN = (sys.argv[2] if len(sys.argv) > 2 else '0,1').split(',')
LAGEN = {'stehen': [dict(pose='stehen', blick=90, yaw=20, ball=4, t=2 + 0.9 * i) for i in range(6)],
         'laufen': [dict(pose='laufen', blick=90, yaw=35, ball=4, t=2 + 0.11 * i) for i in range(6)],
         'sprint': [dict(pose='sprint', blick=90, yaw=75, ball=4, t=2 + 0.08 * i) for i in range(6)],
         'kurve': [dict(pose='sprint', blick=90, yaw=20, kurve=2.5, t=2 + 0.1 * i) for i in range(6)],
         'schuss': [dict(pose='schuss', blick=90, yaw=60, nach=n, t=2) for n in (1, 5, 10, 16, 24, 34)]}
bilder = {}; errs = []
with Server() as srv, sync_playwright() as pw:
    b = pw.chromium.launch(args=ARGS)
    for w in range(len(STUFEN)):
        pg = b.new_page(viewport={'width': 420, 'height': 400}); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f"{srv.base}tools/kuscheltier_view.html?pose=stehen&spieler=4&beweg={STUFEN[w]}", timeout=600000); pg.wait_for_function('window.__ready === true', timeout=900000)
        for l, zeit in LAGEN.items():
            for i, o in enumerate(zeit):
                pg.evaluate('(o)=>{window.__zeige(o)}', {**o, 'namen': NAMEN, 'gap': 1.1, 'dist': 4.6}); bilder[l, w, i] = Image.open(io.BytesIO(pg.screenshot(timeout=400000))).convert('RGB')
        pg.close()
    b.close()
for l, zeit in LAGEN.items():
    c = Image.new('RGB', (420 * len(zeit), 400 * len(STUFEN)))
    for w in range(len(STUFEN)):
        for i in range(len(zeit)): c.paste(bilder[l, w, i], (420 * i, 400 * w))
    c.save(f'{Z}/{l}.png'); print(l, c.size)
print('FEHLER ' + str(errs[:3]) if errs else 'ALLE GRÜN'); sys.exit(1 if errs else 0)
