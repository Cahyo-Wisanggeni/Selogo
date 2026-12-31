// Menyusun cloudflare/dist untuk dipasang: Worker, mesin aturan, dan semua berkas halaman yang sudah dikompres.
// Dipanggil otomatis oleh `npx wrangler deploy` dan `npx wrangler dev` (lihat wrangler.jsonc).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { FILES, file, version, page, worker } = require('../berkas.js');
const A = path.join(__dirname, '..'), D = path.join(__dirname, 'dist'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
const isi = { 'index.html': { ...page({ SELOGO_WS: true }, '__ASAL__'), gz: null }, // alamatnya baru diketahui saat dibuka, jadi diisi oleh worker.js
  'sw.js': worker(), ...Object.fromEntries(FILES.filter(f => f !== 'index.html').map(f => [f, file(f)])) };
let impor = '', daftar = '', total = 0;
Object.entries(isi).forEach(([nama, f], i) => {
  const data = f.gz || f.raw; total += data.length; fs.writeFileSync(path.join(D, `b${i}.bin`), data);
  impor += `import b${i} from './b${i}.bin';\n`; daftar += `  ${JSON.stringify(nama)}: { data: b${i}, type: ${JSON.stringify(f.type)}, tag: ${JSON.stringify(f.tag)}, gz: ${!!f.gz} },\n`;
});
// Alamat video dikunci ke commit terakhir yang mengubahnya, jadi video baru langsung tampil dan yang lama tidak tersangkut di cache.
let video = 'main'; try { video = execFileSync('git', ['log', '-1', '--format=%H', '--', 'docs/demo.mp4'], { cwd: A, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || video; } catch { /* tanpa git: pakai cabang utama */ }
const mesin = ['tempo.js', 'dadu.js', 'ultimate.js', 'oyen.js', 'engine.js', 'bot.js', 'ruang.js'].map(f => fs.readFileSync(path.join(A, f), 'utf8')).join('\n'); // semuanya memasang diri di globalThis
fs.writeFileSync(path.join(D, 'isi.js'), `${impor}\n${mesin}\nexport const ruang = globalThis.SelogoRuang, VERSI = ${JSON.stringify(version())}, VIDEO = ${JSON.stringify(video)}, BERKAS = {\n${daftar}};\n`);
fs.copyFileSync(path.join(__dirname, 'worker.js'), path.join(D, 'worker.js'));
console.log(`Siap dipasang: ${Object.keys(isi).length} berkas, ${Math.round(total / 1024)} KB, versi ${version()}`);
