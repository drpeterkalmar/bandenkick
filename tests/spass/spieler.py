# Spielspaß-Prüfung (Methode ~/.hermes/skills/creative/3d-webgame-vision-loop/references/spielspass-pruefung.md):
# Skript-Spieler für die drei Szenario-Gruppen, echte Fingertipps per CDP (Stick-Daumen links + Kick-Knopf rechts),
# Pixel 7 hoch und quer, GPU/Metal, stumm. Schreibt je Gruppe tests/spass/shots/<gruppe>/trace.json + Bilder <gerät>_NN_<was>.jpg
# (Serien „_a/_b/_c“ ≈ 0,15 s Abstand bei Tor/Kick/Wechsel).
#   python3 tests/spass/spieler.py g1|g2|g3 [--name g2_neu] [--q "&regler=0"] [--seed 7] [--url https://…/]
#   G1 Einstieg: frischer Start (Startbildschirm → Spielen → Steuerung → Verstanden), 60 s spielen
#   G2 Kernschleife: 150 s Spiel, Skript-Spieler holt den Ball, dribbelt aufs Tor, kickt
#   G3 Fortschritt/Ende: ganzes Spiel mit ?dauer=0.5 (hoch: Skript-Spieler, quer: untätig), Abpfiff, ☰ → Neu starten,
#      dazu Training (Torwand) untätig → Ergebnis, „Nochmal“ mit Schüssen → Sterne
import os, sys, time, json, argparse
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from util import Server, Session, sync_playwright, ARGS  # noqa: E402
# Headless ohne Bildraten-Bremse: sonst ~5 Bilder/s und das Spiel läuft in Zeitlupe (Richter läsen das als Ruckeln)
for _a in ('--disable-gpu-vsync', '--disable-frame-rate-limit'):
    if _a not in ARGS: ARGS.append(_a)

ap = argparse.ArgumentParser()
ap.add_argument('gruppe'); ap.add_argument('--name'); ap.add_argument('--q', default=''); ap.add_argument('--seed', type=int, default=7)
ap.add_argument('--url', default=''); ap.add_argument('--geraete', default='hoch,quer')
A = ap.parse_args()
NAME = A.name or A.gruppe
OUT = os.path.join(HERE, 'shots', NAME); os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith('.jpg') or f == 'trace.json': os.remove(os.path.join(OUT, f))

# Ereignis-Haken: wichtige Sim-Ereignisse sammeln (Takt = Spielzeit in s)
HOOK = """(() => { const G = __game; window.__ev = window.__ev || []; window.__burst = window.__burst || [];
  if (window.__hookGame === G.game) return; window.__hookGame = G.game; const g = G.game, st = g.step.bind(g);
  g.step = (ins) => { const ev = st(ins); for (const e of ev) {
      if (!['kick','goal','catch','parry','tackle','halftime','end','golden','kickoff','trick','challenge','challengeEnd','stern','sterngeholt','regel','aufholen'].includes(e.type)) continue;
      const mine = e.player === g.human;
      __ev.push({ t: +g.t.toFixed(2), type: e.type, player: e.player, mensch: mine, kind: e.kind || e.tech || '', team: e.team, score: e.score });
      if (e.type === 'goal' || e.type === 'end' || e.type === 'halftime' || e.type === 'sterngeholt' || e.type === 'regel' || (e.type === 'kick' && mine)) __burst.push(e.type + (e.type === 'kick' ? '_mensch' : ''));
    } return ev; };
  const b = document.querySelector('.banner'); window.__ban = window.__ban || [];
  if (b && !b.__obs) { b.__obs = true; new MutationObserver(() => { if (b.classList.contains('on') || getComputedStyle(b).opacity > 0.3) { const t = b.textContent.trim(); if (t && __ban[__ban.length - 1] !== t) __ban.push(t); } }).observe(b, { attributes: true, childList: true, subtree: true }); }
})()"""

