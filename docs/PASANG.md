# Pasang SELOGO di akunmu sendiri

## Cloudflare, langsung dari GitHub

Ini cara yang dipakai [selogo.mainkartu.workers.dev](https://selogo.mainkartu.workers.dev). Gratis, selalu menyala, dan tidak perlu terminal.

1. Fork repo ini.
2. Buka [dash.cloudflare.com](https://dash.cloudflare.com), masuk ke **Compute**, **Workers & Pages**, lalu **Create application**.
3. Pilih **GitHub** dan pilih fork-mu. Nama proyeknya harus `selogo` dengan huruf kecil, sama dengan yang tertulis di `wrangler.jsonc`.
4. Isi **Build command** dengan `npm test`, supaya versi yang gagal uji tidak ikut terpasang. Biarkan **Deploy command** `npx wrangler deploy`.
5. Klik **Save and Deploy**. Alamatnya berbentuk `https://selogo.<namamu>.workers.dev`.

Setelah itu, setiap perubahan yang masuk ke cabang `main` terpasang sendiri.

Paket gratis Cloudflare memberi 100.000 permintaan per hari. Satu permainan berempat memakai sekitar 200.

## Cloudflare lewat terminal

Butuh Node.js 22.19 ke atas. Jalankan perintah ini di folder repo, lalu masuk ke akunmu saat diminta.

```bash
npx wrangler deploy
```

## Render, Docker, atau server sendiri

Di Render pilih **New**, **Blueprint**. Pengaturannya sudah ada di `render.yaml`. Di paket gratisnya server tidur setelah 15 menit sepi: pembuka pertama menunggu sekitar semenit, dan ruang yang sedang jalan hilang.

Hosting lain bisa memakai `Dockerfile` atau perintah `node server.js`. Jalankan satu server saja, karena ruangnya disimpan di memori server itu.

## Setelah terpasang

Periksa dengan `node test/daring.js https://alamat-gamemu`. Ia membuka semua berkas, memainkan satu permainan penuh berempat lewat jaringan, lalu memastikan bot melangkah sendiri.

Di alamat https, game ini bisa dipasang di layar utama HP. Mode lawan bot dan satu layar tetap jalan tanpa internet.

## Yang terjadi di ruang online

| Kejadian | Akibatnya |
| --- | --- |
| Internet putus sebentar | Pemain masuk lagi sendiri ke kursinya |
| Terputus lebih dari 20 detik | Pemain lain boleh melewati gilirannya. Setelah itu lewat sendiri sampai ia kembali |
| Tersambung tapi diam | Bisa dicolek. Host boleh melewati setelah 1 menit, yang lain setelah 2 menit |
| Satu orang keluar, sisanya masih 2 atau lebih | Kartunya dikocok kembali, permainan lanjut |
| Teman datang saat kursi terakhir diisi bot | Satu bot mengalah |
| Teman datang saat permainan berjalan | Menunggu di ruang, ikut permainan berikutnya |

Ruang yang sepi 3 jam dihapus, dan tidak ada data pemain yang disimpan setelahnya.
