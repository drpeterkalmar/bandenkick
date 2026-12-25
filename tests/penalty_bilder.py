# Peter 26.12.2026: „Beim Penalty Schießen verdeckt die Anzeige das Spielfeld, zusätzlich sollte ein Treffer auch golden Ball
# Explosionen verursachen“ – Bilder quer und hoch: Anlauf, vor dem Tor, Treffer (mehrere Zeitpunkte), nächster Versuch, Schluss.
# Aufruf: WEBGL=swiftshader py tests/penalty_bilder.py ZIELORDNER [url-zusatz]   (NUR=quer|hoch, KURZ=1 = nur Anzeige)
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
from PIL import Image
ZIEL = sys.argv[1]; ZUSATZ = sys.argv[2] if len(sys.argv) > 2 else ''
os.makedirs(ZIEL, exist_ok=True)
F = {'quer': {'width': 844, 'height': 390}, 'hoch': {'width': 390, 'height': 844}}
KURZ = os.environ.get('KURZ') == '1'
BED = [('anlauf', "g.rules.pen.v && g.rules.pen.v.phase === 'frei' && g.rules.pen.v.tFrei > 0.5"),
       ('vortor', "g.rules.pen.v && g.rules.pen.v.phase === 'frei' && Math.abs(g.ball.p.x) > 7")]
TOR = "g.rules.pen.phase === 'pause' && g.rules.pen.v.ende.tor && g.rules.pen.phaseT > %s"
with sync_playwright() as pw, Server() as srv:
    for form in [os.environ['NUR']] if os.environ.get('NUR') else list(F):
        s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size(F[form])
        s.open('?nosw&nohelp&play&startprobe=0&seed=7&action=0&q=0&zuschauerSpar=190&licht=tag&autopilot=0&penaltytest=1' + ZUSATZ, timeout=300000)
        s.ev("__game.human(-1)"); bilder = []
        def bild(name, bed):
            s.ev(f"__game.freezeWhen({json.dumps(bed)})"); s.ev("__game.freeze(false)")
            s.pg.wait_for_function("__game.frozen()", timeout=400000); s.frames(2, timeout=200000)
            p = os.path.join(ZIEL, f'{form}_{name}.png'); s.pg.screenshot(path=p, timeout=180000); bilder.append(p)
            print(form, name, s.ev("JSON.stringify({w: __game.wucht, tore: __game.game.rules.pen.tore, n: __game.game.rules.pen.versuche.length, kasten: (() => { const e = document.getElementById('penalty'), r = e && e.getBoundingClientRect(); return r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; })()})"), flush=True)
        for n, b in BED: bild(n, b)
        if not KURZ:
            for z in (0.15, 0.6, 1.2, 2.4): bild(f'tor{z}', TOR % z if z < 1.5 else f"(g.rules.pen.phase === 'pause' && g.rules.pen.phaseT > {z}) || g.rules.pen.phase === 'ende' || (g.rules.pen.phase === 'versuch' && g.rules.pen.v.t < 0.5)")
            bild('danach', "g.rules.phase === 'end' || (g.rules.pen.phase === 'versuch' && g.rules.pen.v.phase === 'ansage' && g.rules.pen.v.t > 0.4)")
            bild('schluss', "g.rules.phase === 'end'")
        im = [Image.open(b).convert('RGB') for b in bilder]; w, h = im[0].size; k = 3 if form == 'quer' else 4
        T = Image.new('RGB', (w * k, h * -(-len(im) // k)))
        for i, x in enumerate(im): T.paste(x, (w * (i % k), h * (i // k)))
        T.save(os.path.join(ZIEL, f'{form}.png')); print(form, 'Fehler', (s.ev("window.__errors || []") or [])[:3], s.errors[:3], flush=True)
        s.close()