# Lage + Stick-Richtung im BILD (wie ein Kind zielt): zum Ball, mit Ball zum gegnerischen Tor (+x)
LAGE = """(mode) => { const G = __game, g = G.game, s = G.state(); const me = g.players[g.human], b = g.ball;
  const c = G.gcam && G.gcam.cam; let ziel, was, kick = false;
  const dB = Math.hypot(b.p.x - me.x, b.p.z - me.z), hx = g.cage.hx;
  const unserBall = g.lastTouch >= 0 && g.players[g.lastTouch] && g.players[g.lastTouch].team === me.team;
  const C = g.challenge, lit = C && C.id === 'torwand' && C.targets ? C.targets.find(t => t.lit) : null;
  if (lit) { // Torwand: stehen bleiben, Stick zur leuchtenden Scheibe (seitlich = flach, schräg vor = hoch), dann Kick
    const sz = Math.sign(lit.z - me.z) || 1; ziel = lit.y > 1 ? [me.x + 1, me.z + sz] : [me.x, me.z + sz];
    was = C.phase === 'run' && dB < 1.3 ? 'zielt auf Scheibe ' + lit.name : 'warten'; kick = was !== 'warten'; }
  else if (dB < 1.3 && b.p.y < 1.0 && g.sonder && g.sonder.stern && g.sonder.stern.x > me.x - 1 && Math.hypot(g.sonder.stern.x - me.x, g.sonder.stern.z - me.z) < 7) {
    ziel = [g.sonder.stern.x + 0.6, g.sonder.stern.z]; was = 'Umweg zum Bonus-Stern (n2)'; }
  else if (dB < 1.3 && b.p.y < 1.0) { ziel = [hx, me.z * 0.3]; was = 'mit Ball aufs Tor'; const dT = Math.hypot(hx - me.x, me.z); kick = dT < 9.5 || !g.match; }
  else { ziel = [b.p.x + b.v.x * 0.25, b.p.z + b.v.z * 0.25]; was = 'zum Ball'; }
  let u = 0, v = 0;
  if (c) { const V = c.position.constructor; const a = new V(me.x, 0, me.z).project(c), z = new V(ziel[0], 0, ziel[1]).project(c);
    u = (z.x - a.x) * c.aspect; v = z.y - a.y; const l = Math.hypot(u, v) || 1; u /= l; v /= l; }
  const ban = document.querySelector('.banner'); const sc = document.querySelector('.score');
  const R = s.rules || {};
  return { t: +g.t.toFixed(2), mode: s.mode, phase: R.phase, score: s.score, hud: sc ? sc.innerText.replace(/\\n/g, ' ') : '',
    banner: ban && ban.classList.contains('on') ? ban.innerText.replace(/\\n/g, ' ') : '', human: g.human, me: [+me.x.toFixed(1), +me.z.toFixed(1)],
    ball: [+b.p.x.toFixed(1), +b.p.y.toFixed(1), +b.p.z.toFixed(1)], dBall: +dB.toFixed(1), was, kick, u, v, unserBall,
    replay: G.replay ? G.replay().active : false, kickinfo: (document.querySelector('.kickinfo') || {}).innerText || '',
    overlay: [...document.querySelectorAll('.overlay.on h1, .overlay.on h2')].map(e => e.innerText).join(' / '),
    knopf: (() => { const e = document.getElementById('bShot'), T = document.getElementById('touch'); if (!e || !T) return 'fehlt';
      const t = getComputedStyle(T), c = getComputedStyle(e), r = e.getBoundingClientRect();
      return t.display === 'none' ? 'touch aus' : t.visibility === 'hidden' ? 'touch unsichtbar' : c.display === 'none' ? 'knopf aus' : c.visibility === 'hidden' ? 'knopf unsichtbar' : +c.opacity < 0.3 ? 'knopf durchsichtig' : r.bottom > innerHeight + 1 || r.right > innerWidth + 1 ? 'knopf ausserhalb' : 'ok'; })(),
    body: document.body.className, dmode: document.body.dataset.mode }; }"""

