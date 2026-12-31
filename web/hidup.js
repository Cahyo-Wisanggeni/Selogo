// Lawan yang terasa hidup: bot mengobrol, usil, dan mendendam menurut sifatnya. Hanya untuk melawan bot; di meja online semua reaksi datang dari orangnya.
// Yang dikomentari hanya yang terlihat semua orang (buangan, kartu yang ditarik, sisa tumpukan). Isi tangan bot tidak pernah dibaca di sini, jadi ucapannya tidak membocorkan apa-apa.
(function (root) {
  'use strict';
  const BK = root.BK = root.BK || {}, acak = Math.random, pilih = a => a[acak() * a.length | 0];
  // jahil: seberapa sering melempar duluan. galak: seberapa cepat dendam. omong: seberapa sering bicara. {n} = nama lawan bicaranya.
  const SIFAT = [
    { jahil: .4, galak: .3, omong: 1, iseng: ['Seru ya, main gini', 'Habis ini main lagi ya', 'Eh, ada yang haus?'], terima: ['Makasih ya, {n}!', 'Pas banget, makasih!'], dicuri: ['Eh, kartuku!', 'Yah, diambil {n}'], curi: ['Pinjam satu ya, {n}'], kena: ['Aduh! Hei!', '{n}, ih!'], balas: ['Ini balasannya!', 'Gantian ya!'], tunggu: ['Santai, tapi jangan lama', 'Bingung ya?'] }, // Nadin: ramah dan cerewet
    { jahil: .35, galak: .5, omong: .8, iseng: ['Lihat aku menang nanti', 'Aku sih tenang', 'Gampang ini'], terima: ['Memang rezekiku', 'Terima kasih, {n}'], dicuri: ['Berani ya, {n}', 'Ambil saja, aku tetap menang'], curi: ['Yang ini buatku'], kena: ['Rambutku!', 'Tidak sopan, {n}'], balas: ['Rasakan ini, {n}'], tunggu: ['Aku menunggu, lho', 'Masih mikir?'] }, // Kirana: percaya diri
    { jahil: .5, galak: .2, omong: .9, iseng: ['Kopi dulu, kopi', 'Pelan-pelan, asal menang', 'Pinggang mulai pegal'], terima: ['Rezeki bapak-bapak', 'Nah, ini yang dicari'], dicuri: ['Waduh, kartu Om diambil', 'Yah, {n}, tega'], curi: ['Om minta satu ya, {n}'], kena: ['Waduh, kumisku!', 'Hahaha, kena!'], balas: ['Om juga bisa, {n}!'], tunggu: ['Keburu dingin kopinya', 'Om hampir ketiduran'] }, // Bagas: humor bapak-bapak
    { jahil: .12, galak: .12, omong: .55, iseng: ['Anginnya enak', 'Hmm...', 'Tenang saja'], terima: ['Terima kasih, {n}', 'Ini cukup'], dicuri: ['Tidak apa-apa', 'Silakan, {n}'], curi: ['Maaf ya, {n}'], kena: ['Oh. Kena.', 'Sudah, sudah'], balas: ['Sekali saja, ya'], tunggu: ['Tidak usah buru-buru', 'Pikirkan baik-baik'] }, // Luna: kalem
    { jahil: 1, galak: .55, omong: .9, iseng: ['Siapa mau dilempar?', 'Bosan, lempar ah', '{n}, awas belakang!'], terima: ['Hehe, makasih {n}!', 'Dibuang? Buatku!'], dicuri: ['Awas ya, {n}!', 'Wah, cari gara-gara'], curi: ['Hehe, punyamu jadi punyaku'], kena: ['Oke, perang!', 'Wah, berani!'], balas: ['Tangkap ini, {n}!', 'Nih, rasain!'], tunggu: ['Woi, giliranmu!', 'Kelamaan, kulempar nih'] }, // Raka: jahil
    { jahil: .15, galak: .2, omong: .8, iseng: ['Aku deg-degan', 'Aduh, buang apa ya nanti', 'Jangan lihat aku terus'], terima: ['Eh, boleh kuambil?', 'Syukurlah...'], dicuri: ['Jangan yang itu!', 'Yah... yah...'], curi: ['Maaf, maaf, {n}'], kena: ['Aku salah apa?', 'Aduh, kaget!'], balas: ['M-maaf, tapi ini balasan'], tunggu: ['Lama ya... aku tegang', 'Sudah belum?'] }, // Dito: gugup
    { jahil: .45, galak: 1, omong: .9, iseng: ['Awas kalau curang', 'Huh.', 'Jangan ganggu aku'], terima: ['Akhirnya ada yang berguna', 'Hmph. Makasih.'], dicuri: ['{n}! Balikin!', 'Aku ngambek, ya!'], curi: ['Biar impas, {n}'], kena: ['Aku marah, nih!', '{n}! Awas kamu!'], balas: ['Itu buat yang tadi!', 'Belum selesai, {n}!'], tunggu: ['Lamaaa...', 'Cepetan, ih!'] }, // Kiki: gampang ngambek
    { jahil: .25, galak: .5, omong: .7, iseng: ['Fokus. Fokus.', 'Aku hitung terus, lho', 'Kali ini aku menang'], terima: ['Sesuai rencana', 'Itu yang kutunggu'], dicuri: ['Itu merusak rencanaku', 'Catat, {n} mulai duluan'], curi: ['Langkah yang perlu, {n}'], kena: ['Jangan ganggu fokusku', 'Kena juga, ya'], balas: ['Skor kita imbang, {n}'], tunggu: ['Waktu itu penting', 'Sudah ada rencana?'] }, // Tama: serius ingin menang
  ];
  const UMUM = {
    as: ['Dua As!', 'Wah, gawat', 'Siapa yang kena nih?'], tahan: ['Eits, ada kartu 4', 'Untung pegang 4', 'Tidak mempan'], ketahan: ['Yah, ketahan', 'Ternyata pegang 4', 'As-ku terbuang percuma'], diambil: ['Yah, malah berguna', 'Kok diambil...', 'Harusnya jangan kubuang'], bunga: ['Wah, makasih bunganya', 'Manis sekali', 'Buatku? Wah!'],
    genting: ['Tumpukannya tinggal sedikit', 'Sebentar lagi habis nih', 'Mulai tegang...', 'Ini penentuan'], oyen: ['Oyen, turun!', 'Eh, Oyen ikut main', 'Oyen, jangan lihat kartuku'],
  };
  const JEDA = [0, 5200, 2800], ISENG = [[0, 0], [10000, 19000], [6500, 13000]], LEMPAR = [0, 17000, 8500], KEAKU = [0, 34000, 16000], PELUANG = [0, .65, .9]; // menurut Setelan: sepi, sedang, ramai

  // o: aktif(), kadar(), G(), aku(), rupa(i), menunggu() = lama giliranku (ms), bolehAku(), genting(), kata(i, teks), muka(i, n), lempar(i, barang, j)
  function hidup(o) {
    let akhir = 0, lemparT = 0, akuT = 0, iseng = 0, buang = -1, ditegur = 0, masa = 0, lalu = {}, dendam = new Map();
    const kini = () => performance.now(), bot = i => !!o.G()?.players[i]?.bot, sifat = i => SIFAT[o.rupa(i)] || SIFAT[0], bots = () => o.G().players.map((_, i) => i).filter(bot), nama = i => o.G().players[i]?.name || '', kadar = () => o.kadar();
    const jadwal = () => { const [a, b] = ISENG[kadar()]; iseng = kini() + a + acak() * (b - a); };
    const nanti = (ms, f) => { const m = masa; setTimeout(() => { if (m === masa && o.aktif()) f(); }, ms); };
    const sibuk = i => { const s = o.G(), n = s.players.length; return s.actor === i || (n > 2 && (s.actor + 1) % n === i); }; // sebentar lagi memegang kartu: tangannya jangan dipakai melempar
    function bilang(i, jenis, ke, paksa) {
      if (!bot(i) || (!paksa && kini() - akhir < JEDA[kadar()])) return false; const a = sifat(i)[jenis] || UMUM[jenis], sisa = a.filter(x => x !== lalu[jenis + i]), x = pilih(sisa.length ? sisa : a);
      lalu[jenis + i] = x; akhir = kini(); jadwal(); o.kata(i, BK.bahasa.tr(x).replace('{n}', nama(ke ?? o.aku()))); return true;
    }
    const wajah = (i, n) => { if (!bot(i) || kini() - akhir < 900) return; akhir = Math.max(akhir, kini() - JEDA[kadar()] + 1400); o.muka(i, n); };
    const lemparan = () => pilih([0, 0, 0, 1, 1, 1, 3, 4]); // donat dan sandal paling sering, mie dan air sesekali
    function lempar(i, j, b = lemparan()) {
      const t = kini(), aku = j === o.aku(); if (!bot(i) || i === j || sibuk(i) || !o.G().players[j] || t - lemparT < LEMPAR[kadar()] * .5 || (aku && (t - akuT < KEAKU[kadar()] * .5 || !o.bolehAku()))) return false;
      lemparT = t; if (aku) akuT = t; akhir = Math.max(akhir, t - 1500); jadwal(); o.lempar(i, b, j); return true;
    }
    const kesal = (i, ke, k) => { const d = dendam.get(i); dendam.set(i, { ke, kuat: Math.max(0, (d?.ke === ke ? d.kuat : 0) + k * (.45 + sifat(i).galak)), t: kini() + 1600 + acak() * 3200 }); };
    const lainnya = (...x) => pilih(bots().filter(i => !x.includes(i))) ?? -1, untung = (i, k = 1) => acak() < PELUANG[kadar()] * k * (.4 + .6 * sifat(i).omong);

    return {
      SIFAT, mulai() { masa++; dendam.clear(); buang = -1; ditegur = 0; lalu = {}; akhir = kini(); jadwal(); },
      // satu kejadian di meja, dipanggil saat gerakannya mulai
      lihat(e) {
        if (!o.aktif()) return; const V = o.aku(), p = e.p;
        if (e.k === 'take') { const d = buang; if (bot(p) && d >= 0 && d !== p && untung(p, d === V ? 1.2 : .6)) nanti(800, () => bilang(p, 'terima', d)); else if (bot(d) && d !== p && untung(d, .5)) nanti(900, () => bilang(d, 'diambil', p)); }
        if (e.k === 'drop' || e.k === 'ace') buang = p;
        if (e.k === 'ace') { const q = lainnya(p); if (q >= 0) nanti(1100, () => { if (!bilang(q, 'as', p)) wajah(q, 1); }); }
        if (e.k === 'perisai') { const q = bot(p) ? p : e.q; if (bot(e.q)) nanti(1300, () => wajah(e.q, 1)); if (bot(q)) nanti(2300, () => bilang(q, q === p ? 'tahan' : 'ketahan', q === p ? e.q : p)); } // yang menahan pamer, atau penyerangnya mengeluh
        if (e.k === 'steal' || (e.k === 'pakai' && e.q !== undefined && e.q !== p)) {
          const berat = e.k === 'steal' ? 1 : .6; if (bot(e.q)) { kesal(e.q, p, .75 * berat); nanti(1300, () => { if (!(untung(e.q, 1.2) && bilang(e.q, 'dicuri', p))) wajah(e.q, 2); }); }
          else if (bot(p) && untung(p)) nanti(900, () => bilang(p, 'curi', e.q));
        }
      },
      // barang n dari i mengenai t
      kena(i, t, n) {
        if (!o.aktif()) return; const V = o.aku(), penonton = lainnya(i, t);
        if (bot(t)) { if (n === 2) { dendam.delete(t); nanti(900, () => (i === V || acak() < .6 ? bilang(t, 'bunga', i, i === V) : wajah(t, 0))); } else { kesal(t, i, n ? .85 : .6); nanti(950, () => { if (!((i === V || untung(t)) && bilang(t, 'kena', i, i === V))) wajah(t, 2); }); } }
        if (penonton >= 0 && n !== 2 && acak() < .25 + sifat(penonton).jahil * .4) nanti(1500, () => wajah(penonton, 0));
      },
      ucap(jenis) { if (!o.aktif()) return; const i = lainnya(); if (i >= 0) bilang(i, jenis); },
      // tiap detik: membalas dendam, menegur yang lama berpikir, atau iseng
      detak() {
        if (!o.aktif()) return; const t = kini(), V = o.aku(); if (t < akhir - 1 || !iseng) jadwal();
        for (const [i, d] of dendam) { if (t < d.t) continue; if (d.kuat < .5 || t > d.t + 24000) { dendam.delete(i); continue; } if (lempar(i, d.ke, pilih([1, 1, 1, 1, 0, 0, 3, 4]))) { dendam.delete(i); if (untung(i, 1.2)) nanti(260, () => bilang(i, 'balas', d.ke, true)); return; } }
        const m = o.menunggu(); if (m < 2000) ditegur = 0; else if (m > 14000 + ditegur * 13000 && ditegur < 2) { ditegur++; const i = lainnya(); if (i >= 0 && bilang(i, 'tunggu', V)) return; }
        if (t < iseng) return; jadwal(); const i = lainnya(); if (i < 0) return; const s = sifat(i), u = acak();
        if (u < .24 + s.jahil * .4) { const lawan = o.G().players.map((_, k) => k).filter(k => k !== i), j = acak() < .35 ? V : pilih(lawan); if (lempar(i, j, acak() < .22 - s.galak * .1 ? 2 : lemparan())) return; }
        if (o.genting() && acak() < .6) return bilang(i, 'genting'); if (acak() < s.omong * .75) bilang(i, 'iseng', lainnya(i) >= 0 && acak() < .5 ? lainnya(i) : V); else wajah(i, acak() < .7 ? 0 : 3);
      },
    };
  }
  BK.hidup = hidup;
})(self);

