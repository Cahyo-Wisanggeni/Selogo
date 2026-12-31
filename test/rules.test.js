const B = require('../engine.js'); const A = require('assert');
const sc = h => B.score(h).total;
A.equal(sc(['2S','3D','4S','5H']), -2);
A.equal(sc(['AS','KS','QS','JS']), 41);
A.equal(sc(['AS','KS','QS','10H']), 21);
A.equal(sc(['10D','10H','2D','3D']), 5);
const mk = (hands, o = {}) => { // state buatan
  const s = B.create({ mode: o.mode || 41, sessions: o.sessions || 1, players: hands.map((_, i) => ({ id: 'p' + i, name: 'P' + i, seat: i })) });
  const used = new Set([...hands.flat(), ...(o.open || []), ...(o.top || [])]);
  s.stock = B.SUITS.flatMap(x => B.RANKS.map(r => r + x)).filter(c => !used.has(c)).concat((o.top || []).slice().reverse());
  Object.assign(s, { hands, fresh: hands.map(() => []), open: o.open || [], turn: 0, actor: 0, drawn: false, phase: 'draw', ctx: null, results: [], last: false, session: 1 });
  return s;
};
const go = (s, ...as) => as.reduce((x, a) => { const y = B.apply(x, a); A.ok(y, 'ilegal ' + JSON.stringify(a) + ' di ' + x.phase); return y; }, s);
const X = ['5S','6H','7D','8C'], Y = ['5H','6D','7C','8S'], Z = ['5D','6C','7S','8H'];
// giliran biasa. Yang tergeletak paling atas milik pemain berikutnya, termasuk 2 dan 3 yang tidak ditimpa; hanya 4 yang tidak bisa diambil
let s = go(mk([X, Y, Z], { top: ['9S'] }), { t: 'stock', p: 0 }); A.equal(s.phase, 'discard');
s = go(s, { t: 'discard', p: 0, c: '9S' }); A.equal(s.actor, 1); A.deepEqual(s.open, ['9S']);
A.equal(go(s, { t: 'open', p: 1 }).hands[1].length, 5);
A.equal(B.apply(mk([X, Y], { open: ['4S'] }), { t: 'open', p: 0 }), null);
for (const c of ['2S','3S']) { s = go(mk([X, Y], { open: ['KD', c] }), { t: 'open', p: 0 }); A.equal(s.phase, 'discard'); A.ok(s.hands[0].includes(c)); A.deepEqual(s.open, ['KD']); }
A.equal(B.apply(mk([X, Y]), { t: 'open', p: 0 }), null); // pemain pertama: terbuka kosong
A.equal(B.apply(mk([X, Y]), { t: 'stock', p: 1 }), null); // bukan giliran
// skill 2
s = go(mk([X, Y], { open: ['KS','4H','QD'], top: ['2C'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '2C' }); A.equal(s.phase, 'two');
A.equal(B.apply(s, { t: 'take', p: 0, c: '4H' }), null); A.equal(B.apply(s, { t: 'take', p: 0, c: '2C' }), null);
s = go(s, { t: 'take', p: 0, c: 'KS' }); A.equal(s.phase, 'discard'); A.equal(s.hands[0].length, 5);
s = go(s, { t: 'discard', p: 0, c: '6H' }); A.equal(s.actor, 1);
// 2 yang skillnya dilewati tetap di atas: pemain berikutnya boleh mengambil, membuangnya, lalu memakai skillnya
s = go(mk([X, Y], { open: ['KS','4H','QD'], top: ['2C'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '2C' }, { t: 'skip', p: 0 }); A.equal(s.actor, 1); A.equal(s.open.at(-1), '2C');
s = go(s, { t: 'open', p: 1 }); A.ok(s.hands[1].includes('2C')); s = go(s, { t: 'discard', p: 1, c: '2C' }); A.equal(s.phase, 'two'); A.equal(s.actor, 1); s = go(s, { t: 'take', p: 1, c: 'KS' }, { t: 'discard', p: 1, c: '6D' }); A.equal(s.actor, 0); A.equal(s.open.at(-1), '6D');
A.equal(B.apply(go(mk([X, Y], { open: ['KS', '3H', 'QD'], top: ['2C'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '2C' }), { t: 'take', p: 0, c: '3H' }), null); // yang sudah tertimpa tetap tidak bisa dikorek dengan kartu 2
// 3 yang skillnya dilewati: sama
s = go(mk([X, Y, Z], { top: ['3C', 'KH'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }, { t: 'skip', p: 0 }, { t: 'open', p: 1 }, { t: 'discard', p: 1, c: '3C' }); A.equal(s.phase, 'target'); A.equal(s.actor, 1);
// 3 yang skillnya dipakai tertimpa kartu buangan berikutnya, jadi yang bisa diambil hanya penimpanya
for (const t of ['accept', 'ignore']) { s = go(mk([X, Y, Z], { top: ['3C', 'KH', 'KD'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }, { t: 'target', p: 0, to: 2 }, { t: 'pick', p: 0, i: 1 }, { t, p: 0 }, { t: 'discard', p: 0, c: '6H' }, { t: 'open', p: 1 }); A.ok(s.hands[1].includes('6H')); A.deepEqual(s.open, ['3C']); }
// skill 3 accept & ignore
s = go(mk([X, Y, Z], { top: ['3C', 'KH', 'KD'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }, { t: 'target', p: 0, to: 2 }, { t: 'pick', p: 0, i: 1 });
A.equal(s.phase, 'peek'); const got = s.ctx.c;
let acc = go(s, { t: 'accept', p: 0 }); A.ok(acc.hands[0].includes(got)); A.ok(acc.hands[2].includes('KH')); A.equal(acc.hands[2].length, 4); A.equal(acc.phase, 'discard');
let ign = go(s, { t: 'ignore', p: 0 }); A.ok(ign.hands[2].includes(got)); A.ok(ign.hands[0].includes('KH')); A.equal(ign.hands[0].length, 5);
// 2 As: langsung wajib, termasuk saat menerima kartu di luar giliran
s = go(mk([['AS','6H','7D','8C'], Y], { top: ['AH','KH'] }), { t: 'stock', p: 0 }); A.equal(s.phase, 'ace');
A.equal(B.apply(s, { t: 'discard', p: 0, c: '6H' }), null);
s = go(s, { t: 'drop', p: 0, c: 'AH' }); A.equal(s.phase, 'target'); A.equal(B.apply(s, { t: 'skip', p: 0 }), null);
s = go(s, { t: 'target', p: 0, to: 1 }, { t: 'pick', p: 0, i: 0 }, { t: 'accept', p: 0 }); A.equal(s.phase, 'discard'); A.equal(s.hands[1].length, 4);
s = go(mk([X, ['AS','6D','7C','8S'], Z], { top: ['3C','AD','9H','9C'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }, { t: 'target', p: 0, to: 1 });
s = go(s, { t: 'pick', p: 0, i: s.hands[1].indexOf('6D') }, { t: 'accept', p: 0 }); A.equal(s.phase, 'ace'); A.equal(s.actor, 1); // B dapat As kedua
s = go(s, { t: 'drop', p: 1, c: 'AD' }, { t: 'target', p: 1, to: 2 }, { t: 'ignore', p: 1 }); A.equal(s.actor, 0); A.equal(s.phase, 'discard'); A.equal(s.hands[1].length, 4);
// kartu 4: perisai. Serangan 2 As ke pemegangnya batal, kartu 4-nya terbuang, dan keduanya mengambil dari tumpukan tertutup
const AS2 = ['AS', '6H', '7D', '8C'], P4 = ['4S', '6D', '7C', '8S'], serang = (s, to = 1) => go(s, { t: 'stock', p: 0 }, { t: 'drop', p: 0, c: 'AH' }, { t: 'target', p: 0, to });
s = serang(mk([AS2, P4, Z], { top: ['AH', 'KH', 'KD'] })); A.equal(s.phase, 'discard'); A.equal(s.actor, 0); A.equal(s.ctx, null);
A.deepEqual([...s.hands[1]].sort(), ['6D', '7C', '8S', 'KH'].sort()); A.deepEqual(s.fresh[1], ['KH']); A.deepEqual([...s.hands[0]].sort(), [...AS2, 'KD'].sort()); A.deepEqual(s.open, ['AH', '4S']); // pemilik perisai mengambil lebih dulu
A.deepEqual(s.ev, [{ k: 'perisai', p: 1, q: 0, c: '4S' }]); A.ok(!s.log.some(e => e.k === 'aim')); A.ok(B.valid(s));
for (const me of [0, 2, -1]) { const v = B.view(s, me); if (me) A.ok(!JSON.stringify(v).includes('KD')); A.ok(!JSON.stringify(v).includes('KH'), 'gantinya tidak bocor'); A.ok(v.hands[1].every(c => c === '')); } // kartu lain milik pemegang perisai tidak pernah terlihat
s = go(s, { t: 'discard', p: 0, c: '6H' }); A.equal(s.actor, 1); A.equal(s.phase, 'draw'); // giliran berjalan seperti biasa
s = serang(mk([AS2, P4, Z], { top: ['AH', 'KH'] }), 2); A.equal(s.phase, 'pick'); A.deepEqual(s.open, ['AH']); // yang tidak punya 4 tetap bisa diserang
s = serang(mk([['AS', '4H', '7D', '8C'], Y, Z], { top: ['AH', 'KH'] })); A.equal(s.phase, 'pick'); A.ok(s.hands[0].includes('4H')); // 4 milik penyerang tidak berpengaruh
s = go(mk([X, P4, Z], { top: ['3C', 'KH'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }, { t: 'target', p: 0, to: 1 }); A.equal(s.phase, 'pick'); A.ok(s.hands[1].includes('4S')); // kartu 3 tidak tertahan
s = serang(mk([AS2, ['4S', '4D', 'KS', 'QS'], Z], { top: ['AH', 'KH', 'KD'] })); A.deepEqual(s.open, ['AH', '4D']); A.ok(s.hands[1].includes('4S')); // punya dua: hanya satu yang terpakai, yang paling tidak berguna
s = serang(mk([AS2, P4, Z], { top: ['AH', '4C', 'KD', '9H'] })); A.ok(s.hands[1].includes('4C')); // gantinya kebetulan 4 lagi: perisainya ada lagi
s = serang(mk([AS2, ['4S', 'AC', '7C', '8S'], Z], { top: ['AH', 'AD', 'KD', '9H'] })); A.equal(s.phase, 'ace'); A.equal(s.actor, 1); // gantinya As kedua: giliran pemegang perisai yang menyerang
s = serang(mk([AS2, ['4H', 'KS', 'QS', 'JS'], Z], { top: ['AH', '10D', 'AC', '9H'] })); A.equal(s.phase, 'ace'); A.equal(s.actor, 0); s = serang(mk([AS2, ['4H', 'KC', 'QC', 'JC'], Z], { top: ['AH', 'AC', 'KD'] })); A.equal(s.phase, 'over'); A.equal(s.results[0].win, 1); // gantinya melengkapi 41
s = go(mk([['AS', '6H', '7D', '8C'], P4], { top: ['AH', '9H'] }), { t: 'stock', p: 0 }, { t: 'drop', p: 0, c: 'AH' }); s.stock = []; s.open = ['KD', 'QD', 'JD', '9H', ...B.SUITS.flatMap(x => B.RANKS.map(r => r + x)).filter(c => ![...s.hands.flat(), 'KD', 'QD', 'JD', '9H', 'AH'].includes(c)), 'AH'];
s = go(s, { t: 'target', p: 0, to: 1 }); A.ok(B.valid(s)); A.equal(s.open.at(-1), '4S'); A.equal(s.hands[1].length, 4); A.equal(s.hands[0].length, 5); // tumpukan tertutup habis: buangannya dikocok, kartu 4-nya tetap di atas
A.equal(B.perisai(mk([X, P4]), 0), null); A.equal(B.perisai(mk([X, P4]), 1), '4S'); A.equal(B.perisai(B.view(mk([X, P4]), 0), 1), null); // yang tahu hanya pemiliknya
// menang
s = go(mk([['AS','KS','QS','8C'], Y], { top: ['JS'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '8C' }); A.equal(s.phase, 'over'); A.equal(s.results[0].win, 0);
s = go(mk([['AS','KS','8S','8C'], Y], { mode: 31, top: ['2S'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '8C' }); A.equal(s.phase, 'over'); A.equal(s.results[0].totals[0], 31);
// Maks 31: 32+ di bawah, makin tinggi makin bawah
s = mk([['5S','6H','7D','8C'], ['AH','KH','QH','JH'], ['AS','KS','QS','2S'], ['9D','10D','QD','5C']], { mode: 31, top: ['9C'] }); s.stock = ['9C'];
s = go(s, { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '9C' }); // p1 41 & p2 33 lewat batas
A.deepEqual(s.results[0].totals, [-10, 41, 33, 24]); A.deepEqual(s.results[0].ranks, [2, 4, 3, 1]);
// yang dikirim ke pemain lain tidak membocorkan kartu
s = go(mk([X, Y, Z], { open: ['KS', '9H'], top: ['3C', 'KH'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }, { t: 'target', p: 0, to: 1 }, { t: 'pick', p: 0, i: 2 });
const secret = [...s.stock, ...X, ...s.hands[1], 'KS', '9H'];
for (const me of [1, 2, -1]) { const v = B.view(s, me), txt = JSON.stringify(v), own = me >= 0 ? s.hands[me] : []; A.ok(!v.rng); for (const c of secret) if (!own.includes(c)) A.ok(!txt.includes('"' + c + '"'), `bocor ${c} ke ${me}`); }
A.equal(B.view(s, 0).ctx.c, s.ctx.c); A.ok(B.view(s, 0).hands[1].every(c => c === ''));
// simpanan
A.ok(B.valid(s)); A.ok(B.valid(JSON.parse(JSON.stringify(s)))); A.ok(!B.valid(null)); A.ok(!B.valid({ ...s, ver: 0 })); A.ok(!B.valid({ ...s, stock: s.stock.slice(1) })); A.ok(!B.valid({ ...s, open: ['<b>', ...s.open.slice(1)] }));
// bantuan hitung
A.deepEqual(B.best(['AS', 'KS', 'QS', '4D', 'JS'], 41), { c: '4D', total: 41 }); A.equal(B.best(['AS', 'KS', 'QS', '4D'], 41).total, 27); A.equal(B.gain(['AS', 'KS', 'QS', '4D'], 'JS', 41), 41);
A.equal(B.gain(['AS', 'KS', 'QS', '4D'], 'JS', 31), 27); // Maks 31: lebih baik 27 daripada lewat batas
// melewati giliran: kartu di tangan tidak berubah, skill tidak terpakai, giliran pindah
for (const top of [['9S'], ['3S'], ['2S']]) { s = mk([X, Y, Z], { open: ['KD'], top }); const t = B.pass(s); A.equal(t.actor, 1); A.deepEqual([...t.hands[0]].sort(), [...X].sort()); A.equal(t.v, s.v + 1); A.equal(t.open.at(-1), top[0]); }
s = B.pass(mk([['AS', '6H', '7D', '8C'], Y], { top: ['AH', 'KH', '9H'] })); A.equal(s.actor, 1); A.equal(s.hands[0].length, 4); A.equal(s.hands[0].filter(B.isAce).length, 1); // 2 As tetap dijalankan, lalu Ignore
s = B.pass(mk([X, ['AS', 'AH', '7C', '8S']])); A.ok(s);
A.deepEqual(B.create({ mode: 41, sessions: 1, players: [{ id: 'a', name: 'a', seat: 0, look: 3 }, { id: 'b', name: 'b', seat: 2 }] }).players.map(p => p.look), [3, 2]);
// pemain keluar di tengah permainan: sisanya lanjut
const W = ['9D', '10D', 'QD', '5C'];
s = go(mk([X, Y, Z, W], { open: ['KD'], top: ['9S'] }), { t: 'stock', p: 0 }); let q = B.quit(s, 0); A.ok(B.valid(q)); A.equal(q.players.length, 3); A.equal(q.actor, 0); A.equal(q.phase, 'draw'); A.deepEqual(q.hands[0], Y); // yang sedang giliran keluar: giliran pindah
q = B.quit(s, 2); A.equal(q.actor, 0); A.equal(q.phase, 'discard'); A.deepEqual(q.hands[2], W); // orang lain keluar: giliran tidak terganggu
s = go(mk([X, Y, Z, W], { top: ['3C', 'KH'] }), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }, { t: 'target', p: 0, to: 2 }, { t: 'pick', p: 0, i: 1 });
q = B.quit(s, 2); A.equal(q.phase, 'target'); A.deepEqual(q.ctx, { k: '3' }); A.ok(B.apply(q, { t: 'target', p: 0, to: 2 })); // sasaran keluar: tunjuk lagi
q = B.quit(s, 1); A.equal(q.phase, 'peek'); A.equal(q.ctx.to, 1); A.equal(q.ctx.c, s.ctx.c); A.ok(q.hands[1].includes(s.ctx.c));
A.equal(B.quit(mk([X, Y]), 0), null); // tinggal berdua: permainan berhenti, bukan lanjut sendirian
// tanda "pernah dilewati" hilang begitu pemainnya kembali bermain
s = B.pass(mk([X, Y], { top: ['9S', '9H', '9C'] })); A.equal(s.players[0].skip, true); s = B.pass(s); A.equal(s.actor, 0); s = go(s, { t: 'stock', p: 0 }); A.ok(!s.players[0].skip);
// avatar: nomor di luar daftar membuat simpanan ditolak
s = mk([X, Y]); A.ok(B.valid({ ...s, players: s.players.map((p, i) => ({ ...p, look: B.LOOKS - 1 - i })) })); A.ok(!B.valid({ ...s, players: s.players.map(p => ({ ...p, look: B.LOOKS })) })); A.ok(!B.valid({ ...s, players: s.players.map(p => ({ ...p, look: '<b>' })) }));
// skill yang dimatikan host: kartunya dibuang seperti kartu biasa, dan 2 As boleh dipegang
const tanpa = (s, skill) => Object.assign(s, { skill });
s = go(tanpa(mk([X, Y], { open: ['KS'], top: ['2C'] }), '3A'), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '2C' }); A.equal(s.actor, 1); A.equal(s.phase, 'draw');
s = go(tanpa(mk([X, Y], { top: ['3C'] }), '2A'), { t: 'stock', p: 0 }, { t: 'discard', p: 0, c: '3C' }); A.equal(s.actor, 1);
s = go(tanpa(mk([['AS', '6H', '7D', '8C'], Y], { top: ['AH'] }), '23'), { t: 'stock', p: 0 }); A.equal(s.phase, 'discard'); s = go(s, { t: 'discard', p: 0, c: '6H' }); A.equal(s.actor, 1); A.equal(s.hands[0].filter(B.isAce).length, 2);
A.equal(B.apply(tanpa(mk([X, Y], { open: ['4S'] }), ''), { t: 'open', p: 0 }), null); A.ok(B.apply(tanpa(mk([X, Y], { open: ['2S'] }), ''), { t: 'open', p: 0 })); // berlaku juga saat skillnya dimatikan
s = serang(Object.assign(mk([AS2, P4, Z], { top: ['AH', 'KH'] }), { skill: '23A' })); A.equal(s.phase, 'pick'); A.ok(s.hands[1].includes('4S')); // perisai dimatikan host, juga permainan lama yang belum mengenalnya
A.equal(B.susun('A2x'), '2A'); A.equal(B.susun('A42'), '24A'); A.equal(B.susun(undefined), '234A'); A.equal(B.susun(''), ''); A.ok(B.valid(tanpa(mk([X, Y]), ''))); A.ok(!B.valid(tanpa(mk([X, Y]), 'A2')));
A.equal(B.create({ mode: 41, sessions: 1, timer: 15, skill: '3', players: [{ id: 'a', name: 'a', seat: 0 }, { id: 'b', name: 'b', seat: 2 }] }).timer, 15); A.equal(B.create({ mode: 41, sessions: 1, timer: 7, players: [{ id: 'a', name: 'a', seat: 0 }, { id: 'b', name: 'b', seat: 2 }] }).timer, 0);
console.log('Aturan OK');
