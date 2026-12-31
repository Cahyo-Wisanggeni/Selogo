# Peta kode

Aturan main ada di `engine.js`, cara bot berpikir ada di `bot.js`. Keduanya dipakai bersama oleh server dan browser. Semua yang hanya dilihat pemain ada di `web/`.

## Server dan aturan

| Berkas | Isi |
| --- | --- |
| `engine.js` | Giliran, skill, skor, dan peringkat, termasuk skill yang dimatikan host. Fungsi murni, tidak tahu soal layar |
| `dadu.js` | Aturan Mode Dadu: 32 kartu skill (dua di antaranya hanya kalau Ultimate menyala), efek yang berjalan, dan siapa yang boleh melihat apa. Dipanggil `engine.js`; tidak menyentuh apa pun kalau modenya mati |
| `ultimate.js` | Energi, bola, klaim, Ultimate Rush, pengaktifan, dan Putar Balik Waktu. `s.ult` tidak ada kalau modenya mati |
| `oyen.js` | Marahnya Oyen, 11 kejadian, dan peluangnya. Selalu aktif; `s.chaos` menambah empat kejadian |
| `tempo.js` | Lama tiap kejadian tampil di layar. Dipakai aturan, bot, dan server supaya tenggatnya tidak mendahului animasi |
| `bot.js` | Dari kartu yang terlihat di satu kursi menjadi satu langkah. `antre()` berisi semua yang jalan di luar giliran: bot mengambil bola, mengusili Oyen, dan tenggat yang habis |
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
| `jurus.js` | Gambar 32 kartu skill Mode Dadu, muka dadu, bola Ultimate, dan kejadian Oyen, juga SVG |
| `panggung.js` | Tampilan Ultimate dan Oyen: meteran energi dan marah, layar pilih dan rebut bola, Putar Balik Waktu, spanduk amukan, dan jendela bantuan |
| `bola.js` | Bola Ultimate 3D di atas meja |
| `ngamuk.js` | Adegan Oyen mengamuk, satu gerak dan satu kamera per kejadian |
| `tokoh.js`, `wajah-*.webp` | Delapan avatar 3D dan foto wajahnya |
| `world.js`, `scene.js` | Dunia 3D: lima latar, meja, cahaya, kamera, dan animasi |
| `pov.js` | Kamera orang pertama: menoleh, membidik, tangan dan kartu di depan mata. Rancangannya di [POV.md](POV.md) |
| `kendali.js` | Kursor terkunci, titik bidik, tombol papan ketik, dan geser di HP |
| `bekas.js` | Barang lemparan yang memantul (donat, sandal, bunga, mangkok mie, air), serta bekasnya di wajah dan di layar |
| `jahil.js` | Barang jahil: petasan, klakson, tangan karet, ember, ayam, piano jatuh, lampu mati, dan Oyen. Hanya tontonannya; peluang muncul dan jedanya di `usil` dalam `app.js`, batas servernya di `ruang.js` |
| `pesta.js` | Pesta kemenangan: meriam konfeti, kartu menyembur, kembang api, piala, dan gerak kameranya. Pas target sekitar 9 detik, menang biasa sekitar 4 detik |
| `hiasan.js` | Isi meja tiap latar, makhluk yang bergerak, piala, dan si oyen |
| `sekitar.js` | Isi dunia di luar tikar: puluhan benda per latar, dilebur menurut bahannya |
| `ramai.js` | Enam penonton bergaya tanah liat, orang lewat, dan daun tertiup. Satu orang satu panggilan gambar; bersorak = bentuknya ditukar |
| `bahasa.js` | Pilihan bahasa. Kalimat Indonesia di kode menjadi kuncinya: `` tr`Buang ${n}` ``, atau `trn` kalau ada bentuk tunggal dan jamak. Akhiran setelah `\|` hanya pembeda arti dan tidak ditampilkan |
| `bahasa-en.js`, `-es`, `-pt`, `-ja`, `-ko`, `-zh` | Kamus tiap bahasa, dimuat saat dipilih. Kalimat baru di kode harus ditambahkan ke keenamnya; `test/bahasa.test.js` gagal kalau ada yang kurang, dan `node test/bahasa.test.js daftar` menampilkan semua kuncinya |
| `hidup.js` | Sifat dan ucapan delapan bot, dendam, dan jedanya. Hanya membaca kejadian yang terlihat semua orang, bukan isi tangan |
| `bahan.js` | Bahan PBR. Tekstur kayu, anyaman, kain, batu, pasir, tanah, dan aspal digambar GPU dari rumus, sekali di awal |
| `efek.js` | Tahap akhir gambar: pantulan lantai, pendar benda menyala, dan penyelarasan warna tiap latar |
| `potret-*.webp` | Foto beranda tiap latar, tampil sebelum dunia 3D siap |
| `sound.js` | Pemutar suara: efek, lagu berlapis, suasana, arah bunyi, dan volume |
| `suara/` | Rekaman hasil `alat/suara` (AAC) dan `daftar.json`, letak tiap efek di dalamnya. Lagu diunduh saat latarnya dipakai. Efek Ultimate dan Oyen ada di `efek-tiga.aac` dan diunduh setelah pembuka; selama belum tiba, `MIRIP` di `sound.js` memilih penggantinya |
| `musik.js` | Cadangan kalau `suara/` gagal dimuat: lagu sederhana yang disintesis di browser, bersama `KIT` di `sound.js` |
| `qr.js` | Pembuat kode QR undangan |
| `three.js` | Pustaka 3D (r187, lisensi MIT) |

