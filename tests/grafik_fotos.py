# Grafik-Fotos für den Bildprüfer: dieselbe Spielszene (fester Seed, Bots spielen) je Gerät/Stufe/Licht.
# Aufruf: python tests/grafik_fotos.py name:geraet:query [name:geraet:query …]   → tests/shots/grafik/<name>.png
#   geraet = quer | hoch | desktop; query = zusätzliche URL-Schalter ohne führendes &, z. B. "q=1&licht=abend"
#   BASE=https://… (veröffentlichte Fassung statt lokaler Dateien), PRE_JS='…' (JavaScript vor dem Foto, z. B. feste Kamera), SIM=6 (Sekunden Spielzeit vor dem Foto), WEBGL=swiftshader auf Rechnern ohne GPU (ein Foto dauert dort Minuten)
import os, sys, time, json, contextlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'grafik'); os.makedirs(OUT, exist_ok=True)
SIM = float(os.environ.get('SIM', '6'))
jobs = [a.split(':', 2) for a in sys.argv[1:]]
BASE = os.environ.get('BASE')   # z. B. der Probelink: fotografiert die veröffentlichte Fassung statt der lokalen Dateien
with (contextlib.nullcontext() if BASE else Server()) as srv, sync_playwright() as pw:
    s = None
    for name, dev, q in jobs:
        t0 = time.time()
        if s is None: s = Session(pw, BASE or srv.base, dev)
        else: s.new_context(dev)
        try:
            s.open('?nosw&nohelp&play&startprobe=0&seed=5&action=0&replay=0' + ('&' + q if q else ''), timeout=240000)
            s.ev("__game.game.rules.phase = 'play'")
            s.wait_sim(SIM, timeout=400000)
            if os.environ.get('PRE_JS'): s.ev(os.environ['PRE_JS']); s.frames(4, timeout=240000)   # z. B. feste Kamera für eine Nahaufnahme
            p = os.path.join(OUT, name + '.png')
            s.pg.screenshot(path=p, timeout=240000)
            d = s.ev("(() => { const d = __game.debug ? __game.debug() : (__game.info ? __game.info() : null); return d ? { quality: d.quality, shadows: d.shadows, size: d.size, dpr: d.dpr, kino: d.kino && { name: d.kino.name, stages: d.kino.stages, licht: d.kino.licht, scale: d.kino.scale } } : null; })()")
            o3 = s.ev("(() => { const o = window.__game && __game.o3; return { o3: o ? { aus: o.aus, teile: Object.keys(o.teile || {}), blumen: o.teile && o.teile.kulisse ? o.teile.kulisse.anzahl : null } : null, fehler: (window.__errors || []).slice(0, 4) }; })()")
            print(name, 'ok %.0f s' % (time.time() - t0), json.dumps(o3, ensure_ascii=False)[:500], json.dumps(d, ensure_ascii=False)[:300], [e[:160] for e in s.errors[:3]], flush=True)
        except Exception as e:
            print(name, 'FEHLER %.0f s' % (time.time() - t0), str(e).split('\n')[0][:160], [x[:90] for x in s.errors[:3]], flush=True)
    if s: s.close()
