# Peter 22.12.: Update der Home-Bildschirm-App mit Safari-Technik (WebKit), auch bei langsamem Netz und App nach 4 s wieder zu.
# Aufruf: python3 tests/update_safari.py [alter-git-stand]
import os,sys,subprocess,tempfile,threading,time,shutil,re
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=tempfile.mkdtemp(prefix='wk_')
def stand(n,ref,stub=True):
    z=f'{T}/{n}'; os.makedirs(z); subprocess.run(f'git archive {ref} | tar -x -C {z}' if ref else f'git ls-files -z | tar --null -T - -c | tar -x -C {z}',shell=True,check=True,cwd=ROOT)
    p=z+'/index.html'; s=open(p).read(); open(p,'w').write(s.replace("location.protocol === 'https:'",'true'))
    if stub: open(z+'/src/main.js','w').write("import {VERSION} from './build.js'; window.V=VERSION; setTimeout(()=>{document.body.dataset.mode='menu'},300);")
    subprocess.run([sys.executable,'tools/update_sw.py'],cwd=z,check=True,capture_output=True); return z
class H(SimpleHTTPRequestHandler):
    w=None; delay=0; log=[]
    def translate_path(s,p): s.directory=H.w; return super().translate_path(p)
    def end_headers(s): s.send_header('Cache-Control','max-age=600'); super().end_headers()
    def do_GET(s):
        H.log.append(s.path); time.sleep(H.delay)
        try: super().do_GET()
        except Exception: pass
    def log_message(s,*a): pass
# neuestes installiertes Test-WebKit (mit 2248 bleibt der Cache leer: jedes Oeffnen laedt dann alles neu, der Test waere zu Unrecht rot)
import glob
WK=sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/webkit-*/pw_run.sh')),key=lambda x:int(re.search(r'webkit-(\d+)',x).group(1)))
EXE={'executable_path':WK[-1]} if WK else {}
old,new=stand('alt',sys.argv[1] if len(sys.argv)>1 else 'd7998ee'),stand('neu',None)
ZIEL=re.search(r'"version": "([^"]+)"',open(ROOT+'/package.json').read()).group(1); fehler=0
srv=ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://localhost:{srv.server_port}/index.html'
def ver(pg):
    try: return pg.evaluate('window.V')
    except Exception as e: return 'x'
with sync_playwright() as p:
    for name,delay,offen in (('schnelles Netz, bleibt offen',0,40),('langsames Netz, je nur 4 s offen',.6,4)):
        prof=tempfile.mkdtemp(dir=T); H.w=old; H.delay=0
        def auf():
            c=p.webkit.launch_persistent_context(prof,headless=True,**EXE); pg=c.new_page(); pg.goto(U,wait_until='commit'); return c,pg
        for i in range(2):
            c,pg=auf(); time.sleep(12); print(name,'| alt',ver(pg),'ctl',pg.evaluate('!!navigator.serviceWorker.controller'),flush=True); c.close()
        H.w=new; H.delay=delay
        for i in range(4):
            H.log.clear(); c,pg=auf(); t=time.time(); seq=[]
            while time.time()-t<offen:
                v=ver(pg)
                if not seq or seq[-1][1]!=v: seq.append((round(time.time()-t,1),v))
                time.sleep(.3)
            try: ks=pg.evaluate("Promise.all([caches.keys(),navigator.serviceWorker.getRegistration().then(r=>[!!r.installing,!!r.waiting,!!r.active])])")
            except Exception as e: ks=str(e)[:80]
            print(name,'| Öffnen',i+1,seq,ks,'Anfragen',len(H.log),'sw.js' ,sum('sw.js' in x for x in H.log),flush=True); c.close()
            if seq[-1][1]==ZIEL and i: break
        else: fehler+=1
shutil.rmtree(T,ignore_errors=True); print('ALLES OK' if not fehler else f'{fehler} Fehler'); sys.exit(bool(fehler))
