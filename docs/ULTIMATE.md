# Ultimate dan Oyen Mengamuk

Cara mainnya ada di [README](../README.md#ultimate) dan di menu Cara main. Halaman ini mencatat keputusan untuk kejadian yang jarang, lalu hasil ukurnya. Kodenya di `ultimate.js`, `oyen.js`, dan `engine.js`.

## Urutan di akhir giliran

1. Kemenangan diperiksa.
2. Oyen mengamuk, kalau marahnya sudah 100.
3. Pemilihan bola atau Ultimate Rush.
4. Giliran berikutnya.

Yang lebih atas selesai dulu. Kalau amukan Oyen membuat seseorang pas target, pemeriksaan kemenangan diulang.

## Mengambil bola

- Satu orang yang energinya penuh harus menekan **Ambil Ultimate** sendiri. Kalau dua orang atau lebih sudah penuh, Ultimate Rush mulai otomatis di akhir giliran.
- Tombolnya boleh ditekan kapan saja. Kalau pemain yang sedang giliran masih di tengah skill, permintaannya menunggu sampai skill itu selesai.
- Server yang menentukan siapa tercepat. Sentuhan sebelum hitung mundur selesai ditolak.
- Waktu memilih 15 detik. Yang belum memilih mendapat bola acak dari yang tersisa.
- Kalau hanya ada satu bola dan satu orang yang berhak, bolanya langsung diberikan.
- Selama memilih, timer giliran berhenti, lalu berlanjut dengan sisa yang sama, paling sedikit satu detik.
- Di satu layar tidak ada adu cepat. HP dioper menurut siapa yang lebih dulu penuh, dan hitungannya baru jalan setelah tombol Siap.

## Memakai Ultimate

- Ultimate menembus semua pertahanan Mode Dadu, dan pertahanan itu tidak ikut terpakai. Bungkam dan Wajib Tertutup juga tidak menghalanginya.
- Memakai Ultimate berarti mengambil kartu, jadi sesudahnya tinggal membuang satu.
- Kalau waktunya habis saat memilih kartu, kartunya dipilihkan acak: dari tangan lawan untuk Mata Sang Pencuri, dari tumpukan tertutup untuk yang lain.
- Tangkis dan Pantul melindungi pemiliknya dari Sedot dan Vampir Energi. Energi yang melebihi 150 hangus.
- Bola terlepas ke meja begitu energi pemiliknya turun di bawah 150.
- Pemain yang keluar mengembalikan bolanya ke meja.

## Putar Balik Waktu

- Hanya untuk kemenangan karena pas target. Kemenangan karena tumpukan habis tidak bisa dibatalkan.
- Selama tiga detik itu kemenangan masih sementara: belum masuk papan skor, dan kartu pemenang belum diperlihatkan.
- Kartu kembali ke keadaan sebelum kemenangan. Bola dan energi yang sudah dipakai tetap hangus, jadi tidak ada putaran tanpa akhir. Bonus energi dari giliran yang batal ikut hilang.
- Yang batal menang kehilangan giliran. Kalau ia menang di giliran orang lain, giliran itu diulang dan giliran berikutnya milik si pemenang yang dilewati.
- Kalau kemenangannya karena Oyen, keadaan kembali ke sebelum Oyen mengamuk dan amukannya tidak diulang. Semua yang batal menang dilewati satu giliran.
- Kalau pemegang bola atau pemenangnya keluar di tengah tiga detik itu, kemenangannya sah.
- Di satu layar siapa pun yang memegang HP boleh menekan tombolnya untuk pemilik bola.

## Oyen

- Skill 2 dihitung saat kartunya diambil, skill 3 dan dua As saat lawannya ditunjuk. Perisai kartu 4 tidak menambah marah lagi.
- Setelah 100 Oyen tidak bisa dielus lagi. Sesudah mengamuk ia tidur 15 detik, dan selama itu marahnya tidak naik.
- Satu putaran berarti giliran sebanyak jumlah pemain, jadi arah yang berbalik atau giliran yang dilewati tidak mengubah lamanya.
- Kejadian yang tidak ada gunanya tidak ikut diundi: Kejar Ekor saat berdua, Cakar Acak saat buangannya kurang dari dua kartu, Pilih Kasih saat Ultimate mati, dan efek satu putaran yang masih berjalan.
- Kartu yang dijaga Kunci Diri aman dari Klepto dan Tornado, tetapi tidak dari Reset Nasib.
- Isi Bisikan Oyen hanya dikirim ke orangnya, dan hilang setelah gilirannya selesai.
- Dua orang bisa menang bersama. Keduanya peringkat satu, dan yang lebih dulu dalam urutan giliran membuka ronde berikutnya.
- Bot mengusili atau mengelus Oyen hanya selagi menunggu giliran manusia.

## Hasil ukur

`npm run balance:ultimate`, bot Biasa lawan Biasa, target 41, 500 permainan per baris. Menitnya dihitung dari lama animasi dan lama bot berpikir; manusia biasanya lebih lama.

| Pemain | Ultimate | Giliran per ronde | Menit | Pas target | Bola diambil | Bola dipakai |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | mati | 27,5 | 2,4 | 94% | | |
| 2 | nyala | 23,5 | 2,4 | 99% | 1,8 | 1,6 |
| 3 | mati | 26,3 | 2,3 | 94% | | |
| 3 | nyala | 25,1 | 2,6 | 93% | 2,1 | 1,6 |
| 4 | mati | 27,9 | 2,5 | 82% | | |
| 4 | nyala | 25,6 | 2,7 | 85% | 2,5 | 1,9 |
| 6 | mati | 25,7 | 2,4 | 51% | | |
| 6 | nyala | 26,1 | 2,6 | 50% | 1,0 | 0,3 |

Peluang menang orang yang memakai bolanya, berempat. Tanpa pengaruh apa pun angkanya 25%:

| Bola | Dipakai per ronde | Pemakainya menang |
| --- | --- | --- |
| Mata Sang Pencuri | 0,6 | 25% |
| Takdir Baru | 0,8 | 37% |
| Permintaan Terakhir | 0,3 | 36% |
| Putar Balik Waktu | 0,2 | 17% |

Putar Balik Waktu di bawah 25% karena baru dipakai saat orang lain sudah menang; tanpa bola itu peluangnya nol.

Banyaknya amukan per ronde, berempat:

| Keadaan | Amukan |
| --- | --- |
| Tidak ada yang mengusili, dadu mati | 0 |
| Tidak ada yang mengusili, 2 dadu, Ultimate, dan Full Chaos | 0,2 |
| Satu orang mengusili tiap 20 detik | 0,9 |
| Satu orang, dengan Ultimate dan Full Chaos | 1,3 |
| Satu orang, ditambah 2 dadu | 2,0 |
| Keempatnya mengusili tiap 20 detik | 3,6 |

Peluang kejadian dari 24.000 undian. Full Chaos mati: tujuh kejadian masing-masing sekitar 14%.

| Full Chaos nyala | Dengan Ultimate | Tanpa Ultimate |
| --- | --- | --- |
| Tujuh kejadian biasa, masing-masing | 8,6% | 8,6% |
| Oyen Klepto | 15% | 20% |
| Tornado Oyen | 12% | 17% |
| Oyen Pilih Kasih | 10% | tidak ada |
| Reset Nasib | 3% | 3% |

Dua kartu dadu baru, diukur dengan `npm run balance:dadu`: peluang menang pemakainya dibanding kalau kartunya tidak ditawarkan.

| Kartu | Pengaruh | Galat |
| --- | --- | --- |
| Vampir Energi | +11 sampai +15 poin | 2 |
| Sedot Energi | +4 sampai +10 poin | 2 |
| Kartu lain yang terkuat, Kocok Tangan | +7 poin | 2,5 |

## Yang perlu diawasi

- **Berenam, Ultimate jarang terpakai.** Tiap orang hanya mendapat sekitar empat giliran per ronde, jadi energinya sering belum penuh saat ronde selesai. Kalau terasa sepi, naikkan energi per giliran untuk lima dan enam pemain.
- **Vampir Energi adalah kartu dadu terkuat.** Kalau terasa berlebihan, batasi curiannya, misalnya 50 per lawan. Angkanya di `ENERGI` (`dadu.js`).
- Semua angka di atas dari bot. Manusia lebih suka mengusili Oyen dan lebih pandai menahan Putar Balik Waktu.
