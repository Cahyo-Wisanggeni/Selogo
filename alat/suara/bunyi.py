"""Alat musik, bunyi benda, ruang, dan penyelesaian akhir untuk suara SELOGO.
Semuanya dihitung dari rumus getaran senar, bilah, kulit, dan udara. Tidak ada rekaman yang dipakai."""
import numpy as np
from zlib import crc32
from functools import lru_cache
from scipy.signal import butter, sosfilt, fftconvolve, lfilter, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR = 48000
PI2 = 2 * np.pi
HURUF = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
db = lambda x: 10 ** (x / 20)


def nada(s):
    """'C#5' menjadi nomor nada 73."""
    return 12 * (int(s[-1]) + 1) + HURUF[s[0]] + {'#': 1, 'b': -1}.get(s[1] if len(s) > 2 else '', 0)


def acak(benih):
    return np.random.default_rng(benih if isinstance(benih, int) else crc32(repr(benih).encode()))  # selalu sama tiap dijalankan


def saring(x, tipe, f, o=2):
    return sosfilt(butter(o, np.atleast_1d(np.minimum(np.array(f, float), SR * .47)) / (SR / 2) if tipe == 'bandpass' else min(f, SR * .47) / (SR / 2), tipe, output='sos'), x, axis=0)


def rak(x, f, g, tinggi=True):
    """Tapis rak: menaikkan atau menurunkan nada di atas (tinggi) atau di bawah f sebesar g dB."""
    A, w = 10 ** (g / 40), PI2 * f / SR
    c, al, s = np.cos(w), np.sin(w) / 2 * np.sqrt(2), 1 if tinggi else -1
    q = 2 * np.sqrt(A) * al
    b = [A * ((A + 1) + s * (A - 1) * c + q), -2 * s * A * ((A - 1) + s * (A + 1) * c), A * ((A + 1) + s * (A - 1) * c - q)]
    a = [(A + 1) - s * (A - 1) * c + q, 2 * s * ((A - 1) - s * (A + 1) * c), (A + 1) - s * (A - 1) * c - q]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def puncak(x, f, g, q=1.):
    """Tapis lonceng di sekitar f."""
    A, w = 10 ** (g / 40), PI2 * f / SR
    al, c = np.sin(w) / (2 * q), np.cos(w)
    a0 = 1 + al / A
    return lfilter(np.array([1 + al * A, -2 * c, 1 - al * A]) / a0, np.array([1, -2 * c / a0, (1 - al / A) / a0]), x, axis=0)


def masuk(n, ms):
    """Tepi masuk yang halus, supaya awal nadanya tidak meletik."""
    e, k = np.ones(n), min(n, max(2, int(ms * SR / 1000)))
    e[:k] = .5 - .5 * np.cos(np.pi * np.arange(k) / k)
    return e


def ujung(x, ms=25):
    k = min(len(x), int(ms * SR / 1000))
    x[-k:] *= (np.linspace(1, 0, k) ** 2).reshape((-1,) + (1,) * (x.ndim - 1))
    return x


# ---------- badan alat musik: ruang bunyi kayu yang ikut bergetar ----------
BADAN = {
    'gitar': (.62, [(98, .9, .075), (201, .85, .055), (262, .4, .04), (394, .36, .032), (522, .26, .026), (718, .2, .02), (985, .15, .015), (1420, .1, .011), (2150, .06, .008)]),
    'uke': (.6, [(226, .8, .05), (402, .75, .036), (531, .4, .028), (790, .32, .022), (1130, .22, .016), (1720, .14, .012), (2600, .08, .008)]),
    'selo': (.6, [(92, 1., .09), (176, .9, .07), (228, .5, .05), (372, .4, .036), (580, .22, .024), (900, .12, .016)]),
}


@lru_cache(None)
def _badan(n):
    kering, M = BADAN[n]
    t = np.arange(int(.35 * SR)) / SR
    r = acak(n)
    y = sum(a * 5 / (d * SR) * np.sin(PI2 * f * t + r.uniform(0, .6)) * np.exp(-t * 2.2 / d) for f, a, d in M)  # penguatan tiap getaran kayunya terukur, jadi tidak ada nada yang menonjol sendiri
    y[0] += kering
    return y


