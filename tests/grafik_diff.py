# Vergleicht zwei gleich große Fotos: wie viele Pixel haben sich deutlich geändert, wo, und wie viele davon sind magenta
# (Prüffarbe: einen Shader-Wert im Testbrowser auf Magenta stellen und sehen, ob und wo er im Bild ankommt).
# Aufruf: python tests/grafik_diff.py neu.png alt.png
import sys
from PIL import Image
a = Image.open(sys.argv[1]).convert('RGB'); b = Image.open(sys.argv[2]).convert('RGB')
W, H = a.size; n = mag = 0; box = None
pa, pb = a.load(), b.load()
for y in range(0, H, 2):
    for x in range(0, W, 2):
        p, q = pa[x, y], pb[x, y]
        if abs(p[0] - q[0]) + abs(p[1] - q[1]) + abs(p[2] - q[2]) > 60:
            n += 1
            if p[0] > 170 and p[2] > 170 and p[1] < 150: mag += 1
            box = (min(box[0], x), min(box[1], y), max(box[2], x), max(box[3], y)) if box else (x, y, x, y)
print('Bild %d x %d | geändert (jedes 4. Pixel geprüft): %d | davon magenta: %d | Bereich: %s' % (W, H, n, mag, box))
