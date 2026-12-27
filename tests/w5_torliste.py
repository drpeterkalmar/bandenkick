# Wunsch 09.12.2026 (Peter: „Und mehr Highlights. Und jedes Tor als replay verfügbar machen“) – Browser-Prüfung Teil H:
#  Bot-Spiel mit kurzer Halbzeit (?dauer=0.3, seed 28: 1 Tor in der 1. HZ, 3 im Spiel; bis 0.37 seed 25, dort fällt inzwischen nur noch 1 Tor) per simBis bis zur Halbzeit bzw. zum Abpfiff,
#  Highlight-Folge als TV-Wiederholung (Einstellung „Normal“): Tippen = nächster Clip, „Überspringen“ = ganze Folge vorbei;
#  Knopf „⚽ Tore“ (Halbzeit, Abpfiff), Liste mit so vielen Zeilen wie Tore, erste Zeile antippen → Wiederholung → zurück in der
#  Liste, Fan-Cam-Einstellung → Fan-Edit aus der Liste, Knöpfe ≥ 48 px, quer rollbar mit stehendem Schließen-Knopf, Pause-Menü,
#  H4: Szene ohne Tor (seed 28: eine Parade) füllt die Abpfiff-Folge auf, als TV-Wiederholung auch bei „mit Fan-Cam“,
#  neues Spiel gibt die Clips frei („Noch kein Tor“), 0 Seitenfehler. Fotos der Liste quer 844×390 und hoch 390×844.
# Aufruf (am Server nur über den Starter):
#   ~/.hermes/profiles/fable/rogwait/browser_lauf.sh 1700 env WEBGL=swiftshader /home/hermes/dev/online-termin/.venv/bin/python -u tests/w5_torliste.py [alt]
#   (alt = eigener Aufruf mit den Alt-Schaltern ?hlHalb=2&hlEnde=3&hlart=edit&torliste=0&hlszenen=0)
# Fotos: tests/shots/w5/torliste_quer.png, torliste_hoch.png. Exit 1, wenn eine Prüfung rot ist.
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import util
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'w5'); os.makedirs(OUT, exist_ok=True)
util.DEVICES['w5quer'] = dict(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent=util.UA)
LANG = 600000
SPIEL = '?nosw&nohelp&play&startprobe=0&q=1&seed=5&action=0&dauer=0.3'
SEED = 28
fails = []
T0 = time.time()

def ok(cond, msg):
    print(('  ✅ ' if cond else '  ❌ ') + msg + '  (%.0f s)' % (time.time() - T0), flush=True)
    if not cond: fails.append(msg)

def foto(s, name):
    p = os.path.join(OUT, name + '.png'); s.pg.screenshot(path=p, timeout=300000); print('  Foto', p, flush=True); return p

def fehler(s):
    return [str(e)[:200] for e in (s.ev("window.__errors || []") or [])] + [e[:200] for e in s.errors]

def warte(s, js, sek=300):
    s.pg.wait_for_function(js, polling=400, timeout=sek * 1000)

HL = "__game.highlights()"
TL = "__game.torliste()"
TITEL = "document.querySelector('#replay .rp-label b').textContent"
# Folge abwarten; eine gewöhnliche Tor-Wiederholung davor (letztes Tor) überspringen
FOLGE_LAEUFT = """(() => { const h = __game.highlights(), r = __game.replay();
  if (r.active && !h.laeuft && r.real > 0.35) __game.replaySkip(); return h.laeuft && r.active && r.real > 0.05; })()"""

def tippe_mitte(s):
    vp = s.pg.viewport_size
    s.pg.touchscreen.tap(vp['width'] / 2, vp['height'] * 0.45)

