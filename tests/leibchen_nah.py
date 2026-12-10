# Wunsch 09.12.2026 T (Nacharbeit: Leibchen lang): Nahaufnahmen im Prüfstand tools/kuscheltier_view.html – Saum, Ärmel, Öffnung für den
# Schwanz und Rückennummer aus der Nähe, je Stand ein Seitenaufruf (s4 = Stufe 4 mit kurzem Leibchen, nur lokal; neu = Standard).
# Aufruf: WEBGL=swiftshader browser_lauf.sh 1500 <python mit playwright> -u tests/leibchen_nah.py s4 neu   → $OUT/<stand>_<bild>.png
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, ARGS, sync_playwright
ROOT = os.path.dirname(os.path.abspath(os.path.dirname(__file__)))
OUT = os.environ.get('OUT') or os.path.join(ROOT, 'tests', 'shots', 'leibchen'); os.makedirs(OUT, exist_ok=True)
STAENDE = {'alt': '&tierform=3', 's4': '&ordner=kuscheltiere_s4', 'neu': ''}
WAHL = [a for a in sys.argv[1:] if a in STAENDE] or ['s4', 'neu']
ORANGE, BLAU = ['Teddy', 'Fuchs', 'Katze', 'Loewe'], ['Hase', 'Panda', 'Elefant', 'Pinguin']
N2 = {'gap': 0.95, 'dist': 2.3, 'ty': 0.62, 'yaw': 0}
BILDER = [
    ('nah_vorn', dict(N2, pose='stehen', blick=90, namen=['Teddy', 'Fuchs'])),
    ('nah_seite', dict(N2, pose='stehen', blick=0, namen=['Teddy', 'Fuchs'])),
    ('nah_hinten', dict(N2, pose='stehen', blick=270, namen=['Teddy', 'Fuchs'])),
    ('nah_hinten_o', dict(pose='stehen', blick=270, yaw=0, gap=1.05, dist=4.3, ty=0.7, namen=ORANGE)),
    ('nah_hinten_b', dict(pose='stehen', blick=270, yaw=0, gap=1.05, dist=4.3, ty=0.7, namen=BLAU)),
    ('nah_lauf', dict(N2, pose='laufen', blick=0, yaw=20, dist=2.8, namen=['Teddy', 'Pinguin'])),
    ('nah_jubel', dict(N2, pose='jubel', blick=90, yaw=25, dist=2.8, ty=0.75, namen=['Teddy', 'Pinguin'])),
    ('nah_hecht', dict(pose='hecht', blick=90, yaw=0, gap=2.4, dist=4.2, ty=0.6, tormann=True, namen=['Teddy', 'Pinguin'])),
    ('nah_halten', dict(N2, pose='halten', blick=0, yaw=30, dist=2.8, tormann=True, namen=['Teddy', 'Pinguin'])),
    # Feinschliff 10.12.: von der Seite mit erhobenen Armen (Achsel, Ärmel, Schulter) und alle acht von vorn
    ('nah_seite_jubel', dict(N2, pose='jubel2', blick=0, yaw=0, dist=2.4, ty=0.8, namen=['Teddy', 'Pinguin'])),
    ('nah_vorn_o', dict(pose='stehen', blick=90, yaw=0, gap=1.05, dist=4.3, ty=0.7, namen=ORANGE)),
    ('nah_vorn_b', dict(pose='stehen', blick=90, yaw=0, gap=1.05, dist=4.3, ty=0.7, namen=BLAU)),
]
NUR = [a[9:].split(',') for a in sys.argv[1:] if a.startswith('--bilder=')]  # --bilder=nah_vorn,nah_hinten: nur diese
if NUR: BILDER = [b for b in BILDER if b[0] in NUR[0]]

def main():
    t0 = time.time(); errs = []
    with Server() as srv, sync_playwright() as pw:
        b = pw.chromium.launch(args=ARGS)
        pg = b.new_page(viewport={'width': 1000, 'height': 640})
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        for st in WAHL:
            pg.goto(f"{srv.base}tools/kuscheltier_view.html?spieler=4&pose=stehen{STAENDE[st]}", timeout=600000)
            pg.wait_for_function('window.__ready === true', timeout=900000)
            print(f'[{time.time() - t0:5.0f} s] {st}: geladen', flush=True)
            for name, o in BILDER:
                info = pg.evaluate('(o) => window.__zeige(o)', o)
                p = os.path.join(OUT, f'{st}_{name}.png'); pg.screenshot(path=p, timeout=240000)
                print(f'[{time.time() - t0:5.0f} s] FOTO {p} {json.dumps(info)}', flush=True)
        b.close()
    print('Seitenfehler:', errs or 0, flush=True)
    sys.exit(1 if errs else 0)

if __name__ == '__main__':
    main()
