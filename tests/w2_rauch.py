# W2 (Peter 02.12.2026: „Halbzeit verkürzen, Seitenwechsel“) – Rauchtest im Testbrowser: ein Bot-Spiel mit ?dauer=0.25 (2 × 15 s)
# über die Halbzeit bis zum Abpfiff, je Gerät (quer, hoch). Geprüft: 0 Seitenfehler; Halbzeit-Banner mit „Seitenwechsel“;
# game.seite = −1 in der 2. Halbzeit; Anstoß der 2. Halbzeit mit Orange in der Hälfte bei +x; Tore im richtigen Tor (Ereignis-Seite);
# Hochformat: Kamera in der 2. Halbzeit hinter dem anderen Tor, Stick „oben“ zeigt weiter in die Angriffsrichtung von Orange;
# Wiederholungen/Highlights laufen (die Simulation wartet auf sie). Fotos: tests/shots/grafik/w2_<gerät>_{1hz,2hz,ende}.png.
# Aufruf: python tests/w2_rauch.py [quer] [hoch] [spiegel]   (BASE=…, WEBGL=swiftshader wie die anderen Skripte; SEED=Bot-Spiel-Seed)
#   spiegel: Hochformat, Anstoß-Aufstellung mit seite +1 und −1 bei angehaltener Simulation (Kamera gespiegelt, Deko hinter dem Tor aus)
# Exit 1, wenn eine Prüfung rot ist.
import os, sys, time, json, contextlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'grafik'); os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('BASE')
SEED = int(os.environ.get('SEED', '3'))
GERAETE = [a for a in sys.argv[1:] if not a.startswith('-')] or ['quer', 'hoch', 'spiegel']
LANG = 600000
fails = []

def ok(cond, msg):
    print(('  ✅ ' if cond else '  ❌ ') + msg, flush=True)
    if not cond: fails.append(msg)

def foto(s, name):
    p = os.path.join(OUT, 'w2_' + name + '.png'); s.pg.screenshot(path=p, timeout=LANG); return p

def fehler(s):
    return [str(e)[:200] for e in (s.ev("window.__errors || []") or [])] + [e[:200] for e in s.errors]

ZUSTAND = """(() => { const G = __game, g = G.game, R = g.rules, c = G.gcam.cam, ax = G.gcam.groundAxes();
  const o = g.players.filter((p) => p.team === 0), b = g.players.filter((p) => p.team === 1);
  return { t: +g.t.toFixed(2), uhr: +R.clock.toFixed(1), half: R.half, phase: R.phase, seite: g.seite, score: [...g.score], keeper: [...R.keeper],
    oX: o.map((p) => +p.x.toFixed(1)), bX: b.map((p) => +p.x.toFixed(1)), goalX0: R.goalX(0), camX: +c.position.x.toFixed(1),
    oben: [+ax.fx.toFixed(2), +ax.fz.toFixed(2)], modus: G.gcam.mode, blick: G.gcam.blick, banner: G.__w2banner || '' }; })()"""

# Ereignis-Wächter: Halbzeit-Banner-Text und Tore (Seite, Mannschaft, Halbzeit) – im Spiel mitgeschrieben
WAECHTER = """(() => { const G = __game, hud = document.querySelector('.banner');
  G.__w2tore = []; G.__w2banner = '';
  const mo = new MutationObserver(() => { const t = hud.textContent || ''; if (/Halbzeit/.test(t)) G.__w2banner = t; });
  mo.observe(hud, { childList: true, subtree: true, characterData: true });
  const g = G.game, st = g.step.bind(g);
  g.step = (inp) => { const ev = st(inp); for (const e of ev) if (e.type === 'goal') G.__w2tore.push({ side: e.side, team: e.team, half: g.rules.half, seite: g.seite }); return ev; };
  return true; })()"""

def warte(s, cond, timeout=LANG):
    s.pg.wait_for_function(cond, timeout=timeout)