def senar(f, lama, v=.7, p=.21, t60=2.6, redam=2300, gelap=2600, B=5e-5, jari=.35, badan='gitar', benih=0):
    """Senar petik: tiap nada tambahannya meredup sendiri. p = letak petikan, gelap = kelembutan jari."""
    n, r = int(lama * SR), acak((round(f * 10), benih, badan))
    y, t = np.zeros(n), np.arange(n) / SR
    k = np.arange(1, int(min(64, 10500 / f)) + 1)
    fk = f * k * np.sqrt(1 + B * k * k)
    a = np.abs(np.sin(np.pi * k * (p + r.uniform(-.015, .015)))) / k ** .82 * np.exp(-fk / (gelap * (.42 + .8 * v)))
    s = 6.91 / t60 * (1 + (fk / redam) ** 1.35)
    for ak, fq, sk in zip(a, fk, s):
        if ak < 1e-4: continue
        m = min(n, int(8.5 / (sk * .4) * SR))
        q, e = t[:m], np.exp(-sk * t[:m])
        y[:m] += ak * (.74 * e * np.sin(PI2 * fq * q + r.uniform(-.4, .4)) + .3 * e ** .4 * np.sin(PI2 * fq * 1.0005 * q + r.uniform(0, PI2)))
    m = int(.02 * SR)
    c = saring(r.normal(size=m) * np.exp(-np.arange(m) / SR / .0032), 'bandpass', (300, 2600))
    y *= masuk(n, 1.1)
    y[:m] += c * jari * v * .9
    if badan: y = fftconvolve(y, _badan(badan))[:n]
    return ujung(y, 40)


def bilah(f, lama, bagian, v=.7, keras=.5, ketuk=.25, benih=0):
    """Bilah atau logam yang dipukul. bagian: [kali nada dasar, kuat, lama redup]."""
    n, r = int(lama * SR), acak((round(f * 10), benih, len(bagian)))
    y, t = np.zeros(n), np.arange(n) / SR
    for x, a, d in bagian:
        if f * x > 13000: continue
        a *= np.exp(-max(0, x - 1) * (1 - v) * keras) * r.uniform(.88, 1.1)
        y += a * np.sin(PI2 * f * x * t + r.uniform(0, .5)) * np.exp(-t * 6.91 / (d * r.uniform(.94, 1.06)))
    m = min(n, int(.03 * SR))
    y *= masuk(n, .9)
    y[:m] += ketuk * v * saring(r.normal(size=m) * np.exp(-np.arange(m) / SR / .004), 'bandpass', (350, 3200))
    return ujung(y)


MARIMBA = [(1, 1, .95), (3.93, .22, .26), (9.4, .06, .09), (1.003, .25, .7)]
KALIMBA = [(1, 1, 1.5), (2.004, .06, .5), (5.42, .16, .22), (8.9, .05, .1)]
VIBRA = [(1, 1, 3.2), (3.99, .2, 1.1), (10.1, .05, .3)]
GENTA = [(1, 1, 1.9), (2.76, .3, .9), (5.4, .13, .42), (8.9, .05, .2)]
BONANG = [(1, 1, 1.5), (1.52, .22, .7), (2.44, .2, .5), (3.42, .1, .3), (4.6, .05, .2)]
SARON = [(1, 1, 2.1), (1.005, .5, 2.3), (2.71, .26, .8), (5.18, .1, .3)]


def gong(f=65, lama=7, v=.7, benih=1):
    n, r = int(lama * SR), acak(benih)
    t, y = np.arange(n) / SR, 0
    for x, a, d in [(1, 1, 6), (1.013, .8, 6.4), (1.49, .32, 3), (1.98, .42, 3.2), (2.02, .3, 3), (2.6, .2, 2.1), (3.12, .15, 1.6), (4.2, .1, 1.1), (5.5, .06, .8)]:
        y = y + a * np.sin(PI2 * f * x * t + r.uniform(0, 6)) * np.exp(-t * 6.91 / d) * (1 - np.exp(-t / (.012 + .03 * (x > 1.6))))
    return ujung(y * v, 400)


