# Arah seni SELOGO

Pegangan supaya gambar, animasi, dan suara baru tetap satu keluarga.

**Dunia.** Satu pendopo, lima latar. Pemain duduk lesehan mengelilingi meja: persegi untuk 1-4 orang, persegi panjang (1-2-1-2) untuk 5-6 orang. Isi mejanya khas tiap latar, dan si oyen selalu ada. Tikarnya hanya bergaris sederhana supaya tokohnya yang menonjol.

**Palet.** Satu resep dipakai di semua latar, jadi layarnya selalu serasi walau suasananya berjauhan:

1. **Panel berwarna latar.** Panel, alas, dan garisnya satu keluarga dengan latarnya, cukup pekat supaya huruf putih dan outline-nya sama-sama terlihat. Tidak ada putih, abu-abu, atau krem yang berdiri sendiri.
2. **Satu warna utama per latar** untuk yang sedang terpilih, tombol kedua, tepi logo, taplak, dan punggung kartu.
3. **Kuning madu hanya untuk aksi**: tombol yang harus ditekan, pilihanmu, pemain yang sedang giliran, dan kemenangan. Sama di semua latar.
4. **Merah hanya untuk galat** dan skor yang lewat batas.

| Latar | Warna utama | Suasana | Yang langsung dikenali | Di meja dan tikar | Yang bergerak |
| --- | --- | --- | --- | --- | --- |
| Senja | Terakota `#9a3e25` | Aprikot dan krem | Matahari besar dan siluet palem | Radio tua, singkong rebus, kipas anyaman | Burung pulang, daun jatuh |
| Malam | Nila `#8772dc` | Ungu tua, lampu serba hangat, antarmuka gelap | Lampion, bianglala, warung | Jagung bakar, wedang, lilin | Kembang api, api lilin |
| Pantai | Biru laut `#176595` | Biru muda, putih, dan pasir | Perahu layar, papan selancar, tikar bergaris | Kelapa muda, kacamata hitam, sandal jepit | Kepiting, burung camar |
| Sawah | Hijau daun `#2b6e46` | Hijau lembut dan jerami | Terasering, padi, saung, gunung | Pisang goreng, kendi, caping | Capung dan kupu-kupu, padi kena angin |

**Hiasan.** Tidak boleh menutupi kartu, nama, atau tombol. Benda di sudut meja saja, dan yang bergerak selalu di seberang meja, paling banyak dua jenis per latar. Benda diam dilebur jadi satu bentuk supaya ringan. Di HP yang kewalahan, yang bergerak tidak digambar.

Terang dan pekatnya disusun di ruang warna OKLCH, sehingga warna utama tiap latar sama kuatnya. Isi huruf dan outline-nya selalu berkontras minimal 4,5 banding 1. Bidang luas dibuat redup, warna pekat disimpan untuk tokoh, kartu, dan tombol.

Warna antarmukanya ada di `:root[data-latar]` (`web/style.css`), warna dunia, cahaya, dan kabutnya di `SUASANA` (`web/world.js`), punggung kartu dan medalinya di `web/art.js`. Latar harus bisa dibedakan dari gambar sekecil perangko. Foto berandanya (`web/potret-*.webp`) tampil sebelum dunia 3D siap, jadi ikut diganti kalau latarnya berubah.

