# n2: Vergleichscollagen vorher (0.13.1) / nachher aus tests/shots/deko_raw/{n2vorher,n2nachher} → tests/shots/deko/vergleich_n2_*.jpg
import os
from PIL import Image, ImageDraw, ImageFont
R = os.path.join(os.path.dirname(__file__), '..', '..', 'shots')
RAW, OUT = os.path.join(R, 'deko_raw'), os.path.join(R, 'deko'); os.makedirs(OUT, exist_ok=True)
F = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 26)
SZ = {'menu': '02_menu_szene', 'spiel': '04_spiel', 'jubel': '05_jubel', 'replay': '06_replay_fancam', 'tor': '21_tor_a', 'sieg': '22_sieg_b', 'training': '07_training_ergebnis'}
for name, k in SZ.items():
    rows = []
    for form, w in (('hoch', 330), ('quer', 620)):
        tiles = []
        for v, lab in (('n2vorher', 'vorher 0.13.1'), ('n2nachher', 'nachher')):
            p = os.path.join(RAW, v, f'{form}_{k}.png')
            if not os.path.exists(p): continue
            im = Image.open(p).convert('RGB'); im = im.resize((w, round(im.height * w / im.width)))
            d = ImageDraw.Draw(im); d.rectangle((0, im.height - 40, 230, im.height), fill=(0, 0, 0)); d.text((10, im.height - 36), lab, font=F, fill=(255, 255, 255))
            tiles.append(im)
        if tiles: rows.append(tiles)
    if not rows: continue
    W = sum(t.width for t in rows[0]) + sum(t.width for t in rows[1]) + 10 if len(rows) > 1 else sum(t.width for t in rows[0])
    H = max(t.height for r in rows for t in r)
    S = Image.new('RGB', (W, H), (20, 20, 20)); x = 0
    for r in rows:
        for t in r: S.paste(t, (x, 0)); x += t.width
        x += 10
    S.save(os.path.join(OUT, f'vergleich_n2_{name}.jpg'), quality=82); print(name, S.size)
