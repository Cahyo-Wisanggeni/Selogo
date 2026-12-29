// Bahan diorama SELOGO: langit, bentuk, dan meja. Hiasan tiap latar ada di hiasan.js, karakter di tokoh.js. Semuanya dibuat dari kode.
// Satuan: sisi meja sekitar 2, permukaan taplak ada di y = 0, lantai di y = FLOOR.
(function (root) {
  'use strict';
  const T = root.THREE, BK = root.BK = root.BK || {};
  if (!T) return;
  const FLOOR = -.62, TAU = Math.PI * 2, X2 = root.CanvasRenderingContext2D && root.CanvasRenderingContext2D.prototype;
  if (X2 && !X2.roundRect) X2.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; // browser lama
  const INK = '#241410'; let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + rnd() * (b - a);

  /* ---------- alat bentuk ---------- */
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), Z = new T.Vector3();
  function put(g, p = [0, 0, 0], r = [0, 0, 0], s = 1) { return g.applyMatrix4(M.compose(A.set(...p), Q.setFromEuler(E.set(...r)), Array.isArray(s) ? Z.set(...s) : Z.set(s, s, s))); }
  function dye(g, c, ao) { // warna per titik: satu bahan bisa dipakai semua benda, jadi sedikit panggilan gambar
    const P = g.attributes.position, a = new Float32Array(P.count * 3), k = new T.Color(), fn = typeof c === 'function'; if (!fn) k.set(c); const r = k.r, g0 = k.g, b0 = k.b;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (fn) k.set(c(x, y, z)); else if (ao) k.setRGB(r, g0, b0); if (ao) k.multiplyScalar(ao(x, y, z)); k.toArray(a, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  }
  function weld(...gs) {
    gs = gs.flat(); let nv = 0, ni = 0;
    for (const g of gs) { const c = g.attributes.position.count; nv += c; ni += g.index ? g.index.count : c; }
    const names = ['position', 'normal', 'color'], buf = names.map(() => new Float32Array(nv * 3)), idx = new Uint32Array(ni); let v = 0, i = 0;
    for (const g of gs) { const c = g.attributes.position.count; names.forEach((n, k) => buf[k].set(g.attributes[n].array, v * 3)); if (g.index) for (const x of g.index.array) idx[i++] = x + v; else for (let x = 0; x < c; x++) idx[i++] = x + v; v += c; }
    const o = new T.BufferGeometry(); names.forEach((n, k) => o.setAttribute(n, new T.BufferAttribute(buf[k], 3))); o.setIndex(new T.BufferAttribute(idx, 1)); return o;
  }
  function rbox(w, h, d, r = .03, s = 2) {
    const n = s * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal, half = .5 / n; r = Math.min(r, w / 2, h / 2, d / 2);
    const b = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], v = A.set(...p.map(x => x - Math.sign(x) * half)).normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, b[0] * Math.sign(p[0]) + v.x * r, b[1] * Math.sign(p[1]) + v.y * r, b[2] * Math.sign(p[2]) + v.z * r); }
    return g;
  }
  const ball = (r, w = 20, h = 14, ...a) => new T.SphereGeometry(r, w, h, ...a);
  const tube = (r1, r2, h, n = 20, open) => new T.CylinderGeometry(r1, r2, h, n, 1, !!open);
  const pill = (r, h, n = 10) => new T.CapsuleGeometry(r, h, 4, n);
  const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
  const ring = (R, r, a = TAU, n = 24, m = 8) => new T.TorusGeometry(R, r, m, n, a);
  const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), Math.min(1, Math.max(0, t))).getHexString();

  /* ---------- alat tekstur ---------- */
  function paint(w, h, f, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); }
    return t;
  }
  const oval = (x, cx, cy, rx, ry, a) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); x.fill(); };

  // Lima suasana, urutannya sama dengan LATAR di art.js. Meja dan pemainnya sama; warna, cahaya, langit, dan benda di sekitarnya berganti,
  // dengan kontras yang sengaja berjauhan: hangat terang, gelap bercahaya, sejuk terang, dan hijau pekat.
  const PUTIH = '#fffdf8', MADU = '#f8c451', DAUN = ['#50946e', '#6eaf87'];
  const SUASANA = [ // pokok = --utama di style.css
    { langit: 'langitSenja', tokoh: ['#ffd9a8', .42, [1.04, .95, .98]], lantaiB: { jenis: 'papan', skala: .3, kuat: .9, nada: .8, kasar: [.28, .8], lantai: { kilap: .42 } }, karpetB: { jenis: 'anyam', skala: .62, kuat: .7, nada: .55 }, nuansa: { bayang: [.98, .97, 1.06], terang: [1.03, 1, .96], setel: [1.02, 1.05, 1.06], gelap: .2, pendar: .9 },
       jauh: 'bukitSenja', dekat: 'kampung', pokok: '#a94e36', lantai: '#ecbf99', karpet: '#f7ebda', garis: '#eccaad', kayu: '#dab28b', kayu2: '#c59772', taplak: '#934d38', tepi: '#d49879', tiang: '#deb995', pagar: '#eed3ac', atap: ['#c67f68', '#bb745f'], lampu: '#a94e36', pot: ['#a94e36', '#e2b38d'],
      kabut: ['#e4b28f', '#f5d8bd', 9, 24], hemi: ['#ffffff', '#ffe9de', 1.95], utama: ['#fffaf2', 1.6, [-2.7, 4, 4.7]], belakang: ['#ffe6d2', .25], env: 0.25, debu: ['#fff0c8', .045, .45], halo: ['#ffdf9a', .5] },
    { langit: 'langitMalam', tokoh: ['#ffb878', .7, [.9, .88, 1.2]], lantaiB: { jenis: 'batu', skala: .34, kuat: 1.1, nada: .8, kasar: [.2, .85], lantai: { basah: .62, kilap: .5 } }, karpetB: { jenis: 'anyam', skala: .62, kuat: .6, nada: .5 }, nuansa: { bayang: [.92, .92, 1.16], terang: [1.06, 1, .93], setel: [1.03, 1.08, 1.1], gelap: .3, pendar: .85 },
       jauh: 'bukitMalam', dekat: 'pasar', pokok: '#7c67d0', lantai: '#2f2667', karpet: '#463983', garis: '#dbac59', kayu: '#9e7759', kayu2: '#7c5740', taplak: '#604395', tepi: '#a189d3', tiang: '#584a93', pagar: '#4b4185', atap: ['#6a57a4', '#57478f'], lampu: MADU, pot: ['#6f5caa', MADU],
      kabut: ['#1d1349', '#372a6c', 7, 21], hemi: ['#dcd8ff', '#6a55bd', 1.5], utama: ['#ffe9c8', 1.85, [-2.1, 4.3, 4.6]], belakang: ['#b9a6ff', .6], env: 0.18, kunang: true, sinar: '#b8acf2', debu: ['#ffe07a', .07, .9], halo: ['#ffcf6a', .95] },
    { langit: 'langitPantai', tokoh: ['#dff6ff', .5, [.94, 1, 1.08]], lantaiB: { jenis: 'pasir', skala: .36, kuat: .75, nada: .6, kasar: [.6, 1], lantai: { basah: .3, kilap: .1 } }, karpetB: { jenis: 'kain', skala: .9, kuat: .5, nada: .4 }, nuansa: { bayang: [.95, 1, 1.07], terang: [1.02, 1.01, .97], setel: [1.02, 1.05, 1.08], gelap: .16, pendar: .8 },
       jauh: 'laut', dekat: 'pesisir', pokok: '#246b97', lantai: '#eedebc', karpet: '#f0f6f9', garis: '#6fabc8', kayu: '#f5eee0', kayu2: '#e2d4bf', taplak: '#256a94', tepi: '#8fc0d6', tiang: '#fffaf0', pagar: '#fffaf0', atap: ['#609ebe', '#fffaf0'], lampu: '#246b97', pot: ['#246b97', '#72aecb'],
      kabut: ['#b4e0ef', '#dff3f8', 10, 26], hemi: ['#ffffff', '#fff1d8', 2.0], utama: ['#fffdf5', 1.7, [2.9, 4.4, 4.2]], belakang: ['#e0f4ff', .35], env: 0.28, debu: ['#ffffff', .04, .5], halo: ['#fff3c0', .3] },
    { langit: 'langitSawah', tokoh: ['#fff3b8', .48, [.95, 1.03, .96]], lantaiB: { jenis: 'tanah', skala: .34, kuat: .9, nada: .85, kasar: [.6, 1], lantai: { basah: .4, kilap: .12 } }, karpetB: { jenis: 'anyam', skala: .5, kuat: .9, nada: .7 }, nuansa: { bayang: [.95, 1.02, 1], terang: [1.04, 1.02, .93], setel: [1.02, 1.05, 1.08], gelap: .18, pendar: .9 },
       jauh: 'gunung', dekat: 'terasering', pokok: '#2f6a44', lantai: '#70a36d', karpet: '#e5d9b4', garis: '#977b53', kayu: '#946e50', kayu2: '#78553c', taplak: '#2a6140', tepi: '#8cb184', tiang: '#baa675', pagar: '#cbba87', atap: ['#937354', '#816247'], lampu: MADU, pot: ['#a97151', '#e7d9bd'],
      kabut: ['#bfddc6', '#e3f0d8', 9, 25], hemi: ['#fffef4', '#dcebc4', 1.95], utama: ['#fff6dc', 1.65, [-3.4, 4.2, 3.4]], belakang: ['#ecffda', .3], env: 0.25, debu: ['#fbffd6', .045, .5], halo: ['#ffe6a0', .45] },
    { langit: 'langitKolase', tokoh: ['#ff8fa2', .42, [1.02, .94, 1]], lantaiB: { jenis: 'aspal', skala: .42, kuat: .8, nada: .7, kasar: [.2, .8], lantai: { basah: .55, kilap: .5 } }, karpetB: { jenis: 'kain', skala: .8, kuat: .5, nada: .5 }, nuansa: { bayang: [1.02, .95, .98], terang: [1.02, 1, 1], setel: [1.03, 1.12, 1.08], gelap: .3, pendar: .9 },
       jauh: 'kotaKolase', dekat: 'atapKolase', pokok: '#d8183f', lantai: '#96112d', karpet: '#1b1a20', garis: '#f5f0f1', kayu: '#2a282f', kayu2: '#151519', taplak: '#c8163a', tepi: '#f5f0f1', tiang: '#1b1a20', pagar: '#f5f0f1', atap: ['#1b1a20', '#c8163a'], lampu: '#d8183f', pot: ['#1b1a20', '#f5f0f1'],
      kabut: ['#7d0d23', '#ab1533', 10, 28], hemi: ['#ffffff', '#ffd9dc', 1.9], utama: ['#ffffff', 1.9, [-3.2, 4.2, 4]], belakang: ['#ff8ea0', .5], env: 0.22, debu: ['#ffffff', .05, .5], halo: ['#ffd0d6', .4], penanda: '#fff6f4' }, // guntingan kertas: hanya merah, hitam, dan putih
  ];
  const dasar = (x, w, h) => { x.fillStyle = 'rgba(255,180,150,.012)'; x.fillRect(0, 0, w, h); }; // piksel tembus pandang ikut berwarna, jadi tepinya tidak bergaris gelap
  const gelombang = (x, w, h) => (c, f) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, f(i)); x.lineTo(w, h); x.fill(); };
  const pohon = x => (px, py, H, lean, c, k = 1, batang = c) => { x.strokeStyle = batang; x.fillStyle = c; x.lineCap = 'round'; x.lineWidth = 20 * k; const tx = px + lean, ty = py - H; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + lean * .1, py - H * .6, tx, ty); x.stroke(); for (let i = 0; i < 7; i++) { const a = -Math.PI * (i / 6) * 1.16 + .25; x.save(); x.translate(tx, ty); x.rotate(a); x.beginPath(); x.moveTo(0, -5); x.quadraticCurveTo(70 * k, -44 * k, 150 * k, 26 * k); x.quadraticCurveTo(70 * k, 4 * k, 0, 9); x.fill(); x.restore(); } };
  const awan = (x, cx, cy, l, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(cx - l / 2, cy, l, l * .13, l * .065); x.roundRect(cx - l * .3, cy - l * .085, l * .5, l * .16, l * .08); x.fill(); };
  const langit = (x, w, h, stops) => { const g = x.createLinearGradient(0, 0, 0, h); for (const [o, c] of stops) g.addColorStop(o, c); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  const bukitKecil = (x, a, y, l, t, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(a - l / 2, y); x.bezierCurveTo(a - l * .3, y - t * 1.2, a + l * .2, y - t * 1.25, a + l / 2, y); x.fill(); };
  const TEX = {
    langitSenja: () => paint(1024, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); for (const [o, c] of [[0, '#ecb293'], [.35, '#f5c6a4'], [.62, '#f7dcbe'], [.8, '#faebd2'], [1, '#fbf4e4']]) g.addColorStop(o, c); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,248,226,.55)'; oval(x, 512, 305, 122, 122, 0); x.fillStyle = '#fff8e4'; oval(x, 512, 305, 84, 84, 0);
      const awan = (cx, cy, l, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(cx - l / 2, cy, l, 22, 11); x.roundRect(cx - l * .3, cy - 14, l * .5, 26, 13); x.fill(); };
      awan(190, 175, 190, '#f3d2b7'); awan(850, 130, 210, '#f1ccb1'); awan(700, 225, 150, '#f7e0c9'); awan(330, 250, 130, '#f8e4cf'); awan(60, 260, 160, '#f6dec6'); awan(970, 262, 150, '#f7dcc3');
    }),
    bukitSenja: () => paint(1024, 320, (x, w, h) => {
      dasar(x, w, h); const bukit = gelombang(x, w, h);
      bukit('#eec4a6', i => 190 - 118 * Math.exp(-(((i - 280) / 135) ** 2)) - 62 * Math.exp(-(((i - 830) / 170) ** 2))); bukit('#e5b394', i => 214 - 34 * Math.sin(i / 165 + 1) - 10 * Math.sin(i / 60));
    }),
    kampung: () => paint(2048, 640, (x, w, h) => {
      dasar(x, w, h); const palem = pohon(x);
      const rumah = (px, py, W, H, c, lit) => { x.fillStyle = c; x.beginPath(); x.roundRect(px + W * .12, py - H * .52, W * .76, H * .6, 10); x.fill(); x.beginPath(); x.moveTo(px - 4, py - H * .46); x.quadraticCurveTo(px + W * .16, py - H * .56, px + W * .27, py - H * .94); x.quadraticCurveTo(px + W * .29, py - H, px + W * .36, py - H); x.lineTo(px + W * .64, py - H); x.quadraticCurveTo(px + W * .71, py - H, px + W * .73, py - H * .94); x.quadraticCurveTo(px + W * .84, py - H * .56, px + W + 4, py - H * .46); x.quadraticCurveTo(px + W / 2, py - H * .38, px - 4, py - H * .46); x.fill(); x.fillStyle = '#ffe9a8'; for (const u of lit) { x.beginPath(); x.roundRect(px + W * u, py - H * .34, W * .1, H * .19, 8); x.fill(); } };
      palem(230, 560, 330, 60, '#dca487', .9); palem(1840, 560, 390, -80, '#dca487'); palem(1180, 560, 250, 40, '#dfaa8d', .7);
      rumah(330, 560, 330, 210, '#d79b7f', [.24, .44]); rumah(1430, 560, 380, 240, '#d79b7f', [.3, .6]); rumah(960, 560, 230, 150, '#dca487', [.42]);
      palem(70, 600, 470, 90, '#cd8d71', 1.1); palem(1980, 600, 420, -60, '#cd8d71', 1.05);
      const semak = '#c48368'; x.fillStyle = semak; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, 566 - 26 * Math.abs(Math.sin(i / 96))); x.lineTo(w, h); x.fill();
    }),
    /* kolase: kota malam dari guntingan kertas, bergaris tepi putih dan bertitik cetak */
    langitKolase: () => paint(1024, 512, (x, w, h) => {
      x.fillStyle = '#d8183f'; x.fillRect(0, 0, w, h); const cx = 690, cy = 330; x.fillStyle = '#b50f30'; for (let i = 0; i < 26; i++) { const a = i * TAU / 26, l = .055 + .035 * Math.sin(i * 5.1); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a - l) * 1300, cy + Math.sin(a - l) * 1300); x.lineTo(cx + Math.cos(a + l) * 1300, cy + Math.sin(a + l) * 1300); x.fill(); }
      x.fillStyle = '#151519'; for (let j = 0; j < 17; j++) for (let i = 0; i < 74; i++) { const r = 7.2 * (1 - j / 17); oval(x, i * 14 + (j % 2) * 7, j * 12, r, r, 0); }
      const gerigi = (r, c, dx = 0, dy = 0) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 30; i++) { const a = i * TAU / 30, d = i % 2 ? r * .76 : r * (1.02 + .14 * Math.sin(i * 3.7)); x.lineTo(cx + dx + Math.cos(a) * d, cy - 110 + dy + Math.sin(a) * d); } x.fill(); }; gerigi(150, '#151519', 12, 12); gerigi(150, '#f5f0f1'); gerigi(112, '#d8183f'); gerigi(86, '#f5f0f1');
    }),
    kotaKolase: () => paint(1024, 320, (x, w, h) => {
      dasar(x, w, h); const G = []; for (let i = 0; i < 23; i++) { const a = i * 46 - 12 + between(-8, 8), t = between(60, 190), l = between(40, 62), m = between(-9, 9); G.push([a, 262 - t, l, t + 80, m]); }
      const badan = ([a, y, l, t, m]) => { x.beginPath(); x.moveTo(a + m, y + m * .7); x.lineTo(a + l + m, y - m * .7); x.lineTo(a + l + 3, y + t); x.lineTo(a - 3, y + t); x.closePath(); }; x.lineJoin = 'miter'; x.strokeStyle = '#f5f0f1'; x.lineWidth = 11; for (const g of G) { badan(g); x.stroke(); } x.fillStyle = '#1b1a20'; for (const g of G) { badan(g); x.fill(); }
      G.forEach(([a, y, l, t, m], n) => { x.fillStyle = n % 3 ? '#f5f0f1' : '#d8183f'; for (let p = 0; p < t / 22 - 3; p++) for (let q = 0; q < 3; q++) if (rnd() > .55) { x.save(); x.translate(a + m * .6 + 9 + q * l * .28, y + 16 + p * 20); x.rotate(-m * .012); x.fillRect(0, 0, 8, 11); x.restore(); } });
    }),
    atapKolase: () => paint(2048, 640, (x, w, h) => { // papan miring bergambar logo kartu, menara air, dan kabel
      dasar(x, w, h); x.translate(0, -98); const P = '#f5f0f1', K = '#1b1a20', M = '#d8183f', poli = p => { x.beginPath(); p.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); }; x.lineJoin = 'miter';
      const kertas = (p, c, t = 16) => { x.save(); x.translate(12, 13); poli(p); x.fillStyle = K; x.fill(); x.restore(); poli(p); x.strokeStyle = P; x.lineWidth = t; x.stroke(); x.fillStyle = c; x.fill(); }, titik = (a, b, l, t, c) => { x.fillStyle = c; for (let j = 0; j * 13 < t; j++) for (let i = 0; i * 13 < l; i++) { const r = 5.6 * (1 - j * 13 / t); oval(x, a + i * 13 + (j % 2) * 6.5, b + j * 13, r, r, 0); } };
      const papan = (cx, cy, l, t, m, c, s, cs) => { for (const k of [-.3, .3]) { x.fillStyle = K; x.fillRect(cx + l * k - 6, cy, 12, 640 - cy); } x.save(); x.translate(cx, cy); x.rotate(m); kertas([[-l / 2, -t / 2 + 14], [l / 2 + 10, -t / 2 - 8], [l / 2 - 6, t / 2], [-l / 2 - 12, t / 2 + 10]], c); x.save(); poli([[-l / 2, -t / 2 + 14], [l / 2 + 10, -t / 2 - 8], [l / 2 - 6, t / 2], [-l / 2 - 12, t / 2 + 10]]); x.clip(); titik(-l / 2 - 10, -t / 2, l + 30, t * .7, c === M ? '#a80e2b' : c === P ? '#ec5b77' : '#3a3740'); x.restore(); const z = t * .0195; x.scale(z, z); x.translate(-16, -16); const q = new Path2D(BK.art.SHAPE[s]); x.strokeStyle = cs === P ? K : P; x.lineWidth = 5; x.stroke(q); x.fillStyle = cs; x.fill(q); x.restore(); };
      const gedung = (a, l, t, m) => kertas([[a + m, 610 - t], [a + l + m, 610 - t - m], [a + l, 660], [a, 660]], K), jendela = (a, l, t) => { for (let p = 0; p < 3; p++) for (let q = 0; q < 4; q++) if (rnd() > .4) { x.fillStyle = rnd() > .6 ? M : P; x.fillRect(a + 20 + q * (l - 30) / 4, 636 - t + p * 34, 20, 20); } };
      gedung(20, 220, 150, 8); jendela(20, 220, 150); gedung(640, 200, 118, -8); jendela(640, 200, 118); gedung(1250, 190, 130, 9); jendela(1250, 190, 130); gedung(1790, 230, 160, -10); jendela(1790, 230, 160);
      { const a = 420, y = 330; x.strokeStyle = K; x.lineWidth = 13; for (const k of [-58, 0, 58]) { x.beginPath(); x.moveTo(a + k * .8, y + 90); x.lineTo(a + k * 1.25, 620); x.stroke(); } kertas([[a - 76, y - 40], [a + 74, y - 50], [a + 70, y + 98], [a - 70, y + 104]], K); kertas([[a - 92, y - 42], [a + 6, y - 118], [a + 92, y - 54]], M, 13); titik(a - 58, y - 16, 120, 100, '#3a3740'); }
      papan(860, 372, 250, 150, -.07, P, 'S', K); papan(1130, 420, 190, 128, .08, M, 'H', P); papan(1560, 360, 270, 160, .06, K, 'D', M); papan(150, 380, 210, 132, -.09, M, 'C', P);
      x.strokeStyle = K; x.lineWidth = 5; for (const [a, b, c, d, s] of [[0, 210, 700, 250, 70], [700, 250, 1380, 200, 90], [1380, 200, 2048, 235, 76]]) for (const o of [0, 22]) { x.beginPath(); x.moveTo(a, b + o); x.quadraticCurveTo((a + c) / 2, Math.max(b, d) + s + o, c, d + o); x.stroke(); } for (const a of [700, 1380]) { x.fillStyle = K; x.fillRect(a - 8, 170, 16, 470); x.fillRect(a - 44, 200, 88, 10); x.fillRect(a - 36, 222, 72, 9); }
      { const p = []; let i = 0; for (let a = -20; a <= w + 40; a += 46, i++) p.push([a, 604 + (i % 2 ? 15 : -12) + 7 * Math.sin(i * 2.3)]); p.push([w + 40, h + 120], [-20, h + 120]); poli(p); x.strokeStyle = P; x.lineWidth = 12; x.stroke(); x.fillStyle = K; x.fill(); }
    }),
    /* malam: bulan, kota, dan pasar malam */
    langitMalam: () => paint(1024, 512, (x, w, h) => {
      langit(x, w, h, [[0, '#0d082c'], [.36, '#20154e'], [.62, '#3b276f'], [.82, '#5a3e85'], [1, '#83609d']]);
      for (let i = 0; i < 190; i++) { const y = between(4, 330); x.fillStyle = `rgba(255,${rnd() > .3 ? 255 : 226},${rnd() > .5 ? 255 : 190},${between(.35, 1) * (1 - y / 420)})`; oval(x, between(0, w), y, between(.7, 2.1), between(.7, 2.1), 0); }
      for (const [r, a] of [[128, .1], [104, .16], [84, .3]]) { x.fillStyle = `rgba(255,226,150,${a})`; oval(x, 668, 196, r, r, 0); } x.fillStyle = '#fff0bd'; oval(x, 668, 196, 66, 66, 0); x.fillStyle = '#f3d995'; for (const [a, b, r] of [[-22, -16, 13], [18, 10, 17], [-8, 28, 9], [26, -26, 7]]) oval(x, 668 + a, 196 + b, r, r * .9, 0);
      awan(x, 190, 262, 210, '#402d6f'); awan(x, 420, 318, 170, '#50377a'); awan(x, 880, 300, 230, '#483376');
    }),
    bukitMalam: () => paint(1024, 320, (x, w, h) => {
      dasar(x, w, h); const bukit = gelombang(x, w, h); bukit('#38286a', i => 196 - 96 * Math.exp(-(((i - 250) / 150) ** 2)) - 52 * Math.exp(-(((i - 860) / 150) ** 2)));
      for (let i = 0; i < 30; i++) { const a = i * 35 + between(-6, 6), t = between(30, 96), l = between(22, 38), y = 236 - t; x.fillStyle = '#271b54'; x.beginPath(); x.roundRect(a, y, l, t + 60, 4); x.fill(); x.fillStyle = '#f4cf7d'; for (let p = 0; p < t / 15; p++) for (let q = 0; q < l / 11 - 1; q++) if (rnd() > .52) x.fillRect(a + 5 + q * 11, y + 8 + p * 14, 5, 7); }
      bukit('#1e1447', i => 236 - 8 * Math.sin(i / 90));
    }),
    pasar: () => paint(2048, 640, (x, w, h) => { // garis tanahnya 98 titik di atas tepi bawah: sisanya tertutup lantai
      dasar(x, w, h); x.translate(0, -98); const L = ['#fdcd68', '#f7e7bf', '#f1af64', '#b8aeea', '#fbbe61'], bola = (a, b, r, c) => { x.fillStyle = c; x.globalAlpha = .28; oval(x, a, b, r * 2.5, r * 2.5, 0); x.globalAlpha = 1; oval(x, a, b, r, r, 0); };
      { const cx = 470, cy = 300, R = 196; x.strokeStyle = '#6a59ab'; x.lineWidth = 13; x.beginPath(); x.moveTo(cx - 104, 590); x.lineTo(cx, cy); x.lineTo(cx + 104, 590); x.stroke(); x.lineWidth = 11; for (const r of [R, R * .72]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); } x.lineWidth = 5; for (let k = 0; k < 12; k++) { const a = k * TAU / 12; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); }
        for (let k = 0; k < 12; k++) { const a = k * TAU / 12 + .1, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; x.fillStyle = L[k % 5]; x.beginPath(); x.roundRect(px - 19, py + 4, 38, 30, 10); x.fill(); x.fillStyle = '#ffffffb0'; x.beginPath(); x.roundRect(px - 13, py + 9, 26, 10, 5); x.fill(); } for (let k = 0; k < 36; k++) bola(cx + Math.cos(k * TAU / 36) * R, cy + Math.sin(k * TAU / 36) * R, 4.5, L[k % 5]); bola(cx, cy, 15, '#fdcd68'); }
      const warung = (px, W, H, a, b) => { const y = 598; x.fillStyle = '#f3cb7a'; x.beginPath(); x.roundRect(px + 12, y - H * .62, W - 24, H * .62, 6); x.fill(); x.fillStyle = '#f9e7b7'; x.fillRect(px + 24, y - H * .52, W - 48, H * .26); x.fillStyle = '#3f2f71'; x.fillRect(px + 8, y - H * .24, W - 16, H * .24); const n = 7, u = W / n; for (let k = 0; k < n; k++) { x.fillStyle = k % 2 ? b : a; x.beginPath(); x.moveTo(px + k * u + (k - n / 2) * -5, y - H); x.lineTo(px + (k + 1) * u + (k + 1 - n / 2) * -5, y - H); x.lineTo(px + (k + 1) * u, y - H * .6); x.arc(px + (k + .5) * u, y - H * .6, u / 2, 0, Math.PI); x.fill(); } };
      warung(790, 250, 196, '#8470c4', '#f6eedc'); warung(1090, 216, 170, '#eebb64', '#f6eedc'); warung(1500, 262, 206, '#a296de', '#f6eedc'); warung(64, 214, 166, '#eebb64', '#f6eedc'); warung(1790, 210, 176, '#8470c4', '#f6eedc');
      const tali = (x0, y0, x1, y1, d) => { x.strokeStyle = '#564692'; x.lineWidth = 4; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + d, x1, y1); x.stroke(); for (let k = 1; k < 14; k++) { const t = k / 14, u = 1 - t; bola(u * u * x0 + 2 * u * t * (x0 + x1) / 2 + t * t * x1, u * u * y0 + 2 * u * t * (Math.max(y0, y1) + d) + t * t * y1 + 8, 7, L[k % 5]); } };
      for (const [px, t] of [[720, 330], [1400, 300], [1990, 330], [20, 320]]) { x.fillStyle = '#4e3e89'; x.fillRect(px - 6, 600 - t, 12, t); } tali(720, 274, 1400, 304, 96); tali(1400, 304, 1990, 274, 90); tali(20, 284, 720, 274, 70);
      gelombang(x, w, h)('#19103f', i => 596 - 13 * Math.abs(Math.sin(i / 70)));
    }),
    /* pantai: laut, pulau, dan pohon kelapa */
    langitPantai: () => paint(1024, 512, (x, w, h) => {
      langit(x, w, h, [[0, '#6cb4df'], [.4, '#91ceec'], [.72, '#c2e9f7'], [1, '#edf9fd']]); for (const [r, a] of [[118, .22], [92, .34]]) { x.fillStyle = `rgba(255,250,214,${a})`; oval(x, 700, 170, r, r, 0); } x.fillStyle = '#fffbe0'; oval(x, 700, 170, 64, 64, 0);
      awan(x, 180, 170, 230, '#ffffff'); awan(x, 470, 250, 170, '#f4fdff'); awan(x, 880, 268, 210, '#ffffff'); awan(x, 40, 300, 160, '#f4fdff'); x.strokeStyle = '#477895'; x.lineWidth = 4; x.lineCap = 'round'; for (const [a, b, k] of [[350, 150, 1], [392, 172, .7], [560, 190, .8]]) { x.beginPath(); x.moveTo(a - 16 * k, b - 6 * k); x.quadraticCurveTo(a - 7 * k, b - 11 * k, a, b); x.quadraticCurveTo(a + 7 * k, b - 11 * k, a + 16 * k, b - 6 * k); x.stroke(); }
    }),
    laut: () => paint(1024, 320, (x, w, h) => {
      dasar(x, w, h); const bukit = gelombang(x, w, h), pulau = (a, l, t, c) => bukitKecil(x, a, 196, l, t, c); pulau(210, 170, 92, '#8ac1b6'); pulau(300, 120, 58, '#74afa1'); pulau(850, 210, 74, '#82bbaf'); pulau(770, 110, 44, '#67a797');
      const g = x.createLinearGradient(0, 190, 0, h); g.addColorStop(0, '#458fb7'); g.addColorStop(.5, '#60aac7'); g.addColorStop(1, '#89c6d4'); x.fillStyle = g; x.fillRect(0, 194, w, h); x.fillStyle = '#ffffff90'; for (let i = 0; i < 40; i++) { const y = between(202, 312); x.beginPath(); x.roundRect(between(0, w), y, between(16, 60) * (y - 160) / 90, 2.4, 1.2); x.fill(); }
      const perahu = (a, b, k, c) => { x.fillStyle = '#fffdf8'; x.beginPath(); x.moveTo(a, b - 74 * k); x.lineTo(a, b - 10 * k); x.lineTo(a - 34 * k, b - 10 * k); x.fill(); x.fillStyle = c; x.beginPath(); x.moveTo(a + 5 * k, b - 66 * k); x.lineTo(a + 5 * k, b - 10 * k); x.lineTo(a + 42 * k, b - 10 * k); x.fill(); x.fillStyle = '#6f503e'; x.beginPath(); x.moveTo(a - 42 * k, b - 6 * k); x.lineTo(a + 48 * k, b - 6 * k); x.quadraticCurveTo(a + 34 * k, b + 13 * k, a + 14 * k, b + 13 * k); x.lineTo(a - 24 * k, b + 13 * k); x.fill(); }; perahu(560, 214, .92, '#f2be62'); perahu(430, 206, .5, '#256a94'); void bukit;
    }),
    pesisir: () => paint(2048, 640, (x, w, h) => {
      dasar(x, w, h); x.translate(0, -98); const palem = pohon(x); palem(150, 600, 440, 120, '#458a71', 1.15, '#9b785b'); palem(330, 600, 320, -50, '#5da386', .9, '#af8e6e'); palem(1900, 600, 470, -130, '#458a71', 1.2, '#9b785b'); palem(1730, 600, 300, 60, '#5da386', .85, '#af8e6e');
      const payung = (a, b, k, c) => { x.fillStyle = '#af8e6e'; x.fillRect(a - 4 * k, b - 150 * k, 8 * k, 150 * k); const n = 6; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#fffdf8' : c; x.beginPath(); x.moveTo(a, b - 176 * k); const p = a - 96 * k + i * 32 * k; x.quadraticCurveTo(p + (i < 3 ? -4 : 4) * k, b - 160 * k, p, b - 104 * k); x.quadraticCurveTo(p + 16 * k, b - 116 * k, p + 32 * k, b - 104 * k); x.quadraticCurveTo(p + 32 * k + (i < 3 ? -2 : 4) * k, b - 160 * k, a, b - 176 * k); x.fill(); } }; payung(620, 604, 1.05, '#3379a2'); payung(1470, 604, .95, '#f2be62');
      gelombang(x, w, h)('#efdebb', i => 592 - 12 * Math.sin(i / 210 + .6) - 5 * Math.sin(i / 60));
    }),
    /* sawah: gunung berkabut dan terasering */
    langitSawah: () => paint(1024, 512, (x, w, h) => {
      langit(x, w, h, [[0, '#99cdc5'], [.36, '#bae0d0'], [.68, '#e3f1d3'], [1, '#fcfae1']]); x.fillStyle = 'rgba(255,252,210,.5)'; oval(x, 330, 250, 104, 104, 0); x.fillStyle = '#fffbd2'; oval(x, 330, 250, 66, 66, 0);
      awan(x, 170, 160, 200, '#f2fff0'); awan(x, 820, 140, 230, '#eafff0'); awan(x, 600, 230, 160, '#f7fff0');
    }),
    gunung: () => paint(1024, 320, (x, w, h) => {
      dasar(x, w, h); const bukit = gelombang(x, w, h); x.fillStyle = '#93c2b0'; x.beginPath(); x.moveTo(430, h); x.quadraticCurveTo(620, 150, 706, 26); x.quadraticCurveTo(728, 40, 752, 26); x.quadraticCurveTo(840, 160, 1024, h); x.fill(); x.fillStyle = '#f4fff2'; x.beginPath(); x.moveTo(676, 70); x.quadraticCurveTo(694, 44, 706, 26); x.quadraticCurveTo(728, 40, 752, 26); x.quadraticCurveTo(766, 50, 782, 74); x.quadraticCurveTo(762, 62, 748, 84); x.quadraticCurveTo(728, 62, 712, 88); x.quadraticCurveTo(696, 62, 676, 70); x.fill();
      bukit('#7eb097', i => 190 - 74 * Math.exp(-(((i - 200) / 150) ** 2)) - 26 * Math.sin(i / 120)); x.fillStyle = 'rgba(240,255,232,.55)'; x.beginPath(); x.roundRect(60, 176, 420, 20, 10); x.roundRect(560, 190, 380, 18, 9); x.fill(); bukit('#659c7c', i => 226 - 22 * Math.sin(i / 110 + 2) - 8 * Math.sin(i / 40));
    }),
    terasering: () => paint(2048, 640, (x, w, h) => {
      dasar(x, w, h); const palem = pohon(x), bukit = gelombang(x, w, h); palem(1760, 470, 330, -70, '#366e4d', .95, '#6b533e'); palem(1890, 480, 250, 40, '#45805b', .8, '#6b533e'); palem(120, 470, 340, 70, '#366e4d', .95, '#6b533e');
      const W1 = ['#abce90', '#90bb7c', '#78a96d', '#62975f', '#4f8553']; W1.forEach((c, k) => { const f = i => 404 + k * 40 - (74 - k * 12) * Math.exp(-(((i - 420 - k * 26) / 430) ** 2)) - (96 - k * 15) * Math.exp(-(((i - 1640 + k * 30) / 400) ** 2)) - 7 * Math.sin(i / 74 + k); bukit('#d9e5b1', i => f(i) - 7); bukit(c, f); x.strokeStyle = 'rgba(38,92,52,.28)'; x.lineWidth = 4; for (let i = 14; i < w; i += 25) { const y = f(i) + 17; x.beginPath(); x.moveTo(i - 5, y); x.lineTo(i, y - 9); x.lineTo(i + 5, y); x.stroke(); } });
      { const a = 1010, b = 470; x.fillStyle = '#795c47'; for (const d of [-52, 44]) x.fillRect(a + d, b - 70, 9, 96); x.fillStyle = '#ba9c74'; x.fillRect(a - 62, b - 30, 124, 13); x.fillStyle = '#947355'; x.beginPath(); x.moveTo(a - 96, b - 62); x.lineTo(a - 34, b - 138); x.lineTo(a + 34, b - 138); x.lineTo(a + 96, b - 62); x.fill(); x.fillStyle = '#ab8865'; x.beginPath(); x.moveTo(a - 96, b - 62); x.lineTo(a - 34, b - 138); x.lineTo(a, b - 138); x.lineTo(a, b - 62); x.fill(); }
      { const a = 690, b = 520; x.fillStyle = '#795c47'; x.fillRect(a - 4, b - 120, 8, 130); x.fillRect(a - 52, b - 92, 104, 8); x.fillStyle = '#cd8e5e'; x.beginPath(); x.moveTo(a - 48, b - 98); x.lineTo(a + 48, b - 98); x.lineTo(a + 46, b - 74); x.lineTo(a + 24, b - 74); x.lineTo(a + 30, b - 26); x.lineTo(a - 30, b - 26); x.lineTo(a - 24, b - 74); x.lineTo(a - 46, b - 74); x.fill(); x.fillStyle = '#eddcbb'; oval(x, a, b - 116, 19, 20, 0); x.fillStyle = '#debc78'; x.beginPath(); x.moveTo(a - 44, b - 122); x.lineTo(a, b - 164); x.lineTo(a + 44, b - 122); x.fill(); }
    }),
    glow: () => paint(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
  };

  /* ---------- bahan ---------- */
  const std = o => new T.MeshStandardMaterial({ roughness: .78, metalness: 0, ...o });
  const datar = c => new T.Color(c).multiplyScalar(.9), flatM = c => new T.MeshLambertMaterial({ color: datar(c) }); // bidang mendatar menerima cahaya sedikit lebih, jadi warnanya diimbangi. Lambert: tampil sama, kerja GPU jauh lebih ringan

  const pbr = o => BK.bahan.pbr(o), rata = (c, k = .88) => new T.Color(c).multiplyScalar(k); // bahan PBR ada di bahan.js

  /* ---------- meja, lantai, properti ---------- */
  const petak = (h, r, j = h) => { const s = new T.Shape(); s.moveTo(-h + r, -j); s.lineTo(h - r, -j); s.absarc(h - r, -j + r, r, -Math.PI / 2, 0); s.lineTo(h, j - r); s.absarc(h - r, j - r, r, 0, Math.PI / 2); s.lineTo(-h + r, j); s.absarc(-h + r, j - r, r, Math.PI / 2, Math.PI); s.lineTo(-h, -j + r); s.absarc(-h + r, -j + r, r, Math.PI, Math.PI * 1.5); return s; }; // kotak bersudut bulat
  const bingkai = (h, r, t, j = h) => { const s = petak(h, r, j); s.holes.push(petak(h - t, r - t, j - t)); return new T.ShapeGeometry(s, 10).rotateX(-Math.PI / 2); };
  const MOTIF = { // corak karpet, dilihat terus selama bermain
    langitMalam: add => { add(bingkai(2.12, .24, .02), '#7d6fbf'); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const [d, r] of [[0, .075], [.2, .045], [.36, .03]]) { add(new T.CircleGeometry(r, 4).rotateX(-Math.PI / 2).translate(a * (1.86 - d), 0, b * 1.86), '#f8c451'); if (d) add(new T.CircleGeometry(r, 4).rotateX(-Math.PI / 2).translate(a * 1.86, 0, b * (1.86 - d)), '#f8c451'); } },
    langitPantai: add => { for (let k = -4; k <= 4; k++) add(new T.PlaneGeometry(.25, 4.48).rotateX(-Math.PI / 2).translate(k * .5, 0, 0), '#c2deeb'); },
    langitKolase: add => { // bintang bergerigi dari kertas, putih di bawah merah, dan titik cetak di sudut
      const bintang = (r, k, y) => { const s = new T.Shape(), n = 22; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, d = i % 2 ? r * .74 : r * (1 + .16 * Math.sin(i * 7.3)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } add(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), k, y); }; bintang(2.0, '#f5f0f1', 0); bintang(1.84, '#d8183f', .001);
      const titik = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 6 - i; j++) { const s = new T.Shape(); s.absarc(a * (2.16 - i * .13), b * (2.16 - j * .13), .046 - (i + j) * .0065, 0, TAU); titik.push(s); } add(new T.ShapeGeometry(titik, 5).rotateX(-Math.PI / 2), '#d8183f', .002);
      const cipratan = []; for (const [cx, cz, k] of [[3.35, -.6, 1], [-3.5, 1.9, .8], [3.1, 3.0, .7], [-1.7, -3.3, .75], [3.9, -2.9, .9]]) { // tinta terpercik: noda berlidah runcing, lalu titik kecil yang makin jauh makin halus
        const s = new T.Shape(), n = 26; for (let i = 0; i < n; i++) { const a = i * TAU / n, d = (i % 2 ? .13 : .19 + .26 * Math.abs(Math.sin(i * 2.7 + cx)) ** 3) * k; s[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * d, -cz + Math.sin(a) * d * .85); } cipratan.push(s);
        for (let i = 0; i < 22; i++) { const u = (i * .618 + cz) % 1, a = i * 2.4 + cx, d = (.3 + Math.abs(u) * .62) * k, t = new T.Shape(); t.absarc(cx + Math.cos(a) * d, -cz + Math.sin(a) * d * .8, (.036 - .03 * Math.abs(u)) * k * (1 + i % 3 * .4), 0, TAU); cipratan.push(t); }
      } add(new T.ShapeGeometry(cipratan, 6).rotateX(-Math.PI / 2), '#1b1a20', -.03); // cipratan tinta di lantai
    },
    langitSawah: add => { add(bingkai(2.14, .22, .11), '#d2bb8a'); add(bingkai(1.94, .16, .03), '#93744a'); },
  };
  const wadah = () => { const g = new T.Group(); return [g, (geo, m, y) => { const o = new T.Mesh(geo, m); o.position.y = y; o.receiveShadow = true; g.add(o); return o; }]; }, lempeng = (h, r, d, b, j) => new T.ExtrudeGeometry(petak(h, r, j), { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 10 }).rotateX(-Math.PI / 2);
  function ground(mat, t) {
    const [g, add] = wadah();
    g.userData.lantai = add(new T.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), pbr({ color: rata(t.lantai, .92), ...t.lantaiB }), FLOOR); add(lempeng(2.5, .5, .012, .018), pbr({ color: rata(t.karpet), kasar: [.7, 1], envMapIntensity: .4, ...t.karpetB }), FLOOR + .012); add(bingkai(2.3, .36, .05), pbr({ jenis: 'kain', skala: 1.2, kuat: .5, nada: .5, kasar: [.7, 1], color: rata(t.garis) }), FLOOR + .0435); MOTIF[t.langit]?.((geo, c, y = 0) => add(geo, flatM(c), FLOOR + .0432 + y));
    return g;
  }
  function meja(mat, t, dz = 0) { // dz: tambahan setengah panjang untuk meja 5-6 pemain
    const [g, add] = wadah(), j = 1.02 + dz;
    add(lempeng(1.02, .16, .062, .045, j), pbr({ jenis: 'kayu', tiga: true, putar: true, skala: .9, kuat: .7, nada: 1.1, kasar: [.18, .62], color: rata(t.kayu, .95) }), -.119).castShadow = true;
    const kaki = new T.Mesh(weld(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => dye(put(tube(.085, .062, .5, 18), [a * .84, -.38, b * (.84 + dz)]), t.kayu2)), ...[0, 1, 2, 3].map(k => dye(put(rbox(k % 2 ? 1.62 + dz * 2 : 1.62, .1, .05, .02), [0, -.17, k % 2 ? .84 : .84 + dz]).rotateY(k * Math.PI / 2), t.kayu2))), mat.kayu); kaki.castShadow = true; g.add(kaki);
    add(new T.ShapeGeometry(petak(.94, .1, .94 + dz), 10).rotateX(-Math.PI / 2), pbr({ jenis: 'kain', skala: 1.5, kuat: .6, nada: .75, kasar: [.75, 1], color: rata(t.taplak), envMapIntensity: .35 }), -.0055); add(bingkai(.885, .07, .014, .885 + dz), flatM(t.tepi), -.0035);
    return g;
  }
  const pijar = (c, k) => new T.Color(c).multiplyScalar(k); // lebih terang dari putih: efek.js membuatnya berpendar
  function lampion(mat, k, c) { // menyala sendiri, dengan kolam cahaya di lantai
    const o = new T.Group(), rusuk = (a, b) => 1 - .16 * Math.abs(Math.sin(Math.atan2(b, a) * 6)), badan = new T.Mesh(dye(put(ball(.34, 36, 18), [0, .5, 0], [0, 0, 0], [1, .92, 1]), (a, y, b) => mix(c, '#fff0b0', rusuk(a, b) + y * .1 - .62)), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: pijar('#fff', 1.3) }));
    const besi = new T.Mesh(weld(dye(put(tube(.15, .17, .08, 24), [0, .06, 0]), '#493224'), dye(put(tube(.15, .15, .07, 24), [0, .83, 0]), '#493224'), dye(put(ring(.1, .014, Math.PI, 16, 8), [0, .86, 0]), '#f8c451')), mat.liat); besi.castShadow = true;
    const cahaya = o => ({ map: mat.glow, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false }), sinar = new T.Sprite(new T.SpriteMaterial(cahaya(.55))), kolam = new T.Mesh(new T.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial(cahaya(.5))); sinar.scale.setScalar(1.9); sinar.position.y = .5; kolam.position.y = .05; kolam.renderOrder = 2;
    o.add(badan, besi, sinar, kolam); o.scale.setScalar(k); o.userData.terang = x => { sinar.material.opacity = .55 + x * .4; sinar.scale.setScalar(1.9 + x * 1.5); kolam.material.opacity = .5 + x * .45; }; return o;
  }
  function hut(mat, t, tex) { // tiang, pagar, atap, lampu, dan langit (tex: tiga lukisan dari lukis). Mengikuti arah pandang.
    const g = new T.Group(), s = [], K = t.tiang, B = t.pagar;
    for (const x of [-2.75, 2.75]) s.push(dye(put(tube(.1, .1, 3.6, 20), [x, FLOOR + 1.8, -2.7]), K), dye(put(tube(.17, .19, .14, 24), [x, FLOOR + .07, -2.7]), PUTIH));
    for (const y of [.5, .92]) s.push(dye(put(pill(.05, 5.3, 12), [0, FLOOR + y, -2.7], [0, 0, Math.PI / 2]), B));
    for (let k = -8; k <= 8; k++) s.push(dye(put(pill(.036, .5, 10), [k * .31, FLOOR + .48, -2.7]), B));
    const top = [dye(put(rbox(6.6, .2, .2, .06), [0, 2.72, -2.7]), t.kayu2)];
    for (let k = 0; k < 9; k++) top.push(dye(put(rbox(7.4, .08, .5, .035), [0, 2.8 + k * .13, -2.9 + k * .42], [-.3, 0, 0]), t.atap[k % 2]));
    for (let k = -3; k <= 3; k++) top.push(dye(put(rbox(.1, .1, 4.2, .04), [k * 1.05, 3.2, -1.2], [-.3, 0, 0]), t.kayu2));
    const m = new T.Mesh(weld(s), mat.kayu), roof = new T.Mesh(weld(top), mat.kayu); m.receiveShadow = true; g.add(m, roof);
    let untai = null; const lamp = new T.Group(); lamp.add(new T.Mesh(weld(dye(put(tube(.008, .008, 1.6, 6), [0, 1.0, 0]), '#795c47'), dye(lathe([[0, .16], [.05, .15], [.29, -.004], [.31, -.01], [.3, .01], [.05, .17], [.03, .2]].reverse(), 34), (x, y, z) => (y > .02 || Math.hypot(x, z) > .285 ? t.lampu : PUTIH))), mat.liat));
    const bulb = new T.Mesh(ball(.062, 16, 12), new T.MeshBasicMaterial({ color: pijar('#ffe9b0', 3) })); bulb.position.y = -.02; lamp.add(bulb);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: mat.glow, color: t.halo[0], transparent: true, opacity: t.halo[1], blending: T.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(1.1); halo.position.y = -.03; lamp.add(halo);
    lamp.position.set(0, 1.62, -.5); g.add(lamp);
    // Dari mata pemain: langit dan pemandangan melingkari meja, atapnya utuh sampai ke belakang, dan sudut belakang bertiang. Lebar lukisannya sama dengan versi lurusnya.
    const keliling = new T.Group(), lengkung = (t, w, h, y, r, cermin) => {
      const n = 96, geo = new T.CylinderGeometry(r, r, h, n, 1, true), U = geo.attributes.uv; for (let i = 0; i < U.count; i++) { let u = .5 + ((U.getX(i) * TAU) - Math.PI) * r / w; if (cermin) { u = Math.abs(u % 2); if (u > 1) u = 2 - u; } else u = Math.min(.996, Math.max(.004, u)); U.setX(i, 1 - u); }
      const o = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, transparent: !!cermin, depthWrite: !cermin, side: T.BackSide, fog: false, toneMapped: false })); o.position.y = y; keliling.add(o); return o;
    };
    lengkung(tex[0], 44, 22, 4.6, 17, false); lengkung(tex[1], 36, 11.2, 2.1, 14.5, true).renderOrder = 1; lengkung(tex[2], 26, 8.1, 1.62, 10.5, true).renderOrder = 2;
    { const q = []; for (const x of [-2.75, 2.75]) q.push(dye(put(tube(.1, .1, 3.6, 20), [x, FLOOR + 1.8, 2.9]), K), dye(put(tube(.17, .19, .14, 24), [x, FLOOR + .07, 2.9]), PUTIH), dye(put(rbox(.18, .18, 6, .06), [x, 2.6, .1]), t.kayu2)); q.push(dye(put(rbox(6.6, .2, .2, .06), [0, 2.72, 2.9]), t.kayu2));
      for (let k = 0; k < 9; k++) q.push(dye(put(rbox(7.4, .08, .5, .035), [0, 2.8 + k * .13, 3.6 - k * .42], [.3, 0, 0]), t.atap[k % 2])); for (let k = -3; k <= 3; k++) q.push(dye(put(rbox(.1, .1, 3.6, .04), [k * 1.05, 3.2, 1.95], [.3, 0, 0]), t.kayu2)); keliling.add(new T.Mesh(weld(q), mat.kayu)); }
    const lurus = []; const sheet = (t, w, h, y, z, tr) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: tr, depthWrite: !tr, fog: false, toneMapped: false })); o.position.set(0, y, z); g.add(o); lurus.push(o); return o; };
    sheet(tex[0], 44, 22, 4.6, -17, false); sheet(tex[1], 36, 11.2, 2.1, -14.5, true).renderOrder = 1; sheet(tex[2], 26, 8.1, 1.62, -10.5, true).renderOrder = 2;
    if (t.langit === 'langitMalam') { // untaian lampu pesta di antara tiang
      const w = ['#fdcd68', '#fbedcd', '#f1af64', '#f9da98', '#fbbe61'], q = [], m2 = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: pijar('#fff', 2.6) });
      for (const [y0, d, z] of [[2.45, .62, -2.62], [2.6, .95, -2.2]]) for (let k = 0; k <= 16; k++) { const u = k / 8 - 1, y = y0 - d * (1 - u * u), x = u * 2.75; q.push(dye(put(ball(.062, 12, 8), [x, y - .07, z]), w[(k + (z < -2.5 ? 0 : 2)) % 5])); if (k < 16) { const v = (k + 1) / 8 - 1, y2 = y0 - d * (1 - v * v), L = Math.hypot(.344, y2 - y); q.push(dye(put(tube(.009, .009, L, 5), [(x + v * 2.75) / 2, (y + y2) / 2, z], [0, 0, Math.atan2(y2 - y, .344) + Math.PI / 2]), '#211749')); } }
      untai = new T.Mesh(weld(q), m2); g.add(untai);
    }
    // tepi lantai di seberang meja: tetap terlihat saat kamera melihat dari atas
    const angin = [], nyala = [], tepian = new T.Group(), hampar = (geo, c, y) => { const o = new T.Mesh(geo, flatM(c)); o.position.y = FLOOR + y; o.receiveShadow = true; tepian.add(o); return o; };
    const pita = (z, tebal, ampl, lebar = 15) => { const p = new T.Shape(); p.moveTo(-lebar, z); for (let k = 0; k <= 60; k++) { const x = -lebar + k * lebar / 30; p.lineTo(x, z + Math.sin(x * 1.5) * ampl + Math.sin(x * .6 + 1) * ampl); } p.lineTo(lebar, z + tebal); p.lineTo(-lebar, z + tebal); return new T.ShapeGeometry(p, 1).rotateX(-Math.PI / 2); };
    if (t.langit === 'langitPantai') { hampar(pita(3.42, .3, .1), '#ffffff', .022); hampar(pita(3.62, .5, .1), '#b6e0e8', .024); tepian.children.forEach((o, k) => { o.userData.ombak = k; }); }
    if (t.langit === 'langitMalam') for (const [x, z, k, c] of [[-1.15, -3.25, .72, '#f7c066'], [.95, -3.05, .6, '#f6dba1'], [2.75, -3.7, .95, '#f4a761'], [-3.3, -3.9, .9, '#f2d492'], [-.1, -4.7, .85, '#f7c066'], [1.7, -5.4, .8, '#f6dba1'], [-2.0, -5.7, .8, '#f4a761']]) { const o = lampion(mat, k, c); o.position.set(x, FLOOR, z); tepian.add(o); nyala.push(o); }
    if (t.langit === 'langitSawah') {
            const n = 50, helai = weld([0, 1, 2, 3, 4].map(i => dye(ball(1, 5, 6).scale(.03, .24, .018).translate(0, .22, 0).rotateX(.32).rotateY(i * 1.26), (x, y) => (y > .3 ? '#eacf83' : '#528451')))), m4 = new T.Matrix4(); // tiga petak padi, condongnya bergantian seperti kena angin
      for (let j = 0; j < 3; j++) { const padi = new T.InstancedMesh(helai, mat.liat, n); for (let i = 0; i < n; i++) { const k = i * 3 + j, b = k % 5, x = -6.6 + Math.floor(k / 5) * .455 + (b % 2) * .2; m4.makeScale(1, .9 + (k * .37 % 1) * .4, 1).setPosition(x, 0, -3.55 - b * .62); padi.setMatrixAt(i, m4); } padi.castShadow = true; padi.frustumCulled = padi.matrixAutoUpdate = false; padi.userData.angin = j; tepian.add(padi); angin.push(padi); }
    }
    const hias = BK.world.gerak(mat, t), luar = BK.world.sekitar(mat, t); tepian.add(hias.root, luar.root); keliling.add(luar.jauh); g.add(keliling); return { root: g, keliling, lurus, air: luar.air, lamp, halo, roof, tepian, hias, angin, nyala, untai };
  }
  function bottle(mat) { // botol kecap untuk mengundi
    const b = new T.Mesh(weld(put(dye(lathe([[0, -.42], [.1, -.42], [.112, -.39], [.112, -.331], [.1135, -.33], [.1135, -.301], [.1135, -.3], [.1135, -.091], [.1135, -.09], [.1135, -.061], [.112, -.06], [.112, -.02], [.1, .06], [.045, .17], [.04, .3], [.05, .3], [.05, .335], [.032, .34], [0, .34]], 26), (x, y) => (y > .295 ? '#ae593a' : y > -.33 && y < -.06 ? (y >= -.3 && y <= -.0905 ? MADU : '#ae593a') : '#2d1208')), [0, .112, 0], [Math.PI / 2, 0, 0])), mat.gloss);
    b.castShadow = true; return b;
  }

  /* ---------- barang untuk dilempar: donat, sandal, bunga, mangkok mie, segelas air ---------- */
  function barang(mat) {
    const donat = [dye(ring(.1, .062, TAU, 30, 14), '#e9a05c'), dye(put(ring(.1, .064, TAU, 30, 14), [0, 0, .014], [0, 0, 0], [1, 1, .88]), '#f3a7b4'), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = .1 + (i % 3 - 1) * .026; return dye(put(pill(.0085, .02, 6), [Math.cos(a) * r, Math.sin(a) * r, .066 - Math.abs(i % 3 - 1) * .008], [0, 0, a * 3]), [MADU, PUTIH, '#8fcbff', '#c3393b'][i % 4]); })];
    const tapak = (k, y, w) => dye(put(ball(1, 26, 14), [0, 0, y], [0, 0, 0], [.092 * k, .19 * k, .02]), w), tali = s => dye(put(pill(.015, .135, 8), [s * .04, .036, .034], [.12, 0, s * .54]), '#2f7fd1');
    const sandal = [tapak(1, -.012, '#2f7fd1'), tapak(.96, .006, '#fffdf8'), tali(1), tali(-1), dye(put(ball(.02, 10, 8), [0, .1, .024]), '#2f7fd1')];
    const bunga = [...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU; return dye(put(ball(1, 16, 10), [Math.cos(a) * .082, .06 + Math.sin(a) * .082, 0], [0, 0, a], [.062, .044, .024]), '#f58aa6'); }), dye(put(ball(1, 16, 10), [0, .06, .012], [0, 0, 0], [.044, .044, .03]), MADU), dye(put(pill(.011, .17, 6), [0, -.12, -.01]), '#4f8553'), dye(put(ball(1, 12, 8), [.045, -.1, -.01], [0, 0, .6], [.05, .02, .01]), '#5c996d')];
    const mangkok = () => [dye(lathe([[0, -.1], [.07, -.1], [.075, -.085], [.13, -.045], [.168, .03], [.176, .07], [.166, .072], [.155, .03], [.11, -.03], [0, -.05]], 36), (x, y) => (y > .055 || (y > -.03 && y < .012) ? '#fff6e6' : '#d0392f'))], ulir = (r, y, n, c, a = 0) => dye(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const u = a + i / 24 * TAU; return new T.Vector3(Math.cos(u) * r, y + Math.sin(u * n) * .012, Math.sin(u) * r); }), true), 60, .0125, 6), c);
    const mie = [...mangkok(), dye(put(ball(1, 26, 10), [0, .035, 0], [0, 0, 0], [.152, .034, .152]), '#e8a53c'), ulir(.128, .062, 5, '#fbdc8e'), ulir(.098, .076, 4, '#f6c667', 1), ulir(.066, .084, 3, '#fbdc8e', 2), ulir(.034, .09, 2, '#f6c667'), dye(put(ball(1, 16, 10), [-.06, .088, .06], [.3, 0, 0], [.05, .022, .042]), '#fffdf8'), dye(put(ball(1, 12, 8), [-.06, .104, .066], [0, 0, 0], [.021, .012, .02]), '#f59a2c'), ...[[.05, .07], [.08, .02], [.02, .1], [.07, -.05]].map(([x, z]) => dye(put(ring(.014, .006, TAU, 12, 6), [x, .1, z], [1.4, 0, 0]), '#5c996d')), ...[-.016, .016].map(x => dye(put(tube(.006, .008, .36, 8), [.09 + x, .17, -.07], [-.35, 0, -.55]), '#8a4b2a'))];
    const juntai = Array.from({ length: 15 }, (_, i) => { const a = i / 15 * TAU + .2, r = .135 + (i % 3) * .016, p = .1 + (i * 7 % 5) * .03, g = [0, .33, .66, 1].map((k, j) => new T.Vector3(Math.cos(a) * (r + k * .035) + (j % 2 ? .014 : -.014), -.045 - k * p, Math.sin(a) * (r + k * .035))); return dye(new T.TubeGeometry(new T.CatmullRomCurve3(g), 12, .0135, 6), i % 2 ? '#fbdc8e' : '#f6c667'); });
    const tumpah = [...mangkok().map(g => put(g, [0, 0, 0], [Math.PI, 0, 0])), ...juntai, dye(put(ball(1, 26, 10), [0, -.05, 0], [0, 0, 0], [.16, .03, .16]), '#f6c667')];
    const air = [dye(put(tube(.082, .064, .15, 26), [0, -.03, 0]), '#4fb0e6'), dye(put(tube(.0825, .082, .008, 26), [0, .047, 0]), '#a9ddf7')], kaca = new T.Mesh(lathe([[0, -.125], [.07, -.125], [.074, -.115], [.1, .125], [.094, .127], [.069, -.106], [0, -.108]], 30), std({ color: '#e6f6ff', transparent: true, opacity: .42, roughness: .08, envMapIntensity: 1.6, depthWrite: false }));
    const tetes = c => dye(ball(1, 10, 8), c), R = [donat, sandal, bunga, mie, air].map(g => new T.Mesh(weld(...g), mat.liat)); R[4].add(kaca); R.tumpah = new T.Mesh(weld(...tumpah), mat.liat); R.tetes = { 3: tetes('#f0b04a'), 4: tetes('#6cc3f2') };
    for (const m of [...R, R.tumpah]) { m.castShadow = true; m.visible = false; } return R;
  }

  /* ---------- kartu ---------- */
  const DECK = ['back', 'blank', ...'SHCD'.split('').flatMap(s => ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map(r => r + s))];
  function cards() {
    const W = 204, H = 290, S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); x.fillStyle = '#fffdf8'; x.fillRect(0, 0, S, S);
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const spot = c => { const k = DECK.indexOf(c); return [(k % 10) * W + 2, Math.floor(k / 10) * H + 3]; };
    const gambar = async c => { const f = await BK.art.gambar(c); return (g = x, [a, b] = spot(c)) => f(g, a, b); };
    const load = async list => { for (let i = 0; i < list.length; i += 6) { for (const f of await Promise.all(list.slice(i, i + 6).map(gambar))) f(); await new Promise(r => setTimeout(r)); } map.needsUpdate = true; };
    const punggung = async R => { // punggung kartu ikut latar: hanya petaknya yang dikirim ke GPU, bukan seluruh lembar
      const f = await gambar('back'), [a, b] = spot('back'), k = document.createElement('canvas'); k.width = 200; k.height = 284; f(k.getContext('2d'), [0, 0]); const t = new T.CanvasTexture(k); t.colorSpace = map.colorSpace;
      return () => { f(); R.copyTextureToTexture(t, map, null, new T.Vector2(a, S - b - 284)); t.dispose(); };
    };
    const rim2 = []; const r = .085, cx = .5 - r, cy = .71 - r; for (const [sx, sy, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const a = (q + i / 5) * Math.PI / 2; rim2.push([sx * cx + Math.cos(a) * r, sy * cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const n = rim2.length, cache = {}, THICK = .0047;
    function geo(front, back = 'back') {
      const id = front + back; if (cache[id]) return cache[id];
      const P = [], N = [], U = [], I = [], uv = (c, u, v) => { const [a, b] = spot(c); U.push((a + u * 200) / S, 1 - (b + (1 - v) * 284) / S); };
      for (const [side, c] of [[1, front], [-1, back]]) { const o = P.length / 3; P.push(0, 0, side * THICK); N.push(0, 0, side); uv(c, .5, .5); for (const [a, b] of rim2) { P.push(a, b, side * THICK); N.push(0, 0, side); uv(c, side * a + .5, b / 1.42 + .5); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; side > 0 ? I.push(o, o + 1 + i, o + 1 + j) : I.push(o, o + 1 + j, o + 1 + i); } }
      const o = P.length / 3; for (const [a, b, p, q] of rim2) for (const s of [1, -1]) { P.push(a, b, s * THICK); N.push(p, q, 0); uv('blank', .5, .5); } for (let i = 0; i < n; i++) { const a = o + i * 2, b = o + ((i + 1) % n) * 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return cache[id] = g;
    }
    return { map, load, punggung, geo, mat: std({ map, roughness: .52, envMapIntensity: .55 }), DECK };
  }

  BK.world = { pijar, pbr: o => pbr(o), rata, FLOOR, TAU, T, SUASANA, lukis: n => TEX[n](), ground, meja, lampion, hut, bottle, barang, cards, put, dye, weld, rbox, ball, ring, tube, pill, lathe, mix, paint, std, PUTIH, MADU, DAUN, INK, // props dan cat ada di hiasan.js, person di tokoh.js
    mats() { const glow = TEX.glow(); return { glow, liat: std({ vertexColors: true, roughness: .62, envMapIntensity: .8 }), // satu bahan untuk hampir semuanya
      gloss: std({ vertexColors: true, roughness: .18, envMapIntensity: 1.5 }),
      kayu: pbr({ jenis: 'kayu', tiga: true, vertexColors: true, skala: 1.3, kuat: .8, nada: 1, kasar: [.35, .85] }), batu: pbr({ jenis: 'liat', tiga: true, vertexColors: true, skala: 1.1, kuat: 1.6, nada: 1.3, kasar: [.6, 1] }), kain: pbr({ jenis: 'kain', tiga: true, vertexColors: true, skala: 1.6, kuat: .7, nada: .7, kasar: [.7, 1], side: T.DoubleSide }), anyam: pbr({ jenis: 'anyam', tiga: true, vertexColors: true, skala: 1.5, kuat: 1, nada: .8, kasar: [.6, 1] }), nyala: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: pijar('#fff', 2.3) }) }; } };
})(self);