| Hal | Aturan |
| --- | --- |
| Bentuk | Seperti tanah liat: gemuk, halus, tanpa sudut tajam, tanpa motif. Bahu lebar, kepala bulat, wajah sederhana (mata oval hitam, alis pendek tebal, pipi oranye). Tiap avatar dikenali dari rambut dan bajunya |
| Tokoh | Kuning `#f7d766`, oranye `#ef8646`, biru `#566cd6`, biru langit `#8fcbff`, dan putih, selalu polos dan sama di semua latar |
| Logo kartu | Waru biru tinta, hati merah, keriting hijau, wajik oranye. Empat warna supaya plus dan minus tidak tertukar |
| Cahaya | Studio: isian terang dari segala arah dan satu lampu lembut dari kiri atas. Tanpa pemetaan nada, jadi warna tampil persis seperti yang dipilih. Lekukan jadi lebih pekat, bukan abu-abu |
| Papan | Satu warna, bersudut bulat, bayangan lembut, tanpa bingkai |
| Kata | Sesedikit mungkin: giliran siapa, skor, dan tombolnya. Kalau gambar sudah menjelaskan, tidak perlu ditulis |
| Huruf | Titan One untuk judul dan angka besar, Fredoka untuk teks. Semuanya putih dengan outline gelap, termasuk ikon. Tebalnya mengikuti ukuran huruf (`--tebal`), warnanya mengikuti latar (`--tepi`) dan cokelat di atas kuning. Angka dan logo di kartu ikut beroutline |
| Gerak | Tangan karet yang bisa melar, kartu terasa berbobot, semua kembali diam. Efek besar hanya untuk skill dan kemenangan. Tiap tokoh punya tingkah dan tarian menangnya sendiri. Pemenang melompat dengan kedua tangan terangkat, dikelilingi konfeti, kartu, dan kembang api; di mode gerak minim ia duduk tenang dan hanya kepalanya yang menoleh |

**Bahan suara.** Kartu, kayu, kalimba, marimba, senar petik, gendang, dan suara mulut yang jenaka. Hangat dan bulat: isinya di nada tengah (200 sampai 1200 Hz), desis di atas 6 kHz sedikit, tidak ada bunyi yang menusuk. Semuanya dihitung dari rumus getaran oleh `alat/suara`, tanpa rekaman orang lain, lalu dikompres ke `web/suara`.

**Efek suara.** Bunyi yang sering diulang (ambil, taruh, bagi, balik) pendek, pelan, dan punya empat varian yang tidak pernah berturut-turut. Momen besar memakai alat yang sama dengan musiknya, dan musik mengecil selama bunyinya berjalan (`MENGALAH` di `web/sound.js`). Nada efek hanya dari C D E G A supaya cocok dengan semua lagu. Dentum selalu punya bayangan di 210 sampai 900 Hz, karena speaker HP tidak bisa membunyikan nada rendah.

**Urutan keras.** Menang dan ledakan paling keras, lalu As dan jurus, tanda giliran, kartu ditaruh, kartu diambil, tombol, dan sorotan paling pelan. Musik kira-kira 13 dB di bawah tanda giliran. Angkanya ada di `efek()` (`alat/suara/efek.py`) dan `aturKeras` (`web/sound.js`).

**Tanda giliran.** `giliran` adalah tiga nada kalimba yang naik dengan musik yang mengalah; `ingat` versi pelannya, dua nada turun yang diulang, diputar setelah 10 detik diam dan paling banyak tiga kali (`ingatkan()` di `web/app.js`). `incar` dua petikan rendah yang turun setengah nada: hanya untuk pemain yang sedang disasar skill.

**Musik.** Satu lagu per latar, ditulis nada demi nada di `alat/suara/lagu.py`: siulan dan gitar nilon di Senja, akordeon pasar malam di Malam, ukulele dan marimba di Pantai, suling degung di Sawah, rhodes dan terompet di Kolase. Panjangnya 75 sampai 87 detik dan berputar tanpa sambungan. Ketukannya lapisan terpisah: pelan di lobi, penuh saat bermain, dan bertambah saat sisa 12 kartu. Fanfare menang dan lagu papan hasil sama-sama C mayor dan setempo, jadi langsung menyambung. Suasana (jangkrik, ombak, keramaian) mengikuti arah kepala.

**Arah bunyi.** Bunyi dari lawan datang dari kursinya. Donat, sandal, bunga, mangkok mie, dan air punya bunyi lempar, kena, dan pantul yang berbeda.

