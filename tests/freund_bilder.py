# Peter 26.12.2026: Freundschaftsspiel (Stufe, Spielstil, Zerstörung). Aufruf: freund_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.open('?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0')
    s.pg.wait_for_timeout(2500)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    for n, (w, h) in {'quer': (844, 390), 'hoch': (390, 844)}.items():
        s.pg.set_viewport_size({'width': w, 'height': h}); s.pg.wait_for_timeout(700)
        klick('.overlay.on [data-act="title"]') if s.ev("()=>document.body.dataset.mode") != 'menu' else None
        s.pg.wait_for_timeout(300); s.pg.screenshot(path=f'{O}/{n}_start.png', timeout=180000)
        klick('[data-act="freund"]'); s.pg.wait_for_timeout(400); s.pg.screenshot(path=f'{O}/{n}_freund.png', timeout=180000)
        print(n, s.ev("()=>{const e=document.querySelector('.fwahl'),c=document.querySelector('.freund').getBoundingClientRect();return {roll:[e.scrollHeight,e.clientHeight],karte:[c.x,c.y,c.width,c.height],bild:[innerWidth,innerHeight],chips:document.querySelectorAll('.fchip').length}}"))
    klick('[data-act="fstufe"][data-id="4"]'); klick('[data-act="fstil"][data-id="gegenpressing"]')
    reg = "()=>{const P=__game.P||{};return {torGross:P.torGross,torDruck:P.torDruck,feldBrand:P.feldBrand,speicher:localStorage.getItem('bk_freund'),taktik:__game.game.bots&&__game.game.bots.taktik?__game.game.bots.taktik.stil:null,modus:document.body.dataset.mode}}"
    klick('.freund [data-act="play"]'); s.pg.wait_for_timeout(1500); print('ohne Zerstörung', s.ev(reg)); s.pg.screenshot(path=f'{O}/spiel.png', timeout=180000)
    s.ev("()=>__game.setMode?__game.setMode('menu'):document.querySelector('.menu-btn,[data-act=title]').click()"); s.pg.wait_for_timeout(300)
    klick('[data-act="freund"]'); klick('[data-act="fzerst"]'); klick('.freund [data-act="play"]'); s.pg.wait_for_timeout(1500); print('mit Zerstörung', s.ev(reg))
    print('Fehler', s.errors); s.close()
