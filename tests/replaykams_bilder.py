# Peter 22.12.2026: wechselnde Kameras der Tor-Wiederholung – Fotos aus dem echten Spiel (Bots), je Tor Aufbau, Schuss, Einschlag, zweiter Blick.
# Aufruf: WEBGL=swiftshader python3 tests/replaykams_bilder.py [klein|kleinhoch|quer|hoch] [seed,seed,…]  → tests/shots/replaykams/<form>.jpg
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'replaykams'); os.makedirs(OUT, exist_ok=True)
FORM = sys.argv[1] if len(sys.argv) > 1 else 'klein'
SEEDS = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else [1, 2, 3, 4]
bilder = []
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, FORM)
    s.open('?nosw&nohelp&play&startprobe=0&q=0&seed=3&blitze=sanft')
    for seed in SEEDS:
        s.ev(f"__game.replayHold(null); __game.newGame({{bots: true, seed: {seed}}})")
        s.ev("__game.replayHold('aufbau', 0.5)"); s.ev("__game.simBis(400)")
        s.pg.wait_for_function("__game.replay().active", timeout=90000)
        for ph, fr in [('aufbau', 0.5), ('kontakt', 0.45), ('fancam', 0.35), ('nochmal', 0.6)]:
            s.ev(f"__game.replayHold('{ph}', {fr})")
            try: s.pg.wait_for_function("(() => { const r = __game.replay(); return !r.active || r.held; })()", timeout=90000)
            except Exception: print('nicht angehalten', seed, ph, flush=True); continue
            r = s.ev("__game.replay()")
            if not r['active']: print('zu Ende vor', ph, seed, flush=True); break
            s.frames(2)
            cam = r['kams'][r['segs'].index(ph)]
            p = os.path.join(OUT, f'{FORM}_s{seed}_{ph}.png'); s.pg.screenshot(path=p, timeout=180000)
            bilder.append((p, f'{seed} {ph}: {cam}')); print(seed, ph, cam, r['kams'], round(r['total'], 1), flush=True)
        s.ev("__game.replayHold(null); __game.replaySkip()"); s.frames(3)
    print('Seitenfehler:', s.errors, flush=True)
    s.close()
w = 300 if 'hoch' in FORM else 520
th = [Image.open(p).convert('RGB') for p, _ in bilder]; th = [t.resize((w, round(t.height * w / t.width))) for t in th]
h = th[0].height + 18; C = Image.new('RGB', (4 * w, ((len(th) + 3) // 4) * h)); d = ImageDraw.Draw(C)
for i, t in enumerate(th): C.paste(t, (i % 4 * w, i // 4 * h + 18)); d.text((i % 4 * w + 4, i // 4 * h + 3), bilder[i][1], fill='yellow')
C.save(os.path.join(OUT, FORM + '.jpg'), quality=86); print(os.path.join(OUT, FORM + '.jpg'))
