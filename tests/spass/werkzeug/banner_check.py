# Gezielter Nachweis der Lesbarkeits-Reparaturen (Spielspaß-Prüfung 28.11.), hoch + quer, neu und mit Regler aus:
# Banner-Unterzeile ganz im Bild, Zeitzeile 14 px, „↻ Neues Spiel“ nach dem Abpfiff (≥ 48 px, im Bild, wirkt), Trainings-Karte
# ohne „Neuer Bestwert!“ bei 0 und ohne „()“. 0 Seitenfehler.  Aufruf: python3 tests/spass/werkzeug/banner_check.py
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from util import Server, Session, sync_playwright, ARGS
for _a in ('--disable-gpu-vsync', '--disable-frame-rate-limit'):
    if _a not in ARGS: ARGS.append(_a)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots', 'reparatur'); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(('  ✅ ' if c else '  ❌ ') + m, flush=True)
    if not c: fails.append(m)
BAN = """() => { const b = document.querySelector('.banner'), s = b.querySelector('small'); const r = (s || b).getBoundingClientRect();
  return { l: Math.round(r.left), r: Math.round(r.right), W: innerWidth, text: (s || b).innerText }; }"""
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'hoch')
    for i, form in enumerate(['hoch', 'quer']):
        if i: s.new_context(form)
        for q, neu in (('', True), ('&endknopf=0&zeitgross=0&trickplatz=0', False)):
            tag = f'{form} {"neu" if neu else "alt"}'
            s.open(f'?nosw&seed=7&q=1&play&nohelp&dauer=0.1{q}')
            # Aufstellungs-Banner wie bei „Neues Spiel“ (lange Unterzeile)
            s.ev("document.querySelector('.banner').innerHTML = 'Dein Team<small><span class=\"tz t0\">Orange: Hase, Panda, Elefant</span><span class=\"tz\">gegen Blau: Katze, Teddy, Fuchs</span></small>'; document.querySelector('.banner').classList.add('on')")
            time.sleep(0.4); b = s.ev(BAN)
            drin = b['l'] >= 0 and b['r'] <= b['W']
            ok(drin if (neu or form == 'quer') else not drin, f"{tag}: Banner-Unterzeile {'im Bild' if drin else 'abgeschnitten'} ({b['l']}…{b['r']} von {b['W']} px)")
            s.pg.screenshot(path=os.path.join(OUT, f'banner_{form}_{"neu" if neu else "alt"}.jpg'), type='jpeg', quality=75, scale='css')
            fs = s.ev("parseFloat(getComputedStyle(document.querySelector('.score small')).fontSize)")
            ok(fs == (14 if neu else 12), f'{tag}: Zeitzeile {fs} px')
            s.ev("(() => { const R = __game.game.rules; R.phase = 'play'; R.half = 2; R.clock = 2 * R.halfLen - 0.5; })()")  # Uhr vorspulen (Test)
            s.pg.wait_for_function("__game.game.rules.phase === 'end'", timeout=240000)
            t0 = time.time()
            while time.time() - t0 < 40 and not s.ev("(() => { const e = document.querySelector('.endbtn'); return getComputedStyle(e).display !== 'none'; })()"): time.sleep(0.3)
            sicht = s.ev("(() => { const e = document.querySelector('.endbtn'); const r = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' ? [Math.round(r.width), Math.round(r.height), r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight] : null; })()")
            hud = s.ev("document.querySelector('.score').innerText.replace(/\\n/g, ' ')")
            if neu:
                ok(sicht and sicht[0] >= 48 and sicht[1] >= 48 and sicht[2], f'{tag}: „↻ Neues Spiel“ sichtbar {sicht}, HUD „{hud}“')
                ok(any(w in hud for w in ('Sieg', 'Niederlage', 'Unentschieden')), f'{tag}: Ergebnis im Spielstand')
                s.pg.screenshot(path=os.path.join(OUT, f'ende_{form}.jpg'), type='jpeg', quality=75, scale='css')
                s.tap('.endbtn'); time.sleep(0.6)
                st = s.ev("__game.state()")
                ok(st['score'] == [0, 0] and st['rules']['phase'] in ('kickoff', 'play') and s.ev("!document.body.classList.contains('spielende')"), f"{tag}: Knopf startet neues Spiel ({st['score']}, {st['rules']['phase']})")
            else:
                ok(sicht is None and 'Sieg' not in hud and 'Niederlage' not in hud, f'{tag}: wie vorher kein Knopf, HUD „{hud}“')
        # Training: Torwand 0 Treffer → Karte
        if form == 'quer':
            for q, neu in (('', True), ('&endknopf=0', False)):
                s.ev("localStorage.removeItem('bk_ch_torwand')"); s.open(f'?nosw&seed=7&q=1{q}'); s.ev("__game.challenge('torwand')")
                s.ev("(() => { const C = __game.game.challenge; C.attempt = 10; C.finish(false, 'Zeit um'); C.phaseT = 99; })()")
                s.pg.wait_for_function("document.body.dataset.mode === 'result'", timeout=60000)
                rb = s.ev("document.querySelector('.overlay.on .rb').innerText")
                ok(('Neuer Bestwert' not in rb and '()' not in rb) == neu, f"Training {'neu' if neu else 'alt'}: Karte „{rb}“")
    errs = s.errors
    ok(not errs, f'0 Seitenfehler {errs[:2]}')
    s.close()
print('REPARATUR-CHECK', 'GRÜN' if not fails else f'ROT ({len(fails)})'); sys.exit(1 if fails else 0)
