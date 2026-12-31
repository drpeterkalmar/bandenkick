# 0.49 (Peter 31.12.2026): Vorstellung vor dem Anpfiff, Taktik im Pausemenü, Müdigkeit in der Stärke. Aufruf: neu049_bilder.py <ziel>
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
ALT = open(os.path.join(ROOT, 'tests/node/daten/karriere_039.json'), encoding='utf-8').read()
QS = '?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0&vorstellung=600'
DRIN = "(q)=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent).every(e=>{const b=e.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1})"
MASSE = {'hoch': (390, 844), 'klein': (375, 667), 'quer': (844, 390), 'querklein': (667, 375)}
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'kleinhoch'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    text = lambda sel: s.ev("(q)=>[...document.querySelectorAll(q)].map(e=>e.textContent.trim())", sel)
    def alle(n, sel):
        for m, (b, h) in MASSE.items():
            s.pg.set_viewport_size({'width': b, 'height': h}); s.pg.wait_for_timeout(900); s.pg.screenshot(path=f'{O}/{n}_{m}.png', timeout=180000); pruef(f'{n} {m}: alles im Bild', s.ev(DRIN, sel))
        s.pg.set_viewport_size({'width': 390, 'height': 844}); s.pg.wait_for_timeout(500)
    s.open(QS); s.ev("(a)=>localStorage.setItem('bk_karriere',a)", ALT); s.open(QS); s.pg.wait_for_timeout(1500); klick('[data-act="karriere"]'); s.pg.wait_for_timeout(2500)
    s.ev("()=>{const K=__game.karriere;K.k.kader.forEach((x,i)=>x.frische=[100,50,30,80][i%4]);K.male()}")
    klick('[data-k="ort"][data-id="kabine"]'); s.pg.wait_for_timeout(500); s.pg.screenshot(path=f'{O}/kabine.png', timeout=180000); t = text('.tier .tf small'); pruef('Kabine: ausgeruhter Wert steht dabei', any('ausgeruht' in x for x in t), str(t))
    klick('[data-k="gelaende"]'); klick('[data-k="ort"][data-id="markt"]'); pruef('Transfers: kein Tageswert', not any('ausgeruht ' in x for x in text('.tier')), ''); klick('[data-k="gelaende"]')
    klick('[data-k="anpfiff"]'); s.pg.wait_for_timeout(4000); pruef('Vorstellung ist offen, Spiel steht', s.ev("()=>!document.querySelector('.vorst').hidden") and s.ev('()=>__game.game.t') < 0.05, str(s.ev('()=>__game.game.t'))); print(text('.vteam'))
    alle('vorstellung', '.vorst *')
    s.pg.mouse.click(200, 300); s.pg.wait_for_timeout(2500); pruef('Tippen überspringt, Spiel läuft', s.ev("()=>document.querySelector('.vorst').hidden&&!document.body.classList.contains('flug')") and s.ev('()=>__game.game.t') > 0.05)
    klick('.menubtn, #menu, [aria-label="Menü"]') if s.ev("()=>!!document.querySelector('.menubtn, #menu, [aria-label=\"Menü\"]')") else s.pg.keyboard.press('Escape')
    s.pg.wait_for_timeout(600); an = text('.ptaktik .fchip.an'); pruef('Pause: eigene Taktik ist markiert', len(an) == 1, str(an)); alle('pause', '.pausekarte button')
    klick('.ptaktik [data-id="gegenpressing"]'); pruef('Taktik gilt sofort im Spiel', s.ev('()=>__game.game.bots.taktik.stil[0]') == 'gegenpressing' and text('.ptaktik .fchip.an') == text('.ptaktik [data-id="gegenpressing"]'))
    klick('.pausekarte [data-act="resume"]'); s.pg.wait_for_timeout(1500); pruef('Weiter: Taktik bleibt', s.ev('()=>__game.game.bots.taktik.stil[0]') == 'gegenpressing')
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:400]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
