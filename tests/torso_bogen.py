# Wunsch 09.12.2026 (Peter: „Und mach den torso der Spieler 50% kürzer“): Kontaktbögen aus den Fotos von tests/torso_bilder.py (PIL).
# Aufruf: python3 tests/torso_bogen.py alt neu [weitere Stände]  → tests/shots/torso/bogen/
#   stand_<stand>.jpg  je Stand alle acht Tiere von vorn, von der Seite, von hinten (Zeile = Ansicht, links Orange, rechts Blau)
#   ansicht_<ansicht>.jpg  vorher/nachher je Ansicht (Zeile = Stand)
#   pose_<pose>.jpg  Teddy und Pinguin je Pose, Stände nebeneinander;  posen.jpg  alle Posen untereinander
import os, sys
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN = os.environ.get('OUT') or os.path.join(ROOT, 'tests', 'shots', 'torso')
OUT = os.path.join(IN, 'bogen'); os.makedirs(OUT, exist_ok=True)
STAENDE = sys.argv[1:] or ['alt', 'neu']
NAME = {'alt': '?tierform=3 (Figuren bis 0.16.x)', 'neu': 'Stufe 4, langes Leibchen (Standard)', 'r055': 'Vorrat: rumpf 0,55 (nicht eingehängt)', 'wort': 'Stufe 4 wörtlich (T2)',
        's4': 'Stufe 4 bisher (kurzes Leibchen)'}
ANSICHTEN = ['vorn', 'seite', 'hinten']
POSEN = ['lauf', 'schuss', 'kopfball', 'kopf_luft', 'jubel', 'hecht', 'halten']
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
def lade(st, n, w, h):
    p = os.path.join(IN, f'{st}_{n}.png')
    return Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS) if os.path.exists(p) else Image.new('RGB', (w, h), (60, 0, 0))
def bogen(zeilen, w, h, datei):
    # zeilen = [[(stand, bild, beschriftung), …], …]
    C = Image.new('RGB', (w * max(len(z) for z in zeilen), h * len(zeilen)), (16, 16, 18)); d = ImageDraw.Draw(C)
    for r, z in enumerate(zeilen):
        for c, (st, n, txt) in enumerate(z):
            C.paste(lade(st, n, w, h), (c * w, r * h)); d.rectangle([c * w, r * h + 22, c * w + 12 * len(txt) + 16, r * h + 52], fill=(16, 16, 18)); d.text((c * w + 8, r * h + 26), txt, font=FONT, fill=(255, 220, 0))
    p = os.path.join(OUT, datei); C.save(p, quality=86); print(p); return p
for st in STAENDE:
    bogen([[(st, f'{a}_orange', f'{NAME.get(st, st)} · {a} · Orange'), (st, f'{a}_blau', f'{a} · Blau')] for a in ANSICHTEN], 900, 480, f'stand_{st}.jpg')
for a in ANSICHTEN:
    bogen([[(st, f'{a}_orange', f'{NAME.get(st, st)} · {a}'), (st, f'{a}_blau', f'{a} · Blau')] for st in STAENDE], 900, 480, f'ansicht_{a}.jpg')
for p in POSEN:
    bogen([[(st, p, f'{NAME.get(st, st)} · {p}') for st in STAENDE]], 900, 480, f'pose_{p}.jpg')
bogen([[(st, p, f'{st} · {p}') for st in STAENDE] for p in POSEN], 600, 320, 'posen.jpg')
