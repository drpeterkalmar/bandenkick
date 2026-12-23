# W2112 (Peter 21.12.: „Rabona flanken und Torschüsse“): Bildfolge der Rabona aus der normalen Spielkamera (Handy quer/hoch, Pixel 7) – Ausholen,
# Kontakt, +0,1 s, +0,2 s, +0,35 s –, daneben dieselbe Lage mit normaler Technik (?rabona=0) zum Vergleich (Blindtest), dazu Nahaufnahmen.
# Ablage: tests/shots/w2112/<geraet>/<name>.jpg (Streifen) und <name>_<i>_aus.jpg
# Aufruf: python3 tests/w2112_bilder.py <quer|hoch> [name …]   (ein Browser, seriell; name = flanke schuss flanke_l schuss_l normal_flanke normal_schuss vollspann ferse megaferse)
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright, ARGS
from PIL import Image
if '--mute-audio' not in ARGS: ARGS.append('--mute-audio')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
geraet = sys.argv[1]; NAH = '--nah' in sys.argv; nur = [a for a in sys.argv[2:] if a != '--nah']  # --nah: je Zeitpunkt 3 Nahaufnahmen (vorn, hinten, Seite)
OUT = os.path.join(ROOT, 'tests', 'shots', 'w2112', geraet); os.makedirs(OUT, exist_ok=True)
CROP = 150 if geraet == 'quer' else 130
# Spieler 1 (rechtsfuß) bzw. 2 (linksfuß), Lage x z Blick; art = was gedrückt wird
LAGEN = {
  'flanke': dict(pl=1, x=6.5, z=-5.0, f=0.0, kind='pass', r=1), 'flanke_l': dict(pl=2, x=6.5, z=5.0, f=0.0, kind='pass', r=1),
  'schuss': dict(pl=1, x=7.0, z=-2.8, f=0.35, kind='shot', r=1), 'schuss_l': dict(pl=2, x=7.0, z=2.8, f=-0.35, kind='shot', r=1),
  'normal_flanke': dict(pl=1, x=6.5, z=-5.0, f=0.0, kind='pass', r=0), 'normal_schuss': dict(pl=1, x=7.0, z=-2.8, f=0.35, kind='shot', r=0),
  'ferse': dict(pl=1, x=7.0, z=-2.8, f=3.3, kind='shot', r=0, q='&schusskegel=0'), 'vollspann': dict(pl=1, x=3.5, z=-2.0, f=0.25, kind='shot', r=0), 'megaferse': dict(pl=1, x=7.0, z=-2.8, f=3.3, kind='shot', r=0, q='&fallrueck=0'),
}
res = {}
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, geraet)
    for r, zus in ((1, ''), (0, ''), (0, '&schusskegel=0'), (0, '&fallrueck=0')):
        namen = [n for n in LAGEN if LAGEN[n]['r'] == r and LAGEN[n].get('q', '') == zus and (not nur or n in nur)]
        if not namen: continue
        s.open('?nosw&nohelp&play&startprobe=0&q=2&seed=3&action=0&replay=0' + ('&rabonaAnteil=9&rabonaSchuss=9' if r else '&rabona=0' + zus))
        s.ev("(() => { const st = document.createElement('style'); st.textContent = '* { visibility: hidden !important } canvas { visibility: visible !important }'; document.head.appendChild(st); })()")
        for n in namen:
            L = LAGEN[n]; i = L['pl']; m = 2 if i == 1 else 1
            s.ev("__game.freeze(false); __game.newGame(); __game.game.rules.phase = 'play'; __game.bots(false); __game.human(%d)" % i)
            s.ev(f"__game.placePlayer({L['x']}, {L['z']}, {L['f']}, {i}); __game.placePlayer(8.5, 0.5, 0, {m}); __game.placePlayer(-11, 0, 0, 0); __game.placePlayer(11.5, 0, Math.PI, 3); __game.placePlayer(-8, 6, 0, 4); __game.placePlayer(-9, -6, 0, 5); __game.game.rules.updateKeepers(0, true)")
            s.ev(f"""(() => {{ const g = __game.game, p = g.players[{i}], c = Math.cos(p.face), q = Math.sin(p.face);
              g.ball.place(p.x + c * 0.45, g.ball.r, p.z + q * 0.45); g.ball.v.set(c * 2, 0, q * 2); p.vx = c * 2.5; p.vz = q * 2.5; g.lastTouch = p.id; p.lastTouchT = g.t; p.letzteSpezial = null;
              p.pending = {{ kind: {L['kind']!r}, mode: 'auto', power: null, stick: null, dir: [c, q], cx: 0, cy: 0, age: 0, t: g.t, locked: false, tap: true, btn: {L['kind']!r}, immer: false }};
              window.__t0 = g.t; window.__kt = 1e9; }})()""")
            P = f"g.players[{i}]"
            conds = [(f"({P}.rabona && {P}.rabona.t > 0.09)" if r else f"g.t > window.__t0", 'Ausholen'), (f"{P}.lastKick && {P}.lastKick.t > window.__t0 - 0.001 && {P}.kickT < 0.2", 'Kontakt'),
                     ("g.t >= window.__kt + 0.1", '+0,1 s'), ("g.t >= window.__kt + 0.2", '+0,2 s'), ("g.t >= window.__kt + 0.35", '+0,35 s')]
            crops = []; tech = None
            for k, (cond, lab) in enumerate(conds):
                s.ev(f"__game.freezeWhen({cond!r})")
                try: s.pg.wait_for_function("__game.frozen()", timeout=8000)
                except Exception: s.ev("__game.freezeWhen('false')"); print(n, 'nicht erreicht:', lab, s.ev(f"JSON.stringify([__game.game.players[{i}].tech, !!__game.game.players[{i}].rabona, __game.game.rabonaZahl])")); break
                if lab == 'Kontakt': tech = s.ev(f"(() => {{ const k = __game.game.players[{i}].lastKick; window.__kt = k.t; return k.tech; }})()")
                s.frames(2)
                xy = s.ev(f"(() => {{ const p = __game.game.players[{i}]; return __game.project([p.x, 0.5, p.z]); }})()")
                p = os.path.join(OUT, f'{n}_{k}.png'); s.pg.screenshot(path=p)
                dpr = s.ev('devicePixelRatio'); im = Image.open(p).convert('RGB'); c = CROP * dpr
                l = max(0, min(im.width - c, xy[0] * dpr - c / 2)); t = max(0, min(im.height - c, xy[1] * dpr - c * 0.55))
                cr = im.crop((int(l), int(t), int(l + c), int(t + c))).resize((320, 320)); cr.save(p.replace('.png', '_aus.jpg'), quality=88); crops.append(cr)
                if NAH:
                    for w, da in (('vorn', 0.35), ('hinten', 2.75), ('seite', -1.4 if i == 1 else 1.4)):
                        s.ev(f"(() => {{ const p = __game.game.players[{i}], a = p.face + {da}; __game.cam([p.x + Math.cos(a) * 1.9, 0.75, p.z + Math.sin(a) * 1.9], [p.x, 0.5, p.z]); }})()"); s.frames(2)
                        q = os.path.join(OUT, f'nah_{n}_{k}_{w}.jpg'); s.pg.screenshot(path=q, type='jpeg'); ni = Image.open(q); m2 = min(ni.size); ni.crop(((ni.width - m2) // 2, (ni.height - m2) // 2, (ni.width + m2) // 2, (ni.height + m2) // 2)).resize((320, 320)).save(q)
                    s.ev("__game.cam(null)"); s.frames(1)
                s.ev("__game.freeze(false)")
            s.ev("__game.freezeWhen('false'); __game.freeze(false)")
            res[n] = tech; print(n, tech, len(crops), flush=True)
            if NAH and len(crops) == 5:
                S = Image.new('RGB', (5 * 324 - 4, 3 * 324 - 4), (20, 20, 22))
                for k in range(5):
                    for y, w in enumerate(('vorn', 'hinten', 'seite')): S.paste(Image.open(os.path.join(OUT, f'nah_{n}_{k}_{w}.jpg')), (k * 324, y * 324))
                S.save(os.path.join(OUT, f'nah_{n}.jpg'), quality=88)
            if crops:
                S = Image.new('RGB', (len(crops) * 324 - 4, 320), (20, 20, 22))
                for k, cr in enumerate(crops): S.paste(cr, (k * 324, 0))
                S.save(os.path.join(OUT, f'{n}.jpg'), quality=88)
    print('pageerrors', len(s.errors), s.errors[:3]); s.close()
json.dump(res, open(os.path.join(OUT, 'erreicht.json'), 'w'), indent=1)
