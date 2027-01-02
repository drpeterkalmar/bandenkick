# Peter 02.01.2027 („Meinetwegen können auch 4 Pinguine am Platz stehen“): vier Pinguine in einer Mannschaft im Browser, danach wieder
# gemischte Mannschaften; Kabine ohne stilles Hinauswerfen. Aufruf: gleiche_tiere_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    s.open('?nosw&nohelp&startprobe=0&q=1&zuschauerSpar=100&seed=11&licht=tag&autopilot=0&ton=0&spieler=4&vorstellung=0'); s.pg.wait_for_timeout(2000)
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    bild = lambda n: (s.pg.wait_for_timeout(350), s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000))
    klick('[data-act="karriere"]'); s.ev("()=>{document.querySelector('.karname').value='Pinguine'}"); klick('[data-k="gruenden"]')
    # fünf Pinguine und ein Hase
    s.ev("""async()=>{const T=await import(new URL('src/karriere/kader.js',document.baseURI).href),u=__game.karriere,k=u.k;
      k.kader.slice(0,5).forEach((x,i)=>{x.art='Pinguin';for(const w of T.WERT_IDS)x.w[w]=w==='tor'?(i?30:85):80-i;x.frische=100});T.besteElf(k);u.sichern();u.male()}""")
    elf = lambda: s.ev("()=>__game.karriere.k.elf.slice()")
    arten = s.ev("()=>__game.karriere.k.elf.map(i=>__game.karriere.k.kader.find(x=>x.id===i).art)")
    pruef('Beste Aufstellung stellt vier Pinguine auf', arten == ['Pinguin'] * 4, str(arten))
    klick('[data-k="ort"][data-id="kabine"]'); bild('a_kabine'); klick('[data-k="gelaende"]')
    def spiel(name):
        s.pg.wait_for_timeout(2500)
        T = s.ev("()=>__game.teams()"); f = s.ev("()=>__game.figs.map(f=>({n:f.name,v:f.root.visible}))")
        return T, f
    klick('[data-k="anpfiff"]'); T, f = spiel('vier')
    pruef('Vier Pinguine im Spiel, vier Gegner anderer Art', [t['tier'] for t in T[:4]] == ['Pinguin'] * 4 and 'Pinguin' not in [t['tier'] for t in T[4:]], str([t['tier'] for t in T]))
    pruef('Genau acht Figuren sichtbar', sum(x['v'] for x in f) == 8, f"{sum(x['v'] for x in f)} von {len(f)}")
    pruef('Jede Figur nur einmal vergeben, eigene Rückennummern und Namen', s.ev("()=>new Set(__game.figs).size===__game.figs.length") and len({t['num'] for t in T[:4]}) == 4 and len({t['name'] for t in T[:4]}) == 4, str([(t['num'], t['name']) for t in T[:4]]))
    a = s.ev("()=>__game.figs.slice(0,4).map(f=>JSON.stringify(f.aussehen))"); pruef('Die vier sehen verschieden aus', len(set(a)) == 4 and 'null' not in a)
    pruef('Jede Figur hat ihr eigenes Fell-Material', s.ev("()=>{const l=__game.figs.slice(0,4).map(f=>f.fell&&f.fell.material);return l.some(x=>!x)||new Set(l).size===4}"))
    pruef('Schatten und Stoff-Licht kennen die neuen Figuren', s.ev("()=>{const a=__game.figs.slice(0,8),n=(l)=>l.length===8&&a.every(f=>l.includes(f));return n(__game.deko.figs)&&(!__game.o3||n(__game.o3.figs))&&a.every(f=>f.kopfPunkte.material.customProgramCacheKey().endsWith('o3b')===a[7].kopfPunkte.material.customProgramCacheKey().endsWith('o3b'))}"))
    abst = s.ev("()=>__game.game.players.map((p,i)=>Math.hypot(__game.figs[i].root.position.x-p.x,__game.figs[i].root.position.z-p.z))"); pruef('Figur steht bei ihrem Spieler', max(abst) < 0.6, f'{max(abst):.2f} m')
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.add_style_tag(content='#hud{opacity:0!important}')
    s.ev("()=>{const g=__game.game;__game.bots&&__game.bots(false);__game.freeze(true);}")
    for i in range(4):
        x, y, z = s.ev("(i)=>{const p=__game.figs[i].root.position;return [p.x,p.y,p.z]}", i)
        s.ev("([x,y,z])=>__game.cam([x+2.3,y+1.3,z+1.3],[x,y+.6,z])", [x, y, z]); s.frames(4); bild(f'b_pinguin_{i}')
    s.ev("()=>{const c=__game.game.cage;__game.cam([0,10.5,c.hz+9.5],[0,0.2,0])}"); s.frames(4); bild('c_feld')
    s.ev("()=>{__game.freeze(false);__game.cam(null)}"); s.frames(5)
    # zurück zu einem gewöhnlichen Spiel: wieder acht verschiedene Tiere, keine Pinguine übrig
    klick('[data-act="title"]'); klick('[data-act="play"]'); T, f = spiel('danach')
    pruef('Danach normales Spiel mit acht verschiedenen Tieren', len({t['tier'] for t in T}) == 8 and sum(x['v'] for x in f) == 8, f"{[t['tier'] for t in T]}, sichtbar {sum(x['v'] for x in f)}")
    # dritte Runde: Zusatzfiguren werden wiederverwendet, nicht neu gebaut
    n = len(f); klick('[data-act="title"]'); klick('[data-act="karriere"]'); klick('[data-k="anpfiff"]'); T, f = spiel('wieder')
    pruef('Zweites Spiel mit vier Pinguinen baut nichts Neues', len(f) == n and [t['tier'] for t in T[:4]] == ['Pinguin'] * 4, f'{n} → {len(f)}')
    err = s.errors + s.ev("()=>window.__errors||[]"); pruef('Keine Fehler im Browser', not err, str(err)[:400]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
