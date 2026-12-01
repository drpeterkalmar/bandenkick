# Tempo-Probe: wie lange braucht dieser Rechner für ein Foto der Fotorunde, und zeichnet er auf der Grafikkarte?
# Aufruf: python tests/grafik_tempo.py [quer|hoch|desktop] [tag|abend] [stufe 0-2]   (WEBGL=swiftshader = ohne Grafikkarte)
# Gibt eine JSON-Zeile aus: Zeichner (GPU-Name), Sekunden für Browserstart, Laden, SIM Sekunden Spielzeit, Foto, gesamt,
# und die Bilder pro Sekunde während der Spielzeit. Das Foto liegt in tests/shots/grafik/tempo_<geraet>_<licht>.png.
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'grafik'); os.makedirs(OUT, exist_ok=True)
a = sys.argv[1:] + [None] * 3
dev, licht, stufe = a[0] or 'quer', a[1] or 'abend', a[2] or '1'
SIM = float(os.environ.get('SIM', '6'))
with Server() as srv, sync_playwright() as pw:
    t0 = time.time()
    s = Session(pw, srv.base, dev)
    t1 = time.time()
    s.open('?nosw&nohelp&play&startprobe=0&seed=5&action=0&replay=0&q=%s&licht=%s' % (stufe, licht), timeout=600000)
    t2 = time.time()
    s.ev("__game.game.rules.phase = 'play'")
    f0 = s.ev("window.__game.frames")
    s.wait_sim(SIM, timeout=600000)
    t3 = time.time()
    f1 = s.ev("window.__game.frames")
    p = os.path.join(OUT, 'tempo_%s_%s.png' % (dev, licht))
    s.pg.screenshot(path=p, timeout=300000)
    t4 = time.time()
    r = lambda x: round(x, 1)
    print(json.dumps({'zeichner': s.gl, 'geraet': dev, 'licht': licht, 'stufe': stufe, 'browserstart_s': r(t1 - t0), 'laden_s': r(t2 - t1),
                      'spielzeit_%gs_dauert_s' % SIM: r(t3 - t2), 'bilder_pro_s': r((f1 - f0) / max(0.01, t3 - t2)), 'foto_s': r(t4 - t3),
                      'gesamt_s': r(t4 - t0), 'fehler': [e[:90] for e in s.errors[:3]], 'foto': os.path.relpath(p, ROOT)}, ensure_ascii=False), flush=True)
    s.close()
