# W1712 (Peter 17.12.: „Die Bandenkick Spezialkicks aufs Tor sehen sich teilweise recht ähnlich“): je Spezialtechnik eine Bildfolge aus der
# normalen Spielkamera (Handy quer bzw. hoch, Pixel 7) – Absprung, Mitte des Flugs, Kontakt, +0,2 s, +0,45 s – als Ausschnitt um den Spieler.
# Ablage: tests/shots/w1712/<pose>_<geraet>/<tech>_<i>.png und <tech>.jpg (Streifen); <pose> = alt (?akroPose=0, 0.17.7) bzw. neu.
# Aufruf: python3 tests/w1712_bilder.py <alt|neu> <quer|hoch> [technik …]   (ein Browser, seriell)
import os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright, ARGS
from PIL import Image, ImageDraw
if '--mute-audio' not in ARGS: ARGS.append('--mute-audio')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pose, geraet = sys.argv[1], sys.argv[2]
nur = sys.argv[3:]
OUT = os.path.join(ROOT, 'tests', 'shots', 'w1712', f'{pose}_{geraet}')
os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(ROOT, 'src', 'sim', 'technique.js'), encoding='utf8').read()
TECHS = {}
for m in re.finditer(r"  (\w+): \{ (?:prior: [0-9.]+, )?name: '([^']+)', teil: '([^']+)', h: \[([0-9., ]+)\].*?frame: '(\w+)'", src):
    h = [float(x) for x in m.group(4).split(',')]
    TECHS[m.group(1)] = dict(name=m.group(2), h=(h[1] + h[2]) / 2 * 1.1, frame=m.group(5))
TECHS['fallrueck'] = dict(name='Fallrückzieher', h=1.45 * 1.1, frame='rueck')
TECHS['seitfall'] = dict(name='Seitfallzieher', h=1.15 * 1.1, frame='seit')
TECHS['salto'] = dict(name='Salto-Hacke', h=1.15 * 1.1, frame='vor')
TECHS['flugkopf'] = dict(name='Flugkopfball', h=0.75 * 1.1, frame='vor')
# Etappe 0: Kopfball (Sprung), Kopfballpass zum Mitspieler – tritt ein Bein mit?
TECHS['kopf'] = dict(name='Kopfball', h=1.75, frame='vor')
TECHS['kopfpass'] = dict(name='Kopfballpass', h=1.75, frame='vor', nur='kopf', knopf='pass')
q = '?nosw&nohelp&play&startprobe=0&q=2&seed=3&action=0&replay=0' + ('&akroPose=0' if pose == 'alt' else '')
CROP = 175 if geraet == 'quer' else 150  # CSS-Pixel um den Spieler (Spielkamera unverändert)
res = {}
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, geraet)
    s.open(q)
    # Blindtest: keine Einblendungen (Technik-Name, Spielstand, Knöpfe) – nur das 3D-Bild
    s.ev("(() => { const st = document.createElement('style'); st.textContent = '* { visibility: hidden !important } canvas { visibility: visible !important }'; document.head.appendChild(st); })()")
    for tech, T in TECHS.items():
        if nur and tech not in nur: continue
        if tech in ('kopf', 'kopfpass') and pose == 'alt' and not nur: continue
        bilder = []
        for versuch in range(4):
            s.ev("__game.freeze(false); __game.newGame(); __game.game.rules.phase = 'play'; __game.bots(false); __game.human(1)")
            s.ev(f"window.BK_AIR_NUR = {T.get('nur', tech)!r}")
            s.ev("__game.placePlayer(2, 0, 0, 1); __game.placePlayer(-11, 0, 0, 0); __game.placePlayer(7.5, -3.5, Math.PI, 2); __game.placePlayer(11.5, 0, Math.PI, 3); __game.placePlayer(-8, 6, 0, 4); __game.placePlayer(-9, -6, 0, 5); __game.game.rules.updateKeepers(0, true)")
            src_pt = {'vor': (8.5, 3.5), 'seit': (2.6, 6.5), 'rueck': (-5.0, 1.2)}[T['frame']]
            Tf = 0.95 + 0.08 * versuch; g = 8.8; h0 = 0.4
            vx = (2.3 - src_pt[0]) / Tf; vz = (0 - src_pt[1]) / Tf; vy = (T['h'] - h0 + 0.5 * g * Tf * Tf) / Tf
            s.ev(f"__game.kick({{from: [{src_pt[0]}, {h0}, {src_pt[1]}], v: [{vx * 1.06:.3f}, {vy:.3f}, {vz * 1.06:.3f}]}})")
            s.ev(f"__game.press([[0.25, 0.32, {T.get('knopf', 'shot')!r}]])")
            tk = T.get('nur', tech)
            P = "g.players[1]"
            conds = [(f"{P}.air && {P}.air.go && {P}.air.tech === {tk!r}", 'Absprung'),
                     (f"{P}.air && {P}.air.go && (g.t - {P}.air.t0) >= 0.55 * ({P}.air.tc - {P}.air.t0)", 'Mitte'),
                     (f"{P}.lastKick && {P}.lastKick.tech && g.t - {P}.lastKick.t < 0.03 && !{P}.air", 'Kontakt'),
                     ("g.t >= window.__kt + 0.2", '+0,2 s'), ("g.t >= window.__kt + 0.45", '+0,45 s')]
            fr = []
            for cond, lab in conds:
                s.ev(f"__game.freezeWhen({cond!r})")
                try: s.pg.wait_for_function("__game.frozen()", timeout=6000)
                except Exception: s.ev("__game.freezeWhen('false')"); break
                if lab == 'Kontakt':
                    lk = s.ev(f"(() => {{ const k = __game.game.players[1].lastKick; window.__kt = k.t; return k.tech; }})()")
                    if lk != tk: break
                s.frames(2)
                xy = s.ev("(() => { const p = __game.game.players[1]; return __game.project([p.x, (p.jumpY || 0) + 0.6, p.z]); })()")
                p = os.path.join(OUT, f'{tech}_{len(fr)}.png'); s.pg.screenshot(path=p)
                fr.append((p, lab, xy))
                s.ev("__game.freeze(false)")
            if len(fr) == 5: bilder = fr; break
        s.ev("window.BK_AIR_NUR = null; __game.freezeWhen('false'); __game.freeze(false)")
        ok = len(bilder) == 5
        res[tech] = ok
        print(tech, 'ok' if ok else 'NICHT ERREICHT', flush=True)
        if not ok: continue
        dpr = s.ev("devicePixelRatio")
        crops = []
        for p, lab, (x, y) in bilder:
            im = Image.open(p).convert('RGB')
            c = CROP * dpr; l = max(0, min(im.width - c, x * dpr - c / 2)); t = max(0, min(im.height - c, y * dpr - c * 0.55))
            cr = im.crop((int(l), int(t), int(l + c), int(t + c))).resize((300, 300))
            cr.save(p.replace('.png', '_aus.jpg'), quality=85); crops.append((cr, lab))
        S = Image.new('RGB', (5 * 300 + 4 * 4, 300), (20, 20, 22))
        for i, (cr, lab) in enumerate(crops): S.paste(cr, (i * 304, 0))
        S.save(os.path.join(OUT, f'{tech}.jpg'), quality=85)
    print('pageerrors', len(s.errors), s.errors[:3])
    s.close()
json.dump(res, open(os.path.join(OUT, 'erreicht.json'), 'w'), indent=1)
