# Peter 25.12.2026: Bodenschaden vor dem Tor in fünf Stufen, Spielkamera und nah. Aufruf: krater_bilder.py <ziel>
import sys, os
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.open('?nosw&zerstoerung=1&nohelp&play&startprobe=0&q=0&zuschauerSpar=190&seed=11&licht=tag&autopilot=0')
    s.pg.wait_for_timeout(3000); r = []
    s.ev("()=>{__game.bots(false);__game.game.rules.phase='play';[[8,3.5],[9.2,-.6],[5,3],[7,-3],[11.4,.3],[3,-3]].forEach((p,i)=>__game.placePlayer(p[0],p[1],0,i));}"); s.frames(8)
    for name, l in (('1', [1.9]), ('2', [1.9, 2.6]), ('3', [1.9, 2.6, 3.4]), ('4', [1.9, 2.6, 5.2]), ('5', [2.6, 5.2, 6.4]), ('6', [2.6, 5.2, 9.2])):
        s.ev("(l)=>{const b=__game.boden,g=__game.game;b.game=g;b.liste=l.map((gross,i)=>({t:g.t-9+i*.1,seite:1,z:[-1.1,1,.1][i],gross}))}", l); s.frames(4)
        p = f'{O}/{name}.png'; s.pg.screenshot(path=p, timeout=180000); r.append(Image.open(p).convert('RGB')); print(name, l, flush=True)
    w, h = r[0].size; c = Image.new('RGB', (w * 2, h * 3))
    for i, m in enumerate(r): c.paste(m, (w * (i % 2), h * (i // 2)))
    c.save(f'{O}/tafel.png'); print('Fehler', s.errors); s.close()
