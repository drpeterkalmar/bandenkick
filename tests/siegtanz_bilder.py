# Peter 26.12.2026: „Die Gewinner könnten noch ein paar Siegestänze machen“ – echter Ablauf Abpfiff → Tanz, dann jeder Tanz mit 4 Zeitpunkten.
# Aufruf: WEBGL=swiftshader py tests/siegtanz_bilder.py ZIELORDNER [url-zusatz]   (NUR=quer|hoch, TANZ=salto,disco)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
from PIL import Image
ZIEL = sys.argv[1]; ZUSATZ = sys.argv[2] if len(sys.argv) > 2 else ''
os.makedirs(ZIEL, exist_ok=True)
F = {'quer': {'width': 844, 'height': 390}, 'hoch': {'width': 390, 'height': 844}}
T = os.environ.get('TANZ', 'hampelmann,disco,kasatschok,ententanz,welle,luftgitarre,salto,pirouette').split(',')
with sync_playwright() as pw, Server() as srv:
    for form in [os.environ['NUR']] if os.environ.get('NUR') else list(F):
        s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size(F[form])
        s.open('?nosw&nohelp&play&startprobe=0&seed=7&action=0&q=0&zuschauerSpar=190&licht=tag&autopilot=0' + ZUSATZ, timeout=300000)
        s.ev("()=>{const g=__game.game;g.score[0]=2;g.score[1]=1;const R=g.rules;R.phase='play';R.half=2;R.clock=2*R.halfLen-0.05;}")
        s.pg.wait_for_function("__game.tanz().t > 0.3", timeout=400000); print(form, 'Start', s.ev("JSON.stringify(__game.tanz())"), flush=True)
        p = os.path.join(ZIEL, form + '_x.png'); im = []
        for t in T:
            for z in [float(x) for x in os.environ.get('ZEIT', '0.75,1.3,1.75,2.6').split(',')]:
                s.ev("([t,z])=>{__game.freeze(false);__game.tanzZeit(z-0.12,t);}", [t, z])
                s.pg.wait_for_function(f"__game.tanz().t >= {z}", timeout=300000); s.ev("__game.freeze(true)"); s.frames(1, timeout=200000)
                s.pg.screenshot(path=p, timeout=180000); im.append(Image.open(p).convert('RGB').copy())
            print(form, t, s.ev("JSON.stringify(__game.tanz())"), flush=True)
        s.ev("()=>{__game.freeze(false);__game.tanzZeit(20);}")
        s.pg.wait_for_function("__game.tanz().hl === null", timeout=300000); print(form, 'nach Highlights', s.ev("JSON.stringify(__game.tanz())"))
        s.ev("document.body.classList.add('tordesspiels','spielende','tlknopf')"); s.pg.wait_for_timeout(1500); s.pg.screenshot(path=os.path.join(ZIEL, form + '_ende.png'), timeout=180000)
        s.ev("__game.newGame()"); s.frames(3, timeout=200000); print(form, 'neues Spiel', s.ev("JSON.stringify([__game.tanz(), !!__game.gcam.override])"))
        w, h = im[0].size; k = 4 if form == 'quer' else 8; B = Image.new('RGB', (w * k, h * -(-len(im) // k)))
        for i, x in enumerate(im): B.paste(x, (w * (i % k), h * (i // k)))
        B.resize((B.width * 2 // 3, B.height * 2 // 3)).save(os.path.join(ZIEL, form + '.jpg'), quality=88); im[0].save(os.path.join(ZIEL, form + '_1.png')); print(form, 'Fehler', s.errors[:3], flush=True); s.close()
