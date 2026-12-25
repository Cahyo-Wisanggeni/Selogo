// Menyusun cloudflare/dist untuk dipasang: Worker, mesin aturan, dan semua berkas halaman yang sudah dikompres.
// Dipanggil otomatis oleh `npx wrangler deploy` dan `npx wrangler dev` (lihat wrangler.jsonc).
const fs = require('fs'), path = require('path'), { FILES, file, version, page, worker } = require('../berkas.js');
const A = path.join(__dirname, '..'), D = path.join(__dirname, 'dist'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
const isi = { 'index.html': { ...page({ SELOGO_WS: true }, '__ASAL__'), gz: null }, // alamatnya baru diketahui saat dibuka, jadi diisi oleh worker.js
  'sw.js': worker(), ...Object.fromEntries(FILES.filter(f => f !== 'index.html').map(f => [f, file(f)])) };
let impor = '', daftar = '', total = 0;
Object.entries(isi).forEach(([nama, f], i) => {
  const data = f.gz || f.raw; total += data.length; fs.writeFileSync(path.join(D, `b${i}.bin`), data);
  impor += `import b${i} from './b${i}.bin';\n`; daftar += `  ${JSON.stringify(nama)}: { data: b${i}, type: ${JSON.stringify(f.type)}, tag: ${JSON.stringify(f.tag)}, gz: ${!!f.gz} },\n`;
});
const mesin = ['engine.js', 'bot.js', 'ruang.js'].map(f => fs.readFileSync(path.join(A, f), 'utf8')).join('\n'); // semuanya memasang diri di globalThis
fs.writeFileSync(path.join(D, 'isi.js'), `${impor}\n${mesin}\nexport const ruang = globalThis.SelogoRuang, VERSI = ${JSON.stringify(version())}, BERKAS = {\n${daftar}};\n`);
fs.copyFileSync(path.join(__dirname, 'worker.js'), path.join(D, 'worker.js'));
console.log(`Siap dipasang: ${Object.keys(isi).length} berkas, ${Math.round(total / 1024)} KB, versi ${version()}`);
