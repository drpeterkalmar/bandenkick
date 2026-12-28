# Peter 28.12.2026: Siegchance, Schnell-Ergebnis, Zuschauen mit Ein- und Ausstieg im Browser. Aufruf: ligasim_bilder.py <ziel>
import sys, os, json
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
ALT = open(os.path.join(ROOT, 'tests/node/daten/karriere_039.json')).read()
QS = '?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0&stadionFlug=0'
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'kleinhoch'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    tipp = lambda sel: s.pg.click(sel, timeout=20000)  # echter Klick: scheitert, wenn etwas darüber liegt
    bild = lambda n: (s.pg.wait_for_timeout(400), s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000))
    K = lambda: s.ev("()=>JSON.parse(localStorage.getItem('bk_karriere'))")
    z = lambda: s.ev("()=>{const g=__game.game;return {human:g.human,t:g.t,clock:g.rules.clock,score:[...g.score],fair:!!g.fair,klassen:document.body.className,oben:document.querySelector('.zchance').textContent,modus:document.body.dataset.mode}}")
    def laden(q=''):
        s.open(QS + q); s.ev("(a)=>localStorage.setItem('bk_karriere',a)", ALT); s.open(QS + q); s.pg.wait_for_timeout(1500); klick('[data-act="karriere"]'); s.pg.wait_for_timeout(1500)
    laden(); bild('a_karte')
    txt = s.ev("()=>document.querySelector('.karfuss').textContent"); print(txt)
    pruef('Spielkarte zeigt Chance und drei Wege', all(x in txt for x in ('Sieg', 'Niederlage', 'Selbst spielen', 'Zuschauen', 'Schnell-Ergebnis')))
    ueber = s.ev("()=>[...document.querySelectorAll('.karfuss *')].filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth).map(e=>e.className||e.tagName)"); pruef('Nichts läuft über', not ueber, str(ueber))
    # Schnell-Ergebnis, zweimal vom selben Spielstand
    vor = K(); tipp('[data-k="schnell"]'); s.pg.wait_for_timeout(500); bild('b_schnell'); a = K(); t1 = s.ev("()=>document.querySelector('.stand').textContent"); n = s.ev("()=>document.querySelectorAll('.torfolge li').length")
    pruef('Schnell-Ergebnis eingetragen', a['tag'] == vor['tag'] + 1 and a['geld'] != vor['geld'], f"{t1}, {n} Tore, {vor['geld']} → {a['geld']} Taler")
    laden(); klick('[data-k="schnell"]'); pruef('Neu geladen: gleiches Ergebnis', s.ev("()=>document.querySelector('.stand').textContent") == t1 and K()['geld'] == a['geld'])
    # Zuschauen
    laden(); tipp('[data-k="zuschauen"]'); s.pg.wait_for_function("()=>__game.game.t>1.5", timeout=90000); v = z(); print(v)
    pruef('Zuschauen: nur Tiere, ohne Aufholhilfe, Chance oben', v['human'] == -1 and v['fair'] and 'Sieg' in v['oben'] and 'zuschau' in v['klassen']); bild('c_zuschauen')
    pruef('Stick und Knöpfe sind weg', s.ev("()=>getComputedStyle(document.querySelector('#touch')).display") == 'none')
    def rate(sek=6):
        a = s.ev("()=>[__game.game.t,performance.now()]"); s.pg.wait_for_timeout(sek * 1000); b = s.ev("()=>[__game.game.t,performance.now()]"); return (b[0] - a[0]) / ((b[1] - a[1]) / 1000)
    r1 = rate(); tipp('[data-act="ztempo"][data-id="4"]'); r4 = rate(); pruef('4× läuft schneller als 1×', r4 > 1.8 * r1, f'{r1:.2f} → {r4:.2f} Spielsekunden je Sekunde (Server ohne Grafikkarte)')
    tipp('[data-act="zrein"]'); s.pg.wait_for_timeout(700); v = z(); pruef('Übernehmen: Steuerung beim eigenen Team, Leiste weg', 0 <= v['human'] < 3 and not v['fair'] and 'zselbst' in v['klassen'] and v['oben'] == '' and s.ev("()=>getComputedStyle(document.querySelector('#touch')).display") != 'none'); bild('d_selbst')
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.wait_for_timeout(600); bild('d_selbst_quer'); x = s.ev("()=>['.zab','.iconbtn[aria-label=\"Menü\"]'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.right]})"); pruef('Quer: Abgeben links neben dem Menü', x[0][1] <= x[1][0] and x[1][1] <= 844, str(x)); s.pg.set_viewport_size({'width': 390, 'height': 844}); s.pg.wait_for_timeout(400)
    r = rate(5); pruef('Selbst spielen läuft in normalem Tempo', r < 1.25, f'{r:.2f}')
    tipp('[data-act="zraus"]'); s.pg.wait_for_timeout(700); pruef('Abgeben: Tiere spielen weiter', z()['human'] == -1)
    c1 = z()['oben']; s.ev("()=>{__game.game.score[0]+=3}"); s.pg.wait_for_timeout(1500); c2 = z()['oben']; pruef('Chance folgt dem Spielstand', c1 != c2, f'{c1} → {c2}')
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.wait_for_timeout(800); bild('e_quer'); s.pg.set_viewport_size({'width': 390, 'height': 844}); s.pg.wait_for_timeout(500)
    vor = K(); st = z()['score']; tipp('.zleiste [data-act="zrest"]'); s.pg.wait_for_timeout(700); bild('f_rest'); e = s.ev("()=>document.querySelector('.stand').textContent"); nach = K()
    pruef('Rest simulieren: Ergebnis ab dem Stand, einmal gezählt', nach['tag'] == vor['tag'] + 1 and int(e.split(':')[0]) >= st[0], f'{st} → {e}'); s.pg.wait_for_timeout(2500); pruef('Spiel zählt nicht doppelt', K()['tag'] == nach['tag'])
    klick('[data-k="weiter"]'); s.pg.wait_for_timeout(800); bild('g_danach')
    # Zuschauen bis zum Abpfiff bei 4×
    laden(); klick('[data-k="zuschauen"]'); klick('[data-act="ztempo"][data-id="4"]'); s.pg.wait_for_function("()=>__game.game.t>1", timeout=90000)
    s.ev("()=>{const g=__game.game;g.score[0]=3;g.score[1]=1;g.rules.half=2;g.rules.clock=2*g.rules.halfLen-3}"); s.pg.wait_for_function("()=>document.body.classList.contains('spielende')", timeout=180000); bild('h_abpfiff'); klick('.endbtn'); s.pg.wait_for_timeout(500)
    pruef('Zuschauen bis zum Abpfiff trägt das Ergebnis ein', K()['tag'] == json.loads(ALT)['tag'] + 1, s.ev("()=>document.querySelector('.stand').textContent"))
    # Pause beim Selbstspielen
    laden(); klick('[data-k="anpfiff"]'); s.pg.wait_for_function("()=>__game.game.t>0.5", timeout=90000); pruef('Selbst spielen wie bisher', z()['human'] == 1 and not z()['fair']); tipp('.iconbtn[aria-label="Menü"]'); s.pg.wait_for_timeout(400); bild('i_pause'); pruef('Pause bietet Rest simulieren', s.ev("()=>!document.querySelector('.zpause').hidden"))
    # Normales Spiel bleibt unberührt
    s.open(QS); klick('[data-act="play"]'); s.pg.wait_for_function("()=>__game.game.t>0.5", timeout=90000); v = z(); pruef('Freundschaftsspiel ohne Leiste und Abgeben-Knopf', 'zuschau' not in v['klassen'] and 'zselbst' not in v['klassen'] and v['human'] == 1); klick('.iconbtn[aria-label="Menü"]'); pruef('Dort kein Rest simulieren', s.ev("()=>document.querySelector('.zpause').hidden"))
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:400]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