**Bahan dan cahaya.** Lantai, tikar, meja, kayu, batu, dan kain memakai bahan PBR: warnanya tetap dari `SUASANA`, sedangkan relief, kasar, dan nadanya dari `web/bahan.js`. Kartu sengaja dibiarkan polos supaya paling menonjol. Yang menyala diberi warna lebih terang dari putih lewat `pijar()`; hanya itu yang berpendar, kartu putih tidak. Pantulan (`lantaiB`) dan penyelarasan warna (`nuansa`) diatur per latar di `web/world.js`.

**Bahan tokoh.** Satu bahan untuk seluruh badan (`tokoh()` di `web/bahan.js`), dengan jenis permukaan per bagian: kulit, rambut berhelai, rambut keriting, rajutan, tepian rajut bergaris, kain celana, sepatu, dan benda licin. Jenisnya dititipkan di warna titik, jadi satu tokoh tetap sedikit panggilan gambar. Jari, kuku, jahitan, kancing, dan aksesorinya geometri sungguhan (`rincianBadan`, `rincianKepala`, `rincianSepatu` di `web/tokoh.js`). Warna bayangan dan cahaya tepinya mengikuti latar lewat `tokoh` di `SUASANA`. Versi Hemat menampilkan warna polosnya.

**Di luar tikar.** Benda baru ditulis di `benda` lalu ditaruh di `SUSUN` (`web/sekitar.js`). Letaknya ikut arah kamera: belakang meja dan sisi kiri kanan, tidak pernah di depan kartu. Satu latar sekitar 60 sampai 180 ribu segitiga.

**Tingkat grafis.** Penuh: pantulan dan pendar. Menengah: pendar saja. Hemat: hanya penyelarasan warna. Pilihan Otomatis menurunkannya sendiri kalau perangkat kewalahan, dan mengingatnya. Tepi gambar dihaluskan MSAA 4x di Penuh, dan satu tahap FXAA di Menengah dan Hemat, karena MSAA memakan sekitar sepertiga waktu GPU bawaan laptop.

**Tegang.** Mulai sisa 12 kartu, pinggir gambar meredup, detak jantung terdengar, dan semua menoleh ke yang membuang. Ukurannya hanya sisa tumpukan, jadi tidak membocorkan isi tangan siapa pun.

**Latar Kolase.** Satu-satunya latar yang mengubah bentuk antarmuka, bukan hanya warnanya. Dunianya guntingan kertas: hanya merah `#d8183f`, hitam `#151519`, dan putih kertas `#f5f0f1`, dengan tepi putih, titik cetak, dan bintang bergerigi. Putih menggantikan kuning madu untuk aksi, dan hurufnya hitam tanpa outline. Judul dan spanduknya disusun seperti guntingan koran: tiap huruf punya kotak dan kemiringan sendiri, satu huruf berwarna merah (`gunting()` di `web/app.js`); teks lain tidak disentuh. Tepi miringnya dari `clip-path` dan `border-image`; isinya sendiri tetap tegak supaya mudah dibaca. Aturannya ada di blok `[data-latar="4"]` di akhir `web/style.css`. Gayanya terinspirasi poster pop-art, tanpa memakai tokoh, logo, atau gambar milik game lain.

**Pembuka.** Huruf logo jatuh dan kepingnya menggelinding, lalu logo pindah ke beranda yang hanya berisi tombol Main. Panel pengaturan muncul setelah tombol itu ditekan. Intro dilewati untuk tautan undangan, untuk halaman yang dimuat ulang, dan saat gerakan tenang menyala. Fotonya untuk tampilan ringan: `awal-N-lebar.webp` dan `awal-N-tegak.webp`, N = nomor latar.

**Undian kartu skill.** Empat baris miring 15 derajat dengan garis krem, bergulir kanan, kiri, kanan, kiri, lalu berhenti satu per satu. Hasilnya dari engine; layar hanya menampilkannya. Lamanya dihitung `UNDIAN` di `bot.js` supaya bot dan timer menunggu.

