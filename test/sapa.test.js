// Reaksi antar pemain: hanya bentuk yang dikenal, hanya ke orang di ruang yang sama, dan ada jedanya.
const A = require('assert'), R = require('../ruang.js'); const asli = Date.now; let kini = 1e12; Date.now = () => kini; const T = i => ('token' + i).padEnd(20, 'x'), on = () => true;
const r = R.create('MEJA', { token: T(0), name: 'A', look: 0 }), [a] = r.players; R.ops.join({ token: T(1), name: 'B', look: 1 }, r, undefined, on); const b = r.players[1], kirim = (s, p = a) => R.ops.sapa({ s }, r, p, on);
A.equal(kirim('muka:0'), undefined); R.ops.start({}, r, a, on); const v = r.game.v; // hanya saat bermain
A.deepEqual(kirim('muka:0'), { sig: { by: a.id, sapa: 'muka:0' } }); A.equal(kirim('kata:1'), undefined); A.ok(kirim('kata:1', b)); // jedanya per orang
kini += 1000; A.ok(kirim(`lempar:1:${b.id}`)); kini += 1000; A.equal(kirim(`lempar:0:${b.id}`), undefined); kini += 1000; A.ok(kirim('muka:3')); kini += 1000; A.ok(kirim(`lempar:0:${b.id}`)); // lemparan lebih jarang
for (const n of [2, 3, 4]) { kini += 1800; A.ok(kirim(`lempar:${n}:${b.id}`), 'barang ' + n); }
kini += 9000; A.ok(kirim(`jahil:4:${b.id}`)); kini += 4000; A.equal(kirim('jahil:5'), undefined); kini += 1000; A.ok(kirim('jahil:5')); kini += 1000; A.ok(kirim(`lempar:2:${b.id}`)); // barang jahil punya jedanya sendiri, bersama untuk semua jenisnya
kini += 20000; A.ok(kirim(`jahil:7:${b.id}`)); kini += 20000; for (const s of [`jahil:5:${b.id}`, `jahil:8:${b.id}`, 'jahil:7', `jahil:7:${a.id}`, 'jahil:0', 'jahil:', `jahil:0:${a.id}`, 'jahil:0:zzz', 'muka:4', 'muka:', 'kata:6', 'kata:<b>', `lempar:5:${b.id}`, `lempar:0:${a.id}`, 'lempar:0:zzz', 'lempar:0:', 'lempar:0', '', null, undefined, 7, {}, ['muka:1', 'x'], '__proto__']) A.equal(kirim(s), undefined, String(s));
R.ops.join({ token: T(2), name: 'C', look: 2 }, r, undefined, on); A.equal(kirim('muka:1', r.players[2]), undefined); A.equal(r.game.v, v); A.ok(R.SEPI.includes('sapa')); // penunggu tidak ikut, permainan tidak berubah
Date.now = asli; console.log('Reaksi OK');
