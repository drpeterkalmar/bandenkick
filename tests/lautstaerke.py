# Peter 27.12.2026: „Bitte Lautstärke regler“ und „‚Du bist Elefant‘ usw beim Anstoß ist irreführend“. Aufruf: lautstaerke.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); rot = 0
def ok(v, t):
    global rot; rot += 0 if v else 1; print('✅' if v else '❌', t, flush=True)
U = '?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag'
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.open(U); s.pg.wait_for_timeout(2500)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    Z = "()=>{const S=__game.sound;return {m:S.lautZeigen('musik'),g:S.lautZeigen('effekte'),mz:S.musikZiel(),gz:S.fxZiel(),mus:S.mus?S.mus.gain.value:null,fx:S.fx?S.fx.gain.value:null,ctx:S.ctx&&S.ctx.state,sp:[localStorage.bk_musik_laut,localStorage.bk_effekte_laut,localStorage.bk_musik,localStorage.bk_effekte],zahl:[...document.querySelectorAll('.tonregler b')].map(e=>e.textContent)}}"
    def zieh(art, von, bis):
        r = s.ev("(a)=>{const e=document.querySelector(`[data-ton=${a}] .schiene`);e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x+14,b.y+b.height/2,b.width-28,b.height]}", art)
        x = lambda p: r[0] + r[2] * p / 100
        s.pg.mouse.move(x(von), r[1]); s.pg.mouse.down(); s.pg.mouse.move(x((von + bis) / 2), r[1]); s.pg.mouse.move(x(bis), r[1] + 60); s.pg.mouse.up(); return r[3]
    for n, (w, h) in {'hoch': (390, 844), 'quer': (844, 390)}.items():
        s.pg.set_viewport_size({'width': w, 'height': h}); s.pg.wait_for_timeout(500)
        if s.ev("()=>document.body.dataset.mode") != 'menu': klick('.overlay.on [data-act="title"]')
        klick('.overlay.on [data-act="play"]'); s.pg.wait_for_timeout(700)
        b = s.ev("()=>{const e=document.querySelector('.banner'),r=e.getBoundingClientRect();return {t:e.innerText,x:r.x,r:r.right,b:innerWidth}}"); s.pg.screenshot(path=f'{O}/{n}_anstoss.png', timeout=180000)
        ok('Du bist' not in b['t'] and 'dein team' in b['t'].lower() and b['x'] >= 0 and b['r'] <= b['b'], f'{n}: Text zum Anstoß ganz im Bild: {b}')
        klick('.iconbtn'); s.pg.wait_for_timeout(400); s.pg.screenshot(path=f'{O}/{n}_pause.png', timeout=180000)
        k = s.ev("()=>{const c=document.querySelector('.overlay.on .card'),t=document.querySelector('.tonbox').getBoundingClientRect();return {breite:[c.scrollWidth,c.clientWidth],hoehe:[c.scrollHeight,c.clientHeight],ton:[t.x,t.y,t.width,t.height]}}")
        ok(k['breite'][0] <= k['breite'][1] + 1, f'{n}: nichts läuft seitlich hinaus {k}')
        sb = s.ev("()=>[...document.querySelectorAll('.tonregler .schiene')].map(e=>Math.round(e.getBoundingClientRect().width))"); ok(min(sb) >= 100, f'{n}: Regler lang genug zum Ziehen ({sb} px)')
        ok(k['hoehe'][0] <= k['hoehe'][1] + 1, f'{n}: Pause passt ganz ins Bild, kein Knopf abgeschnitten ({k["hoehe"]})')
        hoehe = zieh('musik', 70, 30); s.pg.wait_for_timeout(500); a = s.ev(Z); ok(a['m'] == 30 and a['g'] == 70 and hoehe >= 48, f'{n}: Musik auf 30 gezogen, Geräusche bleiben 70 (Höhe {hoehe}) {a}')
        zieh('effekte', 70, 100); s.pg.wait_for_timeout(500); a = s.ev(Z); ok(a['g'] == 100 and a['m'] == 30, f'{n}: Geräusche auf 100')
        ok(a['ctx'] == 'running' and abs(a['mus'] - a['mz']) < 0.02 and abs(a['fx'] - a['gz']) < 0.05, f"{n}: kommt am Ausgang an: Musik {a['mus']:.3f} (soll {a['mz']:.3f}), Geräusche {a['fx']:.3f} (soll {a['gz']:.3f})")
        s.pg.screenshot(path=f'{O}/{n}_gezogen.png', timeout=180000)
        zieh('musik', 30, 0); s.pg.wait_for_timeout(300); a = s.ev(Z); ok(a['m'] == 0 and a['zahl'][0] == 'aus' and a['sp'][2] == '0', f'{n}: ganz links = aus {a["zahl"]}')
        klick('[data-act="musik"]'); a = s.ev(Z); ok(a['m'] == 30, f'{n}: Tipp auf „Musik“ schaltet wieder ein, Lautstärke von vor dem Ziehen {a["zahl"]}')
        zieh('musik', a['m'], 45); zieh('effekte', 100, 70)
    s.pg.reload(); s.pg.wait_for_timeout(3500); a = s.ev(Z); ok(a['m'] == 45 and a['g'] == 70 and a['ctx'] is None, f'nach dem Neuladen gemerkt, vor dem Tippen kein Ton {a}')
    s.pg.goto(srv.base + U + '&ton=0') if hasattr(srv, 'base') else None; s.pg.wait_for_timeout(3000); ok(s.ev("()=>document.querySelector('.tonbox').hidden"), '?ton=0: keine Regler')
    ok(not s.errors, f'keine Fehler {s.errors}'); s.close()
print('ROT' if rot else 'ALLE GRÜN'); sys.exit(1 if rot else 0)