def touch(cdp, typ, pts):
    cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in pts]})

class Spieler:
    def __init__(self, s, ger, spur):
        self.s, self.ger, self.spur = s, ger, spur
        self.n = 0; self.cdp = None; self.finger = False; self.letzterKick = -9; self.t0 = time.time()
    def lage(self):
        return self.s.ev(LAGE, 'x')
    def bild(self, was, serie=1):
        for k in range(serie):
            self.n += 1
            nm = f'{self.ger}_{self.n:02d}_{was}' + (f'_{"abc"[k]}' if serie > 1 else '') + '.jpg'
            self.s.pg.screenshot(path=os.path.join(OUT, nm), type='jpeg', quality=72, scale='css', timeout=60000)
            st = self.s.ev("__game.game.t")
            self.spur.append({'takt': round(st, 2), 'echt': round(time.time() - self.t0, 1), 'bild': nm})
            if k < serie - 1: time.sleep(0.15)
    def eintrag(self, eingabe, z=None, ziel=''):
        z = z or self.lage()
        self.spur.append({'takt': z['t'], 'echt': round(time.time() - self.t0, 1), 'eingabe': eingabe, 'ziel': ziel,
                          'zustand': {k: z.get(k) for k in ('mode', 'phase', 'score', 'hud', 'banner', 'me', 'ball', 'dBall', 'kickinfo', 'overlay', 'replay', 'knopf')}})
    def ereignisse(self):
        ev = self.s.ev("(() => { const e = window.__ev || []; window.__ev = []; return e; })()")
        if ev:
            self.spur.append({'takt': ev[-1]['t'], 'echt': round(time.time() - self.t0, 1),
                              'ereignisse': [f"{e['t']}s {e['type']}{'(Mensch)' if e['mensch'] else ''}{' ' + e['kind'] if e['kind'] else ''}{' ' + str(e['score']) if e.get('score') else ''}" for e in ev]})
        b = self.s.ev("(() => { const b = window.__burst || []; window.__burst = []; return b; })()")
        return ev, b
    def tippe(self, sel, was):
        self.loslassen()
        self.s.tap(sel); self.eintrag(f'Tipp auf {was}', ziel=sel)
    def knopf(self):
        box = self.s.pg.locator('#bShot').bounding_box()
        return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    def stick_pos(self):
        W, H = self.s.ev("[innerWidth, innerHeight]")
        return (W * 0.2, H * 0.8) if self.ger == 'hoch' else (W * 0.16, H * 0.72)
    def loslassen(self):
        if self.cdp and self.finger: touch(self.cdp, 'touchEnd', []); self.finger = False
    def spielen(self, sekunden, untaetig=False, bild_alle=12.0, ende=None):
        """Echtzeit-Spiel: alle ~0,12 s Stick in Bildrichtung, Kick-Tipp, wenn der Ball am Fuß ist und das Tor nah."""
        if not self.cdp: self.cdp = self.s.ctx.new_cdp_session(self.s.pg)
        sx, sy = self.stick_pos(); t_ende = time.time() + sekunden; naechstes_bild = time.time() + 3; letzte_eingabe = ''
        letzt_t, steh = None, 0
        while time.time() < t_ende:
            z = self.lage()
            if ende and ende(z): break
            ev, burst = self.ereignisse()
            for b in burst[:1]:
                self.bild(b, 3)
            kz = (z['knopf'], z['replay'], z['phase'])
            if z['knopf'] != 'ok' and z['mode'] == 'play' and kz != getattr(self, '_kz', None):
                self.spur.append({'takt': z['t'], 'echt': round(time.time() - self.t0, 1), 'ereignisse': [f"Kick-Knopf: {z['knopf']} (Wiederholung {z['replay']}, Phase {z['phase']}, body '{z['body']}')"]})
            if z['knopf'] == 'ok' and getattr(self, '_kz', ('ok',))[0] != 'ok':
                self.spur.append({'takt': z['t'], 'echt': round(time.time() - self.t0, 1), 'ereignisse': ['Kick-Knopf wieder sichtbar']})
            self._kz = kz
            if z['replay']:  # Tor-Wiederholung / Highlights: zuschauen
                self.loslassen(); time.sleep(0.25); continue
            # Hänger-Wächter: Spielzeit steht, obwohl gespielt wird
            if letzt_t is not None and z['t'] == letzt_t and z['phase'] in ('play',) and z['mode'] == 'play': steh += 1
            else: steh = 0
            letzt_t = z['t']
            if steh == 25: self.spur.append({'takt': z['t'], 'echt': round(time.time() - self.t0, 1), 'ereignisse': ['HÄNGER? Spielzeit steht seit ~3 s']}); self.bild('haenger')
            if z['was'].startswith('zielt') and time.time() - self.letzterKick < 1.5: z['was'] = 'warten'  # nach dem Torwand-Schuss nicht weiterlaufen
            if not untaetig and z['mode'] == 'play' and z['was'] == 'warten':
                self.loslassen()
                if letzte_eingabe != 'warten': self.eintrag('Stick los (warten auf nächsten Ball)', z); letzte_eingabe = 'warten'
            elif not untaetig and z['mode'] == 'play':
                tx, ty = sx + z['u'] * 48, sy - z['v'] * 48
                if not self.finger: touch(self.cdp, 'touchStart', [(0, (sx, sy))]); self.finger = True
                touch(self.cdp, 'touchMove', [(0, (tx, ty))])
                eing = f"Stick {z['was']}"
                if z['kick'] and time.time() - self.letzterKick > 0.9:
                    bx, by = self.knopf()
                    touch(self.cdp, 'touchStart', [(0, (tx, ty)), (1, (bx, by))]); time.sleep(0.06); touch(self.cdp, 'touchEnd', [(1, (bx, by))])
                    self.letzterKick = time.time(); eing = 'Stick + Tipp Kick-Knopf (Ball am Fuß, Tor nah)'
                    if z['was'].startswith('zielt'): self.loslassen(); eing = 'Stick zur Scheibe + Tipp Kick-Knopf, dann Stick los'
                    self.eintrag(eing, z, 'Tor')
                elif eing != letzte_eingabe: self.eintrag(eing, z)
                letzte_eingabe = eing
            elif untaetig and letzte_eingabe != 'untätig':
                self.eintrag('keine Eingabe (untätig)', z); letzte_eingabe = 'untätig'
            if time.time() > naechstes_bild:
                self.bild('spiel'); naechstes_bild = time.time() + bild_alle
            time.sleep(0.09)
        self.loslassen(); self.ereignisse()
        return self.lage()

