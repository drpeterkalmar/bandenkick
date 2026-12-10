# Wunsch 09.12.2026 (Penalty-Schießen bei Unentschieden): Rauchtest im Testbrowser mit EINEM Seitenaufruf.
#  - ?penaltytest=1 springt direkt ins Penalty-Schießen, __game.autoplay() spielt es bis zum Abpfiff (Skript-Schütze aus
#    tests/node/scripts.mjs 'penalty_spiel'; im Tor tut der Mensch nichts, der Auto-Torwart hält) → 0 Seitenfehler, Sieger, Banner
#    „… gewinnt a : b (x : y n. P.)“, im Spielstand „Sieg!“/„Niederlage“
#  - Anzeige: sichtbar, im Bild, überdeckt keinen Knopf (quer 844×390 und hoch 390×844)
#  - Kamera: Stichproben je 0,25 s während der Versuche – Ball und Schütze immer im Bild, der Tormann spätestens, wenn der Schütze
#    die halbe Strecke hat (beide Formate)
#  - drei Fotos: Start eines Versuchs an der Mittellinie (quer), laufender Versuch (hoch), Schlussbild mit Punkten (quer)
#  - danach __game.penalty() erneut, die Übungen `penalty` und `tw_penalty` kurz mit Skript-Spieler, beide im Trainings-Menü
# Aufruf (Server ohne Grafikkarte, über den Starter):
#   WEBGL=swiftshader browser_lauf.sh 1800 <python mit playwright> tests/penalty_rauch.py      Fotos: tests/shots/penalty/*.png
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('OUT') or os.path.join(ROOT, 'tests', 'shots', 'penalty'); os.makedirs(OUT, exist_ok=True)
WAHL = [a for a in sys.argv[1:] if not a.startswith('-')] or ['spiel', 'uebung', 'menue']  # Schritte
LANG = 900000
QUER, HOCH = {'width': 844, 'height': 390}, {'width': 390, 'height': 844}
fails = []
def ok(cond, msg):
    print(('  ✅ ' if cond else '  ❌ ') + msg, flush=True)
    if not cond: fails.append(msg)

def foto(s, name):
    p = os.path.join(OUT, name + '.png'); s.pg.screenshot(path=p, timeout=240000); print('FOTO', p, flush=True); return p

def fehler(s):
    return [str(e)[:200] for e in (s.ev("window.__errors || []") or [])] + [e[:200] for e in s.errors]

PEN = """(() => { const g = __game.game, R = g.rules, p = R.pen, v = p && p.v;
  return { phase: R.phase, pen: p ? p.phase : null, versuche: p ? p.versuche.length : 0, tore: p ? p.tore : null, sieger: p ? p.sieger : null,
    winner: R.winner, v: v ? { team: v.team, phase: v.phase, tFrei: +v.tFrei.toFixed(2), schuetze: v.schuetze, tormann: v.tormann } : null,
    human: g.human, t: +g.t.toFixed(1), score: g.score, frozen: __game.frozen() }; })()"""

# Anzeige sichtbar, im Bild, keine Überdeckung mit Knöpfen/Stick
LAYOUT = """(() => { const r = (e) => { if (!e) return null; const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden') return null;
    const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 ? [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)] : null; };
  const pen = r(document.getElementById('penalty')), W = innerWidth, H = innerHeight;
  const knoepfe = ['#bShot', '#bPass', '#bSprint', '#bSwitch', '.stickbase', '.iconbtn'].map((s) => [s, r(document.querySelector(s))]).filter((x) => x[1]);
  const ueber = knoepfe.filter(([s, b]) => pen && b[0] < pen[2] && b[2] > pen[0] && b[1] < pen[3] && b[3] > pen[1]).map((x) => x[0]);
  return { pen, W, H, imBild: !!pen && pen[0] >= 0 && pen[1] >= 0 && pen[2] <= W && pen[3] <= H, ueber, knoepfe,
    text: pen ? document.getElementById('penalty').innerText.replace(/\\n+/g, ' | ') : '' }; })()"""

