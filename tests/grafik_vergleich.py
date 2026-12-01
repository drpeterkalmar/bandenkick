# Montiert die Stil-Vorlage (oben, A) und ein eigenes Foto (unten, B) in ein Bild für den Bildprüfer.
# Aufruf: python tests/grafik_vergleich.py <vorlage> <foto> <ausgabe.jpg>   (Vorlage z. B. ein Foto der Stuntbahn)
import sys
from PIL import Image, ImageDraw
ref, cand, out = sys.argv[1:4]; W = 1500
a = Image.open(ref).convert('RGB'); b = Image.open(cand).convert('RGB')
a = a.resize((W, round(a.height * W / a.width))); b = b.resize((W, round(b.height * W / b.width)))
bar = 44; im = Image.new('RGB', (W, a.height + b.height + 2 * bar), (20, 20, 20)); d = ImageDraw.Draw(im)
d.text((14, 12), 'A  Stil-Vorlage', fill=(255, 255, 255)); im.paste(a, (0, bar))
d.text((14, a.height + bar + 12), 'B  Bandenkick', fill=(255, 255, 255)); im.paste(b, (0, a.height + 2 * bar))
im.save(out, quality=90); print(out, im.size)