def main():
    with Server() as srv, sync_playwright() as pw:
        s = Session(pw, srv.base, 'w5quer')
        s.open(SPIEL, timeout=LANG)
        print('Start %.0f s, WebGL: %s' % (s.boot_s, s.gl), flush=True)
        s.ev("__game.replayArt('klassisch')")
        s.ev(f"__game.newGame({{bots: true, seed: {SEED}}})")
        r = s.ev("__game.simBis(400, 'halftime')")
        hz1 = s.ev("__game.game.rules.goals.length")
        print('Halbzeit', r, 'Tore 1. HZ', hz1, flush=True)

        # --- Halbzeit-Folge: TV-Wiederholung, Tippen = nächster Clip ---
        warte(s, FOLGE_LAEUFT)
        h = s.ev(HL); sz1 = len([x for x in s.ev("__game.hlSpeicher().szenen") if x['halbzeit'] == 1])
        ok(h['art'] == 'halbzeit' and h['n'] == min(4, hz1 + sz1) and h['i'] == 0, f"Halbzeit-Folge läuft: {h['n']} Clips (Tore 1. HZ {hz1}, Szenen {sz1}), Clip {h['i'] + 1}")
        ok(s.ev("__game.replay().edit") is None, 'Einstellung „Normal“: Highlight als TV-Wiederholung (kein Fan-Edit)')
        t1 = s.ev(TITEL); ok(t1.startswith(('⭐ HALBZEIT-HIGHLIGHTS 1/', '🧤 GLANZPARADE 1/', '💥 PFOSTEN 1/')), f'Titel der TV-Wiederholung: {t1}')
        ok(s.ev(TL)['skipSichtbar'], 'Knopf „Überspringen“ sichtbar')
        if h['n'] >= 2:
            warte(s, "__game.replay().real > 0.45")
            tippe_mitte(s)
            warte(s, "__game.highlights().i === 1 && __game.replay().active", 120)
            h2 = s.ev(HL); t2 = s.ev(TITEL)
            ok(h2['art'] == 'halbzeit' and h2['i'] == 1 and t2.startswith(('⭐ HALBZEIT-HIGHLIGHTS 2/', '🧤 GLANZPARADE 2/', '💥 PFOSTEN 2/')), f'Tippen = nächster Clip ({t2})')
        # Rest der Folge wegtippen
        for _ in range(8):
            if s.ev("__game.highlights().art") is None: break
            try: warte(s, "__game.replay().real > 0.45 || __game.highlights().art === null", 120)
            except Exception: break
            if s.ev("__game.highlights().art") is None: break
            tippe_mitte(s); time.sleep(0.5)
        warte(s, "__game.highlights().art === null && !__game.replay().active", 120)
        ph = s.ev("__game.state().rules.phase")
        if ph == 'halftime':
            try:
                warte(s, "__game.torliste().knopfSichtbar", 30); ok(True, 'Halbzeitpause: Knopf „⚽ Tore“ sichtbar')
                s.tap('.tl-knopf')
                warte(s, "__game.torliste().listeSichtbar", 30)
                g0 = s.ev("__game.game.t"); time.sleep(1.5)
                ok(s.ev(TL)['zeilen'] == hz1 and s.ev("__game.game.t") == g0 and s.ev("__game.state().rules.phase") == 'halftime', f"Halbzeitpause: Liste mit {s.ev(TL)['zeilen']} Zeilen, Halbzeitpause wartet")
                s.tap('.tl-zu')
                warte(s, "!__game.torliste().offen", 30)
                warte(s, f"__game.game.t > {g0} + 0.05", 60)
                ok(True, 'Halbzeitpause: nach dem Schließen läuft das Spiel weiter')
            except Exception as e: ok(s.ev("__game.state().rules.phase") != 'halftime', 'Halbzeitpause: Knopf/Liste (Pause schon vorbei?) ' + str(e).split(chr(10))[0][:120])
        else: print('  (Halbzeitpause schon vorbei:', ph, ')', flush=True)

        # --- Abpfiff-Folge mit Einstellung „mit Fan-Cam“: Szenen (H4) als TV-Wiederholung, Tore als Fan-Edit; „Überspringen“ = Ende ---
        s.ev("__game.replayArt('edit')")
        r = s.ev("__game.simBis(400, 'end')")
        tore = s.ev("__game.game.rules.goals.length")
        sp = s.ev("__game.hlSpeicher()")
        print('Abpfiff', r, 'Tore', tore, 'Szenen', sp['szenen'], flush=True)
        warte(s, FOLGE_LAEUFT)
        h = s.ev(HL)
        ok(h['art'] == 'ende' and h['n'] == min(6, sp['clips']), f"Folge nach dem Abpfiff läuft: {h['n']} Clips (Tore {tore}, Szenen {len(sp['szenen'])})")
        if sp['szenen']:
            t1 = s.ev(TITEL); lab = s.ev("document.querySelector('#replay .rp-label span').textContent")
            ok(s.ev("__game.replay().edit") is None and t1.startswith(('🧤 GLANZPARADE', '💥 PFOSTEN')), f'H4: Szene zuerst, als TV-Wiederholung trotz „mit Fan-Cam“ ({t1} · {lab})')
        if h['n'] >= 3:
            warte(s, "__game.replay().real > 0.45")
            tippe_mitte(s)
            warte(s, "__game.highlights().i === 1 && __game.replay().active", 120)
            ok(s.ev("__game.highlights().i") == 1, 'Abpfiff: Tippen = nächster Clip')
            if len(sp['szenen']) == 1:
                ok(s.ev("__game.replay().edit") is not None and (s.ev("__game.highlights().titel") or '').startswith('⭐ HIGHLIGHTS 2/'), f"„mit Fan-Cam“: Tor-Highlight als Fan-Edit ({s.ev('__game.highlights().titel')})")
        warte(s, "__game.replay().real > 0.45")
        i_vor = s.ev("__game.highlights().i")
        s.tap('.hl-skip')
        try:
            warte(s, "__game.highlights().art === null && !__game.replay().active", 25)
            ok(True, f'„Überspringen“ bei Clip {i_vor + 1} von {h["n"]}: ganze Folge vorbei')
        except Exception:
            ok(False, f'„Überspringen“: Folge läuft weiter ({s.ev(HL)})')
        ok(s.ev("document.body.classList.contains('tordesspiels')"), 'danach Knopf „Tor des Spiels“')
        s.ev("__game.replayArt('klassisch')")

        # --- Tor-Liste nach dem Abpfiff ---
        warte(s, "__game.torliste().knopfSichtbar", 120)
        ok(True, 'Knopf „⚽ Tore“ nach dem Abpfiff sichtbar (nach dem Banner)')
        ov = s.overlaps(['.tds', '.endbtn', '.tl-knopf'])
        ok(not ov, 'Knöpfe nach dem Abpfiff überdecken sich nicht' + (f': {ov}' if ov else ''))
        s.tap('.tl-knopf')
        warte(s, "__game.torliste().listeSichtbar", 60)
        t = s.ev(TL)
        ok(t['zeilen'] == tore == len(t['eintraege']) and t['mitClip'] == tore, f"Liste: {t['zeilen']} Zeilen bei {tore} Toren, {t['mitClip']} mit ▶")
        ok(t['eintraege'][-1]['stand'] == s.ev("__game.state().score"), f"letzte Zeile = Endstand {t['eintraege'][-1]['stand']}")
        print('  Einträge:', json.dumps(t['eintraege'], ensure_ascii=False), flush=True)
        g0 = s.ev("__game.game.t"); time.sleep(1.5)
        ok(s.ev("__game.game.t") == g0, 'Simulation steht still, solange die Liste offen ist')
        klein = s.small_buttons(); ok(not klein, 'quer: alle sichtbaren Knöpfe ≥ 48 px und im Bild' + (f': {klein}' if klein else ''))
        foto(s, 'torliste_quer')
        # erste Zeile → Wiederholung → zurück in der Liste
        s.tap('.tl-z')
        warte(s, "__game.replay().active", 60)
        ok(s.ev("__game.replay().edit") is None and s.ev(TITEL) == '⚽ TOR 1', f'Zeile 1: TV-Wiederholung läuft ({s.ev(TITEL)})')
        ok(not s.ev(TL)['listeSichtbar'], 'Liste während der Wiederholung ausgeblendet')
        warte(s, "__game.replay().real > 0.45"); tippe_mitte(s)
        warte(s, "!__game.replay().active && __game.torliste().listeSichtbar", 300)
        ok(s.ev(TL)['offen'], 'nach der Wiederholung zurück in der Liste')
        # Einstellung „mit Fan-Cam“ → Fan-Edit aus der Liste
        s.ev("__game.replayArt('edit')")
        s.tap('.tl-z:nth-child(2)')
        warte(s, "__game.replay().active", 60)
        ok(s.ev("__game.replay().edit") is not None and s.ev("__game.highlights().titel") == '⚽ TOR 2', f"„mit Fan-Cam“: Zeile 2 als Fan-Edit ({s.ev('__game.highlights().titel')})")
        warte(s, "__game.replay().real > 0.45"); tippe_mitte(s)
        warte(s, "!__game.replay().active && __game.torliste().listeSichtbar", 300)
        s.ev("__game.replayArt('aus')")
        s.tap('.tl-z')
        warte(s, "__game.replay().active", 60)
        ok(s.ev("__game.replay().edit") is None, '„Aus“: aus der Liste ausdrücklich gewählt → TV-Wiederholung')
        warte(s, "__game.replay().real > 0.45"); tippe_mitte(s)
        warte(s, "!__game.replay().active && __game.torliste().listeSichtbar", 300)
        s.ev("__game.replayArt('klassisch')")
        # quer rollbar mit stehendem Schließen-Knopf: Liste künstlich auf 16 Zeilen verlängern
        roll = s.ev("""(() => { const L = document.querySelector('.tl-liste'), R = document.querySelector('.tl-rollen');
          const z = L.innerHTML; L.innerHTML = z + z + z + z; R.scrollTop = 99999;
          const zu = document.querySelector('.tl-zu').getBoundingClientRect(), k = document.querySelector('.tl-karte').getBoundingClientRect();
          const out = { scrollH: R.scrollHeight, clientH: R.clientHeight, scrollTop: R.scrollTop, zuTop: zu.top, zuBottom: zu.bottom, karteBottom: k.bottom, H: innerHeight,
            touch: getComputedStyle(R).touchAction + ' / ' + getComputedStyle(L.firstElementChild).touchAction };
          L.innerHTML = z; R.scrollTop = 0; return out; })()""")
        ok(roll['scrollH'] > roll['clientH'] and roll['scrollTop'] > 0 and roll['zuTop'] >= 0 and roll['zuBottom'] <= roll['H'] and roll['karteBottom'] <= roll['H'] + 1,
           f"quer: 16 Zeilen rollen in der Liste, Schließen-Knopf bleibt im Bild ({roll})")
        # hoch 390×844
        s.pg.set_viewport_size({'width': 390, 'height': 844}); s.frames(3)
        ok(s.ev("document.body.classList.contains('hoch')") and s.ev(TL)['listeSichtbar'], 'hoch: Liste sichtbar')
        klein = s.small_buttons(); ok(not klein, 'hoch: alle sichtbaren Knöpfe ≥ 48 px und im Bild' + (f': {klein}' if klein else ''))
        foto(s, 'torliste_hoch')
        s.pg.set_viewport_size({'width': 844, 'height': 390}); s.frames(2)
        # schließen → Spiel weiter
        s.tap('.tl-zu')
        warte(s, "!__game.torliste().offen && !__game.torliste().listeSichtbar", 30)
        ok(s.ev("__game.mode()") == 'play', 'Schließen: zurück im Spiel')
        # Pause-Menü (☰) → „⚽ Tore“ → Liste → Schließen → wieder Pause-Menü
        s.tap('.hud-top .iconbtn')
        warte(s, "__game.mode() === 'pause'", 30)
        ok(s.ev(TL)['menuKnopf'] and s.pg.locator('.tl-menu').is_visible(), 'Pause-Menü: Eintrag „⚽ Tore“')
        s.tap('.tl-menu')
        warte(s, "__game.torliste().listeSichtbar", 30)
        ok(s.ev("__game.mode()") == 'play' and s.ev(TL)['zeilen'] == tore, 'Pause-Menü → Liste')
        s.tap('.tl-zu')
        warte(s, "__game.mode() === 'pause'", 30)
        ok(True, 'Schließen → wieder im Pause-Menü')
        s.ev("document.querySelector('[data-act=\"resume\"]').click()")
        # neues Spiel: Clips frei, Liste leer
        s.ev("__game.newGame({bots: true, seed: 3})"); s.ev("__game.simBis(2, 'nichts')")
        sp = s.ev("__game.hlSpeicher()")
        ok(sp['clips'] == 0 and sp['hlGameAktuell'], f'neues Spiel: Clips des alten Spiels freigegeben ({sp})')
        s.ev("__game.torlisteAuf('spiel')")
        warte(s, "__game.torliste().listeSichtbar", 30)
        t = s.ev(TL)
        ok(t['leer'] and t['zeilen'] == 0, 'ohne Tor: Liste „Noch kein Tor“')
        s.ev("__game.torlisteZu()")
        f = fehler(s)
        ok(not f, 'keine Seitenfehler' + (' – ' + ' | '.join(f[:3]) if f else ''))
        ok(len(s.ev("window.__audioCalls || []")) <= 1, 'höchstens ein AudioContext')
        s.close()

