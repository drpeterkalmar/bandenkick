# Peter 03.12.: Richtung des Umfallens beim Hechtsprung messen (Füße→Kopf der Figur gegen Hechtrichtung und Feldrichtung).
# Aufruf: WEBGL=swiftshader python tests/hecht_richtung_mess.py [url-zusatz]
# Ausgabe je Schuss: Hechtrichtung d, Kipp-Vektor k (waagrechter Anteil), k·d (>0 = fällt zur Hechtseite),
# k·feld (>0 = fällt weg vom Tor ins Feld, <0 = ins Tor)
import sys, json
sys.path.insert(0, 'tests')
from util import *
extra = sys.argv[1] if len(sys.argv) > 1 else ''

with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'quer')
    s.open('?nosw&seed=11&play&q=0&nohelp&seitenwechsel=0' + extra, timeout=240000)
    hx = s.ev("__game.game.cage.hx")
    schuesse = [(9.5, -2, -19.5, 1.6, 6.6), (5.0, -6.0, -9.0, 1.2, 15.0), (9.5, -1.5, -19.5, 1.6, 4.4)]
    erg = []
    for (fx, fz, vx, vy, vz) in schuesse:
        for ph, cond in [('flug', "g.players[0].hand.mode === 'dive' && g.players[0].hand.t > 0.18"),
                         ('boden', "g.players[0].hand.mode === 'ground' && g.players[0].hand.t > 0.25")]:
            s.ev("__game.freeze(false); __game.newGame(); __game.game.rules.phase = 'play'; __game.bots(false)")
            s.frames(3)
            s.ev(f"__game.bots(true); __game.human(-1); __game.placePlayer({-hx + 1.0}, -0.6, 0, 0); __game.placePlayer(-2, 5, 0, 1); __game.placePlayer(-2, -5, 0, 2); __game.kick({{from:[{-hx + fx}, 0.3, {fz}], v:[{vx}, {vy}, {vz}], w:[0,0,0]}})")
            s.ev(f"__game.freezeWhen({cond!r})")
            try: s.pg.wait_for_function("__game.frozen()", timeout=120000)
            except Exception: print('  (kein Hechtsprung)', fx, fz, vz, ph); s.ev("__game.freeze(false)"); continue
            s.frames(2)
            r = s.ev("(() => { const p = __game.game.players[0]; return {face: p.face, dx: p.hand.dx, dz: p.hand.dz, k: __game.kipp(0)}; })()")
            k = r['k']; kh = (k[0] ** 2 + k[2] ** 2) ** 0.5 or 1
            kd = (k[0] * r['dx'] + k[2] * r['dz']) / kh
            kf = k[0] / kh   # Team 0 verteidigt das Tor bei -hx: Feld = +x
            erg.append({'schuss': [fx, fz, vz], 'phase': ph, 'face': round(r['face'], 2), 'd': [round(r['dx'], 2), round(r['dz'], 2)],
                        'liegt': round(kh, 2), 'k_d': round(kd, 2), 'k_feld': round(kf, 2)})
            print(erg[-1])
            s.ev("__game.freeze(false)")
    flug = [e for e in erg if e['phase'] == 'flug']; boden = [e for e in erg if e['phase'] == 'boden']
    zus = {'n': len(erg),
           'zur_hechtseite': sum(e['k_d'] > 0.3 for e in erg), 'gegen_hechtseite': sum(e['k_d'] < -0.3 for e in erg),
           'ins_tor': sum(e['k_feld'] < -0.2 for e in erg), 'ins_feld': sum(e['k_feld'] > 0.2 for e in erg)}
    print('ZUSAMMEN', json.dumps(zus))
    errs = s.errors + ['JSERR ' + e for e in s.ev('window.__errors')]
    print('Fehler:', errs[:3])
    s.close()
