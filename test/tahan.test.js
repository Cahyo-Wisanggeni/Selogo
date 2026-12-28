// Perbaikan dari audit: host yang terputus menekan Mulai, langkah berbentuk salah, dan host yang diam di jeda antar sesi.
const A = require('assert'), R = require('../ruang.js'), B = require('../engine.js'); const T = i => ('token' + i).padEnd(20, 'x'), on = () => true, asli = Date.now; let maju = 0; Date.now = () => asli() + maju;
const buat = () => R.create('MEJA', { token: T(0), name: 'A', look: 0 }), masuk = (r, i) => { R.ops.join({ token: T(i), name: 'P' + i, look: i }, r, undefined, on); return r.players.at(-1); }, tamat = r => { for (let k = 0; r.game.actor >= 0; k++) { A.ok(k < 2000); R.jalan(r, on); } };
{ // 1. saluran kabar host sedang putus saat ia menekan Mulai: ia tetap di ruang dan ikut bermain
  const r = buat(), [h] = r.players, putus = p => !!p.bot; R.ops.bot({}, r, h, on); R.ops.start({}, r, h, putus); A.ok(r.players.includes(h)); A.equal(r.game.players.length, 2); A.equal(R.view(r, h, putus).status, 'play'); A.equal(R.otomatis(r, putus), null, 'bot menunggu host kembali'); A.ok(R.otomatis(r, on) !== undefined);
  const s = buat(), [a] = s.players; A.throws(() => R.ops.start({}, s, a, putus), /minimal 2/); const b = masuk(s, 1), hanyaB = p => p === b; R.ops.start({}, s, a, hanyaB); A.equal(s.game, null, 'yang terputus bukan host kalau ada teman yang tersambung'); A.equal(s.players.length, 2);
}
{ // 2. bentuk yang salah ditolak tanpa mengubah apa pun
  const s0 = B.create({ mode: 41, sessions: 1, players: [0, 1, 2].map(k => ({ id: 'p' + k, name: 'P' + k, seat: k })) }), aneh = ['0', '1', '2', '__proto__', 'length', 'constructor', .5, 1.5, -1, 4, 99, NaN, Infinity, null, undefined, [1], {}, true];
  const pilih = { ...s0, phase: 'pick', actor: 0, turn: 0, drawn: true, ctx: { k: '3', to: 1 } }, tunjuk = { ...s0, phase: 'target', actor: 0, turn: 0, drawn: true, ctx: { k: '3' } }, salin = JSON.stringify([pilih, tunjuk]);
  for (const x of aneh) { A.equal(B.apply(pilih, { t: 'pick', i: x, p: 0 }), null, 'pick ' + String(x)); if (x !== 1 && x !== 2) A.equal(B.apply(tunjuk, { t: 'target', to: x, p: 0 }), null, 'target ' + String(x)); }
  A.equal(B.apply(tunjuk, { t: 'target', to: 0, p: 0 }), null); for (const t of [['pick'], {}, null, 1, undefined]) A.equal(B.apply(pilih, { t, i: 0, p: 0 }), null); A.equal(B.apply(pilih, null), null); A.equal(JSON.stringify([pilih, tunjuk]), salin);
  for (const i of [0, 1, 2, 3]) A.equal(B.apply(pilih, { t: 'pick', i, p: 0 }).phase, 'peek'); for (const to of [1, 2]) A.equal(B.apply(tunjuk, { t: 'target', to, p: 0 }).ctx.to, to);
  const r = buat(), [h] = r.players; masuk(r, 1); R.ops.start({}, r, h, on); A.equal(R.ops.sapa({ s: ['muka:1'] }, r, h, on), undefined);
}
{ // 3. host diam di jeda antar sesi: 30 detik kemudian yang lain boleh melanjutkan, tepat satu kali
  const r = buat(), [h] = r.players, b = masuk(r, 1); R.ops.set({ sessions: 3 }, r, h, on); R.ops.start({}, r, h, on); const c = masuk(r, 2); tamat(r); const v = r.game.v, lanjut = p => R.ops.act({ a: { t: 'next' }, v }, r, p, on);
  lanjut(b); A.equal(r.game.phase, 'end'); maju += 29e3; lanjut(b); A.equal(r.game.phase, 'end', 'belum 30 detik'); maju += 1500; lanjut(b); A.equal(r.game.session, 2); A.equal(r.game.players.length, 3); const v2 = r.game.v; lanjut(c); lanjut(h); A.equal(r.game.v, v2, 'ketukan ganda diabaikan');
  tamat(r); R.ops.act({ a: { t: 'next' }, v: r.game.v }, r, h, on); A.equal(r.game.session, 3, 'host tetap bisa langsung');
}
Date.now = asli; console.log('Perbaikan audit OK');
