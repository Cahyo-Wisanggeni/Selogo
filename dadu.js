// Aturan Mode Dadu: 30 kartu skill yang jalan lewat lemparan dadu, ditambah 2 kartu pencuri energi kalau Ultimate juga menyala. Murni, sama seperti engine.js yang memanggilnya.
// Di awal giliran dadu dilempar. Kalau jumlahnya cocok dengan salah satu dari 4 kartu aktif, pemainnya memilih Pakai atau Abaikan.
(function (root) {
  // Kunci, nama, kuat atau ringan, langkah memilih, dan efeknya. Langkah: K kartu sendiri, L lawan, B kartu tertutup lawan itu, T kartu dari tumpukan terbuka, + kartu sendiri termasuk yang baru dipungut.
  const DAFTAR = [
    ['tukarpilih', 'Tukar Pilih', 1, 'KLB', 'Tukar 1 kartumu dengan 1 kartu tertutup milik lawan.'],
    ['tukardua', 'Tukar Dua', 1, 'KKL', 'Tukar 2 kartumu dengan 2 kartu acak milik satu lawan.'],
    ['gantitangan', 'Ganti Tangan', 1, '', 'Ganti semua kartumu dari tumpukan tertutup.'],
    ['geser', 'Geser', 1, '', 'Semua pemain memberi 1 kartu acak ke pemain berikutnya.'],
    ['adutukar', 'Adu Tukar', 1, 'LL', 'Pilih 2 lawan. Mereka saling tukar 1 kartu acak.'],
    ['lewati', 'Lewati', 1, '', 'Pemain berikutnya kehilangan giliran.'],
    ['bongkar', 'Bongkar', 1, 'L', 'Satu lawan membuka 1 kartu sampai giliranmu berikutnya.'],
    ['gembok', 'Gembok', 1, 'LB', '1 kartu lawan tidak bisa dibuang di giliran berikutnya.'],
    ['bungkam', 'Bungkam', 1, 'L', 'Satu lawan tidak bisa memakai skill selama satu putaran.'],
    ['pantul', 'Pantul', 1, '', 'Skill berikutnya yang mengenaimu berbalik ke pemakainya.'],
    ['kebal', 'Kebal', 1, '', 'Kamu tidak bisa jadi sasaran selama satu putaran.'],
    ['mainlagi', 'Main Lagi', 1, '', 'Dapat satu giliran tambahan tanpa lempar dadu.'],
    ['pungut', 'Pungut', 1, 'T+', 'Ambil 1 dari 5 kartu terbuka teratas, lalu buang 1.'],
    ['tiru', 'Tiru', 1, '', 'Ulangi skill dadu terakhir yang dipakai.'],
    ['intipsemua', 'Intip Semua', 1, '', 'Lihat 1 kartu acak dari setiap lawan.'],
    ['intipsatu', 'Intip Satu', 0, 'L', 'Lihat 1 kartu lawan.'],
    ['intipdua', 'Intip Dua', 0, 'L', 'Lihat 2 kartu satu lawan.'],
    ['intiptumpukan', 'Intip Tumpukan', 0, '', 'Lihat 3 kartu tertutup teratas.'],
    ['intipskor', 'Intip Skor', 0, 'L', 'Lihat skor satu lawan.'],
    ['intiplogo', 'Intip Logo', 0, 'L', 'Lihat logo terbanyak satu lawan.'],
    ['tukartumpukan', 'Tukar Tumpukan', 0, 'K', 'Tukar 1 kartumu dengan kartu tertutup teratas.'],
    ['tukarterbuka', 'Tukar Terbuka', 0, 'K', 'Tukar 1 kartumu dengan kartu terbuka teratas.'],
    ['tukaracak', 'Tukar Acak', 0, '', 'Tukar 1 kartu acak dengan lawan acak.'],
    ['balikarah', 'Balik Arah', 0, '', 'Urutan giliran berbalik.'],
    ['wajibtertutup', 'Wajib Tertutup', 0, '', 'Pemain berikutnya hanya boleh mengambil dari tumpukan tertutup.'],
    ['kocoktangan', 'Kocok Tangan', 0, 'L', 'Kartu satu lawan dikocok, lalu 1 kartunya diganti dari tumpukan tertutup.'],
    ['tangkis', 'Tangkis', 0, '', 'Batalkan skill berikutnya yang mengenaimu.'],
    ['kuncidiri', 'Kunci Diri', 0, 'K', '1 kartumu tidak bisa diambil atau ditukar selama satu putaran.'],
    ['duapilih', 'Dua Pilih', 0, '', 'Ambil 2 kartu tertutup, lalu buang 2.'],
    ['lemparulang', 'Lempar Ulang', 0, '', 'Lempar dadu sekali lagi.'],
    ['sedotenergi', 'Sedot Energi', 0, '', 'Curi sampai 15 energi dari setiap lawan.'],
    ['vampirenergi', 'Vampir Energi', 1, '', 'Curi semua energi setiap lawan.'],
  ];
  const KARTU = Object.fromEntries(DAFTAR.map(([k, nama, kuat, langkah, teks], i) => [k, { no: i + 1, nama, kuat: !!kuat, langkah, teks }])), KUNCI = DAFTAR.map(x => x[0]);
  const DADU = [0, 2, 3], ANGKA = { 2: { kuat: [3, 4, 10, 11], ringan: [4, 5, 6, 8, 9, 10] }, 3: { kuat: [5, 6, 7, 14, 15, 16], ringan: [7, 8, 9, 12, 13, 14] } }; // jumlah dadu yang boleh jadi angka kartu: kartu kuat memakai yang lebih jarang keluar
  const ENERGI = { sedotenergi: 15, vampirenergi: Infinity }; // hanya diundi kalau Ultimate menyala
  const BERTIGA = ['balikarah', 'adutukar', 'intipsemua']; // tidak berguna saat berdua
  const FASE = ['dadu', 'dpilih', 'dlihat'];

  const PUNGUT = 5, teratas = s => s.open.slice(-PUNGUT); // Pungut dibatasi: memilih dari seluruh buangan terlalu kuat (lihat test/balance-dadu.js)
  let K = null; // alat dari engine.js: random, shuffle, score, merit, takeable, suit, value, note, settle, pull, marah, kuras, tambahEnergi, energi
  const pasang = kit => { K = kit; };

  const kosong = () => ({ efek: [], tahu: [], arah: 1, sudah: false, ulang: false, lagi: false, terakhir: '', mata: null });
  function siapkan(s, n) { // empat kartu aktif untuk satu game: 2 kuat, 2 ringan
    const pilih = kuat => K.shuffle(s, KUNCI.filter(k => KARTU[k].kuat === kuat && !(s.players.length < 3 && BERTIGA.includes(k)) && !(ENERGI[k] && !s.ulti))).slice(0, 2);
    s.dadu = { n, aktif: [...pilih(true), ...pilih(false)].map(k => ({ k, j: 0 })), ...kosong() }; angkai(s);
  }
  function angkai(s) { // angka keempat kartu diacak lagi tiap sesi, tanpa ada yang kembar
    const A = ANGKA[s.dadu.n], pakai = [], ambil = a => { const j = K.shuffle(s, a.filter(x => !pakai.includes(x)))[0]; pakai.push(j); return j; };
    s.dadu.aktif = [...s.dadu.aktif].sort((a, b) => KARTU[b.k].kuat - KARTU[a.k].kuat).map(a => ({ k: a.k, j: ambil(KARTU[a.k].kuat ? A.kuat : A.ringan) })).sort((a, b) => a.j - b.j);
  }
  const bersihkan = s => Object.assign(s.dadu, kosong()); // sesi baru atau sesi selesai

  /* ---------- efek yang sedang berjalan: { k, p: yang terkena, c: kartunya, s: berakhir saat giliran pemain ini mulai } ---------- */
  const efek = (s, k, p) => (s.dadu ? s.dadu.efek.find(e => e.k === k && e.p === p) : undefined), kena = (s, k, p, c) => !!s.dadu && s.dadu.efek.some(e => e.k === k && e.p === p && e.c === c);
  const lepas = (s, e) => { s.dadu.efek = s.dadu.efek.filter(x => x !== e); };
  const beri = (s, e) => { s.dadu.efek = [...s.dadu.efek.filter(x => !(x.k === e.k && x.p === e.p)), e]; }; // efek yang sama menggantikan yang lama
  const bungkam = (s, p) => !!efek(s, 'bungkam', p), terkunci = (s, p, c) => kena(s, 'kuncidiri', p, c), tergembok = (s, p, c) => kena(s, 'gembok', p, c), tertutup = (s, p) => !!efek(s, 'wajibtertutup', p);
  const sasaran = (s, me) => s.players.map((_, i) => i).filter(i => i !== me && !efek(s, 'kebal', i));
  const berikut = (s, p) => { const n = s.players.length; return (p + (s.dadu ? s.dadu.arah : s.oyen ? s.oyen.arah : 1) + n) % n; }; // tanpa dadu, arahnya hanya bisa dibalik Oyen
  // Kartu yang sudah berpindah tangan tidak lagi terkunci, tergembok, terbuka, atau diketahui.
  function rapi(s) { const ada = e => e.c === undefined || s.hands[e.p].includes(e.c); s.dadu.efek = s.dadu.efek.filter(ada); s.dadu.tahu = s.dadu.tahu.filter(ada); return s; }
  const kocok = (s, p) => { K.shuffle(s, s.hands[p]); if (s.dadu) s.dadu.tahu = s.dadu.tahu.filter(t => t.p !== p); };

  /* ---------- giliran ---------- */
  function mulai(s, t) { // giliran jatuh ke t: efek yang habis dilepas, yang kena Lewati dilompati
    const d = s.dadu; d.sudah = d.ulang = d.lagi = false;
    for (let i = 0; i < s.players.length * 2; i++) {
      s.turn = t; d.efek = d.efek.filter(e => e.s !== t); const l = efek(s, 'lewati', t); if (!l) return;
      lepas(s, l); K.note(s, { k: 'lewat', p: t }); t = berikut(s, t);
    }
  }
  function maju(s) { // giliran s.turn selesai
    const d = s.dadu, p = s.turn; d.efek = d.efek.filter(e => !(e.p === p && (e.k === 'gembok' || e.k === 'wajibtertutup')));
    if (d.lagi) { d.lagi = false; d.ulang = false; d.sudah = true; d.mata = null; K.note(s, { k: 'lagi', p }); return; }
    mulai(s, berikut(s, p));
  }
  function lempar(s) {
    const d = s.dadu, p = s.turn; d.mata = Array.from({ length: d.n }, () => K.random(s, 6) + 1); d.sudah = true; s.actor = p; s.ctx = null; s.phase = 'draw';
    const j = d.mata.reduce((a, b) => a + b, 0), a = d.aktif.find(x => x.j === j); K.note(s, { k: 'dadu', p, m: d.mata });
    if (a && bisa(s, p, a.k)) { s.phase = 'dadu'; s.ctx = { k: 'D', id: a.k }; }
    return s;
  }

  // Bisa dipakai sekarang? Kartu yang tidak ada gunanya saat ini tidak ditawarkan.
  function bisa(s, p, k) {
    const d = s.dadu, L = sasaran(s, p).length; if (bungkam(s, p)) return false;
    if (BERTIGA.includes(k) && s.players.length < 3) return false;
    if (k === 'tiru') return !!d.terakhir && bisa(s, p, d.terakhir);
    if (k === 'lemparulang') return !d.ulang;
    if (k === 'mainlagi') return !d.lagi;
    if (k === 'adutukar') return L > 1;
    if (k === 'lewati' || k === 'wajibtertutup') return !efek(s, 'kebal', berikut(s, p));
    if (k === 'gantitangan') return s.stock.length > 4;
    if (k === 'duapilih') return s.stock.length > 2;
    if (k === 'intiptumpukan' || k === 'tukartumpukan') return s.stock.length > 0;
    if (k === 'pungut') return teratas(s).some(K.takeable);
    if (k === 'tukarterbuka') return K.takeable(s.open[s.open.length - 1]);
    if (ENERGI[k]) return sasaran(s, p).some(i => K.energi(s, i) > 0);
    if (KARTU[k].langkah.includes('L') || ['geser', 'tukaracak', 'intipsemua'].includes(k)) return L > 0;
    return true;
  }

  /* ---------- memilih ---------- */
  const selesai = s => { s.ctx = null; return K.settle(rapi(s)); };
  function lanjut(s) { // langkah memilih berikutnya, atau jalankan kalau sudah lengkap
    const x = s.ctx, me = s.actor, l = KARTU[x.id].langkah[x.l];
    if (!l) return jalankan(s);
    if (l === 'L') { const L = sasaran(s, me).filter(i => !x.lawan.includes(i)); if (L.length === 1) { x.lawan.push(L[0]); x.l++; return lanjut(s); } }
    x.butuh = l; s.phase = 'dpilih'; return s;
  }
  // Kartu sendiri yang boleh dipilih di langkah ini. Yang tergembok tidak bisa dibuang.
  const pilihan = (s, me) => { const x = s.ctx, buang = x.butuh === '+' || x.wajib || x.id === 'tukarterbuka'; return [...s.hands[me], ...(x.butuh === '+' ? [x.t] : [])].filter(c => !x.kartu.includes(c) && !(buang && tergembok(s, me, c))); };
  function apply(s, a) {
    const me = s.actor, x = s.ctx;
    if (s.phase === 'dadu') {
      if (a.t === 'abaikan') return selesai(s);
      if (a.t !== 'pakai' || !bisa(s, me, x.id)) return null;
      s.ctx = { k: 'D', id: x.id === 'tiru' ? s.dadu.terakhir : x.id, ...(x.id === 'tiru' ? { tiru: true } : {}), l: 0, kartu: [], lawan: [] }; return lanjut(s);
    }
    if (s.phase === 'dlihat') return a.t === 'lanjut' ? selesai(s) : null;
    if (a.t === 'abaikan') return x.wajib ? null : selesai(s);
    if (a.t === 'kartu' && 'K+'.includes(x.butuh)) {
      if (!pilihan(s, me).includes(a.c)) return null; x.kartu.push(a.c);
      if (x.wajib) return x.kartu.length < 2 ? s : buangDua(s); x.l++; return lanjut(s);
    }
    if (a.t === 'lawan' && x.butuh === 'L') { if (!Number.isInteger(a.to) || x.lawan.includes(a.to) || !sasaran(s, me).includes(a.to)) return null; x.lawan.push(a.to); x.l++; return lanjut(s); }
    if (a.t === 'buta' && x.butuh === 'B') { const c = Number.isInteger(a.i) && s.hands[x.lawan[0]][a.i]; if (!c || terkunci(s, x.lawan[0], c)) return null; x.c = c; x.l++; return lanjut(s); }
    if (a.t === 'terbuka' && x.butuh === 'T') { if (!teratas(s).includes(a.c) || !K.takeable(a.c)) return null; x.t = a.c; x.l++; return lanjut(s); }
    return null;
  }

  /* ---------- efek tiap kartu ---------- */
  const ambilAcak = (s, p, n = 1, hindar = []) => { const H = s.hands[p].filter(c => !terkunci(s, p, c)), baru = H.filter(c => !hindar.includes(c)); return K.shuffle(s, (baru.length >= n ? baru : H).slice()).slice(0, n); };
  const lemah = (s, p, n = 1) => { const H = s.hands[p].slice(), o = []; while (o.length < n) { const c = H.map(c => [c, K.merit(K.score(H.filter(x => x !== c)).total, s.mode)]).sort((a, b) => b[1] - a[1])[0][0]; H.splice(H.indexOf(c), 1); o.push(c); } return o; };
  const kartuAcak = (s, p) => (s.dadu ? ambilAcak(s, p) : K.shuffle(s, s.hands[p].slice()))[0]; // untuk Oyen: kartu yang dikunci pemiliknya tetap aman
  const lupa = s => { if (!s.dadu) return; s.dadu.tahu = []; s.dadu.efek = s.dadu.efek.filter(e => e.c === undefined); }; // semua tangan dibagi ulang: yang pernah diketahui atau dikunci tidak berlaku lagi
  const ganti = (s, p, lama, baru) => { s.hands[p][s.hands[p].indexOf(lama)] = baru; s.fresh[p] = [...s.fresh[p].filter(c => c !== lama), baru]; };
  const pindah = (s, a) => K.note(s, { k: 'pindah', a }); // [dari, ke, jumlah]; -1 tumpukan tertutup, -2 tumpukan terbuka
  function tukar(s, p, P, q, Q) { P.forEach((c, i) => { ganti(s, p, c, Q[i]); ganti(s, q, Q[i], c); }); pindah(s, [[p, q, P.length], [q, p, P.length]]); }
  const taruh = (s, p, c) => { s.hands[p].splice(s.hands[p].indexOf(c), 1); s.fresh[p] = s.fresh[p].filter(x => x !== c); s.open.push(c); K.note(s, { k: 'taruh', p, c }); };
  const kenal = (s, oleh, p, C) => { for (const c of C) if (!s.dadu.tahu.some(t => t.oleh === oleh && t.c === c)) s.dadu.tahu.push({ oleh, p, c }); };
  const sudahTahu = (s, oleh, p) => s.dadu.tahu.filter(t => t.oleh === oleh && t.p === p).map(t => t.c);
  const logo = H => { const n = {}; for (const c of H) { const l = K.suit(c); n[l] = (n[l] || 0) + 100 + K.value(c); } return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; };
  // Pertahanan sasaran. Hasilnya '' (kena), 'tangkis' (batal), atau 'pantul' (berbalik).
  function tahan(s, v) { for (const k of ['pantul', 'tangkis']) { const e = efek(s, k, v); if (e) { lepas(s, e); K.note(s, { k, p: v }); return k; } } return ''; }
  function lihat(s, u, isi, tampil) { // pemakainya melihat lewat lembar; yang memantulkan mendapat kabar rahasia
    if (tampil) { K.note(s, { k: 'kabar', p: u, r: u, lihat: isi, diam: true }); s.phase = 'dlihat'; s.ctx = { k: 'D', id: s.ctx.id, lihat: isi }; rapi(s); return s; } K.note(s, { k: 'kabar', p: u, r: u, lihat: isi }); return selesai(s);
  }
  function buangDua(s) { const me = s.actor; for (const c of s.ctx.kartu) taruh(s, me, c); return selesai(s); }

  function jalankan(s) {
    const d = s.dadu, x = s.ctx, k = x.id, me = s.actor; let u = me, v = x.lawan[0];
    if (k === 'lewati' || k === 'wajibtertutup') v = berikut(s, me);
    if (k === 'tukaracak') { const L = sasaran(s, me); v = L[K.random(s, L.length)]; }
    K.note(s, { k: 'pakai', p: me, id: k, ...(x.tiru ? { tiru: true } : {}), ...(v !== undefined ? { q: v } : {}), ...(x.lawan[1] !== undefined ? { q2: x.lawan[1] } : {}) }); d.terakhir = k; K.marah(s, 'dadu');

    // tanpa sasaran tertentu
    if (k === 'kebal' || k === 'pantul' || k === 'tangkis') { beri(s, { k, p: me, ...(k === 'kebal' ? { s: me } : {}) }); return selesai(s); }
    if (k === 'kuncidiri') { beri(s, { k, p: me, c: x.kartu[0], s: me }); return selesai(s); }
    if (k === 'mainlagi') { d.lagi = true; return selesai(s); }
    if (k === 'balikarah') { d.arah *= -1; return selesai(s); }
    if (k === 'lemparulang') { d.ulang = true; return lempar(s); }
    if (k === 'gantitangan') { const lama = s.hands[me]; s.hands[me] = s.stock.splice(-lama.length); s.fresh[me] = s.hands[me].slice(); s.stock = K.shuffle(s, [...s.stock, ...lama]); pindah(s, [[me, -1, lama.length], [-1, me, lama.length]]); return selesai(s); }
    if (k === 'tukartumpukan') { const c = s.stock.pop(); ganti(s, me, x.kartu[0], c); s.stock.unshift(x.kartu[0]); pindah(s, [[me, -1, 1], [-1, me, 1]]); return selesai(s); } // kartumu masuk ke dasar tumpukan, supaya tidak langsung terambil lagi
    if (k === 'tukarterbuka') { const c = s.open.pop(); ganti(s, me, x.kartu[0], c); s.open.push(x.kartu[0]); pindah(s, [[-2, me, 1], [me, -2, 1]]); return selesai(s); }
    if (k === 'pungut') { s.open.splice(s.open.indexOf(x.t), 1); s.hands[me].push(x.t); s.fresh[me].push(x.t); pindah(s, [[-2, me, 1]]); taruh(s, me, x.kartu[0]); return selesai(s); }
    if (k === 'duapilih') { K.pull(s, me); K.pull(s, me); pindah(s, [[-1, me, 2]]); s.phase = 'dpilih'; s.ctx = { k: 'D', id: k, butuh: 'K', wajib: true, kartu: [], lawan: [] }; return s; }
    if (k === 'intiptumpukan') return lihat(s, me, { tumpukan: s.stock.slice(-3).reverse() }, true);
    if (k === 'geser') { // yang kebal tidak ikut
      const ring = [me]; for (let p = berikut(s, me); p !== me; p = berikut(s, p)) if (!efek(s, 'kebal', p)) ring.push(p); const C = ring.map(p => ambilAcak(s, p)[0]);
      ring.forEach((p, i) => ganti(s, p, C[i], C[(i - 1 + ring.length) % ring.length])); pindah(s, ring.map((p, i) => [p, ring[(i + 1) % ring.length], 1])); return selesai(s);
    }
    if (k === 'intipsemua') { const kartu = []; for (const p of sasaran(s, me)) if (!tahan(s, p)) { const c = ambilAcak2(s, me, p, 1); kenal(s, me, p, c); kartu.push([p, c[0]]); } return kartu.length ? lihat(s, me, { kartu }, true) : selesai(s); }
    if (ENERGI[k]) { let n = 0; for (const p of sasaran(s, me)) if (!tahan(s, p)) { const e = K.kuras(s, p, ENERGI[k]); n += e; if (e) K.note(s, { k: 'sedot', p: me, q: p, n: e }); } K.tambahEnergi(s, me, n); return selesai(s); } // Tangkis dan Pantul melindungi pemiliknya; kelebihannya hangus
    if (k === 'adutukar') { // Pantul: pemakainya yang menggantikan tempatnya
      const L = x.lawan.slice(); for (const i of [0, 1]) { const t = tahan(s, L[i]); if (t === 'tangkis') return selesai(s); if (t) L[i] = me; } if (L[0] !== L[1]) tukar(s, L[0], ambilAcak(s, L[0]), L[1], ambilAcak(s, L[1])); return selesai(s);
    }

    // mengenai satu lawan
    const t = tahan(s, v); if (t === 'tangkis') return selesai(s);
    const balik = t === 'pantul'; if (balik) [u, v] = [v, u]; // u pemakai, v yang terkena
    if (k === 'tukarpilih') tukar(s, u, balik ? lemah(s, u) : x.kartu, v, balik ? ambilAcak(s, v) : [x.c]);
    if (k === 'tukardua') tukar(s, u, balik ? lemah(s, u, 2) : x.kartu, v, ambilAcak(s, v, 2));
    if (k === 'tukaracak') tukar(s, u, ambilAcak(s, u), v, ambilAcak(s, v));
    if (k === 'lewati' || k === 'wajibtertutup') beri(s, { k, p: v });
    if (k === 'bungkam') beri(s, { k, p: v, s: u });
    if (k === 'gembok') beri(s, { k, p: v, c: balik ? ambilAcak(s, v)[0] : x.c });
    if (k === 'bongkar') { const c = ambilAcak2(s, u, v, 1)[0]; beri(s, { k, p: v, c, s: u }); K.note(s, { k: 'buka', p: v, c }); }
    if (k === 'kocoktangan') { // mengocok saja tidak mengubah apa pun, jadi satu kartunya ikut diganti
      kocok(s, v); K.note(s, { k: 'kocok', p: v }); if (s.stock.length) { const c = ambilAcak(s, v)[0]; ganti(s, v, c, s.stock.pop()); s.stock.unshift(c); pindah(s, [[v, -1, 1], [-1, v, 1]]); }
    }
    if (k === 'intipsatu' || k === 'intipdua') { const C = ambilAcak2(s, u, v, k === 'intipsatu' ? 1 : 2); kenal(s, u, v, C); return lihat(s, u, { kartu: C.map(c => [v, c]) }, !balik); }
    if (k === 'intipskor') return lihat(s, u, { skor: [v, K.score(s.hands[v]).total] }, !balik);
    if (k === 'intiplogo') return lihat(s, u, { logo: [v, logo(s.hands[v])] }, !balik);
    return selesai(s);
  }
  // Mengintip mendahulukan kartu yang belum diketahui. Kartu terkunci pun boleh dilihat: yang dilarang hanya diambil dan ditukar.
  function ambilAcak2(s, oleh, p, n) { const tahu = [...sudahTahu(s, oleh, p), ...s.dadu.efek.filter(e => e.k === 'bongkar' && e.p === p).map(e => e.c)], H = s.hands[p], baru = H.filter(c => !tahu.includes(c)); return [...K.shuffle(s, baru.slice()), ...K.shuffle(s, H.filter(c => tahu.includes(c)))].slice(0, n); }

  // Skill kartu remi (3 dan 2 As) yang mengenai pemain dengan Tangkis atau Pantul. Hasilnya true kalau tertahan; pemakainya lalu mengambil kartu tertutup, sama seperti Abaikan.
  function tahanRemi(s, me, v) { const t = tahan(s, v); if (!t) return false; if (t === 'pantul') tukar(s, v, lemah(s, v), me, ambilAcak(s, me)); return true; }

  /* ---------- pemain keluar ---------- */
  function keluar(s, p, to) { // dipanggil setelah kartunya dilepas; to: nomor lama => nomor baru
    const d = s.dadu; s.log = s.log.filter(e => !['pindah', 'pakai', 'kabar'].includes(e.k)); d.efek = d.efek.filter(e => e.p !== p && e.s !== p).map(e => ({ ...e, p: to(e.p), ...(e.s === undefined ? {} : { s: to(e.s) }) }));
    d.tahu = d.tahu.filter(t => t.p !== p && t.oleh !== p).map(t => ({ ...t, p: to(t.p), oleh: to(t.oleh) }));
  }
  function ulangPilih(s) { // pilihannya mungkin menyangkut orang yang pergi: tawarkan lagi dari awal
    const x = s.ctx, me = s.actor; if (s.phase === 'dlihat' || x.wajib) return; const k = x.tiru ? 'tiru' : x.id;
    if (bisa(s, me, k)) { s.phase = 'dadu'; s.ctx = { k: 'D', id: k }; } else { s.ctx = null; s.phase = 'draw'; }
  }

  // Yang boleh dilihat pemain `me`: kartu yang ia ketahui atau yang dibuka untuk semua. Sisanya disembunyikan.
  function view(v, s, me) {
    const d = v.dadu, x = s.ctx, giliranku = s.actor === me && me >= 0; delete d.tahu; for (const e of d.efek) if (e.c !== undefined && e.k !== 'bongkar' && e.p !== me) delete e.c;
    const tahu = new Set([...s.dadu.tahu.filter(t => t.oleh === me).map(t => t.c), ...s.dadu.efek.filter(e => e.k === 'bongkar').map(e => e.c)]);
    v.hands = v.hands.map((h, p) => h.map((c, i) => c || (tahu.has(s.hands[p][i]) ? s.hands[p][i] : '')));
    for (const k of ['ev', 'log']) v[k] = v[k].filter(e => e.r === undefined || e.r === me);
    if (v.ctx && !giliranku) for (const k of ['kartu', 't', 'c', 'lihat']) delete v.ctx[k];
    if (giliranku && x) { const q = s.phase === 'pick' ? x.to : s.phase === 'dpilih' && x.butuh === 'B' ? x.lawan[0] : -1; if (q >= 0) v.ctx.kunci = s.hands[q].map((c, i) => (terkunci(s, q, c) ? i : -1)).filter(i => i >= 0); if (s.phase === 'dpilih' && x.butuh === 'T') v.open = s.open.map((c, i) => (i >= s.open.length - PUNGUT ? c : '')); }
    return v;
  }
  const valid = s => { const d = s.dadu, n = s.players.length, i = x => Number.isInteger(x) && x >= 0 && x < n; return (d.n === 2 || d.n === 3) && Array.isArray(d.aktif) && d.aktif.length === 4 && d.aktif.every(a => KARTU[a.k] && Number.isInteger(a.j)) && Array.isArray(d.efek) && d.efek.every(e => i(e.p) && (e.s === undefined || i(e.s))) && Array.isArray(d.tahu) && d.tahu.every(t => i(t.p) && i(t.oleh)) && (d.arah === 1 || d.arah === -1); };

  // Pilihan aman saat waktunya habis atau pemainnya hilang.
  const otomatis = s => { const x = s.ctx; if (s.phase === 'dlihat') return { t: 'lanjut' }; if (!x.wajib) return { t: 'abaikan' }; const P = pilihan(s, s.actor); return { t: 'kartu', c: P[P.length - 1] }; };

  const api = { DADU, ANGKA, KARTU, KUNCI, BERTIGA, FASE, pasang, siapkan, angkai, bersihkan, mulai, maju, lempar, bisa, apply, pilihan, sasaran, berikut, bungkam, terkunci, tergembok, tertutup, rapi, kocok, kartuAcak, ganti, lupa, ENERGI, tahanRemi, keluar, ulangPilih, view, valid, otomatis };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SelogoDadu = api;
})(typeof self !== 'undefined' ? self : globalThis);