def rhodes(f, lama, v=.7, benih=0):
    n = int(lama * SR)
    t, w = np.arange(n) / SR, PI2 * f
    d = 1.9 * (220 / f) ** .35
    i = (1.5 * v ** 1.4) * np.exp(-t * 3.4) + .16
    y = np.sin(w * t + i * np.sin(w * t)) * np.exp(-t / d) + .3 * np.sin(2 * w * t) * np.exp(-t / d * 2.4) * v
    y += .1 * v * np.sin(w * 7.02 * t) * np.exp(-t * 16) * (f < 900)
    return ujung(y * masuk(n, 1.6), 60)


# ---------- alat yang nadanya menyambung: satu kalimat dihitung sekaligus ----------
def _jalur(N, n, luncur, getar, laju, telat, serang, r):
    """N: [(mulai, lama, nada, kuat)] dalam detik. Hasil: fase, kuat, dan awal tiap nada."""
    f, a, g = np.zeros(n), np.zeros(n), np.zeros(n)
    N = sorted(N)
    f[:] = N[0][2]
    for i, (t, l, m, v) in enumerate(N):
        i0, i1 = int(t * SR), min(n, int((t + l) * SR))
        f[i0:] = m
        a[i0:i1] = v
        sambung = i and t - (N[i - 1][0] + N[i - 1][1]) < .03
        if sambung: a[i0:min(n, i0 + int(.016 * SR))] *= .62
        else: f[i0:min(n, i0 + int(.035 * SR))] -= .55
        q = np.arange(i1 - i0) / SR
        g[i0:i1] = np.clip((q - telat) / .28, 0, 1)
    h = lambda x, ms: lfilter([1 - np.exp(-1000 / ms / SR)], [1, -np.exp(-1000 / ms / SR)], x)
    f0 = N[0][2]
    f = h(h(f - f0, luncur), luncur) + f0
    a = h(h(a, serang), serang)
    q = np.arange(n) / SR
    goyang = lfilter([.0004], [1, -.9996], r.normal(size=n)) * 1.4
    f = f + getar / 100 * h(g, 40) * np.sin(PI2 * np.cumsum(laju * (1 + .06 * np.sin(q * 1.7))) / SR) + goyang * .02
    return PI2 * np.cumsum(hz(f)) / SR, a, h(g, 40), N


def _awal(N, n, r, lo, hi, d, k):
    y = np.zeros(n)
    m = int(.09 * SR)
    for t, l, _, v in N:
        i = int(t * SR)
        if i + m < n: y[i:i + m] += r.normal(size=m) * np.exp(-np.arange(m) / SR / d) * v * k
    return saring(y, 'bandpass', (lo, hi))


def tiup(N, lama, jenis='suling', benih=3):
    """suling, siul, akordeon, terompet (bersumbat), atau kuningan (terbuka)."""
    n, r = int(lama * SR), acak((jenis, benih))
    if jenis in ('suling', 'siul'):
        s = jenis == 'siul'
        ph, a, g, N = _jalur(N, n, 17 if s else 8, 22 if s else 16, 5.4 if s else 5.1, .2, 15 if s else 13, r)
        nafas = lfilter([.02], [1, -.98], r.normal(size=n)) * 3.2
        a2 = a * (1 + .1 * g * np.sin(PI2 * 5.1 * np.arange(n) / SR + 1))
        H = [1, .05, .03] if s else [1, .3, .13, .05, .025]
        y = sum(h * a2 * (a if i else 1) * np.sin((i + 1) * ph) for i, h in enumerate(H))
        y += a * nafas * (np.cos(ph) * (.32 if s else .26) + np.cos(2 * ph) * .1)
        y += saring(r.normal(size=n), 'bandpass', (1400, 5200)) * a * (.028 if s else .035)
        return y * .8 + _awal(N, n, r, 1300, 4200, .018, .05 if s else .16)
    if jenis == 'akordeon':
        y = 0
        for c in (-5, 4):
            ph, a, g, _ = _jalur([(t, l, m + c / 100, v) for t, l, m, v in N], n, 3, 3, 5.2, .3, 14, acak((benih, c)))
            f = np.gradient(ph) * SR / PI2
            for h in range(1, 17): y = y + a * h ** -.95 * np.exp(-(h * f / 3400)) * (1 + .9 * np.exp(-((h * f - 850) / 420) ** 2)) * np.sin(h * ph + h * h * .7) * (h * f < 9000)
        q = np.arange(n) / SR
        return y * (1 + .07 * np.sin(PI2 * .31 * q)) * .5
    y = 0
    for o, (c, tl) in enumerate([(0, 0)] if jenis == 'terompet' else [(-4, .004), (5, .011), (0, 0)]):
        ph, a, g, _ = _jalur([(t + tl, l, m + c / 100, v) for t, l, m, v in N], n, 5, 11, 5.3, .26, 9, acak((benih, o)))
        f = np.gradient(ph) * SR / PI2
        cerah = (620 + 2100 * a ** 1.6) if jenis == 'terompet' else (520 + 2500 * a ** 1.5)
        for h in range(1, 20):
            w = h ** -.45 * np.exp(-h * f / cerah)
            if jenis == 'terompet': w = w * (.35 + 1.5 * np.exp(-((h * f - 1250) / 520) ** 2))
            y = y + a * w * np.sin(h * ph + h * .9) * (h * f < 10000)
    return y * (.62 if jenis == 'terompet' else .42) + _awal(N, n, r, 700, 2600, .012, .05)


