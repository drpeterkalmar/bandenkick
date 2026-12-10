# Teil K (Peter 09.12.2026, vorwaerts: „… beim kick knopf in der gegn hälfte nur noch bälle weiter nach vorne in Form von flanke, Bande
# oder Torschuss möglich.“) – Browser-Rauchtest im Testbrowser, eine Seite:
#  kick:  Spiel 4 gegen 4 (?dauer=0.3): der Mensch steht mit dem Ball in der gegnerischen Hälfte, Blick und Stick nach hinten, ein Mitspieler
#         hinter der Mittellinie, einer vorne – Kick-Knopf (__game.press) → der Ball geht nach vorne (Schuss, Flanke oder Bande, Treffpunkt nicht hinter
#         der Mittellinie); dasselbe mit ?vorwaerts=0 wäre der Rückpass (nicht im Browser geprüft, siehe tests/node/vorwaerts.test.mjs)
#  spiel: Bot-Spiel (newGame bots, ?dauer=0.3) in Echtzeit mit Bild bis zum Abpfiff; kein Pass aus der gegnerischen Hälfte mit Treffpunkt in
#         der eigenen Hälfte; 0 Seitenfehler, keine Numerik-Notbremsen
# Aufruf (nur über den Starter): /home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh 1200 env WEBGL=swiftshader \
#   /home/hermes/dev/online-termin/.venv/bin/python tests/k_rauch.py      (python3 mit Playwright). Exit 1, wenn eine Prüfung rot ist.
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
LANG = 600000
SPIEL = '?nosw&nohelp&play&startprobe=0&q=1&seed=5&action=0&spieler=4&dauer=0.3'
fails = []

def ok(cond, msg):
    print(('  ✅ ' if cond else '  ❌ ') + msg, flush=True)
    if not cond: fails.append(msg)

def fehler(s):
    return [str(e)[:200] for e in (s.ev("window.__errors || []") or [])] + [e[:200] for e in s.errors]

SZENE = """(() => { const g = __game.game, v = g.vor(0), R = g.rules, me = g.players[g.human];
  R.phase = 'play';
  const eigene = g.players.filter((p) => p.team === 0 && p.id !== me.id && p.id !== R.keeper[0]);
  const gegner = g.players.filter((p) => p.team === 1 && p.id !== R.keeper[1]);
  g.players[R.keeper[0]].place(-v * 10.8, 0, v > 0 ? 0 : Math.PI); g.players[R.keeper[1]].place(v * 10.8, 0, v > 0 ? Math.PI : 0);
  const M = [[-3, 2], [8.5, -4], [-6, -3]], G = [[6, 5], [9, 1], [3, -6]];
  eigene.forEach((p, i) => p.place(v * M[i][0], M[i][1], 0));
  gegner.forEach((p, i) => p.place(v * G[i][0], G[i][1], Math.PI));
  me.place(v * 2.85, 2, v > 0 ? Math.PI : 0);
  g.ball.place(v * 2.5, g.ball.r, 2); g.ball.held = -1; g.ball.v.set(0, 0, 0);
  g.lastTouch = me.id; me.lastTouchT = g.t; me.lastKick = null; R.updateKeepers(0, true);
  return { id: me.id, v, t: g.t }; })()"""

with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'klein')
    t0 = time.time()
    print('kick', flush=True)
    try:
        s.open(SPIEL, timeout=LANG); s.frames(3, timeout=LANG)
        print('  Seite geladen in %.0f s, WebGL %s' % (s.boot_s, s.gl), flush=True)
        z = s.ev(SZENE)
        s.ev("([v]) => __game.press([[0, 0.07, 'shot']], [-v, 0], 0.5)", [z['v']])
        s.wait_sim(1.6, timeout=LANG)
        lk = s.ev(f"(() => {{ const k = __game.game.players[{z['id']}].lastKick; return k ? {{ kind: k.kind, tech: k.tech, to: k.to, bank: k.bank, chip: k.chip, el: k.planElDeg ?? k.elevDeg, meet: k.meet, t: k.t }} : null; }})()")
        print('  lastKick', json.dumps(lk, ensure_ascii=False), flush=True)
        # nach vorne: Treffpunkt ≥ vorMin (1 m) vor dem Ball (x = 2,5 m in Angriffsrichtung); Flanke = hoch (Abflugwinkel > 10°) oder Chip, Bande
        vorne = lk is not None and (lk['kind'] == 'shot' or (lk['kind'] == 'pass' and lk['meet'] is not None and z['v'] * lk['meet'][0] >= 3.4 and (lk['bank'] or lk['chip'] or (lk['el'] or 0) > 10)))
        ok(vorne, 'Kick-Knopf in der gegnerischen Hälfte, Stick nach hinten: Schuss, Flanke oder Bande nach vorne – kein Rückpass')
        ok(not fehler(s), 'kick: keine Seitenfehler' + (' – ' + ' | '.join(fehler(s)[:3]) if fehler(s) else ''))
    except Exception as e:
        ok(False, 'kick: abgebrochen – ' + str(e).split('\n')[0][:200])
    print('  (%.0f s)' % (time.time() - t0), flush=True)
    t0 = time.time()
    print('spiel', flush=True)
    try:
        s.ev("__game.newGame({bots: true, seed: 2})"); s.frames(3, timeout=LANG)
        # Mitschnitt aller Tritte im Seitenprozess (game.step der Instanz umwickeln): Pässe aus der gegnerischen Hälfte mit Treffpunkt in der
        # eigenen Hälfte (K1, nachher 0)
        s.ev("""(() => { const g = __game.game, st = g.step.bind(g); window.__kLog = { tritte: 0, ausGegner: 0, rueck: 0 };
          g.step = (inp) => { const ev = st(inp);
            for (const e of ev) if (e.type === 'kick' && e.player >= 0 && e.kind === 'pass') {
              const p = g.players[e.player], v = g.vor(p.team), k = p.lastKick; window.__kLog.tritte++;
              if (v * e.x > 0) { window.__kLog.ausGegner++; if (k && k.meet && v * k.meet[0] < 0) window.__kLog.rueck++; } }
            return ev; }; })()""")
        s.pg.wait_for_function("__game.game.rules.phase === 'end'", timeout=900000)
        s.frames(5, timeout=LANG)
        st = s.state(); kl = s.ev("window.__kLog")
        print('  Stand %s, Spielzeit %.1f s, Pässe %d, davon aus der gegnerischen Hälfte %d' % (st['score'], st['t'], kl['tritte'], kl['ausGegner']), flush=True)
        ok(st['rules']['phase'] == 'end', f"Bot-Spiel (?dauer=0.3, in Echtzeit mit Bild) bis zum Abpfiff: Stand {st['score']}")
        ok(kl['ausGegner'] > 0 and kl['rueck'] == 0, f"Bots: Pässe aus der gegnerischen Hälfte mit Treffpunkt in der eigenen Hälfte {kl['rueck']} (von {kl['ausGegner']})")
        ok(not st['faults'], f"keine Numerik-Notbremsen ({st['faults']})")
        ok(not fehler(s), 'spiel: keine Seitenfehler' + (' – ' + ' | '.join(fehler(s)[:3]) if fehler(s) else ''))
    except Exception as e:
        ok(False, 'spiel: abgebrochen – ' + str(e).split('\n')[0][:200])
    print('  (%.0f s)' % (time.time() - t0), flush=True)
print('ERGEBNIS', 'FEHLER: ' + ' | '.join(fails) if fails else 'ALLE GRÜN', flush=True)
sys.exit(1 if fails else 0)
