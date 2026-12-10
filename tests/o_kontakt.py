# Wunsch 09.12. Teil O: Kontaktbogen vorher/nachher für den Bildprüfer (PIL). Aufruf:
#   python tests/o_kontakt.py <ziel.png> <bild1> <bild2> [<bild3> <bild4>]   (je zwei nebeneinander, Dateiname als Beschriftung)
import sys, os
from PIL import Image, ImageDraw
ziel, bilder = sys.argv[1], sys.argv[2:]
ims = [Image.open(b).convert('RGB') for b in bilder]
w, h = max(i.width for i in ims), max(i.height for i in ims)
spalten = 2 if len(ims) > 1 else 1
zeilen = (len(ims) + spalten - 1) // spalten
bogen = Image.new('RGB', (spalten * w + (spalten - 1) * 8, zeilen * (h + 22)), (20, 20, 20))
d = ImageDraw.Draw(bogen)
for k, (im, b) in enumerate(zip(ims, bilder)):
    x, y = (k % spalten) * (w + 8), (k // spalten) * (h + 22)
    d.text((x + 4, y + 4), os.path.basename(b), fill=(255, 255, 255))
    bogen.paste(im, (x, y + 22))
bogen.save(ziel)
print(ziel, bogen.size)
