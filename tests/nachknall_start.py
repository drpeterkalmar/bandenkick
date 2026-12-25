# Peter 25.12.2026 abends: Publikum dicht hinter dem Tor (Spielkamera quer/hoch, Blick aufs Tor) und Tor in der 1. Halbzeit. Aufruf: nachknall_start.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
STELL = "([z,sc])=>{__game.replayArt('klassisch');__game.newGame();const g=__game.game,r=g.rules;r.phase='play';r.half=z>0.5?2:1;g.score[0]=sc;g.score[1]=0;r.clock=z*2*r.halfLen;__game.bots(false);[[8,1.5],[9.5,-2],[5,3],[7,-1],[10.8,.3],[3,-3]].forEach((p,i)=>__game.placePlayer(p[0],p[1],0,i));}"
with sync_playwright() as pw, Server(ROOT) as srv:
    for G in ('klein', 'kleinhoch'):
        s = Session(pw, srv.base, G); s.open('?nosw&nohelp&play&startprobe=0&q=0&zuschauerSpar=190&seed=11&licht=tag&autopilot=0'); s.pg.wait_for_timeout(3000)
        def foto(n): s.frames(2); s.pg.screenshot(path=f'{O}/{G}_{n}.png', timeout=180000); print(G, n, s.ev('JSON.stringify(__game.wucht)'), flush=True)
        for z, sc, name in ((0.2, 1, 'hz1'), (0.9, 3, 'hz2')):
            s.ev(STELL, [z, sc]); s.ev("()=>{__game.placeBall(9,0.11,0)}"); s.pg.wait_for_timeout(6000); s.ev("()=>__game.freeze(true)"); foto(name + '_vorher')
            if name == 'hz1':
                s.ev("()=>__game.cam([4,3.2,3],[13,1.4,0])"); foto('tor_nah'); s.ev("()=>__game.cam(null)")
            s.ev("()=>{__game.freezeFn=()=>__game.wucht.gross>0&&__game.wucht.alter>=0.8;__game.kick({from:[__game.game.cage.hx-3,0.9,0.7],v:[24,1,0],w:[0,0,0]});__game.freeze(false)}")
            s.pg.wait_for_function("__game.frozen()", timeout=240000); foto(name + '_live')
            s.ev("()=>{__game.replayHold('" + ('knall' if name == 'hz2' else 'nochmal') + "',0.45);__game.freezeFn=null;__game.freeze(false)}")
            s.pg.wait_for_function("__game.replay().held", timeout=400000); foto(name + '_wdh')
            # je gezeichnetem Bild mitschreiben: zwischen letztem Wiederholungsbild und Anstoß darf kein Live-Jubelbild liegen
            s.ev("()=>{window.__f=[];const l=()=>{const g=__game.game;__f.push(__game.replay().active?'W':g.rules.phase==='goal'?'J':'A');if(__f.length<4000&&__f.at(-1)!=='A')requestAnimationFrame(l)};requestAnimationFrame(l);__game.replayHold(null)}")
            s.pg.wait_for_function("window.__f&&__f.at(-1)==='A'", timeout=400000); print(G, name, 'Jubelbilder nach der Wiederholung:', s.ev("__f.filter(x=>x==='J').length"), flush=True)
        print('Fehler', s.errors); s.close()
