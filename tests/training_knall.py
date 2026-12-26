# Peter 26.12.2026: „auch im Training gerne große Explosionen“. Aufruf: training_knall.py <ziel> [url-zusatz] – Bildtafel Tor in der Übung „torwand“/„bande“
import sys, os
from PIL import Image
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; Z = sys.argv[2] if len(sys.argv) > 2 else ''; os.makedirs(O, exist_ok=True)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.open('?nosw&nohelp&play&startprobe=0&q=0&zuschauerSpar=60&seed=11&licht=tag&autopilot=0' + Z)
    s.pg.wait_for_timeout(3000); s.ev("()=>__game.challenge('elfmeter')"); s.frames(6); r = []
    for i, a in enumerate((0.1, 0.4, 0.9, 1.6)):
        s.ev("(a)=>{__game.freezeFn=()=>__game.wucht.gross>0&&__game.wucht.alter>=a;__game.freeze(false)}", a)
        if not i: s.ev("()=>__game.kick({from:[__game.game.cage.hx-2.2,0.6,1.1],v:[17,1.5,0],w:[0,0,0]})")
        try: s.pg.wait_for_function("__game.frozen()", timeout=90000)
        except Exception: print('kein Halt bei', a, s.ev("()=>JSON.stringify(__game.wucht)")); break
        s.frames(2); p = f'{O}/tr_{a}.png'; s.pg.screenshot(path=p, timeout=180000); r.append(Image.open(p).convert('RGB')); print(a, s.ev("()=>JSON.stringify([__game.wucht,__game.game.players.map(p=>[+p.x.toFixed(1),+p.z.toFixed(1)])])"), flush=True)
    s.ev("()=>{__game.freezeFn=null;__game.freeze(false)}"); s.pg.wait_for_timeout(6000); print('danach', s.ev("()=>JSON.stringify([__game.wucht,__game.game.challenge.attempt,__game.game.state])"))
    w, h = r[0].size; c = Image.new('RGB', (w * 2, h * 2))
    for i, m in enumerate(r): c.paste(m, (w * (i % 2), h * (i // 2)))
    c.save(f'{O}/tafel.png'); print('Fehler', s.errors); s.close()