def knopfgroessen(s):
    return s.ev("""() => { const o = {}; for (const [k, sel] of [['Kick', '#bShot'], ['Pass', '#bPass'], ['Menü', '.iconbtn']]) {
      const e = document.querySelector(sel); if (!e || e.offsetParent === null || getComputedStyle(e).display === 'none') continue; const r = e.getBoundingClientRect(); o[k] = { w: Math.round(r.width), h: Math.round(r.height) }; }
      const sc = document.querySelector('.score'); if (sc) { const cs = getComputedStyle(sc); o['Spielstand-Schrift'] = { w: parseFloat(cs.fontSize), h: Math.round(sc.getBoundingClientRect().height) }; }
      return o; }""")

def gruppe_g1(s, p, base):
    s.pg.goto(base + 'index.html' + f'?nosw&seed={A.seed}&q=1' + A.q, timeout=120000)
    s.pg.wait_for_function("window.__game && window.__game.ready && window.__game.frames > 3", timeout=120000)
    s.ev(HOOK); time.sleep(1.0)
    p.eintrag('Seite geöffnet (erster Start, leerer Speicher)'); p.bild('startbildschirm')
    p.tippe('[data-act="play"]', 'Spielen'); time.sleep(0.6); p.bild('nach_spielen')
    if s.ev("!!document.querySelector('.overlay.on [data-act=\"helpok\"]')"):
        p.tippe('.overlay.on [data-act="helpok"]', 'Verstanden'); time.sleep(0.3)
    s.ev(HOOK); p.bild('anstoss', 3)
    p.spielen(56, bild_alle=7)
    p.bild('nach_60s')

