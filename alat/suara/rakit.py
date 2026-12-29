"""Menyusun hasil lagu.py, alam.py, dan efek.py menjadi beberapa rekaman panjang, siap dikompres oleh kemas.js.
Jalankan: python rakit.py <folder hasil>  (isinya: lagu/ dan efek/)"""
import sys, json, os, glob
from bunyi import *

O = sys.argv[1]
S = f'{O}/kemas'
os.makedirs(S, exist_ok=True)
baca = lambda p: np.fromfile(p, '<f4').reshape(-1, 2)
DEPAN, BELAKANG = .25, .5  # tepi putaran, supaya jeda kecil dari pemutar tidak terdengar
antre, daftar = [], {'depan': DEPAN, 'tanda': .1, 'efek': {}, 'lagu': [], 'alam': []}


def simpan(nama, x, kbps):
    kanal = 1 if x.ndim == 1 else 2
    np.clip(x, -1, 1).astype('<f4').tofile(f'{S}/{nama}.f32')
    antre.append(dict(nama=nama, kanal=kanal, kbps=kbps))


def putaran(x):
    a, b = int(DEPAN * SR), int(BELAKANG * SR)
    return np.concatenate([x[-a:], x, x[:b]])


urut = lambda p: (os.path.basename(p).split('.')[0], int(p.split('.')[-2]))
W = [[np.zeros((int(.3 * SR), 2))], [np.zeros((int(.3 * SR), 2))]]
for w in W: w[0][int(.1 * SR):int(.101 * SR)] = .9 * np.sin(np.pi * np.arange(48) / 48)[:, None]  # tanda untuk mencari awal rekaman setelah dikompres
P = [.3, .3]
for p in sorted(glob.glob(f'{O}/efek/*.f32'), key=urut):
    n, _ = urut(p)
    x = baca(p)
    lebar = 10 * np.log10(((x[:, 0] - x[:, 1]) ** 2).mean() / ((x.sum(1)) ** 2).mean() + 1e-9)
    k = 0 if lebar < -12.5 else 1
    if k == 0: x = np.repeat(x.mean(1, keepdims=True), 2, 1)
    daftar['efek'].setdefault(n, []).append([k, round(P[k], 4), round(len(x) / SR, 3)])
    W[k] += [x, np.zeros((int(.12 * SR), 2))]
    P[k] = sum(len(a) for a in W[k]) / SR
simpan('efek-satu', np.concatenate(W[0])[:, 0], 96)
simpan('efek-dua', np.concatenate(W[1]), 128)
for n in ('senja', 'malam', 'pantai', 'sawah', 'kota', 'menang'):
    d, k, j = baca(f'{O}/lagu/{n}-dasar.f32'), baca(f'{O}/lagu/{n}-ketuk.f32'), json.load(open(f'{O}/lagu/{n}.json'))
    l = dict(nama=n, lama=len(d) / SR, birama=j['birama'])
    if n == 'menang': simpan(n, putaran(d + k), 128)
    else:
        t = baca(f'{O}/lagu/{n}-tegang.f32')
        a = putaran(k).mean(1)
        simpan(n, putaran(d), 128)
        simpan(n + '-ketuk', np.concatenate([a, np.zeros(int(.3 * SR)), putaran(t).mean(1)]), 96)
        l['tegang'] = [round(len(a) / SR + .3 + DEPAN, 4), len(t) / SR]
        x = baca(f'{O}/lagu/{n}-alam.f32')
        simpan(n + '-alam', putaran(x), 96)
        daftar['alam'].append(dict(nama=n + '-alam', lama=len(x) / SR))
    daftar['lagu'].append(l)
json.dump(antre, open(f'{S}/antre.json', 'w'))
json.dump(daftar, open(f'{S}/daftar.json', 'w'), separators=(',', ':'))
print('efek satu kanal', round(P[0], 1), 'dtk, dua kanal', round(P[1], 1), 'dtk;', sum(len(v) for v in daftar['efek'].values()), 'rekaman')
