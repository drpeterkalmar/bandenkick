# Mittlere Farbe fester Bildbereiche eines Fotos (R, G, B 0–255) – schneller Zahlen-Check für Licht und Farbe.
# Aufruf: python tests/grafik_farben.py foto.png name:x0,y0,x1,y1 [name:x0,y0,x1,y1 …]   (Koordinaten als Anteil 0–1 der Bildgröße)
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size
print(sys.argv[1], W, 'x', H)
for a in sys.argv[2:]:
    name, box = a.split(':'); x0, y0, x1, y1 = [float(v) for v in box.split(',')]
    c = im.crop((int(x0 * W), int(y0 * H), max(int(x0 * W) + 1, int(x1 * W)), max(int(y0 * H) + 1, int(y1 * H))))
    px = list(c.getdata()); n = len(px)
    r, g, b = (sum(p[i] for p in px) / n for i in range(3))
    print('%-22s R%4.0f G%4.0f B%4.0f  hell %3.0f  warm %+4.0f' % (name, r, g, b, 0.3 * r + 0.59 * g + 0.11 * b, r - b))
