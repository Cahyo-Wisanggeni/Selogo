// Semua gambar SELOGO: kartu, logo, ikon, dan wajah pemain. Murni SVG yang dibuat dari kode, tanpa berkas gambar.
// Bentuk huruf A-K, 0-9, dan logo dari font Lilita One (SIL Open Font License 1.1).
(function (root) {
  const GLYPH = {
    '0': [90.8, 'M45.4 1.4Q27.6 1.4 16.3 -11.6Q5 -24.7 5 -49.9Q5 -75 16.3 -87.9Q27.7 -100.7 45.7 -100.7Q63.6 -100.7 74.7 -87.9Q85.8 -75.1 85.8 -49.4Q85.8 -23.7 74.5 -11.2Q63.2 1.4 45.4 1.4M45.4 -73.4Q39.9 -73.4 36.2 -67.3Q32.4 -61.1 32.4 -49.7Q32.4 -38.4 36 -32.3Q39.6 -26.3 45.4 -26.3Q51.1 -26.3 54.8 -32.4Q58.4 -38.5 58.4 -49.9Q58.4 -61.2 54.6 -67.3Q50.9 -73.4 45.4 -73.4'],
    '1': [57.7, 'M50.6 -95.7L50.6 -2.4Q50.6 0 36.2 0Q21.7 0 21.7 -2.4L21.7 -2.4L21.7 -72.4L6.4 -72.3Q2.1 -72.3 2.1 -85.9L2.1 -85.9Q2.1 -90.6 3.1 -95Q4 -99.4 6.3 -99.4L6.3 -99.4L45.2 -99.4Q47.6 -99.4 49.1 -98.4Q50.6 -97.3 50.6 -95.7L50.6 -95.7'],
    '2': [74.6, 'M61.5 0L61.5 0L14.3 0Q9.4 0 7.4 -9.7L7.4 -9.7Q6.4 -14.9 6.4 -17.6Q6.4 -20.3 7.2 -21.2L7.2 -21.2Q39.1 -54 39.1 -65.8L39.1 -65.8Q39.1 -69.7 37 -71.7Q34.9 -73.7 30.5 -73.7Q26 -73.7 21.5 -72Q17 -70.3 14.5 -68.3L14.5 -68.3Q8.9 -75 6.8 -82.4L6.8 -82.4Q6.1 -84.8 6.1 -86.9Q6.1 -88.9 6.8 -90.8L6.8 -90.8Q8 -94.5 17.4 -97.7Q26.8 -101 37.4 -101L37.4 -101Q69.2 -101 69.2 -72.7L69.2 -72.7Q69.2 -60.2 60.7 -47.4Q52.1 -34.5 40.8 -25.1L40.8 -25.1L69.5 -26.3Q70.2 -18.8 70.2 -13.2Q70.2 -7.7 67.9 -3.8Q65.6 0 61.5 0'],
    '3': [75, 'M2.8 -9.4L2.8 -9.4Q2.8 -13.4 4.8 -18.4Q6.8 -23.4 8.7 -26.5Q10.5 -29.5 10.8 -29.5L10.8 -29.5Q19 -24.6 28.1 -24.6L28.1 -24.6Q33.8 -24.6 37.3 -26.8Q40.8 -29.1 40.8 -33.2Q40.8 -37.2 37.6 -38.4Q34.4 -39.5 27.4 -39.9L27.4 -39.9L22.3 -39.9Q20.6 -39.9 19.1 -44.1Q17.6 -48.3 17.6 -52.3L17.6 -52.3Q17.6 -58.9 21.6 -59.1L21.6 -59.1L25.7 -59.2Q29.5 -59.2 33.7 -61.4Q37.9 -63.6 37.9 -67L37.9 -67Q37.9 -73 27.3 -73L27.3 -73Q19.3 -73 11.9 -69.9L11.9 -69.9Q5.5 -81.4 5.5 -87.9Q5.5 -94.3 14.6 -97.6Q23.6 -100.9 37.2 -100.9Q50.9 -100.9 58.5 -95.2Q66.2 -89.5 66.2 -79.7L66.2 -79.7Q66.2 -62.5 51.4 -53.3L51.4 -53.3Q69.3 -46 69.3 -28.7L69.3 -28.7Q69.3 -15.2 59.8 -6.9Q50.3 1.4 32.5 1.4L32.5 1.4Q21.3 1.4 12.1 -1.8Q2.8 -5 2.8 -9.4'],
    '4': [84.9, 'M68.3 -42.5L77.7 -42.5Q79.1 -42.5 79.1 -31.7Q79.1 -21 77.7 -21L77.7 -21L68.3 -20.9L68.3 -3Q68.3 -1.4 62.5 -0.7Q56.7 0 52.4 0L52.4 0L46.6 -0.3Q39.3 -0.9 39.3 -2.8L39.3 -2.8L39.3 -20.5L11.1 -20.5Q7.4 -24.1 4.4 -30Q1.4 -35.9 1.4 -38.6Q1.4 -41.2 2.3 -42.8L2.3 -42.8L33.4 -97.9Q33.9 -99 42.1 -99.6Q50.3 -100.1 59.2 -100.1Q68.2 -100.1 68.2 -99.4L68.2 -99.4L68.3 -42.5M26.8 -42.3L43.5 -42.3L43.5 -72L26.8 -42.3'],
    '5': [74.4, 'M14.6 -99.4L60.7 -99.4Q63.4 -99.4 63.4 -87.6L63.4 -87.6Q63.4 -83.9 62.7 -78.9Q62.1 -73.9 60.4 -73.9L60.4 -73.9L32.7 -73.9L32.5 -63.5L37.2 -63.5Q52.4 -63.5 59.9 -54.7Q67.3 -45.9 67.3 -31.4Q67.3 -16.9 57.1 -7.7Q46.9 1.4 30.8 1.4Q14.8 1.4 7.4 -3.1L7.4 -3.1Q6.3 -5 6.3 -8.9Q6.3 -12.8 7.4 -20Q8.5 -27.1 10.5 -27.1L10.5 -27.1Q10.7 -27.1 11.4 -26.6L11.4 -26.6Q21.4 -22.4 26.8 -22.4Q32.1 -22.4 35.6 -25.4Q39.1 -28.3 39.1 -32.8L39.1 -32.8Q39.1 -44.2 26.8 -44.2L26.8 -44.2L14.6 -44Q13.2 -43.8 11.8 -45.2Q10.4 -46.7 10.4 -49.1L10.4 -49.1L10.4 -93.6Q10.4 -99.4 14.6 -99.4L14.6 -99.4'],
    '6': [81.7, 'M60.7 -72.2L60.7 -72.2Q55 -75.3 47.4 -75.3L47.4 -75.3Q34.2 -75.3 32.4 -58.2L32.4 -58.2Q39.8 -60.4 48.2 -60.4L48.2 -60.4Q62.5 -60.4 69.2 -52.9Q76 -45.5 76 -32.5L76 -32.5Q76 -16.9 66.3 -7.7Q56.7 1.4 40.2 1.4Q23.7 1.4 14.3 -10.6Q5 -22.6 5 -44.7L5 -44.7Q5 -70.6 16.7 -85.7Q28.4 -100.9 47.2 -100.9L47.2 -100.9Q68.5 -100.9 68.5 -92.2L68.5 -92.2Q68.5 -85.9 64.5 -78.8L64.5 -78.8Q63.1 -75.7 60.7 -72.2M51.4 -32.4L51.4 -32.4Q51.4 -36.8 48.7 -39.6Q46 -42.3 40.6 -42.3Q35.1 -42.3 32.2 -40.3L32.2 -40.3Q32.1 -38.5 32.1 -36.2Q32.1 -33.9 32.6 -30.6Q33.1 -27.3 35.4 -24.1Q37.8 -20.9 41.6 -20.9L41.6 -20.9Q51.4 -20.9 51.4 -32.4'],
    '7': [71, 'M68.9 -86.4L44.5 -1.8Q43.8 0.4 29.4 0.4Q15.1 0.4 13.4 -0.9L13.4 -0.9Q12.8 -1.3 12.8 -1.8L12.8 -1.8L36.5 -71.4L7.7 -71.4Q3.4 -71.4 3.4 -85.2L3.4 -85.2Q3.4 -89.9 4.3 -94.3Q5.3 -98.7 7.5 -98.7L7.5 -98.7L57.2 -98.9Q62.9 -98.9 66.5 -92.6L66.5 -92.6Q68.2 -89.5 68.9 -86.4L68.9 -86.4'],
    '8': [81, 'M76.4 -30L76.4 -30Q76.4 -16.1 66.4 -7.2Q56.4 1.6 39.7 1.6Q23 1.6 13.4 -6.9Q3.8 -15.3 3.8 -29Q3.8 -42.8 17.6 -53.4L17.6 -53.4Q8 -61.8 8 -73.6Q8 -85.4 17.2 -93Q26.4 -100.7 40.8 -100.7Q55.1 -100.7 63.7 -93.5Q72.3 -86.4 72.2 -75.5Q72.2 -64.6 63.1 -55.8L63.1 -55.8Q68.9 -51.6 72.7 -44.8Q76.4 -38.1 76.4 -30M32 -31.3L32 -31.3Q32 -27.1 34.4 -24.6Q36.9 -22.2 40.6 -22.2Q44.3 -22.2 46.7 -24.6Q49 -27.1 49 -31.3L49 -31.3Q49 -38.9 39.2 -43.9L39.2 -43.9Q32 -39.5 32 -31.3M47.3 -71.4L47.3 -71.4Q47.3 -74.6 45.1 -76.7Q42.9 -78.8 40.2 -78.8L40.2 -78.8Q33 -78.8 32.7 -71.9L32.7 -71.9Q32.7 -65.5 42.5 -59.8L42.5 -59.8Q47.3 -65.2 47.3 -71.4'],
    '9': [80.3, 'M17.3 -24.7L17.3 -24.7Q28 -22.6 33.4 -22.6Q38.8 -22.6 43.1 -26Q47.4 -29.4 48.2 -36.6L48.2 -36.6Q41.1 -34.7 36.8 -34.7L36.8 -34.7Q21.9 -34.7 13.8 -43Q5.7 -51.3 5.7 -66.5Q5.7 -81.8 15 -91.3Q24.3 -100.9 40.5 -100.9Q56.7 -100.9 66 -89.5Q75.3 -78.1 75.3 -56L75.3 -56Q75.3 -28.3 65.4 -13.4Q55.5 1.4 36.1 1.4L36.1 1.4Q11.9 1.4 11.9 -6.7L11.9 -6.7Q11.9 -10.9 13.6 -17.8Q15.3 -24.7 17.3 -24.7M40.2 -75.3Q35.7 -75.3 33.2 -72.4Q30.7 -69.5 30.7 -64.9Q30.7 -60.4 33.6 -57.6Q36.5 -54.8 41.1 -54.8Q45.6 -54.8 48.4 -56.8L48.4 -56.8Q48.4 -66.6 46.6 -71Q44.7 -75.3 40.2 -75.3'],
    A: [93, 'M73.9 0.3L73.9 0.3Q61.5 0.3 60.5 -3.7L60.5 -3.7L55.8 -22L33.2 -22L29.1 -4.4Q28.3 0 15.5 0L15.5 0Q8.7 0 5.4 -0.8Q2.1 -1.6 2.1 -2L2.1 -2L27.3 -98.2Q27.3 -99.3 46.7 -99.3Q66.2 -99.3 66.2 -98.2L66.2 -98.2L90.8 -1.8Q90.8 -0.9 84.2 -0.3Q77.7 0.3 73.9 0.3M44.5 -69.5L36.8 -40.1L51.7 -40.1L45.3 -69.5L44.5 -69.5'],
    J: [65.6, 'M1.3 -12.8L1.3 -12.8Q1.3 -16.9 3.7 -22.4Q6.1 -27.8 8.9 -29.8L8.9 -29.8Q14.3 -25.9 19.9 -25.9L19.9 -25.9L24.3 -26.6Q32 -28.8 32.2 -38.8L32.2 -38.8L32.2 -75L20.9 -75Q18.5 -75 17.5 -81.1L17.5 -81.1Q17 -84.1 17 -87.2Q17 -90.3 17.5 -93.3L17.5 -93.3Q18.5 -99.4 20.9 -99.4L20.9 -99.4L54.7 -99.4Q57.5 -99.4 58.9 -97.8Q60.4 -96.2 60.4 -93.9L60.4 -93.9L60.4 -26.8Q60.4 -12.9 51.1 -5.7Q41.8 1.6 28.8 1.6Q15.8 1.6 8.5 -2.3Q1.3 -6.1 1.3 -12.8'],
    Q: [100.3, 'M4.3 -49.6L4.3 -49.6Q4.3 -74.9 17 -87.8Q29.7 -100.7 49.8 -100.7Q69.9 -100.7 82.2 -88Q94.6 -75.3 94.6 -49.6L94.6 -49.6Q94.6 -29.8 86.9 -17.8Q79.3 -5.7 65.9 -1.1L65.9 -1.1L81 9.2Q81.8 9.8 81.8 11.3Q81.8 12.8 78.6 16.9Q75.4 21 71 23.2Q66.5 25.4 64.2 25.4Q61.9 25.4 60.5 23.9L60.5 23.9L39.8 0.9Q23.9 -2.1 14.1 -15.1Q4.3 -28.1 4.3 -49.6M49.4 -73.4Q42.6 -73.4 38 -67.2Q33.4 -60.9 33.4 -49.6Q33.4 -38.4 37.8 -32.3Q42.2 -26.3 49.4 -26.3Q56.5 -26.3 61 -32.4Q65.5 -38.5 65.5 -49.9Q65.5 -61.2 60.9 -67.3Q56.3 -73.4 49.4 -73.4'],
    K: [88.1, 'M35.5 -36.2L35.5 -2Q35.5 0.1 22.2 0.1L22.2 0.1L14.2 -0.3Q7.1 -0.9 7.1 -2.3L7.1 -2.3L7.1 -97.6Q7.1 -100 21.3 -100Q35.5 -100 35.5 -97.6L35.5 -97.6L35.5 -61.2L52.8 -97.6Q53.8 -99.6 64.2 -99.6L64.2 -99.6Q83.1 -99.6 84.1 -96.3L84.1 -96.3Q84.1 -96 83.9 -95.7L83.9 -95.7L59.2 -51.1L87.9 -11.5Q87.9 -11.2 85.2 -9.1L85.2 -9.1Q78.7 -3.4 69.9 -0.1L69.9 -0.1Q67.2 0.9 64.5 0.9L64.5 0.9L61.1 0.6Q56.5 -0.6 54 -5.3L54 -5.3L37.8 -36.2L35.5 -36.2'],
    E: [70, 'M34.9 -59.9L53.3 -59.9Q56 -59.9 56 -50L56 -50Q56 -47 55.3 -43Q54.7 -38.9 53 -38.9L53 -38.9L34.9 -38.9L34.9 -24.7L61.1 -24.7Q63.5 -24.7 64.3 -18.5L64.3 -18.5Q64.8 -15.8 64.8 -12.7Q64.8 -9.7 63.9 -4.8Q63.1 0 61.1 0L61.1 0L12.5 0Q7.1 0 7.1 -4.4L7.1 -4.4L7.1 -95.7Q7.1 -99.4 10.4 -99.4L10.4 -99.4L61.2 -99.4Q64.2 -99.4 64.2 -86.9Q64.2 -74.3 61.2 -74.3L61.2 -74.3L34.9 -74.3L34.9 -59.9'],
    S: [75.9, 'M10.9 -34.9Q13.6 -32.7 20.2 -29.0Q26.9 -25.3 32.9 -25.3Q39.0 -25.3 39.0 -30.0Q39.0 -32.1 37.3 -33.8Q35.6 -35.4 31.0 -37.6Q26.4 -39.7 24.1 -40.9Q21.9 -42.1 18.1 -44.9Q14.3 -47.7 12.3 -50.7Q6.6 -58.9 6.6 -71.4Q6.6 -84.0 15.9 -92.6Q25.3 -101.3 40.4 -101.3Q50.7 -101.3 59.4 -99.1Q68.1 -96.9 68.4 -93.3Q68.4 -92.9 68.4 -92.4Q68.4 -87.4 65.3 -79.8Q62.1 -72.1 60.9 -71.3Q51.7 -76.0 44.5 -76.0Q37.3 -76.0 37.3 -70.9Q37.3 -67.7 42.6 -65.3Q43.7 -64.7 45.9 -63.7Q48.0 -62.7 50.8 -61.4Q53.6 -60.0 56.8 -57.9Q60.0 -55.9 63.7 -52.4Q71.3 -45.3 71.3 -33.6Q71.3 -18.3 62.9 -8.6Q54.4 1.1 36.9 1.4Q28.3 1.4 21.4 0.0Q14.4 -1.4 9.3 -5.6Q4.1 -9.7 4.1 -15.6Q4.1 -21.4 6.3 -27.2Q8.4 -33.0 10.9 -34.9Z'],
    L: [62.1, 'M5.7 -8.4V-97.3Q5.7 -100.3 20.2 -100.3Q34.7 -100.3 34.7 -97.3V-27.3H56.7Q59.3 -27.3 60.3 -20.6Q60.7 -17.3 60.7 -13.9Q60.7 -10.4 60.3 -6.9Q59.1 0.0 56.6 0.0H12.6Q9.4 0.0 7.6 -2.6Q5.7 -5.1 5.7 -8.4Z'],
    G: [88.7, 'M60.0 -29.9 60.3 -49.3Q60.3 -51.3 64.4 -51.9Q68.6 -52.6 71.3 -52.6L76.9 -52.1Q82.3 -51.3 82.3 -49.1L81.7 -4.4Q78.9 -2.4 70.2 -0.5Q61.6 1.4 50.4 1.4Q29.7 1.4 17.0 -12.0Q4.3 -25.4 4.3 -51.4Q4.3 -73.6 16.7 -87.4Q29.1 -101.3 51.1 -101.3Q61.1 -101.3 69.2 -99.4Q77.3 -97.4 80.3 -94.1Q80.4 -93.0 80.4 -89.9Q80.4 -86.7 78.3 -80.9Q76.1 -75.1 73.4 -72.3Q70.7 -69.4 69.5 -69.4Q68.3 -69.4 66.9 -70.5Q65.6 -71.6 61.6 -72.8Q57.6 -74.0 53.9 -74.0Q45.0 -74.0 39.5 -68.3Q34.0 -62.6 34.0 -50.6Q34.0 -38.6 39.6 -32.4Q45.3 -26.1 52.6 -26.1Q60.0 -26.1 60.0 -29.9Z'],
  };
  const TONE = { S: '#4d5570', H: '#d8474a', C: '#2f9377', D: '#e5902f' }; // empat warna supaya logo tidak tertukar
  const TEPI = { S: '#1b1a28', H: '#74131b', C: '#0b4132', D: '#7a430a' }; // outline angka dan logonya
  const garis = (t, tebal) => (t ? ` stroke="${t}" stroke-width="${tebal.toFixed(2)}" stroke-linejoin="round" paint-order="stroke"` : '');
  const SHAPE = {
    S: 'M16 1.500C12.500 8.500 2.500 13 2.500 20.300a6.900 6.900 0 0 0 11.600 5C13.700 27.600 12.300 29.300 10 30.500h12c-2.300-1.200-3.700-2.900-4.100-5.200a6.900 6.900 0 0 0 11.600-5C29.500 13 19.500 8.500 16 1.500z',
    H: 'M16 30C9.500 23.500 1.500 18 1.500 10.300A7.800 7.800 0 0 1 16 6.900a7.800 7.800 0 0 1 14.500 3.400C30.500 18 22.500 23.500 16 30z',
    C: 'M16 1.500a7 7 0 0 0-5.900 10.800A7.100 7.100 0 1 0 14 24.100C13.700 27 12.300 29.300 10 30.500h12c-2.300-1.200-3.700-3.500-4-6.400a7.100 7.100 0 1 0 3.900-11.800A7 7 0 0 0 16 1.500z',
    D: 'M16 .8C19.800 7.800 23.700 12.300 28 16c-4.300 3.700-8.200 8.200-12 15.200C12.200 24.200 8.300 19.700 4 16 8.300 12.300 12.200 7.800 16 .8z',
  };
  const pip = (s, x, y, size, fill, flip, tepi) => `<path d="${SHAPE[s]}" fill="${fill}"${garis(tepi, 6.4 * 32 / size)} transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${size / 32}) translate(-16 -16)"/>`;

  /* ---------- kartu, bidang gambar 200 x 284 ---------- */
  function rankAt(r, x, y, h, fill, tepi) { // teks rata tengah di x, tinggi huruf h, alas di y
    const w = [...r].reduce((t, c) => t + GLYPH[c][0], 0), k = h / 100, sx = r === '10' ? .74 : 1; let at = -w / 2;
    return `<g fill="${fill}"${garis(tepi, 7 / k)} transform="translate(${x} ${y}) scale(${k * sx} ${k})">${[...r].map(c => { const p = `<path transform="translate(${at} 0)" d="${GLYPH[c][1]}"/>`; at += GLYPH[c][0]; return p; }).join('')}</g>`;
  }
  const corner = (r, s, t) => rankAt(r, 34, 65, 47, t, TEPI[s]) + pip(s, 34, 93, 32, t, false, TEPI[s]);
  const ROW = { 2: [[100, 66], [100, 218]], 3: [[100, 62], [100, 142], [100, 222]], 4: [[74, 62], [126, 62], [74, 222], [126, 222]] };
  ROW[5] = [...ROW[4], [100, 142]]; ROW[6] = [...ROW[4], [74, 142], [126, 142]]; ROW[7] = [...ROW[6], [100, 102]]; ROW[8] = [...ROW[7], [100, 182]];
  ROW[9] = [...[75, 125].flatMap(x => [62, 115, 169, 222].map(y => [x, y])), [100, 142]]; ROW[10] = [...ROW[9].slice(0, 8), [100, 88], [100, 196]];

  const SEAL = {
    2: '<path d="M-9 1h13v10H-9z" fill="#fff"/><path d="M-6-4H7V7" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M1-13l6 6H3v5h-4v-5h-4z" fill="#f8c451" transform="translate(-1 1)"/>',
    3: '<path d="M-13-5c5-3 9-2 13 0 4-2 8-3 13 0 1 9-3 13-7 13-3 0-4-3-6-3s-3 3-6 3c-4 0-8-4-7-13z" fill="#fff"/><path d="M-9-1q4-3 6.500 1-3 3-6.500-1zM9-1q-4-3-6.500 1 3 3 6.500-1z" fill="#46342b"/>',
    A: '<path d="M-14 0Q0-15 14 0 0 15-14 0z" fill="#fff"/><circle r="5.600" fill="#46342b"/><circle cx="-1.800" cy="-1.800" r="1.800" fill="#fff"/>',
  };
  const seal = (k, x, y, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})"><path d="${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832, r = i % 2 ? 22 : 25; return (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }).join('')}z" fill="#d19438"/><circle r="21" fill="#f8c451"/><path d="M-21 0a21 21 0 0 1 42 0z" fill="#fee29f"/><circle r="17.500" fill="#46342b"/>${SEAL[k]}</g>`;

  const PANEL = 'M78 14H172a14 14 0 0 1 14 14V256a14 14 0 0 1-14 14H28a14 14 0 0 1-14-14V130a12 12 0 0 1 12-12H54a12 12 0 0 0 12-12V26a12 12 0 0 1 12-12z';
  const LOOK = { // panel, baju, baju gelap, kulit, kulit gelap
    S: ['#3f4858', '#bc6449', '#96452f', '#c98a55', '#a66a3a'], H: ['#af4d43', '#316d7a', '#18505c', '#e2ae78', '#c0854e'],
    C: ['#367865', '#e8b45e', '#c58b41', '#b57a48', '#8f5a30'], D: ['#dda658', '#874131', '#672b1e', '#d9a066', '#b67a42'],
  };
  const GOLD = '#f1c86c', GOLD2 = '#ca9246', HAIR = '#1b1310';
  function court(r, s) {
    const [bg, cloth, cloth2, skin, skin2] = LOOK[s], id = r + s, cx = 116;
    const rays = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832; return `M${cx} 142L${(cx + 230 * Math.cos(a)).toFixed(0)} ${(142 + 230 * Math.sin(a)).toFixed(0)}L${(cx + 230 * Math.cos(a + .22)).toFixed(0)} ${(142 + 230 * Math.sin(a + .22)).toFixed(0)}z`; }).join('');
    const neck = `<path d="M99 176h34v40q-17 18-34 0z" fill="${skin}"/><path d="M99 188q17 16 34 2v14q-17 14-34 0z" fill="${skin2}"/>`;
    const ears = `<ellipse cx="78" cy="146" rx="8" ry="12" fill="${skin}"/><ellipse cx="154" cy="146" rx="8" ry="12" fill="${skin2}"/>`;
    const head = `<path d="M80 134C80 104 94 92 116 92s36 12 36 42c0 34-16 58-36 58S80 168 80 134z" fill="${skin}"/><path d="M129 94c15 5 23 17 23 40 0 34-16 58-36 58 19-13 28-34 27-58 0-18-5-31-14-40z" fill="${skin2}" opacity=".75"/>`;
    const eye = (x, lash) => `<ellipse cx="${x}" cy="141" rx="4.600" ry="5.600" fill="${HAIR}"/><circle cx="${x - 1.500}" cy="139" r="1.700" fill="#fff"/>${lash || ''}`;
    const nose = `<path d="M115 143q-6 14-1 17 6 2 9-2" fill="none" stroke="${skin2}" stroke-width="3.600" stroke-linecap="round"/>`;
    let fig;
    if (r === 'K') {
      const crown = `<path d="M78 124C70 118 58 124 62 138c2 8 12 8 12 0 6 4 10-4 8-10z" fill="${GOLD}"/><path d="M154 124c8-6 20 0 16 14-2 8-12 8-12 0-6 4-10-4-8-10z" fill="${GOLD2}"/>
        <path d="M80 112C80 84 92 78 98 62c4-10 10-16 18-26 8 10 14 16 18 26 6 16 18 22 18 50z" fill="${GOLD}"/><path d="M116 36c8 10 14 16 18 26 6 16 18 22 18 50h-18c2-26-4-50-18-76z" fill="${GOLD2}"/>
        <path d="M91 82q25-10 50 0M99 62q17-7 34 0" fill="none" stroke="#fff3b8" stroke-width="4" stroke-linecap="round"/><circle cx="116" cy="33" r="7" fill="${GOLD}"/><circle cx="116" cy="33" r="3" fill="#c3393b"/>
        <path d="M76 116q40-22 80 0l-2 14q-38-18-76 0z" fill="${GOLD}"/><path d="M76 116q40-22 80 0l-1 5q-39-20-78 0z" fill="#fff3b8"/><ellipse cx="116" cy="112" rx="8" ry="9" fill="#c3393b"/><ellipse cx="113.500" cy="109" rx="2.500" ry="3" fill="#fff" opacity=".8"/><circle cx="96" cy="115" r="3.600" fill="${bg}"/><circle cx="136" cy="115" r="3.600" fill="${bg}"/>`;
      fig = `<path d="M10 290C12 240 48 222 98 210l18 20 18-20c44 10 62 32 64 80z" fill="${cloth}"/><path d="M134 210c44 10 62 32 64 80h-44c4-34 0-62-20-80z" fill="${cloth2}"/>
        ${neck}<path d="M86 210q30 44 60 0l14 5q-44 66-88 0z" fill="${GOLD}"/><path d="M146 210l14 5q-18 28-44 32l-1-15q18-2 31-22z" fill="${GOLD2}"/><circle cx="116" cy="240" r="6" fill="#c3393b"/><circle cx="96" cy="230" r="3.500" fill="${bg}"/><circle cx="136" cy="230" r="3.500" fill="${bg}"/>
        ${ears}${head}${eye(101)}${eye(131)}<path d="M91 128q10-8 20-1M121 127q10-7 20 1" fill="none" stroke="${HAIR}" stroke-width="5.500" stroke-linecap="round"/>${nose}
        <path d="M116 168c-9-8-20 0-34-9 2 18 24 24 34 14 10 10 32 4 34-14-14 9-25 1-34 9z" fill="${HAIR}"/>${s === 'S' || s === 'C' ? `<path d="M108 182q8 5 16 0l-8 20z" fill="${HAIR}"/>` : `<path d="M109 181q7 4 14 0" fill="none" stroke="#8c2a1c" stroke-width="3.500" stroke-linecap="round"/>`}${crown}`;
    } else if (r === 'Q') {
      const pins = [-34, -17, 0, 17, 34].map(a => { const x = cx + 70 * Math.sin(a / 57.3), y = 112 - 72 * Math.cos(a / 57.3); return `<path d="M${cx} 100L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${GOLD2}" stroke-width="3"/>${[0, 72, 144, 216, 288].map(b => `<circle cx="${(x + 5.500 * Math.sin(b / 57.3)).toFixed(1)}" cy="${(y - 5.500 * Math.cos(b / 57.3)).toFixed(1)}" r="4.400" fill="${GOLD}"/>`).join('')}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.200" fill="#c3393b"/>`; }).join('');
      fig = `${pins}<ellipse cx="116" cy="112" rx="52" ry="44" fill="${HAIR}"/><path d="M80 90q14-16 34-16" fill="none" stroke="#5b4238" stroke-width="5" stroke-linecap="round"/>
        <path d="M10 290C12 244 50 224 98 212l18 34 18-34c44 12 62 34 64 78z" fill="${cloth}"/><path d="M134 212c44 12 62 34 64 78h-44c2-34-2-60-20-78z" fill="${cloth2}"/><path d="M99 206h34l5 8-22 40-22-40z" fill="${skin}"/>
        <path d="M94 212l22 42 22-42" fill="none" stroke="${GOLD}" stroke-width="5" stroke-linejoin="round"/>${neck}<path d="M98 208q18 18 36 0M96 217q20 22 40 0" fill="none" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/>
        ${head}<path d="M79 138C78 104 92 90 116 90s38 14 37 48c-2-12-7-17-12-15-3-8-8-10-12-5-3-6-8-10-13 6-5-16-10-12-13-6-4-5-9-3-12 5-5-2-10 3-12 15z" fill="${HAIR}" stroke="${GOLD}" stroke-width="2.200"/>
        ${eye(100, `<path d="M90 141q8-10 19-3" fill="none" stroke="${HAIR}" stroke-width="4" stroke-linecap="round"/>`)}${eye(132, `<path d="M142 141q-8-10-19-3" fill="none" stroke="${HAIR}" stroke-width="4" stroke-linecap="round"/>`)}${nose}
        <circle cx="91" cy="158" r="7" fill="#e2503c" opacity=".35"/><circle cx="141" cy="158" r="7" fill="#e2503c" opacity=".35"/><path d="M105 171q6-6 11-2 5-4 11 2-11 12-22 0z" fill="#c3393b"/><path d="M107 171q9 3 18 0" stroke="#822b2e" stroke-width="1.800" fill="none"/>
        <circle cx="80" cy="162" r="5" fill="${GOLD}"/><path d="M80 166l5 13H75z" fill="${GOLD}"/><circle cx="152" cy="162" r="5" fill="${GOLD2}"/><path d="M152 166l5 13h-10z" fill="${GOLD2}"/>`;
    } else {
      const petals = [0, 72, 144, 216, 288].map(b => `<ellipse cx="0" cy="-8" rx="6" ry="8.500" fill="${s === 'H' || s === 'S' ? '#fff' : '#ce5249'}" transform="rotate(${b})"/>`).join('');
      fig = `<path d="M10 290C12 244 48 224 98 212q18 12 36 0c44 12 62 32 64 78z" fill="${cloth}"/><g stroke="${cloth2}" stroke-width="5" opacity=".9">${[30, 46, 62, 78, 94, 110, 126, 142, 158, 174].map(x => `<path d="M${x} ${x < 60 ? 236 : 214}V290"/>`).join('')}</g><path d="M134 212c44 12 62 32 64 78h-40c2-34-4-60-24-78z" fill="#000" opacity=".16"/>
        ${neck}<path d="M94 206q22 20 44 0l4 12q-26 22-52 0z" fill="${GOLD}"/><path d="M116 226v60" stroke="${GOLD}" stroke-width="5"/>${ears}${head}
        ${eye(101)}${eye(131)}<path d="M92 128q9-6 18 0M122 128q9-6 18 0" fill="none" stroke="${HAIR}" stroke-width="4.500" stroke-linecap="round"/>${nose}<path d="M101 168q15 7 30 0-3 14-15 14t-15-14z" fill="#822b2e"/><path d="M103 169q13 5 26 0l-2 5q-11 3-22 0z" fill="#fff"/>
        <path d="M134 74l16-30 4 26 22-12-14 34z" fill="${cloth}"/><path d="M154 70l22-12-14 34-12-10z" fill="${cloth2}"/>
        <path d="M77 128C72 84 92 66 116 66s46 16 40 62c-10-16-24-20-40-8-16-12-29-8-39 8z" fill="${cloth}"/><path d="M130 68c20 6 30 24 26 60-7-11-16-16-26-15 6-14 6-30 0-45z" fill="${cloth2}"/><path d="M78 124c10-14 23-17 38-5 15-12 29-9 39 5" fill="none" stroke="${GOLD}" stroke-width="5"/>
        <g fill="${GOLD}"><circle cx="94" cy="92" r="4"/><circle cx="110" cy="82" r="4"/><circle cx="112" cy="101" r="4"/><circle cx="130" cy="88" r="4"/><circle cx="142" cy="103" r="4"/></g><g transform="translate(78 134)">${petals}<circle r="4" fill="${GOLD}"/></g>`;
    }
    const mirror = s === 'C' || s === 'D' ? ` transform="translate(${2 * cx} 0) scale(-1 1)"` : '';
    return `<clipPath id="p${id}"><path d="${PANEL}"/></clipPath><g clip-path="url(#p${id})"><path d="${PANEL}" fill="${bg}"/><path d="${rays}" fill="#fff" opacity=".11"/><g${mirror}>${fig}</g><path d="M14 236h172v40H14z" fill="#000" opacity=".12"/></g><path d="${PANEL}" fill="none" stroke="${GOLD}" stroke-width="4"/>`;
  }

  const kawung = (id, size, fill) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><g fill="${fill}" transform="scale(${size / 40})">${[[10, 10, -45], [30, 10, 45], [10, 30, 45], [30, 30, -45]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="4.600" ry="11" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="20" cy="20" r="2"/><circle r="2"/><circle cx="40" r="2"/><circle cy="40" r="2"/><circle cx="40" cy="40" r="2"/></g></pattern>`;
  const segel = r => (tema.skill.includes(r) ? seal(r, 34, 246) : ''); // tanda skill di pojok kartu 2, 3, dan As: hilang kalau host mematikan skillnya
  function face(c) {
    if (c === 'blank') return '';
    if (c === 'back' && punggung.i === 4) { const P = '#f5f0f1', M = '#d8183f', K = '#151519', bintang = (r, f, d = 0) => `<path fill="${f}" d="M${Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10, q = i % 2 ? r * .7 : r * (1 + .12 * Math.sin(i * 2.9)); return (100 + d + Math.sin(a) * q).toFixed(1) + ' ' + (142 + d - Math.cos(a) * q).toFixed(1); }).join('L')}z"/>`; // kolase: dua sobekan miring, titik cetak, dan bintang kertas
      return `<defs><clipPath id="kk"><rect x="10" y="10" width="180" height="264" rx="10"/></clipPath></defs><g clip-path="url(#kk)"><path fill="${K}" d="M0 0h200v284H0z"/><path fill="${P}" d="M0 96L60 78 118 92 200 50V0H0z"/><path fill="${M}" d="M0 86L58 68 116 82 200 40V0H0z"/><path fill="${P}" d="M200 188L140 206 82 192 0 234v50h200z"/><path fill="${M}" d="M200 198L142 216 84 202 0 244v40h200z"/><g fill="${K}">${Array.from({ length: 54 }, (_, i) => { const u = i % 9, v = Math.floor(i / 9), r = 4.6 - v * .75; return `<circle cx="${16 + u * 21 + (v % 2) * 10}" cy="${18 + v * 11}" r="${r.toFixed(1)}"/><circle cx="${184 - u * 21 - (v % 2) * 10}" cy="${266 - v * 11}" r="${r.toFixed(1)}"/>`; }).join('')}</g></g>${bintang(66, K, 4)}${bintang(64, P)}${bintang(50, M)}${pip('S', 100, 141, 50, P, false, K)}`; }
    if (c === 'back') { const [a, b] = PUNGGUNG[punggung.i]; return `${kawung('kw', 36, b)}<rect x="10" y="10" width="180" height="264" rx="12" fill="${a}"/><rect x="18" y="18" width="164" height="248" rx="7" fill="url(#kw)"/><rect x="18" y="18" width="164" height="248" rx="7" fill="none" stroke="${b}" stroke-width="4"/>
      <circle cx="100" cy="142" r="46" fill="${a}"/><circle cx="100" cy="142" r="42" fill="${MADU}"/><circle cx="100" cy="142" r="36" fill="${a}"/>${pip('S', 100, 141, 44, MADU)}`; }
    const r = c.slice(0, -1), s = c.slice(-1), t = TONE[s];
    if ('JQK'.includes(r)) return court(r, s) + corner(r, s, t);
    const ends = corner(r, s, t) + `<g transform="rotate(180 100 142)">${corner(r, s, t)}</g>`;
    if (r === 'A') return ends + pip(s, 104, 148, 108, t, false, TEPI[s]) + `<g fill="#fff" opacity=".92" transform="translate(104 ${s === 'H' ? 140 : s === 'S' ? 157 : s === 'C' ? 150 : 148}) scale(.9)">${[45, 135, 225, 315].map(a => `<ellipse cy="-13" rx="5.500" ry="12" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="${GOLD}"/></g>` + segel('A');
    return ends + ROW[r].map(([x, y]) => pip(s, x, y, +r < 4 ? 46 : +r < 7 ? 39 : +r < 9 ? 34 : 30, t, y > 142, TEPI[s])).join('') + (r === '2' || r === '3' ? segel(r) : '');
  }
  const cardSVG = c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 284" width="200" height="284"><rect x=".5" y=".5" width="199" height="283" rx="17" fill="#fffdf8" stroke="#d5ccc4"/>${face(c)}</svg>`;
  // punggung kartu mengikuti latar: dasar dan coraknya
  const MADU = '#f8c451', PUNGGUNG = [['#7f3626', '#c37f60'], ['#412d7e', '#8271c2'], ['#134c72', '#5795b5'], ['#1c4f32', '#65946a'], ['#151519', '#d8183f']]; function punggung(i) { punggung.i = i; delete urls.back; } punggung.i = 0;
  const urls = {}, sideURL = () => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 284 200" width="284" height="200"><rect width="284" height="200" rx="17" fill="#fffdf8"/><g transform="translate(284 0) rotate(90)">${face('back')}</g></svg>`); // punggung kartu rebah untuk pemain kiri dan kanan
  const uri = svg => 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'");
  const cardURL = c => urls[c + (/^[23A][SHCD]$/.test(c) ? tema.skill : '')] ||= uri(cardSVG(c));

  /* ---------- tema kartu: 0 gambar sendiri, 1 kartu klasik (klasik.webp, dirakit alat/klasik.py) ---------- */
  const KARTU = ['Selogo', 'Klasik'], tema = { i: 0, skill: '23A' }, VER = root.SELOGO_SERVER ? '?v=' + root.SELOGO_SERVER : '', KLASIK = 'klasik.webp' + VER, BARIS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const petak = c => (c === 'back' ? [[1, 0, 0, 1, 1][punggung.i], 4] : [BARIS.indexOf(c.slice(0, -1)), 'SHCD'.indexOf(c.slice(-1))]); // kolom dan baris; punggungnya biru atau merah, ikut latar
  // Tanpa server sendiri (claude.ai) halaman berjalan di kotak tertutup, dan gambar dari berkas ditolak WebGL. Di sana isinya datang lewat klasik.js.
  const isi = () => (root.SELOGO_SERVER ? Promise.resolve(KLASIK) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'klasik.js'; s.onload = () => ok(root.BK.klasik); s.onerror = no; document.head.append(s); }));
  let lembar = null; const muat = () => lembar ||= isi().then(src => new Promise((ok, no) => { const im = new Image(); im.onload = () => im.decode().then(() => ok(im), () => ok(im)); im.onerror = no; im.src = src; })).catch(() => { lembar = null; throw Error('klasik'); });
  const tandaURL = r => urls['tanda' + r] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-25 -25 50 50" width="100" height="100">${seal(r, 0, 0)}</svg>`), bertanda = c => (/^[23A][SHCD]$/.test(c) && tema.skill.includes(c[0]) ? c[0] : '');
  // Satu aturan CSS per kartu, supaya gambarnya tidak ditulis berulang di halaman.
  const cssKartu = c => { if (!tema.i) return `.k-${c}{background-image:url("${cardURL(c)}")}`; const [k, b] = petak(c), t = bertanda(c); return `.k-${c}{background:${t ? `url("${tandaURL(t)}") 6% 94.4%/25% auto no-repeat,` : ''}#fff url("${KLASIK}") ${(k / 12 * 100).toFixed(3)}% ${b * 25}%/1300% 500%}`; };
  const buka = async src => { const im = new Image(); im.src = src; try { await im.decode(); } catch { await new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 800); }); } return im; };
  async function gambar(c) { // untuk kanvas: hasilnya fungsi yang menggambar kartu itu seukuran 200 x 284
    const im = tema.i && c !== 'blank' ? await muat().catch(() => null) : null; if (!im) { const q = await buka(cardURL(c)); return (g, x, y) => g.drawImage(q, x, y, 200, 284); }
    const [k, b] = petak(c), t = bertanda(c), q = t && await buka(tandaURL(t)); return (g, x, y) => { g.fillStyle = '#fff'; g.fillRect(x, y, 200, 284); g.drawImage(im, k * 300, b * 426, 300, 426, x, y, 200, 284); if (q) g.drawImage(q, x + 9, y + 221, 50, 50); };
  }
  async function sisi() { // punggung rebah untuk pemain kiri dan kanan di meja 2D
    if (!tema.i) return sideURL(); const im = await muat(), [k, b] = petak('back'), v = document.createElement('canvas'), g = v.getContext('2d'); v.width = 142; v.height = 100; g.translate(142, 0); g.rotate(Math.PI / 2); g.drawImage(im, k * 300, b * 426, 300, 426, 0, 0, 100, 142); return v.toDataURL('image/webp', .9);
  }

  /* ---------- barang yang bisa dilempar, dan tangan bertepuk ---------- */
  const BARANG = [['Donat', '<circle cx="32" cy="32" r="19" fill="none" stroke="#e9a05c" stroke-width="19"/><path d="M32 6c15 0 26 11 26 26 0 5-4 3-6 7s1 8-4 11-6-1-10 2-7 5-13 4-4-5-9-7-9-1-10-7 2-6 0-11C4 17 17 6 32 6z" fill="#f3a7b4"/><circle cx="32" cy="32" r="9.500" fill="#b8703a"/><g stroke-width="3.400" stroke-linecap="round"><path stroke="#fff" d="M18 21l3-3M47 41l3 2"/><path stroke="#f8c451" d="M33 13l4 1M16 38l1 4"/><path stroke="#2f7fd1" d="M47 23l1 4M34 49l4-1"/></g>'],
    ['Sandal', '<g transform="rotate(28 32 32)"><path d="M32 3c10 0 15 8 14 19-1 8-3 12-2 20 1 11-3 19-12 19s-13-8-12-19c1-8-1-12-2-20C17 11 22 3 32 3z" fill="#2f7fd1"/><path d="M32 7c7 0 11 6 10 15-1 8-3 12-2 20 1 9-2 15-8 15s-9-6-8-15c1-8-1-12-2-20-1-9 3-15 10-15z" fill="#fff6e6"/><path d="M32 15Q22 24 20 38M32 15q10 9 12 23" fill="none" stroke="#2f7fd1" stroke-width="5.500" stroke-linecap="round"/></g>'],
    ['Bunga', '<path d="M32 30q3 16-2 32" fill="none" stroke="#4f8553" stroke-width="5" stroke-linecap="round"/><path d="M32 52q10-11 19-6-6 10-19 6z" fill="#5c996d"/>' + [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="32" cy="12" rx="8" ry="10.500" fill="#f58aa6" transform="rotate(${a} 32 24)"/>`).join('') + '<circle cx="32" cy="24" r="7.500" fill="#f8c451"/>']];
  const barang = i => `<svg viewBox="0 0 64 64" aria-hidden="true">${BARANG[i][1]}</svg>`, telapak = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 58c-8-2-12-9-11-18l3-19c1-5 7-4 7 1l-1 9 5-21c1-5 8-4 7 1l-3 19 5-16c2-5 8-3 7 2l-5 21c3-4 9-1 7 3-4 10-10 21-21 17z" fill="#f4cfb2" stroke="#8a5a3c" stroke-width="3" stroke-linejoin="round"/></svg>';

  /* ---------- logo ---------- */
  // Huruf: [bentuk, x, putaran, y]. Kedua huruf O diganti keping waru: logonya sama, persis tujuan mainnya.
  const HURUF = [['S', 30, -7, 6], ['E', 103, 5, -4], ['L', 171.5, -4, 4], ['G', 335, -5, 5]], KEPING = [288, 473], TUMPUL = 'stroke-linejoin="round"';
  const satu = ([c, x, a, y], f) => `<path transform="translate(${x} ${y + 142}) rotate(${a} ${GLYPH[c][0] / 2} -50)" d="${GLYPH[c][1]}" ${f}/>`, bulat = (x, f) => `<circle cx="${x}" cy="86" r="51" ${f}/>`;
  const koin = x => `<circle cx="${x}" cy="91" r="51" style="fill:var(--logo1,#6b2f20)"/><circle cx="${x}" cy="86" r="51" style="fill:var(--logo3,#a94e36)"/><g fill="#fff">${Array.from({ length: 8 }, (_, i) => `<path d="M${x - 7} 35h14l-2 15h-10z" transform="rotate(${i * 45} ${x} 86)"/>`).join('')}</g><circle cx="${x}" cy="86" r="35" fill="#fff"/><circle cx="${x}" cy="86" r="31" fill="none" style="stroke:var(--logo3,#a94e36)" stroke-width="2.5"/>${pip('S', x, 85, 44, TONE.S)}`;
  const LAPIS = [['var(--logo2,#4b1f15)', 30, 12], ['var(--logo1,#6b2f20)', 30, 0], ['#fff', 13, 0]]; // alas gelap, alas berwarna, tepi putih
  // Logo yang terpisah per huruf untuk intro: tiap huruf punya tiga alas dan satu muka, masing-masing SVG sendiri supaya bisa bergerak tanpa menggambar ulang. Gradasinya meminjam logo utama di beranda.
  function hurufLogo() {
    const urut = [HURUF[0], HURUF[1], HURUF[2], KEPING[0], HURUF[3], KEPING[1]];
    return urut.map(h => {
      const O = typeof h === 'number', w = O ? 102 : GLYPH[h[0]][0], x = (O ? h - 51 : h[1]) - 26, W = w + 52, svg = isi => `<svg viewBox="${x} 0 ${W} 196" style="left:${((x - 2) / 5.48).toFixed(3)}%;width:${(W / 5.48).toFixed(3)}%">${isi}</svg>`, bentuk = f => (O ? bulat(h, f) : satu(h, f));
      return { O, tengah: (x + W / 2 - 2) / 548, alas: LAPIS.map(([c, t, y]) => svg(`<g transform="translate(0 ${y})" style="fill:${c};stroke:${c}" stroke-width="${t}" ${TUMPUL}>${bentuk('')}</g>`)), muka: svg(O ? koin(h) : `<g transform="translate(0 5)" style="fill:var(--huruf4,#ba7331)">${satu(h, '')}</g><g fill="url(#lg)">${satu(h, '')}</g><g clip-path="url(#lk)"><path d="M0 0H556V74Q420 100 278 84T0 96z" fill="#fff" opacity=".34"/></g>`), kilat: svg(bentuk('fill="#fff"')) };
    });
  }
  function logo() {
    const at = f => HURUF.map(h => satu(h, f)).join(''), semua = at('') + KEPING.map(x => bulat(x, '')).join('');
    return `<svg class="logo" viewBox="2 0 548 196" role="img" aria-label="SELOGO"><defs><linearGradient id="lg" x2="0" y2="1"><stop offset="0" style="stop-color:var(--huruf1,#fce7a6)"/><stop offset=".5" style="stop-color:var(--huruf2,#f8c451)"/><stop offset="1" style="stop-color:var(--huruf3,#eb9e41)"/></linearGradient><clipPath id="lk">${at('')}</clipPath></defs>
      ${LAPIS.map(([c, t, y]) => `<g transform="translate(0 ${y})" style="fill:${c};stroke:${c}" stroke-width="${t}" ${TUMPUL}>${semua}</g>`).join('')}
      <g transform="translate(0 5)" style="fill:var(--huruf4,#ba7331)">${at('')}</g><g fill="url(#lg)">${at('')}</g><g clip-path="url(#lk)"><path d="M0 0H556V74Q420 100 278 84T0 96z" fill="#fff" opacity=".34"/></g>
      ${KEPING.map(koin).join('')}</svg>`;
  }

  /* ---------- avatar: nama dan warna latarnya (terang dan pekatnya seragam). Nomornya sama dengan CAST di tokoh.js dan wajah-N.webp ---------- */
  const FOLK = [['Nadin', '#d1d6fe'], ['Kirana', '#f4e7ab'], ['Bagas', '#e4cff8'], ['Luna', '#fad8ac'], ['Raka', '#bbe5c8'], ['Dito', '#b2e1fa'], ['Kiki', '#fccdb9'], ['Tama', '#f7cae2']];

  /* ---------- latar: urutannya sama dengan SUASANA di world.js dan [data-latar] di style.css ---------- */
  const LATAR = ['Senja', 'Malam', 'Pantai', 'Sawah', 'Kolase'], bulatan = [
    '<path fill="#f4c6aa" d="M0 0h64v64H0z"/><path fill="#fae4ca" d="M0 30h64v34H0z"/><circle cx="34" cy="27" r="12" fill="#fff8e4"/><path fill="#d6917a" d="M0 40q9-16 20-2 14-14 24 0 9-10 20-2v28H0z"/><path fill="#e9af91" d="M0 46h64v18H0z"/>',
    '<path fill="#1d1349" d="M0 0h64v64H0z"/><path fill="#413177" d="M0 34h64v30H0z"/><circle cx="42" cy="19" r="10" fill="#fff0bd"/><g fill="#fff"><circle cx="13" cy="13" r="1.6"/><circle cx="24" cy="23" r="1.2"/><circle cx="8" cy="27" r="1.2"/><circle cx="57" cy="32" r="1.3"/></g><path d="M0 34q32 18 64 0" fill="none" stroke="#1e1447" stroke-width="2"/><g><circle cx="11" cy="40" r="4" fill="#f8c451"/><circle cx="25" cy="44" r="4" fill="#f9eac6"/><circle cx="39" cy="44" r="4" fill="#f1af64"/><circle cx="53" cy="40" r="4" fill="#f9da98"/></g><path fill="#2d2462" d="M0 50h64v14H0z"/>',
    '<path fill="#a2d6f0" d="M0 0h64v64H0z"/><circle cx="46" cy="16" r="9" fill="#fffbe0"/><path fill="#5099bc" d="M0 31h64v18H0z"/><path fill="#efdebb" d="M0 46q16-7 32 0t32 0v18H0z"/><path fill="none" stroke="#fff" stroke-width="3" d="M0 44q16-7 32 0t32 0"/><path fill="none" stroke="#9b785b" stroke-width="4" d="M15 52q-1-16 5-26"/><path fill="#428a6f" d="M20 26q-14-9-18 3 9-4 18-1-6 5-6 12 5-7 9-9 8 1 11 8 1-10-8-13 5-5 11-3-8-8-17 3z"/>',
    '<path fill="#c0e5d3" d="M0 0h64v64H0z"/><circle cx="16" cy="18" r="8" fill="#fffbd2"/><path fill="#87b7a1" d="M14 44L38 11q3 3 6 0l20 28v10H14z"/><path fill="#f4fff2" d="M33 18l5-7q3 3 6 0l5 7-4 1-4 3-4-3z"/><path fill="#a4c88a" d="M0 38q20-10 64-1v27H0z"/><path fill="#77a86c" d="M0 45q26-9 64 0v19H0z"/><path fill="#4f8553" d="M0 53q30-8 64 0v11H0z"/>',
    '<path fill="#d8183f" d="M0 0h64v64H0z"/><path fill="#a80e2b" d="M32 32L0 8V0h10zM32 32L26 0h14zM32 32L64 4v16zM32 32l32 8v16zM32 32l14 32H30zM32 32L0 60V44z"/><path fill="#151519" d="M34 8l5 13 14-5-5 14 12 6-13 5 4 14-13-7-8 11-4-13-14 3 7-12-12-8 14-3-2-14 11 8z"/><path fill="#f5f0f1" d="M32 5l5 13 14-5-5 14 12 6-13 5 4 14-13-7-8 11-4-13-14 3 7-12L5 26l14-3-2-14 11 8z"/><path fill="#151519" d="M32 18c-3 6-11 9-11 15a5.500 5.500 0 0 0 9 4c0 3-1 4-3 5h10c-2-1-3-2-3-5a5.500 5.500 0 0 0 9-4c0-6-8-9-11-15z"/>',
  ], latar = i => `<svg viewBox="0 0 64 64" aria-hidden="true">${bulatan[i]}</svg>`;

  root.BK = Object.assign(root.BK || {}, { art: { TONE, SHAPE, GLYPH, cardSVG, cardURL, sideURL, KARTU, BARANG, barang, telapak, tema, muat, cssKartu, gambar, sisi, VER, logo, hurufLogo, FOLK, LATAR, latar, punggung, uri, seal: (k, z = 60) => `<svg viewBox="-26 -26 52 52" width="${z}" height="${z}" aria-hidden="true">${seal(k, 0, 0)}</svg>` } });
})(self);
