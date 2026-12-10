# Wunsch 09.12.2026 Teil O (Peter: „Und mach die Bande 75% transparent“, „Und mehr Zuschauer“): Fotos aus der SPIELKAMERA im
# laufenden Spiel (keine Test-Kamera) und Messung im Testbrowser. Eine Seite je Aufruf (Speicher-Käfig am Server):
#   python tests/o_bande_fotos.py <name> <quer|hoch> "<zusatz-query>" [mess] [sortier] [seitenwechsel]
#   → tests/shots/o/<name>_<motiv>_<tag|abend>.png, Zustand je Foto und Seitenfehler in tests/out/o/<name>.json
# Motive: nah    = Spieler mit Ball direkt hinter der kameranahen Bande (quer: Längsseite vorn; hoch: Stirnseite unten neben dem Tor)
#         totale = Spielszene mit Zuschauern (quer: Ball rechts der Mitte; hoch: Ball in der fernen Hälfte)
#         spur   = Ball fliegt an der fernen Bande entlang (Ballspur vor der Bande, nur quer)
# mess:   Bildzeit im Wechsel alt/neu in derselben Seite (alt = Bande deckend wie bisher + 20 Zuschauer; neu = Standard),
#         je Durchgang gleich viele Bilder, dreimal abwechselnd; dazu die Zeichenaufrufe je Bild
# sortier: zwei feste Blickwinkel wie Wiederholung (Fan-Cam hinter dem Tor, TV-Kamera an der Längsseite) – Reihenfolge der
#         durchsichtigen Teile (Bande, Netz, Tornetz, Zuschauer)
# seitenwechsel: hoch nach dem Seitenwechsel (Kamera hinter dem rechten Tor), Zuschauer dort ausgeblendet?
# Ohne Grafikkarte: WEBGL=swiftshader; über ~/.hermes/profiles/fable/rogwait/browser_lauf.sh starten.
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright, PIXEL7_QUER, DEVICES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots', 'o'); os.makedirs(SHOTS, exist_ok=True)
OUT = os.path.join(ROOT, 'tests', 'out', 'o'); os.makedirs(OUT, exist_ok=True)
name, form = sys.argv[1], sys.argv[2]
extra = sys.argv[3] if len(sys.argv) > 3 else ''
opts = set(sys.argv[4:])
# Handy-Ausschnitt 844 × 390 bzw. 390 × 844, Pixeldichte 1 (ohne Grafikkarte rund 7-mal weniger Pixel je Foto)
DEVICES['o_quer'] = dict(PIXEL7_QUER, viewport={'width': 844, 'height': 390}, device_scale_factor=1)
DEVICES['o_hoch'] = dict(PIXEL7_QUER, viewport={'width': 390, 'height': 844}, device_scale_factor=1)
LOG = open(os.path.join(OUT, name + '.log'), 'a')
def log(*a):
    line = time.strftime('%H:%M:%S ') + ' '.join(str(x) for x in a)
    print(line, flush=True); LOG.write(line + '\n'); LOG.flush()

ZUSTAND = """(() => { const g = __game, d = g.deko, f = d && d.fans, sc = g.scene, cam = g.gcam.cam;
  const b = g.game.ball.p, me = g.game.players[Math.max(0, g.game.human)];
  const vis = f ? Array.from(f.vis).slice(0, f.mesh.geometry.instanceCount) : [];
  const bo = sc.getObjectByName('boards'), bn = sc.getObjectByName('boards_nah');
  return { t: +g.game.t.toFixed(2), frozen: g.frozen(), mode: g.mode(), camMode: g.gcam.mode, blick: g.gcam.blick, override: !!g.gcam.override,
    cam: cam.position.toArray().map((v) => +v.toFixed(2)), ball: [b.x, b.y, b.z].map((v) => +v.toFixed(2)), ballBild: g.project([b.x, b.y, b.z]).map(Math.round),
    spieler: [me.x, me.z].map((v) => +v.toFixed(2)), fuesseBild: g.project([me.x, 0, me.z]).map(Math.round),
    zuschauer: f ? { gesamt: f.n, gezeichnet: f.mesh.geometry.instanceCount, sichtbar: vis.filter((v) => v > 0).length, weich: vis.filter((v) => v > 0 && v < 1).length, neu: !!f.plaetze } : null,
    hud: d && d._s ? d._s.hud.map((r) => r.map(Math.round)) : null,
    bande: bo ? { deckend: !bo.material.transparent, schatten: bo.castShadow, reihe: bo.renderOrder, nah: bn ? bn.renderOrder : null, leuchten: +bo.material.emissiveIntensity.toFixed(2) } : null,
    licht: d ? d.licht : null, calls: g.info().calls, fehler: (window.__errors || []).slice(0, 5) }; })()"""

