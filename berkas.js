// Berkas halaman untuk server.js dan cloudflare/rakit.js: dibaca, dikompres, diberi satu nomor versi, dan disiapkan untuk main tanpa internet.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { createHash } = require('crypto');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/manifest+json', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', aac: 'audio/aac' };
const WAJAH = Array.from({ length: require('./engine.js').LOOKS }, (_, i) => `wajah-${i}.webp`);
const POTRET = ['malam', 'pantai', 'sawah', 'kolase'].flatMap(n => [`potret-${n}-lebar.webp`, `potret-${n}-tegak.webp`]);
const AWAL = [0, 1, 2, 3, 4].flatMap(n => [`awal-${n}-lebar.webp`, `awal-${n}-tegak.webp`]); // foto beranda pembuka, untuk tampilan ringan dan selama 3D belum siap
const EFEK = ['daftar.json', 'efek-satu.aac', 'efek-dua.aac', 'efek-tiga.aac'].map(f => 'suara/' + f), LAGU = ['menang', ...['senja', 'malam', 'pantai', 'sawah', 'kota'].flatMap(n => [n, n + '-ketuk', n + '-alam'])].map(n => `suara/${n}.aac`); // dibuat oleh alat/suara
const BAHASA = ['en', 'es', 'pt', 'ja', 'ko', 'zh'].map(k => `bahasa-${k}.js`); // kamus, dimuat hanya kalau dipilih
const FILES = ['index.html', 'style.css', 'tempo.js', 'dadu.js', 'ultimate.js', 'oyen.js', 'engine.js', 'bot.js', 'bahasa.js', ...BAHASA, 'art.js', 'jurus.js', 'musik.js', 'sound.js', 'net.js', 'qr.js', 'app.js', 'three.js', 'world.js', 'bahan.js', 'efek.js', 'sekitar.js', 'hiasan.js', 'ramai.js', 'hidup.js', 'panggung.js', 'tokoh.js', 'pov.js', 'bekas.js', 'jahil.js', 'pesta.js', 'bola.js', 'ngamuk.js', 'scene.js', 'kendali.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'potret-lebar.webp', 'potret-tegak.webp', ...POTRET, ...AWAL, 'titan.woff2', 'fredoka.woff2', 'klasik.webp', 'klasik-contoh.webp', 'bagikan.jpg', ...WAJAH, ...EFEK, ...LAGU];
const BERSAMA = ['tempo.js', 'dadu.js', 'ultimate.js', 'oyen.js', 'engine.js', 'bot.js']; // dipakai juga oleh server, jadi tinggal di folder utama; sisanya di web/
const sha = b => createHash('sha1').update(b).digest('base64url').slice(0, 14);
const pack = (name, raw) => ({ raw, gz: /\.(html|css|js|json)$/.test(name) ? zlib.gzipSync(raw, { level: 9 }) : null, tag: '"' + sha(raw) + '"', type: TYPES[name.split('.').pop()] });
// Dibaca sekali lalu disimpan di memori; dibaca ulang hanya kalau berkasnya berubah.
const shelf = new Map();
function file(name) {
  const full = path.join(__dirname, BERSAMA.includes(name) ? '' : 'web', name), at = fs.statSync(full).mtimeMs, had = shelf.get(name);
  if (had && had.at === at) return had;
  const f = pack(name, fs.readFileSync(full)); f.at = at; shelf.set(name, f); return f;
}
// Kalau kode gagal dimuat (misalnya server sedang berganti versi), halaman dimuat ulang sebentar lagi, paling banyak lima kali.
const ULANG = "function ulang(){try{var n=+sessionStorage.ulang||0;if(n<5){sessionStorage.ulang=n+1;clearTimeout(ulang.t);ulang.t=setTimeout(function(){location.reload()},1200)}}catch(e){}}addEventListener('load',function(){setTimeout(function(){if(!ulang.t)try{sessionStorage.removeItem('ulang')}catch(e){}},0)})";
// Satu nomor versi untuk semua berkas. Berkas dengan ?v=versi boleh disimpan browser selamanya.
const version = () => sha(FILES.map(f => file(f).tag).join());
const versioned = f => /\.(js|css)$|^wajah-|^klasik|^suara/.test(f);
function page(set = {}, asal = '') { // set = tambahan untuk window, misalnya jenis sambungan; asal = https://alamat-game, untuk kartu pratinjau di WhatsApp dan lainnya
  const v = version(), og = Object.entries({ type: 'website', title: 'SELOGO: kartu 41 bareng teman', description: 'Main bareng dari HP masing-masing, atau lawan bot. Gratis, tanpa daftar, tinggal buka tautannya.', image: asal + '/bagikan.jpg', 'image:width': 1200, 'image:height': 630 }).map(([k, x]) => `<meta property="og:${k}" content="${x}">`).join('');
  const head = `${og}<meta name="twitter:card" content="summary_large_image"><link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-192.png"><link rel="icon" href="icon-192.png"><script>${Object.entries({ SELOGO_SERVER: v, ...set }).map(([k, x]) => `window.${k}=${JSON.stringify(x)}`).join(';')};${ULANG}</script>`;
  return pack('index.html', Buffer.from(file('index.html').raw.toString().replace('<!--server-->', head).replace(/(src|href)="([\w-]+\.(?:js|css))"/g, `$1="$2?v=${v}" onerror="ulang()"`)));
}
// Pekerja layanan: game yang sudah pernah dibuka bisa dibuka lagi dan dimainkan satu perangkat tanpa internet.
function worker() {
  const v = version(), list = ['./', ...FILES.filter(f => !['index.html', 'bagikan.jpg', 'klasik.webp', ...POTRET, ...AWAL, ...LAGU].includes(f)).map(f => (versioned(f) ? `${f}?v=${v}` : f))];
  // Beberapa detik setelah pemasangan, sebagian server masih mengirim versi lama. Karena itu tiap berkas dicek dulu; kalau ada yang beda versi, dicoba lagi lain kali.
  return pack('sw.js', Buffer.from(`const V='selogo-${v}',F=${JSON.stringify(list)};
const simpan=async(c,u)=>{const r=await fetch(u);if(!r.ok||(u.includes('?v=')&&!/immutable/.test(r.headers.get('cache-control')))||(u==='./'&&!(await r.clone().text()).includes('${v}')))throw Error(u);await c.put(u,r)};
const cari=q=>caches.open(V).then(c=>c.match(q)).then(r=>r||caches.match(q)); // versi terbaru dulu, simpanan lama hanya cadangan
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(F.map(u=>simpan(c,u)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).slice(0,-1).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
if(e.request.mode==='navigate')e.respondWith(Promise.race([fetch(e.request),new Promise((_,n)=>setTimeout(n,3500))]).catch(()=>cari('./')));
else e.respondWith(cari(e.request).then(r=>r||fetch(e.request)));});`));
}
module.exports = { FILES, file, version, page, worker };
