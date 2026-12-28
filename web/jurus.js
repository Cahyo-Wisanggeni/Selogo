// Gambar 30 kartu skill Mode Dadu dan muka dadunya. SVG dari kode, warnanya mengikuti latar lewat variabel CSS.
(function (root) {
  const art = root.BK.art, D = root.Selogo.DADU, T = '#2c1a13', MADU = '#f8c451', KRIM = '#fffaf0', MERAH = '#d8474a', HIJAU = '#2f9377', LANGIT = '#8fcbff', G = `stroke="${T}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"`;
  /* ---------- alat gambar, bidang 100 x 100 berpusat di 0,0 ---------- */
  const di = (x, y, r, z, isi) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})">${isi}</g>`, logo = (s, x, y, z, w) => `<path d="${art.SHAPE[s]}" fill="${w || art.TONE[s]}" transform="translate(${x} ${y}) scale(${z / 32}) translate(-16 -16)"/>`;
  const kartu = (muka, x, y, r = 0, z = 1, s = 'H') => di(x, y, r, z, `<rect x="-15" y="-21" width="30" height="42" rx="5.500" fill="${muka ? KRIM : 'var(--utama,#a94e36)'}" ${G}/>` + (muka === '?' ? `<path d="M-5-6q0-6 5.500-6t5.500 5q0 3.500-3.500 5T0 4" fill="none" stroke="${MERAH}" stroke-width="4.500" stroke-linecap="round"/><circle cy="11" r="2.900" fill="${MERAH}"/>` : muka ? logo(s, 0, 0, 19) : `<rect x="-10" y="-16" width="20" height="32" rx="3" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><path d="M0-8L6 0 0 8-6 0z" fill="${MADU}"/>`));
  const garis = (d, w = MADU, t = 6.5) => `<path d="${d}" fill="none" stroke="${T}" stroke-width="${t + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${w}" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Panah: garis tebal berujung segitiga di (x, y) mengarah a derajat.
  const ujung = (x, y, a, w = MADU, z = 1) => di(x, y, a, z, `<path d="M-3-10.500L12 0-3 10.500z" fill="${w}" stroke="${T}" stroke-width="7.500" stroke-linejoin="round" paint-order="stroke"/>`);
  const panah = (d, x, y, a, w = MADU, z = 1) => `<path d="${d}" fill="none" stroke="${T}" stroke-width="13.500" stroke-linecap="round"/>${ujung(x, y, a, w, z)}<path d="${d}" fill="none" stroke="${w}" stroke-width="6.500" stroke-linecap="round"/>`;
  const busur = (r, a, b, w = MADU, z = 1) => { const t = x => x * Math.PI / 180, p = x => [r * Math.cos(t(x)), r * Math.sin(t(x))].map(n => n.toFixed(1)), cw = b > a, e = p(b); return panah(`M${p(a).join(' ')}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${cw ? 1 : 0} ${e.join(' ')}`, +e[0], +e[1], b + (cw ? 90 : -90), w, z); };
  const tukar = (y = 31, w = 17) => panah(`M${-w}-${y}Q0-${y + 13} ${w - 4}-${y + 1}`, w - 2, -y + 1, 32, MADU, .82) + panah(`M${w} ${y}Q0 ${y + 13}-${w - 4} ${y + 1}`, -w + 2, y - 1, 212, MADU, .82);
  const mata = (x, y, z = 1) => di(x, y, 0, z, `<path d="M-27 0Q0-29 27 0 0 29-27 0z" fill="${KRIM}" ${G}/><circle r="11.500" fill="var(--utama,#a94e36)" stroke="${T}" stroke-width="3"/><circle r="5" fill="${T}"/><circle cx="-4" cy="-4.500" r="3.200" fill="#fff"/>`);
  const PERISAI = 'M0-33C10-26 20-24 29-24 30 4 22 24 0 35-22 24-30 4-29-24-20-24-10-26 0-33z', perisai = (x, y, z, w, isi = '') => di(x, y, 0, z, `<path d="${PERISAI}" fill="${w}" ${G}/><path d="M0-26C8-20 16-18.500 23-18.500 23 3 17 19 0 28z" fill="#fff" opacity=".28"/>${isi}`);
  const bintang = (x, y, r, w = MADU, r2 = r * .46, n = 5) => `<path d="${Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r2 : r; return (i ? 'L' : 'M') + (x + Math.cos(a) * k).toFixed(1) + ' ' + (y + Math.sin(a) * k).toFixed(1); }).join('')}z" fill="${w}" stroke="${T}" stroke-width="8" stroke-linejoin="round" paint-order="stroke"/>`;
  const gembok = (x, y, z) => di(x, y, 0, z, `<path d="M-11-4v-9a11 11 0 0 1 22 0v9" fill="none" stroke="${T}" stroke-width="13"/><path d="M-11-4v-9a11 11 0 0 1 22 0v9" fill="none" stroke="#dfe4ea" stroke-width="5.500"/><rect x="-19" y="-5" width="38" height="30" rx="7" fill="${MADU}" ${G}/><circle cy="7" r="4.200" fill="${T}"/><path d="M0 8v7" stroke="${T}" stroke-width="4.500" stroke-linecap="round"/>`);
  const kepala = (x, y, z, w, wajah) => di(x, y, 0, z, `<path d="M-24 34Q-24 13 0 13T24 34z" fill="${w}" ${G}/><circle cy="-6" r="20" fill="#f1bd92" ${G}/><path d="M-20-9Q-19-29 0-29T20-9Q9-17-3-15-14-13-20-9z" fill="#5a2d1c" ${G}/>${wajah}`), titik = `<circle cx="-7.500" cy="-3" r="2.900" fill="${T}"/><circle cx="7.500" cy="-3" r="2.900" fill="${T}"/>`;
  const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const mukaDadu = n => PIP[n].map(([x, y]) => `<circle cx="${x * 9}" cy="${y * 9}" r="${n === 1 ? 6 : 4.2}" fill="${n === 1 ? MERAH : T}"/>`).join(''), dadu = (n, x = 0, y = 0, r = 0, z = 1) => di(x, y, r, z, `<rect x="-18" y="-18" width="36" height="36" rx="9" fill="${KRIM}" ${G}/>${mukaDadu(n)}`);
  const tumpuk = (muka, x, y, z = 1, s = 'C') => di(x, y, 0, z, [8, 4].map(d => `<rect x="-15" y="${-21 + d}" width="30" height="42" rx="5.500" fill="#e9dfcf" ${G}/>`).join('') + kartu(muka, 0, 0, 0, 1, s)), silang = (x, y, z = 1) => di(x, y, 0, z, garis('M-9-9L9 9M9-9L-9 9', '#ff6a5c', 6)), centang = (x, y, z = 1) => di(x, y, 0, z, garis('M-10 0L-3 8 11-9', '#7bd38c', 6));
  const kilau = (n, a, b, w = MADU) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI + .2; return `M${(Math.cos(t) * a).toFixed(1)} ${(Math.sin(t) * a).toFixed(1)}L${(Math.cos(t) * b).toFixed(1)} ${(Math.sin(t) * b).toFixed(1)}`; }).join(''), kipas = (n, y, z, muka, buka = 15) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * buka; return di(0, y, a, z, kartu(typeof muka === 'function' ? muka(i) : muka, 0, -30, 0, 1, 'SHCD'[i % 4])); }).join('');

  const GAMBAR = {
    tukarpilih: () => kartu(1, -20, 0, -7, 1.12) + kartu(0, 20, 0, 7, 1.12) + tukar(33, 19) + `<circle cx="20" cy="0" r="12" fill="none" stroke="${T}" stroke-width="9"/><circle cx="20" cy="0" r="12" fill="none" stroke="#fff" stroke-width="4"/>`,
    tukardua: () => kartu(1, -29, -3, -12, .95, 'S') + kartu(1, -16, 3, -2, .95) + kartu(0, 29, -3, 12, .95) + kartu(0, 16, 3, 2, .95) + tukar(33, 19),
    gantitangan: () => kipas(4, 30, .94, i => i > 1, 17) + busur(39, 160, 385, MADU, .95),
    geser: () => busur(33, -78, -8) + busur(33, 42, 112) + busur(33, 162, 232) + kartu(0, 0, -30, 0, .74) + kartu(0, 29, 19, 0, .74) + kartu(0, -29, 19, 0, .74),
    adutukar: () => kartu(0, -25, 7, -16, 1.08) + di(25, 7, 16, 1.08, `<rect x="-15" y="-21" width="30" height="42" rx="5.500" fill="${HIJAU}" ${G}/><rect x="-10" y="-16" width="20" height="32" rx="3" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><path d="M0-8L6 0 0 8-6 0z" fill="${MADU}"/>`) + bintang(0, -9, 24, MADU, 13, 8) + `<circle cy="-9" r="8" fill="#fff"/>`,
    lewati: () => kepala(0, 18, .82, 'var(--utama,#a94e36)', `<path d="M-11-3h7M4-3h7" stroke="${T}" stroke-width="3.500" stroke-linecap="round"/><path d="M-4 6h8" stroke="${T}" stroke-width="3.500" stroke-linecap="round"/>`) + panah('M-36 4Q-32-36 0-37T32-10', 33, -8, 78),
    bongkar: () => garis(kilau(12, 34, 43), MADU, 5) + kartu(1, 0, 0, 0, 1.45, 'D'),
    gembok: () => kartu(0, 0, -4, -9, 1.5) + gembok(8, 12, 1.12),
    bungkam: () => kepala(0, 5, 1.22, 'var(--utama,#a94e36)', titik + `<g transform="translate(0 7)"><rect x="-11" y="-3.600" width="22" height="7.200" rx="3" fill="${KRIM}" stroke="${T}" stroke-width="3" transform="rotate(28)"/><rect x="-11" y="-3.600" width="22" height="7.200" rx="3" fill="${KRIM}" stroke="${T}" stroke-width="3" transform="rotate(-28)"/></g>`),
    pantul: () => perisai(15, 2, 1, LANGIT) + panah('M-40-30L-10-7Q-3 0-10 6L-31 20', -33, 21, 146),
    kebal: () => garis(kilau(10, 40, 45), '#fff', 4.5) + perisai(0, 1, 1.05, MADU, bintang(0, -1, 14, '#fff')),
    mainlagi: () => busur(33, -60, 215) + `<path d="M-9-15L17 0-9 15z" fill="#fff" ${G}/>`,
    pungut: () => tumpuk(1, 0, 23, .98, 'S') + kartu(1, 0, -8, -7, 1.05, 'H') + panah('M-33 21V-20', -33, -24, -90) + panah('M33 21V-20', 33, -24, -90),
    tiru: () => di(-13, -7, -6, 1.35, `<rect x="-15" y="-21" width="30" height="42" rx="5.500" fill="${LANGIT}" ${G}/>${bintang(0, 0, 9, '#fff')}`) + di(13, 7, 6, 1.35, `<rect x="-15" y="-21" width="30" height="42" rx="5.500" fill="${MADU}" ${G}/>${bintang(0, 0, 9, '#fff')}`),
    intipsemua: () => kartu(0, -28, 20, -14, .84) + kartu(0, 28, 20, 14, .84) + kartu(0, 0, 23, 0, .84) + mata(0, -15, 1.28),
    intipsatu: () => kartu(0, 0, 13, 0, 1.28) + mata(0, -16, 1.05),
    intipdua: () => kartu(0, -17, 14, -9, 1.14) + kartu(0, 17, 14, 9, 1.14) + mata(0, -16, 1.08),
    intiptumpukan: () => tumpuk(0, 0, 14, 1.12) + mata(0, -21, 1),
    intipskor: () => `<rect x="-31" y="6" width="62" height="31" rx="15.500" fill="var(--utama,#a94e36)" ${G}/><g fill="#fff" transform="translate(-19.500 30.500) scale(.18)"><path d="${art.GLYPH[4][1]}"/><path transform="translate(96 0)" d="${art.GLYPH[1][1]}"/></g>${logo('H', 19, 21.5, 14, '#fff')}` + mata(0, -15, 1.25),
    intiplogo: () => [['S', -30], ['H', -10], ['C', 10], ['D', 30]].map(([s, x]) => `<circle cx="${x}" cy="${Math.abs(x) > 20 ? 18 : 25}" r="12.500" fill="${KRIM}" ${G}/>` + logo(s, x, Math.abs(x) > 20 ? 18 : 25, 14)).join('') + mata(0, -14, 1.25),
    tukartumpukan: () => kartu(1, -21, 0, -7, 1.06, 'H') + tumpuk(0, 21, -4, 1.02) + tukar(35, 19),
    tukarterbuka: () => kartu(1, -21, 0, -7, 1.06, 'H') + tumpuk(1, 21, -4, 1.02, 'S') + tukar(35, 19),
    tukaracak: () => kartu('?', -20, 0, -10, 1.14) + kartu('?', 20, 0, 10, 1.14) + tukar(35, 19),
    balikarah: () => busur(31, -20, -165, MADU, 1.15) + busur(31, 160, 15, '#fff', 1.15),
    wajibtertutup: () => kartu(1, 21, 6, 10, 1.08, 'H') + kartu(0, -19, 0, -5, 1.3) + silang(26, 5, 1.05) + centang(-19, 25, 1.05),
    kocoktangan: () => kipas(4, 36, 1.02, 0, 19) + garis('M-42-16q-5-8 0-16M42-16q5-8 0-16', '#fff', 4) + panah('M-22 31Q0 43 18 32', 21, 30, -32, MADU, .8),
    tangkis: () => perisai(0, 4, 1.05, '#dfe4ea') + bintang(14, -15, 22, MADU, 12, 8) + `<circle cx="14" cy="-15" r="7" fill="#fff"/>`,
    kuncidiri: () => kartu(1, -8, -3, -7, 1.5, 'H') + di(19, 14, 45, 1, `<path d="M-2 0H26V9M18 0V8" fill="none" stroke="${T}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-10" r="11" fill="none" stroke="${T}" stroke-width="14"/><path d="M-2 0H26V9M18 0V8" fill="none" stroke="${MADU}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-10" r="11" fill="none" stroke="${MADU}" stroke-width="7"/>`),
    duapilih: () => kartu(1, -19, -3, -9, 1.22, 'S') + kartu(1, 19, -3, 9, 1.22, 'D') + centang(-19, 25, 1.05) + silang(19, 25, .95),
    lemparulang: () => dadu(5, -11, 9, -12, .98) + dadu(3, 15, -7, 14, .92) + busur(40, 200, 330, MADU, .95),
  };

  const sinar = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832, p = t => `${(60 + 110 * Math.cos(t)).toFixed(0)} ${(58 + 110 * Math.sin(t)).toFixed(0)}`; return `M60 58L${p(a)}L${p(a + .22)}z`; }).join(''); let nomor = 0;
  // Kartu utuh. nama: tampilkan namanya di bawah gambar; tanpa nama kartunya lebih pendek, untuk pinggir meja.
  function jurus(k, nama = true) {
    const x = D.KARTU[k], tepi = x.kuat ? MADU : KRIM, H = nama ? 164 : 120, id = 'jr' + nomor++, kata = x.nama.split(' ');
    return `<svg class="jr" viewBox="0 0 120 ${H}" aria-hidden="true"><defs><clipPath id="${id}"><rect x="8" y="8" width="104" height="${H - 16}" rx="10"/></clipPath></defs><rect x="1.500" y="1.500" width="117" height="${H - 3}" rx="17" fill="${T}"/><rect x="3.500" y="3.500" width="113" height="${H - 7}" rx="15" fill="${tepi}"/><g clip-path="url(#${id})"><rect width="120" height="${H}" fill="var(--utama,#a94e36)"/><path d="${sinar}" fill="#fff" opacity=".13"/><circle cx="60" cy="58" r="45" fill="var(--lembut,#e5a98f)" opacity=".55"/>${nama ? `<rect y="110" width="120" height="60" fill="var(--utama2,#76240c)"/><rect y="108" width="120" height="3.500" fill="${tepi}"/>` : ''}</g><rect x="8" y="8" width="104" height="${H - 16}" rx="10" fill="none" stroke="${T}" stroke-width="3"/><g transform="translate(60 ${nama ? 58 : 60}) scale(.98)">${GAMBAR[k]()}</g>${nama ? kata.map((w, i) => `<text x="60" y="${kata.length > 1 ? 129 + i * 17.5 : 139}" text-anchor="middle" font-size="${w.length > 7 ? 15.2 : kata.length > 1 ? 17 : w.length > 6 ? 18 : 20}">${w}</text>`).join('') : ''}</svg>`;
  }
  const lambang = (k, z = 40) => `<svg viewBox="-52 -52 104 104" width="${z}" height="${z}" aria-hidden="true">${GAMBAR[k]()}</svg>`; // gambarnya saja, untuk spanduk dan tanda efek
  const daduSVG = n => `<svg viewBox="-21 -21 42 42" aria-hidden="true">${dadu(n)}</svg>`;
  Object.assign(art, { jurus, lambang, daduSVG, PIP });
})(self);
