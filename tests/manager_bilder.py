# Peter 27.12.2026: Managermodus im Browser (gründen → Gelände → alle Orte → Spiel → Abrechnung). Aufruf: manager_bilder.py <ziel> [nur]
import sys, os, json
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); NUR = sys.argv[2] if len(sys.argv) > 2 else ''
rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info); b or rot.append(n)
UEBER = "()=>{const r=[];for(const e of document.querySelectorAll('.overlay.on .card *')){if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='visible'&&e.clientWidth&&!e.closest('.ort'))r.push((e.className||e.tagName)+':'+e.textContent.slice(0,20))}return r.slice(0,6)}"
KLEIN = "()=>[...document.querySelectorAll('.overlay.on button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<36||r.width<36)}).map(e=>e.textContent.slice(0,20))"
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    s.open('?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0'); s.pg.wait_for_timeout(2500)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);if(e.disabled)throw new Error('gesperrt '+q);e.click()}", sel)
    def bild(n):
        s.pg.wait_for_timeout(500); s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000); print(n, 'Überlauf', s.ev(UEBER), 'zu klein', s.ev(KLEIN))
    bild('a_start'); klick('[data-act="freund"]'); bild('a_freund'); klick('.overlay.on [data-act="title"]'); klick('.overlay.on [data-act="einst"]'); bild('a_einst'); klick('[data-act="einstzu"]')
    klick('[data-act="karriere"]'); bild('b_gruenden'); klick('[data-k="gruenden"]')
    s.pg.wait_for_function("()=>__game.gelaende()&&__game.gelaende().fans", timeout=60000); s.pg.wait_for_timeout(1500); bild('c_gelaende')
    pruef('Fünf Orte liegen sichtbar im freien Feld', s.ev("()=>{const r=document.querySelector('.karorte').getBoundingClientRect();return [...document.querySelectorAll('.ort')].every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=r.top&&b.bottom<=r.bottom+6})&&document.querySelectorAll('.ort').length===5}"))
    for o in ('buero', 'training', 'kabine', 'markt', 'stadion', 'tabelle'):
        klick(f'[data-k="ort"][data-id="{o}"]'); bild('d_' + o); klick('[data-k="gelaende"]')
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.wait_for_timeout(900); bild('e_quer')
    klick('[data-k="ort"][data-id="kabine"]'); bild('e_quer_kabine'); klick('[data-k="gelaende"]'); s.pg.set_viewport_size({'width': 390, 'height': 844}); s.pg.wait_for_timeout(600)
    s.ev("()=>{const k=__game.karriere.k;k.bau={tribuene:4,licht:2,imbiss:3};__game.karriere.male()}"); s.pg.wait_for_timeout(600); bild('f_arena')
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:600]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
