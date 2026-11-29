# n2: Fotos der Sonderregeln im Spiel (hoch + quer): Bonus-Stern, Goldener Ball mit Regel-Zeile, Regel-Karte (Banner).
# Aufruf: python3 tests/spass/werkzeug/sonder_bild.py [url-zusatz]  → tests/shots/n2/sonder_<form>_<n>.png
import sys, os, json
sys.path.insert(0, 'tests')
from util import *
extra = sys.argv[1] if len(sys.argv) > 1 else ''
with Server() as srv, sync_playwright() as pw:
    s = None
    for f in ['hoch', 'quer']:
        if s is None: s = Session(pw, srv.base, f)
        else: s.new_context(f)
        s.open(f'?seed=7&play&nohelp&licht=tag{extra}')
        s.pg.wait_for_function("window.__game && window.__game.ready", timeout=60000)
        s.frames(10)
        # Stern sofort: Spielzeit auf 24,9 s
        s.ev("(() => { const g = __game.game; g.rules.clock = 24.9; return 1; })()")
        s.frames(40)
        info = s.ev("(() => { const g = __game.game; return g.sonder ? g.sonder.view() : null; })()")
        s.shot(f'sonder_{f}_1_stern', 'n2')
        s.ev("(() => { const g = __game.game; g.rules.clock = 59.95; return 1; })()")
        s.frames(25)
        s.shot(f'sonder_{f}_2_karte', 'n2')
        s.frames(200)
        s.shot(f'sonder_{f}_3_goldball', 'n2')
        print(f, json.dumps(info), s.errors[:4])
    s.close()
