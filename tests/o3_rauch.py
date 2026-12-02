# Rauchtest für Optik 3 als Standard (ohne ?optik-Schalter) im Testbrowser: 0 Fehler auf allen Wegen, die das Bild neu aufbauen
# oder umschalten – Menü, Start über die Knöpfe, Lichtwechsel hin und zurück, Tor-Wiederholung, Übung, Stufen 0/1/2, Drehen des
# Geräts, ?deko=0, ?optik=1. Dazu Draw-Calls und Dreiecke je Stufe gegen Optik 2 (was kostet die neue Kulisse).
# Aufruf: WEBGL=swiftshader python tests/o3_rauch.py [schritt,schritt …]   Schritte: menue licht tor uebung stufen drehen aus
#   BASE=https://… prüft die veröffentlichte Fassung. Fotos: tests/shots/grafik/o3r_*.png. Exit 1, wenn eine Prüfung rot ist.
import os, sys, time, json, contextlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'grafik'); os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('BASE')
WAHL = [a for a in sys.argv[1:] if not a.startswith('-')] or ['menue', 'licht', 'tor', 'uebung', 'stufen', 'drehen', 'aus']
LANG = 400000
fails = []
def ok(cond, msg):
    print(('  ✅ ' if cond else '  ❌ ') + msg, flush=True)
    if not cond: fails.append(msg)

O3 = "(() => { const o = window.__game && __game.o3; return o ? { aus: o.aus, teile: Object.keys(o.teile || {}) } : null; })()"
INFO = "(() => { const i = __game.info(); return { calls: i.calls, dreiecke: i.triangles, punkte: i.points, programme: i.programs, stufe: i.quality.level, schatten: i.shadows, kino: i.kino ? i.kino.stages : null }; })()"

def foto(s, name):
    p = os.path.join(OUT, 'o3r_' + name + '.png'); s.pg.screenshot(path=p, timeout=240000); return p

def fehler(s):
    return [str(e)[:200] for e in (s.ev("window.__errors || []") or [])] + [e[:200] for e in s.errors]

def stand(s, name, o3_an=True):
    o = s.ev(O3); f = fehler(s)
    ok(not f, f'{name}: keine Fehler' + (' – ' + ' | '.join(f[:3]) if f else ''))
    if o3_an: ok(o is not None and not o['aus'] and len(o['teile']) == 3, f'{name}: Optik 3 an, alle drei Teile gebaut ({o})')
    else: ok(o is None, f'{name}: Optik 3 aus ({o})')

def mittel(p, box=None):
    im = Image.open(p).convert('RGB'); W, H = im.size
    if box: im = im.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)))
    px = list(im.getdata()); n = len(px)
    return [round(sum(c[i] for c in px) / n, 1) for i in range(3)]

def schritt(name, fn, s):
    if name not in WAHL: return
    print(name, flush=True); t0 = time.time()
    try: fn(s)
    except Exception as e:
        ok(False, f'{name}: abgebrochen – ' + str(e).split('\n')[0][:200] + ' ' + str([x[:120] for x in s.errors[:3]]))
    print('  (%.0f s)' % (time.time() - t0), flush=True)

SPIEL = '?nosw&nohelp&play&startprobe=0&seed=5&action=0&replay=0'

def menue(s):
    s.new_context('kleinhoch'); s.open('?nosw&solo=1&seed=11&q=1', timeout=LANG)
    s.frames(4, timeout=LANG)
    ok(s.ev("__game.mode()") == 'menu', 'Menü offen (' + str(s.ev("__game.mode()")) + ')')
    foto(s, 'menue_hoch'); stand(s, 'Menü hochkant')
    s.tap('[data-act="play"]'); s.frames(3, timeout=LANG)
    if s.ev("__game.mode()") == 'help': s.tap('[data-act="helpok"]'); s.frames(3, timeout=LANG)
    s.wait_sim(1.0, timeout=LANG); s.frames(3, timeout=LANG)
    st = s.state()
    ok(st['mode'] == 'play' and st['cam'] == 'hoch', f"Start über die Knöpfe: Spiel läuft, Kamera {st['cam']}")
    foto(s, 'start_hoch'); stand(s, 'Spielstart hochkant')

