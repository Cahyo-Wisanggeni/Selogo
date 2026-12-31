// Bahasa: semua kalimat yang tampil di game harus ada di tiap kamus, isiannya lengkap, dan tidak ada kunci yang sudah tidak dipakai.
// node test/bahasa.test.js daftar   mencetak semua kalimatnya
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const A = path.join(__dirname, '..'), baca = f => fs.readFileSync(path.join(A, f), 'utf8'), B = require('../engine.js'), BOT = require('../bot.js');
const app = baca('web/app.js'), panggung = baca('web/panggung.js'), hidup = baca('web/hidup.js'), html = baca('web/index.html'), K = new Set(), tambah = (...x) => x.flat().forEach(k => K.add(k));

// Membaca satu template dari tanda ` pembukanya, juga kalau di dalam ${} ada template lain. Isian menjadi {0}, {1}, dan seterusnya.
function template(s, i) {
  let t = '', n = 0; for (i++; s[i] !== '`'; i++) { if (s[i] === '\\') { t += s[++i]; continue; } if (s[i] === '$' && s[i + 1] === '{') { t += `{${n++}}`; i = kurung(s, i + 2); } else t += s[i]; }
  return { t, i };
}
function kurung(s, i) { for (let d = 1; ; i++) { const c = s[i]; if (c === '`') i = template(s, i).i; else if (c === "'" || c === '"') { for (i++; s[i] !== c; i++) if (s[i] === '\\') i++; } else if (c === '{') d++; else if (c === '}' && !--d) return i; } }
const kutip = s => [...s.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1].replace(/\\(.)/g, '$1')), antara = (s, a, b) => { const i = s.indexOf(a); assert(i >= 0, a); return s.slice(i + a.length, s.indexOf(b, i + a.length)); };

for (const s of [app, panggung]) for (const m of s.matchAll(/\btr`/g)) tambah(template(s, m.index + 2).t);
for (const s of [app, panggung]) for (const m of s.matchAll(/\b(?:trn?|ramai)\('((?:[^'\\]|\\.)*)'(?! \+)/g)) tambah(m[1]);
tambah('Buang {0} kartu', 'Pilih {0} kartumu', kutip(antara(app, 'const LOGO = {', '}')).map(x => '{0} ' + x), kutip(antara(app, 'const JURUS = {', '}')).filter(x => / /.test(x)));
tambah(kutip(antara(app, 'const KENA = {', '};')), kutip(antara(app, 'const KENAKU = {', '};')), kutip(antara(app, ", KATA = [", ']')));
tambah([...antara(app, 'const RAUT = [', ']]').matchAll(/\['([^']+)'/g)].map(m => m[1]), kutip(antara(app, "LANGKA = [", ']')).filter(Boolean), kutip(antara(app, 'const tip = () =>', "[G.phase] || '')")).filter(x => / /.test(x)), 'landscape', 'portrait');
tambah(Object.values(B.DADU.KARTU).flatMap(x => [x.nama, x.teks]), BOT.TINGKAT, Object.values(B.ULTI.BANK).flatMap(x => [x.nama, x.teks]), Object.values(B.OYEN.NAMA), Object.values(B.OYEN.TEKS), 'waru', 'hati', 'keriting', 'wajik');
{ const w = {}; w.self = w; w.document = { createElement: () => ({ style: {} }) }; vm.runInNewContext(baca('web/art.js'), w); const a = w.BK.art; tambah([...a.LATAR], [...a.KARTU], a.BARANG.filter((_, i) => i !== 4).map(x => 'Lempar ' + x[0]), a.JAHIL.filter(x => x[1]).map(x => x[0])); }
const obrolan = [...kutip(antara(hidup, 'const SIFAT = [', '  ];')), ...kutip(antara(hidup, 'const UMUM = {', '  };'))]; tambah(obrolan);
for (const f of ['ruang.js', 'server.js', 'cloudflare/worker.js', 'web/net.js']) tambah(kutip(baca(f)).filter(x => /^[A-Z][a-z]+ .*\.$/.test(x) && !/maksimal/.test(x)));
tambah('Host mengeluarkanmu dari ruang. Tunggu sebentar untuk masuk lagi.', [...antara(baca('web/bahasa.js'), 'const POLA = [', ']];').matchAll(/, '([^']+)'/g)].map(m => m[1]));
const badan = html.slice(html.indexOf('</defs></svg>')).replace(/<script[\s\S]*?<\/script>/g, ''), TETAP = ['SELOGO', 'ID', 'Esc', 'Alt', 'Tab', 'Enter', 'Online|']; // nama dan tombol yang sama di semua bahasa
tambah([...badan.matchAll(/>([^<>]*\p{L}{2}[^<>]*)</gu)].map(m => m[1].trim()), [...badan.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g)].map(m => m[1])); for (const t of TETAP) K.delete(t); K.delete('Mouse'); K.add('Mouse');
K.delete(''); K.delete('{0}');

if (process.argv[2] === 'daftar') { console.log([...K].join('\n')); process.exit(); }
const polos = k => k.split('|')[0], dasar = new Set([...K].map(polos)), isian = s => [...new Set(s.match(/\{\w\}/g) || [])].sort().join(), tag = s => (s.match(/<[^>]+>/g) || []).filter(x => !/^<\/?span>$/.test(x)).sort().join(); let salah = 0;
const gagal = (...x) => { if (++salah <= 40) console.error(...x); };
const w = { BK: { kamus: {} } }; w.self = w; for (const b of ['en', 'es', 'pt', 'ja', 'ko', 'zh']) {
  vm.runInNewContext(baca(`web/bahasa-${b}.js`), w); const D = w.BK.kamus[b];
  for (const k of dasar) if (!D[k]) gagal(b, 'belum diterjemahkan:', k);
  for (const [k, t] of Object.entries(D)) { if (!dasar.has(polos(k))) gagal(b, 'kunci tidak dipakai:', k); if (/—/.test(t)) gagal(b, 'tanda pisah panjang:', k); if (tag(t) !== tag(k)) gagal(b, 'tag HTML berbeda:', k, '=>', t); const a = isian(polos(k)), c = isian(t); if (a !== c && !(/\|(1|aku)$/.test(k) && a.includes(c))) gagal(b, 'isian berbeda:', k, '=>', t); }
}
if (salah) { console.error(`bahasa: ${salah} masalah`); process.exit(1); } console.log(`bahasa: ${dasar.size} kalimat, 6 kamus lengkap`);
