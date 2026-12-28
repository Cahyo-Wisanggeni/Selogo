// Sutradara diorama SELOGO: kamera, cahaya, gerak karakter, dan kartu yang berpindah tangan.
// Hanya menggambar. Aturan ada di engine.js, urutan main di app.js. Kalau file ini gagal, app.js memakai meja 2D.
(function (root) {
  'use strict';
  const BK = root.BK, W = BK && BK.world; if (!W) return;
  const { T, FLOOR, TAU } = W, SEAT = 1.5, PILE = .47, FAN = .275, GAP = .0045;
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
    const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
    BK.bahan.siapkan(R); const efek = BK.efek(R); efek.mutu = opt.mutu ?? 2; // 2: pantulan dan pendar, 1: pendar, 0: warna saja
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
    const buang = o => o.traverse(m => { if (!m.isSprite) m.geometry?.dispose(); if (m.material && !milik.has(m.material)) { if (m.material.map && m.material.map !== mat.glow) m.material.map.dispose(); m.material.dispose(); } m.dispose?.(); }); // melepas memori GPU
    let lentera = [], terang = -1, pesta = false; // pesta: ada yang pas di target, semua lampu lebih terang
    let tanah, props, hut, papan, panjang = false; const bangun = async t => { // dicicil: tiap lukisan dan bentuk dikirim ke GPU satu per satu, jadi layar tidak membeku
      const tex = []; for (const n of [t.langit, t.jauh, t.dekat]) { const x = W.lukis(n); await rest(); R.initTexture(x); tex.push(x); await done(); } const a = W.ground(mat, t); await rest(); const b = W.props(mat, t); await rest(); const c = W.hut(mat, t, tex); await rest(); return [a, b, c]; }, susun = q => { [tanah, props, hut] = q; alas(); lentera = [...props.userData.big, ...hut.nyala].filter(o => o.userData.terang); terang = -1; world.add(tanah, props); rig.add(hut.root, hut.tepian); };
    function alas() { // meja persegi atau panjang, beserta isinya
      if (papan) { world.remove(papan); buang(papan); } const dz = panjang ? ULUR : 0; papan = W.meja(mat, rasa, dz); world.add(papan); props.userData.geser(dz); uapkan(props.userData.uap.map(([x, z, y]) => [x, z + Math.sign(z) * dz, y])); hut.hias.root.position.z = -dz * .5;
    }
    await rest(); susun(await bangun(rasa)); const oyen = W.cat(mat); world.add(oyen.root); await rest();
    const pile = new T.Group(); world.add(pile);
    const cardMesh = (f, b) => { const m = new T.Mesh(C.geo(f || 'back', b || 'back'), C.mat); m.castShadow = m.receiveShadow = true; return m; };
    const heap = (f, b) => { const m = new T.InstancedMesh(C.geo(f, b), C.mat, 60); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; pile.add(m); return m; };
    const stock = heap('blank', 'back'), dead = heap('blank', 'blank'), top = cardMesh('back'); top.visible = false; pile.add(top);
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
    const barang = W.barang(mat); world.add(...barang, barang.tumpah);
    const dadu = [0, 1, 2].map(() => { const m = W.dadu(mat); m.visible = false; pile.add(m); return m; }); let mataDadu = ''; const BESAR = 1.5;
    const trofi = W.piala(mat); trofi.userData.seat = null; world.add(trofi);
    const jar = W.bottle(mat); jar.visible = false; world.add(jar);
    const bits = (() => { const n = 130, m = new T.InstancedMesh(new T.PlaneGeometry(.075, .05), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5 }), n), c = new T.Color(); const warnai = () => { for (let i = 0; i < n; i++) m.setColorAt(i, c.set([rasa.penanda ? '#1b1a20' : '#f8c451', '#ffffff', rasa.pokok, rasa.penanda || '#f5e3b8', rasa.tepi][i % 5])); m.instanceColor.needsUpdate = true; }; warnai(); m.count = n; m.visible = false; m.frustumCulled = false; world.add(m); return { m, t: -1, at: v3(), warnai }; })();

    /* ---------- karakter: dibuat saat avatarnya pertama kali dipakai ---------- */
    const folks = [];
    function folk(i) {
      let f = folks.find(x => x.i === i); if (f) return f;
      f = { ...W.person(i, mat), seat: 0, on: false, size: 0, cards: [], reveal: false, mood: 'idle', until: 0, blink: 1 + i % 4, look: v3(), eye: v3(0, .3, 0), glance: 0, hold: null, dance: 0, riang: 0, yaw: 0, gerak: -1, mulai: 0, sentak: 0 };
      f.fan = new T.Group(); f.fan.position.set(0, .69, .62); f.fan.rotation.set(-.62, 0, 0, 'YXZ'); f.root.add(f.fan);
      f.rest = [v3(-.1, .672, .6), v3(.11, .664, .585)]; f.hand = f.rest.map(x => x.clone()); f.root.scale.setScalar(.001); f.root.visible = false; world.add(f.root);
      folks.push(f); sit(f, folks.length % 4); return f;
    }
    const at = seat => folks.find(f => f.on && f.seat === seat), arah = s => { const p = tepi(s, SEAT); return Math.atan2(p.x, p.z); };
    function sit(f, seat) { f.seat = seat; rev++; const a = phi(seat); f.home = tepi(seat, SEAT, FLOOR); f.root.position.copy(f.home); f.root.rotation.y = a + Math.PI; }
    for (const i of new Set(opt.looks || [0, 1, 2])) { await W.cicil(i, rest); folk(i); await rest(); }
    const headAt = (f, up = .3) => f.head.localToWorld(v3(0, up, .02)), crown = (f, up) => f.home.clone().add(v3(0, f.head.position.y + up, -f.head.position.z).applyAxisAngle(Y, phi(f.seat))); // crown: tidak ikut anggukan kepala

    const slot = (f, i, n) => { const a = ((n - 1) / 2 - i) * .2; return { p: v3(-Math.sin(a) * .2, Math.cos(a) * .2, i * .008), q: euler(0, 0, a).multiply(f.reveal ? new T.Quaternion() : HALF) }; };
    function slotWorld(f, i, n) { const s = slot(f, i, n); f.fan.updateWorldMatrix(true, false); return { p: f.fan.localToWorld(s.p), q: f.fan.getWorldQuaternion(new T.Quaternion()).multiply(s.q), s: FAN }; }
    function addCard(f, i = f.cards.length, front) { const m = cardMesh(front || 'back'); const s = slot(f, i, f.cards.length + 1); m.position.copy(s.p); m.quaternion.copy(s.q); m.scale.setScalar(FAN); f.fan.add(m); f.cards.splice(i, 0, m); return m; }
    function setFan(f, n, faces) { while (f.cards.length > n) f.fan.remove(f.cards.pop()); while (f.cards.length < n) addCard(f); f.reveal = !!faces; f.cards.forEach((m, i) => { m.geometry = C.geo((faces && faces[i]) || 'back'); }); stir(700); }

    // lengan dua ruas. Kalau target terlalu jauh, lengannya melar seperti karet.
    const a1 = v3(), a2 = v3(), a3 = v3();
    const bone = (m, a, b) => { a3.subVectors(b, a); const L = a3.length() || 1e-4; m.position.copy(a); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(Y, a3.divideScalar(L)); };
    function reachArm(arm, to) {
      const S0 = arm.shoulder, d = a1.subVectors(to, S0), L = d.length(), len = Math.max(.31, L / 1.92), half = L / 2, h = Math.sqrt(Math.max(0, len * len - half * half)); d.normalize();
      a2.set(arm.s * .85, -.62, -.18); a2.addScaledVector(d, -a2.dot(d)).normalize();
      const el = arm.elbow.position.copy(S0).addScaledVector(d, half).addScaledVector(a2, h); el.y = Math.max(el.y, lerp(el.y, .75, clamp((el.z - .36) / .16, 0, 1))); // siku yang menjulur di atas meja tidak menembus permukaannya
      bone(arm.up, S0, el); bone(arm.lo, el, to); arm.hand.position.copy(to); arm.hand.quaternion.copy(arm.lo.quaternion);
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
    const tween = (ms, f, e = EASE.out) => (quiet || document.hidden || dead3 ? (f(1), stir(80), Promise.resolve()) : new Promise(ok => { f(0); jobs.add({ t: performance.now(), ms: ms / rush, f, e, ok }); }));
    // Mie dan air yang kena kepala: butirannya jatuh ke kepala lalu terpercik ke segala arah.
    function siram(b, m, p1, sisi, kanan) {
      if (quiet) return; const n = b === 4 ? 46 : 22, I = new T.InstancedMesh(barang.tetes[b], mat.liat, n), o = new T.Object3D(), dari = b === 4 ? m.position.clone().addScaledVector(kanan, sisi * .16).add(v3(0, .02, 0)) : null, rn = a => (Math.random() - .5) * 2 * a, g = -5.2; I.frustumCulled = false; world.add(I);
      const B = Array.from({ length: n }, (_, i) => { const a = Math.random() * 6.283, l = .35 + Math.random() * .75; return { t: b === 4 ? .08 + i / n * .42 : 0, h: b === 4 ? .15 : 0, p: p1.clone().add(v3(rn(.16), .16 + rn(.06), rn(.12))), v: v3(Math.cos(a) * l, .5 + Math.random() * .9, Math.sin(a) * l), s: (b === 4 ? .02 : .016) + Math.random() * .022 }; });
      tween(1250, k => { const t = k * 1.25; B.forEach((d, i) => { const u = t - d.t, w = u - d.h; let s = 0; if (u > 0 && w < 0) { const q = u / d.h; o.position.lerpVectors(dari, d.p, q); o.position.y += .12 * q * (1 - q) * 4; s = d.s * 1.25; } else if (w >= 0) { o.position.copy(d.p).addScaledVector(d.v, w); o.position.y += g * w * w / 2; s = d.s * Math.max(0, 1 - w / .72); } o.scale.setScalar(Math.max(1e-4, s)); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.instanceMatrix.needsUpdate = true; stir(60); }, x => x).then(() => { world.remove(I); I.dispose(); });
    }
    async function topi(f) { // mangkoknya mendarat terbalik di kepala, menempel sebentar, lalu merosot
      const h = barang.tumpah.clone(), y = f.puncak - .03; h.visible = true; f.head.add(h); await tween(260, k => { const s = 1.45 * (1 + .22 * Math.sin(k * Math.PI)); h.scale.set(s, 1.45 * 2.9 / (2 * s), s); h.position.set(0, y + .12 * (1 - k), 0); h.rotation.set(0, 0, .12); stir(60); }, EASE.out);
      await tween(1500, k => { h.rotation.z = .12 + Math.sin(k * 22) * .05 * (1 - k); stir(60); }, x => x); await tween(420, k => { h.position.set(.55 * k, y + .22 * k - 1.3 * k * k, .1 * k); h.rotation.z = .12 - 2.4 * k; h.scale.setScalar(1.45 * Math.max(.001, 1 - k ** 3)); stir(60); }, x => x); f.head.remove(h);
    }
    const nap = ms => tween(ms, () => {});
    const flush = () => { for (const j of jobs) { jobs.delete(j); try { j.f(1); } catch { /* yang penting gilirannya lanjut */ } j.ok(); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else { stir(400); wake(); } });

    /* ---------- kamera ---------- */
    const cam = new T.PerspectiveCamera(40, 1, .1, 70), V = { az: 0, pitch: .2, D: 6, f: 900, tx: 0, ty: .2, tz: 0, px: 0, py: 0 }; let seen = 0, cw = 1, ch = 1, shot = null, lean = { x: 0, y: 0, u: 0, v: 0 };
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
      return { az: win ? a + Math.PI + .3 : a, pitch: s.pitch, D: s.D, f, tx: c.x + s.t[0], ty: s.t[1], tz: c.z + s.t[2], px: rect.x + rect.w / 2 - f * (x0 + x1) / 2, py: rect.y + rect.h / 2 + f * (y0 + y1) / 2 + (rect.h - f * (y1 - y0)) * ((s.low || .5) - .5) };
    }
    const near = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
    function view(next, ms = 1100) {
      const to = solve(next), from = { ...V }, same = shot && shot.name === next.name; to.az = V.az + near(V.az, to.az); shot = next;
      if (same && next.name === 'play' && Math.abs(to.az - V.az) > 3) to.az = V.az - Math.PI; // pindah kursi lewat arah jarum jam
      const swing = Math.abs(to.az - from.az) > .4 && next.name === 'play';
      return tween(ms, k => { for (const n in to) V[n] = lerp(from[n], to[n], k); if (swing) V.pitch -= Math.sin(k * Math.PI) * .22; stir(60); }, EASE.sine);
    }
    function aim(t) {
      const drift = quiet || shot?.name === 'play' ? 0 : 1; lean.u += (lean.x - lean.u) * .06; lean.v += (lean.y - lean.v) * .06;
      const az = V.az + (Math.sin(t * .23) * .05 + lean.u * .09) * drift, p = V.pitch + (Math.sin(t * .31) * .012 + lean.v * .03) * drift;
      cam.position.set(V.tx + Math.sin(az) * Math.cos(p) * V.D, V.ty + Math.sin(p) * V.D, V.tz + Math.cos(az) * Math.cos(p) * V.D); cam.lookAt(V.tx, V.ty, V.tz);
      cam.fov = 2 * Math.atan(ch / 2 / V.f) * 180 / Math.PI; cam.aspect = cw / ch; cam.setViewOffset(cw, ch, cw / 2 - V.px, ch / 2 - V.py, cw, ch); cam.updateMatrixWorld();
      const sum = az * 7 + p * 11 + V.D * 13 + V.f + V.px * 17 + V.py * 19 + V.tx * 23 + V.tz * 29; if (sum !== seen) { seen = sum; rev++; } // nama dan tombol ikut pindah setelah kamera benar-benar berubah
      rig.rotation.y = shot?.name === 'win' ? az : V.az; const low = V.pitch < .72; hut.root.visible = low; motes.visible = low || !!rasa.kunang; hut.lamp.visible = !['home', 'judul', 'cermin', 'win'].includes(shot?.name); hut.roof.visible = cam.position.y < 2.2;
      for (const p of props.userData.big) { const hide = !low && p.position.x * Math.sin(az) + p.position.z * Math.cos(az) > .6; p.userData.k0 ??= p.scale.x; p.userData.k = lerp(p.userData.k ?? 1, hide ? .001 : 1, quiet ? 1 : .12); p.scale.setScalar(p.userData.k * p.userData.k0); p.visible = p.userData.k > .01; }
    }
    const spot = p => { const q = p.clone().project(cam); return { x: (q.x + 1) / 2 * cw, y: (1 - q.y) / 2 * ch }; };
    // pose 3D yang terlihat persis menempati kotak DOM (kartu di tanganku)
    function fromRect(r) {
      const b = canvas.getBoundingClientRect(), x = r.x - b.x + r.width / 2, y = r.y - b.y + r.height / 2, d = 2.1, dir = v3(x / cw * 2 - 1, 1 - y / ch * 2, .5).unproject(cam).sub(cam.position).normalize(), f = v3(0, 0, -1).applyQuaternion(cam.quaternion);
      return { p: cam.position.clone().addScaledVector(dir, d / dir.dot(f)), q: cam.quaternion.clone(), s: r.width * d / V.f };
    }
    const local = (p, q, s) => { pile.updateWorldMatrix(true, false); return { p: pile.localToWorld(p), q: pile.getWorldQuaternion(new T.Quaternion()).multiply(q), s }; };
    const topPose = (k, c) => local(v3(PX[k], GAP * (count[k] + .6), 0), k === 'stock' ? DOWN : UP.clone().multiply(euler(0, 0, tilt(c))), PILE);

    /* ---------- kartu bergerak ---------- */
    let focus = null, ganti = Promise.resolve(); const g3 = v3();
    const flyer = (front, pose) => { const m = cardMesh(front); if (pose) set(m, pose); world.add(m); return m; };
    const set = (m, p) => { m.position.copy(p.p); m.quaternion.copy(p.q); m.scale.setScalar(p.s); };
    function fly(m, to, ms = 420, h = .3, e = EASE.io) { const p0 = m.position.clone(), q0 = m.quaternion.clone(), s0 = m.scale.x; focus = m; return tween(ms, k => { m.position.lerpVectors(p0, to.p, k); m.position.y += 4 * h * k * (1 - k); m.quaternion.slerpQuaternions(q0, to.q, k); m.scale.setScalar(lerp(s0, to.s, k)); }, e); }
    function reach(f, p, ms = 220, side = 0) { const to = f.root.worldToLocal(p.clone()); to.y += .05; to.z -= .09; const from = f.hand[side].clone(); return tween(ms, k => f.hand[side].lerpVectors(from, to, k), EASE.sine); }
    function relax(f, ms = 260, side = 0) { const from = f.hand[side].clone(); return tween(ms, k => f.hand[side].lerpVectors(from, f.rest[side], k), EASE.sine); }
    const WAVE = v3(.45, 1.1, .34);
    async function greet(f) { mood(f, 'win', 1700); const from = f.hand[1].clone(); await tween(300, k => f.hand[1].lerpVectors(from, WAVE, k), EASE.out); await tween(820, k => { f.hand[1].copy(WAVE); f.hand[1].x += Math.sin(k * Math.PI * 5) * .085; }, k => k); await relax(f, 320, 1); }
    const letGo = f => { if (f.hold) { f.hand[0].copy(f.root.worldToLocal(f.hold.position.clone())); f.hold = null; } };
    function heapTo(k, n, c) { count[k] = n; if (k === 'stock') stock.count = Math.min(60, n); else { const seen = c && n > 0; dead.count = Math.min(60, Math.max(0, seen ? n - 1 : n)); top.visible = !!seen; face = c || null; if (seen) { top.geometry = C.geo(c); top.position.set(PX.open, GAP * (n - .5), 0); top.quaternion.copy(UP).multiply(euler(0, 0, tilt(c))); top.scale.setScalar(PILE); } } rev++; stir(80); }
    const alisZ = (m, s) => (m === 'bust' || m === 'oh' ? -.38 * s : m === 'marah' ? .5 * s : 0), alisY = m => (m === 'oh' ? .022 : m === 'win' ? .012 : m === 'marah' ? -.02 : 0);
    const mood = (f, name, ms = 1400) => { if (!f) return; f.mood = name; f.until = ms ? performance.now() + ms : Infinity; for (const k in f.mouth) f.mouth[k].visible = k === name; f.happy.visible = name === 'win'; f.eyes.visible = name !== 'win'; stir(300); };

    const api = {
      canvas, cam, folks, R, S,
      // siapa duduk di mana: [{ seat, look }], look = nomor avatar
      people(list, pop = true) {
        const p6 = list.some(p => p.seat >= 10); if (list.length && p6 !== panjang) { panjang = p6; alas(); seen = 0; if (dead3) R.shadowMap.needsUpdate = true; }
        duduk = list; tunggu(list.map(p => p.look), () => { if (duduk !== list) return; api.people(list, pop); if (meja) api.sync(meja); });
        const siapa = list.filter(p => W.siap(p.look)); for (const p of siapa) folk(p.look);
        for (const f of folks) { const p = siapa.find(q => q.look === f.i), was = f.on; f.on = !!p; if (p && f.seat !== p.seat) { sit(f, p.seat); if (was && panjang && pop && !quiet) tween(420, k => { f.size = Math.max(.001, k); }, EASE.back); } if (f.on === was) continue; const s0 = f.size, s1 = f.on ? 1 : 0; if (f.on) { f.root.visible = true; mood(f, 'win', 1100); } if (pop && !quiet) tween(f.on ? 520 : 200, k => { f.size = lerp(s0, s1, k); }, f.on ? EASE.back : EASE.out); else f.size = s1; }
        stir(900);
      },
      // samakan meja dengan keadaan permainan, tanpa animasi
      sync(isi) {
        const { stock: n, open, top: c, fans, turn, me, hot } = meja = isi;
        heapTo('stock', n); heapTo('open', open, c); for (const f of folks) if (f.on) { const x = fans.find(q => q.seat === f.seat); if (x) setFan(f, x.n, x.faces); }
        api.turn(turn, me); api.hot(hot || {}); api.piala(isi.piala ?? null, me); if (String(isi.dadu || '') !== mataDadu) api.dadu(isi.dadu || null);
      },
      turn(seat, me) {
        const on = seat != null && seat >= 0, to = on ? phi(seat) : beam.rotation.y, from = beam.rotation.y, z0 = beam.position.z, z1 = on ? ulur(seat) : z0, d = near(from, to), o0 = glow.material.opacity, o1 = on ? 1 : 0;
        beam.userData.seat = on ? seat : null; beam.userData.me = seat === me; tween(420, k => { beam.rotation.y = from + d * k; beam.position.z = lerp(z0, z1, k); glow.material.opacity = lerp(o0, o1, k); }, EASE.io);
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
        const all = []; for (const [a, b, n] of list) for (let i = 0; i < n; i++) { const m = flyer('back', tempat(a, i, n)); all.push(nap(i * 90).then(() => fly(m, tempat(b, i, n), 620, .42)).then(() => world.remove(m))); } await Promise.all(all); focus = null; stir(300);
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
        const f = at(seat); if (!f) return; mood(f, ['win', 'oh', 'marah', 'win'][k], 2200); if (quiet) return; f.gerak = k; f.mulai = performance.now(); stir(2300);
        if (k === 3 && !f.hold && !focus) await tween(1900, j => { const e = Math.min(1, j * 8, (1 - j) * 6), d = .05 + .13 * Math.abs(Math.sin(j * Math.PI * 6)); for (const h of [0, 1]) if (h || !focus) f.hand[h].lerpVectors(f.rest[h], g3.set((h ? 1 : -1) * d, .98, .58), e); }, x => x), f.hand[1].copy(f.rest[1]);
      },
      // Barang b melayang dari kursi ke kursi. Kursi null = pemain di layar ini, tempatnya diambil dari kotak wajahnya di DOM.
      async lempar(b, { from, to, dari, ke, kena }) {
        const f = from == null ? null : at(from), g = to == null ? null : at(to), m = barang[b].clone(), p0 = f ? f.root.localToWorld(v3(.42, .95, .35)) : fromRect(dari).p, p1 = g ? g.head.localToWorld(v3(0, .36, .26)) : fromRect(ke).p, kanan = v3(1, 0, 0).applyQuaternion(cam.quaternion), sisi = p1.clone().sub(p0).dot(kanan) < 0 ? -1 : 1, atas = b === 4 ? p1.clone().addScaledVector(kanan, -.3 * sisi).add(v3(0, .52, 0)) : p1;
        m.visible = true; m.position.copy(p0); world.add(m); if (f && !quiet) { const a = f.hand[1].clone(); tween(150, k => f.hand[1].lerpVectors(a, WAVE, k), EASE.out).then(() => relax(f, 380, 1)); }
        const hadap = () => { m.quaternion.copy(cam.quaternion); }; await tween(680, k => { m.position.lerpVectors(p0, atas, k); m.position.y += 1.5 * k * (1 - k); hadap(); if (b > 2) { m.rotateX(b === 3 ? .55 : .2); m.rotateZ(Math.sin(k * 9) * .22); } else m.rotateZ(k * (b === 1 ? 11 : 5)); m.scale.setScalar(Math.min(1.4, .5 + k * 4)); stir(60); }, x => x);
        if (b === 4) { tween(300, k => { hadap(); m.rotateX(.2); m.rotateZ(-sisi * 2.05 * k); m.children[0].scale.setScalar(1); }, EASE.out); siram(4, m, p1, sisi, kanan); await tween(270, () => stir(60)); }
        if (g) { g.sentak = b === 2 ? .35 : 1; mood(g, 'oh', 900); stir(1500); } kena?.();
        if (b === 3) { siram(3, m, p1, sisi, kanan); world.remove(m); if (g) await topi(g); if (g) mood(g, 'marah', 1300); return; }
        if (b === 4) await tween(520, () => stir(60));
        const arah = p0.clone().sub(p1).setY(0).normalize().multiplyScalar(.34); await tween(520, k => { m.position.copy(p1).addScaledVector(arah, k); m.position.y += .5 * k - 1.15 * k * k; hadap(); m.rotateZ(b === 4 ? -sisi * (2.05 + k * 2) : -k * 5); m.scale.setScalar(Math.max(.001, 1.4 * (1 - k * k))); stir(60); }, x => x); world.remove(m);
        if (g) mood(g, ['win', 'marah', 'win', 'marah', 'marah'][b], 1500);
      },
      hover(k, on) { rings[k].userData.up = on; stir(300); },
      view, spot, fromRect, mood: (seat, name, ms) => mood(at(seat), name, ms), nap,
      // tampilkan satu avatar dari depan; kalau baru berganti, ia menyapa
      mirror(look, rect, ms) {
        const tampil = () => { const was = at(0), f = folk(look); meja = null; api.people([{ seat: 0, look }]); setFan(f, 0); api.turn(null); if (was !== f) greet(f); };
        cermin = look; if (W.siap(look)) tampil(); else tunggu([look], () => { if (cermin === look && shot?.name === 'cermin') tampil(); });
        warna.set(BK.art.FOLK[look][1]); if (latar.userData.k < .05) latar.material.color.copy(warna); return view({ name: 'cermin', rect, seat: 0 }, ms);
      },
      moodAll(name, ms) { folks.forEach(f => f.on && mood(f, name, ms)); },
      tilt(x, y) { lean.x = x; lean.y = y; },
      rush(k) { rush = k; },
      rev: () => rev,
      // titik jangkar untuk nama dan tombol DOM
      anchors() { const o = { seats: {}, piles: {} }; for (const f of folks) if (f.on) { o.seats[f.seat] = { head: spot(crown(f, .3)), top: spot(crown(f, .72)), atas: spot(crown(f, f.puncak + .06)), chest: spot(f.home.clone().add(v3(0, .5, -.3).applyAxisAngle(Y, phi(f.seat)))) }; } pile.updateWorldMatrix(true, false); for (const k of ['stock', 'open']) { const y = GAP * count[k], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => spot(pile.localToWorld(v3(PX[k] + a * PILE / 2, y, b * PILE * .71)))); const xs = q.map(p => p.x), ys = q.map(p => p.y); o.piles[k] = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; } return o; },

      /* gerakan permainan. me = kartu milik pemain layar ini, rect = tempat kartunya di DOM */
      async take({ seat, from, c, me, rect, next, left, land }) {
        const f = me ? null : at(seat); if (!f && !rect) return heapTo(from, left ?? count[from] - 1, from === 'open' ? next : null);
        const m = flyer(from === 'open' ? c : (me && c) || 'back', topPose(from, c)); heapTo(from, left ?? count[from] - 1, from === 'open' ? next : null);
        if (f) { focus = m; await reach(f, m.position, 230); f.hold = m; m.userData.held = true; const n = f.cards.length; await fly(m, slotWorld(f, n, n + 1), 400, .22); letGo(f); world.remove(m); addCard(f, n); relax(f); }
        else { const p = topPose(from); p.p.y += .22; if (from === 'open') p.q = m.quaternion.clone(); await fly(m, p, 130, 0, EASE.out); await fly(m, fromRect(rect), 400, .1); land?.(); world.remove(m); }
        focus = null; stir(500);
      },
      async drop({ seat, c, me, rect, index }) {
        oyen.aksi('lihat', jam);
        const f = me ? null : at(seat), n = f ? f.cards.length : 0, i = f ? index ?? Math.floor(n / 2) : 0, m = flyer(c, f ? slotWorld(f, i, n) : fromRect(rect));
        if (f) { f.fan.remove(f.cards[i]); f.cards.splice(i, 1); await reach(f, m.position, 120); f.hold = m; }
        const to = topPose('open', c); await fly(m, to, 430, f ? .3 : .16, EASE.io); if (f) { letGo(f); relax(f); }
        world.remove(m); heapTo('open', count.open + 1, c); focus = null; oyen.aksi('lihat', jam); const y = pile.position.y; tween(170, k => { pile.position.y = y - Math.sin(k * Math.PI) * .008; }); stir(500);
      },
      async point({ seat, to }) { const f = at(seat), g = at(to); if (g) mood(g, 'oh', 1600); if (!f) return nap(120); const p = g ? g.root.localToWorld(v3(0, .95, .45)) : tepi(to, 1.05, .25); focus = g ? g.head : null; const q = headAt(f, .1).lerp(p, .55); q.y += .1; await reach(f, q, 260); await nap(420); relax(f, 240); focus = null; },
      async steal({ seat, me, to, toMe, rect, c, index, myRect, land }) { // seat mengambil kartu milik `to`
        const p = me ? null : at(seat), q = toMe ? null : at(to), n = q ? q.cards.length : 0, i = q ? clamp(index ?? 1, 0, n - 1) : 0, m = flyer((me || toMe) && c ? c : 'back', q ? slotWorld(q, i, n) : fromRect(myRect));
        if (q) mood(q, 'oh', 1900); if (p) mood(p, 'win', 1700); focus = m;
        const edge = tepi(to, .95, .16);
        if (p) { if (toMe) { await Promise.all([reach(p, edge, 300), fly(m, { p: edge, q: m.quaternion.clone(), s: FAN }, 320, .05)]); } else await reach(p, m.position, 280); p.hold = m; }
        if (q) { q.fan.remove(q.cards[i]); q.cards.splice(i, 1); stir(500); }
        if (p) { const k = p.cards.length; await fly(m, slotWorld(p, k, k + 1), 480, .3); letGo(p); addCard(p, k); relax(p); } else { const up = { p: m.position.clone().add(v3(0, .25, 0)), q: m.quaternion.clone(), s: FAN * 1.15 }; await fly(m, up, 180, 0, EASE.out); await fly(m, fromRect(rect), 440, .12); land?.(); }
        world.remove(m); focus = null;
      },
      async peek({ seat, to, me }) { const p = me ? null : at(seat), q = at(to); if (q) mood(q, 'oh', 1200); if (p) { const g = q ? slotWorld(q, 1, q.cards.length).p : tepi(to, .95, .16); await reach(p, g, 280); await nap(260); await relax(p, 260); } },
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
        for (let r = 0; r < 4; r++) for (const s of order) { const f = s === me ? null : at(s), m = flyer((!f && faces && faces[r]) || 'back', topPose('stock')); heapTo('stock', count.stock - 1); done?.(r, s, 'go'); all.push(f ? fly(m, slotWorld(f, r, r + 1), 330, .3).then(() => { world.remove(m); if (f.cards.length < 4) addCard(f); }) : fly(m, fromRect(rects[r]), 360, .2).then(() => { world.remove(m); done?.(r, s, 'in'); })); await nap(72); }
        await Promise.all(all); focus = null;
      },
      async cheer(seat, rect, pas) { const f = at(seat); pesta = !!pas; api.piala(null); api.turn(null); folks.forEach(g => { if (g.on) { mood(g, g === f ? 'win' : 'bust', 0); g.dance = g === f ? 1 : 0; } }); if (!f) return; if (rect) view({ name: 'win', rect, seat }, 1000); if (!quiet) { bits.t = 0; bits.at.copy(f.home); bits.m.visible = true; } stir(900); await nap(900); },
      calmDown() { pesta = false; folks.forEach(f => { f.dance = f.riang = 0; mood(f, 'idle', 0); f.hand.forEach((h, i) => h.copy(f.rest[i])); f.reveal = false; }); bits.m.visible = false; bits.t = -1; },
      calm(b) { quiet = b; if (b) flush(); stir(300); wake(); },
      size() { const b = canvas.getBoundingClientRect(); if (!b.width) return; cw = b.width; ch = b.height; R.setPixelRatio(efek.ukur(cw, ch, dpr)); R.setSize(cw, ch, false); if (shot) Object.assign(V, solve(shot), { az: V.az }); rev++; stir(200); wake(); },
      again() { if (shot) Object.assign(V, solve(shot)); rev++; stir(100); },
      stop() { dead3 = true; flush(); cancelAnimationFrame(raf); raf = 0; }, start() { dead3 = false; api.size(); wake(); if (!mulai) { mulai = true; cadangan(); } },
      grafis(m, tetap) { opt.fixed = tetap; efek.mutu = m; calmed = false; tried = null; gaps = []; dpr = Math.min(root.devicePixelRatio || 1, m ? 1.75 : 1.25); shade(true); api.size(); }, // pilihan di Setelan
      stats: () => ({ mutu: efek.mutu, dpr, med, shadows: R.shadowMap.enabled, calls: R.info.render.calls, tris: R.info.render.triangles }),
      async load(list) { await C.load(list); born = performance.now() + 1500; stir(100); }, DECK: C.DECK, // kelancaran baru dinilai setelah semua gambar masuk
      // Pemotret wajah dengan cahaya studio. Dipakai oleh alat/wajah.js untuk membuat wajah-*.webp, bukan saat bermain.
      async portraits(px, list, moods = ['idle', 'win', 'bust', 'oh', 'marah']) {
        const c2 = new T.PerspectiveCamera(14, 1, .1, 20), out = [], bg = S.background, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = px;
        const was = key.position.clone();
        key.position.set(-2.7, 45, 4.9); key.target.position.set(0, 41, .2); rig.add(key.target);
        R.setPixelRatio(1); R.setSize(px, px, false); R.setClearColor(0, 0); S.background = null; rig.rotation.y = 0;
        for (const f of list.map(folk)) {
          const o = { p: f.root.position.clone(), r: f.root.rotation.y, v: f.root.visible, s: f.root.scale.x }, row = {}; f.fan.visible = false; f.root.position.set(0, 40, 0); f.root.rotation.y = 0; f.root.scale.setScalar(1); f.root.visible = true;
          f.hand.forEach((h, i) => h.set((i ? 1 : -1) * .42, .1, .3)); for (const a of [0, 1]) reachArm(f.arms[a], f.hand[a]); f.head.rotation.set(0, 0, 0); f.brows.forEach(b => { b.position.y = b.userData.y; });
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
    function live(f, t, dt) {
      const i = f.i, show = f.on || f.size > .02; if (f.until < now) mood(f, 'idle', 0);
      const mine = shot?.name !== 'win' && (panjang ? f.seat === 10 : Math.abs(near(V.az, phi(f.seat))) < .62); f.root.visible = show && !mine && (shot?.name !== 'win' || !!f.dance); if (!f.root.visible) return;
      f.root.scale.setScalar(Math.max(.001, f.size)); const slow = 1 - Math.exp(-dt * 7);
      f.torso.scale.set(1, 1 + Math.sin(t * 1.7 + i * 1.9) * .011, 1);
      // tatapan: ikuti kartu yang bergerak, kalau sepi lirik kamera, tumpukan, atau tetangga
      if (focus) focus.getWorldPosition(g1); else { if (t > f.glance) { f.glance = t + 1.6 + (Math.sin(t * 91 + i * 13) + 1) * 1.7; const k = Math.floor((Math.sin(t * 57 + i * 7) + 1) * 2.5); f.eye.copy([cam.position, v3(0, .1, 0), (folks.find(g => g.on && g !== f) || f).home.clone().setY(.4), cam.position, f.home.clone().multiplyScalar(.55).setY(.15)][k]); } g1.copy(f.eye); if (shot?.name === 'win' && f.dance) g1.copy(cam.position); }
      if (shot?.name === 'cermin') g1.lerp(cam.position, .88); else if (shot?.name === 'play') g1.lerp(cam.position, focus ? .18 : .4); f.look.lerp(g1, slow); g2.copy(f.look); f.root.worldToLocal(g2).sub(f.head.position); const yaw = clamp(Math.atan2(g2.x, g2.z), -.95, .95), pit = clamp(-Math.atan2(g2.y - .36, Math.hypot(g2.x, g2.z)), -.62, .34);
      f.riang += ((f.dance ? 1 : 0) - f.riang) * slow; const toleh = Math.sin(t * 3.3) * f.riang; // selebrasi: menoleh ke kanan dan ke kiri
      f.head.rotation.set(pit * .8 + (f.mood === 'bust' ? .22 : 0), yaw + toleh * .42, Math.sin(t * .9 + i) * .02 - toleh * .06 + (f.mood === 'bust' ? .08 : 0), 'YXZ');
      if (f.gerak >= 0) { const u = (now - f.mulai) / 2000; if (u >= 1) f.gerak = -1; else { const e = Math.min(1, u * 7, (1 - u) * 4), s = u * 2; if (f.gerak === 0) f.head.rotation.x += (Math.sin(s * 21) * .075 - .1) * e; else if (f.gerak === 1) f.head.rotation.x -= .24 * e; else if (f.gerak === 2) { f.head.rotation.y += Math.sin(s * 23) * .08 * e; f.head.rotation.x += .12 * e; } else f.head.rotation.z += Math.sin(s * 9) * .07 * e; } } // reaksi: tertawa, kaget, marah, tepuk tangan
      if (f.sentak > .01) { f.sentak *= Math.exp(-dt * 4.5); f.head.rotation.x -= f.sentak * .42; f.head.rotation.z += Math.sin(t * 26) * f.sentak * .1; } // terkena lemparan
      f.blink -= dt; if (f.blink < -.11) f.blink = 1.8 + (Math.sin(t * 31 + i * 5) + 1) * 1.8; f.eyes.scale.set(1, f.blink < 0 ? .12 : f.mood === 'oh' ? 1.28 : 1, 1);
      for (const b of f.brows) { const s = b.userData.s, m = f.mood; b.position.y += (b.userData.y + alisY(m) - b.position.y) * slow; b.rotation.z += (alisZ(m, s) - b.rotation.z) * slow; }
      if (f.dance) { f.hand[0].lerp(f.rest[0], slow); f.hand[1].lerp(f.rest[1], slow); } // menang: badan dan tangan diam, hanya kepalanya yang menoleh
      const rel = near(phi(f.seat), V.az), yw = shot?.name === 'play' && Math.abs(rel) < 2.4 ? clamp(rel, -1, 1) * .5 : 0; f.yaw += (yw - f.yaw) * slow; f.fan.rotation.y = f.yaw; f.fan.visible = !f.dance;
      const sp = 1 - Math.exp(-dt * 13), n = f.cards.length; f.cards.forEach((m, k) => { const s = slot(f, k, n); m.position.lerp(s.p, sp); m.quaternion.slerp(s.q, sp); });
      if (f.hold) { g2.copy(f.hold.position); f.root.worldToLocal(g2); g2.y -= .02; g2.z -= .1; f.hand[0].copy(g2); }
      reachArm(f.arms[0], f.hand[0]); reachArm(f.arms[1], f.hand[1]);
    }
    let jam = 0; const mx = new T.Matrix4(), mp = v3(), mq = new T.Quaternion(), me2 = new T.Euler(), one = v3(1, 1, 1);
    function animate(t, dt) {
      jam = t;
      aim(t); pile.rotation.y += near(pile.rotation.y, shot?.name === 'win' ? pile.rotation.y : V.az); for (const f of folks) live(f, t, dt);
      const w = .5 + .5 * Math.sin(t * 4.2); for (const k of ['stock', 'open']) { const r = rings[k], on = r.userData.on; r.material.opacity += ((on ? .72 + .28 * w : 0) - r.material.opacity) * Math.min(1, dt * 10); r.visible = r.material.opacity > .01; r.position.y = GAP * (count[k] + .8) + (on ? w * .01 : 0); const s = 1 + (r.userData.up ? .05 : 0); r.scale.set(s, 1, s); }
      const s = beam.userData.seat, f = s != null ? at(s) : null; mark.visible = !!f && f.root.visible && shot?.name === 'play'; if (mark.visible) { mark.position.copy(headAt(f, f.puncak + .15 + Math.sin(t * 3.4) * .03)); }
      pins.forEach((m, i) => { const f = at(aimed[i]); m.visible = !!f && f.root.visible; if (m.visible) { m.position.copy(headAt(f, f.puncak + .13 + Math.abs(Math.sin(t * 5 + i)) * .08)); m.scale.setScalar(.25); } });
      for (const p of puffs) { const u = p.userData, k = (t * .22 + u.k) % 1; p.position.set(u.x + Math.sin(t * .9 + u.k * 9 + k * 4) * .04 * (1 + k), .02 + u.y + k * .36, u.z + Math.cos(t * .7 + u.k * 5) * .02); p.scale.setScalar(.06 + k * .2); p.material.opacity = Math.sin(k * Math.PI) * .24; p.visible = u.ada && !quiet; }
      { const u = latar.userData; u.k += ((shot?.name === 'cermin' ? 1 : 0) - u.k) * (quiet ? 1 : 1 - Math.exp(-dt * 7)); latar.visible = u.k > .01; if (latar.visible) { latar.material.color.lerp(warna, quiet ? 1 : 1 - Math.exp(-dt * 8)); latar.position.set(0, .45, SEAT + .9); latar.quaternion.copy(cam.quaternion); latar.scale.setScalar(u.k * 8); } }
      const star = shot?.name === 'win' && folks.find(f => f.dance), ro = rays.material; ro.opacity += ((star ? (rasa.sinar ? .3 : .7) : 0) - ro.opacity) * Math.min(1, dt * 4 + (quiet ? 1 : 0)); rays.visible = ro.opacity > .01; if (star) { mp.copy(star.home).setY(.42); rays.position.copy(mp).sub(cam.position).setLength(mp.distanceTo(cam.position) + 1.7).add(cam.position); rays.quaternion.copy(cam.quaternion).multiply(mq.setFromEuler(me2.set(0, 0, t * .16))); }
      for (const o of hut.tepian.children) if (o.userData.ombak !== undefined) o.position.z = Math.sin(t * .8 - o.userData.ombak * .7) * .13; // ombak datang dan pergi
      { const jauh = hut.root.visible, boleh = !quiet && R.shadowMap.enabled; hut.hias.jalan(t, jauh, boleh); for (const o of hut.angin) { const k = quiet ? 0 : (Math.sin(t * 1.15 - o.userData.angin * .9) * .5 + Math.sin(t * .47) * .5 + .35) * .2; o.matrix.set(1, k, 0, 0, 0, 1, 0, FLOOR + .02, 0, k * .25, 1, 0, 0, 0, 0, 1); o.matrixWorldNeedsUpdate = true; } } // HP yang kewalahan (bayangannya sudah dimatikan) tidak menggambar hiasan bergerak
      if (props.userData.api) { const o = props.userData.api, a = Math.sin(t * 7.3) * .5 + Math.sin(t * 11.9 + 1) * .3 + Math.sin(t * 3.1) * .4; o.children[0].rotation.set(a * .1, 0, a * .16); o.children[0].scale.set(1 + a * .05, 1 + a * .13, 1 + a * .05); o.children[1].material.opacity = .72 + a * .1; o.children[2].material.opacity = .4 + a * .06; } // api lilin
      { const k = pesta && shot?.name === 'win' ? 1 : 0; if (terang !== k) { const n = quiet || Math.abs(k - terang) < .004 || terang < 0 ? k : terang + (k - terang) * Math.min(1, dt * 3.5); terang = n; for (const o of lentera) o.userData.terang(n); hut.halo.scale.setScalar(1.1 + n * 1.5); hut.halo.material.opacity = Math.min(1, rasa.halo[1] + n * .45); if (hut.untai) hut.untai.material.color.setScalar(1 + n * .5); hemi.intensity = rasa.hemi[2] * (1 + n * .1); } }
      motes.rotation.y = t * .02; motes.position.y = Math.sin(t * .2) * .1;
      if (oyen.hidup(t, dt, focus ? focus.getWorldPosition(mp) : null, quiet)) busyTo = Math.max(busyTo, now + 60);
      const hk = hero.userData.k = lerp(hero.userData.k ?? 0, shot?.name === 'home' ? 1 : 0, quiet ? 1 : 1 - Math.exp(-dt * 9)); hero.visible = hk > .02; hero.scale.setScalar(Math.max(.01, hk)); hero.position.y = -.5 + Math.sin(t * 1.1) * .012; hero.rotation.z = Math.sin(t * .7) * .015; hut.lamp.rotation.z = Math.sin(t * .8) * .02;
      if (bits.t >= 0) { bits.t += dt; for (let i = 0; i < 130; i++) { const a = i * 2.4, v = 1.1 + (i * .618 % 1) * 1.5, b = Math.max(0, bits.t - (i % 9) * .03), y = Math.max(FLOOR + .02, .3 + (2.6 + (i * .37 % 1) * 1.7) * b - 2.1 * b * b); mp.set(bits.at.x * .8 + Math.cos(a) * v * Math.min(b, 1.6) * .75, y, bits.at.z * .8 + Math.sin(a) * v * Math.min(b, 1.6) * .75); const sp = y > FLOOR + .03 ? b * 7 + i : i; bits.m.setMatrixAt(i, mx.compose(mp, mq.setFromEuler(me2.set(sp, sp * .7, i)), one)); } bits.m.instanceMatrix.needsUpdate = true; if (bits.t > 7) bits.t = -1; }
    }

    /* ---------- putaran gambar: penuh saat ada gerak, hemat saat sepi ---------- */
    R.info.autoReset = false; const gambar = (hemat = false) => { R.info.reset(); efek.render(S, cam, [tanah, pile, hero, ...hut.air || [], ...(small || panjang ? folks.map(f => f.root) : [])], quiet ? 0 : jam, hemat); }; // yang disembunyikan dari cermin: lantainya sendiri dan kartu di tangan
    let raf = 0, last = 0, tick = 0, idle = 40, dpr = Math.min(root.devicePixelRatio || 1, 1.75), born = Infinity, med = 0, gaps = [], prev = 0;
    // Galat di satu bingkai tidak boleh menggantung permainan yang menunggu animasinya: serahkan ke meja 2D.
    function frame(n) { raf = requestAnimationFrame(frame); try { paint(n); } catch (e) { console.warn(e); opt.onLost?.(); } }
    function paint(n) {
      now = n; const busy = jobs.size || now < busyTo || bits.t >= 0 || folks.some(f => f.dance);
      if (busy && prev && n > born) { const g = n - prev; gaps.push(Math.min(g, 400)); if (gaps.length >= (g > 200 ? 5 : g > 100 ? 12 : 36)) judge(); }
      prev = busy ? n : 0; // makin lambat perangkatnya, makin cepat dinilai
      if (!busy) { if (quiet) { if (last) { cancelAnimationFrame(raf); raf = 0; last = 0; return; } } else if (n - last < idle) return; }
      if (last) laju += (clamp(n - last, 8, 250) - laju) * .2; const dt = clamp(last ? (n - last) / 1000 : .016, 0, .05); last = n; // tidak pernah negatif, juga setelah tab kembali aktif
      for (const j of [...jobs]) { const k = clamp((performance.now() - j.t) / j.ms, 0, 1); j.f(j.e(k)); if (k >= 1) { jobs.delete(j); j.ok(); } }
      animate(quiet ? 1.2 : n / 1000, dt); if (R.shadowMap.enabled && (busy || tick++ % 5 === 0)) R.shadowMap.needsUpdate = true;
      gambar(!busy && tick % 2 === 1); opt.onFrame?.(); // sepi: gambar cermin cukup diperbarui selang-seling
    }
    wake = () => { if (!raf && !dead3) { prev = 0; raf = requestAnimationFrame(frame); } };
    let tried = null, calmed = false, awful = 0; const shade = b => { R.shadowMap.enabled = key.castShadow = b; };
    function judge() { // turunkan kualitas kalau HP kewalahan
      gaps.sort((a, b) => a - b); med = gaps[gaps.length >> 1]; gaps = []; prev = 0; if (opt.fixed || calmed) return;
      if (tried && med > tried.med * .88 && med < 45) { dpr = tried.dpr; efek.mutu = tried.mutu; opt.onMutu?.(efek.mutu); shade(tried.shade); calmed = true; return api.size(); } // tidak membantu: layarnya memang dibatasi, misalnya mode hemat daya
      awful = med > 200 && !efek.mutu ? awful + 1 : 0; if (awful > 1) return opt.onSlow?.(med);
      if (med <= 25) return; tried = { med, dpr, mutu: efek.mutu, shade: R.shadowMap.enabled };
      if (med > 90 && efek.mutu) { efek.mutu = 0; dpr = Math.min(dpr, 1); } // jauh dari lancar: langsung ke versi hemat, sebelum menyerah ke meja 2D
      else if (dpr > 1.3) dpr = 1.25; else if (efek.mutu > 1) efek.mutu = med > 45 ? 0 : 1; else if (efek.mutu && med > 32) efek.mutu = 0; else if (dpr > 1) dpr = 1; else if (R.shadowMap.enabled) shade(false); else if (dpr > .8) dpr = .75; else if (med > 65) return opt.onSlow?.(med); else { calmed = true; return; }
      if (efek.mutu !== tried.mutu) opt.onMutu?.(efek.mutu); api.size();
    }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); opt.onLost?.(); });
    await C.load(['back', 'blank', 'AS', 'KS', 'QS', 'JS']);
    // siapkan shader dan tekstur di belakang layar, sedikit demi sedikit, sebelum gambar pertama
    hero.visible = rays.visible = bits.m.visible = jar.visible = mark.visible = true; folks.forEach(f => { f.root.visible = true; }); await rest();
    R.setRenderTarget(efek.utama); const pesan = R.compileAsync(S, cam); R.setRenderTarget(null); try { await pesan; } catch { /* browser lama: shader disiapkan saat gambar pertama */ }
    const seenT = new Set(); S.traverse(o => { const m = o.material; if (m && m.map) seenT.add(m.map); }); for (const t of seenT) { R.initTexture(t); await done(); }
    { // gambar tiap benda sekali di kanvas mungil: bentuknya terkirim ke GPU satu per satu, bukan sekaligus di bingkai pertama
      const parts = [...world.children, ...hut.root.children, ...rig.children.filter(o => !o.isLight && o !== hut.root)], was = parts.map(o => o.visible), culled = []; R.setPixelRatio(1); R.setSize(48, 48, false); efek.ukur(48, 48, 1); S.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
      for (const o of parts) { for (const q of parts) q.visible = q === o; R.setRenderTarget(efek.utama); R.render(S, cam); R.setRenderTarget(null); await done(); }
      parts.forEach((o, i) => { o.visible = was[i]; }); R.shadowMap.needsUpdate = true; gambar(); await done(); for (const o of culled) o.frustumCulled = true;
    }
    rays.visible = bits.m.visible = jar.visible = mark.visible = false; folks.forEach(f => { f.root.visible = false; });
    return api;
  }
  BK.scene = make;
})(self);
