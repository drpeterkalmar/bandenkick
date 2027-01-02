# Peter 26.12.2026: alle Stadien ansehen (Menü-Blick, Kameraflug, Spiel quer und hoch). Aufruf: stadien_bilder.py <ziel> [id …]
import sys, os
from util import Session, Server, sync_playwright, ROOT
O = sys.argv[1]; os.makedirs(O, exist_ok=True); ids = sys.argv[2:] or ['tal', 'riff', 'mars', 'eis', 'dach', 'vulkan', 'wueste']; rot = []
with sync_playwright() as pw, Server(ROOT) as srv:
    s = Session(pw, srv.base, 'klein')
    s.open('?nosw&nohelp&startprobe=0&q=1&seed=11&licht=tag&ton=0'); s.pg.wait_for_timeout(2500)
    # erst fotografieren, wenn das Publikum fertig gezeichnet ist (sonst fehlt es auf dem ersten Platz)
    for _ in range(60):
        if s.ev("()=>{let a=0;__game.scene.traverse(o=>{if(o.name==='zuschauer')a=o.material.uniforms.uAppear.value});return a>=0.99}"): break
        s.pg.wait_for_timeout(2000)
    else: rot.append('Publikum fehlt')
    for i in ids:
        s.pg.set_viewport_size({'width': 844, 'height': 390})
        s.ev("(i)=>{__game.setMode('menu');__game.spielStarten({stufe:2,stil:'konter',stadion:i,zerst:false})}", i); s.pg.wait_for_timeout(300)
        s.ev("()=>{const k=__game.kulissen;k.flugT=0.25;k.flugD=1e9;__game.freeze(true)}"); s.pg.wait_for_timeout(1500); s.pg.screenshot(path=f'{O}/{i}_flug.png', timeout=180000)
        s.ev("()=>{const k=__game.kulissen;k.flugD=2.6;k.flugT=2.59;__game.freeze(false)}"); s.pg.wait_for_timeout(2600); s.pg.screenshot(path=f'{O}/{i}_quer.png', timeout=180000)
        v = s.ev("()=>({id:__game.kulissen.id,g:__game.P.g,rho:__game.P.rho,fog:__game.scene?1:0,flug:document.body.classList.contains('flug'),licht:__game.kulissen.lichtFest,dc:__game.renderer?__game.renderer.info.render.calls:0,tri:__game.renderer?__game.renderer.info.render.triangles:0,geo:__game.renderer?__game.renderer.info.memory.geometries:0,tex:__game.renderer?__game.renderer.info.memory.textures:0,akt:(()=>{let n=0;__game.kulissen.akt.gruppe.traverse(o=>{const g=o.geometry;if(g)n+=(g.index?g.index.count:g.attributes.position.count)/3*(g.instanceCount<1e6?g.instanceCount||1:1)});return Math.round(n)})()})")
        s.pg.set_viewport_size({'width': 390, 'height': 844}); s.pg.wait_for_timeout(1500); s.pg.screenshot(path=f'{O}/{i}_hoch.png', timeout=180000)
        print(i, v); v['id'] == i and not v['flug'] or rot.append(i)
    s.ev("()=>{__game.setMode('menu');document.querySelector('[data-act=\"play\"]').click()}"); s.pg.wait_for_timeout(1500)
    print('zurück', s.ev("()=>({id:__game.kulissen.id,g:__game.P.g,rho:__game.P.rho})")); s.pg.screenshot(path=f'{O}/park_hoch.png', timeout=180000)
    print('Fehler', s.errors[:4]); s.errors and rot.append('Fehler'); s.close()
print('ROT' if rot else 'GRÜN', rot); sys.exit(1 if rot else 0)
