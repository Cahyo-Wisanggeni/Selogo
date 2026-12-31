// Simulasi giliran acak: tiap kartu selalu ada di tepat satu tempat, dan permainan selalu selesai.
// node test/sim.test.js <bagian> <jumlah permainan>; `npm test` menjalankan beberapa bagian sekaligus.
const B = require('../engine.js'); const A = require('assert');
const part = +process.argv[2] || 0, games = +process.argv[3] || 1500;
const mk = i => [part + 1, i + 1, 77, 1234567];
function bot(seed) { let x = seed * 2654435761 >>> 0; return n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }; }
function play(i, watch) {
  const n = 2 + i % 5, mode = i % 2 ? 41 : 31, r = bot(i + part * 1e5 + 1), pick = a => a[r(a.length)];
  let s = B.create({ mode, sessions: 3, skill: ['234A', '234A', '', '2', '34A', '23A'][i % 6], seed: mk(i), players: Array.from({ length: n }, (_, k) => ({ id: k, name: 'P' + k, seat: k })) }), k = 0, chain = 0;
  while (s.phase !== 'over') {
    A.ok(++k < 3000, 'tidak selesai');
    if (watch) {
      const all = [...s.stock, ...s.open, ...s.hands.flat()]; A.equal(all.length, 52); A.equal(new Set(all).size, 52);
      s.hands.forEach((h, p) => A.ok(h.length === 4 || (p === s.turn && h.length === 5) || (p === s.actor && h.length === 3 && s.ctx?.k === 'A')));
      if (s.phase === 'draw') chain = 0; else A.ok(++chain < 60, 'rantai skill terlalu panjang');
      turns++;
    }
    if (watch && s.players.length > 2 && !r(260)) { // ada yang keluar di tengah permainan
      const out = r(s.players.length), id = s.players[out].id, was = s, left = s.players.filter(q => q.id !== id), top = s.open.at(-1); s = B.quit(s, out); quits++;
      A.ok(B.valid(s), 'state rusak setelah ada yang keluar'); A.deepEqual(s.players.map(q => ({ ...q, seat: 0 })), left.map(q => ({ ...q, seat: 0 }))); A.equal(new Set(s.players.map(q => q.seat)).size, s.players.length); if (s.players.length < 5) A.ok(s.players.every(q => q.seat < 4)); A.equal(s.v, was.v + 1); A.equal(s.open.at(-1), top); A.equal(s.ev.at(-1).k, 'out');
      s.players.forEach((q, j) => { const o = was.players.findIndex(x => x.id === q.id); A.deepEqual([...s.hands[j]].sort(), [...was.hands[o]].sort()); s.results.forEach((x, k2) => { A.equal(x.totals[j], was.results[k2].totals[o]); }); });
      for (const x of s.results) { A.equal(x.ranks[x.win], 1); A.equal(x.totals.length, s.players.length); }
      if (was.actor >= 0 && was.actor !== out) A.equal(s.players[s.actor].id, was.players[was.actor].id, 'yang sedang bermain tidak boleh berganti'); if (was.turn !== out && was.actor >= 0) A.equal(s.players[s.turn].id, was.players[was.turn].id);
      for (const e of s.log) A.ok(e.k === 'out' || s.players[e.p]); continue;
    }
    const p = s.actor, h = s.hands[p]; let a;
    switch (s.phase) {
      case 'end': { const w = s.results.at(-1).win; const n0 = s.players.length, baru = watch && !r(4) ? Array.from({ length: 1 + r(3) }, (_, k) => ({ id: `t${i}-${s.session}-${k}`, name: 'T' + k, look: 0 })) : []; s = B.apply(s, { t: 'next', baru }); if (baru.length) { joins++; A.ok(B.valid(s)); A.equal(s.players.length, Math.min(6, n0 + baru.length)); A.deepEqual(s.players.map(q => q.seat), B.seats(s.players.length)); for (const x of s.results) A.equal(x.totals.length, s.players.length); for (const x of s.results.slice(0, s.session - 1)) { /* hanya sesi yang sudah lewat: sesi baru bisa langsung selesai saat kartu dibagikan */ for (let k = n0; k < s.players.length; k++) { A.equal(x.totals[k], null); A.equal(x.ranks[k], 1 + x.totals.filter(t => t !== null).length); } } A.equal(B.board(s).length, s.players.length); } if (s.phase === 'draw') A.equal(s.turn, w); continue; }
      case 'draw': a = { t: B.ambilan(s.open.at(-1)) && r(5) < 2 ? 'open' : 'stock' }; break;
      case 'discard': a = { t: 'discard', c: pick(h) }; break;
      case 'two': a = r(5) ? { t: 'take', c: pick(s.open.filter(B.takeable)) } : { t: 'skip' }; break;
      case 'ace': a = { t: 'drop', c: pick(h.filter(B.isAce)) }; break;
      case 'target': a = s.ctx.k === '3' && !r(5) ? { t: 'skip' } : { t: 'target', to: pick(s.players.map((_, j) => j).filter(j => j !== p)) }; break;
      case 'pick': a = { t: 'pick', i: r(s.hands[s.ctx.to].length) }; break;
      case 'peek': a = { t: pick(['accept', 'ignore']) }; break;
    }
    const lalu = s; s = B.apply(s, { ...a, p }); A.ok(s, 'langkah sah ditolak'); if (watch && a.t === 'target' && lalu.ctx.k === 'A') { const e = s.ev.find(e => e.k === 'perisai'), punya = B.susun(lalu.skill).includes('4') && lalu.hands[a.to].some(c => B.rank(c) === '4'); A.equal(!!e, punya, 'kartu 4 selalu menahan 2 As, dan hanya kalau memang ada'); if (e) { tahan++; A.ok(lalu.hands[a.to].includes(e.c)); A.ok(s.open.includes(e.c) || s.phase === 'over' || s.phase === 'end'); } }
  }
  return s;
}
let turns = 0, quits = 0, joins = 0, tahan = 0;
for (let i = 0; i < games; i++) play(i, true);
for (let i = 0; i < 60; i++) { const a = play(i), b = play(i); a.gid = b.gid = 0; A.deepEqual(a, b); } // seed sama, hasil sama
console.log(`Bagian ${part}: ${games} permainan, ${turns} langkah, ${quits} kali ada yang keluar, ${joins} kali ada yang menyusul, ${tahan} kali tertahan kartu 4 OK`);