def gruppe_g2(s, p, base):
    s.open(f'?nosw&seed={A.seed}&q=1&play&nohelp' + A.q); s.ev(HOOK)
    p.eintrag('Spiel direkt gestartet (?play&nohelp)'); p.bild('anstoss')
    p.spielen(150, bild_alle=10)
    p.bild('nach_150s')

def gruppe_g3(s, p, base, ger):
    untaetig = ger == 'quer'
    if A.gruppe == 'g3t':
        s.open(f'?nosw&seed={A.seed}&q=1&play&nohelp' + A.q); s.ev(HOOK); p.eintrag('Spiel gestartet, gleich ins Training (G3 Teil Training)')
        return training(s, p)
    if A.gruppe == 'g3s': untaetig = True
    leicht = ''
    s.open(f'?nosw&seed={A.seed}&q=1&play&nohelp&dauer=0.5' + leicht + A.q); s.ev(HOOK)
    p.eintrag(f'Spiel mit ?dauer=0.5 (Test-Abkürzung: 30 s je Halbzeit){"" if True else ""}, Spieler {"untätig" if untaetig else "spielt"}'); p.bild('anstoss')
    if A.gruppe == 'g3s':  # Sieg belegen: Test-Abkürzung, drei Orange-Tore per Test-Schuss (Debug-Schnittstelle), dann untätig bis zum Abpfiff
        for k in range(5):
            t0 = time.time()
            while time.time() - t0 < 25 and (s.ev("__game.replay().active") or s.ev("__game.game.rules.phase") != 'play'): time.sleep(0.3)
            vor = s.ev("__game.game.score[0]")
            s.ev("__game.kick({from:[__game.game.cage.hx - 3, 0.3, 0.4], v:[16, 0.5, 0], w:[0,0,0]})")
            try: s.pg.wait_for_function(f"__game.game.score[0] > {vor}", timeout=8000)
            except Exception: pass
            p.ereignisse(); p.bild('testtor')
            t0 = time.time()
            while time.time() - t0 < 25 and (s.ev("__game.replay().active") or s.ev("__game.game.rules.phase") != 'play'): time.sleep(0.3)
            p.eintrag(f'Test-Abkürzung: Test-Schuss {k + 1} ins blaue Tor (keine Spieler-Eingabe)')
    z = p.spielen(240, untaetig=untaetig, bild_alle=9, ende=lambda z: z['phase'] == 'end')
    p.bild('abpfiff', 3); time.sleep(4); p.ereignisse(); p.eintrag('nach Abpfiff 4 s gewartet'); p.bild('nach_abpfiff')
    # Highlights nach dem Abpfiff ansehen (bis 25 s), dann Endstand
    t0 = time.time()
    while time.time() - t0 < 25 and s.ev("__game.replay().active"): time.sleep(0.5)
    time.sleep(2); p.eintrag('Highlights vorbei'); p.bild('endstand')
    if s.ev("(() => { const e = document.querySelector('.endbtn'); return !!e && getComputedStyle(e).display !== 'none'; })()"):
        p.tippe('.endbtn', 'Knopf ↻ Neues Spiel'); time.sleep(1.0); s.ev(HOOK); p.bild('neustart')
    else:
        p.tippe('.iconbtn', 'Menü ☰'); time.sleep(0.4); p.bild('menue')
        p.tippe('.overlay.on [data-act="newgame"]', 'Neu starten'); time.sleep(1.0); s.ev(HOOK); p.bild('neustart')
    p.spielen(8, untaetig=untaetig, bild_alle=99); p.bild('neustart_8s')

