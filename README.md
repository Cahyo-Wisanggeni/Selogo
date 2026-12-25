# SELOGO

![Empat pemain SELOGO di meja kartu](bagikan.jpg)

Game kartu 41 di browser untuk 1 sampai 4 orang. Bisa online dari HP masing-masing, sendirian lawan bot, atau bergantian di satu layar.

## Coba di komputer sendiri

Butuh Node.js 18 ke atas, tanpa paket tambahan.

```bash
node server.js
```

Buka alamat pertama yang muncul. Teman di Wi-Fi yang sama cukup memindai kode QR di layarmu dengan kamera HP.

## Pasang di internet

**Cloudflare, langsung dari GitHub (disarankan).** Gratis, selalu menyala, dan tidak perlu terminal.

1. Buka [dash.cloudflare.com](https://dash.cloudflare.com), lalu masuk ke Workers & Pages dan buat aplikasi baru.
2. Pilih GitHub, lalu pilih repo ini. Pastikan nama proyeknya `selogo` dengan huruf kecil, dan perintah pemasangannya `npx wrangler deploy`.
3. Klik Save and Deploy. Alamat gamenya berbentuk `https://selogo.<namamu>.workers.dev`.

Setiap perubahan yang masuk ke cabang `main` terpasang sendiri.

**Cloudflare lewat terminal.** Jalankan `npx wrangler deploy` di folder ini (Node.js 22.19 ke atas), lalu masuk ke akunmu saat diminta.

**Render atau hosting Node.js lain.** Di Render pilih New, Blueprint. Pengaturannya sudah ada di `render.yaml`. Di paket gratisnya server tidur setelah 15 menit sepi: pembuka pertama menunggu sekitar semenit, dan ruang yang sedang jalan hilang. Hosting lain bisa memakai `Dockerfile` atau perintah `node server.js`.

Setelah terpasang, periksa dengan `node test/daring.js https://alamat-game`. Di alamat https, game juga bisa dipasang di layar utama HP, dan mode lawan bot tetap jalan tanpa internet.

## Bot

Ada tiga tingkat: Santai, Biasa, dan Jago. Bot bisa dilawan sendirian, mengisi kursi kosong di ruang online, atau ikut di permainan satu layar. Bot hanya menerima kartu yang memang terlihat dari kursinya, sama seperti pemain lain. Kalau ruang penuh dan ada teman datang, satu bot mengalah.

## Kalau ada yang putus atau keluar

| Kejadian | Yang terjadi |
| --- | --- |
| Internet putus sebentar | Pemain masuk lagi sendiri ke kursinya |
| Terputus lebih dari 20 detik | Pemain lain boleh melewati gilirannya. Setelah itu lewat sendiri sampai ia kembali |
| Tersambung tapi diam | Bisa dicolek. Host boleh melewati setelah 1 menit, yang lain setelah 2 menit |
| Satu orang keluar, sisanya masih 2 atau lebih (termasuk bot) | Kartunya dikocok kembali, permainan lanjut |
| Datang saat permainan berjalan | Menunggu di ruang, ikut permainan berikutnya |

## Yang perlu diketahui

Ruang yang sepi 3 jam dihapus, dan tidak ada data pemain yang disimpan setelahnya. Khusus `server.js`: jalankan satu server saja, dan ruangnya ada di memori, jadi hilang kalau server dimatikan.

## Isi folder

| Berkas | Isi |
| --- | --- |
| `engine.js` | Aturan game: giliran, skill, skor, peringkat |
| `bot.js` | Otak bot: dari yang terlihat di kursinya menjadi satu langkah |
| `ruang.js` | Aturan ruang online. Kartu lawan tidak pernah dikirim ke pemain lain |
| `server.js` | Server untuk Node.js |
| `cloudflare/`, `wrangler.jsonc` | Server untuk Cloudflare Workers |
| `berkas.js` | Berkas halaman untuk kedua server: kompresi, nomor versi, dan simpanan luring |
| `app.js`, `net.js` | Alur permainan, layar, dan sambungan online |
| `index.html`, `style.css`, `*.woff2` | Halaman, gaya, dan huruf |
| `qr.js` | Pembuat kode QR undangan |
| `art.js` | Kartu, logo, ikon (SVG), dan daftar avatar |
| `tokoh.js`, `wajah-*.webp` | Delapan avatar: model 3D dan foto wajahnya |
| `world.js`, `scene.js` | Dunia 3D: bentuk dan tekstur, lalu kamera, cahaya, dan animasi |
| `sound.js` | Efek suara dan musik |
| `three.js` | Pustaka 3D (r187, lisensi MIT) |
| `SENI.md` | Arah seni: warna, bentuk, cahaya, gerak |
| `LISENSI-PIHAK-LAIN.txt` | Lisensi three.js dan huruf |
| `test/` | `npm test` untuk aturan, kocokan, bot, server, dan simulasi. `npm run balance` untuk keseimbangan |

Mengubah aturan cukup di `engine.js`, dan cara bot bermain di `bot.js`. Kalau `three.js`, `world.js`, `tokoh.js`, atau `scene.js` gagal dimuat, game tetap jalan dengan meja 2D.
