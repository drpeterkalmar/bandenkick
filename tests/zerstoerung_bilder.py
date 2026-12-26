# Peter 25.12.2026: Feldschaden, Krater hinter der Linie, Bäume und Vereinsheim. Aufruf: zerstoerung_bilder.py <ziel> [url-zusatz]
# Oben Spielkamera (früh / 2. Halbzeit / Goldener Ball), unten Außenblick heil / im Flug / danach.
import sys, os
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); X = sys.argv[2] if len(sys.argv) > 2 else ''
SETZ = "([l,v])=>{const b=__game.boden,g=__game.game;b.game=g;b.liste=l.map(([gross,seite,z],i)=>({t:g.t-v-(l.length-1-i)*.1,seite,z,gross}))}"
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.open('?nosw&zerstoerung=1&nohelp&play&startprobe=0&q=0&zuschauerSpar=60&seed=11&licht=tag&autopilot=0' + X)
    s.pg.wait_for_timeout(3000); r = []
    s.ev("()=>{__game.bots(false);__game.game.rules.phase='play';[[8,3.5],[9.2,-.6],[5,3],[7,-3],[11.4,.3],[3,-3]].forEach((p,i)=>__game.placePlayer(p[0],p[1],0,i));}"); s.frames(6)
    def bild(name, l, v, kam=None):
        s.ev("(k)=>__game.cam(...(k||[null]))", kam); s.ev(SETZ, [l, v]); s.frames(3); p = f'{O}/{name}.png'; s.pg.screenshot(path=p, timeout=180000); r.append(Image.open(p).convert('RGB')); print(name, flush=True)
    H2 = [[2.6, 1, -1.1], [4, 1, 1], [6.4, 1, .1]]; G = H2 + [[9.2, -1, .3]]
    bild('spiel1', [[2.6, 1, -1.1], [3.4, 1, 1]], 6); bild('spiel2', H2, 6); bild('spiel3', H2 + [[9.2, 1, -.6]], 6)
    aussen = [[9, 9, 14], [-24, 1, -8]]
    bild('aussen1', [[4, -1, 0]], 6, aussen); bild('aussen2', G, 1.3, aussen); bild('aussen3', G, 7, aussen)
    w, h = r[0].size; c = Image.new('RGB', (w * 2, h * 3))
    for i, m in enumerate(r): c.paste(m, (w * (i // 3), h * (i % 3)))
    c.save(f'{O}/tafel.png'); print('Fehler', s.errors); s.close()
