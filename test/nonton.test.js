// Enam kursi, dan datang di tengah permainan: menonton tanpa melihat kartu, lalu ikut main mulai ronde berikutnya.
const A = require('assert'), R = require('../ruang.js'), B = require('../engine.js'); const T = i => ('token' + i).padEnd(20, 'x'), on = () => true;
const masuk = (r, i) => { R.ops.join({ token: T(i), name: 'P' + i, look: i % 8 }, r, undefined, on); return r.players.at(-1); }, buat = () => R.create('MEJA', { token: T(0), name: 'A', look: 0 }), rahasia = g => [...g.hands.flat(), ...g.stock, ...g.fresh.flat()].every(c => c === '') && !g.rng && !(g.ctx && g.ctx.c);
const tamat = (r, tiap) => { for (let k = 0; r.game && r.game.actor >= 0; k++) { A.ok(k < 2000); tiap?.(); R.jalan(r, on); } }; // semua giliran dijalankan: bot berpikir, orang dilewati
A.deepEqual([2, 3, 4, 5, 6].map(n => B.seats(n)), [[0, 2], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5]]);
{ // penonton masuk di sesi 1, main mulai sesi 2
  const r = buat(), [a] = r.players, b = masuk(r, 1); R.ops.set({ sessions: 3 }, r, a, on); R.ops.start({}, r, a, on); const c = masuk(r, 2), d = masuk(r, 3), e = masuk(r, 4), f = masuk(r, 5);
  A.throws(() => masuk(r, 6), /maksimal 6/); const v = r.game.v; R.ops.act({ a: { t: 'stock' }, v }, r, c, on); A.equal(r.game.v, v, 'penonton tidak boleh melangkah'); A.equal(R.ops.sapa({ s: 'muka:0' }, r, c, on), undefined);
  let n = 0; tamat(r, () => { const w = R.view(r, c, on); A.equal(w.status, 'wait'); A.ok(rahasia(w.game), 'kartu bocor ke penonton'); n++; }); A.ok(n > 4); A.equal(r.game.phase, 'end'); A.equal(r.game.players.length, 2);
  R.ops.leave({}, r, f); R.ops.act({ a: { t: 'next', baru: [{ id: 'curang', name: 'X' }] }, v: r.game.v }, r, a, x => x !== e); // yang keluar atau terputus tidak ikut, dan daftarnya tidak bisa dikirim dari luar
  A.deepEqual(r.game.players.map(p => p.id), [a, b, c, d].map(p => p.id)); A.deepEqual(r.game.players.map(p => p.seat), [0, 1, 2, 3]); A.equal(r.game.session, 2); A.ok(r.game.hands.every(h => h.length >= 4)); A.ok(B.valid(r.game));
  A.equal(R.view(r, c, on).status, 'play'); A.equal(R.view(r, e, on).status, 'wait'); A.deepEqual(r.game.results[0].totals.slice(2), [null, null]); A.deepEqual(r.game.results[0].ranks.slice(2), [3, 3]);
  tamat(r); R.ops.act({ a: { t: 'next' }, v: r.game.v }, r, a, on); A.equal(r.game.players.length, 5); tamat(r); A.equal(r.game.phase, 'over'); const papan = B.board(r.game); A.equal(papan.length, 5); A.ok(papan.find(x => x.i === 4).sum >= 7);
}
{ // main ulang: semua yang ada di ruang ikut. Enam orang, lalu dua keluar: mejanya kembali persegi
  const r = buat(), [a] = r.players; masuk(r, 1); R.ops.start({}, r, a, on); for (const i of [2, 3, 4, 5]) masuk(r, i); tamat(r); R.ops.start({}, r, a, on); A.equal(r.game.players.length, 6); A.ok(B.valid(r.game)); A.equal(r.game.stock.length, 28);
  R.ops.leave({}, r, r.players[2]); A.deepEqual(r.game.players.map(p => p.seat), [0, 1, 2, 3, 4]); R.ops.leave({}, r, r.players[1]); A.deepEqual(r.game.players.map(p => p.seat), [0, 1, 2, 3]); A.ok(B.valid(r.game)); tamat(r); A.equal(r.game.phase, 'over');
}
{ // semua pemain asli pergi: penonton jadi host dan tidak terjebak
  const r = buat(), [a] = r.players, b = masuk(r, 1); R.ops.start({}, r, a, on); const c = masuk(r, 2); R.ops.leave({}, r, a); A.equal(r.game, null); A.equal(R.view(r, c, on).status, 'lobby'); R.ops.leave({}, r, b); A.equal(R.view(r, c, on).host, c.id);
}
{ // bot yang sedang bermain tidak digusur; begitu permainan selesai, satu bot mengalah
  const r = buat(), [a] = r.players; for (let i = 0; i < 5; i++) R.ops.bot({}, r, a, on); A.equal(r.players.length, 6); R.ops.start({}, r, a, on); A.throws(() => masuk(r, 1), /maksimal 6/); tamat(r); masuk(r, 1); A.equal(r.players.length, 6); A.equal(r.players.filter(p => p.bot).length, 4);
}
console.log('Enam kursi dan menonton OK');
