# Schreibt sw.js neu: Precache-Liste aller Spieldateien + Inhalts-Hash als Version (Cache-Busting),
# dazu src/build.js (Version im Spiel). Nach jeder Änderung an Spieldateien: python3 tools/update_sw.py
import hashlib, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = ['index.html', 'manifest.webmanifest', 'css/style.css']
for d in ['src', 'lib', 'icons', 'assets']:
    for dp, dn, fn in os.walk(os.path.join(ROOT, d)):
        # n13: Vergleichs-Figuren (?tierform=0/1) nicht vorab laden – nur bei Bedarf übers Netz
        # Wunsch 09.12. (Rumpf gekürzt): ebenso die Figuren bis 0.16.x (?tierform=3) und der Vorrats-Satz mit milderer Kürzung
        if os.path.basename(dp) in ('kuscheltiere_n9', 'kuscheltiere_n10', 'kuscheltiere_n13', 'kuscheltiere_n16', 'kuscheltiere_n24', 'kuscheltiere_r055'): continue
        for f in sorted(fn):
            if f.endswith(('.js', '.png', '.css', '.webp', '.jpg', '.json', '.hdr', '.glb')) and not f.startswith('.') or f == 'effekte.mp3':  # Peter 23.12.: Lieder (assets/ton) nicht vorab, der Service-Worker merkt sie sich beim ersten Abspielen
                files.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/'))  # Windows: / statt \\
files = sorted(set(files))
h = hashlib.sha256()
for f in files:
    if f == 'src/build.js': continue  # enthält selbst die Version
    h.update(f.encode()); h.update(open(os.path.join(ROOT, f), 'rb').read())
# Peter 02.12.: „Ich sehe die Versionsnummer nie, nur komische Buchstaben und Zahlen“ – die Nummer aus package.json steht mit in
# build.js (Startmenü zeigt „Version 0.16.1 · Build …“) und geht in den Hash ein
nummer = json.load(open(os.path.join(ROOT, 'package.json'), encoding='utf-8'))['version']
h.update(nummer.encode())
ver = h.hexdigest()[:10]
open(os.path.join(ROOT, 'src', 'build.js'), 'w', encoding='utf-8', newline='\n').write(f"export const BUILD = '{ver}';\nexport const VERSION = '{nummer}';\n")
summen = {f: hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()[:16] for f in files}
summen['./'] = summen['index.html']
tpl = open(os.path.join(ROOT, 'tools', 'sw.template.js'), encoding='utf-8').read()
out = tpl.replace('__VERSION__', ver).replace('__HASHES__', json.dumps(summen, indent=0)).replace('__ASSETS__', ',\n  '.join("'" + f + "'" for f in files))
open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8', newline='\n').write(out)  # LF auch unter Windows
size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in files)
print('Version', nummer, '· sw.js', ver, len(files), 'Dateien', round(size / 1e6, 2), 'MB')
