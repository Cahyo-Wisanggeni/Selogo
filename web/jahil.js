// Barang jahil: muncul acak di meja, diambil, lalu dipakai mengganggu pemain lain. Juga lampu gantung dan Oyen yang bisa diusili.
// Semuanya hanya tontonan: tidak menyentuh kartu, giliran, atau aturan. Tiap gangguan paling lama sekitar 5 detik dan tidak menghalangi klik.
(function (root) {
  'use strict';
  const BK = root.BK, W = BK && BK.world; if (!W) return;
  const { T, FLOOR, TAU, ball, ring, tube, pill, rbox, lathe, put, dye, weld } = W, { sin, cos, exp, PI, abs, min, max, random, sqrt } = Math, clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), acak = (a, b) => a + random() * (b - a);
  const halus = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, antar = (t, a, b) => clamp((t - a) / (b - a), 0, 1), lenting = k => { k = clamp(k, 0, 1); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; }; // lenting: sampai dengan sedikit kelewatan
  const PETASAN = 0, KLAKSON = 1, TANGAN = 2, EMBER = 3, AYAM = 4, LAMPU = 5, OYEN = 6, PIANO = 7, PENDAR = ['#a8f08c', '#7cc4ff', '#ffc04a', '#ff5c8a']; // PENDAR: warna cahaya barang menurut kelangkaannya

  /* ---------- bentuk ---------- */
  const BENTUK = [
    () => weld(...[[-.045, 0], [.045, 0], [0, .075]].flatMap(([x, y]) => [dye(put(tube(.04, .04, .2, 18), [x, y - .02, 0], [PI / 2, 0, 0]), '#d8343c'), ...[-.085, .085].map(z => dye(put(tube(.0415, .0415, .022, 18), [x, y - .02, z], [PI / 2, 0, 0]), '#f8c451'))]), dye(put(tube(.096, .096, .03, 24), [0, .012, 0], [PI / 2, 0, 0], [1, 1, .84]), '#7a1f27'), dye(put(pill(.007, .09, 6), [0, .075, .14], [.9, 0, 0]), '#f3e3c4')),
    () => weld(dye(put(lathe([[.026, 0], [.03, .1], [.05, .17], [.1, .225], [.128, .25], [.132, .262], [.12, .256], [.046, .18], [.02, .1]], 30), [0, 0, 0], [PI / 2, 0, 0]), '#f2b73c'), dye(put(ring(.13, .008, TAU, 30, 8), [0, 0, .258]), '#ffe08a'), dye(put(tube(.03, .03, .03, 18), [0, 0, -.005], [PI / 2, 0, 0]), '#8a5a2a'), dye(put(ball(.082, 20, 14), [0, 0, -.085], [0, 0, 0], [1, 1, 1.1]), '#d8343c')),
    () => weld(dye(put(ball(1, 20, 14), [0, .1, 0], [0, 0, 0], [.088, .098, .042]), '#ffcf3f'), ...[[-.062, .2, .16], [-.021, .222, .05], [.022, .22, -.05], [.062, .196, -.17]].map(([x, y, r]) => dye(put(pill(.0225, .085, 10), [x, y, 0], [0, 0, r]), '#ffcf3f')), dye(put(pill(.025, .07, 10), [.1, .1, .012], [0, 0, -.85]), '#ffcf3f'), dye(put(ring(.05, .02, TAU, 20, 8), [0, .012, 0], [PI / 2, 0, 0]), '#e2563a')),
    () => weld(dye(lathe([[0, 0], [.21, 0], [.225, .012], [.285, .36], [.3, .368], [.3, .384], [.272, .38], [.21, .03], [0, .02]], 36), (x, y, z) => (y > .24 && y < .29 ? '#fffaf0' : '#3f8fd6')), dye(put(ring(.292, .012, TAU, 36, 8), [0, .376, 0], [PI / 2, 0, 0]), '#2a6aa8'), ...[-1, 1].map(s => dye(put(ball(.022, 10, 8), [s * .295, .33, 0]), '#f8c451')), dye(put(ring(.292, .009, PI, 30, 6), [0, .33, 0], [.95, 0, 0]), '#d9dfe6')),
    () => weld(dye(put(ball(1, 24, 16), [0, 0, 0], [-.18, 0, 0], [.125, .118, .16]), '#fffaf0'), dye(put(ball(1, 16, 12), [0, .1, .105], [0, 0, 0], [.066, .1, .066]), '#fffaf0'), dye(put(ball(.066, 18, 14), [0, .182, .118]), '#fffaf0'), ...[[.24, .135], [.262, .108], [.25, .08]].map(([y, z]) => dye(put(ball(.026, 10, 8), [0, y, z], [0, 0, 0], [.55, 1.15, 1]), '#d8343c')), dye(put(new T.ConeGeometry(.024, .062, 10), [0, .176, .198], [PI / 2, 0, 0]), '#f2a03c'), dye(put(ball(.017, 8, 8), [0, .138, .176], [0, 0, 0], [.7, 1.5, .8]), '#d8343c'), ...[-1, 1].flatMap(s => [dye(put(ball(.0145, 10, 8), [s * .046, .198, .162]), '#2c1a13'), dye(put(pill(.0085, .06, 6), [s * .05, -.14, .01]), '#f2a03c'), dye(put(pill(.0075, .035, 6), [s * .05, -.172, .03], [PI / 2, 0, 0]), '#f2a03c')]), ...[-.5, 0, .5].map(r => dye(put(ball(1, 12, 8), [r * .07, .1, -.165], [.85, 0, -r], [.026, .085, .034]), r ? '#f3e3c4' : '#ffffff'))),
  ];
  const sayapGeo = s => dye(put(ball(1, 16, 10), [s * .085, 0, -.01], [0, 0, 0], [.1, .022, .085]), '#f6ead2'), perGeo = () => weld(...Array.from({ length: 11 }, (_, i) => dye(put(ring(.045, .0085, TAU, 18, 6), [0, i / 10, 0], [PI / 2 + .16, 0, 0]), i % 2 ? '#c9d2dc' : '#aab6c4')));

  // Piano besar: badan melengkung, tuts, tutup yang bisa mengepak, dan tiga kaki. Titik nolnya di bawah badannya, tutsnya menghadap z positif.
  const lekuk = (d, k = 1) => { const s = new T.Shape(); s.moveTo(-.5 * k, -.4 * k); s.lineTo(.5 * k, -.4 * k); s.lineTo(.5 * k, .02); s.bezierCurveTo(.5 * k, .3, .16 * k, .16, .1 * k, .4 * k); s.bezierCurveTo(.04 * k, .7 * k, -.5 * k, .72 * k, -.5 * k, .36 * k); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .014, bevelThickness: .012, bevelSegments: 2, curveSegments: 14 }).rotateX(-PI / 2); };
  const pianoGeo = () => { const H = '#3a2430', kotak = (w, h, d, p, c, r = [0, 0, 0]) => dye(put(new T.BoxGeometry(w, h, d), p, r), c); return {
    badan: weld(dye(lekuk(.16), H), dye(put(lekuk(.004, .9), [0, .172, -.01]), '#d9a65a'), ...[-.3, -.2, -.1, 0, .1].map(x => kotak(.006, .006, .44 - abs(x + .15) * .5, [x, .192, -.1], '#fff0c8', [0, .12, 0])), dye(put(rbox(1.06, .075, .24, .02), [0, .02, .5]), H), ...[-1, 1].map(s => dye(put(rbox(.06, .12, .24, .02), [s * .5, .075, .5]), H)), dye(put(rbox(.94, .1, .03, .012), [0, .125, .398]), H), dye(put(rbox(.46, .17, .02, .01), [0, .275, .28], [-.32, 0, 0]), H), dye(put(rbox(.3, .12, .008, .004), [0, .285, .294], [-.32, 0, 0]), '#fffaf0'),
      ...Array.from({ length: 15 }, (_, i) => kotak(.0585, .024, .16, [(i - 7) * .0625, .07, .515], '#fffaf0')), ...Array.from({ length: 14 }, (_, i) => i).filter(i => ![2, 6, 9, 13].includes(i)).map(i => kotak(.034, .024, .095, [(i - 6.5) * .0625, .088, .482], '#2c1a13'))),
    tutup: dye(put(lekuk(.012), [.5, 0, 0]), H), // engselnya di sisi kiri
    kaki: weld(...[[-.4, .36], [.4, .36], [-.26, -.42]].flatMap(([x, z]) => [dye(put(tube(.05, .032, .27, 14), [x, -.13, z]), H), dye(put(ring(.036, .012, TAU, 16, 6), [x, -.25, z], [PI / 2, 0, 0]), '#f2b73c'), dye(put(ball(.034, 12, 9), [x, -.29, z]), '#f2b73c')])),
  }; };

  /* o: { world, cam, mat, noda, oyen, tween, EASE, stir, mood, mata, az(), spot(v), dibelakang(v), folks, suara(nama, x, titik, kuat), jam() } */
  function jahil(o) {
    const { world, cam, mat, noda, mood } = o, bentuk = BENTUK.map(f => f()), Q = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(), a = v3(), b = v3(), c = v3(), ATAS = v3(0, 1, 0), DEPAN = v3(0, 0, 1), J = new T.Object3D();
    const benda = g => { const m = new T.Mesh(g, mat.liat); m.castShadow = true; return m; }, sayap = [-1, 1].map(sayapGeo), per = perGeo(), bulat = ring(.16, .012, TAU, 36, 6);
    let gp = null; const tutupi = (g, x) => { g.tutup.rotation.z = x; };
    function buatPiano() { gp ||= pianoGeo(); const g = new T.Group(); g.tutup = benda(gp.tutup); g.tutup.position.set(-.5, .2, 0); g.kaki = benda(gp.kaki); g.add(benda(gp.badan), g.tutup, g.kaki); tutupi(g, .62); return g; }
    function buat(k) { if (k === PIANO) return buatPiano(); if (k !== AYAM) return benda(bentuk[k]); const g = new T.Group(); g.add(benda(bentuk[k])); g.sayap = sayap.map((s, i) => { const m = benda(s); m.position.set((i ? 1 : -1) * .1, .04, -.01); g.add(m); return m; }); return g; }
    const kepak = (g, x) => g.sayap.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * x; });
    const cahaya = () => { const s = new T.Sprite(new T.SpriteMaterial({ map: mat.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); s.visible = false; world.add(s); return s; }, kilat = cahaya(), bara = cahaya(), aura = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: mat.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); aura.visible = false; aura.renderOrder = 3; world.add(aura);

    /* ---------- adegan: tiap gangguan satu fungsi terhadap waktu ---------- */
    const adegan = [], pentas = (lama, jalan, habis) => { const s = { t: 0, lama, jalan, habis, sudah: new Set() }; adegan.push(s); o.stir(lama * 1000 + 300); return s; }, saat = (s, t, f) => { if ((typeof t === 'string' || s.t >= t) && !s.sudah.has(t)) { s.sudah.add(t); f(); } };
    const arahnya = (g, v = v3()) => (g.aku ? v.set(sin(o.az()), 0, cos(o.az())) : v.copy(g.home).setY(0).normalize()); // dari tengah meja ke pemainnya
    const wajah = (g, v = v3(), y = .3, z = .3) => { if (g.aku) return v.set(0, 0, -.45).applyQuaternion(cam.quaternion).add(cam.position); g.head.updateWorldMatrix(true, false); return g.head.localToWorld(v.set(0, y, z)); };
    const kamera = (x, y, z, v = v3()) => v.set(x, y, z).applyQuaternion(cam.quaternion).add(cam.position); // titik menurut pandanganku
    function pukul(g, arah, k) { if (g.aku) return; const d = g.root.worldToLocal(g.root.position.clone().add(arah)); if (!Number.isFinite(d.x + d.z)) return; g.pukul ||= { x: 0, z: 0, vx: 0, vz: 0 }; g.pukul.vx = clamp(g.pukul.vx + clamp(d.z, -1, 1) * 9 * k, -22, 22); g.pukul.vz = clamp(g.pukul.vz - clamp(d.x, -1, 1) * 8 * k, -22, 22); }
    const kejut = (x, y, z) => o.mata?.hentak(x, y, z), kesal = (g, nanti = 700, m = 'marah') => { if (g.aku) return; mood(g, 'oh', nanti + 60); setTimeout(() => { if (g.on) mood(g, m, 1700); }, nanti); };
    const bulu = (p, n, laju = 1) => { for (let i = 0; i < n; i++) noda.remah.tambah({ p: p.clone(), v: v3(acak(-1, 1) * laju, acak(.2, 1.4) * laju, acak(-1, 1) * laju), e: v3(random() * 6, 0, random() * 6), w: v3(3, 2, 4), s: v3(.02, .046, .006), c: i % 3 ? '#fffaf0' : '#f3dcb4', umur: acak(1.6, 2.8), melayang: true, fase: random() * 9 }); };
    // Kartu di tangan g terlepas, berhamburan di meja, lalu dipungut satu per satu. Yang terlihat jatuh hanya tiruannya: kartu aslinya disembunyikan sebentar, jadi isi tangan dan aturannya tidak berubah.
    function lepasKartu(g) {
      const d = arahnya(g), s = v3().crossVectors(ATAS, d), n = g.cards.length, K = o.bolehLepas(g) ? g.cards.map((m, i) => { const c = o.kartu(); c.geometry = m.geometry; m.getWorldPosition(c.position); m.getWorldQuaternion(c.quaternion); const k = m.getWorldScale(v3()).x; c.scale.setScalar(k); world.add(c); m.visible = false; const x = (i - (n - 1) / 2) * .27 + acak(-.05, .05);
        return { m, c, k, dari: c.position.clone(), q0: c.quaternion.clone(), ke: d.clone().multiplyScalar(acak(.6, .82)).addScaledVector(s, x).setY(.012 + i * .006), q1: new T.Quaternion().setFromEuler(E.set(0, Math.atan2(d.x, d.z) + acak(-.6, .6), 0)).multiply(Q2.setFromAxisAngle(v3(1, 0, 0), -PI / 2)), putar: v3(acak(-1, 1), acak(-1, 1), acak(-1, 1)).normalize(), lama: acak(.46, .62), naik: 0, sudah: false }; }) : [];
      const tamat = q => { if (q.sudah) return; q.sudah = true; q.m.visible = true; world.remove(q.c); };
      return { K, jatuh(u) { for (const q of K) { if (q.sudah) continue; if (!g.cards.includes(q.m)) { tamat(q); continue; } const k = antar(u, 0, q.lama), l = 1 - (1 - k) ** 1.6; q.c.geometry = q.m.geometry; q.c.position.lerpVectors(q.dari, q.ke, l); q.c.position.y += 4 * .34 * k * (1 - k) + (k >= 1 ? abs(sin((u - q.lama) * 16)) * .035 * exp(-(u - q.lama) * 9) : 0); q.c.quaternion.slerpQuaternions(q.q0, q.q1, l).multiply(Q.setFromAxisAngle(q.putar, (1 - k) * k * 14)); q.c.scale.setScalar(lerp(q.k, max(q.k, .2), k)); } }, // k: sampai di meja
        pungut(u, i) { const q = K[i]; if (!q || q.sudah) return null; if (!g.cards.includes(q.m)) { tamat(q); return null; } const k = halus(antar(u, 0, .3)); q.m.getWorldPosition(a); q.m.getWorldQuaternion(Q); q.c.position.lerpVectors(q.ke, a, k); q.c.position.y += sin(k * PI) * .12; q.c.quaternion.slerpQuaternions(q.q1, Q, k); q.c.scale.setScalar(lerp(max(q.k, .2), q.k, k)); if (u >= .3) { tamat(q); return null; } return q.c.position; },
        habis() { K.forEach(tamat); } };
    }
    const lubang = noda.lubang; // ember dari dalam: digambar di layar (bekas.js)
    let padam = 0, bayang = 0; // lampu dimatikan, dan bayangan piano di atas kepalaku

    const LAKON = {
      [PETASAN](f, g, kena) { // dilempar ke depan orangnya, sumbunya mendesis, lalu meledak
        const m = buat(PETASAN), d = arahnya(g), s = v3().crossVectors(ATAS, d), ke = d.clone().multiplyScalar(g.aku ? .5 : .66).addScaledVector(s, g.aku ? -.16 : acak(-.12, .12)).setY(.05), dari = f ? (f.aku ? kamera(.3, -.3, -.6) : f.root.localToWorld(v3(.3, .95, .5))) : ke.clone().setY(2), ujung = v3(); world.add(m);
        pentas(3.2, (t, dt, S) => {
          if (t < 1.75) { const k = antar(t, 0, .5), p = k < 1 ? 0 : 1; m.position.lerpVectors(dari, ke, k); m.position.y += 4 * .42 * k * (1 - k) + (p ? abs(sin((t - .5) * 13)) * .06 * exp(-(t - .5) * 7) : 0); m.rotation.set((1 - k) * 9, .5 + (1 - k) * 4, 0); const g0 = antar(t, .9, 1.75); m.scale.setScalar(1.15 + g0 * .22 * (1 + sin(t * 46)) * .5); m.updateMatrixWorld();
            m.localToWorld(ujung.set(0, .11, .175)); bara.visible = true; bara.position.copy(ujung); bara.material.color.set(sin(t * 60) > 0 ? '#ffd76a' : '#ff8a3c'); bara.scale.setScalar(.2 + random() * .14); if (random() < dt * 60) noda.remah.tambah({ p: ujung.clone(), v: v3(acak(-.7, .7), acak(.2, 1.1), acak(-.7, .7)), s: v3(.006, .006, .006), c: '#ffe08a', umur: .4 }); saat(S, .5, () => o.suara('sumbu', 0, m.position)); }
          saat(S, 1.75, () => { m.visible = bara.visible = false; kilat.visible = true; kilat.position.copy(ke).setY(.2); kilat.material.color.set('#ffe2a0'); noda.debu(kilat.position, 16, '#efe4d4', .3, 2.6); noda.semburat(1, kilat.position, v3(0, 1, 0));
            for (let i = 0; i < 46; i++) noda.remah.tambah({ p: kilat.position.clone(), v: v3(acak(-1, 1) * 2.4, acak(.8, 3.6), acak(-1, 1) * 2.4), e: v3(random() * 6, random() * 6, 0), w: v3(acak(-9, 9), acak(-9, 9), 5), s: v3(.014, .02, .003), c: ['#d8343c', '#d8343c', '#f8c451', '#fffaf0'][i % 4], umur: acak(1.6, 2.9) });
            o.suara('ledak', 0, ke, g.aku ? 1 : .8); for (const q of o.folks()) if (q !== f || q === g) { b.copy(q.home || d).setY(0).sub(ke).setY(0).normalize(); pukul(q, b, q === g ? 1.7 : .5); if (!q.aku) q === g ? kesal(q, 900) : mood(q, 'oh', 900); }
            if (g.aku) { noda.kilatkan('#fff1cf', .8, .4); kejut(acak(-1, 1), 4.4, acak(-2, 2)); } else kejut(acak(-.5, .5), 1.3, acak(-.6, .6)); kena(); });
          if (t > 1.75) { const k = antar(t, 1.75, 2.1); kilat.scale.setScalar(.6 + 2.3 * sqrt(k)); kilat.material.opacity = 1 - k; if (k >= 1) kilat.visible = false; if (!g.aku && t < 2.9 && random() < dt * 16) noda.asap.tambah({ p: g.head.localToWorld(v3(acak(-.12, .12), g.puncak, .02)), v: v3(0, .55, 0), umur: .9, s: v3(.09, .09, .09), c: '#8d857c' }); } // rambutnya berasap
        }, () => { world.remove(m); kilat.visible = bara.visible = false; });
      },
      [KLAKSON](f, g, kena) { // muncul di dekat telinga: tet, tet, TEEET
        const m = buat(KLAKSON), d = arahnya(g), s = v3().crossVectors(ATAS, d), sisi = random() < .5 ? -1 : 1, TIUP = [[.4, .16], [.68, .16], [.98, .62]], gel = TIUP.map(() => { const r = new T.Mesh(bulat, new T.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0, depthWrite: false })); r.visible = false; world.add(r); return r; }), p = v3(), tuju = v3(); world.add(m);
        pentas(2.15, (t, dt, S) => {
          if (g.aku) { kamera(sisi * .46, -.03, -.92, p); tuju.copy(cam.position); } else { wajah(g, tuju, .28, .02); p.copy(tuju).addScaledVector(s, sisi * .74).addScaledVector(d, -.16); p.y += .05; }
          let e = 0; TIUP.forEach(([w, l]) => { if (t >= w && t < w + l) e = 1; }); J.position.copy(p); J.lookAt(tuju); m.position.copy(p); m.quaternion.copy(J.quaternion); const u = lenting(antar(t, 0, .24)) * (1 - halus(antar(t, 1.9, 2.1))), z = e * (.06 + .05 * sin(t * 90)); m.scale.set(u * (1 + z * 1.6), u * (1 + z * 1.6), u * (1 - z)).multiplyScalar(g.aku ? .95 : 1.35).max(a.set(.001, .001, .001));
          TIUP.forEach(([w, l], i) => { saat(S, w, () => { o.suara('klakson', l > .3 ? 1 : 0, p, g.aku ? 1 : .8); b.copy(tuju).sub(p).normalize(); pukul(g, b, l > .3 ? 1.5 : .9); if (g.aku) kejut(sisi * (l > .3 ? 2.6 : 1.4), 1.1, sisi * (l > .3 ? 2.8 : 1.4)); if (!i) { if (!g.aku) kesal(g, 1500); kena(); } }); const k = antar(t, w, w + .5), r = gel[i]; r.visible = k > 0 && k < 1; if (r.visible) { r.position.copy(p).lerp(tuju, .25 + k * .5); r.quaternion.copy(J.quaternion); r.scale.setScalar(.5 + k * 2.4); r.material.opacity = (1 - k) * .85; } });
        }, () => { world.remove(m); for (const r of gel) { world.remove(r); r.material.dispose(); } });
      },
      [TANGAN](f, g, kena) { // tangan karet berpegas keluar dari pinggir meja, mengambil ancang-ancang, lalu menampar
        const m = buat(TANGAN), q = benda(per), d = arahnya(g), s = v3().crossVectors(ATAS, d).multiplyScalar(random() < .5 ? -1 : 1), dasar = d.clone().multiplyScalar(g.aku ? .8 : .84).addScaledVector(s, .1).setY(-.02), p = v3(), w = v3(), lurus = v3(), kanan = v3(); world.add(m, q); o.suara('per', 0, dasar);
        pentas(1.75, (t, dt, S) => {
          const muncul = lenting(antar(t, 0, .32)), ancang = halus(antar(t, .36, .6)), ayun = antar(t, .64, .78), balik = halus(antar(t, 1.35, 1.72)), x = .34 + ancang * .24 - (1 - (1 - ayun) ** 2) * 1.02 + (ayun >= 1 ? sin((t - .78) * 26) * .12 * exp(-(t - .78) * 4.5) : 0);
          if (g.aku) { kanan.set(1, 0, 0).applyQuaternion(cam.quaternion); lurus.copy(kanan).multiplyScalar(kanan.dot(s) < 0 ? -1 : 1); kamera(0, -.12, -.72, w).addScaledVector(lurus, x); } else { lurus.copy(s); wajah(g, w, .16, .36).addScaledVector(s, x); }
          p.lerpVectors(dasar, w, min(1.1, muncul) * (1 - balik)); m.position.copy(p); a.copy(p).sub(dasar); const L = max(.02, a.length()); a.divideScalar(L); q.position.copy(dasar); q.quaternion.setFromUnitVectors(ATAS, a); q.scale.set(1, L, 1);
          b.copy(lurus).negate(); c.crossVectors(b, ATAS).normalize(); J.position.set(0, 0, 0); J.up.copy(ATAS); J.lookAt(b); m.quaternion.copy(J.quaternion).multiply(Q.setFromAxisAngle(DEPAN, 0)).multiply(Q2.setFromAxisAngle(v3(1, 0, 0), ancang * -.5 + ayun * .85)); m.scale.setScalar(max(.001, min(1, t * 8) * (1 - balik * .7)) * (g.aku ? 1 : 1.35));
          saat(S, .72, () => { o.suara('tampar', 0, w, 1); pukul(g, b, 2.3); if (g.aku) { kejut(kanan.dot(b) > 0 ? -5 : 5, .8, kanan.dot(b) > 0 ? -3.4 : 3.4); noda.kilatkan('#fff0d0', .5, .22); noda.pusing(1.7); } else { noda.semburat(1, wajah(g, v3(), .24, .34), b.clone()); kesal(g, 650); } kena(); });
        }, () => world.remove(m, q));
      },
      [EMBER](f, g, kena) { // jatuh menutup kepala. Kalau aku yang kena, aku hanya bisa mengintip dari bawah tepinya
        o.suara('jatuh', 0, g.aku ? null : wajah(g)); if (g.aku) { lubang(4); return pentas(4, (t, dt, S) => { saat(S, .3, () => { o.suara('ember', 0, null, 1); kejut(acak(-1, 1), -3.6, acak(-2, 2)); kena(); }); saat(S, 3.7, () => { kejut(0, 1.8, 0); o.suara('ember', 1, null, .5); }); }); }
        const m = buat(EMBER), poros = new T.Group(), dasar = .2; if (!g.lebar) { const P = g.head.children[0].geometry.attributes.position; let r = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > dasar) r = max(r, P.getX(i) ** 2 + P.getZ(i) ** 2); g.lebar = sqrt(r); } const L = clamp((g.lebar + .02) / .245, 1, 1.75), tinggi = clamp(g.puncak + .04 - dasar, .36, .8); m.rotation.x = PI; m.position.y = tinggi; m.scale.set(L, tinggi / .384, L); poros.add(m); g.head.add(poros); let lepas = null; // selebar dan setinggi rambutnya, tepinya tepat di bawah mata
        pentas(4.9, (t, dt, S) => {
          if (t < 4) { const k = antar(t, 0, .3), pantul = t > .3 ? abs(sin((t - .3) * 15)) * .05 * exp(-(t - .3) * 6) : 0; poros.position.set(0, dasar + (1 - k * k) * 1.5 + pantul, 0); const goyang = t > .3 ? exp(-(t - .3) * 2.2) * .16 : 0, geleng = t > 1.4 && t < 3.6 ? sin(t * 7) * .09 : 0; poros.rotation.set(sin(t * 19) * goyang, geleng * 3, cos(t * 17) * goyang + geleng); }
          saat(S, .3, () => { o.suara('ember', 0, wajah(g), 1); pukul(g, arahnya(g), .5); mood(g, 'oh', 3600); noda.debu(wajah(g, v3(), g.puncak, 0), 7, '#ffffff', .1, 1.1); kena(); }); saat(S, 1.9, () => o.suara('ember', 1, wajah(g), .5));
          saat(S, 4, () => { world.attach(poros); lepas = { v: arahnya(g).multiplyScalar(-.5).add(v3(acak(-1, 1), 2.7, 0)), p: poros.position }; mood(g, 'marah', 1800); o.suara('ember', 1, poros.position, .6); });
          if (lepas) { lepas.v.y -= 11 * dt; lepas.p.addScaledVector(lepas.v, dt); poros.rotation.x += dt * 7; poros.rotation.z += dt * 4; poros.scale.setScalar(max(.001, 1 - halus(antar(t, 4.45, 4.85)))); }
        }, () => poros.removeFromParent());
      },
      [AYAM](f, g, kena) { // ayam nyasar: hinggap dan mematuk kepala, atau mengepak tepat di depan mataku
        const m = buat(AYAM), d = arahnya(g), s = v3().crossVectors(ATAS, d).multiplyScalar(random() < .5 ? -1 : 1), p = v3(), PATUK = g.aku ? [1, 1.75, 2.45] : [1.25, 1.75, 2.45, 2.9]; world.add(m); m.scale.setScalar(g.aku ? 1.05 : 1.5);
        pentas(g.aku ? 3.7 : 4.4, (t, dt, S) => {
          let patuk = 0; for (const x of PATUK) patuk = max(patuk, sin(PI * antar(t, x - .1, x + .12))); const akhir = g.aku ? 3 : 3.5, datang = halus(antar(t, 0, .75)), pergi = antar(t, akhir, akhir + .7);
          if (g.aku) { const x = lerp(1.5, sin((t - .7) * 2.4) * .3, datang), y = lerp(.5, -.07 + sin(t * 11) * .03, datang) + pergi * pergi * 1.3, side = kamera(1, 0, 0).sub(cam.position).dot(s) < 0 ? -1 : 1; kamera(x * side, y, -.98 + patuk * .4, p); m.position.copy(p); J.position.copy(p); J.up.copy(ATAS); J.lookAt(cam.position); m.quaternion.copy(J.quaternion).multiply(Q.setFromEuler(E.set(patuk * .5 - .1, sin(t * 5) * .25, sin(t * 8) * .16))); kepak(m, .35 + sin(t * 44) * .95); }
          else { wajah(g, p, g.puncak + .2, .02); if (datang < 1) { a.copy(p).addScaledVector(s, 1.7).addScaledVector(d, -.3); a.y += .8; p.lerp(a, 1 - datang); p.y += sin(datang * PI) * .3; } if (pergi) { p.addScaledVector(s, -pergi * 1.9); p.y += pergi * 1.4; } m.position.copy(p); m.rotation.set(patuk * .95, g.root.rotation.y + (datang < 1 ? (1 - datang) * 1.4 : sin(t * 2.2) * .5 * (1 - patuk)), 0, 'YXZ'); const terbang = datang < 1 || pergi || patuk > .2; kepak(m, terbang ? .3 + sin(t * 42) * .95 : -.5 + max(0, sin(t * 6)) * .5); }
          saat(S, .1, () => o.suara('ayam', 1, p, .9)); for (const x of PATUK) saat(S, x, () => { o.suara('ayam', 0, p, .9); bulu(p, 7, .8); if (g.aku) kejut(acak(-1.4, 1.4), 1.7, acak(-1.6, 1.6)); else { pukul(g, arahnya(g), .55); mood(g, 'oh', 900); } });
          saat(S, .75, () => { bulu(p, 12); kena(); }); saat(S, akhir, () => { o.suara('ayam', 1, p, .8); bulu(p, 14); if (!g.aku) mood(g, 'marah', 1700); }); m.scale.setScalar((g.aku ? 1.05 : 1.5) * max(.001, 1 - halus(antar(pergi, .75, 1))));
        }, () => world.remove(m));
      },
      [PIANO](f, g, kena) { // piano besar jatuh dari langit: orangnya gepeng, kartunya berhamburan, pianonya dilempar ke belakang, lalu kartunya langsung dipungut lagi
        const m = buat(PIANO), d = arahnya(g), s = v3().crossVectors(ATAS, d), BUK = .85, DORONG = 1.75, p = v3(), v = v3(), w = v3(), tekan = { x: 0, v: 0, ke: 0 }, sikuK = v3(-.56, .58, .5), sikuS = v3(.56, .58, .5); let kartu = null, terbang = false, tiba = 0, miring = acak(-.16, .16) || .1, pungut = -1; world.add(m); m.kaki.visible = !g.aku; const besar = g.aku ? .95 : 1.3; m.scale.setScalar(besar); if (g.aku) m.visible = false;
        o.suara('jatuh', 0, g.aku ? null : wajah(g)); const tegakkan = () => { g.pipih = 0; if (g.aku && o.mata) o.mata.tekan = 0; }, tangan = (i, ke, e) => { if (!g.hold && !g.dance) g.hand[i].lerp(ke, e); };
        pentas(4.1, (t, dt, S) => {
          for (let i = 0; i < 2; i++) { const h = min(dt, .033) / 2; tekan.v += ((tekan.ke - tekan.x) * 300 - tekan.v * (tekan.ke ? 17 : 12)) * h; tekan.x += tekan.v * h; } const e = 1 - exp(-dt * 14); if (g.aku) { if (o.mata) o.mata.tekan = clamp(tekan.x, -.1, .5) * .52; } else g.pipih = clamp(tekan.x, -.2, .6); // gepeng, lalu kembali seperti pegas
          const jatuh = antar(t, .22, BUK), goyang = t > BUK ? exp(-(t - BUK) * 3.4) : 0, kibas = t < BUK ? .25 : .5 + abs(sin((t - BUK) * 9)) * .75 * goyang;
          if (g.aku) { m.visible = t > .3; bayang = t < BUK ? .44 * halus(antar(t, .1, .7)) : 0; const pergi = antar(t, DORONG, DORONG + .45); kamera(sin((t - BUK) * 17) * .03 * goyang, .44 + (1 - jatuh * jatuh) * 2.6 + pergi * pergi * 2.4 + abs(sin((t - BUK) * 13)) * .05 * goyang, -.86 + pergi * .5, p); m.position.copy(p); m.quaternion.copy(cam.quaternion).multiply(Q.setFromEuler(E.set(.74 - pergi * 1.6, 0, miring * (t < BUK ? 1 : .5 + sin((t - BUK) * 14) * goyang)))); if (pergi >= 1) m.visible = false; }
          else if (!terbang) { wajah(g, p, g.puncak + .3 / max(.4, 1 - (g.pipih || 0)) * .12, -.02); p.y += (1 - jatuh * jatuh) * 5; m.position.copy(p); m.rotation.set(.1 * sin(t * 5) * (1 - jatuh) - sin((t - BUK) * 15) * .16 * goyang, g.root.rotation.y, miring * (t < BUK ? 1 + (1 - jatuh) * 1.4 : .55 + sin((t - BUK) * 13) * goyang), 'YXZ'); }
          tutupi(m, kibas);
          saat(S, .4, () => { if (g.aku) kejut(0, 1.4, 0); else { mood(g, 'oh', 1500); g.pukul ||= { x: 0, z: 0, vx: 0, vz: 0 }; g.pukul.vx -= 5; } }); // sempat mendongak
          saat(S, BUK, () => { tekan.ke = g.aku ? .5 : .37; tekan.v = 9; const at = g.aku ? kamera(0, .1, -1, w) : wajah(g, w, g.puncak, .1); o.suara('piano', 0, g.aku ? null : at, 1); noda.debu(at, 22, '#f4e8d6', .34, 2.6); noda.semburat(1, at.clone(), v3(0, 1, 0)); kejut(acak(-.8, .8), g.aku ? -5.4 : 2, acak(-2, 2) * (g.aku ? 1.6 : 1)); if (g.aku) { noda.kilatkan('#fff1cf', .7, .3); noda.pusing(2.6); }
            for (let i = 0; i < 34; i++) { const hitam = i % 5 > 2; noda.remah.tambah({ p: at.clone().add(v3(acak(-.5, .5), acak(0, .2), acak(-.4, .4))), v: v3(acak(-1, 1) * 2.1, acak(1.2, 3.8), acak(-1, 1) * 2.1), e: v3(random() * 6, random() * 6, 0), w: v3(acak(-9, 9), acak(-9, 9), 6), s: hitam ? v3(.011, .011, .034) : v3(.017, .009, .05), c: hitam ? '#2c1a13' : '#fffaf0', umur: acak(1.5, 2.6) }); } // tutsnya copot
            for (const q of o.folks()) if (q !== g && !q.aku) { b.copy(q.home).setY(0).sub(a.copy(g.home || d).setY(0)).normalize(); pukul(q, b, .45); mood(q, 'oh', 1500); }
            kartu = lepasKartu(g); kena(); });
          if (t > BUK && kartu && pungut < 0) kartu.jatuh(t - BUK); if (!g.aku && t > BUK && t < DORONG) { tangan(0, sikuK, e); tangan(1, sikuS, e); }
          saat(S, 1.35, () => { o.suara('piano', 2, g.aku ? null : m.position, .8); miring = -miring; }); // satu tuts masih bunyi sendiri
          saat(S, DORONG, () => { tekan.ke = 0; tekan.v = -7; if (g.aku) kejut(acak(-.5, .5), 3.4, 0); else { terbang = true; v.copy(d).multiplyScalar(3.1).addScaledVector(s, acak(-.5, .5)).setY(3.7); mood(g, 'marah', 2300); } o.suara('per', 0, g.aku ? null : m.position, .8); });
          if (terbang) { v.y -= 9.5 * dt; m.position.addScaledVector(v, dt); m.rotation.x -= dt * 4.4; m.rotation.z += dt * 1.2; if (!tiba && m.position.y < FLOOR + .3 && v.y < 0) { tiba = t; v.set(0, 0, 0); terbang = 'jatuh'; } if (tiba) { m.position.y = FLOOR + .3; m.scale.setScalar(max(.001, besar * (1 - halus(antar(t, tiba + .1, tiba + .4))))); m.rotation.x += dt * 4.4; m.rotation.z -= dt * 1.2; } }
          if (g.aku ? t > DORONG + .75 : tiba) saat(S, 'tiba', () => { const at = g.aku ? null : m.position; o.suara('piano', 1, at, g.aku ? .6 : .8); kejut(0, .7, 0); if (at) noda.debu(at, 16, '#e9dcc8', .3, 1.8); });
          const mulai = DORONG + .16; if (kartu && t > mulai) { pungut = 1; let ikut = null; kartu.K.forEach((q, i) => { const u = t - mulai - i * .17; if (u < 0) { kartu.jatuh(t - BUK); return; } saat(S, 'ambil' + i, () => o.suara('draw', 0, q.ke, .7)); const at = kartu.pungut(u, i); if (at) ikut = at; }); if (ikut) tangan(0, g.root.worldToLocal(c.copy(ikut)), 1 - exp(-dt * 20)); else tangan(0, g.rest[0], e); if (!g.aku) tangan(1, g.rest[1], e); }
        }, () => { world.remove(m); kartu?.habis(); tegakkan(); bayang = 0; });
      },
      [LAMPU](f, g, kena) { // listrik padam sebentar untuk semua orang
        o.suara('lampu', 0, null); if (f && !f.aku) mood(f, 'win', 1500);
        pentas(3.9, (t, dt, S) => { padam = t < .08 ? t / .08 : t < .16 ? .35 : t < 3.3 ? 1 : t < 3.38 ? .3 : t < 3.52 ? .9 : 1 - halus(antar(t, 3.52, 3.85)); saat(S, .16, () => { for (const q of o.folks()) if (!q.aku && q !== f) mood(q, 'oh', 1900); kena(); }); saat(S, 3.3, () => o.suara('lampu', 1, null)); }, () => { padam = 0; });
      },
      [OYEN](f, g, kena) { // Oyen dipanggil: melompat ke depan orangnya, mengeong, dan menepuk-nepuk
        const d = arahnya(g), s = v3().crossVectors(ATAS, d), ke = d.clone().multiplyScalar(g.aku ? .4 : .62).addScaledVector(s, g.aku ? .22 : .06).setY(0); if (!o.oyen.aksi('naik', o.jam(), ke, 5.2)) return kena();
        pentas(5.2, (t, dt, S) => { saat(S, .4, () => o.suara('meong', 0, ke)); [1.7, 2.35, 3].forEach((x, i) => saat(S, x, () => { bulu(a.copy(ke).setY(.3), 3, .5); pukul(g, arahnya(g), .7); if (g.aku) kejut(acak(-1.2, 1.2), 1.3, acak(-1.5, 1.5)); if (!i) { if (!g.aku) kesal(g, 900); kena(); } else if (i === 2) o.suara('meong', 1, ke); })); });
      },
    };

    /* ---------- barang yang tergeletak di meja, menunggu kuambil ---------- */
    let ada = null, sorot = false; const letak = (k, sempit) => { const z = o.az(), kiri = random() < .35, x = (kiri ? -.74 : .68) * (sempit ? .62 : 1), maju = kiri ? -.12 : .34; return v3(sin(z) * maju + cos(z) * x, 0, cos(z) * maju - sin(z) * x); };
    function hapus() { if (!ada) return; world.remove(ada.m); aura.visible = false; ada = null; }
    const api = {
      get padam() { return max(padam, bayang); }, get sibuk() { return adegan.length > 0; }, get ada() { return ada && !ada.pergi ? ada.k : null; }, sorot(x) { sorot = x; },
      main(k, { f, g, kena }) { let sudah = false; LAKON[k]?.(f || null, g, () => { if (!sudah) { sudah = true; kena?.(); } }); },
      taruh(k, tingkat, sempit) { hapus(); const m = buat(k); ada = { k, m, t: 0, p: letak(k, sempit), w: PENDAR[tingkat] || PENDAR[0], tingkat, pergi: 0 }; m.scale.setScalar(.001); world.add(m); noda.debu(ada.p.clone().setY(.08), 8, ada.w, .1, .9); o.suara('muncul', tingkat, ada.p); o.stir(900); },
      angkat() { if (!ada || ada.pergi) return; ada.pergi = 1; ada.dari = ada.m.position.clone(); }, // melayang ke genggamanku
      buang() { if (ada && !ada.pergi) { noda.debu(ada.m.position, 6, '#ffffff', .08, .7); hapus(); } },
      titik() { if (!ada || ada.pergi || ada.t < .25) return null; const p = ada.m.position; if (o.dibelakang(p)) return null; const x = o.spot(p), y = o.spot(a.copy(p).setY(p.y + .17)); return { x: x.x, y: x.y, r: abs(x.y - y.y) }; },
      langkah(dt, t) {
        for (const s of [...adegan]) { s.t += dt; if (s.t >= s.lama) { adegan.splice(adegan.indexOf(s), 1); s.habis?.(); } else s.jalan(s.t, dt, s); }
        if (ada) { const q = ada; q.t += dt; const u = q.t;
          if (q.pergi) { q.pergi += dt / .34; const k = q.pergi - 1; if (k >= 1) hapus(); else { q.m.position.lerpVectors(q.dari, kamera(.34, -.3, -.62), k * k); q.m.scale.setScalar(max(.001, 1.2 * (1 - k * .75))); aura.material.opacity = (1 - k) * .7; } }
          else { q.m.position.copy(q.p).setY(.19 + sin(t * 2.6) * .022); q.m.rotation.set(q.k === KLAKSON ? -.3 : q.k === PETASAN ? .25 : 0, q.m.sayap ? o.az() + sin(t * 1.4) * .55 : o.az() + t * 1.1, 0); const s = lenting(antar(u, 0, .35)) * (sorot ? 1.32 : 1.12) * (q.k === EMBER ? .5 : q.k === PIANO ? .31 : q.k === TANGAN ? 1.05 : 1.1); q.m.scale.setScalar(max(.001, lerp(q.m.scale.x, s, u < .4 ? 1 : 1 - exp(-dt * 14)))); if (q.k === EMBER) q.m.position.y -= .08; if (q.k === TANGAN) q.m.position.y -= .12; if (q.m.sayap) kepak(q.m, -.4 + max(0, sin(t * 7)) * .6);
            aura.visible = true; aura.position.copy(q.p).setY(.006); aura.material.color.set(q.w); aura.scale.setScalar((.78 + sin(t * 3.4) * .06 + q.tingkat * .12) * antar(u, 0, .3)); aura.material.opacity = .8 + q.tingkat * .1; if (random() < dt * (2 + q.tingkat * 5)) noda.asap.tambah({ p: q.p.clone().add(v3(acak(-.12, .12), .04, acak(-.12, .12))), v: v3(0, acak(.3, .6), 0), umur: acak(.5, .9), s: v3(.022, .022, .022), c: q.w }); }
        }
        return adegan.length > 0 || !!ada;
      },
      bersih() { for (const s of adegan.splice(0)) s.habis?.(); padam = 0; hapus(); kilat.visible = bara.visible = false; },
      tampak(x) { api.contoh ||= [buat(TANGAN), benda(per), buat(AYAM), new T.Mesh(bulat, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))].concat(BENTUK.slice(0, 2).map((_, k) => buat(k)), buat(EMBER), buat(PIANO)); for (const m of api.contoh) x ? world.add(m) : world.remove(m); kilat.visible = bara.visible = aura.visible = x; }, // bentuknya dikirim ke GPU di awal, bukan saat pertama dipakai
    };
    return api;
  }
  BK.jahil = jahil;
})(self);