# Hochformat, Spiegelprobe: Anstoß-Aufstellung mit seite +1 und −1 bei angehaltener Simulation, Kamera eingeschwungen → Kamera
# genau gespiegelt, hinter dem Tor unter der Kamera nichts im Bild (Umgebung/Zuschauer an dem Ende ausgeblendet)
SPIEGEL = """(() => { const G = __game, c = G.gcam.cam, d = G.deko, e = d && d.env;
  const u = (m) => m && m.material && m.material.uniforms ? [m.material.uniforms.uHideX.value, m.material.uniforms.uHideS.value] : null;
  return { seite: G.game.seite, blick: G.gcam.blick, cam: [+c.position.x.toFixed(3), +c.position.y.toFixed(3), +c.position.z.toFixed(3)],
    endL: e ? e.endL.visible : null, endR: e ? e.endR.visible : null, baeume: e ? u(e.bushes) : null,
    fans: d && d.fans ? [d.fans.mat.uniforms.uHideX.value, d.fans.mat.uniforms.uHideS.value] : null }; })()"""

def spiegel(s):
    s.open('?nosw&nohelp&play&startprobe=0&seed=5&action=0&dauer=0.25', timeout=LANG)
    s.ev(f"__game.newGame({{ bots: true, seed: {SEED} }})")
    s.ev("(() => { const g = __game.game; g.step = () => []; g.setupKickoff(0); __game.simBis(0); return true; })()")   # Simulation angehalten (simBis(0): Zeichenstand neu)
    s.frames(90, timeout=LANG)
    a = s.ev(SPIEGEL); foto(s, 'spiegel_a')
    s.ev("(() => { const g = __game.game; g.seite = -1; g.setupKickoff(0); __game.simBis(0); return true; })()")
    s.frames(90, timeout=LANG)
    b = s.ev(SPIEGEL); foto(s, 'spiegel_b')
    print('  seite +1', json.dumps(a), '\n  seite −1', json.dumps(b), flush=True)
    ok(a['blick'] == 1 and b['blick'] == -1 and abs(a['cam'][0] + b['cam'][0]) < 0.01 and abs(a['cam'][1] - b['cam'][1]) < 0.01 and abs(a['cam'][2] + b['cam'][2]) < 0.01,
       f'Hochformat-Kamera bei gespiegelter Anstoß-Aufstellung genau gespiegelt ({a["cam"]} / {b["cam"]})')
    ok(a['endL'] is False and a['endR'] is True and b['endL'] is True and b['endR'] is False, 'Hochformat: Bänke/Taschen hinter dem Tor unter der Kamera aus (seite +1 links, −1 rechts)')
    ok((a['baeume'] is None or a['baeume'] == [-13, 1]) and (b['baeume'] is None or b['baeume'] == [-13, -1]) and (a['fans'] is None or a['fans'] == [-13, 1]) and (b['fans'] is None or b['fans'] == [-13, -1]),
       f'Hochformat: Büsche/Zuschauer hinter dem Tor unter der Kamera aus ({a["baeume"]}/{a["fans"]} → {b["baeume"]}/{b["fans"]})')
    f = fehler(s); ok(not f, 'Spiegelprobe: 0 Seitenfehler' + (' – ' + ' | '.join(f[:3]) if f else ''))

