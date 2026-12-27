# Peter 27.12.2026 („Einkommen zusätzlich zu Sponsoren und Eintrittskarten durch online-Zuschauerabos“): Tier-TV mit echten Klicks:
# Büro ohne Kamera → Stadion, Kamera bauen → Hinweis → Preis wählen → Spiel → Abos im Kassabuch. Aufruf: tv_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info); b or rot.append(n)
UEBER = "()=>{const r=[];for(const e of document.querySelectorAll('.overlay.on .card *')){if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='visible'&&e.clientWidth&&!e.closest('.ort'))r.push((e.className||e.tagName)+':'+e.textContent.slice(0,20))}return r.slice(0,6)}"
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    s.open('?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0'); s.pg.wait_for_timeout(2500)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);if(e.disabled)throw new Error('gesperrt '+q);e.click()}", sel)
    text = lambda: s.ev("()=>document.querySelector('.overlay.on .card').innerText")
    K = lambda: s.ev("()=>JSON.parse(localStorage.getItem('bk_karriere'))")
    ort = lambda o: (klick(f'[data-k="ort"][data-id="{o}"]'), s.pg.wait_for_timeout(200))
    def bild(n, ziel=None):
        if ziel: s.ev("(t)=>{const h=[...document.querySelectorAll('.overlay.on h3,.overlay.on .kartrain')].find(e=>e.textContent.includes(t));if(!h)throw new Error('fehlt '+t);h.scrollIntoView({block:'start'})}", ziel)
        s.pg.wait_for_timeout(450); s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000); u = s.ev(UEBER); pruef(f'{n}: nichts läuft hinaus', not u, u)
    klick('[data-act="karriere"]'); klick('[data-k="gruenden"]'); s.pg.wait_for_timeout(1500)
    ort('buero'); klick('[data-k="sponsor"][data-id="sicher"]'); pruef('Büro ohne Kamera zeigt den Weg ins Stadion', 'Noch keine Kamera' in text() and s.ev("()=>!document.querySelector('[data-k=aboPreis]')")); bild('a_ohne', 'Tier-TV')
    s.ev("()=>{const u=__game.karriere;u.k.geld=1000;u.sichern();u.male()}")
    klick('.overlay.on .card .karroll [data-k="ort"][data-id="stadion"]'); s.pg.wait_for_timeout(200); bild('b_stadion', 'Tier-TV'); klick('[data-k="bauen"][data-id="kamera"]'); k = K(); pruef('Kamera gebaut und bezahlt', k['bau']['kamera'] == 1 and k['geld'] == 750, f"{k['geld']} Taler")
    klick('[data-k="gelaende"]'); pruef('Gelände weist auf die Preiswahl hin', 'Tier-TV ist auf Sendung' in text()); s.pg.wait_for_function("()=>__game.gelaende()&&__game.gelaende().fans", timeout=60000); s.pg.wait_for_timeout(2500); bild('c_gelaende')
    ort('buero'); bild('d_preis', 'Tier-TV'); klick('[data-k="aboPreis"][data-id="guenstig"]'); pruef('Preis gewählt und gespeichert', K()['tv']['preis'] == 'guenstig' and s.ev("()=>document.querySelector('[data-k=aboPreis][data-id=guenstig]').getAttribute('aria-pressed')") == 'true'); klick('[data-k="gelaende"]')
    pruef('Hinweis ist danach weg', 'auf Sendung' not in text())
    vor = K()['geld']; klick('[data-k="anpfiff"]'); s.pg.wait_for_timeout(1200)
    s.ev("()=>{const g=__game.game;g.score[0]=3;g.score[1]=1;g.rules.phase='play';g.rules.half=2;g.rules.clock=2*g.rules.halfLen-0.02}"); s.pg.wait_for_function("()=>__game.karriere.sicht==='ergebnis'", timeout=90000)
    s.pg.wait_for_function("()=>document.body.classList.contains('spielende')", timeout=120000); klick('.endbtn'); s.pg.wait_for_timeout(400); k = K(); t = text()
    pruef('Nach dem Spiel stehen Abos im Kassabuch und das Geld ist da', k['tv']['abos'] > 0 and 'Abos bei Tier-TV' in t and 'neue Abos' in t and k['geld'] > vor, f"{k['tv']['abos']} Abos, {vor} → {k['geld']} Taler"); bild('e_ergebnis', 'In die Vereinskasse')
    klick('[data-k="weiter"]'); s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.wait_for_timeout(600); ort('buero'); bild('f_quer', 'Tier-TV')
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:600]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
