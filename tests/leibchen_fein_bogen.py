#!/usr/bin/env python3
# Wunsch 09.12.2026 T (Leibchen – Feinschliff): Vergleichsbögen vorher/nachher aus tests/leibchen_nah.py (PIL – nur System-python3).
# vorher = Fotos des Stands 368e632 (tests/shots/leibchen/neu_*.png), nachher = OUT des Feinschliffs (tests/shots/leibchen/fein/neu_*.png)
# Aufruf: python3 tests/leibchen_fein_bogen.py [nachher-Ordner] [ziel-Ordner]
import os, sys
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.abspath(os.path.dirname(__file__)))
VOR = os.path.join(ROOT, 'tests', 'shots', 'leibchen')
NACH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(VOR, 'fein')
ZIEL = sys.argv[2] if len(sys.argv) > 2 else os.path.join(NACH, 'bogen')
os.makedirs(ZIEL, exist_ok=True)
try:
    FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except OSError:
    FONT = ImageFont.load_default()

def bogen(name, zeilen, spalten):
    """zeilen: [(titel, bild)], spalten: [(titel, ordner)] – Bild = Dateiname ohne Ordner"""
    kacheln = [[Image.open(os.path.join(o, b)).convert('RGB') for _, o in spalten] for _, b in zeilen]
    w, h = kacheln[0][0].size
    B = Image.new('RGB', (w * len(spalten) + 8 * (len(spalten) - 1), h * len(zeilen) + 8 * (len(zeilen) - 1)), (30, 30, 30))
    d = ImageDraw.Draw(B)
    for r, (zt, _) in enumerate(zeilen):
        for c, (st, _) in enumerate(spalten):
            x, y = c * (w + 8), r * (h + 8)
            B.paste(kacheln[r][c], (x, y))
            t = f'{st} · {zt}'
            d.rectangle([x, y + h - 40, x + 18 + 15 * len(t), y + h], fill=(0, 0, 0))
            d.text((x + 8, y + h - 36), t, fill=(255, 255, 255), font=FONT)
    p = os.path.join(ZIEL, name); B.save(p); print(p, B.size)

VN = [('vorher', VOR), ('nachher', NACH)]
bogen('nah_vorn_hinten.png', [('vorn', 'neu_nah_vorn.png'), ('hinten', 'neu_nah_hinten.png')], VN)
bogen('nah_jubel_hecht.png', [('Jubel', 'neu_nah_jubel.png'), ('Hecht', 'neu_nah_hecht.png')], VN)
bogen('nah_seite_jubel.png', [('Seite, Arme hoch', 'neu_nah_seite_jubel.png')], [('nachher', NACH)])
bogen('alle_acht.png', [('vorn', 'neu_nah_vorn_o.png'), ('hinten', 'neu_nah_hinten_o.png')], [('nachher Orange', NACH)])
bogen('alle_acht_b.png', [('vorn', 'neu_nah_vorn_b.png'), ('hinten', 'neu_nah_hinten_b.png')], [('nachher Blau', NACH)])
