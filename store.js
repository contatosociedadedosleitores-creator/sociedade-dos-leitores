/* Sociedade dos Leitores: dados e regras do jogo. Tudo fica no aparelho. */
window.CL = window.CL || {};
(function (CL) {
  const KEY = 'sociedade-leitores-v1', OLD_KEY = 'coruja-leitora-v1';

  /* ---------- datas locais ---------- */
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const diffDays = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
  const weekStart = k => { const d = parseDay(k); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return dayKey(d); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  CL.date = { dayKey, parseDay, addDays, diffDays, weekStart, today: () => dayKey() };
  CL.uid = uid;

  /* ---------- estado ---------- */
  const fresh = () => ({
    v: 1,
    profile: { name: 'Leitor', owlName: 'Lumi', handle: '', created: dayKey() },
    settings: {
      goalUnit: 'pages',            // pages | minutes
      goalHistory: [{ from: '2000-01-01', value: 20 }],
      pomodoro: { focus: 25, rest: 5, strict: true },
      gemini: { key: '', model: 'gemini-flash-latest' },
      theme: ''
    },
    books: [],
    logs: [],
    trees: [],                      // sessões de Pomodoro
    kudos: {},                      // logId -> true
    chat: [],
    savedQuotes: [],
    seen: { achievements: [], defeated: [] },
    feed: {},                       // respostas guardadas do Conselho (listas, notícias, curadoria)
    recs: null                      // indicações do Oráculo
  });

  let state;
  let memoryOnly = false;
  function load() {
    try {
      const raw = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY);
      state = raw ? Object.assign(fresh(), JSON.parse(raw)) : fresh();
    } catch (e) { memoryOnly = true; state = fresh(); }
    const f = fresh();
    state.settings = Object.assign(f.settings, state.settings || {});
    state.settings.pomodoro = Object.assign(f.settings.pomodoro, state.settings.pomodoro || {});
    state.settings.gemini = Object.assign(f.settings.gemini, state.settings.gemini || {});
    state.seen = Object.assign(f.seen, state.seen || {});
    return state;
  }
  function save() {
    if (memoryOnly) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { CL.toast && CL.toast('Não consegui salvar no aparelho. Exporte um backup.'); }
  }
  CL.store = {
    get s() { return state; }, load, save, fresh,
    get memoryOnly() { return memoryOnly; },
    replace(obj) { state = Object.assign(fresh(), obj); save(); }
  };

  /* ---------- metas ---------- */
  function goalOn(day) {
    const h = state.settings.goalHistory.slice().sort((a, b) => a.from < b.from ? -1 : 1);
    let g = h[0].value;
    for (const x of h) if (x.from <= day) g = x.value;
    return Math.max(1, g);
  }
  function setGoal(value, unit) {
    const t = dayKey();
    const h = state.settings.goalHistory.filter(x => x.from !== t);
    if (unit && unit !== state.settings.goalUnit) {
      state.settings.goalUnit = unit;
      h.length = 0; h.push({ from: '2000-01-01', value });
    } else h.push({ from: t, value });
    state.settings.goalHistory = h;
    save();
  }
  CL.goal = { on: goalOn, set: setGoal, unit: () => state.settings.goalUnit, today: () => goalOn(dayKey()) };

  /* ---------- totais ---------- */
  function dayTotals() {
    const m = {};
    for (const l of state.logs) {
      const t = m[l.date] || (m[l.date] = { pages: 0, minutes: 0, logs: 0 });
      t.pages += l.pages || 0; t.minutes += l.minutes || 0; t.logs++;
    }
    return m;
  }
  const amount = (t, unit) => t ? (unit === 'minutes' ? t.minutes : t.pages) : 0;
  CL.totals = { byDay: dayTotals, amount };

  /* ---------- XP e corujinha ---------- */
  /* postos da Sociedade; o id guarda o desenho da coruja guardiã */
  const STAGES = [
    { id: 'ovo', name: 'Noviço', title: 'Noviço da Sociedade', xp: 0 },
    { id: 'filhote', name: 'Aprendiz', title: 'Aprendiz da Sociedade', xp: 300 },
    { id: 'aprendiz', name: 'Escudeiro', title: 'Escudeiro das Letras', xp: 1500 },
    { id: 'exploradora', name: 'Cavaleiro', title: 'Cavaleiro da Távola dos Livros', xp: 4000 },
    { id: 'sabia', name: 'Arquivista', title: 'Arquivista do Reino', xp: 9000 },
    { id: 'lendaria', name: 'Mestre', title: 'Mestre da Sociedade', xp: 18000 }
  ];
  function totalXP() {
    let xp = 0;
    for (const l of state.logs) xp += (l.pages || 0) * 10 + (l.minutes || 0) * 2;
    for (const t of state.trees) if (t.ok) xp += 25;
    const b = battleHistory();
    xp += b.filter(x => x.defeated).length * 300;
    const st = streakInfo();
    xp += st.rewardXP;
    xp += state.books.filter(x => x.status === 'lido').length * 200;
    return xp;
  }
  function owlInfo() {
    const xp = totalXP();
    let i = 0; while (i < STAGES.length - 1 && xp >= STAGES[i + 1].xp) i++;
    const cur = STAGES[i], next = STAGES[i + 1];
    const level = Math.floor(Math.sqrt(xp / 40)) + 1;
    const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
    const t = dayTotals()[dayKey()];
    const st = streakInfo();
    let mood = 'feliz';
    if (!t) mood = new Date().getHours() >= 18 ? 'sonolenta' : 'esperando';
    if (st.tired) mood = 'cansada';
    if (t && amount(t, CL.goal.unit()) >= CL.goal.today()) mood = 'radiante';
    return { xp, stage: cur, stageIndex: i, next, pct, level, mood, stages: STAGES };
  }
  CL.owl = { info: owlInfo, STAGES };

  /* ---------- sequência ----------
     Dia cumprido: total >= meta. A cada 7 dias cumpridos seguidos, ganha 1 escudo (máx 2).
     Dia de respiro: >= 25% da meta, 1 vez por semana, mantém a sequência.
     Sem escudo: a sequência cai, mas vira brasa. Ler o dobro da meta em até 2 dias reacende. */
  const STREAK_REWARDS = [3, 7, 14, 30, 60, 100, 200, 365];
  function streakInfo() {
    const unit = state.settings.goalUnit;
    const tot = dayTotals();
    const days = Object.keys(tot).sort();
    const today = dayKey();
    const res = { current: 0, best: 0, shields: 0, ember: null, tired: false, rewardXP: 0, events: [], todayDone: false, breatherUsedWeek: null, history: {} };
    if (!days.length) return res;
    let cur = 0, run = 0, shields = 0, ember = null, breatherWeek = null;
    for (let d = days[0]; d <= today; d = addDays(d, 1)) {
      const g = goalOn(d), a = amount(tot[d], unit);
      const isToday = d === today;
      if (a >= g) {
        if (ember && d <= ember.until && a >= 2 * g) { cur = ember.val; res.events.push({ d, t: 'reacendeu', v: ember.val }); }
        ember = null;
        cur++; run++;
        if (run % 7 === 0 && shields < 2) { shields++; res.events.push({ d, t: 'escudo' }); }
        if (STREAK_REWARDS.includes(cur)) { res.rewardXP += cur * 15; res.events.push({ d, t: 'marco', v: cur }); }
        res.history[d] = 'ok';
        if (isToday) res.todayDone = true;
      } else if (isToday) {
        res.history[d] = a > 0 ? 'parcial' : 'pendente';
      } else if (a >= 0.25 * g && breatherWeek !== weekStart(d) && cur > 0) {
        breatherWeek = weekStart(d); run = 0;
        res.history[d] = 'respiro'; res.events.push({ d, t: 'respiro' });
      } else if (shields > 0 && cur > 0) {
        shields--; run = 0;
        res.history[d] = 'escudo'; res.events.push({ d, t: 'usou-escudo' });
      } else {
        if (cur > 0) { ember = { val: cur, until: addDays(d, 2), broke: d }; res.events.push({ d, t: 'quebrou', v: cur }); }
        cur = 0; run = 0;
        res.history[d] = a > 0 ? 'parcial' : 'falta';
      }
      if (cur > res.best) res.best = cur;
    }
    if (ember && ember.until < today) ember = null;
    res.current = cur; res.shields = shields; res.ember = ember;
    res.breatherUsedWeek = breatherWeek === weekStart(today);
    res.tired = !!ember || (cur === 0 && days.length > 0 && !res.todayDone);
    res.nextReward = STREAK_REWARDS.find(x => x > cur) || null;
    return res;
  }
  CL.streak = { info: streakInfo, REWARDS: STREAK_REWARDS };

  /* ---------- batalhas semanais ---------- */
  const VILLAINS = [
    { id: 'preguica', name: 'Ogro da Preguiça', color: '#8a9a3b', line: 'Só mais cinco minutinhos de sono...' },
    { id: 'distracao', name: 'Dragão da Distração', color: '#c8502a', line: 'Olha a notificação!' },
    { id: 'procrastina', name: 'Bruxa da Procrastinação', color: '#6b4a8f', line: 'Amanhã você lê.' },
    { id: 'rolagem', name: 'Cavaleiro Sem Página', color: '#3b5b9a', line: 'Pra que ler se dá pra ver o resumo?' },
    { id: 'nevoa', name: 'Névoa do Esquecimento', color: '#7d8a91', line: 'Onde você parou mesmo?' },
    { id: 'cansaco', name: 'Gigante do Cansaço', color: '#8a6a52', line: 'Você merece descansar... para sempre.' },
    { id: 'excesso', name: 'Hidra das Mil Abas', color: '#a8325e', line: 'Cada aba é uma cabeça nova.' }
  ];
  const multFor = (a, g) => a >= 3 * g ? 3 : a >= 2 * g ? 2 : 1;
  function villainForWeek(ws) {
    const n = Math.floor(diffDays('2024-01-01', ws) / 7);
    return VILLAINS[((n % VILLAINS.length) + VILLAINS.length) % VILLAINS.length];
  }
  function battleFor(ws) {
    const unit = state.settings.goalUnit, tot = dayTotals();
    const g = goalOn(ws);
    const hp = Math.round(g * 7);
    let dmg = 0; const daily = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i), a = amount(tot[d], unit), gg = goalOn(d), m = multFor(a, gg);
      const hit = a * m; dmg += hit; daily.push({ d, a, m, hit });
    }
    return { ws, villain: villainForWeek(ws), hp, dmg, left: Math.max(0, hp - dmg), defeated: dmg >= hp, daily };
  }
  function battleHistory() {
    const days = Object.keys(dayTotals()).sort();
    if (!days.length) return [];
    const out = [];
    for (let w = weekStart(days[0]); w <= weekStart(dayKey()); w = addDays(w, 7)) out.push(battleFor(w));
    return out;
  }
  CL.battle = { current: () => battleFor(weekStart(dayKey())), history: battleHistory, multFor, VILLAINS };

  /* ---------- medalhas e troféus ----------
     Medalhas: dez linhagens com quatro graus (bronze, prata, ouro, lendária).
     Troféus: feitos únicos (vilões vencidos, postos alcançados, semanas e meses perfeitos, maratonas)
     e selos dos livros concluídos. */
  const TIERS = [
    { id: 'bronze', name: 'Bronze', color: '#b5733c', dark: '#7a4720' },
    { id: 'prata', name: 'Prata', color: '#b9c0c7', dark: '#6f7a84' },
    { id: 'ouro', name: 'Ouro', color: '#d9ad3c', dark: '#8f6a14' },
    { id: 'lendaria', name: 'Lendária', color: '#8e3fc0', dark: '#4e1d72' }
  ];
  const LINES = [
    { id: 'paginas', name: 'Medalha das Páginas', glyph: 'book', unit: 'páginas lidas', at: [100, 1000, 5000, 20000], v: c => c.pages },
    { id: 'chama', name: 'Medalha da Chama', glyph: 'flame', unit: 'dias seguidos no recorde', at: [7, 30, 100, 365], v: c => c.best },
    { id: 'vigilia', name: 'Medalha da Vigília', glyph: 'candle', unit: 'vigílias completas', at: [5, 25, 100, 365], v: c => c.vigils },
    { id: 'golpe', name: 'Medalha do Golpe Triplo', glyph: 'sword', unit: 'dias com o triplo da meta', at: [1, 5, 20, 50], v: c => c.triples },
    { id: 'livros', name: 'Medalha da Estante', glyph: 'books', unit: 'livros concluídos', at: [1, 10, 25, 50], v: c => c.read },
    { id: 'viloes', name: 'Medalha do Caçador', glyph: 'shield', unit: 'vilões derrotados', at: [1, 5, 15, 52], v: c => c.defeated },
    { id: 'horas', name: 'Medalha das Horas', glyph: 'hourglass', unit: 'horas de leitura', at: [10, 50, 200, 500], v: c => Math.floor(c.minutes / 60) },
    { id: 'escriba', name: 'Medalha do Escriba', glyph: 'quill', unit: 'trechos guardados', at: [5, 25, 100, 300], v: c => c.quotes },
    { id: 'coruja', name: 'Medalha da Coruja Noturna', glyph: 'moon', unit: 'leituras depois das 22h', at: [1, 10, 30, 100], v: c => c.night },
    { id: 'aurora', name: 'Medalha da Aurora', glyph: 'sun', unit: 'leituras antes das 7h', at: [1, 10, 30, 100], v: c => c.dawn }
  ];
  function counters() {
    const tot = dayTotals(), unit = state.settings.goalUnit;
    const st = streakInfo(), bh = battleHistory();
    let triples = 0, maratonas = 0;
    for (const d in tot) {
      if (multFor(amount(tot[d], unit), goalOn(d)) >= 3) triples++;
      if (tot[d].pages >= 100) maratonas++;
    }
    const hourOf = l => { const t = new Date(l.ts); return dayKey(t) === l.date ? t.getHours() : null; };
    return {
      logs: state.logs.length,
      pages: state.logs.reduce((s, l) => s + (l.pages || 0), 0),
      minutes: state.logs.reduce((s, l) => s + (l.minutes || 0), 0),
      best: st.best, triples, maratonas,
      defeated: bh.filter(b => b.defeated).length,
      read: state.books.filter(b => b.status === 'lido').length,
      vigils: state.trees.filter(t => t.ok).length,
      night: state.logs.filter(l => { const h = hourOf(l); return h != null && (h >= 22 || h < 4); }).length,
      dawn: state.logs.filter(l => { const h = hourOf(l); return h != null && h >= 4 && h < 7; }).length,
      quotes: state.logs.filter(l => l.quote).length + state.savedQuotes.length,
      bh, st, tot
    };
  }
  function medals(c = counters()) {
    const out = [];
    for (const L of LINES) {
      const v = L.v(c);
      L.at.forEach((n, i) => out.push({
        id: `${L.id}-${TIERS[i].id}`, line: L.id, name: `${L.name} de ${TIERS[i].name}`, short: L.name.replace('Medalha ', '').replace(/^d[aeo]s? /, ''),
        tier: TIERS[i], tierIndex: i, glyph: L.glyph, need: n, value: v, unit: L.unit, got: v >= n,
        desc: `${n.toLocaleString('pt-BR')} ${L.unit}`
      }));
    }
    return out;
  }
  /* a medalha mais alta de cada linhagem, ou a próxima a conquistar */
  function medalBoard(c = counters()) {
    const all = medals(c);
    return LINES.map(L => {
      const ms = all.filter(m => m.line === L.id);
      const got = ms.filter(m => m.got);
      const top = got[got.length - 1] || null, next = ms.find(m => !m.got) || null;
      return { line: L, top, next, pct: next ? Math.min(1, next.value / next.need) : 1 };
    });
  }
  function trophies(c = counters()) {
    const out = [];
    const wins = {};
    for (const b of c.bh) if (b.defeated) (wins[b.villain.id] = wins[b.villain.id] || []).push(b.ws);
    for (const v of VILLAINS) out.push({ id: 'vilao-' + v.id, kind: 'vilao', villain: v, name: `Troféu: ${v.name}`, desc: 'Derrote este vilão numa batalha semanal', got: !!wins[v.id], count: (wins[v.id] || []).length, when: (wins[v.id] || [])[0] });
    const xp = totalXP();
    STAGES.slice(1).forEach(sg => out.push({ id: 'posto-' + sg.id, kind: 'posto', stage: sg, name: `Brasão de ${sg.name}`, desc: `Alcance o posto de ${sg.title}`, got: xp >= sg.xp }));
    // semana perfeita: meta cumprida nos 7 dias de uma semana já encerrada ou a atual
    let perfect = 0;
    for (const b of c.bh) if (b.daily.every(d => d.a >= goalOn(d.d))) perfect++;
    out.push({ id: 'semana', kind: 'feito', glyph: 'calendar', name: 'Troféu da Semana Perfeita', desc: 'Cumpra a meta nos sete dias de uma semana', got: perfect > 0, count: perfect });
    // mês de ouro: meta todos os dias de um mês do calendário
    const months = {};
    for (const d in c.st.history) { const m = d.slice(0, 7); (months[m] = months[m] || []).push(c.st.history[d]); }
    let gold = 0;
    for (const m in months) { const [y, mo] = m.split('-').map(Number); const n = new Date(y, mo, 0).getDate(); if (months[m].filter(x => x === 'ok').length >= n) gold++; }
    out.push({ id: 'mes', kind: 'feito', glyph: 'crown', name: 'Troféu do Mês de Ouro', desc: 'Cumpra a meta em todos os dias de um mês', got: gold > 0, count: gold });
    out.push({ id: 'maratona', kind: 'feito', glyph: 'books', name: 'Troféu da Maratona', desc: 'Leia 100 páginas ou mais num só dia', got: c.maratonas > 0, count: c.maratonas });
    out.push({ id: 'centena', kind: 'feito', glyph: 'flame', name: 'Troféu da Chama Centenária', desc: 'Chegue a 100 dias seguidos', got: c.best >= 100 });
    return out;
  }
  function seals() {
    return state.books.filter(b => b.status === 'lido').sort((x, y) => (x.finished || '') < (y.finished || '') ? 1 : -1)
      .map(b => ({ id: 'selo-' + b.id, kind: 'selo', book: b, name: `Selo: ${b.title}`, when: b.finished, got: true }));
  }
  /* lista única de honrarias conquistadas, para detectar novidades */
  function earnedIds() {
    const c = counters();
    return medals(c).filter(m => m.got).map(m => m.id).concat(trophies(c).filter(t => t.got).map(t => t.id));
  }
  function byId(id) {
    const c = counters();
    return medals(c).find(m => m.id === id) || trophies(c).find(t => t.id === id) || seals().find(s => s.id === id) || null;
  }
  CL.honors = { TIERS, LINES, counters, medals, medalBoard, trophies, seals, earnedIds, byId };
  // compatibilidade com telas antigas
  CL.ach = { list: () => medals().map(m => ({ id: m.id, name: m.name, got: m.got })) };
  function achievements() { return earnedIds().map(id => ({ id, got: true })); }

  /* ---------- hora dourada ----------
     Soma páginas (ou minutos) por dia da semana e hora, a partir do horário real de cada registro. */
  function golden() {
    const unit = state.settings.goalUnit;
    const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
    const hours = Array(24).fill(0), days = Array(7).fill(0);
    let n = 0;
    for (const l of state.logs) {
      const t = new Date(l.ts); if (dayKey(t) !== l.date && l.source !== 'pomodoro') continue;
      const w = unit === 'minutes' ? (l.minutes || 0) : (l.pages || 0) || (l.minutes || 0) / 2;
      if (!w) continue;
      // um registro feito ao fim da leitura conta na hora em que ela começou
      const start = new Date(l.ts - (l.minutes || 0) * 60000);
      const wd = (start.getDay() + 6) % 7, h = start.getHours();
      grid[wd][h] += w; hours[h] += w; days[wd] += w; n++;
    }
    let bestH = -1, bestV = 0;
    for (let h = 0; h < 24; h++) { const v = hours[h] + hours[(h + 1) % 24]; if (v > bestV) { bestV = v; bestH = h; } }
    let bestD = -1, bestDV = 0; days.forEach((v, i) => { if (v > bestDV) { bestDV = v; bestD = i; } });
    const total = hours.reduce((a, b) => a + b, 0);
    const period = bestH < 0 ? '' : bestH < 6 ? 'madrugada' : bestH < 12 ? 'manhã' : bestH < 18 ? 'tarde' : 'noite';
    return { grid, hours, days, samples: n, start: bestH, end: (bestH + 2) % 24, share: total ? bestV / total : 0, bestDay: bestD, period, enough: n >= 5 };
  }
  CL.golden = golden;
  CL.WEEKDAYS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

  /* ---------- livros ---------- */
  function bookPct(b) {
    if (!b) return 0;
    if (b.format === 'kindle' || !b.totalPages) return Math.min(100, b.pct || 0);
    return Math.min(100, Math.round(((b.page || 0) / b.totalPages) * 1000) / 10);
  }
  CL.books = {
    pct: bookPct,
    get: id => state.books.find(b => b.id === id),
    reading: () => state.books.filter(b => b.status === 'lendo')
  };

  /* ---------- registrar leitura ---------- */
  CL.addLog = function (entry) {
    const before = {
      owl: owlInfo(), streak: streakInfo(), battle: battleFor(weekStart(entry.date || dayKey())),
      ach: achievements().filter(a => a.got).map(a => a.id)
    };
    const l = Object.assign({ id: uid(), date: dayKey(), ts: Date.now(), pages: 0, minutes: 0 }, entry);
    state.logs.push(l);
    const b = CL.books.get(l.bookId);
    if (b) {
      if (b.status === 'quero') { b.status = 'lendo'; b.started = b.started || l.date; }
      if (l.toPage != null) b.page = l.toPage;
      if (l.toPct != null) b.pct = l.toPct;
      if (bookPct(b) >= 100 && b.status !== 'lido') { b.status = 'lido'; b.finished = l.date; l.finished = true; }
    }
    save();
    const after = {
      owl: owlInfo(), streak: streakInfo(), battle: battleFor(weekStart(l.date)),
      ach: achievements().filter(a => a.got).map(a => a.id)
    };
    const tot = dayTotals()[l.date];
    const unit = state.settings.goalUnit;
    const a = amount(tot, unit), g = goalOn(l.date);
    return {
      log: l, before, after,
      xpGain: after.owl.xp - before.owl.xp,
      dmg: after.battle.dmg - before.battle.dmg,
      mult: multFor(a, g), dayAmount: a, goal: g,
      newAch: after.ach.filter(x => !before.ach.includes(x)),
      evolved: after.owl.stageIndex > before.owl.stageIndex,
      defeated: after.battle.defeated && !before.battle.defeated,
      finishedBook: !!l.finished
    };
  };

  /* ---------- estatísticas ---------- */
  CL.stats = function () {
    const tot = dayTotals();
    const today = dayKey();
    const week = [];
    for (let i = 6; i >= 0; i--) { const d = addDays(today, -i); week.push({ d, t: tot[d] || { pages: 0, minutes: 0 } }); }
    const pages = state.logs.reduce((s, l) => s + (l.pages || 0), 0);
    const minutes = state.logs.reduce((s, l) => s + (l.minutes || 0), 0);
    const wp = week.reduce((s, x) => s + x.t.pages, 0), wm = week.reduce((s, x) => s + x.t.minutes, 0);
    return {
      week, pages, minutes, weekPages: wp, weekMinutes: wm,
      pace: minutes ? Math.round(pages / (minutes / 60)) : 0,
      read: state.books.filter(b => b.status === 'lido').length,
      year: state.books.filter(b => b.status === 'lido' && (b.finished || '').slice(0, 4) === today.slice(0, 4)).length
    };
  };
})(window.CL);
