# W3 (Peter 02.12.2026: „optional drei Feldspieler“) – Browser-Rauchtest 4 gegen 4 im Testbrowser:
#  vier:   ?spieler=4&dauer=0.25 – acht Figuren sichtbar und im Bild (4 Orange, 4 Blau, acht verschiedene Tiere, Rückennummern, Namen),
#          danach Bot-Spiel (newGame bots) per simBis bis zum Abpfiff, Wiederholung/Highlights laufen an, 0 Seitenfehler
#  menue:  Auswahl im Pause-Menü („Spieler: 3 gegen 3 / 4 gegen 4“), gespeichert (localStorage bk_spieler), wirkt ab dem nächsten Spiel,
#          bleibt nach dem Neuladen, ?spieler=4 gewinnt gegen die gespeicherte Wahl; ohne Wahl 4 gegen 4 (Peter 02.12. abends)
#  tor:    Figur i steht bei Spieler i; Tor-Wiederholung (klassisch, im Kontakt angehalten): acht Figuren, Schützen-Figur am Kontaktpunkt
#  fanedit: Fan-Edit eines Bot-Tors mit acht Spielern, angehalten
#  zahlen: Zeichenaufrufe und Dreiecke 3 gegen 3 / 4 gegen 4 bei gleicher fester Kamera (Anstoß)
# Aufruf: flock /home/hermes/dev/.bandenkick-browser.lock nice -n 19 env WEBGL=swiftshader python3 tests/w3_rauch.py [vier menue tor fanedit zahlen]
#   (python3 mit Playwright; am Server z. B. /home/hermes/dev/online-termin/.venv/bin/python)
#   Fotos: tests/shots/grafik/w3_r_*.png. Exit 1, wenn eine Prüfung rot ist.
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'grafik'); os.makedirs(OUT, exist_ok=True)
WAHL = [a for a in sys.argv[1:] if not a.startswith('-')] or ['vier', 'menue', 'tor', 'fanedit', 'zahlen']
LANG = 600000
FARBE = {0: 0xff6a13, 1: 0x1f6fff}
SPIEL = '?nosw&nohelp&play&startprobe=0&q=1&seed=5&action=0'
fails = []

def ok(cond, msg):
    print(('  ✅ ' if cond else '  ❌ ') + msg, flush=True)
    if not cond: fails.append(msg)

def foto(s, name):
    p = os.path.join(OUT, 'w3_r_' + name + '.png'); s.pg.screenshot(path=p, timeout=240000); print('  Foto', p, flush=True); return p

def fehler(s):
    return [str(e)[:200] for e in (s.ev("window.__errors || []") or [])] + [e[:200] for e in s.errors]

def keine_fehler(s, name):
    f = fehler(s)
    ok(not f, f'{name}: keine Seitenfehler' + (' – ' + ' | '.join(f[:3]) if f else ''))

WEIT = "(() => { const c = __game.game.cage; __game.cam([0, 10.5, c.hz + 9.5], [0, 0.2, 0]); })()"
IM_BILD = "(() => __game.game.players.filter((p) => { const q = __game.project([p.x, 0.9, p.z]); return q[0] > 0 && q[0] < innerWidth && q[1] > 0 && q[1] < innerHeight; }).length)()"
SICHTBAR = "__game.figs.filter((f) => f.root && f.root.visible).length"

def schritt(name, fn, s):
    if name not in WAHL: return
    print(name, flush=True); t0 = time.time()
    try: fn(s)
    except Exception as e:
        ok(False, f'{name}: abgebrochen – ' + str(e).split('\n')[0][:200] + ' ' + str([x[:120] for x in s.errors[:3]]))
    print('  (%.0f s)' % (time.time() - t0), flush=True)

