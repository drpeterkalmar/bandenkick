# 0.51.1 (Peter 01.01.2027: „Die Übersicht geht nicht weg“): Vorstellung vor dem Anpfiff muss auch ohne Tippen von selbst verschwinden.
# Aufruf: WEBGL=swiftshader python3 tests/vorstellung_ablauf.py
import sys, os
from util import Session, Server, sync_playwright, ROOT
ALT = open(os.path.join(ROOT, 'tests/node/daten/karriere_039.json'), encoding='utf-8').read(); rot = []
QS = '?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0&vorstellung=2'
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'kleinhoch')
    s.open(QS, timeout=240000); s.ev("(a)=>localStorage.setItem('bk_karriere',a)", ALT); s.open(QS, timeout=240000); s.pg.wait_for_timeout(1500)
    s.ev("()=>{window.__auf=0;const v=document.querySelector('.vorst');new MutationObserver(()=>{if(!v.hidden)window.__auf++}).observe(v,{attributes:true,childList:true})}")
    s.ev("()=>document.querySelector('[data-act=\"karriere\"]').click()"); s.pg.wait_for_timeout(2500); s.ev("()=>document.querySelector('[data-k=\"anpfiff\"]').click()")
    for _ in range(120):
        s.pg.wait_for_timeout(1000)
        if s.ev('()=>__game.game.t') > 0.3: break
    pruef('Vorstellung war offen', s.ev('()=>window.__auf') > 0); pruef('Spiel läuft ohne Tippen an', s.ev('()=>__game.game.t') > 0.3, str(s.ev('()=>__game.game.t')))
    pruef('Vorstellung ist von selbst weg', s.ev("()=>document.querySelector('.vorst').hidden&&!document.body.classList.contains('flug')"))
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:300]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
