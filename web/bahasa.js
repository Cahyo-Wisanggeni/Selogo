// Bahasa antarmuka. Kunci terjemahannya adalah kalimat Indonesianya sendiri, jadi kode tetap terbaca dan kalimat yang belum diterjemahkan tampil dalam bahasa Indonesia.
// Kamusnya ada di bahasa-<kode>.js dan hanya dimuat kalau dipilih. test/bahasa.test.js memeriksa bahwa tiap kamus lengkap.
// Di dalam kunci: {0}, {1} = isian, dan teks setelah | hanya pembeda untuk kalimat yang di bahasa lain berubah, misalnya "{0} sesi|1" untuk satu sesi.
(function (root) {
  'use strict';
  const BK = root.BK = root.BK || {}, KAMUS = BK.kamus = {};
  const DAFTAR = [['id', 'Indonesia'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '简体中文']], ada = k => DAFTAR.some(d => d[0] === k);
  let kini = 'id';
  const kunci = s => (typeof s === 'string' ? s : s.reduce((a, b, i) => a + '{' + (i - 1) + '}' + b)), polos = k => k.split('|')[0];
  const cari = (k, b = kini) => { const K = KAMUS[b]; return K?.[k] ?? K?.[polos(k)] ?? polos(k); };
  const tr = (s, ...v) => { const t = cari(kunci(s)); return v.length ? t.replace(/\{(\d)\}/g, (_, i) => v[i] ?? '') : t; }; // tr`Giliran ${nama}` atau tr('Buang')
  const trn = (k, n, ...v) => tr(n === 1 ? k + '|1' : k, n, ...v); // {0} = jumlahnya, dengan bentuk tunggal untuk bahasa yang membedakannya

  // Pesan dari server dan ruang selalu dikirim dalam bahasa Indonesia, lalu diterjemahkan di layar masing-masing. Teman satu ruang jadi boleh memakai bahasa yang berbeda.
  const POLA = [[/^(.+) menghentikan permainan$/, '{0} menghentikan permainan'], [/^(.+) keluar, permainan dihentikan$/, '{0} keluar, permainan dihentikan'], [/^Ruang sudah penuh, maksimal (\d+) pemain\.$/, 'Ruang sudah penuh, maksimal {0} pemain.']];
  const pesan = t => { if (kini === 'id' || typeof t !== 'string') return t; if (KAMUS[kini]?.[t]) return KAMUS[kini][t]; for (const [r, k] of POLA) { const m = r.exec(t); if (m) return tr(k, m[1]); } return t; };

  // Tulisan yang sudah ada di index.html: dikumpulkan sekali, lalu diganti tiap kali bahasanya berubah.
  const STATIS = [], SIFAT = ['aria-label', 'placeholder', 'title'];
  function kumpul() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType === 1) { for (const a of SIFAT) if (n.hasAttribute(a)) STATIS.push({ n, a, k: n.getAttribute(a) }); continue; }
      const k = n.data.trim(), e = n.parentNode; if (!/\p{L}{2}/u.test(k) || e.closest('script,style,svg')) continue;
      STATIS.push(e.childNodes.length === 1 ? { n: e, k } : { n, k, t: n.data }); // sendirian di elemennya: isinya diganti utuh, karena latar Kolase memotong judul jadi guntingan
    }
  }
  function tulis() {
    root.document.documentElement.lang = kini === 'zh' ? 'zh-Hans' : kini;
    for (const x of STATIS) { const { n, a, k, t } = x, s = cari(k); if (s === (x.s ?? k)) continue; x.s = s; if (a) n.setAttribute(a, s); else if (t) n.data = t.replace(k, () => s); else n.textContent = s; } // yang tidak berubah dilewati: isinya mungkin sudah diganti gambar, seperti logo
  }
  const alamat = k => `bahasa-${k}.js` + (root.SELOGO_SERVER ? '?v=' + root.SELOGO_SERVER : '');
  const pasang = k => { if (!ada(k) || (k !== 'id' && !KAMUS[k])) return false; kini = k; tulis(); return true; };
  async function pakai(k) { // ganti bahasa; gagal dimuat (luring) = tetap di bahasa yang sekarang
    if (ada(k) && k !== 'id' && !KAMUS[k]) try { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = alamat(k); s.onload = ok; s.onerror = no; document.head.append(s); }); } catch { return false; }
    return pasang(k);
  }
  BK.bahasa = { DAFTAR, tr, trn, pesan, pasang, pakai, dalam: (b, k, ...v) => cari(k, b).replace(/\{(\d)\}/g, (_, i) => v[i] ?? ''), get kini() { return kini; } };
  if (!root.document?.body) return;
  kumpul();
  // Bahasa yang tersimpan dimuat bersama halamannya, sebelum app.js, supaya layar pertama tidak sempat berkedip dalam bahasa Indonesia.
  let k; try { k = JSON.parse(localStorage.getItem('selogo.set'))?.bahasa; } catch { /* belum ada simpanan */ }
  if (k && k !== 'id' && ada(k)) { BK.bahasa.awal = k; document.write(`<script src="${alamat(k)}"><\/script>`); }
})(self);
