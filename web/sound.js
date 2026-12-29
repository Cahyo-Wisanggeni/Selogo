// Suara SELOGO: efek, musik, dan suasana dari web/suara, dibuat oleh alat/suara. Kalau rekamannya gagal dimuat (server lama, tanpa internet), dipakai cadangan yang disintesis di browser: KIT di bawah dan musik.js.
// Jalur: efek -> bus efek, musik dan suasana (musik.js) -> bus musik, semuanya -> limiter -> peredam -> speaker. Slider dikuadratkan supaya terasa merata.
(function (root) {
  const BK = root.BK = root.BK || {};
  let ctx, out, last, tutup, fx, fxR, tune, redup, gema, alam, hiss, M = null, P = null, latar = 0, lagu = 0, tunda = 0, sisi = 0, vol = { fx: .75, music: .45 }, level = 0, want = false, timer = 0, next = 0, step = 0;
  const curve = v => v * v;
  const safe = f => (...a) => { try { return f(...a); } catch { /* suara yang gagal tidak boleh menghalangi permainan */ } };
  function rakit(c) { // semua jalur suara; dipakai juga oleh alat uji lewat OfflineAudioContext
    ctx = c; out = ctx.createDynamicsCompressor(); out.threshold.value = -7; out.knee.value = 9; out.ratio.value = 12; out.attack.value = .004; out.release.value = .26; last = ctx.createGain(); last.gain.value = .72; tutup = ctx.createBiquadFilter(); tutup.type = 'lowpass'; tutup.frequency.value = 20000; tutup.Q.value = .5; out.connect(tutup).connect(last).connect(ctx.destination); // sisakan ruang supaya tidak pecah; tutup: telinga berdengung saat kena lempar
    fx = ctx.createGain(); fxR = ctx.createGain(); fxR.connect(out); const lembut = ctx.createBiquadFilter(), bersih = ctx.createBiquadFilter(); lembut.type = 'highshelf'; lembut.frequency.value = 4300; lembut.gain.value = -5; bersih.type = 'highpass'; bersih.frequency.value = 38; fx.connect(lembut).connect(bersih).connect(out); // ujung tajamnya dihaluskan, gemuruh yang tak terdengar dibuang
    tune = ctx.createGain(); redup = ctx.createGain(); tune.connect(redup).connect(out); alam = ctx.createGain(); alam.connect(redup); aturKeras(0);
    const sr = ctx.sampleRate; hiss = ctx.createBuffer(1, sr, sr); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = Math.floor(sr * 1.9), ir = ctx.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += (Math.random() * 2 - 1 - y) * (.6 - .5 * u); x[i] = i < sr * .012 ? 0 : y * (1 - u) ** 2.8 * Math.min(1, (i / sr - .012) / .025); } } // gaung ruang besar, makin lama makin gelap
    gema = ctx.createGain(); const ruang = ctx.createConvolver(), balik = ctx.createGain(); ruang.buffer = ir; balik.gain.value = .5; gema.connect(fx); gema.connect(ruang).connect(balik).connect(fx);
    M = P = T = A = null; if (R.gagal) cadangan(); else if (!R.ada) muat();
  }
  // Keras tiap jalur. Slider bawaannya 75 untuk efek dan 45 untuk musik; di situ musik kira-kira 13 dB di bawah tanda giliran dan 8 dB di bawah kartu yang ditaruh.
  const aturKeras = (lembut = .05) => { const s = document.hidden, a = [[fx, curve(vol.fx) * 1.1], [fxR, curve(vol.fx) * 1.85], [tune, s ? 0 : curve(vol.music) * (R.ada ? 1.75 : 1.6)], [alam, s ? 0 : curve(vol.fx) * (R.ada ? .45 : .5)]]; for (const [n, v] of a) if (lembut) n.gain.setTargetAtTime(v, ctx.currentTime, lembut); else n.gain.value = v; };

  /* ---------- rekaman dari web/suara ---------- */
  const versi = root.SELOGO_SERVER ? '?v=' + root.SELOGO_SERVER : '', ambil = (n, jenis) => fetch('suara/' + n + versi).then(r => { if (!r.ok) throw Error(n); return r[jenis](); });
  const R = { ada: false, gagal: false, daftar: null, efek: [], simpan: new Map() }, awal = Promise.all([ambil('daftar.json', 'json'), ambil('efek-satu.aac', 'arrayBuffer'), ambil('efek-dua.aac', 'arrayBuffer')]); awal.catch(() => {}); // efeknya diunduh sejak halaman dibuka
  let pengurai = null; const urai = b => new Promise((ok, no) => { // di HP rekamannya dibuka pada 32 kHz: sepertiga lebih hemat memori, dan bedanya tidak terdengar
    if (!pengurai) { pengurai = ctx; if (root.matchMedia?.('(pointer: coarse)').matches) try { pengurai = new OfflineAudioContext(2, 1, 32000); } catch { /* browser lama hanya mau laju yang umum */ } } pengurai.decodeAudioData(b, ok, no)?.catch?.(no); });
  // Hasil kompresi bergeser beberapa milidetik, dan besarnya beda di tiap browser. Letupan kecil di awal rekaman menunjukkan pergeseran itu.
  const geserAwal = (b, tanda) => { const x = b.getChannelData(0), n = Math.min(x.length, b.sampleRate * .28); for (let i = 0; i < n; i++) if (Math.abs(x[i]) > .3) return i / b.sampleRate - tanda; return 0; };
  async function muat() {
    try { const [d, ...b] = await awal, e = await Promise.all(b.map(x => urai(x.slice(0)))); R.efek = e.map(buf => ({ buf, geser: geserAwal(buf, d.tanda) })); R.daftar = d; R.ada = true; aturKeras(); if (want) roll(); } catch { cadangan(); }
  }
  function cadangan() { R.gagal = true; M = BK.musik?.buat({ ctx, hiss, keluar: tune, alam }) || null; pesan(); if (want) roll(); }
  function rekam(nama) { // lagu dan suasana diunduh saat dibutuhkan; yang lama dilupakan supaya hemat memori
    if (!R.simpan.has(nama)) { const p = ambil(nama + '.aac', 'arrayBuffer').then(urai); p.catch(() => R.simpan.delete(nama)); R.simpan.set(nama, p); } return R.simpan.get(nama);
  }

  const MENURUT = new Set('tik henti huruf lempar kena pantul muncul detik detak klakson ember ayam meong lampu dengung'.split(' ')); // variannya dipilih oleh tingkat, yang lain diacak
  const GOYANG = { kuah: .05, basah: .06, draw: .05, deal: .06, drop: .05, flip: .05, sorot: .1, lempar: .05, kena: .05, pantul: .1, tampar: .05, ember: .05, tawa: .06, kaget: .05, marah: .05, tepuk: .03, ayam: .06, meong: .07, per: .05, meriam: .05, kembang: .06, ledak: .04 }; // sedikit beda tiap kali; yang bernada tidak digeser
  const MENGALAH = { giliran: [1.5, .3], ingat: [1.1, .45], incar: [1.3, .35], skill: [1.1, .45], ace: [1.9, .3], dadu: [1.1, .5], cocok: [1, .5], habis: [1.1, .4], ledak: [1.6, .2], undi: [5.2, .2], terpilih: [1, .45], buka: [3.4, .01], win: [6.2, .01], juara: [4.2, .02], end: [1.9, .12] }; // [detik, sisa kerasnya musik]
  const JEDALAGU = { win: 6.19, juara: 4.11, end: 2.7 }, terakhir = {}; // lagu kemenangan masuk tepat di ketukan setelah fanfarenya
  function putarRekaman(k, x = 0, pan = 0, kuat = 1, tunda = 0) {
    const V = R.daftar.efek[k]; if (!V) return; let i = 0;
    if (k === 'detik') i = Math.max(0, Math.min(4, x - 1)); else if (MENURUT.has(k)) { if (k === 'dengung' && x > 1) return; i = Math.min(V.length - 1, x | 0); } else if (V.length > 1) { i = Math.floor(Math.random() * (V.length - 1)); if (i >= (terakhir[k] ?? V.length)) i++; terakhir[k] = i; } // varian yang sama tidak pernah berturut-turut
    const [b, dari, lama] = V[i], s = R.efek[b], t = ctx.currentTime + .004 + tunda, n = ctx.createBufferSource(), g = ctx.createGain(); let laju = 1 + (Math.random() * 2 - 1) * (GOYANG[k] || 0), p = kuat ?? 1;
    if (k === 'genderang') { p = .35 + .65 * x; laju = .9 + .35 * x; } else if (k === 'pantul') p = .3 + .9 * p; if (GOYANG[k]) p *= .9 + Math.random() * .2;
    n.buffer = s.buf; n.playbackRate.value = laju; g.gain.value = p; n.connect(g); let u = g; if (pan && ctx.createStereoPanner) { u = ctx.createStereoPanner(); u.pan.value = Math.max(-1, Math.min(1, pan)) * .85; g.connect(u); } u.connect(fxR); n.start(t, Math.max(0, dari + s.geser), lama + .02);
    const d = k === 'lampu' && !x ? [3.3, .12] : MENGALAH[k]; if (d) senyap(t, ...d); return () => { g.gain.setTargetAtTime(0, ctx.currentTime, .03); };
  }

  /* ---------- lagu dan suasana: berputar tanpa sambungan; lapisan ketuknya naik saat permainan memanas ---------- */
  let T = null, A = null, urutT = 0, urutA = 0, mulaiPada = 0; const LAPIS = [[.32, 0], [.85, 0], [1, 1]]; // [ketukan, ketegangan] untuk lobi, bermain, dan tumpukan hampir habis
  const bus = ke => { const g = ctx.createGain(); g.connect(ke); return g; }, lingkar = (b, dari, lama, ke, t) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = dari; s.loopEnd = dari + lama; s.connect(ke); s.start(t, dari); return s; };
  const tutupLagu = (x, t, pudar) => { if (!x) return; x.bus.gain.setTargetAtTime(0, t, pudar / 3); for (const s of x.sumber) s.stop(t + pudar * 2); setTimeout(() => x.bus.disconnect(), (t - ctx.currentTime + pudar * 2 + .5) * 1000); };
  const aturLapis = (x, tahan) => { if (x) [x.ketuk, x.tegang].forEach((g, i) => g?.gain.setTargetAtTime(LAPIS[level][i], ctx.currentTime, tahan)); };
  async function pasangLagu() {
    const i = lagu; if (T?.i === i) { urutT++; return aturLapis(T, .7); } const L = R.daftar.lagu[i], my = ++urutT, menang = i === BK.sound.KEMENANGAN;
    let b; try { b = await Promise.all((L.tegang ? [L.nama, L.nama + '-ketuk'] : [L.nama]).map(rekam)); } catch { return; } if (my !== urutT || !want) return;
    const t = Math.max(ctx.currentTime + .05, mulaiPada), d = R.daftar.depan, utama = bus(tune), x = { i, bus: utama, sumber: [lingkar(b[0], d, L.lama, utama, t)] }; tutupLagu(T, t, menang ? .12 : 1.2);
    if (L.tegang) { x.ketuk = bus(utama); x.tegang = bus(utama); [x.ketuk, x.tegang].forEach((g, j) => { g.gain.value = LAPIS[level][j]; }); x.sumber.push(lingkar(b[1], d, L.lama, x.ketuk, t), lingkar(b[1], L.tegang[0], L.lama * 4 / L.birama, x.tegang, t)); }
    if (menang) { redup.gain.cancelScheduledValues(t - .02); redup.gain.setValueAtTime(1, t); utama.gain.setValueAtTime(2.6, t); utama.gain.setTargetAtTime(1.7, t + 2, 3); } else { utama.gain.setValueAtTime(0, t); utama.gain.setTargetAtTime(1, t, .5); } // lagu kemenangan masuk hampir sekeras fanfarenya, lalu surut pelan-pelan
    T = x;
    const pakai = new Set([L.nama, L.nama + '-ketuk', R.daftar.alam[latar].nama, 'menang']); for (const n of R.simpan.keys()) if (!pakai.has(n)) R.simpan.delete(n); if (!menang && level) rekam('menang').catch(() => {}); // disiapkan lebih dulu supaya tidak terlambat
  }
  async function pasangSuasana() {
    const i = latar; if (A?.i === i) return; const L = R.daftar.alam[i], my = ++urutA; let b; try { b = await rekam(L.nama); } catch { return; } if (my !== urutA || !want) return;
    const t = ctx.currentTime + .05, utama = bus(alam), arah = ctx.createStereoPanner?.() || ctx.createGain(); arah.connect(utama); utama.gain.setValueAtTime(0, t); utama.gain.setTargetAtTime(1, t, .8); tutupLagu(A, t, 1.6); A = { i, bus: utama, arah, sumber: [lingkar(b, R.daftar.depan, L.lama, arah, t)] };
  }
  function wake() { // browser hanya mengizinkan suara setelah ada sentuhan
    if (!ctx) { const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; rakit(new AC()); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (want) roll();
  }
  /* ---------- alat ---------- */
  const env = (bus, t, peak, len, a = .006) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(bus); return g; };
  function note(bus, f, t, len, peak, type = 'triangle', f2) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len * .8); o.connect(env(bus, t, peak, len)); o.start(t); o.stop(t + len + .03); return o; }
  function noise(bus, f, t, len, peak, q = .8, type = 'bandpass', f2) { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = hiss; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; n.connect(b).connect(env(bus, t, peak, len)); n.start(t, Math.random() * .2, len + .05); }
  const wobble = () => .94 + Math.random() * .12; // sedikit beda tiap kali supaya tidak seperti mesin
  const wood = (t, f, p) => { note(fx, f * wobble(), t, .12, p, 'sine', f * .82); note(fx, f * 2.7, t, .05, p * .4, 'triangle'); noise(fx, f * 3, t, .025, p * .5, 1.5); }; // kentongan

  const kertas = (t, p, n = 6, len = .09, f = 4200) => { for (let i = 0; i < n; i++) noise(fx, f * (.7 + Math.random() * .7), t + len * (i / n) ** 1.3 + Math.random() * .006, .018 + Math.random() * .016, p * (.5 + Math.random() * .5), 1.1); }; // serat kartu yang bergesek
  const jepret = (t, p) => { noise(fx, 2900 * wobble(), t, .018, p, 2.2); noise(fx, 1100 * wobble(), t + .004, .035, p * .7, 1.6); note(fx, 240 * wobble(), t, .05, p * .4, 'sine', 150); }; // kartu menyentuh meja
  const becek = (t, p) => { for (let i = 0; i < 5; i++) noise(gema, 700 + Math.random() * 900, t + i * .022 + Math.random() * .01, .05, p * (1 - i * .15), 3.5, 'bandpass', 260 + Math.random() * 200); note(gema, 320, t, .16, p * .5, 'sine', 90); }; // glasir donat

  /* ---------- alat untuk momen besar; semuanya lewat gaung ---------- */
  function dentum(t, p = .8, f = 52) { note(gema, f * 3, t, .6, p * .72, 'sine', f * 1.15); note(gema, f * 4.4, t, .32, p * .62, 'triangle', f * 2.2); note(gema, f * 9.5, t, .2, p * .42, 'triangle', f * 5); noise(gema, 720, t, .16, p * .9, .7, 'bandpass', 320); noise(gema, 260, t, .3, p * .7, .6, 'lowpass', 90); noise(gema, 2400, t, .03, p * .35, .8); } // nada tengahnya supaya tetap terasa di speaker HP
  function taiko(t, p = .6, f = 92) { f *= .97 + Math.random() * .06; note(gema, f * 1.9, t, .34, p, 'sine', f); note(gema, f * 6.4, t, .13, p * .5, 'triangle', f * 3.6); noise(gema, 950, t, .07, p * 1.1, .8, 'bandpass', 480); }
  function desir(t, len, p, f, f2, a = .5) { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = hiss; n.loop = true; b.type = 'bandpass'; b.Q.value = .8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len); n.connect(b).connect(env(gema, t, p, len, len * a)); n.start(t, Math.random() * .5); n.stop(t + len + .05); }
  function tiup(t, fs, len, p, buka = 2600, a = .025) { // akor tiup: gergaji berlapis yang tapisnya membuka lalu menutup
    const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = .9; l.frequency.setValueAtTime(320, t); l.frequency.exponentialRampToValueAtTime(buka, t + Math.min(.12, len * .3) + a); l.frequency.exponentialRampToValueAtTime(420, t + len); l.connect(env(gema, t, p, len, a));
    for (const f of fs) for (const g of [-7, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = g; const v = ctx.createGain(); v.gain.value = .5 / Math.sqrt(fs.length); o.connect(v).connect(l); o.start(t); o.stop(t + len + .05); }
  }
  const genta = (t, f, p, len = 1.1) => [[1, 1], [2.01, .5], [2.76, .34], [5.4, .16]].forEach(([k, q]) => note(gema, f * k, t, len / Math.sqrt(k), p * q, 'sine')); // lonceng logam
  const simbal = (t, p, len = .9) => { noise(gema, 6500, t, Math.min(.95, len), p, .4, 'highpass'); noise(gema, 3800, t, .3, p * .6, .8); };
  const naik = (t, len, p) => { desir(t, len, p, 260, 6200, .94); const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(98, t); o.frequency.exponentialRampToValueAtTime(392, t + len); const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(300, t); l.frequency.exponentialRampToValueAtTime(2400, t + len); o.connect(l).connect(env(gema, t, p * .55, len, len * .94)); o.start(t); o.stop(t + len + .05); };
  const senyap = (t, len, ke = .25) => { if (!redup) return; const g = redup.gain; g.cancelScheduledValues(t); g.setTargetAtTime(ke, t, .07); g.setTargetAtTime(1, t + len, .6); }; // musik mengalah sebentar, lalu kembali pelan-pelan

  /* ---------- rekaman tiruan dan alat musik dari musik.js ---------- */
  const HZ = m => 440 * 2 ** ((m - 69) / 12), acak = n => Math.floor(Math.random() * n), VARIAN = { geser: 4, jepret: 3, taruh: 3, simbal: 1, ramai: 2, riuh: 2 };
  const BUTUH = [...[48, 54, 42, 36].map(m => ['timpani', m]), ...['jepret', 'taruh', 'geser', 'simbal'].map(n => [n, 0]), ...[72, 75, 78, 81, 84, 87, 90, 93, 96].flatMap(m => [['marimba', m], ['bel', m]]), ...[48, 60, 63, 66, 72].map(m => ['tiup', m])]; // dipakai intro logo
  function pesan() { if (!M || M.berat) return; const siap = safe(M.sampel); for (const q of BUTUH) siap(...q); for (const n of ['geser', 'jepret', 'taruh']) for (let v = 0; v < VARIAN[n]; v++) siap(n, v); for (const n of ['snare', 'tepuk', 'kocok']) siap(n, 0); for (let m = 60; m <= 99; m += 3) { siap('marimba', m); siap('bel', m); } for (let m = 36; m <= 87; m += 3) siap('tiup', m); for (let m = 48; m <= 75; m += 3) siap('hampar', m); for (const n of ['riuh', 'ramai']) for (const v of [0, 1]) siap(n, v); } // dihitung di belakang layar sejak halaman dibuka, supaya tidak ada yang terlambat
  const lengkap = () => !M || M.berat || BUTUH.every(q => M.sampel(...q));
  function putar(bus, nama, t, p, laju = 1, pan = 0, v = acak(VARIAN[nama] || 1), len = 0) { // satu rekaman; false kalau belum siap
    const s = M?.sampel(nama, v); if (!s) return false; const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = s.buf; n.playbackRate.value = laju; g.gain.value = p; n.connect(g); let u = g; if (pan && ctx.createStereoPanner) { u = ctx.createStereoPanner(); u.pan.value = pan; g.connect(u); } u.connect(bus); n.start(t);
    if (len) { g.gain.setValueAtTime(p, t + len * .55); g.gain.exponentialRampToValueAtTime(.0001, t + len); n.stop(t + len + .02); } return true;
  }
  function alat(bus, jenis, m, t, p, len = 2, pan = 0) { // satu nada dari alat musik yang sama dengan musiknya
    const s = M?.sampel(jenis, m); if (!s) return void note(bus, HZ(m), t, Math.min(.5, len), p * .7, 'sine'); const laju = HZ(m) / s.f, n = ctx.createBufferSource(), g = ctx.createGain(), ujung = Math.min(len, s.buf.duration / laju - .02); n.buffer = s.buf; n.playbackRate.value = laju; g.gain.setValueAtTime(p, t); g.gain.setValueAtTime(p, t + ujung); g.gain.setTargetAtTime(.0001, t + ujung, .05); n.connect(g); let u = g; if (pan && ctx.createStereoPanner) { u = ctx.createStereoPanner(); u.pan.value = pan; g.connect(u); } u.connect(bus); n.start(t); n.stop(t + ujung + .3);
  }
  const geser = (t, p, laju = 1) => putar(fx, 'geser', t, p, laju * wobble()) || kertas(t, p * .5, 5, .1), cepret = (t, p, laju = 1) => putar(fx, 'jepret', t, p, laju * wobble()) || jepret(t, p * .7), rebah = (t, p, laju = 1) => { putar(fx, 'taruh', t, p, laju * wobble()) || jepret(t, p); putar(gema, 'taruh', t, p * .16, laju); };
  const deret = (jenis, ms, t, jeda, p, len = 1.4) => ms.forEach((m, i) => alat(gema, jenis, m, t + i * jeda, p, len)); // nada yang naik atau turun berurutan; semuanya dari tangga nada C supaya cocok dengan musiknya
  const penonton = (t, p, lama = 4) => { for (const s of [-1, 1]) { putar(gema, 'ramai', t + (s > 0 ? .07 : 0), p, s > 0 ? 1.03 : .97, s * .55, s > 0 ? 1 : 0, lama); putar(fx, 'riuh', t + .25 + (s > 0 ? .05 : 0), p * .8, 1 + s * .02, s * .7, s > 0 ? 1 : 0, lama + .8); } };

  /* ---------- lagu kemenangan: [nada, ketukan, panjang]; timpani dan simbal menjaga dentumnya ---------- */
  const MENANG = { ketuk: .44, suara: [ // tiga suara tiup: pas target
    [[72, 0, .3], [72, .33, .3], [72, .67, .3], [76, 1, .9], [79, 2, .6], [76, 2.67, .3], [79, 3, .9], [81, 4, .6], [81, 4.67, .3], [83, 5, .9], [84, 6, 3.4]],
    [[67, 0, .3], [67, .33, .3], [67, .67, .3], [72, 1, .9], [76, 2, .6], [72, 2.67, .3], [76, 3, .9], [77, 4, .6], [77, 4.67, .3], [79, 5, .9], [79, 6, 3.4]],
    [[64, 0, .3], [64, .33, .3], [64, .67, .3], [67, 1, .9], [72, 2, .6], [67, 2.67, .3], [72, 3, .9], [72, 4, .9], [74, 5, .9], [76, 6, 3.4]]],
    bas: [[48, 0, .9], [48, 1, .9], [43, 2, .9], [48, 3, .9], [41, 4, .9], [43, 5, .9], [36, 6, 3.4], [48, 6, 3.4]], hampar: [[60, 0, 4], [64, 0, 4], [67, 0, 4], [60, 4, 1], [65, 4, 1], [69, 4, 1], [59, 5, 1], [62, 5, 1], [67, 5, 1], [60, 6, 6], [64, 6, 6], [67, 6, 6], [72, 6, 6]],
    timpani: [[48, 0], [43, 2], [48, 3], [41, 4], [43, 5], [43, 5.5], [43, 5.75], [48, 6], [43, 7.5], [48, 8], [43, 9.5], [48, 10]], simbal: [[0, .5], [6, .8], [10, .3]], tepuk: [1, 3, 5, 7, 8, 9, 9.5, 10], bel: [[84, 6], [88, 6.25], [91, 6.5], [96, 6.75], [91, 8], [96, 8.5], [88, 9], [91, 9.5], [96, 10], [99 - 3, 10.25]] };
  const JUARA = { ketuk: .42, suara: [ // lebih pendek: menang biasa
    [[67, 0, .5], [72, .5, .5], [76, 1, .9], [79, 2, .6], [76, 2.67, .3], [79, 3, .5], [81, 3.5, .5], [84, 4, 2.4]], [[64, 0, .5], [67, .5, .5], [72, 1, .9], [76, 2, .6], [72, 2.67, .3], [74, 3, .5], [77, 3.5, .5], [79, 4, 2.4]]],
    bas: [[48, 0, .9], [48, 1, .9], [41, 2, .9], [43, 3, .9], [48, 4, 2.4]], hampar: [[60, 0, 2], [64, 0, 2], [67, 0, 2], [60, 2, 1], [65, 2, 1], [59, 3, 1], [62, 3, 1], [60, 4, 4], [64, 4, 4], [67, 4, 4]], timpani: [[48, 0], [41, 2], [43, 3], [43, 3.5], [48, 4]], simbal: [[4, .5]], tepuk: [1, 2, 3, 4, 5, 6], bel: [[84, 4], [88, 4.25], [91, 4.5], [96, 4.75], [91, 5.5], [96, 6]] };
  function orkes(L, t, p) {
    const k = L.ketuk; L.suara.forEach((s, i) => s.forEach(([m, b, n]) => { alat(gema, 'tiup', m, t + b * k, p * [.5, .34, .3][i], n * k, [0, -.35, .35][i]); if (!i) alat(gema, 'bel', m, t + b * k, p * .14, 1.2, .15); }));
    for (const [m, b, n] of L.bas) { alat(gema, 'tiup', m, t + b * k, p * .3, n * k); alat(fx, 'bas', m, t + b * k, p * .34, n * k); } for (const [m, b, n] of L.hampar) alat(gema, 'hampar', m, t + b * k, p * .16, n * k, m % 2 ? .3 : -.3); for (const [m, b] of L.timpani) alat(gema, 'timpani', m, t + b * k, p * .46, 1.5);
    for (const [b, q] of L.simbal) putar(gema, 'simbal', t + b * k, p * q * .42); for (const b of L.tepuk) for (const s of [-1, 1]) putar(gema, 'tepuk', t + b * k + (s > 0 ? .012 : 0), p * .3, 1 + s * .04, s * .5); L.bel.forEach(([m, b], i) => alat(gema, 'bel', m, t + b * k, p * .26, 1.6, i % 2 ? .5 : -.5));
  }
  const gulung = (t, len, p) => { const n = Math.round(len / .055); for (let i = 0; i < n; i++) putar(gema, 'snare', t + i * .055, p * (.25 + .75 * (i / n) ** 1.5), wobble()); }; // tabuhan kecil yang makin rapat menuju dentuman

  const KIT = { // x: tingkat atau urutan, hanya dipakai sebagian bunyi
    draw: t => { geser(t, .5, .95); geser(t + .06, .34, 1.15); desir(t, .24, .16, 900, 3400, .6); cepret(t + .17, .3); }, deal: t => { geser(t, .4, 1.25); rebah(t + .05, .5, 1.12); },
    drop: t => { rebah(t, .95); cepret(t + .004, .34); geser(t + .03, .2, .85); },
    pick: t => { geser(t, .3, 1.4); alat(fx, 'marimba', 79, t, .16, .4); }, sorot: t => { cepret(t, .2, 1.5); }, tap: t => { alat(fx, 'marimba', 72, t, .34, .4); cepret(t, .12, 1.3); },
    tick: t => { alat(fx, 'marimba', 84, t, .2, .3); cepret(t, .16, 1.2); }, giliran: t => { senyap(t, 1.6, .25); alat(gema, 'timpani', 48, t, .3, 1.2); [[0, 79], [.13, 84], [.29, 91]].forEach(([d, m], i) => { alat(gema, 'bel', m, t + d, .34 + i * .05, 1.7); alat(fx, 'marimba', m - 12, t + d, .3, .8); }); alat(gema, 'hampar', 72, t + .2, .1, 1); }, // tiga lonceng naik, musik mengalah: harus terdengar walau sedang tidak melihat layar
    ingat: t => { senyap(t, 1, .4); [[0, 84], [.17, 91]].forEach(([d, m]) => { alat(gema, 'bel', m, t + d, .3, 1.2); alat(fx, 'marimba', m - 12, t + d, .24, .6); }); }, // masih ditunggu
    turn: t => { alat(gema, 'timpani', 43, t, .5, 1.2); alat(gema, 'timpani', 48, t + .16, .55, 1.4); [60, 64, 67].forEach(m => alat(gema, 'tiup', m, t + .16, .16, .5)); deret('bel', [79, 84], t + .3, .1, .16); },
    detik: (t, x = 3) => { const p = .5 + (5 - x) * .1; note(gema, 150, t, .16, p, 'sine', 52); note(gema, 150, t + .19, .2, p * .75, 'sine', 48); wood(t, 1200 + (5 - x) * 110, .3); }, habis: t => { senyap(t, .9); dentum(t, .7); tiup(t, [147, 156, 208], .9, .42, 1300); },
    skill: t => { senyap(t, 1); desir(t, .26, .5, 400, 5000, .8); dentum(t + .2, .8, 56); tiup(t + .2, [196, 294, 392, 494], .85, .5, 3000); [784, 988, 1175].forEach((f, i) => note(gema, f, t + .26 + i * .06, .35, .13)); },
    ace: t => { senyap(t, 1.7); desir(t, .34, .55, 300, 6200, .85); taiko(t, .55, 80); taiko(t + .15, .7, 86); dentum(t + .32, 1, 46); simbal(t + .32, .3); tiup(t + .32, [147, 220, 294, 349, 440], 1.5, .62, 3200); genta(t + .34, 1175, .16, 1.4); [587, 698, 880, 1175].forEach((f, i) => note(gema, f, t + .5 + i * .08, .5, .15)); },
    steal: t => { desir(t, .3, .7, 500, 5200, .7); note(gema, 240, t, .22, .34, 'triangle', 820); dentum(t + .24, .55, 62); note(gema, 760, t + .24, .3, .2, 'triangle', 330); },
    flip: t => { geser(t, .36, 1.05); desir(t, .12, .12, 1000, 3200, .6); cepret(t + .08, .3); }, join: t => { deret('marimba', [72, 76, 79, 84], t, .075, .36, .9); alat(gema, 'bel', 84, t + .23, .14, 1.2); },
    tawa: t => { [620, 700, 620, 720, 600, 660].forEach((f, i) => note(gema, f * wobble(), t + i * .09, .08, .22, 'triangle', f * .8)); }, kaget: t => { note(gema, 420, t, .22, .3, 'triangle', 1150); dentum(t + .16, .45, 70); }, marah: t => { [0, .13, .26].forEach((d, i) => { note(gema, 170, t + d, .11, .32, 'sawtooth', 120); taiko(t + d, .4 + i * .12, 78); }); },
    tepuk: t => { for (let i = 0; i < 9; i++) putar(gema, 'tepuk', t + i * .16 + Math.random() * .012, .42 + Math.random() * .16, 1.02 * wobble()) || noise(gema, 1700 * wobble(), t + i * .15, .06, .5, .9); }, lempar: (t, x = 0) => { desir(t, .16, .6, 300, 1500, .8); desir(t + .15, .42, 1.25, x === 1 ? 420 : 600, x === 1 ? 2200 : 3400, .35); if (x === 1) [0, .1, .2, .3].forEach(d => noise(gema, 900, t + .16 + d, .06, .45, 1.4)); }, // ayunan tangan, lalu barangnya melesat; sandal berputar dan mengepak
    kena: (t, x = 1) => { if (x === 0) { becek(t, 1.6); dentum(t, .72, 66); note(gema, 520, t + .03, .16, .26, 'sine', 240); } else { noise(gema, 1500, t, .06, 2.2, .9); noise(gema, 3600, t, .025, 1.5, 1.2); noise(gema, 520, t, .12, 1.3, .7); dentum(t, .85, 58); [1320, 1760, 1480].forEach((f, i) => note(gema, f, t + .1 + i * .09, .16, .06, 'sine', f * 1.05)); } },
    kuah: t => { noise(gema, 700, t, .2, .85, .6); dentum(t, .6, 64); desir(t + .02, .32, .5, 900, 220, .8); [1180, 940].forEach((f, i) => note(gema, f, t + .05 + i * .11, .16, .16, 'triangle')); for (let i = 0; i < 4; i++) note(gema, 300 * wobble(), t + .2 + i * .09, .08, .2, 'sine', 150); }, basah: t => { desir(t, .42, .85, 5200, 700, .5); noise(gema, 3400, t + .02, .34, .7, .5); dentum(t + .03, .35, 80); for (let i = 0; i < 7; i++) note(gema, (700 + (i * 7 % 5) * 170) * wobble(), t + .22 + i * .075, .07, .18, 'sine', 1500); },
    bunga: t => { geser(t, .24, .8); geser(t + .08, .18, 1.1); deret('bel', [79, 83, 88, 91], t + .05, .075, .2); },
    pantul: (t, x = 0, k = .5) => { k = .5 + k * 1.6; if (x === 0) { note(fx, 260 * wobble(), t, .09, .4 * k, 'sine', 120); noise(fx, 700, t, .04, .3 * k, 1); } else if (x === 1) { noise(fx, 1300 * wobble(), t, .04, .7 * k, 1.1); note(fx, 190 * wobble(), t, .07, .4 * k, 'sine', 95); } else { noise(fx, 2400, t, .05, .14 * k, .8); } }, // barang jatuh ke meja atau lantai
    muncul: (t, x = 0) => { deret('bel', [[79, 84], [79, 84, 88], [79, 84, 88, 91, 96]][x], t, .075, .2 + x * .03); deret('marimba', [[67, 72], [67, 72, 76], [67, 72, 76, 79, 84]][x], t, .075, .2); if (x === 2) desir(t, .5, .12, 900, 4200, .7); }, ambil: t => { desir(t, .16, .12, 700, 2800, .7); deret('marimba', [76, 79, 84], t + .02, .055, .34, .7); },
    sumbu: t => { noise(gema, 5200, t, 1.2, .3, .7, 'bandpass', 7800); for (let i = 0; i < 16; i++) noise(gema, 3000 + Math.random() * 4000, t + i * .075, .03, .16 + i * .012, 1.4); }, // makin rapat, lalu meledak
    ledak: t => { senyap(t, 1.4, .15); dentum(t, 1.15, 40); noise(gema, 1500, t, .09, 2.6, .6); noise(gema, 380, t, .55, 1.5, .5, 'lowpass', 80); noise(gema, 4200, t, .05, 1.6, .8); [.09, .16, .21, .3, .37, .47].forEach(d => { noise(gema, 2200 * wobble(), t + d, .04, 1.1 - d, .8); note(gema, 190 * wobble(), t + d, .08, .5 - d * .7, 'triangle', 70); }); },
    klakson: (t, x = 0) => { const l = x ? .62 : .15; for (const [f, p] of [[311, .34], [392, .3], [622, .1]]) { note(gema, f * .93, t, l, p, 'sawtooth', f); note(fx, f, t, l, p * .5, 'square'); } noise(fx, 900, t, .04, .4, 1); if (x) note(gema, 392, t + l - .04, .16, .2, 'sawtooth', 250); },
    per: t => { for (let i = 0; i < 6; i++) note(gema, 190 + i * 62, t + i * .035, .1, .24, 'triangle', 330 + i * 92); }, tampar: t => { noise(gema, 1900, t, .045, 3, .7); noise(gema, 4600, t, .02, 2, 1); noise(gema, 700, t, .09, 1.6, .8); dentum(t, .5, 74); for (let i = 0; i < 7; i++) note(gema, (i % 2 ? 210 : 290) * (1 - i * .03), t + .1 + i * .062, .08, .2 - i * .024, 'triangle', i % 2 ? 300 : 200); },
    jatuh: t => note(gema, 1500, t, .3, .16, 'sine', 420), ember: (t, x = 0) => { const p = x ? .4 : 1; [[523, .34, .9], [1187, .26, .7], [1864, .18, .5], [2731, .12, .34]].forEach(([f, q, l]) => note(gema, f * wobble(), t, l, q * p, 'triangle')); noise(gema, 2600, t, .05, 1.3 * p, 1); if (!x) dentum(t, .55, 80); },
    ayam: (t, x = 0) => { const kok = (d, f, l, p) => { note(gema, f, t + d, l, p, 'sawtooth', f * 1.5); note(gema, f * 2.02, t + d, l * .8, p * .4, 'triangle', f * 2.7); }; if (x) { [0, .13, .26].forEach(d => kok(d, 430 * wobble(), .08, .2)); kok(.4, 480, .34, .3); } else { kok(0, 520 * wobble(), .07, .22); kok(.1, 690 * wobble(), .12, .26); } for (let i = 0; i < 7; i++) noise(gema, 620, t + i * .055, .04, .34, .7); },
    meong: (t, x = 0) => { const o = note(gema, x ? 620 : 540, t, .62, .26, 'sawtooth', x ? 430 : 700); o.frequency.exponentialRampToValueAtTime(x ? 380 : 420, t + .6); note(gema, x ? 1240 : 1080, t + .02, .5, .09, 'triangle', x ? 900 : 1400); }, lampu: (t, x = 0) => { wood(t, 1500, .6); if (x) { note(gema, 60, t, .4, .3, 'sawtooth', 110); genta(t + .1, 880, .1, .6); } else { senyap(t, 3.3, .12); note(gema, 330, t + .05, .9, .3, 'sawtooth', 38); dentum(t + .06, .5, 44); } },
    kembang: (t, x = 0) => { desir(t, .42, .22, 500, 2800, .8); const d = t + .42; note(gema, 120, d, .4, .7, 'sine', 42); noise(gema, 900, d, .2, 1, .6, 'bandpass', 260); for (let i = 0; i < 12; i++) noise(gema, 4200 + Math.random() * 3500, d + .12 + Math.random() * .75, .03, .3, 1.4); }, meriam: t => { dentum(t, .8, 62); noise(gema, 1700, t, .1, 1.7, .6); desir(t, .5, .4, 3600, 900, .1); },
    pesta: t => { for (let i = 0; i < 14; i++) geser(t + i * .11 + Math.random() * .05, .22, 1.2 + Math.random() * .6); },
    sorak: t => { penonton(t, .5, 3.4); }, angin: t => { desir(t, 2.6, .16, 260, 900, .5); desir(t + .5, 2, .07, 1800, 4200, .8); },
    dengung: (t, x = 1) => { if (x !== 2) { note(fx, 3150, t, 1.9, x === 1 ? .05 : .022, 'sine'); note(fx, 72, t, .5, .5, 'sine', 40); } }, detak: (t, x = 0) => { note(fx, 62, t, .16, .34 + x * .2, 'sine', 44); note(fx, 58, t + .2, .18, .24 + x * .16, 'sine', 40); }, kata: t => { alat(fx, 'marimba', 76, t, .3, .4); alat(gema, 'marimba', 81, t + .07, .3, .5); },
    dadu: t => { senyap(t, 1.1, .4); [0, .09, .2, .3, .43, .55, .7, .84].forEach((d, i) => { wood(t + d, 1050 + (i % 3) * 170, .66 - i * .05); note(gema, 165 * wobble(), t + d, .1, .5 - i * .035, 'sine', 80); noise(fx, 2600 * wobble(), t + d, .03, .32 - i * .025, 1.2); }); desir(t, .95, .22, 300, 2600, .9); },
    incar: t => { senyap(t, 1.3, .35); desir(t, .3, .4, 300, 1700, .86); [45, 44].forEach((m, i) => alat(gema, 'bas', m, t + .3 + i * .18, .5, .5)); dentum(t + .3, .4, 60); }, cocok: t => { senyap(t, 1); alat(gema, 'timpani', 48, t, .5, 1.3); [60, 64, 67, 72].forEach(m => alat(gema, 'tiup', m, t, .17, .6)); deret('bel', [79, 84, 88, 91], t + .03, .07, .24); }, tangkis: t => { dentum(t, .7, 66); [523, 1390, 2210].forEach((f, i) => note(gema, f, t, .7 - i * .15, .22 - i * .05, 'triangle')); noise(gema, 5200, t, .12, .5, 1.2); },
    colek: t => { [0, .16, .32].forEach((d, i) => { taiko(t + d, .5 + i * .13, 100 + i * 14); wood(t + d, 760 + i * 90, .4); }); genta(t + .46, 880, .2, .9); },
    undi: t => { senyap(t, 5.2, .18); desir(t, .5, .75, 250, 4200, .7); dentum(t + .1, .9, 48); tiup(t + .1, [110, 165, 220], 1.1, .42, 1500); }, tik: (t, x = 0) => { wood(t, 900 + x * 130, .2); }, genderang: (t, x = 0) => taiko(t, .26 + .42 * x, 80 + 34 * x), tegang: t => naik(t, .95, .42),
    henti: (t, x = 0) => { dentum(t, .72 + x * .1, 60 - x * 4); noise(gema, 3000, t, .06, .5, .8); const akor = [[147, 220, 294], [175, 262, 349], [196, 294, 392], [147, 220, 294, 370, 440, 587]][x] || [147, 220, 294]; tiup(t, akor, x === 3 ? 1.6 : .6, x === 3 ? .72 : .42, x === 3 ? 3800 : 2400); genta(t + .02, [587, 698, 784, 1175][x] || 587, .15, x === 3 ? 1.5 : .7); if (x === 3) { simbal(t, .34, .95); taiko(t + .14, .6, 70); taiko(t + .28, .75, 62); } },
    terbang: t => { desir(t, .5, .26, 600, 3600, .5); deret('marimba', [69, 74, 78, 81], t, .1, .24, .8); }, terpilih: t => { senyap(t, .8); dentum(t, .85, 52); tiup(t, [147, 220, 294], .8, .46, 2600); genta(t + .02, 880, .16, 1); },
    // Intro logo. huruf: 0-5, nadanya naik satu per satu; huruf O adalah keping yang menggelinding, sisanya jatuh dari atas.
    buka: t => { senyap(t, 3.4, .01); desir(t, .75, .3, 180, 2600, .8); [48, 60, 67].forEach(m => alat(gema, 'hampar', m, t, .13, 2.4)); },
    guling: t => { for (let i = 0; i < 11; i++) { const d = t + .5 * (1 - (1 - i / 11) ** 1.7); cepret(d, .1 + i * .018, 1.25 + (i % 2) * .12); } desir(t, .5, .16, 500, 1500, .6); },
    huruf: (t, x = 0) => { const m = [72, 76, 79, 81, 84, 88][x] || 72, o = x === 3 || x === 5; rebah(t, .75 + x * .05, .8); alat(gema, 'timpani', [48, 43, 48, 41, 43, 48][x] || 48, t, .3 + x * .05, 1); alat(gema, 'marimba', m, t, .42, 1); if (o) { alat(gema, 'bel', m, t, .26, 1.3); alat(gema, 'bel', m + 7, t + .05, .12, 1); } },
    logo: t => { alat(gema, 'timpani', 48, t, .7, 1.8); alat(gema, 'timpani', 36, t, .5, 1.6); [48, 60, 64, 67, 72].forEach((m, i) => alat(gema, 'tiup', m, t, i ? .2 : .26, 1.15, (i - 2) * .2)); putar(gema, 'simbal', t, .34); [84, 88, 91, 96].forEach((m, i) => alat(gema, 'bel', m, t + .06 + i * .075, .24, 1.6, i % 2 ? .4 : -.4)); for (let i = 0; i < 8; i++) geser(t + .05 + i * .07, .2 - i * .015, 1.2 + (i % 3) * .2); },
    mendarat: t => { rebah(t, .6, .9); deret('marimba', [79, 84], t, .08, .3, .9); alat(gema, 'bel', 91, t + .16, .16, 1.4); },
    win: (t, x = 0) => { senyap(t, 4.4, .015); desir(t, .5, .3, 260, 4200, .94); gulung(t, .48, .3); orkes(MENANG, t + .5, 1); dentum(t + .5, .34, 48); dentum(t + .5 + 6 * .44, .4, 46); penonton(t + .55, .62, 4.9); penonton(t + 3.1, .8, 4.9); }, juara: t => { senyap(t, 2.4, .03); desir(t, .3, .2, 300, 3200, .9); gulung(t, .28, .22); orkes(JUARA, t + .3, .9); penonton(t + .5, .62, 4.6); },
    end: t => { senyap(t, 1.7, .1); [[76, 0], [74, .22], [72, .44], [67, .66], [72, 1.1]].forEach(([m, d]) => { alat(gema, 'marimba', m, t + d, .4, 1.2); alat(gema, 'bel', m, t + d, .12, 1.4); }); [60, 64, 67].forEach(m => alat(gema, 'hampar', m, t, .15, 2.6)); alat(gema, 'timpani', 48, t + 1.1, .3, 1.6); for (const s of [-1, 1]) putar(fx, 'riuh', t + 1.1, .3, 1 + s * .02, s * .6, s > 0 ? 1 : 0, 2.6); },
  };
  // Imbangan keras antar bunyi, dalam desibel. Diukur dari hasil rendernya: yang sering terdengar paling pelan, momen besar paling keras.
  const IMBANG = { sorot: 1.4, tik: 2.4, tick: -7.4, pick: -7, tap: -8.6, kata: -10.2, deal: -3.9, draw: -4.7, drop: -3.7, flip: -2.4, join: -8.7, muncul: -8.6, ambil: -6.7, giliran: -6, ingat: -5.8, turn: -6.5, detik: -2.7, tawa: 4.2, kaget: -4.5, marah: -6, tepuk: -5.2, bunga: -6.8, lempar: -1.4, kena: -4, dengung: -5.1, meong: 3.7, ayam: 6.3, klakson: 7, per: 1.8, ember: -4, lampu: -4.5, ledak: -0.8, jatuh: 2.8, angin: 1, skill: -3.1, ace: -2.6, steal: -2.7, dadu: -2.8, cocok: -5.4, tangkis: -1.9, colek: -2.9, undi: -3.1, henti: -1.6, genderang: -3.1, tegang: -2.4, terbang: -5.8, terpilih: -4.6, habis: -3.1, kembang: -4.2, meriam: -4, pesta: -3.6, win: -5.2, buka: -3, guling: -1, huruf: -6.5, logo: -3.5, mendarat: -5, juara: -4, end: -5.5 };
  const seimbang = (k, pan, f) => { const g = 10 ** ((IMBANG[k] || 0) / 20), a = fx, b = gema, x = ctx.createGain(), y = ctx.createGain(); x.gain.value = y.gain.value = g; let u = x, v = y; if (pan && ctx.createStereoPanner) { u = ctx.createStereoPanner(); v = ctx.createStereoPanner(); u.pan.value = v.pan.value = Math.max(-1, Math.min(1, pan)); x.connect(u); y.connect(v); } u.connect(a); v.connect(b); fx = x; gema = y; try { f(); } finally { fx = a; gema = b; } return () => { for (const n of [x, y]) n.gain.setTargetAtTime(0, ctx.currentTime, .03); }; }; // semua simpul yang dibuat f lewat satu pengatur keras dan arah
  const JEDA = { sorot: 45, pantul: 45, deal: 24, tik: 40, tick: 30, draw: 40, drop: 40 }, akhir = {}; // bunyi yang sama tidak menumpuk pada saat yang sama

  /* ---------- pemutar musik: menjadwalkan sedikit di depan, supaya tidak tersendat saat gambarnya berat ---------- */
  function ganti() { if (!M) return; M.pasangAlam(latar); if (P?.i === lagu) return; const t = ctx.currentTime; if (P) M.tutup(P, t, tunda ? .5 : 1.4); P = M.panggung(lagu); step = 0; next = t + (tunda || .12); }
  function roll() {
    if (ctx && want && R.ada) { pasangLagu(); pasangSuasana(); return; }
    if (timer || !ctx || !want || !M) return; next = ctx.currentTime + .08; step = 0; ganti();
    timer = setInterval(safe(() => { if (ctx.state !== 'running') { next = ctx.currentTime + .1; return; } M.tik(ctx.currentTime); if (next < ctx.currentTime - .5) next = ctx.currentTime + .05; while (next < ctx.currentTime + .24) { const enam = vol.music > 0 ? M.langkah(P, step, next, level) : M.BEAT(lagu); step++; next += enam; } }), 60);
  }
  document.addEventListener('visibilitychange', safe(() => { if (ctx) aturKeras(.15); }));

  BK.sound = {
    wake: safe(wake), // play(kunci, tingkat, kiri-kanan -1..1, kuat)
    play: safe((k, x, pan, kuat, tunda = 0) => { if (ctx?.state !== 'running' || !(vol.fx > 0)) return; const kini = performance.now(); if (!tunda) { if (kini - (akhir[k] ?? -1e4) < (JEDA[k] ?? 60)) return; akhir[k] = kini; } if (R.ada) return putarRekaman(k, x, pan ?? sisi, kuat, tunda); return seimbang(k, pan ?? sisi, () => KIT[k]?.(ctx.currentTime + .005 + tunda, x, kuat)); }), // tunda: detik, dijadwalkan di jam suara supaya tetap tepat walau halaman sedang sibuk. Hasilnya fungsi untuk membatalkannya
    dari: pan => { sisi = pan || 0; }, // arah bawaan untuk bunyi berikutnya, 0 = tengah
    redam: safe((kuat = 1, lama = 1.5) => { if (!tutup) return; const t = ctx.currentTime, f = tutup.frequency; f.cancelScheduledValues(t); f.setValueAtTime(Math.min(f.value, 20000), t); f.exponentialRampToValueAtTime(900 - 560 * kuat, t + .03); f.setValueAtTime(900 - 560 * kuat, t + .12 + lama * .25); f.exponentialRampToValueAtTime(20000, t + .12 + lama); }), // telinga teredam sebentar
    volume: safe((f, m) => { vol = { fx: f / 100, music: m / 100 }; if (ctx) aturKeras(); }),
    KEMENANGAN: 5, // lagu untuk papan hasil
    music: safe((on, l = 0, i = latar, g = i, jeda = 0) => { if (typeof jeda === 'string') jeda = R.ada ? JEDALAGU[jeda] : { win: 5.78, juara: 3.66, end: 2.7 }[jeda]; if (g !== lagu && ctx) mulaiPada = ctx.currentTime + jeda; want = on; level = l; latar = i; lagu = g; tunda = jeda; // g: lagu selain lagu latarnya; jeda: detik sebelum lagu baru mulai, atau nama fanfare yang harus disambungnya
      if (on) { if (timer) ganti(); else roll(); } else { clearInterval(timer); timer = 0; if (T || A) { const t = ctx.currentTime; tutupLagu(T, t, .6); tutupLagu(A, t, .6); T = A = null; } } }),
    nyala: async ms => { for (let i = 0; i < ms / 40; i++) { if (ctx?.state === 'running') return true; await new Promise(r => setTimeout(r, 40)); } return ctx?.state === 'running'; }, // false: browser masih menahan suara sampai ada klik
    siap: async ms => { try { for (let i = 0; i < ms / 40 && !(R.ada || (R.gagal && lengkap())); i++) await new Promise(r => setTimeout(r, 40)); } catch { /* tanpa rekaman pun jalan */ } },
    toleh: safe(yaw => { M?.toleh(yaw); A?.arah.pan?.setTargetAtTime(Math.max(-.6, Math.min(.6, Math.sin(yaw) * .6)), ctx.currentTime, .08); }), // suasana ikut bergeser saat kepala menoleh
    _: { KIT, IMBANG, rakit, R, lagu: () => lagu, uji: (k, t, x, w) => seimbang(k, 0, () => KIT[k](t, x, w)), nodes: () => ctx && { ctx, out: last, fx, fxR, tune, alam, redup, tutup, musik: M, langkah: step, T, A } },
  };
})(self);