def vier(s):
    s.new_context('quer'); s.open(SPIEL + '&spieler=4&dauer=0.25', timeout=LANG)
    s.frames(3, timeout=LANG)
    st = s.state()
    ok(len(st['players']) == 8 and sum(1 for p in st['players'] if p['team'] == 0) == 4, f"?spieler=4: 8 Spieler, 4 je Mannschaft ({len(st['players'])})")
    T = s.ev("__game.teams()")
    tiere = [t['tier'] for t in T]
    ok(len(T) == 8 and [t['team'] for t in T] == [0] * 4 + [1] * 4, f'acht Figuren, 4 Orange / 4 Blau: {tiere}')
    ok(len(set(tiere)) == 8 and 'Loewe' in tiere and 'Pinguin' in tiere, 'acht verschiedene Tiere, Löwe und Pinguin dabei')
    ok([t['num'] for t in T] == [7, 10, 4, 8, 9, 11, 5, 6], f"Rückennummern {[t['num'] for t in T]}")
    ok(all(t['farbe'] == FARBE[t['team']] for t in T), 'Leibchenfarbe = Mannschaft')
    namen = [t['name'] for t in T]
    ok(namen[1] and '(du)' in namen[1] and all(namen) and ('Löwe' in ' '.join(namen)) and 'Loewe' not in ' '.join(namen), f'Namen {namen}')
    ok(s.ev(SICHTBAR) == 8, f'8 Figuren sichtbar ({s.ev(SICHTBAR)})')
    s.ev(WEIT); s.frames(4, timeout=LANG)
    ok(s.ev(IM_BILD) == 8, f'alle 8 Spieler im Bild (feste weite Kamera): {s.ev(IM_BILD)}')
    foto(s, 'anstoss_vier'); keine_fehler(s, 'Anstoß 4 gegen 4')
    s.ev("__game.cam(null)")
    # Bot gegen Bot bis zum Abpfiff (synchron), danach laufen Wiederholung/Highlights mit acht Figuren im Bild
    s.ev("__game.newGame({bots: true, seed: 2})"); s.frames(3, timeout=LANG)
    ok(len(s.state()['players']) == 8 and len(s.ev("__game.teams()")) == 8, 'Bot-Spiel 4 gegen 4 (neu gemischt, acht Figuren)')
    r = s.ev("__game.simBis(400, 'end')")
    s.frames(8, timeout=LANG)
    st = s.state()
    ok(st['rules']['phase'] == 'end', f"Abpfiff erreicht: Stand {r['score']}, Spielzeit {r['t']:.1f} s, Phase {st['rules']['phase']}")
    ok(st['faults'] == 0 if isinstance(st['faults'], int) else not st['faults'], f"keine Numerik-Notbremsen ({st['faults']})")
    rp = s.ev("__game.replay()")
    print('  Wiederholung/Highlights nach dem Abpfiff:', json.dumps({k: rp[k] for k in ('active', 'phase', 'label', 'recCount')}, ensure_ascii=False), flush=True)
    s.frames(20, timeout=LANG)
    foto(s, 'abpfiff_vier'); keine_fehler(s, 'Bot-Spiel bis zum Abpfiff')
    ok(s.ev(SICHTBAR) == 8, f'nach dem Abpfiff 8 Figuren sichtbar ({s.ev(SICHTBAR)})')

