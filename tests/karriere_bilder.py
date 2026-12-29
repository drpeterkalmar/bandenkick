# Peter 26.12.2026: Karriere im Browser (gründen → Spiel → Abpfiff → Ergebnis → Krawallspiel → Saisonende). Aufruf: karriere_bilder.py <ziel>
# 27.12.2026: auf den Manager umgestellt (Vereinsgelände, Büro, Training, Kabine, Transfers, Stadion) und Verein aus 0.37 übernehmen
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
    ort = lambda o: (klick(f'[data-k="ort"][data-id="{o}"]'), s.pg.wait_for_timeout(200))
    K = lambda: s.ev("()=>JSON.parse(localStorage.getItem('bk_karriere'))")
    ort('buero'); vor = K()['geld']; klick('[data-k="sponsor"][data-id="sicher"]'); pruef('Büro: Sponsor gewählt', K()['sponsor'] is not None, f"{vor} → {K()['geld']} Taler"); klick('[data-k="gelaende"]')
    ort('training'); klick('[data-k="trainieren"]'); pruef('Training gemacht, zweites am selben Spieltag gesperrt', K()['trainiert'] and not s.ev("()=>[...document.querySelectorAll('[data-k=trainieren]')].some(e=>!e.disabled)")); bild('d_training'); klick('[data-k="gelaende"]')
    s.ev("()=>{const u=__game.karriere;u.k.geld=3000;u.sichern();u.male()}")
    ort('markt'); n = len(K()['kader']); klick('[data-k="kaufen"]:not(:disabled)'); k = K(); pruef('Transfers: Tier gekauft', len(k['kader']) == n + 1 and k['geld'] < 3000, f"{n} → {len(k['kader'])} Tiere, {k['geld']} Taler"); klick('[data-k="gelaende"]')
    ort('stadion'); klick('[data-k="bauen"][data-id="tribuene"]'); klick('[data-k="bauen"][data-id="licht"]'); pruef('Stadion: Tribüne und Flutlicht gebaut', K()['bau'] == {'tribuene': 1, 'licht': 1, 'imbiss': 0, 'kamera': 0}, str(K()['bau'])); bild('d_stadion'); klick('[data-k="gelaende"]')
    ort('kabine'); klick('[data-k="stil"][data-id="tikitaka"]'); klick('[data-k="beste"]'); klick('[data-k="gelaende"]')
    ende = """(t)=>{const g=__game.game;g.score[0]=t[0];g.score[1]=t[1];g.rules.phase='play';g.rules.half=2;g.rules.clock=2*g.rules.halfLen-0.02}"""
    klick('[data-k="anpfiff"]'); s.pg.wait_for_timeout(1200)
    v = s.ev("()=>{const b=__game.game.bots;return {modus:document.body.dataset.mode,stil:b.taktik.stil,druck:__game.P.torDruck,pen:__game.P.penalty,stand:document.querySelector('.score').textContent}}"); print(v)
    pruef('Eigener Stil und Vereinsnamen im Spiel, keine Zerstörung, Penaltys statt Remis (A31)', v['modus'] == 'play' and v['stil'][0] == 'tikitaka' and v['druck'] == 0 and v['pen'] == 1 and 'Kaibären' in v['stand'], v['stand']); bild('e_spiel')
    v = s.ev("()=>{const k=__game.karriere.k,g=__game.game;return {elf:k.elf.map(i=>k.kader.find(x=>x.id===i).art),spiel:g.players.filter(p=>p.team===0).map(p=>!!p.wt),gegner:g.players.filter(p=>p.team===1).map(p=>!!p.wt)}}"); pruef('Eigene Tiere spielen mit ihren Werten, Gegner ohne', all(v['spiel']) and not any(v['gegner']), str(v))
    s.ev(ende, [3, 1]); s.pg.wait_for_function("()=>__game.karriere.sicht==='ergebnis'", timeout=90000)
    s.pg.wait_for_function("()=>document.body.classList.contains('spielende')", timeout=120000); pruef('Endknopf heißt Weiter', s.ev("()=>document.querySelector('.endbtn').textContent") == 'Weiter'); klick('.endbtn'); bild('f_ergebnis')
    k2 = K(); pruef('Ergebnis 3:1 gespeichert, Geld dazu, Training wieder frei', k2['tag'] == 1 and len(k2['spiele'][0]) == 4 and k2['geld'] > k['geld'] - 700 and not k2['trainiert'], f"{k2['geld']} Taler")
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
    # Verein aus 0.37 (Spielstand mit dem damaligen Code erzeugt)
    alt = open(os.path.join(ROOT, 'tests/node/daten/karriere_037.json')).read(); s.ev("(a)=>localStorage.setItem('bk_karriere',a)", alt)
    s.pg.set_viewport_size({'width': 390, 'height': 844}); s.open('?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0'); s.pg.wait_for_timeout(2500); klick('[data-act="karriere"]'); s.pg.wait_for_timeout(3000); bild('l_alt')
    v = s.ev("()=>{const u=__game.karriere;return [u.k.verein.name,u.k.liga,u.k.saison,u.k.kader.length,document.querySelector('.karkopf').textContent]}"); pruef('Verein aus 0.37 wird übernommen', v[0] == 'Kaibären' and v[1] == 1 and v[2] == 2 and v[3] >= 4 and 'Kaibären' in v[4], str(v))
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:300]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