def licht(s):
    s.new_context('klein'); s.open(SPIEL + '&q=1&licht=tag', timeout=LANG)
    s.ev("__game.game.rules.phase = 'play'"); s.wait_sim(1.5, timeout=LANG)
    s.ev("__game.freeze(true)"); s.frames(4, timeout=LANG)
    # freeze hält nur das Spiel an, die Kamera gleitet noch nach. Erst fotografieren, wenn feste Punkte im Bild stillstehen –
    # sonst sind die Fotos vor und nach dem Lichtwechsel um einige Pixel versetzt und schmale Messfelder an Kanten schlagen aus
    # (live gesehen: 5 Pixel Versatz, „Wand links“ 8 von 255 daneben, mit Versatz herausgerechnet 1).
    PUNKTE = "__game.project([0, 0, 0]).concat(__game.project([14, 0, 8]), __game.project([-14, 0, -8]))"
    alt, ruhig, runden = s.ev(PUNKTE), False, 0
    for runden in range(1, 41):
        s.frames(3, timeout=LANG); neu = s.ev(PUNKTE)
        ruhig = max(abs(x - y) for x, y in zip(alt, neu)) < 0.2; alt = neu
        if ruhig: break
    ok(ruhig, f'Kamera steht vor dem ersten Foto (nach {runden} × 3 Bildern)')
    a = foto(s, 'licht_a_tag'); ia = s.ev(INFO); vor = s.ev(PUNKTE)
    klick = "document.querySelector('[data-act=\"licht\"]').click()"
    s.ev(klick); s.frames(5, timeout=LANG)
    lab = s.ev("document.querySelector('[data-act=\"licht\"]').textContent")
    ok('Abend' in lab, f'Knopf schaltet auf Abend ({lab})')
    b = foto(s, 'licht_b_abend'); ib = s.ev(INFO)
    s.ev(klick); s.ev(klick); s.frames(5, timeout=LANG)   # Abend → automatisch → Tag (unabhängig von der Uhrzeit)
    lab = s.ev("document.querySelector('[data-act=\"licht\"]').textContent")
    ok(lab.strip() == 'Licht: Tag', f'Knopf wieder auf Tag ({lab})')
    c = foto(s, 'licht_c_tag'); ic = s.ev(INFO)
    nach = s.ev(PUNKTE)
    ok(max(abs(x - y) for x, y in zip(vor, nach)) < 0.5, f'Kamera unverändert zwischen den Tag-Fotos (größte Verschiebung {max(abs(x - y) for x, y in zip(vor, nach)):.2f} Pixel)')
    # Bloom nur abends: tagsüber legte er einen Schein um die Kuscheltiere (las sich als Glanz) und kostet fünf Durchgänge je Bild
    if ia.get('kino') is not None:
        ok('bloom' not in ia['kino'] and 'bloom' in ib['kino'] and 'bloom' not in ic['kino'], f"Bloom nur abends (Tag {'bloom' in ia['kino']}, Abend {'bloom' in ib['kino']}, wieder Tag {'bloom' in ic['kino']})")
    # Tag nach dem Umweg über den Abend muss wie der Tag davor aussehen (Spiel angehalten, also dieselbe Szene)
    for nm, box in [('ganzes Bild', None), ('Rasen', (0.61, 0.41, 0.83, 0.56)), ('Umgebung oben links', (0.0, 0.15, 0.065, 0.27)), ('Bande vorn', (0.2, 0.88, 0.7, 0.98)), ('Wand links', (0.005, 0.36, 0.045, 0.56))]:
        ma, mb, mc = mittel(a, box), mittel(b, box), mittel(c, box)
        d = max(abs(x - y) for x, y in zip(ma, mc))
        ok(d <= 5, f'Tag → Abend → Tag, {nm}: vorher {ma}, Abend {mb}, nachher {mc} (Abweichung {d:.1f} von 255)')
    print('  Draw-Calls Tag/Abend:', {k: v for k, v in ia.items() if k != 'kino'}, {k: v for k, v in ib.items() if k != 'kino'}, flush=True)
    stand(s, 'Lichtwechsel')

