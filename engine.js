// Aturan SELOGO. Murni: state masuk, state baru keluar. Dipakai oleh app.js dan bisa dites di Node.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, D = node ? require('./dadu.js') : root.SelogoDadu; // Mode Dadu; tidak menyentuh apa pun kalau s.dadu tidak ada
  const U = node ? require('./ultimate.js') : root.SelogoUlti, O = node ? require('./oyen.js') : root.SelogoOyen, W = node ? require('./tempo.js') : root.SelogoTempo; // Ultimate (hanya kalau s.ult ada), Oyen (selalu), dan lama tiap kejadian
  const SUITS = ['S', 'H', 'C', 'D'];
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const LOOKS = 8; // jumlah avatar; daftarnya di art.js (FOLK) dan tokoh.js (CAST)
  const MAKS = 6; // pemain terbanyak di satu meja
  const rank = c => c.slice(0, -1);
  const suit = c => c.slice(-1);
  const isCard = c => typeof c === 'string' && /^(10|[2-9JQKA])[SHCD]$/.test(c);
  const value = c => { const r = rank(c); return r === 'A' ? 11 : 'JQK'.includes(r) ? 10 : +r; };
  const isAce = c => rank(c) === 'A';
  // Kartu yang boleh dikorek dari dalam tumpukan terbuka dengan skill. 2, 3, dan 4 tidak termasuk.
  const takeable = c => !!c && !['2', '3', '4'].includes(rank(c));
  // Kartu teratas tumpukan terbuka yang boleh diambil di awal giliran. 2 dan 3 yang ditinggal tanpa ditimpa menjadi hak pemain berikutnya; hanya 4 yang tidak bisa.
  const ambilan = c => !!c && rank(c) !== '4';
  // Yang boleh diatur host: skill mana yang jalan (2, 3, 4, dan dua As), dan batas waktu giliran dalam detik (0 = tanpa batas).
  const SKILL = '234A', TIMER = [0, 10, 15, 20, 30];
  const susun = x => (typeof x === 'string' ? [...SKILL].filter(k => x.includes(k)).join('') : SKILL), aktif = (s, k, p) => susun(s.skill).includes(k) && !(p >= 0 && D.bungkam(s, p));

  // Pengacak sfc32. State-nya ikut disimpan di permainan, jadi seed + langkah yang sama selalu memberi hasil yang sama.
  const newSeed = () => Array.from(root.crypto.getRandomValues(new Uint32Array(4)));
  function random(s, n) {
    let [a, b, c, d] = s.rng;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    s.rng = [a, b, c, d];
    return Math.floor(((t >>> 0) / 4294967296) * n);
  }
  const shuffle = (s, a) => { // Fisher-Yates
    for (let i = a.length - 1; i > 0; i--) { const j = random(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // Satu logo jadi plus, logo lain jadi minus. Logo plus = yang memberi skor terbaik.
  function score(hand) {
    if (!hand.length) return { total: 0, suit: null };
    const all = hand.reduce((t, c) => t + value(c), 0);
    let best = null;
    for (const s of SUITS) {
      const own = hand.filter(c => suit(c) === s);
      if (!own.length) continue;
      const total = 2 * own.reduce((t, c) => t + value(c), 0) - all;
      if (!best || total > best.total || (total === best.total && own.length > best.n)) best = { total, suit: s, n: own.length };
    }
    return { total: best.total, suit: best.suit };
  }

  // Makin besar makin bagus. null = belum ikut main di sesi itu. Di Maks 31, lewat dari 31 jatuh ke bawah, makin jauh makin bawah.
  const merit = (total, mode) => total === null ? -1e6 : mode === 31 && total > 31 ? -1000 - total : total;

  function create({ mode, sessions, players, seed, skill, timer, dadu, ulti, chaos, gantian, jam }) { // gantian: satu layar dipakai lebih dari satu orang. jam: jam pemanggilnya, dalam ms
    const s = {
      ver: 1, gid: newSeed()[0].toString(36), rng: seed || newSeed(), v: 0, mode, sessions, session: 0, skill: susun(skill), timer: TIMER.includes(timer) ? timer : 0, jam: jam || 0, vg: 0, ...(ulti ? { ulti: true } : {}), ...(chaos ? { chaos: true } : {}), ...(gantian ? { gantian: true } : {}),
      players: players.map(p => ({ id: p.id, name: p.name, seat: p.seat, look: p.look ?? p.seat, ...(p.bot ? { bot: p.bot } : {}) })).sort((a, b) => a.seat - b.seat),
      starter: 0, results: [], log: [],
    };
    for (let i = 0; i < 16; i++) random(s, 2); // panaskan pengacak
    s.starter = random(s, players.length);
    if (dadu === 2 || dadu === 3) D.siapkan(s, dadu);
    return deal(s);
  }

  function note(s, e) { s.ev.push(e); s.log.push(e); if (s.log.length > 40) s.log.shift(); }

  function deal(s) {
    const n = s.players.length;
    s.v++; s.session++; s.ev = []; s.oyen = O.baru(); for (const k of ['usai', 'sela', 'lewat']) delete s[k]; if (s.dadu) { D.bersihkan(s); if (s.session > 1) D.angkai(s); }
    s.stock = shuffle(s, SUITS.flatMap(x => RANKS.map(r => r + x)));
    s.hands = Array.from({ length: n }, () => s.stock.splice(-4));
    s.fresh = s.hands.map(() => []);
    s.open = []; s.last = false; s.drawn = false; s.turn = s.starter;
    note(s, { k: s.session === 1 ? 'spin' : 'lead', p: s.starter, n: s.session });
    if (s.ulti) U.baru(s);
    return beres(settle(s));
  }

  // Ambil dari tumpukan tertutup. Kalau pas habis di tengah skill, tumpukan terbuka dikocok sekali untuk pengganti.
  function pull(s, p) {
    if (!s.stock.length) {
      const top = s.open.pop();
      s.stock = shuffle(s, s.open); s.open = top ? [top] : []; s.last = true;
    }
    const c = s.stock.pop();
    if (c) { s.hands[p].push(c); s.fresh[p].push(c); }
  }
  const remove = (a, c) => a.splice(a.indexOf(c), 1);

  // Arah giliran bisa berbalik karena skill dadu atau karena Oyen mengejar ekornya.
  const arah = s => (s.dadu ? s.dadu.arah : s.oyen ? s.oyen.arah : 1), berikut = (s, p) => (p + arah(s) + s.players.length) % s.players.length;
  // Semua yang tangannya pas target, menurut urutan giliran. Satu kejadian Oyen bisa membuat beberapa pemain menang bersamaan.
  function juara(s) { const J = []; let p = s.turn; do { if (s.hands[p].length === 4 && score(s.hands[p]).total === s.mode) J.push(p); p = berikut(s, p); } while (p !== s.turn); return J; }
  const winner = s => { const J = juara(s); return J.length ? J[0] : -1; };

  // Kartu 4 = perisai: selama dipegang, semua kartu pemiliknya aman dari pemegang 2 As. Sekali menahan, kartunya terbuang.
  // Hasilnya kartu 4 yang akan terpakai, atau null. Kalau punya lebih dari satu, dipilih yang paling tidak berguna. Yang digembok tidak bisa dibuang, jadi tidak bisa menahan.
  function perisai(s, p) {
    if (!aktif(s, '4', p)) return null; const H = s.hands[p], nilai = c => merit(score(H.filter(x => x !== c)).total, s.mode);
    return H.filter(c => rank(c) === '4' && !D.tergembok(s, p, c)).sort((a, b) => nilai(b) - nilai(a))[0] || null;
  }

  // Dipanggil setelah tiap perubahan kartu: cek menang, cek pasif 2 As, lalu tentukan langkah berikutnya.
  function settle(s) {
    const n = s.players.length;
    s.ctx = null;
    const J = juara(s);
    if (J.length) return menang(s, J);
    for (let k = 0; k < n; k++) {
      const p = (s.turn + k) % n;
      if (aktif(s, 'A', p) && s.hands[p].filter(isAce).length >= 2) { s.phase = 'ace'; s.actor = p; return s; }
    }
    s.actor = s.turn;
    if (s.usai) return usai(s);
    if (!s.drawn) { if (s.dadu && !s.dadu.sudah) return D.lempar(s); s.phase = 'draw'; return s; }
    if (s.hands[s.turn].length > 4) { s.phase = 'discard'; return s; }
    s.fresh[s.turn] = [];
    if (!s.stock.length || s.last) return finish(s, 'stock');
    U.tambah(s, s.turn, U.DAPAT.giliran); O.lewat(s, s.turn); O.putaran(s); s.usai = 1;
    return usai(s);
  }

  // Akhir giliran, satu per satu dan tidak pernah bersamaan: kemenangan sudah dicek oleh settle(), lalu Oyen, lalu perebutan Ultimate, baru giliran berikutnya. s.usai mencatat sudah sampai mana.
  function usai(s) {
    if (s.usai === 1) { s.usai = 2; if (O.waktunya(s)) { U.foto(s, true); O.amuk(s); s.oyen.tidur = s.jam + W.tampil(s) + O.REHAT; return settle(s); } } // kartunya mungkin berubah: cek menang dan 2 As lagi
    if (s.usai === 2) { s.usai = 3; if (U.waktunya(s) && U.mulai(s)) return s; }
    if (!s.stock.length || s.last) return finish(s, 'stock'); // bisa habis oleh rantai 2 As sesudah Oyen mengamuk
    delete s.usai; s.drawn = false; if (s.dadu) D.maju(s); else s.turn = berikut(s, s.turn);
    lompati(s); U.foto(s); return settle(s);
  }
  function lompati(s) { // yang kemenangannya baru saja dibatalkan kehilangan satu giliran
    for (let i = s.lewat ? s.lewat.length : 0; i > 0; i--) { const k = s.lewat.indexOf(s.players[s.turn].id); if (k < 0) break; s.lewat.splice(k, 1); note(s, { k: 'lewat', p: s.turn }); if (s.dadu) D.mulai(s, berikut(s, s.turn)); else s.turn = berikut(s, s.turn); }
    if (s.lewat && !s.lewat.length) delete s.lewat;
  }

  /* ---------- menang, dan Putar Balik Waktu ---------- */
  function menang(s, J) { // selama ada lawan yang memegang Putar Balik Waktu, kemenangannya baru sementara: belum dicatat di hasil
    const h = U.penangkal(s, J); if (h < 0) return finish(s, 'target', J);
    s.phase = 'menang'; s.actor = h; s.ctx = { k: 'U', juara: J.map(p => s.players[p].id), hak: s.players[h].id, buka: null, habis: null }; note(s, { k: 'juara', p: J[0], n: s.mode, ...(J.length > 1 ? { j: J } : {}) }); return s;
  }
  const sah = s => finish(s, 'target', s.ctx.juara.map(i => U.di(s, i)), true); // jendelanya lewat tanpa dipakai
  function batal(s, J, dariOyen) { // kartunya sudah kembali (lihat U.putar). Pemenangnya kehilangan giliran; kejadian Oyen yang dibatalkan tidak diulang
    delete s.usai; delete s.sela; const id = J.map(p => s.players[p].id); s.drawn = false;
    if (dariOyen) { s.lewat = id; s.drawn = true; s.usai = 2; return settle(s); }
    if (J.includes(s.turn)) { note(s, { k: 'lewat', p: s.turn }); s.lewat = id.filter(i => i !== s.players[s.turn].id); s.usai = 1; s.drawn = true; } else { s.lewat = id; U.foto(s); } // gilirannya sendiri: langsung ke akhir giliran, tanpa energi. Giliran orang lain: orang itu mengulang gilirannya
    if (!s.lewat.length) delete s.lewat; return settle(s);
  }

  // Peringkat dari daftar skor: 1 = terbaik, skor sama berbagi peringkat.
  const place = (totals, mode) => { const m = totals.map(t => merit(t, mode)); return m.map(x => 1 + m.filter(y => y > x).length); };

  function finish(s, why, J, lanjut) { // J: semua yang pas target. lanjut: perayaannya sudah berjalan sejak menang sementara
    const n = s.players.length; let w = J && J[0];
    // Ronde bisa berhenti saat ada yang masih pegang 5 kartu: buang satu yang hasilnya paling bagus.
    s.hands.forEach((h, p) => {
      while (h.length > 4) {
        const worst = h.map(c => [c, merit(score(h.filter(x => x !== c)).total, s.mode)]).sort((a, b) => b[1] - a[1])[0][0];
        remove(h, worst); s.open.push(worst);
      }
    });
    const totals = s.hands.map(h => score(h).total), ranks = place(totals, s.mode);
    if (w === undefined) for (let k = 1; k <= n; k++) { const p = (s.turn + k) % n; if (ranks[p] === 1) { w = p; break; } }
    s.results.push({ totals, ranks, win: w, why });
    s.starter = w; s.actor = -1; s.ctx = null; if (s.dadu) D.bersihkan(s); for (const k of ['usai', 'sela', 'lewat']) delete s[k]; if (s.ult) { delete s.ult.foto; s.ult.minta = []; } if (s.oyen) { s.oyen.efek = {}; delete s.oyen.pesan; }
    s.phase = s.session >= s.sessions ? 'over' : 'end';
    note(s, { k: 'win', p: w, n: totals[w], why, ...(J && J.length > 1 ? { j: J } : {}), ...(lanjut ? { lanjut } : {}) });
    return s;
  }

  // Mengembalikan state baru, atau null kalau langkahnya tidak sah. a.kini: jam pemanggilnya, dipakai untuk semua tenggat dan jeda, jadi mesinnya sendiri tidak pernah melihat jam.
  function apply(prev, a) { const s = langkah(prev, a); if (!s || a.t === 'next') return s; beres(s); if (!(RINGAN.includes(a.t) && s.phase === prev.phase)) s.vg = s.v; return s; }
  function beres(s) { if (s.dadu) D.rapi(s); if (s.ult) { U.periksa(s); U.waktu(s, W.tampil(s)); } return s; }
  const BEBAS = ['usil', 'elus', 'jahil', 'klaim', 'ambil', 'siap', 'putar', 'habis'], RINGAN = ['usil', 'elus', 'jahil', 'klaim']; // BEBAS: boleh di luar giliran. RINGAN: tidak mengganggu langkah pemain yang sedang bermain, jadi langkahnya yang masih di perjalanan tetap berlaku (s.vg)
  function bebas(s, a) {
    const p = a.p, main = Number.isInteger(p) && p >= 0 && p < s.players.length; if (s.actor < 0 || (!main && a.t !== 'habis')) return null; const biasa = !U.PANGGUNG.includes(s.phase); s.v++;
    if (a.t === 'usil' || a.t === 'elus') return biasa && O.sentuh(s, p, a.t) ? s : null;
    if (a.t === 'jahil') return O.jahil(s, a.i) ? s : null; // hanya dari pemanggilnya sendiri, sesudah barangnya benar-benar dipakai
    if (!s.ult) return null;
    return { klaim: U.klaim, ambil: U.ambil, siap: U.siap, putar: U.putar, habis: U.habis }[a.t](s, ...(a.t === 'habis' ? [] : [p, a]));
  }
  const tanpaSasaran = (s, me) => !!s.dadu && !D.sasaran(s, me).length; // semua lawan sedang kebal
  function langkah(prev, a) {
    if (!a || typeof a.t !== 'string') return null;
    const s = JSON.parse(JSON.stringify(prev));
    s.ev = []; O.pasti(s); s.jam = Math.max(s.jam || 0, Number.isFinite(a.kini) ? a.kini : 0);
    if (a.t === 'next') { if (s.phase !== 'end') return null; for (const p of a.baru || []) ajak(s, p); return deal(s); }
    if (BEBAS.includes(a.t)) return bebas(s, a);
    if (a.p !== s.actor || U.PANGGUNG.includes(s.phase)) return null;
    s.v++; delete s.players[s.actor].skip;
    const me = s.actor, hand = s.hands[me], n = s.players.length;
    if (D.FASE.includes(s.phase)) return D.apply(s, a);
    switch (s.phase + ':' + a.t) {
      case 'draw:ulti':
        return U.aktifkan(s);
      case 'umata:pilih': case 'utakdir:pilih': case 'uminta:pilih':
        return U.pilih(s, a.c);
      case 'draw:stock':
        if (O.efek(s, 'rezeki') && s.stock.length > 1) { s.phase = 'rezeki'; s.ctx = { k: 'O', dua: s.stock.slice(-2).reverse() }; return s; } // yang pertama = yang teratas
        pull(s, me); s.drawn = true; note(s, { k: 'draw', p: me });
        return settle(s);
      case 'rezeki:rezeki': // yang tidak dipilih tetap di tempatnya
        if (!s.ctx.dua.includes(a.c)) return null; remove(s.stock, a.c); hand.push(a.c); s.fresh[me].push(a.c); s.drawn = true; note(s, { k: 'draw', p: me });
        return settle(s);
      case 'draw:open': {
        const top = s.open[s.open.length - 1];
        if (!ambilan(top) || D.tertutup(s, me)) return null;
        s.open.pop(); hand.push(top); s.fresh[me].push(top); s.drawn = true;
        note(s, { k: 'take', p: me, c: top });
        return settle(s);
      }
      case 'discard:discard': {
        if (!hand.includes(a.c) || D.tergembok(s, me, a.c)) return null;
        remove(hand, a.c); s.open.push(a.c);
        s.fresh[me] = s.fresh[me].filter(c => c !== a.c);
        note(s, { k: 'drop', p: me, c: a.c });
        if (winner(s) >= 0) return settle(s);
        if (rank(a.c) === '2' && aktif(s, '2', me) && s.open.some(takeable)) { s.phase = 'two'; return s; }
        if (rank(a.c) === '3' && aktif(s, '3', me) && !tanpaSasaran(s, me)) { s.phase = 'target'; s.ctx = { k: '3' }; return s; }
        return settle(s);
      }
      case 'two:take': {
        if (!s.open.includes(a.c) || !takeable(a.c)) return null;
        remove(s.open, a.c); hand.push(a.c); s.fresh[me].push(a.c);
        note(s, { k: 'two', p: me }); U.tambah(s, me, U.DAPAT.dua); O.tambah(s, O.NAIK.remi);
        return settle(s);
      }
      case 'two:skip':
        return settle(s);
      case 'target:skip':
        return s.ctx.k === '3' ? settle(s) : null;
      case 'ace:drop':
        if (!hand.includes(a.c) || !isAce(a.c) || D.tergembok(s, me, a.c)) return null;
        remove(hand, a.c); s.open.push(a.c);
        s.fresh[me] = s.fresh[me].filter(c => c !== a.c);
        note(s, { k: 'ace', p: me, c: a.c });
        if (winner(s) >= 0) return settle(s);
        if (tanpaSasaran(s, me)) { pull(s, me); return settle(s); }
        s.phase = 'target'; s.ctx = { k: 'A' };
        return s;
      case 'target:target':
        if (!Number.isInteger(a.to) || a.to < 0 || a.to >= n || a.to === me || (s.dadu && !D.sasaran(s, me).includes(a.to))) return null;
        O.tambah(s, O.NAIK.remi); if (s.dadu && D.tahanRemi(s, me, a.to)) { pull(s, me); return settle(s); }
        if (s.ctx.k === 'A') { // tertahan kartu 4: penyerangnya tidak melihat apa-apa, dan keduanya mengambil kartu tertutup
          const c = perisai(s, a.to); if (c) {
            remove(s.hands[a.to], c); s.open.push(c); s.fresh[a.to] = s.fresh[a.to].filter(x => x !== c);
            note(s, { k: 'perisai', p: a.to, q: me, c }); U.tambah(s, a.to, U.DAPAT.tangkis);
            pull(s, a.to); pull(s, me);
            return settle(s);
          }
        }
        D.kocok(s, a.to); // posisi lama tidak membocorkan apa-apa
        s.ctx.to = a.to; s.phase = 'pick';
        note(s, { k: 'aim', p: me, q: a.to, by: s.ctx.k });
        return s;
      case 'pick:pick': {
        const c = Number.isInteger(a.i) && s.hands[s.ctx.to][a.i];
        if (!c || D.terkunci(s, s.ctx.to, c)) return null;
        s.ctx.c = c; s.phase = 'peek';
        return s;
      }
      case 'peek:accept': {
        const { to, c } = s.ctx; U.tambah(s, me, s.ctx.k === 'A' ? U.DAPAT.as : U.DAPAT.tiga); U.tambah(s, to, U.DAPAT.korban);
        remove(s.hands[to], c); s.fresh[to] = s.fresh[to].filter(x => x !== c);
        hand.push(c); s.fresh[me].push(c);
        note(s, { k: 'steal', p: me, q: to });
        pull(s, to);
        return settle(s);
      }
      case 'pick:ignore':
        if (s.ctx.k !== 'A') return null; // kartu 3 harus dilihat dulu
      // eslint-disable-next-line no-fallthrough
      case 'peek:ignore':
        note(s, { k: 'ignore', p: me, q: s.ctx.to });
        pull(s, me);
        return settle(s);
    }
    return null;
  }

  // Yang datang di tengah permainan duduk mulai sesi berikutnya. Sesi yang terlewat tidak punya skor dan dihitung peringkat terakhir.
  const duduk = s => { const at = seats(s.players.length); s.players.forEach((p, i) => { p.seat = at[i]; }); };
  function ajak(s, p) {
    if (s.players.length >= MAKS || s.players.some(q => q.id === p.id)) return;
    s.players.push({ id: p.id, name: p.name, seat: 0, look: p.look, ...(p.bot ? { bot: p.bot } : {}) }); duduk(s);
    for (const r of s.results) { r.totals.push(null); r.ranks = place(r.totals, s.mode); }
  }

  // Yang boleh dilihat pemain `me` (-1 = penonton). Kartu tersembunyi jadi '' sehingga jumlahnya tetap terbaca.
  function view(s, me) {
    const v = JSON.parse(JSON.stringify(s));
    delete v.rng; for (const k of ['ev', 'log']) v[k] = v[k].filter(e => e.r === undefined || e.r === me); // e.r: kabar rahasia untuk satu orang
    if (s.phase === 'end' || s.phase === 'over') { v.stock = v.stock.map(() => ''); if (v.dadu) delete v.dadu.tahu; return U.view(v, s, me); }
    const mine = s.actor === me && me >= 0;
    v.stock = s.stock.map(() => '');
    v.hands = s.hands.map((h, p) => (p === me || (mine && s.phase === 'pick' && s.ctx.k === 'A' && s.ctx.to === p) ? h : h.map(() => '')));
    v.fresh = s.fresh.map((f, p) => (p === me ? f : []));
    if (!(mine && s.phase === 'two')) v.open = s.open.map((c, i) => (i === s.open.length - 1 ? c : ''));
    if (v.ctx && !mine) delete v.ctx.c; if (v.sela?.ctx) v.sela.ctx = null; // langkah yang sedang terpotong tidak perlu diketahui siapa pun
    return U.view(O.view(s.dadu ? D.view(v, s, me) : v, s, me), s, me);
  }

  // Simpanan lama atau data ruang bisa rusak: pastikan bentuknya benar dan 52 kartu ada tepat satu kali.
  function valid(s) {
    try {
      const n = s.players.length, all = [...s.stock, ...s.open, ...s.hands.flat()];
      return s.ver === 1 && n >= 2 && n <= MAKS && (s.mode === 41 || s.mode === 31) && s.hands.length === n && s.fresh.length === n
        && (s.skill === undefined || s.skill === susun(s.skill)) && (s.timer === undefined || TIMER.includes(s.timer)) && Array.isArray(s.log) && Array.isArray(s.ev) && Array.isArray(s.results) && s.rng.length === 4
        && (s.dadu === undefined || D.valid(s)) && O.valid(s) && U.valid(s) && s.players.every(p => typeof p.name === 'string' && p.seat >= 0 && p.seat < MAKS && (p.look === undefined || (Number.isInteger(p.look) && p.look >= 0 && p.look < LOOKS)) && (p.bot === undefined || [1, 2, 3].includes(p.bot))) && s.turn >= 0 && s.turn < n && s.actor >= -1 && s.actor < n
        && ['draw', 'discard', 'two', 'ace', 'target', 'pick', 'peek', 'end', 'over', 'rezeki', ...(s.dadu ? D.FASE : []), ...(s.ult ? [...U.FASE, ...U.PANGGUNG] : [])].includes(s.phase)
        && all.length === 52 && all.every(isCard) && new Set(all).size === 52;
    } catch { return false; }
  }

  // Batas waktu giliran yang berlaku sekarang, dalam detik. Zoomies memendekkannya untuk satu putaran; memilih dari puluhan kartu dengan Ultimate selalu diberi waktu yang cukup.
  const waktu = s => { const t = O.efek(s, 'zoom') ? O.ZOOM : s.timer || 0; return t && U.FASE.includes(s.phase) ? Math.max(t, U.PILIH / 1000) : t; };

  // Kursi: 2 pemain berhadapan, selebihnya berurutan searah jarum jam. Sampai 4 pemain mejanya persegi, 5-6 pemain persegi panjang (1-2-1-2).
  const seats = n => (n === 2 ? [0, 2] : Array.from({ length: n }, (_, k) => k));

  // Buangan terbaik dari kartu di tangan, dan skor yang tersisa setelahnya.
  function best(hand, mode) {
    if (hand.length < 5) return { c: null, total: score(hand).total };
    return hand.map(c => ({ c, total: score(hand.filter(x => x !== c)).total })).sort((a, b) => merit(b.total, mode) - merit(a.total, mode))[0];
  }
  // Skor terbaik kalau kartu c masuk ke tangan.
  const gain = (hand, c, mode) => best([...hand, c], mode).total;

  // Waktunya habis saat memilih kartu: hasilnya seperti mengambil kartu biasa. Hanya Mata Sang Pencuri yang tetap mencuri, dari lawan acak.
  function pilihkan(s) {
    if (s.phase === 'rezeki') return { t: 'rezeki', c: s.ctx.dua[0] }; const x = { rng: s.rng.slice() }, dari = s.phase === 'umata' ? U.pilihan(s) : s.stock; // salinan pengacak, supaya state-nya tidak tersentuh di luar apply()
    return { t: 'pilih', c: dari[random(x, dari.length)] || U.pilihan(s)[0] };
  }

  // Melewati giliran pemain yang hilang: ambil kartu tertutup lalu buang kartu itu lagi, tanpa memakai skill.
  // habis: waktunya habis saat memilih skill dadu, jadi hanya skillnya yang diabaikan dan gilirannya tetap berjalan.
  const sampai = (s, kini) => (kini > (s.jam || 0) ? { ...s, jam: kini } : s);
  function pass(prev, habis, jam) {
    prev = sampai(prev, jam); const p = prev.actor, ev = []; let s = prev; if (p < 0) return null; const kini = prev.jam || 0;
    if (U.PANGGUNG.includes(prev.phase)) { if (prev.ctx.siap === false) s = apply(s, { t: 'siap', p }) || s; return apply(s, { t: 'habis', kini: Math.max(kini, s.ctx.habis || 0) }); } // panggung tidak pernah macet: yang belum memilih dipilihkan
    const dadu = habis && D.FASE.includes(prev.phase); let buang = false; // sudah membuang: kalau giliran berikutnya jatuh ke orang yang sama lagi (Lewati, Main Lagi), berhenti di situ
    for (let i = 0; i < 60 && s.actor === p && !(dadu && !D.FASE.includes(s.phase)) && !U.PANGGUNG.includes(s.phase) && !(buang && ['draw', 'dadu'].includes(s.phase)); i++) {
      if (D.FASE.includes(s.phase)) { const x = apply(s, { ...D.otomatis(s), p }); if (!x) break; ev.push(...x.ev); s = x; continue; }
      if (s.phase === 'rezeki' || U.FASE.includes(s.phase)) { const x = apply(s, { ...pilihkan(s), p }); if (!x) break; ev.push(...x.ev); s = x; continue; }
      const H = s.hands[p].filter(c => !D.tergembok(s, p, c)), f = s.fresh[p].filter(c => H.includes(c)), third = s.ctx && s.ctx.k === '3';
      const a = { draw: { t: 'stock' }, discard: { t: 'discard', c: f[f.length - 1] || H[H.length - 1] }, two: { t: 'skip' }, ace: { t: 'drop', c: H.filter(isAce).pop() },
        target: third ? { t: 'skip' } : { t: 'target', to: s.dadu ? D.sasaran(s, p)[0] : (p + 1) % s.players.length }, pick: third ? { t: 'pick', i: s.hands[s.ctx.to || 0].findIndex(c => !D.terkunci(s, s.ctx.to, c)) } : { t: 'ignore' }, peek: { t: 'ignore' } }[s.phase];
      const x = a && apply(s, { ...a, p }); if (!x) break; if (s.phase === 'discard') buang = true; ev.push(...x.ev); s = x;
    }
    if (s === prev) return null; s.v = s.vg = prev.v + 1; s.ev = ev; s.players[p].skip = true; return s; // tandanya hilang begitu ia bermain lagi
  }

  // Pemain keluar di tengah permainan: kartunya dikocok kembali ke tumpukan tertutup, sisanya lanjut tanpa dia.
  function quit(prev, p, jam) {
    prev = sampai(prev, jam); const n = prev.players.length; if (!(p >= 0 && p < n) || prev.phase === 'over') return null;
    if (prev.phase === 'menang' && [prev.ctx.hak, ...prev.ctx.juara].includes(prev.players[p].id)) { // pemegang Putar Balik Waktu atau pemenangnya yang pergi: kemenangannya disahkan dulu
      const s = pass(prev), q = s.phase === 'over' ? s : quit(s, p); if (q && q !== s) { q.v = q.vg = prev.v + 1; q.ev = [...s.ev, ...q.ev]; } return q;
    }
    if (n < 3) return null;
    const s = JSON.parse(JSON.stringify(prev)), who = s.players[p].name, pid = s.players[p].id, to = i => (i > p ? i - 1 : i === p ? p % (n - 1) : i), mundur = arah(s) < 0;
    const maju = i => (i !== p ? to(i) : mundur ? (p - 1 + n - 1) % (n - 1) : p % (n - 1)), sebelum = i => (i !== p ? to(i) : mundur ? p % (n - 1) : (p - 1 + n - 1) % (n - 1)); // maju: siapa yang meneruskan gilirannya. sebelum: dipakai kalau gilirannya sudah selesai, supaya yang berikutnya tidak terlompat
    s.v++; s.vg = s.v; s.ev = []; const x = s.phase === 'rebut' ? s.ctx : null; if (x && s.sela) { const { phase, ctx, actor } = s.sela; Object.assign(s, { phase, ctx, actor }); delete s.sela; } // perebutannya diteruskan di bawah
    s.stock = shuffle(s, [...s.stock, ...s.hands[p]]);
    for (const k of ['players', 'hands', 'fresh']) s[k].splice(p, 1);
    if (n > 4) duduk(s); // mejanya bisa kembali persegi
    if (s.dadu) D.keluar(s, p, to);
    O.keluar(s, pid); U.keluar(s, pid); if (s.lewat) { s.lewat = s.lewat.filter(i => i !== pid); if (!s.lewat.length) delete s.lewat; }
    const f = s.ult && s.ult.foto; if (f) { f.stock.push(...f.hands[p]); f.hands.splice(p, 1); f.turn = maju(f.turn); if (f.dadu) D.keluar({ dadu: f.dadu, log: [] }, p, to); } // keadaan yang bisa diputar balik ikut kehilangan pemain ini
    s.log = s.log.filter(e => e.p !== p && e.q !== p && !e.j && !e.as).map(e => ({ ...e, p: to(e.p), q: to(e.q), ...(e.r === undefined ? {} : { r: to(e.r) }) }));
    s.results = s.results.map(r => { const totals = r.totals.filter((_, i) => i !== p), ranks = place(totals, s.mode), lost = r.win === p; return { ...r, totals, ranks, win: lost ? ranks.indexOf(1) : to(r.win), why: lost && ranks.filter((_, i) => r.ranks[i < p ? i : i + 1] === 1).length === 0 ? 'out' : r.why }; });
    const gone = s.actor === p, aimed = s.ctx && s.ctx.to === p, turn = s.turn === p; s.turn = (s.usai ? sebelum : maju)(s.turn);
    if (s.phase === 'end') s.starter = s.results[s.results.length - 1].win;
    else {
      if (turn && !s.usai) { s.drawn = false; // s.last dibiarkan: kalau tumpukan sudah habis, sesinya tetap selesai di akhir giliran ini
        if (s.dadu) D.mulai(s, s.turn); lompati(s); U.foto(s); }
      s.starter = to(s.starter); s.actor = to(s.actor);
      if (s.phase === 'rebut' || s.phase === 'menang') { /* diteruskan di bawah, atau menunggu jendelanya habis */ }
      else if (gone) settle(s);
      else if (s.phase === 'rezeki') s.ctx.dua = s.stock.slice(-2).reverse(); // tumpukannya baru dikocok
      else if (s.ctx && s.ctx.k === 'D') { if (s.ctx.lihat && s.ctx.lihat.kartu) s.ctx.lihat.kartu = s.ctx.lihat.kartu.filter(x => x[0] !== p).map(([q, c]) => [to(q), c]); D.ulangPilih(s); }
      else if (aimed) { s.phase = 'target'; s.ctx = { k: s.ctx.k }; } // sasarannya pergi: tunjuk lawan lain
      else if (s.ctx && s.ctx.to >= 0) s.ctx.to = to(s.ctx.to);
      if (s.phase === 'target' && tanpaSasaran(s, s.actor)) { if (s.ctx.k === 'A') pull(s, s.actor); settle(s); }
      if (x && !['end', 'over', 'menang'].includes(s.phase)) U.sambung(s, x);
    }
    note(s, { k: 'out', who });
    return beres(s);
  }

  // Papan skor semua sesi: menang terbanyak, lalu jumlah peringkat terkecil.
  function board(s) {
    const rows = s.players.map((p, i) => ({
      i, wins: s.results.filter(r => r.ranks[i] === 1 && r.totals[i] !== null).length,
      sum: s.results.reduce((t, r) => t + r.ranks[i], 0),
      totals: s.results.map(r => r.totals[i]),
    }));
    rows.sort((a, b) => b.wins - a.wins || a.sum - b.sum);
    rows.forEach((r, k) => { const q = rows[k - 1]; r.place = q && q.wins === r.wins && q.sum === r.sum ? q.place : k + 1; });
    return rows;
  }

  const marah = (s, k) => O.tambah(s, O.NAIK[k]);
  D.pasang({ random, shuffle, score, merit, takeable, suit, value, note, settle, pull, marah, kuras: U.kuras, tambahEnergi: U.tambah, energi: U.energi });
  U.pasang({ SUITS, RANKS, random, shuffle, note, settle, pull, berikut, marah, sah, batal });
  O.pasang({ random, shuffle, note, arah, berikut, acakKartu: D.kartuAcak, ganti: D.ganti, lupa: D.lupa, energi: U.tambah, bisaEnergi: (s, p) => !!s.ult && U.energi(s, p) < U.PENUH });
  const api = { DADU: D, ULTI: U, OYEN: O, TEMPO: W, BEBAS, RINGAN, arah, berikut, waktu, SUITS, RANKS, LOOKS, MAKS, SKILL, TIMER, susun, aktif, perisai, rank, suit, value, isCard, isAce, takeable, ambilan, score, merit, create, apply, view, valid, seats, board, best, gain, pass, quit };
  if (node) module.exports = api; else root.Selogo = api;
})(typeof self !== 'undefined' ? self : globalThis);
