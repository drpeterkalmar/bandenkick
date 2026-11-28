# Messung: wie lange ist das Bild nach dem Abpfiff (Highlights) schwarz? Spielt ein kurzes Spiel mit 2 Toren, tastet danach
# alle ~0,15 s die mittlere Helligkeit ab. Aufruf: python3 tests/spass/werkzeug/schwarz_probe.py ["&regler"]
import os, sys, time, io
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from util import Server, Session, sync_playwright, ARGS
from PIL import Image, ImageStat
for _a in ('--disable-gpu-vsync', '--disable-frame-rate-limit'):
    if _a not in ARGS: ARGS.append(_a)
Q = sys.argv[1] if len(sys.argv) > 1 else ''
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'hoch')
    s.open('?nosw&seed=7&q=1&play&nohelp&dauer=0.25' + Q)
    s.ev("__game.game.rules.phase = 'play'")
    for k in range(2):
        s.ev("__game.kick({from:[__game.game.cage.hx - 3, 0.3, 0.4], v:[16, 0.5, 0], w:[0,0,0]})")
        s.wait_sim(0.5, timeout=60000)
        t0 = time.time()
        while time.time() - t0 < 20 and (s.ev("__game.replay().active") or s.ev("__game.game.rules.phase") != 'play'): time.sleep(0.2)
    s.pg.wait_for_function("__game.game.rules.phase === 'end'", timeout=240000)
    werte = []; t0 = time.time()
    while time.time() - t0 < 30:
        b = s.pg.screenshot(type='jpeg', quality=50, scale='css')
        L = ImageStat.Stat(Image.open(io.BytesIO(b)).convert('L')).mean[0]
        werte.append((round(time.time() - t0, 2), round(L, 1), s.ev("__game.replay().active")))
    schwarz = [w for w in werte if w[1] < 12]
    # längste zusammenhängende Schwarz-Strecke
    best = cur = 0; last = None
    for t, L, a in werte:
        if L < 12: cur = cur + (t - last if last is not None and cur >= 0 else 0); best = max(best, cur)
        else: cur = 0
        last = t
    print('Proben', len(werte), 'schwarz', len(schwarz), 'längste Schwarz-Strecke s', round(best, 2))
    print([w for w in werte][:200])
    s.close()
