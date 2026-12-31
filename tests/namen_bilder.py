# Peter 31.12.2026: Vereinsstärke, Namen ändern, Aussehen der Spieler und Ansengen im Browser. Aufruf: namen_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 390, 'height': 844}); url = '?nosw&nohelp&startprobe=0&q=1&zuschauerSpar=100&seed=11&licht=tag&ton=0'
    s.open(url); s.pg.wait_for_timeout(2500)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    bild = lambda n: (s.pg.wait_for_timeout(350), s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000))
    text = lambda: s.ev("()=>document.querySelector('.kar').textContent")
    breit = lambda: s.ev("()=>{const r=[];for(const e of document.querySelectorAll('.overlay.on .card *')){if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='visible'&&e.clientWidth)r.push(e.className||e.tagName)}return r.slice(0,5)}")
    setz = lambda f, n: s.ev("([f,n])=>{document.querySelector(`input[data-feld=\"${f}\"]`).value=n}", [f, n])
    klick('[data-act="karriere"]'); s.ev("()=>{document.querySelector('.karname').value='Kaibären'}"); klick('[data-k="gruenden"]')
    klick('[data-k="ort"][data-id="kabine"]'); pruef('Kabine zeigt die stärkste Aufstellung', 'stärkste Aufstellung' in text()); bild('a_kabine')
    klick('[data-k="namen"][data-id="ich"]'); bild('b_eigene'); ids = s.ev("()=>__game.karriere.k.kader.map(x=>String(x.id))"); print('Überlauf', breit())
    setz('v', 'SK Schneeball'); [setz(i, f'Tier {n}') for n, i in enumerate(ids)]; setz(ids[1], 'tier 0'); klick('[data-k="namenok"]')
    pruef('Doppelter Name: Hinweis, Eingaben bleiben stehen', 'gibt es in dieser Mannschaft schon' in text() and s.ev("()=>document.querySelector('input[data-feld=v]').value") == 'SK Schneeball'); bild('c_doppelt')
    setz(ids[1], 'Tier 1'); klick('[data-k="namenok"]'); pruef('Eigene Namen geändert, zurück in der Kabine', 'Tier 0' in text() and s.ev("()=>__game.karriere.sicht==='ort'&&__game.karriere.ort==='kabine'")); klick('[data-k="gelaende"]')
    g = s.ev("async()=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);return K.naechstes(__game.karriere.k).gegner}"); alt = s.ev("async(g)=>{const V=await import(new URL('src/karriere/vereine.js',document.baseURI).href);return V.vereinVon(g).name}", g)
    # fremder Verein über das Formular (Weg dorthin: Statistik, Verein antippen)
    knopf = "()=>[...document.querySelectorAll('.kar button')].map(b=>[b.dataset.k,b.dataset.id,b.textContent.slice(0,30)].join('|'))"; print(s.ev(knopf))
    s.ev("(g)=>{const b=document.createElement('button');b.dataset.act='kar';b.dataset.k='namen';b.dataset.id=g;document.querySelector('.kar').appendChild(b);b.click()}", g)
    setz('v', '<i>Rasenfresser'); setz(f'{g}:3', 'Oma Erna'); bild('d_fremde'); klick('[data-k="namenok"]')
    pruef('Nächster Gegner heißt neu, nur als Text', '<i>Rasenfresser' in text() and alt not in text() and not s.ev("()=>document.querySelector('.kar i i')"), alt); bild('e_heim'); print('Überlauf', breit())
    s.open(url); s.pg.wait_for_timeout(2500); klick('[data-act="karriere"]'); pruef('Namen überleben das Neuladen', '<i>Rasenfresser' in text() and 'SK Schneeball' in text())
    klick('[data-k="anpfiff"]'); s.pg.wait_for_timeout(1500); st = s.ev("()=>document.querySelector('.score').textContent"); pruef('Im Spiel stehen beide neuen Namen', 'Rasenfre' in st and 'Schneeball' in st, st)
    a = s.ev("()=>__game.figs.slice(0,6).map(f=>JSON.stringify(f.aussehen))"); pruef('Alle sechs Spieler sehen verschieden aus', len(set(a)) == 6 and 'null' not in a)
    klick('[data-act="title"]'); klick('[data-act="karriere"]'); klick('[data-k="anpfiff"]'); s.pg.wait_for_timeout(1500); pruef('Eigene Tiere und Gegner sehen im nächsten Spiel gleich aus', s.ev("()=>__game.figs.slice(0,3).map(f=>JSON.stringify(f.aussehen))") == a[:3])
    pruef('Ligaspiel: niemand wird angesengt', s.ev("()=>__game.P.torDruck") == 0)
    # Ansengen im Spiel mit Zerstörung
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.open('?nosw&zerstoerung=1&nohelp&play&startprobe=0&q=1&zuschauerSpar=190&seed=11&licht=tag&autopilot=0&ton=0'); s.pg.wait_for_timeout(3000); s.ev("()=>__game.replayArt('aus')")
    s.ev("()=>{const g=__game.game,r=g.rules;r.phase='play';r.half=2;g.score[0]=3;g.score[1]=0;r.clock=1.7*r.halfLen;__game.bots(false)}")
    vor = s.ev("()=>__game.figs.slice(0,6).map(f=>f._russ||0)")
    s.ev("()=>{const h=__game.game.cage.hx;__game.freezeFn=()=>__game.wucht.gross>0&&__game.wucht.alter>=2.6;__game.game.players.forEach((p,i)=>{p.x=h-3-i*2.2;p.z=(i%2?1.8:-1.8)});__game.kick({from:[h-1.5,0.9,0.7],v:[24,1,0],w:[0,0,0]})}")
    s.pg.wait_for_function("__game.frozen()", timeout=240000); s.frames(3); r = s.ev("()=>__game.figs.slice(0,6).map(f=>+(f._russ||0).toFixed(2))"); pruef('Vor dem Knall sauber, danach angesengt', max(vor) == 0 and max(r) > 0.2, str(r)); bild('f_knall')
    s.ev("()=>{__game.freezeFn=()=>__game.wucht.alter>=4.6||__game.game.rules.phase!=='goal';__game.freeze(false)}"); s.pg.wait_for_function("__game.frozen()", timeout=240000); s.pg.add_style_tag(content='#hud{opacity:0!important}')
    for i in range(6): # jede Figur im Bild, auch liegend
        x, y, z = s.ev("(i)=>{const p=__game.figs[i].root.position;return [p.x,p.y,p.z]}", i); s.ev("([x,y,z])=>__game.cam([x-2.0,y+1.7,z+1.7],[x,y+.55,z])", [x, y, z]); s.frames(4); bild(f'g_russ_{i}')
    print('Rauch', s.ev("()=>{let n=-1,o=__game.figs[0].root;while(o.parent)o=o.parent;o.traverse(q=>{if(q.name==='qualm')n=q.visible?q.geometry.instanceCount:0});return n}"))
    s.ev("()=>{__game.freezeFn=null;__game.freeze(false);__game.cam(null)}"); s.pg.wait_for_timeout(500); s.ev("()=>__game.newGame()"); s.pg.wait_for_timeout(1200); pruef('Neues Spiel: alle wieder sauber', max(s.ev("()=>__game.figs.slice(0,6).map(f=>f._russ||0)")) == 0)
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:400]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
