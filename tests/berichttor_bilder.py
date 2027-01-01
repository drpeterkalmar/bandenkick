# Peter 31.12.2026: „toll wenn man hier gleich ein torreplay bekommt wenn man auf ein tor auf der liste tippt“ – Tor im Spielbericht der Karriere
# antippen → Wiederholung → zurück im Bericht an derselben Stelle; Schnell-Ergebnis ohne ▶. Aufruf: berichttor_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    s.open('?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0&dauer=0.5&stadionFlug=0', timeout=600000)
    klick = lambda q: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", q)
    warte = lambda js, sek=400: s.pg.wait_for_function(js, polling=300, timeout=sek * 1000)
    bild = lambda n: s.pg.screenshot(path=f'{O}/{n}.png', timeout=400000)
    klick('[data-act="karriere"]'); klick('[data-k="gruenden"]'); klick('[data-k="anpfiff"]'); warte("document.body.dataset.mode==='play'")
    s.ev("__game.replayArt('klassisch')"); print(s.ev("__game.simBis(900, 'end')"), flush=True)
    warte("__game.game.rules.phase==='end'"); klick('[data-act="newgame"]'); warte("document.body.dataset.mode==='karriere'")
    n = s.ev("__game.game.rules.goals.length"); m = s.ev("document.querySelectorAll('.torfolge li').length"); w = s.ev("document.querySelectorAll('.torfolge .wdh button').length")
    pruef('jedes Tor im Bericht hat eine Wiederholung', n > 0 and n == m == w, f'{n} Tore, {m} Zeilen, {w} mit ▶')
    pruef('Zeilen mindestens 48 px hoch', s.ev("[...document.querySelectorAll('.torfolge .wdh button')].every(e=>e.getBoundingClientRect().height>=48)"))
    pruef('kein Überlauf', s.ev("(()=>{const e=document.querySelector('.karroll');return e.scrollWidth<=e.clientWidth+1})()"))
    pruef('Chance in Prozent neben den Toren, xG im Bericht', s.ev("[...document.querySelectorAll('.torfolge li')].filter(e=>/Chance \\d+/.test(e.textContent)).length") == s.ev("__game.karriere.k.st.spiele.at(-1).f.filter(f=>f[5]>0).length") > 0 and s.ev("/xG/.test(document.querySelector('.sbericht').textContent)"), s.ev("[...document.querySelectorAll('.svor')].map(e=>e.textContent).join(' | ')"))
    s.ev("document.querySelector('.sbericht').scrollIntoView({block:'center'})"); bild('a0_xg')
    s.ev("document.querySelector('.karroll').scrollTop=60"); y = s.ev("document.querySelector('.karroll').scrollTop"); bild('a_bericht')
    t = s.ev("__game.game.t"); klick('.torfolge li:last-child button'); warte("__game.replay().active && __game.replay().real>0.6"); bild('b_replay')
    pruef('Wiederholung läuft, Bericht ist weg', s.ev("document.body.dataset.mode==='play' && !document.querySelector('.overlay.on')"), s.ev("document.querySelector('#replay .rp-label b').textContent"))
    warte("!__game.replay().active", 900); s.frames(4, timeout=200000)
    pruef('danach wieder der Bericht, gleiche Stelle', s.ev("document.body.dataset.mode==='karriere' && !!document.querySelector('.torfolge')") and abs(s.ev("document.querySelector('.karroll').scrollTop") - y) < 2)
    pruef('das Spiel ist nicht weitergelaufen', s.ev("__game.game.t") == t)
    klick('.torfolge li:first-child button'); warte("__game.replay().active && __game.replay().real>0.5"); s.ev("__game.replaySkip()"); warte("document.body.dataset.mode==='karriere'")
    pruef('Überspringen führt zurück zum Bericht', s.ev("!!document.querySelector('.torfolge .wdh')")); bild('c_zurueck')
    st = s.ev("JSON.stringify(JSON.parse(localStorage.bk_karriere)).length"); klick('.torfolge li:first-child button'); warte("__game.replay().active"); s.ev("__game.replaySkip()"); warte("document.body.dataset.mode==='karriere'")
    pruef('Spielstand unverändert', s.ev("JSON.stringify(JSON.parse(localStorage.bk_karriere)).length") == st)
    klick('[data-k="weiter"]'); s.pg.wait_for_timeout(300); klick('[data-k="schnell"]'); s.pg.wait_for_timeout(500)
    pruef('ausgewürfeltes Spiel: keine Wiederholung', s.ev("!!document.querySelector('.stand') && !document.querySelector('.torfolge .wdh')"))
    pruef('keine Fehler', not s.errors, str(s.errors[:3])); s.close()
print('OK' if not rot else f'FEHLER {rot}'); sys.exit(1 if rot else 0)
