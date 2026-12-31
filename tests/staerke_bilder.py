# Peter 28.12.2026: Gesamtstärke je Tier und je Mannschaft im Browser. Aufruf: staerke_bilder.py <ziel>
import sys, os, re
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
rot = []
def pruef(n, b, info=''):
    print('✅' if b else '❌', n, info, flush=True); b or rot.append(n)
ALT = open(os.path.join(ROOT, 'tests/node/daten/karriere_039.json'), encoding='utf-8').read()
QS = '?nosw&nohelp&startprobe=0&q=0&zuschauerSpar=20&seed=11&licht=tag&ton=0'
UEBER = "()=>{const r=[];for(const e of document.querySelectorAll('.overlay.on .card *')){if(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).overflow==='visible'&&!e.closest('.karorte'))r.push((e.className||e.tagName)+':'+e.textContent.slice(0,20))}return r.slice(0,6)}"
FREI = "()=>{const r=document.querySelector('.karorte').getBoundingClientRect(),l=[...document.querySelectorAll('.ort')];return l.length===5&&l.every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=r.top&&b.bottom<=r.bottom+6})}"
GETRENNT = "()=>{const l=[...document.querySelectorAll('.ort')].map(e=>e.getBoundingClientRect());return l.every((a,i)=>l.every((b,j)=>i>=j||a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))}"
IMBILD = "()=>[...document.querySelectorAll('.karfuss button,.staerken b')].every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight})"
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'kleinhoch'); s.pg.set_viewport_size({'width': 390, 'height': 844})
    klick = lambda sel: s.ev("(q)=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt '+q);e.click()}", sel)
    text = lambda sel: s.ev("(q)=>[...document.querySelectorAll(q)].map(e=>e.textContent)", sel)
    def bild(n):
        s.pg.wait_for_timeout(500); s.pg.screenshot(path=f'{O}/{n}.png', timeout=180000); u = s.ev(UEBER); pruef(f'{n}: nichts läuft über', not u, str(u) if u else '')
    s.open(QS); s.ev("(a)=>localStorage.setItem('bk_karriere',a)", ALT); s.open(QS); s.pg.wait_for_timeout(1500); klick('[data-act="karriere"]')
    s.pg.wait_for_function("()=>__game.gelaende()&&__game.gelaende().fans", timeout=90000); s.pg.wait_for_timeout(1500)
    a = [int(x) for x in text('.staerken b')]; pruef('Spielkarte: beide Mannschaften mit Stärke', len(a) == 2 and all(1 <= x <= 99 for x in a), ' '.join(text('.staerken')))
    for n, (b, h) in {'a_karte': (390, 844), 'a_karte_max': (430, 932), 'a_karte_klein': (375, 667), 'a_karte_quer': (844, 390), 'a_karte_quer_klein': (667, 375)}.items():
        s.pg.set_viewport_size({'width': b, 'height': h}); s.pg.wait_for_timeout(900); bild(n); pruef(f'{n}: Orte frei, alle Knöpfe im Bild', s.ev(FREI) and s.ev(IMBILD)); pruef(f'{n}: Schilder überdecken einander nicht', s.ev(GETRENNT))
    s.pg.set_viewport_size({'width': 390, 'height': 844}); s.pg.wait_for_timeout(500)
    for o in ('training', 'markt'):
        klick(f'[data-k="ort"][data-id="{o}"]'); g = text('.tier .gesamt'); pruef(f'{o}: jedes Tier mit Gesamtstärke', len(g) == len(text('.tier')) > 0 and all(re.fullmatch(r'\d{1,2}(Tor|Feld)', x) for x in g), str(g)); bild('b_' + o)
        if o == 'markt': s.ev("()=>{const e=document.querySelector('.karroll');e.scrollTop=e.scrollHeight}"); bild('b_markt_kader')
        klick('[data-k="gelaende"]')
    klick('[data-k="ort"][data-id="kabine"]'); tor = text('.tier .gesamt'); st = int(text('.elfstark b')[0]); bild('c_kabine_tor'); pruef('Kabine: gleiche Zahl wie auf der Spielkarte', st == a[0], f'{st}')
    pruef('Platz Tor: alle Zahlen fürs Tor, der Beste oben', all(x.endswith('Tor') for x in tor) and [int(x[:-3]) for x in tor] == sorted((int(x[:-3]) for x in tor), reverse=True), str(tor))
    klick('[data-k="platz"][data-id="1"]'); feld = text('.tier .gesamt'); bild('c_kabine_feld'); pruef('Platz Feld: alle Zahlen fürs Feld, der Beste oben', all(x.endswith('Feld') for x in feld) and [int(x[:-4]) for x in feld] == sorted((int(x[:-4]) for x in feld), reverse=True), str(feld))
    klick('[data-k="platz"][data-id="0"]'); s.ev("()=>{const l=[...document.querySelectorAll('.tier')];l[l.length-1].click()}"); neu = int(text('.elfstark b')[0]); pruef('Schwächstes Tier ins Tor: Mannschaftsstärke sinkt sofort', neu < st, f'{st} → {neu}')
    klick('[data-k="beste"]'); best = int(text('.elfstark b')[0]); pruef('Beste Aufstellung ist mindestens so stark', best >= st, f'{neu} → {best}')
    s.ev("()=>{__game.karriere.k.kader.forEach(x=>x.frische=100);__game.karriere.male()}"); best = int(text('.elfstark b')[0]); voll = text('.elfstark small'); pruef('Stärkste Aufstellung steht daneben', len(voll) == 1 and int(voll[0].split()[-1]) >= best, f'{best}, {voll}')
    s.ev("()=>{__game.karriere.k.kader.forEach(x=>x.frische=30);__game.karriere.male()}"); pruef('Müde: Stärke sinkt, stärkste Aufstellung bleibt', int(text('.elfstark b')[0]) < best and text('.elfstark small') == voll, ' '.join(text('.elfstark'))); bild('d_kabine_muede')
    s.pg.set_viewport_size({'width': 844, 'height': 390}); s.pg.wait_for_timeout(600); bild('e_kabine_quer')
    s.pg.set_viewport_size({'width': 390, 'height': 844}); s.ev("()=>{const k=__game.karriere.k;k.verein.name='Fußballclub Kuschelbär';k.kader.forEach(x=>x.frische=100)}"); klick('[data-k="gelaende"]'); s.pg.wait_for_timeout(900); bild('f_langer_name'); pruef('Langer Vereinsname: beide Zahlen im Bild', s.ev(IMBILD))
    pruef('Keine Fehler im Browser', not s.errors, str(s.errors)[:400]); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
