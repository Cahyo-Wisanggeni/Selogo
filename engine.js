// Aturan SELOGO. Murni: state masuk, state baru keluar. Dipakai oleh app.js dan bisa dites di Node.
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./dadu.js') : root.SelogoDadu; // Mode Dadu; tidak menyentuh apa pun kalau s.dadu tidak ada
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

  function create({ mode, sessions, players, seed, skill, timer, dadu }) {
    const s = {
      ver: 1, gid: newSeed()[0].toString(36), rng: seed || newSeed(), v: 0, mode, sessions, session: 0, skill: susun(skill), timer: TIMER.includes(timer) ? timer : 0,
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
    s.v++; s.session++; s.ev = []; if (s.dadu) { D.bersihkan(s); if (s.session > 1) D.angkai(s); }
    s.stock = shuffle(s, SUITS.flatMap(x => RANKS.map(r => r + x)));
    s.hands = Array.from({ length: n }, () => s.stock.splice(-4));
    s.fresh = s.hands.map(() => []);
    s.open = []; s.last = false; s.drawn = false; s.turn = s.starter;
    note(s, { k: s.session === 1 ? 'spin' : 'lead', p: s.starter, n: s.session });
    return settle(s);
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

  function winner(s) {
    const n = s.players.length;
    for (let k = 0; k < n; k++) {
      const p = (s.turn + k) % n;
      if (s.hands[p].length === 4 && score(s.hands[p]).total === s.mode) return p;
    }
    return -1;
  }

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
    const w = winner(s);
    if (w >= 0) return finish(s, 'target', w);
    for (let k = 0; k < n; k++) {
      const p = (s.turn + k) % n;
      if (aktif(s, 'A', p) && s.hands[p].filter(isAce).length >= 2) { s.phase = 'ace'; s.actor = p; return s; }
    }
    s.actor = s.turn;
    if (!s.drawn) { if (s.dadu && !s.dadu.sudah) return D.lempar(s); s.phase = 'draw'; return s; }
    if (s.hands[s.turn].length > 4) { s.phase = 'discard'; return s; }
    s.fresh[s.turn] = [];
    if (!s.stock.length || s.last) return finish(s, 'stock');
    s.drawn = false; if (s.dadu) { D.maju(s); return settle(s); }
    s.turn = s.actor = (s.turn + 1) % n; s.phase = 'draw';
    return s;
  }

  // Peringkat dari daftar skor: 1 = terbaik, skor sama berbagi peringkat.
  const place = (totals, mode) => { const m = totals.map(t => merit(t, mode)); return m.map(x => 1 + m.filter(y => y > x).length); };

  function finish(s, why, w) {
    const n = s.players.length;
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
    s.starter = w; s.actor = -1; s.ctx = null; if (s.dadu) D.bersihkan(s);
    s.phase = s.session >= s.sessions ? 'over' : 'end';
    note(s, { k: 'win', p: w, n: totals[w], why });
    return s;
  }

  // Mengembalikan state baru, atau null kalau langkahnya tidak sah.
  function apply(prev, a) { const s = langkah(prev, a); return s && s.dadu ? D.rapi(s) : s; }
  const tanpaSasaran = (s, me) => !!s.dadu && !D.sasaran(s, me).length; // semua lawan sedang kebal
  function langkah(prev, a) {
    if (!a || typeof a.t !== 'string') return null;
    const s = JSON.parse(JSON.stringify(prev));
    s.ev = [];
    if (a.t === 'next') { if (s.phase !== 'end') return null; for (const p of a.baru || []) ajak(s, p); return deal(s); }
    if (a.p !== s.actor) return null;
    s.v++; delete s.players[s.actor].skip;
    const me = s.actor, hand = s.hands[me], n = s.players.length;
    if (D.FASE.includes(s.phase)) return D.apply(s, a);
    switch (s.phase + ':' + a.t) {
      case 'draw:stock':
        pull(s, me); s.drawn = true; note(s, { k: 'draw', p: me });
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
        note(s, { k: 'two', p: me });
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
        if (s.dadu && D.tahanRemi(s, me, a.to)) { pull(s, me); return settle(s); }
        if (s.ctx.k === 'A') { // tertahan kartu 4: penyerangnya tidak melihat apa-apa, dan keduanya mengambil kartu tertutup
          const c = perisai(s, a.to); if (c) {
            remove(s.hands[a.to], c); s.open.push(c); s.fresh[a.to] = s.fresh[a.to].filter(x => x !== c);
            note(s, { k: 'perisai', p: a.to, q: me, c });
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
        const { to, c } = s.ctx;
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
    delete v.rng;
    if (s.phase === 'end' || s.phase === 'over') { v.stock = v.stock.map(() => ''); if (v.dadu) { delete v.dadu.tahu; for (const k of ['ev', 'log']) v[k] = v[k].filter(e => e.r === undefined || e.r === me); } return v; }
    const mine = s.actor === me && me >= 0;
    v.stock = s.stock.map(() => '');
    v.hands = s.hands.map((h, p) => (p === me || (mine && s.phase === 'pick' && s.ctx.k === 'A' && s.ctx.to === p) ? h : h.map(() => '')));
    v.fresh = s.fresh.map((f, p) => (p === me ? f : []));
    if (!(mine && s.phase === 'two')) v.open = s.open.map((c, i) => (i === s.open.length - 1 ? c : ''));
    if (v.ctx && !mine) delete v.ctx.c;
    return s.dadu ? D.view(v, s, me) : v;
  }

  // Simpanan lama atau data ruang bisa rusak: pastikan bentuknya benar dan 52 kartu ada tepat satu kali.
  function valid(s) {
    try {
      const n = s.players.length, all = [...s.stock, ...s.open, ...s.hands.flat()];
      return s.ver === 1 && n >= 2 && n <= MAKS && (s.mode === 41 || s.mode === 31) && s.hands.length === n && s.fresh.length === n
        && (s.skill === undefined || s.skill === susun(s.skill)) && (s.timer === undefined || TIMER.includes(s.timer)) && Array.isArray(s.log) && Array.isArray(s.ev) && Array.isArray(s.results) && s.rng.length === 4
        && (s.dadu === undefined || D.valid(s)) && s.players.every(p => typeof p.name === 'string' && p.seat >= 0 && p.seat < MAKS && (p.look === undefined || (Number.isInteger(p.look) && p.look >= 0 && p.look < LOOKS)) && (p.bot === undefined || [1, 2, 3].includes(p.bot))) && s.turn >= 0 && s.turn < n && s.actor >= -1 && s.actor < n
        && ['draw', 'discard', 'two', 'ace', 'target', 'pick', 'peek', 'end', 'over', ...(s.dadu ? D.FASE : [])].includes(s.phase)
        && all.length === 52 && all.every(isCard) && new Set(all).size === 52;
    } catch { return false; }
  }

  // Kursi: 2 pemain berhadapan, selebihnya berurutan searah jarum jam. Sampai 4 pemain mejanya persegi, 5-6 pemain persegi panjang (1-2-1-2).
  const seats = n => (n === 2 ? [0, 2] : Array.from({ length: n }, (_, k) => k));

  // Buangan terbaik dari kartu di tangan, dan skor yang tersisa setelahnya.
  function best(hand, mode) {
    if (hand.length < 5) return { c: null, total: score(hand).total };
    return hand.map(c => ({ c, total: score(hand.filter(x => x !== c)).total })).sort((a, b) => merit(b.total, mode) - merit(a.total, mode))[0];
  }
  // Skor terbaik kalau kartu c masuk ke tangan.
  const gain = (hand, c, mode) => best([...hand, c], mode).total;

  // Melewati giliran pemain yang hilang: ambil kartu tertutup lalu buang kartu itu lagi, tanpa memakai skill.
  // habis: waktunya habis saat memilih skill dadu, jadi hanya skillnya yang diabaikan dan gilirannya tetap berjalan.
  function pass(prev, habis) {
    const p = prev.actor, ev = []; let s = prev; if (p < 0) return null;
    const dadu = habis && D.FASE.includes(prev.phase); let buang = false; // sudah membuang: kalau giliran berikutnya jatuh ke orang yang sama lagi (Lewati, Main Lagi), berhenti di situ
    for (let i = 0; i < 60 && s.actor === p && !(dadu && !D.FASE.includes(s.phase)) && !(buang && ['draw', 'dadu'].includes(s.phase)); i++) {
      if (D.FASE.includes(s.phase)) { const x = apply(s, { ...D.otomatis(s), p }); if (!x) break; ev.push(...x.ev); s = x; continue; }
      const H = s.hands[p].filter(c => !D.tergembok(s, p, c)), f = s.fresh[p].filter(c => H.includes(c)), third = s.ctx && s.ctx.k === '3';
      const a = { draw: { t: 'stock' }, discard: { t: 'discard', c: f[f.length - 1] || H[H.length - 1] }, two: { t: 'skip' }, ace: { t: 'drop', c: H.filter(isAce).pop() },
        target: third ? { t: 'skip' } : { t: 'target', to: s.dadu ? D.sasaran(s, p)[0] : (p + 1) % s.players.length }, pick: third ? { t: 'pick', i: s.hands[s.ctx.to || 0].findIndex(c => !D.terkunci(s, s.ctx.to, c)) } : { t: 'ignore' }, peek: { t: 'ignore' } }[s.phase];
      const x = a && apply(s, { ...a, p }); if (!x) break; if (s.phase === 'discard') buang = true; ev.push(...x.ev); s = x;
    }
    if (s === prev) return null; s.v = prev.v + 1; s.ev = ev; s.players[p].skip = true; return s; // tandanya hilang begitu ia bermain lagi
  }

  // Pemain keluar di tengah permainan: kartunya dikocok kembali ke tumpukan tertutup, sisanya lanjut tanpa dia.
  function quit(prev, p) {
    const n = prev.players.length; if (n < 3 || !(p >= 0 && p < n) || prev.phase === 'over') return null;
    const s = JSON.parse(JSON.stringify(prev)), who = s.players[p].name, to = i => (i > p ? i - 1 : i === p ? p % (n - 1) : i); let maju = to; // maju: siapa yang meneruskan gilirannya, bisa mundur kalau arahnya berbalik
    s.v++; s.ev = []; s.stock = shuffle(s, [...s.stock, ...s.hands[p]]);
    for (const k of ['players', 'hands', 'fresh']) s[k].splice(p, 1);
    if (n > 4) duduk(s); // mejanya bisa kembali persegi
    if (s.dadu) { if (s.dadu.arah < 0 && prev.turn === p) maju = i => (i > p ? i - 1 : i === p ? (p - 1 + n - 1) % (n - 1) : i); D.keluar(s, p, to); }
    s.log = s.log.filter(e => e.p !== p && e.q !== p).map(e => ({ ...e, p: to(e.p), q: to(e.q) }));
    s.results = s.results.map(r => { const totals = r.totals.filter((_, i) => i !== p), ranks = place(totals, s.mode), lost = r.win === p; return { ...r, totals, ranks, win: lost ? ranks.indexOf(1) : to(r.win), why: lost ? 'out' : r.why }; });
    const gone = s.actor === p, aimed = s.ctx && s.ctx.to === p, turn = s.turn === p; s.turn = maju(s.turn);
    if (s.phase === 'end') s.starter = s.results[s.results.length - 1].win;
    else {
      if (turn) { s.drawn = false; // s.last dibiarkan: kalau tumpukan sudah habis, sesinya tetap selesai di akhir giliran ini
        if (s.dadu) D.mulai(s, s.turn); }
      s.starter = to(s.starter); s.actor = to(s.actor);
      if (gone) settle(s);
      else if (s.ctx && s.ctx.k === 'D') { if (s.ctx.lihat && s.ctx.lihat.kartu) s.ctx.lihat.kartu = s.ctx.lihat.kartu.filter(x => x[0] !== p).map(([q, c]) => [to(q), c]); D.ulangPilih(s); }
      else if (aimed) { s.phase = 'target'; s.ctx = { k: s.ctx.k }; } // sasarannya pergi: tunjuk lawan lain
      else if (s.ctx && s.ctx.to >= 0) s.ctx.to = to(s.ctx.to);
      if (s.phase === 'target' && tanpaSasaran(s, s.actor)) { if (s.ctx.k === 'A') pull(s, s.actor); settle(s); }
    }
    if (s.dadu) D.rapi(s);
    note(s, { k: 'out', who });
    return s;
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

  D.pasang({ random, shuffle, score, merit, takeable, suit, value, note, settle, pull });
  const api = { DADU: D, SUITS, RANKS, LOOKS, MAKS, SKILL, TIMER, susun, aktif, perisai, rank, suit, value, isCard, isAce, takeable, ambilan, score, merit, create, apply, view, valid, seats, board, best, gain, pass, quit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Selogo = api;
})(typeof self !== 'undefined' ? self : globalThis);
