# Peter 25.12.2026 abends: Ablauf Tor → Draufbleiben → Wiederholung → Anstoß als Bildtafel. Aufruf: nachknall_bilder.py <ziel> [url-zusatz] [geraet]
import sys, os
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; Z = sys.argv[2] if len(sys.argv) > 2 else ''; G = sys.argv[3] if len(sys.argv) > 3 else 'klein'
os.makedirs(O, exist_ok=True)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, G); s.open('?nosw&nohelp&play&startprobe=0&q=0&zuschauerSpar=190&seed=11&licht=tag&autopilot=0' + Z)
    s.pg.wait_for_timeout(3000); ims = []
    def foto(name):
        s.pg.screenshot(path=f'{O}/{name}.png', timeout=180000); ims.append(Image.open(f'{O}/{name}.png').convert('RGB'))
        print(name, s.ev("(()=>{const r=__game.replay(),g=__game.game;return JSON.stringify({w:__game.wucht,phase:g.rules.phase,pt:+g.rules.phaseT.toFixed(2),rep:r.phase,frac:r.frac,steht:g.jubelSteht,p:g.players.map(p=>[+p.x.toFixed(1),+p.z.toFixed(1)])})})()"), flush=True)
    s.ev("()=>{__game.replayArt('klassisch');__game.newGame();const g=__game.game,r=g.rules;r.phase='play';r.half=2;g.score[0]=3;g.score[1]=0;r.clock=1.75*r.halfLen;__game.bots(false);[[8,1.5],[9.5,-2],[5,3],[7,-1],[10.8,.3],[3,-3]].forEach((p,i)=>__game.placePlayer(p[0],p[1],0,i));}")
    foto('0_vorher')
    s.ev("()=>{__game.freezeFn=()=>__game.wucht.gross>0&&__game.wucht.alter>=0.6;__game.kick({from:[__game.game.cage.hx-3,0.9,0.7],v:[24,1,0],w:[0,0,0]})}")
    for i, al in enumerate((0.6, 1.4, 2.6)):
        if i: s.ev("(a)=>{__game.bots(true);__game.freezeFn=()=>__game.replay().active||__game.wucht.alter>=a;__game.freeze(false)}", al)
        s.pg.wait_for_function("__game.frozen()||__game.replay().active", timeout=240000); s.frames(2); foto(f'{i+1}_live{al}')
        if s.ev('__game.replay().active'): break
    stellen = [('knall', .35), ('knall', .9)] if 'nachKnall=0' not in Z else [('nochmal', .9)]
    s.ev("([p,f])=>{__game.replayHold(p,f);__game.freezeFn=null;__game.freeze(false)}", list(stellen[0]))
    for i, (p, f) in enumerate(stellen):
        if i: s.ev("([p,f])=>__game.replayHold(p,f)", [p, f])
        s.pg.wait_for_function("(f)=>__game.replay().held&&__game.replay().frac>=f", arg=f, timeout=400000); s.frames(2); foto(f'{4+i}_wdh{f}')
    s.ev("()=>{__game.freezeFn=(g)=>g.rules.phase!=='goal';__game.replayHold(null)}")
    s.pg.wait_for_function("__game.frozen()", timeout=400000); s.frames(2); foto('6_anstoss')
    w, h = ims[0].size; c = Image.new('RGB', (w * 2, h * ((len(ims) + 1) // 2)))
    for i, m in enumerate(ims): c.paste(m, (w * (i % 2), h * (i // 2)))
    c.save(f'{O}/tafel.png'); print('Fehler', s.errors); s.close()
