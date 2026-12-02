# Optik-3-Prüfung im Testbrowser: sind die Shader-Zusätze der Teile wirklich im übersetzten Programm, und welche Werte tragen sie?
# Aufruf: WEBGL=swiftshader python tests/o3_pruef.py [tag|abend]   (druckt JSON; Exit 1, wenn ein Zusatz fehlt)
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from util import Server, Session, sync_playwright
licht = sys.argv[1] if len(sys.argv) > 1 else 'tag'
JS = """(() => { const g = __game, gl = g.renderer.getContext(), out = { fehler: (window.__errors || []).slice(0, 5), aus: g.o3 ? g.o3.aus : 'kein o3' };
  const quelle = (m) => { const p = g.renderer.properties.get(m), pr = p && p.currentProgram; return pr ? gl.getShaderSource(pr.fragmentShader) : ''; };
  let pl = null, turf = null, wiese = null;
  g.scene.traverse((o) => { if (!o.material) return; if (!pl && o.material.name === 'plush_body') pl = o.material; if (o.name === 'turf') turf = o.material; if (o.name === 'grass') wiese = o.material; });
  const T = g.o3 && g.o3.teile || {};
  out.fell = pl ? { imProgramm: quelle(pl).includes('uO3Stoff'), leibchen: T.fell ? T.fell.leibchenN : null, leibchenImProgramm: (() => { const f = (g.figs || []).find((x) => x && x.bib); return f ? quelle(f.bib.material).includes('uO3Stoff') : null; })(), stoff: T.fell && T.fell.U ? T.fell.U.uO3Stoff.value.toArray() : null, schluessel: pl.customProgramCacheKey(), sonne: T.fell && T.fell.U ? T.fell.U.uO3Sun.value.toArray().map((v) => +v.toFixed(2)) : null, rand: T.fell && T.fell.U ? T.fell.U.uO3Rand.value.toArray().map((v) => +v.toFixed(2)) : null } : 'kein Plüsch-Material';
  out.rasen = turf ? { imProgramm: quelle(turf).includes('uO3Rasen'), nacht: quelle(turf).includes('uO3Nacht') } : null;
  out.wiese = wiese ? { imProgramm: quelle(wiese).includes('uO3Wiese'), laternen: quelle(wiese).includes('o3lat +=') } : null;
  out.farbe = !!(T.platz && T.platz.farbe); out.grade = g.kino ? g.kino.grade : null; out.bloom = g.kino ? [g.kino.stages.bloom, g.kino.bloomThreshold, g.kino.bloomStrength] : null;
  out.licht = { sonne: g.o3 ? +g.o3.sun.intensity.toFixed(2) : null, umgebung: +g.scene.environmentIntensity.toFixed(2), himmel: T.platz && T.platz.hemi ? +T.platz.hemi.intensity.toFixed(2) : null };
  out.dc = g.renderer.info.render.calls; out.dreiecke = g.renderer.info.render.triangles;
  return out; })()"""
with Server() as srv, sync_playwright() as pw:
    s = Session(pw, srv.base, 'klein')
    s.open('?nosw&nohelp&play&startprobe=0&seed=5&action=0&replay=0&optik=3&q=1&licht=' + licht, timeout=240000)
    s.ev("__game.game.rules.phase = 'play'"); s.wait_sim(1.0, timeout=400000)
    d = s.ev(JS); print(json.dumps(d, ensure_ascii=False, indent=1)); print('Browser-Fehler:', [e[:200] for e in s.errors[:5]])
    s.close()
ok = isinstance(d.get('fell'), dict) and d['fell']['imProgramm'] and d['rasen'] and d['rasen']['imProgramm'] and d['wiese'] and d['wiese']['imProgramm'] and d['farbe']
sys.exit(0 if ok else 1)
