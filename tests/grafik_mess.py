# Helligkeit fester Bildbereiche (0–255) – belegt in Zahlen, ob der Platz das Hellste im Bild ist (Lichtinsel) und wie
# hell Rasen, Wiese, Weg und Bande je Foto sind. Aufruf: python tests/grafik_mess.py foto1.png [foto2.png …]
import sys
from PIL import Image
import numpy as np
B = {'Wiese links': (0.02, 0.14, 0.30, 0.62), 'Weg unten': (0.3, 0.7, 0.955, 0.995), 'Rasen Mitte': (0.55, 0.8, 0.45, 0.75), 'Rasen rechts': (0.82, 0.98, 0.35, 0.6), 'Bande unten': (0.35, 0.8, 0.82, 0.87)}
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('RGB')).astype(float); H, W = a.shape[:2]
    out = []
    for n, (x0, x1, y0, y1) in B.items():
        r = a[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)].reshape(-1, 3).mean(0)
        out.append('%s %.0f' % (n, 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]))
    print(f.split('/')[-1].ljust(28), ' | '.join(out))
