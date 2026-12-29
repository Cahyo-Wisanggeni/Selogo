"""Lagu-lagu SELOGO: satu untuk tiap latar, dan satu untuk papan hasil. Semua nadanya ditulis di sini.
Jalankan: python lagu.py <folder hasil> [nama lagu ...]. Hasilnya .f32 (stereo, 48 kHz): dasar, ketuk, dan tegang."""
import sys, json
from bunyi import *
from scipy.fft import next_fast_len

# ---------- akor ----------
SUSUN = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'M7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '9': (0, 4, 7, 10, 14), 'M9': (0, 4, 7, 11, 14), 'm9': (0, 3, 7, 10, 14), '6': (0, 4, 7, 9),
         'm6': (0, 3, 7, 9), '13': (0, 4, 10, 14, 21), '7b9': (0, 4, 7, 10, 13), 'm7b5': (0, 3, 6, 10), 'sus': (0, 5, 7, 10), '5': (0, 7), 'P': (0, 4, 5, 7, 11)}


def akor(s):
    n = 2 if len(s) > 1 and s[1] in '#b' else 1
    r = HURUF[s[0]] + (0 if n == 1 else 1 if s[1] == '#' else -1)
    return r % 12, SUSUN[s[n:]]


def suara(a, tengah, n, dulu):
    """Susunan nada akor yang paling dekat dengan akor sebelumnya, jadi tangannya tidak melompat-lompat."""
    r, I = a
    pc = [(r + i) % 12 for i in I]
    if len(pc) > n: pc = pc[1:n + 1] if len(pc) > 3 else pc[:n]
    K = []
    for mulai in range(tengah - 9, tengah + 4):
        if mulai % 12 not in pc: continue
        v, m = [mulai], mulai + 1
        while len(v) < n:
            if m % 12 in pc: v.append(m)
            m += 1
        K.append(v)
    return min(K, key=lambda v: sum(abs(x - y) for x, y in zip(v, dulu)) if dulu else abs(np.mean(v) - tengah))


# ---------- alat ----------
def padam(y, d, lepas=.09):
    i = int(d * SR)
    if i < len(y): y = y.copy(); y[i:] *= np.exp(-np.arange(len(y) - i) / SR / lepas)
    return y[:i + int(lepas * 7 * SR)]


def _bilah(B, lama, keras, ket):
    def f(m, d, v, b):
        k = (523 / hz(m)) ** .5
        return bilah(hz(m), lama * min(1.7, max(.6, k)), [(x, a, q * k) for x, a, q in B], v, keras, ket, b)
    return f


def _vibra(m, d, v, b):
    y = padam(bilah(hz(m), min(3.5, d + 1.2), VIBRA, v, .7, .12, b), d + .25, .3)
    return y * (1 + .16 * np.sin(PI2 * 4.6 * np.arange(len(y)) / SR))


ALAT = {
    'nilon': lambda m, d, v, b: padam(senar(hz(m), min(3.4, d + .7), v, .2, 3 * (196 / hz(m)) ** .3, 2100, 2300, 5e-5, .3, 'gitar', b), d + .05, .1),
    'cuk': lambda m, d, v, b: padam(senar(hz(m), min(1.2, d + .4), v, .17, 1.1, 2700, 3000, 3e-5, .4, 'uke', b), d, .05),
    'bas': lambda m, d, v, b: padam(senar(hz(m), min(2.6, d + .5), v, .3, 2.4, 620, 900, 9e-5, .5, 'selo', b), d, .06),
    'baslistrik': lambda m, d, v, b: padam(senar(hz(m), min(2.4, d + .4), v, .15, 2.8, 900, 1350, 6e-5, .8, None, b), d, .035),
    'kacapi': lambda m, d, v, b: senar(hz(m), 2.6, v, .11, 2.7, 2300, 3300, 9e-5, .35, 'uke', b),
    'marimba': _bilah(MARIMBA, 1.1, .8, .3), 'kalimba': _bilah(KALIMBA, 1.7, .4, .22), 'vibra': _vibra, 'genta': _bilah(GENTA, 2, .5, .08),
    'bonang': _bilah(BONANG, 1.7, .5, .2), 'saron': _bilah(SARON, 2.2, .6, .2), 'rhodes': lambda m, d, v, b: padam(rhodes(hz(m), min(3.6, d + .6), v, b), d + .03, .11),
    'gong': lambda m, d, v, b: gong(hz(m), 7, v, 1),
}
SAMBUNG = ('suling', 'siul', 'akordeon', 'terompet', 'kuningan')


