# Wunsch 09.12.2026 (Peter: „Und mehr Teamfarben wählbar oder zufall.“) – Browser-Prüfung Teil F in EINEM Seitenaufruf
# (plus ein kurzer zweiter Aufruf mit ?farbwahl=0):
#  (0.38, Peter 27.12.: „räum die menüs auf“: Farbwahl unter „Freundschaftsspiel“, in der Pause unter „Einstellungen“)
#  menue  früher Startbild, jetzt Freundschaftsspiel quer 844×390: zwei Reihen „Meine Farbe“/„Gegner“ (8 Farben + 🎲, je ≥ 48 px), Standard Orange gegen Blau markiert,
#         unzulässige Gegner ausgegraut; Tippen wählt (eigene Farbe schließt den Gegner aus → Gegner springt), ausgegrauter Punkt
#         tut nichts, Wahl gespeichert (bk_farben), Zeile „Rot gegen Weiß“; Fotos quer und hoch 390×844
#  spiel  „Spielen“ → Spiel Rot gegen Weiß: Leibchen, Rückennummer-Helligkeit, Spielstand (Namen + Farbe), Banner „Du bist …“,
#         Foto im Spiel; erstes Tor (simBis) → Tor-Banner mit Namen und Leuchten der Mannschaft, Foto; Tor würfelt nicht neu
#  zufall Pause-Menü: 🎲 für beide, Hinweis „ab dem nächsten Spiel“, Foto; „Neu starten“ → neues, zulässiges Paar (≠ Rot/Weiß),
#         Spielstand, Foto; bis zur Halbzeit: Paarung bleibt
#  nah    eigener Seitenaufruf ?farben=gelb,schwarz&play: Paarung aus der URL, sechs Figuren nebeneinander von hinten (Rücken-
#         nummern: dunkel auf Gelb, hell auf Schwarz), Nahaufnahme
#  alt    eigener Aufruf ?farbwahl=0&farben=rot,blau: keine Farbpunkte, Orange gegen Blau
#  liste  eigener Aufruf ?farben=violett,orange&play: Tore per simBis, Tor-Liste (Spielzeit m:ss wie __game.torliste().uhr, Stand in
#         den Teamfarben), Foto; danach __game.penalty(): Fähnchen der Penalty-Anzeige in den Teamfarben, Banner mit Namen, Foto
# Aufruf (Server ohne Grafikkarte, nur über den Starter):
#   WEBGL=swiftshader ~/.hermes/profiles/fable/rogwait/browser_lauf.sh 1700 /home/hermes/dev/online-termin/.venv/bin/python -u tests/w8_farben.py [schritte]
# Fotos: tests/shots/w8/*.png. Exit 1, wenn eine Prüfung rot ist.
import os, sys, time, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import util
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'w8'); os.makedirs(OUT, exist_ok=True)
util.DEVICES['w8quer'] = dict(viewport={'width': 844, 'height': 390}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent=util.UA)
QUER, HOCH = {'width': 844, 'height': 390}, {'width': 390, 'height': 844}
WAHL = [a for a in sys.argv[1:] if not a.startswith('-') and '=' not in a] or ['menue', 'spiel', 'zufall']
LANG = 600000
SEITE = '?nosw&nohelp&startprobe=0&q=1&seed=5&action=0&dauer=0.5'
fails = []
T0 = time.time()

def ok(cond, msg):
    print(('  ✅ ' if cond else '  ❌ ') + msg + '  (%.0f s)' % (time.time() - T0), flush=True)
    if not cond: fails.append(msg)

def foto(s, name):
    p = os.path.join(OUT, name + '.png'); s.pg.screenshot(path=p, timeout=300000); print('  FOTO', p, flush=True); return p

def fehler(s):
    return [str(e)[:200] for e in (s.ev("window.__errors || []") or [])] + [e[:200] for e in s.errors]