def szene(s, motiv):
    hoch = form == 'hoch'
    if motiv == 'nah':
        # quer: Kamera an der Längsseite +z, Bande vorn bei z = 7,5 (verdeckt den Rasenstreifen bis z ≈ 6,6); hoch: Stirnseite bei x = −12
        pl, ball = ((-11.45, 3.7, 0.0), (-11.0, 3.7)) if hoch else ((-0.9, 6.95, 0.0), (-0.45, 6.95))
    elif motiv == 'totale':
        pl, ball = ((7.2, 1.0, 0.0), (7.7, 1.0)) if hoch else ((4.6, -1.5, 0.0), (5.1, -1.5))
    js = f"""(() => {{ const g = __game; g.bots(false); g.freeze(true);
      g.placePlayer({pl[0]}, {pl[1]}, {pl[2]}); g.placeBall({ball[0]}, g.game.ball.r, {ball[1]}); g.game.ball.v.set(0, 0, 0); return true; }})()"""
    s.ev(js)
    s.frames(28, timeout=400000)   # Kamera folgt weich (Dämpfung je Bildzeit) → einschwingen lassen

def foto(s, motiv, licht, res):
    p = os.path.join(SHOTS, f'{name}_{motiv}_{licht}.png')
    t0 = time.time()
    s.pg.screenshot(path=p, timeout=300000)
    z = s.ev(ZUSTAND); z['datei'] = p; z['foto_s'] = round(time.time() - t0, 1)
    res['fotos'].append(z); log('foto', motiv, licht, json.dumps(z, ensure_ascii=False)[:900])

def spur(s, licht, res):
    # Ball fliegt schnell an der fernen Bande entlang (Ballspur vor der Bande), nach 0,35 s anhalten
    s.ev("""(() => { const g = __game; g.bots(false); g.placePlayer(-6, -4.5, 0); g.freeze(false);
      g.kick({ from: [-5, 0.5, -6.6], v: [16, 2.2, 0], w: [0, 0, 0] }); const t0 = g.game.t; g.freezeWhen('g.t >= ' + (t0 + 0.4)); return t0; })()""")
    s.pg.wait_for_function("__game.frozen()", timeout=300000)
    s.frames(6, timeout=300000)
    foto(s, 'spur', licht, res)

