# Peter 03.12.: Hechtsprung/Umfallen weg vom Tor statt ins Tor – Fotos Flug + am Boden, Schuss gerade und schräg.
# Aufruf: WEBGL=swiftshader python tests/hecht_richtung_bilder.py [unterordner] [url-zusatz]
import sys
sys.path.insert(0, 'tests')
from util import *
sub = sys.argv[1] if len(sys.argv) > 1 else 'hecht'
extra = sys.argv[2] if len(sys.argv) > 2 else ''

def shot(s, name, setup, cond, cam, timeout=200000):
    s.ev("__game.freeze(false); __game.newGame(); __game.game.rules.phase = 'play'; __game.bots(false)")
    s.frames(3)
    s.ev(setup)
    s.ev(f"__game.freezeWhen({cond!r})")
    try: s.pg.wait_for_function("__game.frozen()", timeout=timeout)
    except Exception: print('  (nicht eingefroren)', name)
    s.ev(f"__game.cam({cam[0]}, {cam[1]})")
    s.frames(4)
    k = s.ev("(() => { const p = __game.game.players[0]; return {x: +p.x.toFixed(2), z: +p.z.toFixed(2), face: +p.face.toFixed(2), mode: p.hand.mode, t: +p.hand.t.toFixed(2), dx: +p.hand.dx.toFixed(2), dz: +p.hand.dz.toFixed(2)}; })()")
    p = s.shot(name, sub); print(p, k)
    s.ev("__game.cam(null); __game.freeze(false)")

with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'quer')
    s.open('?nosw&seed=11&play&q=0&nohelp&seitenwechsel=0' + extra, timeout=240000)
    hx = s.ev("__game.game.cage.hx")
    base = f"__game.bots(true); __game.human(-1); __game.placePlayer({-hx + 1.0}, -0.6, 0, 0); __game.placePlayer(-2, 5, 0, 1); __game.placePlayer(-2, -5, 0, 2); "
    seite = [[-hx + 1.2, 1.2, 7.5], [-hx + 1.0, 0.5, -0.3]]   # von der Seite (Torlinie quer im Bild)
    vorn = [[-hx + 8.0, 2.2, -0.6], [-hx + 0.8, 0.5, -0.6]]   # aus dem Feld aufs Tor
    for art, kick in [('gerade', f"__game.kick({{from:[{-hx + 9.5}, 0.3, -2], v:[-19.5, 1.6, 6.6], w:[0,0,0]}})"),
                      ('schraeg', f"__game.kick({{from:[{-hx + 5.0}, 0.3, -6.0], v:[-9.0, 1.2, 15.0], w:[0,0,0]}})")]:
        for ph, cond in [('flug', "g.players[0].hand.mode === 'dive' && g.players[0].hand.t > 0.18"),
                         ('boden', "g.players[0].hand.mode === 'ground' && g.players[0].hand.t > 0.25"),
                         ('auf', "(g._lg = g._lg || (g.players[0].hand.mode === 'ground' ? g.t : 0)) && g.players[0].hand.mode === 'none' && g.players[0].hand.t >= 0 && (g._au = g._au || g.t) && g.t > g._au + 0.08")]:
            for cn, cam in [('seite', seite), ('vorn', vorn)]:
                shot(s, f'{art}_{ph}_{cn}', base + kick, cond, cam)
    errs = s.errors + ['JSERR ' + e for e in s.ev('window.__errors')]
    print('Fehler:', errs[:3])
    s.close()