with (contextlib.nullcontext() if BASE else Server()) as srv, sync_playwright() as pw:
    s = None
    for dev in GERAETE:
        t0 = time.time()
        print(f'== {dev}', flush=True)
        if s is None: s = Session(pw, BASE or srv.base, 'hoch' if dev == 'spiegel' else dev)
        else: s.new_context('hoch' if dev == 'spiegel' else dev)
        if dev == 'spiegel':
            try: spiegel(s)
            except Exception as e: ok(False, f'Spiegelprobe abgebrochen: {str(e).splitlines()[0][:200]} {fehler(s)[:3]}')
            continue
        try:
            s.open('?nosw&nohelp&play&startprobe=0&seed=5&action=0&dauer=0.25', timeout=LANG)
            s.ev(f"__game.newGame({{ bots: true, seed: {SEED} }})")
            s.ev(WAECHTER)
            s.frames(5, timeout=LANG)
            warte(s, "__game.game.rules.clock >= 7")
            z1 = s.ev(ZUSTAND); foto(s, f'{dev}_1hz')
            print('  1. Halbzeit', json.dumps(z1, ensure_ascii=False), flush=True)
            ok(z1['half'] == 1 and z1['seite'] == 1 and z1['goalX0'] < 0, f'{dev}: 1. Halbzeit seite +1, Orange verteidigt −x')
            warte(s, "__game.game.rules.half === 2 && __game.game.rules.phase === 'kickoff'")
            za = s.ev(ZUSTAND)
            print('  Anstoß 2. Hz', json.dumps(za, ensure_ascii=False), flush=True)
            ok('Seitenwechsel' in za['banner'], f'{dev}: Halbzeit-Banner nennt den Seitenwechsel („{za["banner"]}“)')
            ok(za['seite'] == -1 and za['goalX0'] > 0, f'{dev}: 2. Halbzeit seite −1, Orange verteidigt +x')
            ok(all(x > 0 for x in za['oX']) and all(x < 0 for x in za['bX']), f'{dev}: Anstoß 2. Halbzeit – Orange in der Hälfte bei +x, Blau bei −x')
            warte(s, "__game.game.rules.half === 2 && __game.game.rules.clock >= __game.game.rules.halfLen + 6")
            z2 = s.ev(ZUSTAND); foto(s, f'{dev}_2hz')
            print('  2. Halbzeit', json.dumps(z2, ensure_ascii=False), flush=True)
            if dev == 'hoch':
                ok(z1['modus'] == 'hoch' and z1['camX'] < 0 and z2['camX'] > 0, f'Hochformat-Kamera: 1. Hz hinter dem Tor bei −x (x {z1["camX"]}), 2. Hz bei +x (x {z2["camX"]})')
                ok(z1['oben'][0] > 0.9 and z2['oben'][0] < -0.9, f'Stick „oben“ = Angriffsrichtung Orange: 1. Hz {z1["oben"]}, 2. Hz {z2["oben"]}')
            else:
                ok(abs(z1['oben'][0]) < 0.2 and abs(z2['oben'][0]) < 0.2, f'Querformat: Kamera bleibt an der Längsseite (Bildschirm-oben = Feld-z: {z1["oben"]} / {z2["oben"]})')
            warte(s, "__game.game.rules.phase === 'end'")
            time.sleep(1.0); s.frames(30, timeout=LANG)   # Abpfiff-Banner, Highlights beginnen
            ze = s.ev(ZUSTAND); foto(s, f'{dev}_ende')
            tore = s.ev("__game.__w2tore || []")
            print('  Ende', json.dumps(ze, ensure_ascii=False), 'Tore', json.dumps(tore), flush=True)
            # Ball im Tor bei side: Orange trifft in der 1. Hz das Tor bei +x, in der 2. das bei −x
            falsch = [x for x in tore if x['side'] != (1 if x['team'] == 0 else -1) * (1 if x['half'] == 1 else -1)]
            ok(not falsch, f'{dev}: {len(tore)} Tore, alle im Tor der richtigen Seite' + (f' – falsch: {falsch}' if falsch else ''))
            # Highlights nach dem Abpfiff laufen lassen (bis zu 40 s), danach Fehler zählen
            for _ in range(40):
                if s.ev("document.body.classList.contains('tordesspiels')"): break
                time.sleep(1.0)
            f = fehler(s)
            ok(not f, f'{dev}: 0 Seitenfehler über die Halbzeit bis zum Abpfiff' + (' – ' + ' | '.join(f[:3]) if f else ''))
            print(f'  {dev} fertig in {time.time() - t0:.0f} s', flush=True)
        except Exception as e:
            ok(False, f'{dev}: Ablauf abgebrochen: {str(e).splitlines()[0][:200]} {fehler(s)[:3]}')
    if s: s.close()
print('ALLE GRÜN' if not fails else f'{len(fails)} rot', flush=True)
sys.exit(1 if fails else 0)
