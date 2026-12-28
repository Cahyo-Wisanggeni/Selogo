# Peta kode

Aturan main ada di `engine.js`, cara bot berpikir ada di `bot.js`. Keduanya dipakai bersama oleh server dan browser. Semua yang hanya dilihat pemain ada di `web/`.

## Server dan aturan

| Berkas | Isi |
| --- | --- |
| `engine.js` | Giliran, skill, skor, dan peringkat, termasuk skill yang dimatikan host. Fungsi murni, tidak tahu soal layar |
| `dadu.js` | Aturan Mode Dadu: 30 kartu skill, efek yang berjalan, dan siapa yang boleh melihat apa. Dipanggil `engine.js`; tidak menyentuh apa pun kalau modenya mati |
| `bot.js` | Dari kartu yang terlihat di satu kursi menjadi satu langkah |
| `ruang.js` | Ruang online: gabung, keluar, melewati giliran, dan timer giliran. Kartu lawan disaring di sini sebelum dikirim |
| `server.js` | Server untuk Node.js |
| `cloudflare/`, `wrangler.jsonc` | Server untuk Cloudflare Workers, satu Durable Object per ruang |
| `berkas.js` | Kompresi, nomor versi, dan simpanan luring untuk kedua server |

## Tampilan, di `web/`

| Berkas | Isi |
| --- | --- |
| `app.js` | Alur permainan dan semua layar |
| `net.js` | Sambungan online dari sisi pemain |
| `index.html`, `style.css`, `*.woff2` | Halaman, gaya, dan huruf |
| `klasik.webp` | Tema kartu Klasik, dirakit `alat/klasik.py`. Hanya diunduh kalau dipilih |
| `art.js` | Kartu, logo, dan ikon sebagai SVG, serta daftar avatar |
| `jurus.js` | Gambar 30 kartu skill Mode Dadu dan muka dadu, juga SVG |
| `tokoh.js`, `wajah-*.webp` | Delapan avatar 3D dan foto wajahnya |
| `world.js`, `scene.js` | Dunia 3D: lima latar, meja, cahaya, kamera, dan animasi |
| `hiasan.js` | Isi meja tiap latar, makhluk yang bergerak, piala, dan si oyen |
| `sekitar.js` | Isi dunia di luar tikar: puluhan benda per latar, dilebur menurut bahannya |
| `bahan.js` | Bahan PBR. Tekstur kayu, anyaman, kain, batu, pasir, tanah, dan aspal digambar GPU dari rumus, sekali di awal |
| `efek.js` | Tahap akhir gambar: pantulan lantai, pendar benda menyala, dan penyelarasan warna tiap latar |
| `potret-*.webp` | Foto beranda tiap latar, tampil sebelum dunia 3D siap |
| `sound.js` | Musik dan efek suara |
| `qr.js` | Pembuat kode QR undangan |
| `three.js` | Pustaka 3D (r187, lisensi MIT) |

Kalau `three.js`, `world.js`, `hiasan.js`, `tokoh.js`, atau `scene.js` gagal dimuat, game tetap jalan dengan meja 2D.

## Lainnya

| Folder | Isi |
| --- | --- |
| `test/` | Uji aturan, kocokan, bot, server, dan simulasi. `npm run balance` untuk keseimbangan bot, `npm run balance:dadu` untuk pengaruh tiap kartu dadu ke peluang menang |
| `alat/` | Pemotret `web/wajah-*.webp` (lima ekspresi per avatar) dari model 3D, dan perakit `web/klasik.webp` |
| `docs/` | Gambar, video, dan panduan |
