/* Conselho da Sociedade: o feed de curadoria.
   Listas e notícias só aparecem quando vêm de uma fonte real, e a fonte fica visível.
   O que é escrito por IA vem marcado como curadoria ou resumo por IA, nunca como ranking. */
window.CL = window.CL || {};
(function (CL) {
  const S = () => CL.store.s;
  const year = () => new Date().getFullYear();
  const keep = (k, v) => { S().feed[k] = Object.assign({ at: Date.now() }, v); CL.store.save(); return S().feed[k]; };
  const timeout = (p, ms = 60000) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('tempo esgotado')), ms))]);

  /* fontes oficiais, para abrir quando não houver busca */
  const SOURCES = [
    { name: 'PublishNews (lista Nielsen de mais vendidos no Brasil)', url: 'https://www.publishnews.com.br/' },
    { name: 'The New York Times Best Sellers', url: 'https://www.nytimes.com/books/best-sellers/' },
    { name: 'Open Library, livros em alta', url: 'https://openlibrary.org/trending/daily' }
  ];

  /* em alta no mundo: Open Library, direto e sem chave */
  async function openLibraryTrending(period = 'weekly') {
    const r = await timeout(fetch(`https://openlibrary.org/trending/${period}.json?limit=10`), 12000);
    if (!r.ok) throw new Error('Open Library ' + r.status);
    const j = await r.json();
    const items = (j.works || []).slice(0, 10).map((w, i) => ({
      pos: i + 1, title: String(w.title || ''), author: String((w.author_name || [])[0] || ''),
      cover: w.cover_i ? `https://covers.openlibrary.org/b/id/${w.cover_i}-M.jpg` : '',
      url: w.key ? `https://openlibrary.org${w.key}` : ''
    })).filter(x => x.title);
    if (!items.length) throw new Error('lista vazia');
    return keep('ol-' + period, { items, source: { name: 'Open Library', url: `https://openlibrary.org/trending/${period === 'weekly' ? 'weekly' : period}` }, note: period === 'yearly' ? 'Mais procurados e lidos pelos usuários da Open Library nos últimos 12 meses.' : 'Mais procurados e lidos pelos usuários da Open Library nos últimos 7 dias.' });
  }

  /* listas de mais vendidos com busca na web */
  const LISTS = {
    'br-semana': { name: 'Mais vendidos no Brasil, semana', ask: () => `Encontre a lista de livros mais vendidos no Brasil mais recente publicada pelo PublishNews com dados da Nielsen (pode ser a lista geral ou a de ficção). Traga as 10 primeiras posições exatamente como aparecem na fonte.` },
    'br-ano': { name: `Mais vendidos no Brasil em ${year()}`, ask: () => `Encontre o ranking mais recente dos livros mais vendidos no Brasil no acumulado de ${year()} (PublishNews e Nielsen, ou outra fonte do mercado editorial brasileiro). Traga até 10 posições exatamente como aparecem na fonte.` },
    'mundo-semana': { name: 'Mais vendidos no mundo, semana', ask: () => `Encontre a lista mais recente de best-sellers do The New York Times (Combined Print & E-Book Fiction ou Hardcover Fiction). Traga as 10 primeiras posições exatamente como aparecem na fonte, com títulos em inglês.` },
    'mundo-ano': { name: `Mais vendidos no mundo em ${year()}`, ask: () => `Encontre um ranking real dos livros mais vendidos de ${year()} (por exemplo Publishers Weekly com dados da Circana BookScan, ou outra fonte confiável do mercado editorial). Traga até 10 posições exatamente como aparecem na fonte.` }
  };
  async function bestsellers(kind) {
    const L = LISTS[kind];
    const prompt = `${L.ask()}
Responda só em JSON: {"lista":[{"posicao":1,"titulo":"","autor":""}],"fonte":"nome da fonte","referencia":"semana ou período da lista, como a fonte informa","url":"endereço da página da lista"}.
Se não encontrar uma lista real, responda {"lista":[],"fonte":"","referencia":"","url":""}.`;
    const r = await timeout(CL.ai.search(prompt));
    const v = r.value || {};
    const items = (Array.isArray(v.lista) ? v.lista : []).slice(0, 10).map((x, i) => ({ pos: Number(x.posicao) || i + 1, title: String(x.titulo || ''), author: String(x.autor || '') })).filter(x => x.title);
    const src = [];
    if (CL.ai.okUrl(v.url)) src.push({ url: v.url, title: String(v.fonte || v.url) });
    for (const s of r.sources) if (!src.some(x => x.url === s.url)) src.push(s);
    // sem fonte, não mostramos a lista
    return keep('list-' + kind, { items: src.length ? items : [], sources: src.slice(0, 5), ref: String(v.referencia || ''), sourceName: String(v.fonte || ''), engine: r.engine });
  }

  /* notícias do mundo dos livros */
  async function news() {
    const prompt = `Busque notícias reais dos últimos 15 dias sobre livros, literatura e mercado editorial, no Brasil e no mundo (lançamentos, prêmios literários, feiras, autores). Traga de 6 a 8 notícias diferentes.
Responda só em JSON: [{"titulo":"","resumo":"duas frases com suas palavras","fonte":"nome do veículo","url":"endereço da notícia","data":"data como aparece na fonte"}].`;
    const r = await timeout(CL.ai.search(prompt));
    const arr = Array.isArray(r.value) ? r.value : [];
    const items = arr.map(x => ({ title: String(x.titulo || ''), summary: String(x.resumo || '').replace(/—/g, ','), source: String(x.fonte || ''), url: CL.ai.okUrl(x.url) ? x.url : '', date: String(x.data || '') }))
      .filter(x => x.title && (x.url || x.source));
    // só fica a notícia que traz o endereço da fonte
    const shown = items.filter(x => x.url);
    return keep('news', { items: shown.slice(0, 8), sources: r.sources.slice(0, 8), engine: r.engine });
  }

  /* curadoria da Sociedade: listas temáticas feitas por IA a partir do seu gosto */
  async function curadoria() {
    const s = S();
    const gosto = s.books.filter(b => b.status === 'lido' || b.status === 'lendo').map(b => b.title + (b.author ? ' (' + b.author + ')' : '')).join('; ') || 'ainda sem histórico';
    const prompt = `Monte uma curadoria da Sociedade dos Leitores com 3 listas temáticas, com nomes evocativos e um toque medieval (por exemplo "Para noites de vigília"). Cada lista tem 4 livros reais, com edição em português sempre que possível, e um motivo curto para cada. Considere o gosto do leitor: ${gosto}. Evite livros que ele já leu.
Responda só em JSON: [{"tema":"","intro":"uma frase","livros":[{"titulo":"","autor":"","porque":""}]}]`;
    const r = await CL.ai.ask({ prompt, localFallback: () => '' });
    if (r.engine === 'Guia local') throw new Error('sem IA');
    const v = CL.ai.parseJSON(r.text);
    if (!Array.isArray(v)) throw new Error('resposta inválida');
    const lists = v.slice(0, 4).map(l => ({ theme: String(l.tema || ''), intro: String(l.intro || '').replace(/—/g, ','), books: (l.livros || []).slice(0, 5).map(b => ({ title: String(b.titulo || ''), author: String(b.autor || ''), why: String(b.porque || '').replace(/—/g, ',') })).filter(b => b.title) })).filter(l => l.theme && l.books.length);
    return keep('curadoria', { lists, engine: r.engine });
  }
  /* curadoria que já vem no app, para quando não houver IA nem internet */
  const LOCAL = [
    { theme: 'Clássicos brasileiros para começar a jornada', intro: 'Livros curtos ou envolventes para criar o hábito com a nossa literatura.', books: [
      { title: 'A hora da estrela', author: 'Clarice Lispector', why: 'Curto e intenso, cabe em poucas vigílias.' },
      { title: 'Vidas secas', author: 'Graciliano Ramos', why: 'Prosa seca e precisa, capítulos que se leem quase como contos.' },
      { title: 'Dom Casmurro', author: 'Machado de Assis', why: 'Um narrador que convida o leitor a desconfiar dele.' },
      { title: 'Triste fim de Policarpo Quaresma', author: 'Lima Barreto', why: 'Humor e crítica ao Brasil da Primeira República.' }] },
    { theme: 'Para noites de vigília', intro: 'Histórias que pedem silêncio e uma vela acesa.', books: [
      { title: 'O nome da rosa', author: 'Umberto Eco', why: 'Um mistério dentro de uma abadia medieval e sua biblioteca.' },
      { title: 'O Hobbit', author: 'J. R. R. Tolkien', why: 'A aventura que abre a porta da Terra-média.' },
      { title: 'A sombra do vento', author: 'Carlos Ruiz Zafón', why: 'Um cemitério de livros esquecidos em Barcelona.' },
      { title: 'Ficções', author: 'Jorge Luis Borges', why: 'Contos curtos, um por noite, com labirintos e bibliotecas infinitas.' }] },
    { theme: 'Grandes travessias', intro: 'Livros longos para quem quer um desafio de muitas semanas.', books: [
      { title: 'Grande sertão: veredas', author: 'João Guimarães Rosa', why: 'A travessia mais famosa da literatura brasileira.' },
      { title: 'Cem anos de solidão', author: 'Gabriel García Márquez', why: 'Gerações de uma família num lugar inesquecível.' },
      { title: 'Os miseráveis', author: 'Victor Hugo', why: 'Um épico sobre justiça e compaixão.' },
      { title: 'Dom Quixote', author: 'Miguel de Cervantes', why: 'O cavaleiro que leu livros demais.' }] }
  ];

  /* resumo e resenha de um livro */
  async function review(title, author) {
    const prompt = `Para o livro "${title}"${author ? `, de ${author}` : ''}, escreva:
1) um resumo sem spoiler, de até 5 frases, como na contracapa;
2) uma resenha crítica de até 6 frases, com pontos fortes, pontos fracos e para quem é indicado.
Se você não conhece bem este livro, diga isso e não invente. Sem travessões.
Responda só em JSON: {"resumo":"","resenha":"","conhece":true}`;
    const r = await CL.ai.ask({ prompt, localFallback: () => '' });
    if (r.engine === 'Guia local') throw new Error('sem IA');
    const v = CL.ai.parseJSON(r.text) || {};
    const out = { title, author, summary: String(v.resumo || '').replace(/—/g, ','), review: String(v.resenha || '').replace(/—/g, ','), known: v.conhece !== false, engine: r.engine };
    if (!out.summary && !out.review) throw new Error('resposta vazia');
    S().feed.reviews = [out].concat((S().feed.reviews || []).filter(x => x.title !== title)).slice(0, 12);
    CL.store.save();
    return out;
  }

  /* dicas do Conselho, uma por dia */
  const TIPS = [
    ['Deixe o livro no caminho', 'Coloque o livro onde você costuma pegar o celular. A mão vai até ele sem pensar.'],
    ['Cinco páginas para começar', 'Prometa só cinco páginas. Começar é a parte difícil, e o resto costuma vir junto.'],
    ['Leia na sua hora dourada', 'Repita o mesmo horário por uma semana. O app mostra em Troféus quando você mais lê.'],
    ['Uma frase por vigília', 'Guarde um trecho a cada sessão. Fixa a leitura e vira post de citação.'],
    ['Troque de livro sem culpa', 'Se travou, leia algo mais leve por uns dias. Abandonar também é escolha de leitor.'],
    ['Audiolivro também conta', 'No trânsito ou na cozinha, registre os minutos ouvidos para manter a chama acesa.'],
    ['Prepare a próxima leitura', 'Tenha sempre o próximo livro escolhido. A pausa entre livros é onde o hábito se perde.'],
    ['Dobre a meta no fim de semana', 'Sábado e domingo são bons para o dano 2× no vilão e para recuperar a brasa.']
  ];
  const tipOfDay = () => { const n = CL.date.diffDays('2024-01-01', CL.date.today()); return TIPS[((n % TIPS.length) + TIPS.length) % TIPS.length]; };

  CL.conselho = { SOURCES, LISTS, LOCAL, TIPS, openLibraryTrending, bestsellers, news, curadoria, review, tipOfDay };
})(window.CL);