def mess(s, res):
    # A = alt (Bande deckend, Schatten, ein Durchgang, 20 Zuschauer), B = neu (Standard). Gleiches Standbild, gleiche Kamera.
    A = """(() => { const sc = __game.scene, f = sc.getObjectByName('boards'), n = sc.getObjectByName('boards_nah'), u = f.material.userData.bande;
      f.material.transparent = false; f.material.depthWrite = true; u.uNah.value = 2; u.uDeck.value = 1; u.uKante.value = 1; f.castShadow = true;
      f.material.needsUpdate = true; n.material.visible = false; __game.deko.fans.setCount(20); return true; })()"""
    B = """(() => { const sc = __game.scene, f = sc.getObjectByName('boards'), n = sc.getObjectByName('boards_nah'), u = f.material.userData.bande;
      f.material.transparent = true; f.material.depthWrite = false; u.uNah.value = 0; u.uDeck.value = __game.game.P.bandeDeck; u.uKante.value = __game.game.P.bandeKante; f.castShadow = false;
      f.material.needsUpdate = true; n.material.visible = true; __game.deko.fans.setCount(__game.deko.fanZahl); return true; })()"""
    werte = {'A': [], 'B': []}
    for runde in range(3):
        for k, js in (('A', A), ('B', B)):
            s.ev(js); s.frames(6, timeout=300000)            # Umschalten (Shader übersetzen) nicht mitmessen
            s.ev("__game.perfReset()"); t0 = time.time(); f0 = s.ev("__game.frames")
            s.frames(24, timeout=600000)
            pf = s.ev("__game.perf()"); dt = time.time() - t0; f1 = s.ev("__game.frames")
            calls = s.ev("__game.info().calls")
            w = dict(runde=runde, rafMs=pf['rafMs'], cpuMs=pf['frameCpuMs'], renderMs=pf['renderMs'], wandMsJeBild=round(1000 * dt / max(1, f1 - f0), 1), calls=calls, bilder=f1 - f0)
            werte[k].append(w); log('mess', k, json.dumps(w))
    s.ev(B)
    mittel = lambda k, f: round(sum(x[f] for x in werte[k]) / len(werte[k]), 2)
    res['mess'] = dict(werte=werte, mittel={k: {f: mittel(k, f) for f in ('rafMs', 'cpuMs', 'renderMs', 'wandMsJeBild', 'calls')} for k in 'AB'})
    log('mess mittel', json.dumps(res['mess']['mittel']))