def training(s, p):
    if True:
        # Training: Torwand untätig → Ergebnis, dann Nochmal mit Schüssen → Sterne
        p.tippe('.iconbtn', 'Menü ☰'); time.sleep(0.3)
        p.tippe('.overlay.on [data-act="trainmenu"]', 'Training'); time.sleep(0.4); p.bild('training_menue')
        p.tippe('.overlay.on [data-act="challenge"][data-id="torwand"]', 'Torwand'); time.sleep(0.3); p.bild('torwand_hinweis')
        p.tippe('.overlay.on [data-act="chgo"]', 'Los'); s.ev(HOOK); time.sleep(0.5); p.bild('torwand_start')
        p.spielen(170, untaetig=True, bild_alle=25, ende=lambda z: 'Torwand' in z['overlay'] or bool(z['overlay']))
        time.sleep(0.8); p.eintrag('Torwand untätig beendet'); p.bild('torwand_ergebnis_untaetig')
        if s.ev("!!document.querySelector('.overlay.on [data-act=\"chagain\"]')"):
            p.tippe('.overlay.on [data-act="chagain"]', 'Nochmal'); s.ev(HOOK); time.sleep(0.4)
            # Torwand: Ball liegt bereit → jeweils Stick zum Ball, Kick wenn nah (Tor ist das Ziel)
            p.spielen(160, bild_alle=15, ende=lambda z: bool(z["overlay"]))
            time.sleep(0.8); p.eintrag('Torwand gespielt beendet'); p.bild('torwand_ergebnis_gespielt')

def main():
    spur_all = {'gruppe': NAME, 'seed': A.seed, 'q': A.q, 'geraete': {}}
    with Server() as srv, sync_playwright() as pw:
        base = A.url or srv.base
        for ger in A.geraete.split(','):
            s = Session(pw, base, ger)  # je Gerät eigener Browser (nach jeder Gruppe/Gerät zu), frischer Speicher
            spur = []; p = Spieler(s, ger, spur); abbruch = ''
            try:
                if A.gruppe.startswith('g1'): gruppe_g1(s, p, base)
                elif A.gruppe.startswith('g2'): gruppe_g2(s, p, base)
                else: gruppe_g3(s, p, base, ger)
            except Exception as e:
                abbruch = repr(e)[:300]; print('ABBRUCH', ger, abbruch, flush=True)
                try: p.bild('abbruch')
                except Exception: pass
            try:
                ban = s.ev("window.__ban || []"); kn = knopfgroessen(s); bld = s.ev("document.querySelector('.ver') ? document.querySelector('.ver').textContent : ''"); gl = s.gl if hasattr(s, 'gl') else ''
                takt = s.ev("__game.game.t")
            except Exception: ban, kn, bld, gl, takt = [], {}, '', '', 0
            echt = time.time() - p.t0
            spur_all['geraete'][ger] = {'abbruch': abbruch, 'fehler': s.errors, 'banner': ban, 'knoepfe': kn, 'version': bld, 'gl': str(gl),
                                        'spielzeit_zu_echtzeit': round(takt / max(1, echt), 2), 'spur': spur}
            print(ger, 'Bilder', p.n, 'Fehler', len(s.errors), s.errors[:3], 'Banner', ban[:12], flush=True)
            s.close()
    json.dump(spur_all, open(os.path.join(OUT, 'trace.json'), 'w'), indent=1, ensure_ascii=False)
    bad = any(x['abbruch'] or x['fehler'] for x in spur_all['geraete'].values())
    print('FERTIG', NAME, 'mit Problemen' if bad else 'sauber'); sys.exit(1 if bad else 0)

main()
