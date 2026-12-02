# Raster-Vergleich zweier gleich großer Fotos: mittlere Abweichung je Rasterfeld (0–255, Summe der drei Kanäle / 3) und Anteil
# deutlich geänderter Pixel. Zeigt, WO sich zwei Fotos unterscheiden. Aufruf: python tests/grafik_raster.py a.png b.png [spalten zeilen]
import sys
from PIL import Image, ImageChops
a = Image.open(sys.argv[1]).convert('RGB'); b = Image.open(sys.argv[2]).convert('RGB')
C = int(sys.argv[3]) if len(sys.argv) > 3 else 8; R = int(sys.argv[4]) if len(sys.argv) > 4 else 5
W, H = a.size; d = ImageChops.difference(a, b)
print('Bild %d x %d, Raster %d x %d: mittlere Abweichung | Anteil Pixel mit Abweichung > 20 je Kanal-Mittel' % (W, H, C, R))
for r in range(R):
    z = []
    for c in range(C):
        px = list(d.crop((c * W // C, r * H // R, (c + 1) * W // C, (r + 1) * H // R)).getdata())
        m = sum(sum(p) for p in px) / (3 * len(px)); g = sum(1 for p in px if sum(p) > 60) / len(px)
        z.append('%5.1f|%3.0f%%' % (m, 100 * g))
    print('  '.join(z))
