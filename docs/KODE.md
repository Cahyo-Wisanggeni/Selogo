# Peta kode

Aturan main ada di `engine.js`, cara bot berpikir ada di `bot.js`. Keduanya dipakai bersama oleh server dan browser. Semua yang hanya dilihat pemain ada di `web/`.

## Server dan aturan

| Berkas | Isi |
| --- | --- |
| `engine.js` | Giliran, skill, skor, dan peringkat. Fungsi murni, tidak tahu soal layar |
| `bot.js` | Dari kartu yang terlihat di satu kursi menjadi satu langkah |
| `ruang.js` | Ruang online: gabung, keluar, melewati giliran. Kartu lawan disaring di sini sebelum dikirim |
| `server.js` | Server untuk Node.js |
| `cloudflare/`, `wrangler.jsonc` | Server untuk Cloudflare Workers, satu Durable Object per ruang |
| `berkas.js` | Kompresi, nomor versi, dan simpanan luring untuk kedua server |

## Tampilan, di `web/`

| Berkas | Isi |
| --- | --- |
| `app.js` | Alur permainan dan semua layar |
| `net.js` | Sambungan online dari sisi pemain |
| `index.html`, `style.css`, `*.woff2` | Halaman, gaya, dan huruf |
| `art.js` | Kartu, logo, dan ikon sebagai SVG, serta daftar avatar |
| `tokoh.js`, `wajah-*.webp` | Delapan avatar 3D dan foto wajahnya |
| `world.js`, `scene.js` | Dunia 3D: empat latar, benda, cahaya, kamera, dan animasi |
| `potret-*.webp` | Foto beranda tiap latar, tampil sebelum dunia 3D siap |
| `sound.js` | Musik dan efek suara |
| `qr.js` | Pembuat kode QR undangan |
| `three.js` | Pustaka 3D (r187, lisensi MIT) |

Kalau `three.js`, `world.js`, `tokoh.js`, atau `scene.js` gagal dimuat, game tetap jalan dengan meja 2D.

## Lainnya

| Folder | Isi |
| --- | --- |
| `test/` | Uji aturan, kocokan, bot, server, dan simulasi. `npm run balance` untuk melihat keseimbangannya |
| `alat/` | Pemotret `web/wajah-*.webp` dari model 3D |
| `docs/` | Gambar, video, dan panduan |
