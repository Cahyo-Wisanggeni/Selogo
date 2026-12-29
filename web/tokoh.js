// Tokoh SELOGO: delapan avatar 3D bergaya tanah liat. Bentuknya dilebur halus dari bola, telur, dan batang, lalu dijadikan permukaan mulus.
// Rangka dan gerakannya satu untuk semua; yang berbeda hanya resep di CAST. Nama dan warna latar ada di art.js (FOLK), urutannya sama.
(function (root) {
  'use strict';
  const W = root.BK && root.BK.world; if (!W) return;
  const { T, TAU, put, dye, weld, std } = W, PI = Math.PI, { min, max, abs, sqrt, sin, cos } = Math;

  /* ---------- tanah liat ----------
     Bentuk = fungsi (x, y, z) => jarak ke permukaannya, negatif di dalam. */
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
  const bola = (x0, y0, z0, r) => (x, y, z) => { x -= x0; y -= y0; z -= z0; return sqrt(x * x + y * y + z * z) - r; };
  function telur(c, r, e = [0, 0, 0]) { // bola gepeng, boleh diputar
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...e)).invert().elements, [x0, y0, z0] = c, [a, b, d] = r;
    return (x, y, z) => { x -= x0; y -= y0; z -= z0; const u = (m[0] * x + m[4] * y + m[8] * z) / a, v = (m[1] * x + m[5] * y + m[9] * z) / b, w = (m[2] * x + m[6] * y + m[10] * z) / d, k = sqrt(u * u + v * v + w * w), g = sqrt((u / a) ** 2 + (v / b) ** 2 + (w / d) ** 2); return g < 1e-6 ? -min(a, b, d) : k * (k - 1) / g; };
  }
  function batang(a, b, r1, r2 = r1) { // batang membulat, boleh mengecil
    const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, L = bx * bx + by * by + bz * bz;
    return (x, y, z) => { x -= ax; y -= ay; z -= az; const t = min(1, max(0, (x * bx + y * by + z * bz) / L)); x -= bx * t; y -= by * t; z -= bz * t; return sqrt(x * x + y * y + z * z) - r1 - (r2 - r1) * t; };
  }
  const helai = (pts, k = .08) => liat(...pts.slice(1).map((p, i) => ['+', k, batang(pts[i], p, pts[i][3], p[3])])); // untaian lewat beberapa titik [x, y, z, tebal]
  const kotak = (c, h, r) => (x, y, z) => { const u = abs(x - c[0]) - h[0] + r, v = abs(y - c[1]) - h[1] + r, w = abs(z - c[2]) - h[2] + r, a = max(u, 0), b = max(v, 0), d = max(w, 0); return sqrt(a * a + b * b + d * d) + min(max(u, v, w), 0) - r; };
  const bidang = (nx, ny, nz, d) => { const l = sqrt(nx * nx + ny * ny + nz * nz); return (x, y, z) => (nx * x + ny * y + nz * z - d) / l; }; // setengah ruang: dalam = sisi yang berlawanan dengan arah n
  const cincin = (c, R, r, s = 1) => (x, y, z) => { x -= c[0]; y -= c[1]; z = (z - c[2]) / s; const q = sqrt(x * x + z * z) - R; return sqrt(q * q + y * y) - r; };
  // Gabungkan: ['+', k, f] melebur, ['-', k, f] mencungkil, ['&', k, f] memotong. k = kelembutan sambungan.
  function liat(...ops) {
    const n = ops.length, kind = ops.map(o => '+-&'.indexOf(o[0])), K = ops.map(o => max(o[1], 1e-4)), F = ops.map(o => o[2]);
    return (x, y, z) => { let d = 1e3; for (let i = 0; i < n; i++) { const f = F[i](x, y, z); d = kind[i] === 0 ? smin(d, f, K[i]) : -smin(-d, kind[i] === 1 ? f : -f, K[i]); } return d; };
  }
  const geser = (f, s, dx, dy, dz) => (x, y, z) => f((x - dx) / s, (y - dy) / s, (z - dz) / s) * s; // dipakai untuk memindahkan resep ke ukuran sebenarnya
  // Permukaan mulus dari bentuk: jaring permukaan, lalu tiap titik ditarik tepat ke permukaannya.
  // warna = '#hex'; teduh = bentuk lain yang ikut membayangi lekukannya. Generator: pengerjaannya bisa dicicil supaya layar tidak beku.
  // jenis = permukaannya (lihat tokoh() di bahan.js), dititipkan di warna merah tiap titik.
  const KULIT = 0, RAMBUT_ = 1, RAJUT = 2, CELANA = 3, SEPATU = 4, LICIN = 5, TEPIAN = 6, KERITING = 7, cap = (g, jenis) => { const a = g.attributes.color.array; for (let i = 0; i < a.length; i += 3) a[i] += jenis * 2; return g; };
  function* kulit(f, lo, hi, h, warna, teduh = f, jenis = 0) {
    const B = 4, E = .0016, [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), Y1 = nx, Z1 = nx * ny, G = new Float32Array(nx * ny * nz).fill(1), dekat = [], mid = h * B / 2;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) { // blok yang jauh dari permukaan cukup dicatat luar atau dalamnya
      for (let i = 0; i < nx; i += B) {
        const c = f(lo[0] + i * h + mid, lo[1] + j * h + mid, lo[2] + k * h + mid), far = abs(c) > h * B * 1.15; if (far && c > 0) continue; if (!far) dekat.push(i, j, k);
        for (let w = k; w < min(k + B, nz); w++) for (let v = j; v < min(j + B, ny); v++) for (let u = i, o = i + Y1 * v + Z1 * w; u < min(i + B, nx); u++, o++) G[o] = far ? -1 : f(lo[0] + u * h, lo[1] + v * h, lo[2] + w * h);
      }
      yield;
    }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], ganjil = [], I = [], sudut = [0, 1, Y1, Y1 + 1, Z1, Z1 + 1, Z1 + Y1, Z1 + Y1 + 1];
    const tiap = function* (dari, kerja) { for (let q = 0; q < dekat.length; q += 3) { const [i, j, k] = [dekat[q], dekat[q + 1], dekat[q + 2]]; for (let w = max(k, dari); w < min(k + B, nz - 1); w++) for (let v = max(j, dari); v < min(j + B, ny - 1); v++) for (let u = max(i, dari); u < min(i + B, nx - 1); u++) kerja(u, v, w, u + Y1 * v + Z1 * w); if (q % 48 === 0) yield; } };
    yield* tiap(0, (i, j, k, o) => { // satu titik di setiap kubus yang dilewati permukaan
      let mask = 0; for (let c = 0; c < 8; c++) if (G[o + sudut[c]] < 0) mask |= 1 << c; if (mask === 0 || mask === 255) return;
      let x = 0, y = 0, z = 0, n = 0;
      for (let a = 0; a < 8; a++) for (let q = 1; q < 8; q <<= 1) { if (a & q || !(mask >> a & 1) === !(mask >> (a | q) & 1)) continue; const u = G[o + sudut[a]], t = u / (u - G[o + sudut[a | q]]); x += (a & 1) + (q === 1 ? t : 0); y += (a >> 1 & 1) + (q === 2 ? t : 0); z += (a >> 2) + (q === 4 ? t : 0); n++; }
      id[o] = ganjil.length; ganjil.push(i + j + k & 1); P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
    });
    const sisi4 = (s, t, a, b, c, d) => { if (s !== t && (a | b | c | d) >= 0) s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    yield* tiap(1, (i, j, k, o) => { const s = G[o] < 0;
      sisi4(s, G[o + 1] < 0, id[o - Y1 - Z1], id[o - Z1], id[o], id[o - Y1]); sisi4(s, G[o + Y1] < 0, id[o - 1 - Z1], id[o - 1], id[o], id[o - Z1]); sisi4(s, G[o + Z1] < 0, id[o - 1 - Y1], id[o - Y1], id[o], id[o - 1]);
    });
    const n = ganjil.length, pos = new Float32Array(P), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), gelap = new Float32Array(n), kali = new Uint8Array(n), c = new T.Color(warna), rgb = [c.r, c.g, c.b];
    for (let v = 0, q = 0; v < n; v++, q += 3) {
      let x = pos[q], y = pos[q + 1], z = pos[q + 2]; const p1 = f(x + E, y - E, z - E), p2 = f(x - E, y - E, z + E), p3 = f(x - E, y + E, z - E), p4 = f(x + E, y + E, z + E); // empat contoh cukup untuk jarak sekaligus arahnya
      let a = p1 - p2 - p3 + p4, b = p3 + p4 - p1 - p2, e = p2 + p4 - p1 - p3; const l = sqrt(a * a + b * b + e * e) || 1, d = max(-h, min(h, (p1 + p2 + p3 + p4) * E / l)); a /= l; b /= l; e /= l;
      pos[q] = x -= a * d; pos[q + 1] = y -= b * d; pos[q + 2] = z -= e * d; nor[q] = a; nor[q + 1] = b; nor[q + 2] = e;
      if (!ganjil[v]) gelap[v] = max(0, .022 - teduh(x + a * .022, y + b * .022, z + e * .022)) * 20 + max(0, .06 - teduh(x + a * .06, y + b * .06, z + e * .06)) * 5.6 + max(0, .14 - teduh(x + a * .14, y + b * .14, z + e * .14)) * 1.9; // seberapa terjepit titik ini
      if (v % 48 === 0) yield;
    }
    for (let q = 0; q < I.length; q += 6) { const m = I[q + 4] === I[q + 2], a = I[q], b = I[q + (m ? 1 : 2)], c = I[q + (m ? 2 : 1)], d = I[q + (m ? 5 : 4)]; for (const [u, v] of [[a, b], [b, c], [c, d], [d, a]]) { const [s, t] = ganjil[u] ? [u, v] : [v, u]; gelap[s] += gelap[t]; kali[s]++; } } // titik ganjil memakai rata-rata tetangganya
    yield;
    for (let v = 0; v < n; v++) { const k = 1 - min(.8, gelap[v] / (ganjil[v] ? kali[v] || 1 : 1)); for (let q = 0; q < 3; q++) { const u = rgb[q]; col[v * 3 + q] = u * k + u * u * .55 * (1 - k) + (q ? 0 : jenis * 2); } } // yang terjepit jadi lebih pekat, bukan abu-abu
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(pos, 3)); o.setAttribute('normal', new T.BufferAttribute(nor, 3)); o.setAttribute('color', new T.BufferAttribute(col, 3)); o.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); return o;
  }

  /* ---------- kepala ----------
     Resep rambut ditulis dalam satuan jari-jari kepala: kepala = bola berjari-jari 1 di titik nol, wajah menghadap +z. */
  const R = .25, HY = .338, HZ = .015, kecil = f => geser(f, R, 0, HY, HZ), sisi = f => [-1, 1].map(f);
  const KEPALA = liat(['+', .1, telur([0, 0, 0], [1, .985, .985])], ['+', .07, batang([0, -.8, -.06], [0, -1.95, -.14], .32)]);
  // Lubang wajah di rambut dihitung dari arah pandang, jadi tepinya selalu tegak lurus kepala dan tampak tebal seperti tanah liat.
  // a, b, cy = lebar, tinggi, dan pusat lubang; garis [nx, ny, c] = batas poni.
  const wajah = (a, b, cy, ...garis) => { const m = min(a, b); return (x, y, z) => { const r = sqrt(x * x + y * y + z * z) || 1e-3, u = x / r, v = y / r, w = z / r; let d = (sqrt((u / a) ** 2 + ((v - cy) / b) ** 2) - 1) * m; for (const [p, q, c] of garis) d = -smin(-d, c - p * u - q * v, .14); return max(d, -w) * r; }; };
  const miring = (px, py, kiri, kanan) => [[-kiri, 1, py - kiri * px], [kanan, 1, py + kanan * px]].map(([p, q, c]) => { const l = sqrt(p * p + q * q); return [p / l, q / l, c / l]; }); // poni dari belahan (px, py), turun ke kiri dan ke kanan
  const lekuk = (u0, v0, m) => (x, y, z) => { const r = sqrt(x * x + y * y + z * z) || 1e-3; return max(abs(x / r - u0) - (v0 - y / r) * m, -z / r) * r * .9; }; // belahan kecil berbentuk V di poni
  const kuping = sisi(s => ['-', .06, bola(s * 1.12, -.09, .12, .235)]), batok = (r = 1.11, y = .04, z = -.1) => telur([0, y, z], [r, r * .985, r]);
  const tengkuk = (y, z, bawah) => [['&', .16, (a, b, c) => max(y - b, c - z) > 0 && b < y ? smin(y - b, c - z, .2) : smin(y - b, c - z, .2)], ['&', .14, bidang(0, -1, 0, bawah)]]; // rambut belakang turun sampai tengkuk, di depan berhenti setinggi telinga
  const belah = (x, y, t = .075) => helai([[x, y, 1.02, t], [x * .92, y + .3, .82, t], [x * .8, 1.12, .36, t * .9], [x * .6, 1.2, -.1, t * .4]], .1);

  const RAMBUT = [
    // 0: bob sebahu, belahan samping
    { warna: '#ef8647', lo: [-1.45, -1.3, -1.45], hi: [1.45, 1.4, 1.35], f: liat(['+', .2, batok(1.13, .05, -.06)], ['+', .22, telur([0, -.55, -.2], [1.14, 1.35, .98])], ['+', .2, telur([-.3, .62, .52], [.8, .48, .56], [0, 0, .25])], ['+', .2, telur([.7, .42, .48], [.44, .56, .54])], ['-', .06, liat(['+', .1, wajah(.76, 1.3, -.72, ...miring(.4, .52, .3, 1.7))], ['&', .1, bidang(0, -1, 0, .1)])], ['-', .08, kotak([0, -1, 1.1], [.69, 1.02, 1.05], .25)], ['-', .1, belah(.42, .66, .065)], ['&', .09, bidang(0, -1, 0, 1.12)], ['-', .1, telur([0, -1.4, .1], [.6, .75, .7])]) },
    // 1: ombak besar menyapu ke samping
    { warna: '#2d2c31', lo: [-1.95, -.95, -1.4], hi: [1.45, 1.75, 1.5], f: liat(['+', .1, batok(1.08, .02, -.14)], ['+', .18, bola(.06, 1, -.02, .52)], ['+', .24, telur([-.32, .78, .42], [.74, .42, .56], [0, 0, .12])], ['+', .16, helai([[.05, .72, .7, .34], [-.62, .7, .68, .33], [-1.18, .46, .56, .21], [-1.48, .34, .5, .14], [-1.68, .37, .47, .09], [-1.79, .47, .46, .06]], .14)], ['+', .07, telur([.6, .66, .46], [.5, .38, .56], [0, 0, -.5])], ['+', .14, telur([.96, .3, .16], [.17, .4, .34])], ['-', .06, wajah(.98, 1.4, -.72, ...miring(.12, .52, .26, .5))], ...kuping, ...tengkuk(-.1, -.1, .7)) },
    // 2: pendek rapi, belahan samping
    { warna: '#ef8647', lo: [-1.45, -.95, -1.4], hi: [1.45, 1.5, 1.4], f: liat(['+', .1, batok(1.1, .04, -.12)], ['+', .22, telur([-.28, .72, .46], [.88, .46, .66], [0, 0, .2])], ['+', .16, telur([.66, .56, .4], [.48, .42, .62], [0, 0, -.55])], ['-', .06, wajah(.98, 1.5, -.8, ...miring(.42, .58, .34, .9))], ['-', .1, belah(.44, .72, .065)], ...kuping, ...tengkuk(.02, -.08, .64)) },
    // 3: disanggul tinggi bertumpuk
    { warna: '#f7d466', lo: [-1.45, -.95, -1.4], hi: [1.95, 2.1, 1.35], f: liat(['+', .1, batok(1.1, .03, -.1)], ['+', .16, telur([.2, .88, -.12], [.76, .52, .7], [0, 0, -.35])], ['+', .1, telur([.62, 1.2, -.16], [.56, .47, .55], [0, 0, -.5])], ['+', .09, bola(1.16, 1.54, -.2, .47)], ['-', .06, wajah(.95, 1.06, -.5)], ...kuping, ...tengkuk(-.12, -.05, .66)) },
    // 4: jambul berlapis dan janggut lebat
    { warna: '#5770d9', lo: [-1.4, -1.35, -1.4], hi: [1.4, 1.75, 1.5], f: liat(['+', .1, batok(1.08, 0, -.05)], ['+', .24, telur([0, -.5, .14], [.88, .68, .94])], ['-', .06, wajah(.95, .52, .07)], ...sisi(s => ['+', .09, helai([[s * .03, -.36, 1.03, .1], [s * .2, -.385, 1.02, .115], [s * .43, -.52, .9, .06]], .1)]), ['+', .16, telur([.02, .86, -.02], [.7, .38, .7])],
      ...[[[.56, .62, .66, .23], [.6, .95, .6, .29], [.44, 1.22, .44, .21], [.18, 1.42, .3, .075]], [[.12, .68, .82, .25], [.14, 1.02, .74, .32], [-.08, 1.34, .52, .23], [-.4, 1.56, .36, .075]], [[-.36, .64, .76, .24], [-.4, .96, .68, .3], [-.62, 1.18, .48, .21], [-.9, 1.32, .34, .075]]].map(p => ['+', .06, helai(p, .16)]), ...kuping, ['&', .12, bidang(0, -1, 0, 1.2)]) },
    // 5: pendek berombak, dipasangkan dengan kacamata bulat
    { warna: '#f7d163', lo: [-1.45, -.95, -1.4], hi: [1.45, 1.5, 1.4], f: liat(['+', .1, batok(1.1, .03, -.12)], ['+', .2, telur([-.18, .8, .42], [.82, .42, .64], [0, 0, .28])], ['+', .09, telur([.64, .7, .38], [.42, .38, .58], [0, 0, -.35])], ['+', .16, telur([.96, .34, .2], [.2, .38, .42])], ['-', .06, wajah(.98, 1.5, -.8, ...miring(.3, .62, .34, .5))], ...kuping, ...tengkuk(.02, -.08, .64)) },
    // 6: dua cepol besar, poni tebal
    { warna: '#5269d5', lo: [-1.85, -1, -1.45], hi: [1.85, 1.8, 1.45], f: liat(['+', .1, batok(1.11, .02, -.08)], ['+', .16, telur([0, .6, .52], [1.02, .5, .66])], ['-', .06, wajah(.93, 1.5, -1.1, [0, 1, .22])], ['-', .08, lekuk(.24, .46, .5)], ...sisi(s => ['+', .07, bola(s * .92, .93, -.12, .67)]), ...sisi(s => ['-', .06, bola(s * 1.12, -.09, .12, .235)]), ...tengkuk(-.12, -.05, .7)) },
    // 7: tinggi rata, tepi berombak
    { warna: '#2a292e', lo: [-1.5, -.95, -1.45], hi: [1.5, 1.85, 1.4], f: liat(['+', .1, batok(1.08, 0, -.12)], ['+', .24, telur([0, .95, 0], [1.04, .62, .94])], ...[[-.78, 1.16, .46], [-.28, 1.34, .6], [.26, 1.36, .6], [.76, 1.18, .46], [-.82, 1.18, -.3], [-.3, 1.36, -.35], [.3, 1.36, -.35], [.82, 1.18, -.3], [0, 1.25, -.8]].map(([x, y, z]) => ['+', .2, bola(x, y, z, .31)]), ['-', .06, wajah(.9, 1.5, -.95, [0, 1, .5])], ...kuping, ...tengkuk(-.1, -.06, .56)) },
  ];

  /* ---------- badan ---------- */
  const BADAN = liat(['+', .1, telur([0, .3, -.002], [.272, .39, .212])], ['+', .13, telur([0, .1, .004], [.292, .2, .246])], ['+', .11, batang([-.225, .497, -.008], [.225, .497, -.008], .118)], ['+', .1, telur([0, .598, -.005], [.158, .1, .13])], ['&', .02, bidang(0, -1, 0, 0)]);
  const LO = [-.44, -.03, -.32], HI = [.44, .8, .34], tebal = (f, t) => (x, y, z) => f(x, y, z) - t;

  const C = { kuning: '#f7d766', langit: '#8fcbff', oranye: '#ef8646', biru: '#566cd6', putih: '#fffdf8', mustar: '#ecc05c', hitam: '#26252b' };
  const CAST = [
    { kulit: '#f4cfb2', alis: '#e07741', baju: C.kuning, lengan: C.kuning, celana: '#6880d5', bulu: true, telinga: false, kerah: () => [[cincin([0, .7, .008], .13, .033, .96), C.putih]] },
    { kulit: '#cb8351', kerahJ: CELANA, baju: C.langit, lengan: C.langit, celana: '#f4b769', bulu: true, kerah: () => [[liat(['+', .02, telur([-.084, .693, .092], [.097, .038, .076], [.55, .3, .14])], ['+', .006, telur([.084, .693, .092], [.097, .038, .076], [.55, -.3, -.14])], ['+', .04, cincin([0, .7, 0], .112, .032, .95)]), C.putih]] },
    { kulit: '#f3cdaf', baju: C.langit, lengan: C.langit, celana: '#3f4a66', kerah: () => [[liat(['+', .02, cincin([0, .705, .004], .108, .028)], ['+', .03, cincin([0, .735, .006], .106, .026)]), C.mustar], [liat(['+', .01, tebal(BADAN, .013)], ['&', .012, kotak([.128, .42, .2], [.056, .062, .16], .016)]), C.putih, [.03, .32, .04], [.23, .52, .3]]] },
    { kulit: '#f1c6a5', kerahJ: LICIN, baju: C.oranye, lengan: C.oranye, pendek: true, bawahan: true, celana: '#7891dd', bulu: true, kerah: () => [[(x, y, z) => { let d = 9; for (let i = 0; i < 11; i++) { const a = i * TAU / 11; d = min(d, bola(sin(a) * .122, .716 - cos(a) * .016, .01 + cos(a) * .124, .033)(x, y, z)); } return d; }, '#799ee1']] },
    { kulit: '#efac74', baju: C.kuning, lengan: C.langit, celana: '#3f4a66', pipi: false, senyum: 'dalam', kerah: () => [[liat(['+', .03, cincin([0, .7, .004], .112, .032)], ['+', .03, cincin([0, .738, .008], .11, .024)]), C.kuning], ...sisi(s => [liat(['+', .01, (x, y, z) => { const u = (x - s * .268) * .94 + (y - .46) * s * .34, q = sqrt(((y - .46) / 1.25) ** 2 + (z + .006) ** 2) - .122; return sqrt(u * u + q * q) - .024; }]), C.kuning])], pita: [.02, .3, C.putih] },
    { kulit: '#f2ccae', baju: C.oranye, lengan: C.oranye, celana: '#566cd6', pipi: false, kacamata: true, jaket: true, kerah: () => [] },
    { kulit: '#f5d2b6', baju: C.kuning, lengan: C.kuning, celana: '#f1936f', bulu: true, senyum: 'garis', kerah: () => [] },
    { kulit: '#a5673e', keriting: true, kerahJ: CELANA, baju: C.biru, lengan: C.biru, celana: '#f7d766', kerah: () => [[liat(['+', .02, telur([-.084, .7, .09], [.1, .038, .078], [.6, .28, .3])], ['+', .006, telur([.084, .7, .09], [.1, .038, .078], [.6, -.28, -.3])], ['+', .04, cincin([0, .704, 0], .112, .032, .95)]), C.putih], [liat(['+', .01, tebal(BADAN, .015)], ['&', .024, kotak([0, .35, .3], [.044, .36, .3], .012)]), C.putih, [-.09, -.03, .06], [.09, .78, .36]], [telur(depan(0, .46, .014), [.021, .021, .012]), '#edba5e']] },
  ];

  /* ---------- wajah ---------- */
  const muka = (x, y, up = 0) => { const z = sqrt(max(0, 1 - x * x - (y / .985) ** 2)) * .985; return [x * (1 + up) * R, HY + y * (1 + up) * R, HZ + z * (1 + up) * R]; }; // titik di permukaan wajah
  const tempel = (g, x, y, r = 0, up = 0) => { const n = V3(x, y, sqrt(max(.05, 1 - x * x - y * y))).normalize(), q = new T.Quaternion().setFromUnitVectors(V3(0, 0, 1), n); g.applyMatrix4(new T.Matrix4().makeRotationZ(r)); g.applyQuaternion(q); return g.translate(...muka(x, y, up)); };
  const V3 = (...p) => new T.Vector3(...p), bintik = (w, h, d, n = 18) => new T.SphereGeometry(1, n, n * .7 | 0).scale(w * R, h * R, d * R);
  const busur = (r, t, a0, a1, n = 14) => { const g = new T.TorusGeometry(r * R, t * R, 7, n, a1 - a0); g.applyMatrix4(new T.Matrix4().makeRotationZ(a0)); const ujung = a => new T.SphereGeometry(t * R, 7, 5).translate(cos(a) * r * R, sin(a) * r * R, 0); return [g, ujung(a0), ujung(a1)]; }; // garis lengkung dengan ujung membulat

  const tongkat = (a, b, r) => { const p = V3(...a), d = V3(...b).sub(p), l = d.length(); return new T.CapsuleGeometry(r, l, 3, 7).applyQuaternion(new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())).translate(...p.addScaledVector(d, .5).toArray()); };
  const LEAN = .3, NECK = .69;

  /* ---------- rincian: jahitan, kancing, tali, dan aksesori yang menempel di permukaan ---------- */
  const depan = (x, y, naik = 0) => { let z = .42; while (z > 0 && BADAN(x, y, z) > naik) z -= .004; return [x, y, z]; }; // titik di dada
  const jepit = (w, j, ...gs) => gs.flat().map(q => cap(dye(q, w), j)), bulatan = (p, r, s = [1, 1, 1]) => new T.SphereGeometry(r, 14, 10).scale(...s).translate(...p), gelang = (p, r, t, rot = [0, 0, 0], s = [1, 1, 1]) => put(new T.TorusGeometry(r, t, 9, 30), p, rot, s), arah = (x, y, up) => { const l = sqrt(max(0, 1 - x * x - y * y)); return [x * R * up, HY + y * R * up, HZ + l * R * up]; };
  const kancing = (x, y, w, r = .019) => { const p = depan(x, y, .004); return [...jepit(w, LICIN, bulatan(p, r, [1, 1, .45]), gelang([p[0], p[1], p[2] + .006], r * .82, .0035)), ...jepit('#3a2c28', LICIN, ...[-1, 1].map(s => bulatan([p[0] + s * r * .3, p[1], p[2] + r * .5], .003)))]; };
  const jahitan = (P, w = '#ffffff', r = .0042) => jepit(w, LICIN, P.map((p, k) => (k ? tongkat(P[k - 1].map((v, i) => v + (p[i] - v) * .2), P[k - 1].map((v, i) => v + (p[i] - v) * .8), r) : null)).filter(Boolean)); // jahitan putus-putus
  const titian = (a, b, n, naik = .006) => Array.from({ length: n + 1 }, (_, k) => depan(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, naik)), tali = (P, r, w, j = LICIN) => jepit(w, j, P.slice(1).map((p, k) => tongkat(P[k], p, r)));
  const rincianSepatu = c => { const K = [[.14, .355, .4, .067], [-.16, .4, -.4, .1]]; return K.flatMap(([x, z, a, y]) => { const m = (g, dx, dy, dz) => put(g, [x, y, z], [0, a, 0]).translate(0, 0, 0), t = (g, p) => m(g.translate(...p)); return [...jepit(c.celana, SEPATU, t(new T.SphereGeometry(1, 22, 12).scale(.114, .025, .076), [0, -.043, 0])), ...jepit('#e9e2d6', SEPATU, t(new T.TorusGeometry(1, .05, 8, 34).rotateX(PI / 2).scale(.107, .16, .069), [0, -.025, 0])), ...jepit(c.baju, LICIN, [-.028, 0, .028].map(k => t(new T.CapsuleGeometry(.0065, .05, 3, 7).rotateX(PI / 2), [k, .062 - abs(k) * .12, 0])))]; }); };
  function rincianBadan(i) {
    const bunga = (x, y, w, t, k = 1) => { const [a, b, z] = depan(x, y, .003); return [...jepit(w, RAJUT, Array.from({ length: 5 }, (_, n) => { const q = n * TAU / 5; return bulatan([a + sin(q) * .026 * k, b + cos(q) * .026 * k, z], .019 * k, [1, 1, .4]); })), ...jepit(t, LICIN, bulatan([a, b, z + .005], .014 * k, [1, 1, .6]))]; };
    const garisDada = (y, w) => cap(dye(new T.TorusGeometry(1, .034, 8, 60).rotateX(PI / 2).scale(.3, .35, .24), w), RAJUT).translate(0, y, 0);
    switch (i) {
      case 0: return [...bunga(-.11, .42, C.putih, C.oranye), ...jahitan(titian([-.2, .19], [.2, .19], 12), C.oranye), ...jahitan(titian([-.2, .16], [.2, .16], 12), C.putih)];
      case 1: return [...[.5, .38, .26].flatMap(y => kancing(0, y, C.putih)), ...jahitan(titian([.045, .56], [.045, .12], 12), '#5a94c8'), ...jepit(C.putih, CELANA, put(bulatan([0, 0, 0], .034, [.9, .9, .7]), [0, .668, depan(0, .668, .012)[2]]), ...sisi(s => put(new T.CapsuleGeometry(.024, .085, 4, 10).scale(1.25, 1, .55), [s * .038, .6, depan(s * .038, .6, .008)[2]], [-.35, 0, s * .3])))];
      case 2: { const k = depan(.13, .42, .02), S = (x, y) => depan(x, y, .018); return [...tali([depan(-.05, .665, .02), depan(-.062, .6, .012), depan(-.058, .52, .01)], .008, C.putih), ...tali([depan(.05, .665, .02), depan(.062, .6, .012), depan(.056, .5, .01)], .008, C.putih), ...jepit(C.mustar, LICIN, bulatan(depan(-.058, .505, .012), .012, [.8, 1.6, .8]), bulatan(depan(.056, .485, .012), .012, [.8, 1.6, .8])), ...jahitan([S(.082, .37), S(.082, .47), S(.175, .47), S(.175, .37)].flatMap((p, n, A) => { const q = A[n + 1]; return q ? [p, p.map((v, m) => v + (q[m] - v) / 3), p.map((v, m) => v + (q[m] - v) * 2 / 3)] : [p]; }), '#5a94c8', .0036), ...jepit('#d8474a', LICIN, tongkat([.145, .44, k[2] + .01], [.149, .525, k[2] - .008], .0088)), ...jepit(C.mustar, LICIN, tongkat([.149, .525, k[2] - .008], [.15, .543, k[2] - .012], .0088))]; }
      case 3: return [...bunga(-.105, .45, C.putih, C.mustar, 1), ...bunga(-.045, .39, '#f7d766', '#d8474a', .75), ...jahitan(titian([-.22, .15], [.22, .15], 13), C.putih)];
      case 4: return [...[.55, .46, .37].flatMap(y => kancing(0, y, '#8a5a30', .02)), ...jahitan(titian([.04, .62], [.04, .33], 9), '#a97c1f'), ...jahitan(titian([-.04, .62], [-.04, .33], 9), '#a97c1f'), ...jahitan(titian([.08, .43], [.17, .43], 4), '#a97c1f')];
      case 5: return [...sisi(s => tali([.62, .53, .44, .35, .26, .17, .09].map(y => depan(s * (y > .56 ? .122 : .108), y, .018)), .0065, '#d9d6dc')).flat(), ...sisi(s => jepit('#b9b4bd', LICIN, Array.from({ length: 13 }, (_, k) => bulatan(depan(s * .103, .11 + k * .037, .019), .0075, [1.1, .6, .8])))).flat(), ...jepit(C.mustar, LICIN, bulatan(depan(.115, .56, .024), .014, [.8, 1.7, .7])), ...sisi(s => jahitan([depan(s * .15, .24, .018), depan(s * .19, .28, .018), depan(s * .225, .32, .018)], C.putih)).flat()];
      case 6: { const z = depan(0, .36)[2]; return [...jepit(C.putih, TEPIAN, gelang([0, .705, .004], .118, .03, [PI / 2, 0, 0], [1, .96, 1]), gelang([0, .74, .006], .108, .022, [PI / 2, 0, 0], [1, .96, 1])), ...jepit('#f1936f', RAJUT, new T.SphereGeometry(1, 20, 12).scale(.092, .062, .022).translate(0, .35, z - .002)), ...jahitan(Array.from({ length: 17 }, (_, k) => [cos(k * TAU / 16) * .08, .35 + sin(k * TAU / 16) * .05, z + .012]), C.putih, .0036), ...kancing(0, .4, C.putih, .013)]; }
      default: return [...jepit('#edba5e', LICIN, ...[.36, .26].map(y => bulatan(depan(0, y, .02), .017, [1, 1, .5]))), ...jahitan(titian([-.05, .6], [-.05, .12], 14, .016), '#c9cede'), ...jahitan(titian([.05, .6], [.05, .12], 14, .016), '#c9cede'), ...jepit('#d8474a', RAJUT, bulatan(depan(-.13, .46, .004), .03, [1, 1, .35])), ...jepit(C.putih, LICIN, bulatan(depan(-.13, .46, .014), .013, [1, 1, .5]))];
    }
  }
  function rincianKepala(i) {
    
    const anting = (warna, r = .03) => sisi(s => jepit(warna, LICIN, gelang([s * 1.09 * R, HY - .36 * R, HZ + .05 * R], r, .0055, [0, PI / 2 + s * .35, 0]))).flat();
    switch (i) {
      case 0: return [...jepit('#799ee1', LICIN, [.0, .07].map(k => tongkat(arah(.6 + k * .3, .52 - k, 1.2), arah(.8 + k * .2, .3 - k, 1.2), .011))), ...jepit(C.putih, LICIN, bulatan(arah(.68, .45, 1.235), .02, [1, 1, .7]))];
      case 1: return [...anting('#edba5e', .034)];
      case 2: return [];
      case 3: return [...jepit(C.langit, TEPIAN, gelang([.9 * R, HY + 1.36 * R, HZ - .18 * R], .1, .021, [PI / 2 - .1, .72, 0], [1, 1, 1])), ...jepit(C.putih, LICIN, bulatan([.72 * R, HY + 1.52 * R, HZ + .28 * R], .022, [1, 1, .8])), ...anting(C.langit, .024)];
      case 4: return [...anting('#edba5e', .022).slice(0, 1)];
      case 5: return [...sisi(s => jepit('#ffffff', LICIN, [0, .055].map(k => tongkat(arah(s * .325 - .1 + k, -.02 - k * .2, 1.115), arah(s * .325 - .02 + k, .06 - k * .2, 1.12), .0045)))).flat()];
      case 6: return [...sisi(s => jepit('#f1936f', TEPIAN, gelang([s * .6 * R, HY + .66 * R, HZ - .1 * R], .098, .022, [PI / 2, s * .72, 0]))).flat(), ...sisi(s => jepit('#ff9db0', LICIN, ...[-1, 1].map(k => put(new T.SphereGeometry(1, 14, 10).scale(.04, .026, .016), [s * .7 * R + k * .034, HY + .74 * R, HZ + .46 * R], [0, 0, k * .4])), bulatan([s * .7 * R, HY + .74 * R, HZ + .48 * R], .013))).flat()];
      default: return [...anting('#edba5e', .02).slice(0, 1)];
    }
  }
  /* ---------- tangan ----------
     Satu bentuk utuh, bukan jari yang ditempel. Dibuat untuk tangan kiri lalu dicerminkan. Tiga pose:
     santai dan buka: jari ke +y, telapak ke +z. genggam: di ruang kipas kartu, jari di punggung kartu (+z), jempol di sisi mukanya (-z).
     GELANG: letak pergelangan di tiap pose; lengan bajunya berakhir di sana. */
  const GELANG = { santai: [0, -.1, -.004], buka: [0, -.1, -.004], genggam: [.1, -.092, -.062] };
  const ruas = (k, ...p) => helai(p, k), jemari = (...j) => { const [a, b, c, d] = j; return (x, y, z) => smin(smin(a(x, y, z), b(x, y, z), .007), smin(c(x, y, z), d(x, y, z), .007), .007); }; // jari hanya melebur sedikit satu sama lain, supaya sela-selanya tetap terbaca
  const TANGAN = {
    santai: liat(['+', .01, telur([0, -.006, 0], [.067, .064, .036])], ['+', .03, telur([-.03, -.026, .016], [.034, .046, .026], [0, 0, .35])], ['+', .024, jemari(...[[-.05, .03, .098, .0212], [-.0165, .038, .112, .0218], [.0175, .036, .105, .0212], [.049, .026, .084, .0186]].map(([x, y0, y1, r]) => ruas(.03, [x * .94, y0 - .02, -.002, r], [x * 1.04, (y0 + y1) / 2 + .006, .001, r], [x * 1.06, y1, .025, r * .93])))], ['+', .026, ruas(.03, [-.042, -.03, .012, .027], [-.079, .012, .024, .0245], [-.085, .052, .034, .0215])], ['+', .04, batang([0, -.05, -.002], [0, -.092, -.004], .044, .046)]),
    buka: liat(['+', .01, telur([0, -.004, 0], [.069, .064, .034])], ['+', .03, telur([-.034, -.024, .014], [.034, .046, .025], [0, 0, .5])], ['+', .02, jemari(...[[-.05, .34, .076, .0212], [-.0175, .11, .09, .0218], [.0185, -.13, .084, .0212], [.05, -.38, .066, .0188]].map(([x, a, l, r]) => ruas(.03, [x * .9, .026 - abs(x) * .2, 0, r], [x - sin(a) * l * .55, .032 + cos(a) * l * .55, -.002, r], [x - sin(a) * l * 1.02, .032 + cos(a) * l * 1.02, .008, r * .97])))], ['+', .026, ruas(.03, [-.044, -.028, .008, .027], [-.092, .006, .012, .0245], [-.122, .04, .016, .0222])], ['+', .04, batang([0, -.05, -.002], [0, -.092, -.004], .044, .046)]),
    genggam: liat(['+', .01, telur([.05, -.034, .004], [.047, .064, .046], [0, 0, -.25])], ['+', .02, jemari(...[[.05, -.05, .0215], [.0135, -.066, .022], [-.0235, -.061, .0215], [-.058, -.042, .019]].map(([y, x, r]) => ruas(.03, [.064, y * .86 - .006, .012, r], [.026, y, .05, r], [x, y + .003, .046, r * .95])))], ['+', .026, ruas(.03, [.052, -.05, -.026, .03], [.026, -.004, -.05, .0265], [.002, .046, -.046, .0235])], ['+', .045, batang([.062, -.05, -.016], [.094, -.086, -.056], .044, .046)]),
  };
  const cermin = g => { g = g.clone().scale(-1, 1, 1); const I = g.index.array; for (let k = 0; k < I.length; k += 3) { const t = I[k]; I[k] = I[k + 1]; I[k + 1] = t; } return g; };
  function* tangan(i) {
    const c = CAST[i], { kulit: warna } = c, kuku = '#' + new T.Color(warna).lerp(new T.Color('#fff1ea'), .45).getHexString(), J = {}, ibu = (p, r, s) => cap(dye(put(new T.SphereGeometry(1, 14, 10), p, r, s), kuku), LICIN);
    for (const p in TANGAN) {
      const w = V3(...GELANG[p]), ke = p === 'genggam' ? V3(-.056, .058, .066).normalize() : V3(0, 1, 0), pasang = g => g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), ke)).translate(w.x, w.y, w.z);
      const daging = yield* kulit(TANGAN[p], p === 'genggam' ? [-.11, -.17, -.15] : [-.16, -.15, -.07], p === 'genggam' ? [.18, .1, .1] : [.11, .16, .09], .0098, warna);
      const tambah = p === 'genggam' ? [ibu([.0005, .05, -.0685], [.05, 0, .35], [.0125, .0155, .0035])] : p === 'santai' ? [[-.0535, .106, .0205], [-.0175, .12, .0215], [.0187, .113, .0205], [.0522, .0915, .018]].map(([x, y, r]) => ibu([x, y, .004], [-.62, 0, 0], [r * .5, r * .6, .0035])) : [];
      const lipat = c.pendek ? [] : [cap(dye(pasang(put(new T.TorusGeometry(.0595, .0175, 14, 32).scale(1, 1, 1.9), [0, .006, 0], [PI / 2, 0, 0])), c.lengan), RAJUT)], dasar = weld(daging, ...tambah, ...lipat);
      const hias = i === 2 ? [cap(dye(pasang(put(new T.TorusGeometry(.0825, .0125, 8, 30), [0, .006, 0], [PI / 2, 0, 0])), '#3b2a22'), LICIN), cap(dye(pasang(put(new T.CylinderGeometry(.028, .028, .016, 20), [0, .006, -.092], [PI / 2, 0, 0])), C.mustar), LICIN)] : i === 3 ? Array.from({ length: 11 }, (_, k) => cap(dye(pasang(bulatan([sin(k * TAU / 11) * .054, .012, cos(k * TAU / 11) * .054], .0135)), k % 2 ? '#799ee1' : C.putih), LICIN)) : [];
      const kiri = hias.length ? weld(dasar, ...hias) : dasar; J[p] = [p === 'genggam' ? kiri : cermin(i === 2 ? dasar : kiri), kiri]; yield;
    }
    return J;
  }
  // Bagian yang berat dari satu tokoh: pangkuan, badan, dan kepala beserta rambutnya.
  function* bentuk(i) {
    const c = CAST[i], H = RAMBUT[i], { kulit: warna } = c, rambut = kecil(H.f), kepala = kecil(KEPALA), cs = cos(LEAN), sn = sin(LEAN), extra = c.kerah(), jauh = 9;
    // kepala tegak di atas badan yang condong: keduanya saling membayangi di posisi istirahat
    const semuaKepala = (x, y, z) => min(rambut(x, y, z), kepala(x, y, z), y > .2 ? jauh : BADAN(x, cs * y + sn * z + NECK, cs * z - sn * y));
    const semuaBadan = (x, y, z) => { const v = y - NECK, Y = cs * v - sn * z, Z = sn * v + cs * z; let d = BADAN(x, y, z); if (y > .46) d = min(d, kepala(x, Y, Z), rambut(x, Y, Z)); if (y > .5 || extra.length > 2 || c.jaket) for (const [f] of extra) d = min(d, f(x, y, z)); return d; };

    /* pangkuan: duduk bersila */
    const kaki = liat(['+', .05, batang([-.12, .13, -.05], [-.37, .115, .2], .118, .1)], ['+', .05, batang([.12, .13, -.05], [.37, .115, .2], .118, .1)], ['+', .05, telur([0, .11, -.06], [.27, .125, .21])], ['+', .035, batang([-.37, .105, .2], [.02, .08, .37], .095, .074)], ['+', .02, batang([.37, .115, .2], [-.04, .118, .41], .095, .074)]);
    const sepatu = liat(['+', .01, telur([.14, .067, .355], [.108, .063, .069], [0, .4, 0])], ['+', .01, telur([-.16, .1, .4], [.108, .063, .069], [0, -.4, 0])]);
    const bawah = weld(yield* kulit(kaki, [-.6, -.03, -.36], [.6, .3, .58], .041, c.celana, (x, y, z) => min(kaki(x, y, z), y, sepatu(x, y, z)), CELANA), yield* kulit(sepatu, [-.32, -.02, .28], [.32, .2, .54], .024, C.putih, sepatu, SEPATU), ...rincianSepatu(c));

    /* badan */
    const potong = [], kain = function* (f, w, h = .037, lo = LO, hi = HI, j = RAJUT) { potong.push(yield* kulit(f, lo, hi, h, w, semuaBadan, j)); };
    if (c.jaket) { // jaket terbuka dengan kaus belang
      const celah = (x, y, z) => max(abs(x) - .1 - max(0, y - .56) * .35, -z); yield* kain(liat(['+', .1, tebal(BADAN, .012)], ['+', .05, cincin([0, .735, -.015], .135, .05, .95)], ['-', .03, celah]), c.baju, .026);
      const kaus = (t, ...x) => liat(['+', .01, tebal(BADAN, t)], ['&', .01, bidang(0, 0, -1, -.05)], ...x); yield* kain(kaus(-.011), C.putih, .026, [-.22, -.02, .02], [.22, .74, .32]);
      for (const [a, b] of [[.06, .145], [.23, .315], [.4, .485], [.565, .645]]) yield* kain(kaus(.002, ['&', .02, bidang(0, -1, 0, -a)], ['&', .02, bidang(0, 1, 0, b)]), C.kuning, .0165, [-.19, a - .035, .06], [.19, b + .035, .32]); // belang ditumpuk di atas kaus putih
    } else if (c.pita) { const [, b, w] = c.pita; yield* kain(liat(['+', .1, tebal(BADAN, .009)], ['&', .012, bidang(0, -1, 0, -b)]), c.baju, .026); yield* kain(liat(['+', .1, BADAN], ['&', .01, bidang(0, 1, 0, b + .06)]), w); } // rompi menutupi baju dalamnya
    else yield* kain(BADAN, c.baju);
    for (const [f, w, lo, hi] of extra) yield* kain(f, w, .014, lo, hi, c.kerahJ ?? TEPIAN);
    if (!c.pendek || c.bawahan) yield* kain(liat(['+', .1, tebal(BADAN, c.jaket ? .026 : .017)], ['&', .014, bidang(0, 1, 0, .085)]), c.pita ? C.putih : c.baju, .026, LO, [HI[0], .13, HI[2]], TEPIAN); // tepi bawah baju
    potong.push(...rincianBadan(i));
    const badan = weld(...potong); yield;

    /* kepala */
    const geserLo = v => [v[0] * R, v[1] * R + HY, v[2] * R + HZ];
    const tempelan = [yield* kulit(kepala, geserLo([-1.2, -1.75, -1.1]), geserLo([1.2, 1.08, 1.12]), .033, warna, semuaKepala), yield* kulit(rambut, geserLo(H.lo), geserLo(H.hi), .0215, H.warna, semuaKepala, c.keriting ? KERITING : RAMBUT_), ...rincianKepala(i)];
    const telinga = (s, w, h, d, x, z, q) => dye(new T.SphereGeometry(1, 20, 14).scale(w * R, h * R, d * R).applyMatrix4(new T.Matrix4().makeRotationY(s * .35)).translate(s * x * R, HY - .08 * R, HZ + z * R), q);
    tempelan.push(dye(tempel(new T.SphereGeometry(1, 16, 12).scale(.07 * R, .06 * R, .06 * R), 0, -.225, 0, .01), warna)); if (c.telinga !== false) tempelan.push(...sisi(s => telinga(s, .15, .205, .12, 1.035, .02, warna)), ...sisi(s => telinga(s, .085, .125, .06, 1.075, .095, '#' + new T.Color(warna).lerp(new T.Color('#d9754a'), .3).getHexString())));
    if (c.pipi !== false) tempelan.push(...sisi(s => dye(tempel(bintik(.105, .066, .03), s * .46, -.3, s * -.12), '#ef8753')));
    if (c.kacamata) { const kaca = sisi(s => dye(tempel(new T.TorusGeometry(.24 * R, .023 * R, 8, 36), s * .325, -.11, 0, .1), C.hitam)).map(q => cap(q, LICIN)); tempelan.push(...kaca, dye(tempel(weldU(busur(.1, .023, PI * .1, PI * .9)), 0, -.12, 0, .13), C.hitam), ...sisi(s => dye(tongkat(muka(s * .57, -.06, .11), muka(s * .985, .06, .13), .02 * R), C.hitam))); }
    return { bawah, badan, kepala: weld(...tempelan), tangan: yield* tangan(i) };
  }
  // Bagian berat hanya dibentuk sekali per tokoh. cicil() mengerjakannya sedikit demi sedikit, person() menyelesaikan sisanya kalau belum jadi.
  const jadi = [], proses = [], siap = i => !!jadi[i];
  const maju = i => { if (!jadi[i]) { const s = (proses[i] ||= bentuk(i)).next(); if (s.done) { jadi[i] = s.value; delete proses[i]; } } return !!jadi[i]; };
  async function cicil(i, istirahat, jatah = 7) { for (let t = performance.now(); !maju(i);) if (performance.now() - t > jatah) { await istirahat(); t = performance.now(); } }

  function person(i, mat) {
    while (!maju(i)); const c = CAST[i], H = RAMBUT[i], g = new T.Group(), torso = new T.Group(), head = new T.Group(), { kulit: warna } = c, INK = C.hitam, gelap = c.alis || INK;
    mat.tokoh ||= root.BK.bahan.tokoh(); const mesh = (o, m = mat.tokoh, cast = true) => { const q = new T.Mesh(o, m); q.castShadow = cast; q.receiveShadow = true; return q; };
    g.add(mesh(jadi[i].bawah)); g.add(torso); torso.add(mesh(jadi[i].badan)); g.add(head); head.add(mesh(jadi[i].kepala));

    /* mata, alis, mulut: terpisah supaya bisa berekspresi */
    const ex = .315, ey = -.1, eyes = new T.Group(); eyes.position.set(0, HY + ey * R, 0); head.add(eyes); const naik = q => q.translate(0, -(HY + ey * R), 0);
    eyes.add(mesh(weld(...sisi(s => [dye(naik(tempel(bintik(.078, .13, .045, 26), s * ex, ey, 0, .004)), (x, y) => { const k = min(1, max(0, -y / (.13 * R))); return '#' + new T.Color(INK).lerp(new T.Color(c.iris || '#6b4a3a'), k * k * .75).getHexString(); }), dye(naik(tempel(bintik(.022, .036, .02, 12), s * ex - .022, ey + .048, 0, .04)), '#ffffff'), dye(naik(tempel(bintik(.011, .014, .012, 8), s * ex + .024, ey - .058, 0, .042)), '#ffe9d8'), ...(c.bulu ? [[.088, .062, -.95]].map(([x, y, r]) => dye(naik(tempel(new T.CapsuleGeometry(.021 * R, .075 * R, 3, 8), s * (ex + x), ey + y, s * r, .006)), INK)) : [])]).flat()), mat.gloss, false));
    const happy = mesh(weld(...sisi(s => busur(.088, .024, PI * .08, PI * .92).map(q => dye(tempel(q, s * ex, ey - .03, 0, .012), INK))).flat()), mat.tokoh, false); happy.visible = false; head.add(happy);
    const brows = sisi(s => { const b = mesh(weld(...busur(.2, .035, PI * .32, PI * .68, 10).map(q => dye(q.translate(0, -.19 * R, 0).scale(1, 1, .7), gelap))), mat.tokoh, false), [x, y, z] = muka(s * .335, .155, .012); b.position.set(x, y, z); b.rotation.set(-.15, s * .33, 0, 'YXZ'); b.userData = { s, y }; head.add(b); return b; });
    const my = -.45, gigi = dye(new T.SphereGeometry(1, 16, 8, 0, TAU, 0, PI / 2).scale(.1 * R, .02 * R, .03 * R), '#ffffff'), mulut = (w, h, d = .03) => new T.SphereGeometry(1, 18, 10, 0, TAU, PI / 2, PI / 2).scale(w * R, h * R, d * R);
    let timbul = .008; if (c.senyum === 'dalam') { const u = .02, v = my - .1, w = sqrt(1 - u * u - v * v); while (timbul < .4 && H.f(u * (1 + timbul), v * (1 + timbul), w * (1 + timbul)) < 0) timbul += .008; timbul += .012; } // mulut di permukaan janggut
    const garis = (...a) => weld(...busur(...a).map(q => dye(q, INK))), letak = (q, x = .02, y = my, r = 0) => tempel(q, x, y, r, timbul), naikMulut = c.senyum === 'dalam' ? -.1 : 0;
    const mouths = {
      idle: c.senyum === 'garis' ? letak(garis(.115, .023, PI * 1.12, PI * 1.94), .04, my + .06, .12) : letak(weld(dye(mulut(.1, .085), INK), dye(new T.CapsuleGeometry(.017 * R, .19 * R, 3, 7).applyMatrix4(new T.Matrix4().makeRotationZ(PI / 2)), INK)), .02, my + .02 + naikMulut, .1),
      win: letak(weld(dye(mulut(.2, .2, .05), '#5a1712'), gigi.clone().scale(1.75, 1.9, 1.7), dye(new T.SphereGeometry(1, 12, 8).scale(.1 * R, .06 * R, .03 * R).translate(0, -.12 * R, .018 * R), '#ef7d6d')), 0, my + .09 + naikMulut),
      bust: letak(garis(.1, .023, PI * .12, PI * .88), 0, my - .1 + naikMulut),
      marah: letak(garis(.125, .029, PI * .16, PI * .84), 0, my - .12 + naikMulut),
      oh: letak(dye(bintik(.07, .092, .03), '#5a1712'), 0, my + naikMulut),
    };
    const mouth = {}; for (const m in mouths) { mouth[m] = mesh(mouths[m], mat.tokoh, false); mouth[m].visible = m === 'idle'; head.add(mouth[m]); }

    // manset lengan pendek: hanya sisi luarnya, supaya tidak menembus badan saat lengan menempel
    const manset = s => { const L = PI * 1.2, u = L / 2, r = .1, taruh = g => dye(g.scale(1, 1, 1.7).rotateX(PI / 2).rotateY(s > 0 ? 0 : PI).translate(0, .56, 0), C.putih); return [taruh(new T.TorusGeometry(r, .02, 10, 22, L).rotateZ(-u)), ...[-1, 1].map(k => taruh(new T.SphereGeometry(.02, 10, 8).translate(cos(u) * r, k * sin(u) * r, 0)))]; };
    /* lengan: dua ruas, ikut tangan ke mana pun */
    const J = w => (w === warna ? KULIT : RAJUT), tabung = (r1, r2, w) => mesh(cap(dye(put(new T.CylinderGeometry(r2, r1, 1, 26, 6, true), [0, .5, 0]), w), J(w))), bulat = (r, w) => mesh(cap(dye(new T.SphereGeometry(r, 24, 18), w), J(w))), lo = c.pendek ? warna : c.lengan;
    const arms = sisi(s => ({ s, up: tabung(.112, .089, c.pendek ? warna : c.lengan), lo: c.pendek ? tabung(.07, .048, warna) : tabung(.089, .066, lo), elbow: bulat(c.pendek ? .0712 : .0894, lo), sendi: bulat(.1125, c.lengan), hand: mesh(jadi[i].tangan.santai[s > 0 ? 1 : 0]), pose: 'santai', bentuk: Object.fromEntries(Object.entries(jadi[i].tangan).map(([p, g]) => [p, { g: g[s > 0 ? 1 : 0], w: V3(...GELANG[p]).multiply(V3(s, 1, 1)) }])),
      bahu: V3(s * .262, .492, -.004), shoulder: V3() })); // bahu: letak di badan; shoulder: letaknya kini setelah badannya condong
    for (const a of arms) { g.add(a.up, a.lo, a.elbow, a.hand, a.sendi); if (c.pendek) { a.up.geometry = weld(cap(dye(put(new T.CylinderGeometry(.106, .114, .56, 26, 4, true), [0, .28, 0]), c.lengan), RAJUT), dye(put(new T.CylinderGeometry(.071, .082, .62, 18, 1, true), [0, .69, 0]), warna), ...manset(a.s)); } }
    const tulang = (x = 0, y = 0, z = 0, naik = 0, maju = 0, geser = 0) => { // badan condong, berputar, miring, terangkat, dan maju; leher dan kedua bahunya ikut
      torso.rotation.set(LEAN + x, y, z, 'YXZ'); torso.position.set(geser, .1 + naik, maju); head.position.set(0, NECK, 0).applyQuaternion(torso.quaternion).add(torso.position); for (const a of arms) { a.shoulder.copy(a.bahu).applyQuaternion(torso.quaternion).add(torso.position); a.sendi.position.copy(a.shoulder); }
    }; tulang();
    let puncak = 0; { const P = head.children[0].geometry.attributes.position; for (let k = 0; k < P.count; k++) puncak = max(puncak, P.getY(k)); } // tinggi rambut dari leher, untuk penanda dan balon omongan
    return { i, root: g, torso, head, eyes, happy, brows, mouth, arms, puncak, tulang };
  }
  const weldU = gs => weld(...gs.map(q => dye(q, '#fff')));

  Object.assign(W, { person, siap, cicil, CAST: CAST.length, pahat: { bola, telur, batang, helai, liat, kotak, bidang, cincin, kulit, cap, wajah, miring, batok, kecil, KEPALA, muka, tempel, bintik, busur, tongkat, arah, gelang, R, HY, HZ, KULIT, RAMBUT_, RAJUT, CELANA, SEPATU, LICIN, TEPIAN, KERITING } }); // pahat: alat yang sama dipakai ramai.js untuk para penonton
})(self);
