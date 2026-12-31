// Mode Dadu lewat ruang online: hanya host yang mengatur, rahasia tetap rahasia, timer, terputus, keluar, menonton, dan bot. Ditambah permainan acak penuh.
const A = require('assert'), R = require('../ruang.js'), B = require('../engine.js'), D = B.DADU, asli = Date.now; let maju = 0; Date.now = () => asli() + maju; const T = i => ('token' + i).padEnd(20, 'x'), on = () => true;
const buat = () => R.create('MEJA', { token: T(0), name: 'A', look: 0 }), masuk = (r, i) => { R.ops.join({ token: T(i), name: 'P' + i, look: i % 8 }, r, undefined, on); return r.players.at(-1); };
{ // pengaturan
  const r = buat(), [h] = r.players, b = masuk(r, 1); A.equal(R.view(r, b, on).dadu, 0, 'bawaannya Mati'); R.ops.set({ dadu: 2 }, r, b, on); A.equal(r.dadu, 0, 'bukan host'); for (const x of [1, 4, '2', null, {}]) R.ops.set({ dadu: x }, r, h, on); A.equal(r.dadu, 0); R.ops.set({ dadu: 3 }, r, h, on); A.equal(R.view(r, b, on).dadu, 3); R.ops.start({}, r, h, on); A.equal(r.game.dadu.n, 3); R.ops.set({ dadu: 0 }, r, h, on); A.equal(r.dadu, 3);
}
// Tidak ada yang bocor: kartu yang terlihat oleh p hanya miliknya, yang ia ketahui, yang dibuka untuk semua, atau yang memang sedang boleh dilihat.
function rahasia(g, v, me) {
  A.ok(!v.rng && !v.dadu.tahu); if (g.actor < 0) return; const boleh = new Set([...(me >= 0 ? g.hands[me] : []), ...g.dadu.tahu.filter(t => t.oleh === me).map(t => t.c), ...g.dadu.efek.filter(e => e.k === 'bongkar').map(e => e.c)]), semua = g.actor === me && g.phase === 'pick' && g.ctx.k === 'A' ? g.ctx.to : -1;
  v.hands.forEach((h, p) => { A.equal(h.length, g.hands[p].length); if (p !== semua) for (const c of h) A.ok(c === '' || boleh.has(c), 'kartu bocor'); }); A.ok(v.stock.every((c, i) => c === '' || (i === g.stock.length - 1 && B.OYEN.efek(g, 'bongkar'))), 'isi tumpukan bocor'); if (g.actor !== me) A.ok(!v.ctx?.dua, 'dua kartu Rezeki Oyen bocor'); if (g.actor !== me && v.ctx) for (const k of ['c', 'kartu', 't', 'lihat']) A.ok(!(k in v.ctx), k + ' bocor'); for (const e of v.dadu.efek) if (e.c && e.k !== 'bongkar') A.equal(e.p, me); for (const e of [...v.ev, ...v.log]) A.ok(e.r === undefined || e.r === me);
}
{ // timer: habis saat memilih dianggap Abaikan, lalu waktu baru untuk mengambil dan membuang
  let n = 0; for (let i = 0; i < 400 && n < 12; i++) { const r = buat(), [h] = r.players; masuk(r, 1); masuk(r, 2); R.ops.set({ dadu: 2, timer: 10 }, r, h, on); R.ops.start({}, r, h, on); if (r.game.phase !== 'dadu') continue; n++; const p = r.game.actor, q = r.players.find(x => x.id === r.game.players[p].id); if (n % 2) { R.ops.act({ a: { t: 'pakai' }, v: r.game.v }, r, q, on); if (!D.FASE.includes(r.game.phase)) continue; }
    maju += R.otomatis(r, on) + 10; R.jalan(r, on); A.equal(r.game.actor, p, 'gilirannya tetap ada'); A.ok(['draw', 'ace'].includes(r.game.phase), r.game.phase); A.ok(!r.game.players[p].skip); if (r.game.phase === 'draw') A.ok(R.otomatis(r, on) > 9000, 'waktu baru'); }
  A.ok(n >= 12);
}
// Permainan acak penuh di ruang: orang asal pencet, bot, terputus, keluar, menonton, ikut di sesi berikutnya.
const acak = n => Math.floor(Math.random() * n), pilih = a => a[acak(a.length)]; let langkah = 0, skill = {}, keluar = 0, susul = 0, habis = 0;
function asal(g, me) { // langkah sah yang acak
  const x = g.ctx, H = g.hands[me]; switch (g.phase) {
    case 'dadu': return { t: acak(5) ? 'pakai' : 'abaikan' }; case 'dlihat': return { t: 'lanjut' };
    case 'dpilih': if (!x.wajib && !acak(15)) return { t: 'abaikan' }; return x.butuh === 'L' ? { t: 'lawan', to: pilih(D.sasaran(g, me).filter(q => !x.lawan.includes(q))) } : x.butuh === 'B' ? { t: 'buta', i: pilih(g.hands[x.lawan[0]].map((_, i) => i).filter(i => !D.terkunci(g, x.lawan[0], g.hands[x.lawan[0]][i]))) } : x.butuh === 'T' ? { t: 'terbuka', c: pilih(g.open.slice(-5).filter(B.takeable)) } : { t: 'kartu', c: pilih(D.pilihan(g, me)) };
    case 'draw': return { t: B.ambilan(g.open.at(-1)) && !D.tertutup(g, me) && !acak(3) ? 'open' : 'stock' }; case 'discard': return { t: 'discard', c: pilih(H.filter(c => !D.tergembok(g, me, c))) }; case 'two': return { t: 'take', c: pilih(g.open.filter(B.takeable)) };
    case 'ace': return { t: 'drop', c: pilih(H.filter(c => B.isAce(c) && !D.tergembok(g, me, c))) }; case 'target': return { t: 'target', to: pilih(D.sasaran(g, me)) }; case 'pick': return { t: 'pick', i: pilih(g.hands[x.to].map((_, i) => i).filter(i => !D.terkunci(g, x.to, g.hands[x.to][i]))) }; case 'peek': return { t: pilih(['accept', 'ignore']) }; case 'rezeki': return { t: 'rezeki', c: pilih(x.dua) };
  }
}
for (let i = 0; i < (+process.argv[2] || 360); i++) {
  const r = buat(), [h] = r.players, n = 2 + i % 5, putus = new Set(), hidup = p => !putus.has(p); let id = 10; for (let k = 1; k < n; k++) if (i % 3 === 0) R.ops.bot({}, r, h, on); else masuk(r, k); R.ops.set({ dadu: 2 + (i >> 1) % 2, mode: i % 4 ? 41 : 31, sessions: 1 + i % 3, timer: i % 2 ? 10 : 0, skill: ['23A', '', '2A', '3'][i % 4] }, r, h, on); R.ops.start({}, r, h, on);
  for (let k = 0; r.game && r.game.phase !== 'over'; k++) {
    A.ok(k < 5000, 'permainan tidak selesai'); const g = r.game, all = [...g.stock, ...g.open, ...g.hands.flat()]; A.equal(all.length, 52); A.equal(new Set(all).size, 52); A.ok(B.valid(g)); langkah++;
    if (k % 7 === 0) { for (const p of r.players) rahasia(g, R.view(r, p, hidup).game, g.players.findIndex(q => q.id === p.id)); }
    if (g.phase === 'end') { A.ok(!g.dadu.efek.length); if (r.players.length < 6 && !acak(3)) { masuk(r, id++ % 8); susul++; } R.ops.act({ a: { t: 'next' }, v: g.v }, r, r.players.find(p => !p.bot && hidup(p)) || h, on); A.ok(r.game.hands.every(x => x.length === 4 || r.game.phase !== 'dadu')); continue; }
    if (g.phase === 'draw' && !g.drawn) A.ok(g.hands.every(x => x.length === 4), 'tangan harus 4 kartu sebelum mengambil');
    const orang = r.players.filter(p => !p.bot && g.players.some(q => q.id === p.id)); if (g.players.length > 2 && orang.length > 1 && !acak(150)) { const p = pilih(orang); R.ops.leave({}, r, p); keluar++; continue; }
    const a = g.players[g.actor], q = r.players.find(p => p.id === a.id); if (a.bot) { A.ok(R.jalan(r, hidup), 'bot macet'); } else if (!acak(40)) { if (acak(2)) putus.add(q); R.jalan(r, hidup); putus.clear(); habis++; } else { const x = asal(g, g.actor); R.ops.act({ a: x, v: g.v }, r, q, on); A.notEqual(r.game.v, g.v, `langkah sah ditolak: ${JSON.stringify(x)} ${g.phase} ${JSON.stringify(g.ctx)}`); }
    for (const e of r.game?.ev || []) if (e.k === 'pakai' && r.game !== g) skill[e.id] = (skill[e.id] || 0) + 1;
  }
}
A.ok(D.KUNCI.filter(k => k !== 'tiru' && !D.ENERGI[k]).every(k => skill[k] > 0), 'ada kartu yang tidak pernah terpakai: ' + D.KUNCI.filter(k => !skill[k])); Date.now = asli;
console.log(`Dadu di ruang OK: ${langkah} langkah, ${Object.values(skill).reduce((a, b) => a + b)} skill dipakai, ${keluar} keluar, ${susul} menyusul, ${habis} waktu habis atau terputus`);