# Kamera-Stichproben (Bildposition über __game.project): Ball und Schütze immer, Tormann ab der halben Strecke
CAM_START = """(() => { window.__penCam = { n: 0, ok: 0, fehl: [], quer: [0, 0], hoch: [0, 0] }; clearInterval(window.__penCamI);
  window.__penCamI = setInterval(() => { const g = __game.game, R = g.rules, p = R && R.pen, v = p && p.v;
    if (!v || R.phase !== 'penalty' || v.phase !== 'frei' || __game.frozen()) return;
    const W = innerWidth, H = innerHeight, drin = (q) => { const [x, y] = __game.project(q); return x >= 0 && x <= W && y >= 0 && y <= H; };
    const sp = g.players[v.schuetze], kp = g.players[v.tormann], b = g.ball, halb = v.s * sp.x >= 6;
    const f = []; if (!drin([b.p.x, b.p.y, b.p.z])) f.push('Ball'); if (!drin([sp.x, 0.9, sp.z])) f.push('Schütze'); if (halb && !drin([kp.x, 0.9, kp.z])) f.push('Tormann');
    const C = window.__penCam, fmt = W > H ? 'quer' : 'hoch'; C.n++; C[fmt][0]++;
    if (!f.length) { C.ok++; C[fmt][1]++; } else if (C.fehl.length < 12) C.fehl.push(fmt + ' t' + v.tFrei.toFixed(1) + ' ' + f.join('+'));
  }, 250); })()"""

def frier(s, bed, timeout=LANG):
    s.ev(f"__game.freezeWhen({json.dumps(bed)})")
    s.pg.wait_for_function("__game.frozen()", timeout=timeout)
    s.frames(2, timeout=timeout)

