"""Suasana sekitar tiap latar, berputar tanpa sambungan. Jalankan: python alam.py <folder hasil> [nama ...]"""
import sys
from efek import *

L = 26.
n = int(L * SR)


def putar_(x, k=3.):
    """Ujung akhirnya dilebur ke awal, jadi putarannya tidak terdengar."""
    m, k = len(x) - int(k * SR), int(k * SR)
    u = np.linspace(0, 1, k)[:, None]
    y = x[:m].copy()
    y[:k] = y[:k] * np.sqrt(u) + x[m:] * np.sqrt(1 - u)
    return y


def angin(lo, hi, laju, dalam, b):
    r, m = acak(('angin', b)), n + 3 * SR
    x = np.stack([saring(r.normal(size=m), 'bandpass', (lo, hi), 1) for _ in range(2)], 1)
    e = saring(r.normal(size=m // 480 + 1), 'lowpass', laju * 480, 2)
    e = np.interp(np.arange(m) / 480, np.arange(len(e)), e / e.std())
    return putar_(x / x.std() * np.exp(dalam * np.clip(e, -2, 2))[:, None])


class Taman:
    def __init__(s): s.o = np.zeros((n, 2))
    def tambah(s, x, g=1.): s.o += (x if len(x) == n else np.resize(x, (n, 2))) * g
    def taruh(s, x, t, g, p=0.):
        if x.ndim == 1: x = x[:, None] * np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * 1.414
        i = (int(t * SR) + np.arange(len(x))) % n
        np.add.at(s.o, i, x * g)
    def jadi(s, basah, t60, gelap):
        ir = gaung(t60, .02, gelap)
        F = np.fft.rfft(np.resize(np.pad(ir, ((0, max(0, n - len(ir))), (0, 0)))[:n], (n, 2)), axis=0)
        return s.o + basah * np.fft.irfft(np.fft.rfft(s.o, axis=0) * F, n, axis=0)


def jangkrik(f, det, laju, b):
    """Satu jangkrik: gesekan sayap yang berkelompok."""
    r, t = acak(('jk', b)), np.arange(int(det * SR)) / SR
    y = np.zeros(len(t))
    for i in range(int(det * laju)):
        for j in range(3):
            a, l = i / laju + j * .021, .015
            k, q = int(a * SR), np.arange(int(l * SR)) / SR
            if k + len(q) < len(y): y[k:k + len(q)] += np.sin(PI2 * f * (1 + .004 * r.normal()) * q) * np.sin(np.pi * q / l) ** 2 * (.7 + .3 * j / 2)
    return y * np.sin(np.pi * np.clip(t / det, 0, 1)) ** .4


def cicit(f, pola, b=0):
    """Kicau: [(mulai, panjang, kali awal, kali akhir)]"""
    o = np.zeros(int((pola[-1][0] + pola[-1][1] + .1) * SR))
    for t, l, a, z in pola:
        q = np.arange(int(l * SR))
        o[int(t * SR):int(t * SR) + len(q)] += np.sin(PI2 * np.cumsum(np.geomspace(f * a, f * z, len(q)) * (1 + .02 * np.sin(q / SR * 190))) / SR) * np.sin(np.pi * q / len(q)) ** 1.2
    return o


def gumam(orang, b, lo=150, hi=1900):
    """Obrolan orang banyak dari kejauhan, tanpa kata yang jelas."""
    r, o = acak(('gumam', b)), np.zeros((n, 2))
    for i in range(orang):
        t, f, p, s = r.uniform(0, 2), r.uniform(105, 235), r.uniform(-.9, .9), r.uniform(.92, 1.14)
        while t < L - 1:
            l = r.uniform(.8, 2.1)
            k = int(l * 5.2)
            V = [(j / k, r.choice(list('aeiou'))) for j in range(k + 1)]
            A = [(0, 0)] + [((j + u) / k, w) for j in range(k) for u, w in ((.35, r.uniform(.5, 1)), (.92, .12))] + [(1, 0)]
            F = [(j / k, f * r.uniform(.88, 1.24) * (1.08 - .2 * j / k)) for j in range(k + 1)]
            y = vokal(l, F, V, A, .1, 0, s, i * 40 + int(t * 7))
            j = (int(t * SR) + np.arange(len(y))) % n
            np.add.at(o, j, y[:, None] * np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * r.uniform(.4, 1))
            t += l + r.uniform(.3, 2.2)
    return saring(o, 'bandpass', (lo, hi), 1)


def senja():
    T, r = Taman(), acak('a0')
    T.tambah(angin(240, 1100, .16, .4, 1), .022); T.tambah(angin(1800, 4200, .2, .5, 2), .0065)
    for i in range(3):
        t = r.uniform(0, 3)
        while t < L - 2: d = r.uniform(1, 2.4); T.taruh(jangkrik([3650, 4020, 4380][i], d, [6.5, 7.6, 5.4][i], i), t, [.018, .012, .01][i], [-.7, .6, .15][i]); t += d + r.uniform(1.2, 4)
    for t, f, p in [(3.4, 2500, -.6), (9.8, 2900, .7), (15.1, 2350, -.3), (21.6, 2700, .5)]: T.taruh(cicit(f, [(0, .09, 1, 1.24), (.14, .08, 1.18, .95), (.28, .13, 1, 1.32)]), t, .03, p)
    for t in (6.2, 6.44, 6.9, 18.4, 18.64, 19.1): T.taruh(N(benturan(KAYU, .3, [(.001, 1)], .0015, 3, 3.4, 2400)), t, .035, .75)  # kentongan pedagang keliling, jauh
    return T.jadi(.35, 1.6, 3200)


def malam():
    T, r = Taman(), acak('a1')
    T.tambah(N(gumam(15, 1)), .11); T.tambah(angin(120, 420, .2, .25, 3), .02)
    T.tambah(angin(2300, 6200, .5, .55, 4), .0055)  # wajan yang mendesis
    for t in r.uniform(0, L, 11): T.taruh(N(benturan(LOGAM, .4, [(.001, 1), (.09, .6)], .001, int(t * 9), r.uniform(1.8, 2.4), 4200)), t, .012, r.uniform(-.8, .8))
    for t, f, p in [(5, 250, -.7), (13.4, 330, .8), (20.2, 220, -.4)]: T.taruh(N(vokal(.8, [(0, f), (.3, f * 1.3), (1, f * 1.1)], [(0, 'a'), (.5, 'o'), (1, 'o')], [(0, 0), (.1, 1), (.7, .7), (1, 0)], .1, 0, 1, int(f))), t, .02, p)
    return T.jadi(.4, 1.5, 2600)


def pantai():
    T, r = Taman(), acak('a2')
    T.tambah(angin(90, 380, .12, .3, 5), .034)
    for i, t in enumerate([.4, 6.3, 12.6, 19.5]):
        l = [6.6, 7.2, 7.6, 6.8][i]
        for c in range(2):
            a = desir(l, [(0, 180), (.3, 520), (.42, 1100), (1, 420)], .4, .9, 1.7, i * 2 + c)
            b = desir(l * .8, [(0, 1500), (.3, 3200), (1, 2100)], .28, .7, 1.5, i * 2 + c + 40)
            T.taruh(a, t + c * .11, .15, [-.65, .65][c]); T.taruh(b, t + l * .3 + c * .09, .042, [.6, -.6][c])
    for t, p in [(4.2, .7), (4.75, .72), (16.8, -.6), (17.3, -.58), (17.8, -.55)]: T.taruh(N(vokal(.36, [(0, 880), (.25, 1260), (1, 760)], [(0, 'e'), (.4, 'a'), (1, 'a')], [(0, 0), (.15, 1), (1, 0)], .05, .15, 1.5, int(t * 9))), t, .011, p)
    return T.jadi(.12, 1.2, 3600)


def sawah():
    T, r = Taman(), acak('a3')
    T.tambah(angin(300, 1500, .14, .55, 6), .02); T.tambah(angin(2200, 5200, .2, .6, 7), .006)
    for t in r.uniform(0, L, 420):  # air selokan
        l, f = r.uniform(.02, .06), r.uniform(420, 1300)
        q = np.arange(int(l * SR)) / SR
        T.taruh(np.sin(PI2 * (f * q + f * .6 * q * q / l)) * np.sin(np.pi * q / l) ** 1.5, t, r.uniform(.003, .013), -.55 + .3 * r.normal())
    for i in range(2):
        t = r.uniform(0, 3)
        while t < L - 2: d = r.uniform(1.2, 2.6); T.taruh(jangkrik([4100, 4650][i], d, [7, 6][i], i + 9), t, .008, [.8, -.8][i]); t += d + r.uniform(1.5, 4.5)
    for t, f, p, k in [(2.2, 178, .6, 4), (7.7, 205, -.7, 3), (13.5, 170, .4, 5), (19.4, 196, -.5, 4)]:
        for j in range(k): T.taruh(N(vokal(.17, [(0, f), (.5, f * 1.12), (1, f * .95)], [(0, 'o'), (1, 'u')], [(0, 0), (.2, 1), (1, 0)], .05, .5, 1.1, j)), t + j * .36, .02, p)
    for t, f, p in [(4.6, 2200, -.4), (10.7, 2650, .7), (16.6, 2400, -.8), (22.8, 2850, .3)]: T.taruh(cicit(f, [(0, .16, 1, 1.1), (.22, .1, 1.3, 1.05), (.36, .1, 1.3, 1.05), (.5, .22, 1.05, .82)]), t, .028, p)
    return T.jadi(.3, 1.8, 3600)


def kota():
    T, r = Taman(), acak('a4')
    T.tambah(angin(60, 260, .1, .25, 8), .05); T.tambah(angin(400, 1200, .12, .4, 9), .012); T.tambah(N(gumam(5, 4, 180, 1300)), .022)
    for t, l, p in [(1.5, 6, 1), (10.2, 5, -1), (18.6, 6.5, 1)]:
        y = desir(l, [(0, 260), (.5, 720), (1, 300)], .5, .8, 2, int(t))
        u = np.linspace(-.9 * p, .9 * p, len(y))
        T.taruh(y[:, None] * np.stack([np.cos((u + 1) * np.pi / 4), np.sin((u + 1) * np.pi / 4)], 1) * 1.4, t, .055)
    for t, p, m in [(8.3, -.8, 65), (8.55, -.8, 65), (23.5, .7, 62)]: T.taruh(N(tiup([(.01, .16, m, .8), (.01, .16, m + 4, .7)][:1], .3, 'kuningan')), t, .012, p)
    return T.jadi(.4, 2, 2200)


ALAM = dict(senja=senja, malam=malam, pantai=pantai, sawah=sawah, kota=kota)
if __name__ == '__main__':
    for a in sys.argv[2:] or ALAM:
        x = saring(np.concatenate([ALAM[a]()] * 2), 'highpass', 45)[n:]
        x = x * db(-27 - keras(x))
        x = batasi(x, -6)
        x.astype('<f4').tofile(f'{sys.argv[1]}/{a}-alam.f32')
        print(a, L, 'keras', round(keras(x), 1), 'puncak', round(20 * np.log10(np.abs(x).max()), 1), 'pita', np.round(pita(x), 1), flush=True)
