# Wunsch 09.12.2026 T (Nacharbeit: Leibchen lang): Fotos aus der echten Spielkamera im laufenden Spiel (Totale, keine Test-Kamera) –
# quer 844 × 390 oder hoch 390 × 844, Teamfarben Rot/Blau (?farben=rot,blau), Zufallsteams mit festem seed (gleiche Besetzung vorher/
# nachher, die Tiere sind gemischt), Bots spielen ab Anstoß, angehalten bei Spielzeit T. Eine Seite je Aufruf (Speicher-Käfig am Server).
# Wo die Seite herkommt, entscheidet der Ordner des Skripts (util.Server dient dessen Repo aus): vorher = Kopie des Stands vor der
# Nacharbeit (kurzes Leibchen), nachher = Arbeitsbaum.
#   python tests/leibchen_spiel.py <name> <quer|hoch> [T]   → $OUT/<name>_<form>.png und .json (Besetzung, Teams, Bildlage der Figuren)
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright, PIXEL7_QUER, DEVICES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('OUT') or os.path.join(ROOT, 'tests', 'shots', 'leibchen'); os.makedirs(OUT, exist_ok=True)
name, form = sys.argv[1], sys.argv[2]
T = float(sys.argv[3]) if len(sys.argv) > 3 else 7.0
DEVICES['lb_quer'] = dict(PIXEL7_QUER, viewport={'width': 844, 'height': 390}, device_scale_factor=1)
DEVICES['lb_hoch'] = dict(PIXEL7_QUER, viewport={'width': 390, 'height': 844}, device_scale_factor=1)
q = '?nosw&nohelp&play&startprobe=0&seed=5&action=0&replay=0&q=1&licht=tag&spieler=4&farben=rot,blau' + (('&' + os.environ['EXTRA']) if os.environ.get('EXTRA') else '')
ZUSTAND = """(() => { const g = __game, T = g.teams(), P = g.game.players;
  return { t: +g.game.t.toFixed(2), farben: g.farben().namen, cam: g.gcam.cam.position.toArray().map((v) => +v.toFixed(2)),
    figuren: T.map((f, i) => ({ tier: f.tier, team: f.team, num: f.num, farbe: (f.farbe || 0).toString(16), bild: g.project([P[i].x, 0.7, P[i].z]).map(Math.round) })),
    fehler: (window.__errors || []).slice(0, 5) }; })()"""
t0 = time.time(); res = {'name': name, 'form': form, 'q': q, 'T': T}
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'lb_' + form)
    try:
        s.open(q, timeout=600000)
        s.pg.wait_for_function('window.__game && __game.ready && __game.teams().length === 8', timeout=900000)
        print(f'[{time.time() - t0:5.0f} s] geladen', json.dumps(s.ev('__game.teams().map((t) => t.tier + " " + t.team + " " + t.num)')), flush=True)
        s.ev(f"__game.freezeWhen('g.t >= {T}')")
        s.pg.wait_for_function('__game.frozen()', timeout=1200000)
        s.frames(3, timeout=600000)
        p = os.path.join(OUT, f'{name}_{form}.png'); s.pg.screenshot(path=p, timeout=300000)
        res['zustand'] = s.ev(ZUSTAND); res['datei'] = p
        print(f'[{time.time() - t0:5.0f} s] FOTO {p}', json.dumps(res['zustand'], ensure_ascii=False)[:1500], flush=True)
    except Exception as e:
        res['abbruch'] = str(e).split('\n')[0][:300]; print('ABBRUCH', res['abbruch'], flush=True)
    res['seitenfehler'] = [e[:300] for e in s.errors]
    s.close()
json.dump(res, open(os.path.join(OUT, f'{name}_{form}.json'), 'w'), ensure_ascii=False, indent=1)
print('fertig', name, form, 'Seitenfehler', len(res['seitenfehler']), res['seitenfehler'][:3], f'{time.time() - t0:.0f} s', flush=True)
sys.exit(1 if res.get('abbruch') or res['seitenfehler'] else 0)
