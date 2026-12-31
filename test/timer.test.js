// Batas waktu giliran di ruang online: jam palsu, jadi selesai seketika.
const A = require('assert'), B = require('../engine.js'), R = require('../ruang.js'), BOT = require('../bot.js');
const asli = Date.now; let kini = 1e12; Date.now = () => kini; const T = i => ('token' + i).padEnd(20, 'x'), putus = new Set(), on = p => !!p.bot || !putus.has(p.token), maju = ms => { kini += ms; };
const ruang = (timer, orang = 2, bot = 0) => { putus.clear(); const r = R.create('MEJA', { token: T(0), name: 'P0', look: 0 }); for (let i = 1; i < orang; i++) R.ops.join({ token: T(i), name: 'P' + i, look: i }, r, undefined, on); for (let i = 0; i < bot; i++) R.ops.bot({}, r, r.players[0], on); R.ops.set({ timer }, r, r.players[0], on); return r; };
const mulai = (r, hands, top) => { R.ops.start({}, r, r.players[0], on); const g = r.game, pakai = new Set([...hands.flat(), ...top]); Object.assign(g, { hands: hands.map(h => [...h]), stock: [...B.SUITS.flatMap(s => B.RANKS.map(q => q + s)).filter(c => !pakai.has(c)), ...top], open: [], fresh: hands.map(() => []), turn: 0, actor: 0, drawn: false, phase: 'draw', ctx: null, results: [], ev: [] }); A.ok(B.valid(g)); r.batas = BOT.batas(null, g, 0, kini); return r; };
const X = ['5S', '6H', '7D', '8C'], Y = ['5H', '6D', '7C', '8S'], Z = ['5D', '6C', '7S', '8H'], act = (r, i, a) => R.ops.act({ a, v: r.game.v }, r, r.players[i], on);
// hanya host, hanya pilihan yang ada, dan hanya di lobi
let r = ruang(15); A.equal(r.timer, 15); R.ops.set({ timer: 7 }, r, r.players[0], on); A.equal(r.timer, 15); R.ops.set({ timer: 30, skill: '' }, r, r.players[1], on); A.equal(r.timer, 15); A.equal(r.skill, '234A'); R.ops.set({ skill: 'A3' }, r, r.players[0], on); A.equal(r.skill, '3A');
R.ops.start({}, r, r.players[0], on); A.equal(r.game.timer, 15); A.equal(r.game.skill, '3A'); R.ops.set({ timer: 10 }, r, r.players[0], on); A.equal(r.timer, 15); A.ok(R.view(r, r.players[0], on).sisa > 15000); // undian dan pembagian kartu tidak ikut dihitung
// habis sebelum mengambil: ambil tertutup lalu buang kartu itu, tangan tetap, giliran pindah
r = mulai(ruang(10), [X, Y], ['9S']); A.equal(R.otomatis(r, on), 10700); maju(10700); A.equal(R.otomatis(r, on), 150); A.ok(R.jalan(r, on)); A.equal(r.game.actor, 1); A.deepEqual([...r.game.hands[0]].sort(), [...X].sort()); A.equal(r.game.open.at(-1), '9S'); A.ok(!r.game.players[0].skip);
A.ok(R.otomatis(r, on) > 10700); // pemain berikutnya mendapat jatah penuh, ditambah waktu animasi
// ambil lalu buang satu jatah; sesudah mengambil, sisa waktunya berlanjut
r = mulai(ruang(10), [X, Y], ['9S']); maju(6000); act(r, 0, { t: 'stock' }); A.equal(r.game.phase, 'discard'); A.equal(R.view(r, r.players[0], on).sisa, 4000 + 900); maju(4900 + 700); R.jalan(r, on); A.equal(r.game.actor, 1); A.equal(r.game.open.at(-1), '9S');
// skill mendapat jatah baru, dan kalau habis skillnya dilewati
r = mulai(ruang(10), [X, Y], ['3C']); maju(9000); act(r, 0, { t: 'stock' }); act(r, 0, { t: 'discard', c: '3C' }); A.equal(r.game.phase, 'target'); A.ok(R.view(r, r.players[0], on).sisa >= 10000); act(r, 0, { t: 'target', to: 1 }); act(r, 0, { t: 'pick', i: 0 }); A.equal(r.game.phase, 'peek'); maju(20000); R.jalan(r, on); A.equal(r.game.actor, 1); A.equal(r.game.hands[0].length, 4); A.equal(r.game.hands[1].length, 4); A.ok(B.valid(r.game));
// 2 As tetap dijalankan walau waktunya habis
r = mulai(ruang(10), [['AS', '6H', '7D', '8C'], Y], ['KH', 'AH']); act(r, 0, { t: 'stock' }); A.equal(r.game.phase, 'ace'); maju(30000); R.jalan(r, on); A.equal(r.game.actor, 1); A.equal(r.game.hands[0].filter(B.isAce).length, 1); A.equal(r.game.hands[0].length, 4);
// yang terputus: sesudah sekali dilewati tidak perlu ditunggu penuh; semua pergi: jam berhenti, dan yang kembali mendapat jatah penuh
r = mulai(ruang(30), [X, Y], ['9H', '9S']); putus.add(T(0)); r.players[0].lost = kini; maju(30700); R.jalan(r, on); A.ok(r.game.players[0].skip); act(r, 1, { t: 'stock' }); act(r, 1, { t: 'discard', c: '9H' }); A.equal(r.game.actor, 0); A.equal(R.otomatis(r, on), 2500);
putus.add(T(1)); A.equal(R.otomatis(r, on), null); maju(600e3); putus.clear(); A.equal(R.otomatis(r, on), 30700);
// tanpa timer: tidak ada yang jalan sendiri; bot tidak dibatasi
r = mulai(ruang(0), [X, Y], ['9S']); A.equal(R.otomatis(r, on), null); A.equal(R.view(r, r.players[0], on).sisa, 0);
r = mulai(ruang(10, 1, 1), [X, Y], ['9S']); act(r, 0, { t: 'stock' }); act(r, 0, { t: 'discard', c: '9S' }); A.equal(r.batas, 0); A.ok(R.otomatis(r, on) < 5000);
Date.now = asli; console.log('Timer OK');
