# Peter 26.12.2026: Karriere im Browser (gründen → Spiel → Abpfiff → Ergebnis → Krawallspiel → Saisonende). Aufruf: karriere_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info); b or rot.append(n)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    s.open('?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0'); s.pg.wait_for_timeout(2000)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    bild = lambda n: (s.pg.wait_for_timeout(350), s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000))
    ueber = "()=>{const r=[];for(const e of document.querySelectorAll('.overlay.on .card *')){if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='visible'&&e.clientWidth)r.push(e.className||e.tagName)}return r.slice(0,6)}"
    bild('a_start'); klick('[data-act="karriere"]'); bild('b_gruenden')
    s.ev("()=>{document.querySelector('.karname').value='FC <b>Kai</b> & Co'}"); klick('[data-k="wappen"][data-id="🐶"]')
    pruef('Name bleibt beim Wappenwählen stehen', s.ev("()=>document.querySelector('.karname').value") == 'FC <b>Kai</b> & Co'); klick('[data-k="gruenden"]')
    pruef('Name wird nur als Text gezeigt', s.ev("()=>!document.querySelector('.karkopf b b')&&document.querySelector('.karkopf b').textContent==='FC <b>Kai</b> & Co'"))
    s.ev("()=>{__game.karriere.k.verein.name='FC Kaibären';__game.karriere.male()}"); bild('c_heim'); print('Überlauf', s.ev(ueber))
    for r in ('training', 'taktik', 'album'): klick(f'[data-k="reiter"][data-id="{r}"]'); bild('d_' + r); print(r, 'Überlauf', s.ev(ueber))
    klick('[data-k="reiter"][data-id="taktik"]'); klick('[data-k="stil"][data-id="tikitaka"]')
    ende = """(t)=>{const g=__game.game;g.score[0]=t[0];g.score[1]=t[1];g.rules.phase='play';g.rules.half=2;g.rules.clock=2*g.rules.halfLen-0.02}"""
    klick('[data-k="anpfiff"]'); s.pg.wait_for_timeout(1200)
    v = s.ev("()=>{const b=__game.game.bots;return {modus:document.body.dataset.mode,stil:b.taktik.stil,druck:__game.P.torDruck,pen:__game.P.penalty,stand:document.querySelector('.score').textContent}}"); print(v)
    pruef('Eigener Stil und Vereinsnamen im Spiel, keine Zerstörung', v['modus'] == 'play' and v['stil'][0] == 'tikitaka' and v['druck'] == 0 and v['pen'] == 0 and 'Kaibären' in v['stand'], v['stand']); bild('e_spiel')
    s.ev(ende, [3, 1]); s.pg.wait_for_function("()=>__game.karriere.sicht==='ergebnis'", timeout=90000)
    s.pg.wait_for_function("()=>document.body.classList.contains('spielende')", timeout=120000); pruef('Endknopf heißt Weiter', s.ev("()=>document.querySelector('.endbtn').textContent") == 'Weiter'); klick('.endbtn'); bild('f_ergebnis')
    pruef('Ergebnis 3:1, 3 Sterne, gespeichert', s.ev("()=>{const k=JSON.parse(localStorage.getItem('bk_karriere'));return k.sterne===3&&k.tag===1&&k.spiele[0].length===4}"))
    klick('[data-k="weiter"]')
    # bis zum Krawallspiel weiterrechnen
    s.ev("async()=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);const u=__game.karriere;while(K.naechstes(u.k).art!=='K')K.eintragen(u.k,{tore:[4,2],sieger:0});u.male()}"); bild('g_krawall')
    klick('[data-k="anpfiff"]'); s.pg.wait_for_timeout(1000); v = s.ev("()=>({druck:__game.P.torDruck,gross:__game.P.torGross,pen:__game.P.penalty})"); pruef('Krawallspiel hat Zerstörung und Penaltys', v['druck'] == 1 and v['gross'] == 1 and v['pen'] == 1, str(v))
    s.ev("()=>__game.setMode?0:0"); klick('[data-act="title"]'); klick('[data-act="play"]'); s.pg.wait_for_timeout(800)
    v = s.ev("()=>({druck:__game.P.torDruck,plan:__game.spielPlan(),stand:document.querySelector('.score').textContent,knopf:document.querySelector('.endbtn').textContent})"); pruef('Danach normales Spiel ohne Karriere-Vorgaben', v['druck'] == 0 and v['plan'] is None and 'Kaibären' not in v['stand'] and 'Neues' in v['knopf'], str(v))
    klick('[data-act="title"]'); klick('[data-act="karriere"]'); klick('[data-k="auslassen"]')
    s.ev("async()=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);const u=__game.karriere;let x;while((x=K.naechstes(u.k)))K.eintragen(u.k,{tore:[4,2],sieger:0});u.pruefeSaison();u.male()}"); bild('h_saison')
    pruef('Saisonende: Meister und Aufstieg', 'Meister' in s.ev("()=>document.querySelector('.kar').textContent")); klick('[data-k="neuesaison"]'); bild('i_waldliga')
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.wait_for_timeout(500); bild('j_quer'); klick('[data-act="title"]'); bild('k_startquer')
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:300]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
