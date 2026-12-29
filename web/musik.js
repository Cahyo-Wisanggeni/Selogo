// Musik dan suasana SELOGO: satu lagu dan satu bunyi sekitar untuk tiap latar. Tidak ada berkas audio.
// Tiap alat musik dihitung sekali menjadi potongan suara pendek (dawai, bilah, gendang), disimpan, lalu diputar ulang dengan nada yang digeser. Jadi memainkan satu nada hanya butuh dua simpul Web Audio.
(function (root) {
  'use strict';
  const BK = root.BK = root.BK || {}, SUMBER = root.document?.currentScript?.src, { sin, exp, PI, floor, round, min, max, random, tanh } = Math, TAU = PI * 2;
  const HZ = m => 440 * 2 ** ((m - 69) / 12), HURUF = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const nada = s => 12 * (+s.at(-1) + 1) + HURUF[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);

  /* ---------- alat musik: fungsi (sr, frekuensi) -> [contoh suara, frekuensi sebenarnya] ---------- */
  function dawai(sr, f, { len = 1.4, t60 = 1.6, terang = .6, petik = .18, badan = 0 }) { // senar petik (Karplus-Strong)
    const N = max(2, floor(sr / f - .5)), n = floor(sr * len), y = new Float32Array(n), g = 10 ** (-3 * N / (sr * t60)), c = max(1, floor(N * petik)), e = new Float32Array(N); let lp = 0, rata = 0;
    for (let i = 0; i < N; i++) { lp += (random() * 2 - 1 - lp) * terang; e[i] = lp; rata += lp; } rata /= N;
    for (let i = 0; i < N; i++) y[i] = (e[i] - rata) - (e[(i - c + N) % N] - rata) * .7;
    for (let i = N; i < n; i++) y[i] = g * .5 * (y[i - N] + y[i - N - 1 < 0 ? 0 : i - N - 1]);
    if (badan) for (let i = 0; i < n; i++) { const t = i / sr; y[i] += badan * sin(TAU * f * t) * exp(-t * 3.2) * min(1, t * 300); }
    return rapikan(y, sr, sr / (N + .5));
  }
  const bilah = (sr, f, len, part) => { const n = floor(sr * len), y = new Float32Array(n); for (const [r, a, d] of part) { if (f * r > sr * .45) continue; const w = TAU * f * r / sr, k = exp(-1 / (sr * d)); let e = a; for (let i = 0; i < n; i++, e *= k) y[i] += e * sin(w * i); } return rapikan(y, sr, f); };
  function rapikan(y, sr, f, puncak = .9) { let m = 0; for (const v of y) m = max(m, Math.abs(v)); const g = puncak / (m || 1), a = floor(sr * .0012), z = floor(sr * .03), n = y.length; for (let i = 0; i < n; i++) y[i] *= g * min(1, i / a) * min(1, (n - i) / z); return [y, f]; }
  const pukul = (sr, len, fn) => { const y = new Float32Array(floor(sr * len)); fn(y, sr); return rapikan(y, sr, 1); };
  const kulit = (y, sr, f0, f1, turun, d, a = 1) => { let p = 0; for (let i = 0; i < y.length; i++) { const t = i / sr; p += TAU * (f1 + (f0 - f1) * exp(-t / turun)) / sr; y[i] += a * sin(p) * exp(-t / d); } };
  const desis = (y, sr, lo, hi, d, a = 1, mulai = 0) => { let l = 0, h = 0; const kl = 1 - exp(-TAU * hi / sr), kh = 1 - exp(-TAU * lo / sr); for (let i = floor(mulai * sr); i < y.length; i++) { const x = random() * 2 - 1; l += (x - l) * kl; h += (l - h) * kh; y[i] += a * (l - h) * exp(-(i / sr - mulai) / d); } };
  // Penapis dua kutub di tempat, untuk memahat derau.
  function saring(y, sr, tipe, f, q = .7) { const w = TAU * min(f, sr * .45) / sr, c = Math.cos(w), al = sin(w) / (2 * q), a0 = 1 + al, a1 = -2 * c, a2 = 1 - al, [b0, b1, b2] = tipe === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : tipe === 'hp' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const x = y[i], v = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = v; y[i] = v; } return y; }
  const derau = n => { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = random() * 2 - 1; return y; };
  // Satu orang bersorak: sumber gergaji lewat dua ruang mulut yang bergerak dari "u" ke "a", ditambah napas.
  function orang(y, sr, mulai, lama, f0, buka, kuat) { let p = random(), l1 = 0, b1 = 0, l2 = 0, b2 = 0, F1 = 0, F2 = 0, f = f0; const a = floor(mulai * sr), n = min(y.length - a, floor(lama * sr)), getar = 4.5 + random() * 2, fase = random() * 6; for (let i = 0; i < n; i++) { const u = i / n; if (!(i & 31)) { const t = i / sr, m = min(1, u * 5) * buka; f = f0 * (.82 + .3 * sin(PI * min(1, u * 1.5) * .62) - .2 * u * u) * (1 + .018 * sin(TAU * getar * t + fase) + (random() - .5) * .012); F1 = 2 * sin(PI * (380 + 420 * m) / sr); F2 = 2 * sin(PI * (840 + 520 * m) / sr); }
    p += f / sr; if (p > 1) p -= 1; const x = (p * 2 - 1) * .8 + (random() * 2 - 1) * .22; l1 += F1 * b1; b1 += F1 * (x - l1 - .16 * b1); l2 += F2 * b2; b2 += F2 * (x - l2 - .14 * b2); y[a + i] += kuat * (b1 + b2 * .7) * min(1, u * 9) * (1 - u) ** .8; } }
  const EFEK = new Set(['geser', 'jepret', 'taruh', 'simbal', 'ramai', 'riuh']); // bunyi bukan nada; angka di belakangnya memilih variannya
  const ALAT = {
    geser: (sr, v) => { const n = floor(sr * (.13 + v * .018)), y = derau(n); let g = 0; for (let i = 0; i < n; i++) { const u = i / n; if (!(i % 90)) g = .45 + random() * .55; y[i] *= sin(PI * u ** .7) ** 1.6 * g; } saring(y, sr, 'bp', 2500 + v * 260, .75); saring(y, sr, 'lp', 6200, .6); return rapikan(y, sr, 1); }, // kartu bergesek dengan kartu
    jepret: (sr, v) => { const n = floor(sr * .13), y = new Float32Array(n); for (const [f, a, d] of [[640, .7, .012], [1180, 1, .009], [1990, .6, .006], [3150, .3, .004]]) { const w = TAU * f * (.94 + v * .05) / sr; for (let i = 0; i < n; i++) y[i] += a * sin(w * i) * exp(-i / sr / d); } desis(y, sr, 700, 5200, .007, .9); kulit(y, sr, 210, 150, .02, .028, .7); return rapikan(y, sr, 1); }, // ujung kartu mengenai meja
    taruh: (sr, v) => { const n = floor(sr * .24), y = new Float32Array(n); kulit(y, sr, 190 + v * 12, 92, .022, .05, 1); desis(y, sr, 260, 1700, .024, .9); desis(y, sr, 1500, 5200, .008, .28); return rapikan(y, sr, 1); }, // kartu rebah di taplak
    simbal: (sr, v) => { const n = floor(sr * 2.6), y = derau(n); for (let i = 0; i < n; i++) { const t = i / sr; let m = 0; for (const f of [2310, 3170, 4130, 5270, 6410]) m += sin(TAU * f * (1 + v * .02) * t + f); y[i] = (y[i] * .8 + m * .13) * min(1, t * 130) * (.6 * exp(-t * 7) + .4 * exp(-t * 1.7)); } saring(y, sr, 'hp', 1900, .6); saring(y, sr, 'lp', 9500, .6); return rapikan(y, sr, 1); },
    ramai: (sr, v) => { const y = new Float32Array(floor(sr * 5)); for (let k = 0; k < 26; k++) orang(y, sr, random() * .5 + (k > 17 ? 1 + random() * 1.4 : 0), 1.5 + random() * 2.1, k % 3 ? 235 + random() * 150 : 135 + random() * 70, k % 4 ? .75 + random() * .3 : .1, .6 + random() * .6); saring(y, sr, 'hp', 220, .7); saring(y, sr, 'lp', 3900, .6); return rapikan(y, sr, 1); },
    riuh: (sr, v) => { const n = floor(sr * 6), y = new Float32Array(n), z = new Float32Array(floor(sr * .07)); for (let k = 0; k < 34; k++) { const f = 850 + random() * 1500, d = .006 + random() * .008, jeda = .19 + random() * .11, a = .35 + random() * .65; for (let i = 0; i < z.length; i++) z[i] = (random() * 2 - 1) * exp(-i / sr / d) + (i > 260 ? (random() * 2 - 1) * .3 * exp(-(i - 260) / sr / d) : 0); saring(z, sr, 'bp', f, 1.1); for (let t = random() * .5; t < 5.8; t += jeda * (.9 + random() * .2)) { const o = floor(t * sr), g = a * min(1, t * 1.6 + .1) * min(1, (5.9 - t) / 2.6) * (.7 + random() * .3); for (let i = 0; i < z.length && o + i < n; i++) y[o + i] += z[i] * g; } } saring(y, sr, 'lp', 5200, .6); return rapikan(y, sr, 1); }, // tepuk tangan banyak orang, masing-masing dengan iramanya sendiri
    timpani: (sr, f) => { const [y] = bilah(sr, f, 1.7, [[1, 1, .62], [1.5, .5, .36], [1.98, .32, .26], [2.44, .18, .16], [2.9, .1, .1]]); desis(y, sr, 120, 1300, .02, .5); return rapikan(y, sr, f); },
    hampar: (sr, f) => { const n = floor(sr * 4.4), y = new Float32Array(n), H = min(9, floor(3200 / f)); for (let h = 1; h <= H; h++) for (const [g, s] of [[.9972, 1], [1.0031, 2], [1.0006, 4]]) { const w = TAU * f * h * g / sr, a = 1 / h ** 1.75, q = s * h * 1.7; for (let i = 0; i < n; i++) y[i] += a * sin(w * i + q); } for (let i = 0; i < n; i++) { const t = i / sr; y[i] *= min(1, t / .55) ** 1.5 * min(1, (4.4 - t) / 1.1); } return rapikan(y, sr, f); }, // akor lembut yang mengisi latar
    nilon: (sr, f) => dawai(sr, f, { len: 1.7, t60: 2.1, terang: .42, badan: .12 }),
    cuk: (sr, f) => dawai(sr, f, { len: .8, t60: .85, terang: .5, petik: .16, badan: .1 }),
    kacapi: (sr, f) => dawai(sr, f, { len: 2.2, t60: 3, terang: .6, petik: .13, badan: .08 }),
    bas: (sr, f) => dawai(sr, f, { len: 1.1, t60: 1.4, terang: .16, petik: .3, badan: .7 }),
    slap: (sr, f) => dawai(sr, f, { len: .8, t60: 1.2, terang: .5, petik: .1, badan: .6 }),
    marimba: (sr, f) => bilah(sr, f, .8, [[1, 1, .22], [3.93, .3, .06], [9.2, .12, .02]]),
    bel: (sr, f) => bilah(sr, f, 1.8, [[1, 1, .7], [2.76, .35, .3], [5.4, .16, .12]]),
    bonang: (sr, f) => bilah(sr, f, 1.6, [[1, 1, .42], [1.52, .3, .2], [2.41, .22, .16], [3.9, .1, .07]]),
    saron: (sr, f) => bilah(sr, f, 2, [[1, 1, .6], [1.004, .5, .7], [2.71, .3, .22], [5.15, .14, .07]]),
    gong: (sr, f) => bilah(sr, f, 4.2, [[1, 1, 1.6], [1.012, .8, 1.7], [1.49, .35, .7], [2.02, .3, .6], [2.9, .14, .3]]),
    rhodes: (sr, f) => { const n = floor(sr * 1.8), y = new Float32Array(n), w = TAU * f / sr; for (let i = 0; i < n; i++) { const t = i / sr; y[i] = sin(w * i + 1.5 * exp(-t * 4) * sin(w * i)) * exp(-t * 1.9) + .16 * sin(w * 14 * i) * exp(-t * 26) * (f < 900 ? 1 : 0); } return rapikan(y, sr, f); },
    organ: (sr, f) => { const n = floor(sr * 2.2), y = new Float32Array(n), w = TAU * f / sr; let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += w * (1 + .0045 * sin(TAU * 5.8 * t) * min(1, t * 4)); y[i] = (sin(p) + .5 * sin(2 * p) + .42 * sin(3 * p) + .2 * sin(4 * p) + .12 * sin(6 * p) + .3 * sin(p * 1.004)) * min(1, t * 60); } return rapikan(y, sr, f); },
    tiup: (sr, f) => { const n = floor(sr * 2.3), y = new Float32Array(n), w = TAU * f / sr, H = min(16, floor(sr * .42 / f)); for (let h = 1; h <= H; h++) { let v = 0; for (let i = 0; i < n; i++) { if (!(i & 63)) { const t = i / sr, buka = min(1, t * 22) * (.45 + .55 * exp(-t * 3)); v = exp(-h * h / (160 * buka * buka + 4)) / h; } y[i] += v * (sin(w * h * i) + sin(w * h * 1.004 * i + h)) * min(1, (n - i) / sr / .9); } } return rapikan(y, sr, f); },
    kick: sr => pukul(sr, .4, y => { kulit(y, sr, 170, 48, .035, .13); desis(y, sr, 900, 6000, .004, .3); }),
    snare: sr => pukul(sr, .3, y => { kulit(y, sr, 240, 185, .02, .05, .6); desis(y, sr, 900, 9000, .07, .8); }),
    sapu: sr => pukul(sr, .3, y => desis(y, sr, 1800, 9000, .08, 1)),
    rim: sr => pukul(sr, .1, y => { kulit(y, sr, 1750, 1650, .01, .012); kulit(y, sr, 820, 800, .01, .02, .7); }),
    hat: sr => pukul(sr, .08, y => desis(y, sr, 5200, 11000, .014, 1)),
    buka: sr => pukul(sr, .35, y => desis(y, sr, 5200, 11000, .09, 1)),
    kocok: sr => pukul(sr, .12, y => { for (let i = 0; i < y.length; i++) { const t = i / sr; y[i] = (random() * 2 - 1) * min(1, t * 45) * exp(-max(0, t - .02) / .022); } let h = 0; for (let i = 0; i < y.length; i++) { h += (y[i] - h) * .55; y[i] -= h; } }),
    dung: sr => pukul(sr, .5, y => { kulit(y, sr, 150, 74, .07, .17); kulit(y, sr, 300, 150, .05, .06, .3); }),
    det: sr => pukul(sr, .35, y => { kulit(y, sr, 175, 250, .12, .12); desis(y, sr, 500, 3000, .008, .2); }), // kulit yang ditekan: nadanya naik
    tak: sr => pukul(sr, .14, y => { kulit(y, sr, 640, 520, .01, .03); desis(y, sr, 1200, 7000, .014, .8); }),
    tepuk: sr => pukul(sr, .25, y => { for (const d of [0, .011, .023]) desis(y, sr, 900, 5000, d ? .05 : .008, .8, d); }),
    pasir: sr => pukul(sr, 1.2, y => desis(y, sr, 3000, 15000, .34, 1)),
  };
  const GENDANG = new Set(['kick', 'snare', 'sapu', 'rim', 'hat', 'buka', 'kocok', 'dung', 'det', 'tak', 'tepuk', 'pasir']);

  /* ---------- lagu: melodi per birama, delapan ketuk; '.' menahan nada, '-' diam ---------- */
  const urai = s => s.trim().split(/\s*\|\s*/).map(b => { const a = b.split(/\s+/), r = []; a.forEach((x, i) => { if (x === '.' || x === '-') return; let n = 1; while (a[i + n] === '.') n++; r.push([i, nada(x), n]); }); return r; });
  const akor = s => s.trim().split(/\s+/);
  // akor: [bas, tiga nada petikan]
  const AKOR = { C: [48, 60, 64, 67], G: [43, 59, 62, 67], F: [41, 60, 65, 69], A7: [45, 61, 64, 67], Am: [45, 60, 64, 69], Dm: [50, 57, 62, 65], Em: [40, 59, 64, 67], E: [40, 59, 64, 68], D: [50, 57, 62, 66], Bm: [47, 59, 62, 66],
    Dm9: [38, 60, 64, 65], G13: [43, 59, 64, 65], Bb: [46, 57, 62, 65], Aalt: [45, 61, 65, 67], Gm: [43, 58, 62, 65], Eb: [39, 58, 62, 67] };
  const LAGU = [
    { // 0 Senja: keroncong, cuk dan cak saling mengisi
      bpm: 92, ayun: .1, kanal: { bas: [0, .1], cuk: [-.35, .16], cak: [.38, .16], gitar: [-.15, .2], lagu: [.08, .34], ketuk: [.1, .1] },
      akor: akor('C A7 F G C A7 Dm C Dm G Em A7 Dm G C G'),
      melodi: urai('E5 . G5 . A5 G5 E5 . | A5 . G5 E5 . C5 . . | F5 . A5 . C6 A5 F5 . | G5 . . E5 D5 . . . | E5 . G5 . A5 G5 E5 . | C6 . A5 G5 . E5 . . | D5 . F5 . A5 . G5 . | E5 D5 C5 . . . - - | F5 . A5 . G5 F5 E5 D5 | D5 . G5 . F5 . D5 . | E5 . G5 . B5 A5 G5 . | A5 . . G5 E5 . C#5 . | D5 . F5 . A5 . G5 F5 | B5 . A5 G5 F5 . D5 . | E5 . . . C5 . . . | - - D5 E5 F5 . G5 .'),
      main(o, k, c, l, r) {
        const b = o.bar % 2; if (k === 0) o.p('bas', 'bas', c[0], .62, 4); if (k === 8) o.p('bas', 'bas', c[0] + 7 > 55 ? c[0] - 5 : c[0] + 7, .52, 4); if (k === 14 && b) o.p('bas', 'bas', c[0] + 4, .34, 2);
        if (k % 4 === 2) for (let i = 1; i < 4; i++) o.p('cuk', 'cuk', c[i] + 12, .2, 2, i * .011); // kocokan di ketukan ringan
        if (k % 2 === 0 && k % 4 !== 2) o.p('cak', 'cuk', c[1 + (k / 2 + b) % 3] + 12, .13, 1.5); if (l > 0 && k % 2 && k % 4 === 3) o.p('cak', 'cuk', c[1 + (k >> 1) % 3] + 12, .09, 1);
        if (r % 2 && k % 2 === 0) o.p('gitar', 'nilon', c[[1, 2, 3, 2, 3, 2, 1, 2][k / 2]] - (k ? 0 : 12), .2, 3); else if (k === 12 && b) [0, 1, 2, 3].forEach(i => o.p('gitar', 'nilon', c[1] - 5 + [0, 2, 4, 5][i], .2, 1.5, i * o.enam * .5));
        if (l > 0 && k % 2 === 0) o.p('ketuk', 'kocok', 0, k % 4 ? .1 : .055);
        if (l > 1) { if (k === 0 || k === 7 || k === 10) o.p('ketuk', 'dung', 0, .4); if (k === 4 || k === 12 || k === 15) o.p('ketuk', 'tak', 0, .2); if (k === 14) o.p('ketuk', 'det', 0, .26); }
      },
      penyanyi: r => (r % 4 === 1 ? ['nilon', .5, 0] : ['suling', .15, 0]),
    },
    { // 1 Malam: pasar malam, organ komidi putar di atas gendang
      bpm: 108, ayun: .03, kanal: { bas: [0, .06], gitar: [-.4, .16], lagu: [.12, .26], bel: [.42, .4], ketuk: [-.06, .1], kecrek: [.3, .08] },
      akor: akor('Am Am Dm E Am F E Am C G Am E F C E E'),
      melodi: urai('A5 . E5 . A5 B5 C6 B5 | A5 . E5 . C5 . E5 . | F5 . A5 . F5 E5 D5 . | E5 . G#5 . B5 . . . | C6 . B5 . A5 . E5 . | F5 . A5 . C6 B5 A5 . | G#5 . B5 . A5 G#5 E5 . | A5 . . . - - - - | G5 . E5 . G5 A5 C6 . | B5 . G5 . D5 . . . | C6 . B5 A5 . E5 . . | E5 . G#5 . B5 . D6 . | C6 . A5 . F5 . A5 . | G5 . E5 . C5 . E5 . | G#5 . . A5 B5 . . . | E5 . F5 . G#5 . B5 .'),
      main(o, k, c, l, r) {
        const f = c[0] + 7 > 53 ? c[0] - 5 : c[0] + 7; if ([0, 6, 8, 12].includes(k)) o.p('bas', 'bas', k === 6 || k === 12 ? f : c[0], k ? .46 : .6, 2);
        if (k % 4 === 2) for (let i = 1; i < 4; i++) o.p('gitar', 'cuk', c[i] + 12, .15, .9, i * .006);
        if (r % 2 && k % 4 === 0) o.p('bel', 'bel', c[1 + (k / 4 + o.bar) % 3] + 24, .11, 6); if (k === 0 && o.bar % 4 === 3) [0, 1, 2].forEach(i => o.p('bel', 'bel', c[1 + i] + 24, .09, 6, i * o.enam * 2));
        const g = l > 0 ? 1 : .55; if (k === 0 || k === 10) o.p('ketuk', 'dung', 0, .42 * g); if (k === 6 || k === 14) o.p('ketuk', 'det', 0, .32 * g); if ([4, 12].includes(k) || (l > 0 && k === 7)) o.p('ketuk', 'tak', 0, .22 * g);
        if (l > 0 && k % 2 === 0) o.p('kecrek', 'hat', 0, k % 4 === 2 ? .12 : .06); if (l > 1) { if (k % 2) o.p('kecrek', 'hat', 0, .05); if (k === 4 || k === 12) o.p('ketuk', 'tepuk', 0, .24); if (k > 11 && o.bar % 4 === 3) o.p('ketuk', 'tak', 0, .12 + (k - 11) * .05); }
      },
      penyanyi: r => (r % 3 === 2 ? ['bel', .24, 12] : ['organ', .12, 0]),
    },
    { // 2 Pantai: ukulele santai, marimba, dan kerang yang dikocok
      bpm: 98, ayun: .06, kanal: { bas: [0, .06], uke: [-.32, .16], lagu: [.16, .3], hias: [.4, .36], ketuk: [.08, .1], kecrek: [-.4, .08] },
      akor: akor('G Em C D G Em Am D C D Bm Em C D G G'),
      melodi: urai('B4 . D5 . B4 A4 G4 . | E4 . G4 . B4 . A4 G4 | C5 . B4 A4 . G4 E4 . | F#4 . A4 . D5 . . . | B4 . D5 . E5 D5 B4 . | G4 . B4 . A4 G4 E4 . | C5 . . B4 A4 . G4 . | A4 . F#4 . D4 . . . | E4 . G4 . C5 . B4 G4 | F#4 . A4 . D5 . C5 A4 | B4 . A4 F#4 . D4 . . | G4 . . B4 . . E4 . | E4 . G4 . C5 . D5 E5 | D5 . C5 A4 . F#4 . . | G4 . . . B4 . D5 . | G5 . . . - - - -'),
      main(o, k, c, l, r) {
        const f = c[0] + 7 > 54 ? c[0] - 5 : c[0] + 7; if (k === 0) o.p('bas', 'bas', c[0], .6, 3); if (k === 6) o.p('bas', 'bas', c[0], .36, 1.5); if (k === 8) o.p('bas', 'bas', f, .5, 3); if (k === 14) o.p('bas', 'bas', f, .3, 1.5);
        const s = [0, 4, 6, 10, 12, 14].indexOf(k); if (s >= 0) for (let i = 1; i < 4; i++) { const j = s % 2 ? 4 - i : i; o.p('uke', 'cuk', c[j] + 12, k === 4 || k === 12 ? .2 : .12, 2, i * .012); }
        if (r % 2 && [0, 3, 6, 9, 12].includes(k)) o.p('hias', 'marimba', c[1 + (k / 3 + o.bar) % 3] + 24, .13, 3);
        o.p('kecrek', 'kocok', 0, [.12, .04, .07, .04][k % 4] * (l > 0 ? 1 : .6)); if (l > 0) { if (k === 4 || k === 12) o.p('ketuk', 'rim', 0, .16); if (k === 0 || k === 7) o.p('ketuk', 'dung', 0, .3); }
        if (l > 1) { if (k === 10 || k === 11 || k === 14) o.p('ketuk', 'det', 0, .22); if (k === 4 || k === 12) o.p('ketuk', 'sapu', 0, .2); if (k === 0 || k === 8) o.p('ketuk', 'kick', 0, .34); }
      },
      penyanyi: r => (r % 4 === 1 ? ['suling', .13, 12] : r % 4 === 3 ? ['nilon', .5, 0] : ['marimba', .42, 12]),
    },
    { // 3 Sawah: laras pelog degung, suling di atas bonang dan kacapi
      bpm: 76, ayun: 0, kanal: { gong: [0, .3], bonang: [-.36, .3], saron: [.36, .3], kacapi: [-.12, .26], lagu: [.1, .5], ketuk: [.05, .14] },
      akor: akor('C C F G C B F C E F G C F E B C').map(x => x), dasar: { C: 48, F: 41, G: 43, B: 47, E: 40 },
      melodi: urai('G5 . . F5 E5 . . . | C5 . E5 F5 G5 . . . | B5 . . C6 B5 G5 . . | F5 . G5 . E5 . . . | C6 . . B5 G5 . F5 . | G5 . . . - - F5 E5 | F5 . E5 . C5 . B4 . | C5 . . . . . - - | E5 . . G5 F5 . . . | F5 . G5 . B5 . . . | C6 . B5 . G5 . . F5 | G5 . . . . . - - | B5 . C6 . E6 . . C6 | B5 . . G5 F5 . E5 . | F5 . . E5 C5 . B4 . | C5 . . . . . - -'),
      main(o, k, _c, l, r) {
        const T = [60, 64, 65, 67, 71, 72, 76, 77], b = this.dasar[this.akor[o.bar]], i0 = max(0, T.findIndex(x => x % 12 === b % 12)); if (k === 0 && o.bar % 4 === 0) o.p('gong', 'gong', 36, .6, 60); else if (k === 0 && o.bar % 2 === 0) o.p('gong', 'gong', 43, .3, 30); if (k === 0 || k === 8) o.p('kacapi', 'bas', b, .4, 7);
        if (k % 2 === 0) o.p('kacapi', 'kacapi', T[(i0 + [0, 2, 4, 2, 5, 4, 2, 1][k / 2]) % 8], .2, 5); // kacapi mengalir
        if (k % 4 === 2) o.p('bonang', 'bonang', T[(i0 + (k >> 2) + o.bar) % 5] + 12, .14, 4); if (k % 4 === 0 && l > 0) o.p('bonang', 'bonang', T[(i0 + 2 + (k >> 2)) % 5] + 12, .1, 4);
        if (r % 2 || l > 1) if (k % 4 === 0) o.p('saron', 'saron', T[(i0 + [0, 2, 1, 3][k / 4]) % 5] + 12, .15, 6);
        if (l > 0) { if (k === 0) o.p('ketuk', 'dung', 0, .34); if (k === 6 || k === 11) o.p('ketuk', 'det', 0, .2); if (k === 8 || k === 14) o.p('ketuk', 'tak', 0, .13); } if (l > 1) { if (k === 3 || k === 10) o.p('ketuk', 'dung', 0, .28); if (k % 2) o.p('ketuk', 'tak', 0, .07); if (k % 4 === 2) o.p('ketuk', 'kocok', 0, .08); }
      },
      penyanyi: r => (r % 4 === 3 ? ['saron', .26, 0] : ['suling', .16, 0]),
    },
    { // 4 Kolase: funk malam kota, bas dicabut dan tiupan pendek
      bpm: 112, ayun: .13, kanal: { bas: [0, .02], keys: [-.3, .2], lagu: [.18, .24], tiup: [.36, .22], ketuk: [0, .07], hat: [-.24, .05] },
      akor: akor('Dm9 G13 Dm9 G13 Bb Aalt Dm9 Dm9 Gm G13 Dm9 Dm9 Eb Bb Aalt Aalt'),
      melodi: urai('A5 . F5 G5 . D5 . . | - - F5 G5 A5 . C6 . | A5 . G5 F5 . D5 . . | - - - - E5 F5 G5 . | F5 . D5 . F5 G5 A5 . | G5 . E5 . C#5 . E5 . | D5 . . . . . - - | - - A4 C5 D5 . F5 . | Bb5 . A5 G5 . D5 . . | B5 . A5 G5 . F5 . . | A5 . F5 D5 . . F5 . | D5 . . . - - - - | G5 . Bb5 . D6 . Bb5 . | A5 . F5 . D5 . F5 . | E5 . G5 . C#6 . . . | A5 . . . - - - -'),
      main(o, k, c, l, r) {
        const b = c[0] < 41 ? c[0] : c[0] - 0, riff = o.bar % 2 ? { 0: 0, 3: 12, 6: 7, 8: 0, 11: 10, 14: 12 } : { 0: 0, 2: 0, 5: 12, 7: 10, 10: 7, 12: 3, 14: 5 }; if (k in riff) o.p('bas', 'slap', b + riff[k], k ? .4 : .56, 1.6);
        const st = o.bar % 2 ? [2, 5, 11] : [4, 7, 12]; if (st.includes(k)) for (let i = 1; i < 4; i++) o.p('keys', 'rhodes', c[i], .15, k === st[1] ? 1.2 : 2.6);
        const g = l > 0 ? 1 : .6; if ([0, 7, 10].includes(k)) o.p('ketuk', 'kick', 0, .5 * g); if (k === 4 || k === 12) { o.p('ketuk', l > 0 ? 'snare' : 'rim', 0, l > 0 ? .3 : .16); if (l > 1) o.p('ketuk', 'tepuk', 0, .2); } if (l > 0 && (k === 9 || k === 15)) o.p('ketuk', 'snare', 0, .06);
        if (k % 2 === 0) o.p('hat', k === 14 && o.bar % 2 ? 'buka' : 'hat', 0, k % 4 === 2 ? .13 : .08); else if (l > 0) o.p('hat', 'hat', 0, .045);
        if (l > 1 || r % 2) if (o.bar % 4 === 3 ? [10, 13].includes(k) : o.bar % 4 === 1 && k === 6) for (let i = 1; i < 4; i++) o.p('tiup', 'tiup', c[i] + 12, .1, k === 13 ? 2.4 : 1);
      },
      penyanyi: r => (r % 4 === 1 ? ['tiup', .15, -12] : r % 4 === 3 ? ['bel', .2, 0] : ['rhodes', .36, 0]),
    },
    { // 5 Kemenangan: pawai riang saat papan hasil tampil. Ketukannya sama dengan fanfare menang di sound.js, jadi langsung menyambung
      bpm: 136, ayun: .08, kanal: { bas: [0, .06], uke: [-.36, .16], lagu: [.1, .28], tiup: [.34, .3], bel: [.45, .4], ketuk: [.02, .1], kecrek: [-.3, .1] },
      akor: akor('C Am F G C Am Dm G F G Em Am Dm G C G'),
      melodi: urai('E5 . G5 . C6 . G5 E5 | A5 . . G5 E5 . C5 . | F5 . A5 . C6 . A5 F5 | G5 . . . D5 . . . | E5 . G5 . C6 . D6 C6 | A5 . C6 . E6 . . . | D6 . C6 A5 F5 . A5 . | G5 . B5 . D6 . . . | C6 . A5 C6 . A5 F5 . | B5 . G5 B5 . G5 D5 . | B5 . G5 . E5 . G5 B5 | C6 . . B5 A5 . . . | F5 . A5 . D6 . C6 A5 | B5 . D6 . B5 G5 A5 B5 | C6 . . G5 C6 . . . | D6 . B5 . G5 . - -'),
      main(o, k, c, l, r) {
        const f = c[0] + 7 > 53 ? c[0] - 5 : c[0] + 7, akhir = o.bar % 4 === 3; if (k === 0 || k === 8) o.p('bas', 'bas', k ? f : c[0], .56, 3); if (k === 6 || k === 14) o.p('bas', 'bas', k === 6 ? c[0] : f, .34, 1.6);
        if (k % 4 === 2) for (let i = 1; i < 4; i++) o.p('uke', 'cuk', c[i] + 12, .17, 1.6, i * .009); if (k % 8 === 7) for (let i = 3; i > 0; i--) o.p('uke', 'cuk', c[i] + 12, .09, 1, (3 - i) * .008);
        const s = akhir ? [0, 6, 10, 12] : o.bar % 2 ? [6, 10] : [0, 6]; if (s.includes(k)) for (let i = 1; i < 4; i++) o.p('tiup', 'tiup', c[i], .085, k === 12 ? 3.4 : 1.4); // tiupan pendek menyahut lagunya
        if (r % 2 ? k % 2 === 0 : akhir && k > 7 && k % 2 === 0) o.p('bel', 'bel', c[1 + (k / 2) % 3] + (k > 7 ? 24 : 12), .09, 3); if (k === 0 && o.bar % 8 === 0) o.p('kecrek', 'pasir', 0, .3);
        if (k === 0 || k === 6 || k === 10) o.p('ketuk', 'dung', 0, .4); if (k === 14 || (akhir && k === 11)) o.p('ketuk', 'det', 0, .28); if (k === 0 || k === 8) o.p('ketuk', 'kick', 0, .36); if (k === 4 || k === 12) { o.p('ketuk', 'tepuk', 0, .26); o.p('ketuk', 'snare', 0, .13); } if (akhir && k > 11) o.p('ketuk', 'snare', 0, .06 + (k - 12) * .04);
        if (k % 2 === 0) o.p('kecrek', 'kocok', 0, k % 4 === 2 ? .15 : .08);
      },
      penyanyi: r => [['tiup', .15, 0], ['marimba', .42, 0], ['suling', .13, 0]][r % 3],
    },
  ];

  /* ---------- pemutar ---------- */
  function musik(A) { // A: { ctx, hiss, keluar (bus musik), alam (bus suasana) }
    const { ctx, hiss } = A, sr = ctx.sampleRate, laci = new Map(), terang = ctx.createBiquadFilter(), ringan = ctx.createBiquadFilter(), lem = ctx.createDynamicsCompressor(); let gaung = null;
    terang.type = 'highshelf'; terang.frequency.value = 2600; terang.gain.value = 2.5; ringan.type = 'lowshelf'; ringan.frequency.value = 120; ringan.gain.value = -4; lem.threshold.value = -24; lem.knee.value = 20; lem.ratio.value = 2.4; lem.attack.value = .02; lem.release.value = .32; const takar = ctx.createGain(); takar.gain.value = .68; terang.connect(ringan).connect(lem).connect(takar).connect(A.keluar); // bas dirampingkan, lalu direkatkan sedikit supaya semua alat terdengar satu ruangan
    // Potongan suara dihitung di worker supaya gambar tidak pernah tersendat. Nada yang belum siap dilewati saja.
    let tukang = null, catat = null; if (!A.langsung && root.Worker && SUMBER) try { tukang = new Worker(SUMBER); tukang.onmessage = e => simpan(...e.data); tukang.onerror = () => { tukang = null; }; } catch { tukang = null; }
    const simpan = (key, y, f) => { const buf = ctx.createBuffer(1, y.length, sr); buf.copyToChannel(y, 0); laci.set(key, { buf, f }); };
    const sampel = (jenis, m) => {
      const efek = EFEK.has(jenis), b = efek ? m : GENDANG.has(jenis) ? 0 : round(m / 3) * 3, key = jenis + b, s = laci.get(key); if (s !== undefined) return s;
      if (tukang) { laci.set(key, null); tukang.postMessage([key, jenis, sr, efek ? m : HZ(b)]); return null; } const h = A.simpanan?.get(key) || ALAT[jenis](sr, efek ? m : HZ(b)); A.simpanan?.set(key, h); simpan(key, ...h); return laci.get(key);
    };
    const siapkan = P => { catat = true; for (const r of [0, 1, 2, 3]) for (let i = 0; i < 256; i++) langkah(P, i + r * 256, 0, r % 3); catat = null; }; // baca lagunya sekali tanpa bunyi, supaya semua nadanya sudah dipesan
    function ruang() { // gaung khusus musik, lebih pendek dan lebih hangat dari gaung efek
      if (gaung) return gaung; const n = floor(sr * 1.9), ir = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += (random() * 2 - 1 - y) * (.5 - .43 * u); x[i] = i < sr * .014 ? 0 : y * (1 - u) ** 3.2 * min(1, (i / sr - .014) / .03); } }
      gaung = ctx.createConvolver(); gaung.buffer = ir; const g = ctx.createGain(); g.gain.value = .9; gaung.connect(g).connect(terang); return gaung;
    }
    function panggung(i) { // satu lagu punya jalurnya sendiri, supaya pergantian lagu bisa saling memudar
      const bus = ctx.createGain(), L = LAGU[i], kanal = {}; bus.connect(terang); const kirimBus = ctx.createGain(); kirimBus.connect(ruang()); for (const b of [bus, kirimBus]) { b.gain.setValueAtTime(.0001, ctx.currentTime); b.gain.setTargetAtTime(1, ctx.currentTime + .05, .55); } // lagunya masuk pelan-pelan
      for (const [n, [pan, basah]] of Object.entries({ ...L.kanal, hampar: [0, .5] })) { const g = ctx.createGain(), p = ctx.createStereoPanner?.(), w = ctx.createGain(); w.gain.value = basah; if (p) { p.pan.value = pan; g.connect(p).connect(bus); } else g.connect(bus); g.connect(w).connect(kirimBus); kanal[n] = g; }
      const P = { i, L, bus, kirimBus, kanal }; if (tukang) siapkan(P); return P;
    }
    function bunyikan(P, kanal, jenis, m, t, p, len) {
      const s = sampel(jenis, m); if (!s || catat) return; const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = s.buf; if (!GENDANG.has(jenis)) src.playbackRate.value = HZ(m) / s.f; else src.playbackRate.value = .97 + random() * .06;
      const u = s.buf.duration / src.playbackRate.value; const q = p * (.88 + random() * .2), ekor = jenis === 'hampar' ? 1.1 : .16; if (kanal !== 'hampar') t += random() * .007; /* tangan manusia tidak pernah tepat seperti mesin */ g.gain.setValueAtTime(q, t); if (len < u) { g.gain.setValueAtTime(q, t + len); g.gain.setTargetAtTime(.0001, t + len, ekor / 4); } src.connect(g).connect(P.kanal[kanal]); src.start(t); src.stop(t + min(u, len + ekor * 1.4));
    }
    function suling(P, m, t, len, p) { if (catat) return; // satu-satunya alat yang dibunyikan langsung: napas dan getarnya mengikuti panjang nada
      const f = HZ(m), g = ctx.createGain(), o = ctx.createOscillator(), h = ctx.createOscillator(), v = ctx.createOscillator(), d = ctx.createGain(), n = ctx.createBufferSource(), nb = ctx.createBiquadFilter(), ng = ctx.createGain(), hg = ctx.createGain(); o.type = 'sine'; h.type = 'triangle'; h.frequency.value = f * 2; hg.gain.value = .07;
      o.frequency.setValueAtTime(f * .965, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); v.frequency.value = 5.1; d.gain.setValueAtTime(0, t); d.gain.setValueAtTime(0, t + min(.16, len * .4)); d.gain.linearRampToValueAtTime(f * .009, t + min(.55, len)); v.connect(d); d.connect(o.frequency); d.connect(h.frequency);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + .075); g.gain.setTargetAtTime(p * .8, t + .08, .2); g.gain.setTargetAtTime(.0001, t + max(.08, len - .05), .045); n.buffer = hiss; n.loop = true; nb.type = 'bandpass'; nb.frequency.value = f * 2; nb.Q.value = 3; ng.gain.setValueAtTime(.26, t); ng.gain.setTargetAtTime(.07, t + .02, .06);
      o.connect(g); h.connect(hg).connect(g); n.connect(nb).connect(ng).connect(g); g.connect(P.kanal.lagu); for (const x of [o, h, v]) { x.start(t); x.stop(t + len + .25); } n.start(t, random() * .5); n.stop(t + len + .25);
    }
    function langkah(P, i, t, level) { // i: urutan per enam belas
      const L = P.L, enam = 60 / L.bpm / 4, k = i % 16, bar = floor(i / 16) % 16, r = floor(i / 256); if (k % 4 === 2) t += L.ayun * enam * 2; else if (k % 4 === 3) t += L.ayun * enam;
      // Tingkat baru berlaku di awal birama, dan lapisan ketuknya masuk memudar, bukan tiba-tiba.
      if (k === 0 || P.tingkat === undefined || i === 0) { if (level > (P.tingkat ?? level) && !catat) for (const n of ['ketuk', 'kecrek', 'hat', 'tiup']) { const g = P.kanal[n]?.gain; if (g) { g.cancelScheduledValues(t); g.setValueAtTime(.3, t); g.setTargetAtTime(1, t, 1.5); } } if (!catat) P.tingkat = level; } if (!catat) level = P.tingkat;
      const c = AKOR[L.akor[bar]] || AKOR.C; if (k === 0) { const H = L.dasar ? [L.dasar[L.akor[bar]] + 12] : [c[1], c[2], c[3]]; for (const m of H) bunyikan(P, 'hampar', 'hampar', m, t, L.dasar ? .085 : .06, 16 * enam); }
      L.main({ bar, enam, p: (kn, j, m, p, len = 4, tunda = 0) => bunyikan(P, kn, j, m, t + tunda, p, len * enam) }, k, c, level, r);
      if (k % 2 === 0 && !(level > 0 && r % 3 === 2 && bar < 8)) { const n = L.melodi[bar].find(x => x[0] === k / 2); if (n) { const [j, p, geser] = L.penyanyi(r), len = n[2] * enam * 2, q = p * (level > 0 ? .78 : 1); if (j === 'suling') suling(P, n[1] + geser, t, len * .97, q); else bunyikan(P, 'lagu', j, n[1] + geser, t, q, len * 1.05); } }
      return enam;
    }

    /* ---------- suasana sekitar: ombak, jangkrik, keramaian ---------- */
    const alam = { i: -1, bus: null, pan: null, next: 0 };
    function pasangAlam(i) {
      if (alam.i === i) return; const t = ctx.currentTime; if (alam.bus) { const b = alam.bus, s = alam.sumber; b.gain.setTargetAtTime(0, t, .5); setTimeout(() => { for (const x of s) try { x.stop(); } catch { /* sudah berhenti */ } b.disconnect(); }, 2600); }
      const bus = ctx.createGain(), pan = ctx.createStereoPanner?.() || ctx.createGain(), sumber = []; bus.gain.setValueAtTime(0, t); bus.gain.setTargetAtTime(1, t, 1.2); pan.connect(bus).connect(A.alam); Object.assign(alam, { i, bus, pan, sumber, next: t + 1 });
      const lapis = (tipe, f, q, p, lfo, dalam, sisi = 0) => { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.createStereoPanner?.() || ctx.createGain(); n.buffer = hiss; n.loop = true; n.playbackRate.value = .8 + random() * .3; b.type = tipe; b.frequency.value = f; b.Q.value = q; g.gain.value = p; if (s.pan) s.pan.value = sisi; n.connect(b).connect(g).connect(s).connect(pan); n.start(t, random()); sumber.push(n); if (lfo) { const o = ctx.createOscillator(), d = ctx.createGain(); o.frequency.value = lfo; d.gain.value = p * dalam; o.connect(d).connect(g.gain); o.start(t + random() * 2); sumber.push(o); } };
      if (i === 0) { lapis('bandpass', 380, .5, .035, .07, .5, -.3); lapis('bandpass', 5200, 9, .012, 11, .9, .5); }
      if (i === 1) { lapis('bandpass', 420, 1.1, .1, .31, .45, -.4); lapis('bandpass', 760, 1.3, .06, .47, .55, .45); lapis('lowpass', 130, .7, .16, .09, .4); }
      if (i === 2) { lapis('lowpass', 620, .4, .2, .085, .85, -.25); lapis('bandpass', 2600, .5, .05, .085, .9, .3); lapis('lowpass', 300, .5, .14, .061, .7, .35); }
      if (i === 3) { lapis('bandpass', 900, .4, .055, .11, .7, .4); lapis('bandpass', 3400, .8, .022, .17, .8, -.5); lapis('bandpass', 4600, 12, .01, 14, .9, .2); }
      if (i === 4) { lapis('lowpass', 95, 1.2, .24, .05, .3); lapis('bandpass', 1300, .5, .02, .06, .8, .6); }
    }
    const cuit = (f, t, naik, p, pj) => { const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.createStereoPanner?.() || ctx.createGain(); if (s.pan) s.pan.value = random() * 1.8 - .9; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * naik, t + pj); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + pj * .3); g.gain.exponentialRampToValueAtTime(.0001, t + pj); o.connect(g).connect(s).connect(alam.pan); o.start(t); o.stop(t + pj + .02); };
    function kejadian(t) { // bunyi sesekali
      const i = alam.i, u = random(); if (i === 0) { if (u < .5) for (let k = 0; k < 3; k++) cuit(4300, t + k * .055, 1.02, .02, .04); else if (u < .7) for (let k = 0; k < 4; k++) cuit(2300 + random() * 500, t + k * .16, 1.25, .025, .1); return 1.4 + random() * 3; }
      if (i === 1) { if (u < .35) cuit(1568, t, .995, .02, .8); else if (u < .6) for (let k = 0; k < 4; k++) cuit(500 + random() * 260, t + k * .13, .8, .03, .11); return 1.5 + random() * 3; }
      if (i === 2) { if (u < .45) for (let k = 0; k < 2 + random() * 3; k++) cuit(1250 + random() * 200, t + k * .3, .62, .028, .24); return 5 + random() * 7; }
      if (i === 3) { if (u < .45) { const f = 2600 + random() * 1200; for (let k = 0; k < 5; k++) cuit(f * (k % 2 ? 1.2 : 1), t + k * .11, 1.15, .026, .08); } else if (u < .75) for (let k = 0; k < 3; k++) cuit(330, t + k * .21, .7, .045, .12); return 1.6 + random() * 3.4; }
      if (i === 4) { cuit(3000 + random() * 3000, t, .5, .02, .008); return .08 + random() * .5; } return 5;
    }

    return {
      berat: !tukang, BEAT: i => 60 / LAGU[i].bpm / 4, langkah, panggung, sampel, pasangAlam, kejadian,
      tik(sekarang) { if (alam.i >= 0 && sekarang > alam.next - .1) alam.next = max(sekarang, alam.next) + kejadian(max(sekarang + .02, alam.next)); },
      toleh(yaw) { alam.pan?.pan?.setTargetAtTime(max(-.6, min(.6, sin(yaw) * .6)), ctx.currentTime, .08); }, // suasana ikut bergeser saat kepala menoleh
      tutup(P, t, pudar = .9) { P.bus.gain.setTargetAtTime(0, t, pudar / 3); P.kirimBus.gain.setTargetAtTime(0, t, pudar / 3); setTimeout(() => { P.bus.disconnect(); P.kirimBus.disconnect(); }, pudar * 1000 + 2500); },
    };
  }
  if (!root.document) root.onmessage = e => { const [key, jenis, sr, f] = e.data, [y, asli] = ALAT[jenis](sr, f); root.postMessage([key, y, asli], [y.buffer]); }; // berkas ini juga berjalan sebagai worker
  else BK.musik = { buat: musik, LAGU };
})(self);