@lru_cache(None)
def takar(n):
    """Pengali supaya semua alat sama kerasnya di telinga sebelum dicampur."""
    if n in GENDANG: y = ketuk(n, .8, 1)
    elif n in SAMBUNG: y = tiup([(.05, .5, 74, .75)], .7, n)
    elif n == 'hampar': y = hampar([60, 64, 67], 2.)
    else:
        c = {'bas': 41, 'baslistrik': 41, 'gong': 36, 'nilon': 60, 'cuk': 69, 'rhodes': 62}.get(n, 74)
        y = ALAT[n](c, .8, .7, 0)
    m = y.mean(1) if y.ndim > 1 else y
    z = rak(saring(np.pad(m, (0, SR // 3)), 'highpass', 70), 1700, 4)
    return .1 / np.sqrt(uniform_filter1d(z ** 2, int(.12 * SR)).max())


@lru_cache(None)
def _rata(n, m):
    y = ALAT[n](m, .8, .7, 0)
    z = rak(saring(np.pad(y, (0, SR // 3)), 'highpass', 70), 1700, 4)
    return .1 / np.sqrt(uniform_filter1d(z ** 2, int(.12 * SR)).max())


@lru_cache(None)
def _not(n, m, d, v, b):
    return ALAT[n](m, d, v, b) * takar(n) ** .3 * _rata(n, m) ** .7  # nada tinggi dan rendahnya hampir sama kerasnya


class Lagu:
    def __init__(s, bpm, akor_, ayun8=0., ayun16=0., benih=1):
        s.B = [[akor(x) for x in b.split('/')] for b in akor_.split() if b != '|']
        s.q, s.n, s.a8, s.a16 = 60 / bpm, len(s.B), ayun8, ayun16
        s.lama, s.r = next_fast_len(int(s.n * 4 * s.q * SR), True) / SR, acak(benih)
        s.q = s.lama / s.n / 4
        s.M, s.dulu, s.isi = Meja(s.lama), {}, {}

    def ak(s, bar, k=0.):
        b = s.B[bar % s.n]
        return b[int((k % 4) * len(b) / 4)]

    def t(s, bar, k):
        """Ketukan ke detik, dengan ayunan."""
        u = np.floor(k)
        f = k - u
        if s.a8: f = f * (1 + 2 * s.a8) if f < .5 else 1 - (1 - f) * (1 - 2 * s.a8)
        if s.a16:
            h = .5 if f >= .5 else 0.
            g = f - h
            f = h + (g * (1 + 4 * s.a16) if g < .25 else .5 - (.5 - g) * (1 - 4 * s.a16))
        return (bar * 4 + u + f) * s.q

    def jalur(s, n, alat, db_=0., pan=0., basah=.12, jenis='dasar', olah=None):
        s.M.jalur(n, pan, basah, db_, olah)
        s.isi[n] = (alat, jenis, [])

    def bunyi(s, n, bar, k, d, m, v, geser=0., rapi=.0045):
        a, _, S = s.isi[n]
        t = (s.t(bar, k) + geser + s.r.normal() * rapi) % s.lama
        v = float(np.clip(v * (1 + s.r.normal() * .06), .08, 1))
        if a in SAMBUNG: S.append((max(0, t), d * s.q, m, v)); return
        q = round(v * 8) / 8 or .125
        y = ketuk(a, q, int(s.r.integers(4))) * takar(a) if a in GENDANG else _not(a, m, round(d * s.q, 2), q, int(s.r.integers(2)))
        s.M.taruh(n, y, t, (v / q) * (.45 + .7 * v))

    def melodi(s, n, teks, bar0=0, geser=0, v=.72, lekat=.96, bagian=None):
        """Satu kalimat lagu. '.' menahan, '-' diam. Kerasnya naik ke puncak kalimat lalu turun."""
        B = [b.split() for b in teks.strip().strip('|').split('|')]
        for i, b in enumerate(B):
            g = 4 / len(b)
            for j, x in enumerate(b):
                if x in '.-': continue
                d = 1
                while j + d < len(b) and b[j + d] == '.': d += 1
                m = nada(x) + geser
                u = (i % 4 + j / len(b)) / 4
                w = v * (.88 + .16 * np.sin(np.pi * min(1, u * 1.15)) + .1 * (j % (len(b) // 2) == 0) - .05 * (j % 2) + .004 * (m - 76))
                s.bunyi(n, bar0 + i, j * g, d * g * lekat, m, w, rapi=.006)

    def jadi(s, ketukan=-9., target=None, ruang=(1.2, .016, 4000)):
        for n, (a, _, S) in s.isi.items():
            if a in SAMBUNG and S:
                y = tiup([(t, l, m, v) for t, l, m, v in S], s.lama + 1.5, a) * takar(a)
                s.M.taruh(n, y, 0)
        ir = gaung(*ruang)
        for n, j in s.M.J.items(): j['g'] = db(-20 - keras(j['x'])) * j['g']  # angka dB tiap jalur dihitung dari keras yang sama
        S = {j: s.M.jadi(ir, hanya=[n for n, x in s.isi.items() if x[1] == j]) for j in ('dasar', 'ketuk')}
        S['ketuk'] *= db(keras(S['dasar']) + ketukan - keras(S['ketuk']))
        return tuntaskan(S, target)


SASARAN = [-13, -8.2, -4.8, -4.6, -9.2, -15.5, -21.5]  # imbangan hangat: isinya di nada tengah, desis dan gemuruhnya sedikit


def tuntaskan(S, target=None, ke=-19.):
    """Satu imbangan nada, satu rekatan, dan satu batas untuk semua lapisan, supaya campurannya tetap utuh saat lapisannya dinaikturunkan."""
    X = saring(sum(S.values()), 'highpass', 32)
    _, G = seimbangkan(X, target or SASARAN)
    P, F = np.log2([np.sqrt(a * b) for a, b in PITA]), np.fft.rfftfreq(len(X), 1 / SR)
    k = db(np.interp(np.log2(np.maximum(F, 10)), P, G))[:, None] * (1 / (1 + (28 / np.maximum(F, 1)) ** 6))[:, None]
    S = {n: np.fft.irfft(np.fft.rfft(x, axis=0) * k, len(x), axis=0) for n, x in S.items()}
    X = sum(S.values())
    g = db(ke - keras(X))
    X, S = X * g, {n: x * g for n, x in S.items()}
    e = 1e-7
    p = uniform_filter1d((X ** 2).mean(1), int(.22 * SR), mode='wrap')
    r = db(-np.maximum(0, 10 * np.log10(p + e) + 21) * .4)
    Y = X * r[:, None]
    q = maximum_filter1d(np.abs(Y).max(1), int(.006 * SR), mode='wrap')
    r = r * uniform_filter1d(np.minimum(1, db(-3) / np.maximum(q, e)), int(.005 * SR), mode='wrap')
    return {n: x * r[:, None] for n, x in S.items()}, G


# ---------- pengiring yang dipakai beberapa lagu ----------
def garis_bas(L, n, bar, a, pola, v=.75, bawah=33):
    """pola: [(ketuk, panjang, 'r' dasar | 'k' kuint | 'o' oktaf | 't' terts | 'd' menuju akor berikutnya, kuat)]"""
    for k, d, x, w in pola:
        r, I = L.ak(bar, k)
        m = bawah + (r - bawah) % 12
        if x == 'k': m += (I[2] if len(I) > 2 else 7) if m < bawah + 7 else (I[2] if len(I) > 2 else 7) - 12
        if x == 'o': m += 12
        if x == 't': m += I[1]
        if x == 'd':
            u = L.ak(bar + (k + 1 >= 4), (k + 1) % 4 if k + 1 >= 4 else k + 1)[0]
            u = bawah + (u - bawah) % 12
            m = u - 1 if L.r.random() < .5 else u + 2
        L.bunyi(n, bar, k, d, m, v * w)


def genjreng(L, n, bar, pola, tengah=68, nada_=4, v=.5, rentang=.011):
    """pola: [(ketuk, panjang, kuat, arah)]"""
    for k, d, w, arah in pola:
        V = suara(L.ak(bar, k), tengah, nada_, L.dulu.get(n))
        L.dulu[n] = V
        for i, m in enumerate(V if arah > 0 else V[::-1]): L.bunyi(n, bar, k, d, m, v * w * (1 - .07 * i), i * rentang, .002)


def petikan(L, n, bar, pola, tengah=60, nada_=4, v=.5):
    """pola: [(ketuk, panjang, urutan nada, kuat)]"""
    for k, d, i, w in pola:
        V = suara(L.ak(bar, k), tengah, nada_, L.dulu.get((n, int(k // 2))))
        L.dulu[(n, int(k // 2))] = V
        L.bunyi(n, bar, k, d, V[i % len(V)] + 12 * (i // len(V)), v * w)


def karpet(L, n, bar, lama=1, tengah=62, nada_=3, v=.6):
    for h, a in enumerate(L.B[bar % L.n]):
        V = suara(a, tengah, nada_, L.dulu.get(n))
        L.dulu[n] = V
        d = 4 * L.q * lama / len(L.B[bar % L.n])
        L.M.taruh(n, hampar(V, d, v, bar % 3, 1500, min(.9, d * .35), .9) * takar('hampar'), L.t(bar, h * 2))


def tabuh(L, n, bar, pola, v=.8):
    for x in pola: L.bunyi(n, bar, x[0], .2, 0, v * x[1], x[2] if len(x) > 2 else 0., .003)


# ---------- lagu ----------
def senja():
    """Angkringan sore: gitar nilon, cuk dan cak keroncong, siulan. F mayor."""
    L = Lagu(88, 'FM7 Dm7 Gm7 C9 Am7 Dm7 Gm7/C7 F6 | FM7 Dm7 Gm7 C9 Am7/D7 Gm7/Bbm6 Gm7/C7 F6 | BbM7 Bbm6 Am7 D7 Gm7 C9 FM7 Csus/C7 | FM7 Dm7 Gm7 C9 Am7 Dm7 Gm7/C7 F6', ayun8=.055, benih=11)
    L.jalur('siul', 'siul', -1, .06, .3); L.jalur('suling', 'suling', -2, .1, .34); L.jalur('lagu', 'nilon', 0, .12, .2); L.jalur('vib', 'vibra', -9, .42, .34); L.jalur('kal', 'kalimba', -9.5, -.44, .3)
    L.jalur('gitar', 'nilon', -7.5, -.28, .14); L.jalur('cuk', 'cuk', -12, .36, .14); L.jalur('bas', 'bas', -5.5, 0, .05); L.jalur('pad', 'hampar', -17, 0, .4)
    L.jalur('sapu', 'sapu', -14, .12, .12, 'ketuk'); L.jalur('usap', 'usap', -19, -.2, .12, 'ketuk'); L.jalur('kocok', 'kocok', -17, .4, .1, 'ketuk'); L.jalur('dung', 'dung', -8, -.06, .12, 'ketuk'); L.jalur('tak', 'tak', -16, -.14, .16, 'ketuk'); L.jalur('rim', 'rim', -16, .2, .2, 'ketuk')
    A = 'A5 . . G5 F5 . C5 . | D5 . F5 . A5 . . . | Bb5 . . A5 G5 . D5 . | E5 . G5 . Bb5 . A5 G5 | C6 . . Bb5 A5 . G5 . | A5 . F5 . D5 . . . | G5 . Bb5 A5 G5 . E5 . | F5 . . . - - C5 D5'
    A2 = 'A5 . . G5 F5 . C5 . | D5 . F5 . A5 . . C6 | D6 . . C6 Bb5 . G5 . | E5 . G5 . C6 . . . | C6 . A5 . F#5 . A5 . | Bb5 . A5 . G5 . F5 . | G5 . A5 Bb5 A5 . G5 . | F5 . . . . . - -'
    B = 'D5 . F5 . A5 . . G5 | F5 . Db5 . F5 . G5 . | E5 . G5 . C6 . A5 . | F#5 . A5 . C6 . . . | Bb5 . A5 . G5 . D5 . | E5 . G5 . Bb5 . D6 . | C6 . A5 . F5 . . . | F5 . G5 . E5 . C5 .'
    A3 = 'A5 . . G5 F5 . C5 . | D5 . F5 . A5 . . . | Bb5 . . A5 G5 . D5 . | E5 . G5 . Bb5 . A5 G5 | C6 . D6 C6 A5 . E5 . | D5 . . F5 A5 . . . | Bb5 . A5 G5 E5 . G5 . | F5 . . . . . - -'
    L.melodi('siul', A, 0, v=.66); L.melodi('siul', A2, 8, v=.72); L.melodi('lagu', B, 16, -12, .74, 1.3); L.melodi('suling', A3, 24, v=.68); L.melodi('kal', A3, 24, v=.4)
    L.melodi('vib', '- - - - - - C6 A5 | F5 . . . - - - - | - - - - - - F5 G5 | Bb5 . . . - - - - | - - - - - - E5 G5 | F5 . . . - - - - | - - - - - - - - | - - A5 C6 F6 . . .', 8, v=.5)
    L.melodi('vib', '- - - - - - - - | - - G5 . F5 . Db5 . | - - - - - - - - | - - F#5 A5 . . . . | - - - - - - - - | - - - - - - - - | - - A5 . C6 . A5 . | Bb5 . . . G5 . . .', 16, v=.46)
    for b in range(32):
        i, ramai = b // 8, b >= 8
        petikan(L, 'gitar', b, [(0, 1.9, 0, .9), (.5, 1.4, 2, .55), (1, 1.4, 3, .7), (1.5, 1, 1, .5), (2, 1.9, 0, .8), (2.5, 1.4, 3, .55), (3, 1, 2, .7), (3.5, .6, 1, .5)] if b % 2 == 0 else [(0, 1.9, 1, .85), (.5, 1.4, 3, .55), (1.5, 1.4, 2, .65), (2, 1.9, 0, .8), (2.5, 1, 2, .55), (3, 1, 3, .7), (3.5, .6, 4, .5)], 57, 4, .6)
        genjreng(L, 'cuk', b, [(1, .22, .8, 1), (3, .24, .85, 1)] + ([(1.5, .14, .4, -1), (3.5, .14, .45, -1)] if ramai else []), 70, 3, .6)
        garis_bas(L, 'bas', b, 0, [(0, 1.4, 'r', 1), (1.5, .4, 'k', .55), (2, 1.3, 'k' if len(L.B[b]) == 1 else 'r', .85)] + ([(3.5, .45, 'd', .6)] if b % 2 else []))
        if ramai: karpet(L, 'pad', b, v=.55)
        tabuh(L, 'sapu', b, [(1, .8), (3, .9)] + ([(3.75, .4)] if b % 4 == 3 else [])); tabuh(L, 'usap', b, [(0, .8), (2, .8)]); tabuh(L, 'kocok', b, [(k / 2, .8 if k % 2 else .5) for k in range(8)])
        tabuh(L, 'dung', b, [(0, .8), (1.5, .45), (2.5, .6)] if b % 2 else [(0, .8), (2, .55), (2.5, .5)]); tabuh(L, 'tak', b, [(1.75, .4), (3, .5)] if i % 2 else [(3, .45)]); tabuh(L, 'rim', b, [(1, .5), (2.5, .5)] if i == 2 else [])
    return L, 88


def malam():
    """Pasar malam: akordeon jenaka di atas gitar petik dan kendang. A minor."""
    L = Lagu(104, 'Am Am Dm E7 Am FM7 Bm7b5/E7 Am | Am Am Dm G7 C6 FM7 E7 Am | Dm7 G7 CM7 FM7 Bm7b5 E7 Am A7 | Dm Am E7 Am FM7 Bm7b5/E7 Am E7', ayun8=.03, benih=22)
    L.jalur('ako', 'akordeon', -1, .1, .2); L.jalur('siul', 'siul', -1.5, .1, .34); L.jalur('gen', 'genta', -12, .46, .4); L.jalur('mar', 'marimba', -8, -.4, .22)
    L.jalur('gitar', 'nilon', -9.5, -.32, .14); L.jalur('cuk', 'cuk', -13, .34, .12); L.jalur('bas', 'bas', -5.5, 0, .05); L.jalur('pad', 'hampar', -18, 0, .4)
    L.jalur('dung', 'dung', -7, -.06, .1, 'ketuk'); L.jalur('det', 'det', -11, .06, .12, 'ketuk'); L.jalur('tak', 'tak', -13.5, .14, .14, 'ketuk'); L.jalur('kerincing', 'kerincing', -18, .4, .14, 'ketuk'); L.jalur('rim', 'rim', -15, -.3, .2, 'ketuk'); L.jalur('jentik', 'jentik', -13, -.12, .24, 'ketuk')
    A = 'E5 . - E5 F5 E5 D5 C5 | B4 . C5 . A4 . - - | F5 . - F5 G5 F5 E5 D5 | D5 . B4 . G#4 . - B4 | C5 . E5 . A5 . . G5 | F5 . A5 . C6 . . A5 | B5 . A5 F5 E5 . G#5 . | A5 . . . - - - -'
    A2 = 'E5 . - E5 F5 E5 D5 C5 | B4 . C5 . A4 . - C5 | F5 . - F5 A5 G5 F5 E5 | D5 . G5 . B5 . . A5 | G5 . E5 . C5 . E5 . | A5 . G5 . F5 . A5 . | G#5 . B5 . E5 . D5 . | C5 . B4 . A4 . - -'
    B = 'A5 . . F5 D5 . F5 . | B5 . . G5 D5 . G5 . | G5 . . E5 C5 . E5 . | A5 . . . C6 . A5 . | D6 . . B5 F5 . A5 . | G#5 . . B5 E5 . . . | A5 . B5 C6 B5 A5 G5 E5 | C#5 . E5 . G5 . E5 .'
    C = 'F5 . - F5 G5 F5 E5 D5 | C5 . E5 . A5 . . - | E5 . - E5 F5 E5 D5 B4 | C5 . A4 . - - E5 . | A5 . . G5 F5 . A5 . | B5 . A5 . G#5 . B5 . | A5 . E5 . C5 . E5 . | B4 . . . - - B4 D5'
    L.melodi('ako', A, 0, v=.7, lekat=.72); L.melodi('ako', A2, 8, v=.74, lekat=.72); L.melodi('siul', B, 16, v=.7); L.melodi('ako', C, 24, v=.74, lekat=.76); L.melodi('mar', A2, 8, v=.45); L.melodi('mar', C, 24, 0, .45)
    L.melodi('gen', '- - - - - - - - | - - - - - - E6 A6 | - - - - - - - - | - - - - - - B6 E6 | - - - - - - - - | - - - - - - - - | - - - - - - - - | - - E6 . C6 . A6 .', 0, v=.5); L.melodi('gen', 'F6 . . . - - - - | D6 . . . - - - - | E6 . . . - - - - | C6 . . . - - - - | F6 . . . - - - - | G#6 . . . - - - - | - - - - - - - - | - - - - A6 . . .', 16, v=.42)
    L.melodi('mar', 'D5 F5 A5 F5 - - - - | D5 G5 B5 G5 - - - - | C5 E5 G5 E5 - - - - | C5 F5 A5 F5 - - - - | B4 D5 F5 D5 - - - - | B4 E5 G#5 E5 - - - - | - - - - - - - - | - - - - - - - -', 16, v=.5)
    for b in range(32):
        i, akhir = b // 8, b % 8 == 7
        garis_bas(L, 'bas', b, 0, [(0, .8, 'r', 1), (1, .3, 'r', .4), (2, .8, 'k' if len(L.B[b]) == 1 else 'r', .85), (3, .35, 't', .55), (3.5, .4, 'd', .65)] if b % 2 else [(0, .8, 'r', 1), (1.5, .4, 'r', .5), (2, .8, 'k' if len(L.B[b]) == 1 else 'r', .85), (3.5, .4, 'k', .5)])
        genjreng(L, 'gitar', b, [(1, .2, .8, 1), (3, .2, .85, 1)] + ([(3.5, .14, .5, -1)] if b % 2 else []), 59, 3, .62); genjreng(L, 'cuk', b, [(.5, .12, .6, 1), (1.5, .12, .7, 1), (2.5, .12, .6, 1), (3.5, .12, .7, 1)] if i in (1, 3) else [(1.5, .12, .5, 1), (3.5, .12, .55, 1)], 70, 3, .55)
        if i == 2: karpet(L, 'pad', b, v=.6)
        tabuh(L, 'dung', b, [(0, .9), (1.5, .55), (2.5, .75)] + ([(3.75, .4)] if b % 2 else [])); tabuh(L, 'det', b, [(.75, .4), (3, .7), (3.5, .5)] if b % 2 == 0 else [(1.75, .45), (3, .7), (3.25, .4), (3.5, .55)]); tabuh(L, 'tak', b, [(1, .7), (2, .4), (2.25, .3), (3, .5)] + ([(3.5, .5), (3.625, .4), (3.75, .6)] if akhir else []))
        tabuh(L, 'kerincing', b, [(k + .5, .75) for k in range(4)] + ([(k, .4) for k in range(4)] if i % 2 else [])); tabuh(L, 'jentik', b, [(1, .8), (3, .85)] if i == 2 else []); tabuh(L, 'rim', b, [(0, .45), (.75, .4), (1.5, .5), (2.5, .4), (3, .45)] if i in (1, 3) else [])
    return L, 104


def pantai():
    """Santai di pantai: ukulele, marimba, siulan, dan kerang. G mayor."""
    L = Lagu(96, 'G Em7 CM7 D7 G Em7 Am7/D7 G6 | G Bm7 C D7 Em7 A7 Am7/D7 G6 | C D Bm7 Em7 Am7 D7 G G7 | C Cm6 G E7 Am7 D7 G6 Dsus/D7', ayun8=.04, benih=33)
    L.jalur('mar', 'marimba', 0, .14, .16); L.jalur('siul', 'siul', -2.5, -.08, .32); L.jalur('kal', 'kalimba', -8, .42, .3); L.jalur('nil', 'nilon', -1.5, .1, .18)
    L.jalur('uke', 'cuk', -8, -.32, .12); L.jalur('gitar', 'nilon', -12, .34, .14); L.jalur('bas', 'bas', -5.5, 0, .05); L.jalur('pad', 'hampar', -18, 0, .4)
    L.jalur('kick', 'kick', -7.5, 0, .05, 'ketuk'); L.jalur('rim', 'rim', -13.5, .16, .18, 'ketuk'); L.jalur('kocok', 'kocok', -14.5, -.38, .1, 'ketuk'); L.jalur('bongo', 'bongo', -11.5, .28, .14, 'ketuk'); L.jalur('segi', 'segitiga', -20, .5, .3, 'ketuk'); L.jalur('jentik', 'jentik', -14, -.14, .22, 'ketuk')
    A = 'D5 . B4 D5 . G5 . . | E5 . D5 B4 . D5 . . | E5 . C5 E5 . G5 . . | F#5 . E5 D5 . A4 . . | B4 . D5 G5 . B5 . A5 | G5 . E5 G5 . E5 D5 . | C5 . E5 . D5 . C5 A4 | B4 . G4 . . . - -'
    A2 = 'D5 . B4 D5 . G5 . . | F#5 . D5 F#5 . A5 . . | G5 . E5 G5 . C6 . . | A5 . F#5 . D5 . C5 . | B4 . E5 G5 . B5 . . | A5 . G5 E5 . C#5 . . | C5 . E5 . F#5 . A5 . | G5 . . . - - - -'
    B = 'E5 . . G5 . . E5 . | F#5 . . A5 . . F#5 . | D5 . . F#5 . . A5 . | G5 . . E5 . . . . | C5 . . E5 . . G5 . | F#5 . E5 D5 . C5 . . | B4 . D5 . G5 . . . | F5 . D5 . B4 . D5 .'
    C = 'E5 . . G5 . . C6 . | C6 . A5 . G5 . Eb5 . | D5 . . G5 . . B5 . | B5 . G#5 . E5 . . . | C6 . B5 A5 . G5 . . | F#5 . A5 . C6 . . . | B5 . G5 D5 . B4 . . | A4 . . . - - - -'
    L.melodi('mar', A, 0, v=.74); L.melodi('mar', A2, 8, v=.76); L.melodi('siul', A2, 8, v=.5); L.melodi('nil', B, 16, 0, .74, 1.3); L.melodi('siul', C, 24, v=.7); L.melodi('mar', C, 24, 0, .5)
    L.melodi('kal', '- - - - - - B5 D6 | F#6 . . . - - - - | - - - - - - E6 D6 | C6 . . . - - - - | - - - - - - - - | - - - - - - B5 D6 | - - - - - - - - | - - D6 B5 G5 . D6 .', 8, v=.5); L.melodi('kal', 'G5 C6 E6 C6 G5 C6 E6 C6 | A5 D6 F#6 D6 A5 D6 F#6 D6 | F#5 B5 D6 B5 F#5 B5 D6 B5 | G5 B5 E6 B5 G5 B5 E6 B5 | E5 A5 C6 A5 E5 A5 C6 A5 | F#5 A5 C6 A5 F#5 A5 D6 A5 | G5 B5 D6 B5 G5 B5 D6 B5 | F5 B5 D6 B5 G5 B5 D6 F6', 16, v=.36)
    for b in range(32):
        i = b // 8
        genjreng(L, 'uke', b, [(0, .5, .8, 1), (1, .3, .95, 1), (1.5, .2, .5, -1), (2.5, .3, .6, -1), (3, .35, .95, 1), (3.5, .2, .5, -1)], 67, 4, .58, .01)
        petikan(L, 'gitar', b, [(.5, 1, 1, .6), (1.5, 1, 2, .7), (2, 1, 3, .5), (2.5, 1, 1, .6), (3.5, .6, 2, .6)], 59, 4, .55)
        garis_bas(L, 'bas', b, 0, [(0, 1.2, 'r', 1), (1.5, .45, 'r', .6), (2, .9, 'k' if len(L.B[b]) == 1 else 'r', .8), (3.5, .4, 'd' if b % 2 else 'k', .55)])
        if i >= 2: karpet(L, 'pad', b, v=.55)
        tabuh(L, 'kick', b, [(0, .85), (1.5, .4), (2, .7)] + ([(3.5, .4)] if b % 2 else [])); tabuh(L, 'rim', b, [(1, .8), (3, .85)]); tabuh(L, 'kocok', b, [(k / 4, [.9, .35, .6, .4][k % 4]) for k in range(16)], .7)
        tabuh(L, 'bongo', b, [(.75, .4), (1.75, .5), (2.5, .65), (2.75, .45), (3.5, .6)] if b % 2 else [(.75, .4), (2.5, .6), (3.25, .4), (3.5, .6)]); tabuh(L, 'segi', b, [(0, .7)] if b % 4 == 0 else []); tabuh(L, 'jentik', b, [(1, .7), (3, .75)] if i == 2 else [])
    return L, 96


def sawah():
    """Pagi di sawah: suling, kacapi, bonang, saron, dan gong, dalam laras pelog di atas C."""
    L = Lagu(74, 'CP CP FP GP CP FP GP CP | EP CP GP GP FP CP CP CP | GP CP CP GP FP CP GP CP', benih=44)
    L.B = [[(x[0][0], x[0][1])] for x in L.B]
    T = [m for m in range(36, 100) if m % 12 in (0, 4, 5, 7, 11)]
    L.jalur('suling', 'suling', 0, .06, .42); L.jalur('sar', 'saron', -11, .4, .3); L.jalur('bon', 'bonang', -11.5, -.42, .3); L.jalur('kac', 'kacapi', -6.5, -.16, .22); L.jalur('kac2', 'kacapi', -12, .3, .26); L.jalur('bas', 'kacapi', -8, 0, .12); L.jalur('gong', 'gong', -5, 0, .3); L.jalur('pad', 'hampar', -18, 0, .5); L.jalur('gen', 'genta', -17, .2, .5)
    L.jalur('dung', 'dung', -7, -.05, .16, 'ketuk'); L.jalur('det', 'det', -12, .05, .16, 'ketuk'); L.jalur('tak', 'tak', -16, .14, .2, 'ketuk'); L.jalur('kerincing', 'kerincing', -21, -.4, .2, 'ketuk'); L.jalur('kocok', 'kocok', -20, .4, .14, 'ketuk')
    L.melodi('suling', 'G5 . . . F5 E5 . . | F5 . . E5 C5 . . . | C5 . E5 . F5 . . . | G5 . . . . . - - | B5 . . . G5 F5 . . | G5 . . F5 E5 . . . | F5 . E5 . C5 . B4 . | C5 . . . . . - -', 0, v=.68)
    L.melodi('suling', 'E5 . . G5 . . B5 . | C6 . . . B5 G5 . . | F5 . G5 . B5 . . . | G5 . . . . . - - | C6 . . . E6 . C6 . | B5 . . . G5 . . . | F5 . . G5 E5 . . . | C5 . . . . . - -', 8, v=.74)
    L.melodi('sar', '- - F5 G5 . B5 . . | C6 . B5 . G5 . . . | - - E5 F5 . G5 . . | B5 . G5 . F5 . . . | E5 . F5 . C5 . . . | B4 . C5 . E5 . . . | F5 . E5 . C5 . B4 . | C5 . . . . . . -', 16, 0, .8)
    L.melodi('suling', '- - - - - - - - | - - - - E5 . G5 . | - - - - - - - - | - - - - B4 . C5 . | - - - - F5 . E5 . | - - - - - - B5 . | C6 . B5 . G5 . F5 . | E5 . . . . . - -', 16, v=.5)
    for b in range(24):
        i, r = b // 8, L.B[b][0][0]
        j0 = next(j for j, m in enumerate(T) if m >= 48 and m % 12 == r)
        for k in range(8): L.bunyi('kac', b, k / 2, 1, T[j0 + [0, 2, 4, 3, 5, 4, 2, 3][k] if b % 2 == 0 else j0 + [0, 3, 5, 4, 6, 5, 3, 2][k]], [.75, .45, .55, .42, .65, .45, .55, .42][k], rapi=.008)
        if i: [L.bunyi('kac2', b, k / 4 + .25, .5, T[j0 + 5 + [2, 0, 3, 1][(k + b) % 4]], .32 + .1 * (k % 4 == 1), rapi=.008) for k in range(1, 16, 2)]
        L.bunyi('bas', b, 0, 3, 36 + r, .8); L.bunyi('bas', b, 2.5, 1.2, 36 + r + (12 if r < 5 else 0), .45)
        if b % 4 == 0: L.bunyi('gong', b, 0, 6, 36, .8)
        elif b % 4 == 2: L.bunyi('gong', b, 0, 4, 43, .5)
        for k in ([0, 1.5, 3] if b % 2 else [.5, 2, 3]): L.bunyi('bon', b, k, 1, T[j0 + 5 + int(k * 2) % 4], .5, rapi=.008)
        if i != 2: [L.bunyi('sar', b, k, 1.8, T[j0 + [5, 7][k // 2]] if T[j0 + 7] < 84 else T[j0 + 3 + k // 2], .42) for k in (0, 2)]
        if b % 8 == 7: [L.bunyi('gen', b, 2 + k / 4, 1, [84, 88, 91, 95, 96][k], .4) for k in range(5)]
        L.M.taruh('pad', hampar([48 + r, 55 if r in (0, 4, 11) else 60], 4 * L.q, .55, b % 3, 1200, .9, 1.2) * takar('hampar'), L.t(b, 0))
        tabuh(L, 'dung', b, [(0, .8), (2.5, .5)] + ([(3.5, .5)] if b % 2 else [])); tabuh(L, 'det', b, [(1.5, .5), (3, .6)] if b % 2 == 0 else [(1, .4), (1.5, .55), (3, .6), (3.25, .4)]); tabuh(L, 'tak', b, [(2, .5), (2.75, .3), (3.75, .35)] if i else [(2, .45)]); tabuh(L, 'kerincing', b, [(1, .6), (3, .6)]); tabuh(L, 'kocok', b, [(k / 2, .7 if k % 2 else .45) for k in range(8)] if i else [])
    return L, 74


def kota():
    """Malam kota: rhodes, bas listrik, terompet bersumbat, dan ketukan santai. D minor."""
    L = Lagu(92, 'Dm9 G13 Dm9 G13 BbM7 Am7 Gm9 A7b9 | Dm9 G13 Dm9 G13 BbM7 A7b9 Dm9 Dm9 | Gm9 C9 FM9 BbM7 Em7b5 A7b9 Dm9 Dm9 | Dm9 G13 Dm9 G13 BbM7 A7b9 Dm9 A7b9', ayun16=.045, benih=55)
    L.jalur('ter', 'terompet', -1, .1, .3); L.jalur('vib', 'vibra', -4, -.2, .3); L.jalur('gen', 'genta', -15, .45, .4); L.jalur('rho', 'rhodes', -7, -.16, .2); L.jalur('git', 'nilon', -13, .4, .16); L.jalur('bas', 'baslistrik', -5.5, 0, .03); L.jalur('pad', 'hampar', -19, 0, .4)
    L.jalur('kick', 'kick', -4, 0, .03, 'ketuk'); L.jalur('snare', 'snare', -9, .04, .16, 'ketuk'); L.jalur('hat', 'hat', -16, .3, .06, 'ketuk'); L.jalur('buka', 'hatbuka', -19, .3, .1, 'ketuk'); L.jalur('jentik', 'jentik', -13, -.2, .26, 'ketuk'); L.jalur('kocok', 'kocok', -18, -.42, .1, 'ketuk'); L.jalur('rim', 'rim', -15, -.24, .22, 'ketuk')
    A = 'D5 . F5 . A5 . . G5 . F5 . . D5 . . . | E5 . . . . . D5 . E5 . F5 . E5 . . . | D5 . F5 . A5 . . C6 . A5 . . G5 . . . | A5 . . . . . G5 . E5 . . . - - - - | F5 . . D5 . . F5 . A5 . . . G5 . F5 . | E5 . . . . . C5 . E5 . G5 . E5 . . . | D5 . . Bb4 . . D5 . F5 . . . A5 . . . | G5 . E5 . C#5 . . . - - - - - - - -'
    A2 = 'D5 . F5 . A5 . . G5 . F5 . . D5 . . . | E5 . . . . . D5 . E5 . G5 . B5 . . . | A5 . F5 . D5 . . F5 . A5 . . C6 . . . | B5 . . . . . A5 . G5 . . . - - - - | F5 . . D5 . . F5 . A5 . . . C6 . A5 . | G5 . . . . . E5 . C#5 . E5 . G5 . . . | F5 . . . . . E5 . D5 . . . . . . . | - - - - - - - - - - - - - - - -'
    B = 'Bb5 . . . A5 . G5 . F5 . . . D5 . . . | E5 . . . G5 . . . Bb5 . A5 . G5 . . . | A5 . . . G5 . E5 . C5 . . . E5 . . . | F5 . . . D5 . F5 . A5 . . . . . . . | G5 . . . Bb5 . . . D6 . . . Bb5 . . . | A5 . . . G5 . . . E5 . . . C#5 . . . | D5 . . . . . . . A4 . C5 . D5 . F5 . | A5 . . . . . . . - - - - - - - -'
    L.melodi('ter', A, 0, v=.62); L.melodi('vib', A2, 8, v=.66, lekat=1.3); L.melodi('ter', B, 16, v=.68); L.melodi('ter', A2, 24, v=.64); L.melodi('vib', A2, 24, -12, .4, 1.2)
    L.melodi('gen', '- - - - | - - - - | - - - - | - - D6 E6 | - - - - | - - - - | - - - - | - - C#6 E6', 0, v=.45); L.melodi('git', '- - - - - - - - - - - - - - - - | - - - - - - - - - - - - G5 . A5 . | - - - - - - - - - - - - - - - - | - - - - - - - - D5 . E5 . G5 . A5 . | - - - - - - - - - - - - - - - - | - - - - - - - - - - - - - - - - | - - - - - - - - - - F5 . A5 . D6 . | C6 . A5 . F5 . . . D5 . . . - - - -', 8, v=.6)
    for b in range(32):
        i, akhir = b // 8, b % 8 == 7
        V = suara(L.ak(b), 61, 4, L.dulu.get('rho')); L.dulu['rho'] = V
        for k, d, w in ([(0, 1.3, .8), (1.75, .5, .5), (2.5, 1.2, .65)] if b % 2 == 0 else [(.5, 1, .7), (2, .4, .5), (2.75, 1, .65)]): [L.bunyi('rho', b, k, d, m, w * (.72 - .04 * j), j * .004) for j, m in enumerate(V)]
        garis_bas(L, 'bas', b, 0, [(0, .7, 'r', 1), (.75, .2, 'r', .5), (1.5, .4, 'k', .65), (2.5, .45, 'r', .8), (3.25, .2, 'o', .5), (3.5, .4, 'd', .65)] if b % 2 else [(0, .9, 'r', 1), (1.75, .2, 'o', .5), (2, .4, 'r', .75), (2.75, .3, 'k', .6), (3.5, .4, 'k', .55)], .78, 29)
        if i >= 2: karpet(L, 'pad', b, v=.5)
        if i != 0: genjreng(L, 'git', b, [(1, .08, .7, 1), (3, .08, .75, 1)], 66, 3, .5, .004)
        tabuh(L, 'kick', b, [(0, .9), (1.75, .5), (2.5, .75)] if b % 2 == 0 else [(0, .9), (.75, .45), (2.5, .8), (3.75, .35)]); tabuh(L, 'snare', b, [(1, .85, .008), (3, .9, .008)] + ([(1.75, .22), (3.75, .25)] if b % 2 else [(2.25, .2)]) + ([(3.25, .4), (3.5, .6), (3.75, .7)] if akhir and i % 2 else []))
        tabuh(L, 'hat', b, [(k / 4, [.85, .3, .65, .35][k % 4]) for k in range(16) if not (k == 14 and b % 4 == 3)], .75); tabuh(L, 'buka', b, [(3.5, .7)] if b % 4 == 3 else []); tabuh(L, 'jentik', b, [(1, .8), (3, .8)] if i in (0, 2) else []); tabuh(L, 'kocok', b, [(k / 2 + .5, .8) for k in range(0, 8, 2)] if i else []); tabuh(L, 'rim', b, [(.75, .5), (2.25, .45)] if i == 3 else [])
    return L, 92


def menang():
    """Papan hasil: pawai kampung yang riang, melanjutkan fanfare menang. C mayor."""
    L = Lagu(126, 'C G Am F C G F/G C6 | F C G Am F Fm6 C/Am D7/G7 | C G Am F C G F/G C6', ayun8=.03, benih=66)
    L.jalur('kun', 'kuningan', -1.5, .04, .24); L.jalur('kun2', 'kuningan', -8, -.32, .26); L.jalur('siul', 'siul', -4, .16, .3); L.jalur('mar', 'marimba', -4, .3, .2); L.jalur('gen', 'genta', -12, -.42, .34); L.jalur('uke', 'cuk', -10, -.34, .12); L.jalur('git', 'nilon', -12, .36, .14); L.jalur('bas', 'bas', -5.5, 0, .05); L.jalur('pad', 'hampar', -18, 0, .4)
    L.jalur('kick', 'kick', -5, 0, .05, 'ketuk'); L.jalur('dung', 'dung', -9, -.1, .12, 'ketuk'); L.jalur('snare', 'snare', -12, .06, .16, 'ketuk'); L.jalur('tepuk', 'tepuk', -9.5, 0, .3, 'ketuk'); L.jalur('kerincing', 'kerincing', -16, .4, .12, 'ketuk'); L.jalur('simbal', 'simbal', -15, 0, .3, 'ketuk')
    A = 'G5 . G5 E5 . G5 . . | D5 . D5 B4 . D5 . . | C5 . E5 A5 . G5 . E5 | F5 . A5 . C6 . A5 . | G5 . G5 E5 . G5 . C6 | B5 . A5 G5 . D5 . . | A5 . C6 . B5 . D6 . | C6 . . . - - - -'
    B = 'A5 . . C6 . . A5 . | G5 . . E5 . . G5 . | B5 . . D6 . . B5 . | C6 . . A5 . . E5 . | F5 . G5 . A5 . C6 . | D6 . C6 . Ab5 . F5 . | E5 . G5 . C6 . E6 . | D6 . C6 . B5 . D6 .'
    C = 'E6 . E6 C6 . E6 . . | D6 . D6 B5 . D6 . . | C6 . B5 A5 . E5 . . | F5 . A5 . C6 . . . | E6 . D6 C6 . G5 . . | B5 . D6 . G5 . A5 B5 | C6 . A5 . B5 . D6 . | C6 . . . - - - -'
    L.melodi('kun', A, 0, -12, .74, .8); L.melodi('mar', A, 0, v=.66); L.melodi('siul', B, 8, v=.7); L.melodi('mar', B, 8, v=.5); L.melodi('kun', C, 16, -12, .82, .82); L.melodi('siul', C, 16, v=.55); L.melodi('gen', C, 16, v=.45)
    for b in range(24):
        i = b // 8
        genjreng(L, 'uke', b, [(.5, .2, .8, 1), (1.5, .2, .9, 1), (2.5, .2, .8, 1), (3.5, .2, .9, 1)] + ([(3, .1, .5, -1)] if b % 2 else []), 69, 4, .6, .008); genjreng(L, 'git', b, [(0, .4, .7, 1), (1, .2, .5, 1), (2, .4, .7, 1), (3, .2, .5, 1)], 60, 3, .5)
        garis_bas(L, 'bas', b, 0, [(0, .8, 'r', 1), (1, .5, 'k', .7), (2, .8, 'r', .95), (3, .4, 'k', .7)] + ([(3.5, .4, 'd', .65)] if b % 2 else []))
        for k in ([1.5, 3.5] if i == 1 else [3, 3.5] if b % 2 else []): [L.bunyi('kun2', b, k, .3, m, .55) for m in suara(L.ak(b, k), 62, 1, None)]
        if i: karpet(L, 'pad', b, v=.6)
        if b % 8 == 7: [L.bunyi('gen', b, 1 + k / 4, 1, [79, 84, 88, 91, 96, 91, 96, 100][k], .5) for k in range(8)]
        tabuh(L, 'kick', b, [(0, .9), (2, .85)] + ([(2.5, .5)] if b % 2 else [])); tabuh(L, 'dung', b, [(.5, .5), (1.5, .6), (3.5, .6)]); tabuh(L, 'snare', b, [(1, .8), (3, .85), (1.75, .3), (3.75, .35)] + ([(3.25, .5), (3.5, .7)] if b % 8 == 7 else [])); tabuh(L, 'tepuk', b, [(1, .8), (3, .85)]); tabuh(L, 'kerincing', b, [(k / 2, .85 if k % 2 else .5) for k in range(8)]); tabuh(L, 'simbal', b, [(0, .8)] if b % 8 == 0 else [])
    return L, 126


def tegang(bpm, a8, a16):
    """Lapisan saat kartu di tumpukan hampir habis: hanya ketukan, dua birama, bisa ditumpuk di atas lagu apa saja."""
    L = Lagu(bpm, 'Am Am Am Am', a8, a16, 7)
    L.jalur('kocok', 'kocok', -8, -.3, .1, 'ketuk'); L.jalur('rim', 'rim', -9, .3, .2, 'ketuk'); L.jalur('dung', 'dung', -5, 0, .14, 'ketuk'); L.jalur('jentik', 'jentik', -14, .1, .2, 'ketuk')
    for b in range(4):
        tabuh(L, 'kocok', b, [(k / 4, [.9, .5, .7, .55][k % 4]) for k in range(16)]); tabuh(L, 'rim', b, [(k, .7 if k % 2 == 0 else .5) for k in range(4)] + ([(3.5, .5)] if b % 2 else [])); tabuh(L, 'dung', b, [(0, .8), (.375, .5), (2, .8), (2.375, .5)]); tabuh(L, 'jentik', b, [(k + .5, .6) for k in range(4)] if b % 2 else [])
    y = L.M.jadi(gaung(.9, .012, 3800))
    y = y * db(-25 - keras(y))
    return batasi(y, -5)


LAGU = dict(senja=senja, malam=malam, pantai=pantai, sawah=sawah, kota=kota, menang=menang)
KETUKAN = dict(senja=-10, malam=-7.5, pantai=-8, sawah=-12, kota=-5.5, menang=-6)  # dB terhadap lagunya


def main(ke, nama):
    L, bpm = LAGU[nama]()
    S, G = L.jadi(KETUKAN[nama], ruang=(1.9, .022, 3600) if nama == 'sawah' else (1.2, .016, 4000))
    X = sum(S.values())
    for n, x in S.items(): x.astype('<f4').tofile(f'{ke}/{nama}-{n}.f32')
    if nama != 'menang': tegang(bpm, L.a8, L.a16).astype('<f4').tofile(f'{ke}/{nama}-tegang.f32')
    json.dump(dict(bpm=bpm, birama=L.n, lama=L.M.n / SR), open(f'{ke}/{nama}.json', 'w'))
    print(f"{nama:7s} {L.M.n / SR:5.1f} dtk  keras {keras(X):6.1f}  dasar {keras(S['dasar']):6.1f}  ketuk {keras(S['ketuk']):6.1f}  puncak {20 * np.log10(np.abs(X).max()):5.1f}  geser {np.round(G, 1)}  pita {np.round(pita(X), 1)}", flush=True)


if __name__ == '__main__':
    for n in sys.argv[2:] or LAGU: main(sys.argv[1], n)
