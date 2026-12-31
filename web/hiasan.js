// Hiasan SELOGO: isi meja dan tikar yang khas tiap latar, makhluk yang bergerak di sekitarnya, piala, dan si oyen.
// Aturannya: benda diam satu latar dilebur jadi satu bentuk, dan yang bergerak paling banyak dua jenis per latar, supaya HP lama tetap lancar.
(function (root) {
  'use strict';
  const W = root.BK && root.BK.world; if (!W) return;
  const { T, TAU, FLOOR, put, dye, weld, rbox, ball, ring, tube, pill, lathe, mix, lampion, PUTIH, MADU, DAUN, INK } = W, { sin, cos, PI, abs, max, min, floor, hypot, atan2 } = Math;
  const pindah = (gs, x, z, a = 0, k = 1, y = 0) => gs.map(g => put(g, [x, y, z], [0, a, 0], k)), acak = i => (sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;

  /* ---------- benda di meja ---------- */
  const piring = (c = PUTIH) => put(dye(lathe([[0, .01], [.13, .012], [.2, .036], [.206, .046], [.13, .026], [0, .024]], 32), c));
  const cangkir = c => [dye(lathe([[0, .012], [.074, .012], [.094, .03], [.1, .07], [.1, .17], [.095, .178], [.087, .172], [.085, .06], [0, .05]], 28), c), dye(put(new T.CircleGeometry(.086, 24).rotateX(-PI / 2), [0, .148, 0]), '#7a4426'), dye(put(ring(.048, .016, TAU, 20, 8), [.112, .098, 0], [0, 0, 0], [.95, 1.1, 1]), c), dye(lathe([[0, .002], [.12, .004], [.158, .022], [.16, .03], [.12, .016], [0, .014]], 28), PUTIH)];
  const donat = () => [piring(), ...[[-.065, .062, -.03, '#f0bea8', 0], [.075, .062, -.035, '#7e5a48', 1], [0, .062, .085, '#fffdf8', 2]].flatMap(([x, y, z, c, k]) => [dye(put(ring(.042, .029, TAU, 22, 10), [x, y, z], [PI / 2, 0, 0]), '#e9a05c'), dye(put(ring(.042, .0295, TAU, 22, 10), [x, y + .008, z], [PI / 2, 0, 0], [1, 1, .86]), c), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + k; return dye(put(pill(.0045, .012, 5), [x + cos(a) * .042, y + .034, z + sin(a) * .042], [PI / 2, 0, a * 2]), [MADU, PUTIH, '#dc9064'][i % 3]); })])];
  const tanaman = (x, y, z, k, pot, n) => { const q = [dye(lathe([[0, 0], [.1, 0], [.115, .012], [.138, .15], [.146, .155], [.146, .19], [.128, .19], [.124, .165], [0, .165]], 28), pot)]; for (let i = 0; i < n; i++) { const a = i * 2.4, t = i / n, m = .95 - t * .8, L = .2 + (1 - t) * .09; const daun = ball(1, 16, 10).scale(.058, L * .62, .03).translate(0, L * .55, 0).rotateX(m).rotateY(a).translate(0, .17, 0); q.push(dye(daun, DAUN[i % 2])); } return q.map(o => o.scale(k, k, k).translate(x, y, z)); };

  // senja
  const kipas = () => { // kipas sate: bilah bambu yang benar-benar dianyam
    const n = 7, w = .044, L = n * w, bilah = (k, tegak) => { const g = new T.BoxGeometry(L, .007, w * .9, n * 4, 1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + cos((P.getX(i) / w + k + (tegak ? 1 : 0)) * PI) * .0055); g.computeVertexNormals(); put(g, [0, .016, (k - 3) * w]); if (tegak) g.rotateY(PI / 2); return dye(g, tegak ? '#e3bd7c' : k % 2 ? '#b9502f' : '#f6e2b4'); };
    return [...Array.from({ length: n }, (_, k) => [bilah(k, false), bilah(k, true)]).flat(), ...[0, 1, 2, 3].map(k => dye(put(rbox(L + .024, .02, .02, .009), [0, .016, L / 2]).rotateY(k * PI / 2), '#a9713a')), dye(put(pill(.012, .5, 8), [0, .028, .1], [PI / 2, 0, 0]), '#8a5a30')];
  };
  const singkong = () => { // singkong rebus di atas daun pisang
    const ubi = (x, y, z, a, l, r, m = 0) => [dye(new T.CylinderGeometry(r * .82, r, l, 14, 6).rotateZ(PI / 2), (px, py, pz) => (px > l * .2 ? '#8f5a36' : sin(atan2(pz, py) * 5 + px * 26) > .84 ? '#efdba6' : '#fffaea')), dye(put(ball(r * .82, 12, 8), [l / 2, 0, 0], [0, 0, 0], [.42, 1, 1]), '#7a4a2b'), dye(put(ball(r, 12, 8), [-l / 2, 0, 0], [0, 0, 0], [.35, 1, 1]), '#ffe7a0'), dye(put(ball(.007, 8, 6), [-l / 2 - r * .34, 0, 0]), '#b98a4c'), dye(put(rbox(l * .62, .006, .009, .003), [0, r * .9, r * .2], [0, .12, 0]), '#d9b978')].map(g => put(g, [x, y, z], [0, a, m]));
    return [piring('#b97a4b'), dye(put(ball(1, 24, 6), [.01, .038, 0], [0, .5, 0], [.2, .008, .115]), (x, y, z) => (sin((x * .88 - z * .48) * 130) > .5 ? '#5f9f5c' : '#74b26b')), ...ubi(-.012, .072, -.06, .42, .21, .03), ...ubi(.02, .072, .015, .62, .2, .032), ...ubi(-.02, .07, .085, .36, .15, .028), ...ubi(.0, .128, -.015, -.45, .19, .029, .06)];
  };
  const radio = () => { // radio tua: kotak kayu, kain speaker, jarum gelombang, antena
    const H = .22, D = .13, q = [dye(put(rbox(.38, H, D, .03, 3), [0, H / 2 + .015, 0]), (x, y) => (sin(y * 210 + x * 5) > .72 ? '#8d4b29' : '#a35a32')), dye(put(rbox(.345, H - .04, .012, .006), [0, H / 2 + .015, D / 2]), '#f4dcae'), dye(put(rbox(.18, .145, .01, .005), [-.07, .12, D / 2 + .007]), '#8a4a2c'), ...[0, 1, 2, 3, 4, 5].map(k => dye(put(rbox(.165, .009, .008, .003), [-.07, .066 + k * .0215, D / 2 + .013]), MADU))];
    q.push(dye(put(tube(.052, .052, .012, 26), [.095, .152, D / 2 + .006], [PI / 2, 0, 0]), '#fff8e2'), dye(put(rbox(.006, .044, .006, .002), [.103, .165, D / 2 + .014], [0, 0, -.45]), '#c0392b')); for (const x of [.06, .13]) q.push(dye(put(tube(.022, .024, .024, 18), [x, .066, D / 2 + .012], [PI / 2, 0, 0]), '#5d3220'));
    q.push(dye(put(ring(.1, .011, PI, 18, 8), [0, H + .005, 0], [0, 0, 0], [1.2, .62, 1]), '#5d3220'), dye(put(tube(.004, .005, .34, 6), [.23, H + .15, -.04], [0, 0, -.42]), '#d9d2c6'), dye(put(ball(.011, 8, 6), [.3, H + .305, -.04]), '#d9d2c6'), ...[-1, 1].map(s => dye(put(ball(.022, 10, 6), [s * .14, .012, 0], [0, 0, 0], [1, .6, 1]), '#5d3220')));
    return q;
  };

  // malam
  const jagung = () => { // jagung bakar: bulir berbaris, gosong di sana-sini
    const satu = (x, z, a, s) => { const q = [dye(put(pill(.036, .19, 12), [0, 0, 0], [0, 0, PI / 2]), '#e0a02e')]; for (let i = 0; i < 13; i++) for (let k = 0; k < 9; k++) { const u = (i / 12 - .5) * 2, r = .041 * Math.sqrt(1 - (abs(u) * .84) ** 2.6), b = (k / 9 + i % 2 * .055) * TAU, h = acak(i * 13 + k * 7 + s); if (sin(b) < -.5) continue; q.push(dye(put(ball(.0125, 6, 4), [u * .118, sin(b) * r, cos(b) * r]), h > .8 ? '#5b2c12' : h > .58 ? '#b8661c' : h > .3 ? '#ffc93f' : '#ffd96a')); }
      for (const w of [-.5, 0, .5]) q.push(dye(put(ball(1, 10, 6), [-.165, -.006 + abs(w) * .01, w * .05], [0, w * -.7, 0], [.07, .011, .024]), w ? '#7fb069' : '#9cc47f')); return q.map(g => put(g, [x, .075, z], [0, a, 0])); };
    return [piring('#3f7f77'), ...satu(.012, -.056, .12, 1), ...satu(.012, .056, -.08, 5)];
  };
  const wedang = c => [ // gelas wedang jahe: bening keemasan, serai, dan irisan jahe
    dye(lathe([[0, .012], [.062, .012], [.07, .03], [.08, .2], [.081, .236], [.074, .236], [.072, .196], [0, .194]], 28), (x, y) => (y > .205 ? '#f7e6c8' : y < .03 ? '#e7b06a' : mix('#b65a1e', '#eea04a', (y - .03) / .17))), dye(put(new T.CircleGeometry(.071, 24).rotateX(-PI / 2), [0, .2, 0]), '#d27b2c'), dye(put(ring(.05, .012, TAU, 20, 8), [.092, .125, 0], [0, 0, 0], [.8, 1.15, 1]), '#f3cf9b'),
    dye(put(pill(.011, .2, 8), [-.022, .235, .012], [.2, 0, .32]), (x, y) => (y > .26 ? '#a9cf7a' : '#eef0c6')), ...[[.03, .02], [.012, -.035]].map(([x, z], k) => dye(put(tube(.022, .022, .008, 12), [x, .204, z], [.1, k, .1]), '#f8dc8c')), dye(lathe([[0, .002], [.11, .004], [.145, .02], [.147, .028], [.11, .016], [0, .014]], 28), c)];
  const lilin = () => [dye(lathe([[0, .004], [.1, .004], [.135, .03], [.137, .042], [.1, .02], [0, .018]], 28), '#c98a3c'), dye(put(ring(.026, .009, TAU, 16, 8), [.148, .032, 0]), '#c98a3c'), dye(lathe([[0, .018], [.062, .018], [.058, .03], [.05, .04], [.049, .17], [.044, .18], [.018, .174], [0, .172]], 24), '#fff0d2'), ...[[.3, .06, .1], [2.2, .045, .125], [4.1, .07, .09]].map(([a, h, y]) => dye(put(pill(.012, h, 8), [cos(a) * .046, y + .02, sin(a) * .046]), '#fff7e4')), dye(put(tube(.004, .004, .03, 6), [0, .186, 0]), '#3a2418')];

  // pantai
  const kelapa = c => { // kelapa muda dipapas, dengan sedotan
    const q = [dye(lathe([[0, .004], [.07, .006], [.125, .05], [.15, .12], [.143, .185], [.105, .235], [.078, .247]], 30), (x, y, z) => mix('#57a14a', '#8ccb62', .5 + .5 * sin(atan2(z, x) * 7) * .5 + (y - .1) * 1.6)), dye(lathe([[.08, .246], [.064, .25], [.046, .247]], 28), '#fffaf0'), dye(lathe([[.047, .247], [.045, .222], [0, .22]], 24), '#dff0ee')];
    const s = (y0, y1, x0, x1, n) => Array.from({ length: n }, (_, k) => { const u = (k + .5) / n, L = hypot(x1 - x0, y1 - y0); return dye(put(tube(.0105, .0105, L / n, 8), [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 0], [0, 0, -atan2(x1 - x0, y1 - y0)]), k % 2 ? PUTIH : c); }); q.push(...s(.222, .37, .0, .04, 5), ...s(.37, .392, .04, .11, 3)); return q;
  };
  const kacamata = () => [...[-1, 1].flatMap(s => [dye(put(ball(1, 20, 12), [s * .068, .05, 0], [-.32, 0, 0], [.058, .046, .013]), '#1d2a3a'), dye(put(ring(.052, .009, TAU, 24, 8), [s * .068, .05, 0], [-.32, 0, 0], [1.1, .88, 1]), MADU), dye(put(ball(1, 8, 6), [s * .068 - .018, .064, .009], [-.32, 0, .5], [.017, .006, .004]), '#9fc3dc'), dye(put(rbox(.011, .011, .17, .005), [s * .126, .038, -.085], [.16, 0, 0]), MADU), dye(put(rbox(.012, .01, .05, .005), [s * .125, .016, -.175], [.5, 0, 0]), MADU)]), dye(put(ring(.017, .006, PI, 12, 6), [0, .056, .002], [-.32, 0, 0]), MADU)];
  const sandalJepit = () => [[-.15, -.12, .24], [.15, .06, -.12]].flatMap(([x, z, a], k) => { const s = k ? 1 : -1, bentuk = (d, h, c) => dye(put(ball(1, 26, 10), [0, h, 0], [0, 0, 0], [.1 - d, .026, .22 - d]), c), tali = t => dye(new T.TubeGeometry(new T.CatmullRomCurve3([[0, .06, -.11], [t * .045, .105, -.045], [t * .092, .05, .04]].map(p => new T.Vector3(...p))), 12, .015, 8), '#e8574a'); return [bentuk(0, .026, '#e8574a'), bentuk(.006, .038, '#2b9a94'), tali(1), tali(-1), dye(put(ball(.02, 10, 8), [0, .062, -.11]), '#e8574a')].map(g => put(g, [x, 0, z], [0, a * s * -s, 0])); });

  // sawah
  const pisang = () => { // pisang goreng: potongan pipih berbalut tepung renyah
    const satu = (x, y, z, a, m, s) => { const g = ball(1, 22, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), k = 1 + .09 * sin(P.getX(i) * 17 + s) * cos(P.getZ(i) * 13 + s) + .05 * sin(P.getY(i) * 23); P.setXYZ(i, u * .105, P.getY(i) * .03 * k, P.getZ(i) * .042 * k + u * u * .032); } g.computeVertexNormals(); return dye(put(g, [x, y, z], [m, a, 0]), (px, py, pz) => (sin(px * 91 + s) * cos(pz * 83) > .5 ? '#c9791f' : sin(px * 47 - pz * 61) > .35 ? '#f6bd55' : '#e79d35')); };
    return [piring('#f2e3c0'), dye(put(ball(1, 24, 6), [0, .037, 0], [0, -.5, 0], [.19, .007, .12]), (x, y, z) => (sin((x * .88 + z * .48) * 130) > .5 ? '#5f9f5c' : '#74b26b')), satu(-.03, .068, -.07, .2, 0, 1), satu(.03, .068, .005, .05, 0, 4), satu(-.02, .066, .08, -.2, 0, 7), satu(.0, .118, .02, .75, .1, 2)];
  };
  const kendi = () => { // kendi tanah liat dengan cucuk
    const c = (x, y) => (y > .125 && y < .15 ? '#f0cfa0' : y < .02 ? '#8f4a2b' : '#bb6a42'), q = [dye(lathe([[0, .0], [.07, .0], [.078, .012], [.13, .06], [.147, .11], [.135, .165], [.085, .208], [.044, .235], [.038, .29], [.052, .33], [.058, .345], [.046, .347], [.03, .32], [0, .31]], 30), c)];
    q.push(dye(new T.TubeGeometry(new T.CatmullRomCurve3([[.115, .15, 0], [.175, .185, 0], [.2, .25, 0]].map(p => new T.Vector3(...p))), 12, .021, 10), '#bb6a42'), dye(put(ring(.02, .007, TAU, 16, 8), [.201, .253, 0], [PI / 2, .25, 0]), '#8f4a2b'), dye(put(ball(.03, 14, 10), [0, .35, 0], [0, 0, 0], [1.15, .8, 1.15]), '#8f4a2b'), dye(put(ball(.012, 10, 8), [0, .378, 0]), '#8f4a2b')); return q;
  };
  const caping = () => { // caping petani: anyaman melingkar, tali dagu, bersandar miring
    const pola = (x, y, z) => { const r = hypot(x, z) / .54, a = (atan2(z, x) / TAU + 1) % 1 * 16, c = floor(r * 9.99) % 2 ? '#dcb570' : '#f1dba4'; return r > .97 ? '#a9793f' : abs(a - Math.round(a)) < .06 ? '#c39650' : c; };
    const profil = []; for (let i = 0; i <= 40; i++) { const u = i / 40; profil.push([u * .54, .4 * (1 - u) ** 1.12]); } const g = lathe(profil.reverse(), 64); return [dye(g, pola), dye(put(ring(.538, .013, TAU, 44, 6), [0, .004, 0], [PI / 2, 0, 0]), '#a9793f'), dye(put(ball(.026, 12, 8), [0, .398, 0]), '#a9793f'), dye(put(ring(.2, .012, PI, 20, 6), [.0, .012, .5], [1.35, 0, 0], [1, .62, 1]), '#c0392b')];
  };

  // kolase: alat potong dan cat
  const pilok = c => [dye(lathe([[0, .0], [.062, .0], [.068, .01], [.068, .2], [.06, .222], [.034, .236], [.034, .25], [0, .25]], 26), (x, y) => (y > .205 || y < .016 ? '#c9c5cb' : y > .075 && y < .15 ? PUTIH : c)), dye(put(tube(.026, .028, .042, 16), [0, .27, 0]), c === '#1b1a20' ? '#d8183f' : '#1b1a20')];
  const gunting = () => [...[-1, 1].flatMap(s => [dye(put(rbox(.03, .012, .3, .005), [s * .032, .022 + s * .006, -.1], [0, s * .2, 0]), '#d9d6dc'), dye(put(ring(.052, .015, TAU, 24, 8), [s * .07, .022, .15], [PI / 2, 0, 0], [1, 1.25, 1]), '#d8183f')]), dye(put(ball(1, 10, 6), [0, .034, .02], [0, 0, 0], [.014, .008, .014]), '#1b1a20')];
  const guntingan = () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? .07 : .155; s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); } const lembar = (c, y, k) => dye(put(new T.ExtrudeGeometry(s, { depth: .004, bevelEnabled: false }).rotateX(-PI / 2), [0, y, 0], [0, y * 40, 0], k), c); return [lembar('#1b1a20', .002, 1.22), lembar(PUTIH, .008, 1)]; };
  const selotip = () => [dye(lathe([[.075, 0], [.13, 0], [.13, .062], [.075, .062], [.075, 0]], 34), (x, y, z) => (hypot(x, z) > .1 ? '#f5f0f1' : '#1b1a20')), dye(put(rbox(.13, .003, .058, .001), [.13, .03, .1], [PI / 2, 0, -.2]), '#f5f0f1')];

  /* ---------- susunan tiap latar ---------- */
  const T1 = [-.7, -.7], T2 = [.7, -.7], T3 = [-.7, .7], T4 = [.72, .7]; // empat sudut meja
  function props(mat, t) {
    const g = new T.Group(), q = [[], []], uap = [], big = [], di = ([x, z], gs, a = 0, k = 1) => q[z < 0 ? 0 : 1].push(...pindah(gs, x, z, a, k)), taruh = (geo, x, z, r = 0, m = mat.liat) => { const o = new T.Mesh(weld(geo), m); o.position.set(x, FLOOR, z); o.rotation.y = r; o.castShadow = o.receiveShadow = true; g.add(o); big.push(o); return o; }; // big: benda di sudut tikar, disembunyikan kalau menghalangi pandangan
    let api = null;
    if (t.langit === 'langitSenja') {
      di(T1, radio(), .5); di(T2, singkong(), .4); di(T3, kipas(), .75, .95); di(T4, cangkir(MADU), -.6); uap.push([...T4, .2], [...T2, .14]);
      taruh(tanaman(0, 0, 0, 2.7, t.pot[0], 13), -2.15, -2.05); taruh(tanaman(0, 0, 0, 1.9, t.pot[1], 11), 2.15, 2.15);
    }
    if (t.langit === 'langitMalam') { // lampion menyala, dengan kolam cahaya di lantai
      di(T1, wedang(PUTIH), 2.4); di(T2, jagung(), .3); di(T3, lilin(), 2.6); di(T4, wedang(PUTIH), -.6); uap.push([...T1, .24], [...T4, .24]);
      api = new T.Group(); const lidah = new T.Mesh(dye(lathe([[0, 0], [.016, .008], [.022, .026], [.017, .05], [.008, .075], [0, .098]], 14), (x, y) => mix('#ff9a2e', '#fff3b0', y < .05 ? y / .05 : 1 - (y - .05) * 6)), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: W.pijar('#fff', 3) })), cahaya = o => ({ map: mat.glow, color: '#ffb950', transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false }), sinar = new T.Sprite(new T.SpriteMaterial(cahaya(.75))), kolam = new T.Mesh(new T.PlaneGeometry(.85, .85).rotateX(-PI / 2), new T.MeshBasicMaterial(cahaya(.4)));
      sinar.scale.setScalar(.34); sinar.position.y = .04; kolam.position.y = -.187; kolam.renderOrder = 2; api.add(lidah, sinar, kolam); api.position.set(T3[0], .196, T3[1]); g.add(api);
      for (const [x, z, k, c] of [[-2.2, -2.1, 1.12, '#f4a761'], [-2.95, -1.05, .74, '#f2d492'], [2.2, 2.2, .9, '#f7c066']]) { const o = lampion(mat, k, c); o.position.set(x, FLOOR, z); g.add(o); big.push(o); }
    }
    if (t.langit === 'langitPantai') { // papan selancar, bola, bintang laut, dan kerang
      di(T1, kelapa('#e8574a'), .5); di(T2, donat()); di(T3, kacamata(), .55, 1.25); di(T4, kelapa(t.pokok), 2.5); taruh(sandalJepit(), 1.02, -2.2, .35);
      const papan = ball(1, 28, 18).scale(.34, 1.08, .055); taruh([dye(put(papan, [0, 1.02, 0], [-.2, 0, .12]), (x, y) => (abs(x + (y - 1.02) * .12) < .035 ? '#fffaf0' : y > 1.52 ? MADU : y > 1.32 ? '#fffaf0' : t.pokok))], -2.2, -2.15, .5);
      taruh([dye(put(ball(.33, 32, 20), [0, .33, 0], [.5, 0, .4]), (x, y, z) => [t.pokok, '#fffaf0', MADU, '#fffaf0', '#6cafcc', '#fffaf0'][floor((atan2(z, x) / TAU + .5) * 5.999)])], -3.0, -.85);
      const bintang = (x, z, r, k, c) => taruh([0, 1, 2, 3, 4].map(i => dye(put(ball(1, 12, 8), [sin(i * TAU / 5) * .11, .03, cos(i * TAU / 5) * .11], [0, i * TAU / 5, 0], [.05, .032, .13]), c)), x, z, r).scale.setScalar(k); bintang(1.15, -2.95, .4, 1.15, '#ebac6b'); bintang(-2.84, 1.15, 1.2, .9, '#edc291');
      taruh([dye(put(new T.ConeGeometry(.11, .3, 18), [0, .1, 0], [PI / 2, 0, .3]), (x, y, z) => (sin(z * 60) > 0 ? '#f0d9c7' : '#fffaf0'))], -.75, -2.95, .7);
    }
    if (t.langit === 'langitKolase') { // gulungan kertas, ember cat, dan potongan bintang
      di(T1, pilok('#d8183f'), .4, 1.05); di([T1[0] + .17, T1[1] - .06], pilok('#1b1a20'), 1.2, .92); di(T2, guntingan(), .3); di([T2[0] - .02, T2[1] + .06], gunting(), -.7, .9); di(T3, selotip(), .4); di(T4, cangkir('#1b1a20'), -.6); uap.push([...T4, .2]);
      const gulung = (c, x, z, L, m) => [dye(put(tube(.1, .1, L, 22), [x, L / 2, z], [m, 0, m * .7]), (a, y) => (y > L - .02 || y < .02 ? '#cfc9cd' : c))]; taruh([...gulung('#f5f0f1', 0, 0, 1.5, -.1), ...gulung('#d8183f', .22, .06, 1.2, -.05), ...gulung('#1b1a20', .08, .24, .95, .08), dye(lathe([[0, 0], [.27, 0], [.31, .34], [.33, .35], [.33, .38], [.29, .38], [.25, .03], [0, .03]], 30).translate(.1, 0, .1), '#3a3740')], -2.2, -2.15, .3);
      taruh([dye(lathe([[0, 0], [.25, 0], [.27, .02], [.28, .38], [.3, .39], [.3, .42], [.26, .42], [.255, .36], [0, .36]], 34), (x, y, z) => (y > .35 && hypot(x, z) < .262 ? '#d8183f' : y > .1 && y < .28 ? '#d8183f' : '#f5f0f1')), dye(put(ring(.27, .012, PI, 24, 6), [0, .4, 0], [.5, 0, 0]), '#8e8a92')], -2.98, -1.05);
      const bintang = (x, z, r, k, c) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, d = i % 2 ? .13 : .3; s[i ? 'lineTo' : 'moveTo'](sin(a) * d, cos(a) * d); } taruh([dye(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }).rotateX(-PI / 2).scale(1.25, 1, 1.25), '#f5f0f1'), dye(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }).rotateX(-PI / 2).translate(0, .012, 0), c), dye(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }).rotateX(-PI / 2).scale(.62, 1, .62).translate(0, .022, 0), '#f5f0f1'), dye(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }).rotateX(-PI / 2).scale(.4, 1, .4).translate(0, .032, 0), c)], x, z, r).scale.setScalar(k); }; bintang(1.0, -2.95, .4, .9, '#1b1a20'); bintang(-2.86, 1.1, 1.1, .75, '#d8183f'); bintang(2.75, -2.6, .9, .6, '#1b1a20');
    }
    if (t.langit === 'langitSawah') { // rumpun padi, caping, dan bakul jeruk
      di(T1, kendi(), 2.5); di(T2, pisang(), .3); di(T3, tanaman(0, 0, 0, .62, t.pot[1], 9)); di(T4, cangkir(MADU), -.6); uap.push([...T4, .2]);
      const rumpun = (n, k) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, m = .12 + (i / n) * .42; return dye(ball(1, 6, 8).scale(.035, .42, .02).translate(0, .4, 0).rotateX(m).rotateY(a).scale(k, k, k), (x, y) => (y > .5 * k ? '#eaca7b' : i % 2 ? '#558956' : '#74a46a')); });
      taruh(rumpun(26, 1.45), -2.2, -2.15);
      taruh([dye(lathe([[0, .0], [.25, 0], [.31, .05], [.36, .27], [.37, .31], [.33, .31], [.3, .24], [0, .22]], 30), (x, y) => (sin(y * 90) > .2 ? '#b49268' : '#caac7f')), ...[[0, 0], [.15, .05], [-.14, .07], [.04, -.16], [-.05, .16], [.08, .02]].map(([a, b], i) => dye(put(ball(.115, 14, 10), [a, .3 + (i === 5 ? .13 : 0), b]), i % 2 ? '#e9a35e' : '#f2b860'))], -2.95, -1.1);
