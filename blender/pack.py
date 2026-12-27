# Fertige Renderings zuschneiden, sanft abstimmen und als WebP ablegen. Aufruf: pack.py <Renderordner> <Projektordner> welten|wesen
import sys, os, glob, io, base64, re
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
SRC, REPO, WHAT = sys.argv[1:4]; OUT = REPO+'/public/welten'; IDS = ['tiefsee', 'orbit', 'urzeit', 'gipfel', 'nacht']
VIB = dict(tiefsee=(1.12, 1.12), orbit=(1.05, 1.1), urzeit=(1.12, 1.22), gipfel=(1.10, 1.2), nacht=(1.06, 1.12)) # Kontrast, Farbe
def grade(im, w):
    k, s = VIB[w]; x = np.arange(256)/255.; t = np.clip(.5+(x-.5)*k, 0, 1)*.6+.4*(x*x*(3-2*x)); lut = np.uint8(np.clip(t*255, 0, 255)); a = im.getchannel('A') if im.mode == 'RGBA' else None; rgb = im.convert('RGB').point(list(lut)*3)
    rgb = ImageEnhance.Color(rgb).enhance(s)
    if a: rgb.putalpha(a)
    return rgb
def satt(im, k): from_ = ImageEnhance.Color(im.convert('RGB')).enhance(k); from_.putalpha(im.getchannel('A')); return from_
def crops(im): n = im.width; a, b = round(n*.1875), round(n*.8125); return {'h': im.crop((a, 0, b, n)), 'q': im.crop((0, a, n, b))}
if WHAT == 'welten':
    M = {}
    for w in IDS:
        if not os.path.exists(f'{SRC}/{w}_near_m.png'): print('fehlt', w); continue
        os.makedirs(f'{OUT}/{w}', exist_ok=True); full = None; tot = 0
        for l in ('sky', 'far', 'mid', 'near'):
            im = Image.open(f'{SRC}/{w}_{l}.png'); im = grade(im.convert('RGB' if l == 'sky' else 'RGBA'), w)
            if l == 'sky': full = im.convert('RGBA')
            else: full.alpha_composite(im)
            C = crops(im)
            if l == 'near': n = im.width; h = round(n*.3125); q = Image.new('RGBA', (h*2, n)); li = round(n*(.14 if w == 'nacht' else .03)); q.paste(im.crop((li, 0, li+h, n)), (0, 0)); q.paste(im.crop((n-round(n*.03)-h, 0, n-round(n*.03), n)), (h, 0)); C['h'] = q # Hochformat: Pflanzen vom Rand hereinrücken
            for k, c in C.items(): f = f'{OUT}/{w}/{k}_{l}.webp'; c.save(f, quality=80 if l != 'sky' else 84, method=5, **({} if l == 'sky' else dict(alpha_quality=88))); tot += os.path.getsize(f)
        for l in ('mid', 'far'):
            im = Image.open(f'{SRC}/{w}_{l}_m.png').convert('RGBA'); bg = Image.new('RGBA', im.size, (0, 0, 0, 255)); bg.alpha_composite(im); im = bg.convert('RGB').filter(ImageFilter.GaussianBlur(1.2))
            for k, c in crops(im).items(): c.save(f'{OUT}/{w}/{k}_{l}_m.webp', quality=78, method=5)
        full = full.convert('RGB'); full.resize((1024, 1024), 1).save(f'{SRC}/{w}_voll.jpg', quality=92); print(w, round(tot/1e6, 2), 'MB'); M[w] = []
        for c in crops(full.filter(ImageFilter.GaussianBlur(full.width/90))).values(): b = io.BytesIO(); c.resize((25, 40) if c.height > c.width else (40, 25), 1).save(b, 'WEBP', quality=70); M[w].append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
    open(REPO+'/public/js/mini.js', 'w').write('// Winzige Vorschaubilder, bis die Welt geladen ist. Erzeugt von blender/pack.py\nexport const MINI = {\n'+''.join(f"  {w}: ['{a}',\n    '{b}'],\n" for w, (a, b) in M.items())+'};\n')
else:
    os.makedirs(OUT+'/wesen', exist_ok=True); STEHT = ('langhals', 'trike', 'trex', 'steinbock', 'murmel', 'katze'); seq = {}; tot = 0
    for f in sorted(glob.glob(SRC+'/t_*.png')):
        n = os.path.basename(f)[2:-4]; m = re.match(r'(.+)_(\d\d)$', n)
        if m: seq.setdefault(m[1], []).append(f); continue
        im = Image.open(f).convert('RGBA'); im = satt(im, 1.9) if 'falter' in n else im; bb = im.getchannel('A').point(lambda v: 255*(v > 8)).getbbox(); pad = int(im.width*.05); 
        if n in STEHT: # Füsse im Gras, weicher Schatten
            a = np.array(im); h = bb[3]-bb[1]; y = np.arange(im.height)[:, None]; r = np.random.RandomState(1).rand(im.width)*.03*h; fade = np.clip((bb[3]-r[None]-y)/(h*.035), 0, 1); 
            if n != 'katze': a[..., 3] = (a[..., 3]*fade).astype(np.uint8)
            im = Image.fromarray(a); sh = Image.new('RGBA', im.size); ImageDraw.Draw(sh).ellipse((bb[0]+(bb[2]-bb[0])*.18, bb[3]-h*.07, bb[2]-(bb[2]-bb[0])*.12, bb[3]+h*.02), fill=(8, 12, 6, 85)); sh = sh.filter(ImageFilter.GaussianBlur(h*.022)); sh.alpha_composite(im); im = sh; bb = (bb[0], bb[1], bb[2], min(im.height, bb[3]+int(h*.03))); padb = 0
        else: padb = pad
        im = im.crop((max(0, bb[0]-pad), max(0, bb[1]-pad*(2 if n in ('wal', 'sternwal', 'drache', 'manta') else 1)), min(im.width, bb[2]+pad), min(im.height, bb[3]+padb*(2 if n in ('wal', 'sternwal', 'drache', 'manta') else 1)))); im.save(f'{OUT}/wesen/{n}.webp', quality=84, method=6, alpha_quality=92); tot += os.path.getsize(f'{OUT}/wesen/{n}.webp')
    for n, F in seq.items():
        I = [Image.open(f).convert('RGBA') for f in F]; bb = [min(i.getbbox()[0] for i in I)-4, min(i.getbbox()[1] for i in I)-4, max(i.getbbox()[2] for i in I)+4, max(i.getbbox()[3] for i in I)+4]; w, h = bb[2]-bb[0], bb[3]-bb[1]; A = Image.new('RGBA', (w*4, h*4)); [A.paste(i.crop(bb), (k % 4*w, k//4*h)) for k, i in enumerate(I)]; A.save(f'{OUT}/wesen/{n}.webp', quality=82, method=6, alpha_quality=90); tot += os.path.getsize(f'{OUT}/wesen/{n}.webp')
    print('Wesen', round(tot/1e6, 2), 'MB')
