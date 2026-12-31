// Oyen Mengamuk: satu meteran marah untuk semua pemain, dan kejadian acak begitu meterannya penuh. Selalu aktif. Full Chaos (s.chaos) menambah empat kejadian yang mengacak kartu di tangan.
// Murni, sama seperti engine.js yang memanggilnya. Jam datang dari pemanggil lewat s.jam, jadi hasilnya tetap sama untuk seed dan urutan langkah yang sama.
(function (root) {
  const PENUH = 100, JEDA = 20e3, REHAT = 15e3; // JEDA: sesudah mengusili atau mengelus, per pemain. REHAT: Oyen tidur setelah mengamuk
  const NAIK = { usil: 20, elus: -10, ulti: 10, dadu: 5, remi: 3 }, BARANG = { 7: 15, 0: 10, 1: 8 }, LAIN = 5; // BARANG: nomor di art.JAHIL (7 piano, 0 petasan, 1 klakson), selebihnya LAIN
  const BIASA = ['cakar', 'ekor', 'bongkar', 'zoom', 'rezeki', 'prank', 'bisik'], KHUSUS = ['klepto', 'tornado', 'kasih', 'reset'];
  const NAMA = { cakar: 'Cakar Acak', ekor: 'Kejar Ekor', bongkar: 'Kartu Kebongkar', zoom: 'Zoomies', rezeki: 'Rezeki Oyen', prank: 'Prank Oyen', bisik: 'Bisikan Oyen', klepto: 'Oyen Klepto', tornado: 'Tornado Oyen', kasih: 'Oyen Pilih Kasih', reset: 'Reset Nasib' };
  const TEKS = { cakar: 'Urutan tumpukan buangan diacak.', ekor: 'Arah giliran berbalik.', bongkar: 'Satu putaran: kartu tertutup teratas terlihat semua orang.', zoom: 'Satu putaran: tiap giliran cuma 5 detik.', rezeki: 'Satu putaran: ambil tertutup berarti memilih 1 dari 2 kartu teratas.', prank: 'Marah besar, lalu ketiduran. Tidak ada efek.', bisik: 'Satu pemain dibisiki siapa saja yang memegang As.', klepto: 'Dua pemain acak bertukar satu kartu acak.', tornado: 'Semua pemain mengoper satu kartu acak ke pemain berikutnya.', kasih: 'Satu pemain acak mendapat 75 energi.', reset: 'Semua kartu di tangan dikumpulkan, dikocok, lalu dibagi ulang.' };
  const PELUANG = { energi: { biasa: 60, klepto: 15, tornado: 12, kasih: 10, reset: 3 }, tanpa: { biasa: 60, klepto: 20, tornado: 17, reset: 3 } }; // Full Chaos. "tanpa" dipakai kalau Pilih Kasih tidak bisa keluar
  const KASIH = 75, ZOOM = 5, BISIKAN = 4; // BISIKAN: banyak variasi kalimatnya, lihat web/panggung.js

  let K = null; // alat dari engine.js: random, shuffle, note, arah, berikut, acakKartu, ganti, lupa, energi, bisaEnergi
  const pasang = kit => { K = kit; };
  const baru = () => ({ rage: 0, tidur: 0, jeda: {}, efek: {}, arah: 1, n: 0, akhir: null }); // n dan akhir: sentuhan terakhir, supaya semua layar memainkan gerak yang sama sekali saja
  const pasti = s => { if (!s.oyen) s.oyen = baru(); }; // simpanan dari versi sebelum Oyen mengamuk
  const penuh = s => !!s.oyen && s.oyen.rage >= PENUH, tidur = s => !!s.oyen && (s.jam || 0) < s.oyen.tidur, efek = (s, k) => !!(s.oyen && s.oyen.efek[k]);

  // Begitu 100, amukannya sudah pasti: tidak bisa dielus lagi dan tidak bertambah. Selama tidur juga tidak bertambah.
  function tambah(s, n) { const o = s.oyen; if (!o || penuh(s) || (n > 0 && tidur(s))) return false; const r = Math.max(0, Math.min(PENUH, o.rage + n)), beda = r !== o.rage; o.rage = r; return beda; }
  const jahil = (s, k) => tambah(s, BARANG[k] || LAIN);
  function sentuh(s, p, k) { // usil atau elus, boleh di luar giliran
    const o = s.oyen, id = s.players[p].id; if (penuh(s) || tidur(s) || (o.jeda[id] || 0) > s.jam) return false;
    tambah(s, NAIK[k]); o.jeda[id] = s.jam + JEDA; o.n++; o.akhir = { k, id }; return true;
  }
  const lewat = (s, p) => { if (s.oyen?.pesan?.id === s.players[p].id) delete s.oyen.pesan; }; // gilirannya selesai: bisikannya sudah basi
  const putaran = s => { for (const k of Object.keys(s.oyen?.efek || {})) if (--s.oyen.efek[k] <= 0) delete s.oyen.efek[k]; }; // satu giliran lewat. Satu putaran = sebanyak pemainnya, jadi arah yang berbalik tidak mengubah lamanya

  function bisa(s, k) { // yang tidak ada gunanya sekarang tidak ikut diundi
    if (k === 'cakar') return s.open.length > 1; if (k === 'ekor') return s.players.length > 2;
    if (k === 'bongkar' || k === 'zoom') return !efek(s, k); if (k === 'rezeki') return !efek(s, k) && s.stock.length > 1;
    if (k === 'kasih') return s.players.some((_, i) => K.bisaEnergi(s, i)); return true;
  }
  function undi(s) {
    const biasa = BIASA.filter(k => bisa(s, k)), satu = () => biasa[K.random(s, biasa.length)]; if (!s.chaos) return satu();
    const w = Object.entries(bisa(s, 'kasih') ? PELUANG.energi : PELUANG.tanpa); let x = K.random(s, w.reduce((t, e) => t + e[1], 0)); for (const [k, n] of w) if ((x -= n) < 0) return k === 'biasa' ? satu() : k;
  }

  const waktunya = s => penuh(s);
  function amuk(s, k = undi(s)) { // satu kejadian, langsung beres
    const o = s.oyen, n = s.players.length; o.rage = 0; const cerita = (x = {}) => K.note(s, { k: 'amuk', e: k, ...x });
    if (k === 'cakar') { K.shuffle(s, s.open); return cerita(); }
    if (k === 'ekor') { if (s.dadu) s.dadu.arah *= -1; else o.arah *= -1; return cerita(); }
    if (k === 'bongkar' || k === 'zoom' || k === 'rezeki') { o.efek[k] = n; return cerita(); }
    if (k === 'bisik') { const p = K.random(s, n), as = s.hands.map((h, i) => (i !== p && h.some(c => c[0] === 'A') ? i : -1)).filter(i => i >= 0), v = K.random(s, BISIKAN); o.pesan = { id: s.players[p].id, as: as.map(i => s.players[i].id), v }; cerita({ p }); return K.note(s, { k: 'bisik', p, r: p, as, v }); } // r: hanya sampai ke orangnya. pesan: disimpan sampai gilirannya lewat, supaya di satu layar terbaca saat perangkatnya sudah di tangannya
    if (k === 'klepto') { const p = K.random(s, n), q = (p + 1 + K.random(s, n - 1)) % n, a = K.acakKartu(s, p), b = K.acakKartu(s, q); K.ganti(s, p, a, b); K.ganti(s, q, b, a); return cerita({ p, q }); }
    if (k === 'tornado') { const ring = [s.turn]; for (let p = K.berikut(s, s.turn); p !== s.turn; p = K.berikut(s, p)) ring.push(p); const C = ring.map(p => K.acakKartu(s, p)); ring.forEach((p, i) => K.ganti(s, p, C[i], C[(i - 1 + n) % n])); return cerita({ arah: K.arah(s) }); }
    if (k === 'kasih') { const L = s.players.map((_, i) => i).filter(i => K.bisaEnergi(s, i)), p = L[K.random(s, L.length)]; K.energi(s, p, KASIH); return cerita({ p }); }
    if (k === 'reset') { const jumlah = s.hands.map(h => h.length), C = K.shuffle(s, s.hands.flat()); s.hands = jumlah.map(j => C.splice(0, j)); s.fresh = s.hands.map(h => h.slice()); K.lupa(s); return cerita(); }
    return cerita(); // prank
  }

  function keluar(s, id) { const o = s.oyen; if (!o) return; delete o.jeda[id]; if (o.akhir?.id === id) o.akhir = null; if (o.pesan?.id === id) delete o.pesan; else if (o.pesan) o.pesan.as = o.pesan.as.filter(i => i !== id); for (const k of Object.keys(o.efek)) o.efek[k] = Math.min(o.efek[k], s.players.length); }
  const view = (v, s, me) => { if (v.oyen?.pesan && v.oyen.pesan.id !== s.players[me]?.id) delete v.oyen.pesan; if (efek(s, 'bongkar') && s.stock.length) v.stock[s.stock.length - 1] = s.stock[s.stock.length - 1]; if (v.ctx?.dua && s.actor !== me) delete v.ctx.dua; return v; };
  const valid = s => { const o = s.oyen; return o === undefined || (o.rage >= 0 && o.rage <= PENUH && Number.isFinite(o.tidur) && (o.arah === 1 || o.arah === -1) && !!o.jeda && !!o.efek && Object.keys(o.efek).every(k => ['bongkar', 'zoom', 'rezeki'].includes(k) && o.efek[k] > 0)); };

  const api = { PENUH, JEDA, REHAT, NAIK, BARANG, LAIN, BIASA, KHUSUS, NAMA, TEKS, PELUANG, KASIH, ZOOM, BISIKAN, pasang, baru, pasti, penuh, tidur, efek, tambah, jahil, sentuh, lewat, putaran, bisa, undi, waktunya, amuk, keluar, view, valid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SelogoOyen = api;
})(typeof self !== 'undefined' ? self : globalThis);