taruh(caping().map(g => put(g, [0, .0, 0], [.1, 0, .05])), .98, -2.95, .4);
    }
    const [atas, bawah] = q.map(x => { const m = new T.Mesh(weld(x), mat.liat); m.castShadow = m.receiveShadow = true; g.add(m); return m; }), z0 = api?.position.z;
    g.userData = { big, uap, api, geser(dz) { atas.position.z = -dz; bawah.position.z = dz; if (api) api.position.z = z0 + dz; } }; return g; // geser: isi meja mengikuti ujung meja panjang
  }

  /* ---------- perisai kartu 4: pinggiran emas, dan motif kawung berdaun empat di tengahnya. Menghadap z positif, tingginya kira-kira 1 ---------- */
  function perisai() {
    const bidang = (k, d, z) => { const s = new T.Shape(); s.moveTo(0, .5 * k); s.bezierCurveTo(.13 * k, .41 * k, .27 * k, .37 * k, .4 * k, .37 * k); s.bezierCurveTo(.42 * k, -.05 * k, .29 * k, -.36 * k, 0, -.53 * k); s.bezierCurveTo(-.29 * k, -.36 * k, -.42 * k, -.05 * k, -.4 * k, .37 * k); s.bezierCurveTo(-.27 * k, .37 * k, -.13 * k, .41 * k, 0, .5 * k); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .016, bevelThickness: .016, bevelSegments: 3, curveSegments: 16 }).translate(0, 0, z); };
    return weld(dye(bidang(1, .05, -.05), '#f2b73c'), dye(bidang(.84, .012, .03), (x, y) => (x < 0 ? '#c2573a' : '#a5432b')), ...[45, 135, 225, 315].map(a => dye(put(put(ball(.5, 14, 10), [0, .14, 0], [0, 0, 0], [.105, .24, .05]), [0, -.02, .062], [0, 0, a * PI / 180]), PUTIH)), dye(put(ball(.036, 12, 9), [0, -.02, .078]), MADU));
  }

  /* ---------- piala pemenang sesi ---------- */
  function piala(mat) {
    const E = '#ffc83d', o = new T.Mesh(weld(dye(put(rbox(.13, .045, .13, .014), [0, .023, 0]), '#5d3220'), dye(put(rbox(.06, .018, .006, .003), [0, .024, .066]), E), dye(lathe([[.045, .045], [.04, .058], [.016, .07], [.013, .1], [.024, .115], [.055, .14], [.072, .185], [.078, .235], [.084, .242], [.076, .246], [.068, .235], [.06, .185], [0, .14]], 30), E), ...[-1, 1].map(k => dye(put(ring(.034, .008, TAU, 20, 8), [k * .084, .19, 0], [0, 0, 0], [.85, 1.1, 1]), E))), mat.gloss);
    o.castShadow = true; o.visible = false; return o;
  }

  /* ---------- dadu ---------- */
  const TITIK = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const HADAP = { 1: [0, 0, 0], 6: [PI, 0, 0], 2: [PI / 2, 0, 0], 5: [-PI / 2, 0, 0], 3: [0, 0, -PI / 2], 4: [0, 0, PI / 2] }, SISI = Object.fromEntries(Object.entries(HADAP).map(([n, r]) => [n, new T.Quaternion().setFromEuler(new T.Euler(...r)).invert()])); // memutar sisi n ke atas
  let bentukDadu = null; function dadu(mat) {
    bentukDadu ||= weld(dye(rbox(.136, .136, .136, .03, 3), '#fffaf0'), ...Object.entries(TITIK).flatMap(([n, P]) => P.map(([x, z]) => dye(put(put(ball(n === '1' ? .021 : .0145, 12, 8), [x * .034, .0665, z * .034], [0, 0, 0], [1, .28, 1]), [0, 0, 0], HADAP[n]), n === '1' ? '#d8474a' : '#2c1a13'))));
    const m = new T.Mesh(bentukDadu, mat.gloss); m.castShadow = m.receiveShadow = true; return m;
  }

  /* ---------- yang bergerak ----------
     jauh = kamera rendah (beranda, ruang tunggu, pemenang) sehingga langit terlihat. Selain itu yang tampak hanya lantai di seberang meja. */
  const SEBERANG = -2.7; // jalur di antara tikar dan tepi lantai
  function gerak(mat, t) {
    const g = new T.Group(), isi = [], rupa = o => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, ...o }), tambah = (o, f) => { g.add(o); isi.push(f); return o; }, m4 = new T.Matrix4(), v = new T.Vector3(), z = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
    const sayap = (c, ujung, w = .5, d = .13) => { // burung dari jauh: badan mungil dan dua sayap; kepaknya diatur lewat skala tegak
      const b = new T.BufferGeometry(), P = []; for (const s of [-1, 1]) P.push(0, 0, -d * .5, s * w * .5, .13, -d * .35, 0, 0, d * .5, s * w * .5, .13, -d * .35, s * w, .06, d * .55, 0, 0, d * .5); b.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); b.computeVertexNormals(); return weld(dye(b, x => (abs(x) > w * .8 ? ujung : c)), dye(put(ball(1, 10, 8), [0, .0, 0], [0, 0, 0], [.035, .035, .15]), c));
    };
    const burung = (n, geo, arah, lama, tinggi, kepak) => { // rombongan melintas di langit, lalu sepi sebentar
      const o = tambah(new T.InstancedMesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false, toneMapped: false }), n), (d, jauh) => { const u = (d / lama + .18) % 1, k = u / .72; o.visible = jauh && k < 1; if (!o.visible) return; for (let i = 0; i < n; i++) { const b = i % 2 ? 1 : -1, r = (i + 1) >> 1, c = sin(d * kepak + i * 1.7), x = arah * (-9 + 18 * k - r * .62), y = tinggi + sin(k * PI) * .55 + r * b * .2 + sin(d * .9 + i) * .08; o.setMatrixAt(i, m4.compose(v.set(x, y, -9.6 - r * .3), q.setFromEuler(e.set(.25, arah * PI / 2 - arah * .5, 0)), z.set(1, .35 + c * 1.25, 1))); } o.instanceMatrix.needsUpdate = true; }); o.frustumCulled = false; o.renderOrder = 3;
    };
    if (t.langit === 'langitSenja') {
      burung(5, sayap('#7a3b35', '#5c2a2b', .42), 1, 26, 3.1, 7);
      const daun = weld(dye(put(ball(1, 10, 4), [0, 0, 0], [0, 0, 0], [.036, .004, .068]), (x, y, k) => (abs(x) < .006 ? '#a34a22' : '#d9763a'))), n = 8, o = tambah(new T.InstancedMesh(daun, mat.liat, n), d => { for (let i = 0; i < n; i++) { const u = (d / (11 + acak(i) * 6) + acak(i + 9)) % 1, k = min(1, u / .72), diam = u > .72, x = -2.9 + acak(i + 3) * 5.8 + sin(k * 9 + i) * .28, y = FLOOR + .03 + (1 - k) * 2.6, r = diam ? 0 : 1 - max(0, k - .9) * 10; o.setMatrixAt(i, m4.compose(v.set(x, y, -2.15 - acak(i + 5) * 1.6), q.setFromEuler(e.set(sin(k * 13 + i) * .8 * r, i * 2 + k * 5, cos(k * 11 + i) * .7 * r)), z.setScalar(max(.001, min(1, u * 20, (1 - u) * 12)) * (.9 + acak(i + 7) * .5)))); } o.instanceMatrix.needsUpdate = true; }); o.frustumCulled = false; o.castShadow = true;
    }
    if (t.langit === 'langitMalam') { // kembang api sesekali di kejauhan
      const n = 84, P = new Float32Array(n * 3), C = new Float32Array(n * 3), b = new T.BufferGeometry(), c = new T.Color(); b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('color', new T.BufferAttribute(C, 3)); let warna = -1;
      const o = tambah(new T.Points(b, new T.PointsMaterial({ map: mat.glow, size: .55, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false })), (d, jauh) => {
        const k = floor(d / 5.5), s = d - k * 5.5 - .4; o.visible = jauh && s > 0 && s < 2.7; if (!o.visible) return; const cx = (acak(k) - .5) * 7.5, cy = 3.5 + acak(k + 40) * 1.3, naik = min(1, s / .7), l = s - .7;
        if (warna !== k) { warna = k; const w = [['#ffd36b', '#fff3cf'], ['#ff9fb6', '#ffe3a1'], ['#a7b6ff', '#ffffff'], ['#8fe3c8', '#ffeaa6']][k % 4]; for (let i = 0; i < n; i++) c.set(w[i % 3 ? 0 : 1]).toArray(C, i * 3); b.attributes.color.needsUpdate = true; }
        for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), j = l > 0 ? (1 - Math.exp(-l * 2.6)) * (i % 3 ? 1.7 : 1) : 0; P[i * 3] = cx + cos(a) * r * j; P[i * 3 + 1] = l > 0 ? cy + y * j - l * l * .22 : 1.2 + (cy - 1.2) * (1 - (1 - naik) ** 2) - (i % 9) * .05; P[i * 3 + 2] = -12.5 + sin(a) * r * j * .3; } b.attributes.position.needsUpdate = true; o.material.opacity = l > 0 ? max(0, 1 - l / 2) : .16; }); o.frustumCulled = false; o.renderOrder = 3;
    }
    if (t.langit === 'langitPantai') {
      burung(3, sayap('#ffffff', '#5b7182', .62, .16), -1, 24, 3.3, 3.2);
      const M = '#e8593f', kaki = [-1, 1].flatMap(s => [0, 1, 2].flatMap(k => [dye(put(pill(.011, .08, 6), [s * (.135 + k * .006), .062, (k - 1) * .05], [0, 0, s * 1.15]), M), dye(put(pill(.009, .06, 6), [s * (.19 + k * .006), .032, (k - 1) * .06], [0, 0, s * -.5]), '#c9432c')])), badan = [dye(put(ball(1, 20, 12), [0, .082, 0], [0, 0, 0], [.125, .062, .092]), (x, y, k) => (y < .06 ? '#ffc7a3' : sin(x * 70) * sin(k * 70) > .82 ? '#ffb08a' : M)), ...[-1, 1].flatMap(s => [dye(put(pill(.008, .035, 6), [s * .038, .15, .05]), M), dye(put(ball(.02, 10, 8), [s * .038, .178, .054]), PUTIH), dye(put(ball(.011, 8, 6), [s * .038, .18, .07]), INK)])], capit = s => [dye(put(pill(.013, .05, 6), [s * .13, .1, .085], [.6, 0, s * -.9]), M), dye(put(ball(1, 14, 10), [s * .172, .135, .115], [0, s * .3, s * -.4], [.042, .056, .03]), M), dye(put(ball(1, 8, 6), [s * .168, .176, .124], [0, 0, 0], [.009, .024, .02]), '#8f2a1b')];
      const o = tambah(new T.Mesh(weld(badan, kaki, capit(1), capit(-1)), mat.liat), (d, jauh) => { const u = (d / 21) % 1, bolak = floor(d / 21) % 2 ? -1 : 1, w = u * 5, s = floor(w) + min(1, (w % 1) / .68), jalan = w % 1 < .68; o.visible = !jauh; o.position.set(bolak * (-3.6 + s / 5 * 7.2), FLOOR + (jalan ? abs(sin(d * 17)) * .016 : 0), SEBERANG); o.rotation.set(0, sin(d * .7) * .2, jalan ? sin(d * 17) * .07 : 0); if (!jalan) o.position.y += max(0, sin(d * 9)) * .012; }); o.castShadow = true; o.scale.setScalar(1.25); // berjalan menyamping, berhenti sebentar, jalan lagi
    }
    if (t.langit === 'langitKolase') { // pesawat kertas melintas, dan sobekan kertas berjatuhan
      const pesawat = (() => { const b = new T.BufferGeometry(), P = [0, 0, .34, -.24, .05, -.22, -.03, .03, -.22, 0, 0, .34, .03, .03, -.22, .24, .05, -.22, 0, 0, .34, -.03, .03, -.22, 0, -.1, -.2, 0, 0, .34, 0, -.1, -.2, .03, .03, -.22]; b.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); b.computeVertexNormals(); return dye(b, (x, y) => (y < -.02 ? '#1b1a20' : '#f5f0f1')); })(); burung(4, pesawat, 1, 20, 3.0, 1.4);
      const sobek = (() => { const s = new T.Shape(); [[-.05, -.03], [.0, -.05], [.055, -.025], [.04, .035], [-.01, .05], [-.055, .02]].forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a, b)); return new T.ShapeGeometry(s).rotateX(-PI / 2); })(), n = 12, warna = new T.Color(), o = tambah(new T.InstancedMesh(sobek, new T.MeshLambertMaterial({ side: T.DoubleSide }), n), d => { for (let i = 0; i < n; i++) { const u = (d / (9 + acak(i) * 6) + acak(i + 9)) % 1, k = min(1, u / .74), diam = u > .74, r = diam ? 0 : 1 - max(0, k - .9) * 10; o.setMatrixAt(i, m4.compose(v.set(-3 + acak(i + 3) * 6 + sin(k * 8 + i) * .32, FLOOR + .03 + (1 - k) * 2.7, -2.15 - acak(i + 5) * 1.6), q.setFromEuler(e.set(sin(k * 15 + i) * 1.4 * r, i * 2 + k * 6, cos(k * 12 + i) * 1.2 * r)), z.setScalar(max(.001, min(1, u * 20, (1 - u) * 12)) * (1 + acak(i + 7) * .7)))); } o.instanceMatrix.needsUpdate = true; }); for (let i = 0; i < n; i++) o.setColorAt(i, warna.set(['#f5f0f1', '#1b1a20', '#ec5b77', '#f5f0f1'][i % 4])); o.frustumCulled = false; o.castShadow = true;
    }
    if (t.langit === 'langitSawah') {
      const kupu = (c, tepi) => { const h = []; for (const s of [-1, 1]) h.push(put(new T.CircleGeometry(1, 14).rotateX(-PI / 2), [s * .062, .0, -.028], [0, s * -.5, 0], [.062, 1, .045]), put(new T.CircleGeometry(1, 12).rotateX(-PI / 2), [s * .046, .0, .042], [0, s * .6, 0], [.044, 1, .034])); return weld(h.map(b => dye(b, (x, y, k) => (hypot(x, k * .9) > .1 ? tepi : c))), dye(put(pill(.0085, .085, 6), [0, .004, 0], [PI / 2, 0, 0]), '#3a2a20')); };
      const capung = weld(dye(put(pill(.0085, .2, 6), [0, 0, .08], [PI / 2, 0, 0]), (x, y, k) => (sin(k * 120) > .4 ? '#1f7a8c' : '#36b0c2')), dye(put(ball(.02, 10, 8), [0, 0, -.045]), '#1f7a8c'), ...[-1, 1].flatMap(s => [dye(put(new T.CircleGeometry(1, 12).rotateX(-PI / 2), [s * .095, .008, -.018], [0, s * .12, 0], [.095, 1, .018]), '#eefcff'), dye(put(new T.CircleGeometry(1, 12).rotateX(-PI / 2), [s * .085, .006, .022], [0, s * -.18, 0], [.085, 1, .017]), '#d5f3fa')])), sisi = rupa();
      const terbang = (geo, f, k, skala) => { const a = new T.Vector3(), b = new T.Vector3(), o = tambah(new T.Mesh(geo, sisi), (d, jauh) => { f(d, a); f(d + .06, b); o.position.copy(a); if (jauh) o.position.y += .75; if (a.distanceToSquared(b) > 1e-6) o.rotation.y = atan2(a.x - b.x, a.z - b.z); o.scale.set(k(d) * skala, skala, skala); }); o.castShadow = true; };
      const jalur = i => (d, o) => o.set(sin(d * .31 + i * 2.6) * 1.9 + sin(d * 1.3 + i) * .22, FLOOR + .42 + sin(d * 1.9 + i) * .13 + sin(d * .43 + i) * .12, -2.75 + cos(d * .37 + i * 1.9) * .55); // selalu di seberang meja, tidak pernah di atas kartu
      terbang(kupu('#ffb03a', '#7a3b17'), jalur(0), d => .3 + .7 * abs(cos(d * 9)), 1.25); terbang(kupu('#fff6dc', '#e58aa5'), jalur(3), d => .3 + .7 * abs(cos(d * 10 + 1)), 1.1);
      const diam = i => [-2.2 + acak(i * 3 + 1) * 4.4, FLOOR + .5 + acak(i * 5 + 2) * .3, -2.5 - acak(i * 7 + 3) * .9]; terbang(capung, (d, o) => { const i = floor(d / 2.6), u = min(1, (d / 2.6 - i) / .28), k = u * u * (3 - 2 * u), a = diam(i), b = diam(i + 1); o.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + sin(d * 3) * .02, a[2] + (b[2] - a[2]) * k); }, d => .94 + .06 * sin(d * 60), 1.3);
    }
    return { root: g, jalan(d, jauh, boleh) { g.visible = boleh; if (boleh) for (const f of isi) f(d, jauh); } };
  }

  /* ---------- si oyen ---------- */
  const OYEN = '#f0903a', LORENG = '#c9621c';
  function cat(mat) {
    const root = new T.Group(), g = new T.Group(), poros = .2, stripe = (f, k = .35) => (x, y, z) => (sin(f(x, y, z)) > k ? LORENG : OYEN), mesh = x => { const o = new T.Mesh(x, mat.liat); o.castShadow = o.receiveShadow = true; return o; }; root.add(g); g.position.y = poros; const di = new T.Group(); di.position.y = -poros; g.add(di); // g berputar di tengah badan, jadi bisa berguling
    di.add(mesh(weld(dye(put(ball(.3, 24, 16), [0, .2, 0], [0, 0, 0], [.95, .78, 1.35]), stripe((x, y, z) => z * 24)), dye(put(ball(.17, 14, 10), [0, .12, .26], [0, 0, 0], [1.1, .7, .8]), '#fff3dc'), dye(put(ball(1, 16, 10), [0, .1, -.02], [0, 0, 0], [.2, .15, .3]), '#fff3dc'), ...[-1, 1].map(s => dye(put(ball(.06, 10, 8), [s * .1, .05, .42], [0, 0, 0], [1, .7, 1.3]), '#fff3dc')))));
    const head = new T.Group(); head.position.set(0, .36, .36); di.add(head);
    head.add(mesh(weld(dye(put(ball(.185, 20, 14), [0, 0, 0], [0, 0, 0], [1.08, .92, .92]), stripe((x, y) => x * 46 + (y < .05 ? 9 : 0), .5)), dye(put(ball(.085, 12, 8), [0, -.05, .13], [0, 0, 0], [1.2, .75, .7]), '#fff3dc'), dye(put(ball(.017, 8, 6), [0, -.018, .188]), '#e2563a'), ...[-1, 1].flatMap(s => [dye(put(new T.ConeGeometry(.066, .13, 4), [s * .115, .165, -.01], [0, .78, s * -.24]), OYEN), dye(put(new T.ConeGeometry(.036, .08, 4), [s * .112, .158, .02], [.1, .78, s * -.24]), '#ffc0a0')]))));
    const eyes = new T.Group(); eyes.position.set(0, .03, 0); eyes.add(mesh(weld(...[-1, 1].map(s => dye(put(ball(.026, 10, 8), [s * .075, 0, .15], [0, 0, 0], [.8, 1.2, .6]), INK))))); head.add(eyes);
    const mulut = mesh(weld(dye(put(ball(1, 16, 10), [0, 0, 0], [0, 0, 0], [.05, .052, .03]), '#7a2320'), dye(put(ball(1, 12, 8), [0, -.022, .016], [0, 0, 0], [.03, .022, .018]), '#ff9a94'))); mulut.position.set(0, -.082, .172); mulut.visible = false; head.add(mulut);
    const tail = []; let at = di; for (let k = 0; k < 6; k++) { const j = new T.Group(); j.position.set(0, k ? 0 : .12, k ? -.115 : -.36); j.add(mesh(dye(put(pill(.05 - k * .003, .1, 8), [0, 0, -.055], [PI / 2, 0, 0]), k % 2 ? LORENG : OYEN))); at.add(j); at = j; tail.push(j); }
    root.position.set(2.0, FLOOR, -1.95); root.rotation.y = -.8;

    const p = new T.Vector3(); const rumah = root.position.clone(), diMeja = new T.Vector3(.76, 0, -.4), arahRumah = root.rotation.y, POJOK = diMeja.clone(); let arahMeja = -.45, kecil = .5, lamaNaik = 10.6, laku = null, mulai = 0, nanti = 9, giliran = 0, yaw = 0, pit = 0;
    const naik = (u, a, b) => { const k = min(1, max(0, (u - a) / (b - a))); return k * k * (3 - 2 * k); };
    return { root, head,
      aksi(n, t, ke, lama) { if (laku === 'naik' || (n === 'lihat' && (laku === 'kaget' || laku === 'guling'))) return false; if (n === 'naik') { diMeja.copy(ke || POJOK); arahMeja = ke ? atan2(ke.x, ke.z) : -.45; kecil = ke ? .64 : .5; lamaNaik = lama || 10.6; } laku = n; mulai = t; return true; }, // lihat, kaget, uap, guling, naik (ke pojok meja, menonton, lalu turun lagi). ke: titik lain di meja, untuk mengganggu orang di dekatnya
      // t = waktu (detik), incar = titik dunia kartu yang sedang bergerak atau null, tenang = tanpa gerak hias
      hidup(t, dt, incar, tenang) {
        if (!laku && !tenang && t > nanti) { laku = giliran++ % 2 ? 'guling' : 'uap'; mulai = t; } const u = laku ? max(0, t - mulai) : 0, L = { lihat: 2.4, kaget: 1.5, uap: 2.6, guling: 3.6, naik: lamaNaik }[laku]; if (laku && (u > L || t < mulai - 1)) { laku = null; nanti = t + 11 + acak(giliran + 3) * 9; }
        let ky = sin(t * .35) * .4, kp = 0, kz = sin(t * .5) * .05, buka = 0, mata = (t * .37 % 1) < .03 ? .1 : 1, bulu = 1, y = 0, r = 0, s = 1;
        if (laku === 'lihat' || laku === 'kaget') { p.copy(incar || p.set(0, 0, 0)); root.worldToLocal(p); ky = max(-1.1, min(1.1, atan2(p.x, p.z - .36))); kp = max(-.3, min(.45, -atan2(p.y - .4, hypot(p.x, p.z)) + .05)); kz = laku === 'lihat' ? .12 * sin(min(1, u / .5) * PI / 2) : 0; }
        if (laku === 'naik') { // melompat ke meja, duduk menonton kartunya, lalu pulang; ukurannya menyesuaikan supaya tidak menutupi kartu
          const a = naik(u, .5, 1.15), B = lamaNaik - 1.1, b = naik(u, B, B + .65), k = a * (1 - b), h = max(sin(PI * min(1, max(0, (u - .5) / .65))), sin(PI * min(1, max(0, (u - B) / .65)))); root.position.lerpVectors(rumah, diMeja, k); root.position.y += h * .42; root.rotation.y = arahRumah + (arahMeja - arahRumah) * k; root.scale.setScalar(1 - (1 - kecil) * k);
          s = 1 - .16 * sin(PI * min(1, u / .5)) + h * .1; bulu = 1 + h * .5; if (a > .9 && b < .1) { p.copy(incar || p.set(0, 0, .5)); root.worldToLocal(p); ky = max(-1.1, min(1.1, atan2(p.x, p.z - .36))); kp = .16; kz = sin(u * 1.3) * .1; }
        } else if (root.scale.x !== 1) { root.scale.setScalar(1); root.position.copy(rumah); root.rotation.y = arahRumah; }
        if (laku === 'kaget') { const h = u / .5; y = h < 1 ? 4 * h * (1 - h) * .34 : 0; s = 1 + (h < 1 ? .12 * sin(h * PI) : -.1 * sin(min(1, (u - .5) / .22) * PI)); mata = 1.55; bulu = 1 + .9 * (1 - naik(u, .9, 1.5)); buka = .45 * (1 - naik(u, .5, .9)); }
        if (laku === 'uap') { const k = naik(u, .2, .8) * (1 - naik(u, 1.8, 2.4)); buka = k * 1.15; kp = -.42 * k; mata = 1 - .9 * k; ky *= 1 - k; }
        if (laku === 'guling') { r = PI * naik(u, .1, .9) + PI * naik(u, 2.5, 3.3); const k = sin(r / 2); y = abs(sin(r)) * .07 + k * k * .07; kz = u > .9 && u < 2.5 ? sin(u * 9) * .2 : 0; ky = 0; kp = .1 * k; mata = k > .8 ? .35 : 1; g.rotation.y = u > .9 && u < 2.5 ? sin(u * 9) * .07 : 0; } else g.rotation.y = 0;
        const c = laku === 'kaget' ? 1 - Math.exp(-dt * 22) : 1 - Math.exp(-dt * 7); yaw += (ky - yaw) * c; pit += (kp - pit) * c; head.rotation.set(pit, yaw, kz); eyes.scale.set(mata > 1 ? 1.35 : 1, mata, 1); mulut.visible = buka > .04; mulut.scale.set(.7 + buka * .3, max(.05, buka), 1);
        head.position.y = .36 - .13 * sin(r / 2) ** 2; g.position.y = poros + y; g.rotation.z = r; di.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        tail.forEach((j, k) => { j.rotation.y = sin(t * 1.5 - k * .55) * (.12 + k * .05) / bulu; j.rotation.x = (k ? .1 : .2) + (bulu - 1) * (k ? .16 : .75); j.children[0].scale.set(bulu, bulu, 1); });
        return !!laku;
      } };
  }

  Object.assign(W, { props, cat, piala, perisai, gerak, dadu, SISI });
})(self);
