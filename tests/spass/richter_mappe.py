# Richter-Mappe (Vorlage koboldkeller): Bilder einer Szenario-Gruppe als nummerierte Bildbögen + kurze Spur, damit der getrennte
# Vision-Richter NUR Bilder + Spur sieht (keinen Code).
#   python3 tests/spass/richter_mappe.py <ziel> <lauf1> [lauf2 …]   z. B.  G3 g3h g3q g3t
#   → tests/spass/shots/<ziel>/richter/bogen_NN.jpg + spur.txt
import sys, os, json, glob
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))


def font(sz):
    for p in ['/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/System/Library/Fonts/Helvetica.ttc']:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


def mappe(ziel, laeufe):
    out = os.path.join(HERE, 'shots', ziel, 'richter'); os.makedirs(out, exist_ok=True)
    for f in glob.glob(os.path.join(out, '*')): os.remove(f)
    nr = 0; index = []; nummer = {}; bogen = 0
    lines = [f'Gruppe {ziel} (Läufe {", ".join(laeufe)})',
             'Bild #N = Lauf/Dateiname (Name sagt, was gerade passierte; „_a/_b/_c“ = Serie im Abstand ~0,4 s Spielzeit)', '']
    for lauf in laeufe:
        d = os.path.join(HERE, 'shots', lauf)
        for ger in ['hoch', 'quer']:
            files = sorted(glob.glob(os.path.join(d, f'{ger}_*.jpg')))
            if not files: continue
            tw = 230 if ger == 'hoch' else 420
            cols = 6 if ger == 'hoch' else 3; per = cols * 2 if ger == 'hoch' else cols * 4
            for b in range(0, len(files), per):
                chunk = files[b:b + per]; tiles = []
                for f in chunk:
                    nr += 1; nummer[(lauf, os.path.basename(f))] = nr
                    im = Image.open(f).convert('RGB'); im = im.resize((tw, round(im.height * tw / im.width)))
                    dr = ImageDraw.Draw(im); y0 = im.height - 30  # Etikett unten links: oben links steht der Spielstand
                    dr.rectangle([0, y0, 62, im.height], fill=(0, 0, 0)); dr.text((4, y0 + 2), f'#{nr}', fill=(255, 255, 0), font=font(24))
                    tiles.append(im); index.append(f'#{nr} = {lauf}/{os.path.basename(f)}')
                th = max(t.height for t in tiles); rows = (len(tiles) + cols - 1) // cols
                sheet = Image.new('RGB', (cols * tw + (cols + 1) * 6, rows * th + (rows + 1) * 6), (40, 40, 40))
                for i, t in enumerate(tiles): sheet.paste(t, (6 + (i % cols) * (tw + 6), 6 + (i // cols) * (th + 6)))
                bogen += 1; sheet.save(os.path.join(out, f'bogen_{bogen:02d}_{lauf}_{ger}.jpg'), quality=80)
    lines += index + ['']
    for lauf in laeufe:
        tr = json.load(open(os.path.join(HERE, 'shots', lauf, 'trace.json')))
        lines.append(f"### Lauf {lauf}, Seed {tr['seed']}, Regler '{tr['q']}'")
        lines.append('Spur (Spielsekunde | Eingabe = echte Fingertipps/Daumen auf dem Stick | Zustand: Bildschirm, Phase, HUD oben, Banner, Kick-Info, offene Karte):')
        for ger, x in tr['geraete'].items():
            lines.append(f'== {ger} (Abbruch: {x["abbruch"] or "nein"}, Seitenfehler: {len(x["fehler"])}, Knopfgrößen px: ' +
                         ', '.join(f'{k} {v["w"]}×{v["h"]}' for k, v in x.get('knoepfe', {}).items()) +
                         f', Spielzeit/Echtzeit {x.get("spielzeit_zu_echtzeit")} – Testrechner, kein Spielfehler)')
            for e in x['spur']:
                if 'eingabe' in e:
                    z = e['zustand']
                    lines.append(f"{e['takt']:>7} | {e['eingabe']} | {z.get('mode')}/{z.get('phase')} | HUD: {z.get('hud')} | Banner: {z.get('banner') or '-'} | Kick-Info: {z.get('kickinfo') or '-'} | Karte: {z.get('overlay') or '-'} | Abstand zum Ball {z.get('dBall')} m")
                elif 'ereignisse' in e:
                    lines.append(f"{e['takt']:>7} | Ereignisse: {', '.join(e['ereignisse'])}")
                elif 'bild' in e:
                    lines.append(f"{e['takt']:>7} | Bild #{nummer.get((lauf, e['bild']), '?')}")
        lines.append('')
    open(os.path.join(out, 'spur.txt'), 'w').write('\n'.join(lines))
    print(ziel, nr, 'Bilder,', bogen, 'Bögen')


if __name__ == '__main__':
    mappe(sys.argv[1], sys.argv[2:])
