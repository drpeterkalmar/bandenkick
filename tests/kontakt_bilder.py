# Peter 29.12.2026: Berühren Fuß und Kopf den Ball, sind die Tricks zu sehen? Nahaufnahmen im echten Spielbild (Kamera neben der Figur).
# Aufruf: python tests/kontakt_bilder.py <ordner> [tricks|kicks|alles]   → tricks_<id>.png (4 Phasen), kicks.png
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
from PIL import Image, ImageDraw
OUT = sys.argv[1]; WAS = sys.argv[2] if len(sys.argv) > 2 else 'alles'; os.makedirs(OUT, exist_ok=True)
FREI = ['uebersteiger', 'croqueta', 'elastico', 'sohle', 'hackehacke', 'roulette', 'mcgeady']; AUS = ['zieher', 'tunnel', 'regenbogen']
NAH = """(id) => { const g = __game.game, p = g.players[id], f = p.face + 1.15; const d = 2.1; __game.cam([p.x + Math.cos(f) * d, 0.75, p.z + Math.sin(f) * d], [p.x + Math.cos(p.face) * 0.15, 0.5, p.z + Math.sin(p.face) * 0.15]); }"""
AUF = """([x, art]) => { __game.freeze(false); __game.newGame(); const g = __game.game, P = g.P, me = g.players[g.human]; g.rules.phase = 'play'; __game.bots(false); P.dribbelMensch = art ? 0 : 1; P.dribbelAnnahme = 99; P.skillChance = 1; P.skillQuote = 1; P.dribbelAbbruch = 0;
  let k = 0; for (const p of g.players) if (p !== me) p.place(p.team === me.team ? -9 : 8, -5 + 3.3 * (k++ % 4), Math.PI);
  me.place(-4, 0.5, 0); g.ball.place(-3.62, g.ball.r, 0.5); g.ball.held = -1; g.lastTouch = me.id; g.lastTouchT = g.t; me.besitzT = -5; me.dribbelEp = null; me.skill2 = null; me.skillNext = 0;
  if (art) { g.trickZahl = Object.fromEntries(['roulette','elastico','regenbogen','hackehacke','mcgeady','sohle','uebersteiger','tunnel','croqueta','zieher'].map((n) => [n, n === x ? 0 : 9])); const o = g.players.find((p) => p.team !== me.team && g.rules.keeper[p.team] !== p.id); o.place(-2.6, 0.5, Math.PI); o.vx = -3; o.speed = 3; me.vx = 2; me.speed = 2; }
  window.BK_TRICK_NUR = art ? undefined : x; window.__t0 = null; }"""
def bogen(ims, texte, ziel):
    w, h = ims[0].size; C = Image.new('RGB', (w * len(ims), h + 20)); d = ImageDraw.Draw(C)
    for i, (im, t) in enumerate(zip(ims, texte)): C.paste(im, (i * w, 20)); d.text((i * w + 4, 4), t, fill='white')
    C.save(ziel)
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'klein'); s.open('?nosw&nohelp&play&startprobe=0&seed=3&action=0&replay=0&perTeam=4&sonder=0')
    def foto(id):
        s.pg.evaluate(NAH, id); s.frames(3); p = os.path.join(OUT, '_.png'); s.pg.screenshot(path=p, timeout=180000); im = Image.open(p).convert('RGB'); w, h = im.size; return im.crop((w // 2 - 230, 20, w // 2 + 230, h))
    s.wait_sim(3)
    if WAS != 'kicks':
        for x in FREI + AUS:
            s.ev("__game.freeze(true)"); s.pg.evaluate(AUF.replace('__game.freeze(false);', ''), [x, x in AUS]); s.ev("__game.input({ sx: 1, sy: 0 }, 3)"); ims, tx = [], []
            for u in (0.2, 0.4, 0.6, 0.8):
                s.ev(f"__game.freezeWhen('(() => {{ const T = __game.trick(); return T && T.id === \"{x}\" && g.t - T.t0 >= {u} * T.dur; }})()'); __game.freeze(false)")
                try: s.pg.wait_for_function("__game.frozen()", timeout=90000)
                except Exception: print('FEHLT', x, u, flush=True); break
                ims.append(foto(s.ev('__game.game.human'))); tx.append(f'{x} {u}')
            s.ev("__game.cam(null)")
            if ims: bogen(ims, tx, os.path.join(OUT, f'tricks_{x}.png')); print('ok', x, len(ims), flush=True)
    if WAS != 'tricks':
        s.pg.evaluate("() => { window.BK_TRICK_NUR = undefined; __game.freeze(false); __game.newGame(); __game.bots(true); window.__k = -1; }"); ims, tx, je = [], [], {}
        for _ in range(60):
            if len(ims) >= 12: break
            s.ev("__game.freeze(false)"); s.ev("__game.freezeWhen('(() => { const k = __game.kick(); return k && k.t > window.__k + 0.3 && g.t - k.t >= 0.035; })()')")
            try: s.pg.wait_for_function("__game.frozen()", timeout=120000)
            except Exception: print('kein Kick', flush=True); break
            k = s.ev("(() => { const k = __game.kick(); window.__k = k.t; return { id: k.id, tech: k.tech }; })()")
            if je.get(k['tech'], 0) >= 2: continue
            je[k['tech']] = je.get(k['tech'], 0) + 1; ims.append(foto(k['id'])); tx.append(k['tech']); s.ev("__game.cam(null)")
        for z in range(0, len(ims), 4): bogen(ims[z:z + 4], tx[z:z + 4], os.path.join(OUT, f'kicks_{z // 4}.png'))
        print('kicks', tx, flush=True)
    print('Fehler:', getattr(s, 'errors', None)); s.close()
