# Sudut pandang orang pertama

Rancangan yang disetujui pada 29 Desember 2026. Rujukan rasa dan gerak: rekaman Bogos Binted (`ref gameplay.mp4`, `spit.mp4`). Yang ditiru hanya cara melihat dan bergeraknya; tokoh, dunia, kartu, dan bunyi tetap milik SELOGO.

**Tujuan.** Pemain merasa duduk di meja: melihat dari matanya sendiri, memegang kartunya, menoleh ke lawan, dan melempar barang sungguhan. Gerakannya mulus.

**Yang tetap.** Aturan, bot, server online, lima latar, delapan tokoh, latihan, Mode Dadu, meja 2D, dan kamera lama (Setelan, Kamera, "Dari atas").

| Bagian | Keputusan |
| --- | --- |
| Kamera | Di mata pemain, menoleh dengan mouse. Target putaran dikejar secara eksponensial, jadi sama halusnya di 60 dan 144 Hz |
| Kontrol laptop | Kursor terkunci, titik bidik di tengah. Lembar pilihan dan menu melepas kursor sendiri, lalu menguncinya lagi. Escape membuka menu, H membuka daftar tombol |
| Kontrol HP | Geser layar untuk menoleh, ketuk untuk memilih |
| Kartu | Mesh 3D di tangan kiri. Tombol DOM lama tetap ada, tak terlihat, dan menempel pada kartunya, jadi papan ketik dan pembaca layar tetap jalan |
| Lemparan | Donat, sandal, bunga, mangkok mie, dan segelas air. Dilempar dari tangan, memantul, meninggalkan bekas di wajah lawan atau di layar yang kena |
| Dunia | Langit dan kejauhan melingkar penuh, sisi dan belakang pemain diisi |
| Suara | Arah bunyi mengikuti kursi, gaung per latar, suasana sekitar, musik berlapis per latar |

**Cara lain yang tidak dipakai.** Kursor bebas dengan kepala yang melirik (pemain memilih kursor terkunci); ludah sebagai barang lemparan (pemain memilih barang yang sudah ada).

**Batas.** Lemparan online tetap memakai pesan `lempar:N:id`, jadi server tidak berubah.

## Kartu di tangan dan kepala

- Letak kipas ada di `susun()` di `web/pov.js`: `gaya` 0 (kiri bawah, bawaan) atau 1 (tengah). Diganti lewat `D3.pegang()`, disimpan sebagai `set.pegang`.
- Kartuku punya garis tepi dan tidak menerima bayangan (`bingkai()` di `web/scene.js`), karena bayangan diperbarui berkala sedangkan kartunya ikut kamera.
- Kepala hanya disembunyikan kalau kamera berada di dalamnya. Saat pindah kursi, orang yang dituju baru menjadi "aku" setelah kamera sampai (`pv.siap`).
- Kepala yang terkena lemparan dibatasi `lentur()`, supaya tidak keluar dari layar.