def menue(s):
    s.standard_spieler = True                             # ohne ?spieler: der Standard des Spiels (util.open hängt sonst spieler=3 an)
    s.new_context('quer'); s.open(SPIEL, timeout=LANG)   # neuer Kontext: nichts gespeichert
    s.frames(3, timeout=LANG)
    ok(len(s.state()['players']) == 8 and len(s.ev("__game.teams()")) == 8, 'ohne Wahl: 4 gegen 4, acht Figuren (Standard seit 0.16.2)')
    ok(s.ev(SICHTBAR) == 8, f'8 Figuren sichtbar ({s.ev(SICHTBAR)})')
    ok(s.ev("document.querySelector('.anzahl').textContent") == '4 gegen 4', 'Startbildschirm: „4 gegen 4“')
    s.pg.keyboard.press('Escape'); s.frames(2, timeout=LANG)
    ok(s.ev("__game.mode()") == 'pause', 'Pause-Menü offen')
    L = "document.querySelector('[data-act=\"spieler\"]').textContent"
    auf = lambda: (s.tap('.overlay.on [data-act="einst"]'), s.frames(2, timeout=LANG)); zu = lambda: (s.tap('.overlay.on [data-act="einstzu"]'), s.frames(2, timeout=LANG))  # 0.38: Wahl steht unter „Einstellungen“
    auf()
    ok(s.ev(L) == 'Spieler: 4 gegen 4', f'Knopf: {s.ev(L)}')
    s.tap('[data-act="spieler"]'); s.frames(2, timeout=LANG)
    ok(s.ev(L) == 'Spieler: 3 gegen 3 (ab dem nächsten Spiel)', f'umgeschaltet: {s.ev(L)}')
    ok(s.ev("localStorage.getItem('bk_spieler')") == '3', 'gespeichert (bk_spieler = 3)')
    ok(len(s.state()['players']) == 8, 'laufendes Spiel bleibt 4 gegen 4')
    foto(s, 'menue_wahl'); zu(); ok(s.ev("__game.mode()") == 'pause', '„Fertig“ führt zurück in die Pause')
    s.tap('[data-act="newgame"]'); s.frames(4, timeout=LANG)
    ok(len(s.state()['players']) == 6 and s.ev(SICHTBAR) == 6, f"„Neu starten“: 3 gegen 3, 6 Figuren sichtbar, die zwei neuen Tiere versteckt ({len(s.state()['players'])})")
    s.pg.keyboard.press('Escape'); s.frames(2, timeout=LANG)
    ok(s.ev(L) == 'Spieler: 3 gegen 3', f'Knopf im neuen Spiel: {s.ev(L)}')
    s.pg.keyboard.press('Escape'); s.frames(2, timeout=LANG)
    s.open(SPIEL, timeout=LANG); s.frames(3, timeout=LANG)
    ok(len(s.state()['players']) == 6, 'nach dem Neuladen: Wahl bleibt (3 gegen 3)')
    ok(s.ev("document.querySelector('.anzahl').textContent") == '3 gegen 3', 'Startbildschirm: „3 gegen 3“')
    s.open(SPIEL + '&spieler=4', timeout=LANG); s.frames(3, timeout=LANG)
    ok(len(s.state()['players']) == 8 and s.ev("localStorage.getItem('bk_spieler')") == '3', '?spieler=4 gewinnt gegen die gespeicherte Wahl (und ändert sie nicht)')
    s.pg.keyboard.press('Escape'); s.frames(2, timeout=LANG)
    auf(); s.tap('[data-act="spieler"]'); s.frames(2, timeout=LANG)   # 4 → 3 (Schalter-Wert war 4) …
    s.tap('[data-act="spieler"]'); s.frames(2, timeout=LANG)   # … → 4
    ok(s.ev("localStorage.getItem('bk_spieler')") == '4', 'zurückgestellt (bk_spieler = 4)')
    keine_fehler(s, 'Menü-Auswahl')
    s.standard_spieler = False

ZUORDNUNG = "(() => { const g = __game.game; let m = 0; g.players.forEach((p, i) => { const f = __game.figs[i]; m = Math.max(m, Math.hypot(f.root.position.x - p.x, f.root.position.z - p.z)); }); return m; })()"

