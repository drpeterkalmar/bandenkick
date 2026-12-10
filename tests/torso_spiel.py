# Wunsch 09.12.2026 (Peter: „Und mach den torso der Spieler 50% kürzer“): Rauchtest und zwei Fotos im echten Spiel je Stand (ein
# Seitenaufruf je Stand): 4 gegen 4 (alle acht Tiere), Bots aus, alle acht nebeneinander auf der Mittellinie, Spiel angehalten, Kamera von
# vorn und von hinten (Rückennummern). Stände per argv: neu (Standard) und/oder alt (?tierform=3). 0 Seitenfehler verlangt.
# Aufruf: WEBGL=swiftshader browser_lauf.sh 1800 <python mit playwright> -u tests/torso_spiel.py neu alt   → tests/shots/torso/spiel_*.png
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'torso'); os.makedirs(OUT, exist_ok=True)
STAENDE = {'neu': '', 'alt': '&tierform=3'}
WAHL = [a for a in sys.argv[1:] if a in STAENDE] or ['neu', 'alt']

def main():
    t0 = time.time(); fehler = []
    with Server() as srv, sync_playwright() as pw:
        for st in WAHL:
            s = Session(pw, srv.base, 'quer'); s.pg.set_viewport_size({'width': 1280, 'height': 640})
            s.open('?nosw&nohelp&play&startprobe=0&zufallsteams=0&spieler=4' + STAENDE[st], timeout=900000)
            s.pg.wait_for_function('window.__game && __game.ready && __game.teams().length === 8', timeout=900000)
            print(f'[{time.time() - t0:5.0f} s] {st}: geladen', json.dumps(s.ev('__game.teams().map((t) => t.tier + " " + t.num)')), flush=True)
            s.ev("__game.newGame(); __game.game.rules.phase = 'play'; __game.bots(false)"); s.frames(2, timeout=900000)
            s.ev('(() => { const T = __game.teams(); T.forEach((t, k) => __game.placePlayer(-5.25 + k * 1.5, 0, Math.PI / 2, t.platz)); __game.placeBall(0, 0.11, -6); })()')
            s.frames(5, timeout=900000)
            s.ev('__game.freezeWhen("true")'); s.pg.wait_for_function('__game.frozen()', timeout=900000)
            for name, pos, look in (('vorn', [0, 1.5, 8.2], [0, 0.75, 0]), ('hinten', [0, 1.5, -8.2], [0, 0.75, 0])):
                s.ev(f'__game.cam({json.dumps(pos)}, {json.dumps(look)})'); s.frames(3, timeout=900000)
                p = os.path.join(OUT, f'spiel_{st}_{name}.png'); s.pg.screenshot(path=p, timeout=240000); print(f'[{time.time() - t0:5.0f} s] FOTO {p}', flush=True)
            e = [str(x)[:200] for x in (s.ev('window.__errors || []') or [])] + [x[:200] for x in s.errors]
            print(f'{st}: Seitenfehler {len(e)}', e[:5], flush=True); fehler += e
            s.close()
    sys.exit(1 if fehler else 0)

if __name__ == '__main__':
    main()
