# Peter 25.12.2026 abends: Größe der Torexplosion je Spielphase als Bildtafel. Aufruf: explosion_stufen.py <ziel> [url-zusatz] [geraet]
import sys, os
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; Z = sys.argv[2] if len(sys.argv) > 2 else ''; G = sys.argv[3] if len(sys.argv) > 3 else 'klein'
os.makedirs(O, exist_ok=True); ALTER = tuple(float(x) for x in os.environ.get('ALTER', '0.25,0.8,1.7,2.7').split(','))
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, G); s.open('?nosw&zerstoerung=1&nohelp&play&startprobe=0&q=0&zuschauerSpar=190&seed=11&licht=tag&autopilot=0' + Z)
    s.pg.wait_for_timeout(3000); reihen = []
    s.ev("()=>__game.replayArt('aus')")
    for name, z, gold in (('hz1', 0.1, 0), ('hz2', 0.7, 0), ('bravo', 0.97, 0))[int(os.environ.get('AB', '0')):]:
        s.ev("([z,gold])=>{__game.freezeFn=null;__game.freeze(false);__game.newGame();const g=__game.game,r=g.rules;r.phase='play';r.half=z<.5?1:2;g.score[0]=gold?2:3;g.score[1]=gold?2:0;r.clock=z*2*r.halfLen-(gold?1:0);if(gold)r.golden=true;__game.bots(false);[[8,1.5],[9.5,-2],[5,3],[7,-1],[10.8,.3],[3,-3]].forEach((p,i)=>__game.placePlayer(p[0],p[1],0,i));}", [z, gold])
        s.pg.wait_for_function("__game.wucht.gross===0", timeout=60000)
        s.ev("(a)=>{__game.freezeFn=()=>__game.wucht.gross>0&&__game.wucht.alter>=a;__game.kick({from:[__game.game.cage.hx-3,0.9,0.7],v:[24,1,0],w:[0,0,0]})}", ALTER[0]); r = []
        for i, a in enumerate(ALTER):
            if i: s.ev("(a)=>{__game.freezeFn=()=>__game.wucht.alter>=a;__game.freeze(false)}", a)
            s.pg.wait_for_function("__game.frozen()", timeout=240000); s.frames(2)
            ms = s.ev("()=>new Promise(f=>{let n=0,t0;const k=()=>{if(!n)t0=performance.now();if(++n>4)f((performance.now()-t0)/4);else requestAnimationFrame(k)};requestAnimationFrame(k)})")
            p = f'{O}/{name}_{a}.png'; s.pg.screenshot(path=p, timeout=180000); r.append(Image.open(p).convert('RGB'))
            print(name, a, s.ev("()=>JSON.stringify(__game.wucht)"), f'{ms:.0f} ms/Bild', flush=True)
        reihen.append(r)
    w, h = reihen[0][0].size; c = Image.new('RGB', (w * len(ALTER), h * len(reihen)))
    for y, r in enumerate(reihen):
        for x, m in enumerate(r): c.paste(m, (w * x, h * y))
    c.save(f'{O}/tafel.png'); print('Fehler', s.errors); s.close()
