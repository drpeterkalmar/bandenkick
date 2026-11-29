# n2 Verschönerung: Fotos der Kernereignisse hoch + quer – harter Schuss (Staub), Tor (Lichtring + Konfetti), Abpfiff mit Sieg
# (Feuerwerk, Ergebnis, Knopf „Neues Spiel“). Auch für den alten Stand (Ist-Rundgang): --wurzel /pfad/zum/alten/stand
# Aufruf: python3 tests/spass/werkzeug/schoen_bild.py <name> [--wurzel DIR] [--q "&schoen=0"]  → tests/shots/deko_raw/<name>/<form>_2x_*.png
import sys, os, json, time, argparse
sys.path.insert(0, 'tests')
from util import *
ap = argparse.ArgumentParser(); ap.add_argument('name'); ap.add_argument('--wurzel', default=ROOT); ap.add_argument('--q', default='')
A = ap.parse_args()
sub = os.path.join('deko_raw', A.name)
with Server(A.wurzel) as srv, sync_playwright() as pw:
    s = None
    for f in ['hoch', 'quer']:
        if s is None: s = Session(pw, srv.base, f)
        else: s.new_context(f)
        s.open(f'?seed=7&play&nohelp&licht=tag&replay=0{A.q}')
        s.pg.wait_for_function("!__game.deko || __game.deko.ready", timeout=90000)
        s.ev("__game.human(-1)") if s.ev("typeof __game.human") == 'function' else None
        s.frames(20)
        hx = s.ev("__game.game.cage.hx")
        # harter Schuss aus 8 m aufs Tor → Staub am Fuß, kurz danach Tor
        s.ev(f"(() => {{ const g = __game.game, k = g.players[g.rules.keeper[1]]; k.place({hx} - 2, 6, Math.PI); for (const p of g.players) if (p.team === 1 && p !== k) p.place(-4, -5, 0); return 1; }})()")
        s.ev(f"__game.kick({{from:[{hx} - 8, 0.12, 0.6], v:[26, 1.2, -0.4], w:[0,0,0]}})")
        s.frames(1); s.shot(f'{f}_20_schuss', sub)
        s.pg.wait_for_function("__game.game.rules.phase === 'goal'", timeout=20000)
        s.shot(f'{f}_21_tor_a', sub)
        s.frames(18); s.shot(f'{f}_21_tor_b', sub)
        # Abpfiff: Orange führt, Uhr ans Ende
        s.pg.wait_for_function("__game.game.rules.phase === 'play' || __game.game.rules.phase === 'kickoff'", timeout=30000)
        s.ev("(() => { const g = __game.game; g.score[0] = Math.max(g.score[0], 3); g.score[1] = 1; g.rules.clock = 2 * g.rules.halfLen - 0.05; g.rules.half = 2; g.rules.phase = 'play'; return 1; })()")
        s.frames(10); s.shot(f'{f}_22_sieg_a', sub)
        s.pg.wait_for_function("document.body.classList.contains('spielende') && !__game.replay().active", timeout=90000)
        s.frames(8); s.shot(f'{f}_22_sieg_b', sub)
        s.frames(8); s.shot(f'{f}_22_sieg_c', sub)
        print(f, s.ev("__game.game.score"), s.errors[:4])
    s.close()