**Perisai kartu 4.** Pinggiran emas, bidang bata, dan bunga kawung berdaun empat, sama dengan segel di kartunya. Muncul 1,25 detik di antara penyerang dan yang diserang, atau di depan mata kalau pemain sendiri yang dilindungi. Bentuknya `perisai()` di `web/hiasan.js`, geraknya `perisai` di `web/scene.js`.

**Kartu skill dadu.** Bidang 120 x 164, sinar dan warna dasarnya mengikuti latar lewat variabel CSS. Bingkai emas untuk kartu kuat, krem untuk yang ringan. Satu lambang per kartu dengan outline cokelat tua, tanpa emoji. Resepnya di `web/jurus.js`; efeknya ditulis sekali saja di `dadu.js`.

**Bola Ultimate.** Satu warna per bola di semua latar, supaya langsung dikenali: merah jambu Mata Sang Pencuri, biru Takdir Baru, emas Permintaan Terakhir, ungu Putar Balik Waktu. Yang legendary punya cincin emas dan sinar. Warnanya di `WARNA` (`web/jurus.js`), dipakai bersama oleh bola 3D, ikon, dan spanduk. Bola yang disorot membesar dan maju; keterangannya muncul di bawah, bukan di atas bola lain.

**Energi dan marah.** Meteran energi biru, lalu kuning madu dan berpendar saat penuh karena saat itu ada yang bisa ditekan. Energi lawan cukup angka kecil di atas namanya. Marah Oyen ditunjukkan wajahnya lebih dulu (santai, melirik, sebal, marah, mengamuk, dan tidur), angkanya hanya pendamping.

**Oyen mengamuk.** Urutannya selalu sama: Oyen marah di pojoknya, melompat ke meja, membuat onar dengan satu gerak khas, lalu pulang dan tertidur. Nama kejadian dan akibatnya tertulis di bawah. Lamanya 5 sampai 8 detik, dan tetap lucu: ia kucing kampung yang sama. Kartu yang beterbangan hanya tiruan, hasilnya sudah ditentukan aturan.

**Putar Balik Waktu.** Musik dan fanfare melambat seperti piringan yang ditahan, warna dunia memudar keunguan dan beriak, lalu tarian, konfeti, dan kartunya bergerak mundur. Warnanya kembali saat permainan lanjut. Di mode gerak minim tidak ada yang bergerak mundur, cukup jeda dan tulisannya.

**Avatar.** Delapan tokoh memakai rangka dan gerakan yang sama. Resepnya di `web/tokoh.js`: rambut, kepala, dan badan ditulis sebagai gabungan bola, telur, dan batang yang dilebur halus, lalu dijadikan permukaan. Nama dan warna latarnya di `web/art.js`, jumlahnya di `engine.js` (`LOOKS`). Wajah kecilnya (`wajah-*.webp`) dipotret dari model 3D dengan `alat/wajah.js`, jadi harus dibuat ulang kalau modelnya berubah. Di layar pilih avatar, latarnya polos mengikuti warna tokohnya. Tingkahnya (bersin, mengintip, mengawasi, dan lainnya) ada di `web/hidup.js`; jalur tangannya tidak boleh menembus kartu, kepala, atau meja, jadi periksa dari beberapa arah setelah mengubahnya.

**Anggaran.** Sekitar 60 sampai 150 panggilan gambar dan 70 sampai 200 ribu segitiga per bingkai, termasuk bayangan. Kualitas turun sendiri kalau perangkat kewalahan: resolusi, lalu bayangan, lalu pindah ke meja 2D. Persiapan 3D dan pembentukan avatar dicicil supaya halaman tidak pernah membeku lebih dari sekitar sepertiga detik di HP lambat.

**Asal bahan.** Semua gambar, model, tekstur, musik, dan efek suara dibuat dari kode di folder ini (suara oleh `alat/suara`). Bagian dari pihak lain: kartu tema Klasik (CC0), three.js r187 (MIT) serta huruf Titan One, Fredoka, dan Lilita One (SIL Open Font License 1.1). Teks lisensinya di `LISENSI-PIHAK-LAIN.txt`.
