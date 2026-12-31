# Peter 31.12.2026: „Und Vereinsfarben editierbar“ im Browser. Aufruf: farben_bilder.py <ziel>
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
    an = lambda: s.ev("()=>[...document.querySelectorAll('.kar .vfarbe.an')].map(e=>e.dataset.id).join()")
    farbe = lambda f: klick(f'.kar .vfarbe[data-id="{f}"]')
    form = lambda g: s.ev("(g)=>{const b=document.createElement('button');b.dataset.act='kar';b.dataset.k='namen';b.dataset.id=g;document.querySelector('.kar').appendChild(b);b.click()}", g)
    spiel = lambda: (klick('[data-k="anpfiff"]'), s.pg.wait_for_timeout(1500), s.ev("()=>__game.farben().aktiv.join()"))[2]
    klick('[data-act="karriere"]'); s.ev("()=>{document.querySelector('.karname').value='Kaibären'}"); farbe('violett')
    pruef('Gründung: Farbe gewählt, Name bleibt stehen', an() == 'violett' and s.ev("()=>document.querySelector('.karname').value") == 'Kaibären'); bild('a_gruendung'); klick('[data-k="gruenden"]')
    klick('[data-k="ort"][data-id="kabine"]'); klick('[data-k="namen"][data-id="ich"]'); pruef('Formular zeigt die eigene Farbe', an() == 'violett')
    s.ev("()=>{document.querySelector('input[data-feld=v]').value='SK Neu'}"); farbe('rot'); pruef('Farbe antippen: getippter Name bleibt', an() == 'rot' and s.ev("()=>document.querySelector('input[data-feld=v]').value") == 'SK Neu'); pruef('Überschrift passt ganz hin', s.ev("()=>{const e=document.querySelector('.karkopf b');return e.scrollWidth<=e.clientWidth}")); bild('b_eigene')
    klick('[data-k="namenweg"]'); klick('[data-k="namen"][data-id="ich"]'); pruef('Zurück ohne Speichern ändert nichts', an() == 'violett'); farbe('rot'); klick('[data-k="namenok"]'); klick('[data-k="gelaende"]')
    g = s.ev("async()=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href);return K.naechstes(__game.karriere.k).gegner}")
    form(g); farbe('schwarz'); bild('c_fremde'); klick('[data-k="namenok"]')
    s.open(url); s.pg.wait_for_timeout(2500); klick('[data-act="karriere"]'); a = spiel(); pruef('Nach dem Neuladen spielt Rot gegen Schwarz', a == 'rot,schwarz', a); pruef('Schwarzer Name steht auf hellem Schild', s.ev("()=>getComputedStyle(document.querySelector('.score .t1')).backgroundColor").startswith('rgba(244')); bild('d_spiel')
    klick('[data-act="title"]'); klick('[data-act="karriere"]'); form(g); farbe('pink'); klick('[data-k="namenok"]'); a = spiel(); pruef('Zu ähnlich (Rot gegen Pink): Gegner in Weiß', a == 'rot,weiss', a); bild('e_ausweich')
    klick('[data-act="title"]'); klick('[data-act="karriere"]'); form(g); klick('[data-k="namenreset"]'); o = an(); klick('[data-k="namenok"]'); pruef('Original holt die alte Farbe zurück', bool(o) and s.ev("(g)=>!(__game.karriere.k.farben||{})[g]", g), o)
    klick('[data-k="ort"][data-id="tabelle"]'); s.ev("(g)=>{const b=document.createElement('button');b.dataset.act='kar';b.dataset.k='st';b.dataset.id='r=verein|v='+g;document.querySelector('.kar').appendChild(b);b.click()}", g); pruef('Vereinsseite zeigt die Farbe', 'Vereinsfarbe' in text()); bild('f_verein')
    s.ev("async(g)=>{const K=await import(new URL('src/karriere/karriere.js',document.baseURI).href),u=__game.karriere;for(let i=0;i<5;i++)K.eintragen(u.k,K.schnell(u.k,3));(u.k.farben=u.k.farben||{})[g]='pink';u.sicht='ort';u.ort='tabelle';u.male()}", g)
    klick('.kar [data-k="st"][data-id="r=liga"]'); klick('.kar [data-k="st"][data-id*="verlauf"]')
    st = s.ev("()=>[...document.querySelectorAll('.kar polyline')].map(e=>e.getAttribute('stroke'))"); pruef('Saisonverlauf: acht Linien in Vereinsfarben', len(st) == 8 and '#ff5cb4' in st and '#ff4d4f' in st, str(st)); bild('g_verlauf')
    s.open('?nosw&nohelp&play&startprobe=0&q=1&zuschauerSpar=100&seed=11&licht=tag&ton=0'); s.pg.wait_for_timeout(2000); a = s.ev("()=>__game.farben().aktiv.join()"); pruef('Freundschaftsspiel bleibt bei Orange gegen Blau', a == 'orange,blau', a)
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:400]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
