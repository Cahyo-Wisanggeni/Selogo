# Merakit web/klasik.webp: tema kartu Klasik, 13 kolom x 5 baris (waru, hati, keriting, wajik, lalu punggung biru dan merah).
# Sumbernya CC0: https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards
# python3 alat/klasik.py <folder unduhan repo itu>      (butuh Pillow)
import os, sys
from PIL import Image, ImageDraw
W, H = 300, 426
A = os.path.join(sys.argv[1], 'png cards'); KELUAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
NILAI = ['ace', *map(str, range(2, 11)), 'jack', 'queen', 'king']; LOGO = ['spades', 'hearts', 'clubs', 'diamonds']
lembar = Image.new('RGB', (W * 13, H * 5), 'white')
def tempel(berkas, k, b):
    g = Image.open(os.path.join(A, berkas)).convert('RGBA'); alas = Image.new('RGBA', g.size, 'white'); alas.alpha_composite(g)
    t = round(W * g.height / g.width); k0 = alas.convert('RGB').resize((W, t), Image.LANCZOS); lembar.paste(k0, (k * W, b * H + (H - t) // 2)); return k0
for b, l in enumerate(LOGO):
    for k, n in enumerate(NILAI): tempel(f'card fronts/{l}/{n} of {l}.png', k, b)
def garis_bawah(k, b): # 6 dan 9 sama kalau dibalik: angkanya sedikit dikecilkan, lalu diberi garis di bawahnya, di kedua sudut
    kartu = lembar.crop((k * W, b * H, (k + 1) * W, (b + 1) * H))
    for _ in range(2):
        q = kartu.crop((8, 12, 44, 60)); p = q.convert('L').point(lambda v: 255 if v < 128 else 0); x0, y0, x1, y1 = p.getbbox()
        a = q.crop((max(0, x0 - 1), max(0, y0 - 1), min(36, x1 + 1), min(48, y1 + 1))); w, h = a.width, a.height; a = a.resize((round(w * .84), round(h * .84)), Image.LANCZOS)
        kartu.paste('white', (8, 12, 44, 60)); kartu.paste(a, (8 + x0 + (w - a.width) // 2, 12 + y0)); ImageDraw.Draw(kartu).rectangle((8 + x0, 54, 8 + x1 - 1, 57), fill='#cf2028' if b % 2 else '#080806'); kartu = kartu.rotate(180)
    lembar.paste(kartu, (k * W, b * H))
for b in range(4): garis_bawah(5, b); garis_bawah(8, b)
for k, w in enumerate(['blue', 'red']): tempel(f'card backs/card back {w}.png', k, 4)
lembar.save(os.path.join(KELUAR, 'klasik.webp'), 'WEBP', quality=78, method=6)
lembar.crop((12 * W, H, 13 * W, 2 * H)).resize((96, 136), Image.LANCZOS).save(os.path.join(KELUAR, 'klasik-contoh.webp'), 'WEBP', quality=80, method=6) # contoh kecil untuk tombol di Setelan
print('klasik.webp', lembar.size, os.path.getsize(os.path.join(KELUAR, 'klasik.webp')) // 1024, 'KB')
