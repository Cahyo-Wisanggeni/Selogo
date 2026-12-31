// Bola Ultimate di dunia 3D: muncul di atas meja, dipilih atau diperebutkan, terbang ke pemiliknya, terlepas, lalu dipakai.
// Aturannya di ultimate.js, tulisan dan tombolnya di panggung.js. Di sini hanya tontonan: tidak menyentuh kartu, giliran, atau waktu.
(function (root) {
  'use strict';
  const BK = root.BK, W = BK && BK.world; if (!W) return;
  const { T, TAU, ball, ring, dye, put } = W, { sin, cos, exp, PI, abs, min, max, random, sqrt, ceil } = Math, clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), acak = (a, b) => a + random() * (b - a);
  const halus = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, antar = (t, a, b) => clamp((t - a) / (b - a), 0, 1), lenting = k => { k = clamp(k, 0, 1); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; }, Y = v3(0, 1, 0);
  const JENIS = root.Selogo.ULTI.JENIS, langka = j => !!root.Selogo.ULTI.BANK[j].langka, WARNA = BK.art.WARNA, EMAS = '#ffc93c';

  function kulit(j) { // kulit bola: gradasi warnanya, dengan lambangnya di sisi depan (tengah gambar)
    const [a, b, c] = WARNA[j], L = 512, t = W.paint(L, L / 2, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(.42, b); g.addColorStop(1, c); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = .2; x.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc((i * 97) % w, h * .16 + (i * 53) % (h * .68), 1.5 + i % 3, 0, TAU); x.fill(); } x.globalAlpha = 1; });
    const siap = new Promise(ok => { const i = new Image(); i.onload = () => { const x = t.image.getContext('2d'), s = L * .3; x.drawImage(i, (L - s) / 2, (L / 2 - s) / 2, s, s); for (const u of [-s / 2, L - s / 2]) x.drawImage(i, u, (L / 2 - s) / 2, s, s); t.needsUpdate = true; ok(); }; i.onerror = () => ok(); i.src = 'data:image/svg+xml,' + encodeURIComponent(BK.art.isiBola(j)); });
    return { t, siap };
  }

  /* o: { world, mat, noda, stir, at(kursi), az(), aspek(), depanku(x, y, z), titikLayar(p, r), pandu(posisi, lihat, bukaan, laju) | pandu(null), fokus(benda), laju(), mood(f, nama, ms), kartu(kode), kejut(x, y, z) } */
  function bola(o) {
    const { world, mat, noda } = o, bentuk = ball(1, 40, 26).rotateY(-PI / 2), kulitnya = Object.fromEntries(JENIS.map(j => [j, kulit(j)])), badan = Object.fromEntries(JENIS.map(j => [j, new T.MeshStandardMaterial({ map: kulitnya[j].t, roughness: .16, envMapIntensity: 1.5, emissive: '#ffffff', emissiveMap: kulitnya[j].t, emissiveIntensity: .34 })]));
    const pijar = (c, x = {}) => ({ map: mat.glow, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, ...x });
    const sinarTex = W.paint(256, 256, (x, w) => { x.translate(w / 2, w / 2); for (let i = 0; i < 14; i++) { x.rotate(TAU / 14); const l = i % 2 ? .37 : .5, g = x.createLinearGradient(0, 0, 0, -w * l); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(.5, 'rgba(255,214,90,.6)'); g.addColorStop(1, 'rgba(255,190,40,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-w * .055, -w * l); x.lineTo(w * .055, -w * l); x.fill(); } }), sinarM = new T.MeshBasicMaterial({ map: sinarTex, transparent: true, depthWrite: false, fog: false, toneMapped: false }), sinarG = new T.PlaneGeometry(1, 1), gelangG = dye(ring(1.36, .045, TAU, 60, 8), EMAS);
    const tiangTex = W.paint(8, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), tiang = new T.Mesh(new T.CylinderGeometry(.34, .42, 2.6, 30, 1, true).translate(0, 1.3, 0), new T.MeshBasicMaterial({ map: tiangTex, color: EMAS, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); tiang.visible = false; world.add(tiang);
    const ombakG = new T.RingGeometry(.8, 1, 56).rotateX(-PI / 2), ombak = [0, 1, 2].map(() => { const m = new T.Mesh(ombakG, new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 3; world.add(m); return { m, t: 9, lama: 1, besar: 1 }; });
    const kilap = noda.kolam(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial(pijar('#ffffff')), 150, world, (q, dt) => { q.v.multiplyScalar(exp(-dt * (q.rem ?? 2.2))); q.v.y -= (q.berat ?? 0) * dt; if (q.hisap) { const k = q.t / q.umur; q.p.lerpVectors(q.asal, q.hisap, k * k); q.p.y += sin(k * PI) * .12; } else q.p.addScaledVector(q.v, dt); const k = q.t / q.umur; q.redup = q.hisap ? .35 + k * .65 : 1 - k * k; q.besar = 1; (q.q ||= new T.Quaternion()).copy(o.cam.quaternion); }); kilap.m.renderOrder = 5;
    const percik = (p, n, c, laju = 1.6, s = .07, x = {}) => { for (let i = 0; i < n; i++) { const h = random() * TAU, u = acak(-1, 1), r = sqrt(1 - u * u), l = laju * acak(.35, 1), z = s * acak(.5, 1.3); kilap.tambah({ p: p.clone(), v: v3(cos(h) * r * l, u * l, sin(h) * r * l), umur: acak(.45, .95), s: v3(z, z, z), c: Array.isArray(c) ? c[i % c.length] : c, ...x }); } };
    const riak = (p, c, besar = 1, lama = .7) => { const q = ombak.reduce((a, b) => (b.t / b.lama > a.t / a.lama ? b : a)); q.t = 0; q.lama = lama; q.besar = besar; q.m.position.copy(p); q.m.material.color.set(c); };

    /* ---------- satu bola: badan, cahaya di belakangnya, dan untuk yang langka sinar serta cincin emas ---------- */
    const semua = [], poros = new T.Group(); world.add(poros); // semua: bola yang sedang ada di dunia. poros: titik yang dilihat para pemain
    function buat(b) {
      const g = new T.Group(), L = langka(b.j), m = new T.Mesh(bentuk, badan[b.j]), c = new T.Sprite(new T.SpriteMaterial(pijar(WARNA[b.j][1], { opacity: .75 }))), q = { b, g, m, c, p: v3(), ke: v3(), k: 0, mau: 0, s: 0, sorot: 0, redup: 0, i: semua.length, fase: random() * 9, putar: 0, panggung: false, jalan: null, r: .13 }; m.castShadow = true; g.add(m, c);
      if (L) { q.sinar = new T.Mesh(sinarG, sinarM); q.cincin = new T.Mesh(gelangG, mat.gloss); g.add(q.sinar, q.cincin); } g.visible = false; world.add(g); semua.push(q); return q;
    }
    function buang(q) { const i = semua.indexOf(q); if (i >= 0) semua.splice(i, 1); world.remove(q.g); q.c.material.dispose(); q.jalan = null; }

    /* ---------- panggung: kamera ke tengah meja, bolanya berjajar menghadap kamera ---------- */
    let nyala = false, tersorot = null, maju = 0; const kanan = v3(), depan = v3(), a = v3(), b = v3(), c = v3(), Q = new T.Quaternion();
    const kerangka = () => { const z = o.az(); kanan.set(cos(z), 0, -sin(z)); depan.set(sin(z), 0, cos(z)); }, TINGGI = .56;
    function kamera() { // jarak dan bukaannya menyesuaikan bentuk layar
      const k = clamp((o.aspek() - .55) / 1.05, 0, 1), jauh = lerp(1.66, 1.52, k) - maju * .22; kerangka(); o.pandu(a.copy(depan).multiplyScalar(jauh).setY(lerp(1.1, .98, k)), b.set(0, lerp(TINGGI - .06, TINGGI - .02, k), 0), lerp(64, 46, k), 6); return k;
    }
    function susun() {
      const L = semua.filter(q => q.panggung), n = L.length; if (!n) return; const p = o.aspek(), k = clamp((p - .55) / 1.05, 0, 1), jauh = lerp(1.7, 1.58, k), tinggi = 2 * jauh * Math.tan(lerp(64, 46, k) * PI / 360), lebar = tinggi * p, kolom = p < .9 ? (n < 4 ? n : n === 4 ? 2 : 3) : n, baris = ceil(n / kolom), sx = min(.46, lebar * .92 / kolom), r = min(.132, sx * .34), sy = r * 3.5; kerangka();
      L.forEach((q, i) => { const y = i / kolom | 0, isi = min(kolom, n - y * kolom), x = (i % kolom - (isi - 1) / 2) * sx; q.i = i; q.r = r * (langka(q.b.j) ? 1.08 : 1); q.ke.copy(kanan).multiplyScalar(x).addScaledVector(depan, -x * x * .12).setY(TINGGI + .02 + ((baris - 1) / 2 - y) * sy); });
    }
    function buka(L, { diam = false } = {}) { // diam: tempatnya disiapkan dulu, lalu muncul(id) satu per satu
      nyala = true; tersorot = null; maju = 0; const ada = new Set(L.map(x => x.id)); for (const q of [...semua]) if (q.panggung && !ada.has(q.b.id)) buang(q);
      L.forEach((x, i) => { let q = semua.find(q => q.panggung && q.b.id === x.id); if (!q) { q = buat(x); q.panggung = true; q.k = 0; } q.mau = diam ? 0 : 1; q.tunda = diam ? 0 : i * .09; }); susun(); for (const q of semua) if (q.panggung && !q.k) q.p.copy(q.ke).setY(.04); o.fokus(poros); o.stir(1200); kamera(); return Promise.resolve();
    }
    function muncul(id) { const q = semua.find(q => q.panggung && q.b.id === id); if (!q) return; const L = langka(q.b.j), w = WARNA[q.b.j]; q.mau = 1; q.tunda = 0; a.copy(q.ke).setY(.02); riak(a, L ? EMAS : w[1], L ? .62 : .4, L ? .9 : .6); percik(a, L ? 26 : 10, L ? [EMAS, '#fff3b8', w[0]] : [w[0], '#ffffff'], L ? 1.7 : 1.1, L ? .09 : .06, { berat: -.6 }); if (L) { maju = 1; o.kejut(0, -.5, 0); } o.stir(1200); }
    function tutup() { nyala = false; tersorot = null; o.pandu(null); o.fokus(null); for (const q of semua) if (q.panggung) { q.panggung = false; q.mau = 0; percik(q.p, 5, WARNA[q.b.j][0], .7, .05); q.jalan = { t: 0, lama: .34, f(k) { q.s = 1 - k; q.p.y += k * .012; }, habis() { buang(q); } }; } o.stir(700); }
    const sorot = id => { tersorot = id; o.stir(500); };
    function titik() { const h = {}; for (const q of semua) if (q.panggung && q.k > .05) h[q.b.id] = o.titikLayar(q.p, q.r * max(.6, q.s)); return h; }

    /* ---------- terbang: ke pemiliknya, lepas darinya, dan dipakai ---------- */
    const pemilik = (f, y = .62, z = .42) => (!f ? o.depanku(0, -.62, -.8) : f.aku || !f.root.visible ? o.depanku(0, -.62, -.8) : f.root.localToWorld(v3(0, y, z))); // yang duduk di layar ini: di bawah pandangannya
    const main = (q, lama, f) => new Promise(ok => { q.jalan = { t: 0, lama, f, habis: ok }; o.stir(lama * 1000 + 400); });
    const jejak = (q, dt, warna) => { q.sisaJejak = (q.sisaJejak || 0) + dt * 46; while (q.sisaJejak > 1) { q.sisaJejak--; const z = q.r * q.s * acak(.5, 1); kilap.tambah({ p: q.p.clone().add(v3(acak(-.03, .03), acak(-.03, .03), acak(-.03, .03))), v: v3(), umur: .42, s: v3(z, z, z), c: warna }); } };
    async function berikan(x, seat) { // dari panggung, atau dari tengah meja kalau panggungnya tidak tampak
      const f = o.at(seat), w = WARNA[x.j], L = langka(x.j); let q = semua.find(q => q.b.id === x.id && q.panggung); if (q) q.panggung = false; else { q = buat(x); q.r = .12; q.p.set(0, .3, 0); q.k = q.mau = 1; } if (tersorot === x.id) tersorot = null; const p0 = q.p.clone(), s0 = q.s || .01, dekat = o.depanku(0, .02, -.95); percik(p0, L ? 20 : 9, [w[0], L ? EMAS : '#ffffff'], 1.2, .07);
      await main(q, L ? 1.12 : .94, (k, t, dt) => { const n = halus(antar(k, 0, .3)), g = antar(k, .3, 1), e = g * g * (2.2 - 1.2 * g), ke = pemilik(f); a.lerpVectors(p0, dekat, n * .22); a.y += n * .07; q.p.lerpVectors(a, ke, e); q.p.y += sin(e * PI) * .3; q.s = lerp(s0, 1.3, n) * (1 - .72 * e); q.putar += dt * (3 + g * 16); if (g > 0) jejak(q, dt, L ? EMAS : w[1]); });
      const ke = pemilik(f); percik(ke, L ? 26 : 14, [w[0], '#ffffff', L ? EMAS : w[1]], 1.3, .08); if (f && !f.aku) o.mood(f, 'win', 1500); buang(q);
    }
    async function lepas(x, seat) { // energinya dicuri: bolanya terlempar keluar, terguling ke tengah meja, lalu kembali ke bank
      const f = o.at(seat), w = WARNA[x.j], q = buat(x); q.r = .12; q.k = q.mau = 1; const p0 = pemilik(f).clone(); q.p.copy(p0); percik(p0, 14, [w[0], '#ffffff'], 1.5, .07); if (f && !f.aku) o.mood(f, 'oh', 1600); c.set(0, .13, 0);
      await main(q, .92, (k, t, dt) => { const g = antar(k, 0, .72), h = antar(k, .72, 1); q.p.lerpVectors(p0, c, 1 - (1 - g) ** 1.7); q.p.y += 4 * .42 * g * (1 - g) + (g >= 1 ? abs(sin(h * PI * 1.5)) * .06 * (1 - h) : 0); q.s = (.4 + .6 * halus(g * 2)) * (1 - halus((h - .45) / .55)); q.putar += dt * 13; jejak(q, dt * .6, w[1]); }); percik(q.p, 10, w[0], .8, .06); riak(a.set(0, .012, 0), w[1], .4, .5); buang(q);
    }
    async function aktifkan(j, seat) { // naik dari pemiliknya ke atas meja, menghimpun tenaga, lalu pecah
      const f = o.at(seat), w = WARNA[j], L = langka(j), q = buat({ id: 'pakai', j }), p0 = pemilik(f).clone(), atas = v3(0, .74, 0), terisi = []; q.r = .13; q.k = q.mau = 1; q.p.copy(p0); let pecah = false, himpun = 0; if (f && !f.aku) o.mood(f, 'win', 2000); o.fokus(poros); poros.position.copy(atas); percik(p0, 12, [w[0], '#ffffff'], 1.2, .07);
      await main(q, 2.05, (k, t, dt) => {
        const n = halus(antar(t, 0, .55)), isi = antar(t, .5, 1.22), g = antar(t, 1.22, 2.05); if (L && t < 1.75) { kerangka(); o.pandu(a.copy(depan).multiplyScalar(1.72 - isi * .3).setY(1.02), b.set(0, .66, 0), 50, 5); } else if (L) o.pandu(null);
        if (!pecah) { q.p.lerpVectors(p0, atas, n); q.p.y += sin(n * PI) * .16; q.p.x += isi * sin(t * 71) * .012; q.p.z += isi * cos(t * 63) * .012; q.s = .5 + n * .75 + isi * .3 + isi * sin(t * 40) * .05; q.putar += dt * (2 + isi * 26); q.terang = isi; himpun += dt * (isi > 0 ? 60 : 0); while (himpun > 1) { himpun--; const h = random() * TAU, r = acak(.5, .95), asal = v3(cos(h) * r, acak(.05, 1.15), sin(h) * r), z = acak(.04, .09); kilap.tambah({ p: asal.clone(), asal, hisap: q.p.clone(), v: v3(), umur: acak(.28, .5), s: v3(z, z, z), c: random() < .5 ? w[0] : L ? EMAS : w[1] }); } }
        if (t >= 1.22 && !pecah) { pecah = true; q.g.visible = false; q.hilang = true; noda.kilatkan(w[0], L ? .75 : .5, .4); o.kejut(acak(-.6, .6), L ? 2.2 : 1.3, acak(-.8, .8)); percik(atas, L ? 70 : 46, [w[0], w[1], '#ffffff', L ? EMAS : w[0]], L ? 3.4 : 2.7, .1, { rem: 2.6 }); riak(a.set(0, .012, 0), w[1], 1.7, .85); if (L) riak(a, EMAS, 1.1, .7); akibat(j, seat, terisi); }
        for (const x of terisi) x(g, dt);
      });
      for (const x of terisi) x(1, 0); o.fokus(null); poros.position.set(0, TINGGI, 0); if (L) o.pandu(null); buang(q);
    }
    function akibat(j, seat, L) { // yang tersisa setelah bolanya pecah, berbeda tiap jenis
      if (j === 'mata') { // sorot matanya menyapu semua lawan
        for (const f of o.folks()) if (f.seat !== seat) { if (!f.aku) o.mood(f, 'oh', 1700); const ke = f.aku ? o.depanku(0, 0, -.5) : f.head.localToWorld(v3(0, .25, .2)); for (let i = 0; i < 9; i++) kilap.tambah({ p: v3(0, .74, 0), asal: v3(0, .74, 0), hisap: ke.clone(), v: v3(), umur: .34 + i * .035, s: v3(.1, .1, .1).multiplyScalar(1 - i * .07), c: WARNA.mata[i % 2] }); }
      } else { // Takdir Baru: tumpukannya terangkat dan berputar. Permintaan Terakhir: kartu-kartu bercahaya mengelilingi meja
        const emas = j === 'minta', n = emas ? 8 : 7, K = Array.from({ length: n }, () => { const m = o.kartu('back'); m.castShadow = false; world.add(m); return m; }); if (emas) { tiang.visible = true; tiang.position.set(0, 0, 0); tiang.material.color.set(EMAS); }
        L.push((g, dt) => { if (g >= 1) { K.forEach(m => world.remove(m)); tiang.visible = false; return; } const e = halus(g * 1.6), u = 1 - halus((g - .72) / .28); K.forEach((m, i) => { const h = i / n * TAU + g * (emas ? 5.4 : 7.5), r = (emas ? .68 : .46) * e; m.position.set(cos(h) * r, .2 + e * (emas ? .46 : .36) + sin(g * 9 + i) * .03, sin(h) * r); m.rotation.set(0, PI / 2 - h, .12); m.scale.setScalar(max(.001, .2 * e * u)); }); if (emas) { tiang.material.opacity = .5 * e * u; if (random() < dt * 40) kilap.tambah({ p: v3(acak(-.8, .8), 1.5, acak(-.8, .8)), v: v3(0, -1.3, 0), rem: .2, umur: 1, s: v3(.07, .07, .07), c: '#fff0a8' }); } });
      }
    }
    async function kabulkan(seat) { // permintaannya dikabulkan: cahaya turun ke pemiliknya membawa satu kartu
      const f = o.at(seat), q = { p: v3() }, m = o.kartu('back'), dasar = f && !f.aku ? f.home.clone().setY(0).multiplyScalar(.78) : pemilik(f).clone(); m.castShadow = false; world.add(m); tiang.visible = true; tiang.position.copy(dasar).setY(-.02); tiang.material.color.set(EMAS); semua.push(Object.assign(q, { g: new T.Group(), c: { material: { dispose() {} } }, semu: true })); riak(a.copy(dasar).setY(.014), EMAS, .7, 1);
      await main(q, 1.35, (k, t, dt) => { const n = halus(antar(k, 0, .75)), u = 1 - halus((k - .78) / .22), ke = pemilik(f, .74, .5); tiang.material.opacity = (f?.aku ? .2 : .62) * halus(k * 5) * u; m.position.lerpVectors(a.copy(ke).setY(ke.y + 1.35), ke, n); m.rotation.set(0, o.az() + (1 - n) * 9, 0); m.scale.setScalar(max(.001, .24 * halus(k * 6) * u)); if (random() < dt * 60) kilap.tambah({ p: m.position.clone().add(v3(acak(-.25, .25), acak(-.1, .5), acak(-.25, .25))), v: v3(0, -.5, 0), rem: .3, umur: .8, s: v3(.08, .08, .08), c: random() < .5 ? '#fff0a8' : EMAS }); });
      tiang.visible = false; world.remove(m); percik(pemilik(f), 24, [EMAS, '#ffffff'], 1.4, .08); if (f && !f.aku) o.mood(f, 'win', 1400); buang(q);
    }

    const api = {
      buka, muncul, tutup, titik, sorot, berikan, lepas, aktifkan, kabulkan, get nyala() { return nyala; }, siap: () => Promise.all(JENIS.map(j => kulitnya[j].siap)), tekstur: JENIS.map(j => kulitnya[j].t).concat(sinarTex, tiangTex), kilap, percik, riak, tiang,
      bersih() { nyala = false; tersorot = null; o.pandu(null); for (const q of [...semua]) { const h = q.jalan?.habis; buang(q); h?.(); } kilap.isi.length = 0; kilap.m.visible = tiang.visible = false; for (const q of ombak) { q.t = 9; q.m.visible = false; } },
      tuntas() { for (const q of [...semua]) if (q.jalan) { const j = q.jalan; q.jalan = null; try { j.f(1, j.lama, 0); } catch { /* yang penting selesai */ } j.habis(); } }, // tab disembunyikan: tidak ada bingkai lagi, jadi langsung ke akhir
      langkah(dt, t) {
        dt *= o.laju(); if (nyala) { kamera(); maju *= exp(-dt * 1.3); } let ada = false;
        for (const q of [...semua]) {
          if (q.jalan) { ada = true; const j = q.jalan; j.t += dt; j.f(min(1, j.t / j.lama), min(j.t, j.lama), dt); if (j.t >= j.lama) { if (q.jalan === j) q.jalan = null; j.habis(); } if (q.semu || !semua.includes(q)) continue; }
          else if (q.panggung) { // melayang di tempatnya
            ada = true; if (q.tunda > 0) q.tunda -= dt; else q.k += clamp(q.mau - q.k, -dt * 4, dt * 1.75); const n = lenting(q.k), h = tersorot === q.b.id ? 1 : 0, e = 1 - exp(-dt * 11); q.sorot += (h - q.sorot) * e; q.redup += ((tersorot && !h ? 1 : 0) - q.redup) * e; a.copy(q.ke).addScaledVector(depan, q.sorot * .15); a.y += sin(t * 1.8 + q.fase) * .014 + q.sorot * .03; b.copy(q.ke).setY(.04); q.p.lerpVectors(b, a, n); q.s = max(.001, n * (1 + q.sorot * .2 - q.redup * .1)); q.putar += ((1 - n) * 9 - q.putar) * e;
          }
          if (q.hilang) continue; const g = q.g, r = q.r * q.s; g.visible = q.s > .004; g.position.copy(q.p); Q.copy(o.cam.quaternion); g.quaternion.copy(Q); q.m.scale.setScalar(r); q.m.rotation.set(sin(t * 1.1 + q.fase) * .1, sin(t * .8 + q.fase) * .3 + q.putar, 0); q.c.scale.setScalar(r * (3.5 + q.sorot * .8 + (q.terang || 0) * 2.6 + sin(t * 3 + q.fase) * .12)); q.c.material.opacity = .72 + q.sorot * .28 - q.redup * .4; q.c.position.z = -r * .6;
          if (q.sinar) { q.sinar.position.z = -r * 1.05; q.sinar.scale.setScalar(r * (4.7 + sin(t * 2.2 + q.fase) * .3 + q.sorot * .7)); q.sinar.rotation.z = t * .5; q.cincin.scale.setScalar(r); q.cincin.rotation.set(1.22 + sin(t * .7) * .1, 0, 0); q.cincin.rotation.y = sin(t * .9 + q.fase) * .4; if (q.panggung && q.k > .9 && random() < dt * 5) kilap.tambah({ p: q.p.clone().add(v3(acak(-1, 1), acak(-1, 1), acak(-1, 1)).multiplyScalar(r * 1.7)), v: v3(0, .12, 0), umur: .7, s: v3(.05, .05, .05), c: '#fff0b0' }); }
        }
        for (const q of ombak) { q.t += dt; const k = q.t / q.lama; q.m.visible = k < 1; if (k < 1) { const e = 1 - (1 - k) ** 2.4; q.m.scale.set(q.besar * e, 1, q.besar * e); q.m.material.opacity = (1 - k) * .8; } }
        return kilap.langkah(dt, t) || ada;
      },
      tampak(x) { if (x) { for (const j of JENIS) { const q = buat({ id: 'uji', j }); q.g.visible = true; q.m.scale.setScalar(.1); q.g.position.set(0, .5, 0); } } else for (const q of [...semua]) buang(q); kilap.m.visible = tiang.visible = x; kilap.m.count = x ? 1 : 0; for (const q of ombak) q.m.visible = x; },
    };
    poros.position.set(0, TINGGI, 0); return api;
  }
  BK.bola = bola;
})(self);
