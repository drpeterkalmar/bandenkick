# n17 (Peter 22.11.2026): Landepunkt + Meldungen im Browser prüfen. Spielt mit Bots, schießt einmal einen sehr hohen Ball und
# fotografiert den weißen Punkt; zählt Banner-Einblendungen im laufenden Spiel. Aufruf: python tests/n17_bilder.py → tests/shots/n17/
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'shots', 'n17'); os.makedirs(OUT, exist_ok=True)
res = {}
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'quer')
    errs = []
    s.pg.on('pageerror', lambda e: errs.append(str(e)))
    for q in ('', '&landepunkt=0'):
        s.open(f'?nosw&nohelp&play&startprobe=0&q=0&seed=5&action=0&replay=0{q}')
        s.ev("__game.game.rules.phase = 'play'")
        # sehr hoher Ball aus dem Mittelfeld (wie eine hohe Flanke, mit Rückdrall)
        s.ev("""(() => { const g = __game.game, b = g.ball; b.held = -1; for (const p of g.players) if (p.hand) p.hand.mode = 'none';
          b.p.set(-2, 0.3, 1); const u = 17, el = 58 * Math.PI / 180; b.v.set(u * Math.cos(el), u * Math.sin(el), -0.8); b.w.set(0, 0, 20); g.lastTouchT = g.t; })()""")
        seen, pos = 0, None
        for k in range(10):
            s.wait_sim(0.12, timeout=240000)
            v = s.ev("__game.landepunkt()")
            y = s.ev("__game.game.ball.p.y")
            if v['sicht']:
                seen += 1; pos = (round(v['x'], 2), round(v['z'], 2))
            if k == 3: s.pg.screenshot(timeout=180000, path=os.path.join(OUT, f'landepunkt{q.replace("&", "_").replace("=", "")}.png'))
        res['landepunkt' + q] = {'sichtbar': seen, 'von': 10, 'punkt': pos}
        print(q or 'Standard', res['landepunkt' + q], flush=True)
    # Meldungen: 25 s Bots, Banner-Texte mitschreiben
    for q in ('', '&meldungen=1'):
        s.open(f'?nosw&nohelp&play&startprobe=0&q=0&seed=7&action=0&replay=0{q}')
        s.ev("__game.game.rules.phase = 'play'")
        s.ev("window.__ban = []; new MutationObserver(() => { const b = document.querySelector('.banner'); if (b && b.classList.contains('on')) window.__ban.push(b.textContent); }).observe(document.querySelector('.banner'), { attributes: true, childList: true, subtree: true })")
        for k in range(25): s.wait_sim(1.0, timeout=240000)
        ban = s.ev("[...new Set(window.__ban)]")
        res['meldungen' + q] = ban
        print('Banner', q or 'Standard', ban, flush=True)
    s.close()
res['pageerrors'] = errs
json.dump(res, open(os.path.join(OUT, 'n17.json'), 'w'), indent=1, ensure_ascii=False)
klein = ('Grätsche', 'Kein freier Pass', 'Aus', 'Gefangen', 'Rückpass')
ok = (res['landepunkt']['sichtbar'] >= 3 and res['landepunkt&landepunkt=0']['sichtbar'] == 0 and not errs
      and not any(t.startswith(klein) for t in res['meldungen']))
print('pageerrors', errs[:3]); print('OK' if ok else 'FEHLER'); sys.exit(0 if ok else 1)
