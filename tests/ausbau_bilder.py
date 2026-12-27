# Peter 27.12.2026 („man sieht den Ausbau im Spiel“): Heimspiel mit Wiese, mittlerem und vollem Ausbau, quer und hochkant. Aufruf: ausbau_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info); b or rot.append(n)
STAND = "()=>{const d=__game.deko,g=__game.scene?__game.scene.getObjectByName('ausbau'):null;return {plaetze:d.plaetze.length,tribuene:d.plaetze.filter(p=>p.zone==='tribuene').length,fans:d.fans?d.fans.n:0,netze:g?g.children.map(c=>c.name):[]}}"
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 844, 'height': 390})
    s.open('?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=190&seed=11&ton=0'); s.pg.wait_for_timeout(2500)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);if(e.disabled)throw new Error('gesperrt '+q);e.click()}", sel)
    klick('[data-act="karriere"]'); klick('[data-k="gruenden"]')
    s.pg.wait_for_function("()=>__game.gelaende()&&__game.gelaende().fans", timeout=60000)
    werte = {}
    for name, bau in {'wiese': (0, 0, 0, 0), 'handy': (0, 0, 0, 1), 'mittel': (2, 1, 1, 2), 'voll': (4, 2, 3, 3)}.items():
        s.ev("([t,l,i,c])=>{const u=__game.karriere,k=u.k;k.bau={tribuene:t,licht:l,imbiss:i,kamera:c};u.male()}", list(bau))
        s.ev("()=>{const p={stufe:1,stil:'ausgewogen',stadion:'park',titel:'Test',namen:['Test','Gegner'],onEnde(){}};const u=__game.karriere,k=u.k;p.ausbau={...k.bau};p.besuch=0.9;p.abend=k.bau.licht>0;__game.spielStarten(p)}")
        s.pg.wait_for_function("()=>__game.game.t>4&&!document.querySelector('.banner.on')", timeout=180000); werte[name] = s.ev(STAND); print(name, werte[name])
        for n, (w, h) in {'quer': (844, 390), 'hoch': (390, 844)}.items():
            s.pg.set_viewport_size({'width': w, 'height': h}); s.pg.wait_for_timeout(1200); s.pg.screenshot(path=f'{O}/{name}_{n}.png', timeout=180000)
        s.pg.set_viewport_size({'width': 844, 'height': 390}); s.ev("()=>__game.karriere.oeffnen()"); s.pg.wait_for_timeout(700)
    pruef('Wiese: keine Tribüne', werte['wiese']['tribuene'] == 0); pruef('Handy am Stativ steht auch ohne Tribüne im Spiel', not werte['wiese']['netze'] and 'ausbau_bauten' in werte['handy']['netze'], werte['handy']['netze']); pruef('Ausbau bringt Tribünenplätze', werte['voll']['tribuene'] > werte['mittel']['tribuene'] > 0)
    pruef('Bauten und Licht stehen im Spiel', {'ausbau_bauten', 'ausbau_licht', 'ausbau_links', 'ausbau_rechts'} == set(werte['voll']['netze']), werte['voll']['netze'])
    s.ev("()=>{const e=document.querySelector('.overlay.on [data-act=\"title\"]');if(e)e.click()}"); s.pg.wait_for_timeout(400); klick('.overlay.on [data-act="play"]'); s.pg.wait_for_timeout(2500)
    f = s.ev(STAND); pruef('Freundschaftsspiel danach ohne Tribünen', f['tribuene'] == 0 and not f['netze'], f)
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:600]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
