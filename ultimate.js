// Ultimate: energi tiap pemain, bola yang diundi tiap ronde, perebutannya, dan empat kemampuannya. Murni, sama seperti engine.js yang memanggilnya.
// Semua yang menyangkut pemain dicatat dengan id, bukan nomor kursi, jadi tidak bergeser saat ada yang keluar. s.ult hanya ada kalau host menyalakannya.
(function (root) {
  const PENUH = 150, DAPAT = { giliran: 25, dua: 10, tiga: 15, as: 15, korban: 15, tangkis: 20 };
  const BANK = { // maks: paling banyak per ronde. fase: tempat memilih kartunya sesudah diaktifkan; Putar Balik Waktu dipakai di jendela kemenangan, bukan di giliran sendiri
    mata: { no: 1, nama: 'Mata Sang Pencuri', langka: false, maks: 2, fase: 'umata', teks: 'Lihat semua kartu lawan, lalu ambil 1. Tembus perisai kartu 4.' },
    takdir: { no: 2, nama: 'Takdir Baru', langka: false, maks: 2, fase: 'utakdir', teks: 'Lihat seluruh tumpukan tertutup, lalu ambil 1.' },
    minta: { no: 3, nama: 'Permintaan Terakhir', langka: true, maks: 1, fase: 'uminta', teks: 'Sebut 1 kartu apa saja. Kartu itu datang kepadamu, di mana pun ia berada.' },
    putar: { no: 4, nama: 'Putar Balik Waktu', langka: true, maks: 1, fase: '', teks: 'Batalkan kemenangan lawan dalam 3 detik pertama.' },
  };
  const JENIS = Object.keys(BANK), BOBOT = { biasa: 70, langka: 30 }; // peluang satu bola, selama kedua kelompok masih punya jatah
  const FASE = ['umata', 'utakdir', 'uminta'], PANGGUNG = ['rebut', 'menang'], TENANG = ['draw', 'discard']; // PANGGUNG: permainan berhenti, tenggatnya ada di s.ctx.habis
  const MASUK = 1700, MUNDUR = 3600, PILIH = 15000, SIAP = 500, JENDELA = 3000, LEBIH = 700; // MASUK: kamera berpindah dan bola muncul. MUNDUR: 3, 2, 1, REBUT! LEBIH: kelonggaran untuk ketukan yang masih di perjalanan

  let K = null; // alat dari engine.js: SUITS, RANKS, random, shuffle, note, settle, pull, berikut, marah, sah, batal
  const pasang = kit => { K = kit; };
  const id = (s, p) => s.players[p].id, di = (s, i) => s.players.findIndex(q => q.id === i);
  const energi = (s, p) => (s.ult ? s.ult.energi[id(s, p)] || 0 : 0), simpan = (s, p) => (s.ult ? s.ult.punya[id(s, p)] : undefined);

  function undi(s) { // bola sebanyak pemain. Yang sejenis tetap punya nomor sendiri
    const sisa = Object.fromEntries(JENIS.map(j => [j, BANK[j].maks])), ada = l => JENIS.filter(j => BANK[j].langka === l && sisa[j] > 0);
    return s.players.map((_, i) => { const biasa = ada(false), langka = ada(true), L = !langka.length || (biasa.length && K.random(s, BOBOT.biasa + BOBOT.langka) < BOBOT.biasa) ? biasa : langka, j = L[K.random(s, L.length)]; sisa[j]--; return { id: s.session + '.' + (i + 1), j }; });
  }
  function baru(s) { // awal ronde: energi nol, simpanan hangus, bola baru
    s.ult = { energi: Object.fromEntries(s.players.map(p => [p.id, 0])), punya: {}, bola: [], penuh: [], minta: [], dapat: {}, ke: s.ult?.ke || 0 }; s.ult.bola = undi(s); K.note(s, { k: 'bola', b: s.ult.bola.map(b => ({ ...b })) });
  }

  function tambah(s, p, n) { // dapat: bonus di giliran ini, supaya giliran yang diputar balik tidak dihitung dua kali
    if (!s.ult || !(p >= 0)) return 0; const i = id(s, p), e = s.ult.energi[i] || 0, b = Math.min(PENUH, e + n); s.ult.energi[i] = b; s.ult.dapat[i] = (s.ult.dapat[i] || 0) + b - e; return b - e;
  }
  function lepas(s, i) { const b = s.ult.punya[i]; if (!b) return; delete s.ult.punya[i]; s.ult.bola.push(b); K.note(s, { k: 'lepas', p: di(s, i), b: { ...b } }); } // bola kembali ke meja
  function kuras(s, p, maks) { const i = id(s, p), e = s.ult.energi[i] || 0, n = Math.min(maks, e); s.ult.energi[i] = e - n; if (s.ult.energi[i] < PENUH) lepas(s, i); return n; }
  function urut(s) { // siapa yang lebih dulu penuh; yang bersamaan menurut urutan giliran
    const u = s.ult, L = []; let p = s.turn; do { L.push(id(s, p)); p = K.berikut(s, p); } while (p !== s.turn); u.penuh = [...u.penuh.filter(i => u.energi[i] >= PENUH), ...L.filter(i => u.energi[i] >= PENUH && !u.penuh.includes(i))];
  }

  /* ---------- klaim, pemilihan, dan perebutan ---------- */
  const boleh = (s, p) => !!s.ult && p >= 0 && energi(s, p) >= PENUH && !simpan(s, p), peserta = s => s.ult.penuh.filter(i => boleh(s, di(s, i)));
  const bisaKlaim = (s, p) => boleh(s, p) && s.ult.bola.length > 0 && s.actor >= 0 && !PANGGUNG.includes(s.phase) && !s.ult.minta.includes(id(s, p));
  const waktunya = s => { if (!s.ult || !s.ult.bola.length) return false; urut(s); return peserta(s).length > 1 || s.ult.minta.some(i => boleh(s, di(s, i))); }; // di akhir giliran: dua orang atau lebih sudah penuh, atau ada yang menunggu
  function beri(s, i, b) { const u = s.ult; u.bola = u.bola.filter(x => x.id !== b.id); u.punya[i] = b; u.dapat[i] = 0; K.note(s, { k: 'klaim', p: di(s, i), b: { ...b } }); }
  function mulai(s) { // permainan berhenti sebentar. Satu orang: memilih. Lebih: berebut. Satu layar: bergantian, yang lebih dulu penuh memilih lebih dulu
    const u = s.ult; urut(s); const ikut = peserta(s), oleh = u.minta.filter(i => ikut.includes(i)); u.minta = []; if (!ikut.length || !u.bola.length) return false;
    if (ikut.length === 1 && u.bola.length === 1) { beri(s, ikut[0], u.bola[0]); return false; } // tidak ada yang perlu dipilih
    if (!s.usai) s.sela = { phase: s.phase, ctx: s.ctx, actor: s.actor, sejak: s.jam };
    const rebut = ikut.length > 1, x = s.ctx = { k: 'U', ke: ++u.ke, ikut, rebut, dapat: {}, buka: null, habis: null, ...(s.gantian ? { siap: false } : {}) }; s.phase = 'rebut'; s.actor = rebut && !s.gantian ? s.turn : di(s, ikut[0]);
    if (s.gantian && (s.players[s.actor].bot || (!rebut && oleh[0] === ikut[0] && s.actor === s.turn))) x.siap = true; // bot, atau perangkatnya memang sedang di tangannya
    K.note(s, { k: 'panggung', rebut, p: s.actor }); return true;
  }
  const sisaIkut = s => s.ctx.ikut.filter(i => !s.ctx.dapat[i] && di(s, i) >= 0);
  function lanjut(s) { // sesudah satu bola diambil
    const x = s.ctx, L = sisaIkut(s); if (!L.length || !s.ult.bola.length) return tutup(s);
    if (s.gantian) { s.actor = di(s, L[0]); x.buka = x.habis = null; x.siap = !!s.players[s.actor].bot; } return s;
  }
  function tutup(s) { if (s.sela) { const { sejak, ...asal } = s.sela; Object.assign(s, asal); delete s.sela; return s; } return K.settle(s); } // kembali ke langkah yang tadi terpotong, atau lanjutkan akhir giliran
  function ambil(s, p, a) { // server yang menentukan urutannya: siapa yang permintaannya diproses lebih dulu
    const x = s.ctx; if (s.phase !== 'rebut' || a.ke !== x.ke || x.buka === null || s.jam < x.buka || s.jam > x.habis + LEBIH) return null; const i = id(s, p); if (!x.ikut.includes(i) || x.dapat[i] || (s.gantian && p !== s.actor)) return null;
    const b = s.ult.bola.find(b => b.id === a.id); if (!b) return null; beri(s, i, b); x.dapat[i] = b.id; return lanjut(s);
  }
  function siap(s, p) { const x = s.ctx; if (s.phase !== 'rebut' || !s.gantian || x.siap || p !== s.actor) return null; x.siap = true; return s; }
  function habis(s) { // waktunya lewat
    const x = s.ctx; if (x?.habis === null || !PANGGUNG.includes(s.phase) || s.jam < x.habis) return null; if (s.phase === 'menang') return K.sah(s);
    const L = s.gantian ? [id(s, s.actor)] : K.shuffle(s, sisaIkut(s)), bola = K.shuffle(s, s.ult.bola.slice()); for (const i of L) { const b = bola.pop(); if (!b) break; beri(s, i, b); x.dapat[i] = b.id; } return lanjut(s);
  }
  function klaim(s, p) { urut(s); if (!bisaKlaim(s, p)) return null; s.ult.minta.push(id(s, p)); return s; } // dibuka oleh periksa(), begitu aksi yang sedang berjalan selesai
  function periksa(s) { urut(s); if (!s.usai && TENANG.includes(s.phase) && s.ult.minta.length) mulai(s); }
  function waktu(s, tampil) { // tenggat panggung dihitung setelah semua kejadian sebelumnya selesai tampil. Belum menekan Siap: jamnya belum jalan
    const x = s.ctx; if (!PANGGUNG.includes(s.phase) || x.buka !== null || x.siap === false) return;
    const jeda = s.phase === 'menang' ? 0 : s.gantian && Object.keys(x.dapat).length ? SIAP : MASUK + (x.rebut && !s.gantian ? MUNDUR : 0); x.buka = s.jam + tampil + jeda; x.habis = x.buka + (s.phase === 'rebut' ? PILIH : JENDELA);
  }

  /* ---------- mengaktifkan ---------- */
  function pakai(s, p) { const i = id(s, p), b = s.ult.punya[i]; delete s.ult.punya[i]; s.ult.energi[i] = 0; s.ult.dapat[i] = 0; s.ult.penuh = s.ult.penuh.filter(x => x !== i); K.marah(s, 'ulti'); return b; } // bolanya hangus
  const bisaAktif = (s, p) => { const b = simpan(s, p); return !!b && s.phase === 'draw' && s.actor === p && !!BANK[b.j].fase && !(b.j === 'takdir' && !s.stock.length); };
  function aktifkan(s) { const me = s.actor; if (!bisaAktif(s, me)) return null; const b = pakai(s, me); K.note(s, { k: 'ulti', p: me, j: b.j }); s.phase = BANK[b.j].fase; s.ctx = { k: 'U', j: b.j }; return s; }
  const semua = () => K.SUITS.flatMap(x => K.RANKS.map(r => r + x));
  const pilihan = s => (s.phase === 'utakdir' ? s.stock : s.phase === 'umata' ? s.hands.filter((_, i) => i !== s.actor).flat() : semua().filter(c => !s.hands[s.actor].includes(c)));
  function pilih(s, c) { // satu kartu masuk ke tangan. Menembus kartu 4 dan semua pertahanan dadu: Ultimate jauh lebih mahal daripada skill
    const me = s.actor; if (!FASE.includes(s.phase) || typeof c !== 'string' || !pilihan(s).includes(c)) return null; const q = s.hands.findIndex(h => h.includes(c)), minta = s.phase === 'uminta'; if (minta) K.note(s, { k: 'kabul', p: me });
    const masuk = () => { s.hands[me].push(c); s.fresh[me].push(c); s.drawn = true; };
    if (q >= 0) { s.hands[q] = s.hands[q].filter(x => x !== c); s.fresh[q] = s.fresh[q].filter(x => x !== c); masuk(); K.note(s, { k: 'steal', p: me, q, u: 1 }); tambah(s, q, DAPAT.korban); K.pull(s, q); }
    else if (s.open.includes(c)) { s.open = s.open.filter(x => x !== c); masuk(); K.note(s, { k: 'two', p: me, u: 1 }); }
    else { s.stock = s.stock.filter(x => x !== c); if (!minta) K.shuffle(s, s.stock); masuk(); K.note(s, { k: 'draw', p: me, u: 1 }); }
    return K.settle(s);
  }

  /* ---------- Putar Balik Waktu ---------- */
  const hidup = s => s.ult.bola.some(b => b.j === 'putar') || Object.values(s.ult.punya).some(b => b.j === 'putar');
  function foto(s, oyen) { // keadaan kartu yang bisa dikembalikan. Hanya satu, tanpa energi dan bola, dan hanya selama bolanya masih ada
    if (!s.ult) return; if (!oyen) s.ult.dapat = {}; delete s.ult.foto; if (hidup(s)) s.ult.foto = JSON.parse(JSON.stringify({ hands: s.hands, stock: s.stock, open: s.open, last: s.last, turn: s.turn, oyen: !!oyen, ...(s.dadu ? { dadu: s.dadu } : {}) }));
  }
  const penangkal = (s, J) => (s.ult && s.ult.foto ? s.players.findIndex((q, i) => s.ult.punya[q.id]?.j === 'putar' && !J.includes(i)) : -1); // pemiliknya, selama ia sendiri tidak ikut menang
  function putar(s, p) {
    const x = s.ctx, f = s.ult?.foto; if (s.phase !== 'menang' || !f || id(s, p) !== x.hak || s.jam > x.habis + LEBIH) return null;
    pakai(s, p); const J = x.juara.map(i => di(s, i)).filter(i => i >= 0); Object.assign(s, { hands: f.hands, open: f.open, last: f.last, turn: f.turn, stock: K.shuffle(s, f.stock), fresh: f.hands.map(() => []), ctx: null }); if (f.dadu) s.dadu = f.dadu; delete s.ult.foto;
    if (!f.oyen) { for (const [i, n] of Object.entries(s.ult.dapat)) if (!s.ult.punya[i]) s.ult.energi[i] = Math.max(0, s.ult.energi[i] - n); } s.ult.dapat = {}; urut(s); // gilirannya batal, jadi bonusnya juga; yang sudah memegang bola tetap
    K.note(s, { k: 'putar', p, j: J, oyen: f.oyen }); return K.batal(s, J, f.oyen);
  }

  function keluar(s, i) { // bola yang dipegangnya kembali ke meja
    const u = s.ult; if (!u) return; if (u.punya[i]) u.bola.push(u.punya[i]); for (const k of ['punya', 'energi', 'dapat']) delete u[k][i]; for (const k of ['penuh', 'minta']) u[k] = u[k].filter(x => x !== i);
  }
  function sambung(s, x) { // perebutan yang tadi terpotong karena ada yang keluar: lanjut dengan yang tersisa
    const asal = { phase: s.phase, ctx: s.ctx, actor: s.actor, sejak: s.jam }; x.ikut = x.ikut.filter(i => di(s, i) >= 0); s.ctx = x; const L = sisaIkut(s); if (!L.length || !s.ult.bola.length) { s.ctx = asal.ctx; return s.usai ? K.settle(s) : s; }
    if (!s.usai) s.sela = asal; s.phase = 'rebut'; if (s.gantian && s.actor !== di(s, L[0])) { x.buka = x.habis = null; x.siap = false; } s.actor = x.rebut && !s.gantian ? s.turn : di(s, L[0]); if (s.gantian && s.players[s.actor].bot) x.siap = true; return s;
  }
  // Yang boleh dilihat pemain `me`. Isi pilihan hanya untuk pemakainya, dan urutan tumpukan tidak ikut terkirim.
  function view(v, s, me) {
    if (!v.ult) return v; delete v.ult.foto; delete v.ult.dapat; if (s.actor !== me || me < 0) return v;
    if (s.phase === 'umata') v.hands = s.hands.map(h => h.slice()); if (s.phase === 'utakdir') { const k = semua(); v.stock = s.stock.slice().sort((a, b) => k.indexOf(a) - k.indexOf(b)); } return v;
  }
  const valid = s => { const u = s.ult; if (u === undefined) return !s.ulti && !PANGGUNG.includes(s.phase) && !FASE.includes(s.phase); const B = [...u.bola, ...Object.values(u.punya)]; return !!s.ulti && B.every(b => BANK[b.j] && typeof b.id === 'string') && new Set(B.map(b => b.id)).size === B.length && Object.values(u.energi).every(e => e >= 0 && e <= PENUH) && Object.keys(u.punya).every(i => u.energi[i] >= PENUH) && Array.isArray(u.penuh) && Array.isArray(u.minta) && (!PANGGUNG.includes(s.phase) || Array.isArray(s.ctx?.ikut || s.ctx?.juara)); };

  const api = { PENUH, DAPAT, BANK, JENIS, BOBOT, FASE, PANGGUNG, MASUK, MUNDUR, PILIH, JENDELA, LEBIH, pasang, id, di, energi, simpan, undi, baru, tambah, kuras, urut, boleh, peserta, bisaKlaim, waktunya, mulai, periksa, sambung, sisaIkut, ambil, siap, habis, klaim, waktu, bisaAktif, aktifkan, pilihan, pilih, foto, penangkal, putar, tutup, keluar, view, valid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SelogoUlti = api;
})(typeof self !== 'undefined' ? self : globalThis);
