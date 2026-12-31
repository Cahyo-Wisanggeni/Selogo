// Dua jalur online dengan antarmuka yang sama: server.js milik sendiri, atau data bersama claude.ai.
(function (root) {
  const BK = root.BK = root.BK || {}, B = root.Selogo, BOT = root.SelogoBot;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function server({ token: TOKEN, room, onRoom, onGone, onSig, onLink }) {
    let code = null, es = null, rev = -1, seen = 0;
    const got = r => { onLink(true); if (r && r.code === code && r.rev > rev) { rev = r.rev; r.got = performance.now(); onRoom(r); } };
    async function post(op, body = {}) {
      let res, j;
      try { res = await fetch('api/' + op, { method: 'POST', body: JSON.stringify({ token: TOKEN, code, ...body }) }); j = await res.json(); } catch { if (code) onLink(false); throw { say: 'Tidak bisa menghubungi server. Cek koneksimu.' }; }
      if (!res.ok) throw { say: j.err || 'Server menolak permintaan.', gone: res.status === 409 };
      return j.room;
    }
    const sync = () => post('sync').then(got, e => { if (e.gone) { stop(); onGone(e.say); } });
    const stop = () => { es?.close(); es = null; code = null; onLink(true); };
    // server.js mengabari lewat EventSource, Cloudflare lewat WebSocket. Pesannya sama persis.
    function listen() {
      es?.close(); seen = performance.now(); const q = `api/events?code=${code}&token=${TOKEN}`, it = es = root.SELOGO_WS ? new WebSocket(location.origin.replace(/^http/, 'ws') + '/' + q) : new EventSource(q); let over = false;
      it.onopen = () => onLink(true);
      it.onmessage = e => { seen = performance.now(); if (e.data === 'pong') return onLink(true); const j = JSON.parse(e.data); if (j.hb) onLink(true); else if (j.usir) { stop(); onGone(j.usir); } else if (j.sig) onSig(j.sig); else got(j); };
      it.onerror = it.onclose = () => { if (it !== es) return; onLink(false); if (it.readyState < 2 || over) return; over = true; setTimeout(() => { if (code && it === es) sync().then(() => code && it === es && listen()); }, 1500); };
    }
    if (root.SELOGO_WS) setInterval(() => { if (es?.readyState === 1) es.send('ping'); }, 10e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && code) { if (es?.readyState !== 1) listen(); sync(); } });
    const again = () => { if (code) { listen(); sync(); } };
    addEventListener('offline', () => { if (code) onLink(false); }); addEventListener('online', again);
    setInterval(() => { if (code && !document.hidden && performance.now() - seen > 24e3) { onLink(false); again(); } }, 4000); // tidak ada detak: sambungan mati diam-diam
    const enter = r => { code = r.code; rev = -1; listen(); got(r); };
    return {
      create: async (name, look) => enter(await post('create', { name, look })),
      join: async (c, name, look) => enter(await post('join', { code: c, name, look })),
      back: async c => { code = c; try { enter(await post('sync')); } catch (e) { code = null; throw e; } },
      set: p => post('set', p).then(got), start: () => post('start').then(got), end: () => post('end').then(got),
      act: a => post('act', { a, v: room().game.v }).then(got), pass: () => post('pass').then(got),
      bot: buang => post('bot', { buang }).then(got), kick: id => post('kick', { id }).then(got), look: k => post('look', { look: k }).then(got), poke: id => post('poke', { id }), sapa: s => post('sapa', { s }), sorot: id => post('sorot', { id }),
      leave: () => { const p = post('leave').catch(() => {}); stop(); return p; },
    };
  }

  function shared(db, { token, toast, onRoom, onGone, onSig }) {
    let ref = null, code = null, un = null, doc = null, F = null, chain = Promise.resolve(), moved = 0, batas = 0, heard;
    const kini = () => (F ? F.jam || 0 : 0) + performance.now() - moved, PANGGUNG = B.ULTI.PANGGUNG; // jam meja: jam langkah terakhir ditambah waktu sejak diterima, jadi jam tiap perangkat tidak perlu sama
    const maju = s => { batas = BOT.batas(F, s, batas, s.jam || 0); F = s; moved = performance.now(); }; // permainan melangkah: batas waktunya ikut
    const me = token.slice(0, 12), LOOKS = Array.from({ length: B.LOOKS }, (_, k) => k);
    const mentah = d => Object.entries(d?.players || {}).filter(([, p]) => p && !p.left).sort((a, b) => a[1].at - b[1].at).slice(0, B.MAKS).map(([id, p]) => ({ id, name: String(p.name || 'Pemain').slice(0, 14), on: true, look: p.look, ...(p.bot ? { bot: true } : {}) }));
    const rapikan = ps => { const used = []; for (const p of [...ps.filter(p => !p.bot), ...ps.filter(p => p.bot)]) { if (!LOOKS.includes(p.look) || used.includes(p.look)) { p.look = LOOKS.find(k => !used.includes(k)); if (p.bot) p.name = BOT.NAMA[p.look]; } used.push(p.look); } return ps; }; // avatar unik: orang didahulukan, lalu yang masuk lebih dulu
    const alive = d => rapikan(mentah(d));
    const emit = () => {
      const ps = alive(doc), i = F ? F.players.findIndex(p => p.id === me) : -1; for (const p of ps) p.main = !!F && F.players.some(q => q.id === p.id);
      onRoom({ code, status: !F ? 'lobby' : i < 0 ? 'wait' : 'play', mode: doc.mode === 31 ? 31 : 41, sessions: Math.min(20, Math.max(1, doc.sessions | 0)), level: tingkat(), skill: B.susun(doc.skill), timer: B.TIMER.includes(doc.timer) ? doc.timer : 0, dadu: B.DADU.DADU.includes(doc.dadu) ? doc.dadu : 0, ulti: !!doc.ulti, chaos: !!doc.chaos, sisa: F && batas ? Math.max(0, batas - kini()) : 0, kini: kini(), note: doc.note || '', me, host: orang()[0]?.id, players: ps, since: performance.now() - moved, got: performance.now(), gone: [], game: F ? B.view(F, i) : null }); bot();
    };
    const orang = () => alive(doc).filter(p => !p.bot), tingkat = () => ([1, 2, 3].includes(doc.level) ? doc.level : 2);
    // Tidak ada server di sini, jadi langkah bot dijalankan perangkat host. Kalau host menghilang, pemain berikutnya mengambil alih beberapa detik kemudian.
    let botT = 0, botV = '', gagal = '';
    function bot() {
      const a = F && F.actor >= 0 && F.players[F.actor], panggung = a && PANGGUNG.includes(F.phase), e = a && BOT.antre(F).find(e => F.gid + F.v + '.' + e.at !== gagal); if (!a || !(e || (!panggung && (a.bot || batas)))) { clearTimeout(botT); botV = ''; return; }
      const kunci = F.gid + F.v; if (botV === kunci) return; botV = kunci; clearTimeout(botT); const urut = Math.max(0, orang().findIndex(p => p.id === me));
      const giliran = panggung ? Infinity : a.bot ? BOT.jeda(F) + urut * 7000 : batas ? Math.max(150, batas - kini()) + 900 + (a.id === me ? 0 : 1500 + urut * 3000) : Infinity, luar = e ? Math.max(50, e.at - kini()) + urut * 3000 : Infinity; // waktunya habis: perangkatnya sendiri yang melewati, yang lain berjaga
      botT = setTimeout(() => {
        if (!F || F.gid + F.v !== kunci) return; if (luar <= giliran) { const s = BOT.laksana(F, e, Math.max(kini(), e.at)); if (!s) { gagal = kunci + '.' + e.at; botV = ''; return bot(); } maju(s); emit(); push(); return; }
        const x = a.bot && BOT.langkah(B.view(F, F.actor), F.actor, a.bot), s = (x && B.apply(F, { ...x, p: F.actor, kini: kini() })) || B.pass(F, !a.bot, kini()); if (!s) return;
        delete s.players[F.actor].skip; maju(s); emit(); push();
      }, Math.min(giliran, luar));
    }
    const fail = e => { throw { say: e?.code === 'invalid_argument' ? 'Akunmu belum boleh bermain online di halaman ini. Minta pemiliknya mengundangmu sebagai Editor.' : e?.say || 'Data ruang tidak bisa dijangkau. Coba lagi.' }; };
    const write = fn => (chain = chain.catch(() => {}).then(async () => {
      for (let i = 0; ; i++) try { return await fn(); } catch (e) { if (i > 3 || e?.code === 'invalid_argument') fail(e); await wait(400 * 2 ** i + Math.random() * 300); }
    }));
    const stop = () => { un?.(); un = null; ref = null; code = null; doc = F = null; batas = 0; heard = undefined; clearTimeout(botT); botV = ''; };
    const signal = o => write(() => ref?.update({ sig: { n: Math.random().toString(36).slice(2), by: me, poke: null, sapa: null, ...o } })).catch(() => {});
    function listen() {
      let late = setTimeout(() => toast('Ruang belum bisa dijangkau. Masih dicoba.'), 10000);
      un = ref.onSnapshot(s => {
        if (!s.exists) { if (!s.metadata.fromCache) { stop(); onGone('Ruang sudah ditutup.'); } return; }
        if (!s.metadata.fromCache) { clearTimeout(late); late = 0; }
        doc = s.data();
        if (!s.metadata.fromCache && !alive(doc).some(p => p.id === me)) { const diusir = doc.players?.[me]?.usir; stop(); onGone(diusir ? 'Host mengeluarkanmu dari ruang.' : 'Kamu sudah tidak ada di ruang ini.'); return; }
        if (doc.status !== 'play') { F = null; batas = 0; }
        else try { const g = JSON.parse(doc.game); if (B.valid(g) && (!F || g.gid !== F.gid || g.v >= F.v)) { if (!F || g.v !== F.v) maju(g); else F = g; } } catch { /* data rusak: tetap pakai yang lama */ }
        const lost = F && F.phase !== 'over' && !s.metadata.fromCache && isHost() ? F.players.findIndex(p => !p.bot && !alive(doc).some(q => q.id === p.id)) : -1;
        if (lost >= 0) { // ada yang keluar tepat saat orang lain melangkah, jadi catatannya tertimpa: tuan rumah merapikan
          const who = F.players[lost].name, n = B.quit(F, lost, kini());
          if (n) { maju(n); push(); } else write(() => ref?.update({ status: 'lobby', game: '', note: who + ' keluar, permainan dihentikan' })).catch(() => {});
        }
        const sig = doc.sig; if (sig && sig.n !== heard) { if (heard !== undefined) onSig({ by: sig.by, poke: sig.poke || undefined, sapa: sig.sapa || undefined }); heard = sig.n; } else heard ??= '';
        emit();
      }, () => { clearTimeout(late); stop(); onGone('Sambungan ke ruang terputus.'); });
    }
    const isHost = () => orang()[0]?.id === me;
    const push = () => write(() => F && ref.update({ status: 'play', game: JSON.stringify(F), note: '' })).catch(() => { toast('Langkahmu belum terkirim. Masih dicoba.'); if (F) setTimeout(() => F && push(), 5000); });
    async function join(c, name, look) {
      const r = db.doc('rooms/' + c), s = await r.get().catch(fail);
      if (!s.exists) throw { say: 'Ruang tidak ditemukan. Cek lagi kodenya.', gone: true };
      const d = s.data(), ps = alive(d), mine = ps.some(p => p.id === me);
      if (!mine) {
        if (!name) throw { gone: true }; if (Date.now() - (d.players?.[me]?.usir || 0) < 60e3) throw { say: 'Host mengeluarkanmu dari ruang. Tunggu sebentar untuk masuk lagi.' };
        const penuh = ps.length >= B.MAKS, b1 = penuh && d.status !== 'play' && ps.filter(p => p.bot).pop(); if (penuh && !b1) throw { say: `Ruang sudah penuh, maksimal ${B.MAKS} pemain.` }; // teman selalu didahulukan: satu bot mengalah, asal tidak sedang bermain
        await write(() => r.update({ players: { ...(b1 ? { [b1.id]: { left: true } } : {}), [me]: { name, look, at: Date.now(), left: false, usir: 0 } } }));
      }
      ref = r; code = c; listen();
    }
    return {
      async create(name, look) {
        let c, s;
        do { c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join(''); s = await db.doc('rooms/' + c).get().catch(fail); } while (s.exists);
        const at = Date.now(); await write(() => db.doc('rooms/' + c).set({ at, status: 'lobby', mode: 41, sessions: 1, level: 2, skill: B.SKILL, timer: 0, dadu: 0, ulti: false, chaos: false, game: '', note: '', players: { [me]: { name, look, at, left: false } } }));
        ref = db.doc('rooms/' + c); code = c; listen();
        db.collection('rooms').where('at', '<', Date.now() - 2 * 864e5).limit(10).get().then(q => q.docs.forEach(d => db.doc('rooms/' + d.id).delete().catch(() => {})), () => {}); // ruang lama
      },
      join, back: c => join(c, ''),
      set: async p => { if (isHost()) await write(() => ref.update(p)); },
      bot: async buang => {
        if (!isHost() || F) return; const ps = alive(doc); if (buang) return ps.some(p => p.bot && p.id === buang) && write(() => ref.update({ players: { [buang]: { left: true } } }));
        if (ps.length >= B.MAKS) return; const kosong = LOOKS.filter(k => !ps.some(p => p.look === k)), beda = kosong.filter(k => !ps.some(p => p.name.toLowerCase() === BOT.NAMA[k].toLowerCase())), look = (beda.length ? beda : kosong)[Math.random() * (beda.length || kosong.length) | 0];
        await write(() => ref.update({ players: { ['bot' + Math.random().toString(36).slice(2, 10)]: { name: BOT.NAMA[look], look, bot: true, at: Date.now(), left: false } } }));
      },
      kick: async id => { if (isHost() && !F && id !== me && alive(doc).some(p => p.id === id && !p.bot)) await write(() => ref.update({ players: { [id]: { left: true, usir: Date.now() } } })); },
      start: async () => {
        const ps = alive(doc), at = B.seats(ps.length);
        if (!isHost() || ps.length < 2) return;
        F = null; maju(B.create({ skill: B.susun(doc.skill), timer: doc.timer, dadu: doc.dadu, ulti: !!doc.ulti, chaos: !!doc.chaos, jam: Date.now(), mode: doc.mode, sessions: doc.sessions, players: ps.map((p, i) => ({ id: p.id, name: p.name, seat: at[i], look: p.look, ...(p.bot ? { bot: tingkat() } : {}) })) }));
        emit(); push();
      },
      act: async a => {
        if (a.t === 'next' && !isHost() && performance.now() - moved < 30e3) return; // host diam di jeda antar sesi: yang lain boleh melanjutkan
        const s = B.apply(F, a.t === 'next' ? { t: 'next', kini: kini(), baru: alive(doc).filter(p => !F.players.some(q => q.id === p.id)) } : { ...a, kini: kini(), p: F.players.findIndex(p => p.id === me) }); // penonton ikut mulai sesi berikutnya
        if (s) { maju(s); emit(); push(); }
      },
      look: k => write(() => ref.update({ players: { [me]: { look: k } } })), poke: id => signal({ poke: id }), sorot: () => {}, sapa: s => { const n = F && s.startsWith('jahil') && B.apply(F, { t: 'jahil', p: F.players.findIndex(p => p.id === me), i: +s[6], kini: kini() }); if (n) { maju(n); emit(); push(); } return signal({ sapa: s }); },
      pass: async () => { if (!F || F.actor < 0 || performance.now() - moved < (F.players[F.actor].skip ? 8e3 : isHost() ? 60e3 : 120e3)) return; const s = B.pass(F, false, kini()); if (s) { maju(s); emit(); push(); } },
      end: () => { const over = F?.phase === 'over', n = alive(doc).find(p => p.id === me)?.name; return write(() => ref.update({ status: 'lobby', game: '', note: over ? '' : n + ' menghentikan permainan' })); },
      leave: async () => {
        const r = ref, ps = alive(doc), n = ps.find(p => p.id === me)?.name, i = F && F.phase !== 'over' ? F.players.findIndex(p => p.id === me) : -1, rest = i >= 0 && B.quit(F, i, kini());
        stop();
        if (ps.filter(p => !p.bot).length <= 1) await r.delete().catch(() => {}); // tinggal bot: ruangnya ditutup
        else await r.update({ players: { [me]: { left: true } }, ...(i < 0 ? {} : rest ? { game: JSON.stringify(rest) } : { status: 'lobby', game: '', note: n + ' keluar, permainan dihentikan' }) }).catch(() => {});
      },
    };
  }
  BK.nets = { server, shared };
})(self);
