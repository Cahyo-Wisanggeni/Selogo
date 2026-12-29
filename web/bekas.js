// Barang yang dilempar: diayun dari tangan, terbang, mengenai kepala lawan atau wajahku, memantul, lalu meninggalkan bekas.
// Donat meninggalkan gula cair, sandal meninggalkan cap telapak, bunga terselip di rambut. Mangkok mie mendarat terbalik di kepala, air menyiram dari gelasnya. Kalau aku yang kena, bekasnya menempel di layar.
(function (root) {
  'use strict';
  const BK = root.BK, W = BK && BK.world; if (!W) return;
  const { T, FLOOR, TAU, ball } = W, { sin, cos, exp, PI, abs, min, max, random, hypot, sqrt } = Math, clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), acak = (a, b) => a + random() * (b - a), halus = k => k * k * (3 - 2 * k);
  const DONAT = 0, SANDAL = 1, BUNGA = 2, MIE = 3, AIR = 4, RAUT = ['win', 'marah', 'win', 'marah', 'marah'], MESES = ['#f7c04a', '#fffaf0', '#8fcbff', '#c3393b', '#7fe0a8'], KELOPAK = ['#f58aa6', '#ffb3c6', '#ee6f92', '#ffd3de'], MI = ['#fbdc8e', '#f6c667', '#ffe7a6'], KUAH = ['#f0b04a', '#e8a53c', '#f7c878'], TETES = ['#6cc3f2', '#a9ddf7', '#dff3fc'], DAUN = ['#5c996d', '#7fbf86', '#f59a2c'], TANAH = 11; // TANAH: tarikan bumi, satuan adegan per detik kuadrat

  function bintangGeo() { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, d = i % 2 ? .46 : 1; s[i ? 'lineTo' : 'moveTo'](sin(a) * d, cos(a) * d); } return new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }).translate(0, 0, -.15); }
  const helai = (n, r) => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => v3(sin(i * 1.9) * .16, 1 - i / 4, cos(i * 1.3) * .08))), n, r, 6), Z = v3(0, 0, 1); // sehelai mie, tegak dari y 1 ke -1
  const CAP = () => W.paint(256, 512, x => { // cap telapak sandal: debu tebal di tepi, alur bergelombang di tengah
    const bentuk = (k = 0) => { x.beginPath(); x.moveTo(128, 14 + k); x.bezierCurveTo(222 - k, 14 + k, 240 - k, 150, 216 - k, 250); x.bezierCurveTo(204 - k, 320, 214 - k, 380, 198 - k, 440); x.bezierCurveTo(186 - k, 512 - k, 70 + k, 512 - k, 58 + k, 440); x.bezierCurveTo(42 + k, 380, 52 + k, 320, 40 + k, 250); x.bezierCurveTo(16 + k, 150, 34 + k, 14 + k, 128, 14 + k); x.closePath(); };
    bentuk(6); x.fillStyle = 'rgba(122,82,52,.34)'; x.fill(); x.save(); x.clip(); x.strokeStyle = 'rgba(96,60,36,.86)'; x.lineWidth = 15; x.lineCap = 'round'; for (let y = 30; y < 500; y += 33) { x.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * 16, b = y + sin(i * 1.57) * 8; x[i ? 'lineTo' : 'moveTo'](a, b); } x.stroke(); }
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { x.globalAlpha = random() * .75; x.beginPath(); x.arc(random() * 256, random() * 512, 1 + random() * 5, 0, TAU); x.fill(); } x.restore(); bentuk(12); x.strokeStyle = 'rgba(96,60,36,.9)'; x.lineWidth = 11; x.stroke();
  });

  /* o: { world, cam, mat, barang, ada(): kursi panjang?, tween, relax, stir, mood, diam(), mata, lepaskan } */
  function bekas(o) {
    const { world, cam, mat, barang, tween } = o, EASE = o.EASE;

    /* ---------- butiran: satu bentuk digambar banyak sekaligus ---------- */
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = v3(), C = new T.Color(), a = v3(), b = v3(), c = v3();
    function kolam(geo, bahan, n, induk, jalan) {
      const m = new T.InstancedMesh(geo, bahan, n), isi = []; m.frustumCulled = false; m.count = 0; m.setColorAt(0, C.set('#fff')); induk.add(m); m.visible = false;
      return { m, isi, tambah(p) { if (isi.length >= n) isi.shift(); isi.push({ t: 0, umur: 2, p: v3(), v: v3(), e: v3(), w: v3(), s: v3(.01, .01, .01), c: '#ffffff', ...p }); }, langkah(dt, waktu) {
        for (let i = isi.length - 1; i >= 0; i--) { const q = isi[i]; q.t += dt; if (q.t >= q.umur) isi.splice(i, 1); else jalan(q, dt, waktu); }
        m.visible = isi.length > 0; m.count = isi.length; if (!isi.length) return false; isi.forEach((q, i) => { const k = (q.redup ?? min(1, (q.umur - q.t) * 3)) * (q.besar ?? 1); m.setMatrixAt(i, M.compose(q.p, q.q ? Q.copy(q.q) : Q.setFromEuler(E.set(q.e.x, q.e.y, q.e.z)), S.copy(q.s).multiplyScalar(max(.0001, k)))); m.setColorAt(i, C.set(q.c)); }); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; return true;
      } };
    }
    const alasDi = p => (abs(p.x) < 1.02 && abs(p.z) < 1.02 + (o.panjang() ? .52 : 0) && p.y > -.09 ? 0 : FLOOR), rupa = new T.MeshLambertMaterial();
    const jatuh = (q, dt) => { // meses, remah, bintang: jatuh dan memantul. Kelopak: melayang berayun. Tetes air: lancip ke arah geraknya.
      if (q.tunda > 0) { q.tunda -= dt; q.t = 0; q.besar = .001; return; } if (q.tunda !== undefined) q.besar = 1;
      if (q.melayang) { q.v.multiplyScalar(exp(-dt * 2.4)); q.v.y -= 2.1 * dt; q.p.x += sin(q.t * 3.6 + q.fase) * .16 * dt; q.p.z += cos(q.t * 2.9 + q.fase) * .16 * dt; } else q.v.y -= TANAH * .72 * dt;
      const y0 = q.tembus ? -9 : alasDi(q.p) + (q.tebal ?? q.s.z); q.p.addScaledVector(q.v, dt); if (q.p.y < y0 && q.v.y < 0) { q.p.y = y0; if (q.melayang || q.v.y > -.5) { q.v.set(0, 0, 0); q.w.set(0, 0, 0); q.e.x = PI / 2; } else { q.v.y *= -.38; q.v.x *= .6; q.v.z *= .6; q.w.multiplyScalar(.5); } }
      q.e.addScaledVector(q.w, dt); if (q.lancip && q.v.lengthSq() > .01) (q.q ||= new T.Quaternion()).setFromUnitVectors(Z, c.copy(q.v).normalize());
    };
    const bentukBintang = bintangGeo(), remah = kolam(ball(1, 9, 7), rupa, 150, world, jatuh), bintang = kolam(bentukBintang, new T.MeshLambertMaterial({ emissive: '#7a5200' }), 14, world, jatuh), helaian = kolam(helai(20, .1), rupa, 44, world, jatuh), air = kolam(ball(1, 10, 8), new T.MeshStandardMaterial({ roughness: .06, envMapIntensity: 1.5, transparent: true, opacity: .84 }), 170, world, jatuh);
    const tetes = (p, v, s, x) => air.tambah({ p, v, s: v3(s, s, s * acak(1.3, 2.4)), c: TETES[random() * 3 | 0], umur: acak(.7, 1.2), lancip: true, tebal: s * .4, ...x });
    const asap = kolam(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: mat.glow, transparent: true, opacity: .5, depthWrite: false }), 26, world, (q, dt) => { q.v.multiplyScalar(exp(-dt * 3.2)); q.p.addScaledVector(q.v, dt); const k = q.t / q.umur; q.besar = (.5 + k * 1.1) * (1 - k * k); q.redup = 1; (q.q ||= new T.Quaternion()).copy(cam.quaternion); });
    const debu = (p, n, w, r = .1, laju = .7) => { for (let i = 0; i < n; i++) { const h = random() * TAU, u = acak(-.2, .8), s = acak(.6, 1.3) * r; asap.tambah({ p: p.clone(), v: v3(cos(h) * laju, u * laju, sin(h) * laju), umur: acak(.45, .85), s: v3(s, s, s), c: w }); } };
    function semburat(jenis, p, arah, banyak = 1) { // pecahan saat benturan; arah: menjauh dari yang dikenai
      const arahkan = (k, naik) => arah.clone().multiplyScalar(acak(.2, 1) * k).add(v3(acak(-1, 1) * k * .75, acak(.1, 1) * naik, acak(-1, 1) * k * .75)), putar = k => v3(acak(-k, k), acak(-k, k), acak(-k, k));
      if (jenis === DONAT) { for (let i = 0; i < 34 * banyak; i++) remah.tambah({ p: p.clone(), v: arahkan(1.5, 2.4), e: putar(3), w: putar(14), s: v3(.0085, .021, .0085), c: MESES[i % 5], umur: acak(1.6, 2.8) }); for (let i = 0; i < 9 * banyak; i++) { const s = acak(.01, .026); remah.tambah({ p: p.clone(), v: arahkan(1.2, 1.7), w: putar(8), s: v3(s, s, s), c: i % 2 ? '#f3a7b4' : '#e9a05c', umur: acak(1.2, 2) }); } }
      if (jenis === SANDAL) { debu(p, 10, '#d9c4a2', .13, 1.1); for (let i = 0; i < 7; i++) { const s = acak(.028, .046); bintang.tambah({ p: p.clone(), v: arahkan(1.6, 2.2), e: putar(2), w: putar(7), s: v3(s, s, s), c: i % 2 ? '#ffd23f' : '#fff3b0', umur: acak(.8, 1.3) }); } }
      if (jenis === MIE) { for (let i = 0; i < 30 * banyak; i++) { const s = acak(.009, .021); remah.tambah({ p: p.clone(), v: arahkan(1.7, 2.3), s: v3(s, s, s), c: KUAH[i % 3], umur: acak(.9, 1.6) }); } for (let i = 0; i < 15 * banyak; i++) { const s = acak(.05, .085); helaian.tambah({ p: p.clone(), v: arahkan(1.2, 2), e: putar(3), w: putar(9), s: v3(s, s, s), c: MI[i % 3], umur: acak(1.8, 3.2), tebal: .008 }); } for (let i = 0; i < 7 * banyak; i++) remah.tambah({ p: p.clone(), v: arahkan(1.4, 2.2), e: putar(3), w: putar(9), s: v3(.016, .016, .006), c: DAUN[i % 3], umur: acak(1.6, 2.6) }); }
      if (jenis === AIR) { for (let i = 0; i < 64 * banyak; i++) tetes(p.clone(), arahkan(2, 2.5), acak(.009, .024)); debu(p, 7, '#dff3fc', .13, 1); }
      if (jenis === BUNGA) for (let i = 0; i < 26 * banyak; i++) remah.tambah({ p: p.clone(), v: arahkan(1.1, 1.9), e: putar(3), w: putar(6), s: v3(.03, .046, .006), c: KELOPAK[i % 4], umur: acak(2, 3.4), melayang: true, fase: random() * 9 });
    }

    /* ---------- barang yang lepas: jatuh, memantul di meja atau lantai, lalu diam dan menghilang ---------- */
    const lepas = [], RATA = new T.Quaternion().setFromAxisAngle(v3(1, 0, 0), -PI / 2);
    const buat = (jenis, k) => { const m = (jenis === 'tumpah' ? barang.tumpah : barang[jenis]).clone(); m.visible = true; m.scale.setScalar(k); world.add(m); return m; };
    const lepaskan = (m, jenis, v, w) => { lepas.push({ m, jenis, v, w, t: 0, diam: 0, k: m.scale.x }); if (lepas.length > 6) world.remove(lepas.shift().m); };
    function gulir(dt) {
      for (let i = lepas.length - 1; i >= 0; i--) {
        const q = lepas[i], m = q.m, r = [.062, .034, .026, .07, .09][q.jenis] * q.k; q.t += dt;
        if (!q.diam) { const n = q.jenis === BUNGA ? 1.8 : .25; q.v.multiplyScalar(exp(-dt * n)); q.v.y -= TANAH * (q.jenis === BUNGA ? .5 : 1) * dt; m.position.addScaledVector(q.v, dt); const l = q.w.length(); if (l > .01) m.quaternion.premultiply(Q.setFromAxisAngle(a.copy(q.w).divideScalar(l), l * dt)); }
        const y = alasDi(m.position) + r; if (m.position.y < y && q.v.y < 0) { const jatuhnya = -q.v.y; m.position.y = y; if (jatuhnya > .7) { o.bunyi?.(q.jenis, min(1, jatuhnya / 4), m.position); if (q.jenis === SANDAL && jatuhnya > 1.4) debu(m.position, 5, '#d9c4a2', .08, .5); } q.v.y = jatuhnya > .7 ? jatuhnya * [.42, .34, .1, .3, .26][q.jenis] : 0; q.v.x *= .62; q.v.z *= .62; q.w.multiplyScalar(.45); q.tidur = true; }
        if (q.tidur && abs(q.v.y) < 1.2) { c.set(0, q.jenis === MIE ? 1 : 0, q.jenis === MIE ? 0 : 1).applyQuaternion(m.quaternion); Q.setFromUnitVectors(c, b.set(0, c.y < 0 && q.jenis !== SANDAL ? -1 : 1, 0)).multiply(m.quaternion); m.quaternion.slerp(Q, 1 - exp(-dt * 11)); if (q.v.lengthSq() < .02 && m.position.y - y < .01) q.diam += dt; } // rebah
        const habis = clamp((q.diam - 2.2) / .35, 0, 1); m.scale.setScalar(max(.001, q.k * (1 - habis * habis))); if (habis >= 1 || q.t > 9) { world.remove(m); lepas.splice(i, 1); }
      } return lepas.length > 0;
    }

    /* ---------- peta permukaan wajah: seberapa menonjol tiap titiknya, dihitung sekali per tokoh ---------- */
    const NX = 31, NY = 37, X0 = -.33, X1 = .33, Y0 = -.06, Y1 = .74;
    function peta(f) {
      if (f.peta) return f.peta; const z = f.peta = new Float32Array(NX * NY).fill(-9), m = f.head.children[0], g = m.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, sx = (NX - 1) / (X1 - X0), sy = (NY - 1) / (Y1 - Y0), q = [v3(), v3(), v3()]; m.updateMatrix();
      for (let i = 0; i < n; i += 3) { for (let j = 0; j < 3; j++) q[j].fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(m.matrix); const [A, B, D] = q; if (max(A.z, B.z, D.z) < 0) continue;
        const ax = (A.x - X0) * sx, ay = (A.y - Y0) * sy, bx = (B.x - X0) * sx, by = (B.y - Y0) * sy, cx = (D.x - X0) * sx, cy = (D.y - Y0) * sy, d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (abs(d) < 1e-9) continue;
        for (let y = max(0, Math.ceil(min(ay, by, cy))); y <= min(NY - 1, max(ay, by, cy)); y++) for (let x = max(0, Math.ceil(min(ax, bx, cx))); x <= min(NX - 1, max(ax, bx, cx)); x++) { const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u < -.01 || v < -.01 || u + v > 1.01) continue; const h = u * A.z + v * B.z + (1 - u - v) * D.z, k = y * NX + x; if (h > z[k]) z[k] = h; } }
      for (let i = 0; i < z.length; i++) if (z[i] < 0) z[i] = 0; return z;
    }
    const tonjol = (z, x, y) => { const u = clamp((x - X0) / (X1 - X0), 0, 1) * (NX - 1.001), v = clamp((y - Y0) / (Y1 - Y0), 0, 1) * (NY - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * NX + i; return lerp(lerp(z[k], z[k + 1], p), lerp(z[k + NX], z[k + NX + 1], p), q); };

    /* ---------- bekas di wajah lawan ---------- */
    const noda = [], tempel = (f, m, umur, jalan, selesai) => { for (let i = noda.length - 1; i >= 0; i--) if (noda[i].f === f && noda[i].jenis === m.userData.jenis) hapus(i); f.head.add(m); noda.push({ f, m, umur, jalan, selesai, t: 0, jenis: m.userData.jenis }); }, hapus = i => { const { m } = noda.splice(i, 1)[0]; m.removeFromParent(); if (m.userData.punya) { m.geometry.dispose(); m.material.dispose(); } };
    const gula = new T.MeshStandardMaterial({ color: '#f58fa6', roughness: .14, envMapIntensity: 1.15 }), capTex = CAP(), capM = new T.MeshLambertMaterial({ map: capTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const basah = new T.MeshStandardMaterial({ color: '#a5dcf7', roughness: .05, envMapIntensity: 1.7, transparent: true, opacity: .5, depthWrite: false });
    const contoh = [gula, capM, basah].map(b => { const m = new T.Mesh(new T.PlaneGeometry(.01, .01), b); m.visible = m.frustumCulled = false; world.add(m); return m; }); // bahan aslinya tidak pernah dibuang: kalau dibuang, browser merakit ulang shadernya di setiap lemparan dan gambarnya tersendat
    function lelehan(f, x0, y0, bahan = gula, jenis = DONAT, umur = 5.6, titis) { // gula donat atau air: menempel mengikuti lekuk wajah lalu meleleh turun
      const z = peta(f), R = 9, N = 44, P = new Float32Array((R * N + 1) * 3), I = [], g = new T.BufferGeometry(), fase = random() * 9, tetes = [[-1.95, .1, .16], [-1.45, .17, .13], [-1.02, .08, .15], [-2.5, .05, .2]]; for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(0, 1 + i, 1 + j); for (let r = 0; r < R - 1; r++) { const p = 1 + r * N, q = p + N; I.push(p + i, q + i, p + j, p + j, q + i, q + j); } }
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); const m = new T.Mesh(g, bahan.clone()); m.userData = { jenis, punya: true }; m.frustumCulled = false;
      const bentuk = (cair, k) => { for (let i = 0; i <= R * N; i++) { const r = i ? 1 + ((i - 1) / N | 0) : 0, h = i ? ((i - 1) % N) / N * TAU - PI : 0, u = r / R; let L = .118 + .016 * sin(h * 3 + fase) + .011 * sin(h * 5 + fase * 2); for (const [s, l, w] of tetes) L += l * cair * exp(-(((h - s) / w) ** 2)); L *= k; const x = x0 + cos(h) * L * u, y = y0 + sin(h) * L * u - cair * .025, bulat = sqrt(max(0, 1 - u ** 3)), ujung = u > .5 && y < y0 - .13 ? 1.25 : 1; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = tonjol(z, x, y) + (.026 * bulat * ujung - .004) * k; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
      bentuk(0, .3); tempel(f, m, umur, (t, u) => { bentuk(halus(clamp(t / umur * 1.65, 0, 1)), min(1.08 - .08 * clamp(t * 6, 0, 1), .3 + t * 9) * (1 - halus(clamp((u - .8) / .2, 0, 1)) * .98)); titis?.(t); });
    }
    function cap(f, x0, y0, putar) { // telapak sandal yang tercetak
      const z = peta(f), g = new T.PlaneGeometry(.21, .41, 10, 18), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), u = x0 + x * cos(putar) - y * sin(putar), v = y0 + x * sin(putar) + y * cos(putar); P.setXYZ(i, u, v, tonjol(z, u, v) + .012); } g.computeVertexNormals();
      const m = new T.Mesh(g, capM.clone()); m.renderOrder = 2; m.userData = { jenis: SANDAL, punya: true }; tempel(f, m, 4.6, (t, u) => { m.material.opacity = 1 - halus(clamp((u - .6) / .4, 0, 1)); });
    }
    function selip(f, m, sisi) { // bunga terselip di rambut sampai layu
      const x = sisi * .19, y = .5, z = tonjol(peta(f), x, y); m.position.set(x, y, z + .02); m.quaternion.setFromEuler(E.set(-.25, sisi * .5, -sisi * .35)); m.userData = { jenis: BUNGA }; const k = m.scale.x; tempel(f, m, 6.5, (t, u) => { m.scale.setScalar(k * (1 + .22 * sin(min(1, t * 5) * PI)) * (1 - halus(clamp((u - .92) / .08, 0, 1)) * .99)); m.rotation.z = -sisi * .35 + sin(t * 9) * .12 * exp(-t * 2); });
    }

    function topi(g, balik) { // mangkok terbalik di kepala dengan mie menjuntai, bergoyang, lalu tergelincir
      const m = buat('tumpah', 1), y = min(g.puncak - .03, .72), sisi = random() < .5 ? -1 : 1; m.userData = { jenis: MIE }; let lalu = 0;
      tempel(g, m, 2.3, t => { const k = min(1, t / .26), s = 1.45 * (1 + .22 * sin(k * PI)), l = max(0, t - 1.9) / .4; m.scale.set(s, 1.45 * 1.45 / s, s); m.position.set(sisi * l * l * .16, y + .12 * (1 - k) - l * l * .05, 0); m.rotation.set(0, 0, .1 * sisi + sin(t * 15) * .07 * exp(-t * 1.3) - sisi * l * l * .75); if (t - lalu > .16 && t < 1.9) { lalu = t; remah.tambah({ p: g.head.localToWorld(v3(acak(-.24, .24), y - .16, acak(.05, .27))), v: v3(0, -.2, 0), s: v3(.011, .016, .011), c: KUAH[random() * 3 | 0], umur: 1.1 }); } }, () => { world.attach(m); m.scale.setScalar(1.45); lepaskan(m, MIE, v3(-sisi, 0, 0).applyQuaternion(g.root.quaternion).multiplyScalar(-1.1).addScaledVector(balik, .7).setY(1.1), v3(3, 1, -sisi * 5)); });
    }
    function kuyup(g, x) { // air mengalir di wajah dan menetes dari dagu
      let lalu = .2; lelehan(g, x, .38, basah, AIR, 3.6, t => { if (t - lalu < .1 || t > 3) return; lalu = t + t * .05; tetes(g.head.localToWorld(v3(acak(-.17, .17), acak(-.02, .06), acak(.17, .27))), v3(0, -.25, 0), acak(.008, .014), { umur: 1 }); });
    }

    /* ---------- bekas di layarku: digambar rata di depan kamera, setelah semua efek ---------- */
    const kaca = new T.Scene(), datar = new T.OrthographicCamera(-1, 1, 1, -1, -5, 5), NB = 16, titik = Array.from({ length: NB }, () => new T.Vector4(0, 9, 0, 1)); let aspek = 1;
    const sirup = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { b: { value: titik }, as: { value: 1 }, tebal: { value: 1 }, w1: { value: v3() }, w2: { value: v3() } }, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `precision highp float; varying vec2 u; uniform vec4 b[${NB}]; uniform float as, tebal; uniform vec3 w1, w2; // tiap gumpalan: x, y, jari-jari, kelonjongan ke atas (ekor lelehan)
        void main(){ vec2 p = vec2(u.x * as, u.y); float f = 0.; vec2 g = vec2(0.); for (int i = 0; i < ${NB}; i++) { vec4 q = b[i]; if (q.z < .002) continue; vec2 d = p - q.xy; if (d.y > 0.) d.y /= q.w; float r = q.z * q.z, l = dot(d, d) + r * .06, e = r / l; e *= e; f += e; g += d * e / l; }
          float k = smoothstep(.82, 1.02, f); if (k <= 0.) discard; float t = clamp((f - .9) / 2.4, 0., 1.); vec3 n = normalize(vec3(g / max(f, .001) * .11 * (1. - t * .8), .55 + t)); // tepinya membulat, tengahnya rata
          vec3 L = normalize(vec3(-.5, .75, .75)), H = normalize(L + vec3(0., 0., 1.)); float dif = .76 + .32 * max(0., dot(n, L)), s = pow(max(0., dot(n, H)), 70.), rim = pow(1. - n.z, 2.);
          vec3 c = mix(w1, w2, t) * dif + vec3(1.) * s * .95 + mix(w2, vec3(1.), .6) * rim * .3; gl_FragColor = vec4(c, k * (.86 + .14 * t) * tebal); }` })); sirup.frustumCulled = false; sirup.visible = false; kaca.add(sirup);
    const kabut = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { w: { value: new T.Color('#fff') }, k: { value: 0 }, r: { value: 0 }, pusat: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'precision highp float; varying vec2 u; uniform vec3 w; uniform float k, r; uniform vec2 pusat; void main(){ float l = length(u - pusat); gl_FragColor = vec4(w, k * mix(smoothstep(1.9, .1, l), smoothstep(.45, 1.5, l), r)); }' })); kabut.frustumCulled = false; kabut.visible = false; kabut.renderOrder = -1; kaca.add(kabut); // kilat saat kena (r 0) dan tepi layar yang berwarna (r 1)
    const sol = new T.Mesh(new T.PlaneGeometry(1, 2), new T.MeshBasicMaterial({ map: capTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); sol.frustumCulled = false; sol.visible = false; kaca.add(sol);
    const kilap = new T.ShaderMaterial({ transparent: true, depthTest: true, // tembus supaya digambar setelah gulanya
      vertexShader: 'varying vec3 n, w; void main(){ n = normalize(mat3(instanceMatrix) * normal); w = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; varying vec3 n, w; void main(){ vec3 m = normalize(n); if (m.z < 0.) m = -m; float d = .66 + .4 * max(0., dot(m, normalize(vec3(-.5, .75, .7)))); gl_FragColor = vec4(pow(w, vec3(1. / 2.2)) * d + pow(max(0., dot(m, normalize(vec3(-.27, .4, .88)))), 40.) * .35, 1.); }', side: T.DoubleSide });
    const jalanKaca = (q, dt, t) => q.jalan(q, dt, t), mesesK = kolam(new T.CapsuleGeometry(.5, 1.5, 4, 10), kilap, 34, kaca, jalanKaca), kelopakK = kolam((() => { const g = new T.SphereGeometry(1, 16, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setXYZ(i, x * (.62 + .22 * y) * (1 - max(0, y - .8) * 1.4 * (1 - abs(x))), y, P.getZ(i) * .07 + x * x * .34 - y * .08); } g.computeVertexNormals(); return g; })(), kilap, 30, kaca, jalanKaca), bintangK = kolam(bentukBintang, kilap, 9, kaca, jalanKaca);
    const mieK = kolam(helai(40, .055), kilap, 30, kaca, jalanKaca), CAIR = { [DONAT]: [[.95, .43, .57], [1, .64, .74], 1, 2.2], [MIE]: [[.78, .4, .08], [.98, .72, .32], .86, 1.5], [AIR]: [[.36, .66, .88], [.78, .92, 1], .5, 1.1] }; let cairan = CAIR[DONAT]; // warna gelap, warna terang, pekatnya, detik sebelum surut
    for (const x of [mesesK, kelopakK, bintangK, mieK]) x.m.renderOrder = 3;
    const ember = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { y: { value: 2 }, as: { value: 1 }, m: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `precision highp float; varying vec2 u; uniform float y, as, m; // di dalam ember yang terbalik: gelap ke atas, tepinya menangkap cahaya dari meja
        void main(){ float x = u.x * min(as, 1.7) / 1.7, t = u.y - y - x * m - .2 * x * x; if (t < -.03) discard; float bibir = smoothstep(-.03, -.022, t) * (1. - smoothstep(.016, .03, t)), cahaya = exp(-max(t, 0.) * 2.1), garis = .5 + .5 * sin(max(t, 0.) * 44. + x * 2.); vec3 c = mix(vec3(.03, .07, .13), vec3(.2, .46, .74), cahaya * (.62 - .3 * x * x)) + garis * .018 * cahaya; c = mix(c, vec3(.82, .93, 1.), bibir * (.85 - .4 * x * x)); gl_FragColor = vec4(c, smoothstep(-.03, -.024, t)); }` })); ember.frustumCulled = false; ember.visible = false; ember.renderOrder = 5; kaca.add(ember); let emberT = -1, emberL = 4;
    let gumpal = [], cairT = -1, solT = -1, kilatT = -1, kilat = null, tepiT = -1, tepi = null;
    const kilatkan = (w, k, l) => { kilat = { w, k, l, p: [0, .1] }; kilatT = 0; }, lubang = l => { emberT = 0; emberL = l; }; // lubang: ember menutup kepalaku selama l detik
    function pusing(umur) { const A = aspek; for (let i = 0; i < 7; i++) { const h0 = i / 7 * TAU; bintangK.tambah({ umur, c: i % 2 ? '#ffd23f' : '#fff1a8', s: v3(.055, .055, .055), jalan: (q, dt) => { const t = q.t, r = min(1, t * 5), h = h0 + t * 3.1; q.p.set(cos(h) * .62 * min(1.15, A * .95) * r, .5 + sin(h) * .13 * r, 2 + sin(h)); q.e.set(0, t * 4 + i, sin(t * 3 + i) * .4); q.redup = min(1, (q.umur - t) * 2.5) * min(1, t * 7) * (.78 - sin(h) * .25); } }); } } // bintang berputar di atas mata
    function kena(jenis, sx) { // sx: dari sisi mana datangnya, -1 kiri sampai 1 kanan
      const A = aspek, px = clamp(sx, -.8, .8) * A * .45, py = .12; kilat = { w: ['#ffe3ea', '#fff4dc', '#ffe9f1', '#ffe9c4', '#e2f5ff'][jenis], k: [.75, .85, .5, .8, .85][jenis], l: [.28, .2, .5, .24, .34][jenis], p: [px / A, py] }; kilatT = 0;
      if (CAIR[jenis]) {
        cairan = CAIR[jenis]; sirup.material.uniforms.w1.value.set(...cairan[0]); sirup.material.uniforms.w2.value.set(...cairan[1]); const deras = [1, 0, 0, 1.6, 3.2][jenis]; cairT = 0; const lebar = min(1, A), R = [.3, 0, 0, .23, .2][jenis] * (.65 + .35 * lebar); gumpal = [{ x: px, y: py, r: R, v: .035 }]; for (let i = 1; i < NB; i++) { const h = i * 2.4 + random(), jauh = i < 7 ? acak(.75, 1.15) * R * 1.25 : acak(1.6, 3.1) * R; gumpal.push({ x: px + cos(h) * jauh * (A > 1 ? 1.25 : .8), y: py + sin(h) * jauh * .9, r: i < 7 ? acak(.36, .55) * R : acak(.1, .26) * R, v: i < 7 ? acak(.03, .3) : acak(.02, .2) }); } if (jenis === AIR) gumpal.forEach((g, i) => { if (i) { const h = i * 2.4 + random(), d = sqrt(i / NB); g.x = clamp(px + cos(h) * d * A * 1.05, -A, A); g.y = clamp(py + .15 + sin(h) * d, -.7, 1); g.r = acak(.05, .13) * (.6 + .4 * lebar); } }); for (const g of gumpal) { g.x0 = g.x; g.y0 = g.y; g.w = 1; g.v *= deras; g.lambat = acak(.15, .9) / deras; }
        if (jenis === MIE) for (let i = 0; i < 26; i++) { // separuhnya menjuntai dari mangkok di atas kepalaku, sisanya menempel lalu melorot
          const atas = i < 15, l = atas ? acak(.26, .52) : acak(.12, .2), x = atas ? ((i + .5) / 15 * 2 - 1) * min(A * .92, 1.15) + acak(-.05, .05) : px + acak(-.5, .5) * min(1, A), y = atas ? 1.04 - l : py + acak(-.35, .3), r = atas ? 0 : random() * TAU, fase = random() * 9, tahan = atas ? acak(2, 2.6) : acak(.6, 1.6);
          mieK.tambah({ umur: tahan + 1.3, c: MI[i % 3], s: v3(l, l, l), jalan: (q, dt) => { const t = q.t, k = 1 - (1 - min(1, t * 6)) ** 3, j = max(0, t - tahan), g = atas ? sin(t * 5.2 + fase) * .16 * exp(-t * .7) + sin(t * 1.7 + fase) * .03 : 0; q.p.set((atas ? x : lerp(px, x, k)) + sin(g) * l, (atas ? y + (1 - k) * l * 2.2 : lerp(py, y, k) - t * t * .012) - j * j * 2.3, 1 + i * .01); q.e.set(0, 0, r + g + j * (i % 2 ? 1 : -1)); q.redup = atas ? 1 : k; } });
        }
        if (jenis === AIR) { tepi = { w: '#58b4e8', k: .5, l: 2.4 }; tepiT = 0; return; }
        const BIJI = jenis === MIE ? DAUN : MESES; for (let i = 0; i < (jenis === MIE ? 12 : 30); i++) { const g = gumpal[i % 8], h = random() * TAU, d = sqrt(random()) * g.r * .82, s = acak(.02, .025) * (.8 + .4 * lebar), dx = cos(h) * d, dy = sin(h) * d; mesesK.tambah({ umur: 3.3 + random() * .5, c: BIJI[i % BIJI.length], e: v3(acak(-.4, .4), 0, random() * TAU), s: v3(s, s * 1.25, s), p: v3(px, py, 1), jalan: (q, dt) => { const k = min(1, q.t * 9), t = q.t; q.p.set(lerp(px, g.x + dx, k), lerp(py, g.y + dy, k) - max(0, t - 2.3) ** 2 * .9, 1); q.redup = min(1, (q.umur - t) * 3) * min(1, t * 12); } }); }
      }
      if (jenis === SANDAL) { solT = 0; sol.userData = { x: px, y: py, a: acak(-.5, .5) - sx * .3 }; tepi = { w: '#5a1f12', k: .5, l: 1.5 }; tepiT = 0; pusing(2.4); }
      if (jenis === BUNGA) { tepi = { w: '#ff9dba', k: .42, l: 2.6 }; tepiT = 0; for (let i = 0; i < 28; i++) { const h = i * 2.4, d = sqrt((i + .6) / 28), x = clamp(px + cos(h) * d * max(A, .7) * .95, -A * .97, A * .97), y = clamp(py + sin(h) * d * .95, -.95, .95), s = acak(.06, .125) * (.75 + .25 * min(1, A)), tahan = acak(.5, 1.9), r = random() * TAU; kelopakK.tambah({ umur: tahan + 2.6, c: KELOPAK[i % 4], s: v3(s, s, s), jalan: (q, dt) => { const k = 1 - (1 - min(1, q.t * 5.5)) ** 3, l = max(0, q.t - tahan); q.p.set(lerp(px, x, k) + sin(l * 2.7 + i) * .13 * min(1, l), lerp(py, y, k) - l * .12 - l * l * .34, 1 + i * .02); q.e.set(sin(l * 2.3 + i) * 1.1 * min(1, l * 1.5), sin(l * 1.9 + i * 2) * .9 * min(1, l * 1.5), r + (1 - k) * 5 + l * .7); q.redup = (.3 + .7 * k); } }); } }
    }
    function langkahKaca(dt, t) {
      let ada = false; datar.left = -aspek; datar.right = aspek; datar.updateProjectionMatrix(); sirup.material.uniforms.as.value = aspek;
      if (cairT >= 0) { cairT += dt; const k = cairT; gumpal.forEach((g, i) => { const mulai = max(0, k - g.lambat), jauh = g.v * (mulai < 1 ? mulai * mulai * .5 : mulai - .5), masuk = min(1, k * (i ? 7 : 11)), e = 1 - (1 - masuk) ** 3; titik[i].set(lerp(gumpal[0].x0, g.x0, e), lerp(gumpal[0].y0, g.y0, e) - jauh, g.r * (e * (1 + .16 * sin(min(1, k * 4) * PI))) * (1 - halus(clamp((k - cairan[3] - g.lambat * .5) / 1.3, 0, 1))), 1 + min(3.4, jauh / g.r * 1.3)); g.x = titik[i].x; g.y = titik[i].y; }); sirup.material.uniforms.tebal.value = cairan[2] * (1 - halus(clamp((k - cairan[3] - .8) / .9, 0, 1))); sirup.visible = true; ada = true; if (k > 4) { cairT = -1; sirup.visible = false; } }
      if (solT >= 0) { solT += dt; const u = sol.userData, k = min(1, solT * 9), s = (1.7 - .7 * (1 - (1 - k) ** 3)) * min(.92, .55 + aspek * .24) * .72; sol.position.set(u.x, u.y - max(0, solT - 1.2) * .05, .5); sol.rotation.z = u.a; sol.scale.setScalar(s); sol.material.opacity = k * (1 - halus(clamp((solT - 1.1) / 1.3, 0, 1))); sol.visible = true; ada = true; if (solT > 2.4) { solT = -1; sol.visible = false; } }
      if (emberT >= 0) { emberT += dt; const u = ember.material.uniforms, k = min(1, emberT / .3), l = halus(clamp((emberT - emberL + .3) / .3, 0, 1)), g = exp(-max(0, emberT - .3) * 2.4); u.as.value = aspek; u.y.value = lerp(1.4, -.3, k * k) + l * 1.8 + (k < 1 ? 0 : abs(sin((emberT - .3) * 13)) * .16 * g) + sin(emberT * 2.1) * .025; u.m.value = sin(emberT * 9) * .12 * g + sin(emberT * 1.7) * .05; ember.visible = ada = true; if (emberT > emberL) { emberT = -1; ember.visible = false; } }
      const w = kabut.material.uniforms; kabut.visible = false; if (kilatT >= 0) { kilatT += dt; const k = 1 - kilatT / kilat.l; if (k <= 0) kilatT = -1; else { w.w.value.set(kilat.w).convertLinearToSRGB(); w.k.value = kilat.k * k * k; w.r.value = 0; w.pusat.value.set(...kilat.p); kabut.visible = ada = true; } } else if (tepiT >= 0) { tepiT += dt; const k = 1 - tepiT / tepi.l; if (k <= 0) tepiT = -1; else { w.w.value.set(tepi.w).convertLinearToSRGB(); w.k.value = tepi.k * k; w.r.value = 1; w.pusat.value.set(0, 0); kabut.visible = ada = true; } }
      for (const x of [mesesK, kelopakK, bintangK, mieK]) ada = x.langkah(dt, t) || ada; return ada;
    }

    /* ---------- lemparan ---------- */
    const JURU = new T.Object3D(), hadapkan = (q, arah) => { JURU.position.set(0, 0, 0); JURU.lookAt(arah); q.copy(JURU.quaternion); }, qs = new T.Quaternion(), SUMBU = [v3(0, 0, 1), v3(1, 0, 0), v3(0, 0, 1), v3(1, 0, 0), v3(1, 0, 0)];
    async function ayun(f, m, jenis) { // ancang-ancang ke belakang, lalu tangannya melecut ke depan
      const s = f.aku ? 0 : 1, h = f.hand[s], asal = h.clone(), ke = p => (f.aku ? f.root.worldToLocal(cam.localToWorld(v3(...p))) : v3(...p)), A = f.aku ? [.4, -.13, -.62] : [.5, 1.16, .02], B = f.aku ? [.13, -.03, -1.12] : [.26, 1.2, .8], besar = f.aku ? .62 : 1.05;
      const ikut = k => { f.root.updateWorldMatrix(true, false); m.position.copy(f.root.localToWorld(a.copy(h).add(b.set(0, .085, .05)))); m.quaternion.copy(f.aku ? cam.quaternion : f.root.quaternion); m.rotateZ(k); m.scale.setScalar(max(.001, besar * min(1, k * 2.2))); o.stir(80); };
      m.scale.setScalar(.001); await tween(230, k => { h.lerpVectors(asal, ke(A), k); ikut(k); }, EASE.out); await tween(95, k => { h.lerpVectors(ke(A), ke(B), k); ikut(1); }, EASE.sine); m.rotation.order = 'XYZ'; setTimeout(() => o.relax(f, 420, s), 60);
    }
    // f: pelempar, g: yang dituju (null: diriku di kamera lama, titiknya p0 dan p1). kena dipanggil tepat saat mendarat.
    async function lempar(jenis, { f, g, p0, p1, kena: lapor }) {
      if (o.diam()) { lapor?.(); if (g && !g.aku) o.mood(g, RAUT[jenis], 1500); return; }
      const tukar = x => { const y = buat('tumpah', x.scale.x); y.position.copy(x.position); world.remove(x); return y; }; // mangkok penuh menjadi mangkok terbalik
      let m = buat(jenis, 1); const kepadaku = g?.aku; if (f) await ayun(f, m, jenis); const dari = f ? m.position.clone() : p0.clone(), sisi = v3(), titikTuju = () => {
        if (kepadaku) { a.copy(dari).sub(cam.position).normalize(); b.set(0, 0, -1).applyQuaternion(cam.quaternion); return a.lerp(b, .45).normalize().multiplyScalar(.3).add(cam.position).clone(); } // selalu masuk ke pandangan, dari arah pelemparnya
        if (!g) return p1.clone(); g.head.updateWorldMatrix(true, false); if (jenis !== BUNGA && !sisi.lengthSq()) { const d = g.head.worldToLocal(dari.clone()); sisi.set(clamp(d.x * .06, -.1, .1), acak(-.03, .05), 0); } return g.head.localToWorld(v3(sisi.x, .34 + sisi.y, .3));
      };
      const tersentak = (datang, keras) => { const d = g.root.worldToLocal(g.root.position.clone().add(datang)); g.pukul = g.pukul || { x: 0, z: 0, vx: 0, vz: 0 }; g.pukul.vx -= clamp(-d.z, .3, 1) * 9 * keras; g.pukul.vz -= clamp(d.x, -1, 1) * 8 * keras + acak(-1, 1); o.mood(g, 'oh', 900); setTimeout(() => o.mood(g, RAUT[jenis], 1700), 760); o.stir(6500); };
      const jauh = dari.distanceTo(titikTuju()), lama = clamp(330 + jauh * 95, 420, 760), naik = clamp(jauh * .17, .18, .62), s0 = m.scale.x, s1 = kepadaku ? .8 : 1.15, putaran = [15, -TAU * 2, 7, 0, 0][jenis], arah = v3(), sebelum = dari.clone(), v = v3(); let jejak = 0, lalu = 0;
      if (jenis === AIR) { // airnya melesat dari gelas, gelasnya sendiri lepas dari tangan
        const l = clamp(lama * .82, 330, 600) / 1000, g0 = TANAH * .72, t = titikTuju(); m.layers.disableAll(); for (let i = 0; i < 78; i++) { const s = acak(.012, .03), u = l * acak(.94, 1.06), p = dari.clone().add(v3(acak(-.05, .05), acak(-.02, .09), acak(-.05, .05))), v0 = t.clone().add(v3(acak(-.13, .13), acak(-.1, .15), acak(-.13, .13))).sub(p).divideScalar(u); v0.y += g0 * u / 2; tetes(p, v0, s, { umur: u, redup: 1, tunda: i / 78 * .16 + .001, tembus: true }); }
        arah.copy(t).sub(dari).setY(0).normalize(); lepaskan(m, AIR, arah.clone().multiplyScalar(1.3).add(v3(0, 1.5, 0)), v3(arah.z * 6, 2, -arah.x * 6)); await tween(l * 1000, () => o.stir(120), x => x); lapor?.(); const p = titikTuju(), datang = arah.clone(); datang.y = -.2;
        if (kepadaku) { const sx = cam.worldToLocal(dari.clone()).normalize().x; kena(AIR, clamp(sx * 1.4, -1, 1)); o.mata?.hentak(sx * 2, 2.2, sx * 2); return o.stir(5000); }
        semburat(AIR, p, datang.clone().multiplyScalar(-1).setY(0).normalize()); if (!g) return o.stir(4000); tersentak(datang, .7); return kuyup(g, sisi.x);
      }
      const pose = k => { const t = titikTuju(); sebelum.copy(m.position); m.position.lerpVectors(dari, t, k); m.position.y += 4 * naik * k * (1 - k); arah.copy(t).sub(dari); arah.y += 4 * naik * (1 - 2 * k); hadapkan(m.quaternion, jenis === SANDAL ? c.copy(arah).negate() : jenis === MIE ? c.copy(arah).setY(0) : arah); m.quaternion.multiply(qs.setFromAxisAngle(SUMBU[jenis], jenis === MIE ? sin(k * 15) * .22 * (1 - k) - .3 * sin(k * PI) + halus(clamp((k - .55) / .45, 0, 1)) * 2.7 : putaran * k)); if (jenis !== SANDAL && jenis !== MIE) m.quaternion.multiply(qs.setFromAxisAngle(b.set(1, 0, 0), sin(k * 19) * .28 * (1 - k))); m.scale.setScalar(lerp(s0, s1, min(1, k * 2)));
        if (k > lalu) v.copy(m.position).sub(sebelum).divideScalar(max(.004, (k - lalu) * lama / 1000)); lalu = k; jejak += m.position.distanceTo(sebelum); if (jejak > .13 && k > .06 && k < .93) { jejak = 0; const p = m.position.clone().add(v3(acak(-.05, .05), acak(-.05, .05), acak(-.05, .05))); if (jenis === DONAT) remah.tambah({ p, v: v.clone().multiplyScalar(.14), e: v3(random() * 6, 0, random() * 6), w: v3(9, 4, 6), s: v3(.008, .02, .008), c: MESES[random() * 5 | 0], umur: 1.3 }); else if (jenis === BUNGA) remah.tambah({ p, v: v.clone().multiplyScalar(.12), e: v3(random() * 6, 0, random() * 6), w: v3(3, 2, 4), s: v3(.026, .04, .006), c: KELOPAK[random() * 4 | 0], umur: 2, melayang: true, fase: random() * 9 }); else if (jenis === MIE) { remah.tambah({ p, v: v.clone().multiplyScalar(.2), s: v3(.012, .012, .012), c: KUAH[random() * 3 | 0], umur: 1.1 }); if (random() < .45) helaian.tambah({ p: p.clone(), v: v.clone().multiplyScalar(.16), e: v3(random() * 6, 0, random() * 6), w: v3(7, 3, 5), s: v3(.05, .05, .05), c: MI[random() * 3 | 0], umur: 1.4, tebal: .008 }); } else asap.tambah({ p, v: v3(), umur: .4, s: v3(.06, .06, .06), c: '#e8dcc4' }); } o.stir(120); };
      m.position.copy(dari); await tween(lama, pose, x => x); const datang = v.clone().normalize(); if (!datang.lengthSq()) datang.copy(titikTuju()).sub(dari).normalize(); lapor?.(); const p = m.position.clone();
      if (kepadaku) { // kena wajahku: kilat, kepala tersentak, bekas di layar, lalu barangnya jatuh di depanku
        const l = cam.worldToLocal(dari.clone()).normalize(), sx = l.x, keras = [1, 1.75, .4, 1.35][jenis]; kena(jenis, clamp(sx * 1.4, -1, 1)); o.mata?.hentak(sx * 2.2 * keras, 2.7 * keras, sx * 2.4 * keras + acak(-1, 1) * keras); if (jenis === BUNGA) { world.remove(m); return o.stir(5000); }
        if (jenis === MIE) m = tukar(m); a.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize(); m.position.copy(cam.position).addScaledVector(a, .5).add(v3(0, -.12, 0)); m.scale.setScalar(.9); lepaskan(m, jenis, a.clone().multiplyScalar(acak(.5, .9)).add(v3(acak(-.5, .5), .9, acak(-.3, .3))), v3(acak(-7, 7), acak(-4, 4), acak(-7, 7))); return o.stir(5000);
      }
      const balik = datang.clone().multiplyScalar(-1).setY(0).normalize(); semburat(jenis, p, balik); if (!g) { if (jenis === MIE) m = tukar(m); lepaskan(m, jenis, balik.multiplyScalar(.7).add(v3(0, 1.5, 0)), v3(5, 3, 6)); return o.stir(4000); }
      // kepala tersentak ke arah lemparan, menurut sumbu kepalanya sendiri
      tersentak(datang, [.8, 1.25, .3, 1][jenis]); if (jenis === MIE) { world.remove(m); return topi(g, balik); }
      const lh = g.head.worldToLocal(p.clone());
      if (jenis === SANDAL) { cap(g, clamp(lh.x, -.1, .1), clamp(lh.y, .24, .4), acak(-.7, .7)); lepaskan(m, jenis, balik.multiplyScalar(acak(.9, 1.4)).add(v3(acak(-.4, .4), acak(1.7, 2.3), acak(-.4, .4))), v3(acak(-9, 9), acak(-5, 5), acak(-9, 9))); }
      if (jenis === BUNGA) { m.scale.setScalar(.95); selip(g, m, lh.x < 0 ? -1 : 1); }
      if (jenis === DONAT) { // menempel sebentar, merosot, lalu jatuh
        lelehan(g, clamp(lh.x, -.1, .1), clamp(lh.y, .28, .38)); const z = peta(g), x = clamp(lh.x, -.1, .1), q0 = new T.Quaternion(), k0 = m.scale.x; g.head.add(m); m.quaternion.setFromEuler(E.set(-.05, PI, .4)); q0.copy(m.quaternion);
        await tween(620, k => { const y = .33 - .15 * k * k; m.position.set(x, y, tonjol(z, x, y) + .05); m.quaternion.copy(q0).multiply(qs.setFromAxisAngle(SUMBU[1], -k * k * .5)); const e = exp(-k * 9) * .34; m.scale.set(k0 * (1 + e), k0 * (1 + e), k0 * (1 - e)); o.stir(100); }, x => x); m.scale.setScalar(k0); world.attach(m); lepaskan(m, jenis, balik.multiplyScalar(.45).add(v3(0, .2, 0)), v3(4, 1, 3));
      }
    }

    /* ---------- tiap bingkai ---------- */
    const api = {
      kaca, datar, aktif: false, lempar, semburat, debu, remah, asap, kolam, kilatkan, pusing, lubang,
      langkah(dt, t, asp) {
        aspek = asp; let ada = gulir(dt); for (const x of [remah, bintang, asap, helaian, air]) ada = x.langkah(dt, t) || ada;
        for (let i = noda.length - 1; i >= 0; i--) { const n = noda[i]; n.t += dt; if (n.t >= n.umur && n.selesai && n.f.on) { noda.splice(i, 1); n.selesai(); ada = true; } else if (n.t >= n.umur || !n.f.on) hapus(i); else { n.jalan(n.t, n.t / n.umur); ada = true; } } api.aktif = langkahKaca(dt, t); return ada || api.aktif;
      },
      bersih() { while (noda.length) hapus(0); for (const q of lepas.splice(0)) world.remove(q.m); for (const x of [remah, bintang, asap, helaian, air, mesesK, kelopakK, bintangK, mieK]) { x.isi.length = 0; x.m.visible = false; } cairT = solT = kilatT = tepiT = emberT = -1; ember.visible = sirup.visible = sol.visible = kabut.visible = api.aktif = false; },
      tampak(b) { for (const m of [...contoh, ember, sirup, kabut, sol, mesesK.m, kelopakK.m, bintangK.m, mieK.m]) m.visible = b; for (const m of [mesesK.m, kelopakK.m, bintangK.m, mieK.m]) m.count = b ? 1 : 0; api.aktif = b; }, kena,
    };
    return api;
  }
  BK.bekas = bekas;
})(self);
