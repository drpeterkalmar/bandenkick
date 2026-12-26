# Peter 26.12.2026: „Der Krater … weniger pixelig und mehr glimmend“. Aufruf: krater_glut.py <ziel> [tag|abend] [url-zusatz]
# Reihen: Spielkamera / nah / hinter dem Tor flach; Spalten: 1 s, 12 s und 90 s nach dem letzten Einschlag.
import sys, os
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; L = sys.argv[2] if len(sys.argv) > 2 else 'tag'; X = sys.argv[3] if len(sys.argv) > 3 else ''; os.makedirs(O, exist_ok=True)
SETZ = "([l,v])=>{const b=__game.boden,g=__game.game;b.game=g;b.liste=l.map(([gross,seite,z],i)=>({t:g.t-v-(l.length-1-i)*20,seite,z,gross}))}"
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.open(f'?nosw&zerstoerung=1&nohelp&play&startprobe=0&q=1&zuschauerSpar=60&seed=11&licht={L}&autopilot=0' + X)
    s.pg.wait_for_timeout(3000); r = []
    s.ev("()=>{__game.bots(false);__game.game.rules.phase='play';[[8,3.5],[7.2,-3.6],[5,3],[7,-3],[11.4,3.1],[3,-3]].forEach((p,i)=>__game.placePlayer(p[0],p[1],0,i));}"); s.frames(6)
    K = [[2.6, 1, -1.1], [5.4, 1, 1.0], [9.2, 1, -0.1]]
    for kn, kam in (('spiel', None), ('nah', [[6.6, 2.6, 2.2], [12.6, 0, 0]]), ('flach', [[8.2, 1.25, -2.6], [12.9, 0.1, 0.2]])):
        for v in (1, 12, 90):
            s.ev("(k)=>__game.cam(...(k||[null]))", kam); s.ev(SETZ, [K, v]); s.frames(3); p = f'{O}/{L}_{kn}_{v}.png'; s.pg.screenshot(path=p, timeout=180000); r.append(Image.open(p).convert('RGB')); print(p, flush=True)
    w, h = r[0].size; c = Image.new('RGB', (w * 3, h * 3))
    for i, m in enumerate(r): c.paste(m, (w * (i % 3), h * (i // 3)))
    c.save(f'{O}/{L}.png'); print('Fehler', s.errors); s.close()