// Tingkah tiap tokoh: gerak kecil yang konyol saat menunggu, berpikir, kesal, dan senang, ditambah tarian menangnya sendiri. Nomornya sama dengan CAST di tokoh.js.
// Satu tingkah mengisi P tiap bingkai; scene.js menjumlahkannya di atas gerak biasa, lalu melepasnya begitu tangannya dibutuhkan untuk kartu.
// P: hx hy hz kepala, bx by bz badan (radian), naik maju geser (m), kn = letak tangan kanan, telapak = arah telapaknya, mata = bukaan mata, alis = naiknya alis, abai = seberapa tidak melihat sekeliling, mulut, tanda.
(function (root) {
  'use strict';
  const BK = root.BK = root.BK || {}, { sin, cos, abs, min, max, floor, PI } = Math, halus = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const antara = (a, b, x, s = .12) => halus(a, a + s, x) * (1 - halus(b - s, b, x)), campur = (A, B, k) => A.map((a, i) => a + (B[i] - a) * k), MUKA = [0, .15, -1], DEPAN = [0, 0, 1];
  // letak yang sering dipakai, di ruang tokoh: x negatif = kanan badannya
  const MULUT = [-.05, .965, .5], DAGU = [-.07, .87, .49], PELIPIS = [-.3, 1.12, .3], DAHI = [-.12, 1.24, .43], MEJA = [-.21, .575, .62];
  const T = {
    /* Nadin: ramah dan cerewet */
    dadah: { ms: 2300, m: 'win', f(P, u, s) { P.kn = [-.45 + sin(s * 13) * .07, 1.12, .34]; P.hz = -.16; P.bz = -.07; P.hy = -.12; } },
    cekikik: { ms: 2500, m: 'win', f(P, u, s) { P.kn = MULUT; P.telapak = MUKA; const g = abs(sin(s * 15)); P.naik = g * .014; P.hx = .16 + g * .05; P.bx = .06; P.hz = sin(s * 3) * .09; } },
    bersenandung: { ms: 3600, tanda: 'nada', f(P, u, s) { const w = s * 4.4; P.bz = sin(w) * .1; P.hz = -sin(w) * .2; P.hy = sin(w * .5) * .18; P.mata = .1; P.naik = abs(sin(w)) * .012; P.abai = .6; } },
    /* Kirana: percaya diri */
    kibas: { ms: 2100, tanda: 'kilau', f(P, u) { const k = halus(.25, .55, u); P.kn = campur([-.27, 1.05, .28], [-.58, 1.16, .16], k); P.telapak = [.6, 0, -.6]; P.hy = .42 * k; P.hx = -.2 * k; P.hz = .18 - .36 * k; P.mata = .45; P.abai = .7; } },
    kuku: { ms: 3300, f(P, u, s) { P.kn = [-.24, .98, .56 + sin(s * 2) * .015]; P.telapak = DEPAN; P.hy = -.42; P.hx = .12; P.hz = sin(s * 2.2) * .07; P.mata = .55; P.abai = .9; if (u > .5 && u < .72) { P.mulut = 'oh'; P.hx = .2; } } },
    berkipas: { ms: 2700, f(P, u, s) { P.kn = [-.29 + sin(s * 21) * .06, .98, .5]; P.telapak = MUKA; P.hx = -.14; P.hz = .08; P.mata = .3; P.abai = .6; } },
    /* Bagas: bapak-bapak */
    menguap: { ms: 3000, f(P, u, s) { const k = antara(.12, .82, u, .2); P.hx = -.34 * k; P.bx = -.16 * k; P.mata = 1 - .92 * k; P.kn = campur([-.45, 1.2, .1], MULUT, halus(.2, .4, u)); P.telapak = u > .3 ? DEPAN : null; if (u > .18 && u < .75) P.mulut = 'oh'; P.abai = k; } },
    ketiduran: { ms: 5200, tanda: 'zzz', sampai: .8, f(P, u, s) { const jatuh = halus(0, .72, u) * (1 - halus(.8, .84, u)), kaget = antara(.81, 1, u, .04); P.hx = .62 * jatuh + sin(s * 2.4) * .04 * jatuh - .26 * kaget; P.hz = .22 * jatuh; P.bx = .1 * jatuh - .14 * kaget; P.mata = u < .8 ? max(.07, 1 - halus(0, .3, u)) : 1.3; P.naik = .035 * kaget; if (u > .82) P.mulut = 'oh'; P.abai = jatuh; } },
    kumis: { ms: 2800, f(P, u, s) { P.kn = [-.09 + sin(s * 5) * .055, .985, .5]; P.telapak = MUKA; P.hx = -.08; P.hz = -.1; P.mata = .6; P.alis = .02; } },
    pegal: { ms: 2900, m: 'marah', f(P, u, s) { P.kn = [-.36, .44, -.12]; P.bx = -.24; P.bz = sin(s * 3.4) * .14; P.hx = -.12; P.mata = .3; P.abai = .7; } },
    /* Luna: kalem, kadang sampai melayang */
    melayang: { ms: 5200, tanda: 'kilau', f(P, u, s) { const k = halus(.1, .45, u) * (1 - halus(.84, .9, u)), jatuh = antara(.88, 1, u, .04); P.terbang = .17 * k + sin(s * 2.2) * .018 * k; P.mata = u < .88 ? .08 : 1.3; P.kn = [-.4, .9, .42]; P.telapak = [0, 1, .2]; P.hx = -.08 * k + .14 * jatuh; if (jatuh > .2) P.mulut = 'oh'; P.abai = 1 - jatuh; } },
    kupu: { ms: 4200, f(P, u, s) { P.abai = 1; P.hy = sin(s * 1.5) * .62; P.hx = -.2 + sin(s * 3.1) * .16; P.hz = sin(s * 1.5) * .1; P.kn = campur(MEJA, [-.24 + sin(s * 1.5) * .1, 1.2, .56], antara(.5, .94, u, .14)); P.telapak = DEPAN; } },
    mengayun: { ms: 3800, tanda: 'nada', f(P, u, s) { P.bz = sin(s * 1.9) * .12; P.hz = sin(s * 1.9) * .12; P.mata = .08; P.abai = .8; } },
    /* Raka: jahil */
    mengintip: { ms: 3300, f(P, u, s, sisi) { const k = antara(.05, .8, u, .16), pura = antara(.8, 1, u, .06); P.bz = -.34 * k * sisi; P.geser = .1 * k * sisi; P.hy = .66 * k * sisi - .5 * pura * sisi; P.hx = -.1 * k - .2 * pura; P.hz = -.12 * k * sisi; P.mata = u < .8 ? .55 : 1; P.alis = .035 * k; P.abai = 1; if (u > .82) P.mulut = 'oh'; } },
    genderang: { ms: 2700, tanda: 'nada', f(P, u, s) { const k = abs(sin(s * 17)); P.kn = [MEJA[0] - .04, MEJA[1] + k * .11, MEJA[2]]; P.hx = sin(s * 8.5) * .13 + .06; P.hz = sin(s * 4.2) * .1; P.naik = abs(sin(s * 8.5)) * .012; } },
    terkikik: { ms: 2600, m: 'win', f(P, u, s) { const g = abs(sin(s * 17)); P.kn = campur(MULUT, DAGU, .5); P.telapak = [.4, 0, -1]; P.bx = .12; P.naik = g * .017; P.hx = .2; P.alis = sin(s * 9) * .03; P.hy = sin(s * 2) * .3; P.mata = .5; } },
    /* Dito: gugup */
    gemetar: { ms: 2700, tanda: 'keringat', f(P, u, s) { P.geser = sin(s * 47) * .0075; P.bz = sin(s * 41) * .013; P.hz = sin(s * 53) * .024; P.hy = Math.sign(sin(s * 5.2)) * .34 * min(1, abs(sin(s * 5.2)) * 4); P.mata = 1.16; P.alis = .03; P.abai = .9; P.bx = .08; } },
    lapkeringat: { ms: 2600, tanda: 'keringat', f(P, u) { P.kn = campur(DAHI, [.14, 1.22, .42], halus(.25, .7, u)); P.telapak = MUKA; P.hx = -.08; P.hz = -.1 + .2 * halus(.25, .7, u); P.mata = .4; } },
    kacamata: { ms: 2100, tanda: 'kilau', f(P, u) { const k = halus(.35, .5, u); P.kn = [-.13, 1.05 + k * .045, .5]; P.telapak = MUKA; P.hx = .16 - .26 * k; P.alis = .03 * k; P.mata = .7; } },
    gigitjari: { ms: 2900, tanda: 'keringat', f(P, u, s) { P.kn = [MULUT[0], MULUT[1] - .03 + abs(sin(s * 16)) * .012, MULUT[2]]; P.telapak = MUKA; P.hx = .1 + abs(sin(s * 16)) * .03; P.hy = sin(s * 2.6) * .4; P.mata = 1.18; P.alis = .03; P.abai = .8; P.bx = .1; } },
    /* Kiki: gampang ngambek */
    ngambek: { ms: 3500, m: 'marah', tanda: 'marah', f(P, u, s, sisi) { const k = antara(0, 1, u, .1); P.by = .55 * k * sisi; P.hy = .5 * k * sisi; P.hx = -.22 * k; P.mata = .08; P.abai = 1; P.naik = .02 * antara(.12, .2, u, .03); } },
    gebrak: { ms: 1900, m: 'marah', tanda: 'marah', f(P, u) { const a = halus(.05, .34, u), b = halus(.4, .47, u); P.kn = campur([-.3, 1.24, .5], [-.24, .585, .66], b); if (u < .05) P.kn = MEJA; P.bx = -.14 * a + .3 * b * (1 - halus(.6, .95, u)); P.hx = -.1 * a + .16 * b; P.naik = .06 * antara(.42, .62, u, .06); } },
    melotot: { ms: 2500, m: 'marah', f(P, u, s) { const k = antara(.05, .95, u, .15); P.bx = .24 * k; P.maju = .05 * k; P.hx = -.1 * k; P.mata = 1 + .3 * k; P.alis = -.02; P.hz = sin(s * 3) * .06 * k; } },
    /* Tama: terlalu serius */
    menghitung: { ms: 3000, f(P, u, s) { const n = floor(u * 7), d = u * 7 - n; P.kn = [-.27, 1 + .06 * sin(d * PI), .54]; P.telapak = DEPAN; P.hx = -.18 + .07 * sin(d * PI); P.hy = -.2; P.hz = .1; P.mata = .75; P.alis = .02; P.abai = .8; if (u > .88) P.hx = .12; } },
    mengawasi: { ms: 2900, m: 'marah', f(P, u) { const k = antara(.3, .5, u, .08) + antara(.68, .9, u, .08); P.kn = campur([-.15, 1.1, .5], [-.36, 1.02, .84], k); P.telapak = k > .5 ? [0, -1, 0] : MUKA; P.mata = .5; P.hx = .08; P.bx = .1 * k; P.alis = -.015; } },
    bersin: { ms: 2700, tanda: 'seru', mulaiTanda: .62, f(P, u, s) { const a = halus(.05, .56, u) * (1 - halus(.6, .64, u)), b = antara(.6, 1, u, .05) * (1 - .7 * halus(.72, .95, u)); P.hx = -.42 * a - sin(s * 19) * .03 * a + .5 * b; P.bx = -.14 * a + .34 * b; P.mata = 1 - .9 * max(a, b); if (u > .2 && u < .7) P.mulut = 'oh'; P.kn = campur(MEJA, MULUT, halus(.46, .6, u)); P.telapak = u > .54 ? MUKA : null; P.abai = 1; } },
    leher: { ms: 2500, f(P, u) { P.hz = (u < .5 ? 1 : -1) * .42 * sin(min(1, (u % .5) * 2.4) * PI); P.mata = .35; P.bz = -P.hz * .15; P.abai = .7; } },
    dagu: { ms: 2800, f(P, u, s) { P.kn = [DAGU[0] + sin(s * 6) * .02, DAGU[1], DAGU[2]]; P.telapak = MUKA; P.hz = -.14; P.hx = -.12; P.hy = .2; P.mata = .7; P.alis = .025; P.abai = .5; } },
  };
  const PINGGANG = [1, -.1, .1, .12, -.3, 1]; // telapak menempel ke pinggang kanan, jari ke depan
  const TARI = {
    /* tarian menang: w berdetak dua kali tiap lompatan. K dan S = tangan kanan dan kiri */
    0: (P, w) => { P.lompat = .12; P.bz = sin(w) * .16; P.hz = -sin(w) * .16; P.K = [-.44 + sin(w) * .16, 1.27, .2]; P.S = [.44 + sin(w) * .16, 1.27, .2]; },
    1: (P, w) => { P.lompat = .035; P.putar = halus(.62, 1, (w / 13) % 1) * PI * 2; P.bz = sin(w * .5) * .12; P.hx = -.16; P.hz = .12; P.K = [-.35, .6, .1]; P.tK = PINGGANG; P.S = [.34 + .1 * sin(w * .5), 1.18, .24]; P.mata = .5; },
    2: (P, w) => { P.lompat = .05; P.bz = sin(w * .5) * .2; P.by = sin(w * .5) * .3; P.hz = sin(w * .5) * .14; P.K = [-.28, .86 + .17 * sin(w), .5]; P.S = [.28, .86 - .17 * sin(w), .5]; },
    3: (P, w) => { P.lompat = 0; P.terbang = .16 + .06 * sin(w * .3); P.bz = sin(w * .3) * .12; P.hz = sin(w * .3) * .12; const a = w * .3; P.K = [-.5, .95 + .33 * sin(a), .16]; P.S = [.5, .95 + .33 * sin(a + .9), .16]; P.mata = .1; },
    4: (P, w) => { const k = abs(sin(w * 1.5)); P.lompat = .08; P.hx = .26 * sin(w * 1.5); P.bx = .1; P.by = sin(w * .5) * .35; P.K = [-.36 - .14 * k, .72 + .16 * k, .1]; P.S = [.36 + .14 * k, .72 + .16 * k, .1]; P.alis = .03; },
    5: (P, w) => { P.lompat = .1; P.hy = sin(w * 2) * .26; P.geser = sin(w * 7) * .006; P.K = [-.27, 1.22 + .02 * sin(w * 3), .3]; P.S = [.27, 1.22 + .02 * sin(w * 3 + 1), .3]; P.mata = 1.2; },
    6: (P, w) => { const k = sin(w) > 0; P.lompat = .21; P.hx = -.12; P.K = [-.36, k ? 1.36 : .92, .28]; P.S = [.36, k ? .92 : 1.36, .28]; P.bz = k ? .08 : -.08; },
    7: (P, w) => { const n = floor(w / PI * 1.5) % 4; P.lompat = .02; P.by = [0, .4, 0, -.4][n]; P.hy = [.4, 0, -.4, 0][n]; P.hz = [0, .16, 0, -.16][n]; P.K = [[-.46, 1.18, .22], [-.44, .62, .3], [-.46, 1.18, .22], [-.3, .9, .5]][n]; P.S = [[.44, .62, .3], [.46, 1.18, .22], [.3, .9, .5], [.46, 1.18, .22]][n]; P.mata = .8; },
  };
  // diam: tingkah saat menunggu, urut dari yang paling sering. pikir: saat gilirannya. kesal, senang, kaget: menggantikan reaksi yang sama untuk semua orang.
  const ULAH = [
    { diam: ['bersenandung', 'dadah', 'cekikik'], pikir: ['dagu'], senang: 'cekikik', kesal: 'melotot' },
    { diam: ['kibas', 'kuku', 'berkipas'], pikir: ['kuku'], senang: 'kibas', kesal: 'kibas' },
    { diam: ['ketiduran', 'menguap', 'pegal', 'kumis'], pikir: ['kumis'], senang: 'kumis', kesal: 'pegal' },
    { diam: ['melayang', 'kupu', 'mengayun'], pikir: ['mengayun'], senang: 'mengayun', kesal: 'kupu' },
    { diam: ['mengintip', 'genderang', 'terkikik'], pikir: ['genderang'], senang: 'terkikik', kesal: 'terkikik' },
    { diam: ['gemetar', 'lapkeringat', 'kacamata', 'gigitjari'], pikir: ['gigitjari', 'kacamata'], senang: 'kacamata', kesal: 'gemetar', kaget: 'gemetar' },
    { diam: ['ngambek', 'melotot', 'gebrak'], pikir: ['dagu'], senang: 'dadah', kesal: 'gebrak' },
    { diam: ['mengawasi', 'menghitung', 'bersin', 'leher'], pikir: ['menghitung', 'dagu'], senang: 'leher', kesal: 'mengawasi' },
  ];
  const NOL = () => ({ hx: 0, hy: 0, hz: 0, bx: 0, by: 0, bz: 0, naik: 0, maju: 0, geser: 0, terbang: 0, lompat: 0, putar: 0, mata: 1, alis: 0, abai: 0, kn: null, telapak: null, mulut: null, K: null, S: null, tK: null, tS: null });
  BK.tingkah = { T, ULAH, NOL, tari: (i, P, w) => TARI[i]?.(P, w), halus };
})(self);