FARBEN = "__game.farben()"
UI = "__game.farben().ui"
LEIB = {'orange': 0xff6a13, 'blau': 0x1f6fff, 'rot': 0xe3121d, 'gelb': 0xffc000, 'violett': 0x8a2be2, 'pink': 0xff3da5, 'weiss': 0xf2f2ee, 'schwarz': 0x221e1c}
# Paar der Nahaufnahme (Schritt nah): paar=blau,schwarz
NAH = next((a[5:].split(',') for a in sys.argv[1:] if a.startswith('paar=')), ['gelb', 'schwarz'])
NAME = {'orange': 'Orange', 'blau': 'Blau', 'rot': 'Rot', 'gelb': 'Gelb', 'violett': 'Violett', 'pink': 'Pink', 'weiss': 'Weiß', 'schwarz': 'Schwarz'}
GESPERRT = {frozenset(p.split('|')) for p in ['orange|rot', 'orange|gelb', 'blau|violett', 'blau|pink', 'rot|pink', 'gelb|weiss', 'violett|pink']}
SCORE = """(() => { const q = (s) => document.querySelector(s), c = (e) => e ? getComputedStyle(e).color : null;
  return { t0: q('.score .t0') && q('.score .t0').textContent, t1: q('.score .t1') && q('.score .t1').textContent, c0: c(q('.score .t0')), c1: c(q('.score .t1')),
    text: q('.score').innerText.replace(/\\n+/g, ' | ') }; })()"""
CSSV = "(t, k) => getComputedStyle(document.documentElement).getPropertyValue(`--t${t}-${k}`).trim()"
BANNER = """(() => { const b = document.querySelector('.banner'); return { an: b.classList.contains('on'), cls: b.className, text: b.innerText.replace(/\\n+/g, ' | '),
  glow: getComputedStyle(b).getPropertyValue('--glow').trim() }; })()"""
FIG = """(() => { const f = __game.figs || []; return __game.teams().map((t, i) => ({ ...t, numF: f[i] && f[i].bib && f[i].bib.material.userData.numF ? f[i].bib.material.userData.numF.value : null })); })()"""

def rgb(hexs):
    h = hexs.lstrip('#'); return 'rgb(%d, %d, %d)' % (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))

def pruefe_spiel(s, paar, wo):
    f = s.ev(FARBEN)
    ok(f['aktiv'] == paar and f['namen'] == [NAME[paar[0]], NAME[paar[1]]] and f['leib'] == [LEIB[paar[0]], LEIB[paar[1]]], f'{wo}: laufende Paarung {f["aktiv"]} {f["namen"]}')
    T = s.ev(FIG)
    ok(len(T) >= 6 and all(t['farbe'] == LEIB[paar[t['team']]] for t in T), f'{wo}: Leibchen aller {len(T)} Figuren in der Teamfarbe ' + ', '.join(f"{t['tier']}:{t['team']}" for t in T))
    hellN = [t['numF'] for t in T if t['numF'] is not None]
    erw = [0.03 if paar[t['team']] in ('weiss', 'gelb') else 0.92 for t in T if t['numF'] is not None]
    ok(hellN and all(abs(a - b) < 1e-6 for a, b in zip(hellN, erw)), f'{wo}: Rückennummer hell/dunkel je Leibchen {sorted(set(round(x, 2) for x in hellN))}')
    sc = s.ev(SCORE)
    ok(sc['t0'] == NAME[paar[0]] and sc['t1'] == NAME[paar[1]], f'{wo}: Spielstand nennt {sc["text"]}')
    t0, t1 = s.ev(f"(() => {{ const v = {CSSV}; return [v(0, 'text'), v(1, 'text')]; }})()")
    ok(sc['c0'] == rgb(t0) and sc['c1'] == rgb(t1), f'{wo}: Spielstand-Farben {sc["c0"]} / {sc["c1"]} (Palette {t0} / {t1})')