def hampar(M, lama, v=.6, benih=0, gelap=1500, serang=.5, lepas=.7):
    """Gesekan lembut yang mengisi latar, kiri dan kanan sedikit berbeda."""
    n, sr = int((lama + lepas) * SR), SR // 4  # isinya di bawah 4,2 kHz, jadi cukup dihitung seperempatnya
    t = np.arange(n // 4 + 8) / sr
    y = np.zeros((len(t), 2))
    for m in M:
        for c in (0, 1):
            for j in range(3):
                r = acak((m, c, j, benih))
                f = hz(m + r.uniform(-.07, .07))
                ph = PI2 * f * t + .012 * f / 5 * np.sin(PI2 * r.uniform(4.6, 5.6) * t + r.uniform(0, 6)) + r.uniform(0, 6)
                for h in range(1, int(min(14, 4200 / f)) + 1): y[:, c] += h ** -1.15 * np.exp(-h * f / gelap) * np.sin(h * ph + r.uniform(0, 6))
    e = np.clip(t / serang, 0, 1) ** 1.4 * np.clip((lama + lepas - t) / lepas, 0, 1) ** 1.4
    return resample_poly(y * e[:, None], 4, 1)[:n] * v * .16 / max(1, len(M)) ** .5


# ---------- kulit, kayu kecil, dan yang dikocok ----------
def kulit(f, lama, v=.8, tekuk=.3, td=.035, redup=.28, telapak=.4, benih=0, warna=(180, 1500)):
    n, r = int(lama * SR), acak((round(f), benih, int(v * 9)))
    t, y = np.arange(n) / SR, 0
    ph = PI2 * np.cumsum(f * (1 + tekuk * v * np.exp(-t / td))) / SR
    for x, a, d in [(1, 1, 1), (1.59, .42, .5), (2.14, .24, .36), (2.3, .16, .3), (2.65, .12, .25), (2.92, .1, .2)]:
        y = y + a * r.uniform(.85, 1.15) * np.sin(x * ph + r.uniform(0, 1)) * np.exp(-t * 6.91 / (redup * d * 2.4))
    b = saring(r.normal(size=n) * np.exp(-t / .009), 'bandpass', warna)
    return ujung((y * masuk(n, 1.2) + b * telapak * 1.6) * v)


def derau(lama, lo, hi, d, v=.8, naik=1.5, benih=0, kasar=0):
    n, r = int(lama * SR), acak((lo, hi, benih, 'd'))
    t, x = np.arange(n) / SR, r.normal(size=n)
    if kasar: x = x * (r.random(n) < kasar) * (1 / kasar) ** .5
    return ujung(saring(x * np.exp(-t / d) * masuk(n, naik), 'bandpass', (lo, hi)) * v)


GENDANG = {
    'kick': lambda v, b: kulit(56, .42, v, 1.5, .022, .2, .22, b, (250, 1800)),
    'dung': lambda v, b: kulit(82, .6, v, .34, .05, .34, .4, b),
    'det': lambda v, b: kulit(196, .34, v, -.2, .06, .16, .4, b, (300, 1900)),
    'tak': lambda v, b: kulit(410, .2, v, .06, .02, .07, 1.1, b, (900, 4200)),
    'bongo': lambda v, b: kulit(330 if b % 2 else 262, .3, v, .1, .03, .12, .6, b, (500, 2600)),
    'snare': lambda v, b: kulit(188, .26, v * .55, .2, .02, .1, .5, b) + np.resize(derau(.26, 900, 6200, .06, v * .75, 1, b), int(.26 * SR)),
    'sapu': lambda v, b: derau(.32, 1100, 5600, .085, v * .55, 14, b),
    'usap': lambda v, b: derau(.42, 900, 4600, .3, v * .28, 130, b),
    'rim': lambda v, b: bilah(820, .16, [(1, 1, .07), (2.18, .6, .045), (3.9, .25, .03)], v, .3, .5, b) * .8,
    'hat': lambda v, b: derau(.1, 5200, 11000, .016, v * .42, 1, b),
    'hatbuka': lambda v, b: derau(.38, 4800, 10500, .11, v * .36, 1, b),
    'kocok': lambda v, b: derau(.13, 3300, 8200, .024, v * .5, 17, b, .25),
    'kerincing': lambda v, b: derau(.22, 5200, 10500, .05, v * .3, 3, b, .2) + bilah(5200, .22, [(1, .05, .2), (1.27, .05, .16), (1.61, .04, .12)], v, 0, 0, b),
    'tepuk': lambda v, b: sum(np.pad(derau(.26, 650, 3600, d, v * .5, .6, b * 7 + i), (int(o * SR), 0))[:int(.26 * SR)] for i, (o, d) in enumerate([(0, .008), (.0105, .009), (.0215, .05)])),
    'jentik': lambda v, b: derau(.12, 1300, 3900, .012, v * .9, .5, b) + np.resize(bilah(1650, .12, [(1, .4, .05)], v, 0, 0, b), int(.12 * SR)),
    'segitiga': lambda v, b: bilah(4100, 1.1, [(1, .3, 1.2), (1.48, .2, .9), (2.1, .12, .6)], v, 0, .02, b) * .5,
    'simbal': lambda v, b: np.stack([derau(2.4, 2600, 9500, .5, v * .3, 5, b + c * 50) for c in (0, 1)], 1),
}


@lru_cache(3000)
def ketuk(n, v, b):
    return GENDANG[n](v, b)


# ---------- ruang dan campuran ----------
@lru_cache(None)
def gaung(t60=1.1, jeda=.014, gelap=4200, benih=5):
    n = int(t60 * 1.25 * SR)
    t, r, o = np.arange(n) / SR, acak(benih), np.zeros((n, 2))
    for c in (0, 1):
        x = r.normal(size=n)
        for lo, hi, k, a in [(90, 450, 1.05, .8), (450, 1800, 1., 1), (1800, gelap, .62, .8)]:
            o[:, c] += a * saring(x, 'bandpass', (lo, hi)) * np.exp(-t * 6.91 / (t60 * k))
        o[:, c] *= np.clip((t - jeda) / .02, 0, 1)
        for _ in range(9):
            i = int(r.uniform(.006, .05) * SR)
            o[i, c] += r.uniform(-1, 1) * .9 * (1 - i / SR / .07)
    return o / np.sqrt((o ** 2).sum(0).mean())


class Meja:
    """Meja campur: taruh bunyi di jalur, beri letak kiri-kanan dan gaung, lalu jadikan satu."""
    def __init__(s, lama, ekor=5.):
        s.lama, s.n, s.J = lama, int(round(lama * SR)), {}
        s.m = s.n + int(ekor * SR)

    def jalur(s, n, pan=0., basah=.1, db_=0., olah=None):
        s.J[n] = dict(x=np.zeros((s.m, 2)), pan=pan, basah=basah, g=db(db_), olah=olah)
        return n

    def taruh(s, n, x, t, g=1., pan=None):
        j = s.J[n]
        i = int(round(t * SR))
        if i < 0: x, i = x[-i:], 0
        k = min(len(x), s.m - i)
        if k <= 0: return
        if x.ndim == 1:
            p = (np.clip(j['pan'] if pan is None else pan, -1, 1) + 1) * np.pi / 4
            x = x[:, None] * np.array([np.cos(p), np.sin(p)]) * 1.414
        j['x'][i:i + k] += x[:k] * g

    def jadi(s, ir=None, putar=True, hanya=None):
        kering, kirim = np.zeros((s.m, 2)), np.zeros((s.m, 2))
        for n, j in s.J.items():
            if hanya and n not in hanya: continue
            x = j['olah'](j['x']) if j['olah'] else j['x']
            kering += x * j['g']
            kirim += x * j['g'] * j['basah']
        if ir is None: ir = gaung()
        y = kering + np.stack([fftconvolve(kirim[:, c], ir[:, c])[:s.m] for c in (0, 1)], 1)
        if not putar: return y
        o = y[:s.n].copy()  # ekornya ditumpuk ke awal, jadi sambungan putarannya tidak terdengar
        e = y[s.n:]
        while len(e): o[:min(s.n, len(e))] += e[:s.n]; e = e[s.n:]
        return o


# ---------- penyelesaian akhir ----------
PITA = [(20, 80), (80, 200), (200, 500), (500, 1200), (1200, 3000), (3000, 6000), (6000, 12000)]


def pita(x):
    m = x.mean(1) if x.ndim > 1 else x
    P = np.abs(np.fft.rfft(m)) ** 2
    F = np.fft.rfftfreq(len(m), 1 / SR)
    T = P.sum() + 1e-12
    return np.array([10 * np.log10(P[(F >= a) & (F < b)].sum() / T + 1e-9) for a, b in PITA])


def seimbangkan(x, target, batas=5., kali=3):
    """Menggeser imbangan nada rendah-tengah-tinggi menuju target (dB per pita), paling banyak sebesar batas."""
    n, F = len(x), np.fft.rfftfreq(len(x), 1 / SR)
    pusat = np.log2([np.sqrt(a * b) for a, b in PITA])
    X, G = np.fft.rfft(x, axis=0), np.zeros(len(PITA))
    for _ in range(kali):
        k = np.interp(np.log2(np.maximum(F, 10)), pusat, G)
        y = np.fft.irfft(X * db(k)[:, None], n, axis=0)
        G = np.clip(G + .8 * (np.array(target) - pita(y)), -batas, batas)
        G -= G[2:5].mean()
    k = np.interp(np.log2(np.maximum(F, 10)), pusat, G)
    return np.fft.irfft(X * db(k)[:, None], n, axis=0), G


def rekat(x, ambang=-20., nisbah=2., lama=.18):
    """Kompresor pelan yang menyatukan semua alat. Dihitung melingkar supaya aman untuk putaran."""
    p = uniform_filter1d((x ** 2).mean(1), int(lama * SR), mode='wrap')
    L = 10 * np.log10(p + 1e-9)
    return x * db(-np.maximum(0, L - ambang) * (1 - 1 / nisbah))[:, None]


def batasi(x, atas=-1.5):
    a = db(atas)
    p = maximum_filter1d(np.abs(x).max(1), int(.006 * SR), mode='wrap')
    g = uniform_filter1d(np.minimum(1, a / np.maximum(p, 1e-9)), int(.005 * SR), mode='wrap')
    return np.clip(x * np.minimum(g, 1)[:, None], -a, a)


def keras(x):
    """Kira-kira kerasnya di telinga (LUFS): nada rendah kurang dihitung, bagian senyap diabaikan."""
    y = rak(saring(x if x.ndim > 1 else np.stack([x, x], 1), 'highpass', 60), 1700, 4)
    b = int(.4 * SR)
    p = np.array([(y[i:i + b] ** 2).mean(0).sum() for i in range(0, max(1, len(y) - b // 2), b // 4)])
    p = p[p > 1e-7]
    if not len(p): return -99.
    p = p[p > p.mean() * .1]
    return -.691 + 10 * np.log10(p.mean())