with sync_playwright() as pw, Server() as srv:
    t0 = time.time()
    s = Session(pw, srv.base, 'klein')
    s.pg.set_viewport_size(QUER)
    s.open('?nosw&nohelp&play&startprobe=0&seed=7&action=0&replay=0&q=0&penaltytest=1', timeout=LANG)
    print(f'geladen nach {s.boot_s:.0f} s, WebGL {s.gl}', flush=True)
    st = s.ev(PEN)
    ok(st['phase'] == 'penalty' and st['pen'] in ('start', 'versuch'), f"?penaltytest=1 → Penalty-Schießen läuft ({st})")
    if 'spiel' in WAHL:
        s.ev("__game.autoplay()")
        s.ev(CAM_START)
        # 1) Start eines Versuchs an der Mittellinie, quer
        frier(s, "g.rules.pen && g.rules.pen.v && g.rules.pen.v.phase === 'frei' && g.rules.pen.v.tFrei >= 0.15")
        lq = s.ev(LAYOUT); print('Anzeige quer', json.dumps(lq, ensure_ascii=False), flush=True)
        ok(lq['pen'] is not None and lq['imBild'] and not lq['ueber'], f"Anzeige quer sichtbar, im Bild, über keinem Knopf ({lq['pen']}, überdeckt: {lq['ueber']})")
        # Die Anzeige darf den Schützen beim Anlauf nicht verdecken (Bildprüfung 09.12.: das hohe Feld lag über zwei Dritteln der Figur):
        # Kopf (1,0 m über dem Boden reicht für die Plüschtiere) und Ball liegen unterhalb der Unterkante der Anzeige oder seitlich daneben
        frei = s.ev("""(() => { const g = __game.game, v = g.rules.pen.v, pl = g.players[v.schuetze], b = g.ball.p;
          const r = document.getElementById('penalty').getBoundingClientRect();
          const kopf = __game.project([pl.x, 1.0, pl.z]), fuss = __game.project([pl.x, 0, pl.z]), ball = __game.project([b.x, b.y, b.z]);
          const drin = (q) => q[0] > r.left && q[0] < r.right && q[1] > r.top && q[1] < r.bottom;
          return { feld: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], kopf: kopf.map(Math.round), fuss: fuss.map(Math.round), ball: ball.map(Math.round),
            verdeckt: drin(kopf) || drin(fuss) || drin(ball) }; })()""")
        ok(not frei['verdeckt'], f"Anzeige quer verdeckt weder Schützen noch Ball (Feld {frei['feld']}, Kopf {frei['kopf']}, Fuß {frei['fuss']}, Ball {frei['ball']})")
        foto(s, 'p1_start_quer'); print('Stand', s.ev(PEN), flush=True)
        s.ev("__game.freeze(false)")
        # 2) laufender Versuch, hoch (Schütze etwa auf halber Strecke)
        s.pg.set_viewport_size(HOCH); s.frames(3, timeout=LANG)
        frier(s, "g.rules.pen && g.rules.pen.v && g.rules.pen.v.phase === 'frei' && g.rules.pen.v.s * g.players[g.rules.pen.v.schuetze].x >= 5.5 && g.rules.pen.versuche.length >= 1")
        lh = s.ev(LAYOUT); print('Anzeige hoch', json.dumps(lh, ensure_ascii=False), flush=True)
        ok(lh['pen'] is not None and lh['imBild'] and not lh['ueber'], f"Anzeige hoch sichtbar, im Bild, über keinem Knopf ({lh['pen']}, überdeckt: {lh['ueber']})")
        foto(s, 'p2_versuch_hoch'); print('Stand', s.ev(PEN), flush=True)
        s.ev("__game.freeze(false)")
        # 3) bis zum Abpfiff (zurück ins Querformat), Schlussbild
        s.pg.wait_for_function("__game.game.rules.pen && __game.game.rules.pen.versuche.length >= 4", timeout=LANG)
        s.pg.set_viewport_size(QUER); s.frames(3, timeout=LANG)
        s.pg.wait_for_function("__game.game.rules.phase === 'end'", timeout=LANG)
        s.wait_sim(1.2, timeout=LANG); s.frames(3, timeout=LANG)
        st = s.ev(PEN); print('Ende', json.dumps(st), flush=True)
        ende = s.ev("""(() => ({ banner: (document.querySelector('.banner') || {}).innerText || '', score: (document.querySelector('.hud-top .score') || {}).innerText || '',
          titel: (document.querySelector('#penalty .titel') || {}).innerText || '' }))()""")
        print('Texte', json.dumps(ende, ensure_ascii=False), flush=True)
        ok(st['sieger'] in (0, 1) and st['winner'] == st['sieger'] and st['score'][0] == st['score'][1], f"Abpfiff nach dem Penalty-Schießen: Sieger {st['sieger']}, Spielstand bleibt {st['score']}, Penalty {st['tore']}")
        ok('n. P.' in ende['banner'] and 'gewinnt' in ende['banner'], f"Banner „… gewinnt a : b (x : y n. P.)“: {ende['banner']!r}")
        ok(('Sieg!' in ende['score']) or ('Niederlage' in ende['score']), f"Spielstand zeigt Sieg!/Niederlage: {ende['score']!r}")
        ok('gewinnt' in ende['titel'], f"Anzeige-Schluss: {ende['titel']!r}")
        le = s.ev(LAYOUT); ok(le['pen'] is not None and not le['ueber'], f"Schlussbild: Anzeige sichtbar, über keinem Knopf ({le['text']})")
        foto(s, 'p3_schluss_quer')
        # Zusammenspiel mit Teil H (Highlights, Tor-Liste): im Penalty-Schießen entstehen keine Clips (auch keine Szenen ohne Tor),
        # die Tor-Liste ist nach dem Abpfiff erreichbar und zeigt bei 0 : 0 „Noch kein Tor“
        hs = s.ev("__game.hlSpeicher ? __game.hlSpeicher() : null"); tl = s.ev("__game.torliste ? __game.torliste() : null")
        if hs is None or tl is None: print('  (Teil H nicht im Stand – Zusammenspiel übersprungen)', flush=True)
        else:
            print('H nach Penalty', json.dumps({'clips': hs['clips'], 'szenen': hs['szenen'], 'liste_an': tl['an'], 'eintraege': len(tl['eintraege'])}, ensure_ascii=False), flush=True)
            ok(hs['clips'] == 0 and not hs['szenen'], f"Penalty-Schießen erzeugt keine Highlight-Clips ({hs['clips']} Clips, {len(hs['szenen'])} Szenen)")
            ok(tl['an'] and len(tl['eintraege']) == 0, f"Tor-Liste an, 0 Einträge nach 0 : 0 ({len(tl['eintraege'])})")
            auf = s.ev("__game.torlisteAuf()"); s.frames(3, timeout=LANG)
            leer = s.ev("(document.querySelector('.tl .tl-leer') || {}).innerText || ''")
            ok(auf and 'Noch kein Tor' in leer, f"Tor-Liste nach dem Penalty-Schießen öffnet: {leer!r}")
            s.ev("__game.torlisteZu()"); s.frames(2, timeout=LANG)
        cam = s.ev("window.__penCam"); s.ev("clearInterval(window.__penCamI)")
        print('Kamera', json.dumps(cam, ensure_ascii=False), flush=True)
        ok(cam['n'] >= 10 and cam['ok'] == cam['n'], f"Kamera: Ball, Schütze und (ab halber Strecke) Tormann im Bild in {cam['ok']}/{cam['n']} Stichproben (quer {cam['quer']}, hoch {cam['hoch']}) {cam['fehl']}")
        # 4) __game.penalty() erneut, dann die Übungen
        s.ev("__game.autoplay(false)"); s.ev("__game.penalty()"); s.frames(2, timeout=LANG)
        st = s.ev(PEN); ok(st['phase'] == 'penalty' and st['versuche'] == 0, f"__game.penalty() startet neu ({st['phase']}, {st['versuche']} Versuche)")
    if 'uebung' in WAHL:
        for cid in ('penalty', 'tw_penalty'):
            s.ev(f"__game.challenge('{cid}')"); s.frames(2, timeout=LANG); s.ev("__game.autoplay()")
            s.pg.wait_for_function("__game.game.challenge && (__game.game.challenge.attempt >= 3 || __game.game.challenge.done)", timeout=LANG)
            c = s.ev("(() => { const C = __game.game.challenge; return { id: C.def.id, attempt: C.attempt, score: C.score, log: C.log.map((l) => l.text), human: __game.game.human }; })()")
            ok(c['id'] == cid and len(c['log']) >= 2, f"Übung {cid} läuft im Browser: {c}")
            s.ev("__game.autoplay(false)")
    if 'menue' in WAHL:
        # Trainings-Menü (die Liste entsteht beim Öffnen): beide Übungen in ihrer Gruppe, Hinweiskarte mit Text
        s.ev("__game.autoplay(false)")
        s.ev("document.querySelector('[data-act=\"trainmenu\"]').click()"); s.frames(2, timeout=LANG)
        m = s.ev("""(() => ({ mode: __game.mode(), liste: [...document.querySelectorAll('.chlist')].map((b) => b.dataset.group + ': ' + [...b.querySelectorAll('.chbtn')].map((x) => x.dataset.id + ' ' + x.querySelector('.cn').textContent).join(', ')) }))()""")
        print('Trainings-Menü', json.dumps(m, ensure_ascii=False), flush=True)
        grp = {l.split(':')[0]: l for l in m['liste']}
        ok(s.ev("!document.querySelector('#penalty.on')"), 'Penalty-Anzeige im Trainings-Menü verborgen')
        ok(m['mode'] == 'train' and 'penalty Penalty' in grp.get('schuetze', '') and 'tw_penalty Penalty halten' in grp.get('torwart', ''), f"Trainings-Menü: „Penalty“ bei den Schützen, „Penalty halten“ bei den Torwart-Übungen ({m['mode']})")
        for cid, wort in (('penalty', 'Mittellinie'), ('tw_penalty', 'Mittellinie')):
            if cid == 'tw_penalty': s.ev("document.querySelector('[data-act=\"trainmenu\"]').click()"); s.frames(2, timeout=LANG)
            s.tap(f'.chbtn[data-id="{cid}"]'); s.frames(2, timeout=LANG)
            h = s.ev("(() => ({ mode: __game.mode(), text: document.body.innerText }))()")
            ok(h['mode'] == 'hint' and wort in h['text'] and s.ev("!document.querySelector('#penalty.on')"), f"Hinweiskarte {cid}: Modus {h['mode']}, Text mit „{wort}“, Penalty-Anzeige verborgen")
            if cid == 'penalty': foto(s, 'p4_hinweis_penalty')
    f = fehler(s)
    ok(not f, 'keine Seitenfehler' + (' – ' + ' | '.join(f[:4]) if f else ''))
    print(f'Dauer {time.time() - t0:.0f} s', flush=True)
print('FERTIG', 'GRÜN' if not fails else f'ROT ({len(fails)})', flush=True)
sys.exit(1 if fails else 0)
