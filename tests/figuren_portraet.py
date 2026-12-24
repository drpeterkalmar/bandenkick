# Frontale Kopfporträts aller Figuren; portraet.py <repo> <ziel.png> [url-zusatz]
import sys,math
R,O=sys.argv[1:3]; X=sys.argv[3] if len(sys.argv)>3 else ''; NUR=[int(c) for c in (sys.argv[4] if len(sys.argv)>4 else '01234567')]; sys.path.insert(0,R+'/tests')
from util import Session,Server,sync_playwright
from PIL import Image
import os; T='/tmp/p_%d.png'%os.getpid()
with sync_playwright() as pw, Server(R) as srv:
    s=Session(pw,srv.base,'quer'); SE=set(); s.pg.on('pageerror',lambda e:(SE.add(str(e)),print('SEITE',str(e)[:500])) if str(e) not in SE else None)
    s.open('?nosw&nohelp&play&startprobe=0&q=1&seed=11&replay=0&leben=0'+X)
    s.ev("__game.newGame();__game.game.rules.phase='play';__game.bots(true)"); s.pg.wait_for_timeout(5000); s.ev("__game.freeze(true)"); s.frames(3)
    print(s.ev("JSON.stringify([__game.besetzung,__game.game.human,__game.game.players.map(p=>p.team)])")); s.pg.add_style_tag(content='#hud,.flash,#flash{opacity:0!important}'); s.ev("for(const f of (__game.figs||[])){f.L&&(f.L.blinz=9)}")
    n=s.ev("__game.game.players.length"); ims=[]
    for i in [k for k in NUR if k<n]:
        x,z,f=s.ev(f"(()=>{{const p=__game.game.players[{i}];return [p.x,p.z,p.face]}})()")
        s.ev(f"__game.cam([{x+math.cos(f)*1.25-math.sin(f)*.25},1.1,{z+math.sin(f)*1.25+math.cos(f)*.25}],[{x},1.0,{z}])"); s.frames(5)
        s.pg.screenshot(path=T,timeout=180000); im=Image.open(T).convert('RGB'); w,h=im.size; ims.append(im.crop((int(w*.27),0,int(w*.73),h)))
    w,h=ims[0].size; W=640; H=int(h*W/w); c=Image.new('RGB',(W*3,H*((len(ims)+2)//3)))
    for i,m in enumerate(ims): c.paste(m.resize((W,H),Image.LANCZOS),(W*(i%3),H*(i//3)))
    c.save(O); print(n,c.size,'Fehler',len(s.errors)); s.close()