def tor(s):
    s.new_context('quer'); s.open(SPIEL + '&spieler=4', timeout=LANG)
    s.frames(3, timeout=LANG)
    d = s.ev(ZUORDNUNG)
    ok(d < 0.6, f'live: Figur i steht bei Spieler i (größter Abstand {d:.2f} m)')
    # 1) klassische Wiederholung eines Bot-Tors, angehalten im Kontakt
    s.ev("__game.replayHold(null); __game.editHalt(null); __game.replayArt('klassisch'); __game.newGame({bots: true, seed: 2})")
    s.ev("__game.replayHold('kontakt', 0.5)")
    r = s.ev("__game.simBis(400)")
    s.pg.wait_for_function("(() => { const r = __game.replay(); return r.active && r.held; })()", timeout=LANG)
    s.frames(3, timeout=LANG)
    rp = s.ev("__game.replay()")
    ok(rp['active'] and bool(rp['label']), f"klassische Wiederholung 4 gegen 4: „{rp['label']}“, Stand {r['score']}")
    ok(s.ev(SICHTBAR) == 8, f'Wiederholung: 8 Figuren gestellt ({s.ev(SICHTBAR)})')
    c = rp.get('contact')
    if c:
        d = s.ev(f"(() => {{ const f = __game.figs[{c['player']}]; return Math.hypot(f.root.position.x - {c['x']}, f.root.position.z - {c['z']}); }})()")
        ok(d < 1.5, f"Wiederholung: Figur des Schützen (Platz {c['player']}) am Kontaktpunkt ({d:.2f} m)")
    else: ok(False, 'Wiederholung: kein Kontakt gefunden')
    foto(s, 'wiederholung_vier'); keine_fehler(s, 'klassische Wiederholung')
    s.ev("__game.replayHold(null); __game.replaySkip()")
    s.pg.wait_for_function("!__game.replay().active", timeout=LANG)

def fanedit(s):
    # Fan-Edit (TikTok-Stil) eines Bot-Tors, angehalten bei Clip-Zeit 2,5 s (am Server mit SwiftShader langsam: Clip läuft in Bildzeit)
    s.new_context('quer'); s.open(SPIEL + '&spieler=4', timeout=LANG)
    s.ev("__game.replayHold(null); __game.replayArt('edit'); __game.editHalt(2.5); __game.newGame({bots: true, seed: 3})")
    r = s.ev("__game.simBis(400)")
    s.pg.wait_for_function("(() => { const r = __game.replay(); return r.active && r.edit && r.held; })()", timeout=LANG)
    s.frames(3, timeout=LANG)
    rp = s.ev("__game.replay()")
    ok(rp['edit'] is not None, f"Fan-Edit 4 gegen 4 angehalten: Einstellung {rp['edit']['cam'] if rp['edit'] else None}, Schütze Platz {rp['edit']['schuetze'] if rp['edit'] else None}, „{rp['label']}“")
    foto(s, 'fanedit_vier'); keine_fehler(s, 'Fan-Edit')
    s.ev("__game.editHalt(null)")

def zahlen(s):
    werte = {}
    for n in (3, 4):
        s.new_context('quer'); s.open(SPIEL + f'&spieler={n}', timeout=LANG)
        s.ev(WEIT); s.frames(6, timeout=LANG)
        werte[n] = s.ev("(() => { const i = __game.info(); return { calls: i.calls, dreiecke: i.triangles }; })()")
        if n == 3: foto(s, 'anstoss_drei')
        keine_fehler(s, f'{n} gegen {n}')
    print('  Zeichenaufrufe/Dreiecke (feste weite Kamera, Anstoß):', json.dumps(werte), flush=True)
    ok(werte[4]['calls'] > werte[3]['calls'], f"4 gegen 4 zeichnet mehr: {werte[3]['calls']} → {werte[4]['calls']} Aufrufe, {werte[3]['dreiecke']} → {werte[4]['dreiecke']} Dreiecke")

with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'quer')
    for name, fn in (('vier', vier), ('menue', menue), ('tor', tor), ('fanedit', fanedit), ('zahlen', zahlen)): schritt(name, fn, s)
    s.close()
print('\n' + ('ALLE GRÜN' if not fails else f'{len(fails)} ROT: ' + ' | '.join(fails[:6])), flush=True)
sys.exit(1 if fails else 0)
