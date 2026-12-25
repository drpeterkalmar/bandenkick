# Peter 25.12.2026: „Der Torwart sollte seine Hände seitlicher halten wenn er bereit steht“ – Torwart von vorn und schräg, alt | neu.
# Aufruf: torwart_arme.py <ziel.png>
import sys, math
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; T = O + '.tmp.png'; r = []
with sync_playwright() as pw, Server(ROOT) as srv:
    for alt in ('&torwartArme=0', ''):
        s = Session(pw, srv.base, 'klein'); s.open('?nosw&nohelp&play&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&autopilot=0&replay=0&leben=0' + alt)
        s.pg.wait_for_timeout(2500)
        s.ev("()=>{__game.bots(false);const g=__game.game;g.rules.phase='play';}"); s.frames(4)
        i, gx = s.ev("()=>{const g=__game.game,k=g.rules.keeper[1];return [k,g.rules.goalX(1)]}")
        v = -1 if gx > 0 else 1; x = gx + v * 1.2
        s.ev("([i,x,f,v])=>{const g=__game.game;g.players.forEach((p,k)=>{if(k!==i)__game.placePlayer(-x,(k-3)*1.5,0,k)});__game.placePlayer(x,0,f,i);g.ball.p.x=x+v*5;g.ball.p.z=0;g.ball.v.x=g.ball.v.y=g.ball.v.z=0;}", [i, x, 0 if v > 0 else math.pi, v])
        s.pg.add_style_tag(content='#hud,.flash,#flash{opacity:0!important}'); s.frames(60)
        x, z, f, m = s.ev("(i)=>{const p=__game.game.players[i];return [p.x,p.z,p.face,p.hand.mode]}", i); print(alt or 'neu', i, x, z, f, m, flush=True)
        for w in (0, 0.8):
            s.ev("([p,l])=>__game.cam(p,l)", [[x + math.cos(f + w) * 2.6, 1.2, z + math.sin(f + w) * 2.6], [x, 0.75, z]]); s.frames(4)
            s.pg.screenshot(path=T, timeout=180000); r.append(Image.open(T).convert('RGB'))
        print('Fehler', s.errors); s.close()
w, h = r[0].size; c = Image.new('RGB', (w * 2, h * 2))
for k, m in enumerate(r): c.paste(m, (w * (k % 2), h * (k // 2)))
c.save(O)
