# Wunsch 09.12.2026 (Peter: „Und mach den torso der Spieler 50% kürzer“): Fotos der Kuscheltiere im Prüfstand tools/kuscheltier_view.html
# (echte Avatar-Klasse aus src/render/avatars.js mit Leibchen, Rückennummer, Tormann-Handschuhen, Ball wie im Spiel gezeichnet).
# Je Stand EIN Seitenaufruf, die Bilder über window.__zeige({...}) – gleiche Kamera für alle Stände (Größenvergleich ehrlich):
#   vorn / seite / hinten (Rückennummer): je Mannschaft vier Tiere nebeneinander (Orange: Teddy, Fuchs, Katze, Löwe; Blau: Hase, Panda,
#   Elefant, Pinguin); Posen für Teddy und Pinguin: Lauf, Schuss, Kopfball im Stand (Ball in Sim-Höhe 1,72 m), Kopfball in der Luft
#   (Ball 2,0 m), Jubel, Tormann beim Hechten, Tormann hält den Ball.
# Stände per argv (Standard: alt neu): alt = ?tierform=3 (Figuren bis 0.16.x), neu = Standard (Stufe 4), r055 = Vorrats-Satz
# (?ordner=kuscheltiere_r055), wort = erster wörtlicher Bau der Stufe 4 ohne Abspreizen (build --wort, nur lokal); Ausgabe tests/shots/torso/<stand>_<bild>.png, Kontaktbögen danach mit tests/torso_bogen.py (PIL).
# Aufruf (Server ohne Grafikkarte, über den Starter):
#   WEBGL=swiftshader browser_lauf.sh 2400 <python mit playwright> -u tests/torso_bilder.py alt neu
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, ARGS, sync_playwright
ROOT = os.path.dirname(os.path.abspath(os.path.dirname(__file__)))
OUT = os.environ.get('OUT') or os.path.join(ROOT, 'tests', 'shots', 'torso'); os.makedirs(OUT, exist_ok=True)
STAENDE = {'alt': '&tierform=3', 'neu': '', 'r055': '&ordner=kuscheltiere_r055', 'n16': '&ordner=kuscheltiere_n16', 'wort': '&ordner=kuscheltiere_wort&spreiz=0',
           's4': '&ordner=kuscheltiere_s4'}  # s4 = Stufe 4 mit kurzem Leibchen (build --s4kurz, nur lokal; Nacharbeit Leibchen)
WAHL = [a for a in sys.argv[1:] if a in STAENDE] or ['alt', 'neu']
ORANGE, BLAU = ['Teddy', 'Fuchs', 'Katze', 'Loewe'], ['Hase', 'Panda', 'Elefant', 'Pinguin']
PAAR = ['Teddy', 'Pinguin']
K4 = {'gap': 1.15, 'dist': 5.6, 'ty': 0.8, 'yaw': 0}     # vier Tiere nebeneinander
K2 = {'gap': 1.5, 'dist': 4.2, 'ty': 0.85}               # zwei Tiere, Posen
BILDER = []
for blick, name in ((90, 'vorn'), (0, 'seite'), (270, 'hinten')):
    for team, namen in (('orange', ORANGE), ('blau', BLAU)):
        BILDER.append((f'{name}_{team}', dict(K4, pose='stehen', blick=blick, namen=namen)))
BILDER += [
    ('lauf', dict(K2, pose='laufen', blick=0, yaw=20, namen=PAAR)),
    ('schuss', dict(K2, pose='schuss', blick=0, yaw=25, namen=PAAR)),
    ('kopfball', dict(K2, pose='kopfball', blick=0, yaw=15, ty=1.0, namen=PAAR)),
    ('kopf_luft', dict(K2, pose='kopf', blick=0, yaw=15, ty=1.15, dist=4.6, namen=PAAR)),
    ('jubel', dict(K2, pose='jubel', blick=90, yaw=25, namen=PAAR)),
    ('hecht', dict(K2, pose='hecht', blick=90, yaw=0, gap=2.4, dist=5.4, ty=0.7, tormann=True, namen=PAAR)),
    ('halten', dict(K2, pose='halten', blick=0, yaw=30, tormann=True, namen=PAAR)),
]

def main():
    t0 = time.time(); fails = []
    with Server() as srv, sync_playwright() as pw:
        b = pw.chromium.launch(args=ARGS)
        pg = b.new_page(viewport={'width': 1200, 'height': 640}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        for st in WAHL:
            url = f"{srv.base}tools/kuscheltier_view.html?spieler=4&pose=stehen{STAENDE[st]}"
            pg.goto(url, timeout=600000)
            pg.wait_for_function('window.__ready === true', timeout=900000)
            print(f'[{time.time() - t0:5.0f} s] {st}: geladen', flush=True)
            # Ziffernhöhe der Rückennummer als Anteil der Feldhöhe (Textur 64 × 96 wie avatars.js numberTexture0, Schrift dieses Browsers)
            print('ZIFFER', json.dumps(pg.evaluate('''() => Object.fromEntries([7, 10, 11].map((n) => { const c = document.createElement('canvas'), g = c.getContext('2d'), two = n > 9;
              g.font = `900 ${two ? 74 : 86}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; g.textBaseline = 'middle'; const m = g.measureText(String(n));
              return [n, +((m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 96).toFixed(3)]; }))''')), flush=True)
            for name, o in BILDER:
                info = pg.evaluate('(o) => window.__zeige(o)', o)
                p = os.path.join(OUT, f'{st}_{name}.png'); pg.screenshot(path=p, timeout=240000)
                print(f'[{time.time() - t0:5.0f} s] FOTO {p} {json.dumps(info)}', flush=True)
        b.close()
    print('Seitenfehler:', errs or 0, flush=True)
    sys.exit(1 if errs else 0)

if __name__ == '__main__':
    main()
