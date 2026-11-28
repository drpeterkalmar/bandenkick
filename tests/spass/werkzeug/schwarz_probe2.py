# Wie lange deckt die schwarze Abblende (.fe-fade) nach Clips das Bild ab? In-Page-Messung je Bild (rAF), kein Screenshot.
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from util import Server, Session, sync_playwright, ARGS
for _a in ('--disable-gpu-vsync', '--disable-frame-rate-limit'):
    if _a not in ARGS: ARGS.append(_a)
Q = sys.argv[1] if len(sys.argv) > 1 else ''
MESS = """(() => { window.__fd = []; const f = document.querySelector('.fe-fade'), fe = document.querySelector('.fe'), rpl = document.getElementById('replay');
  const lauf = () => { const sichtbar = fe && getComputedStyle(fe).display !== 'none' && getComputedStyle(rpl).display !== 'none' && getComputedStyle(rpl).visibility !== 'hidden';
    const op = f ? +getComputedStyle(f).opacity : 0; __fd.push([performance.now() / 1000, sichtbar && op > 0.85 ? 1 : 0, __game.replay().active ? 1 : 0, op]); requestAnimationFrame(lauf); }; lauf(); })()"""
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'hoch')
    s.open('?nosw&seed=7&q=1&play&nohelp&dauer=0.25' + Q)
    s.ev("__game.game.rules.phase = 'play'")
    for k in range(2):
        s.ev("__game.kick({from:[__game.game.cage.hx - 3, 0.3, 0.4], v:[16, 0.5, 0], w:[0,0,0]})")
        s.wait_sim(0.5, timeout=60000)
        t0 = time.time()
        while time.time() - t0 < 20 and (s.ev("__game.replay().active") or s.ev("__game.game.rules.phase") != 'play'): time.sleep(0.2)
    s.ev(MESS)
    s.pg.wait_for_function("__game.game.rules.phase === 'end'", timeout=240000)
    time.sleep(30)
    fd = s.ev("__fd")
    runs = []; start = None
    for t, schw, akt, op in fd:
        if schw and start is None: start = (t, akt)
        if not schw and start is not None: runs.append((round(t - start[0], 2), start[1], akt)); start = None
    if start: runs.append((round(fd[-1][0] - start[0], 2), start[1], 'bis Ende'))
    print('Bilder', len(fd), 'Schwarz-Strecken (Dauer s, Clip aktiv am Anfang, am Ende):', runs)
    print('fe-fade Deckkraft letzte Probe', fd[-1])
    s.close()