def mess2(s, res, runden=24):
    # Bildzeit der Szene ohne Grafikkarte: renderer.render(scene) mit gl.finish() davor und danach (SwiftShader rastert erst dann
    # fertig), Zustand A/B wechselt jedes zweite Bild – Schwankungen der Rechnerlast treffen beide gleich. Gewertet: Median
    # (das erste Bild nach jedem Wechsel zählt nicht).
    s.ev("""(() => { const g = __game, r = g.renderer, gl = r.getContext(); if (g._messOrig) return true;
      const orig = r.render.bind(r), out = { A: [], B: [] }; let k = 'B', skip = 1;
      g._messOrig = orig; g._messOut = out; g._messSet = (x) => { k = x; skip = 1; };
      r.render = function (sc, cam) { if (sc !== g.scene || !g._messOn) return orig(sc, cam);
        gl.finish(); const t0 = performance.now(); orig(sc, cam); gl.finish(); const dt = performance.now() - t0;
        if (skip > 0) skip--; else out[k].push(dt); };
      g._messOn = true; return true; })()""")
    A = """(() => { const sc = __game.scene, f = sc.getObjectByName('boards'), n = sc.getObjectByName('boards_nah'), u = f.material.userData.bande;
      f.material.transparent = false; f.material.depthWrite = true; u.uNah.value = 2; u.uDeck.value = 1; u.uKante.value = 1; f.castShadow = true;
      f.material.needsUpdate = true; n.material.visible = false; __game.deko.fans.setCount(20); __game._messSet('A'); return true; })()"""
    B = """(() => { const sc = __game.scene, f = sc.getObjectByName('boards'), n = sc.getObjectByName('boards_nah'), u = f.material.userData.bande;
      f.material.transparent = true; f.material.depthWrite = false; u.uNah.value = 0; u.uDeck.value = __game.game.P.bandeDeck; u.uKante.value = __game.game.P.bandeKante; f.castShadow = false;
      f.material.needsUpdate = true; n.material.visible = true; __game.deko.fans.setCount(__game.deko.fanZahl); __game._messSet('B'); return true; })()"""
    C = A.replace("__game.deko.fans.setCount(20); __game._messSet('A')", "__game.deko.fans.setCount(__game.deko.fanZahl); __game._messSet('C')")
    s.ev("__game._messOut.C = __game._messOut.C || []")
    for i in range(runden):
        s.ev(A); s.frames(3, timeout=300000)
        s.ev(B); s.frames(3, timeout=300000)
        s.ev(C); s.frames(3, timeout=300000)
    s.ev(B); s.frames(2, timeout=300000)
    out = s.ev("(() => { __game._messOn = false; return __game._messOut; })()")
    med = lambda a: sorted(a)[len(a) // 2] if a else None
    m = {k: dict(n=len(v), median=round(med(v), 2) if v else None, mittel=round(sum(v) / len(v), 2) if v else None) for k, v in out.items()}
    if m['A']['median'] and m['B']['median']: m['B_zu_A'] = round(m['B']['median'] / m['A']['median'], 3)
    if m.get('C') and m['C']['median'] and m['B']['median']: m['B_zu_C'] = round(m['B']['median'] / m['C']['median'], 3)
    m['calls'] = s.ev("__game.info().calls")
    res['mess2'] = m; log('mess2 (Szene mit gl.finish, ms; A alt, B neu, C deckende Bande + 72 Zuschauer)', json.dumps(m))

def sortier(s, res):
    # feste Blickwinkel wie in der Wiederholung (Test-Kamera: alle Zuschauer sichtbar, wie in der Wiederholung)
    for motiv, pos, look in (('fancam', [15.9, 1.65, 3.3], [11.2, 0.8, 0.2]), ('tv', [0.0, 7.6, 20.0], [0.0, 0.7, -1.0])):
        s.ev(f"__game.cam({json.dumps(pos)}, {json.dumps(look)})"); s.frames(8, timeout=300000)
        foto(s, motiv, 'tag', res)
    s.ev("__game.cam(null)")

res = {'name': name, 'form': form, 'extra': extra, 'fotos': []}
q = '?nosw&nohelp&play&startprobe=0&seed=5&action=0&replay=0&q=1&licht=tag' + ('&' + extra if extra else '')
t_start = time.time()
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'o_' + form)
    try:
        log('öffne', q)
        s.open(q, timeout=420000)
        log('geladen %.0f s' % (time.time() - t_start), s.gl)
        s.ev("__game.game.rules.phase = 'play'")
        s.pg.wait_for_function("__game.deko && __game.deko.ready", timeout=600000)
        log('Zuschauer bereit %.0f s' % (time.time() - t_start))
        for licht in (('tag',) if 'nurmess' in opts else ('tag', 'abend')):
            if licht == 'abend':
                s.ev("document.querySelector('[data-act=\"licht\"]').click()"); s.frames(10, timeout=400000)
            for motiv in (() if 'nurmess' in opts else ('nah', 'totale')):
                szene(s, motiv); foto(s, motiv, licht, res)
            if licht == 'tag' and form == 'quer' and 'sortier' in opts: sortier(s, res)
            if licht == 'tag' and form == 'quer' and 'spur' in opts: spur(s, licht, res)
            if licht == 'tag' and 'mess' in opts: szene(s, 'totale'); mess(s, res)
            if licht == 'tag' and 'mess2' in opts: szene(s, 'totale'); mess2(s, res)
        if 'seitenwechsel' in opts and form == 'hoch':
            s.ev("__game.game.seite = -1"); szene(s, 'nah')
            z = s.ev("""(() => { const f = __game.deko.fans, P = f.plaetze || [], v = f.vis; let hinten = 0, vorn = 0;
              P.forEach((p, i) => { if (p.x > 13 && v[i] > 0) hinten++; if (p.x < -13 && v[i] > 0) vorn++; }); return { blick: __game.gcam.blick, hinterKamera: hinten, fernesTor: vorn }; })()""")
            res['seitenwechsel'] = z; log('seitenwechsel', json.dumps(z))
    except Exception as e:
        res['abbruch'] = str(e).split('\n')[0][:300]; log('ABBRUCH', res['abbruch'])
    res['seitenfehler'] = [e[:300] for e in s.errors]
    res['dauer_s'] = round(time.time() - t_start)
    s.close()
json.dump(res, open(os.path.join(OUT, name + '.json'), 'w'), ensure_ascii=False, indent=1)
log('fertig', name, 'Seitenfehler', len(res['seitenfehler']), res['seitenfehler'][:3], 'Dauer', res['dauer_s'], 's')
sys.exit(1 if res.get('abbruch') or res['seitenfehler'] else 0)
