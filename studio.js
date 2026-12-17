/* Estúdio de bookstagram da Sociedade: foto primeiro, filtros, citações, métricas, medalhas e troféus. */
window.CL = window.CL || {};
(function (CL) {
  const SIZES = { story: [1080, 1920], feed: [1080, 1350], carrossel: [1080, 1350], reels: [1080, 1920] };
  const FILTERS = [
    { id: 'original', name: 'Original', p: {} },
    { id: 'sebo', name: 'Sebo', p: { sepia: .65, contrast: 1.05, warm: 18, fade: 18, grain: 22, vig: .55 } },
    { id: 'noir', name: 'Noir', p: { sat: 0, contrast: 1.4, bright: -8, grain: 16, vig: .75 } },
    { id: 'romance', name: 'Romance', p: { sat: .9, warm: 22, tint: [255, 160, 180, .14], fade: 22, bright: 8, vig: .2 } },
    { id: 'fantasia', name: 'Fantasia', p: { sat: 1.45, contrast: 1.1, shadow: [20, 90, 120, .25], high: [255, 120, 220, .12], vig: .35 } },
    { id: 'classico', name: 'Clássico', p: { sat: .55, contrast: .95, warm: 10, fade: 30, grain: 10, vig: .3 } },
    { id: 'domingo', name: 'Domingo', p: { sat: 1.12, bright: 14, warm: 14, contrast: 1.02 } },
    { id: 'biblioteca', name: 'Biblioteca à noite', p: { sat: .9, bright: -16, contrast: 1.15, shadow: [10, 40, 90, .35], high: [255, 170, 80, .18], vig: .6 } }
  ];
  const TEMPLATES = [
    { id: 'metricas', name: 'Métricas' },
    { id: 'citacao', name: 'Citação' },
    { id: 'livro', name: 'Livro' },
    { id: 'resenha', name: 'Resenha' },
    { id: 'estante', name: 'Estante' },
    { id: 'medalha', name: 'Medalha' },
    { id: 'trofeus', name: 'Salão dos Troféus' },
    { id: 'brasao', name: 'Brasão' },
    { id: 'meta', name: 'Meta do dia' },
    { id: 'chama', name: 'Chama' },
    { id: 'semana', name: 'Semana' },
    { id: 'cronica', name: 'Crônica do mês' },
    { id: 'horadourada', name: 'Hora dourada' },
    { id: 'batalha', name: 'Batalha' }
  ];
  /* estilos visuais das artes */
  const LOOKS = [
    { id: 'pergaminho', name: 'Pergaminho', accent: '#e9c46a', soft: '#f6ead0', panel: 'rgba(28,17,8,.58)', frame: 2, bg: ['#5a3d22', '#1e130a'], title: 'Cinzel' },
    { id: 'vinho', name: 'Vinho', accent: '#f3d9a4', soft: '#f8e9e3', panel: 'rgba(84,14,26,.7)', frame: 2, bg: ['#8c1f2c', '#2e0a10'], title: 'Cinzel' },
    { id: 'noite', name: 'Noite', accent: '#c9d6ff', soft: '#e8ecf8', panel: 'rgba(10,14,32,.62)', frame: 1, bg: ['#1f2f52', '#080b18'], title: 'Cinzel' },
    { id: 'floresta', name: 'Floresta', accent: '#d9e8b0', soft: '#eef3e2', panel: 'rgba(12,30,18,.6)', frame: 1, bg: ['#2f4f3a', '#0c1a11'], title: 'Cinzel' },
    { id: 'minimal', name: 'Minimal', accent: '#ffffff', soft: '#ffffff', panel: 'rgba(0,0,0,.34)', frame: 0, bg: ['#3a3a3a', '#111111'], title: '"Alegreya Sans"' }
  ];
  CL.studio = { FILTERS, TEMPLATES, LOOKS };

  const S = CL.studioState = {
    img: null, blob: null, feat: null, format: 'story', filter: 'sebo', tpl: 'metricas', look: 'pergaminho',
    quote: null, quotes: [], logId: null, bookId: null, honorId: null, headline: '', caption: '',
    cache: {}, busy: false, aiQuotes: null
  };
  const look = () => LOOKS.find(l => l.id === S.look) || LOOKS[0];

  /* ---------- imagem ---------- */
  CL.studio.loadPhoto = async function (file) {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    S.img = img; S.blob = file; S.cache = {}; S.aiQuotes = null;
    S.feat = features(img);
    S.quotes = CL.ai.rankQuotes(S.feat);
    S.quote = S.quotes[0] || null;
  };
  CL.studio.clearPhoto = function () { S.img = null; S.blob = null; S.feat = null; S.cache = {}; S.quotes = CL.ai.rankQuotes(null); S.quote = S.quotes[0]; };

  function features(img) {
    const c = document.createElement('canvas'); c.width = 48; c.height = 48;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 48);
    const d = x.getImageData(0, 0, 48, 48).data;
    let L = 0, W = 0, G = 0, B = 0, Sa = 0, n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, s = r + g + b + 1e-6;
      L += .299 * r + .587 * g + .114 * b; W += r - b; G += g / s; B += b / s;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b); Sa += mx ? (mx - mn) / mx : 0;
    }
    return { bright: L / n, warm: W / n, green: G / n, blue: B / n, sat: Sa / n };
  }
  CL.studio.moodText = f => !f ? '' : [f.bright > .62 ? 'luminosa' : f.bright < .35 ? 'escura' : 'meia-luz', f.warm > .06 ? 'quente' : f.warm < -.04 ? 'fria' : 'neutra', f.green > .38 ? 'com natureza' : ''].filter(Boolean).join(', ');

  function coverFit(ctx, img, w, h, zoom = 1, ox = 0, oy = 0) {
    const s = Math.max(w / img.width, h / img.height) * zoom;
    const dw = img.width * s, dh = img.height * s;
    ctx.drawImage(img, (w - dw) / 2 + ox, (h - dh) / 2 + oy, dw, dh);
  }
  function applyFilter(ctx, w, h, p) {
    if (!p || !Object.keys(p).length) return;
    const id = ctx.getImageData(0, 0, w, h), d = id.data;
    const sat = p.sat ?? 1, con = p.contrast ?? 1, br = p.bright ?? 0, warm = p.warm ?? 0, fade = p.fade ?? 0, sep = p.sepia ?? 0;
    const tint = p.tint, sh = p.shadow, hi = p.high;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      const l = .299 * r + .587 * g + .114 * b;
      r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
      if (sep) { const sr = l * 1.07 + 20, sg = l * .87 + 10, sb = l * .67; r += (sr - r) * sep; g += (sg - g) * sep; b += (sb - b) * sep; }
      r = (r - 128) * con + 128 + br + warm; g = (g - 128) * con + 128 + br; b = (b - 128) * con + 128 + br - warm;
      if (tint) { r += (tint[0] - r) * tint[3]; g += (tint[1] - g) * tint[3]; b += (tint[2] - b) * tint[3]; }
      if (sh || hi) {
        const t = Math.max(0, Math.min(1, l / 255));
        if (sh) { const k = sh[3] * (1 - t); r += (sh[0] - r) * k; g += (sh[1] - g) * k; b += (sh[2] - b) * k; }
        if (hi) { const k = hi[3] * t; r += (hi[0] - r) * k; g += (hi[1] - g) * k; b += (hi[2] - b) * k; }
      }
      if (fade) { r = r * (1 - fade / 255) + fade; g = g * (1 - fade / 255) + fade; b = b * (1 - fade / 255) + fade; }
      if (p.grain) { const n = (Math.random() - .5) * p.grain; r += n; g += n; b += n; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    ctx.putImageData(id, 0, 0);
    if (p.vig) {
      const gr = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .75);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${p.vig})`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    }
  }
  /* fundo base (foto + filtro), guardado em cache por formato e filtro */
  function base(w, h, filterId) {
    const key = `${w}x${h}|${filterId}|${S.img ? '' : S.look}`;
    if (S.cache[key]) return S.cache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    if (S.img) coverFit(x, S.img, w, h);
    else {
      const L = look(); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, L.bg[0]); g.addColorStop(1, L.bg[1]);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.globalAlpha = .08; x.fillStyle = '#fff';
      for (let i = 0; i < 46; i++) { const px = (i * 137) % w, py = (i * 241) % h, r = 4 + (i % 5) * 3; x.beginPath(); x.moveTo(px, py - r); x.lineTo(px + r, py); x.lineTo(px, py + r); x.lineTo(px - r, py); x.closePath(); x.fill(); }
      x.globalAlpha = 1;
    }
    const f = FILTERS.find(f => f.id === filterId);
    if (S.img) applyFilter(x, w, h, f && f.p);
    S.cache[key] = c;
    return c;
  }

  /* ---------- dados para as artes ---------- */
  CL.studio.data = function () {
    const s = CL.store.s, tot = CL.totals.byDay();
    const log = S.logId ? s.logs.find(l => l.id === S.logId) : s.logs.slice().sort((a, b) => a.ts - b.ts)[s.logs.length - 1];
    const day = log ? log.date : CL.date.today();
    const t = tot[day] || { pages: 0, minutes: 0 };
    const book = S.bookId ? CL.books.get(S.bookId) : log ? CL.books.get(log.bookId) : CL.books.reading()[0];
    const st = CL.streak.info(), bt = CL.battle.current(), sx = CL.stats();
    const unit = CL.goal.unit(), g = CL.goal.on(day), a = CL.totals.amount(t, unit);
    const finishedList = s.books.filter(b => b.status === 'lido').sort((x, y) => (x.finished || '') < (y.finished || '') ? 1 : -1);
    const c = CL.honors.counters();
    const board = CL.honors.medalBoard(c);
    const tro = CL.honors.trophies(c);
    let honor = S.honorId ? CL.honors.byId(S.honorId) : null;
    if (!honor) { const got = board.filter(x => x.top).map(x => x.top).sort((p, q) => q.tierIndex - p.tierIndex); honor = got[0] || tro.find(x => x.got) || board[0].next; }
    const now = new Date(), mk = CL.date.today().slice(0, 7);
    const monthLogs = s.logs.filter(l => l.date.slice(0, 7) === mk);
    const monthBooks = finishedList.filter(b => (b.finished || '').slice(0, 7) === mk);
    return {
      day, pages: t.pages, minutes: t.minutes, pace: t.minutes ? Math.round(t.pages / (t.minutes / 60)) : 0,
      goal: g, unit, goalPct: Math.round((a / g) * 100), mult: CL.battle.multFor(a, g),
      streak: st.current, best: st.best, history: st.history, shields: st.shields,
      book, bookPct: book ? CL.books.pct(book) : 0, week: sx.week, weekPages: sx.weekPages, weekMinutes: sx.weekMinutes,
      battle: bt, owl: CL.owl.info(), finished: finishedList[0], finishedList, year: sx.year, read: sx.read,
      totalPages: c.pages, totalMinutes: c.minutes, board, trophies: tro, seals: CL.honors.seals(), honor, honorName: honor ? honor.name : '',
      golden: CL.golden(),
      monthName: now.toLocaleDateString('pt-BR', { month: 'long' }), monthPages: monthLogs.reduce((p, l) => p + (l.pages || 0), 0),
      monthMinutes: monthLogs.reduce((p, l) => p + (l.minutes || 0), 0), monthBooks: monthBooks.length, monthBookList: monthBooks,
      monthDays: new Set(monthLogs.map(l => l.date)).size, monthVigils: s.trees.filter(v => v.ok && v.date.slice(0, 7) === mk).length,
      name: s.profile.name, handle: (s.profile.handle || '').trim(), since: s.profile.created
    };
  };

  /* ---------- desenho ---------- */
  const F = { title: 'Cinzel, Georgia, serif', quote: '"Cormorant Garamond", Georgia, serif', sans: '"Alegreya Sans", system-ui, sans-serif' };
  const TF = () => look().title === 'Cinzel' ? F.title : F.sans;
  function text(x, str, px, X, Y, o = {}) {
    x.font = `${o.i ? 'italic ' : ''}${o.w || 700} ${px}px ${o.f || F.sans}`;
    x.fillStyle = o.c || '#fff'; x.textAlign = o.a || 'left'; x.textBaseline = o.b || 'alphabetic';
    if ('letterSpacing' in x) x.letterSpacing = o.ls ? `${o.ls}px` : '0px';
    if (o.shadow !== false) { x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = px * .22; }
    x.fillText(str, X, Y); x.shadowBlur = 0;
    if ('letterSpacing' in x) x.letterSpacing = '0px';
  }
  function fit(x, str, px, maxW, o = {}) {
    let p = px; x.font = `${o.w || 700} ${p}px ${o.f || F.sans}`;
    while (p > 18 && x.measureText(str).width > maxW) { p -= 2; x.font = `${o.w || 700} ${p}px ${o.f || F.sans}`; }
    return p;
  }
  function wrap(x, str, maxW) {
    const words = String(str).split(/\s+/); const lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  function wrapped(x, str, px, X, Y, maxW, o = {}) {
    x.font = `${o.i ? 'italic ' : ''}${o.w || 700} ${px}px ${o.f || F.sans}`;
    let lines = wrap(x, str, maxW);
    if (o.max && lines.length > o.max) { lines = lines.slice(0, o.max); lines[o.max - 1] = lines[o.max - 1].replace(/\s*\S*$/, '') + '...'; }
    const lh = px * (o.lh || 1.18);
    const y0 = o.valign === 'center' ? Y - (lines.length - 1) * lh / 2 : o.valign === 'bottom' ? Y - (lines.length - 1) * lh : Y;
    lines.forEach((l, i) => text(x, l, px, X, y0 + i * lh, o));
    return { lines: lines.length, h: lines.length * lh, top: y0, bottom: y0 + (lines.length - 1) * lh };
  }
  function shade(x, w, h, from = .45, to = 1, alpha = .8) {
    const g = x.createLinearGradient(0, h * from, 0, h * to);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${alpha})`);
    x.fillStyle = g; x.fillRect(0, h * from, w, h * (to - from));
  }
  function dim(x, w, h, a = .42) { x.fillStyle = `rgba(0,0,0,${a})`; x.fillRect(0, 0, w, h); }
  function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function panel(x, X, Y, W, H, R = 28) { x.save(); x.fillStyle = look().panel; rr(x, X, Y, W, H, R); x.fill(); if (look().frame) { x.strokeStyle = look().accent + '88'; x.lineWidth = 2; rr(x, X + 10, Y + 10, W - 20, H - 20, Math.max(4, R - 10)); x.stroke(); } x.restore(); }
  /* moldura de iluminura: filete duplo com losangos nos cantos */
  function frame(x, w, h) {
    const L = look(); if (!L.frame) return;
    x.save(); x.strokeStyle = L.accent; x.globalAlpha = .9;
    x.lineWidth = 3; x.strokeRect(34, 34, w - 68, h - 68);
    if (L.frame > 1) { x.lineWidth = 1.5; x.strokeRect(48, 48, w - 96, h - 96); }
    x.fillStyle = L.accent;
    for (const [cx, cy] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) { x.beginPath(); x.moveTo(cx, cy - 16); x.lineTo(cx + 16, cy); x.lineTo(cx, cy + 16); x.lineTo(cx - 16, cy); x.closePath(); x.fill(); }
    x.restore();
  }
  function ornament(x, cx, y, wd = 260) {
    const c = look().accent; x.save(); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 2;
    x.beginPath(); x.moveTo(cx - wd / 2, y); x.lineTo(cx - 18, y); x.moveTo(cx + 18, y); x.lineTo(cx + wd / 2, y); x.stroke();
    x.beginPath(); x.moveTo(cx, y - 10); x.lineTo(cx + 10, y); x.lineTo(cx, y + 10); x.lineTo(cx - 10, y); x.closePath(); x.fill();
    x.restore();
  }
  let crestImg = {};
  async function crest(i) { if (!crestImg[i]) crestImg[i] = await svgImage(CL.crestSVG(i), 240); return crestImg[i]; }
  async function header(x, w, h, D, label) {
    const top = h > 1500 ? 120 : 92;
    const g = x.createLinearGradient(0, 0, 0, top + 150); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, top + 150);
    const ci = await crest(D.owl.stageIndex);
    if (ci) x.drawImage(ci, w / 2 - 34, top - 52, 68, 68);
    text(x, 'SOCIEDADE DOS LEITORES', 26, w / 2, top + 50, { f: F.title, a: 'center', c: look().accent, ls: 6 });
    if (label) text(x, label.toUpperCase(), 20, w / 2, top + 84, { a: 'center', c: '#ffffffcc', ls: 4, w: 800 });
  }
  function footer(x, w, h, D, extra) {
    const y = h - (h > 1500 ? 100 : 78);
    const who = D.handle ? (D.handle.startsWith('@') ? D.handle : '@' + D.handle) : D.owl.stage.title;
    text(x, [who, extra].filter(Boolean).join('  ·  '), 24, w / 2, y, { a: 'center', c: '#ffffffcc', w: 700, ls: 1 });
  }
  const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`;
  const pt = n => String(n).replace('.', ',');
  const dateBR = k => k ? CL.date.parseDay(k).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  let owlCache = {};
  async function owlImage(stage, mood) {
    const k = stage + mood; if (owlCache[k]) return owlCache[k];
    owlCache[k] = await svgImage(CL.owlSVG(stage, mood), 400); return owlCache[k];
  }
  async function svgImage(svgStr, size = 400) {
    const svg = svgStr.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" `);
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
  }
  async function dataImage(src) {
    if (!src || !src.startsWith('data:')) return null;
    return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  }
  async function cover(x, b, X, Y, W, H, r = 14) {
    const ci = await dataImage(b.coverData);
    x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = W * .12; x.shadowOffsetY = W * .03;
    rr(x, X, Y, W, H, r); x.fillStyle = '#222'; x.fill(); x.shadowBlur = 0; x.shadowOffsetY = 0; x.clip();
    if (ci) x.drawImage(ci, X, Y, W, H);
    else {
      const { a, c } = CL.genCover(b); const g = x.createLinearGradient(X, Y, X + W, Y + H); g.addColorStop(0, a); g.addColorStop(1, c);
      x.fillStyle = g; x.fillRect(X, Y, W, H);
      x.strokeStyle = '#d9ad3c99'; x.lineWidth = Math.max(1, W * .012); x.strokeRect(X + W * .06, Y + W * .06, W * .88, H - W * .12);
      wrapped(x, b.title, Math.max(14, W * .11), X + W / 2, Y + H * .3, W * .78, { f: F.title, a: 'center', max: 4, shadow: false });
      if (b.author) wrapped(x, b.author, Math.max(10, W * .065), X + W / 2, Y + H * .86, W * .8, { a: 'center', c: '#ffffffcc', max: 2, shadow: false });
    }
    x.restore();
  }
  function stars(x, n, X, Y, px, a = 'center') { text(x, '★'.repeat(n) + '☆'.repeat(5 - n), px, X, Y, { a, c: look().accent, f: 'Georgia, serif' }); }
  function stat(x, label, val, X, Y, big, o = {}) {
    text(x, label.toUpperCase(), Math.round(big * .34), X, Y, { c: '#ffffffbb', w: 800, ls: 3, a: o.a });
    text(x, val, big, X, Y + big * 1.05, { f: F.title, a: o.a, c: o.c || '#fff' });
  }

  /* cada arte desenha por cima do fundo; t (0..1) anima números nos Reels */
  const DRAW = {
    async none() { },
    async metricas(x, w, h, D, t = 1) {
      const L = look(), k = Math.min(1, t * 1.4), story = h > 1500;
      await header(x, w, h, D, 'Registro de leitura');
      shade(x, w, h, .35, 1, .85);
      const pad = 90, pw = w - pad * 2, ph = story ? 760 : 640, py = h - ph - (story ? 170 : 120);
      panel(x, pad - 30, py, pw + 60, ph);
      let y = py + 90;
      const title = S.headline || (D.book ? D.book.title : 'Sessão de leitura');
      wrapped(x, title, fit(x, title, 52, pw, { f: F.title }) , w / 2, y, pw, { f: F.title, a: 'center', c: L.accent, max: 2 });
      y += 50; text(x, dateBR(D.day), 26, w / 2, y, { a: 'center', c: '#ffffffcc' });
      // rota: páginas da semana como um percurso
      const pts = D.week.map(d => d.t.pages), mx = Math.max(1, ...pts);
      const rw = pw - 60, rh = story ? 120 : 90, ry = y + 34, rx = pad + 30;
      x.save(); x.strokeStyle = L.accent; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
      const n = Math.max(2, Math.ceil(pts.length * k));
      pts.slice(0, n).forEach((p, i) => { const X = rx + (i / (pts.length - 1)) * rw, Y = ry + rh - (p / mx) * rh; i ? x.lineTo(X, Y) : x.moveTo(X, Y); });
      x.stroke(); x.restore();
      y = ry + rh + (story ? 90 : 70);
      const big = story ? 70 : 58, cw = pw / 3;
      const cells = [['Páginas', String(Math.round(D.pages * k))], ['Tempo', fmtMin(Math.round(D.minutes * k))], ['Ritmo', D.pace ? `${D.pace}/h` : '-'],
        ['Meta', `${Math.round(D.goalPct * k)}%`], ['Chama', `${D.streak} d`], [D.book ? 'Livro' : 'Posto', D.book ? `${pt(D.bookPct)}%` : D.owl.stage.name]];
      cells.forEach(([l, v], i) => stat(x, l, v, pad + cw * (i % 3) + cw / 2, y + Math.floor(i / 3) * (big * 2.1), big, { a: 'center', c: l === 'Meta' && D.goalPct >= 100 ? L.accent : '#fff' }));
      frame(x, w, h); footer(x, w, h, D, D.owl.stage.title);
    },
    async citacao(x, w, h, D, t = 1) {
      dim(x, w, h, .45); await header(x, w, h, D, D.book ? `Lendo ${D.book.title}` : 'Trecho guardado');
      const L = look(), q = S.quote || CL.QUOTES[0];
      const px = q.t.length > 160 ? 52 : q.t.length > 110 ? 60 : q.t.length > 60 ? 72 : 86;
      const shown = t < 1 ? q.t.slice(0, Math.ceil(q.t.length * Math.min(1, t * 1.3))) : q.t;
      text(x, '“', 240, w / 2, h * .34, { f: F.quote, a: 'center', c: L.accent, w: 600 });
      const r = wrapped(x, shown, px, w / 2, h * .5, w - 200, { f: F.quote, i: true, w: 600, a: 'center', valign: 'center', lh: 1.2 });
      if (t >= .7) {
        ornament(x, w / 2, r.bottom + px * .9);
        const by = [q.a, q.o].filter(Boolean).join(', ');
        if (by) wrapped(x, by.toUpperCase(), 28, w / 2, r.bottom + px * .9 + 66, w - 220, { a: 'center', c: '#ffffffd9', w: 800, ls: 3 });
        if (q.page) text(x, `página ${q.page}`, 26, w / 2, r.bottom + px * .9 + 110, { a: 'center', c: '#ffffffaa' });
      }
      frame(x, w, h); footer(x, w, h, D);
    },
    async livro(x, w, h, D) {
      const b = (S.bookId && CL.books.get(S.bookId)) || D.book || D.finished; const L = look();
      dim(x, w, h, .38); await header(x, w, h, D, b && b.status === 'lido' ? 'Livro concluído' : 'Leitura atual');
      if (!b) { text(x, 'Adicione um livro', 60, w / 2, h / 2, { a: 'center', f: F.title }); return; }
      const story = h > 1500, cw = w * (story ? .5 : .4), ch = cw * 1.5, cx = (w - cw) / 2, cy = story ? h * .17 : h * .16;
      await cover(x, b, cx, cy, cw, ch, 16);
      const done = b.status === 'lido';
      let y = cy + ch + (story ? 120 : 90);
      text(x, S.headline || (done ? 'Terminei!' : `${pt(CL.books.pct(b))}% da jornada`), story ? 84 : 66, w / 2, y, { f: TF(), a: 'center', c: L.accent });
      const r = wrapped(x, b.title, story ? 46 : 40, w / 2, y + (story ? 72 : 60), w - 200, { a: 'center', f: F.title, max: 2 });
      y = r.bottom + 54;
      if (b.author) { text(x, b.author, 32, w / 2, y, { a: 'center', c: '#ffffffcc' }); y += 56; }
      if (done && b.rating) { stars(x, b.rating, w / 2, y + 10, 56); y += 70; }
      if (!done) { x.fillStyle = 'rgba(255,255,255,.22)'; rr(x, 160, y - 6, w - 320, 18, 9); x.fill(); x.fillStyle = L.accent; rr(x, 160, y - 6, Math.max(18, (w - 320) * CL.books.pct(b) / 100), 18, 9); x.fill(); y += 50; }
      const meta = [];
      if (b.totalPages) meta.push(`${b.totalPages} páginas`);
      if (done && b.started && b.finished) meta.push(`${Math.max(1, CL.date.diffDays(b.started, b.finished) + 1)} dias de jornada`);
      if (done) meta.push(`${D.year}º livro de ${new Date().getFullYear()}`);
      if (meta.length && y < h - 150) text(x, meta.join('  ·  '), 28, w / 2, y + 10, { a: 'center', c: '#ffffffdd' });
      frame(x, w, h); footer(x, w, h, D);
    },
    async resenha(x, w, h, D) {
      const b = (S.bookId && CL.books.get(S.bookId)) || D.finished || D.book; const L = look();
      dim(x, w, h, .5); await header(x, w, h, D, 'Resenha da Sociedade');
      if (!b) { text(x, 'Adicione um livro', 60, w / 2, h / 2, { a: 'center', f: F.title }); return; }
      const story = h > 1500, pad = 100;
      const cw = story ? 330 : 270, ch = cw * 1.5, cy = story ? 330 : 250;
      await cover(x, b, pad, cy, cw, ch, 12);
      const tx = pad + cw + 50, tw = w - tx - pad;
      let r = wrapped(x, b.title, 46, tx, cy + 50, tw, { f: F.title, max: 4 });
      let y = r.bottom + 48;
      if (b.author) { wrapped(x, b.author, 30, tx, y, tw, { c: '#ffffffcc', max: 2 }); y += 56; }
      if (b.rating) { stars(x, b.rating, tx, y + 14, 50, 'left'); y += 70; }
      const tags = [b.genre, b.totalPages ? `${b.totalPages} pág.` : '', b.finished ? `lido em ${CL.date.parseDay(b.finished).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}` : ''].filter(Boolean).join('  ·  ');
      if (tags) wrapped(x, tags, 24, tx, y + 10, tw, { c: '#ffffffaa', max: 2 });
      const body = S.headline || b.review || 'Escreva sua resenha na página do livro, na Estante, e ela aparece aqui.';
      const by = cy + ch + (story ? 110 : 80);
      panel(x, pad - 30, by - 70, w - 2 * pad + 60, h - by - (story ? 150 : 110));
      text(x, '“', 120, pad + 10, by + 30, { f: F.quote, c: L.accent, w: 600 });
      const maxLines = Math.floor((h - by - (story ? 260 : 200)) / 54);
      wrapped(x, body, story ? 44 : 38, w / 2, by + 30, w - 2 * pad - 40, { f: F.quote, i: true, w: 600, a: 'center', lh: 1.25, max: Math.max(2, maxLines) });
      frame(x, w, h); footer(x, w, h, D, 'minha resenha');
    },
    async estante(x, w, h, D) {
      const s = CL.store.s, L = look();
      let list = D.finishedList.filter(b => (b.finished || '').slice(0, 4) === String(new Date().getFullYear()));
      let label = `Lidos em ${new Date().getFullYear()}`;
      if (!list.length) { list = s.books.filter(b => b.status === 'lendo' || b.status === 'lido'); label = 'Minha estante'; }
      dim(x, w, h, .5); await header(x, w, h, D, label);
      const story = h > 1500, cols = list.length > 9 ? 4 : 3, max = cols * (story ? (cols === 4 ? 4 : 3) : (cols === 4 ? 3 : 2));
      const shown = list.slice(0, max), gap = 28, pad = 110;
      const cw = (w - pad * 2 - gap * (cols - 1)) / cols, ch = cw * 1.5;
      const rows = Math.ceil(shown.length / cols) || 1, gridH = rows * ch + (rows - 1) * gap;
      const top = story ? 300 : 230;
      text(x, String(list.length), story ? 120 : 96, w / 2, top + (story ? 60 : 40), { f: F.title, a: 'center', c: L.accent });
      text(x, list.length === 1 ? 'livro na estante' : 'livros na estante', 30, w / 2, top + (story ? 110 : 84), { a: 'center', c: '#ffffffdd' });
      const gy = top + (story ? 170 : 130);
      for (let i = 0; i < shown.length; i++) await cover(x, shown[i], pad + (i % cols) * (cw + gap), gy + Math.floor(i / cols) * (ch + gap), cw, ch, 8);
      if (!shown.length) text(x, 'Adicione livros na Estante', 40, w / 2, gy + 100, { a: 'center' });
      const y = Math.min(h - 150, gy + gridH + 70);
      if (list.length > shown.length) text(x, `e mais ${list.length - shown.length}`, 28, w / 2, y, { a: 'center', c: '#ffffffcc' });
      else text(x, `${D.totalPages.toLocaleString('pt-BR')} páginas no total`, 28, w / 2, y, { a: 'center', c: '#ffffffcc' });
      frame(x, w, h); footer(x, w, h, D);
    },
    async medalha(x, w, h, D, t = 1) {
      const m = D.honor, L = look(); dim(x, w, h, .45);
      await header(x, w, h, D, m && m.got === false ? 'Próxima honraria' : 'Nova honraria');
      if (!m) return;
      const story = h > 1500, size = story ? 620 : 500, k = Math.min(1, t * 1.6);
      const svg = m.kind === 'selo' ? CL.sealSVG(m.book) : m.kind ? CL.trophySVG(m) : CL.medalSVG(m);
      const im = await svgImage(svg, size);
      const glow = x.createRadialGradient(w / 2, h * .42, 20, w / 2, h * .42, size * .7);
      glow.addColorStop(0, (m.tier ? m.tier.color : '#d9ad3c') + '66'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = glow; x.fillRect(0, 0, w, h);
      const sz = size * (.8 + .2 * k);
      if (im) x.drawImage(im, w / 2 - sz / 2, h * (story ? .4 : .38) - sz / 2, sz, sz);
      let y = h * (story ? .4 : .38) + size / 2 + (story ? 90 : 60);
      const title = S.headline || m.name;
      const r = wrapped(x, title, fit(x, title, story ? 64 : 54, w - 200, { f: F.title }), w / 2, y, w - 200, { f: F.title, a: 'center', c: L.accent, max: 2 });
      y = r.bottom + 64;
      const desc = m.desc ? (m.got === false ? `Faltam ${(m.need - m.value).toLocaleString('pt-BR')} ${m.unit}` : m.tier ? `Conquistada com ${m.value.toLocaleString('pt-BR')} ${m.unit}` : m.desc) : m.when ? `Concluído em ${dateBR(m.when)}` : '';
      if (desc) wrapped(x, desc, 34, w / 2, y, w - 220, { a: 'center', c: '#ffffffdd', max: 2 });
      ornament(x, w / 2, y + 70);
      text(x, D.owl.stage.title, 30, w / 2, y + 130, { a: 'center', f: F.title, c: '#ffffffcc' });
      frame(x, w, h); footer(x, w, h, D);
    },
    async trofeus(x, w, h, D) {
      const L = look(); dim(x, w, h, .55); await header(x, w, h, D, 'Salão dos Troféus');
      const story = h > 1500;
      const medals = D.board.filter(b => b.top).map(b => b.top).sort((p, q) => q.tierIndex - p.tierIndex);
      const tro = D.trophies.filter(t => t.got);
      const all = medals.map(m => ({ svg: CL.medalSVG(m), name: m.short + ' · ' + m.tier.name }))
        .concat(tro.map(t => ({ svg: CL.trophySVG(t), name: t.name.replace('Troféu: ', '').replace('Troféu da ', '').replace('Troféu do ', '').replace('Brasão de ', 'Posto ') })))
        .concat(D.seals.slice(0, 4).map(s => ({ svg: CL.sealSVG(s.book), name: s.book.title })));
      const top = story ? 290 : 220;
      text(x, `${medals.length + tro.length + D.seals.length}`, story ? 110 : 88, w / 2, top + 40, { f: F.title, a: 'center', c: L.accent });
      text(x, 'honrarias conquistadas', 30, w / 2, top + 90, { a: 'center', c: '#ffffffdd' });
      const cols = 3, rows = story ? 4 : 3, pad = 110, gap = 20;
      const cw = (w - pad * 2 - gap * (cols - 1)) / cols, chh = story ? 300 : 250;
      const gy = top + 140;
      const shown = all.slice(0, cols * rows);
      for (let i = 0; i < shown.length; i++) {
        const X = pad + (i % cols) * (cw + gap), Y = gy + Math.floor(i / cols) * (chh + gap);
        panel(x, X, Y, cw, chh, 22);
        const im = await svgImage(shown[i].svg, 200); const isz = chh * .62;
        if (im) x.drawImage(im, X + cw / 2 - isz / 2, Y + 14, isz, isz);
        wrapped(x, shown[i].name, 22, X + cw / 2, Y + isz + 40, cw - 30, { a: 'center', max: 2, w: 800 });
      }
      if (!shown.length) text(x, 'As primeiras medalhas chegam com as primeiras páginas.', 34, w / 2, gy + 100, { a: 'center' });
      if (all.length > shown.length) text(x, `e mais ${all.length - shown.length} no salão`, 28, w / 2, gy + rows * (chh + gap) + 30, { a: 'center', c: '#ffffffcc' });
      frame(x, w, h); footer(x, w, h, D, D.owl.stage.title);
    },
    async brasao(x, w, h, D) {
      const L = look(), o = D.owl; dim(x, w, h, .5); await header(x, w, h, D, 'Meu posto na Sociedade');
      const story = h > 1500, size = story ? 560 : 440;
      const im = await svgImage(CL.crestSVG(o.stageIndex), size);
      if (im) x.drawImage(im, w / 2 - size / 2, h * (story ? .36 : .34) - size / 2, size, size);
      let y = h * (story ? .36 : .34) + size / 2 + 60;
      text(x, o.stage.title, fit(x, o.stage.title, story ? 66 : 56, w - 180, { f: F.title }), w / 2, y, { f: F.title, a: 'center', c: L.accent });
      text(x, `Nível ${o.level}  ·  ${o.xp.toLocaleString('pt-BR')} XP`, 34, w / 2, y + 64, { a: 'center' });
      ornament(x, w / 2, y + 110);
      const cw = (w - 200) / 3, yy = y + 180, big = story ? 58 : 50;
      stat(x, 'Livros', String(D.read), 100 + cw / 2, yy, big, { a: 'center' });
      stat(x, 'Páginas', D.totalPages.toLocaleString('pt-BR'), 100 + cw * 1.5, yy, big, { a: 'center' });
      stat(x, 'Recorde', `${D.best} d`, 100 + cw * 2.5, yy, big, { a: 'center' });
      if (o.next && yy + 200 < h - 140) text(x, `Próximo posto: ${o.next.name}, faltam ${(o.next.xp - o.xp).toLocaleString('pt-BR')} XP`, 26, w / 2, yy + big * 2.6, { a: 'center', c: '#ffffffbb' });
      frame(x, w, h); footer(x, w, h, D, D.since ? `membro desde ${CL.date.parseDay(D.since).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}` : '');
    },
    async meta(x, w, h, D, t = 1) {
      const L = look(), owl = await owlImage(D.owl.stage.id, D.goalPct >= 100 ? 'radiante' : 'feliz');
      shade(x, w, h, .2, 1, .8); await header(x, w, h, D, 'Meta do dia');
      const cx = w / 2, cy = h * .5, R = Math.min(w, h) * .3, k = Math.min(1, t * 1.3);
      x.lineWidth = 30; x.strokeStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
      x.strokeStyle = L.accent; x.lineCap = 'round';
      x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, D.goalPct / 100) * k); x.stroke();
      if (owl) x.drawImage(owl, cx - R * .55, cy - R * .62, R * 1.1, R * 1.1);
      text(x, S.headline || (D.goalPct >= 100 ? 'Meta cumprida' : 'Meta de hoje'), 64, cx, cy + R + 110, { f: TF(), a: 'center', c: L.accent });
      const amt = D.unit === 'minutes' ? `${Math.round(D.minutes * k)} de ${D.goal} minutos` : `${Math.round(D.pages * k)} de ${D.goal} páginas`;
      text(x, amt, 38, cx, cy + R + 170, { a: 'center', c: '#ffffffdd' });
      if (D.mult > 1) { x.fillStyle = '#8c1f2c'; rr(x, cx - 190, cy - R - 130, 380, 80, 40); x.fill(); text(x, `Golpe ${D.mult}× no vilão`, 36, cx, cy - R - 78, { a: 'center', w: 800, shadow: false, c: '#f3d9a4' }); }
      frame(x, w, h); footer(x, w, h, D);
    },
    async chama(x, w, h, D) {
      const L = look(); dim(x, w, h, .4); await header(x, w, h, D, 'A chama da leitura');
      const story = h > 1500;
      const fl = await svgImage(`<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="#e2622d" stroke="${L.accent}" stroke-width=".8"/><path d="M12 11c.6 2 3 3 3 6a3 3 0 0 1-6 0c0-1.6 1-2.6 1.6-3 0 1 .6 1.6 1 1.6 0-2-.4-3 .4-4.6z" fill="#ffd27a"/></svg>`, 340);
      const top = story ? h * .2 : h * .17;
      if (fl) x.drawImage(fl, w / 2 - 160, top, 320, 320);
      text(x, String(D.streak), story ? 250 : 200, w / 2, top + (story ? 570 : 520), { f: F.title, a: 'center' });
      text(x, S.headline || (D.streak === 1 ? 'dia de chama acesa' : 'dias de chama acesa'), 46, w / 2, top + (story ? 650 : 590), { a: 'center', f: TF(), c: L.accent });
      const days = []; for (let i = 13; i >= 0; i--) days.push(CL.date.addDays(CL.date.today(), -i));
      const size = (w - 200) / 14, gy = top + (story ? 720 : 650);
      days.forEach((d, i) => {
        const st = D.history[d]; x.fillStyle = st === 'ok' ? L.accent : st === 'escudo' || st === 'respiro' ? '#7f9bd6' : 'rgba(255,255,255,.22)';
        rr(x, 100 + i * size + 4, gy, size - 8, size - 8, 8); x.fill();
      });
      text(x, `Recorde: ${D.best} dias  ·  ${D.shields} ${D.shields === 1 ? 'escudo' : 'escudos'}`, 30, w / 2, gy + size + 60, { a: 'center', c: '#ffffffcc' });
      frame(x, w, h); footer(x, w, h, D);
    },
    async semana(x, w, h, D, t = 1) {
      const L = look(); shade(x, w, h, .2, 1, .85); await header(x, w, h, D, 'Minha semana');
      const pad = 100, top = h * .4, bh = h * .28, mx = Math.max(1, ...D.week.map(d => d.t.pages)), k = Math.min(1, t * 1.3);
      text(x, S.headline || 'Semana de leitura', 70, w / 2, top - 90, { f: TF(), a: 'center', c: L.accent });
      const bw = (w - pad * 2) / 7, names = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
      D.week.forEach((d, i) => {
        const v = d.t.pages * k, H = (v / mx) * bh;
        x.fillStyle = CL.totals.amount(d.t, D.unit) >= CL.goal.on(d.d) ? L.accent : '#ffffff88';
        rr(x, pad + i * bw + 12, top + bh - Math.max(8, H), bw - 24, Math.max(8, H), 12); x.fill();
        text(x, names[CL.date.parseDay(d.d).getDay()], 26, pad + i * bw + bw / 2, top + bh + 44, { a: 'center', c: '#ffffffcc' });
        if (d.t.pages) text(x, String(d.t.pages), 26, pad + i * bw + bw / 2, top + bh - Math.max(8, H) - 14, { a: 'center' });
      });
      const y = top + bh + 140, cw = (w - pad * 2) / 3;
      stat(x, 'Páginas', String(D.weekPages), pad + cw / 2, y, 58, { a: 'center' });
      stat(x, 'Tempo', fmtMin(D.weekMinutes), pad + cw * 1.5, y, 58, { a: 'center' });
      stat(x, 'Chama', `${D.streak} d`, pad + cw * 2.5, y, 58, { a: 'center' });
      frame(x, w, h); footer(x, w, h, D);
    },
    async cronica(x, w, h, D) {
      const L = look(); dim(x, w, h, .52); await header(x, w, h, D, 'Crônica do mês');
      const story = h > 1500, pad = 100;
      const top = story ? 330 : 250;
      const title = S.headline || `Crônica de ${D.monthName}`;
      text(x, title, fit(x, title, story ? 74 : 62, w - 200, { f: F.title }), w / 2, top, { f: F.title, a: 'center', c: L.accent });
      ornament(x, w / 2, top + 46);
      const cw = (w - pad * 2) / 2, big = story ? 76 : 62, y0 = top + (story ? 150 : 120);
      stat(x, 'Páginas', D.monthPages.toLocaleString('pt-BR'), pad + cw / 2, y0, big, { a: 'center' });
      stat(x, 'Horas', fmtMin(D.monthMinutes), pad + cw * 1.5, y0, big, { a: 'center' });
      stat(x, 'Dias lendo', String(D.monthDays), pad + cw / 2, y0 + big * 2.4, big, { a: 'center' });
      stat(x, 'Vigílias', String(D.monthVigils), pad + cw * 1.5, y0 + big * 2.4, big, { a: 'center' });
      let y = y0 + big * 5;
      text(x, D.monthBooks ? `${D.monthBooks} ${D.monthBooks === 1 ? 'livro concluído' : 'livros concluídos'}` : 'Livros em andamento', 34, w / 2, y, { a: 'center', w: 800 });
      const list = D.monthBooks ? D.monthBookList : CL.books.reading();
      const n = Math.min(list.length, 4), cvw = story ? 190 : 150, gap = 24, total = n * cvw + (n - 1) * gap;
      for (let i = 0; i < n; i++) await cover(x, list[i], (w - total) / 2 + i * (cvw + gap), y + 40, cvw, cvw * 1.5, 8);
      frame(x, w, h); footer(x, w, h, D, `recorde de ${D.best} dias`);
    },
    async horadourada(x, w, h, D) {
      const L = look(), G = D.golden; dim(x, w, h, .55); await header(x, w, h, D, 'Minha hora dourada');
      const story = h > 1500, pad = 90, top = story ? 340 : 250;
      const head = G.start < 0 ? 'Ainda descobrindo' : `${G.start}h às ${G.end}h`;
      text(x, S.headline || head, story ? 96 : 80, w / 2, top + 40, { f: F.title, a: 'center', c: L.accent });
      const sub = G.start < 0 ? 'Registre algumas leituras para descobrir seu horário' : `${Math.round(G.share * 100)}% da minha leitura acontece nesse horário${G.bestDay >= 0 ? `, e ${CL.WEEKDAYS[G.bestDay]} é o dia mais forte` : ''}`;
      wrapped(x, sub, 32, w / 2, top + 110, w - 200, { a: 'center', c: '#ffffffdd', max: 3 });
      // gráfico das 24 horas
      const gy = top + (story ? 300 : 240), gh = story ? 380 : 300, bw = (w - pad * 2) / 24, mx = Math.max(1, ...G.hours);
      G.hours.forEach((v, hh) => {
        const H = Math.max(6, v / mx * gh), hot = G.start >= 0 && (hh === G.start || hh === (G.start + 1) % 24);
        x.fillStyle = hot ? L.accent : '#ffffff66'; rr(x, pad + hh * bw + 3, gy + gh - H, bw - 6, H, 6); x.fill();
      });
      [0, 6, 12, 18].forEach(hh => text(x, `${hh}h`, 24, pad + hh * bw + bw / 2, gy + gh + 40, { a: 'center', c: '#ffffffbb' }));
      // dias da semana
      const dy = gy + gh + (story ? 150 : 110), dw = (w - pad * 2) / 7, dmx = Math.max(1, ...G.days);
      G.days.forEach((v, i) => {
        const a = .15 + .85 * (v / dmx);
        x.fillStyle = i === G.bestDay ? L.accent : `rgba(255,255,255,${a * .8})`;
        rr(x, pad + i * dw + 8, dy, dw - 16, dw - 16, 14); x.fill();
        text(x, CL.WEEKDAYS[i].slice(0, 3), 24, pad + i * dw + dw / 2, dy + dw + 22, { a: 'center', c: '#ffffffcc' });
      });
      frame(x, w, h); footer(x, w, h, D, G.period ? `leitor da ${G.period}` : '');
    },
    async batalha(x, w, h, D, t = 1) {
      const b = D.battle, L = look(); dim(x, w, h, .5); await header(x, w, h, D, 'Batalha da semana');
      const vi = await svgImage(CL.villainSVG(b.villain, b.defeated, b.left / b.hp));
      const ow = await owlImage(D.owl.stage.id, b.defeated ? 'radiante' : 'feliz');
      const s = w * .4, top = h * .2;
      if (vi) x.drawImage(vi, w - s - 70, top, s, s);
      if (ow) x.drawImage(ow, 70, top + s * .3, s, s);
      text(x, 'VS', 90, w / 2, top + s * .72, { f: F.title, a: 'center', c: L.accent });
      let y = top + s + 200;
      wrapped(x, S.headline || (b.defeated ? `Vitória contra ${b.villain.name}!` : `Contra ${b.villain.name}`), 58, w / 2, y, w - 180, { f: F.title, a: 'center', max: 2 });
      y += 130;
      const pct = Math.min(1, b.dmg / b.hp) * Math.min(1, t * 1.3);
      x.fillStyle = 'rgba(255,255,255,.2)'; rr(x, 110, y, w - 220, 40, 20); x.fill();
      x.fillStyle = '#c8502a'; rr(x, 110, y, Math.max(40, (w - 220) * pct), 40, 20); x.fill();
      text(x, b.defeated ? `${Math.round(b.dmg)} de dano, ${Math.round(b.dmg - b.hp)} além da vida do vilão` : `${Math.round(b.dmg)} de ${b.hp} de vida já tirados`, 32, w / 2, y + 100, { a: "center", c: "#ffffffdd" });
      if (D.mult > 1) text(x, `Golpe ${D.mult}× hoje`, 46, w / 2, y + 170, { a: 'center', c: L.accent, w: 800 });
      frame(x, w, h); footer(x, w, h, D);
    }
  };
  DRAW.strava = DRAW.metricas; DRAW.sequencia = DRAW.chama;

  /* desenha uma arte completa num canvas */
  let fontsReady = null;
  CL.studio.render = async function (canvas, opts = {}) {
    const fmt = opts.format || S.format; const [w, h] = SIZES[fmt];
    canvas.width = w; canvas.height = h;
    const x = canvas.getContext('2d');
    if (!fontsReady) fontsReady = Promise.race([Promise.all(['700 60px Cinzel', '600 60px "Cormorant Garamond"', 'italic 600 60px "Cormorant Garamond"', '700 40px "Alegreya Sans"', '800 40px "Alegreya Sans"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
    await fontsReady;
    const z = opts.zoom || 1, bc = base(w, h, opts.filter || S.filter);
    x.drawImage(bc, -(w * (z - 1)) / 2, -(h * (z - 1)) / 2, w * z, h * z);
    const D = CL.studio.data();
    await (DRAW[opts.tpl || S.tpl] || DRAW.metricas)(x, w, h, D, opts.t ?? 1);
    return canvas;
  };

  /* carrossel: sequência de artes */
  CL.studio.slides = function () {
    return [{ tpl: 'livro' }, { tpl: 'metricas' }, { tpl: 'citacao' }, { tpl: 'chama' }, { tpl: 'trofeus' }, { tpl: 'cronica' }];
  };

  /* Reels: 9 segundos, três cenas */
  CL.studio.recordReel = async function (canvas, onProgress) {
    const [w, h] = SIZES.reels; canvas.width = w; canvas.height = h;
    if (!canvas.captureStream || !window.MediaRecorder) throw new Error('Este navegador não grava vídeo. No iPhone, atualize o iOS; no Android, use o Chrome.');
    const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const type = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 6e6 } : undefined);
    const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(res => rec.onstop = res);
    const scenes = [{ tpl: 'metricas', d: 3200 }, { tpl: 'citacao', d: 3400 }, { tpl: ['metricas', 'citacao'].includes(S.tpl) ? 'medalha' : S.tpl, d: 2600 }];
    const total = scenes.reduce((s, x) => s + x.d, 0);
    const off = document.createElement('canvas');
    rec.start(200);
    const t0 = performance.now();
    await new Promise(resolve => {
      const tick = async () => {
        const el = performance.now() - t0;
        if (el >= total) return resolve();
        let acc = 0, sc = scenes[0], st = 0;
        for (const s of scenes) { if (el < acc + s.d) { sc = s; st = (el - acc) / s.d; break; } acc += s.d; }
        await CL.studio.render(off, { format: 'reels', tpl: sc.tpl, t: st, zoom: 1 + st * .06 });
        const x = canvas.getContext('2d');
        x.drawImage(off, 0, 0);
        if (st < .12) { x.fillStyle = `rgba(0,0,0,${1 - st / .12})`; x.fillRect(0, 0, w, h); }
        onProgress && onProgress(el / total);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    rec.stop(); await done;
    const mime = (rec.mimeType || type || 'video/webm').split(';')[0];
    return new Blob(chunks, { type: mime });
  };

  /* entregar o arquivo: compartilhar, baixar ou mostrar para salvar */
  CL.deliver = async function (blob, filename) {
    const file = new File([blob], filename, { type: blob.type });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sociedade dos Leitores' }); return 'shared'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    try {
      if (window.claude && window.claude.use) {
        const dl = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 3000))]);
        if (dl) { await dl.save({ filename, data: blob }); return 'saved'; }
      }
    } catch (e) { console.warn(e); }
    if (!CL.inFrame) {
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); return 'downloaded'; } catch (e) { }
    }
    CL.showMedia(blob);
    return 'shown';
  };
})(window.CL);
