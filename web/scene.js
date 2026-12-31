// Sutradara diorama SELOGO: kamera, cahaya, gerak karakter, dan kartu yang berpindah tangan.
// Hanya menggambar. Aturan ada di engine.js, urutan main di app.js. Kalau file ini gagal, app.js memakai meja 2D.
(function (root) {
  'use strict';
  const BK = root.BK, W = BK && BK.world; if (!W) return;
  const { T, FLOOR, TAU } = W, SEAT = 1.5, DUDUK = .12, PILE = .47, FAN = .205, GAP = .0045, FANKU = .25; // DUDUK: tebal bantal duduk, supaya bahu mereka lebih tinggi dari daun meja. FANKU: kartu di tanganku sendiri, dilihat dari mata pemain
  const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const EASE = { out: k => 1 - (1 - k) ** 3, io: k => (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2), sine: k => .5 - .5 * Math.cos(Math.PI * k), back: k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, quart: k => 1 - (1 - k) ** 4 };
  const euler = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
  const UP = euler(-Math.PI / 2, 0, 0), DOWN = euler(Math.PI / 2, 0, 0), HALF = euler(0, Math.PI, 0), Y = v3(0, 1, 0);
  // Tempat duduk: arah hadap (a) dan geserannya di sepanjang meja (z). 0-3 meja persegi: 0 di dekat kamera, lalu searah jarum jam.
  // 10-16 meja panjang untuk 5-6 pemain: 10 bawah, 11-12 kiri (dekat, jauh), 13 atas, 14-15 kanan (jauh, dekat), 16 kanan tengah.
  const ULUR = .52, JARAK = .6, PANJANG = { 10: [0, ULUR], 11: [-Math.PI / 2, JARAK], 12: [-Math.PI / 2, -JARAK], 13: [-Math.PI, -ULUR], 14: [Math.PI / 2, -JARAK], 15: [Math.PI / 2, JARAK], 16: [Math.PI / 2, 0] };
  const phi = s => (s >= 10 ? PANJANG[s][0] : -s * Math.PI / 2), ulur = s => (s >= 10 ? PANJANG[s][1] : 0), tepi = (s, r, y = 0) => v3(Math.sin(phi(s)) * r, y, Math.cos(phi(s)) * r + ulur(s)); // tepi: titik di depan kursi, berjarak r dari poros mejanya
  const tilt = c => { let h = 7; for (const x of String(c)) h = (h * 31 + x.charCodeAt(0)) % 997; return (h / 997 - .5) * .3; };

  async function make(canvas, opt = {}) {
    const small = Math.min(root.innerWidth, root.innerHeight) < 600;
    let rev = 0; // bertambah setiap kali titik jangkar nama dan tombol bisa berpindah
    const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' }); R.debug.checkShaderErrors = false; // memeriksa shader memaksa browser menunggu GPU
    R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
    BK.bahan.siapkan(R); const efek = BK.efek(R); efek.mutu = opt.mutu ?? 2; efek.halus = opt.halus ?? !efek.bawaan; // 2: pantulan dan pendar, 1: pendar, 0: warna saja
    const mat = W.mats(), milik = new Set(Object.values(mat)), C = W.cards(), S = new T.Scene(), world = new T.Group(), rig = new T.Group();
    let kini = Math.max(0, Math.min(W.SUASANA.length - 1, opt.suasana | 0)), rasa = W.SUASANA[kini]; // suasana yang sedang tampil: warna, cahaya, langit, dan benda di sekitar meja
    S.background = new T.Color(); S.fog = new T.Fog('#ffffff', 9, 24); S.add(world, rig);

    const rest = () => new Promise(r => setTimeout(r)); // beri napas di antara pekerjaan berat supaya tombol tetap responsif
    const gl = R.getContext(), done = async () => { // tunggu GPU selesai tanpa menahan halaman
      const f = gl.fenceSync && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!f) return rest();
      for (let i = 0; i < 400 && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED; i++) await new Promise(r => setTimeout(r, 6)); gl.deleteSync(f);
    };

    /* ---------- cahaya studio: lampu utama lembut dari kiri atas, isian terang dari segala arah ---------- */
    {
      const e = new T.Scene(); e.background = new T.Color('#9a8c8f');
      const card = (c, k, p, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
      card('#fffaf0', 7, [-4, 6, 4], 5, 5); card('#ffd9bd', 2.4, [0, 2, -8], 16, 5); card('#fff6ec', 2.4, [7, 5, 1], 4, 6); card('#cfe6ff', 1.4, [6, 0, 6], 5, 5); card('#ffffff', 5, [0, 9, 0], 3, 3);
      const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(e, .04).texture; pm.dispose();
    }
    const hemi = new T.HemisphereLight(), key = new T.DirectionalLight(), back = new T.DirectionalLight(); // ambien kuat, bayangan lembut: warnanya tampil persis seperti yang dipilih
    back.position.set(2.4, 2.6, -6); rig.add(hemi, key, back);
    function cahaya() { const [b, k, a, z] = rasa.kabut; S.background.set(b); S.fog.color.set(k); S.fog.near = a; S.fog.far = z; S.environmentIntensity = rasa.env; hemi.color.set(rasa.hemi[0]); hemi.groundColor.set(rasa.hemi[1]); hemi.intensity = rasa.hemi[2]; key.color.set(rasa.utama[0]); key.intensity = rasa.utama[1]; key.position.set(...rasa.utama[2]); back.color.set(rasa.belakang[0]); back.intensity = rasa.belakang[1]; efek.suasana(rasa); }
    cahaya();
    key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.7, bottom: -2.7, near: 1, far: 13 }); key.shadow.bias = -.0006; key.shadow.normalBias = .018; key.shadow.radius = 3.5;

    /* ---------- isi dunia ---------- */
    // uap minuman: dua titik, tempatnya mengikuti isi meja tiap latar
    const puffs = Array.from({ length: 6 }, (_, b) => { const s = new T.Sprite(new T.SpriteMaterial({ map: mat.glow, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.userData = { k: b % 3 / 3, ada: false }; world.add(s); return s; }), uapkan = u => puffs.forEach((s, b) => { const p = u[b / 3 | 0]; s.userData.ada = !!p; if (p) [s.userData.x, s.userData.z, s.userData.y] = p; });
    const buang = o => o.traverse(m => { m.userData.buang?.(); if (!m.isSprite) m.geometry?.dispose(); if (m.material && !milik.has(m.material) && m.material !== mat.tokoh) { if (m.material.map && m.material.map !== mat.glow) m.material.map.dispose(); m.material.dispose(); } m.dispose?.(); }); // melepas memori GPU
    let tatapan = null, tegang = 0, mauTegang = 0, banyak = opt.ramai ?? 2, lentera = [], terang = -1, pesta = false; // pesta: ada yang pas di target, semua lampu lebih terang
    let tanah, props, hut, papan, panjang = false; const bangun = async t => { // dicicil: tiap lukisan dan bentuk dikirim ke GPU satu per satu, jadi layar tidak membeku
      const tex = []; for (const n of [t.langit, t.jauh, t.dekat]) { const x = W.lukis(n); await rest(); R.initTexture(x); tex.push(x); await done(); } const a = W.ground(mat, t); await rest(); const b = W.props(mat, t); await rest(); const c = W.hut(mat, t, tex); await rest(); c.ramai = W.ramai(mat, t); c.tepian.add(c.ramai.root); await rest(); return [a, b, c]; }, susun = q => { [tanah, props, hut] = q; alas(); lentera = [...props.userData.big, ...hut.nyala].filter(o => o.userData.terang); terang = -1; world.add(tanah, props); rig.add(hut.root, hut.tepian); };
    function alas() { // meja persegi atau panjang, beserta isinya
      if (papan) { world.remove(papan); buang(papan); } const dz = panjang ? ULUR : 0; papan = W.meja(mat, rasa, dz); world.add(papan); props.userData.geser(dz); uapkan(props.userData.uap.map(([x, z, y]) => [x, z + Math.sign(z) * dz, y])); hut.hias.root.position.z = -dz * .5;
    }
    await rest(); susun(await bangun(rasa)); const oyen = W.cat(mat); world.add(oyen.root); await rest();
    const pile = new T.Group(); world.add(pile);
    const cardMesh = (f, b) => { const m = new T.Mesh(C.geo(f || 'back', b || 'back'), C.mat); m.castShadow = m.receiveShadow = true; return m; };
    const heap = (f, b) => { const m = new T.InstancedMesh(C.geo(f, b), C.mat, 60); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; pile.add(m); return m; };
    const stock = heap('blank', 'back'), dead = heap('blank', 'blank'), top = cardMesh('back'), puncak = cardMesh('back'); top.visible = puncak.visible = false; pile.add(top, puncak); let atas = null; // puncak: kartu tertutup teratas yang sedang terbuka (Kartu Kebongkar)
    const PX = { stock: -.315, open: .315 }, count = { stock: 0, open: 0 }; let face = null;
    { const m = new T.Matrix4(), p = v3(), q = new T.Quaternion(), s = v3(PILE, PILE, PILE); for (let i = 0; i < 60; i++) { const a = Math.sin(i * 12.9) * .5, b = Math.cos(i * 7.7) * .5; stock.setMatrixAt(i, m.compose(p.set(PX.stock + a * .008, GAP * (i + .5), b * .008), q.setFromEuler(new T.Euler(Math.PI / 2, 0, a * .02)), s)); dead.setMatrixAt(i, m.compose(p.set(PX.open + a * .02, GAP * (i + .5), b * .02), q.setFromEuler(new T.Euler(-Math.PI / 2, 0, b * .2)), s)); } }
    const plane = (w, h, o) => { const m = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })); m.renderOrder = 3; return m; };
    // tempat kartu terbuka, cahaya giliran, dan bingkai kuning untuk tumpukan yang boleh diambil
    const slotTex = W.paint(200, 284, x => { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 7; x.setLineDash([20, 14]); x.beginPath(); x.roundRect(8, 8, 184, 268, 16); x.stroke(); });
    const slotM = plane(PILE, PILE * 1.42, { map: slotTex, opacity: .7 }); slotM.position.set(PX.open, .002, 0); pile.add(slotM);
    const ringTex = W.paint(240, 330, x => { for (const [w, a] of [[34, .16], [24, .3], [13, 1]]) { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = w; x.beginPath(); x.roundRect(20, 20, 200, 290, 24); x.stroke(); } });
    const rings = {}; for (const k of ['stock', 'open']) { rings[k] = plane(PILE * 1.2 * 1.06, PILE * 1.65 * 1.06, { map: ringTex, opacity: 0 }); rings[k].position.x = PX[k]; pile.add(rings[k]); }
    const beamTex = W.paint(256, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h, 0, w / 2, h, w / 2); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.4, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const beam = new T.Group(), glow = plane(1.5, .62, { map: beamTex, opacity: 0, blending: T.AdditiveBlending }); glow.position.set(0, .004, .62); beam.add(glow); world.add(beam);
    // Panah arah putaran: mengalir di taplak dari yang sedang main ke pemain sesudahnya.
    const alirTex = W.paint(96, 96, x => { x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(30, 18); x.lineTo(66, 48); x.lineTo(30, 78); x.strokeStyle = 'rgba(70,25,10,.55)'; x.lineWidth = 27; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 16; x.stroke(); }), alir = Array.from({ length: 6 }, () => { const m = plane(.17, .17, { map: alirTex, opacity: 0 }); m.visible = false; m.renderOrder = 2; m.material.color.set('#ffd867'); world.add(m); return m; }); let alirK = 0, alirMau = 0, alirKunci = '';
    const panah = (tepi, isi) => W.paint(128, 128, x => { x.lineJoin = 'round'; x.beginPath(); x.moveTo(26, 40); x.lineTo(102, 40); x.lineTo(64, 92); x.closePath(); x.strokeStyle = tepi; x.lineWidth = 34; x.stroke(); x.strokeStyle = x.fillStyle = isi; x.lineWidth = 20; x.stroke(); x.fill(); }), PANAH = { biasa: panah('#ffffff', '#f8c451') };
    const mark = new T.Sprite(new T.SpriteMaterial({ map: PANAH.biasa, transparent: true, depthWrite: false, toneMapped: false, fog: false })); mark.scale.setScalar(.2); mark.renderOrder = 4; mark.visible = false; world.add(mark); const pins = [0, 1, 2, 3].map(() => { const m = mark.clone(); world.add(m); return m; }); let aimed = [];
    // debu halus
    const motes = (() => { const n = 46, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = Math.sin(i * 7.1) * 2.6; P[i * 3 + 1] = .1 + ((i * .37) % 1) * 1.9; P[i * 3 + 2] = Math.cos(i * 4.3) * 2.2; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); const m = new T.Points(g, new T.PointsMaterial({ map: mat.glow, color: rasa.debu[0], size: rasa.debu[1], transparent: true, opacity: rasa.debu[2], depthWrite: false, blending: T.AdditiveBlending })); rig.add(m); return m; })();
    const hero = new T.Group(); ['AS', 'KS', 'QS', 'JS'].forEach((c, i) => { const m = cardMesh(c), a = (1.5 - i) * .24; m.position.set(-Math.sin(a) * .62, Math.cos(a) * .62, i * .012); m.quaternion.copy(euler(0, 0, a)); m.scale.setScalar(.4); hero.add(m); }); hero.position.set(0, -.5, 1.42); hero.rotation.x = -.2; rig.add(hero);
    // sinar berputar di belakang pemenang, sama seperti latar kartu J, Q, K
    const rays = new T.Mesh(new T.CircleGeometry(3.4, 40), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, opacity: 0, map: W.paint(1024, 1024, (x, w) => { x.translate(w / 2, w / 2); for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); const g = x.createLinearGradient(0, 0, 0, -w / 2); g.addColorStop(0, 'rgba(255,246,205,.9)'); g.addColorStop(.55, 'rgba(255,226,130,.55)'); g.addColorStop(1, 'rgba(255,201,40,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-w * .044, -w / 2); x.lineTo(w * .044, -w / 2); x.fill(); } }) })); rays.renderOrder = 2; rays.visible = false; world.add(rays);
    const polos = rays.material.blending, pendar = () => { rays.material.color.set(rasa.sinar || '#ffffff'); rays.material.blending = rasa.sinar ? T.AdditiveBlending : polos; const p = rasa.penanda; for (const k in rings) rings[k].material.color.set(p || '#ffcd32'); glow.material.color.set(p || '#ffc541'); for (const m of [mark, ...pins]) m.material.map = p ? PANAH.kertas ||= panah('#151519', p) : PANAH.biasa; }; pendar(); // penanda giliran dan tumpukan ikut latar
    // latar polos di belakang avatar yang sedang dipilih, warnanya ikut avatarnya
    const latar = new T.Mesh(new T.CircleGeometry(1, 56), new T.MeshBasicMaterial({ fog: false, toneMapped: false })), warna = new T.Color('#c0c6ff'); latar.userData.k = 0; latar.visible = false; world.add(latar);
    const barang = W.barang(mat); world.add(...barang, barang.tumpah); // cetakannya saja; yang terbang dibuat di bekas.js
    const dadu = [0, 1, 2].map(() => { const m = W.dadu(mat); m.visible = false; pile.add(m); return m; }); let mataDadu = ''; const BESAR = 1.5;
    const tameng = new T.Mesh(W.perisai(), mat.gloss), kilau = new T.Sprite(new T.SpriteMaterial({ map: mat.glow, color: W.MADU, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })), gelang = new T.Mesh(new T.RingGeometry(.42, .5, 48), new T.MeshBasicMaterial({ color: W.MADU, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); tameng.visible = kilau.visible = gelang.visible = false; world.add(kilau, gelang, tameng); // perisai kartu 4
    const trofi = W.piala(mat); trofi.userData.seat = null; world.add(trofi);
    const jar = W.bottle(mat); jar.visible = false; world.add(jar);
    const bits = (() => { const n = 130, m = new T.InstancedMesh(new T.PlaneGeometry(.075, .05), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5 }), n), c = new T.Color(); const warnai = () => { for (let i = 0; i < n; i++) m.setColorAt(i, c.set([rasa.penanda ? '#1b1a20' : '#f8c451', '#ffffff', rasa.pokok, rasa.penanda || '#f5e3b8', rasa.tepi][i % 5])); m.instanceColor.needsUpdate = true; }; warnai(); m.count = n; m.visible = false; m.frustumCulled = false; world.add(m); return { m, t: -1, at: v3(), warnai }; })();

    /* ---------- karakter: dibuat saat avatarnya pertama kali dipakai ---------- */
    const TK = BK.tingkah, KOSONG = TK?.NOL(), folks = [], mata = BK.pov ? BK.pov() : null, pv = { on: !!mata && opt.pov !== false, k: 0, sorot: null, pilih: null, redup: [], tarik: null, turun: 0, mauTurun: false, rapat: .19, siap: true }; // k: 0 kamera sutradara, 1 mata pemain
    if (mata) mata.gaya = opt.pegang ? 1 : 0;
    const dariMata = () => pv.on && shot?.name === 'play', kursiku = () => (dariMata() ? shot.seat : -1);
    const KIPAS = new T.Vector3(.03, .7, .69), REBAH = new T.Vector3(.21, .575, .62); // letak kipas kartu pemain lain, dan tangan kirinya saat tidak memegang kartu
    let bantalG = null; const bantal = () => { bantalG ||= W.weld(W.dye(W.put(W.rbox(.84, .13, .74, .055), [0, -.062, .1]), '#c9583f'), W.dye(W.put(W.ring(.34, .012, TAU, 40, 6), [0, .002, .1], [Math.PI / 2, 0, 0]), '#f4c56a')); const m = new T.Mesh(bantalG, mat.liat); m.castShadow = m.receiveShadow = true; return m; };
    function folk(i) {
      let f = folks.find(x => x.i === i); if (f) return f;
      f = { ...W.person(i, mat), seat: 0, on: false, size: 0, cards: [], reveal: false, mood: 'idle', until: 0, blink: 1 + i % 4, look: v3(), eye: v3(0, .3, 0), glance: 0, hold: null, dance: 0, riang: 0, yaw: 0, gerak: -1, mulai: 0, pukul: null, P: TK?.NOL(), ulah: null, ulahT: 0, ulahE: 0, lalu: '', condong: [0, 0], letak: [v3(), v3()], bicara: 0 };
      f.leher = f.head.position.clone(); f.fan = new T.Group(); f.fan.position.copy(KIPAS); f.fan.rotation.set(-.46, 0, 0, 'YXZ'); f.root.add(f.fan);
      f.rest = [v3(-.21, .575, .62), v3(.21, .575, .62)]; f.hand = f.rest.map(x => x.clone()); f.root.scale.setScalar(.001); f.root.visible = false; world.add(f.root); f.root.add(bantal());
      folks.push(f); sit(f, folks.length % 4); return f;
    }
    const at = seat => folks.find(f => f.on && f.seat === seat), arah = s => { const p = tepi(s, SEAT); return Math.atan2(p.x, p.z); };
    function sit(f, seat) { f.seat = seat; f.ulah = null; f.ulahT = 0; rev++; const a = phi(seat); f.home = tepi(seat, SEAT, FLOOR + DUDUK); f.root.position.copy(f.home); f.root.rotation.y = a + Math.PI; }
    for (const i of new Set(opt.looks || [0, 1, 2])) { await W.cicil(i, rest); folk(i); await rest(); }
    const headAt = (f, up = .3) => f.head.localToWorld(v3(0, up, .02)), crown = (f, up) => f.home.clone().add(v3(0, f.leher.y + up, -f.leher.z).applyAxisAngle(Y, phi(f.seat))); // crown: tidak ikut anggukan kepala

    const RUAS = .72, slotKu = (f, i, n) => { // kipas di tangan kiriku: kiri ke kanan, yang kanan paling depan. Yang dipilih terangkat dan sedikit tegak, tetangganya memberi jalan
      const cari = c => (c ? f.cards.findIndex(m => m?.userData.c === c) : -1), ip = cari(pv.pilih), io = cari(pv.sorot), buka = (j, k) => (j < 0 || j === i ? 0 : Math.sign(j - i) * k / Math.abs(j - i)), pil = ip === i && ip >= 0, on = io === i && io >= 0;
      const w = Math.min(pv.rapat, .74 / Math.max(1, n)), a = ((n - 1) / 2 - i) * w + buka(ip, .05) + (io === ip ? 0 : buka(io, .018)), c = f.cards[i]?.userData.c, r = RUAS + (pil ? .115 : on ? .04 : 0) - (c && pv.redup.includes(c) ? .035 : 0);
      return { p: v3(Math.sin(a) * r, Math.cos(a) * r - RUAS, -i * .0085 - (on || pil ? .006 : 0)), q: euler(0, 0, -a * (pil ? .7 : 1)).multiply(HALF), s: FANKU * (pil ? 1.06 : on ? 1.025 : 1) };
    };
    const pegas = (m, s, dt) => { // kartuku dikejar dengan pegas: berangkat pelan, sampai dengan sedikit ayunan. Dihitung per langkah kecil supaya sama di layar 30 maupun 144 Hz
      const u = m.userData, v = u.laju ||= v3(), n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) for (const k of 'xyz') { v[k] += ((s.p[k] - m.position[k]) * 270 - v[k] * 25) * h; m.position[k] += v[k] * h; }
      const e = 1 - Math.exp(-dt * 15); m.quaternion.slerp(s.q, e); m.scale.setScalar(m.scale.x + (s.s - m.scale.x) * e);
    };
    // Garis tepi di belakang tiap kartu di tanganku, supaya kartu putih yang bertumpuk tidak menyatu.
    const TEPI = (() => { const w = .519, h = .729, r = .085, s = new T.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return new T.ShapeGeometry(s, 5); })(), TEPIM = new T.MeshBasicMaterial({ color: '#5a463f', side: T.DoubleSide });
    const bingkai = (m, ya) => { const u = m.userData; if (!!u.tepi === ya) return; if (ya) { u.tepi = new T.Mesh(TEPI, TEPIM); u.tepi.position.z = -.007; m.add(u.tepi); m.receiveShadow = false; } else { m.remove(u.tepi); u.tepi = null; m.receiveShadow = true; } }; // kartuku ikut kamera, jadi bayangan yang diperbarui berkala akan berkedip di atasnya
    const slot = (f, i, n) => { if (f.aku) return slotKu(f, i, n); const a = ((n - 1) / 2 - i) * .2; return { p: v3(-Math.sin(a) * .152, Math.cos(a) * .152, i * .007), q: euler(0, 0, a).multiply(f.reveal ? new T.Quaternion() : HALF) }; };
    function slotWorld(f, i, n) { const s = slot(f, i, n); f.fan.updateWorldMatrix(true, false); return { p: f.fan.localToWorld(s.p), q: f.fan.getWorldQuaternion(new T.Quaternion()).multiply(s.q), s: f.aku ? FANKU * f.fan.scale.x : FAN }; }
    function addCard(f, i = f.cards.length, front) { const m = cardMesh(front || 'back'); const s = slot(f, i, f.cards.length + 1); m.position.copy(s.p); m.quaternion.copy(s.q); m.scale.setScalar(f.aku ? FANKU : FAN); m.userData.c = f.aku ? front : null; f.fan.add(m); f.cards.splice(i, 0, m); return m; }
    function tanganku(f, list) { // samakan kipasku dengan daftar kode kartu; kartu yang sama berpindah tempat, tidak diganti
      const sisa = [...f.cards], ada = list.map(c => { const i = sisa.findIndex(m => m.userData.c === c); return i < 0 ? null : sisa.splice(i, 1)[0]; });
      f.cards = ada.map((m, i) => { m ||= sisa.shift(); if (!m) { m = cardMesh('back'); f.fan.add(m); const s = slotKu({ cards: [] }, i, list.length); m.position.copy(s.p); m.quaternion.copy(s.q); m.scale.setScalar(FANKU); } m.userData.c = list[i]; m.geometry = C.geo(list[i] || 'back'); return m; });
      for (const m of sisa) f.fan.remove(m); f.reveal = false; stir(700);
    }
    function akui() { // tandai tokohku sendiri: kepalanya disembunyikan, tangannya jadi tanganku
      const s = pv.siap ? kursiku() : -1; for (const f of folks) {
        const ya = f.on && f.seat === s; if (!!f.aku === ya) continue; f.aku = ya; f.fan.rotation.order = 'YXZ'; f.fan.scale.setScalar(1); f.siapKu = false; f.yaw = 0; if (!ya) f.root.position.copy(f.home);
        f.rest = ya ? [v3(-.44, .7, .62), v3(.2, .8, .8)] : [v3(-.21, .575, .62), v3(.21, .575, .62)]; f.hand.forEach((h, i) => h.copy(f.rest[i])); if (!ya) { f.head.visible = f.torso.visible = f.fan.visible = true; f.fan.position.copy(KIPAS); f.fan.rotation.set(-.46, 0, 0); }
        f.cards.forEach(m => { m.scale.setScalar(ya ? FANKU : FAN); bingkai(m, ya); if (!ya) m.userData.c = null; });
      }
    }
    function setFan(f, n, faces) { if (f.aku) return tanganku(f, Array.from({ length: n }, (_, i) => (faces && faces[i]) || 'back')); while (f.cards.length > n) f.fan.remove(f.cards.pop()); while (f.cards.length < n) addCard(f); f.reveal = !!faces; f.cards.forEach((m, i) => { m.geometry = C.geo((faces && faces[i]) || 'back'); }); stir(700); }

    const kipas = fans => { for (const f of folks) if (f.on) { const x = fans.find(q => q.seat === f.seat); if (x) setFan(f, x.n, x.faces); } };

    // lengan dua ruas. Kalau target terlalu jauh, lengannya melar seperti karet.
    const a1 = v3(), a2 = v3(), a3 = v3();
    const bone = (m, a, b) => { a3.subVectors(b, a); const L = a3.length() || 1e-4; m.position.copy(a); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(Y, a3.divideScalar(L)); };
    function reachArm(arm, to, tebal = 1) {
      const S0 = arm.shoulder, d = a1.subVectors(to, S0), L = d.length(), len = Math.max(.3, L / 1.94), half = L / 2, h = Math.sqrt(Math.max(0, len * len - half * half)); d.normalize();
      a2.set(arm.s * .85, arm.tekuk, -.18); a2.addScaledVector(d, -a2.dot(d)).normalize();
      const el = arm.elbow.position.copy(S0).addScaledVector(d, half).addScaledVector(a2, h); { const D = arm.daun, w = D ? clamp((to.z - D[1] + .04) / .12, 0, 1) : 0; if (w) el.y = Math.max(el.y, lerp(el.y, D[0] + .1 * tebal, w)); } // siku bertumpu di atas daun meja, tidak menembusnya. daun: tinggi dan tepinya
      bone(arm.up, S0, el); bone(arm.lo, el, to); for (const m of [arm.up, arm.lo]) m.scale.x = m.scale.z = tebal; arm.elbow.scale.setScalar(tebal); arm.sendi.scale.setScalar(tebal);
    }
    // Pose tangan mengikuti keadaannya: menggenggam kipas, terbuka saat terangkat, selain itu santai dengan telapak ke meja. Lengannya berakhir di pergelangan, bukan di telapak.
    const DAUN = [-FLOOR - DUDUK + .006, .44], h1 = v3(), h2 = v3(), h3 = v3(), hq = new T.Quaternion(), hm = new T.Matrix4();
    function tangan(f, dt) {
      const k = f.aku ? .6 : 1.06; for (const h of [0, 1]) {
        const arm = f.arms[h]; arm.tekuk = -.62; const to = f.aku ? f.hand[h] : f.letak[h], menari = !f.aku && f.riang > .25 && !!(h ? f.P?.S : f.P?.K), gaya = menari ? (h ? f.P.tS : f.P.tK) : null, isyarat = menari || h || f.aku || !f.P?.kn || to.y < .76 ? null : f.P.telapak, tepuk = f.gerak === 3 && !f.aku && !f.cards.length && to.y > .8, genggam = h === 1 && f.cards.length > 0 && f.fan.visible && !f.lengan && to.distanceToSquared(f.rest[1]) < .0036, pose = genggam ? 'genggam' : menari ? (gaya ? 'santai' : 'buka') : isyarat ? (isyarat[2] > .5 ? 'buka' : 'santai') : to.y > .92 || tepuk ? 'buka' : 'santai', b = arm.bentuk[pose];
        if (gaya) arm.tekuk = .1; if (genggam) hq.copy(f.fan.quaternion); else {
          reachArm(arm, to); h1.subVectors(to, arm.elbow.position).normalize(); if (menari) { if (gaya) h1.fromArray(gaya, 3); else h1.y += .25; } else if (tepuk) h1.set(0, 1, .55); else if (isyarat) h1.y += .55; else if (pose === 'buka') h1.y += .7; else if (f.aku) h1.y *= .25; else h1.setY(0).normalize().setY(-.2); h1.normalize(); h2.set(tepuk ? (h ? -1 : 1) : 0, pose === 'buka' ? 0 : -1, pose === 'buka' ? (tepuk ? .1 : 1) : 0); if (isyarat) h2.fromArray(isyarat); if (menari) { if (gaya) h2.fromArray(gaya); else { const u = clamp(h1.y * 1.6 + .2, 0, 1); h2.set(0, u - 1, u + .15); } } // menari: tangan searah lengan bawahnya; gaya = arah telapak dan arah jari yang ditentukan tariannya
          h2.addScaledVector(h1, -h2.dot(h1)).normalize(); h3.crossVectors(h1, h2); hq.setFromRotationMatrix(hm.makeBasis(h3, h1, h2));
        }
        const q = arm.hand.quaternion; if (quiet || !arm.siap || genggam && arm.pose === pose && q.angleTo(hq) < .5) q.copy(hq); else q.slerp(hq, 1 - Math.exp(-dt * 18)); arm.siap = true; arm.daun = f.aku ? null : DAUN; if (arm.pose !== pose || arm.hand.geometry !== b.g) { arm.pose = pose; arm.hand.geometry = b.g; }
        arm.hand.position.copy(to); arm.hand.scale.setScalar(k); reachArm(arm, h1.copy(b.w).multiplyScalar(k).applyQuaternion(q).add(to), f.aku ? .84 : 1);
      }
    }

    // Avatar yang belum jadi dibentuk dulu sambil jalan; kursinya kosong sepersekian detik, layarnya tidak pernah beku.
    let duduk = null, meja = null, cermin = null, nanti = null, mulai = false, laju = 16; // laju: jarak antar bingkai belakangan ini (ms)
    function tunggu(list, lalu) {
      const belum = list.filter(i => !W.siap(i)); if (!belum.length) return;
      const p = nanti = Promise.all([nanti, (async () => { for (const i of belum) await W.cicil(i, () => (document.hidden ? 0 : rest()), clamp(laju * .5, 8, 40)); })()]).then(() => { if (nanti === p) nanti = null; lalu(); });
    }
    async function cadangan() { // sisanya dibentuk pelan-pelan saat senggang, supaya memilih avatar langsung tampil
      const senggang = () => new Promise(ok => { const t = () => (document.hidden || dead3 || jobs.size ? setTimeout(t, dead3 ? 2000 : 300) : root.requestIdleCallback ? root.requestIdleCallback(ok, { timeout: 1500 }) : setTimeout(ok, 40)); t(); });
      await new Promise(ok => setTimeout(ok, 2500)); for (let i = 0; i < W.CAST; i++) { await senggang(); await W.cicil(i, senggang, 4); }
    }

    /* ---------- waktu ---------- */
    const jobs = new Set(); let now = performance.now(), quiet = !!opt.calm, busyTo = 0, rush = 1, dead3 = true; // dead3: putaran gambar berhenti sampai start() dipanggil
    let wake = () => {}; const stir = ms => { busyTo = Math.max(busyTo, performance.now() + ms); wake(); };
    let bolaku = null, amukan = null, mundurT = null; // bola Ultimate (bola.js), amukan Oyen (ngamuk.js), dan waktu yang sedang berjalan mundur
    const tween = (ms, f, e = EASE.out) => (quiet || document.hidden || dead3 ? (f(1), stir(80), Promise.resolve()) : new Promise(ok => { f(0); jobs.add({ t: performance.now(), ms: ms / rush, f, e, ok }); }));
    const nap = ms => tween(ms, () => {});
    const flush = () => { for (const j of jobs) { jobs.delete(j); try { j.f(1); } catch { /* yang penting gilirannya lanjut */ } j.ok(); } bolaku?.tuntas(); amukan?.tuntas(); mundurT?.habis(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else { stir(400); wake(); } });

    /* ---------- kamera ---------- */
    const cam = new T.PerspectiveCamera(40, 1, .1, 70), V = { az: 0, pitch: .2, D: 6, f: 900, tx: 0, ty: .2, tz: 0, px: 0, py: 0, ul: 0 }; let seen = 0, cw = 1, ch = 1, shot = null, lean = { x: 0, y: 0, mu: 0, mv: 0, u: 0, v: 0, k: 1 }; // lean: kamera di luar permainan condong mengikuti kursor. x, y tujuannya; u, v letaknya kini; k seberapa berlaku
    const SHOT = {
      home: { pitch: .19, D: 5.4, t: [0, .22, -.1], pts: [[-1.72, -.28, 0], [1.72, -.28, 0], [0, 1.12, -1.2], [0, -.34, 1.1]] },
      judul: { pitch: .19, D: 5.4, t: [0, .22, -.1], pts: [[-1.72, -.28, 0], [1.72, -.28, 0], [0, 1.12, -1.2], [0, -.34, 1.1]] }, // beranda pembuka: sama dengan home, tanpa kipas kartu karena tempatnya dipakai tombol Main
      lobby: { pitch: .46, D: 5.6, t: [0, .1, 0], pts: [[-1.72, -.1, 0], [1.72, -.1, 0], [0, 1.02, -1.2], [0, -.2, 1.12]] },
      play: { pitch: .93, D: 5.3, t: [0, .05, 0], low: .66, pts: [[-1.09, 0, 1.06], [1.09, 0, 1.06], [-1.6, .5, 0], [1.6, .5, 0], [0, 1.06, -1.3]], slim: [[-1.07, 0, 1.06], [1.07, 0, 1.06], [-1.5, .5, 0], [1.5, .5, 0], [0, 1.04, -1.3]] },
      win: { pitch: .2, D: 3.6, t: [0, .5, 0], pts: [[-.84, -.42, 0], [.84, -.42, 0], [0, 1.2, 0]], slim: [[-.55, .09, 0], [.55, .09, 0], [0, 1.12, 0]] },
      cermin: { pitch: .16, D: 3.6, t: [0, .5, 0], pts: [[-1.02, -.5, 0], [1.02, -.5, 0], [0, 1.4, 0]], slim: [[-.72, -.12, 0], [.72, -.12, 0], [0, 1.36, 0]] },
    }; // win: pemenang dari dekat. cermin: karakter yang sedang dipilih, lebih lapang karena ia melambai
    function solve({ name, rect, seat = 0 }) {
      const s = SHOT[name], win = name === 'win' || name === 'cermin', cp = Math.cos(s.pitch), sp = Math.sin(s.pitch); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      const titik = s.slim && (win ? rect.h < 420 : rect.w < rect.h * .95) ? s.slim : s.pts;
      for (const p of !panjang || win ? titik : titik.flatMap(([x, y, z]) => (Math.abs(z) < .1 ? [[x, y, JARAK], [x, y, -JARAK]] : [[x, y, z + Math.sign(z) * ULUR]]))) { const x = p[0] - s.t[0], y = p[1] - s.t[1], z = p[2] - s.t[2], d = s.D - (y * sp + z * cp), a = x / d, b = (y * cp - z * sp) / d; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
      const f = Math.min(rect.w / (x1 - x0), rect.h / (y1 - y0)), a = phi(seat), c = win ? at(seat)?.home || v3() : v3();
      return { ul: win ? 0 : ulur(seat), az: win ? a + Math.PI + .3 : a, pitch: s.pitch, D: s.D, f, tx: c.x + s.t[0], ty: s.t[1], tz: c.z + s.t[2], px: rect.x + rect.w / 2 - f * (x0 + x1) / 2, py: rect.y + rect.h / 2 + f * (y0 + y1) / 2 + (rect.h - f * (y1 - y0)) * ((s.low || .5) - .5) };
    }
    const near = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
    function view(next, ms = 1100) {
      const to = solve(next), from = { ...V }, same = shot && shot.name === next.name; to.az = V.az + near(V.az, to.az); const jauh = same && next.name === 'play' && pv.k > .5 && !quiet && Math.abs(to.az - V.az) > .4; shot = next; pv.siap = !jauh; akui(); const k0 = pv.k, k1 = dariMata() ? 1 : 0; if (k1 && k0 < .02) mata.lurus(cw / ch);
      if (same && next.name === 'play' && Math.abs(to.az - V.az) > 3) to.az = V.az - Math.PI; // pindah kursi lewat arah jarum jam
      const swing = Math.abs(to.az - from.az) > .4 && next.name === 'play';
      return tween(ms, k => { for (const n in to) V[n] = lerp(from[n], to[n], k); pv.k = lerp(k0, k1, k); if (swing) V.pitch -= Math.sin(k * Math.PI) * .22; if (!pv.siap && shot === next && (k >= 1 || Math.abs(to.az - V.az) < .3)) { pv.siap = true; akui(); if (meja) kipas(meja.fans); } stir(60); }, EASE.sine); // pindah kursi: orang yang dituju baru menjadi aku, tanpa kepala, setelah kamera sampai padanya
    }
    // Kamera pandu: Ultimate dan Oyen meminjam kamera sebentar. k mengejar mau dalam dua tahap, jadi berangkat dan pulangnya lembut; letaknya sendiri juga dikejar, jadi pindah bidikan tidak meloncat.
    const pandu = { k: 0, m: 0, mau: 0, laju: 6, p: new T.Vector3(), l: new T.Vector3(), fov: 48, tp: new T.Vector3(), tl: new T.Vector3(), tf: 48, q: new T.Quaternion(), M: new T.Matrix4() };
    function panduan(p, l, fov, laju = 6) { if (!p) { if (pandu.mau) { pandu.mau = 0; stir(1400); } return; } pandu.tp.copy(p); pandu.tl.copy(l); pandu.tf = fov; pandu.laju = laju; if (!pandu.mau && pandu.k < .02) { pandu.p.copy(p); pandu.l.copy(l); pandu.fov = fov; } pandu.mau = 1; }
    function pinjamKamera() {
      const e = quiet ? 1 : 1 - Math.exp(-selang * 11), g = quiet ? 1 : 1 - Math.exp(-selang * pandu.laju); pandu.m += (pandu.mau - pandu.m) * e; pandu.k += (pandu.m - pandu.k) * e; if (!pandu.mau && pandu.k < .0015) pandu.k = pandu.m = 0; if (!pandu.k) return;
      if (pandu.mau) { pandu.p.lerp(pandu.tp, g); pandu.l.lerp(pandu.tl, g); pandu.fov += (pandu.tf - pandu.fov) * g; } pandu.q.setFromRotationMatrix(pandu.M.lookAt(pandu.p, pandu.l, Y)); { const naik = Math.min(.5, cam.position.distanceTo(pandu.p) * .17) * Math.sin(pandu.k * Math.PI); cam.position.lerp(pandu.p, pandu.k); cam.position.y += naik; } /* berangkatnya melengkung ke atas, melewati tangan dan kepala orang */ cam.quaternion.slerp(pandu.q, pandu.k); cam.fov = lerp(cam.fov, pandu.fov, pandu.k);
      if (mata) { cam.rotateY(mata.kick[0] * .5 * pandu.k); cam.rotateX(mata.kick[1] * .5 * pandu.k); cam.rotateZ(mata.kick[2] * .5 * pandu.k); if (pv.k <= 0) mata.langkah(selang, 0, { az: V.az, ulur: V.ul, aspek: cw / ch, tenang: quiet }); } busyTo = Math.max(busyTo, now + 60); // hentakan kepala tetap terasa di kamera ini
    }
    function aim(t) {
      const ikut = quiet || shot?.name === 'play' ? 0 : 1, e = r => (quiet ? 1 : 1 - Math.exp(-selang * r)), e1 = e(18), e2 = e(12); // dikejar dua tahap terhadap waktu: berangkat dan berhentinya sama-sama lembut
      lean.k += (ikut - lean.k) * e(5); lean.mu += (lean.x - lean.mu) * e1; lean.mv += (lean.y - lean.mv) * e1; lean.u += (lean.mu - lean.u) * e2; lean.v += (lean.mv - lean.v) * e2;
      const ry = shot?.name === 'win' && !quiet ? raya?.kamera() : null, D = V.D * (ry?.D ?? 1), az = V.az + (Math.sin(t * .23) * .035 + lean.u * .09) * lean.k + (ry?.az || 0), p = V.pitch + (Math.sin(t * .31) * .01 - lean.v * .035) * lean.k + (ry?.pitch || 0); // kursor ke kanan: kamera ke kanan. Kursor ke atas: kamera naik
      cam.position.set(V.tx + Math.sin(az) * Math.cos(p) * D, V.ty + Math.sin(p) * D, V.tz + Math.cos(az) * Math.cos(p) * D); cam.lookAt(V.tx, V.ty, V.tz);
      cam.fov = 2 * Math.atan(ch / 2 / V.f) * 180 / Math.PI; cam.aspect = cw / ch; const K = pv.k;
      if (mata) { if (K > 0) { mata.langkah(selang, t, { az: V.az, ulur: V.ul, aspek: cw / ch, tenang: quiet }); cam.position.lerp(mata.pos, K); cam.quaternion.slerp(mata.q, K); cam.fov = lerp(cam.fov, mata.fov, K); } efek.gerak?.set(quiet || K < 1 ? 0 : mata.vYaw, quiet || K < 1 ? 0 : mata.vPitch); }
      pinjamKamera(); const pk = pandu.k, geser = (1 - K) * (1 - pk); cam.setViewOffset(cw, ch, (cw / 2 - V.px) * geser, (ch / 2 - V.py) * geser, cw, ch); cam.updateMatrixWorld();
      const sum = az * 7 + p * 11 + D * 13 + V.f + V.px * 17 + V.py * 19 + V.tx * 23 + V.tz * 29 + (K > 0 || pk > 0 ? K + pk * 3 + cam.position.x * 43 + cam.position.z * 47 + cam.quaternion.x * 31 + cam.quaternion.y * 37 + cam.position.y * 41 + cam.fov : 0); if (sum !== seen) { seen = sum; rev++; } // nama dan tombol ikut pindah setelah kamera benar-benar berubah
      rig.rotation.y = shot?.name === 'win' ? az : V.az; const low = V.pitch < .72 || K > .02 || pk > .02, luas = K > .4 || pk > .2; hut.root.visible = low; if (hut.keliling.visible !== luas) { hut.keliling.visible = luas; for (const o of hut.lurus) o.visible = !luas; } motes.visible = low || !!rasa.kunang; hut.lamp.visible = !['home', 'judul', 'cermin', 'win'].includes(shot?.name); hut.roof.visible = cam.position.y < 2.2 || luas;
      for (const p of props.userData.big) { const hide = !low && p.position.x * Math.sin(az) + p.position.z * Math.cos(az) > .6; p.userData.k0 ??= p.scale.x; p.userData.k = lerp(p.userData.k ?? 1, hide ? .001 : 1, quiet ? 1 : .12); p.scale.setScalar(p.userData.k * p.userData.k0); p.visible = p.userData.k > .01; }
    }
    const spot = p => { const q = p.clone().project(cam); return { x: (q.x + 1) / 2 * cw, y: (1 - q.y) / 2 * ch }; };
    // pose 3D yang terlihat persis menempati kotak DOM (kartu di tanganku)
    function fromRect(r) {
      const b = canvas.getBoundingClientRect(), x = r.x - b.x + r.width / 2, y = r.y - b.y + r.height / 2, d = 2.1, dir = v3(x / cw * 2 - 1, 1 - y / ch * 2, .5).unproject(cam).sub(cam.position).normalize(), f = v3(0, 0, -1).applyQuaternion(cam.quaternion);
      return { p: cam.position.clone().addScaledVector(dir, d / dir.dot(f)), q: cam.quaternion.clone(), s: r.width * d / V.f };
    }
    const local = (p, q, s) => { pile.updateWorldMatrix(true, false); return { p: pile.localToWorld(p), q: pile.getWorldQuaternion(new T.Quaternion()).multiply(q), s: s * pile.scale.x }; };
    const topPose = (k, c) => local(v3(PX[k], GAP * (count[k] + .6), 0), k === 'stock' ? (atas ? UP.clone() : DOWN) : UP.clone().multiply(euler(0, 0, tilt(c))), PILE);

    /* ---------- kartu bergerak ---------- */
    let focus = null, ganti = Promise.resolve(); const g3 = v3(), depanku = v3(), dibelakang = p => g3.copy(p).applyMatrix4(cam.matrixWorldInverse).z > -.12;
    const flyer = (front, pose) => { const m = cardMesh(front); if (pose) set(m, pose); world.add(m); return m; };
    const set = (m, p) => { m.position.copy(p.p); m.quaternion.copy(p.q); m.scale.setScalar(p.s); };
    const poseOf = m => { m.updateWorldMatrix(true, false); return { p: m.getWorldPosition(v3()), q: m.getWorldQuaternion(new T.Quaternion()), s: m.scale.x }; };
    function fly(m, ke, ms = 420, h = .3, e = EASE.io) { const kejar = typeof ke === 'function' ? ke : () => ke; let to = kejar(); const p0 = m.position.clone(), q0 = m.quaternion.clone(), s0 = m.scale.x; focus = m; return tween(ms, k => { to = kejar(); m.position.lerpVectors(p0, to.p, k); m.position.y += 4 * h * k * (1 - k); m.quaternion.slerpQuaternions(q0, to.q, k); m.scale.setScalar(lerp(s0, to.s, k)); }, e); }
    function reach(f, p, ms = 220, side = 0) { const to = f.root.worldToLocal(p.clone()); to.y += .05; to.z -= .09; const from = f.hand[side].clone(); return tween(ms, k => f.hand[side].lerpVectors(from, to, k), EASE.sine); }
    function relax(f, ms = 260, side = 0) { const from = f.hand[side].clone(); return tween(ms, k => f.hand[side].lerpVectors(from, f.rest[side], k), EASE.sine); }
    const WAVE = v3(.45, 1.1, .34);
    async function greet(f) { mood(f, 'win', 1700); const from = f.hand[1].clone(); await tween(300, k => f.hand[1].lerpVectors(from, WAVE, k), EASE.out); await tween(820, k => { f.hand[1].copy(WAVE); f.hand[1].x += Math.sin(k * Math.PI * 5) * .085; }, k => k); await relax(f, 320, 1); }
    const pegangan = f => { g2.copy(f.hold.position); f.root.worldToLocal(g2); g2.y -= .02; g2.z -= .1; if (!f.aku) { if (f.cards.length) { g3.set(0, .15, 0).add(f.fan.position); const k = clamp((.62 - g2.distanceTo(g3)) / .34, 0, 1); g2.lerp(g3.set(-.31, .06, -.03).add(f.fan.position), k * k * (3 - 2 * k)); } } return g2; }; // letak tangan yang membawa kartu; dekat kipasnya sendiri ia berhenti di sisi kanan, dan kartunya masuk sendiri
    const letGo = f => { if (f.hold) { f.hand[0].copy(f.aku ? f.root.worldToLocal(f.hold.position.clone()) : pegangan(f)); f.hold = null; } };
    function heapTo(k, n, c) { count[k] = n; if (k === 'stock') { const buka = atas && n > 0; stock.count = Math.min(60, buka ? n - 1 : n); puncak.visible = !!buka; if (buka) { puncak.geometry = C.geo(atas); puncak.position.set(PX.stock, GAP * (n - .5), 0); puncak.quaternion.copy(UP); puncak.scale.setScalar(PILE); } } else { const seen = c && n > 0; dead.count = Math.min(60, Math.max(0, seen ? n - 1 : n)); top.visible = !!seen; face = c || null; if (seen) { top.geometry = C.geo(c); top.position.set(PX.open, GAP * (n - .5), 0); top.quaternion.copy(UP).multiply(euler(0, 0, tilt(c))); top.scale.setScalar(PILE); } } rev++; stir(80); }
    const alisZ = (m, s) => (m === 'bust' || m === 'oh' ? -.38 * s : m === 'marah' ? .5 * s : 0), alisY = m => (m === 'oh' ? .022 : m === 'win' ? .012 : m === 'marah' ? -.02 : 0);
    const bibir = (f, name) => { if (f.bibir === name) return; f.bibir = name; for (const k in f.mouth) f.mouth[k].visible = k === name; };
    const mood = (f, name, ms = 1400) => { if (!f) return; f.mood = name; f.until = ms ? performance.now() + ms : Infinity; bibir(f, name); f.happy.visible = name === 'win'; f.eyes.visible = name !== 'win'; stir(300); };

    const noda = BK.bekas({ world, cam, mat, barang, tween, EASE, relax, stir, mood, mata, panjang: () => panjang, diam: () => quiet || dead3 || document.hidden, bunyi: (j, k, p) => { g3.copy(p).applyMatrix4(cam.matrixWorldInverse); opt.bunyi?.(j, k, Math.max(-.85, Math.min(.85, g3.x / (Math.abs(g3.z) + .4)))); } }); efek.kaca = noda;
    const usil = BK.jahil?.({ world, cam, mat, noda, oyen, tween, EASE, stir, mood, mata, az: () => V.az, spot, dibelakang, folks: () => folks.filter(f => f.on), jam: () => jam, kartu: () => cardMesh('back'), bolehLepas: f => !f.hold && !f.dance && f.cards.every(m => m.visible) && !(f.aku && pv.tarik), suara: (n, x, p, kuat = 1) => { let pan = 0; if (p) { g3.copy(p).applyMatrix4(cam.matrixWorldInverse); pan = clamp(g3.x / (Math.abs(g3.z) + .4), -.85, .85); } opt.suara?.(n, x, pan, kuat); } });

    const raya = BK.pesta?.({ world, cam, mat, noda, stir, kartu: c => cardMesh(c), hemat: () => !efek.mutu, layar: (u, v, d) => dariLayar(u * cw, v * ch, d), suara: (n, x, p, kuat) => opt.suara?.(n, x, p ? clamp(spot(p).x / cw * 2 - 1, -1, 1) * .7 : 0, kuat) }); // meriam konfeti, kembang api, dan piala di layar pemenang

    const fokus = x => { focus = x; }, pinjam = { world, cam, mat, noda, stir, at, az: () => V.az, aspek: () => cw / ch, pandu: panduan, fokus, laju: () => rush, mood: (f, n, ms) => mood(f, n, ms), kartu: c => cardMesh(c), folks: () => folks.filter(f => f.on), depanku: (x, y, z) => v3(x, y, z).applyQuaternion(cam.quaternion).add(cam.position), kejut: (x, y, z) => { if (!quiet) mata?.hentak(x, y, z); } };
    const tumpukan = k => { pile.updateWorldMatrix(true, false); return pile.localToWorld(v3(PX[k], GAP * (count[k] + .8), 0)); }; tumpukan.besar = () => PILE * pile.scale.x;
    bolaku = BK.bola?.({ ...pinjam, titikLayar(p, r) { const a = spot(p), b = spot(g3.set(0, r, 0).applyQuaternion(cam.quaternion).add(p)); return { x: a.x, y: a.y, r: Math.hypot(a.x - b.x, a.y - b.y) }; } }) || null;
    amukan = BK.ngamuk?.({ ...pinjam, oyen, tepi, jam: () => jam, panjang: () => panjang, tumpukan, bola: bolaku }) || null; if (bolaku) await bolaku.siap();

    const ukur = (f, ms, g, e) => { const no = f.ukurKe = (f.ukurKe || 0) + 1; if (!ms) { f.size = g(1); return; } tween(ms, k => { if (f.ukurKe === no) f.size = g(k); }, e); }; // hanya perintah terakhir yang berlaku: kalau layar berpindah cepat, tokoh yang sudah pergi tidak muncul lagi di kursi orang lain
    const api = {
      canvas, cam, folks, R, S,
      // siapa duduk di mana: [{ seat, look }], look = nomor avatar
      people(list, pop = true) {
        const p6 = list.some(p => p.seat >= 10); if (list.length && p6 !== panjang) { panjang = p6; alas(); seen = 0; if (dead3) R.shadowMap.needsUpdate = true; }
        duduk = list; tunggu(list.map(p => p.look), () => { if (duduk !== list) return; api.people(list, pop); if (meja) api.sync(meja); });
        const siapa = list.filter(p => W.siap(p.look)); for (const p of siapa) folk(p.look);
        for (const f of folks) { const p = siapa.find(q => q.look === f.i), was = f.on; f.on = !!p; if (p && f.seat !== p.seat) { sit(f, p.seat); if (was && panjang && pop && !quiet) ukur(f, 420, k => Math.max(.001, k), EASE.back); } if (f.on === was) continue; const s0 = f.size, s1 = f.on ? 1 : 0; if (f.on) { f.root.visible = true; mood(f, 'win', 1100); } if (pop && !quiet) ukur(f, f.on ? 520 : 200, k => lerp(s0, s1, k), f.on ? EASE.back : EASE.out); else ukur(f, 0, () => s1); }
        akui(); stir(900);
      },
      // samakan meja dengan keadaan permainan, tanpa animasi
      sync(isi) {
        const { stock: n, open, top: c, fans, turn, me, hot } = meja = isi;
        atas = isi.atas || null; heapTo('stock', n); heapTo('open', open, c); akui(); kipas(fans);
        api.turn(turn, me); api.hot(hot || {}); api.piala(isi.piala ?? null, me); if (String(isi.dadu || '') !== mataDadu) api.dadu(isi.dadu || null);
      },
      turn(seat, me) {
        const on = seat != null && seat >= 0, to = on ? phi(seat) : beam.rotation.y, from = beam.rotation.y, z0 = beam.position.z, z1 = on ? ulur(seat) : z0, d = near(from, to), o0 = glow.material.opacity, o1 = on ? 1 : 0;
        beam.userData.seat = on ? seat : null; beam.userData.me = seat === me; tween(420, k => { beam.rotation.y = from + d * k; beam.position.z = lerp(z0, z1, k); glow.material.opacity = lerp(o0, o1, k); }, EASE.io);
      },
      arah(dari, ke, putar = 1) { // dari null: sembunyikan
        const kunci = [dari, ke, putar].join(); if (kunci === alirKunci) return; alirKunci = kunci; alirMau = dari == null ? 0 : 1; if (!alirMau) return stir(500); alirK = 0; stir(500);
        const a = phi(dari), sisi = (dari >= 10 || ke >= 10 ? Math.sign(near(phi(10), phi(11))) : Math.sign(near(phi(0), phi(1)))) * putar, P = Math.PI * 2; let d = (phi(ke) - a) % P; if (d * sisi < 0) d += P * sisi; if (Math.abs(d) < .01) d = P * sisi; const tepian = Math.min(.42, Math.abs(d) * .27) * sisi, n = Math.min(6, Math.max(3, Math.round(Math.abs(d) / .3)));
        const di = u => { const s = a + tepian + (d - 2 * tepian) * u; return v3(Math.sin(s) * .7, .006, Math.cos(s) * .7 + lerp(ulur(dari), ulur(ke), u)); }; alir.forEach((m, i) => { m.userData.n = n; m.visible = i < n; if (i >= n) return; const u = n > 1 ? i / (n - 1) : .5, p = di(u), q = di(u + .02).sub(di(u - .02)); m.position.copy(p); m.rotation.y = Math.atan2(-q.z, q.x); });
      },
      // Piala kecil di depan pemenang sesi sebelumnya, di samping kartunya.
      piala(seat, me) {
        const u = trofi.userData; if (u.seat === seat && u.me === me) return; const baru = u.seat !== seat; u.seat = seat; u.me = me; trofi.visible = seat != null; if (seat == null) return;
        const a = phi(seat), x = ulur(seat) * Math.sin(a) < 0 ? -.4 : .4, z = .86; trofi.position.set(Math.cos(a) * x + Math.sin(a) * z, 0, Math.cos(a) * z - Math.sin(a) * x + ulur(seat)); trofi.rotation.y = V.az; if (baru) tween(520, k => trofi.scale.setScalar(Math.max(.001, k)), EASE.back); else trofi.scale.setScalar(1);
      },
      // Dadu menggelinding dari arah pemainnya dan berhenti di sisi jauh meja. Tanpa kursi: langsung diletakkan. null: disimpan.
      async dadu(m, seat) {
        mataDadu = String(m || ''); if (!m) { if (dadu[0].visible) await tween(160, k => dadu.forEach(d => d.scale.setScalar(Math.max(.001, (1 - k) * BESAR)))); if (!mataDadu) dadu.forEach(d => { d.visible = false; }); return; }
        const n = m.length, z = -.56 - (panjang ? .12 : 0), akhir = m.map((x, i) => ({ p: v3((i - (n - 1) / 2) * .27, .068 * BESAR, z + (i % 2) * .05), q: euler(0, .5 - i * .85, 0).multiply(W.SISI[x]) })); pile.updateWorldMatrix(true, false);
        dadu.forEach((d, i) => { d.visible = i < n; d.scale.setScalar(BESAR); }); if (seat === undefined) { akhir.forEach((a, i) => { dadu[i].position.copy(a.p); dadu[i].quaternion.copy(a.q); }); return stir(300); }
        const dari = pile.worldToLocal(tepi(seat, .86, .5)), putar = m.map((_, i) => ({ s: v3(1, .3 + i * .4, i - 1).normalize(), a: 13 + i * 2.6 })), q = new T.Quaternion(); oyen.aksi('lihat', jam);
        await tween(1000, k => akhir.forEach((a, i) => { const t = clamp(k * (1 + i * .06), 0, 1), s = 1 - (1 - t) ** 2.4, d = dadu[i]; d.position.lerpVectors(dari, a.p, s); d.position.y = a.p.y + Math.abs(Math.cos(t * Math.PI * 2.5)) * (1 - t) ** 1.5 * .55; d.quaternion.copy(q.setFromAxisAngle(putar[i].s, -(1 - s) * putar[i].a)).multiply(a.q); stir(60); }), x => x);
      },
      // Kartu tertutup berpindah bersamaan: [dari, ke, jumlah]. Tempatnya nomor kursi, 'stock', 'open', atau kotak DOM untuk tanganku.
      async kirim(list) {
        const tempat = (x, i, n) => { const f = typeof x === 'number' && at(x); if (typeof x === 'string') return topPose(x); if (!f) { const r = x?.width ? x : null, p = r ? fromRect(new DOMRect(r.x + r.width / 2 - 28 + (i - (n - 1) / 2) * 34, r.y + 8, 56, 80)) : { p: tepi(x, .95, .3), q: DOWN.clone(), s: FAN }; return { ...p, q: p.q.clone().multiply(HALF) }; } return slotWorld(f, clamp(1 + i, 0, 3), 4); };
        const all = []; for (const [a, b, n] of list) for (let i = 0; i < n; i++) { const m = flyer('back', tempat(a, i, n)); all.push(nap(i * 90).then(() => fly(m, at(b)?.aku ? () => tempat(b, i, n) : tempat(b, i, n), 620, .42)).then(() => world.remove(m))); } await Promise.all(all); focus = null; stir(300);
      },
      kaget() { oyen.aksi('kaget', jam); stir(1700); }, // skill dipakai: si oyen melompat
      hot({ stock: a, open: b }) { rings.stock.userData.on = !!a; rings.open.userData.on = !!b; stir(200); },
      aims(list) { if (list.join() === aimed.join()) return; aimed = list; for (const s of list) mood(at(s), 'oh', 1500); stir(300); },
      // Ganti suasana: yang baru disusun di belakang layar, gambar terakhir ditahan sebentar, lalu memudar.
      async suasana(i, lembut = true) {
        if (i === kini || !W.SUASANA[i]) return; kini = i; const t = W.SUASANA[i], baru = await bangun(t), kartu = await C.punggung(R), calon = new T.Group().add(baru[0], baru[1], baru[2].root, baru[2].tepian);
        R.setRenderTarget(efek.utama); const pesan = R.compileAsync(calon, cam, S); R.setRenderTarget(null); try { await pesan; } catch { /* browser lama: disiapkan saat gambar pertama */ } // shader dipesan dulu, supaya tidak ikut terbuang bersama suasana lama
        const lama = kini === i ? [tanah, props, hut.root, hut.tepian] : [baru[0], baru[1], baru[2].root, baru[2].tepian];
        if (kini === i) {
          let foto = null; if (lembut && !quiet && !dead3 && !document.hidden) { foto = document.createElement('canvas'); foto.className = 'pudar'; foto.width = Math.min(1400, canvas.width); foto.height = Math.round(foto.width * canvas.height / canvas.width); gambar(); foto.getContext('2d').drawImage(canvas, 0, 0, foto.width, foto.height); canvas.after(foto); }
          rasa = t; world.remove(tanah, props); rig.remove(hut.root, hut.tepian); susun(baru); kartu(); cahaya(); pendar(); bits.warnai(); motes.material.color.set(t.debu[0]); motes.material.size = t.debu[1]; motes.material.opacity = t.debu[2]; seen = 0; stir(1200); if (dead3) R.shadowMap.needsUpdate = true;
          if (foto) requestAnimationFrame(() => requestAnimationFrame(() => { foto.style.opacity = 0; setTimeout(() => foto.remove(), 480); }));
        }
        lama.forEach(buang); // memori GPU suasana lama dilepas
      },
      slack(ms) { idle = ms; },
      kartu() { ganti = ganti.then(() => C.load(C.DECK)).then(() => stir(200)); return ganti; }, // tema kartu atau skillnya berubah: semua gambar kartu dibuat ulang
      // Reaksi pemain: 0 tertawa, 1 kaget, 2 marah, 3 tepuk tangan.
      async raut(seat, k) {
        const f = at(seat); if (!f) return; mood(f, ['win', 'oh', 'marah', 'win'][k], 2200); if (quiet) return; const u = TK?.ULAH[f.i], n = u && [u.senang, u.kaget, u.kesal][k]; if (n && !f.hold && !focus && !f.lengan) { berulah(f, n, false); return stir(2300); } f.gerak = k; f.mulai = performance.now(); stir(2300);
        if (k === 3 && f.cards.length && !f.dance) { if (!f.hold && !focus) await tween(1900, j => { const e = Math.min(1, j * 8, (1 - j) * 6); f.hand[0].copy(f.rest[0]); f.hand[0].y += Math.abs(Math.sin(j * Math.PI * 7)) * .13 * e; }, x => x), f.hand[0].copy(f.rest[0]); } // memegang kartu: menepuk-nepuk meja
        else if (k === 3 && !f.hold && !focus) await tween(1900, j => { const e = Math.min(1, j * 8, (1 - j) * 6), d = .05 + .13 * Math.abs(Math.sin(j * Math.PI * 6)); for (const h of [0, 1]) if (h || !focus) f.hand[h].lerpVectors(f.rest[h], g3.set((h ? 1 : -1) * d, .98, .58), e); }, x => x), f.hand[1].copy(f.rest[1]);
      },
      bicara(seat, ms = 1600) { const f = at(seat); if (f && !f.aku) { f.bicara = performance.now() + ms; stir(ms + 200); } }, // mulutnya bergerak selama balon omongannya tampil
      ulah(seat, n) { const f = at(seat); if (f) berulah(f, n); }, // memainkan satu tingkah (hidup.js), dipakai saat menguji
      // Barang b dilempar dari kursi ke kursi. Kursi null = pemain di layar ini; di kamera lama tempatnya diambil dari kotak wajahnya di DOM.
      async lempar(b, { from, to, dari, ke, kena }) {
        const aku = folks.find(x => x.aku), f = from == null ? aku : at(from), g = to == null ? aku : at(to); await noda.lempar(b, { f, g, p0: f ? null : fromRect(dari).p, p1: g ? null : fromRect(ke).p, kena });
      },
      noda,
      // Barang jahil (jahil.js): k 0..7 dari kursi `from` ke kursi `to`. taruh: barang yang bisa diambil di mejaku.
      jahil(k, { from, to, kena }) { const aku = folks.find(x => x.aku), f = from == null ? aku : at(from), g = to == null ? aku : at(to); if (!usil || !g || quiet || dead3 || document.hidden) return false; usil.main(k, { f, g, kena }); return true; },
      usil, usilTitik() { // tempat barang, lampu, dan Oyen di layar, untuk tombol DOM-nya
        const o = { barang: usil?.titik() || null }, titik = (p, r) => { if (dibelakang(p)) return null; const x = spot(p), y = spot(g3.copy(p).setY(p.y + r)); return { x: x.x, y: x.y, r: Math.abs(x.y - y.y) }; }; o.lampu = hut.lamp.visible ? titik(hut.lamp.getWorldPosition(v3()).add(v3(0, .04, 0)), .27) : null; o.oyen = oyen.root.position.y < 0 ? titik(oyen.root.getWorldPosition(v3()).add(v3(0, .28, 0)), .36) : null; return o;
      },
      // Suasana di sekitar meja. ramai: 0 sepi, 1 dan 2 berpenonton. tatap: semua menoleh ke kursi ini. tegang: 0..1, cahaya di luar meja meredup.
      ramai(n) { banyak = n; stir(600); }, sorak(ms, kuat) { if (!quiet) { hut.ramai.sorak(jam, ms, kuat); stir(ms + 400); } }, angin() { if (!quiet && banyak) { hut.ramai.angin(jam); stir(4600); } },
      tatap(seat) { tatapan = seat ?? null; stir(400); }, tegang(k) { if (mauTegang !== k) { mauTegang = k; stir(1500); } }, oyenNaik() { if (quiet || panjang || !banyak) return false; if (!oyen.aksi('naik', jam)) return false; stir(11500); return true; },
      pandang(on) { on = on && !!mata; if (on === pv.on) return; pv.on = on; akui(); stir(1200); }, get mata() { return mata; }, // true: dari mata pemain
      pegang(g) { if (mata) mata.gaya = g ? 1 : 0; stir(900); }, // letak kartu di tanganku
      dariMata, toleh(dx, dy) { mata?.toleh(dx, dy, performance.now()); }, lepas(x, y) { mata?.lepas(x, y); }, zoom(b) { if (mata) mata.mauZoom = b; }, turunkan(b) { pv.mauTurun = b; },
      sorot(c) { if (pv.sorot === c) return false; pv.sorot = c; stir(600); return true; }, pilih(c, redup = []) { pv.pilih = c; pv.redup = redup; stir(700); }, tarik(p) { pv.tarik = p; },
      hover(k, on) { rings[k].userData.up = on; stir(300); },
      view(next, ms) { clearInterval(gilir); view(next, ms); if (next?.name === 'win') bergilir(next.rect, 3300); }, spot, fromRect, mood: (seat, name, ms) => mood(at(seat), name, ms), nap,
      // tampilkan satu avatar dari depan; kalau baru berganti, ia menyapa
      mirror(look, rect, ms) {
        const tampil = () => { const was = at(0), f = folk(look); meja = null; api.people([{ seat: 0, look }]); setFan(f, 0); api.turn(null); if (was !== f) greet(f); };
        cermin = look; if (W.siap(look)) tampil(); else tunggu([look], () => { if (cermin === look && shot?.name === 'cermin') tampil(); });
        warna.set(BK.art.FOLK[look][1]); if (latar.userData.k < .05) latar.material.color.copy(warna); return view({ name: 'cermin', rect, seat: 0 }, ms);
      },
      moodAll(name, ms) { folks.forEach(f => f.on && mood(f, name, ms)); },
      tilt(x, y) { lean.x = x; lean.y = y; if (!quiet && shot?.name !== 'play') stir(900); }, // digambar penuh selama kameranya bergerak
      rush(k) { rush = k; },
      rev: () => rev,
      // titik jangkar untuk nama dan tombol DOM
      anchors() { const o = { seats: {}, piles: {} }; for (const f of folks) if (f.on) { o.seats[f.seat] = { head: spot(crown(f, .3)), top: spot(crown(f, .72)), atas: spot(crown(f, f.puncak + .06)), chest: spot(f.home.clone().add(v3(0, .5, -.3).applyAxisAngle(Y, phi(f.seat)))) }; } pile.updateWorldMatrix(true, false); for (const k of ['stock', 'open']) { const y = GAP * count[k], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => spot(pile.localToWorld(v3(PX[k] + a * PILE / 2, y, b * PILE * .71)))); const xs = q.map(p => p.x), ys = q.map(p => p.y); o.piles[k] = { depan: !dibelakang(pile.localToWorld(v3(PX[k], y, 0))), x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; } return o; },

      // Kartu di tanganku pada layar: matriks CSS yang menempelkan kotak 100 x 142 tepat di atas tiap kartunya.
      kartuku() {
        const f = folks.find(x => x.aku); if (!f || pv.k < .5) return []; f.fan.updateWorldMatrix(true, true);
        return f.cards.filter(m => m.visible && !dibelakang(m.getWorldPosition(v3()))).map(m => { const q = [[-.5, .71], [.5, .71], [-.5, -.71]].map(([a, b]) => spot(m.localToWorld(v3(a, b, .005)))); return { c: m.userData.c, x: q[0].x, y: q[0].y, m: [(q[1].x - q[0].x) / 100, (q[1].y - q[0].y) / 100, (q[2].x - q[0].x) / 142, (q[2].y - q[0].y) / 142] }; });
      },
      // Letak tiap pemain dari mataku: di dalam layar, atau di sisi mana ia berada (sisi 1 = kiri). arah: sudut dari sikap duduk biasa, beda: jaraknya dari tengah bidikan.
      arahKursi() {
        const o = {}; for (const f of folks) if (f.on && !f.aku) { const p = crown(f, f.puncak + .12), z = g3.copy(p).applyMatrix4(cam.matrixWorldInverse).z, s = spot(p), d = near(Math.atan2(-(p.x - cam.position.x), -(p.z - cam.position.z)), V.az + (mata?.yaw || 0)); g3.copy(headAt(f, .2)).sub(cam.position).normalize(); o[f.seat] = { x: s.x, y: s.y, depan: z < -.1, sisi: d > 0 ? -1 : 1, jarak: -z, arah: near(V.az, V.az + (mata?.yaw || 0) - d), beda: g3.angleTo(depanku.set(0, 0, -1).applyQuaternion(cam.quaternion)) }; } return o;
      },

      /* gerakan permainan. me = kartu milik pemain layar ini, rect = tempat kartunya di DOM */
      async take({ seat, from, c, me, rect, next, left, land }) {
        const f = me && !dariMata() ? null : at(seat); if (!f && !rect) return heapTo(from, left ?? count[from] - 1, from === 'open' ? next : null);
        const m = flyer(from === 'open' ? c : (me && c) || atas || 'back', topPose(from, c)); if (from === 'stock') atas = null; heapTo(from, left ?? count[from] - 1, from === 'open' ? next : null);
        if (f) { focus = m; await reach(f, m.position, 230); f.hold = m; m.userData.held = true; const n = f.cards.length; await fly(m, f.aku ? () => slotWorld(f, n, n + 1) : slotWorld(f, n, n + 1), f.aku ? 460 : 400, f.aku ? .1 : .22); letGo(f); world.remove(m); addCard(f, n, f.aku && me ? c : undefined); if (f.aku) land?.(); relax(f); }
        else { const p = topPose(from); p.p.y += .22; if (from === 'open') p.q = m.quaternion.clone(); await fly(m, p, 130, 0, EASE.out); await fly(m, fromRect(rect), 400, .1); land?.(); world.remove(m); }
        focus = null; stir(500);
      },
      async drop({ seat, c, me, rect, index }) {
        oyen.aksi('lihat', jam);
        const f = me && !dariMata() ? null : at(seat), n = f ? f.cards.length : 0, i = f?.aku ? Math.max(0, f.cards.findIndex(m => m.userData.c === c)) : f ? index ?? Math.floor(n / 2) : 0, m = flyer(c, f?.aku && f.cards[i] ? poseOf(f.cards[i]) : f ? slotWorld(f, i, n) : fromRect(rect)); pv.pilih = pv.tarik = null;
        if (f) { f.fan.remove(f.cards[i]); f.cards.splice(i, 1); await reach(f, m.position, 120); f.hold = m; }
        const to = topPose('open', c); await fly(m, to, 430, f ? .3 : .16, EASE.io); if (f) { letGo(f); relax(f); }
        world.remove(m); heapTo('open', count.open + 1, c); focus = null; oyen.aksi('lihat', jam); const y = pile.position.y; tween(170, k => { pile.position.y = y - Math.sin(k * Math.PI) * .008; }); stir(500);
      },
      async point({ seat, to }) { const f = at(seat), g = at(to); if (g) mood(g, 'oh', 1600); if (!f) return nap(120); const p = g ? g.root.localToWorld(v3(0, .95, .45)) : tepi(to, 1.05, .25); focus = g ? g.head : null; const q = headAt(f, .1).lerp(p, .55); q.y += .1; await reach(f, q, 260); await nap(420); relax(f, 240); focus = null; },
      async steal({ seat, me, to, toMe, rect, c, index, myRect, land }) { // seat mengambil kartu milik `to`
        const p = me && !dariMata() ? null : at(seat), q = toMe && !dariMata() ? null : at(to), n = q ? q.cards.length : 0, j = q?.aku && c ? q.cards.findIndex(m => m.userData.c === c) : -1, i = j >= 0 ? j : q ? clamp(index ?? 1, 0, n - 1) : 0, m = flyer((me || toMe) && c ? c : 'back', j >= 0 ? poseOf(q.cards[j]) : q ? slotWorld(q, i, n) : fromRect(myRect));
        if (q) mood(q, 'oh', 1900); if (p) mood(p, 'win', 1700); focus = m;
        const edge = tepi(to, .95, .16);
        if (p) { if (toMe && !q) { await Promise.all([reach(p, edge, 300), fly(m, { p: edge, q: m.quaternion.clone(), s: FAN }, 320, .05)]); } else await reach(p, m.position, 280); p.hold = m; }
        if (q) { q.fan.remove(q.cards[i]); q.cards.splice(i, 1); stir(500); }
        if (p) { const k = p.cards.length; await fly(m, p.aku ? () => slotWorld(p, k, k + 1) : slotWorld(p, k, k + 1), 480, p.aku ? .12 : .3); letGo(p); addCard(p, k, p.aku ? c : undefined); if (p.aku) land?.(); relax(p); } else { const up = { p: m.position.clone().add(v3(0, .25, 0)), q: m.quaternion.clone(), s: FAN * 1.15 }; await fly(m, up, 180, 0, EASE.out); await fly(m, fromRect(rect), 440, .12); land?.(); }
        world.remove(m); focus = null;
      },
      async peek({ seat, to, me }) { const p = me ? null : at(seat), q = at(to); if (q) mood(q, 'oh', 1200); if (p) { const g = q ? slotWorld(q, 1, q.cards.length).p : tepi(to, .95, .16); g.lerp(p.root.localToWorld(v3(0, .8, .45)), .48); await reach(p, g, 280); await nap(260); await relax(p, 260); } },
      // Kartu 4 menahan 2 As: tangan penyerang mengarah ke `to`, membentur perisai, lalu mundur. Kalau aku yang dilindungi, perisainya berdiri di depan mataku.
      async perisai({ seat, to, me, kena }) {
        const f = me ? null : at(seat), g = at(to), dekat = dariMata(), milikku = !g || g.aku, besar = !dekat ? .85 : milikku ? .34 : .5, p = () => (milikku ? (dekat ? dariLayar(cw * .5, ch * .5, 1.05) : v3(0, .6, 0)) : g3.copy(cam.position).sub(depanku.copy(tepi(to, .8, .4))).setLength(.24).add(depanku).clone()); /* sedikit ke arah kamera, supaya kipas kartunya tidak menembus */ if (g) mood(g, 'win', 2200); let bentur = false;
        tameng.visible = kilau.visible = gelang.visible = true; focus = g && !g.aku ? g.head : null; const ulur = f && reach(f, headAt(f, .1).lerp(p(), .62), 330);
        await tween(1250, k => {
          const t = k * 1.25, s = (t < .3 ? EASE.back(t / .3) : t > 1.08 ? 1 - ((t - 1.08) / .17) ** 2 : 1) * besar, u = t - .34, getar = u > 0 ? Math.sin(u * 34) * Math.exp(-u * 7) : 0, titik = p(); if (u >= 0 && !bentur) { bentur = true; kena?.(); if (f) mood(f, 'oh', 1600); }
          tameng.position.copy(titik); tameng.quaternion.copy(cam.quaternion); tameng.rotateY((t < .3 ? (1 - t / .3) * -2.4 : 0) + getar * .2); tameng.rotateZ(getar * .09); tameng.scale.setScalar(Math.max(.001, s * (1 + Math.max(0, getar) * .1)));
          const w = Math.max(0, u) / .5, pudar = u > 0 && w < 1 ? 1 - w : 0; gelang.position.copy(titik); gelang.quaternion.copy(cam.quaternion); gelang.scale.setScalar(Math.max(.001, besar * (1 + EASE.out(Math.min(1, w)) * 1.5))); gelang.material.opacity = pudar * .85; kilau.position.copy(titik); kilau.scale.setScalar(besar * 3.2); kilau.material.opacity = (u > 0 ? .28 + .6 * Math.exp(-u * 6) : .28 * Math.min(1, t / .3)) * Math.min(1, s / besar); stir(60);
        }, x => x);
        tameng.visible = kilau.visible = gelang.visible = false; focus = null; if (f) { await ulur; relax(f, 260); } stir(300);
      },
      // botol kecap diputar searah jarum jam, berhenti menunjuk pemain pertama
      async spin(seat, tick) {
        jar.visible = true; jar.scale.setScalar(.001); const a = arah(seat), start = V.az + .5; let last = 0;
        const total = near(start, a) - TAU * 3 - (near(start, a) > 0 ? TAU : 0);
        focus = jar; await tween(260, k => { jar.scale.setScalar(Math.max(.001, k)); jar.position.y = (1 - k) * .5; jar.rotation.y = start; }, EASE.back);
        await tween(2500, k => { jar.rotation.y = start + total * k; const s = Math.floor(-total * k / (Math.PI / 2)); if (s !== last) { last = s; tick?.(); } }, EASE.quart);
        focus = null; const f = at(seat); if (f) mood(f, 'win', 1600); await nap(620); await tween(240, k => { jar.scale.setScalar(Math.max(.001, 1 - k)); jar.position.y = k * .35; }, EASE.out); jar.visible = false;
      },
      async deal({ order, me, rects, faces, total, done }) { // 4 putaran, satu kartu per orang
        heapTo('open', 0); heapTo('stock', 0); for (const f of folks) setFan(f, 0);
        const y = stock.position; await tween(380, k => { heapTo('stock', Math.round(total * k)); y.y = (1 - k) * .5; }, EASE.out); y.y = 0; const all = [];
        for (let r = 0; r < 4; r++) for (const s of order) { const f = s === me && !dariMata() ? null : at(s), kartuku = s === me && faces && faces[r], m = flyer(kartuku || 'back', topPose('stock')); heapTo('stock', count.stock - 1); done?.(r, s, 'go'); all.push(f ? fly(m, f.aku ? () => slotWorld(f, r, r + 1) : slotWorld(f, r, r + 1), f.aku ? 420 : 330, f.aku ? .14 : .3).then(() => { world.remove(m); if (f.cards.length < 4) addCard(f, f.cards.length, kartuku || undefined); if (f.aku) done?.(r, s, 'in'); }) : fly(m, fromRect(rects[r]), 360, .2).then(() => { world.remove(m); done?.(r, s, 'in'); })); await nap(72); }
        await Promise.all(all); focus = null;
      },
      async cheer(seat, rect, pas, meriah, lain = []) { noda.bersih(); usil?.bersih(); clearInterval(gilir); const f = at(seat), J = juaraku = [f, ...lain.map(at)].filter(Boolean); pesta = !!pas; api.piala(null); api.turn(null); folks.forEach(g => { if (g.on) { const menang = J.includes(g); mood(g, menang ? 'win' : 'bust', 0); g.dance = menang ? 1 : 0; } }); if (!f) return; if (rect) view({ name: 'win', rect, seat }, 1000); if (!quiet) { bits.t = 0; bits.at.copy(f.home); bits.m.visible = true; if (meriah) { raya?.mulai(f, pas, J.slice(1)); if (rect) bergilir(rect, 1500); } } stir(900); await nap(900); }, // meriah: baru saja menang, bukan layar hasil yang dibuka lagi
      calmDown() { pesta = false; juaraku = []; clearInterval(gilir); raya?.berhenti(); noda.bersih(); usil?.bersih(); folks.forEach(f => { f.dance = f.riang = 0; if (!f.aku) f.root.position.copy(f.home); mood(f, 'idle', 0); f.hand.forEach((h, i) => h.copy(f.rest[i])); f.reveal = false; }); bits.m.visible = false; bits.t = -1; },
      bola: bolaku, oyen: amukan,
      // Putar Balik Waktu: semuanya diam sekejap, lalu tarian, hiasan, dan konfetinya berjalan ke belakang. Yang bergerak menurut jam cukup diberi jam yang mundur; butiran konfetinya diurus pesta.js.
      mundur({ seat }) {
        clearInterval(gilir); mundurT?.habis(); if (quiet || dead3 || document.hidden) return Promise.resolve(); const DIAM = .45, LAMA = 2.9; stir(LAMA * 1000 + 600);
        return new Promise(ok => { mundurT = { t: 0, lama: LAMA, diam: DIAM, mulai: false, seat, habis() { if (mundurT !== this) return; mundurT = null; efek.waktu = 0; api.calmDown(); setTimeout(() => { if (!amukan?.aktif && !bolaku?.nyala) panduan(null); }, 620 / rush); ok(); } /* kameranya baru dilepas setelah permainannya kembali, jadi tidak sempat menengok pemenangnya lagi */ }; });
      },
      calm(b) { quiet = b; if (b) flush(); stir(300); wake(); },
      size() { const b = canvas.getBoundingClientRect(); if (!b.width) return; cw = b.width; ch = b.height; R.setPixelRatio(efek.ukur(cw, ch, dpr)); if (!dinilai && !opt.fixed) { dinilai = true; susunJejak(); } R.setSize(cw, ch, false); if (shot) Object.assign(V, solve(shot), { az: V.az }); rev++; stir(200); wake(); },
      again() { if (shot) Object.assign(V, solve(shot)); rev++; stir(100); },
      stop() { dead3 = true; flush(); cancelAnimationFrame(raf); raf = 0; }, start() { dead3 = false; api.size(); wake(); if (!mulai) { mulai = true; cadangan(); } },
      grafis(m, tetap) { opt.fixed = tetap; efek.halus = !efek.bawaan; efek.mutu = m; langkah = 1; calmed = false; tried = null; gagal = berat = lega = macet = 0; naikan = 3; baruNaik = false; jejak = []; gaps = []; dpr = Math.min(root.devicePixelRatio || 1, m ? 1.75 : 1.25) * (m ? 1 : .85); shade(true); api.size(); }, // pilihan di Setelan
      stats: () => ({ mutu: efek.mutu, halus: efek.halus, periode, langkah, tunggu: nilai[0], longgar: nilai[1], dpr, med, shadows: R.shadowMap.enabled, calls: R.info.render.calls, tris: R.info.render.triangles }),
      async load(list) { await C.load(list); born = performance.now() + 1500; stir(100); }, DECK: C.DECK, // kelancaran baru dinilai setelah semua gambar masuk
      // Pemotret wajah dengan cahaya studio. Dipakai oleh alat/wajah.js untuk membuat wajah-*.webp, bukan saat bermain.
      async portraits(px, list, moods = ['idle', 'win', 'bust', 'oh', 'marah']) {
        const c2 = new T.PerspectiveCamera(14, 1, .1, 20), out = [], bg = S.background, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = px;
        const was = key.position.clone();
        key.position.set(-2.7, 45, 4.9); key.target.position.set(0, 41, .2); rig.add(key.target);
        R.setPixelRatio(1); R.setSize(px, px, false); R.setClearColor(0, 0); S.background = null; rig.rotation.y = 0;
        for (const f of list.map(folk)) {
          const o = { p: f.root.position.clone(), r: f.root.rotation.y, v: f.root.visible, s: f.root.scale.x }, row = {}; f.fan.visible = false; f.root.position.set(0, 40, 0); f.root.rotation.y = 0; f.root.scale.setScalar(1); f.root.visible = true;
          f.tulang(); f.hand.forEach((h, i) => f.letak[i].copy(h.set((i ? 1 : -1) * .34, .1, .3))); tangan(f, 1); f.head.rotation.set(0, 0, 0); f.brows.forEach(b => { b.position.y = b.userData.y; });
          { const g = f.head.children[0].geometry; g.computeBoundingBox(); const lo = -.2, hi = Math.min(f.puncak + .075, .86), y = 40 + f.head.position.y + (lo + hi) / 2, x = (g.boundingBox.min.x + g.boundingBox.max.x) * .3; c2.fov = 2 * Math.atan((hi - lo) / 2 / 4.2) * 180 / Math.PI; c2.updateProjectionMatrix(); c2.position.set(x, y + .17, 4.4); c2.lookAt(x, y, .2); c2.updateMatrixWorld(); } // dari dada sampai ujung rambut
          for (const m of moods) { mood(f, m, 0); f.brows.forEach(b => { b.rotation.z = alisZ(m, b.userData.s); b.position.y = b.userData.y + alisY(m); }); R.shadowMap.needsUpdate = true; R.render(S, c2); x.clearRect(0, 0, px, px); x.drawImage(canvas, 0, 0, px, px); row[m] = await new Promise(ok => cv.toBlob(b => ok(b ? URL.createObjectURL(b) : cv.toDataURL()), 'image/webp', .92)); await rest(); }
          mood(f, 'idle', 0); f.root.position.copy(o.p); f.root.rotation.y = o.r; f.root.scale.setScalar(o.s); f.root.visible = o.v; f.fan.visible = true; f.hand.forEach((h, i) => h.copy(f.rest[i])); out.push(row);
        }
        key.position.copy(was); key.target.position.set(0, 0, 0); S.background = bg; R.setClearColor(0, 1); return out;
      },
    };
    for (const n of ['take', 'drop', 'point', 'steal', 'peek', 'spin', 'deal', 'cheer']) { const f = api[n]; api[n] = async (...a) => { while (nanti) await nanti; return f(...a); }; } // gerakan menunggu sampai semua pemain yang duduk selesai dibentuk

    /* ---------- hidupkan ---------- */
    const g1 = v3(), g2 = v3();
    const kf = v3(), kq = new T.Quaternion(), kp = new T.Object3D(), ka = v3();
    /* ---------- tingkah tiap tokoh (hidup.js): dijumlahkan di atas gerak biasa ---------- */
    const TANDA = {}, gambarTanda = n => TANDA[n] ||= W.paint(128, 128, x => {
      x.lineCap = x.lineJoin = 'round'; const coret = (P, w, warna) => { for (const [l, c] of [[w + 11, 'rgba(58,32,24,.92)'], [w, warna]]) { x.lineWidth = l; x.strokeStyle = c; x.beginPath(); for (const g of P) g.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } };
      const isi = (p, warna) => { x.lineWidth = 9; x.strokeStyle = 'rgba(58,32,24,.92)'; x.fillStyle = warna; x.stroke(p); x.fill(p); };
      if (n === 'zzz') coret([[[22, 74], [56, 74], [22, 112], [58, 112]], [[66, 46], [90, 46], [66, 72], [92, 72]], [[96, 18], [114, 18], [96, 37], [115, 37]]], 9, '#ffffff');
      else if (n === 'nada') { coret([[[44, 92], [44, 30], [94, 20], [94, 80]]], 9, '#ffd867'); for (const [a, b] of [[33, 95], [83, 84]]) isi(new Path2D(`M${a - 14} ${b}a14 11 0 1 0 28 0a14 11 0 1 0-28 0`), '#ffd867'); }
      else if (n === 'keringat') for (const [a, b, k] of [[46, 22, 1], [88, 52, .72]]) isi(new Path2D(`M${a} ${b}q${26 * k} ${36 * k} ${20 * k} ${52 * k}a${20 * k} ${20 * k} 0 0 1${-40 * k} 0q${-6 * k} ${-16 * k} ${20 * k} ${-52 * k}`), '#8fd3ff');
      else if (n === 'marah') coret([[[52, 22], [52, 52], [22, 52]], [[76, 22], [76, 52], [106, 52]], [[52, 106], [52, 76], [22, 76]], [[76, 106], [76, 76], [106, 76]]], 11, '#ff5b4d');
      else if (n === 'kilau') for (const [a, b, r] of [[52, 72, 42], [98, 32, 22]]) isi(new Path2D(`M${a} ${b - r}q${r * .16} ${r * .84} ${r} ${r}q${-r * .84} ${r * .16} ${-r} ${r}q${-r * .16} ${-r * .84} ${-r} ${-r}q${r * .84} ${-r * .16} ${r} ${-r}`), '#fff3b0');
      else { coret([[[64, 20], [64, 74]]], 17, '#ffd23a'); isi(new Path2D('M53 102a11 11 0 1 0 22 0a11 11 0 1 0-22 0'), '#ffd23a'); }
    });
    function berulah(f, n, ekspresi = true) { const q = TK?.T[n]; if (!q || f.aku || quiet) return; f.ulah = { q, t0: now, sisi: Math.random() < .5 ? -1 : 1, batal: 0 }; f.lalu = n; f.gerak = -1; if (q.m && ekspresi) mood(f, q.m, q.ms); stir(q.ms + 300); }
    const undi = a => a[Math.random() * a.length | 0];
    function tingkah(f, t, dt) {
      const P = Object.assign(f.P, KOSONG), giliran = beam.userData.seat === f.seat, nama = shot?.name, bebas = !f.hold && !f.lengan && !f.dance && f.gerak !== 3 && f.hand[0].distanceToSquared(f.rest[0]) < .004; let e = 0;
      if (f.layar !== nama || f.gilir !== giliran) { const baru = f.layar !== nama; f.layar = nama; f.gilir = giliran; f.ulahT = baru ? now + (nama === 'cermin' ? 2100 : 2500 + Math.random() * 7000) : giliran && Math.random() < .6 ? now + 700 : Math.max(f.ulahT, now + 1500 + Math.random() * 3000); if (nama === 'win') f.ulah = null; }
      if (f.riang > .004) { TK.tari(f.i, P, t * 6.4); f.ulah = null; e = f.riang; }
      else if (nama !== 'win') {
        if (!f.ulah && now > f.ulahT && bebas && f.on && f.size > .95 && f.mood === 'idle' && f.gerak < 0 && !f.pukul && f.bicara < now && !focus) {
          const U = TK.ULAH[f.i], a = nama === 'play' && giliran ? U.pikir : U.diam, sisa = a.filter(n => n !== f.lalu); f.ulahT = now + (nama === 'cermin' ? 5200 + Math.random() * 2500 : 7000 + Math.random() * 9000);
          if (folks.filter(g => g.ulah).length < 2) berulah(f, undi(sisa.length ? sisa : a)); else f.ulahT = now + 1500; // paling banyak dua orang bertingkah sekaligus
        }
        if (f.ulah) { const { q, t0, sisi } = f.ulah, s = (now - t0) / 1000, u = s * 1000 / q.ms; if (!bebas || f.pukul) f.ulah.batal ||= now; const k = f.ulah.batal ? 1 - TK.halus(0, .2, (now - f.ulah.batal) / 1000) : 1; if (u >= 1 || k <= 0) f.ulah = null; else { q.f(P, u, s, sisi); e = TK.halus(0, .28, s) * TK.halus(0, .32, q.ms / 1000 - s) * k; busyTo = Math.max(busyTo, now + 60); } }
      }
      f.ulahE = e; return e;
    }
    function tandai(f, t) { // tanda kecil di samping kepala: Zzz, keringat, nada, dan lainnya
      const q = f.ulah?.q, u = f.ulah ? (now - f.ulah.t0) / q.ms : 0, ada = !!q?.tanda && u > (q.mulaiTanda ?? .12) && u < (q.sampai ?? .92) && !f.ulah.batal && f.head.visible, s = f.tanda; if (!ada && !s?.visible) return;
      const m = s || (f.tanda = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, opacity: 0 }))); if (!s) { m.renderOrder = 4; m.userData.k = 0; world.add(m); }
      if (ada && m.material.map !== gambarTanda(q.tanda)) { m.material.map = gambarTanda(q.tanda); m.material.needsUpdate = true; } m.userData.k += ((ada ? 1 : 0) - m.userData.k) * Math.min(1, selang * 12); const k = m.userData.k; m.visible = k > .02; if (!m.visible) return;
      m.position.copy(headAt(f, f.puncak * .86)); m.userData.sisi = spot(m.position).x > cw * .62 ? -1 : 1; m.position.add(g3.set(.27 * m.userData.sisi, 0, 0).applyQuaternion(cam.quaternion)); // di sisi yang menghadap tengah layar m.position.y += .02 + Math.sin(t * 2.6 + f.i) * .025; m.material.rotation = Math.sin(t * 3.1 + f.i) * .16; m.material.opacity = Math.min(1, k * 1.2); m.scale.setScalar(.21 * k);
    }

    function aku(f, t, dt) { // badanku sendiri: tangan kiri memegang kipas, tangan kanan mengambil dan membuang
      f.root.visible = f.on && pv.k > .3 && cam.position.distanceToSquared(mata.pos) < .5; f.head.visible = false; f.torso.visible = f.fan.visible = true; f.root.scale.setScalar(1); f.tulang(); f.ulah = null; if (f.tanda) f.tanda.visible = false; if (!f.root.visible) return; if (f.until < now) mood(f, 'idle', 0);
      const u = mata.susun(cw / ch), e = 1 - Math.exp(-dt * 13); pv.turun += ((pv.mauTurun ? 1 : 0) - pv.turun) * (quiet ? 1 : 1 - Math.exp(-dt * 9));
      const d = pv.turun, lag = quiet ? 0 : clamp(mata.vYaw, -7, 7) * .011, lagY = quiet ? 0 : clamp(mata.vPitch, -5, 5) * .008, ikut = clamp(mata.yaw, -.9, .9) * .16; // kipas sedikit tertinggal saat menoleh, lalu menyusul
      f.root.position.copy(tepi(f.seat, u.r, FLOOR)); f.root.position.y -= mata.tekan; pv.rapat = u.rapat; f.fan.scale.setScalar(quiet || !f.siapKu ? u.skala : lerp(f.fan.scale.x, u.skala, e)); kf.set(u.kipas[0] - ikut * .55 - lag, u.y - FLOOR + u.kipas[1] + Math.sin(t * 1.35 - .5) * .004 - lagY - d * .2, u.kipas[2] - d * .1); f.fan.position.lerp(kf, quiet || !f.siapKu ? 1 : 1 - Math.exp(-dt * 20)); f.siapKu = true;
      f.root.updateWorldMatrix(true, false); ka.set(0, u.y - FLOOR + .02, 0); kp.position.copy(f.fan.position); kp.up.set(0, 1, 0); kp.lookAt(ka.sub(f.fan.position).multiplyScalar(-1).add(f.fan.position)); f.fan.quaternion.copy(kp.quaternion).multiply(kq.setFromEuler(me2.set(d * .7, 0, u.miring)));
      const n = f.cards.length; f.cards.forEach((m, i) => { const s = slot(f, i, n); bingkai(m, true); if (pv.tarik && m.userData.c === pv.tarik.c) { const q = dariLayar(pv.tarik.x, pv.tarik.y, 1.02); f.fan.updateWorldMatrix(true, false); s.p.copy(f.fan.worldToLocal(q)); m.userData.laju?.set(0, 0, 0); m.position.lerp(s.p, 1 - Math.exp(-dt * 24)); m.quaternion.slerp(s.q, e); } else if (quiet) { m.position.lerp(s.p, e); m.quaternion.slerp(s.q, e); m.scale.setScalar(s.s); } else pegas(m, s, dt); });
      if (f.hold) { g2.copy(f.hold.position); f.root.worldToLocal(g2); g2.y -= .02; g2.z -= .1; f.hand[0].copy(g2); }
      if (!f.lengan) { ka.set(0, -.2 * u.skala, 0).applyQuaternion(f.fan.quaternion).add(f.fan.position); f.rest[1].copy(ka); f.hand[1].lerp(ka, quiet ? 1 : 1 - Math.exp(-dt * 22)); }
      tangan(f, dt);
    }
    const dariLayar = (x, y, d) => { const dir = v3(x / cw * 2 - 1, 1 - y / ch * 2, .5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().addScaledVector(dir, d); };
    const lentur = (x, a, b) => (x < 0 ? -a * Math.tanh(-x / a) : b * Math.tanh(x / b)); // makin jauh makin berat: kepala yang terpental tidak pernah lepas dari badannya
    function live(f, t, dt) {
      const i = f.i, show = f.on || f.size > .02; if (f.until < now) mood(f, 'idle', 0);
      if (f.aku) return aku(f, t, dt); const mine = shot?.name !== 'win' && pv.k < .5 && (panjang ? f.seat === 10 : Math.abs(near(V.az, phi(f.seat))) < .62); f.root.visible = show && !mine && (shot?.name !== 'win' || !!f.dance); if (!f.root.visible) { if (f.tanda) f.tanda.visible = false; return; } const P = f.P, e = quiet || !P ? 0 : tingkah(f, t, dt), abai = 1 - (P?.abai || 0) * e;
      f.root.scale.setScalar(Math.max(.001, f.size)); if (f.pipih) f.root.scale.multiply(g3.set(1 + f.pipih * .3, 1 - f.pipih, 1 + f.pipih * .3)); f.head.visible = pv.k < .02 || mp.copy(f.home).setY(f.home.y + f.head.position.y + .3).distanceToSquared(cam.position) > .36; const slow = 1 - Math.exp(-dt * 7);
      f.torso.scale.set(1, 1 + Math.sin(t * 1.7 + i * 1.9) * .011, 1);
      // tatapan: ikuti kartu yang bergerak, kalau sepi lirik kamera, tumpukan, atau tetangga
      const dilihat = !focus && tatapan !== null && at(tatapan); if (focus) focus.getWorldPosition(g1); else if (dilihat && dilihat !== f) g1.copy(dilihat.aku ? cam.position : headAt(dilihat)); else { if (t > f.glance) { f.glance = t + 1.6 + (Math.sin(t * 91 + i * 13) + 1) * 1.7; const k = Math.floor((Math.sin(t * 57 + i * 7) + 1) * 2.5); f.eye.copy([cam.position, v3(0, .1, 0), (folks.find(g => g.on && g !== f) || f).home.clone().setY(.4), cam.position, f.home.clone().multiplyScalar(.55).setY(.15)][k]); } g1.copy(f.eye); if (shot?.name === 'win' && f.dance) g1.copy(cam.position); }
      if (shot?.name === 'cermin') g1.lerp(cam.position, .88); else if (shot?.name === 'play') g1.lerp(cam.position, dilihat ? 0 : focus ? .18 : .4); if (!utuh(g1)) g1.copy(cam.position); if (utuh(f.look)) f.look.lerp(g1, slow); else f.look.copy(g1); g2.copy(f.look); f.root.worldToLocal(g2).sub(f.head.position); const yaw = clamp(Math.atan2(g2.x, g2.z), -.95, .95), pit = clamp(-Math.atan2(g2.y - .36, Math.hypot(g2.x, g2.z)), -.62, .34);
      f.riang += ((f.dance ? 1 : 0) - f.riang) * slow; const omong = now < f.bicara && !quiet ? Math.abs(Math.sin(t * 11)) * .5 + Math.abs(Math.sin(t * 7.3)) * .5 : 0; bibir(f, f.mood !== 'idle' ? f.mood : e > .3 && P.mulut || (omong > .5 ? 'oh' : 'idle')); // bicara: mulutnya buka tutup dan kepalanya ikut mengangguk
      f.head.rotation.set(pit * .8 * abai + (P?.hx || 0) * e + (f.mood === 'bust' ? .22 : 0), yaw * abai + (P?.hy || 0) * e, Math.sin(t * .9 + i) * .02 + (P?.hz || 0) * e + (f.mood === 'bust' ? .08 : 0), 'YXZ');
      if (f.gerak >= 0) { const u = (now - f.mulai) / 2000; if (u >= 1) f.gerak = -1; else { const e = Math.min(1, u * 7, (1 - u) * 4), s = u * 2; if (f.gerak === 0) f.head.rotation.x += (Math.sin(s * 21) * .075 - .1) * e; else if (f.gerak === 1) f.head.rotation.x -= .24 * e; else if (f.gerak === 2) { f.head.rotation.y += Math.sin(s * 23) * .08 * e; f.head.rotation.x += .12 * e; } else f.head.rotation.z += Math.sin(s * 9) * .07 * e; } } // reaksi: tertawa, kaget, marah, tepuk tangan
      if (f.pukul) { const p = f.pukul; for (let j = 0; j < 2; j++) { const h = dt / 2; p.vx += (-p.x * 120 - p.vx * 7) * h; p.x += p.vx * h; p.vz += (-p.z * 120 - p.vz * 6) * h; p.z += p.vz * h; } f.head.rotation.x += lentur(p.x, .46, .3); f.head.rotation.z += lentur(p.z, .34, .34); const sisa = Math.abs(p.x) + Math.abs(p.z) + Math.abs(p.vx) + Math.abs(p.vz); if (!(sisa > .01 && sisa < 200)) f.pukul = null; } // terkena lemparan: kepalanya terpental lalu kembali seperti pegas
      f.blink -= dt; if (f.blink < -.11) f.blink = 1.8 + (Math.sin(t * 31 + i * 5) + 1) * 1.8; f.head.rotation.x += omong * .07; f.eyes.scale.set(1, f.blink < 0 ? .12 : (f.mood === 'oh' ? 1.28 : 1) * (1 + ((P?.mata ?? 1) - 1) * e), 1);
      for (const b of f.brows) { const s = b.userData.s, m = f.mood; b.position.y += (b.userData.y + alisY(m) + (P?.alis || 0) * e - b.position.y) * slow; b.rotation.z += (alisZ(m, s) - b.rotation.z) * slow; }
      if (f.riang > .004 && !quiet) { // menang: melompat-lompat dengan kedua tangan terangkat
        const l = Math.abs(Math.sin(t * 6.4)), r = f.riang, lentuk = (.5 - l) * r * Math.min(1, P.lompat * 7); f.root.position.y = f.home.y + (l * P.lompat + P.terbang) * r; f.root.scale.set(f.size * (1 + lentuk * .035), f.size * (1 - lentuk * .06), f.size * (1 + lentuk * .035)); f.root.rotation.y = phi(f.seat) + Math.PI + P.putar * r;
        if (f.dance) for (const h of [0, 1]) f.hand[h].lerp(g3.fromArray((h ? P.S : P.K) || [h ? .5 : -.5, 1.24, .2]), 1 - Math.exp(-dt * 15));
      } else if (f.dance) { f.hand[0].lerp(f.rest[0], slow); f.hand[1].lerp(f.rest[1], slow); } else { f.root.position.y = f.home.y + (P?.terbang || 0) * e; f.root.rotation.y = phi(f.seat) + Math.PI; }
      const rel = near(phi(f.seat), V.az), yw = shot?.name === 'play' && Math.abs(rel) < 2.4 ? clamp(rel, -1, 1) * .5 : 0; f.yaw += (yw - f.yaw) * slow; f.fan.rotation.y = f.yaw; f.fan.visible = !f.dance; /* kipasnya menjauh saat badan condong atau kepala menunduk, supaya tidak masuk ke muka */ { // kipas kartunya memberi jalan: menjauh saat badan condong, menunduk, atau tangan kanannya di muka; menepi saat lengan kanannya menjangkau
        const c0 = f.condong[0], tunduk = Math.max(0, P?.hx || 0) * e, muka = P?.kn && P.kn[1] > .8 ? e : 0;
        kf.copy(KIPAS); kf.z += Math.max(...f.condong) * .17 + tunduk * .22 + muka * .085 + Math.max(0, (P?.bx || 0) * .6 + (P?.maju || 0)) * e; kf.x += c0 * .27 + muka * .06; kf.y += c0 * .02 - tunduk * .02; f.fan.position.copy(kf); f.fan.rotation.x = -.46 + tunduk * .8 + Math.max(...f.condong) * .25;
      } mp.copy(f.cards.length && !f.dance ? kf : REBAH).sub(f.rest[1]).multiplyScalar(quiet ? 1 : slow); f.rest[1].add(mp); f.hand[1].add(mp); // tangan kiri pindah dari meja ke kipas begitu ada kartunya
      const sp = 1 - Math.exp(-dt * 13), n = f.cards.length; f.cards.forEach((m, k) => { const s = slot(f, k, n); m.position.lerp(s.p, sp); m.quaternion.slerp(s.q, sp); });
      if (f.hold) f.hand[0].copy(pegangan(f));
      f.letak[0].copy(f.hand[0]); f.letak[1].copy(f.hand[1]); if (e && P.kn && !f.dance) f.letak[0].lerp(g3.fromArray(P.kn), e).y += Math.sin(Math.PI * e) * .07;
      // menjangkau jauh: badannya ikut condong dan bahunya berputar, supaya lengannya tidak melar
      for (const h of [0, 1]) { g3.copy(f.letak[h]).sub(BAHU[h]); f.condong[h] += (clamp((g3.length() - .6) / .5, 0, 1) - f.condong[h]) * (quiet ? 1 : 1 - Math.exp(-dt * 15)); } const [c0, c1] = f.condong, c = f.dance ? 0 : Math.max(c0, c1), p = f.pukul, E = (n, k = 1) => (P?.[n] || 0) * e * k;
      f.tulang(c * .36 + E('bx') + (p ? clamp(p.x, -.4, .4) * .3 : 0), f.dance ? E('by') : (c0 - c1) * .34 + E('by'), E('bz') + Math.sin(t * .7 + i * 2) * .012 + (p ? clamp(p.z, -.4, .4) * .3 : 0), c * .07 + E('naik'), c * .05 + E('maju'), E('geser'));
      tangan(f, dt); tandai(f, t);
    }
    const BAHU = [v3(-.262, .57, .14), v3(.262, .57, .14)]; // letak bahu saat duduk biasa
    const utuh = v => Number.isFinite(v.x + v.y + v.z); // satu letak yang rusak (NaN) menular lewat tatapan: kepala yang menolehnya ikut hilang dan tidak pulih
    let jam = 0, selang = .016; const mx = new T.Matrix4(), mp = v3(), mq = new T.Quaternion(), me2 = new T.Euler(), one = v3(1, 1, 1);
    let geserJam = 0, gilir = 0, juaraku = []; const bergilir = (rect, ms) => { clearInterval(gilir); if (juaraku.length < 2 || quiet) return; let i = 0; gilir = setInterval(() => { if (shot?.name !== 'win' || !juaraku.length) return clearInterval(gilir); view({ name: 'win', rect, seat: juaraku[++i % juaraku.length].seat }, 800); }, ms / rush); }; // // geserJam: selisih jam dunia dengan jam sebenarnya setelah waktunya pernah mundur. gilir: kamera berpindah dari satu pemenang ke pemenang berikutnya
    function kebelakang(dt) { // satu bingkai Putar Balik Waktu: jam dunianya berhenti, lalu mundur makin cepat, lalu melambat
      const m = mundurT, k = (m.t += dt * rush) < m.diam ? 0 : clamp((m.t - m.diam) / (m.lama - m.diam), 0, 1), laju = m.t < m.diam ? 0 : -2.4 * Math.sin(Math.min(1, k * 1.15) * Math.PI) - .15; geserJam += dt * (laju - 1); efek.waktu = Math.min(1, m.t / .16) * (1 - clamp((k - .86) / .14, 0, 1)); if (!m.mulai && k > 0) { m.mulai = true; raya?.mundur((m.lama - m.diam) * .92, PX_DUNIA()); } mata?.hentak(0, 0, Math.sin(m.t * 9) * dt * 7);
      if (k > .5) { panduan(g3.set(Math.sin(V.az) * 1.9, 1.35, Math.cos(V.az) * 1.9), depanku.set(0, .1, 0), lerp(62, 48, clamp((cw / ch - .55) / 1.05, 0, 1)), 5); } if (m.t >= m.lama) m.habis();
    }
    const PX_DUNIA = () => tumpukan('open');
    function animate(t, dt) {
      if (mundurT) kebelakang(dt); t += geserJam; jam = t; selang = dt; if (focus && !utuh(focus.getWorldPosition(mp))) focus = null;
      aim(t); pile.rotation.y += near(pile.rotation.y, shot?.name === 'win' ? pile.rotation.y : V.az); pile.position.x = -Math.sin(V.az) * .2 * pv.k; pile.position.z = -Math.cos(V.az) * .2 * pv.k; pile.scale.setScalar(1 - .24 * pv.k); /* dari mata pemain tumpukannya dekat, jadi dikecilkan */ for (const f of folks) live(f, t, dt);
      if (usil?.langkah(dt, t)) busyTo = Math.max(busyTo, now + 60); if (bolaku?.langkah(dt, t)) busyTo = Math.max(busyTo, now + 60); if (amukan?.langkah(dt, t)) busyTo = Math.max(busyTo, now + 60); efek.padam = Math.max(usil?.padam || 0, amukan?.padam || 0); { const b = efek.padam < .5; hut.lamp.children[1].visible = b; hut.halo.visible = b; if (hut.untai) hut.untai.visible = b; }
      if (raya?.langkah(dt, t)) busyTo = Math.max(busyTo, now + 60);
      if (noda.langkah(dt, t, cw / ch)) busyTo = Math.max(busyTo, now + 60);
      const w = .5 + .5 * Math.sin(t * 4.2); for (const k of ['stock', 'open']) { const r = rings[k], on = r.userData.on; r.material.opacity += ((on ? .72 + .28 * w : 0) - r.material.opacity) * Math.min(1, dt * 10); r.visible = r.material.opacity > .01; r.position.y = GAP * (count[k] + .8) + (on ? w * .01 : 0); const s = 1 + (r.userData.up ? .05 : 0); r.scale.set(s, 1, s); }
      const s = beam.userData.seat, f = s != null ? at(s) : null; mark.visible = !!f && f.root.visible && shot?.name === 'play' && pv.k < .5; if (mark.visible) { mark.position.copy(headAt(f, f.puncak + .15 + Math.sin(t * 3.4) * .03)); }
      pins.forEach((m, i) => { const f = at(aimed[i]); m.visible = !!f && f.root.visible && pv.k < .5; if (m.visible) { m.position.copy(headAt(f, f.puncak + .13 + Math.abs(Math.sin(t * 5 + i)) * .08)); m.scale.setScalar(.25); } });
      for (const p of puffs) { const u = p.userData, k = (t * .22 + u.k) % 1; p.position.set(u.x + Math.sin(t * .9 + u.k * 9 + k * 4) * .04 * (1 + k), .02 + u.y + k * .36, u.z + Math.cos(t * .7 + u.k * 5) * .02); p.scale.setScalar(.06 + k * .2); p.material.opacity = Math.sin(k * Math.PI) * .24; p.visible = u.ada && !quiet; }
      { const u = latar.userData; u.k += ((shot?.name === 'cermin' ? 1 : 0) - u.k) * (quiet ? 1 : 1 - Math.exp(-dt * 7)); latar.visible = u.k > .01; if (latar.visible) { latar.material.color.lerp(warna, quiet ? 1 : 1 - Math.exp(-dt * 8)); latar.position.set(0, .45, SEAT + .9); latar.quaternion.copy(cam.quaternion); latar.scale.setScalar(u.k * 8); } }
      const star = shot?.name === 'win' && folks.find(f => f.dance), ro = rays.material; ro.opacity += ((star ? (rasa.sinar ? .3 : .7) : 0) - ro.opacity) * Math.min(1, dt * 4 + (quiet ? 1 : 0)); rays.visible = ro.opacity > .01; if (star) { mp.copy(star.home).setY(.42); rays.position.copy(mp).sub(cam.position).setLength(mp.distanceTo(cam.position) + 1.7).add(cam.position); rays.quaternion.copy(cam.quaternion).multiply(mq.setFromEuler(me2.set(0, 0, t * .16))); }
      for (const o of hut.tepian.children) if (o.userData.ombak !== undefined) o.position.z = Math.sin(t * .8 - o.userData.ombak * .7) * .13; // ombak datang dan pergi
      { const jauh = hut.root.visible, boleh = !quiet && R.shadowMap.enabled; hut.hias.jalan(t, jauh, boleh); hut.ramai.jalan(t, boleh && (jauh || pv.k > .5) ? (efek.mutu > 0 ? banyak : Math.min(1, banyak)) : 0, focus ? focus.getWorldPosition(mp) : at(beam.userData.seat)?.home); if (hut.ramai.sibuk) busyTo = Math.max(busyTo, now + 60); for (const o of hut.angin) { const k = quiet ? 0 : (Math.sin(t * 1.15 - o.userData.angin * .9) * .5 + Math.sin(t * .47) * .5 + .35) * .2; o.matrix.set(1, k, 0, 0, 0, 1, 0, FLOOR + .02, 0, k * .25, 1, 0, 0, 0, 0, 1); o.matrixWorldNeedsUpdate = true; } } // HP yang kewalahan (bayangannya sudah dimatikan) tidak menggambar hiasan bergerak
      if (props.userData.api) { const o = props.userData.api, a = Math.sin(t * 7.3) * .5 + Math.sin(t * 11.9 + 1) * .3 + Math.sin(t * 3.1) * .4; o.children[0].rotation.set(a * .1, 0, a * .16); o.children[0].scale.set(1 + a * .05, 1 + a * .13, 1 + a * .05); o.children[1].material.opacity = .72 + a * .1; o.children[2].material.opacity = .4 + a * .06; } // api lilin
      { const k = pesta && shot?.name === 'win' ? 1 : 0; if (terang !== k) { const n = quiet || Math.abs(k - terang) < .004 || terang < 0 ? k : terang + (k - terang) * Math.min(1, dt * 3.5); terang = n; for (const o of lentera) o.userData.terang(n); hut.halo.scale.setScalar(1.1 + n * 1.5); hut.halo.material.opacity = Math.min(1, rasa.halo[1] + n * .45); if (hut.untai) hut.untai.material.color.setScalar(1 + n * .5); hemi.intensity = rasa.hemi[2] * (1 + n * .1); } }
      { const k = bolaku?.nyala ? .8 : shot?.name === 'play' ? mauTegang : 0; tegang += (k - tegang) * (quiet ? 1 : 1 - Math.exp(-dt * 1.6)); efek.tegang = tegang < .004 ? 0 : tegang * (quiet ? 1 : 1 + Math.sin(t * 5.6) * .06); }
      { alirK += ((alirMau && shot?.name === 'play' ? 1 : 0) - alirK) * (quiet ? 1 : Math.min(1, dt * 5)); alir.forEach((m, i) => { const n = m.userData.n || 0; if (i >= n) return; m.visible = alirK > .01; const g = quiet ? .5 : Math.max(0, 1 - Math.abs(((t * .9 - i * .16) % 1 + 1) % 1 - .25) * 4); m.material.opacity = alirK * (.5 + .5 * g); m.scale.setScalar(1 + g * .16); }); }
      motes.rotation.y = t * .02; motes.position.y = Math.sin(t * .2) * .1;
      if (oyen.hidup(t, dt, focus ? focus.getWorldPosition(mp) : null, quiet)) busyTo = Math.max(busyTo, now + 60);
      const hk = hero.userData.k = lerp(hero.userData.k ?? 0, shot?.name === 'home' ? 1 : 0, quiet ? 1 : 1 - Math.exp(-dt * 9)); hero.visible = hk > .02; hero.scale.setScalar(Math.max(.01, hk)); hero.position.y = -.5 + Math.sin(t * 1.1) * .012; hero.rotation.z = Math.sin(t * .7) * .015; hut.lamp.rotation.z = Math.sin(t * .8) * .02 + (efek.padam ? Math.sin(t * 7) * .12 * efek.padam : 0);
      if (bits.t >= 0) { bits.t += dt; for (let i = 0; i < 130; i++) { const a = i * 2.4, v = 1.1 + (i * .618 % 1) * 1.5, b = Math.max(0, bits.t - (i % 9) * .03), y = Math.max(FLOOR + .02, .3 + (2.6 + (i * .37 % 1) * 1.7) * b - 2.1 * b * b); mp.set(bits.at.x * .8 + Math.cos(a) * v * Math.min(b, 1.6) * .75, y, bits.at.z * .8 + Math.sin(a) * v * Math.min(b, 1.6) * .75); const sp = y > FLOOR + .03 ? b * 7 + i : i; bits.m.setMatrixAt(i, mx.compose(mp, mq.setFromEuler(me2.set(sp, sp * .7, i)), one)); } bits.m.instanceMatrix.needsUpdate = true; if (bits.t > 7) bits.t = -1; }
    }

    /* ---------- putaran gambar: penuh saat ada gerak, hemat saat sepi ---------- */
    R.info.autoReset = false; const gambar = (hemat = false) => { R.info.reset(); efek.render(S, cam, [tanah, pile, hero, ...hut.air || [], ...(small || panjang ? folks.map(f => f.root) : [])], quiet ? 0 : jam, hemat); }; // yang disembunyikan dari cermin: lantainya sendiri dan kartu di tangan
    let raf = 0, last = 0, tick = 0, idle = 40, dpr = Math.min(root.devicePixelRatio || 1, 1.75, opt.tajam || 9), dinilai = false, born = Infinity, med = 0, gaps = [], prev = 0;
    // Galat di satu bingkai tidak boleh menggantung permainan yang menunggu animasinya: serahkan ke meja 2D.
    let detakLayar = [], batas = 19, rafT = 0, periode = 17, langkah = 1; // periode: jarak antar segaran layar; langkah: satu gambar tiap berapa segaran. batas: jarak antar gambar yang dianggap mulus. Di layar 90 Hz ke atas lebih ketat, kecuali GPU-nya menumpang di prosesor: mengejar 66 gambar per detik di sana hanya mengorbankan ketajaman
    function frame(n) {
      raf = requestAnimationFrame(frame); const d = rafT ? n - rafT : 0; if (d > 3.5 && d < periode * .8 && detakLayar.push(d) > 5) { periode = detakLayar.sort((a, b) => a - b)[3]; detakLayar = []; batas = periode < 11 && !efek.bawaan ? 15 : 19; } // enam segaran yang lebih rapat dari perkiraan: layarnya memang secepat itu. Dipantau terus, karena saat memuat banyak segaran terlewat
      rafT = n; try { paint(n); } catch (e) { console.warn(e); opt.onLost?.(); }
    }
    // Satu gambar selesai dulu baru gambar berikutnya dikirim. Tanpa ini gambar menumpuk di antrean GPU yang kewalahan: beberapa keluar sekaligus, lalu jeda panjang.
    let pagar = [], bayangT = 0, jarang = false, macet = 0; // macet: berapa kali gambar baru harus menunggu GPU
    const luang = [0, 0], selesai = p => gl.clientWaitSync(p, 0, 0) !== gl.TIMEOUT_EXPIRED; // luang: berapa kali GPU sudah menganggur saat gambar berikutnya dikirim
    const sibuk = n => { while (pagar.length && (selesai(pagar[0]) || n - last > 120)) gl.deleteSync(pagar.shift()); return pagar.length > 2; }; // paling banyak tiga gambar di antrean. Kabar bahwa GPU sudah selesai datang terlambat satu dua segaran, jadi batas dua membuat gambar tertahan padahal GPU-nya sanggup
    function paint(n) {
      if (sibuk(n)) { macet++; return; }
      now = n; const busy = jobs.size || now < busyTo || (pv.k > 0 && !quiet) || bits.t >= 0 || folks.some(f => f.dance);
      if (busy && langkah > 1 && n - last < periode * (langkah - .5)) return; // layar cepat yang tidak terkejar: satu gambar tiap dua atau tiga segaran, jaraknya jadi rata dan GPU-nya tidak dipaksa penuh
      if (busy && prev && n > born) { const g = n - prev; gaps.push(Math.min(g, 400)); if (gaps.length >= (g > 200 ? 5 : g > 100 ? 12 : 36)) judge(); }
      prev = busy ? n : 0; // makin lambat perangkatnya, makin cepat dinilai
      if (!busy) { if (quiet) { if (last) { cancelAnimationFrame(raf); raf = 0; last = 0; return; } } else if (n - last < idle) return; }
      if (last) laju += (clamp(n - last, 8, 250) - laju) * .2; const dt = clamp(last ? (n - last) / 1000 : .016, 0, .05); last = n; // tidak pernah negatif, juga setelah tab kembali aktif
      for (const j of [...jobs]) { const k = clamp((performance.now() - j.t) / j.ms, 0, 1); j.f(j.e(k)); if (k >= 1) { jobs.delete(j); j.ok(); } }
      if (busy) { luang[1]++; if (!pagar.length) luang[0]++; }
      animate(quiet ? 1.2 : n / 1000, dt); if (R.shadowMap.enabled && (busy ? n - bayangT > (jarang ? 220 : med > 20 ? 48 : 24) : tick++ % 5 === 0)) { bayangT = n; R.shadowMap.needsUpdate = true; }
      gambar(busy ? med > 12 && ++tick % 2 === 1 : tick % 2 === 1); if (gl.fenceSync) { const p = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); pagar.push(p); gl.flush(); } opt.onFrame?.(); // sepi: gambar cermin cukup diperbarui selang-seling
    }
    wake = () => { if (!raf && !dead3) { prev = 0; raf = requestAnimationFrame(frame); } };
    let tried = null, calmed = false, awful = 0, gagal = 0, berat = 0, lega = 0, naikan = 3, jejak = [], baruNaik = false, nilai = [0, 0]; const shade = b => { jarang = !b; }; // bayangan dijarangkan, tidak dimatikan: mematikannya memaksa semua shader dirakit ulang dan gambar berhenti hampir sedetik
    // Cara menghaluskan tepinya diganti dulu: bedanya nyaris tidak terlihat, tetapi waktunya separuh. Lalu ketajaman, sedikit demi sedikit. Tekstur tokoh dan bayangan yang terakhir.
    const nyata = () => Math.min(dpr, Math.sqrt(efek.maks / (cw * ch))), tajam = x => nyata() > x + .02 && (dpr = x), TANGGA = [() => efek.halus && efek.mutu > 1 && !(efek.halus = false), () => tajam(1.5), () => tajam(1.25), () => efek.mutu > 1 && (efek.mutu = 1), () => tajam(1.1), () => tajam(1), () => tajam(.85), () => tajam(.72), () => efek.mutu > 0 && !(efek.mutu = 0), () => !jarang && !shade(false), () => tajam(.6)]; // nyata: ketajaman yang benar-benar dipakai setelah dibatasi jumlah titiknya
    const mutuKini = () => ({ dpr, mutu: efek.mutu, halus: efek.halus, shade: !jarang }), pasang = k => { dpr = k.dpr; efek.halus = k.halus; efek.mutu = k.mutu; shade(k.shade); opt.onMutu?.(efek.mutu, dpr, efek.halus); api.size(); }, turun = () => { const k = mutuKini(), ada = TANGGA.some(f => f()); if (ada) jejak.push(k); return ada; };
    function susunJejak() { // tingkat rendah yang tersimpan dari permainan lalu bukan harga mati: tingkat di atasnya dicatat, dan dinaiki lagi kalau GPU-nya longgar
      const k = mutuKini(); dpr = Math.min(root.devicePixelRatio || 1, 1.75); efek.halus = !efek.bawaan; efek.mutu = 2; while ((efek.mutu > k.mutu || nyata() > k.dpr + .02 || efek.halus && !k.halus) && turun()); dpr = k.dpr; efek.halus = k.halus; efek.mutu = k.mutu; shade(true);
    }
    function judge() { // turunkan kualitas sampai geraknya mulus, tetapi hanya kalau GPU-nya yang tidak sanggup
      const jumlah = gaps.length, tunggu = macet / (macet + jumlah), l = luang[1] ? luang[0] / luang[1] : 0; nilai = [tunggu, l]; gaps.sort((a, b) => a - b); med = gaps[jumlah >> 1]; gaps = []; prev = macet = luang[0] = luang[1] = 0; const kewalahan = tunggu > .06 || !gl.fenceSync; // tidak pernah menunggu GPU berarti prosesornya yang sedang sibuk: mengurangi gambar tidak menolong
      if (med > periode * (langkah + .3)) langkah = clamp(Math.ceil(med / periode - .4), langkah, Math.max(1, Math.floor(batas / periode))); if (opt.fixed && efek.halus && efek.mutu > 1 && med > batas * 1.2 && kewalahan && ++gagal > 1) efek.halus = false; if (opt.fixed || calmed) return; // mutu yang dikunci pemain tidak diturunkan, hanya cara menghaluskan tepinya
      if (l > .85 && (med <= batas || !kewalahan)) { if (++lega > 1 && jejak.length && naikan > 0) { lega = 0; baruNaik = true; pasang(jejak.pop()); tried = null; return; } if (lega > 2 && !jejak.length && langkah > 1 && naikan > 0) { lega = 0; naikan--; langkah--; return; } } else lega = 0; // GPU-nya longgar (tadi hanya sibuk sebentar): naik satu tingkat lagi
      if (med <= batas) { gagal = berat = 0; tried = null; return; }
      if (!kewalahan || (med < batas * 1.6 && ++berat < 2)) return; // lonjakan sesaat, misalnya dari aplikasi lain, tidak langsung menurunkan kualitas
      berat = 0;
      if (tried && med > tried.med * .92 && med < 45) { if (++gagal > 1) { calmed = true; return pasang(tried); } } // dua kali tidak membantu: layarnya memang dibatasi, misalnya mode hemat daya
      else { gagal = 0; tried = null; }
      awful = med > 200 && !efek.mutu ? awful + 1 : 0; if (awful > 1) return opt.onSlow?.(med);
      if (baruNaik) { baruNaik = false; naikan--; } // tingkat yang barusan dicoba ternyata terlalu berat
      tried ||= { med, ...mutuKini() };
      if (med > 90 && efek.mutu) { while (efek.mutu && turun()); } // jauh dari lancar: langsung ke versi hemat, sebelum menyerah ke meja 2D
      else if (!turun()) { if (med > 65) return opt.onSlow?.(med); calmed = true; return; } else if (med > 34) turun();
      opt.onMutu?.(efek.mutu, dpr, efek.halus); api.size();
    }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); opt.onLost?.(); });
    await C.load(['back', 'blank', 'AS', 'KS', 'QS', 'JS']);
    // siapkan shader dan tekstur di belakang layar, sedikit demi sedikit, sebelum gambar pertama
    hero.visible = rays.visible = bits.m.visible = jar.visible = mark.visible = true; folks.forEach(f => { f.root.visible = true; }); await rest();
    R.setRenderTarget(efek.utama); const pesan = R.compileAsync(S, cam); R.setRenderTarget(null); try { await pesan; } catch { /* browser lama: shader disiapkan saat gambar pertama */ }
    const seenT = new Set(); S.traverse(o => { const m = o.material; if (m && m.map) seenT.add(m.map); }); for (const t of bolaku?.tekstur || []) seenT.add(t); for (const t of seenT) { R.initTexture(t); await done(); }
    { // gambar tiap benda sekali di kanvas mungil: bentuknya terkirim ke GPU satu per satu, bukan sekaligus di bingkai pertama
      const parts = [...world.children, ...hut.root.children, ...rig.children.filter(o => !o.isLight && o !== hut.root)], was = parts.map(o => o.visible), culled = []; R.setPixelRatio(1); R.setSize(48, 48, false); efek.ukur(48, 48, 1); S.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
      for (const o of parts) { for (const q of parts) q.visible = q === o; R.setRenderTarget(efek.utama); R.render(S, cam); R.setRenderTarget(null); await done(); }
      parts.forEach((o, i) => { o.visible = was[i]; }); R.shadowMap.needsUpdate = true; noda.tampak(true); usil?.tampak(true); raya?.tampak(true); bolaku?.tampak(true); amukan?.tampak(true); gambar(); noda.tampak(false); usil?.tampak(false); raya?.tampak(false); bolaku?.tampak(false); amukan?.tampak(false); await done(); for (const o of culled) o.frustumCulled = true;
    }
    rays.visible = bits.m.visible = jar.visible = mark.visible = false; folks.forEach(f => { f.root.visible = false; });
    return api;
  }
  BK.scene = make;
})(self);
