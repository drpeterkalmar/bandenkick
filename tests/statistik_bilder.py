# Statistikzentrum der Karriere im Browser (Peter 31.12.2026): jede Ansicht hoch und quer, Klickwege, Überlauf, Zahlen aus einem echten Spiel.
import sys, os
from util import Session, Server, sync_playwright, ROOT
OUT = os.environ.get('BK_BILDER', '/tmp/bk_statistik'); os.makedirs(OUT, exist_ok=True); rot = []
def pruef(n, b, info=''):
    print(('✅ ' if b else '❌ ') + n + (f' · {info}' if info != '' else '')); rot.append(n) if not b else None
UEBER = """()=>{const b=document.querySelector('.kar'),r=b.getBoundingClientRect();return [...b.querySelectorAll('*')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.right>r.right+1||q.left<r.left-1)&&!e.closest('.rollt')&&!e.closest('svg')}).map(e=>e.className+':'+e.textContent.slice(0,30)).slice(0,5)}"""
KLEIN = """()=>[...document.querySelectorAll('.kar button')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&q.height<(e.classList.contains('slink')?24:43)}).map(e=>e.className+':'+e.textContent.slice(0,20)).slice(0,5)"""
SAISON = """async(n)=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);const u=__game.karriere;for(let s=0;s<n;s++){while(K.naechstes(u.k))K.eintragen(u.k,K.schnell(u.k,3));if(s<n-1)K.saisonAbschluss(u.k)}}"""
TEIL = """async(n)=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);const u=__game.karriere;for(let i=0;i<n;i++)K.eintragen(u.k,K.schnell(u.k,3));u.sicht='heim';u.male()}"""
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 390, 'height': 844}); fehler = []; s.pg.on('pageerror', lambda e: fehler.append(str(e)))
    s.open('?stadionFlug=0&nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0'); s.pg.wait_for_timeout(2500)
    klick = lambda q: (s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", q), s.pg.wait_for_timeout(120))
    text = lambda: s.ev("()=>document.querySelector('.kar').textContent")
    def seite(n):
        u, kl, t = s.ev(UEBER), s.ev(KLEIN), text().replace('u null', ''); pruef(f'{n}: nichts ragt hinaus, Knöpfe groß genug, keine leeren Werte', not u and not kl and not any(x in t for x in ('undefined', 'NaN', 'null', '[object')), (u or kl) if u or kl else ''); s.pg.screenshot(path=f'{OUT}/{n}.png', timeout=400000)
    klick('[data-act="karriere"]'); s.ev("()=>{document.querySelector('.karname').value='FC <b>Kaibären</b> & Freunde'}"); klick('[data-k="gruenden"]')
    st = lambda x: klick(f'[data-k="st"][data-id="{x}"]')
    klick('[data-k="ort"][data-id="tabelle"]'); seite('00_neu_tabelle')
    for a in ('tage', 'jaeger', 'verlauf', 'zahlen'): st('a=' + a); seite('01_neu_' + a)
    for r in ('verein', 'tier', 'chronik'): st('r=' + r); seite('02_neu_' + r)
    klick('[data-k="gelaende"]'); s.ev(SAISON, 3);
    s.ev("async()=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);const u=__game.karriere;K.saisonAbschluss(u.k)}"); s.ev(TEIL, 5)
    def rundgang(p):
        klick('[data-k="ort"][data-id="tabelle"]'); seite(p + '10_tabelle')
        for w in ('heim', 'gast', 'form'): st('wo=' + w); seite(p + '11_' + w)
        for a in ('tage', 'jaeger', 'verlauf', 'zahlen'): st('a=' + a); seite(p + '12_' + a)
        st('a=jaeger'); st('e=vorl'); seite(p + '13_vorlagen')
        for e in ('passq', 'hart', 'tw', 'par', 'top', 'xg', 'kalt', 'verh'): st('e=' + e); seite(p + '13_' + e)
        for z in ('ewig', 'alle'): st('lz=' + z); st('e=tore'); seite(p + '13_tore_' + z); st('e=tw'); seite(p + '13_tw_' + z)
        st('lz=saison'); st('e=tore')
        st('w=' + str((s.ev('()=>__game.karriere.k.liga') + 1) % 3)); st('a=tab'); seite(p + '14_andere_liga')
        st('r=verein'); seite(p + '15_vereine'); g = s.ev("()=>{const k=__game.karriere.k;return k.st.spiele.filter(x=>x.art==='L').at(-1).g}"); st('v=' + g); seite(p + '16_gegner'); pruef(p + 'Gegner zeigt direkten Vergleich', 'Gegen euch' in text() and 'für euch' in text())
        s.ev("()=>{document.querySelector('.karroll').scrollTop=1e5}"); s.pg.screenshot(path=f'{OUT}/{p}16b_gegner_unten.png', timeout=400000); klick('.zurueck'); pruef(p + 'Zurück führt zur Vereinsliste', s.ev("()=>!!document.querySelector('.svereine')")); st('v=ich'); seite(p + '17_eigener')
        st('r=tier'); seite(p + '18_tiere'); st('f=par'); seite(p + '19_paraden'); st('zeit=alles'); st('f=hart'); seite(p + '20_schuss'); klick('.stiere button'); seite(p + '21_tier'); s.ev("()=>{document.querySelector('.karroll').scrollTop=1e5}"); s.pg.screenshot(path=f'{OUT}/{p}21b_tier_unten.png', timeout=400000); klick('.zurueck')
        st('r=chronik'); seite(p + '22_chronik'); s.ev("()=>{document.querySelector('.karroll').scrollTop=700}"); s.pg.screenshot(path=f'{OUT}/{p}22b_chronik_mitte.png', timeout=400000); klick('.zurueck'); pruef(p + 'Zurück führt zum Vereinsgelände', s.ev("()=>__game.karriere.sicht") == 'heim')
    rundgang('')
    klick('[data-k="schnell"]'); seite('30_ergebnis'); pruef('Spielbericht und Noten nach dem Schnell-Ergebnis', all(x in text() for x in ('Spielbericht', 'Ballbesitz', 'xG', 'Noten'))); s.ev("()=>{document.querySelector('.karroll').scrollTop=330}"); s.pg.screenshot(path=f'{OUT}/30b_bericht.png', timeout=400000); pruef('Jedes Gegentor hat einen Namen', s.ev("()=>{const u=__game.karriere,l=[...document.querySelectorAll('.torfolge li.er span')].map(e=>e.textContent),n=u.stat.gegnerTor;return u.letztes.buch.f.every((f,i)=>!f[1]||u.stat.gegnerTor(u.letztes,i))}")); klick('[data-k="weiter"]')
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.wait_for_timeout(400); rundgang('quer_'); s.pg.set_viewport_size({'width': 390, 'height': 844}); s.pg.wait_for_timeout(300)
    # Champions League
    s.ev("async()=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);const u=__game.karriere,k=u.k;for(let n=0;n<40&&!k.cl;n++){while(K.naechstes(k)){const x=K.naechstes(k);K.eintragen(k,{tore:[5,1],sieger:0,pro:3})}K.saisonAbschluss(k)}for(let i=0;i<4;i++)K.eintragen(k,K.schnell(k,3));u.sicht='heim';u.male()}")
    pruef('Champions League erreicht', s.ev('()=>!!__game.karriere.k.cl')); klick('[data-k="ort"][data-id="tabelle"]'); st('w=cl'); seite('40_cl_tabelle')
    for a in ('tage', 'jaeger', 'verlauf', 'zahlen'): st('a=' + a); seite('41_cl_' + a)
    st('r=chronik'); seite('42_chronik_voll'); st('r=verein'); seite('43_vereine_cl'); klick('.zurueck')
    # Echtes Spiel: halbe Minute spielen lassen, dann Rest simulieren, Zahlen müssen im Buch stehen
    vor = s.ev('()=>__game.karriere.k.st.spiele.length'); klick('[data-k="zuschauen"]'); s.pg.wait_for_timeout(1000)
    s.ev("()=>{const e=[...document.querySelectorAll('button')].find(x=>/simul|Ergebnis/i.test(x.textContent)&&x.getBoundingClientRect().width);window.__rest=e?e.textContent:null}"); s.ev("__game.simBis(40, 'end')")  # gerechnet statt in Echtzeit: am vollen Server sonst zu langsam
    s.ev("()=>{const e=[...document.querySelectorAll('button')].find(x=>/Rest|simul/i.test(x.textContent)&&x.getBoundingClientRect().width);if(!e)throw new Error('kein Knopf Rest simulieren');e.click()}"); s.pg.wait_for_function("()=>__game.karriere.sicht==='ergebnis'", timeout=400000); s.pg.wait_for_timeout(300)
    b = s.ev('()=>__game.karriere.k.st.spiele.at(-1)'); pruef('Zugeschaut, Rest simuliert: Zählung aus dem laufenden Spiel im Buch', b['lauf'] == 1 and b['tm'][0][0] > 0 and b['xg'][0] > 0, [b['tm'], b['xg']]); seite('50_echt')
    pruef('Keine Fehler im Browser', not fehler, fehler[:3])
print('FEHLER ' + str(rot) if rot else 'ALLE GRÜN'); sys.exit(1 if rot else 0)
