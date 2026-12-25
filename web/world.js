// Bahan diorama SELOGO: langit, bentuk, meja, dan benda-benda di sekitarnya. Karakter ada di tokoh.js. Semuanya dibuat dari kode.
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

  // Warna dunia: polos dan cerah. Karakternya yang jadi pusat perhatian, jadi lantai dan karpet tidak bermotif.
  const WARNA = { lantai: '#ff9c74', karpet: '#ffe8d2', garis: '#ffc296', kayu: '#f5b478', kayu2: '#eaa165', taplak: '#15909b', tepi: '#4fb4bb', putih: '#fffdf8', daun: '#4fc283', daun2: '#3aa86d' };
  const dasar = (x, w, h) => { x.fillStyle = 'rgba(255,180,150,.012)'; x.fillRect(0, 0, w, h); }; // piksel tembus pandang ikut berwarna, jadi tepinya tidak bergaris gelap
  const TEX = {
    sky: () => paint(1024, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); for (const [o, c] of [[0, '#ff9f7c'], [.35, '#ffb98f'], [.62, '#ffd3a6'], [.8, '#ffe6c4'], [1, '#fff0d8']]) g.addColorStop(o, c); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,248,226,.55)'; oval(x, 512, 305, 122, 122, 0); x.fillStyle = '#fff8e4'; oval(x, 512, 305, 84, 84, 0);
      const awan = (cx, cy, l, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(cx - l / 2, cy, l, 22, 11); x.roundRect(cx - l * .3, cy - 14, l * .5, 26, 13); x.fill(); };
      awan(190, 175, 190, '#ffcfae'); awan(850, 130, 210, '#ffc4a0'); awan(700, 225, 150, '#ffe0c4'); awan(330, 250, 130, '#ffe3c8'); awan(60, 260, 160, '#ffd9b8'); awan(970, 262, 150, '#ffdcbc');
    }),
    hills: () => paint(1024, 320, (x, w, h) => {
      dasar(x, w, h); const bukit = (c, f) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, f(i)); x.lineTo(w, h); x.fill(); };
      bukit('#ffbd97', i => 190 - 118 * Math.exp(-(((i - 280) / 135) ** 2)) - 62 * Math.exp(-(((i - 830) / 170) ** 2))); bukit('#fba985', i => 214 - 34 * Math.sin(i / 165 + 1) - 10 * Math.sin(i / 60));
    }),
    kampung: () => paint(2048, 640, (x, w, h) => {
      dasar(x, w, h); const palem = (px, py, H, lean, c, k = 1) => { x.strokeStyle = x.fillStyle = c; x.lineCap = 'round'; x.lineWidth = 20 * k; const tx = px + lean, ty = py - H; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + lean * .1, py - H * .6, tx, ty); x.stroke(); for (let i = 0; i < 7; i++) { const a = -Math.PI * (i / 6) * 1.16 + .25; x.save(); x.translate(tx, ty); x.rotate(a); x.beginPath(); x.moveTo(0, -5); x.quadraticCurveTo(70 * k, -44 * k, 150 * k, 26 * k); x.quadraticCurveTo(70 * k, 4 * k, 0, 9); x.fill(); x.restore(); } };
      const rumah = (px, py, W, H, c, lit) => { x.fillStyle = c; x.beginPath(); x.roundRect(px + W * .12, py - H * .52, W * .76, H * .6, 10); x.fill(); x.beginPath(); x.moveTo(px - 4, py - H * .46); x.quadraticCurveTo(px + W * .16, py - H * .56, px + W * .27, py - H * .94); x.quadraticCurveTo(px + W * .29, py - H, px + W * .36, py - H); x.lineTo(px + W * .64, py - H); x.quadraticCurveTo(px + W * .71, py - H, px + W * .73, py - H * .94); x.quadraticCurveTo(px + W * .84, py - H * .56, px + W + 4, py - H * .46); x.quadraticCurveTo(px + W / 2, py - H * .38, px - 4, py - H * .46); x.fill(); x.fillStyle = '#ffe9a8'; for (const u of lit) { x.beginPath(); x.roundRect(px + W * u, py - H * .34, W * .1, H * .19, 8); x.fill(); } };
      palem(230, 560, 330, 60, '#f3957a', .9); palem(1840, 560, 390, -80, '#f3957a'); palem(1180, 560, 250, 40, '#f59d82', .7);
      rumah(330, 560, 330, 210, '#ee8a6e', [.24, .44]); rumah(1430, 560, 380, 240, '#ee8a6e', [.3, .6]); rumah(960, 560, 230, 150, '#f29479', [.42]);
      palem(70, 600, 470, 90, '#e67a5f', 1.1); palem(1980, 600, 420, -60, '#e67a5f', 1.05);
      const semak = '#dd7059'; x.fillStyle = semak; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, 566 - 26 * Math.abs(Math.sin(i / 96))); x.lineTo(w, h); x.fill();
    }),
    glow: () => paint(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
  };

  /* ---------- bahan ---------- */
  const std = o => new T.MeshStandardMaterial({ roughness: .78, metalness: 0, ...o });
  const datar = c => new T.Color(c).multiplyScalar(.9), flatM = c => new T.MeshLambertMaterial({ color: datar(c) }); // bidang mendatar menerima cahaya sedikit lebih, jadi warnanya diimbangi. Lambert: tampil sama, kerja GPU jauh lebih ringan

  /* ---------- meja, lantai, properti ---------- */
  const petak = (h, r) => { const s = new T.Shape(); s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(h, h - r); s.absarc(h - r, h - r, r, 0, Math.PI / 2); s.lineTo(-h + r, h); s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-h, -h + r); s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5); return s; }; // kotak bersudut bulat
  const bingkai = (h, r, t) => { const s = petak(h, r); s.holes.push(petak(h - t, r - t)); return new T.ShapeGeometry(s, 10).rotateX(-Math.PI / 2); };
  function ground(mat) {
    const g = new T.Group(), add = (geo, m, y) => { const o = new T.Mesh(geo, m); o.position.y = y; o.receiveShadow = true; g.add(o); return o; }, lempeng = (h, r, d, b) => new T.ExtrudeGeometry(petak(h, r), { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 10 }).rotateX(-Math.PI / 2);
    add(new T.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), flatM(WARNA.lantai), FLOOR); add(lempeng(2.5, .5, .012, .018), flatM(WARNA.karpet), FLOOR + .012); add(bingkai(2.3, .36, .05), flatM(WARNA.garis), FLOOR + .0435);
    add(lempeng(1.02, .16, .062, .045), std({ color: datar(WARNA.kayu), roughness: .55 }), -.119).castShadow = true;
    const kaki = new T.Mesh(weld(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => dye(put(tube(.085, .062, .5, 18), [a * .84, -.38, b * .84]), WARNA.kayu2)), ...[0, 1, 2, 3].map(k => dye(put(rbox(1.62, .1, .05, .02), [0, -.17, .84]).rotateY(k * Math.PI / 2), WARNA.kayu2))), mat.liat); kaki.castShadow = true; g.add(kaki);
    add(new T.ShapeGeometry(petak(.94, .1), 10).rotateX(-Math.PI / 2), flatM(WARNA.taplak), -.0055); add(bingkai(.885, .07, .014), flatM(WARNA.tepi), -.0035);
    return g;
  }
  function props(mat) { // cangkir, donat, dan tanaman: bentuk sederhana, warna polos
    const g = new T.Group(), solid = [], P = WARNA.putih;
    const cangkir = (x, z, c, a) => solid.push(...[put(dye(lathe([[0, .012], [.074, .012], [.094, .03], [.1, .07], [.1, .17], [.095, .178], [.087, .172], [.085, .06], [0, .05]], 28), c), [0, 0, 0]), dye(put(new T.CircleGeometry(.086, 24).rotateX(-Math.PI / 2), [0, .148, 0]), '#7a4426'), dye(put(ring(.048, .016, TAU, 20, 8), [.112, .098, 0], [0, 0, 0], [.95, 1.1, 1]), c), dye(lathe([[0, .002], [.12, .004], [.158, .022], [.16, .03], [.12, .016], [0, .014]], 28), P)].map(q => put(q, [x, 0, z], [0, a, 0])));
    cangkir(-.7, -.7, '#4a5ef2', 2.4); cangkir(.72, .7, '#ffd530', -.6);
    solid.push(put(dye(lathe([[0, .01], [.13, .012], [.2, .036], [.206, .046], [.13, .026], [0, .024]], 32), P), [.7, 0, -.7])); // piring donat
    [[.635, .062, -.73, '#ff8fb6', 0], [.775, .062, -.735, '#8fcbff', 1], [.7, .062, -.615, '#fffdf8', 2]].forEach(([x, y, z, c, k]) => solid.push(dye(put(ring(.042, .029, TAU, 22, 10), [x, y, z], [Math.PI / 2, 0, 0]), '#e9a05c'), dye(put(ring(.042, .0295, TAU, 22, 10), [x, y + .008, z], [Math.PI / 2, 0, 0], [1, 1, .86]), c), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + k; return dye(put(pill(.0045, .012, 5), [x + Math.cos(a) * .042, y + .034, z + Math.sin(a) * .042], [Math.PI / 2, 0, a * 2]), ['#ffd530', '#4a5ef2', '#ff7a10'][i % 3]); })));
    const tanaman = (x, y, z, k, pot, n) => { const q = [dye(lathe([[0, 0], [.1, 0], [.115, .012], [.138, .15], [.146, .155], [.146, .19], [.128, .19], [.124, .165], [0, .165]], 28), pot)]; for (let i = 0; i < n; i++) { const a = i * 2.4, t = i / n, m = .95 - t * .8, L = .2 + (1 - t) * .09; q.push(dye(put(ball(1, 14, 10), [Math.sin(a) * Math.sin(m) * L * .92, .19 + Math.cos(m) * L, Math.cos(a) * Math.sin(m) * L * .92], [0, 0, 0], [.001, .001, .001]), '#fff')); q.pop(); const daun = ball(1, 16, 10).scale(.058, L * .62, .03).translate(0, L * .55, 0).rotateX(m).rotateY(a).translate(0, .17, 0); q.push(dye(daun, i % 2 ? WARNA.daun : WARNA.daun2)); } return q.map(o => o.scale(k, k, k).translate(x, y, z)); };
    solid.push(...tanaman(-.72, 0, .7, .62, '#ff8f5a', 9));
    const m = new T.Mesh(weld(solid), mat.liat); m.castShadow = m.receiveShadow = true; g.add(m);
    // tanaman besar dan radio di sudut karpet: disembunyikan kalau menghalangi pandangan
    const besar = new T.Mesh(weld(tanaman(0, 0, 0, 2.7, '#4a5ef2', 13)), mat.liat); besar.position.set(-2.15, FLOOR, -2.05);
    const radio = new T.Mesh(weld(dye(put(rbox(.66, .42, .24, .09, 4), [0, .23, 0]), '#ffd530'), dye(put(tube(.13, .13, .03, 28), [-.13, .23, .115], [Math.PI / 2, 0, 0]), P), dye(put(tube(.085, .085, .03, 24), [-.13, .23, .122], [Math.PI / 2, 0, 0]), '#ffb98c'), dye(put(rbox(.2, .07, .03, .014), [.15, .31, .112]), P), ...[.09, .21].map(x => dye(put(tube(.036, .036, .04, 18), [x, .17, .122], [Math.PI / 2, 0, 0]), '#ff7a10'))), mat.liat); radio.position.set(2.15, FLOOR, 2.15); radio.rotation.y = -2.45;
    for (const o of [besar, radio]) { o.castShadow = o.receiveShadow = true; g.add(o); } g.userData.big = [besar, radio];
    return g;
  }
  function cat(mat) { // si oyen
    const g = new T.Group(), O = '#f0903a', stripe = (f, k = .35) => (x, y, z) => (Math.sin(f(x, y, z)) > k ? '#c9621c' : O), mesh = x => { const o = new T.Mesh(x, mat.liat); o.castShadow = o.receiveShadow = true; return o; };
    g.add(mesh(weld(dye(put(ball(.3, 24, 16), [0, .2, 0], [0, 0, 0], [.95, .78, 1.35]), stripe((x, y, z) => z * 24)), dye(put(ball(.17, 14, 10), [0, .12, .26], [0, 0, 0], [1.1, .7, .8]), '#fff3dc'), ...[-1, 1].map(s => dye(put(ball(.06, 10, 8), [s * .1, .05, .42], [0, 0, 0], [1, .7, 1.3]), '#fff3dc')))));
    const head = new T.Group(); head.position.set(0, .36, .36); g.add(head);
    head.add(mesh(weld(dye(put(ball(.185, 20, 14), [0, 0, 0], [0, 0, 0], [1.08, .92, .92]), stripe((x, y) => x * 46 + (y < .05 ? 9 : 0), .5)), dye(put(ball(.085, 12, 8), [0, -.05, .13], [0, 0, 0], [1.2, .75, .7]), '#fff3dc'), dye(put(ball(.017, 8, 6), [0, -.018, .188]), '#e2563a'), ...[-1, 1].flatMap(s => [dye(put(new T.ConeGeometry(.066, .13, 4), [s * .115, .165, -.01], [0, .78, s * -.24]), O), dye(put(new T.ConeGeometry(.036, .08, 4), [s * .112, .158, .02], [.1, .78, s * -.24]), '#ffc0a0')]))));
    const eyes = new T.Group(); eyes.position.set(0, .03, 0); eyes.add(mesh(weld(...[-1, 1].map(s => dye(put(ball(.026, 10, 8), [s * .075, 0, .15], [0, 0, 0], [.8, 1.2, .6]), INK))))); head.add(eyes);
    const tail = []; let at = g; for (let k = 0; k < 6; k++) { const j = new T.Group(); j.position.set(0, k ? 0 : .12, k ? -.115 : -.36); j.add(mesh(dye(put(pill(.05 - k * .003, .1, 8), [0, 0, -.055], [Math.PI / 2, 0, 0]), k % 2 ? '#c9621c' : O))); at.add(j); at = j; tail.push(j); }
    g.position.set(2.0, FLOOR, -1.95); g.rotation.y = -.8; return { root: g, head, eyes, tail };
  }
  function hut(mat) { // tiang, pagar, atap, lampu, dan langit. Mengikuti arah pandang.
    const g = new T.Group(), s = [], K = WARNA.kayu, B = '#ffd68c';
    for (const x of [-2.75, 2.75]) s.push(dye(put(tube(.1, .1, 3.6, 20), [x, FLOOR + 1.8, -2.7]), K), dye(put(tube(.17, .19, .14, 24), [x, FLOOR + .07, -2.7]), WARNA.putih));
    for (const y of [.5, .92]) s.push(dye(put(pill(.05, 5.3, 12), [0, FLOOR + y, -2.7], [0, 0, Math.PI / 2]), B));
    for (let k = -8; k <= 8; k++) s.push(dye(put(pill(.036, .5, 10), [k * .31, FLOOR + .48, -2.7]), B));
    const top = [dye(put(rbox(6.6, .2, .2, .06), [0, 2.72, -2.7]), WARNA.kayu2)];
    for (let k = 0; k < 9; k++) top.push(dye(put(rbox(7.4, .08, .5, .035), [0, 2.8 + k * .13, -2.9 + k * .42], [-.3, 0, 0]), k % 2 ? '#e9775a' : '#f08667'));
    for (let k = -3; k <= 3; k++) top.push(dye(put(rbox(.1, .1, 4.2, .04), [k * 1.05, 3.2, -1.2], [-.3, 0, 0]), WARNA.kayu2));
    const m = new T.Mesh(weld(s), mat.liat), roof = new T.Mesh(weld(top), mat.liat); m.receiveShadow = true; g.add(m, roof);
    const lamp = new T.Group(); lamp.add(new T.Mesh(weld(dye(put(tube(.008, .008, 1.6, 6), [0, 1.0, 0]), '#8a5a3c'), dye(lathe([[0, .16], [.05, .15], [.29, -.004], [.31, -.01], [.3, .01], [.05, .17], [.03, .2]].reverse(), 34), (x, y, z) => (y > .02 || Math.hypot(x, z) > .285 ? '#4a5ef2' : WARNA.putih))), mat.liat));
    const bulb = new T.Mesh(ball(.062, 16, 12), new T.MeshBasicMaterial({ color: '#fff6d8' })); bulb.position.y = -.02; lamp.add(bulb);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: mat.glow, color: '#ffdf9a', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(1.1); halo.position.y = -.03; lamp.add(halo);
    lamp.position.set(0, 1.62, -.5); g.add(lamp);
    const sheet = (t, w, h, y, z, tr) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: tr, depthWrite: !tr, fog: false, toneMapped: false })); o.position.set(0, y, z); g.add(o); return o; };
    sheet(TEX.sky(), 44, 22, 4.6, -17, false); sheet(TEX.hills(), 36, 11.2, 2.1, -14.5, true).renderOrder = 1; sheet(TEX.kampung(), 26, 8.1, 1.62, -10.5, true).renderOrder = 2;
    return { root: g, lamp, roof };
  }
  function bottle(mat) { // botol kecap untuk mengundi
    const b = new T.Mesh(weld(put(dye(lathe([[0, -.42], [.1, -.42], [.112, -.39], [.112, -.331], [.1135, -.33], [.1135, -.301], [.1135, -.3], [.1135, -.091], [.1135, -.09], [.1135, -.061], [.112, -.06], [.112, -.02], [.1, .06], [.045, .17], [.04, .3], [.05, .3], [.05, .335], [.032, .34], [0, .34]], 26), (x, y) => (y > .295 ? '#d9432a' : y > -.33 && y < -.06 ? (y >= -.3 && y <= -.0905 ? '#ffc42e' : '#d9432a') : '#2d1208')), [0, .112, 0], [Math.PI / 2, 0, 0])), mat.gloss);
    b.castShadow = true; return b;
  }

  /* ---------- kartu ---------- */
  const DECK = ['back', 'blank', ...'SHCD'.split('').flatMap(s => ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map(r => r + s))];
  function cards() {
    const W = 204, H = 290, S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); x.fillStyle = '#fffdf8'; x.fillRect(0, 0, S, S);
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const spot = c => { const k = DECK.indexOf(c); return [(k % 10) * W + 2, Math.floor(k / 10) * H + 3]; };
    const load = async list => { for (let i = 0; i < list.length; i += 6) { await Promise.all(list.slice(i, i + 6).map(async c => { const im = new Image(200, 284); im.src = BK.art.cardURL(c); try { await im.decode(); } catch { await new Promise(r => { im.onload = r; im.onerror = r; setTimeout(r, 800); }); } const [a, b] = spot(c); x.drawImage(im, a, b, 200, 284); })); await new Promise(r => setTimeout(r)); } map.needsUpdate = true; };
    const rim2 = []; const r = .085, cx = .5 - r, cy = .71 - r; for (const [sx, sy, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const a = (q + i / 5) * Math.PI / 2; rim2.push([sx * cx + Math.cos(a) * r, sy * cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const n = rim2.length, cache = {}, THICK = .0047;
    function geo(front, back = 'back') {
      const id = front + back; if (cache[id]) return cache[id];
      const P = [], N = [], U = [], I = [], uv = (c, u, v) => { const [a, b] = spot(c); U.push((a + u * 200) / S, 1 - (b + (1 - v) * 284) / S); };
      for (const [side, c] of [[1, front], [-1, back]]) { const o = P.length / 3; P.push(0, 0, side * THICK); N.push(0, 0, side); uv(c, .5, .5); for (const [a, b] of rim2) { P.push(a, b, side * THICK); N.push(0, 0, side); uv(c, side * a + .5, b / 1.42 + .5); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; side > 0 ? I.push(o, o + 1 + i, o + 1 + j) : I.push(o, o + 1 + j, o + 1 + i); } }
      const o = P.length / 3; for (const [a, b, p, q] of rim2) for (const s of [1, -1]) { P.push(a, b, s * THICK); N.push(p, q, 0); uv('blank', .5, .5); } for (let i = 0; i < n; i++) { const a = o + i * 2, b = o + ((i + 1) % n) * 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return cache[id] = g;
    }
    return { map, load, geo, mat: std({ map, roughness: .52, envMapIntensity: .55 }), DECK };
  }

  BK.world = { FLOOR, TAU, T, ground, props, cat, hut, bottle, cards, put, dye, weld, rbox, ball, ring, tube, pill, lathe, mix, paint, std, // person ada di tokoh.js
    mats() { const glow = TEX.glow(); return { glow, liat: std({ vertexColors: true, roughness: .62, envMapIntensity: .8 }), // satu bahan untuk hampir semuanya
      gloss: std({ vertexColors: true, roughness: .18, envMapIntensity: 1.5 }) }; } };
})(self);