# Alt-Schalter (eigener Aufruf, eigene Seite): ?hlHalb=2&hlEnde=3&hlart=edit&torliste=0&hlszenen=0 = Ablauf bis 08.12. – Highlights als
# Fan-Edit auch bei „Normal“, Halbzeit 2, Abpfiff 3 (bestes zuletzt), kein Knopf „⚽ Tore“, kein Eintrag im Pause-Menü
def alt():
    with Server() as srv, sync_playwright() as pw:
        s = Session(pw, srv.base, 'w5quer')
        s.open(SPIEL + '&hlHalb=2&hlEnde=3&hlart=edit&torliste=0&hlszenen=0', timeout=LANG)
        s.ev("__game.replayArt('klassisch')")
        s.ev(f"__game.newGame({{bots: true, seed: {SEED}}})")
        s.ev("__game.simBis(400, 'halftime')")
        warte(s, FOLGE_LAEUFT)
        h = s.ev(HL)
        ok(h['art'] == 'halbzeit' and h['n'] == 2 and s.ev("__game.replay().edit") is not None, f"alt: Halbzeit 2 Clips als Fan-Edit trotz „Normal“ ({h['titel']})")
        warte(s, "__game.replay().real > 0.45"); s.tap('.hl-skip')
        warte(s, "__game.highlights().art === null && !__game.replay().active", 60)
        s.ev("__game.simBis(400, 'end')")
        warte(s, FOLGE_LAEUFT)
        h = s.ev(HL)
        ok(h['art'] == 'ende' and h['n'] == 3 and s.ev("__game.replay().edit") is not None and not s.ev("__game.hlSpeicher().szenen"), f"alt: Abpfiff 3 Clips als Fan-Edit, keine Szenen ({h['titel']})")
        warte(s, "__game.replay().real > 0.45"); s.tap('.hl-skip')
        warte(s, "__game.highlights().art === null && !__game.replay().active", 60)
        time.sleep(2); s.frames(3)
        t = s.ev(TL)
        ok(not t['an'] and not t['knopfSichtbar'] and not t['menuKnopf'] and s.ev("document.body.classList.contains('tordesspiels')"), f"alt: kein „⚽ Tore“ (Knopf, Menü), „Tor des Spiels“ da ({t['an']}, {t['knopfSichtbar']}, {t['menuKnopf']})")
        f = fehler(s)
        ok(not f, 'alt: keine Seitenfehler' + (' – ' + ' | '.join(f[:3]) if f else ''))
        s.close()

try:
    if 'alt' in sys.argv[1:]: alt()
    else: main()
except Exception as e:
    ok(False, 'abgebrochen – ' + str(e).split('\n')[0][:300])
print(f"\n{'ALLES GRÜN' if not fails else str(len(fails)) + ' ROT'} (%.0f s)" % (time.time() - T0), flush=True)
sys.exit(1 if fails else 0)
