// Bot serakah untuk melihat keseimbangan: seberapa sering target tercapai dan berapa giliran per sesi.
const B = require('../engine.js');
const merit = (h, m) => { const t = B.score(h).total; return m === 31 && t > 31 ? -1000 - t : t; };
const bestDrop = (h, m) => h.map(c => [c, merit(h.filter(x => x !== c), m)]).sort((a, b) => b[1] - a[1])[0];
const G = +process.argv[2] || 700;
for (const mode of [41, 31]) for (const n of [2, 3, 4]) {
  let hit = 0, turns = 0, tot = 0, bust = 0, lead = 0;
  for (let g = 0; g < G; g++) {
    let s = B.create({ mode, sessions: 1, players: Array.from({ length: n }, (_, i) => ({ id: i, name: 'P' + i, seat: i })) }); const st = s.turn;
    while (s.phase !== 'over') {
      const p = s.actor, h = s.hands[p], top = s.open.at(-1); let a;
      const gain = c => bestDrop([...h, c], mode)[1];
      if (s.phase === 'draw') { turns++; a = { t: B.takeable(top) && gain(top) > merit(h, mode) + 3 ? 'open' : 'stock' }; }
      else if (s.phase === 'discard') a = { t: 'discard', c: bestDrop(h, mode)[0] };
      else if (s.phase === 'two') a = { t: 'take', c: s.open.filter(B.takeable).sort((x, y) => gain(y) - gain(x))[0] };
      else if (s.phase === 'ace') a = { t: 'drop', c: h.filter(B.isAce).sort((x, y) => merit(h.filter(c => c !== y), mode) - merit(h.filter(c => c !== x), mode))[0] };
      else if (s.phase === 'target') a = { t: 'target', to: (p + 1 + g % (n - 1)) % n };
      else if (s.phase === 'pick') { const H = s.hands[s.ctx.to]; a = { t: 'pick', i: s.ctx.k === 'A' ? H.map((c, i) => [i, gain(c)]).sort((x, y) => y[1] - x[1])[0][0] : 0 }; }
      else a = { t: (h.length === 4 ? gain(s.ctx.c) > merit(h, mode) : merit([...h, s.ctx.c], mode) > 0) ? 'accept' : 'ignore' };
      s = B.apply(s, { ...a, p });
    }
    const r = s.results[0]; hit += r.why === 'target'; tot += r.totals[r.win]; bust += r.totals.filter(t => mode === 31 && t > 31).length; lead += r.win === st;
  }
  console.log(`target ${mode}, ${n} pemain: pas target ${(100 * hit / G).toFixed(0)}%, ${(turns / G).toFixed(0)} giliran/sesi, skor pemenang rata-rata ${(tot / G).toFixed(0)}, pemain pertama menang ${(100 * lead / G).toFixed(0)}%${mode === 31 ? `, lewat batas ${(100 * bust / G / n).toFixed(0)}%` : ''}`);
}
