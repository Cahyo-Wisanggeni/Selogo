// Otak bot SELOGO. Dari apa yang boleh dilihat kursinya (hasil `view` di engine.js) menjadi satu langkah, jadi bot tidak bisa mengintip.
// Dipakai bersama oleh browser, server.js, dan cloudflare/worker.js.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, B = node ? require('./engine.js') : root.Selogo, D = B.DADU, ULTI = B.ULTI, O = B.OYEN, W = B.TEMPO;
  const NAMA = ['Nadin', 'Kirana', 'Bagas', 'Luna', 'Raka', 'Dito', 'Kiki', 'Tama']; // urutannya sama dengan FOLK di art.js
  const TINGKAT = ['Santai', 'Biasa', 'Jago'];
  const DEK = B.SUITS.flatMap(s => B.RANKS.map(r => r + s)), KODE = Object.fromEntries(DEK.map(c => [c, [B.SUITS.indexOf(B.suit(c)), B.value(c)]]));

  // Nilai skor bagi bot. Tepat di target berarti langsung menang; di Maks 31, lewat batas berarti jatuh.
  const nilai = (t, mode) => (t === mode ? 90 : mode === 31 && t > 31 ? -10 - (t - 31) : t);
  const jumlah = [0, 0, 0, 0], banyak = [0, 0, 0, 0];
  // Nilai tangan. Kalau isinya 5 kartu, dihitung setelah membuang yang paling tidak berguna.
  function harga(H, mode) {
    jumlah.fill(0); banyak.fill(0); let semua = 0, puncak = -1e9;
    for (const c of H) { const [s, v] = KODE[c]; jumlah[s] += v; banyak[s]++; semua += v; }
    if (H.length < 5) { for (let s = 0; s < 4; s++) if (banyak[s]) puncak = Math.max(puncak, 2 * jumlah[s] - semua); return H.length ? nilai(puncak, mode) : 0; }
    for (const c of H) {
      const [b, v] = KODE[c]; let t = -1e9;
      for (let s = 0; s < 4; s++) { const k = s === b ? 1 : 0; if (banyak[s] > k) t = Math.max(t, 2 * (jumlah[s] - v * k) - semua + v); }
      puncak = Math.max(puncak, nilai(t, mode));
    }
    return puncak;
  }
  const tanpa = (H, c) => { const i = H.indexOf(c); return [...H.slice(0, i), ...H.slice(i + 1)]; };
  // Rata-rata nilai tangan kalau mendapat satu kartu acak dari yang belum terlihat.
  const LEWATI = ['dadu', 'klaim', 'panggung']; // kabar yang tidak mengubah tumpukan mana pun
  const harapan = (H, sisa, mode) => { if (!sisa.length) return harga(H, mode); let t = 0; for (const c of sisa) t += harga([...H, c], mode); return t / sisa.length; };

  // Yang bisa diingat pemain teliti dari riwayat: isi tumpukan terbuka, dan kartu yang diambil lawan terang-terangan.
  function ingat(v) {
    let buangan = []; const pegang = v.players.map(() => []);
    for (const e of v.log) {
      if (e.k === 'spin' || e.k === 'lead') { buangan = []; pegang.forEach(p => { p.length = 0; }); } else if (e.k === 'amuk') { if (e.e === 'klepto') pegang[e.p] = pegang[e.q] = []; else if (e.e === 'tornado' || e.e === 'reset') pegang.forEach((_, i) => { pegang[i] = []; }); } else if (e.k === 'pindah') { for (const [a, b] of e.a) for (const p of [a, b]) if (p >= 0) pegang[p] = []; } else if (['drop', 'ace', 'taruh', 'perisai'].includes(e.k)) { buangan.push(e.c); pegang[e.p] = pegang[e.p].filter(c => c !== e.c); } else if (e.k === 'take') { buangan = buangan.filter(c => c !== e.c); pegang[e.p].push(e.c); }
    }
    return { buangan, pegang };
  }

  /* ---------- kartu skill dadu ---------- */
  const SELALU = 'sedotenergi vampirenergi kebal pantul tangkis kuncidiri mainlagi lewati bungkam gembok bongkar wajibtertutup intipsemua intipsatu intipdua intiptumpukan intipskor intiplogo duapilih lemparulang kocoktangan adutukar pungut'.split(' '); // tidak pernah merugikan pemakainya
  function dadu(v, aku, tingkat, acak, sisa, siapa, intel, incar) {
    const { mode, phase } = v, H = v.hands[aku], x = v.ctx, santai = tingkat <= 1, T = harga(H, mode), atas = v.open[v.open.length - 1];
    const rata = (n, f) => { let t = 0; for (let i = 0; i < n; i++) t += f(); return t / n; }, comot = (n, hindar = []) => { const o = []; while (o.length < n && o.length < sisa.length - hindar.length) { const c = sisa[Math.floor(acak() * sisa.length)]; if (!o.includes(c) && !hindar.includes(c)) o.push(c); } return o; };
    const terbaik = (list, f) => list.map(c => [c, f(c) + (santai ? acak() * 9 : acak() * .01)]).sort((a, b) => b[1] - a[1])[0];
    const isi = c => { let t = 0; for (const y of sisa) t += harga([...tanpa(H, c), y], mode); return t / (sisa.length || 1); }; // rata-rata nilai kalau c diganti kartu yang belum terlihat
    const untung = k => {
      if (SELALU.includes(k)) return true; if (k === 'tiru') return untung(v.dadu.terakhir); if (k === 'balikarah') return acak() < .5;
      if (k === 'tukarpilih' || k === 'tukartumpukan') return terbaik(H, isi)[1] > T;
      if (k === 'tukarterbuka') return Math.max(...H.map(c => harga([...tanpa(H, c), atas], mode))) > T;
      if (k === 'geser' || k === 'tukaracak') return H.reduce((t, c) => t + isi(c), 0) / H.length > T;
      if (k === 'tukardua') { const [c] = terbaik(H, c => harga(tanpa(H, c), mode)), h = tanpa(H, c), [d] = terbaik(h, e => harga(tanpa(h, e), mode)), s = tanpa(h, d); return rata(40, () => harga([...s, ...comot(2)], mode)) > T; }
      if (k === 'gantitangan') return rata(40, () => harga(comot(4), mode)) > T;
      return false;
    };
    if (phase === 'dadu') return { t: (santai && acak() < .2) || !untung(x.id) ? 'abaikan' : 'pakai' };
    if (phase === 'dlihat') return { t: 'lanjut' };
    const boleh = D.pilihan({ ...v, dadu: v.dadu }, aku);
    if (x.wajib) { // buang 2 dari 6: cari pasangan yang menyisakan tangan terbaik
      const h = H.filter(c => !x.kartu.includes(c)); return { t: 'kartu', c: terbaik(boleh, c => (x.kartu.length ? harga(tanpa(h, c), mode) : Math.max(...boleh.filter(e => e !== c).map(e => harga(tanpa(tanpa(h, c), e), mode)))))[0] };
    }
    if (x.butuh === '+') return { t: 'kartu', c: terbaik(boleh, c => harga(tanpa([...H, x.t], c), mode))[0] };
    if (x.butuh === 'K') {
      const h = H.filter(c => !x.kartu.includes(c));
      return { t: 'kartu', c: terbaik(boleh, c => (x.id === 'kuncidiri' ? -harga(tanpa(h, c), mode) : x.id === 'tukarterbuka' ? harga([...tanpa(h, c), atas], mode) : harga(tanpa(h, c), mode)))[0] };
    }
    if (x.butuh === 'T') return { t: 'terbuka', c: terbaik(v.open.filter(B.takeable), c => harga([...H, c], mode))[0] };
    if (x.butuh === 'L') {
      if (!intel) return { t: 'lawan', to: siapa(x.lawan) };
      if (x.id === 'tukarpilih' || x.id === 'tukardua') return { t: 'lawan', to: incar(x.id === 'tukarpilih', x.lawan, H.filter(c => !x.kartu.includes(c))) };
      const L = v.players.map((_, i) => i).filter(i => i !== aku && !x.lawan.includes(i) && !v.dadu.efek.some(e => e.p === i && ['kebal', 'pantul', 'tangkis'].includes(e.k))), nilaiSkor = i => intel[i].skor ?? (intel[i].kartu.length > 1 ? B.score(intel[i].kartu).total : null);
      if (x.id.startsWith('intip')) { const baru = L.filter(i => intel[i].kartu.length < 2 && intel[i].skor === null); return { t: 'lawan', to: baru.length ? baru[Math.floor(acak() * baru.length)] : siapa(x.lawan) }; } // mengintip yang belum diketahui
      const kuat = L.filter(i => nilaiSkor(i) !== null).sort((a, b) => nilaiSkor(b) - nilaiSkor(a))[0]; return { t: 'lawan', to: kuat !== undefined && nilaiSkor(kuat) > 12 ? kuat : siapa(x.lawan) }; // mengganggu yang paling dekat menang
    }
    const L = v.hands[x.lawan[0]], bisa = L.map((_, i) => i).filter(i => !(x.kunci || []).includes(i)); // B: kartu tertutup lawan. Yang sudah diketahui dipilih hanya kalau memang bagus
    if (x.id === 'tukarpilih') { const h = tanpa(H, x.kartu[0]), biasa = isi(x.kartu[0]), t = bisa.filter(i => L[i] && harga([...h, L[i]], mode) > biasa); if (t.length) return { t: 'buta', i: terbaik(t, i => harga([...h, L[i]], mode))[0] }; }
    const gelap = bisa.filter(i => !L[i]), P = gelap.length ? gelap : bisa; return { t: 'buta', i: P[Math.floor(acak() * P.length)] };
  }

  // Yang diketahui bot dari intipan (hanya yang memang boleh ia lihat): kartu tiap lawan, dan skor atau logo terakhir yang diintip di sesi ini.
  function intipan(v, aku) {
    const o = v.players.map((_, i) => ({ kartu: i === aku || v.actor < 0 ? [] : v.hands[i].filter(Boolean), skor: null, logo: '' })), L = v.log, awal = L.findLastIndex(e => e.k === 'spin' || e.k === 'lead');
    for (const e of L.slice(awal + 1)) { if (e.k === 'pindah') { for (const [a, b] of e.a) for (const p of [a, b]) if (p >= 0) { o[p].skor = null; o[p].logo = ''; } } else if (e.k === 'kabar' && e.lihat.skor) o[e.lihat.skor[0]].skor = e.lihat.skor[1]; else if (e.k === 'kabar' && e.lihat.logo) o[e.lihat.logo[0]].logo = e.lihat.logo[1]; }
    return o;
  }

  // Satu langkah untuk pemain `aku`. tingkat: 1 santai, 2 biasa, 3 jago. acak: pengganti Math.random untuk uji.
  function langkah(v, aku, tingkat = 2, acak = Math.random) {
    const { mode, phase } = v, H = v.hands[aku], n = v.players.length, atas = v.open[v.open.length - 1], jago = tingkat >= 3, santai = tingkat <= 1;
    const tahu = jago ? ingat(v) : { buangan: atas ? [atas] : [], pegang: v.players.map(() => []) }, lihat = new Set(v.dadu ? v.hands.flat() : []), sisa = DEK.filter(c => !H.includes(c) && !tahu.buangan.includes(c) && !tahu.pegang.some(p => p.includes(c)) && !lihat.has(c)); // lihat: kartu lawan yang sah diketahui lewat intipan
    const kena = (k, p) => (v.dadu ? v.dadu.efek.find(e => e.k === k && e.p === p) : undefined), gembok = kena('gembok', aku)?.c, lepas = H.filter(c => c !== gembok);
    const giliran = Math.floor(v.stock.length / n); // sisa giliranku; makin dekat akhir, skor sekarang makin penting daripada peluang
    // Skor 41 hanya bisa dari As ditambah tiga kartu bernilai 10 yang selogo. Bot jago memperkirakan berapa kartu lagi sampai lengkap,
    // dengan menghitung kartu kunci yang masih mungkin muncul.
    const kunci = jago && mode === 41 && B.SUITS.map(s => ({ s, as: sisa.includes('A' + s) ? 1 : .2, puluh: ['10', 'J', 'Q', 'K'].filter(r => sisa.includes(r + s)).length })), U = sisa.length || 1;
    const lama = (as, a, m, r) => { if (!a && !m) return 0; const guna = (a ? as : 0) + (m ? r : 0); return guna ? (U + (a ? as * lama(as, 0, m, r) : 0) + (m && r ? r * lama(as, a, m - 1, r - 1) : 0)) / guna : 3 * U; };
    function jarak(h) {
      let t1 = 9 * U, t2 = 9 * U;
      for (const { s, as, puluh } of kunci) { let a = 1, m = 3; for (const c of h) if (B.suit(c) === s) { const w = KODE[c][1]; if (w === 11) a = 0; else if (w === 10 && m) m--; } const t = lama(as, a, m, puluh); if (t < t1) { t2 = t1; t1 = t; } else if (t < t2) t2 = t; }
      return t1 * (1 - .15 * t1 / t2);
    }
    // Pas 31 hanya bisa dari empat kartu selogo. Peluangnya: kartu yang langsung melengkapi, ditambah pasangan kartu yang melengkapi dalam dua kali ambil.
    const seLogo = jago && mode === 31 && B.SUITS.map(s => sisa.filter(c => B.suit(c) === s).map(B.value)), g = Math.min(7, giliran);
    function peluang(h) {
      let pas = 0, dua = 0; for (const c of sisa) if (harga([...h, c], mode) >= 90) pas++;
      B.SUITS.forEach((s, k) => {
        const M = h.filter(c => B.suit(c) === s).map(B.value), R = seLogo[k], perlu = new Set(); for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) perlu.add(31 - M[i] - M[j]);
        if (perlu.size) for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (perlu.has(R[i] + R[j])) dua++;
      });
      return Math.min(1, 1 - (1 - pas / U) ** g + .6 * g * (g - 1) * dua / U ** 2);
    }
    // Kartu 2 yang sudah dua kali dibuang lalu dipungut lagi tanpa ada yang mengorek: isi buangannya cuma 2, 3, dan 4. Tanpa ini bot bisa mengopernya selamanya.
    const sia = c => { let n = 0; for (let i = v.log.length - 1; i >= 0; i--) { const e = v.log[i]; if (LEWATI.includes(e.k)) continue; if (e.c !== c || (e.k !== 'drop' && e.k !== 'take')) break; n += e.k === 'drop'; } return n > 1; };
    const timbang = h => { // nilai 3 atau 4 kartu yang akan dipegang
      const t = harga(h, mode); if (!jago || t >= 90) return t;
      if (kunci) return giliran < 1 ? t : 60 - 60 * Math.min(1, jarak(h) / (2.6 * U)) + t * Math.max(.04, .5 - giliran * .09);
      return giliran < 1 ? t : 75 * peluang(h) + t * Math.max(.25, 1 - giliran * .12);
    };
    const lima = h => (h.length < 5 ? timbang(h) : Math.max(...h.map(c => timbang(tanpa(h, c))))); // nilai tangan yang masih harus membuang
    const contoh = sisa.length > 26 ? sisa.filter((_, i) => i % 2 === v.v % 2) : sisa; // separuh saja sudah cukup teliti
    const rata = h => contoh.reduce((t, c) => t + lima([...h, c]), 0) / (contoh.length || 1), ganti = () => (jago ? rata(H) : harapan(H, sisa, mode)); // perkiraan hasil kalau mengambil dari tumpukan tertutup
    const pilih = (list, f) => { let b = null, m = -1e9; for (const x of list) { const t = f(x); if (t > m) { m = t; b = x; } } return [b, m]; };
    const siapa = (hindar = []) => { // lawan yang ditunjuk: bot jago mengincar yang kelihatan paling dekat menang
      let lawan = v.players.map((_, i) => i).filter(i => i !== aku && !hindar.includes(i) && !kena('kebal', i)); if (v.dadu && !santai) { const aman = lawan.filter(i => !kena('pantul', i) && !kena('tangkis', i)); if (aman.length) lawan = aman; } if (!jago) return lawan[Math.floor(acak() * lawan.length)];
      return pilih(lawan, i => { const k = tahu.pegang[i], s = B.score(k).total; return s + v.results.filter(r => r.ranks[i] === 1).length * 4 + acak() * 6; })[0];
    };

    const intel = v.dadu && !santai ? intipan(v, aku) : null;
    // Lawan yang kartunya paling berguna bagiku: yang sudah diketahui dihitung persis, sisanya rata-rata kartu yang belum terlihat. semua: aku akan melihat dan memilih (2 As), bukan mengambil acak.
    const incar = (semua, hindar = [], tangan = H) => {
      if (!intel || !intel.some(x => x.kartu.length)) return siapa(hindar); const biasa = sisa.reduce((t, c) => t + harga([...tangan, c], mode), 0) / (sisa.length || 1), kunci = i => v.dadu.efek.some(e => e.k === 'kuncidiri' && e.p === i); let lawan = v.players.map((_, i) => i).filter(i => i !== aku && !hindar.includes(i) && !kena('kebal', i)); const aman = lawan.filter(i => !kena('pantul', i) && !kena('tangkis', i)); if (aman.length) lawan = aman;
      return pilih(lawan, i => { if (phase === 'target' && v.ctx.k === 'A' && B.perisai(v, i)) return biasa - 5 + acak() * .5; /* ketahuan memegang kartu 4: serangannya pasti tertahan */ const K = intel[i].kartu.map(c => harga([...tangan, c], mode)), n = v.hands[i].length; return (semua ? Math.max(biasa + 6, ...K) : (K.reduce((a, b) => a + b, 0) + (n - K.length) * biasa) / n) - (kunci(i) ? 1 : 0) + acak() * .5; })[0];
    };
    // Tambahan nilai mencuri kalau ada lawan yang kartunya diketahui berguna: peluang terambilnya satu dari isi tangannya.
    const untungCuri = h => { if (!intel) return 0; const biasa = sisa.reduce((t, c) => t + harga([...h, c], mode), 0) / (sisa.length || 1); return Math.max(0, ...intel.map((x, i) => (i === aku || kena('kebal', i) ? 0 : x.kartu.reduce((t, c) => t + Math.max(0, harga([...h, c], mode) - biasa), 0) / (v.hands[i].length || 4)))); };
    if (phase === 'rezeki') return { t: 'rezeki', c: santai && acak() < .3 ? v.ctx.dua[1] : pilih(v.ctx.dua, c => (santai ? harga([...H, c], mode) : lima([...H, c])))[0] };
    if (ULTI.FASE.includes(phase)) { // semua pilihannya terlihat, kecuali Permintaan Terakhir yang boleh menyebut kartu apa saja
      const P = phase === 'utakdir' ? v.stock : phase === 'umata' ? v.hands.filter((_, i) => i !== aku).flat() : DEK.filter(c => !H.includes(c)), rugi = c => { const L = phase === 'umata' && jago && v.hands.find((h, i) => i !== aku && h.includes(c)); return L ? .25 * (harga(L, mode) - harga(tanpa(L, c), mode)) : 0; };
      return { t: 'pilih', c: pilih(P, c => (santai ? harga([...H, c], mode) + acak() * 7 : lima([...H, c])) + rugi(c) + acak() * .01)[0] };
    }
    if (v.dadu && D.FASE.includes(phase)) return dadu(v, aku, tingkat, acak, sisa, siapa, intel, incar);

    if (phase === 'draw' && ULTI.bisaAktif(v, aku)) { // memakai Ultimate menggantikan ambil kartu. Bot santai memakainya begitu ingat, yang lain menunggu saat yang menguntungkan
      const minta = ULTI.simpan(v, aku).j === 'minta', bisaMenang = DEK.some(c => !H.includes(c) && (minta || sisa.includes(c)) && harga([...H, c], mode) >= 90); // Permintaan Terakhir pasti dapat, dua lainnya baru mungkin
      if (santai ? acak() < .55 : giliran < 4 || bisaMenang || acak() < (minta && jago ? .06 : jago ? .25 : .45)) return { t: 'ulti' };
    }
    if (phase === 'draw') {
      const intip = v.stock[v.stock.length - 1]; // Oyen membuka kartu tertutup teratas: tidak perlu menebak
      if (intip && !santai && !O.efek(v, 'rezeki') && B.ambilan(atas) && !kena('wajibtertutup', aku)) return { t: lima([...H, atas]) > lima([...H, intip]) ? 'open' : 'stock' };
      if (v.dadu && !santai) { // baru saja mengintip tumpukan: kartu teratasnya diketahui
        const L = v.log, i = L.findLastIndex(e => e.k === 'dadu'), l = L.slice(i + 1).find(e => e.k === 'kabar' && e.lihat.tumpukan)?.lihat.tumpukan; if (l && !L.slice(i + 1).some(e => e.k === 'pindah') && B.takeable(atas) && !kena('wajibtertutup', aku)) return { t: harga([...H, atas], mode) > harga([...H, l[0]], mode) ? 'open' : 'stock' };
      }
      if (!B.ambilan(atas) || kena('wajibtertutup', aku)) return { t: 'stock' };
      const ambil = harga([...H, atas], mode), punya = harga(H, mode); if (ambil >= 90) return { t: 'open' };
      // 2 atau 3 yang ditinggal pemain sebelumnya: diambil, lalu dibuang lagi untuk skillnya.
      const r = B.rank(atas), jalan = (r === '2' ? !sia(atas) : r === '3') && B.aktif(v, r, aku), isi = jalan && jago && r === '2' ? tahu.buangan.filter(B.takeable) : [];
      const skill = jalan && (r === '3' ? v.players.some((_, i) => i !== aku && !kena('kebal', i)) /* paling jelek pun tetap dapat kartu tertutup */ : jago ? isi.length > 0 && Math.max(...isi.map(c => lima([...H, c]))) > ganti() + 1 : v.open.length > 3 /* isinya tidak diingat, tetapi memilih dari beberapa kartu lebih baik daripada satu kartu acak */);
      if (santai) return { t: (ambil > punya + 5 && acak() < .75) || (skill && acak() < .5) ? 'open' : 'stock' };
      if (skill) return { t: 'open' };
      return { t: (jago ? lima([...H, atas]) > ganti() + 1 : ambil > ganti()) ? 'open' : 'stock' };
    }

    if (phase === 'discard') {
      const menang = lepas.find(c => harga(tanpa(H, c), mode) >= 90); if (menang) return { t: 'discard', c: menang };
      if (santai) { const e = v.log.findLast(e => e.p === aku && (e.k === 'draw' || e.k === 'take')), r = e?.k === 'take' && B.rank(e.c); if ((r === '2' || r === '3') && lepas.includes(e.c) && B.aktif(v, r, aku)) return { t: 'discard', c: e.c }; } // baru memungut 2 atau 3: langsung dibuang untuk skillnya
      if (santai) { const urut = [...lepas].sort((a, b) => harga(tanpa(H, b), mode) - harga(tanpa(H, a), mode)); return { t: 'discard', c: urut[acak() < .4 && urut.length > 1 ? 1 : 0] }; }
      const isi = (jago ? tahu.buangan : []).filter(B.takeable), berikut = D.berikut(v, aku); // kartu 4 tidak disimpan khusus: diuji, menahannya untuk perisai tidak menambah kemenangan
      return { t: 'discard', c: pilih(lepas, c => {
        const h = tanpa(H, c), r = B.rank(c); let t = timbang(h);
        if (r === '2' && B.aktif(v, '2', aku) && v.open.length > 1 && !sia(c)) t = jago && isi.length ? Math.max(t, ...isi.map(o => lima([...h, o]))) + 1 : t + 5; // boleh memilih kartu dari tumpukan terbuka
        else if (r === '3' && B.aktif(v, '3', aku)) t = Math.max(t, (jago ? rata(h) : harapan(h, sisa, mode)) + untungCuri(h)) + 2; // mendapat kartu lawan, atau kartu tertutup kalau tidak cocok
        if (intel && r !== '2' && r !== '3' && B.takeable(c)) { const q = intel[berikut], l = B.suit(c), punya = q.kartu.filter(x => B.suit(x) === l).length; t -= .5 * B.value(c) * (.25 * punya + (q.logo === l ? .35 : 0)); } // jangan membuang logo yang sedang dikumpulkan pemain berikutnya
        if (jago && r !== '2' && r !== '3' && B.takeable(c)) t -= .12 * B.value(c) + (tahu.pegang[berikut].some(x => B.suit(x) === B.suit(c)) ? .35 * B.value(c) : 0); // jangan menyuapi pemain berikutnya
        return t + acak() * .01;
      })[0] };
    }

    if (phase === 'two') {
      const boleh = v.open.filter(B.takeable), [c, t] = pilih(boleh, x => (santai ? harga([...H, x], mode) + acak() * 12 : lima([...H, x])));
      if (c && t > (santai ? harga(H, mode) : timbang(H))) return { t: 'take', c };
      // Tidak ada yang cocok. Dilewati berarti kartu 2 ini boleh diambil pemain berikutnya. Bot jago menimpanya dengan kartu yang paling tidak berguna baginya;
      // bot lain juga begitu kalau kartu 2-nya hasil memungut, supaya kartu yang sama tidak dioper terus tanpa ada tumpukan yang berkurang.
      const pungutan = v.log.findLast(e => e.p === aku && (e.k === 'draw' || e.k === 'take'))?.k === 'take', q = tahu.pegang[D.berikut(v, aku)] || [];
      return c && (jago || pungutan) ? { t: 'take', c: pilih(boleh, x => -B.value(x) * (q.some(y => B.suit(y) === B.suit(x)) ? 4 : 1))[0] } : { t: 'skip' };
    }

    if (phase === 'ace') { const as = lepas.filter(B.isAce); return { t: 'drop', c: santai ? as[Math.floor(acak() * as.length)] : pilih(as, c => (jago ? timbang(tanpa(H, c)) : harapan(tanpa(H, c), sisa, mode)))[0] }; }
    if (phase === 'target') return { t: 'target', to: intel ? incar(v.ctx.k === 'A') : siapa() };

    if (phase === 'pick') {
      const L = v.hands[v.ctx.to]; if (v.ctx.k !== 'A') { const P = L.map((_, i) => i).filter(i => !(v.ctx.kunci || []).includes(i)); return { t: 'pick', i: P[Math.floor(acak() * P.length)] }; }
      const [i, t] = pilih(L.map((_, k) => k).filter(k => !(v.ctx.kunci || []).includes(k)), k => lima([...H, L[k]]) + (jago ? .3 * (harga(L, mode) - harga(tanpa(L, L[k]), mode)) : 0) + (santai ? acak() * 10 : 0));
      return t > ganti() ? { t: 'pick', i } : { t: 'ignore' };
    }
    if (phase === 'peek') {
      if (v.ctx.k === 'A') return { t: 'accept' }; // sudah dipilih karena memang menguntungkan
      const t = harga([...H, v.ctx.c], mode); return { t: t >= 90 || (santai ? t > harga(H, mode) : (jago ? lima([...H, v.ctx.c]) : t) + 1 > ganti()) ? 'accept' : 'ignore' };
    }
    return null;
  }

  /* ---------- di luar giliran: Ultimate dan Oyen ---------- */
  // Bola yang dipilih. Bot tidak tahu apa-apa selain yang terlihat di meja: jenis bola yang tersisa dan siapa memegang apa.
  function bola(v, aku, tingkat = 2, acak = Math.random) {
    const L = v.ult.bola, suka = { minta: 5, takdir: 4, mata: 3.6, putar: v.players.length > 2 ? 3.8 : 3.2 }; return L.map(b => [b, tingkat <= 1 ? acak() : suka[b.j] + acak() * (tingkat === 2 ? 1.6 : .5)]).sort((a, b) => b[1] - a[1])[0][0].id;
  }
  const dadakan = (s, garam) => { let h = 2166136261; for (const c of `${s.gid}.${s.vg}.${garam}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }; // 0 sampai 1, tetap untuk satu keadaan: server boleh menghitungnya berulang kali
  const REAKSI = { 1: [2400, 3600], 2: [1300, 2400], 3: [750, 1500] }; // paling cepat, dan rentangnya, dalam ms. Tidak pernah sebelum hitung mundurnya selesai
  // Semua yang akan jalan sendiri tanpa menunggu giliran, lengkap dengan jamnya: bot memilih bola, mengklaim, memutar balik waktu, menyentuh Oyen, dan tenggat panggung yang habis.
  function antre(s) {
    const x = s.ctx, L = []; if (s.actor < 0) return L; const bot = i => { const p = ULTI.di(s, i); return p >= 0 && s.players[p].bot ? { p, b: s.players[p].bot } : null; };
    if (ULTI.PANGGUNG.includes(s.phase)) {
      if (x.buka === null) return L; L.push({ at: x.habis + ULTI.LEBIH, t: 'habis' });
      if (s.phase === 'menang') { const q = bot(x.hak); if (q && dadakan(s, 'ingat') < [0, .6, .9, 1][q.b]) L.push({ at: x.buka + 700 + dadakan(s, 'putar') * (q.b > 2 ? 1100 : 1900), t: 'putar', p: q.p }); }
      else for (const i of s.gantian ? [s.players[s.actor].id] : ULTI.sisaIkut(s)) { const q = bot(i), R = q && REAKSI[q.b]; if (q) L.push({ at: x.buka + R[0] + dadakan(s, i + x.ke) * R[1] + (x.rebut ? 0 : 900), t: 'ambil', p: q.p }); }
      return L.sort((a, b) => a.at - b.at);
    }
    const mulai = s.jam + W.tampil(s); s.players.forEach((q, p) => { if (q.bot && ULTI.bisaKlaim(s, p)) L.push({ at: mulai + 900 + dadakan(s, 'klaim' + q.id) * (q.bot > 2 ? 1500 : 3500), t: 'klaim', p }); });
    const iseng = s.players.map((q, p) => p).filter(p => s.players[p].bot && p !== s.actor); // hanya selagi menunggu manusia
    if (iseng.length && !s.players[s.actor].bot && s.oyen && !O.penuh(s) && dadakan(s, 'oyen') < .16) { const p = iseng[Math.floor(dadakan(s, 'siapa') * iseng.length)], at = Math.max(mulai, s.oyen.tidur, s.oyen.jeda[s.players[p].id] || 0) + 2500 + dadakan(s, 'kapan') * 6000; L.push({ at, t: dadakan(s, 'apa') < .62 ? 'usil' : 'elus', p }); }
    return L.sort((a, b) => a.at - b.at);
  }
  const laksana = (s, e, kini) => B.apply(s, { t: e.t, p: e.p, kini, ...(e.t === 'ambil' ? { ke: s.ctx.ke, id: bola(B.view(s, e.p), e.p, s.players[e.p].bot) } : {}) });

  // Lama bot "berpikir" di ruang online (ms). Cukup untuk menampilkan langkah sebelumnya di layar semua orang.
  const pikir = s => 550 + (s.v * 7919) % 650, jeda = s => W.tampil(s) + pikir(s);
  // Batas waktu giliran. Ambil lalu buang memakai satu jatah; tiap skill, dan buangan sesudahnya, mendapat jatah baru. Lama animasi tidak ikut dihitung.
  // a = keadaan sebelumnya, b = sekarang, lama = batas yang sedang berjalan, kini = jam yang dipakai pemanggilnya. Hasilnya jam habisnya, atau 0 kalau tidak dibatasi.
  const LANJUT = ['draw discard', 'draw rezeki', 'rezeki discard', 'target pick', 'pick peek'], sama = (a, b) => a && a.gid === b.gid && a.actor >= 0 && b.actor >= 0 && a.players[a.actor].id === b.players[b.actor].id && (a.phase === b.phase || LANJUT.includes(a.phase + ' ' + b.phase));
  function batas(a, b, lama, kini) { // selama panggung (memilih Ultimate, atau menunggu Putar Balik Waktu) jamnya berhenti, lalu lanjut dengan sisa yang sama
    if (ULTI.PANGGUNG.includes(b.phase)) return lama; const w = B.waktu(b) * 1000; if (!w || b.actor < 0 || b.players[b.actor].bot) return 0;
    if (a && a.sela && a.gid === b.gid && ULTI.PANGGUNG.includes(a.phase)) return kini + W.tampil(b) + (lama ? Math.max(1000, lama - a.sela.sejak) : w);
    return (lama && sama(a, b) ? Math.max(lama, kini) : kini + w) + W.tampil(b);
  }

  const api = { NAMA, TINGKAT, langkah, bola, antre, laksana, pikir, jeda, harga, batas, sama };
  if (node) module.exports = api; else root.SelogoBot = api;
})(typeof self !== 'undefined' ? self : globalThis);
