// Bot: langkahnya selalu sah, permainannya selalu selesai, tingkat yang lebih tinggi memang lebih kuat, dan tidak pernah memakai kartu yang seharusnya tidak terlihat.
const A = require('assert'), B = require('../engine.js'), Bot = require('../bot.js');
// Pengacak tetap: hasilnya selalu sama untuk kode yang sama, jadi uji ini tidak pernah gagal karena sial.
const tetap = a => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function main(tingkat, mode, seed, n = tingkat.length) {
  const acak = tetap(seed * 2654435761);
  let s = B.create({ mode, sessions: 1, seed: [seed, seed * 7 + 1, 99, 5], players: tingkat.map((bot, i) => ({ id: 'b' + i, name: 'B' + i, seat: B.seats(n)[i], look: i, bot })) }), k = 0; A.ok(B.valid(s));
  while (s.phase !== 'over') {
    const v = B.view(s, s.actor); for (const [p, h] of v.hands.entries()) if (p !== s.actor && !(s.phase === 'pick' && s.ctx.k === 'A' && s.ctx.to === p)) A.ok(h.every(c => c === ''), 'bot hanya boleh menerima kartu yang terlihat dari kursinya');
    const a = Bot.langkah(v, s.actor, s.players[s.actor].bot, acak), x = a && B.apply(s, { ...a, p: s.actor }); A.ok(x, `langkah tidak sah di ${s.phase}: ${JSON.stringify(a)}`); s = x; A.ok(++k < 2500, 'permainan bot tidak selesai');
  }
  return s;
}
const adu = (atas, bawah, mode, kali) => { let m = 0; for (let i = 0; i < kali; i++) { const t = i % 2 ? [atas, bawah] : [bawah, atas], s = main(t, mode, i + 1); if (t[s.results[0].win] === atas) m++; } return m / kali; };
const hasil = [[2, 1, 41, .53], [3, 2, 41, .6], [3, 1, 41, .68], [3, 2, 31, .6], [3, 1, 31, .66]].map(([a, b, mode, min]) => { const m = adu(a, b, mode, 160); A.ok(m > min, `${Bot.TINGKAT[a - 1]} lawan ${Bot.TINGKAT[b - 1]} di mode ${mode}: ${m}`); return `${Bot.TINGKAT[a - 1]} menang ${Math.round(m * 100)}% dari ${Bot.TINGKAT[b - 1]} (${mode})`; });
for (let i = 0; i < 150; i++) main([[1, 2, 3], [2, 2, 2, 2], [3, 1, 3, 2]][i % 3], i % 2 ? 31 : 41, i + 900);
// Kartu 2 atau 3 yang tertinggal di atas dimanfaatkan bot, dan tidak pernah dioper terus tanpa ujung.
{
  const meja = (atas, bot, bagus = 'QS', mode = 41) => { const H = [['AS', 'KS', '9S', '6H'], ['5H', '6D', '7C', '8S']], open = ['KD', bagus, '9H', atas], pakai = new Set([...H.flat(), ...open]), s = B.create({ mode, sessions: 1, seed: [3, 1, 4, 1], players: H.map((_, i) => ({ id: 'b' + i, name: 'B' + i, seat: i * 2, look: i, bot })) }); return Object.assign(s, { stock: B.SUITS.flatMap(x => B.RANKS.map(r => r + x)).filter(c => !pakai.has(c)), hands: H, fresh: [[], []], open, turn: 0, actor: 0, drawn: false, phase: 'draw', ctx: null, results: [], log: [{ k: 'drop', p: 1, c: 'KD' }, { k: 'drop', p: 1, c: bagus }, { k: 'drop', p: 1, c: '9H' }, { k: 'drop', p: 1, c: atas }] }); };
  for (const bot of [2, 3]) for (const atas of ['2C', '3C']) {
    let s = meja(atas, bot), a = Bot.langkah(B.view(s, 0), 0, bot, tetap(7)); A.deepEqual(a, { t: 'open' }, `${Bot.TINGKAT[bot - 1]} membiarkan ${atas}`); s = B.apply(s, { ...a, p: 0 });
    a = Bot.langkah(B.view(s, 0), 0, bot, tetap(7)); A.equal(a.c, atas); s = B.apply(s, { ...a, p: 0 }); let k = 0; while (s.actor === 0 && s.phase !== 'over') { s = B.apply(s, { ...Bot.langkah(B.view(s, 0), 0, bot, tetap(7 + k)), p: 0 }); A.ok(++k < 20); } if (s.phase !== 'over') A.notEqual(s.open.at(-1), atas, 'skillnya dipakai, jadi kartunya tertimpa');
  }
  { // isi buangannya tidak ada yang cocok: kartu 2 yang dipungut ditimpa, tidak dioper lagi
    let s = meja('2C', 2, 'QD'), k = 0; while (s.actor === 0 && s.phase !== 'over') { s = B.apply(s, { ...Bot.langkah(B.view(s, 0), 0, 2, tetap(7 + k)), p: 0 }); A.ok(++k < 20); }
    A.ok(s.log.some(e => e.k === 'take' && e.c === '2C')); A.notEqual(s.open.at(-1), '2C'); A.equal(Bot.langkah(B.view(meja('2C', 3, 'QD'), 0), 0, 3, tetap(7)).t, 'stock');
  }
  A.equal(Bot.langkah(B.view(meja('4C', 3), 0), 0, 3, tetap(7)).t, 'stock');
  // buangannya hanya berisi 2, 3, dan 4: tidak ada yang bisa dikorek, jadi kartu 2-nya tidak boleh dioper bot selamanya
  for (const dadu of [0, 2]) for (const bot of [1, 2, 3]) for (const open of [['3S', '2S', '2H'], ['3C', '2C', '4C', '2S'], ['3S', '4S', '3H', '2H']]) for (const H of [[['6C', '10C', 'JC', '5H'], ['6D', '5S', 'QS', 'JS']], [['KH', 'JH', 'QH', '5H'], ['5C', '9C', '8C', '6C']]]) {
    let s = B.create({ mode: 41, sessions: 1, dadu, seed: [5, 1, 4, 1], players: H.map((_, i) => ({ id: 'b' + i, name: 'B' + i, seat: i, look: i, bot })) }), k = 0; const pakai = new Set([...H.flat(), ...open]); Object.assign(s, { hands: H.map(h => [...h]), open: [...open], stock: [...s.stock, ...s.open, ...s.hands.flat()].filter(c => !pakai.has(c)), turn: 0, actor: 0, phase: 'draw' }); A.ok(B.valid(s)); const awal = s.stock.length;
    while (s.phase !== 'over' && s.stock.length === awal) { s = B.apply(s, { ...(s.phase === 'dadu' ? { t: 'abaikan' } : Bot.langkah(B.view(s, s.actor), s.actor, bot, tetap(7 + k))), p: s.actor }); A.ok(++k < 80, `${Bot.TINGKAT[bot - 1]} mengoper kartu 2 terus`); }
  }
}
// Kartu 4: bot yang sudah mengintipnya (Mode Dadu) tidak menyerang pemegangnya dengan 2 As, dan yang belum tahu tidak terpengaruh.
{
  const H = [['KS', 'QS', 'AS', '9D'], ['QH', '8C', '4C', '7D'], ['JS', '10H', '5C', '6D'], ['9H', '7H', '6C', '2D']], meja = tahu => { const s = B.create({ mode: 41, sessions: 1, dadu: 2, players: H.map((_, k) => ({ id: 'b' + k, name: 'B' + k, seat: k })) }), pakai = new Set([...H.flat(), '8H', 'AH']); Object.assign(s, { hands: H.map(h => h.slice()), open: ['8H', 'AH'], stock: B.SUITS.flatMap(x => B.RANKS.map(r => r + x)).filter(c => !pakai.has(c)), fresh: H.map(() => []), turn: 0, actor: 0, drawn: true, phase: 'target', ctx: { k: 'A' }, ev: [], log: [{ k: 'lead', p: 0 }] }); s.dadu.efek = []; s.dadu.tahu = tahu; return s; };
  let kena = 0, buta = 0; for (let i = 0; i < 90; i++) { if (Bot.langkah(B.view(meja([{ oleh: 0, p: 1, c: '4C' }]), 0), 0, 2, tetap(i)).to === 1) kena++; if (Bot.langkah(B.view(meja([{ oleh: 2, p: 1, c: '4C' }]), 0), 0, 2, tetap(i)).to === 1) buta++; } A.equal(kena, 0, 'menyerang perisai yang sudah ia lihat'); A.ok(buta > 15 && buta < 50, 'tahu dari mana? ' + buta);
}
// nama bot harus sama dengan daftar avatar di art.js
global.self = global; global.document = { createElement: () => ({ getContext: () => null }) }; require('../web/art.js'); A.deepEqual(Bot.NAMA, BK.art.FOLK.map(f => f[0])); A.equal(Bot.NAMA.length, B.LOOKS);
A.ok(!B.valid({ ...main([1, 2], 41, 5), players: [{ name: 'x', seat: 0, bot: 9 }, { name: 'y', seat: 2 }] }));
console.log('Bot OK: ' + hasil.join(', '));
