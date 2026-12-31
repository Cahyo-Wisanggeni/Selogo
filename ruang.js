// Aturan ruang online: gabung, avatar, bot, giliran, colekan, melewati yang hilang, keluar.
// Dipakai bersama oleh server.js (Node) dan cloudflare/worker.js. Ruang adalah objek biasa yang bisa disimpan sebagai JSON.
// Siapa yang sedang tersambung hanya diketahui pemanggilnya, jadi fungsi di sini menerima `on`: pemain => tersambung atau tidak.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, B = node ? require('./engine.js') : root.Selogo, BOT = node ? require('./bot.js') : root.SelogoBot;
  const HILANG = 10 * 60e3, MENGALAH = 60e3; // terputus selama ini saat host menekan Mulai: dikeluarkan; atau selama ini saat ruang penuh: kursinya diberikan ke yang datang
  const USIR = 60e3, DIUSIR = 'Host mengeluarkanmu dari ruang.'; // yang dikeluarkan host baru bisa masuk lagi setelah selama ini
  const HOSTDIAM = 30e3; // host diam selama ini di jeda antar sesi: siapa pun di ruang boleh melanjutkan
  const LEBIH = 700; // kelonggaran untuk langkah yang masih di perjalanan saat waktunya habis
  const IDLE = 3 * 3600e3, HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  class Oops extends Error {} // pesan untuk pemain, bukan galat program
  const acak = n => root.crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const clean = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Pemain';
  const code = () => Array.from({ length: 4 }, () => HURUF[acak(24)]).join('');
  const okToken = t => typeof t === 'string' && /^[\w-]{16,64}$/.test(t);
  const often = (p, k, ms) => { const t = Date.now(), had = p.last[k] || 0; if (t - had < ms) return true; p.last[k] = t; return false; };

  // Avatar unik di tiap ruang. Kalau pilihannya sudah dipakai, dapat yang masih kosong secara acak.
  const free = (r, k, self) => Number.isInteger(k) && k >= 0 && k < B.LOOKS && !r.players.some(q => q !== self && q.look === k);
  function pickLook(r, want, self) { if (free(r, want, self)) return want; const rest = Array.from({ length: B.LOOKS }, (_, k) => k).filter(k => free(r, k, self)); return rest[acak(rest.length)]; }

  const add = (r, { token, name, look }) => { const p = { token, id: acak(0xffffffff).toString(16).padStart(8, '0'), name: clean(name), look: pickLook(r, look), lost: Date.now(), last: {} }; r.players.push(p); return p; };
  // Bot duduk seperti pemain biasa, tanpa token. Namanya mengikuti avatarnya, dan tidak boleh kembar dengan nama orang.
  const wajahBot = (r, hindar) => { const kosong = BOT.NAMA.map((_, k) => k).filter(k => k !== hindar && free(r, k)), beda = kosong.filter(k => !r.players.some(q => q.name.toLowerCase() === BOT.NAMA[k].toLowerCase())), dari = beda.length ? beda : kosong; return dari[acak(dari.length)]; };
  function addBot(r) { const look = wajahBot(r); r.players.push({ token: '', id: acak(0xffffffff).toString(16).padStart(8, '0'), name: BOT.NAMA[look], look, bot: true, lost: 0, last: {} }); }
  function geser(r, k) { const b = !r.game && r.players.find(q => q.bot && q.look === k); if (b) { b.look = wajahBot(r, k); b.name = BOT.NAMA[b.look]; } } // avatar yang dimau orang: botnya yang ganti
  const orang = q => !q.bot;
  function create(c, who) { const r = { code: c, players: [], mode: 41, sessions: 1, level: 2, skill: B.SKILL, timer: 0, dadu: 0, ulti: false, chaos: false, game: null, note: '', rev: 0, at: Date.now(), moved: 0 }; add(r, who); return r; }
  const host = (r, on) => r.players.find(q => orang(q) && on(q)) || r.players.find(orang);
  const turnOf = r => (r.game && r.game.actor >= 0 ? r.players.find(x => x.id === r.game.players[r.game.actor].id) : undefined);
  // Setiap perubahan permainan lewat sini, supaya batas waktunya ikut. tayang: saat animasinya selesai di layar semua orang. Yang ringan (mengklaim, menyentuh Oyen) tidak mengganggu giliran yang sedang berjalan.
  function langkah(r, n) { const kini = Date.now(), ringan = r.game && n.vg === r.game.vg && n.gid === r.game.gid; r.batas = BOT.batas(r.game, n, r.batas, kini); r.game = n; if (!ringan) { r.moved = kini; r.tayang = kini + B.TEMPO.tampil(n); } }
  const playing = (r, p) => !!r.game && r.game.players.some(x => x.id === p.id);

  // Yang dikirim ke satu pemain: kartu orang lain sudah disensor oleh B.view.
  function view(r, p, on) {
    const i = r.game ? r.game.players.findIndex(q => q.id === p.id) : -1; // datang di tengah permainan: menonton tanpa melihat kartu siapa pun, dan ikut main di ronde berikutnya
    return {
      code: r.code, status: !r.game ? 'lobby' : i < 0 ? 'wait' : 'play', mode: r.mode, sessions: r.sessions, level: r.level || 2, skill: B.susun(r.skill), timer: r.timer || 0, dadu: r.dadu || 0, ulti: !!r.ulti, chaos: !!r.chaos, sisa: r.game && r.batas ? Math.max(0, r.batas - Date.now()) : 0, kini: Date.now(), note: r.note, rev: r.rev,
      me: p.id, host: host(r, on)?.id, players: r.players.map(q => ({ id: q.id, name: q.name, on: on(q), look: q.look, main: playing(r, q), ...(q.bot ? { bot: true } : {}) })),
      since: r.game ? Date.now() - r.moved : 0, gone: r.game ? r.players.filter(q => !on(q)).map(q => [q.id, Date.now() - q.lost]) : [],
      game: r.game ? B.view(r.game, i) : null,
    };
  }

  // Tiap perintah mengubah ruang, atau mengembalikan { sig } untuk kabar yang lewat saja (colekan).
  const ops = {
    join(b, r, p, on) {
      if (!p && r.usir?.some(x => x.token === b.token && Date.now() - x.at < USIR)) throw new Oops(DIUSIR + ' Tunggu sebentar untuk masuk lagi.');
      if (p) { if (b.name && !r.game) p.name = clean(b.name); return; }
      if (r.players.length >= B.MAKS) { // teman selalu didahulukan: satu bot mengalah, asal tidak sedang bermain
        const bebas = r.players.filter(q => !playing(r, q) || r.game.phase === 'over'), bots = bebas.filter(q => q.bot), b1 = bots.find(q => q.look === b.look) || bots.pop() || bebas.find(q => orang(q) && !on(q) && Date.now() - q.lost > MENGALAH); if (!b1) throw new Oops('Ruang sudah penuh, maksimal ' + B.MAKS + ' pemain.'); r.players = r.players.filter(q => q !== b1);
      }
      if (!r.game) r.note = '';
      geser(r, b.look); add(r, b);
    },
    sync() {},
    set({ mode, sessions, level, skill, timer, dadu, ulti, chaos }, r, p, on) {
      if (p !== host(r, on) || r.game) return;
      if (mode === 41 || mode === 31) r.mode = mode;
      if (Number.isInteger(sessions) && sessions >= 1 && sessions <= 20) r.sessions = sessions;
      if (level === 1 || level === 2 || level === 3) r.level = level;
      if (typeof skill === 'string') r.skill = B.susun(skill);
      if (B.TIMER.includes(timer)) r.timer = timer;
      if (B.DADU.DADU.includes(dadu)) r.dadu = dadu;
      if (typeof ulti === 'boolean') r.ulti = ulti; if (typeof chaos === 'boolean') r.chaos = chaos;
    },
    bot({ buang }, r, p, on) { // host menambah satu bot, atau mengeluarkan bot tertentu
      if (p !== host(r, on) || r.game) return;
      if (buang) r.players = r.players.filter(q => !(q.bot && q.id === buang)); else if (r.players.length < B.MAKS) addBot(r);
    },
    kick({ id }, r, p, on) { // host mengeluarkan pemain dari ruang tunggu
      const q = r.players.find(x => x.id === id); if (p !== host(r, on) || r.game || !q || q === p || q.bot) return;
      r.players = r.players.filter(x => x !== q); r.usir = [...(r.usir || []).filter(x => x.token !== q.token), { token: q.token, at: Date.now() }].slice(-20); return { usir: DIUSIR };
    },
    look({ look }, r, p) { if (playing(r, p)) return; geser(r, look); if (free(r, look, p)) p.look = look; },
    poke({ id }, r, p) { const q = r.players.find(x => x.id === id); if (q && q !== p && !often(p, 'poke', 4000)) return { sig: { by: p.id, poke: q.id } }; },
    // Reaksi antar pemain: ekspresi, kalimat siap pakai, barang yang dilempar ke seseorang, atau barang jahil (jahil:5 = lampu, untuk semua). Dibatasi jedanya supaya tidak jadi spam.
    sapa({ s }, r, p) {
      const m = typeof s === 'string' && /^(?:muka:[0-3]|kata:[0-5]|jahil:5|(lempar:[0-4]|jahil:[0-467]):([\w-]{1,40}))$/.exec(s), ke = m && m[2], usil = m && s.startsWith('jahil'); if (!m || !playing(r, p) || (ke && (ke === p.id || !r.players.some(q => q.id === ke)))) return;
      if (often(p, 'sapa', 900) || (ke && !usil && often(p, 'lempar', 1700)) || (usil && often(p, 'jahil', 4500))) return;
      const n = usil && r.game && B.apply(r.game, { t: 'jahil', p: r.game.players.findIndex(q => q.id === p.id), i: +s[6], kini: Date.now() }); if (n) langkah(r, n); return { sig: { by: p.id, sapa: s }, ...(n ? { ubah: true } : {}) }; // Oyen ikut kesal: dihitung di sini, sekali per barang
    },
    // Bola yang sedang dilirik peserta saat memilih Ultimate, supaya semua orang ikut melihat. Hanya lewat, tidak disimpan.
    sorot({ id }, r, p) {
      const g = r.game, x = g && g.phase === 'rebut' && g.ctx; if (x && x.ikut.includes(p.id) && !x.dapat[p.id] && g.ult.bola.some(b => b.id === id) && !often(p, 'sorot', 120)) return { sig: { by: p.id, sorot: id } };
    },
    // Terputus 20 detik: boleh dilewati siapa saja. Tersambung tapi diam: host setelah 1 menit, yang lain 2 menit; kalau berulang cukup 8 detik.
    pass(b, r, p, on) {
      const g = r.game, q = turnOf(r); if (!q || q === p) return;
      const again = g.players[g.actor].skip, idle = Date.now() - r.moved;
      if (!on(q) ? again || Date.now() - q.lost > 20e3 : idle > (again ? 8e3 : p === host(r, on) ? 60e3 : 120e3)) chase(r, on);
    },
    start(b, r, p, on) {
      if (p !== host(r, on) || (r.game && r.game.phase !== 'over')) return;
      const ready = r.players.filter(q => q === p || on(q)); // yang menekan Mulai pasti ada, walau saluran kabarnya sedang putus
      if (ready.length < 2) throw new Oops('Butuh minimal 2 pemain yang tersambung.');
      r.players = r.players.filter(q => ready.includes(q) || Date.now() - q.lost < HILANG); r.note = ''; // yang sedang terputus tetap di ruang: menonton, lalu ikut di ronde berikutnya
      const at = B.seats(ready.length);
      r.game = null; langkah(r, B.create({ skill: r.skill, timer: r.timer || 0, dadu: r.dadu || 0, ulti: !!r.ulti, chaos: !!r.chaos, jam: Date.now(), mode: r.mode, sessions: r.sessions, players: ready.map((q, i) => ({ id: q.id, name: q.name, seat: at[i], look: q.look, ...(q.bot ? { bot: r.level || 2 } : {}) })) }));
    },
    act({ a, v }, r, p, on) {
      if (!r.game || !a || typeof a !== 'object' || a.t === 'jahil' || a.t === 'habis') return; const g = r.game, kini = Date.now(); // dua itu hanya boleh dari server sendiri
      if (!B.BEBAS.includes(a.t) && !(v <= g.v && v >= (g.vg ?? g.v))) return; // langkah ganda atau basi diabaikan. Yang di luar giliran dicek mesinnya sendiri: energi, jeda, tenggat, dan bolanya
      if (a.t === 'next' && p !== host(r, on) && Date.now() - r.moved < HOSTDIAM) return;
      if (a.t === 'next') { const n = B.apply(g, { t: 'next', kini, baru: r.players.filter(q => !playing(r, q) && on(q)).map(q => ({ id: q.id, name: q.name, look: q.look })) }); if (n) langkah(r, n); return; } // penonton ikut mulai sesi ini
      const next = B.apply(g, { t: a.t, c: a.c, i: a.i, to: a.to, id: a.id, ke: a.ke, kini, p: g.players.findIndex(q => q.id === p.id) }); if (next) langkah(r, next);
    },
    end(b, r, p, on) { if (r.game && p === host(r, on)) { r.note = r.game.phase === 'over' ? '' : p.name + ' menghentikan permainan'; r.game = null; } },
    leave(b, r, p) {
      // Masih ada minimal 2 pemain: permainan lanjut tanpa dia. Papan hasil akhir juga tetap terbuka untuk yang lain.
      const i = r.game && r.game.phase !== 'over' ? r.game.players.findIndex(q => q.id === p.id) : -1;
      if (i >= 0) { const n = B.quit(r.game, i, Date.now()), moved = r.moved, giliran = r.game.actor === i; if (!n) { r.game = null; r.note = p.name + ' keluar, permainan dihentikan'; } else { langkah(r, n); if (!giliran) r.moved = moved; } }
      r.players = r.players.filter(q => q !== p); if (!r.players.some(orang)) r.players = []; // tinggal bot: ruangnya ditutup
    },
  };
  const SEPI = ['sync', 'poke', 'sapa', 'sorot']; // tidak mengubah ruang, jadi tidak perlu dikabarkan

  // Langkah yang jalan sendiri: giliran bot, giliran yang waktunya habis, atau giliran pemain terputus yang sudah pernah dilewati (tidak perlu ditunggu lagi sampai ia kembali).
  // Hasilnya berapa milidetik lagi langkah itu boleh jalan, atau null kalau semua menunggu manusia. Tanpa penonton, bot ikut berhenti.
  function otomatis(r, on) {
    const g = r.game, a = g && g.actor >= 0 && g.players[g.actor]; if (!a) return null; if (!r.players.some(q => orang(q) && on(q))) { r.sepi = true; return null; }
    if (r.sepi) { r.sepi = false; if (r.batas) r.batas = Math.max(r.batas, Date.now() + B.waktu(g) * 1000); } // semua sempat pergi: yang kembali tidak langsung kehilangan gilirannya
    const e = berikutnya(r), nanti = e ? Math.max(50, e.at - Date.now()) : Infinity, panggung = B.ULTI.PANGGUNG.includes(g.phase); // di panggung giliran siapa pun berhenti
    if (panggung) return nanti < Infinity ? nanti : null;
    if (a.bot) return Math.min(nanti, Math.max(150, (r.tayang ?? r.moved + B.TEMPO.tampil(g)) + BOT.pikir(g) - Date.now()));
    const q = turnOf(r), t = Math.min(r.batas ? r.batas + LEBIH : Infinity, q && a.skip && !on(q) ? Math.max(r.moved, q.lost) + 2500 : Infinity); return t < Infinity || nanti < Infinity ? Math.min(nanti, Math.max(150, t - Date.now())) : null;
  }
  const berikutnya = r => BOT.antre(r.game).find(e => !(e.at <= r.lewati && r.lewatiV === r.game.v)); // yang gagal tidak dicoba terus-menerus
  function jalan(r, on) {
    const kini = Date.now(), g = r.game, a = g.players[g.actor], e = berikutnya(r); if (e && e.at <= kini + 20) { const n = BOT.laksana(g, e, Math.max(kini, e.at)); if (n) langkah(r, n); else { r.lewati = e.at; r.lewatiV = g.v; } return !!n; }
    if (B.ULTI.PANGGUNG.includes(g.phase)) return false; return a.bot ? pikir(r, g, a.bot) : chase(r, on); }
  function pikir(r, g, tingkat) {
    const a = BOT.langkah(B.view(g, g.actor), g.actor, tingkat); let n = a && B.apply(g, { ...a, p: g.actor, kini: Date.now() });
    if (!n) { n = B.pass(g, false, Date.now()); if (n) delete n.players[g.actor].skip; } // seharusnya tidak pernah: langkahnya selalu sah
    if (n) langkah(r, n); else r.moved = Date.now(); return !!n;
  }
  // Melewati satu giliran: ambil kartu tertutup lalu buang kartu itu. Orang yang masih tersambung tidak ditandai pernah hilang, ia hanya kehabisan waktu.
  function chase(r, on) { const i = r.game.actor, q = turnOf(r), habis = !!(B.waktu(r.game) && q && on(q)), n = B.pass(r.game, habis, Date.now()); if (n) { if (habis) delete n.players[i].skip; langkah(r, n); } else r.moved = Date.now(); return !!n; }

  const hilang = (r, token) => (r.usir?.some(x => x.token === token) ? DIUSIR : 'Kamu sudah tidak ada di ruang ini.');

  const api = { hilang, IDLE, SEPI, Oops, code, okToken, create, view, ops, otomatis, jalan };
  if (node) module.exports = api; else root.SelogoRuang = api;
})(typeof self !== 'undefined' ? self : globalThis);
