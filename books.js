/* Busca de livros e capas: Open Library e Google Books, gratuitos e sem chave. */
window.CL = window.CL || {};
(function (CL) {
  const T = 9000;
  const withTimeout = (p, ms = T) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('tempo esgotado')), ms))]);

  async function openLibrary(q) {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=key,title,author_name,cover_i,number_of_pages_median,isbn,first_publish_year`;
    const r = await withTimeout(fetch(url));
    if (!r.ok) throw new Error('Open Library ' + r.status);
    const j = await r.json();
    return (j.docs || []).map(d => ({
      title: d.title, author: (d.author_name || [])[0] || '',
      totalPages: d.number_of_pages_median || 0,
      cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '',
      isbn: (d.isbn || [])[0] || '', year: d.first_publish_year || '', src: 'Open Library'
    }));
  }
  async function googleBooks(q) {
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12&printType=books`;
    const r = await withTimeout(fetch(url));
    if (!r.ok) throw new Error('Google Books ' + r.status);
    const j = await r.json();
    return (j.items || []).map(it => {
      const v = it.volumeInfo || {};
      let cover = (v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail)) || '';
      if (cover) cover = cover.replace('http://', 'https://').replace('&edge=curl', '').replace('zoom=1', 'zoom=2');
      const isbn = (v.industryIdentifiers || []).find(x => x.type === 'ISBN_13') || (v.industryIdentifiers || [])[0];
      return {
        title: v.title + (v.subtitle ? ': ' + v.subtitle : ''), author: (v.authors || [])[0] || '',
        totalPages: v.pageCount || 0, cover, isbn: isbn ? isbn.identifier : '',
        year: (v.publishedDate || '').slice(0, 4), src: 'Google Books', genre: (v.categories || [])[0] || ''
      };
    });
  }
  CL.searchBooks = async function (q) {
    const res = await Promise.allSettled([googleBooks(q), openLibrary(q)]);
    const out = [], seen = new Set();
    for (const r of res) if (r.status === 'fulfilled') for (const b of r.value) {
      const k = (b.title + '|' + b.author).toLowerCase().replace(/\W+/g, '');
      if (seen.has(k)) { const ex = out.find(x => (x.title + '|' + x.author).toLowerCase().replace(/\W+/g, '') === k); if (ex && !ex.cover && b.cover) ex.cover = b.cover; if (ex && !ex.totalPages) ex.totalPages = b.totalPages; continue; }
      seen.add(k); out.push(b);
    }
    if (!out.length && res.every(r => r.status === 'rejected')) throw new Error('sem conexão');
    return out;
  };

  /* guarda a capa como imagem dentro do app, para aparecer sem internet */
  CL.cacheCover = async function (url, max = 480) {
    try {
      const r = await withTimeout(fetch(url, { mode: 'cors' }), 12000);
      if (!r.ok) return '';
      const blob = await r.blob();
      return await shrink(blob, max);
    } catch (e) { return ''; }
  };
  function shrink(blob, max) {
    return new Promise(res => {
      const img = new Image();
      const u = URL.createObjectURL(blob);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        // capas de 1x1 (sem imagem) da Open Library
        if (img.width < 10) return res('');
        try { res(c.toDataURL('image/jpeg', .82)); } catch (e) { res(''); }
      };
      img.onerror = () => { URL.revokeObjectURL(u); res(''); };
      img.src = u;
    });
  }
  CL.shrinkImage = shrink;

  /* HTML da capa: imagem salva, link remoto ou capa gerada */
  CL.coverHTML = function (b, esc) {
    const src = b.coverData || b.cover || '';
    const { a, c } = CL.genCover(b);
    const gen = `<div class="gen" style="background:linear-gradient(160deg,${a},${c})"><span>${esc(b.title || '')}</span><small>${esc(b.author || '')}</small></div>`;
    if (!src) return `<div class="cover">${gen}</div>`;
    return `<div class="cover">${gen}<img src="${esc(src)}" alt="" loading="lazy"></div>`;
  };
})(window.CL);
