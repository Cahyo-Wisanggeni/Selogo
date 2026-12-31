"""Semua efek suara SELOGO. Jalankan: python efek.py <folder hasil> [nama ...]  (nama 'tiga' berarti semua efek Ultimate dan Oyen)
Bahannya kartu, kayu, kalimba, marimba, gendang, dan suara jenaka. Nada-nadanya dari C D E G A, jadi selalu cocok dengan musiknya."""
import sys, json
from bunyi import *
from lagu import Lagu, takar, genjreng, karpet, tabuh

KARTU = [(310, .5, .02), (720, .8, .015), (1350, 1, .011), (2300, .75, .008), (3600, .4, .006), (5200, .18, .004)]
KAYU = [(112, 1, .06), (198, .8, .045), (335, .5, .03), (610, .28, .02), (980, .13, .014)]
KARET = [(165, 1, .03), (410, .8, .02), (880, .6, .012), (1700, .35, .008), (2900, .15, .005)]
LOGAM = [(412, 1, .5), (688, .8, .55), (1015, .7, .42), (1490, .5, .32), (2210, .3, .22), (3130, .16, .15), (4400, .07, .09)]
GIGI = [(1420, 1, .018), (2280, .6, .012), (3700, .25, .008), (640, .5, .02)]
KEPING = [(2150, 1, .11), (3480, .6, .08), (5100, .3, .05), (980, .3, .04)]


def N(x):
    return x / max(1e-9, np.abs(x).max())


def lapis(*L, lama=None):
    """[(bunyi, mulai, kuat, letak)] ditumpuk jadi satu bunyi stereo."""
    n = int(lama * SR) if lama else max(int(l[1] * SR) + len(l[0]) for l in L)
    o = np.zeros((n, 2))
    for l in L:
        x, i, p = l[0] * l[2], int(l[1] * SR), (l[3] if len(l) > 3 else 0)
        if x.ndim == 1: x = x[:, None] * np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * 1.414
        k = min(len(x), n - i)
        if k > 0: o[i:i + k] += x[:k]
    return o


def ruangi(x, basah=.12, t60=.6, gelap=4200, jeda=.006):
    if x.ndim == 1: x = np.stack([x, x], 1)
    ir = gaung(t60, jeda, gelap)
    y = np.pad(x, ((0, len(ir)), (0, 0)))
    return y + basah * np.stack([fftconvolve(x[:, c], ir[:, c])[:len(y)] if len(x) + len(ir) - 1 >= len(y) else np.pad(fftconvolve(x[:, c], ir[:, c]), (0, 1)) for c in (0, 1)], 1)


def benturan(M, lama, K, d=.0014, benih=0, geser=1., gelap=8000):
    """Benda dari bahan M disentuh pada saat-saat K = [(detik, kuat)]."""
    n, r = int(lama * SR), acak(('b', benih, len(K)))
    t, x = np.arange(n) / SR, np.zeros(n)
    m = int(d * 6 * SR)
    for w, a in K:
        i = int(w * SR)
        if i + m < n: x[i:i + m] += a * r.normal(size=m) * np.exp(-np.arange(m) / SR / d)
    q = np.arange(min(n, int(1.6 * SR))) / SR
    ir = sum(a * np.sin(PI2 * f * geser * r.uniform(.96, 1.04) * q + r.uniform(0, .5)) * np.exp(-q / s) for f, a, s in M)
    return saring(fftconvolve(x, ir)[:n], 'lowpass', gelap)