def main():
    with Server() as srv, sync_playwright() as pw:
        s = Session(pw, srv.base, 'w8quer')
        if any(w in WAHL for w in ('menue', 'spiel', 'zufall')):
            s.open(SEITE, timeout=LANG)
            print('Start %.0f s, WebGL: %s' % (s.boot_s, s.gl), flush=True)
            # ---------- Startbild ----------
            PAAR = "document.querySelector('.start-simpel .sub .paar').textContent"
            ok(s.ev("document.querySelectorAll('.overlay.on .fw-p').length") == 0, 'Startbild selbst: keine Farbpunkte mehr')
            s.tap('.overlay.on [data-act="freund"]'); s.frames(3)
            f = s.ev(FARBEN); st = f['ui'][0] if f['ui'] else None
            ok(f['an'] and st and not st['pause'] and st['punkte'] == 18, f'Freundschaftsspiel: Farbwahl mit {st and st["punkte"]} Punkten (2 × 8 Farben + 🎲)')
            ok(f['aktiv'] == ['orange', 'blau'] and f['wahl'] == {'mein': 'orange', 'gegner': 'blau'} and st['an'] == ['mein:orange', 'gegner:blau'], f'Standard: Orange gegen Blau gewählt und laufend ({st["an"]})')
            ok(st['groesse'] >= 48, f'Farbpunkte mindestens 48 px ({st["groesse"]} px)')
            ok(st['aus'] == ['orange', 'rot', 'gelb'], f'mit Orange ausgegraut: {st["aus"]} (Orange selbst, Rot, Gelb)')
            ok(s.ev(PAAR) == 'Orange gegen Blau', 'Startbild-Zeile: Orange gegen Blau')
            s.tap('.overlay.on .fw-p[data-fw="mein"][data-id="rot"]')
            w = s.ev(FARBEN)['wahl']; st = s.ev(UI)[0]
            ok(w == {'mein': 'rot', 'gegner': 'blau'} and st['aus'] == ['orange', 'rot', 'pink'], f'Tipp „Meine Farbe: Rot“ → {w}, ausgegraut {st["aus"]}')
            s.tap('.overlay.on .fw-p[data-fw="mein"][data-id="violett"]')
            w = s.ev(FARBEN)['wahl']
            ok(w == {'mein': 'violett', 'gegner': 'orange'}, f'Violett schließt Blau aus → Gegner springt auf Orange ({w})')
            s.tap('.overlay.on .fw-p[data-fw="mein"][data-id="rot"]')
            s.tap('.overlay.on .fw-p[data-fw="gegner"][data-id="pink"]')
            w = s.ev(FARBEN)['wahl']
            ok(w == {'mein': 'rot', 'gegner': 'blau'}, f'ausgegrauter Gegner (Pink zu Rot) tut nichts ({w})')
            s.tap('.overlay.on .fw-p[data-fw="gegner"][data-id="weiss"]')
            w = s.ev(FARBEN)['wahl']; gesp = s.ev("localStorage.getItem('bk_farben')")
            ok(w == {'mein': 'rot', 'gegner': 'weiss'} and json.loads(gesp or 'null') == w, f'Wahl Rot gegen Weiß, gespeichert bk_farben={gesp}')
            ok(s.ev(PAAR) == 'Rot gegen Weiß', 'Startbild-Zeile: Rot gegen Weiß')
            ok(s.ev(FARBEN)['aktiv'] == ['orange', 'blau'], 'laufende Paarung bleibt bis zum nächsten Spiel (Orange/Blau)')
            s.frames(2); foto(s, 'farbwahl_quer')
            lay = s.ev("""(() => { const c = document.querySelector('.overlay.on .card'), r = c.getBoundingClientRect(), k = document.querySelector('.overlay.on [data-act="play"]').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight, c.scrollWidth <= c.clientWidth + 1, Math.round(k.bottom)]; })()""")
            ok(lay[0] >= 0 and lay[1] <= lay[2] and lay[3] and lay[4] <= lay[2], f'quer: Karte im Bild, nichts läuft seitlich hinaus, „Anpfiff“ immer sichtbar ({lay})')
            s.pg.set_viewport_size(HOCH); s.frames(3)
            st = s.ev(UI)[0]
            ok(st['groesse'] >= 48, f'hoch: Farbpunkte {st["groesse"]} px')
            foto(s, 'farbwahl_hoch')
            s.pg.set_viewport_size(QUER); s.frames(3)
        if 'spiel' in WAHL or 'zufall' in WAHL:
            # ---------- Spiel 1: Rot gegen Weiß ----------
            s.tap('.overlay.on [data-act="play"]')
            s.pg.wait_for_function("__game.mode() === 'play' && __game.farben().aktiv[0] === 'rot'", timeout=LANG)
            bn = s.ev(BANNER)
            ok('Rot:' in bn['text'] and 'Weiß:' in bn['text'], f'Banner zum Anstoß: {bn["text"]}')
            s.frames(3)
            pruefe_spiel(s, ['rot', 'weiss'], 'Spiel 1')
            s.wait_sim(1.5, timeout=LANG); foto(s, 'spiel_rot_weiss')
            s.ev("__game.replayArt('aus')")
            r = s.ev("__game.simBis(240, 'goal')")
            g = s.ev("__game.game.rules.goals.slice(-1)[0] || null")
            bn = s.ev(BANNER)
            if g:
                tn = NAME[['rot', 'weiss'][g['team']]]
                glow = s.ev(f"(() => {{ const v = {CSSV}; return v({g['team']}, 'glow'); }})()")
                ok(bn['an'] and f"t{g['team']}" in bn['cls'].split() and tn in bn['text'] and bn['glow'] == glow, f'Tor-Banner: „{bn["text"]}“ ({bn["cls"]}, Leuchten {bn["glow"]})')
                foto(s, 'tor_rot_weiss')
                ok(s.ev(FARBEN)['aktiv'] == ['rot', 'weiss'], f'nach dem Tor {r["score"]}: Paarung bleibt (kein neuer Wurf)')
            else:
                ok(False, f'kein Tor in 240 s Spielzeit ({r})')
        if 'zufall' in WAHL:
            # ---------- Pause-Menü: Zufall, dann neues Spiel ----------
            s.tap('.iconbtn')
            s.pg.wait_for_function("__game.mode() === 'pause'", timeout=LANG)
            s.tap('.overlay.on [data-act="einst"]'); s.frames(2); st = s.ev(UI)[1]
            ok(st['pause'] and st['an'] == ['mein:rot', 'gegner:weiss'] and st['hinweis'] == '', f'Pause-Menü: Wahl Rot/Weiß markiert, kein Hinweis ({st})')
            s.tap('.overlay.on .fw-p[data-fw="mein"][data-id="zufall"]')
            s.tap('.overlay.on .fw-p[data-fw="gegner"][data-id="zufall"]')
            f = s.ev(FARBEN); st = f['ui'][1]
            ok(f['wahl'] == {'mein': 'zufall', 'gegner': 'zufall'} and st['aus'] == [] and 'nächsten Spiel' in st['hinweis'], f'🎲 für beide: {f["wahl"]}, nichts ausgegraut, Hinweis „{st["hinweis"]}“')
            s.frames(2); foto(s, 'pause_farben_quer')
            s.tap('.overlay.on [data-act="einstzu"]'); s.frames(2)
            paar = None
            for versuch in range(4):
                s.tap('.overlay.on [data-act="newgame"]')
                s.pg.wait_for_function("__game.mode() === 'play'", timeout=LANG)
                paar = s.ev(FARBEN)['aktiv']
                if paar != ['rot', 'weiss']: break
                s.tap('.iconbtn'); s.pg.wait_for_function("__game.mode() === 'pause'", timeout=LANG)
            ok(paar != ['rot', 'weiss'] and frozenset(paar) not in GESPERRT and paar[0] != paar[1], f'Zufall: neues zulässiges Paar {paar} (Versuch {versuch + 1})')
            s.frames(3)
            pruefe_spiel(s, paar, 'Spiel 2')
            s.wait_sim(1.5, timeout=LANG); foto(s, 'spiel_zufall')
            s.ev("__game.replayArt('aus')")
            r = s.ev("__game.simBis(400, 'halftime')")
            f = s.ev(FARBEN); bn = s.ev(BANNER)
            ok(f['aktiv'] == paar, f'bis zur Halbzeit ({r["score"]}, Tore {s.ev("__game.game.rules.goals.length")}): Paarung bleibt {f["aktiv"]}')
            ok(NAME[paar[0]] in bn['text'] and NAME[paar[1]] in bn['text'], f'Halbzeit-Banner nennt die Mannschaften: {bn["text"]}')
            if r['score'][0] + r['score'][1] > 0:
                s.frames(2); foto(s, 'halbzeit_zufall')
        if any(w in WAHL for w in ('menue', 'spiel', 'zufall')):
            e = fehler(s)
            ok(not e, f'Seitenfehler im Hauptaufruf: {len(e)} {e[:3]}')
        if 'nah' in WAHL:
            if any(w in WAHL for w in ('menue', 'spiel', 'zufall')): s.new_context('w8quer')
            s.open(SEITE + f'&farben={NAH[0]},{NAH[1]}&play', timeout=LANG)
            s.pg.wait_for_function(f"__game.mode() === 'play' && __game.farben().aktiv[0] === '{NAH[0]}'", timeout=LANG)
            pruefe_spiel(s, NAH, f'URL ?farben={NAH[0]},{NAH[1]}')
            s.wait_sim(1.0, timeout=LANG)
            # sechs Figuren nebeneinander, Rücken zur Kamera (Nummern), Mannschaften abwechselnd
            s.ev("""(() => { __game.bots(false); const g = __game.game, n = g.players.length;
              const ord = [0, n / 2, 1, n / 2 + 1, 2, n / 2 + 2];
              ord.forEach((i, k) => __game.placePlayer(-3.0 + k * 1.2, 0, Math.PI / 2, i));
              g.ball.place(0, g.ball.r, 3); __game.cam([0, 1.45, -3.6], [0, 0.75, 0]); })()""")
            s.wait_sim(0.4, timeout=LANG); s.ev("__game.freeze(true)"); s.frames(12, timeout=LANG)
            foto(s, f'nah_{NAH[0]}_{NAH[1]}')
            s.ev("__game.freeze(false); __game.cam(null)")
            e = fehler(s)
            ok(not e, f'Seitenfehler (nah): {len(e)} {e[:3]}')
        if 'liste' in WAHL:
            s.open(SEITE + '&farben=violett,orange&play', timeout=LANG)
            s.pg.wait_for_function("__game.mode() === 'play' && __game.farben().aktiv[0] === 'violett'", timeout=LANG)
            s.ev("__game.replayArt('aus')")
            for _ in range(2): r = s.ev("__game.simBis(300, 'goal')")
            s.frames(3)
            s.ev("__game.torlisteAuf('pause')"); s.frames(3)
            tl = s.ev("__game.torliste()")
            mins = s.ev("[...document.querySelectorAll('.tl-liste .tl-min')].map((e) => e.textContent)")
            ein = tl['eintraege']
            ok(tl['offen'] and len(ein) >= 1 and len(mins) == len(ein) and all(re.match(r'^\d+:\d\d$', m) for m in mins) and mins == [e['uhr'] for e in ein],
               f'Tor-Liste ({r["score"]}): Spielzeit m:ss {mins} (Minute vorher {[e["minute"] for e in ein]})')
            fa = s.ev("(() => { const c = (q) => { const e = document.querySelector(q); return e ? getComputedStyle(e).color : null; }; return [c('.tl-stand .t0'), c('.tl-stand .t1')]; })()")
            ok(fa == [rgb('#b98cff'), rgb('#ff8a3d')], f'Tor-Liste: Stand in den Teamfarben {fa}')
            foto(s, 'torliste_violett_orange')
            s.ev("__game.torlisteZu()"); s.frames(2)
            s.ev("__game.penalty()")
            s.pg.wait_for_function("document.getElementById('penalty') && document.getElementById('penalty').classList.contains('on')", timeout=LANG)
            s.frames(3)
            fl = s.ev("[...document.querySelectorAll('#penalty .reihe .fahne')].map((e) => getComputedStyle(e).backgroundColor)")
            bn = s.ev(BANNER); pt = s.ev("document.getElementById('penalty').innerText.replace(/\\n+/g, ' | ')")
            ok(fl == [rgb('#a66dff'), rgb('#ff8a3d')], f'Penalty-Anzeige: Fähnchen {fl}')
            ok(('Violett beginnt' in bn['text'] or 'Orange beginnt' in bn['text']) or 'Violett' in pt or 'Orange' in pt, f'Penalty: Banner „{bn["text"]}“, Anzeige „{pt}“')
            foto(s, 'penalty_violett_orange')
            e = fehler(s)
            ok(not e, f'Seitenfehler (liste): {len(e)} {e[:3]}')
        if 'alt' in WAHL:
            s.new_context('w8quer')
            s.open('?nosw&nohelp&startprobe=0&q=1&seed=5&action=0&farbwahl=0&farben=rot,blau', timeout=LANG)
            f = s.ev(FARBEN)
            ok(not f['an'] and f['ui'] is None and s.ev("document.querySelectorAll('.fw-p').length") == 0, '?farbwahl=0: keine Farbpunkte')
            ok(f['aktiv'] == ['orange', 'blau'] and s.ev("document.querySelector('.overlay.on .sub .paar').innerText") == 'Orange gegen Blau', f'?farbwahl=0: Orange gegen Blau ({f["aktiv"]}), URL-Wahl ignoriert')
            e = fehler(s)
            ok(not e, f'Seitenfehler (?farbwahl=0): {len(e)} {e[:3]}')
    print(('ALLE GRÜN' if not fails else f'FEHLER: {len(fails)}') + '  (%.0f s)' % (time.time() - T0), flush=True)
    sys.exit(1 if fails else 0)

main()
