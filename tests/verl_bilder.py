# Peter 28.12.2026 „keine Remis“: Verlängerung im Spiel, Ergebnis n. V./n. P. und Tabelle im Browser. Aufruf: verl_bilder.py <ziel>
import sys, os, json
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
ALT = json.load(open(os.path.join(ROOT, 'tests/node/daten/karriere_039.json')))
QS = '?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0&stadionFlug=0'
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'kleinhoch'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    bild = lambda n: (s.pg.wait_for_timeout(400), s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000))
    K = lambda: s.ev("()=>JSON.parse(localStorage.getItem('bk_karriere'))")
    def laden(seed=None):
        k = dict(ALT); k['seed'] = seed if seed is not None else k['seed']
        s.open(QS); s.ev("(a)=>localStorage.setItem('bk_karriere',a)", json.dumps(k)); s.open(QS); s.pg.wait_for_timeout(1200); klick('[data-act="karriere"]'); s.pg.wait_for_timeout(1200)
    offen = {'V', 'P'}
    for seed in range(1, 60):
        if not offen: break
        laden(seed); vor = K(); klick('[data-k="schnell"]'); s.pg.wait_for_timeout(300); t = s.ev("()=>document.querySelector('.stand').textContent"); art = 'V' if 'n. V.' in t else 'P' if 'n. P.' in t else ''
        if art in offen:
            offen.discard(art); bild('ergebnis_' + art); n = K(); z = s.ev("()=>document.querySelector('.stand').closest('div').parentElement.textContent"); print(seed, z[:600])
            tore = t.split('n.')[0].split(':'); pruef(f'n. {art}.: Tore passen', (abs(int(tore[0]) - int(tore[1])) == 1) if art == 'V' else int(tore[0]) == int(tore[1]), t)
            ueber = s.ev("()=>[...document.querySelectorAll('.karduell, .karduell *')].filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth).map(e=>e.className||e.tagName)"); pruef('Nichts läuft über', not ueber, str(ueber))
            klick('[data-k="weiter"]'); s.pg.wait_for_timeout(600)
            klick('[data-k="ort"][data-id="tabelle"]'); s.pg.wait_for_timeout(500); bild('tabelle_' + art)
    pruef('Beide knappen Ausgänge gesehen', not offen, str(offen))
    laden(); klick('[data-k="zuschauen"]'); klick('[data-act="ztempo"][data-id="4"]'); s.pg.wait_for_function("()=>__game.game.t>1", timeout=90000)
    s.ev("()=>{const g=__game.game;g.score[0]=1;g.score[1]=1;g.rules.half=2;g.rules.clock=2*g.rules.halfLen-2}")
    s.pg.wait_for_function("()=>__game.game.rules.verl || document.body.classList.contains('spielende')", timeout=240000); s.pg.wait_for_timeout(1500); bild('spiel_verlaengerung'); print(s.ev("()=>document.querySelector('.score').textContent"), s.ev("()=>JSON.stringify(__game.game.rules.verl)"))
    s.pg.wait_for_function("()=>document.body.classList.contains('spielende')", timeout=900000); bild('spiel_ende'); klick('.endbtn'); s.pg.wait_for_timeout(600); t = s.ev("()=>document.querySelector('.stand').textContent"); pruef('Zuschauen: aus 1 : 1 wird ein Sieger mit Kennzeichen', 'n. ' in t and K()['tag'] == ALT['tag'] + 1, t); bild('spiel_ergebnis')
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:400]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