def tor(s):
    s.new_context('klein'); s.open('?nosw&nohelp&play&startprobe=0&q=1&seed=3&licht=tag', timeout=LANG)
    s.ev("__game.replayHold(null); __game.editHalt(null); __game.replayArt('klassisch'); __game.newGame({bots: true, seed: 2})")
    s.ev("__game.replayHold('kontakt', 0.5)")   # Abschnitte der Wiederholung „Normal“: aufbau, kontakt, fancam
    r = s.ev("__game.simBis(400)")
    s.pg.wait_for_function("__game.replay().active", timeout=LANG)
    s.pg.wait_for_function("(() => { const r = __game.replay(); return r.active && r.held; })()", timeout=LANG)
    s.frames(4, timeout=LANG)
    rp = s.ev("__game.replay()")
    ok(rp['active'], f"Tor-Wiederholung läuft ({rp.get('phase')}, {rp.get('label')}, Stand {r['score']})")
    foto(s, 'tor_wiederholung'); stand(s, 'Tor-Wiederholung')
    s.ev("__game.replayHold(null); __game.editHalt(null); __game.replaySkip()")
    s.pg.wait_for_function("!__game.replay().active", timeout=LANG)
    s.frames(6, timeout=LANG)
    ok(s.ev("__game.mode()") == 'play', 'nach der Wiederholung läuft das Spiel weiter')
    foto(s, 'nach_wiederholung'); stand(s, 'nach der Wiederholung')

def uebung(s):
    s.new_context('klein'); s.open('?nosw&nohelp&q=1&seed=11&licht=abend', timeout=LANG)
    s.ev("__game.challenge('torwand')"); s.frames(8, timeout=LANG)
    foto(s, 'uebung_abend'); stand(s, 'Übung Torwand am Abend (' + str(s.ev("__game.mode()")) + ')')

def stufen(s):
    werte = {}
    for name, dev, q in [('q0_tag', 'klein', 'q=0&licht=tag'), ('q2_desktop_abend', 'desktop', 'q=2&licht=abend'), ('q1_tag', 'klein', 'q=1&licht=tag')]:
        s.new_context(dev); s.open(SPIEL + '&' + q, timeout=LANG)
        s.ev("__game.game.rules.phase = 'play'"); s.wait_sim(1.5, timeout=LANG); s.frames(3, timeout=LANG)
        foto(s, name); werte[name] = {k: v for k, v in s.ev(INFO).items() if k != 'kino'}; stand(s, 'Stufe ' + name)
    for name, dev, q in [('q0_tag', 'klein', 'q=0&licht=tag'), ('q1_tag', 'klein', 'q=1&licht=tag')]:
        s.new_context(dev); s.open(SPIEL + '&optik=2&' + q, timeout=LANG)
        s.ev("__game.game.rules.phase = 'play'"); s.wait_sim(1.5, timeout=LANG); s.frames(3, timeout=LANG)
        werte[name + ' Optik 2'] = {k: v for k, v in s.ev(INFO).items() if k != 'kino'}; stand(s, 'Optik 2 ' + name, o3_an=False)
    for k, v in werte.items(): print('  %-22s %s' % (k, json.dumps(v)), flush=True)

def drehen(s):
    s.new_context('klein'); s.open(SPIEL + '&q=1&licht=tag', timeout=LANG)
    s.ev("__game.game.rules.phase = 'play'"); s.wait_sim(1.0, timeout=LANG)
    s.pg.set_viewport_size({'width': 412, 'height': 915}); time.sleep(0.5); s.frames(6, timeout=LANG)
    ok(s.state()['cam'] == 'hoch', 'nach dem Drehen: Kamera hochkant')
    foto(s, 'gedreht_hoch')
    s.pg.set_viewport_size({'width': 915, 'height': 412}); time.sleep(0.5); s.frames(6, timeout=LANG)
    ok(s.state()['cam'] == 'quer', 'zurückgedreht: Kamera quer')
    foto(s, 'gedreht_quer'); stand(s, 'Drehen')

def aus(s):
    for name, q in [('?deko=0', 'deko=0&q=1'), ('?optik=1', 'optik=1&q=1&licht=tag')]:
        s.new_context('klein'); s.open(SPIEL + '&' + q, timeout=LANG)
        s.ev("__game.game.rules.phase = 'play'"); s.wait_sim(1.0, timeout=LANG); s.frames(3, timeout=LANG)
        foto(s, 'aus_' + q.split('&')[0].replace('=', '')); stand(s, name, o3_an=False)

with (contextlib.nullcontext() if BASE else Server()) as srv, sync_playwright() as pw:
    s = Session(pw, BASE or srv.base, 'klein')
    print('Fassung:', BASE or 'lokal', flush=True)
    for name, fn in [('menue', menue), ('licht', licht), ('tor', tor), ('uebung', uebung), ('stufen', stufen), ('drehen', drehen), ('aus', aus)]:
        schritt(name, fn, s)
    s.close()
print('\n' + ('ALLE GRÜN' if not fails else f'{len(fails)} ROT:\n  ' + '\n  '.join(fails)), flush=True)
sys.exit(1 if fails else 0)
