/* Sociedade dos Leitores: telas e interação. */
window.CL = window.CL || {};
(function (CL) {
  const $ = (s, r = document) => r.querySelector(s);
  const pt = n => String(n).replace('.', ',');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  CL.esc = esc;
  CL.inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  const S = () => CL.store.s;
  const unitName = (n, u = CL.goal.unit()) => u === 'minutes' ? (n === 1 ? 'minuto' : 'minutos') : (n === 1 ? 'página' : 'páginas');
  const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`;
  const fmtDate = k => { const d = CL.date.parseDay(k); const t = CL.date.today(); if (k === t) return 'Hoje'; if (k === CL.date.addDays(t, -1)) return 'Ontem'; return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }); };
  const fmtWhen = ts => new Date(ts).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const hh = h => `${String(h).padStart(2, '0')}h`;
  const ext = (url, label) => CL.ai.okUrl(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label || url)}</a>` : esc(label || '');

  /* texto com "## seções" e "- itens", sem HTML vindo de fora */
  function mdLite(t) {
    const out = []; let list = false;
    const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    for (const raw of String(t || '').split('\n')) {
      const l = raw.trim();
      if (/^[-*•]\s+/.test(l)) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${inline(l.replace(/^[-*•]\s+/, ''))}</li>`); continue; }
      if (list) { out.push('</ul>'); list = false; }
      if (!l) continue;
      if (/^#{1,4}\s+/.test(l)) out.push(`<h4>${inline(l.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, ''))}</h4>`);
      else out.push(`<p>${inline(l)}</p>`);
    }
    if (list) out.push('</ul>');
    return out.join('');
  }

  /* ---------- aviso, folhas, mídia ---------- */
  CL.toast = function (msg, ms = 2600) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), ms);
  };
  function sheet(html, onMount) {
    closeSheet();
    const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'sheet';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
    bg.addEventListener('click', e => { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
    onMount && onMount(bg);
    const f = bg.querySelector('input,select,textarea,button'); f && f.focus({ preventScroll: true });
    return bg;
  }
  function closeSheet() { const s = $('#sheet'); s && s.remove(); }
  CL.closeSheet = closeSheet;
  CL.showMedia = function (blob) {
    const url = URL.createObjectURL(blob);
    const isVid = blob.type.startsWith('video');
    sheet(`<h2>Pronto para salvar</h2>
      <p class="muted small">Toque e segure ${isVid ? 'o vídeo' : 'a imagem'} para salvar na galeria e depois publique no Instagram.</p>
      ${isVid ? `<video src="${url}" controls playsinline loop style="width:100%;border-radius:14px"></video>` : `<img src="${url}" alt="Arte gerada" style="width:100%;border-radius:14px">`}
      <button class="btn alt wide" data-act="close" style="margin-top:12px">Fechar</button>`);
  };
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest('.cover')) t.remove(); }, true);

  /* ---------- casca ---------- */
  const TABS = [['hoje', 'Salão', 'castle'], ['ler', 'Vigília', 'candle'], ['livros', 'Estante', 'books'], ['feed', 'Conselho', 'scroll'], ['estudio', 'Estúdio', 'camera']];
  const ROUTES = ['hoje', 'ler', 'livros', 'feed', 'estudio', 'trofeus', 'oraculo', 'ajustes'];
  function route() { let h = (location.hash || '').slice(1); if (h === 'companheiro') h = 'oraculo'; return ROUTES.includes(h) ? h : 'hoje'; }
  function shell() {
    const r = route();
    document.querySelector('#tabs').innerHTML = `<div class="in">${TABS.map(([id, n, ic]) => `<a href="#${id}" class="${r === id ? 'on' : ''}" aria-label="${n}">${CL.icon(ic)}<span>${n}</span></a>`).join('')}</div>`;
    document.querySelectorAll('.topbar [data-route]').forEach(a => a.classList.toggle('on', a.dataset.route === r));
    $('#net').className = 'net' + (navigator.onLine ? '' : ' off');
    $('#net').textContent = navigator.onLine ? 'On-line' : 'Off-line';
  }
  function render() {
    shell();
    const r = route();
    const view = { hoje: vHoje, ler: vLer, livros: vLivros, feed: vFeed, estudio: vEstudio, trofeus: vTrofeus, oraculo: vOraculo, ajustes: vAjustes }[r];
    $('#view').innerHTML = view();
    after[r] && after[r]();
  }
  CL.render = render;
  const after = {};
  let searchEngine = null;
  const refreshSearch = () => CL.ai.canSearch().then(e => { const changed = e !== searchEngine; searchEngine = e; if (changed && route() === 'feed') render(); }).catch(() => { });

  /* ---------- SALÃO (Hoje) ---------- */
  function vHoje() {
    const s = S(), owl = CL.owl.info(), st = CL.streak.info(), bt = CL.battle.current();
    const unit = CL.goal.unit(), goal = CL.goal.today();
    const t = CL.totals.byDay()[CL.date.today()];
    const a = CL.totals.amount(t, unit);
    const pct = Math.min(1, a / goal);
    const C = 2 * Math.PI * 52;
    const mult = CL.battle.multFor(a, goal);
    const reading = CL.books.reading();
    const nextTxt = owl.next ? `Faltam ${owl.next.xp - owl.xp} XP para ${owl.next.title}` : 'Posto máximo da Sociedade';
    const days = []; for (let i = 13; i >= 0; i--) days.push(CL.date.addDays(CL.date.today(), -i));
    const toDouble = Math.max(0, goal * 2 - a), toTriple = Math.max(0, goal * 3 - a);
    const tip = a >= goal ? (mult >= 3 ? 'Golpe triplo! O vilão sente cada página.' : `Leia mais ${mult < 2 ? toDouble : toTriple} ${unitName(2)} para ${mult < 2 ? 'dobrar' : 'triplicar'} o dano de hoje.`) : 'Cumpra a missão de hoje e dê seu golpe no vilão.';
    const board = CL.honors.medalBoard();
    const recent = board.filter(x => x.top).map(x => x.top).sort((p, q) => q.tierIndex - p.tierIndex).slice(0, 4);
    const gd = CL.golden();
    const [tipT, tipB] = CL.conselho.tipOfDay();
    return `
    <section class="hero"><div class="wrap">
      <div>
        <p class="stage" style="margin:0 0 10px">${esc(owl.stage.title)} · nível ${owl.level}</p>
        <h1 class="owlname">${esc(s.profile.owlName)}</h1>
        <p style="opacity:.92;margin:4px 0 0">${moodLine(owl.mood, st)}</p>
        <div class="xpbar" aria-label="Experiência"><i style="width:${Math.round(owl.pct * 100)}%"></i></div>
        <p class="tiny" style="opacity:.85;margin:0">${owl.xp} XP · ${esc(nextTxt)}</p>
        <div class="chips">
          <span class="chip">${CL.icon('flame')} chama de ${plural(st.current, 'dia', 'dias')}</span>
          <span class="chip">${CL.icon('shield')} ${plural(st.shields, 'escudo', 'escudos')}</span>
          ${st.ember ? `<span class="chip warn">Brasa: leia ${goal * 2} ${unitName(2)} até ${fmtDate(st.ember.until).toLowerCase()} para reacender ${st.ember.val} dias</span>` : ''}
        </div>
      </div>
      <div class="owlstage bob">${CL.owlSVG(owl.stage.id, owl.mood)}</div>
    </div></section>

    <div class="wrap">
      <section class="sec">
        <div class="card goalcard">
          <div class="ring">
            <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" stroke="var(--line)" stroke-width="12" fill="none"/>
            <circle cx="60" cy="60" r="52" stroke="${pct >= 1 ? 'var(--gold)' : 'var(--wine)'}" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
            <div class="lbl"><div><b>${a}</b><span class="tiny muted">de ${goal} ${unitName(goal)}</span></div></div>
          </div>
          <div>
            <p class="kicker">Missão do dia</p>
            <h2 style="margin-bottom:6px">${a >= goal ? 'Missão cumprida' : a > 0 ? `Faltam ${goal - a} ${unitName(goal - a)}` : `Ler ${goal} ${unitName(goal)}`}</h2>
            <p class="muted small" style="margin-top:0">${esc(tip)}</p>
            <div class="row">
              <button class="btn" data-act="log">${CL.icon('plus', 'width="20"')} Registrar leitura</button>
              <a class="btn alt" href="#ler">${CL.icon('candle', 'width="20"')} Acender vela</a>
            </div>
          </div>
        </div>
      </section>

      <section class="sec">
        <h2>Batalha da semana</h2>
        <div class="card battle">
          <div class="villain ${bt.defeated ? '' : 'bob'}">${CL.villainSVG(bt.villain, bt.defeated, bt.left / bt.hp)}</div>
          <div>
            <h3 style="margin:0">${esc(bt.villain.name)}</h3>
            <p class="small muted" style="margin:2px 0 0">${bt.defeated ? 'Derrotado! Na segunda chega um novo inimigo ao reino.' : `“${esc(bt.villain.line)}”`}</p>
            <div class="hp" aria-label="Vida do vilão"><i style="width:${Math.round((bt.left / bt.hp) * 100)}%"></i></div>
            <p class="tiny muted" style="margin:0">Vida ${Math.round(bt.left)} de ${bt.hp} · dano da semana ${Math.round(bt.dmg)}</p>
            <div class="mult"><span class="${a >= goal ? 'on' : ''}">1× missão</span><span class="${mult >= 2 ? 'on' : ''}">2× dano</span><span class="${mult >= 3 ? 'on' : ''}">3× dano</span></div>
          </div>
        </div>
      </section>

      ${reading.length ? `<section class="sec"><h2>Jornadas em curso</h2><div class="shelf">${reading.map(bookCard).join('')}</div></section>` : `
      <section class="sec"><div class="card"><h3>Comece pela sua estante</h3><p class="muted small">Adicione o livro que você está lendo. A Sociedade prepara um guia de leitura para ele.</p><a class="btn" href="#livros">Adicionar livro</a></div></section>`}

      <section class="sec">
        <h2>Chama do farol</h2>
        <div class="card">
          <div class="row" style="justify-content:space-between">
            <div class="stat"><b>${st.current}</b><span>dias seguidos</span></div>
            <div class="stat"><b>${st.best}</b><span>recorde</span></div>
            <div class="stat"><b>${st.nextReward || '-'}</b><span>próxima recompensa</span></div>
          </div>
          <div class="days14">
            ${days.map(d => { const h = st.history[d]; const c = h === 'ok' ? 'var(--gold)' : h === 'escudo' || h === 'respiro' ? 'var(--sky)' : h === 'parcial' ? 'var(--wine-soft)' : 'var(--line)'; return `<i title="${esc(fmtDate(d))}: ${esc(h || 'sem leitura')}" style="background:${c}"></i>`; }).join('')}
          </div>
          <p class="tiny muted" style="margin:0">Dourado: missão cumprida. Azul: escudo ou dia de respiro. Vinho: leitura parcial.</p>
          <button class="btn ghost small" data-act="rules" style="margin-top:10px">Regras do reino</button>
        </div>
      </section>

      <section class="sec grid2 tight">
        <a class="card linkcard" href="#trofeus">
          <span class="kicker">Hora dourada</span>
          ${gd.enough ? `<b class="big2">${hh(gd.start)} às ${hh(gd.end)}</b><span class="small muted">é quando você mais lê${gd.bestDay >= 0 ? `, com destaque para ${CL.WEEKDAYS[gd.bestDay]}` : ''}.</span>` : `<b class="big2">Em formação</b><span class="small muted">Com ${5 - gd.samples > 0 ? 5 - gd.samples : 0} leituras a mais eu descubro seu horário.</span>`}
        </a>
        <a class="card linkcard" href="#trofeus">
          <span class="kicker">Salão dos Troféus</span>
          ${recent.length ? `<div class="mini-medals">${recent.map(m => `<span title="${esc(m.name)}">${CL.medalSVG(m)}</span>`).join('')}</div>` : `<b class="big2">0 medalhas</b><span class="small muted">A primeira vem com 100 páginas.</span>`}
        </a>
      </section>

      <section class="sec">
        <div class="card oraclecard">
          <div style="width:72px">${CL.owlSVG(owl.stage.id, 'feliz')}</div>
          <div><h3 style="margin:0 0 4px">Consulte o Oráculo</h3>
          <p class="small muted" style="margin:0 0 8px">Perguntas sem spoiler, plano para terminar e indicações pelo seu histórico.</p>
          <a class="btn small" href="#oraculo">${CL.icon('sparkle', 'width="18"')} Abrir o Oráculo</a></div>
        </div>
      </section>

      <section class="sec"><div class="card tip"><span class="kicker">Dica do Conselho</span><h3>${esc(tipT)}</h3><p class="small" style="margin:0">${esc(tipB)}</p></div></section>
    </div>`;
  }
  function moodLine(m, st) {
    return {
      radiante: 'Missão cumprida! A Sociedade celebra contigo.',
      feliz: 'Que tal mais um capítulo hoje?',
      esperando: 'A guardiã aguarda a leitura de hoje.',
      sonolenta: 'A noite caiu. Umas páginas à luz da vela?',
      cansada: st.ember ? 'A chama apagou, mas a brasa ainda está quente.' : 'O salão está silencioso sem as suas leituras.'
    }[m] || '';
  }
  function bookCard(b) {
    const p = CL.books.pct(b);
    return `<button class="book" data-act="book" data-id="${esc(b.id)}">${CL.coverHTML(b, esc)}<div class="pbar"><i style="width:${p}%"></i></div><div class="t">${esc(b.title)}</div><div class="a">${pt(p)}%${b.author ? ' · ' + esc(b.author) : ''}</div></button>`;
  }
  /* ---------- registrar leitura ---------- */
  function logSheet(prefill = {}) {
    const s = S(); const books = s.books.filter(b => b.status !== 'lido' || b.id === prefill.bookId);
    const sel = prefill.bookId || (CL.books.reading()[0] || books[0] || {}).id || '';
    sheet(`<h2>Registrar leitura</h2>
      <form id="logf">
        <label for="lb">Livro</label>
        <select id="lb">${books.map(b => `<option value="${esc(b.id)}" ${b.id === sel ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}<option value="">Sem livro (leitura avulsa)</option></select>
        <div id="lprog"></div>
        <div class="grid2">
          <div><label for="lm">Minutos lendo</label><input id="lm" type="number" inputmode="numeric" min="0" value="${esc(prefill.minutes ?? '')}" placeholder="0"></div>
          <div><label for="ld">Dia</label><select id="ld"><option value="${CL.date.today()}">Hoje</option><option value="${CL.date.addDays(CL.date.today(), -1)}">Ontem</option></select></div>
        </div>
        <label for="lq">Uma frase que marcou (opcional)</label>
        <textarea id="lq" placeholder="O trecho vira sugestão no Estúdio"></textarea>
        <label for="ln">Nota (opcional)</label>
        <input id="ln" placeholder="Como foi a leitura?">
        <button class="btn wide" style="margin-top:16px" type="submit">Salvar e atacar o vilão</button>
      </form>`, bg => {
      const lb = $('#lb', bg);
      const prog = () => {
        const b = CL.books.get(lb.value);
        const box = $('#lprog', bg);
        if (!b) { box.innerHTML = `<label for="lp">Páginas lidas</label><input id="lp" type="number" inputmode="numeric" min="0" placeholder="0">`; return; }
        if (b.format === 'kindle' || !b.totalPages) {
          box.innerHTML = `<label for="lpct">Agora estou em (%)</label><input id="lpct" type="number" inputmode="decimal" min="0" max="100" step="0.1" value="${esc(prefill.toPct ?? '')}" placeholder="Antes: ${CL.books.pct(b)}%">
          ${b.totalPages ? `<p class="tiny muted">Com ${b.totalPages} páginas, cada 1% vale cerca de ${(b.totalPages / 100).toFixed(1)} páginas.</p>` : `<label for="ltot">Total de páginas do livro (para contar a meta)</label><input id="ltot" type="number" inputmode="numeric" min="1" placeholder="ex.: 320">`}`;
        } else {
          box.innerHTML = `<div class="grid2"><div><label for="lpg">Parei na página</label><input id="lpg" type="number" inputmode="numeric" min="0" max="${b.totalPages}" placeholder="Antes: ${b.page || 0}"></div>
          <div><label for="lp">ou li (páginas)</label><input id="lp" type="number" inputmode="numeric" min="0" placeholder="0"></div></div>
          <p class="tiny muted">${b.totalPages} páginas no total, você está em ${CL.books.pct(b)}%.</p>`;
        }
      };
      lb.addEventListener('change', prog); prog();
      $('#logf', bg).addEventListener('submit', e => {
        e.preventDefault();
        const b = CL.books.get(lb.value);
        const num = id => { const el = $('#' + id, bg); return el && el.value !== '' ? Number(el.value) : null; };
        let pages = num('lp') || 0, toPage = null, toPct = null;
        if (b) {
          const tot = num('ltot'); if (tot) b.totalPages = tot;
          if (b.format === 'kindle' || !b.totalPages) {
            const pc = num('lpct');
            if (pc != null) { toPct = Math.max(0, Math.min(100, pc)); const d = toPct - (b.pct || 0); if (b.totalPages && d > 0) pages = Math.round(d / 100 * b.totalPages); }
          } else {
            const pg = num('lpg');
            if (pg != null) { toPage = Math.max(0, Math.min(b.totalPages, pg)); pages = Math.max(0, toPage - (b.page || 0)); }
            else if (pages) toPage = Math.min(b.totalPages, (b.page || 0) + pages);
          }
        }
        const minutes = num('lm') || 0;
        if (!pages && !minutes && toPct == null) { CL.toast('Informe páginas, porcentagem ou minutos.'); return; }
        const res = CL.addLog({ bookId: b ? b.id : '', pages, minutes, toPage, toPct, date: $('#ld', bg).value, quote: $('#lq', bg).value.trim(), note: $('#ln', bg).value.trim(), source: prefill.source || 'manual' });
        closeSheet(); celebrate(res);
      });
    });
  }
  CL.logSheet = logSheet;

  function celebrate(r) {
    const owl = r.after.owl, bt = r.after.battle;
    const names = r.newAch.map(id => (CL.honors.byId(id) || {}).name).filter(Boolean);
    const el = document.createElement('div'); el.className = 'celebrate';
    el.innerHTML = `<div style="max-width:440px;width:100%">
      <div style="width:min(220px,55vw);margin:0 auto" class="bob">${CL.owlSVG(owl.stage.id, 'radiante')}</div>
      <div class="big">+${r.xpGain} XP</div>
      ${r.dmg > 0 ? `<div class="dmg">${r.mult > 1 ? `Golpe ${r.mult}×! ` : ''}${Math.round(r.dmg)} de dano em ${esc(bt.villain.name)}</div>` : ''}
      ${r.defeated ? `<p style="font-size:20px;font-weight:900">Vilão derrotado! +300 XP de recompensa.</p>` : ''}
      ${r.evolved ? `<p style="font-size:20px;font-weight:900">${esc(S().profile.owlName)} agora é ${esc(owl.stage.title)}!</p>` : ''}
      ${r.finishedBook ? `<p style="font-size:20px;font-weight:900">Livro concluído! Selo de cera no seu salão e +200 XP.</p>` : ''}
      <p>${r.dayAmount >= r.goal ? `Missão cumprida. Chama acesa há ${plural(r.after.streak.current, 'dia', 'dias')}.` : `Hoje: ${r.dayAmount} de ${r.goal} ${unitName(r.goal)}.`}</p>
      ${names.length ? `<p><b>Nova honraria:</b> ${esc(names.join(', '))}</p>` : ''}
      <div class="row" style="justify-content:center;margin-top:16px">
        <button class="btn gold" data-act="post" data-id="${esc(r.log.id)}">${CL.icon('camera', 'width="20"')} Criar post disso</button>
        <button class="btn alt" data-act="closecel">Continuar</button>
      </div></div>`;
    document.body.appendChild(el);
    try { navigator.vibrate && navigator.vibrate([40, 60, 40]); } catch (e) { }
    render();
  }

  /* ---------- VIGÍLIA: Pomodoro da vela ---------- */
  const PKEY = 'sociedade-leitores-vela', OLD_PKEY = 'coruja-leitora-pomo';
  let pomo = null, pomoTimer = null, hiddenAt = 0, wake = null;
  try { pomo = JSON.parse(localStorage.getItem(PKEY) || localStorage.getItem(OLD_PKEY) || 'null'); } catch (e) { pomo = null; }
  const savePomo = () => { try { pomo ? localStorage.setItem(PKEY, JSON.stringify(pomo)) : localStorage.removeItem(PKEY); } catch (e) { } };
  function vLer() {
    const s = S(), cfg = s.settings.pomodoro;
    const books = s.books.filter(b => b.status !== 'lido');
    const candles = s.trees.slice().reverse();
    const ok = s.trees.filter(t => t.ok).length;
    const running = pomo && !pomo.finished;
    const g = running ? progressOf(pomo) : 0;
    return `<div class="wrap"><section class="sec">
      <h1>Vigília da vela</h1>
      <p class="muted">Cada vigília completa deixa uma vela no seu candelabro. ${cfg.strict ? 'Se você sair do app no meio, a chama se apaga.' : 'Modo Kindle ligado: você pode sair para ler em outro app.'}</p>
      <div class="focus">
        <div class="tree" id="tree">${CL.candleSVG(running ? g : 0, running ? pomo.kind : ok, pomo && pomo.withered)}</div>
        <div class="clock" id="clock">${running ? clockText(pomo) : `${cfg.focus}:00`}</div>
        <div id="pomoState" class="small" style="opacity:.9">${running ? (pomo.paused ? 'Vigília pausada' : 'Em vigília, só você e o livro') : 'Escolha o livro e acenda a vela'}</div>
        ${running ? `<div class="row" style="justify-content:center">
            <button class="btn gold" data-act="pomo-pause">${pomo.paused ? CL.icon('play', 'width="20"') + ' Continuar' : CL.icon('pause', 'width="20"') + ' Pausar'}</button>
            <button class="btn alt" data-act="pomo-quit">Apagar a vela</button></div>`
        : `<div class="focusform">
            <label for="pb">Livro</label>
            <select id="pb">${books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}<option value="">Sem livro</option></select>
            <div class="seg" role="group" aria-label="Duração">${[15, 25, 45, 60].map(m => `<button data-act="pomo-dur" data-id="${m}" class="${cfg.focus === m ? 'on' : ''}">${m} min</button>`).join('')}</div>
            <button class="btn gold wide" data-act="pomo-start">${CL.icon('candle', 'width="20"')} Acender e começar</button></div>`}
      </div>
      <div class="card" style="margin-top:12px">
        <div class="toggle"><div><b>Vigília rigorosa</b><div class="small muted">Desligue se você lê no app do Kindle, para poder sair sem apagar a vela.</div></div><input type="checkbox" id="strict" ${cfg.strict ? 'checked' : ''} aria-label="Vigília rigorosa"></div>
      </div>
    </section>
    <section class="sec"><h2>Seu candelabro</h2>
      <p class="muted small">${plural(ok, 'vigília completa', 'vigílias completas')}${s.trees.length - ok ? ` · ${s.trees.length - ok} apagada${s.trees.length - ok > 1 ? 's' : ''}` : ''}. Cada vigília vale 25 XP e conta para a Medalha da Vigília.</p>
      ${candles.length ? `<div class="forest">${candles.map(t => `<div title="${esc(fmtDate(t.date))}, ${t.minutes} min">${CL.candleSVG(1, t.kind, !t.ok, true)}</div>`).join('')}</div>` : '<div class="card muted small">Nenhuma vela ainda. Acenda a primeira numa sessão de leitura.</div>'}
    </section></div>`;
  }
  function progressOf(p) {
    const total = p.focus * 60000;
    const el = p.paused ? p.elapsed : p.elapsed + (Date.now() - p.resumedAt);
    return Math.min(1, el / total);
  }
  function clockText(p) {
    const left = Math.max(0, p.focus * 60000 * (1 - progressOf(p)));
    const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  after.ler = function () {
    const st = $('#strict'); st && st.addEventListener('change', () => { S().settings.pomodoro.strict = st.checked; CL.store.save(); render(); });
    tickPomo();
  };
  function tickPomo() {
    clearInterval(pomoTimer);
    if (!pomo || pomo.finished) return;
    pomoTimer = setInterval(() => {
      if (!pomo) return clearInterval(pomoTimer);
      const g = progressOf(pomo);
      const c = $('#clock'), tr = $('#tree');
      if (c) c.textContent = clockText(pomo);
      if (tr && Math.random() < .2) tr.innerHTML = CL.candleSVG(g, pomo.kind, false);
      if (g >= 1) finishPomo(true);
    }, 1000);
  }
  async function keepAwake(on) {
    try { if (on && navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); else if (wake) { await wake.release(); wake = null; } } catch (e) { }
  }
  function finishPomo(ok) {
    clearInterval(pomoTimer);
    const minutes = Math.round((pomo.focus * progressOf(pomo)));
    S().trees.push({ id: CL.uid(), date: CL.date.today(), minutes, ok, kind: pomo.kind, bookId: pomo.bookId });
    CL.store.save();
    const bookId = pomo.bookId;
    pomo = null; savePomo(); keepAwake(false);
    try { navigator.vibrate && navigator.vibrate(ok ? [80, 80, 80] : 200); } catch (e) { }
    render();
    if (ok) { CL.toast('Vigília completa! Agora registre o que você leu.'); logSheet({ bookId, minutes, source: 'pomodoro' }); }
    else if (minutes >= 3) { CL.toast('A vela se apagou, mas a leitura conta.'); logSheet({ bookId, minutes, source: 'pomodoro' }); }
    else CL.toast('A vela se apagou desta vez.');
  }
  document.addEventListener('visibilitychange', () => {
    if (!pomo || pomo.finished || pomo.paused) return;
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const away = hiddenAt ? Date.now() - hiddenAt : 0; hiddenAt = 0;
    if (S().settings.pomodoro.strict && away > 20000) { pomo.withered = true; CL.toast('Você saiu do app e a vela se apagou.'); finishPomo(false); }
    else if (progressOf(pomo) >= 1) finishPomo(true);
    else if (pomo) keepAwake(true);
  });


  /* ---------- ESTANTE ---------- */
  let shelfFilter = 'lendo';
  const guideBusy = {};
  const SHELF = { lendo: b => b.status === 'lendo', quero: b => b.status === 'quero', lido: b => b.status === 'lido', todos: () => true };
  function vLivros() {
    const s = S();
    const list = s.books.filter(SHELF[shelfFilter]);
    const counts = k => s.books.filter(SHELF[k]).length;
    return `<div class="wrap"><section class="sec">
      <div class="row" style="justify-content:space-between"><h1 style="margin:0">Estante</h1><button class="btn" data-act="addbook">${CL.icon('plus', 'width="20"')} Livro</button></div>
      <p class="muted small" style="margin-top:8px">Ao adicionar um livro, a Sociedade prepara um guia de leitura sem spoiler.</p>
      <div class="seg" style="margin:14px 0" role="group" aria-label="Estante">
        ${[['lendo', 'Lendo'], ['quero', 'Quero ler'], ['lido', 'Lidos'], ['todos', 'Todos']].map(([k, n]) => `<button data-act="shelf" data-id="${k}" class="${shelfFilter === k ? 'on' : ''}">${n} · ${counts(k)}</button>`).join('')}
      </div>
      ${list.length ? `<div class="shelf">${list.map(bookCard).join('')}</div>` : `<div class="card muted">Nada nesta prateleira ainda.</div>`}
    </section></div>`;
  }
  /* guia de leitura gerado ao adicionar o livro */
  async function genGuide(b, quiet) {
    if (!b || guideBusy[b.id]) return;
    guideBusy[b.id] = true; paintGuide(b);
    try {
      const g = await CL.ai.guide(b);
      b.guide = g; CL.store.save();
      if (!quiet) CL.toast(`Guia de ${b.title} pronto.`);
    } catch (e) { if (!quiet) CL.toast('Não consegui gerar o guia agora.'); }
    guideBusy[b.id] = false; paintGuide(b);
  }
  CL.genGuide = genGuide;
  function guideHTML(b) {
    if (guideBusy[b.id]) return `<p class="small muted">${CL.icon('sparkle', 'width="16"')} A Sociedade está preparando o guia de ${esc(b.title)}...</p>`;
    if (!b.guide) return `<p class="small muted">Ainda sem guia para este livro.</p><button class="btn small" data-act="guide" data-id="${esc(b.id)}">${CL.icon('sparkle', 'width="16"')} Gerar guia</button>`;
    return `<div class="guide">${mdLite(b.guide.text)}</div>
      <p class="tiny muted">Feito por ${esc(b.guide.engine)} em ${esc(fmtWhen(b.guide.at))}. ${b.guide.engine === 'Guia local' ? '' : 'Texto de IA: confira datas e fatos antes de publicar.'}</p>
      <button class="btn ghost small" data-act="guide" data-id="${esc(b.id)}">${CL.icon('refresh', 'width="16"')} Gerar de novo</button>`;
  }
  function paintGuide(b) { const box = $('#guidebox'); if (box && box.dataset.id === b.id) box.innerHTML = guideHTML(b); }
  function addBook(b, open = true) {
    S().books.push(b); CL.store.save();
    genGuide(b, !open);
    return b;
  }
  CL.addWish = function (title, author) {
    const s = S(); const k = String(title).trim().toLowerCase();
    const ex = s.books.find(b => b.title.trim().toLowerCase() === k);
    if (ex) { CL.toast('Esse livro já está na sua estante.'); return ex; }
    const b = addBook({ id: CL.uid(), title: String(title).trim(), author: String(author || '').trim(), totalPages: 0, cover: '', coverData: '', format: 'papel', status: 'quero', page: 0, pct: 0, added: CL.date.today() }, false);
    CL.toast(`${b.title} foi para Quero ler. O guia sai em seguida.`);
    if (navigator.onLine && CL.searchBooks) CL.searchBooks(`${b.title} ${b.author}`).then(async r => {
      const m = (r || [])[0]; if (!m) return;
      if (!b.totalPages && m.totalPages) b.totalPages = m.totalPages;
      if (!b.cover && m.cover) { b.cover = m.cover; b.coverData = await CL.cacheCover(m.cover); }
      CL.store.save(); if (route() === 'livros') render();
    }).catch(() => { });
    return b;
  };
  function addBookSheet() {
    sheet(`<h2>Adicionar livro</h2>
      <form id="sf" class="row" style="flex-wrap:nowrap"><input id="sq" placeholder="Título, autor ou ISBN" aria-label="Buscar livro" autocomplete="off"><button class="btn" type="submit" aria-label="Buscar">${CL.icon('search', 'width="20"')}</button></form>
      <p class="tiny muted" id="sinfo">${navigator.onLine ? 'Busca com capas da Open Library e do Google Books.' : 'Sem internet: adicione à mão. As capas oficiais aparecem quando a conexão voltar.'}</p>
      <div class="results" id="sres"></div>
      <details style="margin-top:14px"><summary style="font-weight:800;cursor:pointer">Adicionar à mão</summary>
        <form id="mf">
          <label for="mt">Título</label><input id="mt" required>
          <label for="ma">Autor</label><input id="ma">
          <div class="grid2"><div><label for="mp">Páginas</label><input id="mp" type="number" inputmode="numeric" min="0"></div>
          <div><label for="mfmt">Formato</label><select id="mfmt"><option value="papel">Papel</option><option value="kindle">Kindle ou e-book</option><option value="audio">Audiolivro</option></select></div></div>
          <label for="mg">Gênero (opcional)</label><input id="mg" placeholder="ex.: fantasia, romance, ensaio">
          <label for="mc">Foto da capa (opcional)</label><input id="mc" type="file" accept="image/*">
          <button class="btn wide" style="margin-top:14px" type="submit">Adicionar</button>
        </form></details>`, bg => {
      let found = [];
      $('#sf', bg).addEventListener('submit', async e => {
        e.preventDefault();
        const q = $('#sq', bg).value.trim(); if (!q) return;
        const box = $('#sres', bg); box.innerHTML = '<p class="muted small">Buscando...</p>';
        try {
          found = await CL.searchBooks(q);
          box.innerHTML = found.length ? found.map((b, i) => `<div class="result">${CL.coverHTML(b, esc)}<div><b class="small">${esc(b.title)}</b><div class="tiny muted">${esc([b.author, b.year, b.totalPages ? b.totalPages + ' pág.' : ''].filter(Boolean).join(' · '))}</div></div><button class="btn small" data-act="pick" data-id="${i}">Adicionar</button></div>`).join('') : '<p class="muted small">Nada encontrado. Tente outro termo ou adicione à mão.</p>';
        } catch (err) {
          box.innerHTML = `<p class="muted small">${CL.inFrame ? 'Nesta prévia dentro do Claude a busca de capas fica bloqueada. Ela funciona no app hospedado. Adicione o livro à mão abaixo.' : 'Não consegui buscar agora. Confira a internet ou adicione à mão abaixo.'}</p>`;
          const d = bg.querySelector('details'); d && (d.open = true);
          $('#mt', bg).value = q;
        }
      });
      bg.addEventListener('click', async e => {
        const btn = e.target.closest('[data-act="pick"]'); if (!btn) return;
        e.stopPropagation();
        const r = found[Number(btn.dataset.id)];
        btn.disabled = true; btn.textContent = 'Salvando...';
        const b = { id: CL.uid(), title: r.title, author: r.author, totalPages: r.totalPages || 0, cover: r.cover, coverData: '', isbn: r.isbn, format: 'papel', status: 'quero', page: 0, pct: 0, added: CL.date.today(), genre: r.genre || '' };
        if (r.cover) b.coverData = await CL.cacheCover(r.cover);
        addBook(b); closeSheet(); shelfFilter = 'quero'; render(); bookSheet(b.id);
      });
      $('#mf', bg).addEventListener('submit', async e => {
        e.preventDefault();
        const file = $('#mc', bg).files[0];
        const b = { id: CL.uid(), title: $('#mt', bg).value.trim(), author: $('#ma', bg).value.trim(), totalPages: Number($('#mp', bg).value) || 0, cover: '', coverData: file ? await CL.shrinkImage(file, 480) : '', format: $('#mfmt', bg).value, genre: $('#mg', bg).value.trim(), status: 'lendo', page: 0, pct: 0, added: CL.date.today(), started: CL.date.today() };
        if (!b.title) return;
        addBook(b); closeSheet(); shelfFilter = 'lendo'; render(); bookSheet(b.id);
      });
    });
  }
  function bookSheet(id) {
    const b = CL.books.get(id); if (!b) return;
    const p = CL.books.pct(b);
    const logs = S().logs.filter(l => l.bookId === id).slice().reverse();
    const pages = logs.reduce((s, l) => s + (l.pages || 0), 0), mins = logs.reduce((s, l) => s + (l.minutes || 0), 0);
    sheet(`<div class="bookhead">
        <div>${CL.coverHTML(b, esc)}</div>
        <div><h2 style="margin-bottom:4px">${esc(b.title)}</h2><p class="muted" style="margin:0">${esc(b.author || 'Autor não informado')}${b.genre ? ' · ' + esc(b.genre) : ''}</p>
          <p class="small" style="margin:8px 0 0"><b class="pctbig">${pt(p)}%</b> ${b.totalPages ? `· página ${b.page || Math.round(p / 100 * b.totalPages)} de ${b.totalPages}` : ''}</p>
          <div class="pbar"><i style="width:${p}%"></i></div></div>
      </div>
      <div class="grid3" style="margin-top:14px">
        <div class="card stat"><b>${pages}</b><span>páginas lidas</span></div>
        <div class="card stat"><b>${fmtMin(mins)}</b><span>de leitura</span></div>
        <div class="card stat"><b>${logs.length}</b><span>sessões</span></div>
      </div>
      <div class="row" style="margin:4px 0 8px">
        <button class="btn" data-act="log" data-id="${esc(b.id)}">Registrar leitura</button>
        <a class="btn alt" href="#oraculo" data-act="talk" data-id="${esc(b.id)}">${CL.icon('sparkle', 'width="18"')} Oráculo</a>
        <button class="btn alt" data-act="postbook" data-id="${esc(b.id)}">${CL.icon('camera', 'width="18"')} Post</button>
      </div>
      <details class="card guidecard" open><summary><b>Guia da Sociedade</b></summary><div id="guidebox" data-id="${esc(b.id)}">${guideHTML(b)}</div></details>
      <div class="grid2">
        <div><label for="bs">Situação</label><select id="bs">${[['quero', 'Quero ler'], ['lendo', 'Lendo'], ['lido', 'Lido'], ['abandonado', 'Abandonado']].map(([k, n]) => `<option value="${k}" ${b.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div><label for="bf">Formato</label><select id="bf">${[['papel', 'Papel'], ['kindle', 'Kindle ou e-book'], ['audio', 'Audiolivro']].map(([k, n]) => `<option value="${k}" ${b.format === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      </div>
      <div class="grid2"><div><label for="bt">Total de páginas</label><input id="bt" type="number" inputmode="numeric" value="${esc(b.totalPages || '')}"></div>
      <div><label for="bg">Gênero</label><input id="bg" value="${esc(b.genre || '')}" placeholder="ex.: fantasia"></div></div>
      <label for="bc">Trocar capa</label><input id="bc" type="file" accept="image/*">
      <label>Sua nota</label><div class="row" id="stars">${[1, 2, 3, 4, 5].map(n => `<button class="btn small ${b.rating >= n ? 'gold' : 'alt'}" data-star="${n}" aria-label="${n} estrelas">★</button>`).join('')}</div>
      <label for="br">Sua resenha (aparece na arte de Resenha do Estúdio)</label>
      <textarea id="br" placeholder="O que este livro deixou em você?">${esc(b.review || '')}</textarea>
      ${logs.length ? `<h3 style="margin-top:18px">Histórico</h3><div class="list">${logs.slice(0, 12).map(l => `<div class="li"><span>${esc(fmtDate(l.date))}</span><span class="small muted">${l.pages ? l.pages + ' pág.' : ''}${l.minutes ? ' · ' + fmtMin(l.minutes) : ''}${l.toPct != null ? ' · ' + l.toPct + '%' : ''}</span></div>`).join('')}</div>` : ''}
      <button class="btn ghost small" data-act="delbook" data-id="${esc(b.id)}" style="margin-top:16px;color:var(--danger)">${CL.icon('trash', 'width="16"')} Remover livro</button>`, bg => {
      const save = () => { CL.store.save(); render(); };
      $('#bs', bg).addEventListener('change', e => { b.status = e.target.value; if (b.status === 'lendo') b.started = b.started || CL.date.today(); if (b.status === 'lido') { b.finished = CL.date.today(); if (b.totalPages) b.page = b.totalPages; b.pct = 100; } save(); bookSheet(id); });
      $('#bf', bg).addEventListener('change', e => { b.format = e.target.value; save(); });
      $('#bt', bg).addEventListener('change', e => { b.totalPages = Number(e.target.value) || 0; save(); bookSheet(id); });
      $('#bg', bg).addEventListener('change', e => { b.genre = e.target.value.trim(); save(); });
      $('#br', bg).addEventListener('change', e => { b.review = e.target.value.trim().replace(/—/g, ','); CL.store.save(); CL.toast('Resenha guardada.'); });
      $('#bc', bg).addEventListener('change', async e => { const f = e.target.files[0]; if (f) { b.coverData = await CL.shrinkImage(f, 480); save(); bookSheet(id); } });
      bg.querySelectorAll('[data-star]').forEach(x => x.addEventListener('click', () => { b.rating = Number(x.dataset.star); save(); bookSheet(id); }));
      if (b.cover && !b.coverData && navigator.onLine) CL.cacheCover(b.cover).then(d => { if (d) { b.coverData = d; CL.store.save(); } });
    });
  }

  /* ---------- CONSELHO (feed de curadoria) ---------- */
  let olPeriod = 'weekly', listKind = 'br-semana';
  const busy = {};
  async function run(key, fn, okMsg) {
    if (busy[key]) return; busy[key] = true; render();
    try { await fn(); okMsg && CL.toast(okMsg); }
    catch (e) {
      const m = String(e && e.message || e);
      CL.toast(m === 'sem busca' ? 'A busca na web não está disponível agora.' : m === 'sem IA' ? 'A IA não está disponível agora.' : m.includes('Failed to fetch') || m.includes('NetworkError') ? (CL.inFrame ? 'Esta prévia bloqueia o acesso direto a sites. No app hospedado funciona.' : 'Sem conexão com a fonte agora.') : 'Não consegui agora: ' + m);
    }
    busy[key] = false; render();
  }
  const spin = (k, label, busyLabel) => busy[k] ? `${CL.icon('hourglass', 'width="16"')} ${busyLabel}` : label;
  const wishBtn = (t, a) => `<button class="btn ghost small" data-act="wish" data-title="${esc(t)}" data-author="${esc(a || '')}">${CL.icon('plus', 'width="14"')} Quero ler</button>`;
  const inShelf = t => S().books.some(b => b.title.trim().toLowerCase() === String(t).trim().toLowerCase());
  const rankRow = x => `<li class="rank"><span class="pos">${x.pos}</span><div><b>${x.url ? ext(x.url, x.title) : esc(x.title)}</b>${x.author ? `<div class="tiny muted">${esc(x.author)}</div>` : ''}</div>${inShelf(x.title) ? '<span class="tiny muted">na estante</span>' : wishBtn(x.title, x.author)}</li>`;
  const officialLinks = () => `<ul class="srcs">${CL.conselho.SOURCES.map(s => `<li>${ext(s.url, s.name)}</li>`).join('')}</ul>`;

  function vFeed() {
    const s = S(), F = s.feed || {};
    const [tipT, tipB] = CL.conselho.tipOfDay();
    const ol = F['ol-' + olPeriod];
    const L = F['list-' + listKind];
    const news = F.news;
    const cur = F.curadoria;
    const reviews = F.reviews || [];
    const online = navigator.onLine;
    const noSearch = `<p class="small muted">${online ? 'Para buscar a lista atual, abra o app dentro do Claude ou cole a chave gratuita do Gemini em Ajustes.' : 'Sem internet agora.'} Enquanto isso, as fontes oficiais:</p>${officialLinks()}`;
    return `<div class="wrap"><section class="sec">
      <h1>Conselho da Sociedade</h1>
      <p class="muted">Notícias, listas de mais vendidos e curadoria. Listas e notícias só aparecem com a fonte, e o que a IA escreve vem marcado.</p>
      <div class="card tip"><span class="kicker">Dica do dia</span><h3>${esc(tipT)}</h3><p class="small" style="margin:0">${esc(tipB)}</p></div>
    </section>

    <section class="sec"><h2>Mais vendidos</h2>
      <div class="seg scroll" role="group" aria-label="Lista">${Object.entries(CL.conselho.LISTS).map(([k, v]) => `<button data-act="listkind" data-id="${k}" class="${listKind === k ? 'on' : ''}">${esc(v.name)}</button>`).join('')}</div>
      <div class="card">
        ${L && L.items.length ? `<ol class="ranks">${L.items.map(rankRow).join('')}</ol>
          <p class="tiny muted">${L.ref ? esc(L.ref) + '. ' : ''}Consultado em ${esc(fmtWhen(L.at))} com ${esc(L.engine)}. Fontes: ${L.sources.map(x => ext(x.url, x.title)).join(' · ')}</p>`
        : L ? `<p class="small muted">A busca não trouxe uma lista com fonte verificável, então não mostro nada inventado. Abra a fonte oficial:</p>${officialLinks()}` : ''}
        ${searchEngine ? `<button class="btn small" data-act="getlist" ${busy['list'] ? 'disabled' : ''}>${spin('list', `${CL.icon('search', 'width="16"')} ${L ? 'Atualizar lista' : 'Buscar lista atual'}`, 'Buscando nas fontes...')}</button><p class="tiny muted" style="margin:6px 0 0">Busca na web com ${esc(searchEngine)}.</p>` : (L ? '' : noSearch)}
      </div>
    </section>

    <section class="sec"><h2>Em alta entre leitores</h2>
      <div class="seg" role="group" aria-label="Período">${[['weekly', 'Semana'], ['yearly', 'Ano']].map(([k, n]) => `<button data-act="olperiod" data-id="${k}" class="${olPeriod === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="card">
        ${ol ? `<ol class="ranks">${ol.items.map(rankRow).join('')}</ol><p class="tiny muted">${esc(ol.note)} Atualizado em ${esc(fmtWhen(ol.at))}. Fonte: ${ext(ol.source.url, ol.source.name)}</p>` : '<p class="small muted">Os livros mais procurados na Open Library, uma biblioteca aberta com leitores do mundo todo.</p>'}
        <button class="btn small alt" data-act="getol" ${busy['ol'] || !online ? 'disabled' : ''}>${spin('ol', `${CL.icon('refresh', 'width="16"')} ${ol ? 'Atualizar' : 'Carregar da Open Library'}`, 'Carregando...')}</button>
      </div>
    </section>

    <section class="sec"><h2>Notícias do mundo dos livros</h2>
      <div class="card">
        ${news && news.items.length ? `<div class="news">${news.items.map(n => `<article><b>${ext(n.url, n.title)}</b><p class="small" style="margin:4px 0">${esc(n.summary)}</p><span class="tiny muted">${esc([n.source, n.date].filter(Boolean).join(' · '))}</span></article>`).join('')}</div>
          <p class="tiny muted">Resumos escritos por ${esc(news.engine)} a partir das fontes, em ${esc(fmtWhen(news.at))}. Abra a notícia para ler o original.</p>`
        : news ? '<p class="small muted">A última busca não trouxe notícias com link da fonte.</p>' : '<p class="small muted">Lançamentos, prêmios, feiras e autores, sempre com o link do veículo.</p>'}
        ${searchEngine ? `<button class="btn small" data-act="getnews" ${busy['news'] ? 'disabled' : ''}>${spin('news', `${CL.icon('search', 'width="16"')} ${news ? 'Atualizar notícias' : 'Buscar notícias'}`, 'Buscando...')}</button>` : `<p class="small muted">${online ? 'A busca de notícias funciona dentro do Claude ou com a chave do Gemini em Ajustes.' : 'Sem internet agora.'}</p>`}
      </div>
    </section>

    <section class="sec"><h2>Curadoria da Sociedade</h2>
      ${(cur && cur.lists.length ? cur.lists : CL.conselho.LOCAL).map(l => `<div class="card curation"><h3>${esc(l.theme)}</h3>${l.intro ? `<p class="small muted">${esc(l.intro)}</p>` : ''}
        <ul class="ranks">${l.books.map(b => `<li class="rank"><span class="pos">${CL.icon('book', 'width="18"')}</span><div><b>${esc(b.title)}</b><div class="tiny muted">${esc(b.author)}${b.why ? ' · ' + esc(b.why) : ''}</div></div>${inShelf(b.title) ? '<span class="tiny muted">na estante</span>' : wishBtn(b.title, b.author)}</li>`).join('')}</ul></div>`).join('')}
      <p class="tiny muted">${cur && cur.lists.length ? `Curadoria feita por ${esc(cur.engine)} a partir do seu gosto, em ${esc(fmtWhen(cur.at))}. São indicações, não um ranking.` : 'Curadoria fixa da Sociedade, disponível off-line.'}</p>
      <button class="btn small alt" data-act="getcur" ${busy['cur'] ? 'disabled' : ''}>${spin('cur', `${CL.icon('sparkle', 'width="16"')} Curadoria pelo meu gosto`, 'Montando as listas...')}</button>
    </section>

    <section class="sec"><h2>Resumos e resenhas</h2>
      <div class="card">
        <p class="small muted" style="margin-top:0">Escolha um livro para receber um resumo sem spoiler e uma resenha crítica feitos por IA.</p>
        <form id="rvf" class="grid2">
          <div><label for="rvb">Da estante</label><select id="rvb"><option value="">Outro livro</option>${s.books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select></div>
          <div><label for="rvt">Ou digite o título</label><input id="rvt" placeholder="Título e autor"></div>
          <button class="btn small" style="grid-column:1/-1;justify-self:start" ${busy['rev'] ? 'disabled' : ''}>${spin('rev', `${CL.icon('scroll', 'width="16"')} Gerar resumo e resenha`, 'Escrevendo...')}</button>
        </form>
      </div>
      ${reviews.map(r => `<article class="card review"><h3>${esc(r.title)}</h3>${r.author ? `<p class="tiny muted" style="margin-top:-4px">${esc(r.author)}</p>` : ''}
        ${r.known ? '' : '<p class="small warnline">A IA disse que não conhece bem este livro. Leia com cautela.</p>'}
        ${r.summary ? `<h4>Resumo</h4><p class="small">${esc(r.summary)}</p>` : ''}${r.review ? `<h4>Resenha</h4><p class="small">${esc(r.review)}</p>` : ''}
        <p class="tiny muted">Escrito por ${esc(r.engine)}. Texto de IA, pode ter imprecisões.</p>${inShelf(r.title) ? '' : wishBtn(r.title, r.author)}</article>`).join('')}
    </section></div>`;
  }
  after.feed = function () {
    refreshSearch();
    const f = $('#rvf'); f && f.addEventListener('submit', e => {
      e.preventDefault();
      const b = CL.books.get($('#rvb').value); const t = $('#rvt').value.trim();
      const title = b ? b.title : t; if (!title) { CL.toast('Escolha um livro ou digite o título.'); return; }
      run('rev', () => CL.conselho.review(title, b ? b.author : ''));
    });
  };

  /* ---------- ESTÚDIO ---------- */
  const NEEDS_BOOK = ['livro', 'resenha', 'metricas', 'citacao', 'meta'];
  function honorOptions() {
    const c = CL.honors.counters();
    const med = CL.honors.medals(c).filter(m => m.got).reverse();
    const tro = CL.honors.trophies(c).filter(t => t.got);
    const sel = CL.honors.seals();
    return { med, tro, sel, any: med.length + tro.length + sel.length };
  }
  function vEstudio() {
    const SS = CL.studioState;
    if (!SS.quotes.length) { SS.quotes = CL.ai.rankQuotes(SS.feat); SS.quote = SS.quote || SS.quotes[0]; }
    const fmts = [['story', 'Story'], ['feed', 'Feed'], ['carrossel', 'Carrossel'], ['reels', 'Reels']];
    const aiOk = CL.ai.engines().claude || CL.ai.engines().gemini;
    const single = SS.format !== 'carrossel' && SS.format !== 'reels';
    const s = S(), H = honorOptions();
    const showBook = single && NEEDS_BOOK.includes(SS.tpl);
    const showHonor = single && SS.tpl === 'medalha';
    return `<div class="wrap"><section class="sec">
      <h1>Estúdio</h1>
      <p class="muted">Posts de bookstagram com suas métricas, citações, medalhas e troféus. Comece pela foto ou use um dos fundos da Sociedade.</p>
      <div class="card" style="display:grid;gap:10px">
        <label class="btn wide" for="ph" style="margin:0">${CL.icon('image', 'width="20"')} ${SS.img ? 'Trocar foto' : 'Escolher foto'}</label>
        <input id="ph" type="file" accept="image/*" class="hidden">
        ${SS.img ? `<p class="tiny muted" style="margin:0">Foto ${esc(CL.studio.moodText(SS.feat))}. <button class="btn ghost small" data-act="nophoto">Usar fundo do estilo</button></p>` : `<p class="tiny muted" style="margin:0">Sem foto, a arte usa o fundo do estilo escolhido.</p>`}
      </div>
      <div class="seg" style="margin:14px 0" role="group" aria-label="Formato">${fmts.map(([k, n]) => `<button data-act="fmt" data-id="${k}" class="${SS.format === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${SS.format === 'carrossel' ? `<div class="slides" id="slides"></div><p class="tiny muted">Seis telas: livro, métricas, citação, chama, troféus e crônica do mês.</p>` : `<div class="studio-canvas"><canvas id="cv" aria-label="Prévia da arte"></canvas></div>`}
      ${SS.format === 'reels' ? '<p class="tiny muted center">Três cenas em 9 segundos: métricas, citação e a sua maior honraria.</p>' : ''}

      ${single ? `<h3 style="margin-top:16px">Arte</h3><div class="seg scroll" role="group" aria-label="Arte">${CL.studio.TEMPLATES.map(t => `<button data-act="tpl" data-id="${t.id}" class="${SS.tpl === t.id ? 'on' : ''}">${esc(t.name)}</button>`).join('')}</div>` : ''}
      <h3 style="margin-top:16px">Estilo</h3>
      <div class="looks" role="group" aria-label="Estilo">${CL.studio.LOOKS.map(l => `<button data-act="look" data-id="${l.id}" class="${SS.look === l.id ? 'on' : ''}"><i style="background:linear-gradient(135deg,${l.bg[0]},${l.bg[1]});border-color:${l.accent}"></i>${esc(l.name)}</button>`).join('')}</div>

      ${showBook ? `<label for="sbk">Livro da arte</label><select id="sbk"><option value="">Automático (último registro)</option>${s.books.map(b => `<option value="${esc(b.id)}" ${SS.bookId === b.id ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select>` : ''}
      ${showHonor ? `<label for="shn">Honraria</label><select id="shn"><option value="">A maior que você já tem</option>
        ${H.med.length ? `<optgroup label="Medalhas">${H.med.map(m => `<option value="${esc(m.id)}" ${SS.honorId === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</optgroup>` : ''}
        ${H.tro.length ? `<optgroup label="Troféus">${H.tro.map(t => `<option value="${esc(t.id)}" ${SS.honorId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>` : ''}
        ${H.sel.length ? `<optgroup label="Selos de livros">${H.sel.map(t => `<option value="${esc(t.id)}" ${SS.honorId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>` : ''}
        </select>${H.any ? '' : '<p class="tiny muted">Você ainda não tem honrarias. A arte mostra a próxima medalha, com cadeado.</p>'}` : ''}
      ${single ? `<label for="shl">Título da arte (opcional)</label><input id="shl" value="${esc(SS.headline)}" placeholder="Deixe vazio para o título automático" maxlength="60">` : ''}

      <h3 style="margin-top:16px">Filtros literários</h3>
      <div class="filters" id="filters">${CL.studio.FILTERS.map(f => `<button data-act="filter" data-id="${f.id}" class="${SS.filter === f.id ? 'on' : ''}"><canvas width="78" height="78" data-f="${f.id}"></canvas>${esc(f.name)}</button>`).join('')}</div>

      <h3 style="margin-top:16px">Citações para esta foto</h3>
      <div class="row" style="margin-bottom:8px"><button class="btn alt small" data-act="aiquotes" ${aiOk && SS.img ? '' : 'disabled'}>${CL.icon('sparkle', 'width="16"')} Sugerir com IA</button>
      <span class="tiny muted">${aiOk ? (SS.img ? `Usa ${CL.ai.label()} e analisa a foto.` : 'Escolha uma foto para a IA analisar.') : 'IA indisponível agora. As sugestões abaixo vêm do acervo local, pelo clima da foto.'}</span></div>
      <div class="quotes">${(SS.aiQuotes || []).concat(SS.quotes).slice(0, 10).map((q, i) => `<button class="quote ${SS.quote && SS.quote.t === q.t ? 'on' : ''}" data-act="quote" data-id="${i}"><i>“${esc(q.t)}”</i><small>${esc([q.a, q.o].filter(Boolean).join(', '))}${q.own ? ' · sua citação' : q.ai ? ` · sugerida por ${esc(q.ai)}, confira a fonte` : ''}</small></button>`).join('')}</div>
      <details style="margin-top:10px"><summary class="small" style="font-weight:800;cursor:pointer">Escrever minha citação</summary>
        <form id="qf"><textarea id="qt" placeholder="Trecho"></textarea><input id="qa" placeholder="Autor e obra" style="margin-top:8px"><button class="btn small" style="margin-top:8px">Usar e guardar</button></form></details>

      <div class="row" style="margin:18px 0">
        ${SS.format === 'reels' ? `<button class="btn" data-act="reel">${CL.icon('play', 'width="20"')} Gerar vídeo de 9 s</button><span class="tiny muted" id="reelp"></span>` :
        SS.format === 'carrossel' ? `<button class="btn" data-act="savecar">${CL.icon('share', 'width="20"')} Salvar as 6 imagens</button>` :
        `<button class="btn" data-act="saveimg">${CL.icon('share', 'width="20"')} Salvar ou compartilhar</button>`}
      </div>

      <div class="card">
        <h3 style="margin-top:0">Legenda</h3>
        <textarea id="cap" placeholder="A legenda do post aparece aqui">${esc(SS.caption)}</textarea>
        <div class="row" style="margin-top:8px">
          <button class="btn small alt" data-act="caption" ${busy['cap'] ? 'disabled' : ''}>${busy['cap'] ? 'Escrevendo...' : `${CL.icon('sparkle', 'width="16"')} Gerar legenda`}</button>
          <button class="btn small ghost" data-act="copycap">${CL.icon('copy', 'width="16"')} Copiar</button>
        </div>
        <p class="tiny muted" style="margin:6px 0 0">${aiOk ? `Com ${esc(CL.ai.label())}. Revise antes de postar.` : 'Sem IA, a legenda sai de um modelo com seus números.'}</p>
      </div>
    </section></div>`;
  }
  after.estudio = async function () {
    const SS = CL.studioState;
    $('#ph').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      await CL.studio.loadPhoto(f); render();
    });
    const qf = $('#qf'); qf && qf.addEventListener('submit', e => {
      e.preventDefault(); const t = $('#qt').value.trim(); if (!t) return;
      const [a, ...o] = $('#qa').value.split(','); const q = { t, a: (a || '').trim(), o: o.join(',').trim(), own: true };
      S().savedQuotes.push(q); CL.store.save(); SS.quotes = CL.ai.rankQuotes(SS.feat); SS.quote = q; render();
    });
    const sbk = $('#sbk'); sbk && sbk.addEventListener('change', () => { SS.bookId = sbk.value || null; render(); });
    const shn = $('#shn'); shn && shn.addEventListener('change', () => { SS.honorId = shn.value || null; render(); });
    const shl = $('#shl'); shl && shl.addEventListener('change', () => { SS.headline = shl.value.trim().replace(/—/g, ','); render(); });
    const cap = $('#cap'); cap && cap.addEventListener('input', () => { SS.caption = cap.value; });
    // miniaturas dos filtros
    document.querySelectorAll('#filters canvas').forEach(async c => {
      const fid = c.dataset.f; const tmp = document.createElement('canvas');
      await CL.studio.render(tmp, { format: 'feed', tpl: 'none', filter: fid, t: 0 }).catch(() => { });
      const x = c.getContext('2d'); const k = Math.max(78 / tmp.width, 78 / tmp.height);
      x.drawImage(tmp, (78 - tmp.width * k) / 2, (78 - tmp.height * k) / 2, tmp.width * k, tmp.height * k);
    });
    if (SS.format === 'carrossel') {
      const box = $('#slides');
      for (const sl of CL.studio.slides()) {
        const d = document.createElement('div'); const c = document.createElement('canvas'); d.appendChild(c); box.appendChild(d);
        await CL.studio.render(c, { format: 'carrossel', tpl: sl.tpl });
      }
    } else {
      const cv = $('#cv'); await CL.studio.render(cv, { format: SS.format, tpl: SS.format === 'reels' ? 'metricas' : SS.tpl });
    }
  };
  async function canvasBlob(c, type = 'image/jpeg') { return new Promise(r => c.toBlob(r, type, .92)); }
  function goStudio(opts) {
    const SS = CL.studioState; Object.assign(SS, { headline: '', caption: '' }, opts);
    if (!['story', 'feed'].includes(SS.format)) SS.format = 'story';
    location.hash = 'estudio'; render();
  }

  /* ---------- SALÃO DOS TROFÉUS ---------- */
  function goldenCard(gd) {
    const mx = Math.max(1, ...gd.hours);
    const cellMax = Math.max(1, ...gd.grid.flat());
    return `<div class="card">
      ${gd.enough ? `<p class="kicker">Seu padrão</p><h3>Você lê mais das ${hh(gd.start)} às ${hh(gd.end)}</h3>
        <p class="small muted">${Math.round(gd.share * 100)}% da sua leitura cai nessa faixa, à ${esc(gd.period)}${gd.bestDay >= 0 ? `. O dia mais forte é ${esc(CL.WEEKDAYS[gd.bestDay])}` : ''}. Com base em ${gd.samples} registros.</p>`
        : `<h3>Sua hora dourada está em formação</h3><p class="small muted">Registre pelo menos 5 leituras no dia em que elas acontecem. O app usa o horário de cada registro para achar seu padrão.</p>`}
      <div class="hourbars" aria-label="Leitura por hora do dia">${gd.hours.map((v, h) => `<i class="${gd.enough && (h === gd.start || h === (gd.start + 1) % 24) ? 'hit' : ''}" style="height:${Math.round(v / mx * 100)}%" title="${hh(h)}"></i>`).join('')}</div>
      <div class="hourlbl"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
      <div class="weekgrid">${gd.grid.map((row, d) => `<span class="tiny">${CL.WEEKDAYS[d].slice(0, 3)}</span>${row.map((v, h) => `<i style="opacity:${v ? .25 + .75 * v / cellMax : .08}" title="${CL.WEEKDAYS[d]} ${hh(h)}"></i>`).join('')}`).join('')}</div>
      <div class="row" style="margin-top:12px">
        ${gd.enough ? `<button class="btn small" data-act="ics">${CL.icon('calendar', 'width="16"')} Lembrete semanal no calendário</button>` : ''}
        <button class="btn small alt" data-act="posttpl" data-id="horadourada">${CL.icon('camera', 'width="16"')} Post da hora dourada</button>
      </div>
    </div>`;
  }
  function vTrofeus() {
    const s = S(), owl = CL.owl.info(), c = CL.honors.counters();
    const board = CL.honors.medalBoard(c), tro = CL.honors.trophies(c), seals = CL.honors.seals();
    const medalsGot = CL.honors.medals(c).filter(m => m.got).length;
    const sx = CL.stats(), st = CL.streak.info();
    const logs = s.logs.slice().sort((a, b) => b.ts - a.ts).slice(0, 30);
    const mx = Math.max(1, ...sx.week.map(d => d.t.pages));
    const names = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const tot = CL.totals.byDay(); const unit = CL.goal.unit();
    const start = CL.date.weekStart(CL.date.addDays(CL.date.today(), -7 * 19));
    const cells = []; for (let d = start; d <= CL.date.today(); d = CL.date.addDays(d, 1)) {
      const a = CL.totals.amount(tot[d], unit), g = CL.goal.on(d);
      const l = !a ? '' : a >= 3 * g ? 'l4' : a >= g ? 'l3' : a >= g / 2 ? 'l2' : 'l1';
      cells.push(`<i class="${l}" title="${esc(fmtDate(d))}: ${a} ${unitName(a)}"></i>`);
    }
    const defeated = CL.battle.history().filter(b => b.defeated);
    return `<div class="wrap"><section class="sec">
      <div class="crestrow"><div class="crest">${CL.crestSVG(owl.stageIndex, 96)}</div><div>
        <p class="kicker">Salão dos Troféus</p><h1 style="margin:0">${esc(owl.stage.title)}</h1>
        <p class="small muted" style="margin:4px 0 0">${medalsGot} de 40 medalhas · ${tro.filter(t => t.got).length} troféus · ${plural(seals.length, 'selo', 'selos')}</p></div></div>
      <div class="ranks-ladder">${owl.stages.map((sg, i) => `<span class="${i < owl.stageIndex ? 'done' : i === owl.stageIndex ? 'on' : ''}">${esc(sg.name)}</span>`).join('')}</div>
      <button class="btn small ghost" data-act="posttpl" data-id="brasao">${CL.icon('camera', 'width="16"')} Post do brasão</button>
    </section>

    <section class="sec"><h2>Medalhas</h2>
      <p class="small muted">Dez linhagens, cada uma com bronze, prata, ouro e lendária. Toque para ver e postar.</p>
      <div class="medals">${board.map(x => { const m = x.top || x.next; return `<button class="medal ${x.top ? '' : 'locked'}" data-act="honor" data-id="${esc(m.id)}">${CL.medalSVG(m)}<b>${esc(x.line.name.replace(/^Medalha (d[aeo]s? )?/, ''))}</b><span class="tiny muted">${x.top ? esc(x.top.tier.name) : 'bloqueada'}${x.next ? ` · ${Math.min(x.next.value, x.next.need).toLocaleString('pt-BR')}/${x.next.need.toLocaleString('pt-BR')}` : ' · completa'}</span><span class="mbar"><i style="width:${Math.round(x.pct * 100)}%"></i></span></button>`; }).join('')}</div>
    </section>

    <section class="sec"><h2>Troféus</h2>
      <div class="medals">${tro.map(t => `<button class="medal ${t.got ? '' : 'locked'}" data-act="honor" data-id="${esc(t.id)}">${CL.trophySVG(t)}<b>${esc(t.name.replace('Troféu: ', '').replace('Troféu da ', '').replace('Troféu do ', '').replace('Brasão de ', ''))}</b><span class="tiny muted">${t.got ? (t.count > 1 ? t.count + ' vezes' : 'conquistado') : 'bloqueado'}</span></button>`).join('')}</div>
    </section>

    <section class="sec"><h2>Selos dos livros concluídos</h2>
      ${seals.length ? `<div class="medals">${seals.map(x => `<button class="medal" data-act="honor" data-id="${esc(x.id)}">${CL.sealSVG(x.book)}<b>${esc(x.book.title)}</b><span class="tiny muted">${x.when ? esc(fmtDate(x.when)) : ''}</span></button>`).join('')}</div>` : '<div class="card small muted">Cada livro terminado ganha um selo de cera aqui.</div>'}
    </section>

    <section class="sec"><h2>Hora dourada</h2>${goldenCard(CL.golden())}</section>

    <section class="sec"><h2>Crônicas</h2>
      <div class="card">
        <div class="grid3"><div class="stat"><b>${sx.weekPages}</b><span>páginas na semana</span></div><div class="stat"><b>${fmtMin(sx.weekMinutes)}</b><span>de leitura</span></div><div class="stat"><b>${sx.pace || '-'}</b><span>pág. por hora</span></div></div>
        <div class="bars" style="margin-top:14px">${sx.week.map(d => `<div><i class="${CL.totals.amount(d.t, unit) >= CL.goal.on(d.d) ? 'hit' : ''}" style="height:${Math.round(d.t.pages / mx * 100)}%"></i><span>${names[CL.date.parseDay(d.d).getDay()]}</span></div>`).join('')}</div>
      </div>
      <div class="card"><h3>Últimas 20 semanas</h3><div class="heat">${cells.join('')}</div>
      <p class="tiny muted" style="margin:6px 0 0">${plural(sx.read, 'livro lido', 'livros lidos')} · ${sx.year} em ${new Date().getFullYear()} · ${sx.pages} páginas no total · recorde de ${st.best} dias</p></div>
    </section>

    ${defeated.length ? `<section class="sec"><h2>Vilões derrotados</h2><div class="badges">${defeated.map(b => `<div class="badge">${CL.villainSVG(b.villain, true)}<div>${esc(b.villain.name)}</div><div class="tiny muted">semana de ${esc(fmtDate(b.ws))}</div></div>`).join('')}</div></section>` : ''}

    <section class="sec"><h2>Diário de leituras</h2>
      ${logs.length ? logs.map(actCard).join('') : '<div class="card muted">Suas leituras aparecem aqui, uma a uma, com páginas, tempo e ritmo.</div>'}
    </section></div>`;
  }
  function actCard(l) {
    const b = CL.books.get(l.bookId) || { title: 'Leitura avulsa', author: '' };
    const pace = l.minutes && l.pages ? Math.round(l.pages / (l.minutes / 60)) : 0;
    const k = S().kudos[l.id];
    const h = new Date(l.ts).getHours();
    const when = h < 6 ? 'de madrugada' : h < 12 ? 'de manhã' : h < 18 ? 'à tarde' : 'à noite';
    return `<article class="act">
      <div class="head">${CL.coverHTML(b, esc)}<div><b>${esc(S().profile.name)} leu ${when}</b><div class="tiny muted">${esc(fmtDate(l.date))} · ${esc(b.title)}${l.source === 'pomodoro' ? ' · vigília' : ''}</div></div></div>
      <div class="nums"><div><b>${l.pages || 0}</b><span>páginas</span></div><div><b>${l.minutes ? fmtMin(l.minutes) : '-'}</b><span>tempo</span></div><div><b>${pace || '-'}</b><span>pág/h</span></div></div>
      ${l.quote ? `<blockquote class="q">${esc(l.quote)}</blockquote>` : ''}
      ${l.note ? `<p class="small" style="margin:0">${esc(l.note)}</p>` : ''}
      ${l.finished ? `<p class="small" style="margin:0;font-weight:800;color:var(--wine)">Terminou o livro!</p>` : ''}
      <div class="kudos"><button class="${k ? 'on' : ''}" data-act="kudo" data-id="${esc(l.id)}">${CL.icon('star', 'width="16"')} ${k ? `${esc(S().profile.owlName)} aplaudiu` : 'Aplaudir'}</button>
      <button data-act="post" data-id="${esc(l.id)}">${CL.icon('camera', 'width="16"')} Post</button>
      <button data-act="dellog" data-id="${esc(l.id)}" aria-label="Apagar registro">${CL.icon('trash', 'width="16"')}</button></div>
    </article>`;
  }
  function honorSheet(id) {
    const m = CL.honors.byId(id); if (!m) return;
    const art = m.kind === 'selo' ? CL.sealSVG(m.book) : m.tier ? CL.medalSVG(m) : CL.trophySVG(m);
    const desc = m.kind === 'selo' ? `Livro concluído${m.when ? ' em ' + fmtDate(m.when).toLowerCase() : ''}.` : m.tier ? `${m.got ? 'Conquistada' : 'Falta pouco'}: ${m.desc}. Você está em ${Math.min(m.value, m.need).toLocaleString('pt-BR')}.` : `${m.desc}.${m.got ? (m.count > 1 ? ` Conquistado ${m.count} vezes.` : ' Conquistado.') : ''}`;
    sheet(`<div class="honorbig">${art}</div><h2 class="center">${esc(m.name)}</h2><p class="center small muted">${esc(desc)}</p>
      <div class="row" style="justify-content:center">
        ${m.got !== false ? `<button class="btn" data-act="posthonor" data-id="${esc(m.id)}">${CL.icon('camera', 'width="18"')} Criar post</button>` : ''}
        <button class="btn alt" data-act="close">Fechar</button></div>`);
  }
  function icsReminder() {
    const gd = CL.golden(); if (!gd.enough) return;
    const now = new Date(); const d = new Date(now); d.setHours(gd.start, 0, 0, 0);
    const target = gd.bestDay >= 0 ? gd.bestDay : (now.getDay() + 6) % 7;
    while ((d.getDay() + 6) % 7 !== target || d <= now) d.setDate(d.getDate() + 1);
    const p = n => String(n).padStart(2, '0');
    const local = x => `${x.getFullYear()}${p(x.getMonth() + 1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`;
    const end = new Date(d.getTime() + 30 * 60000);
    const by = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'][target];
    const st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sociedade dos Leitores//PT-BR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      `UID:${CL.uid()}@sociedade-dos-leitores`, `DTSTAMP:${st}`, `DTSTART:${local(d)}`, `DTEND:${local(end)}`, `RRULE:FREQ=WEEKLY;BYDAY=${by}`,
      'SUMMARY:Vigília de leitura', 'DESCRIPTION:Sua hora dourada na Sociedade dos Leitores. Acenda a vela e leia.',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora da leitura', 'TRIGGER:-PT5M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    CL.deliver(new Blob([ics], { type: 'text/calendar' }), 'vigilia-de-leitura.ics');
  }

  /* ---------- ORÁCULO ---------- */
  let chatBook = null;
  function vOraculo() {
    const s = S(), owl = CL.owl.info();
    const b = chatBook ? CL.books.get(chatBook) : CL.books.reading()[0];
    const prompts = [
      b ? `Me faça uma pergunta sobre ${b.title} sem spoiler` : 'Me faça uma pergunta de reflexão',
      b ? `Monte um plano para eu terminar ${b.title}` : 'Monte um plano de leitura para este mês',
      'Resumo da minha semana',
      'Qual é o meu padrão de leitura?',
      'Me motiva a ler hoje'
    ];
    const recs = s.recs && s.recs.items && s.recs.items.length ? s.recs : null;
    const local = recs ? [] : CL.ai.localRecs();
    return `<div class="wrap"><section class="sec">
      <div class="row" style="flex-wrap:nowrap"><div style="width:56px;flex:none">${CL.owlSVG(owl.stage.id, 'feliz')}</div><div><h1 style="margin:0;font-size:30px">Oráculo</h1><span class="tiny muted" id="eng">${esc(s.profile.owlName)} responde com: ${esc(CL.ai.label())}</span></div></div>
    </section>
    <section class="sec"><h2>Indicações para você</h2>
      <div class="card">
        ${recs ? `<ul class="ranks">${recs.items.map(r => `<li class="rank"><span class="pos">${CL.icon('sparkle', 'width="18"')}</span><div><b>${esc(r.title)}</b><div class="tiny muted">${esc(r.author)}${r.why ? ' · ' + esc(r.why) : ''}</div></div>${inShelf(r.title) ? '<span class="tiny muted">na estante</span>' : wishBtn(r.title, r.author)}</li>`).join('')}</ul>
          <p class="tiny muted">Indicações de ${esc(recs.engine)} a partir dos seus livros, notas, abandonos, ritmo e horário, em ${esc(fmtWhen(recs.at))}.</p>`
        : local.length ? `<p class="small muted" style="margin-top:0">Da sua lista de quero ler, nesta ordem:</p><ul class="ranks">${local.map(r => `<li class="rank"><span class="pos">${CL.icon('book', 'width="18"')}</span><div><b>${esc(r.title)}</b><div class="tiny muted">${esc(r.why)}</div></div><button class="btn ghost small" data-act="book" data-id="${esc(r.id)}">Abrir</button></li>`).join('')}</ul>`
        : '<p class="small muted" style="margin-top:0">Peça indicações e o Oráculo olha seus livros lidos, notas, abandonos, ritmo e horário de leitura.</p>'}
        <button class="btn small" data-act="recs" ${busy['recs'] ? 'disabled' : ''}>${busy['recs'] ? 'Consultando...' : `${CL.icon('sparkle', 'width="16"')} ${recs ? 'Novas indicações' : 'Pedir indicações'}`}</button>
      </div>
    </section>
    <section class="sec"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Conversa</h2>${s.chat.length ? '<button class="btn ghost small" data-act="clearchat">Limpar</button>' : ''}</div>
      <div class="seg scroll" style="margin:12px 0">${prompts.map((p, i) => `<button data-act="ask" data-id="${i}">${esc(p)}</button>`).join('')}</div>
      <div class="chat" id="chat">${s.chat.length ? s.chat.map(m => `<div class="msg ${m.role === 'user' ? 'me' : 'ai'}">${esc(m.content)}${m.engine ? `<span class="src">${esc(m.engine)}</span>` : ''}</div>`).join('') : `<div class="msg ai">Saudações. Eu sou ${esc(s.profile.owlName)}, guardiã da sua estante. Posso conversar sobre o livro que você está lendo sem passar do ponto em que você está, montar planos e ajudar a escolher a próxima leitura.</div>`}</div>
      <form class="composer" id="cf"><input id="ci" placeholder="Pergunte ao Oráculo" aria-label="Mensagem" autocomplete="off"><button class="btn" aria-label="Enviar">Enviar</button></form>
    </section></div>`;
  }
  after.oraculo = function () {
    $('#cf').addEventListener('submit', e => { e.preventDefault(); const v = $('#ci').value.trim(); if (v) send(v); });
  };
  let sending = false;
  async function send(text) {
    if (sending) return; sending = true;
    const s = S();
    const b = chatBook ? CL.books.get(chatBook) : CL.books.reading()[0];
    const gd = CL.golden();
    const ctxLine = (b ? `\n\n(Livro em foco: ${b.title}${b.author ? ', de ' + b.author : ''}, ${CL.books.pct(b)}% lido. Não revele nada depois desse ponto.)` : '') + (gd.enough ? `\n(Hora dourada do leitor: das ${gd.start}h às ${gd.end}h, mais forte às ${CL.WEEKDAYS[gd.bestDay]}s.)` : '');
    const history = s.chat.slice(-10).map(m => ({ role: m.role, content: m.content }));
    s.chat.push({ role: 'user', content: text }); CL.store.save(); render();
    const chat = $('#chat');
    const bubble = document.createElement('div'); bubble.className = 'msg ai'; bubble.textContent = 'Consultando os pergaminhos...'; chat.appendChild(bubble);
    bubble.scrollIntoView({ block: 'end' });
    const r = await CL.ai.ask({ prompt: text + ctxLine, history, onText: t => { bubble.textContent = t; } });
    s.chat.push({ role: 'assistant', content: r.text.replace(/—/g, ','), engine: r.engine }); s.chat = s.chat.slice(-60); CL.store.save();
    sending = false;
    if (route() === 'oraculo') { render(); const c = $('#chat'); c && c.lastElementChild && c.lastElementChild.scrollIntoView({ block: 'end' }); }
  }

  /* ---------- AJUSTES ---------- */
  function vAjustes() {
    const s = S(), g = s.settings.gemini;
    return `<div class="wrap"><section class="sec">
      <h1>Ajustes</h1>
      <form id="af" class="card">
        <label for="an">Seu nome</label><input id="an" value="${esc(s.profile.name)}">
        <label for="ah">Seu @ no Instagram (aparece no rodapé dos posts)</label><input id="ah" value="${esc(s.profile.handle || '')}" placeholder="@seuperfil" autocomplete="off">
        <label for="ao">Nome da coruja guardiã</label><input id="ao" value="${esc(s.profile.owlName)}">
        <div class="grid2"><div><label for="ag">Missão diária</label><input id="ag" type="number" inputmode="numeric" min="1" value="${CL.goal.today()}"></div>
        <div><label for="au">Medida</label><select id="au"><option value="pages" ${CL.goal.unit() === 'pages' ? 'selected' : ''}>Páginas</option><option value="minutes" ${CL.goal.unit() === 'minutes' ? 'selected' : ''}>Minutos</option></select></div></div>
        <p class="tiny muted">Mudar a missão vale a partir de hoje e não altera os dias passados. Trocar a medida recalcula tudo na nova medida.</p>
        <button class="btn" style="margin-top:8px">Salvar</button>
      </form>
      <div class="card">
        <h3>IA e busca no app hospedado</h3>
        <p class="small muted">Dentro do Claude, a guardiã usa o Claude da sua conta, inclusive para buscar listas e notícias. No app hospedado, cole uma chave gratuita do Google AI Studio (aistudio.google.com). Ela fica só neste aparelho e libera a conversa, os guias, a legenda e a busca com Google Search. Sem chave ou sem internet, o guia local responde.</p>
        <label for="gk">Chave do Gemini (opcional)</label><input id="gk" type="password" autocomplete="off" value="${esc(g.key)}" placeholder="Cole a chave aqui">
        <label for="gm">Modelo</label><input id="gm" value="${esc(g.model)}">
        <button class="btn alt small" data-act="savegem" style="margin-top:10px">Salvar chave</button>
      </div>
      <div class="card">
        <h3>Backup</h3>
        <p class="small muted">Seus dados ficam só neste aparelho. Guarde um backup de vez em quando, principalmente antes de trocar de celular. O backup da Coruja Leitora também funciona aqui.</p>
        <div class="row"><button class="btn alt small" data-act="export">Exportar backup</button><label class="btn alt small" for="imp" style="margin:0">Importar backup</label><input id="imp" type="file" accept="application/json,.json" class="hidden"></div>
        ${s.sample ? '<button class="btn ghost small" data-act="clearsample" style="margin-top:10px">Apagar dados de exemplo</button>' : ''}
      </div>
      <div class="card">
        <h3>Instalar no celular</h3>
        <p class="small"><b>iPhone e iPad:</b> abra o endereço do app no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.</p>
        <p class="small"><b>Android:</b> abra no Chrome, toque no menu de três pontos e em Instalar app.</p>
        <p class="small muted">Depois de instalado, o app abre sem internet.${CL.inFrame ? ' Nesta prévia dentro do Claude a instalação e o modo off-line completo ficam desligados.' : ''}</p>
      </div>
      <button class="btn ghost small" data-act="reset" style="color:var(--danger)">Apagar todos os dados</button>
    </section></div>`;
  }
  after.ajustes = function () {
    $('#af').addEventListener('submit', e => {
      e.preventDefault(); const s = S();
      s.profile.name = $('#an').value.trim() || 'Leitor'; s.profile.owlName = $('#ao').value.trim() || 'Lumi';
      let h = $('#ah').value.trim().replace(/\s+/g, ''); if (h && !h.startsWith('@')) h = '@' + h; s.profile.handle = h;
      CL.goal.set(Math.max(1, Number($('#ag').value) || 20), $('#au').value);
      CL.store.save(); CL.toast('Ajustes salvos.'); render();
    });
    $('#imp').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const obj = JSON.parse(await f.text()); if (!obj || !Array.isArray(obj.logs)) throw 0; CL.store.replace(obj); CL.toast('Backup importado.'); render(); }
      catch (err) { CL.toast('Esse arquivo não é um backup do app.'); }
    });
  };

  /* ---------- regras ---------- */
  function rulesSheet() {
    const g = CL.goal.today(), u = unitName(2);
    const ranks = CL.owl.STAGES.map(x => `${x.title} (${x.xp.toLocaleString('pt-BR')} XP)`).join(', ');
    sheet(`<h2>Regras do reino</h2>
      <h3>Postos</h3><p class="small">Cada página vale 10 XP e cada minuto vale 2 XP. Vigílias completas valem 25, vilões derrotados 300 e livros concluídos 200. A ordem da Sociedade: ${esc(ranks)}.</p>
      <h3>Batalhas</h3><p class="small">Toda segunda chega um vilão novo, com vida igual a 7 vezes a sua missão (${g * 7} ${u}). Cumprir a missão dá dano 1×. Dobrar no dia (${g * 2} ${u}) dá dano 2×, e triplicar (${g * 3} ${u}) dá dano 3× em tudo o que você leu naquele dia.</p>
      <h3>Chama do farol</h3><p class="small">O dia conta quando você cumpre a missão. A cada 7 dias seguidos você ganha um escudo, com no máximo 2 guardados, e o escudo salva um dia perdido. Uma vez por semana, ler pelo menos um quarto da missão vira dia de respiro e mantém a chama. Sem escudo, a chama apaga, mas fica uma brasa: lendo o dobro da missão em até 2 dias, ela volta inteira.</p>
      <h3>Recompensas da chama</h3><p class="small">Marcos em 3, 7, 14, 30, 60, 100, 200 e 365 dias dão XP extra, de 15 XP por dia da sequência.</p>
      <h3>Medalhas</h3><p class="small">Dez linhagens com quatro graus cada: bronze, prata, ouro e lendária. Páginas, chama, vigílias, golpe triplo, livros, vilões, horas, trechos guardados, leituras depois das 22h e antes das 7h.</p>
      <h3>Troféus e selos</h3><p class="small">Um troféu para cada vilão vencido, um brasão para cada posto, e feitos raros: semana perfeita, mês de ouro, maratona de 100 páginas num dia e chama centenária. Cada livro concluído ganha um selo de cera.</p>
      <button class="btn wide" data-act="close">Entendi</button>`);
  }

  /* ---------- primeira vez ---------- */
  function onboarding() {
    sheet(`<div style="width:120px;margin:0 auto">${CL.crestSVG(0, 120)}</div>
      <h2 class="center">Bem-vindo à Sociedade dos Leitores</h2>
      <p class="center muted small">Um ovo de coruja espera na sua estante. Ele choca com as suas leituras e cresce de Noviço a Mestre da Sociedade.</p>
      <form id="of">
        <label for="on1">Seu nome</label><input id="on1" placeholder="Como devo te chamar?">
        <label for="on2">Nome da coruja guardiã</label><input id="on2" value="Lumi">
        <div class="grid2"><div><label for="on3">Missão diária</label><input id="on3" type="number" inputmode="numeric" min="1" value="20"></div>
        <div><label for="on4">Medida</label><select id="on4"><option value="pages">Páginas</option><option value="minutes">Minutos</option></select></div></div>
        <button class="btn wide" style="margin-top:16px">Entrar na Sociedade</button>
        <button class="btn alt wide" type="button" data-act="sample" style="margin-top:8px">Ver o app com dados de exemplo</button>
      </form>`, bg => {
      $('#of', bg).addEventListener('submit', e => {
        e.preventDefault(); const s = S();
        s.profile.name = $('#on1', bg).value.trim() || 'Leitor'; s.profile.owlName = $('#on2', bg).value.trim() || 'Lumi';
        const v = Math.max(1, Number($('#on3', bg).value) || 20); s.settings.goalUnit = $('#on4', bg).value; s.settings.goalHistory = [{ from: '2000-01-01', value: v }];
        s.profile.onboarded = true; CL.store.save(); closeSheet(); render();
      });
    });
  }
  function loadSample() {
    const s = CL.store.fresh(); const t = CL.date.today(), d = n => CL.date.addDays(t, -n);
    const nm = $('#on1') ? $('#on1').value.trim() : '';
    s.profile = { name: nm || 'Leitor', owlName: ($('#on2') && $('#on2').value.trim()) || 'Lumi', created: d(30), onboarded: true, handle: '@sociedadedosleitores' };
    s.sample = true;
    s.books = [
      { id: 'b1', title: 'Grande sertão: veredas', author: 'João Guimarães Rosa', totalPages: 560, format: 'papel', status: 'lendo', page: 330, pct: 0, started: d(24), genre: 'romance', cover: 'https://covers.openlibrary.org/b/isbn/9788535908466-L.jpg' },
      { id: 'b2', title: 'Dom Casmurro', author: 'Machado de Assis', totalPages: 256, format: 'kindle', status: 'lendo', page: 0, pct: 41, started: d(8), genre: 'romance', cover: 'https://covers.openlibrary.org/b/isbn/9788594318602-L.jpg' },
      { id: 'b3', title: 'A hora da estrela', author: 'Clarice Lispector', totalPages: 88, format: 'papel', status: 'lido', page: 88, pct: 100, started: d(30), finished: d(27), rating: 5, genre: 'novela', review: 'Curto e devastador. Clarice faz da vida de Macabéa uma pergunta que fica com a gente por dias.' },
      { id: 'b5', title: 'O Hobbit', author: 'J. R. R. Tolkien', totalPages: 336, format: 'papel', status: 'lido', page: 336, pct: 100, started: d(26), finished: d(25), rating: 4, genre: 'fantasia', review: 'Uma aventura que começa numa toca confortável e termina longe de casa. Tolkien escreve com humor e com um gosto de lenda antiga.' },
      { id: 'b4', title: 'Memórias póstumas de Brás Cubas', author: 'Machado de Assis', totalPages: 240, format: 'papel', status: 'quero', page: 0, pct: 0 }
    ];
    // horários concentrados à noite para a hora dourada aparecer
    const plan = [[30, 'b3', 30, 35], [29, 'b3', 28, 30], [28, 'b3', 22, 25], [27, 'b3', 8, 10], [26, 'b5', 130, 150], [25, 'b5', 206, 240], [24, 'b1', 24, 40], [23, 'b1', 26, 35], [22, 'b1', 12, 20], [21, 'b1', 30, 45], [20, 'b1', 22, 30], [19, 'b1', 45, 60], [18, 'b1', 20, 30], [17, 'b1', 25, 35], [16, 'b1', 21, 30], [15, 'b1', 20, 25], [14, 'b1', 30, 40], [13, 'b1', 24, 30], [12, 'b1', 26, 35], [11, 'b1', 12, 20], [10, 'b1', 30, 45], [9, 'b1', 22, 30], [8, 'b2', 40, 50], [7, 'b1', 45, 60], [6, 'b2', 40, 50], [5, 'b1', 21, 30], [4, 'b1', 20, 25], [3, 'b2', 35, 40], [2, 'b1', 64, 80], [1, 'b1', 24, 30]];
    const quotes = { 21: 'Viver é muito perigoso.', 2: 'O que ela quer da gente é coragem.', 13: 'Mestre não é quem sempre ensina, mas quem de repente aprende.' };
    for (const [n, b, p, m] of plan) {
      const hour = n % 5 === 0 ? 6 : n % 3 === 0 ? 13 : 21;
      const ts = CL.date.parseDay(d(n)).getTime() + hour * 36e5 + m * 60000;
      s.logs.push({ id: 'l' + n, date: d(n), ts, bookId: b, pages: p, minutes: m, quote: quotes[n] || '', note: '', source: n % 2 ? 'pomodoro' : 'manual', finished: (n === 27 || n === 25) || undefined });
      if (n % 2) s.trees.push({ id: 't' + n, date: d(n), minutes: m, ok: n !== 7, kind: n, bookId: b });
    }
    s.kudos = { l2: true, l7: true };
    CL.store.replace(s); closeSheet(); render(); CL.toast('Dados de exemplo carregados. Dá para apagar em Ajustes.');
  }

  /* ---------- cliques ---------- */
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act, id = el.dataset.id, s = S();
    const SS = CL.studioState;
    switch (act) {
      case 'close': closeSheet(); break;
      case 'closecel': el.closest('.celebrate').remove(); break;
      case 'log': closeSheet(); logSheet(id ? { bookId: id } : {}); break;
      case 'rules': rulesSheet(); break;
      case 'book': bookSheet(id); break;
      case 'addbook': addBookSheet(); break;
      case 'shelf': shelfFilter = id; render(); break;
      case 'guide': genGuide(CL.books.get(id)); break;
      case 'talk': chatBook = id; closeSheet(); break;
      case 'delbook': if (el.dataset.sure) { s.books = s.books.filter(b => b.id !== id); CL.store.save(); closeSheet(); render(); } else { el.dataset.sure = '1'; el.textContent = 'Toque de novo para remover'; } break;
      case 'wish': CL.addWish(el.dataset.title, el.dataset.author); render(); break;
      case 'post': { const c = el.closest('.celebrate'); c && c.remove(); goStudio({ logId: id, bookId: null, tpl: 'metricas' }); break; }
      case 'postbook': { const b = CL.books.get(id); closeSheet(); goStudio({ logId: (s.logs.filter(l => l.bookId === id).slice(-1)[0] || {}).id || null, bookId: id, tpl: b && b.status === 'lido' ? 'resenha' : 'livro' }); break; }
      case 'posthonor': closeSheet(); goStudio({ honorId: id, tpl: 'medalha' }); break;
      case 'posttpl': goStudio({ tpl: id }); break;
      case 'honor': honorSheet(id); break;
      case 'ics': icsReminder(); break;
      case 'kudo': s.kudos[id] = !s.kudos[id]; CL.store.save(); render(); break;
      case 'dellog': if (el.dataset.sure) { s.logs = s.logs.filter(l => l.id !== id); CL.store.save(); render(); } else { el.dataset.sure = '1'; el.textContent = 'Apagar?'; } break;
      case 'pomo-dur': s.settings.pomodoro.focus = Number(id); CL.store.save(); render(); break;
      case 'pomo-start': {
        const sel = $('#pb');
        pomo = { bookId: sel ? sel.value : '', focus: s.settings.pomodoro.focus, elapsed: 0, resumedAt: Date.now(), paused: false, kind: Math.floor(Math.random() * 6) };
        savePomo(); keepAwake(true); render(); break;
      }
      case 'pomo-pause':
        if (pomo.paused) { pomo.paused = false; pomo.resumedAt = Date.now(); } else { pomo.elapsed += Date.now() - pomo.resumedAt; pomo.paused = true; }
        savePomo(); render(); break;
      case 'pomo-quit': if (el.dataset.sure) finishPomo(false); else { el.dataset.sure = '1'; el.textContent = 'Toque de novo para apagar'; } break;
      /* Conselho */
      case 'listkind': listKind = id; render(); break;
      case 'olperiod': olPeriod = id; render(); break;
      case 'getlist': run('list', () => CL.conselho.bestsellers(listKind)); break;
      case 'getol': run('ol', () => CL.conselho.openLibraryTrending(olPeriod)); break;
      case 'getnews': run('news', () => CL.conselho.news()); break;
      case 'getcur': run('cur', () => CL.conselho.curadoria(), 'Curadoria pronta.'); break;
      case 'recs': run('recs', async () => { const r = await CL.ai.recommend(); if (!r || !r.items.length) throw new Error('sem IA'); s.recs = r; CL.store.save(); }); break;
      /* Estúdio */
      case 'fmt': SS.format = id; render(); break;
      case 'filter': SS.filter = id; render(); break;
      case 'tpl': SS.tpl = id; render(); break;
      case 'look': SS.look = id; SS.cache = {}; render(); break;
      case 'nophoto': CL.studio.clearPhoto(); render(); break;
      case 'quote': { const all = (SS.aiQuotes || []).concat(SS.quotes); SS.quote = all[Number(id)]; if (SS.format !== 'carrossel' && SS.format !== 'reels') SS.tpl = 'citacao'; render(); break; }
      case 'aiquotes': {
        el.disabled = true; el.textContent = 'Analisando a foto...';
        const q = await CL.ai.quotesFromAI(SS.blob, CL.studio.moodText(SS.feat));
        if (q && q.length) { SS.aiQuotes = q; SS.quote = q[0]; if (SS.format !== 'carrossel' && SS.format !== 'reels') SS.tpl = 'citacao'; } else CL.toast('A IA não respondeu agora. Use as sugestões do acervo.');
        render(); break;
      }
      case 'caption': {
        const cap = $('#cap'); if (cap) SS.caption = cap.value;
        busy['cap'] = true; render();
        try { const r = await CL.ai.caption(CL.studio.data(), SS.format === 'reels' || SS.format === 'carrossel' ? 'metricas' : SS.tpl); SS.caption = r.text.trim(); }
        catch (err) { SS.caption = CL.ai.localCaption(CL.studio.data(), SS.tpl); }
        busy['cap'] = false; render(); break;
      }
      case 'copycap': {
        const cap = $('#cap'); const txt = cap ? cap.value : SS.caption; if (!txt) { CL.toast('Gere ou escreva a legenda primeiro.'); break; }
        try { await navigator.clipboard.writeText(txt); CL.toast('Legenda copiada.'); }
        catch (err) { cap && (cap.select(), document.execCommand && document.execCommand('copy')); CL.toast('Legenda selecionada. Use Copiar do teclado se precisar.'); }
        break;
      }
      case 'saveimg': { const c = $('#cv'); const b = await canvasBlob(c); await CL.deliver(b, `sociedade-${SS.format}-${SS.tpl}-${CL.date.today()}.jpg`); break; }
      case 'savecar': {
        const cs = [...document.querySelectorAll('#slides canvas')];
        if (navigator.canShare) {
          const files = await Promise.all(cs.map(async (c, i) => new File([await canvasBlob(c)], `sociedade-carrossel-${i + 1}.jpg`, { type: 'image/jpeg' })));
          try { if (navigator.canShare({ files })) { await navigator.share({ files }); break; } } catch (err) { if (err.name === 'AbortError') break; }
        }
        for (let i = 0; i < cs.length; i++) await CL.deliver(await canvasBlob(cs[i]), `sociedade-carrossel-${i + 1}.jpg`);
        break;
      }
      case 'reel': {
        el.disabled = true; const p = $('#reelp');
        try {
          const blob = await CL.studio.recordReel($('#cv'), x => { p.textContent = `Gravando ${Math.round(x * 100)}%`; });
          p.textContent = 'Vídeo pronto.';
          await CL.deliver(blob, `sociedade-reels-${CL.date.today()}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`);
        } catch (err) { CL.toast(err.message || 'Não consegui gravar o vídeo.'); }
        el.disabled = false; break;
      }
      /* Oráculo */
      case 'ask': send(el.textContent); break;
      case 'clearchat': s.chat = []; CL.store.save(); render(); break;
      case 'savegem': s.settings.gemini.key = $('#gk').value.trim(); s.settings.gemini.model = $('#gm').value.trim() || 'gemini-flash-latest'; CL.store.save(); CL.toast('Chave salva neste aparelho.'); refreshSearch(); break;
      case 'export': {
        const blob = new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' });
        await CL.deliver(blob, `sociedade-dos-leitores-backup-${CL.date.today()}.json`); break;
      }
      case 'clearsample': { const p = s.profile; const f = CL.store.fresh(); f.profile = { ...p }; f.settings = s.settings; CL.store.replace(f); render(); CL.toast('Exemplo apagado.'); break; }
      case 'reset': if (el.dataset.sure) { CL.store.replace(CL.store.fresh()); render(); onboarding(); } else { el.dataset.sure = '1'; el.textContent = 'Toque de novo para apagar tudo'; } break;
      case 'sample': loadSample(); break;
    }
  });

  /* ---------- início ---------- */
  CL.store.load();
  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });
  window.addEventListener('online', () => { shell(); refreshSearch(); }); window.addEventListener('offline', () => { shell(); refreshSearch(); });
  document.addEventListener('cl-ai', () => { const e = $('#eng'); if (e) e.textContent = `${S().profile.owlName} responde com: ${CL.ai.label()}`; refreshSearch(); if (route() === 'estudio') render(); });
  render();
  refreshSearch();
  if (!S().profile.onboarded) onboarding();
  if (pomo && !pomo.finished) tickPomo();
  if ('serviceWorker' in navigator && !CL.inFrame && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})(window.CL);