Kalau `three.js`, `world.js`, `hiasan.js`, `tokoh.js`, atau `scene.js` gagal dimuat, game tetap jalan dengan meja 2D.

Berkas baru di `web/` harus didaftarkan di `FILES` (`berkas.js`), lalu servernya dinyalakan ulang.

**Tanda skill.** `hubungan()` di `app.js` membaca siapa yang sedang menyasar siapa, dan `hubung()` menampilkannya di atas meja: dua wajah, lambang skill, dan kalimatnya. Skill baru yang menyasar pemain cukup diberi kata kerja di `KENA`. Kalau pemain sendiri yang kena, tandanya merah, tepi layar berkedip, dan bunyi `incar` terdengar. Pengecualiannya `perisai`: tandanya hijau tanpa bunyi `incar`, karena serangannya gagal.

**Kelancaran** diatur `judge` di `scene.js`. Targetnya sekitar 55 gambar per detik. Kalau kurang, isi `TANGGA` dijalankan satu per satu: ketajaman dulu, lalu pantulan dan tekstur, terakhir bayangan dijarangkan. Kalau GPU ternyata longgar, satu tingkat dikembalikan. Paling banyak dua gambar mengantre di GPU, supaya gerak mouse langsung terasa.

**Waktu.** `apply()` tidak pernah membaca jam sendiri. Pemanggilnya menyertakan `kini`, dan engine menyimpannya di `s.jam`. Server yang menentukan `kini`, jadi klaim sebelum hitung mundur selesai selalu ditolak, seberapa pun cepat jam pemainnya.

**Dua nomor versi.** `s.v` naik di setiap perubahan. `s.vg` hanya naik kalau gilirannya ikut berubah. Mengusili Oyen, mengelus, dan mengklaim bola tidak menaikkan `vg`, supaya langkah pemain lain yang sedang di perjalanan tidak ditolak.

**Panggung.** Fase `rebut` dan `menang` menghentikan permainan. Langkah yang terpotong disimpan di `s.sela` dan dilanjutkan sesudahnya. Urutan di akhir giliran: kemenangan, Oyen, Ultimate Rush, lalu giliran berikutnya.

**Kejadian Oyen baru.** Tambahkan nama, teks, dan akibatnya di `oyen.js`, lamanya di `AMUK` (`tempo.js`), gambarnya di `AMUK` (`jurus.js`), geraknya di `ngamuk.js`, dan suaranya sebagai `amuk<nama>`.

## Lainnya

| Folder | Isi |
| --- | --- |
| `test/` | Uji aturan, kocokan, bot, server, dan simulasi. `npm run balance` untuk keseimbangan bot, `npm run balance:dadu` untuk pengaruh tiap kartu dadu ke peluang menang, `npm run balance:ultimate` untuk Ultimate dan Oyen. `worker.test.js` menjalankan kode Cloudflare yang asli dengan Durable Object tiruan, `kacau.test.js` mencampur semua pengaturan dengan pemain yang keluar, terputus, dan asal pencet |
| `alat/` | Pemotret `web/wajah-*.webp` (lima ekspresi per avatar) dari model 3D, dan perakit `web/klasik.webp` |
| `alat/suara/` | Pembuat semua suara (Python dengan numpy dan scipy). Lihat di bawah |
| `docs/` | Gambar, video, dan panduan |

## Membuat ulang suara

`bunyi.py` berisi alat musik, ruang, dan penyelesaian akhir; `lagu.py` lagunya; `alam.py` suasananya; `efek.py` efeknya. Dari folder `alat/suara`, dengan `H` folder kosong untuk hasil sementara (sekitar 700 MB) yang berisi folder `lagu` dan `efek`:

```
python lagu.py H/lagu          # atau satu lagu saja: python lagu.py H/lagu senja
python alam.py H/lagu
python efek.py H/efek          # atau beberapa efek: python efek.py H/efek drop giliran
python rakit.py H
node kemas.js H                # mengompres lewat Chrome atau Edge yang terpasang, hasilnya ke web/suara
```

Efek Ultimate dan Oyen punya berkas sendiri. Yang ini tidak menyentuh rekaman lain:

```
python efek.py H/efek tiga
python rakit.py H tiga
node kemas.js H
```

Efek baru: tulis `efek('nama', keras, fungsi)` di `efek.py` (atau `tiga(...)` untuk berkas ketiga), lalu panggil `sound.play('nama')`. Efek dengan beberapa fungsi punya beberapa varian; variannya diacak, kecuali namanya ada di `MENURUT` (`web/sound.js`), yang memilihnya dari tingkat.
