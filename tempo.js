// Lama tiap kejadian tampil di layar, dalam ms. Satu daftar untuk semua: engine.js menghitung tenggat panggung dengannya,
// bot.js menunggu animasi selesai sebelum melangkah, dan ruang.js tidak memotong waktu pemain untuk tontonan.
(function (root) {
  const TAMPIL = { spin: 6600, lead: 5200, draw: 900, take: 900, two: 1000, drop: 800, ace: 2100, aim: 1100, steal: 2400, ignore: 1600, perisai: 3300, out: 1500, dadu: 1500, pakai: 1150, pindah: 750, taruh: 450, lewat: 900, lagi: 700, tangkis: 1100, pantul: 1100, buka: 900, kocok: 600,
    ulti: 2500, kabul: 2300, klaim: 1500, lepas: 1000, putar: 5600 };
  const AMUK = { cakar: 5200, ekor: 5200, bongkar: 5000, zoom: 5000, rezeki: 5000, prank: 7600, bisik: 6000, klepto: 6200, tornado: 6000, kasih: 5200, reset: 8200 }; // satu adegan Oyen, dari kamera berpindah sampai kembali
  const UNDIAN = 6200; // empat kartu skill diundi di awal game Mode Dadu
  const bola = n => 1500 + n * 620; // bola Ultimate muncul satu per satu sebelum kartu dibagikan
  const punyaSkill = (s, k) => (typeof s.skill === 'string' ? s.skill : '234A').includes(k);
  const satu = (s, e) => (e.k === 'amuk' ? AMUK[e.e] || 0 : e.k === 'bola' ? bola(e.b.length) : (TAMPIL[e.k] || 0) + (e.k === 'spin' && s.dadu ? UNDIAN : 0) + (e.k === 'drop' && e.c[0] !== '4' && punyaSkill(s, e.c[0]) ? 1100 : 0));
  const tampil = s => s.ev.reduce((t, e) => t + satu(s, e), 0);

  const api = { TAMPIL, AMUK, UNDIAN, tampil };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SelogoTempo = api;
})(typeof self !== 'undefined' ? self : globalThis);
