# Arah seni SELOGO

Pegangan supaya gambar, animasi, dan suara baru tetap satu keluarga.

**Dunia.** Satu pendopo, empat latar. Empat pemain duduk lesehan mengelilingi meja kotak, ditemani dua cangkir kopi, sepiring donat, tanaman pot, dan si oyen. Tikarnya hanya bergaris sederhana supaya tokohnya yang menonjol.

| Latar | Warna yang mendominasi | Taplak | Yang langsung dikenali |
| --- | --- | --- | --- |
| Senja | Koral dan krem | Teal | Matahari besar dan siluet palem |
| Malam | Ungu tua, cahaya kuning dan merah muda | Magenta | Lampion, lampu hias, bianglala, warung |
| Pantai | Biru langit dan putih | Biru | Perahu layar, papan selancar, tikar bergaris |
| Sawah | Hijau dan kuning padi | Merah | Terasering, padi, saung, gunung |

Latar harus bisa dibedakan dari gambar sekecil perangko. Warna, cahaya, dan kabutnya ada di `SUASANA` (`web/world.js`) bersama lukisan langit dan motif tikarnya, warna layarnya di `:root[data-latar]` (`web/style.css`), nama dan medalinya di `LATAR` (`web/art.js`). Foto berandanya (`web/potret-*.webp`) tampil sebelum dunia 3D siap, jadi ikut diganti kalau latarnya berubah.

| Hal | Aturan |
| --- | --- |
| Bentuk | Seperti tanah liat: gemuk, halus, tanpa sudut tajam, tanpa motif. Bahu lebar, kepala bulat, wajah sederhana (mata oval hitam, alis pendek tebal, pipi oranye). Tiap avatar dikenali dari rambut dan bajunya |
| Warna | Tokoh dan benda: kuning `#ffd530`, oranye `#ff7a10`, biru `#4a5ef2`, biru langit `#8fcbff`, dan putih, selalu polos dan sama di semua latar. Antarmuka: tomat `#d9432a` untuk merek, teal `#0e5a64` untuk informasi, kuning `#ffc928` hanya untuk yang bisa ditekan atau sedang giliran, marun `#7c1c10` untuk bingkai, putih untuk kartu dan papan |
| Logo kartu | Waru `#1f1c2b`, hati `#d3202e`, keriting `#0a7467`, wajik `#d96f00`. Empat warna supaya plus dan minus tidak tertukar |
| Cahaya | Studio: isian terang dari segala arah dan satu lampu lembut dari kiri atas. Tanpa pemetaan nada, jadi warna tampil persis seperti yang dipilih. Lekukan jadi lebih pekat, bukan abu-abu |
| Bingkai | Papan putih, tepi marun, garis emas tipis di dalam, sama dengan bingkai kartu J, Q, K |
| Kata | Sesedikit mungkin: giliran siapa, skor, dan tombolnya. Kalau gambar sudah menjelaskan, tidak perlu ditulis |
| Huruf | Lilita One untuk judul dan angka besar, Figtree untuk teks, Patrick Hand untuk papan tulis |
| Gerak | Tangan karet yang bisa melar, kartu terasa berbobot, semua kembali diam. Efek besar hanya untuk skill dan kemenangan |

**Avatar.** Delapan tokoh memakai rangka dan gerakan yang sama. Resepnya di `web/tokoh.js`: rambut, kepala, dan badan ditulis sebagai gabungan bola, telur, dan batang yang dilebur halus, lalu dijadikan permukaan. Nama dan warna latarnya di `web/art.js`, jumlahnya di `engine.js` (`LOOKS`). Wajah kecilnya (`wajah-*.webp`) dipotret dari model 3D dengan `alat/wajah.js`, jadi harus dibuat ulang kalau modelnya berubah. Di layar pilih avatar, latarnya polos mengikuti warna tokohnya.

**Anggaran.** Sekitar 60 sampai 150 panggilan gambar dan 70 sampai 200 ribu segitiga per bingkai, termasuk bayangan. Kualitas turun sendiri kalau perangkat kewalahan: resolusi, lalu bayangan, lalu pindah ke meja 2D. Persiapan 3D dan pembentukan avatar dicicil supaya halaman tidak pernah membeku lebih dari sekitar sepertiga detik di HP lambat.

**Asal bahan.** Semua gambar, model, tekstur, musik, dan efek suara dibuat dari kode di folder ini. Bagian dari pihak lain: three.js r187 (MIT) serta huruf Lilita One, Figtree, dan Patrick Hand (SIL Open Font License 1.1). Teks lisensinya di `LISENSI-PIHAK-LAIN.txt`.
