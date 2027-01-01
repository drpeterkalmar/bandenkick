# Peter 01.01.2027: „mach das Publikum besser es sieht von oben scherenschnittartig aus“ – gleiche Szene alt (?zuschauerOben=0) und neu,
# Spielkamera quer und hoch, dazu nah von vorn, schräg und steil von oben. Aufruf: WEBGL=swiftshader py tests/publikum_bilder.py ZIELORDNER
import os, sys, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
from PIL import Image
ZIEL = sys.argv[1]; os.makedirs(ZIEL, exist_ok=True); rot = []
NAH = {'vorn': (1.3, 5.0), 'schraeg': (4.0, 5.0), 'steil': (7.0, 4.0)}   # Kamerahöhe, Abstand (m)
with sync_playwright() as pw, Server() as srv:
    for name, zus in [('alt', '&zuschauerOben=0'), ('neu', '')]:
        for form, dev in [('quer', 'klein'), ('hoch', 'kleinhoch')]:
            s = Session(pw, srv.base, dev)
            s.open('?nosw&nohelp&play&startprobe=0&seed=7&action=0&q=1&licht=tag&autopilot=0' + zus, timeout=400000)
            s.pg.wait_for_function("__game.deko && __game.deko.fans", timeout=400000); s.ev("()=>{const h=document.getElementById('hud');if(h)h.style.visibility='hidden'}")
            s.frames(8, timeout=100000); s.ev("__game.freeze(true)"); s.frames(1, timeout=100000)
            s.pg.screenshot(path=f'{ZIEL}/{name}_{form}.png', timeout=300000)
            if form == 'quer':
                print(name, 'Atlas', s.ev("(()=>{const a=__game.deko.atlas;return [a.W,a.H,a.cols,a.rows]})()"), 'Zeiten', s.ev("JSON.stringify(__game.deko.timing)"), flush=True)
                img = s.ev("__game.deko.debugImages(__game.renderer)")
                for k, v in img.items():
                    if 'usch' in k or 'fan' in k.lower(): open(f'{ZIEL}/{name}_atlas.png', 'wb').write(base64.b64decode(v.split(',')[1]))
                for a, (h, d) in NAH.items():
                    s.ev("""([h,d])=>{const G=__game,P=G.deko.plaetze,f=P.filter((p)=>p.z<0),m=f[f.length>>1],l=Math.hypot(m.x,m.z)||1;
                      G.gcam.override={pos:[m.x-m.x/l*d,(m.y||0)+h,m.z-m.z/l*d],look:[m.x,(m.y||0)+0.7,m.z]};}""", [h, d])
                    s.frames(2, timeout=100000); s.pg.screenshot(path=f'{ZIEL}/{name}_{a}.png', timeout=300000)
            if s.errors: rot.append(name + form); print('FEHLER', s.errors[:3], flush=True)
            print(name, form, 'fertig', flush=True); s.close()
B = [Image.open(f'{ZIEL}/{n}_{a}.png').convert('RGB') for a in NAH for n in ('alt', 'neu')]; w, h = B[0].size
S = Image.new('RGB', (2 * w, 3 * h)); [S.paste(x, (i % 2 * w, i // 2 * h)) for i, x in enumerate(B)]; S.save(f'{ZIEL}/nah.png')
for form in ('quer', 'hoch'):
    A, N = [Image.open(f'{ZIEL}/{n}_{form}.png').convert('RGB') for n in ('alt', 'neu')]; w, h = A.size
    S = Image.new('RGB', (w, 2 * h) if form == 'quer' else (2 * w, h)); S.paste(A, (0, 0)); S.paste(N, (0, h) if form == 'quer' else (w, 0)); S.save(f'{ZIEL}/{form}.png')
print('FEHLER ' + str(rot) if rot else 'ALLE GRÜN'); sys.exit(1 if rot else 0)
