/* Companheiro de leitura: três motores.
   1) Claude, quando o app abre como prévia dentro do Claude (usa a conta de quem abre).
   2) Google Gemini, quando o app está hospedado e você cola uma chave gratuita do Google AI Studio.
   3) Guia local, que funciona sem internet. */
window.CL = window.CL || {};
(function (CL) {
  let claudeSample = null;
  CL.ai = {
    ready: false,
    engines() {
      const g = CL.store.s.settings.gemini;
      return { claude: !!claudeSample, gemini: !!(g.key && navigator.onLine), local: true };
    },
    label() {
      const e = this.engines();
      return e.claude ? 'Claude' : e.gemini ? 'Gemini' : 'Guia local (sem internet)';
    }
  };
  // a prévia dentro do Claude oferece o motor "sample"
  (async () => {
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        claudeSample = await window.claude.use('sample');
      }
    } catch (e) { claudeSample = null; }
    CL.ai.ready = true;
    document.dispatchEvent(new Event('cl-ai'));
  })();

  const SYSTEM = `Você é a coruja guardiã e oráculo do app Sociedade dos Leitores, um clube de leitura com tema medieval. Pode usar um toque leve de linguagem medieval, sem exagero. Escreva em português do Brasil, com frases curtas, calorosas e diretas. Nunca use travessões. Nunca dê spoilers além da porcentagem que o leitor já leu. Quando citar um trecho de livro, cite apenas trechos reais e conhecidos, sempre com autor e obra; se não tiver certeza da redação exata, diga isso. Não invente dados.`;

  function ctx() {
    const s = CL.store.s;
    const lendo = CL.books.reading().map(b => `${b.title}${b.author ? ' de ' + b.author : ''} (${CL.books.pct(b)}% lido)`).join('; ') || 'nenhum livro em andamento';
    const lidos = s.books.filter(b => b.status === 'lido').slice(-8).map(b => b.title).join('; ') || 'nenhum ainda';
    const quero = s.books.filter(b => b.status === 'quero').map(b => b.title).join('; ') || 'lista vazia';
    const st = CL.streak.info(), owl = CL.owl.info();
    return `Contexto do leitor: lendo agora: ${lendo}. Lidos recentemente: ${lidos}. Quer ler: ${quero}. Meta diária: ${CL.goal.today()} ${CL.goal.unit() === 'minutes' ? 'minutos' : 'páginas'}. Sequência atual: ${st.current} dias. Posto na Sociedade: ${owl.stage.title}, nível ${owl.level}.`;
  }

  async function viaGemini(system, msgs, images) {
    const g = CL.store.s.settings.gemini;
    const contents = msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
    if (images && images.length) {
      const last = contents[contents.length - 1];
      for (const b of images) last.parts.push({ inline_data: { mime_type: b.type || 'image/jpeg', data: await blobToB64(b) } });
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(g.model || 'gemini-flash-latest')}:generateContent?key=${encodeURIComponent(g.key)}`;
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents }) });
    if (!r.ok) throw new Error('Gemini respondeu ' + r.status);
    const j = await r.json();
    const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!text) throw new Error('Resposta vazia');
    return text;
  }
  async function viaClaude(system, msgs, images, onText) {
    const list = msgs.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));
    // o primeiro turno leva as instruções
    const firstUser = list.findIndex(m => m.role === 'user');
    if (firstUser >= 0) list[firstUser] = { role: 'user', content: system + '\n\n' + list[firstUser].content };
    while (list.length && list[0].role !== 'user') list.shift();
    const opts = { cache: false, modelTier: 'quick' };
    if (onText) opts.onText = ({ text }) => onText(text);
    if (images && images.length) {
      try { const lim = await claudeSample.limits(); if (lim && lim.images) opts.images = images; } catch (e) { }
    }
    const r = await claudeSample(list, opts);
    return (r.text || '').trim();
  }
  function blobToB64(b) {
    return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(b); });
  }

  /* pergunta genérica: tenta os motores na ordem e cai para o guia local */
  CL.ai.ask = async function ({ prompt, history = [], images = null, onText = null, localFallback }) {
    const system = SYSTEM + '\n' + ctx();
    const msgs = history.concat([{ role: 'user', content: prompt }]);
    const e = CL.ai.engines();
    if (e.claude) {
      try { return { text: await viaClaude(system, msgs, images, onText), engine: 'Claude' }; } catch (err) { console.warn(err); }
    }
    if (e.gemini) {
      try { return { text: await viaGemini(system, msgs, images), engine: 'Gemini' }; } catch (err) { console.warn(err); }
    }
    return { text: (localFallback || localCoach)(prompt), engine: 'Guia local' };
  };

  /* ---------- guia local ---------- */
  const QUESTIONS = {
    inicio: [
      'O que te fez escolher este livro agora?',
      'Qual personagem chamou sua atenção até aqui, e por quê?',
      'Que expectativa você tem para o resto da história?',
      'Como o autor começou: com ação, com um lugar ou com uma voz? O que isso te causou?'
    ],
    meio: [
      'Alguma decisão de um personagem te irritou? O que você faria no lugar dele?',
      'Que tema parece estar por trás da história até aqui?',
      'Teve uma frase que você quis sublinhar? Anote no registro como citação.',
      'O livro está te puxando ou você está empurrando? O que mudaria isso?'
    ],
    fim: [
      'Se você tivesse que resumir o livro em uma frase, qual seria?',
      'O que este livro mudou no seu jeito de ver alguma coisa?',
      'Para quem você indicaria este livro, e para quem não indicaria?',
      'Que nota você dá, e o que faltou para a nota máxima?'
    ]
  };
  const TIPS = [
    'Deixe o livro à vista, no lugar onde você costuma pegar o celular.',
    'Comece com cinco páginas. Começar é a parte mais difícil, e o resto costuma vir junto.',
    'Leia sempre no mesmo horário por uma semana. O hábito gosta de rotina.',
    'Use o Pomodoro: 25 minutos sem notificações valem mais que uma hora picada.',
    'Anote uma frase por sessão. Isso fixa a leitura e vira conteúdo para o Instagram.',
    'Se travou num livro, troque por um mais leve por alguns dias. Ler pouco é melhor que não ler.'
  ];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function localCoach(prompt) {
    const p = (prompt || '').toLowerCase();
    const s = CL.store.s, st = CL.streak.info(), b = CL.books.reading()[0];
    const g = CL.goal.today(), unit = CL.goal.unit() === 'minutes' ? 'minutos' : 'páginas';
    const today = CL.totals.amount(CL.totals.byDay()[CL.date.today()], CL.goal.unit());
    if (/(ler a seguir|recomend|indic|próximo livro|proximo livro)/.test(p)) {
      const q = s.books.filter(x => x.status === 'quero');
      if (!q.length) return 'Sua lista "Quero ler" está vazia. Adicione alguns livros na Biblioteca e eu te ajudo a escolher. Sem internet eu não consigo buscar novidades.';
      const short = q.slice().sort((a, c) => (a.totalPages || 999) - (c.totalPages || 999))[0];
      return `Da sua lista, eu começaria por "${short.title}"${short.totalPages ? `, que tem ${short.totalPages} páginas` : ''}. Um livro mais curto dá uma vitória rápida e alimenta a sequência.`;
    }
    if (/(meta|motiv|preguiça|preguica|desanim|sem vontade)/.test(p)) {
      const falta = Math.max(0, g - today);
      return falta > 0
        ? `Faltam ${falta} ${unit} para a meta de hoje. Que tal um Pomodoro curto de 15 minutos? Sua sequência está em ${st.current} dias e eu quero ver ela crescer.\n\nDica: ${pick(TIPS)}`
        : `Meta de hoje cumprida! Se dobrar, o dano no vilão da semana dobra também. Sua sequência está em ${st.current} dias.`;
    }
    if (/(resum|como fui|sessão|sessao|semana)/.test(p)) {
      const sx = CL.stats();
      return `Nos últimos 7 dias você leu ${sx.weekPages} páginas em ${sx.weekMinutes} minutos. ${sx.pace ? `Seu ritmo médio é de ${sx.pace} páginas por hora. ` : ''}Sequência atual: ${st.current} dias, recorde: ${st.best}.`;
    }
    if (b) {
      const pct = CL.books.pct(b);
      const fase = pct < 30 ? 'inicio' : pct < 80 ? 'meio' : 'fim';
      return `Sobre "${b.title}" (${pct}% lido), uma pergunta para pensar:\n\n${pick(QUESTIONS[fase])}\n\nQuando a internet voltar, posso conversar com mais profundidade.`;
    }
    return `Estou no modo sem internet, então respondo com o que sei do seu histórico.\n\nDica de hoje: ${pick(TIPS)}`;
  }
  CL.ai.localCoach = localCoach;
  CL.ai.QUESTIONS = QUESTIONS;

  /* ---------- citações para uma foto ---------- */
  CL.ai.rankQuotes = function (feat) {
    const want = [];
    if (feat) {
      if (feat.bright > .62) want.push('luz', 'alegria'); else if (feat.bright < .35) want.push('noite', 'interior');
      if (feat.warm > .06) want.push('calor', 'amor'); else if (feat.warm < -.04) want.push('frio', 'mar');
      if (feat.green > .38) want.push('natureza');
      if (feat.blue > .4) want.push('mar');
      if (feat.sat < .15) want.push('cidade', 'frio');
    }
    const cur = CL.books.reading()[0];
    const own = CL.store.s.logs.filter(l => l.quote).slice(-6).reverse().map(l => {
      const b = CL.books.get(l.bookId);
      return { t: l.quote, a: b ? (b.author || '') : '', o: b ? b.title : '', own: true, score: 3 };
    });
    const saved = CL.store.s.savedQuotes.map(q => ({ ...q, own: true, score: 2.5 }));
    const bank = CL.QUOTES.map(q => ({ ...q, score: q.tags.filter(t => want.includes(t)).length + (q.tags.includes('leitura') ? .3 : 0) + Math.random() * .4 }));
    if (cur) for (const q of bank) if (cur.author && q.a.includes(cur.author.split(' ').slice(-1)[0])) q.score += 2;
    const seen = new Set();
    return own.concat(saved, bank).sort((a, b) => b.score - a.score).filter(q => { const k = q.t.toLowerCase().replace(/\W+/g, ''); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  };

  CL.ai.quotesFromAI = async function (imageBlob, mood) {
    const prompt = `Olhe a foto que acompanha esta mensagem${mood ? ` (clima percebido: ${mood})` : ''} e sugira 4 citações literárias reais que combinem com ela, para um post de leitura no Instagram. Prefira autores brasileiros e de língua portuguesa, e use o livro que estou lendo se houver trecho conhecido. Responda só em JSON: [{"t":"citação","a":"autor","o":"obra"}]. Use apenas citações que você tem certeza de que existem.`;
    const r = await CL.ai.ask({ prompt, images: imageBlob ? [imageBlob] : null, localFallback: () => '' });
    if (r.engine === 'Guia local' || !r.text) return null;
    const m = r.text.match(/\[[\s\S]*\]/);
    if (!m) return null;
    try {
      const arr = JSON.parse(m[0]);
      return arr.filter(x => x && x.t).slice(0, 6).map(x => ({ t: String(x.t), a: String(x.a || ''), o: String(x.o || ''), ai: r.engine }));
    } catch (e) { return null; }
  };

  /* ---------- busca na web com fontes ----------
     Na prévia dentro do Claude: Claude com busca na web.
     No app hospedado: Gemini com Google Search, usando a chave do próprio leitor.
     Sem os dois, não há busca: o app mostra as fontes oficiais para abrir. */
  let limitsCache = null;
  async function claudeLimits() {
    if (!claudeSample) return {};
    if (limitsCache) return limitsCache;
    try { limitsCache = (await claudeSample.limits()) || {}; } catch (e) { limitsCache = {}; }
    return limitsCache;
  }
  CL.ai.canSearch = async function () {
    if (!navigator.onLine) return null;
    if (claudeSample && (await claudeLimits()).webSearch) return 'Claude com busca na web';
    if (CL.store.s.settings.gemini.key) return 'Gemini com Google Search';
    return null;
  };
  function parseJSON(text) {
    if (!text) return null;
    const m = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const body = m[1];
    const a = body.indexOf('{'), b = body.indexOf('[');
    const start = a < 0 ? b : b < 0 ? a : Math.min(a, b);
    if (start < 0) return null;
    const open = body[start], close = open === '{' ? '}' : ']';
    const end = body.lastIndexOf(close);
    try { return JSON.parse(body.slice(start, end + 1)); } catch (e) { return null; }
  }
  CL.ai.parseJSON = parseJSON;
  const okUrl = u => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u);
  CL.ai.okUrl = okUrl;
  CL.ai.search = async function (prompt) {
    const eng = await CL.ai.canSearch();
    if (!eng) throw new Error('sem busca');
    const sys = 'Você pesquisa para o app Sociedade dos Leitores. Português do Brasil, sem travessões. Use somente o que encontrar nas fontes da busca; nunca invente títulos, posições, datas ou notícias. Se não encontrar, diga que não encontrou.';
    if (eng.startsWith('Claude')) {
      const r = await claudeSample([{ role: 'user', content: sys + '\n\n' + prompt }], { webSearch: true, modelTier: 'default', cache: false });
      const sources = (r.sources || []).filter(s => okUrl(s.url)).map(s => ({ url: s.url, title: String(s.title || s.url) }));
      return { text: r.text || '', value: parseJSON(r.text || ''), sources, engine: eng };
    }
    const g = CL.store.s.settings.gemini;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(g.model || 'gemini-flash-latest')}:generateContent`;
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': g.key }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], tools: [{ google_search: {} }] }) });
    if (!res.ok) throw new Error('Gemini respondeu ' + res.status);
    const j = await res.json();
    const cand = (j.candidates || [])[0] || {};
    const text = ((cand.content || {}).parts || []).map(p => p.text || '').join('');
    const chunks = ((cand.groundingMetadata || {}).groundingChunks || []).map(c => c.web).filter(Boolean);
    const sources = chunks.filter(w => okUrl(w.uri)).map(w => ({ url: w.uri, title: String(w.title || w.uri) }));
    return { text, value: parseJSON(text), sources, engine: eng };
  };

  /* ---------- guia de leitura ao adicionar um livro ---------- */
  function pacing(b) {
    const unit = CL.goal.unit(), g = CL.goal.today();
    const left = b.totalPages ? Math.max(0, b.totalPages - (b.page || Math.round((b.pct || 0) / 100 * b.totalPages))) : 0;
    const pace = CL.stats().pace || 30;
    const perDay = unit === 'minutes' ? Math.round(g / 60 * pace) : g;
    const days = left && perDay ? Math.ceil(left / perDay) : 0;
    const vigils = left ? Math.ceil(left / Math.max(5, pace * 25 / 60)) : 0;
    return { left, perDay, days, vigils, pace };
  }
  CL.ai.pacing = pacing;
  function localGuide(b) {
    const p = pacing(b);
    const lines = [`## Ritmo da sua jornada`];
    if (p.left) lines.push(`- Faltam ${p.left} páginas. Lendo cerca de ${p.perDay} por dia, você termina em uns ${p.days} dias.`, `- No seu ritmo atual de ${p.pace} páginas por hora, isso dá umas ${p.vigils} vigílias de 25 minutos.`);
    else lines.push('- Informe o total de páginas para eu calcular em quantos dias você termina.');
    lines.push('', '## Para observar sem spoiler',
      '- Como o livro começa: com uma voz, um lugar ou uma cena? Isso costuma dizer muito sobre o resto.',
      '- Que personagem desperta mais perguntas em você nos primeiros capítulos?',
      '- Anote as palavras e referências que você não conhece. Elas viram uma boa lista para pesquisar depois.',
      '', '## Perguntas por etapa',
      `- No começo: ${QUESTIONS.inicio[0]}`, `- No meio: ${QUESTIONS.meio[1]}`, `- No fim: ${QUESTIONS.fim[0]}`,
      '', '## Para o seu bookstagram',
      '- Uma foto do livro no lugar onde você mais lê, com a arte de Métricas.',
      '- Um trecho marcante por semana, com a arte de Citação.',
      '- Ao terminar, a arte de Resenha com a sua nota.',
      '', 'Este guia foi feito sem internet. Quando a conexão voltar, gere de novo para receber contexto da obra e do autor.');
    return lines.join('\n');
  }
  CL.ai.guide = async function (b) {
    const p = pacing(b);
    const prompt = `Monte um guia de leitura para o livro "${b.title}"${b.author ? `, de ${b.author}` : ''}${b.totalPages ? `, ${b.totalPages} páginas` : ''}. O leitor ainda não leu além de ${CL.books.pct(b)}%. Não revele nada da trama além do que aparece na contracapa.
Use exatamente estas seções, cada uma começando com "## ":
## Por que ler (2 ou 3 frases)
## Contexto da obra e do autor (época, lugar, por que importa)
## Para observar sem spoiler (4 itens)
## Ritmo da sua jornada (use estes números: faltam ${p.left || 'número desconhecido de'} páginas, ${p.perDay} páginas por dia, cerca de ${p.days || '?'} dias, ${p.vigils || '?'} vigílias de 25 minutos)
## Perguntas por etapa (uma para o começo, uma para o meio, uma para o fim)
## Vocabulário e referências úteis (3 a 5 itens)
## Para o seu bookstagram (3 ideias de post)
Itens começam com "- ". Se você não conhece bem este livro, diga isso no começo e fique no que é seguro, sem inventar fatos.`;
    const r = await CL.ai.ask({ prompt, localFallback: () => localGuide(b) });
    return { text: r.text.replace(/—/g, ','), engine: r.engine, at: Date.now() };
  };

  /* ---------- indicações do Oráculo ---------- */
  function profileText() {
    const s = CL.store.s;
    const fmt = b => `${b.title}${b.author ? ' (' + b.author + ')' : ''}${b.rating ? ', nota ' + b.rating : ''}${b.genre ? ', ' + b.genre : ''}`;
    const gh = CL.golden();
    return [
      `Lidos: ${s.books.filter(b => b.status === 'lido').map(fmt).join('; ') || 'nenhum'}`,
      `Lendo: ${s.books.filter(b => b.status === 'lendo').map(fmt).join('; ') || 'nenhum'}`,
      `Abandonados: ${s.books.filter(b => b.status === 'abandonado').map(fmt).join('; ') || 'nenhum'}`,
      `Quer ler: ${s.books.filter(b => b.status === 'quero').map(fmt).join('; ') || 'nenhum'}`,
      `Ritmo: ${CL.stats().pace || '?'} páginas por hora. Lê mais à ${gh.period || 'qualquer hora'}.`
    ].join('\n');
  }
  CL.ai.recommend = async function () {
    const prompt = `Você é o Oráculo da Sociedade dos Leitores. Com base no histórico abaixo, indique 6 livros reais que este leitor ainda não tem na estante. Para cada um, explique em uma frase o motivo ligado ao histórico dele (um livro com nota alta, um autor, um tema, um abandonado que mostra o que evitar, o ritmo ou o horário de leitura). Prefira livros com edição em português.
${profileText()}
Responda só em JSON: [{"titulo":"","autor":"","motivo":""}]`;
    const r = await CL.ai.ask({ prompt, localFallback: () => '' });
    if (r.engine === 'Guia local' || !r.text) return null;
    const v = parseJSON(r.text);
    if (!Array.isArray(v)) return null;
    return { items: v.filter(x => x && x.titulo).slice(0, 8).map(x => ({ title: String(x.titulo), author: String(x.autor || ''), why: String(x.motivo || '').replace(/—/g, ',') })), engine: r.engine, at: Date.now() };
  };
  CL.ai.localRecs = function () {
    const s = CL.store.s, q = s.books.filter(b => b.status === 'quero');
    const lovedAuthors = new Set(s.books.filter(b => b.rating >= 4 && b.author).map(b => b.author));
    const pace = CL.stats().pace || 30;
    return q.map(b => {
      let score = 0, why = [];
      if (lovedAuthors.has(b.author)) { score += 3; why.push(`você deu nota alta para outro livro de ${b.author}`); }
      if (b.totalPages && b.totalPages <= pace * 6) { score += 1; why.push(`dá para ler em cerca de ${Math.ceil(b.totalPages / pace)} horas no seu ritmo`); }
      return { title: b.title, author: b.author, why: why.length ? why.join(' e ').replace(/^./, c => c.toUpperCase()) + '.' : 'Está na sua lista de quero ler.', id: b.id, score };
    }).sort((a, b) => b.score - a.score).slice(0, 6);
  };

  /* ---------- legenda para o post ---------- */
  CL.ai.localCaption = function (D, tpl) {
    const b = D.book || D.finished;
    const parts = [];
    if (tpl === 'resenha' && b) parts.push(`Terminei ${b.title}${b.author ? ', de ' + b.author : ''}.${b.rating ? ' Minha nota: ' + '★'.repeat(b.rating) + '.' : ''}`, b.review || '');
    else if (tpl === 'medalha' || tpl === 'trofeus') parts.push(`Nova honraria na Sociedade dos Leitores. ${D.honorName || ''}`.trim());
    else if (tpl === 'chama') parts.push(`${D.streak} dias seguidos de leitura. A chama continua acesa.`);
    else if (tpl === 'cronica') parts.push(`Minha crônica de ${D.monthName}: ${D.monthPages} páginas, ${D.monthBooks} ${D.monthBooks === 1 ? 'livro concluído' : 'livros concluídos'}.`);
    else parts.push(`Hoje foram ${D.pages} páginas${D.minutes ? ` em ${D.minutes} minutos` : ''}${b ? ` de ${b.title}` : ''}.`, D.streak > 1 ? `Sequência de ${D.streak} dias.` : '');
    parts.push('', 'E vocês, o que estão lendo?', '', '#SociedadeDosLeitores #bookstagram #bookstagrambrasil #leitura #livros #metadeleitura');
    return parts.filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n').trim();
  };
  CL.ai.caption = async function (D, tpl) {
    const b = D.book || D.finished;
    const prompt = `Escreva uma legenda de Instagram para um post de bookstagram com a arte "${tpl}". Dados: ${JSON.stringify({ livro: b ? b.title : '', autor: b ? b.author : '', nota: b ? b.rating : '', resenha: b ? b.review : '', paginasHoje: D.pages, minutosHoje: D.minutes, sequencia: D.streak, posto: D.owl.stage.title, honraria: D.honorName || '', mes: D.monthName, paginasMes: D.monthPages })}.
Tom: elegante, pessoal e direto, como um leitor que ama livros. Até 5 frases curtas, sem travessões, sem spoilers, termine com uma pergunta para os seguidores. Depois, numa linha separada, 8 hashtags em português e inglês, incluindo #SociedadeDosLeitores. Não invente citações.`;
    const r = await CL.ai.ask({ prompt, localFallback: () => CL.ai.localCaption(D, tpl) });
    return { text: r.text.replace(/—/g, ','), engine: r.engine };
  };
})(window.CL);
