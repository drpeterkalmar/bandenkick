# Prüft JEDES gezeichnete Bild auf eine schwarze Fläche mitten im Rasen (27.12.: Rutschspuren am Anstoßpunkt). Figurenschatten in der
# Wiederholung sind auch Treffer – die Bilder in tests/shots/flecken/ ansehen. Aufruf: python3 tests/flecken.py <Ordner|live> <Name> <Läufe> [Sekunden]
import sys, os, time, base64
root=sys.argv[1]; HIER=os.path.dirname(os.path.abspath(__file__))
if root!='live': os.chdir(root); sys.path.insert(0,'tests'); from util import Server
from playwright.sync_api import sync_playwright
P=os.path.join(HIER,'shots','flecken',''); os.makedirs(P,exist_ok=True); N=sys.argv[2]; SEK=int(sys.argv[4]) if len(sys.argv)>4 else 60
JS='''(()=>{const R=window.requestAnimationFrame.bind(window);const W=390,H=844;let c2,x2;window.__F={n:0,t:[],an:false};
window.requestAnimationFrame=(f)=>R((t)=>{f(t);const F=window.__F;if(!F.an)return;const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0];if(!c)return;
if(!c2){c2=document.createElement('canvas');c2.width=W;c2.height=H;x2=c2.getContext('2d',{willReadFrequently:true});}
x2.drawImage(c,0,0,W,H);const d=x2.getImageData(0,0,W,H).data;F.n++;
const dk=(x,y)=>{const i=4*(y*W+x);return d[i]<24&&d[i+1]<28&&d[i+2]<24;},gr=(x,y)=>{const i=4*(y*W+x);return d[i+1]>34&&d[i+1]>d[i]*1.12&&d[i+1]>d[i+2]*1.12;};
for(let y=90;y<560;y+=3)for(let x=30;x<350;x+=4){if(!dk(x,y)||!dk(x+12,y)||!dk(x,y+6)||!dk(x+12,y+6)||!dk(x+6,y+3)||!dk(x+6,y)||!dk(x+6,y+6))continue;
let k=0,m=0;for(const [a,b] of [[-26,3],[-20,-14],[6,-20],[32,-14],[38,3],[32,20],[6,26],[-20,20]]){const u=x+a,v=y+b;if(u<0||u>=W||v<0||v>=H)continue;m++;if(gr(u,v))k++;}
if(k>=m-1){if(F.t.length<14)F.t.push({x,y,n:F.n,png:c2.toDataURL('image/png')});else F.t.push({x,y,n:F.n});return;}}});})()'''
def lauf(base,b):
    n=t=0
    for l in range(int(sys.argv[3])):
        c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); s=c.new_page(); s.add_init_script(JS)
        s.goto(base+'/?nosw&nohelp&q=0&zuschauerSpar=20&seed=11&ton=0&startprobe=0',timeout=90000); time.sleep(14)
        s.get_by_text('Spielen',exact=True).first.click(timeout=20000); s.evaluate('__F.an=true'); time.sleep(SEK)
        F=s.evaluate('__F'); n+=F['n']; t+=len(F['t'])
        for k in F['t']:
            if 'png' in k: open(f"{P}{N}_{l}_{k['n']:04d}_{k['x']}_{k['y']}.png",'wb').write(base64.b64decode(k['png'].split(',')[1]))
        c.close()
    print(N,'Bilder geprüft',n,'Treffer',t,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    if root=='live': lauf('https://drpeterkalmar.github.io/bandenkick',b)
    else:
        with Server() as srv: lauf(srv.base.rstrip('/'),b)
    b.close()