def antara(P, n):
    u = np.linspace(0, 1, n)
    y = np.interp(u, [p[0] for p in P], [p[1] for p in P])
    return uniform_filter1d(y, max(1, n // 24), mode='nearest')


def desir(lama, f, puncak=.5, lebar=.6, tajam=1.6, benih=0):
    """Udara yang terbelah: derau yang pusat nadanya bergerak mengikuti f = [(0..1, Hz)]."""
    n, r = int(lama * SR), acak(('w', benih))
    x, P = r.normal(size=n + 2000), np.geomspace(140, 9000, 20)
    F = np.log2(np.exp(antara([(u, np.log(v)) for u, v in f], n)))
    y = 0
    for p in P: y = y + saring(x, 'bandpass', (p / 1.18, p * 1.18), 1)[2000:] * np.exp(-((np.log2(p) - F) / lebar) ** 2) * (400 / p) ** .25
    u = np.linspace(0, 1, n)
    return N(y * np.where(u < puncak, (u / puncak) ** tajam, ((1 - u) / (1 - puncak)) ** tajam))


FORMAN = dict(a=(760, 1200, 2550, 3500), e=(500, 1800, 2550, 3500), i=(310, 2200, 2950, 3700), o=(530, 900, 2450, 3400), u=(340, 800, 2300, 3300), k=(900, 1500, 2700, 3600))


def vokal(lama, f0, vok, amp, nafas=.08, serak=0., skala=1., benih=0):
    """Suara tenggorokan: f0 = [(0..1, Hz)], vok = [(0..1, huruf)], amp = [(0..1, kuat)]."""
    n, r = int(lama * SR), acak(('v', benih))
    f, a = antara(f0, n), antara(amp, n)
    f = f * (1 + .012 * lfilter([.002], [1, -.998], r.normal(size=n)) * 12)
    B = [antara([(u, FORMAN[v][k] * skala) for u, v in vok], n) for k in range(4)]
    kasar = 1 + serak * np.sin(PI2 * np.cumsum(f * .5 + 7 * lfilter([.004], [1, -.996], r.normal(size=n))) / SR) if serak else 1
    ph, y = PI2 * np.cumsum(f) / SR, 0
    for h in range(1, int(min(40, 5200 / f.min())) + 1):
        g = sum(w / (1 + ((h * f - b) / l) ** 2) for b, l, w in zip(B, (150, 170, 240, 320), (1, .55, .25, .1)))
        y = y + (g + .02) * h ** -.55 * np.sin(h * ph + h * h * .3) * (h * f < 5600)
    z = r.normal(size=n)
    z = sum(w * saring(z, 'bandpass', (np.mean(b) * .86, np.mean(b) * 1.16)) for b, w in zip(B, (.5, .7, .6, .4)))
    return ujung((N(y) * kasar + nafas * 3 * N(z)) * a * masuk(n, 4), 12)


# ---------- potongan yang sering dipakai ----------
def geser(l=.16, b=0, f=(2200, 3500)):
    r = acak(('g', b))
    K = [(t, r.uniform(.2, 1) * np.sin(np.pi * t / l)) for t in r.uniform(0, l * .95, int(l * 260))]
    return N(desir(l, [(0, f[0]), (1, f[1])], .42, .7, 1.5, b) * .8 + N(benturan(KARTU, l, K, .0006, b)) * .42) * masuk(int(l * SR), 6)


def jepret(b=0, g=1.):
    return N(N(benturan(KARTU, .16, [(.001, 1), (.0052, .45), (.011, .18)], .0011, b, g, 6500)) + .3 * N(kulit(175 * g, .16, .8, .4, .02, .05, 0, b)))


def taruh(b=0, g=1., kertas=.5):
    return N(N(benturan(KAYU, .4, [(.001, 1)], .0035, b, g, 2600)) + kertas * N(benturan(KARTU, .4, [(.001, .8), (.008, .4), (.018, .18)], .0012, b, g * .9, 5200)) + .3 * N(np.resize(derau(.2, 260, 1300, .03, .7, 4, b), int(.4 * SR)) * (np.arange(int(.4 * SR)) < .2 * SR)))


kal = lambda m, v=.7, b=0: N(bilah(hz(m), 1.8, KALIMBA, v, .4, .2, b))
mar = lambda m, v=.7, b=0: N(bilah(hz(m), 1.1 if m > 60 else 1.6, [(x, a, d * max(.7, (523 / hz(m)) ** .5)) for x, a, d in MARIMBA], v, .7, .28, b))
vib = lambda m, v=.6, b=0: N(bilah(hz(m), 2.6, VIBRA, v, .7, .08, b))
gen = lambda m, v=.6, b=0: N(bilah(hz(m), 2, GENTA, v, .5, .05, b))
petik = lambda m, v=.75, b=0: N(senar(hz(m), 1.2, v, .22, 1.1, 1400, 1700, 6e-5, .5, 'selo', b))
nil = lambda m, v=.7, b=0: N(senar(hz(m), 1.8, v, .18, 2, 2300, 2600, 5e-5, .35, 'gitar', b))
beduk = lambda f=74, v=.9, l=1.1, b=0: N(kulit(f, l, v, .5, .05, .5, .35, b, (140, 1200)))
timpani = lambda m, v=.8, b=0: N(sum(a * np.sin(PI2 * hz(m) * x * np.arange(int(1.6 * SR)) / SR) * np.exp(-np.arange(int(1.6 * SR)) / SR / d) for x, a, d in [(1, 1, .5), (1.5, .55, .4), (1.98, .4, .3), (2.44, .2, .2), (2.9, .12, .15)]) * masuk(int(1.6 * SR), 2.5) + .5 * np.resize(derau(.2, 180, 1300, .02, .8, 1, b), int(1.6 * SR)) * (np.arange(int(1.6 * SR)) < .2 * SR))
kuning = lambda T, l: N(tiup(T, l, 'kuningan'))
simbal = lambda b=0: N(ketuk('simbal', .8, b))
G = lambda n, v=.8, b=0: N(ketuk(n, v, b))


def arp(alat, M, jeda, g=.6, t=0., turun=0., lebar=.5, v=.65):
    return [(alat(m, v), t + i * jeda, g * (1 - turun * i / max(1, len(M) - 1)), lebar * (i / max(1, len(M) - 1) - .5) * 2 if len(M) > 1 else 0) for i, m in enumerate(M)]


def tepukan(lama, laju, benih=0, awal=.2, akhir=.8):
    """Orang banyak bertepuk tangan: tiap orang punya iramanya sendiri."""
    r, n = acak(('t', benih)), int(lama * SR)
    o = np.zeros((n, 2))
    C = [saring(np.resize(ketuk('tepuk', .8, i % 4), int(.2 * SR)) if i < 2 else derau(.16, 600 + 90 * i, 2600 + 210 * i, .006 + .001 * i, .7, .5, i), 'lowpass', 5200) for i in range(9)]
    for _ in range(int(laju)):
        t, d, p, a, c = r.uniform(0, .3), r.uniform(.17, .29), r.uniform(-.9, .9), r.uniform(.3, 1), C[r.integers(9)]
        while t < lama - .2:
            i, k = int(t * SR), t / lama
            e = min(1, k / awal) * min(1, (1 - k) / (1 - akhir)) ** 1.3
            w = np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * a * e
            o[i:i + len(c)] += (c[:, None] * w)[:max(0, n - i)]
            t += d * r.uniform(.88, 1.14)
    return N(o)


def sorakan(lama, orang, benih=0, naik=.12):
    """Sorak: banyak suara 'waah' dan 'yeay' yang nadanya berbeda-beda."""
    r, n = acak(('s', benih)), int(lama * SR)
    o = np.zeros((n, 2))
    for i in range(orang):
        l, f, p = r.uniform(.5, 1) * lama * .8, r.uniform(165, 430), r.uniform(-.95, .95)
        t = r.uniform(0, min(lama - l, naik * lama))
        y = vokal(l, [(0, f), (.18, f * r.uniform(1.2, 1.5)), (.6, f * r.uniform(1.05, 1.35)), (1, f * .8)], [(0, r.choice(['u', 'e', 'i'])), (.2, r.choice(['a', 'e'])), (.7, r.choice(['a', 'o', 'e'])), (1, 'o')], [(0, 0), (.12, 1), (.55, r.uniform(.5, .9)), (1, 0)], .16, 0, r.uniform(.92, 1.15), i + benih * 100)
        k = int(t * SR)
        o[k:k + len(y)] += y[:, None] * np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * r.uniform(.4, 1)
    return N(saring(o, 'lowpass', 3600, 1))


def orkes(f, lama, ekor=2.5):
    """Potongan musik pendek memakai alat yang sama dengan lagunya."""
    L = f()
    for n, (a, _, S) in L.isi.items():
        if S: L.M.taruh(n, tiup(sorted(S), L.lama + 1.5, a) * takar(a), 0)
        j = L.M.J[n]
        if np.abs(j['x']).max() > 0: j['g'] *= db(-20 - keras(j['x']))
    return N(L.M.jadi(gaung(1.6, .016, 4200), putar=False)[:int((lama + ekor) * SR)])


# ---------- efek: nama -> (keras dalam dB, [varian]) ----------
E = {}
def efek(n, k, *f): E[n] = (k, f)


for _n, _k, _f in [
    ('draw', -25, lambda b: lapis((geser(.17, b), 0, .8, -.1), (desir(.24, [(0, 700), (1, 2400)], .6, .7, 1.6, b), .02, .2, .1), (jepret(b, 1.05), .15, .5, .1))),
    ('deal', -27, lambda b: lapis((geser(.09, b + 9, (2500, 3900)), 0, .5, 0), (taruh(b, 1.12), .065, .8, 0))),
    ('drop', -21.5, lambda b: lapis((geser(.06, b + 20, (1900, 2700)), 0, .24, 0), (taruh(b + 5, .95, .62), .04, 1, 0), (jepret(b + 5, .9), .042, .28, 0))),
    ('flip', -26, lambda b: lapis((desir(.15, [(0, 900), (1, 2600)], .55, .6, 1.5, b), 0, .35, 0), (geser(.08, b + 30), .01, .4, 0), (jepret(b + 9, 1.1), .1, .75, 0)))]:
    efek(_n, _k, *[lambda b=b, f=_f: ruangi(f(b), .1, .35) for b in range(4)])
efek('pick', -31, *[lambda b=b: ruangi(lapis((geser(.075, b + 40, (2300, 3300)), 0, .8), (kal(76 + b * 2 if b < 2 else 79, .5), .012, .5)), .08, .4) for b in range(3)])
efek('sorot', -38, *[lambda b=b: lapis((N(benturan(KARTU, .07, [(.001, 1), (.006, .3)], .0009, b, 1.2, 5000)), 0, 1)) for b in range(3)])
efek('tap', -29, *[lambda b=b: ruangi(lapis((mar(72 + 4 * b, .5), 0, .8), (N(benturan(GIGI, .06, [(.001, 1)], .001, b, .7, 3500)), 0, .22)), .08, .35) for b in range(2)])
efek('tick', -30, lambda: ruangi(lapis((kal(84, .5), 0, .7), (N(benturan(GIGI, .06, [(.001, 1)], .001, 3, .8, 3800)), 0, .4)), .08, .35))
efek('tik', -28, *[lambda x=x: ruangi(lapis((N(benturan(KAYU, .15, [(.001, 1)], .0012, 4, [4.2, 4.7, 5.3, 6.3][x], 5000)), 0, 1), (mar([67, 69, 72, 76][x], .6), 0, .35)), .12, .5) for x in range(4)])
efek('kata', -28, lambda: ruangi(lapis(*arp(mar, [76, 81], .07, .7), (kal(88, .4), .07, .25)), .1, .4))
efek('join', -26, lambda: ruangi(lapis(*arp(mar, [72, 76, 79, 84], .085, .8, turun=.2), *arp(kal, [84, 88], .085, .35, .17)), .2, .8))
efek('mendarat', -24, lambda: ruangi(lapis((taruh(2, .9), 0, .9), *arp(kal, [79, 84, 88], .075, .5, .04), (vib(72, .5), .04, .3)), .2, .9))
efek('ambil', -25, lambda: ruangi(lapis((desir(.18, [(0, 600), (1, 2200)], .6, .6, 1.5, 3), 0, .3), *arp(mar, [76, 79, 84], .055, .8, .02), (gen(96, .4), .13, .2)), .14, .6))
efek('muncul', -25, *[lambda x=x: ruangi(lapis(*arp(kal, [[79, 84], [76, 81, 86], [79, 84, 88, 91, 96]][x], .08, .7), *arp(vib, [[72], [69, 74], [72, 76, 79]][x], .08, .35), *([(desir(.7, [(0, 900), (1, 4200)], .6, .7, 1.8, 5), 0, .16), *arp(gen, [91, 96, 100], .09, .22, .3)] if x == 2 else [])), .24, 1.1) for x in range(3)])
efek('bunga', -25, lambda: ruangi(lapis((geser(.2, 3, (1300, 2300)), 0, .35), *arp(kal, [79, 81, 84, 86, 88], .07, .65, .05), (vib(76, .45), .1, .35), (vib(84, .4), .4, .25)), .28, 1.2))
efek('terbang', -25, lambda: ruangi(lapis((desir(.55, [(0, 500), (.6, 2300), (1, 1500)], .5, .6, 1.6, 8), 0, .5), *arp(mar, [69, 72, 76, 81], .095, .55, .04)), .18, .8))
def titik(f, l=.04, naik=.9):
    """Satu gelembung atau tetes: nada pendek yang naik."""
    q = np.arange(int(l * SR)) / SR
    return np.sin(PI2 * (f * q + f * naik * q * q / l)) * np.sin(np.pi * q / l) ** 1.5


efek('lempar', -22, *[lambda x=x: ruangi(lapis((desir(.17, [(0, 260), (1, 1100)], .7, .6, 1.6, x), 0, .5), (desir(.5, [(0, [600, 420, 900][x]), (.35, [2300, 1500, 2800][x]), (1, [900, 650, 1300][x])], .32, .5, 1.7, x + 3) * (1 if x != 1 else .55 + .45 * np.sin(PI2 * 11 * np.arange(int(.5 * SR)) / SR) ** 2), .13, 1)), .1, .5) for x in range(3)],
     lambda: ruangi(lapis((desir(.18, [(0, 220), (1, 800)], .7, .6, 1.6, 11), 0, .5), (desir(.52, [(0, 360), (.35, 1250), (1, 520)], .32, .5, 1.7, 12), .13, 1), *[(titik(f, .035, .7), .2 + i * .07, .2) for i, f in enumerate((420, 520, 390))]), .1, .5),
     lambda: ruangi(lapis((desir(.16, [(0, 300), (1, 1200)], .7, .6, 1.6, 13), 0, .45), (desir(.42, [(0, 1400), (.3, 3600), (1, 2200)], .25, .7, 1.4, 14), .12, 1), *[(titik(f, .03, .9), .17 + i * .035, .22) for i, f in enumerate((900, 1300, 1050, 1500, 1200))]), .1, .5))


def _becek(b=0):
    r = acak(('becek', b))
    y = [(desir(.2, [(0, 1500), (1, 340)], .08, .7, 1.4, b), 0, .75), (N(kulit(120, .25, .9, .8, .02, .07, .1, b, (200, 900))), 0, .8)]
    for i in range(9):
        t, f, l = .012 + r.uniform(0, .2), r.uniform(260, 780), r.uniform(.02, .05)
        q = np.arange(int(l * SR)) / SR
        y.append((np.sin(PI2 * (f * q + f * .9 * q * q / l)) * np.sin(np.pi * q / l) ** 1.5, t, r.uniform(.15, .5), r.uniform(-.4, .4)))
    return lapis(*y)


efek('kena', -17.5, lambda: ruangi(_becek(), .1, .4), lambda: ruangi(lapis((N(benturan(KARET, .3, [(.001, 1), (.009, .35)], .003, 1)), 0, 1), (N(derau(.16, 500, 3200, .012, .9, .6, 5)), 0, .7), (beduk(98, .8, .3), 0, .6), (N(vokal(.2, [(0, 420), (.3, 560), (1, 300)], [(0, 'a'), (1, 'u')], [(0, 0), (.15, 1), (1, 0)], .1, 0, 1.15, 4)), .06, .3)), .12, .5))
efek('pantul', -28, *[lambda x=x: lapis(*[[(N(kulit(150, .2, .7, .5, .02, .05, .1, 2, (200, 900))), 0, 1)], [(N(benturan(KARET, .2, [(.001, 1)], .002, 3)), 0, 1)], [(geser(.06, 7, (1500, 2100)), 0, 1)]][x]) for x in range(3)], lambda: lapis((N(benturan(KAYU, .3, [(.001, 1), (.012, .3)], .0016, 21, 3.1, 5200)), 0, 1)), lambda: lapis((N(benturan(KAYU, .22, [(.001, 1)], .0009, 22, 5.2, 7000)), 0, 1)))
efek('kuah', -17, lambda: ruangi(lapis((N(benturan(KAYU, .35, [(.001, 1), (.014, .35)], .002, 23, 2.7, 4800)), 0, .7), (_becek(3)[:, 0] * .7, .012, 1), (desir(.4, [(0, 420), (.5, 1500), (1, 2300)], .6, .4, 1.6, 24), .16, .26), *[(titik(f, .05, .8), .3 + i * .1, .24, (-.4, .4, 0, -.2)[i]) for i, f in enumerate((330, 410, 300, 370))]), .12, .5))
efek('basah', -17, *[lambda b=b: ruangi(lapis((desir(.55, [(0, 4600), (.2, 2500), (1, 700)], .06, .85, 1.5, 30 + b), 0, 1), (N(derau(.2, 500, 2600, .03, .9, .8, 6 + b)), 0, .7), (beduk(120, .6, .3), 0, .3), *[(titik(f * (1 + .06 * b), .034, 1), .16 + i * .062 + (i % 3) * .012, .34 * .9 ** i, (-.5, .45, 0, -.2, .3)[i % 5]) for i, f in enumerate((760, 1040, 880, 1280, 940, 1420, 1100, 820, 1180))]), .16, .6) for b in range(2)])

# giliran dan peringatan
efek('giliran', -16.5, lambda: ruangi(lapis(*arp(kal, [79, 84, 88], .13, 1, 0, 0, .3, .8), *arp(vib, [67, 72, 76], .13, .6, 0, 0, .3), *arp(gen, [91, 96], .13, .22, .26), (N(ketuk('dung', .8, 1)), 0, .4), (N(hampar([60, 67, 72, 76], .5, 1, 1, 1800, .12, .9)), .22, .28)), .26, 1.2))
efek('ingat', -18.5, lambda: ruangi(lapis(*arp(kal, [88, 84], .16, 1, 0, 0, .2, .8), *arp(kal, [88, 84], .16, .7, .46, 0, .2, .7), *arp(vib, [76, 72], .16, .45), *arp(vib, [76, 72], .16, .32, .46)), .2, .9))
efek('incar', -17.5, lambda: ruangi(lapis((desir(.34, [(0, 300), (1, 1700)], .86, .5, 1.8, 4), 0, .42), (petik(45, .85), .3, 1), (petik(57, .8), .3, .5), (petik(56, .85), .48, .9, .1), (petik(44, .8), .48, .7), (vib(68, .5), .5, .26, .3), (G('jentik'), .3, .35, -.2), (G('jentik', .7, 1), .48, .3, .2), (beduk(70, .8, .8), .3, .55)), .24, 1.0))
efek('turn', -21, lambda: ruangi(lapis((G('dung', .8, 1), 0, .8), (G('dung', .8, 2), .16, .9), *arp(mar, [60, 67], .16, .5), *arp(kal, [79, 84], .09, .5, .2)), .2, .9))
efek('detik', -23, *[lambda x=x: ruangi(lapis((N(benturan(KAYU, .2, [(.001, 1)], .0014, 2, 4 + .45 * (4 - x), 4200)), 0, .75), (N(kulit(66, .3, .9, .5, .03, .12, .1, 1, (120, 600))), 0, .8), (N(kulit(62, .3, .8, .5, .03, .12, .1, 2, (120, 600))), .2, .5), (mar([84, 81, 79, 76, 72][x], .6), 0, .35)), .1, .5) for x in range(5)])
efek('habis', -18, lambda: ruangi(lapis((kuning([(.02, .24, 58, .7), (.3, .7, 55, .75)], 1.15), 0, .8), (kuning([(.02, .24, 53, .6), (.3, .7, 51, .7)], 1.15), 0, .5), (beduk(66, .8, .9), .3, .6), (G('dung', .7, 3), .02, .4)), .2, .9))
efek('detak', -24, *[lambda x=x: lapis((N(kulit(52 + 5 * x, .3, .9, .5, .03, .12, .06, 1, (90, 380))), 0, 1), (N(kulit(47 + 5 * x, .3, .8, .5, .03, .12, .05, 2, (90, 380))), .21, .66)) for x in range(2)])

# jurus
efek('skill', -16.5, lambda: ruangi(lapis((desir(.3, [(0, 350), (1, 2900)], .88, .6, 1.8, 6), 0, .5), (beduk(80, .9), .24, .75), *arp(vib, [64, 71, 76, 83], .045, .6, .24), *arp(kal, [76, 83, 88, 95], .06, .4, .26), (N(hampar([52, 64, 71], .5, 1, 2, 1700, .08, .9)), .24, .35)), .28, 1.3))
efek('ace', -13.5, lambda: ruangi(lapis((desir(.42, [(0, 260), (1, 3600)], .9, .6, 2, 7), 0, .5), (G('dung', .9, 1), 0, .5), (G('dung', .9, 2), .15, .65), (timpani(43), .36, .9), (beduk(62, 1), .36, .7), (simbal(1), .36, .3), (kuning([(.02, .9, m, .8) for m in (55, 62, 67)], 1.2), .34, .8), *arp(gen, [79, 86, 91, 98], .08, .34, .42), *arp(vib, [67, 74, 79], .08, .4, .4)), .3, 1.6))
efek('steal', -17, lambda: ruangi(lapis((desir(.3, [(0, 420), (.7, 2900), (1, 1700)], .72, .55, 1.6, 9), 0, .75), (N(tiup([(.02, .09, 67, .6), (.11, .09, 72, .7), (.2, .12, 79, .7)], .5, 'siul')), 0, .4), (jepret(3), .27, .8), (petik(52, .85), .27, .6), (petik(47, .8), .4, .5)), .16, .7))
efek('tangkis', -16.5, lambda: ruangi(lapis((N(bilah(hz(74), 1.8, BONANG, .9, .3, .3, 1)), 0, .9), (N(bilah(hz(81), 1.6, BONANG, .8, .3, .2, 2)), .012, .45, .3), (beduk(96, .9, .5), 0, .7), (N(derau(.12, 1600, 5200, .012, .8, .5, 2)), 0, .3)), .24, 1.1))
efek('colek', -18.5, lambda: ruangi(lapis(*[(G('bongo', .8, i), i * .13, .7 + .1 * i, -.2 + .2 * i) for i in range(3)], *arp(mar, [72, 72, 79], .13, .6), (kal(91, .5), .26, .3)), .16, .7))
efek('cocok', -17, lambda: ruangi(lapis((timpani(48), 0, .6), *arp(mar, [72, 76, 79, 84], .06, .7), *arp(gen, [84, 88, 91, 96], .06, .3, .04), (kuning([(.02, .4, m, .7) for m in (60, 64, 67)], .7), 0, .5)), .24, 1.1))


def _dadu(b=0):
    r = acak(('dadu', b))
    K, t = [], 0
    for i in range(17): K.append((t, r.uniform(.35, .75))); t += r.uniform(.018, .034)
    A = N(benturan(GIGI, .6, K, .0009, b, .92, 4200))  # dikocok di telapak
    B, t, a, d = [], 0, 1, .085
    for i in range(11): B.append((t, a * r.uniform(.8, 1))); t += d * r.uniform(.8, 1.25); a *= .8; d *= .9
    return lapis((A, 0, .5, -.15), (N(benturan(GIGI, .9, B, .001, b + 3, .95, 5000)), .44, .75, .1), (N(benturan(KAYU, .9, B, .002, b + 4, 1.3, 2200)), .44, .9, .1))


efek('dadu', -18, *[lambda b=b: ruangi(_dadu(b), .12, .5) for b in range(2)])

# undian giliran pertama
efek('undi', -16, lambda: ruangi(lapis((desir(.55, [(0, 240), (1, 2600)], .8, .6, 1.8, 11), 0, .5), (gong(65, 3.2, .8), .1, .8), (beduk(62, 1), .1, .8), (N(hampar([45, 52, 57], 1.2, 1, 3, 1200, .3, 1)), .1, .4)), .24, 1.4))
efek('genderang', -20, lambda: ruangi(lapis((G('dung', .9, 1), 0, 1), (beduk(88, .8, .5), 0, .5)), .16, .7))
efek('tegang', -18, lambda: lapis((desir(1, [(0, 260), (1, 3300)], .94, .7, 1.8, 12), 0, .45), *[(G('snare', .5, i % 4), i * .0555, .1 + .5 * (i / 18) ** 1.6) for i in range(18)], (N(hampar([57, 58], .6, 1, 4, 1500, .55, .35)), 0, .28)))
efek('henti', -15.5, *[lambda x=x: ruangi(lapis((G('dung', .9, x), 0, .8), *arp(mar, [[60, 67], [62, 69], [64, 71], [60, 67, 72, 76, 79]][x], .012, .8), (petik([48, 50, 52, 48][x], .9), 0, .6), *([(timpani(48), 0, .8), (simbal(2), 0, .26), (kuning([(.02, .8, m, .8) for m in (60, 64, 67, 72)], 1.1), 0, .7), *arp(gen, [84, 88, 91, 96], .07, .26, .05)] if x == 3 else [(kal([79, 81, 83][x], .6), 0, .4)])), .24, 1.2) for x in range(4)])
efek('terpilih', -17, lambda: ruangi(lapis((timpani(48), 0, .8), (vib(72, .6), .01, .5), *arp(kal, [79, 84, 88], .07, .5, .02), (kuning([(.02, .5, m, .7) for m in (55, 60, 64)], .8), 0, .5)), .26, 1.2))

# raut dan tingkah
_he = lambda n, f, v, l=.105, s=1.: lapis(*[(N(vokal(l * .8, [(0, f * (1.12 - .04 * i)), (.3, f * (1.2 - .05 * i)), (1, f * (.92 - .04 * i))], [(0, v), (1, v)], [(0, .0), (.2, 1), (.6, .7), (1, 0)], .3, .1, s, i)), i * l * (1 + .03 * i), 1 - .08 * i) for i in range(n)])
efek('tawa', -20, lambda: ruangi(_he(6, 300, 'a', .118, 1.05), .1, .4), lambda: ruangi(_he(5, 390, 'e', .104, 1.14), .1, .4), lambda: ruangi(_he(6, 235, 'o', .13, .96), .1, .4))
efek('kaget', -19, lambda: ruangi(lapis((N(vokal(.42, [(0, 300), (.25, 640), (.6, 600), (1, 420)], [(0, 'u'), (.3, 'a'), (1, 'a')], [(0, 0), (.12, 1), (.5, .7), (1, 0)], .35, 0, 1.12, 5)), 0, 1), (petik(64, .8), .02, .25)), .14, .5), lambda: ruangi(lapis((N(vokal(.36, [(0, 380), (.3, 760), (1, 640)], [(0, 'e'), (.3, 'i'), (1, 'i')], [(0, 0), (.15, 1), (1, 0)], .3, 0, 1.16, 6)), 0, 1)), .14, .5))
efek('marah', -19, lambda: ruangi(lapis((N(vokal(.5, [(0, 150), (.2, 190), (.7, 165), (1, 120)], [(0, 'e'), (.4, 'a'), (1, 'o')], [(0, 0), (.1, 1), (.7, .8), (1, 0)], .12, .55, .95, 7)), 0, 1), (G('dung', .9, 1), .02, .5), (G('dung', .9, 2), .2, .5)), .1, .4), lambda: ruangi(lapis((N(vokal(.2, [(0, 200), (1, 150)], [(0, 'o'), (1, 'a')], [(0, 0), (.15, 1), (1, 0)], .12, .5, 1, 8)), 0, .9), (N(vokal(.34, [(0, 230), (.3, 210), (1, 140)], [(0, 'a'), (1, 'o')], [(0, 0), (.12, 1), (1, 0)], .12, .5, 1, 9)), .2, 1), (G('dung', .9, 1), .2, .5)), .1, .4))
efek('tepuk', -20, lambda: ruangi(lapis(*[(G('tepuk', .8, i % 4), i * .165 + acak(i).uniform(0, .012), .7 + .3 * acak(i + 9).random(), .08) for i in range(9)]), .14, .5))

# keusilan
efek('sumbu', -22, lambda: lapis((N(derau(1.25, 2600, 7600, 5, .8, 60, 1)) * np.linspace(.4, 1, int(1.25 * SR)), 0, .4), (N(derau(1.25, 1700, 6000, 5, 1, 20, 2, .004)) * np.linspace(.4, 1, int(1.25 * SR)), 0, 1)))


def _ledak():
    n, r = int(2.2 * SR), acak('ledak')
    t = np.arange(n) / SR
    d = np.sin(PI2 * np.cumsum(38 + 95 * np.exp(-t / .07)) / SR) * np.exp(-t / .34)
    b = saring(r.normal(size=(n, 2)), 'lowpass', 900) * (np.exp(-t / .22))[:, None]
    c = saring(r.normal(size=(n, 2)), 'bandpass', (700, 3600)) * (np.exp(-t / .045) + .12 * np.exp(-t / .3))[:, None]
    K = [(.12 + x, r.uniform(.2, 1) * np.exp(-x / .45)) for x in r.uniform(0, 1.3, 22)]
    return lapis((np.tanh(1.8 * d), 0, .95), (N(b), 0, .8), (N(c), 0, .75), (N(benturan(KAYU, 1.9, K, .002, 1, 2.2, 3000)), 0, .36, -.3), (N(benturan(KARTU, 1.9, [(x + .05, a) for x, a in K], .002, 2, .9, 4000)), 0, .26, .3))


efek('ledak', -10, lambda: ruangi(_ledak(), .22, 1.5, 3000))
_toet = lambda T, l: N(sum(tiup([(t, d, m + c, .95) for t, d, m in T], l, 'kuningan', 5 + c) for c in (0, 4)))
efek('klakson', -15.5, lambda: ruangi(lapis((_toet([(.01, .16, 62)], .3), 0, 1)), .12, .6), lambda: ruangi(lapis((_toet([(.01, .13, 62), (.15, .13, 67), (.29, .13, 71), (.43, .13, 67), (.57, .4, 62)], 1.1), 0, 1)), .14, .7))


def _per(l=.55, f0=170, f1=420):
    t = np.arange(int(l * SR)) / SR
    f = f0 + (f1 - f0) * (t / l) ** .8 + 46 * np.sin(PI2 * (17 * t - 9 * t * t)) * np.exp(-t / .3)
    ph = PI2 * np.cumsum(f) / SR
    return N(sum(a * np.sin(h * ph) for h, a in [(1, 1), (2, .45), (3, .3), (4, .12), (5, .08)]) * np.exp(-t / .2) * masuk(len(t), 3))


efek('per', -19, lambda: ruangi(lapis((_per(), 0, 1), (N(benturan(LOGAM, .3, [(.001, 1)], .001, 2, 1.8, 5000)), 0, .14)), .14, .5))
efek('tampar', -13.5, lambda: ruangi(lapis((beduk(84, 1, .4), 0, .9), (N(benturan(KARET, .3, [(.001, 1), (.007, .4)], .004, 6, .8)), 0, .9), (N(derau(.16, 420, 2600, .016, .9, .6, 8)), 0, .7), (_per(.6, 260, 130), .07, .34)), .14, .6))
efek('jatuh', -21, lambda: ruangi(lapis((N(np.sin(PI2 * np.cumsum(np.geomspace(1500, 480, int(.34 * SR))) / SR) * np.sin(np.pi * np.linspace(0, 1, int(.34 * SR))) ** .5), 0, 1)), .12, .5))
efek('ember', -15.5, *[lambda x=x: ruangi(lapis((N(benturan(LOGAM, 1.2, [(.001, 1)] if x == 0 else [(.001, 1), (.13, .6), (.22, .4), (.29, .25), (.34, .14)], .002, x, [1, 1.12][x], 5200)), 0, 1), *([(beduk(110, .9, .4), 0, .7), (N(benturan(LOGAM, .8, [(.001, 1), (.06, .6), (.11, .4), (.15, .25), (.18, .15)], .0012, 5, 1.3, 4000)), .3, .3)] if x == 0 else [])), .14, .7) for x in range(2)])
def _tuts(m, v=.8, l=3., b=0):
    """Satu nada piano: tiga senar yang tidak persis sama, dipukul palu berlapis bulu."""
    y = sum(senar(hz(m) * 2 ** (c / 1200), l, v, .12, l * 1.1, 2600, 2900, 2.2e-4, 0, None, b * 3 + i) for i, c in enumerate((-2.2, 0, 2.6)))
    return N(y * masuk(len(y), 2.5)) + .22 * np.pad(N(benturan(KAYU, .12, [(.001, 1)], .0015, b, 1.5, 2600)), (0, len(y) - int(.12 * SR)))


def _piano(nada, kuat, l, benih):
    """Banyak tuts tertekan sekaligus karena pianonya membentur sesuatu."""
    r = acak(('piano', benih))
    return lapis(*[(_tuts(m, .55 + .4 * r.random(), l, i), r.uniform(0, .022), kuat * (1.15 if m < 48 else .8 if m < 66 else .5), r.uniform(-.6, .6)) for i, m in enumerate(nada)])


def _remuk(l, n, benih):
    r = acak(('remuk', benih))
    K = [(.004 + x, r.uniform(.25, 1) * np.exp(-x / .3)) for x in r.uniform(0, l * .55, n)]
    return lapis((N(benturan(KAYU, l, [(.001, 1.6)] + K, .0022, benih, 1.2, 3600)), 0, .8, -.2), (N(benturan(GIGI, l, [(x + .03, a) for x, a in K], .001, benih + 1, 1.1, 6000)), 0, .28, .35))


efek('piano', -11.5, lambda: ruangi(lapis((beduk(48, 1, 1.5), 0, 1), (N(derau(.3, 160, 1500, .05, 1, .6, 21)), 0, .55), (_remuk(1.3, 16, 1), 0, .8), (N(_piano([28, 33, 34, 40, 45, 46, 51, 57, 58, 63, 69, 70, 75], 1, 3.4, 1)), .004, 1), (N(_piano([77, 78, 82, 89], .7, 1.3, 2)), .16, .2)), .24, 1.7, 3600),
     lambda: ruangi(lapis((beduk(66, .9, .9), 0, .75), (_remuk(.9, 10, 5), 0, .7), (N(_piano([41, 47, 48, 54, 60, 61, 66], 1, 2.2, 3)), .004, .85), (N(_piano([53, 59, 64], .8, 1.4, 4)), .21, .3)), .24, 1.5, 3400),
     lambda: ruangi(lapis((N(_tuts(84, .6, 1.6, 7)), 0, 1)), .22, 1.2))
_kok = lambda l, f, b=0: N(vokal(l, [(0, f * .8), (.35, f * 1.25), (1, f * .86)], [(0, 'o'), (.4, 'k'), (1, 'o')], [(0, 0), (.15, 1), (.6, .8), (1, 0)], .14, .22, 1.25, b))
efek('ayam', -18, lambda: ruangi(lapis((_kok(.09, 380), 0, .7), (_kok(.09, 400, 1), .15, .7), (_kok(.1, 420, 2), .29, .8), (N(vokal(.46, [(0, 440), (.25, 820), (.7, 780), (1, 520)], [(0, 'o'), (.25, 'k'), (.8, 'a'), (1, 'o')], [(0, 0), (.1, 1), (.7, .8), (1, 0)], .16, .3, 1.25, 3)), .42, 1), *[(derau(.07, 300, 1500, .02, .8, 6, i), .4 + i * .062, .22, .3 * (-1) ** i) for i in range(8)]), .12, .5), lambda: ruangi(lapis(*[(_kok(.09, 380 + 20 * i, i), i * .15, .8) for i in range(3)]), .1, .4))
efek('meong', -19, *[lambda x=x: ruangi(N(vokal([.72, .5][x], [[(0, 480), (.25, 760), (.6, 700), (1, 430)], [(0, 640), (.3, 860), (1, 620)]][x], [(0, 'i'), (.2, 'e'), (.5, 'a'), (.85, 'o'), (1, 'u')], [(0, 0), (.14, .8), (.45, 1), (.8, .6), (1, 0)], .07, .06, 1.22, x)), .14, .6) for x in range(2)])


def _setrum(l, naik):
    t = np.arange(int(l * SR)) / SR
    u = t / l
    f = 50 * (np.clip(u * 2.2, .3, 1) if naik else np.exp(-2.4 * u))
    ph = PI2 * np.cumsum(f * 2) / SR
    return N(sum(h ** -.9 * np.sin(h * ph) for h in range(1, 16)) * ((1 - u) ** 1.5))


efek('lampu', -17, lambda: ruangi(lapis((N(benturan(GIGI, .1, [(.001, 1), (.017, .6)], .0012, 1, .7, 4200)), 0, .8), (_setrum(.9, 0), .03, .55), (N(kulit(54, .6, .9, .6, .05, .3, .1, 1, (90, 500))), .04, .6)), .14, .7), lambda: ruangi(lapis((N(benturan(GIGI, .1, [(.001, 1), (.014, .7)], .0012, 2, .8, 4600)), 0, .9), (_setrum(.45, 1), .02, .3), (gen(88, .5), .06, .3)), .14, .6))
efek('dengung', -30, *[lambda x=x: lapis((N(np.sin(PI2 * 2900 * np.arange(int(1.9 * SR)) / SR) * np.exp(-np.arange(int(1.9 * SR)) / SR / .6) * masuk(int(1.9 * SR), 60)), 0, [.4, 1][x]), (N(kulit(44, .6, .9, .3, .05, .3, 0, 1)), 0, .5)) for x in range(2)])
_letup = lambda l, k, b: N(derau(l, 1500, 5600, l / 2.6, 1, 3, b, k))
efek('kembang', -15, *[lambda x=x: ruangi(lapis((N(np.sin(PI2 * np.cumsum(np.geomspace(700, 1900, int(.44 * SR)) * (1 + .01 * np.sin(np.arange(int(.44 * SR)) / SR * 190))) / SR) * np.linspace(.2, 1, int(.44 * SR)) ** 1.5 * masuk(int(.44 * SR), 10)), 0, .16), (beduk(58, 1, .9), .43, 1), (N(derau(.5, 200, 1500, .09, 1, 1, x)), .43, .7), (_letup(1.2, .0016, x), .52, .34, -.4), (_letup(1.1, .0014, x + 5), .56, .34, .4)), .3, 1.7, 3400) for x in range(2)])
efek('meriam', -15, lambda: ruangi(lapis((beduk(92, 1, .5), 0, 1), (N(derau(.2, 500, 3400, .02, 1, .6, 4)), 0, .7), (desir(.6, [(0, 2700), (1, 900)], .08, .7, 1.4, 14), .02, .4), *[(geser(.07, i, (2600, 3900)), .1 + i * .07, .12, .6 * np.sin(i * 2)) for i in range(9)]), .2, 1))
efek('pesta', -25, lambda: lapis(*[(geser(.05 + .04 * acak(i).random(), i, (2300, 3900)), i * .075 + acak(i + 50).uniform(0, .05), .3 + .5 * acak(i + 90).random() * (1 - i / 30), 1.6 * acak(i + 30).random() - .8) for i in range(24)]))
efek('sorak', -17, lambda: ruangi(lapis((sorakan(3.4, 26, 1), 0, .8), (tepukan(3.6, 26, 1), .15, .55)), .3, 1.3, 3400))
efek('angin', -26, lambda: lapis((desir(2.8, [(0, 260), (.4, 700), (.7, 520), (1, 300)], .42, .55, 1.5, 15), 0, 1, -.35), (desir(2.6, [(0, 320), (.5, 900), (1, 380)], .55, .5, 1.6, 16), .15, .8, .4), (desir(1.8, [(0, 1500), (.5, 2600), (1, 1700)], .5, .5, 1.6, 17), .5, .18)))

# kartu babalab sebelum logo: ba, ba, lab (.34, .51, .68), mata terbuka (1.02), mengintip (1.2), melihat ke atas (1.78)
_lirik = lambda l, a, b: N(np.sin(PI2 * np.cumsum(np.geomspace(a, b, int(l * SR)) * (1 + .012 * np.sin(np.arange(int(l * SR)) / SR * 150))) / SR) * np.sin(np.pi * np.linspace(0, 1, int(l * SR)) ** .7) ** 1.3)
efek('babalab', -18, lambda: ruangi(lapis(*[l for t, m, g, p in ((.34, 67, .8, -.35), (.51, 67, .8, -.05), (.68, 72, 1, .2)) for l in ((mar(m, .75), t, .85 * g, p), (kal(m + 12, .65), t + .004, .4 * g, p), (taruh(int(t * 100), .6, .3), t, .45 * g, p))], (G('dung', .8, 1), .68, .5), (gen(84, .5), 1.02, .22, -.3), (gen(88, .5), 1.05, .22, .3),
     (N(benturan(GIGI, .16, [(.001, 1), (.07, .8)], .0011, 4, .9, 4600)), 1.2, .3), (_lirik(.26, 520, 1180), 1.74, .16)), .18, .8))

# intro logo
efek('buka', -20, lambda: ruangi(lapis((desir(.95, [(0, 180), (1, 1500)], .7, .7, 1.8, 18), 0, .45), (N(hampar([48, 55, 60, 64, 67], 1.6, 1, 5, 1500, .7, 1.4)), 0, .8), (gong(65.4, 3, .5), .05, .3)), .24, 1.4))
efek('huruf', -17, *[lambda x=x: ruangi(lapis((taruh(x, .74, .3), 0, .8), (G('dung', .8, x % 4), 0, .5), (mar([60, 64, 67, 69, 72, 76][x], .75), 0, .8), (kal([72, 76, 79, 81, 84, 88][x], .7), .008, .6), *([(gen([91, 96][x == 5], .5), .02, .22)] if x in (3, 5) else [])), .2, .9) for x in range(6)])
efek('guling', -24, lambda: ruangi(lapis((N(benturan(KEPING, .75, [(.55 * (1 - (1 - i / 15) ** 1.6), .35 + .045 * i) for i in range(15)], .0008, 1, .8, 5600)), 0, 1), (N(benturan(KAYU, .75, [(.55 * (1 - (1 - i / 15) ** 1.6), .4 + .04 * i) for i in range(15)], .001, 2, 2.4, 2600)), 0, .7)), .12, .5))
efek('logo', -13.5, lambda: ruangi(lapis((timpani(48), 0, .8), (beduk(65, 1), 0, .5), (simbal(3), 0, .24), (kuning([(.03, 1.1, m, .75) for m in (48, 60, 64, 67, 72)], 1.5), 0, .85), *arp(mar, [72, 76, 79, 84, 88], .07, .55, .02), *arp(gen, [84, 88, 91, 96, 100], .085, .26, .1), (N(hampar([60, 64, 67, 72], 1.4, 1, 6, 1900, .1, 1.3)), 0, .45), *[(geser(.07, i, (2400, 3800)), .06 + i * .06, .1, .7 * np.sin(i * 2.2)) for i in range(9)]), .3, 1.8))


# akhir permainan: semuanya di C mayor, jadi lagu papan hasil langsung menyambung
def _fanfare(akor_, bpm, A, B, bas_, gulung, akhir):
    def f():
        L = Lagu(bpm, akor_, ayun8=.02, benih=77)
        L.jalur('a', 'kuningan', 0, .05, .24); L.jalur('b', 'kuningan', -5, -.35, .26); L.jalur('c', 'kuningan', -7, .38, .26); L.jalur('mar', 'marimba', -5, .3, .2); L.jalur('gen', 'genta', -10, -.4, .34); L.jalur('uke', 'cuk', -9, -.3, .14); L.jalur('bas', 'bas', -5, 0, .05); L.jalur('pad', 'hampar', -13, 0, .4)
        L.jalur('kick', 'kick', -6, 0, .06); L.jalur('dung', 'dung', -7, 0, .12); L.jalur('snare', 'snare', -9, .06, .18); L.jalur('tepuk', 'tepuk', -8, 0, .3); L.jalur('simbal', 'simbal', -11, 0, .3)
        L.melodi('a', A, 0, v=.84, lekat=.86); L.melodi('b', B, 0, v=.7, lekat=.86); L.melodi('c', B, 0, -5 if akhir else -12, .6, .86); L.melodi('mar', A, 0, v=.6)
        for b, k, m in bas_: L.bunyi('bas', b, k, .9, m, .8); L.bunyi('dung', b, k, .2, 0, .8)
        for b in range(gulung): tabuh(L, 'kick', b, [(0, .9), (2, .8)]); tabuh(L, 'snare', b, [(1, .8), (3, .85), (3.5, .5), (3.75, .6)]); tabuh(L, 'tepuk', b, [(1, .8), (3, .8)]); genjreng(L, 'uke', b, [(.5, .2, .8, 1), (1.5, .2, .9, 1), (2.5, .2, .8, 1), (3.5, .2, .9, 1)], 69, 4, .6)
        karpet(L, 'pad', gulung, v=.7); tabuh(L, 'simbal', 0, [(0, .5)]); tabuh(L, 'simbal', gulung, [(0, .9)]); tabuh(L, 'kick', gulung, [(0, 1)]); tabuh(L, 'tepuk', gulung, [(1, .7), (2, .8), (2.5, .6), (3, .9)])
        for i, m in enumerate([84, 88, 91, 96, 91, 96, 100, 103]): L.bunyi('gen', gulung, i / 4, 1, m, .6)
        return L
    return f


_R = lambda l, n: [(G('snare', .55, i % 4), i * l / n, .06 + .3 * (i / n) ** 1.5) for i in range(n)]
efek('win', -11, lambda: lapis(*_R(.46, 9), (desir(.5, [(0, 260), (1, 3000)], .92, .6, 1.8, 20), 0, .16), (orkes(_fanfare('C F/G C C', 126, 'G4 G4 G4 C5 . . E5 . | F5 . E5 F5 G5 . B5 . | C6 . . . . . . . | - - - - - - - -', 'E4 E4 E4 G4 . . C5 . | C5 . C5 C5 D5 . G5 . | G5 . . . . . . . | - - - - - - - -', [(0, 0, 36), (0, 2, 43), (1, 0, 41), (1, 2, 43), (2, 0, 36)], 2, True), 5.6), .48, .95), (sorakan(4.2, 30, 2, .2), .7, .3), (tepukan(5.6, 34, 2, .15, .55), .8, .26)), )
efek('juara', -12.5, lambda: lapis(*_R(.3, 6), (orkes(_fanfare('F/G C C', 126, 'A4 . C5 . B4 D5 G5 . | C6 . . . . . . . | - - - - - - - -', 'F4 . A4 . G4 B4 D5 . | G5 . . . . . . . | - - - - - - - -', [(0, 0, 41), (0, 2, 43), (1, 0, 36)], 1, True), 3.8), .3, .95), (tepukan(4, 24, 3, .2, .5), .6, .26), (sorakan(3, 14, 3), .6, .2)))
efek('end', -16, lambda: ruangi(lapis(*[(mar(m, .7), t, .8) for m, t in ((76, 0), (74, .24), (72, .48), (67, .72), (72, 1.14))], *[(vib(m, .5), t, .4) for m, t in ((64, 0), (62, .24), (60, .48), (59, .72), (60, 1.14), (67, 1.14))], (N(hampar([48, 60, 64, 67], 1.6, 1, 7, 1500, .5, 1.3)), .1, .4), (nil(48, .7), 1.14, .5), (tepukan(2.4, 12, 4, .2, .4), 1.2, .16)), .26, 1.3))


# ---------- Ultimate dan Oyen. Dikumpulkan di berkas sendiri (efek-tiga), jadi rekaman yang lama tidak ikut berubah ----------
TIGA = set()
def tiga(n, k, *f): efek(n, k, *f); TIGA.add(n)


def zap(l=.22, a=2400, b=700, benih=0):
    """Percik listrik: nada yang turun cepat dengan retakan kecil di atasnya."""
    n, r = int(l * SR), acak(('zap', benih))
    f = np.geomspace(a, b, n) * (1 + .05 * np.sign(np.sin(PI2 * 61 * np.arange(n) / SR)))
    y = np.sin(PI2 * np.cumsum(f) / SR + 1.6 * np.sin(PI2 * np.cumsum(f * .5) / SR))
    return N(y * np.linspace(1, 0, n) ** 1.4 * masuk(n, 3) + .5 * np.resize(derau(l, 1800, 5200, l / 3, .6, 1, benih, .08), n))


def kilau(l=1.2, n=16, benih=0, dari=88, ke=108):
    """Serbuk nada tinggi yang bertebaran."""
    r, T = acak(('kilau', benih)), [m for m in range(dari, ke) if m % 12 in (0, 2, 4, 7, 9)]
    return lapis(*[(gen(T[r.integers(len(T))], .4, i), l * (i / n) ** 1.1 + r.uniform(0, .03), r.uniform(.15, .5) * (1 - .5 * i / n), r.uniform(-.8, .8)) for i in range(n)])


def kucing(l, f0, vok, amp, serak=.1, nafas=.1, skala=1.2, benih=0): return N(vokal(l, f0, vok, amp, nafas, serak, skala, benih))


def geram(l, f=72, naik=1.25, benih=0):
    """Geraman dari dasar tenggorokan, bergetar kira-kira 23 kali sedetik."""
    n = int(l * SR)
    t = np.arange(n) / SR
    y = kucing(l, [(0, f), (.6, f * naik), (1, f * .9)], [(0, 'o'), (.5, 'a'), (1, 'o')], [(0, 0), (.2, .7), (.75, 1), (1, 0)], .7, .3, 1, benih)
    return N(y * (.55 + .45 * np.sin(PI2 * (23 * t + .6 * np.sin(t * 5)))))


def dengkur(l, benih=0):
    """Dengkuran senang: hembusan pelan yang terputus-putus, keluar lalu masuk."""
    n, r = int(l * SR), acak(('dengkur', benih))
    t = np.arange(n) / SR
    d = np.clip(np.sin(PI2 * 25 * t + .8 * np.sin(PI2 * 1.1 * t)), 0, 1) ** 3
    y = saring(r.normal(size=n), 'bandpass', (110, 640)) * d + .6 * np.sin(PI2 * 50 * t) * d
    return N(y * (.55 + .45 * np.sin(PI2 * 1.15 * t - 1)) * masuk(n, 120) * np.linspace(1, .2, n) ** .5)


def kresek(l, n, benih=0, g=1.):
    """Banyak kartu bergerak sekaligus."""
    r = acak(('kresek', benih))
    return lapis(*[(geser(.07 + .06 * r.random(), i + benih * 40, (1900 * g, 3300 * g)), l * i / n + r.uniform(0, .03), r.uniform(.3, .8), r.uniform(-.7, .7)) for i in range(n)])


def berdetak(l, jeda, benih=0, naik=0.):
    """Roda jam: tik, tak, tik, tak."""
    K, t, i = [], .002, 0
    while t < l - .05: K.append((t, 1 if i % 2 == 0 else .7)); t += jeda * (1 - naik * t / l); i += 1
    return N(N(benturan(GIGI, l, K[::2], .0008, benih, 1.15, 5200)) + .9 * N(benturan(GIGI, l, K[1::2] or K, .0008, benih + 1, .82, 4200)) + .35 * N(benturan(KAYU, l, K, .0012, benih + 2, 2.8, 2600)))


# energi
tiga('energi', -30, *[lambda b=b: ruangi(lapis(*arp(kal, [[79, 84], [81, 86], [84, 88]][b], .055, .7, .01), (zap(.12, 1500 + 200 * b, 2600, b), 0, .1)), .14, .6) for b in range(3)])
tiga('energipenuh', -17.5, lambda: ruangi(lapis((desir(.5, [(0, 260), (1, 3000)], .9, .6, 1.8, 41), 0, .4), *[(zap(.1, 900 * 1.24 ** i, 1300 * 1.24 ** i, i), .05 + i * .075, .13 + .02 * i, -.4 + .16 * i) for i in range(6)], (timpani(48), .5, .7), *arp(vib, [60, 67, 72, 76], .02, .5, .5), *arp(kal, [79, 84, 88, 91, 96], .06, .75, .5), (kilau(.9, 12, 1), .55, .3), (N(hampar([60, 67, 72, 76], .7, 1, 41, 1900, .06, 1)), .5, .35)), .28, 1.4))

# bola Ultimate
tiga('bolamuncul', -21, *[lambda x=x: ruangi(lapis((titik([260, 280, 310, 330, 360, 400][x], .09, 1.5), 0, .7), (N(kulit(110, .3, .8, .7, .03, .1, .1, x, (200, 900))), .03, .5), (vib([60, 64, 67, 69, 72, 76][x], .65), .05, .8), (kal([72, 76, 79, 81, 84, 88][x], .7), .05, .6), (kal([84, 88, 91, 93, 96, 100][x], .5), .14, .22)), .24, 1.1) for x in range(6)])
tiga('bolalangka', -15.5, lambda: ruangi(lapis((desir(.34, [(0, 300), (1, 3400)], .92, .6, 1.9, 42), 0, .4), (timpani(48), .3, .85), (gong(65.4, 3, .7), .3, .45), (N(hampar([60, 64, 67, 71, 76], .9, 1, 42, 2000, .05, 1.3)), .3, .6), *arp(gen, [84, 88, 91, 96, 100, 103], .07, .42, .32), *arp(vib, [72, 79, 84], .07, .4, .32), (kilau(1.4, 18, 2), .4, .3)), .32, 1.8))
tiga('bolasimpan', -24, lambda: ruangi(lapis((desir(.5, [(0, 2600), (1, 420)], .3, .6, 1.6, 43), 0, .55), *arp(kal, [91, 88, 84, 79, 72], .055, .55, .02), (titik(420, .1, -.6), .3, .4)), .24, 1))
tiga('panggung', -17.5, lambda: ruangi(lapis((desir(.7, [(0, 160), (1, 1700)], .8, .7, 1.8, 44), 0, .5), (beduk(56, 1, 1.4), .42, .8), (N(hampar([48, 55, 62, 67], 1, 1, 43, 1500, .4, 1.1)), .15, .75), *arp(vib, [67, 74, 79], .1, .3, .45)), .3, 1.6))
tiga('hitung', -14.5, *[lambda x=x: ruangi(lapis((beduk([62, 66, 72][x], 1, .9), 0, 1), (timpani([48, 50, 52][x]), 0, .6), (vib([72, 74, 76][x], .8), 0, .65), (N(benturan(KAYU, .3, [(.001, 1)], .0014, 45, 3.2 + .4 * x, 4200)), 0, .5), (desir(.55, [(0, 420), (1, 1500 + 500 * x)], .92, .6, 2, 45 + x), .3, .16 + .06 * x)), .22, .9) for x in range(3)])
tiga('rebut', -12, lambda: ruangi(lapis((timpani(48), 0, .9), (beduk(58, 1), 0, .8), (simbal(4), 0, .32), (kuning([(.01, .5, m, .9) for m in (60, 67, 72, 76, 79)], .9), 0, .95), *arp(gen, [84, 91, 96, 103], .04, .4, .01), *[(G('snare', .6, i), .18 + i * .06, .22) for i in range(4)], (desir(.5, [(0, 3600), (1, 900)], .06, .7, 1.5, 48), 0, .3)), .26, 1.2))
tiga('klaim', -17, lambda: ruangi(lapis((desir(.4, [(0, 500), (.7, 2800), (1, 1600)], .6, .55, 1.6, 49), 0, .55), *arp(mar, [67, 72, 76, 79], .06, .55, .08), (taruh(49, .8, .2), .36, .6), (vib(72, .6), .36, .5), *arp(kal, [84, 88, 91], .05, .6, .37)), .24, 1))
tiga('klaimlangka', -14, lambda: ruangi(lapis((desir(.4, [(0, 400), (.8, 3400), (1, 2000)], .7, .6, 1.7, 50), 0, .5), (timpani(43), .34, .8), (kuning([(.02, .7, m, .75) for m in (60, 64, 67, 72)], 1), .33, .65), *arp(gen, [84, 88, 91, 96, 100], .06, .42, .36), (kilau(1.2, 16, 3), .42, .32), (N(hampar([60, 67, 72, 76], .8, 1, 44, 2000, .05, 1.2)), .34, .45)), .3, 1.6))
tiga('lepas', -18.5, lambda: ruangi(lapis((titik(700, .12, -.7), 0, .7), (_per(.45, 420, 190), .03, .35), *arp(mar, [84, 79, 76, 72, 67], .07, .6, .06), (desir(.6, [(0, 1800), (1, 400)], .3, .6, 1.6, 51), .05, .35), (petik(48, .8), .42, .6)), .2, .9))
tiga('sedot', -19, lambda: ruangi(lapis((desir(.62, [(0, 2600), (.5, 900), (1, 3000)], .55, .5, 1.5, 52), 0, .5), *[(zap(.12, 2600 / 1.16 ** i, 900 / 1.1 ** i, 20 + i), .04 + i * .075, .34 - .03 * i, .7 - .22 * i) for i in range(6)], *arp(kal, [76, 79, 84, 88], .05, .5, .46), (N(kulit(90, .4, .8, .6, .04, .12, .1, 52, (160, 900))), .46, .4)), .18, .8))
tiga('ulti', -13.5, lambda: ruangi(lapis((desir(.5, [(0, 220), (1, 3400)], .92, .65, 2, 53), 0, .55), *[(zap(.09, 700 * 1.3 ** i, 1100 * 1.3 ** i, 30 + i), .08 + i * .06, .1 + .03 * i, -.5 + .2 * i) for i in range(6)], (beduk(54, 1, 1.4), .46, 1), (timpani(45), .46, .8), (simbal(5), .46, .26), (kuning([(.02, .8, m, .85) for m in (57, 64, 69, 72)], 1.2), .45, .85), *arp(vib, [69, 76, 81, 88], .05, .4, .48), *arp(gen, [81, 88, 93, 100], .06, .28, .5)), .28, 1.5))
tiga('ultilangka', -11.5, lambda: ruangi(lapis((desir(.7, [(0, 180), (1, 3900)], .94, .7, 2.1, 54), 0, .5), *[(G('dung', .9, i % 4), i * .11, .3 + .1 * i, (-.3, .3)[i % 2]) for i in range(6)], (beduk(48, 1, 1.6), .68, 1), (gong(65.4, 3.6, .9), .68, .6), (simbal(6), .68, .32), (kuning([(.02, 1.2, m, .9) for m in (48, 60, 64, 67, 72, 76)], 1.6), .67, .95), (N(hampar([60, 64, 67, 72, 79], 1.4, 1, 45, 2100, .06, 1.4)), .68, .5), *arp(gen, [84, 88, 91, 96, 100, 103, 108], .065, .36, .72), (kilau(1.6, 22, 4), .8, .3)), .32, 2))
tiga('kabul', -14, lambda: ruangi(lapis(*[(nil(m, .6, i), i * .042, .42 + .02 * i, -.7 + 1.4 * i / 14) for i, m in enumerate([48, 52, 55, 60, 64, 67, 72, 76, 79, 84, 86, 88, 91, 93, 96])], (N(hampar([60, 64, 67, 72, 76], 1.6, 1, 46, 2200, .5, 1.5)), .3, .75), (timpani(48), .66, .5), *arp(gen, [84, 91, 96, 100, 103, 108], .08, .4, .66), (kilau(1.7, 24, 5), .7, .36), (N(tiup([(.02, .22, 79, .5), (.26, .22, 84, .6), (.5, .9, 88, .7)], 1.7, 'suling')), .66, .32)), .34, 2))

# Oyen
tiga('oyenkesal', -18.5, lambda: ruangi(lapis((kucing(.5, [(0, 420), (.2, 640), (.6, 560), (1, 300)], [(0, 'i'), (.25, 'e'), (.7, 'a'), (1, 'o')], [(0, 0), (.1, 1), (.6, .9), (1, 0)], .42, .16, 1.2, 61), 0, 1), (N(derau(.34, 1800, 5200, .1, .7, 40, 61)), .42, .3), (G('dung', .8, 2), .02, .3)), .13, .5),
     lambda: ruangi(lapis((kucing(.24, [(0, 520), (.4, 700), (1, 420)], [(0, 'e'), (1, 'a')], [(0, 0), (.15, 1), (.6, .8), (1, 0)], .4, .15, 1.2, 62), 0, .8), (kucing(.36, [(0, 460), (.3, 600), (1, 260)], [(0, 'a'), (.6, 'e'), (1, 'u')], [(0, 0), (.12, 1), (.6, .8), (1, 0)], .5, .16, 1.15, 63), .26, 1)), .13, .5))
tiga('oyensenang', -20.5, lambda: ruangi(lapis((kucing(.26, [(0, 420), (.5, 620), (1, 760)], [(0, 'u'), (.5, 'e'), (1, 'i')], [(0, 0), (.2, 1), (.7, .8), (1, 0)], .12, .06, 1.22, 64), 0, .8), (dengkur(1.5, 1), .2, .75), *arp(kal, [84, 88, 91], .09, .3, .2)), .16, .8),
     lambda: ruangi(lapis((dengkur(1.6, 2), 0, .8), (kucing(.42, [(0, 560), (.3, 700), (1, 470)], [(0, 'i'), (.4, 'e'), (1, 'u')], [(0, 0), (.2, .9), (.6, 1), (1, 0)], .05, .06, 1.22, 65), .5, .6), *arp(kal, [79, 84, 88], .09, .3, .3)), .16, .8))
tiga('oyengeram', -19, lambda: ruangi(lapis((geram(1.1, 78, 1.3, 1), 0, 1), (N(hampar([45, 46], .8, 1, 47, 900, .2, .4)), 0, .22)), .14, .6))
tiga('oyenpenuh', -15, lambda: ruangi(lapis((geram(1.3, 84, 1.6, 2), 0, .9), *[(beduk(60, .9, .5), .1 + i * .3, .5 + .12 * i) for i in range(4)], (desir(1.2, [(0, 200), (1, 1900)], .95, .6, 2, 55), 0, .3), (kucing(.42, [(0, 380), (.3, 720), (1, 420)], [(0, 'e'), (.4, 'a'), (1, 'o')], [(0, 0), (.12, 1), (.6, .8), (1, 0)], .5, .16, 1.15, 66), 1.05, .8)), .18, .9))
tiga('oyenamuk', -11.5, lambda: ruangi(lapis((geram(.8, 88, 1.8, 3), 0, .7), (desir(.72, [(0, 180), (1, 2600)], .96, .7, 2, 56), 0, .4), (kucing(1.15, [(0, 330), (.14, 760), (.45, 880), (.8, 700), (1, 340)], [(0, 'e'), (.15, 'a'), (.6, 'a'), (.85, 'o'), (1, 'u')], [(0, 0), (.08, 1), (.7, 1), (1, 0)], .62, .2, 1.1, 67), .62, 1), (kucing(1.05, [(0, 240), (.14, 560), (.5, 640), (1, 250)], [(0, 'e'), (.2, 'a'), (.8, 'o'), (1, 'u')], [(0, 0), (.1, 1), (.7, .9), (1, 0)], .7, .2, .92, 68), .64, .45), (beduk(46, 1, 1.5), .66, 1), (timpani(41), .66, .7), (simbal(7), .66, .25), (kuning([(.02, .8, m, .85) for m in (41, 47, 53)], 1.1), .65, .6)), .22, 1.3))
tiga('amukjudul', -17.5, lambda: ruangi(lapis((G('dung', .9, 1), 0, .7), (G('dung', .9, 3), .1, .8), (kuning([(.02, .12, 60, .8), (.16, .34, 66, .85)], .7), .08, .6), (kuning([(.02, .12, 55, .7), (.16, .34, 60, .75)], .7), .08, .4), (N(benturan(LOGAM, .6, [(.001, 1)], .0012, 57, 1.7, 5000)), .22, .25)), .2, .8))
tiga('oyennguap', -17, lambda: ruangi(lapis((kucing(1.5, [(0, 360), (.25, 620), (.55, 560), (1, 190)], [(0, 'i'), (.2, 'a'), (.6, 'a'), (.85, 'o'), (1, 'u')], [(0, 0), (.25, .8), (.5, 1), (.8, .5), (1, 0)], .06, .3, 1.15, 69), 0, 1), (N(np.resize(derau(.5, 500, 2400, .3, .6, 180, 57), int(.5 * SR))), 1.05, .2), *[(petik(m, .8), 1.62 + i * .17, .6) for i, m in enumerate((60, 56, 52))], (_per(.4, 300, 140), 2.14, .3), (kal(48, .7), 2.14, .3)), .15, .7))
_pst = lambda l, b: N(derau(l, 2100, 5000, l / 2.2, .8, 14, b)) * np.concatenate([np.linspace(.3, 1, int(l * SR) // 2), np.linspace(1, .2, int(l * SR) - int(l * SR) // 2)])
tiga('bisik', -21, lambda: ruangi(lapis((_pst(.13, 1), 0, .5, -.3), (_pst(.2, 2), .17, .6, -.3), *arp(kal, [84, 91], .1, .5, .42), (vib(79, .4), .42, .25), (kucing(.16, [(0, 520), (1, 640)], [(0, 'u'), (1, 'i')], [(0, 0), (.3, 1), (1, 0)], .1, .5, 1.25, 70), .62, .2)), .2, .9))

# bunyi khas tiap amukan
tiga('amukcakar', -15.5, lambda: ruangi(lapis(*[(N(benturan(KARTU, .2, [(i * .011 + .001, 1) for i in range(9)], .002, k, 1.1, 5600)) * .8 + .5 * N(desir(.2, [(0, 3400), (1, 1500)], .2, .5, 1.3, 60 + k)), .02 + k * .17, .9, (-.4, .4, 0)[k]) for k in range(3)], (kucing(.4, [(0, 420), (.2, 700), (1, 380)], [(0, 'e'), (.4, 'a'), (1, 'a')], [(0, 0), (.1, 1), (.6, .8), (1, 0)], .6, .2, 1.15, 71), .1, .6), (G('dung', .9, 1), .36, .6)), .14, .6))
tiga('amukekor', -16.5, lambda: ruangi(lapis(*[(desir(.34, [(0, 400), (.5, 1900), (1, 500)], .5, .5, 1.5, 63 + k), k * .3, .8, (-.7, .7, -.7)[k]) for k in range(3)], (N(benturan(KAYU, .4, [(.001, 1), (.09, .5), (.15, .3)], .002, 64, 1.6, 3600)), .32, .7), *arp(mar, [76, 72, 69, 64, 60], .1, .55, .34)), .16, .7))
tiga('amukbongkar', -16, lambda: ruangi(lapis((kresek(.7, 12, 1), 0, .8), (taruh(65, .9), .1, .6), (taruh(66, 1), .34, .6), (jepret(65), .72, .9), *arp(gen, [84, 91], .08, .4, .74), (vib(72, .6), .74, .4)), .16, .8))
tiga('amukzoom', -15.5, lambda: ruangi(lapis((_per(.5, 150, 520), 0, .6), *[(G('bongo', .8, i % 2), .1 + i * .055, .4 + .03 * i, -.6 + .15 * i) for i in range(9)], (desir(.8, [(0, 300), (.6, 3300), (1, 900)], .7, .5, 1.8, 67), .1, .75), (beduk(74, .9, .5), .74, .7), (kucing(.3, [(0, 520), (.5, 860), (1, 700)], [(0, 'i'), (1, 'a')], [(0, 0), (.15, 1), (.7, .7), (1, 0)], .1, .1, 1.22, 72), .5, .4)), .14, .6))
tiga('amukrezeki', -16.5, lambda: ruangi(lapis(*[(N(benturan(KEPING, .3, [(.001, 1)], .0008, i, 1 + .06 * i, 5600)), i * .06, .3, -.5 + .1 * i) for i in range(9)], *arp(kal, [72, 76, 79, 84, 88, 91], .07, .6, .1), (vib(76, .6), .5, .4), (jepret(68), .54, .6), (jepret(69), .66, .6), (kilau(.8, 10, 6), .5, .25)), .24, 1.1))
tiga('amukbisik', -20, lambda: ruangi(lapis((_pst(.13, 3), 0, .7, .3), (_pst(.13, 4), .2, .7, .3), (_pst(.26, 5), .4, .8, .3), *[(petik(m, .6), .2 + i * .2, .5) for i, m in enumerate((52, 55, 57, 60))]), .18, .8))
tiga('amukklepto', -16.5, lambda: ruangi(lapis(*[(petik(m, .75), i * .15, .7, -.4 + .16 * i) for i, m in enumerate((45, 48, 51, 52, 56))], *[(G('jentik', .7, i), .075 + i * .15, .25) for i in range(5)], (geser(.14, 70), .74, .8), (jepret(70), .86, .8), (kucing(.3, [(0, 420), (.3, 520), (.6, 430), (1, 540)], [(0, 'e'), (1, 'i')], [(0, 0), (.2, 1), (.7, .8), (1, 0)], .2, .15, 1.2, 73), .92, .5), (_per(.3, 240, 480), .86, .22)), .15, .7))


def _pusar(l, benih=0):
    """Angin yang berputar mengitari pendengarnya, makin cepat lalu reda."""
    n = int(l * SR)
    u = np.linspace(0, 1, n)
    x = desir(l, [(0, 260), (.35, 1100), (.6, 1700), (1, 380)], .5, .55, 1.3, benih)
    p = np.sin(PI2 * np.cumsum(1.4 + 3.4 * np.sin(np.pi * u)) / SR)
    return x[:, None] * (.65 + .35 * np.abs(p))[:, None] * np.stack([np.cos((p * .85 + 1) * np.pi / 4), np.sin((p * .85 + 1) * np.pi / 4)], 1) * 1.414


tiga('amuktornado', -14.5, lambda: ruangi(lapis((_pusar(2.6, 71), 0, 1), (kresek(1.8, 26, 2, 1.1), .35, .42), (kucing(.9, [(0, 420), (.3, 700), (.6, 480), (.8, 720), (1, 400)], [(0, 'i'), (.4, 'a'), (1, 'o')], [(0, 0), (.2, .7), (.7, 1), (1, 0)], .2, .15, 1.2, 74), .9, .22), (beduk(62, .8, .8), .1, .4)), .18, 1))
tiga('amukkasih', -17, lambda: ruangi(lapis((dengkur(1.7, 3), 0, .5), *arp(kal, [72, 76, 79, 84, 88], .12, .6, .1), *arp(vib, [60, 64, 67, 71], .12, .45, .1), (N(hampar([60, 64, 67, 71], 1.2, 1, 48, 1700, .3, 1.1)), .1, .5), (kucing(.36, [(0, 480), (.5, 640), (1, 560)], [(0, 'u'), (.5, 'e'), (1, 'i')], [(0, 0), (.2, 1), (.7, .8), (1, 0)], .05, .06, 1.24, 75), .75, .5), *[(zap(.1, 1400 * 1.2 ** i, 2000 * 1.2 ** i, 40 + i), .9 + i * .07, .1) for i in range(4)]), .26, 1.3))
tiga('amukreset', -12.5, lambda: ruangi(lapis((desir(.8, [(0, 200), (1, 3400)], .94, .7, 2, 73), 0, .45), (kresek(1.1, 24, 3), .05, .5), (beduk(46, 1, 1.6), .84, 1), (timpani(36), .84, .7), (simbal(8), .84, .3), (kuning([(.02, .9, m, .85) for m in (48, 54, 60, 63)], 1.2), .83, .65), (kresek(.9, 18, 4, 1.15), 1, .4), *arp(mar, [84, 79, 76, 72, 67, 64, 60], .08, .4, 1)), .24, 1.5))

# Putar Balik Waktu: pestanya berhenti, semuanya berjalan mundur, lalu jamnya berdetak lagi
tiga('waktuhenti', -12, lambda: ruangi(lapis((N(np.sin(PI2 * np.cumsum(np.geomspace(620, 34, int(.62 * SR))) / SR) * np.linspace(1, .2, int(.62 * SR))) * .7 + .6 * N(desir(.62, [(0, 2900), (1, 160)], .05, .6, 1.2, 74)), 0, .9), (N(benturan(LOGAM, 2, [(.001, 1)], .002, 74, .62, 3600)), .5, .8), (beduk(40, 1, 1.8), .5, 1), (gong(49, 3.4, .9), .5, .6), (vib(60, .6), .5, .35), (vib(66, .6), .5, .3)), .34, 2))


def _mundur():
    w = E['win'][1][0]()[int(.5 * SR):int(4.6 * SR)][::-1]  # fanfare kemenangannya sendiri, diputar terbalik dan makin cepat
    n = int(2.9 * SR)
    u = np.linspace(0, 1, n)
    k = np.cumsum(.7 + 1.5 * u ** 1.2)
    k = k / k[-1] * (len(w) - 2)
    x = np.stack([np.interp(k, np.arange(len(w)), w[:, c]) for c in (0, 1)], 1)
    x = saring(x, 'lowpass', 3400) * (np.clip(u / .06, 0, 1) * np.clip((1 - u) / .08, 0, 1))[:, None]
    return lapis((N(x), 0, .8), (berdetak(2.9, .22, 75, .72), 0, .55), (desir(2.9, [(0, 300), (1, 3200)], .95, .7, 1.7, 75), 0, .4), (N(hampar([48, 54, 60, 66], 2.2, 1, 49, 1300, 1, .6)), 0, .4))


tiga('waktumundur', -13.5, lambda: ruangi(_mundur(), .2, 1.1))
tiga('waktulanjut', -15.5, lambda: ruangi(lapis((beduk(56, 1, 1.2), 0, .9), (simbal(9), 0, .2), (berdetak(1, .25, 76), .12, .45), *arp(vib, [60, 67, 72, 76], .03, .55), *arp(gen, [84, 88, 91], .07, .34, .04), (desir(.7, [(0, 3000), (1, 500)], .05, .7, 1.5, 76), 0, .4), (N(hampar([60, 64, 67], .8, 1, 50, 1800, .05, 1)), 0, .45)), .28, 1.4))


def rapikan(x, ke):
    x = saring(x, 'highpass', 38)
    x = rak(x, 6500, -2.5)
    b = saring(x, 'lowpass', 170)
    q = np.abs(b).max() + 1e-9
    x = x + .5 * q * saring(np.abs(np.tanh(2.2 * b / q)), 'bandpass', (210, 900))  # bayangan nada rendahnya, supaya dentum tetap terasa di speaker HP
    p = maximum_filter1d(np.abs(x).max(1), 480)
    A = np.nonzero(p > p.max() * .0035)[0]
    x = ujung(x[:min(len(x), A[-1] + 480)].copy(), 30)
    z = rak(saring(np.pad(x, ((0, SR // 4), (0, 0))), 'highpass', 60), 1700, 4)
    g = db(ke) / np.sqrt(uniform_filter1d((z ** 2).mean(1), int(.12 * SR)).max())
    y = x * g
    q = maximum_filter1d(np.abs(y).max(1), int(.004 * SR))
    return y * uniform_filter1d(np.minimum(1, db(-1.5) / np.maximum(q, 1e-9)), int(.003 * SR))[:, None]


if __name__ == '__main__':
    ke, catat = sys.argv[1], {}
    for n in [n for a in sys.argv[2:] for n in (sorted(TIGA) if a == 'tiga' else [a])] or E:
        k, F = E[n]
        for i, f in enumerate(F):
            y = rapikan(f(), k)
            lebar = 10 * np.log10(((y[:, 0] - y[:, 1]) ** 2).mean() / ((y.sum(1)) ** 2).mean() + 1e-9)
            y.astype('<f4').tofile(f'{ke}/{n}.{i}.f32')
            P, Fq = np.abs(np.fft.rfft(y.mean(1), 1 << 18)) ** 2, np.fft.rfftfreq(1 << 18, 1 / SR)
            catat[f'{n}.{i}'] = [round(len(y) / SR, 2), round(20 * np.log10(np.abs(y).max()), 1), int((P * Fq).sum() / P.sum()), round(lebar)]
    print(json.dumps(catat))
