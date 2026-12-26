# Peter 26.12.2026: „Und gegen Ende soll mehr vom Spielfeld zerstört sein, brennen und rot glühen“. Aufruf: feldbrand_bilder.py <ziel> [tag|abend] [url-zusatz]
# Spalten: Beginn 2. Halbzeit / 32 s vor Schluss / 3 s vor Schluss; Reihen: Spielkamera / Übersicht. Vier Tore wie in einem normalen Spiel.
import sys, os
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; L = sys.argv[2] if len(sys.argv) > 2 else 'tag'; X = sys.argv[3] if len(sys.argv) > 3 else ''; os.makedirs(O, exist_ok=True)
SETZ = """([l,uhr])=>{const b=__game.boden,g=__game.game,R=g.rules,H=R.halfLen;R.half=2;R.clock=H*uhr;b.game=g;b.uhrVon=g;b.uhr=[g.t,R.clock,1e9,R.clock];
 b.liste=l.filter(e=>e[0]<uhr).map(([u,seite,z,gross],i)=>({t:g.t-(uhr-u)*H,seite,z,gross}))}"""
MS = "()=>new Promise(r=>{let n=0,a=0;const f=t=>{if(!n)a=t;if(++n>12)r((t-a)/12);else requestAnimationFrame(f)};requestAnimationFrame(f)})"
TORE = [[0.3, 1, -0.9, 2.6], [0.7, -1, 0.5, 3.2], [0.95, 1, 0.9, 4.2], [1.5, -1, -0.4, 6.5], [1.8, 1, 0.1, 9.2]]
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.open(f'?nosw&zerstoerung=1&nohelp&play&startprobe=0&q=1&zuschauerSpar=60&seed=11&licht={L}&autopilot=0' + X)
    s.pg.wait_for_timeout(3000); r = []
    s.ev("()=>{__game.bots(false);__game.game.rules.phase='play';[[4,1.5],[7.2,-3.6],[1,3],[-3,-3],[9.4,2.1],[-6,2]].forEach((p,i)=>__game.placePlayer(p[0],p[1],0,i));}"); s.frames(6)
    hx = s.ev("()=>__game.game.cage.hx"); hz = s.ev("()=>__game.game.cage.hz"); print('Feld', hx, hz)
    for kn, kam in (('spiel', None), ('oben', [[0, 11, 13], [0, 0, 0.5]])):
        for uhr in (1.05, 1.64, 1.97):
            s.ev("(k)=>__game.cam(...(k||[null]))", kam); s.ev(SETZ, [TORE, uhr]); s.frames(4); ms = s.ev(MS)
            p = f'{O}/{L}_{kn}_{uhr}.png'; s.pg.screenshot(path=p, timeout=180000); r.append(Image.open(p).convert('RGB')); print(f'{kn} {uhr} {ms:.0f} ms/Bild', flush=True)
    # schwierigster Fall: Ball und eigene Figur 3 s vor Schluss mitten in der Glut vor dem rechten Tor
    s.ev("()=>{__game.cam(null);const g=__game.game;__game.placePlayer(6.6,1.6,0,g.human);g.ball.place(7.4,g.ball.r,1.2)}"); s.ev(SETZ, [TORE, 1.92]); s.frames(8); s.pg.screenshot(path=f'{O}/{L}_glut.png', timeout=180000)
    w, h = r[0].size; c = Image.new('RGB', (w * 3, h * 2))
    for i, m in enumerate(r): c.paste(m, (w * (i % 3), h * (i // 3)))
    c.save(f'{O}/{L}.png'); print('Größe', c.size, 'Fehler', s.errors); s.close()
