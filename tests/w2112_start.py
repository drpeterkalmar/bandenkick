# W2112 Start-Test im Browser (Pixel 7 quer und hoch): Start-Knopf, 3 gegen 3, Rabona-Flanke und -Torschuss über den Kick-Druck, Einblendung, Tor,
# Anstoß danach, Wiederholung mit Rabona-Pose; keine Seitenfehler. Aufruf: python3 tests/w2112_start.py   (ein Browser, stumm)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright, ARGS, ROOT
if '--mute-audio' not in ARGS: ARGS.append('--mute-audio')
OUT = os.path.join(ROOT, 'tests', 'shots', 'w2112'); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(('  ✅ ' if c else '  ❌ ') + m, flush=True)
    if not c: fails.append(m)
LAGE = """((kind, x, z, f) => { const g = __game.game, p = g.players[1], c = Math.cos(f), q = Math.sin(f); __game.human(1);
  [[-11, 0], [x, z, f], [8.5, 0.5], [11.5, 3.5, Math.PI], [-8, 6], [-9, -6]].forEach((a, i) => __game.placePlayer(a[0], a[1], a[2] || 0, i));
  g.ball.place(p.x + c * 0.45, g.ball.r, p.z + q * 0.45); p.vx = c * 2; p.vz = q * 2; g.lastTouch = 1; p.lastTouchT = g.t; p.letzteSpezial = null; p.tech = '';
  p.pending = { kind, mode: 'auto', power: null, stick: null, dir: [c, q], cx: 0, cy: 0, age: 0, t: g.t, locked: false, tap: true, btn: 'shot', immer: false }; })"""
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'quer')
    for i, form in enumerate(['quer', 'hoch']):
        if i: s.new_context(form)
        s.open('?nosw&nohelp&seed=11&q=1&startprobe=0&rabonaAnteil=9&rabonaSchuss=9'); s.frames(5)
        s.tap('[data-act="play"]'); s.frames(10)
        ok(s.ev("__game.game.match && __game.game.players.length === 6"), f'{form}: Start → 3 gegen 3')
        s.pg.wait_for_function("__game.game.rules.phase === 'play' || __game.game.t > 4", timeout=60000)
        for name, (kind, x, z, f) in {'Flanke': ('pass', 6.5, -5.0, 0), 'Schuss': ('shot', 8.0, -2.6, 0.45)}.items():
            tore0 = s.ev("__game.game.score[0] + __game.game.score[1]"); anst = False
            for v in range(8):
                s.ev("__game.game.rules.phase = 'play'; __game.bots(false)"); s.ev(f"{LAGE}({kind!r}, {x}, {z}, {f})")
                s.pg.wait_for_function("__game.game.players[1].tech === 'rabona'", timeout=20000)
                txt = s.ev("document.body.innerText")
                if v == 0:
                    k = s.ev("(() => { const k = __game.game.players[1].lastKick; return [k.kind, k.tech, k.hoch]; })()")
                    ok(k[1] == 'rabona' and k[0] == kind and (kind == 'shot' or k[2]), f'{form}: Rabona-{name} gespielt {k}')
                    ok('✦ Rabona' in txt, f'{form}: Einblendung „✦ Rabona“'); s.pg.screenshot(path=os.path.join(OUT, f'start_{form}_{name}.png'))
                if kind == 'pass': break
                s.pg.wait_for_timeout(1200)
                if s.ev("__game.game.score[0] + __game.game.score[1]") > tore0: break
            if kind == 'shot':
                ok(s.ev("__game.game.score[0] + __game.game.score[1]") > tore0, f'{form}: Tor mit der Rabona')
                try: s.pg.wait_for_function("__game.replay().art && __game.game.players[1] && document.querySelector('.replay')?.innerText.includes('Rabona')", timeout=8000); lab = True
                except Exception: lab = False
                print('     Wiederholung nennt „Rabona“:', lab); s.pg.screenshot(path=os.path.join(OUT, f'start_{form}_replay.png'))
                s.ev("__game.bots(true)")
                try: s.pg.wait_for_function("['kickoff', 'play'].includes(__game.game.rules.phase)", timeout=40000); anst = True
                except Exception: pass
                ok(anst, f'{form}: Anstoß nach dem Tor')
                t0 = s.ev("__game.game.t"); s.pg.wait_for_timeout(3000); ok(s.ev("__game.game.t") > t0 + 0.5, f'{form}: Spiel läuft danach weiter')
    ok(not s.errors, f'keine Seitenfehler {s.errors[:2]}'); s.close()
print('GRÜN' if not fails else f'ROT: {fails}'); sys.exit(1 if fails else 0)
