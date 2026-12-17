/* Desenhos em SVG: coruja guardiã, vilões, velas, medalhas, troféus, brasões e ícones. */
window.CL = window.CL || {};
(function (CL) {
  const I = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    books: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.5 5l3.5-1 3 15-3.5 1z" transform="scale(.92) translate(1 1)"/>',
    feed: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>',
    flame: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/>',
    shield: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>',
    sword: '<path d="M14 3h7v7L10 21l-3-3zM5 16l3 3M3 21l3-3"/>',
    star: '<path d="M12 2l3 7 7 .6-5.3 4.7L18 22l-6-3.6L6 22l1.3-7.7L2 9.6 9 9z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M10 15h4v3h-4zM8 21h8"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l8-8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-6-6-9 9"/>',
    candle: '<path d="M9 10h6v11H9zM12 3c1.6 2 2 3.2 2 4a2 2 0 0 1-4 0c0-.8.4-2 2-4z"/>',
    crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
    scroll: '<path d="M6 4h11a3 3 0 0 1 0 6H8M6 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V10M6 4a2 2 0 0 1 2 2v2M10 14h6M10 17h4"/>',
    castle: '<path d="M3 21V9h3V6h3v3h2V5h2v4h2V6h3v3h3v12h-7v-5h-4v5z"/>',
    quill: '<path d="M20 3C10 5 6 11 5 21M20 3c0 8-5 13-12 13M9 12h5"/>',
    moon: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
    sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V4H3v13h4"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>'
  };
  CL.icon = (n, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${I[n] || ''}</svg>`;

  /* ---------- corujinha ---------- */
  function eyes(mood, cx1, cx2, cy, r) {
    if (mood === 'radiante') {
      return `<path d="M${cx1 - r * .7} ${cy + 2} q${r * .7} ${-r * 1.1} ${r * 1.4} 0" stroke="#2a1d14" stroke-width="5" fill="none" stroke-linecap="round"/>
              <path d="M${cx2 - r * .7} ${cy + 2} q${r * .7} ${-r * 1.1} ${r * 1.4} 0" stroke="#2a1d14" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
    const lid = (mood === 'sonolenta' || mood === 'cansada');
    const e = cx => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#2a1d14"/>
      <circle cx="${cx + r * .35}" cy="${cy - r * .35}" r="${r * .32}" fill="#fff"/>
      <circle cx="${cx - r * .3}" cy="${cy + r * .35}" r="${r * .14}" fill="#fff" opacity=".8"/>
      ${lid ? `<path d="M${cx - r - 2} ${cy - 1} a${r + 2} ${r + 2} 0 0 1 ${2 * r + 4} 0 z" fill="#f6e3c8"/><path d="M${cx - r - 1} ${cy - 1} h${2 * r + 2}" stroke="#2a1d14" stroke-width="2.5" stroke-linecap="round"/>` : ''}`;
    return e(cx1) + e(cx2);
  }
  CL.owlSVG = function (stage = 'filhote', mood = 'feliz', opts = {}) {
    const gold = stage === 'lendaria';
    const body = gold ? '#d9a441' : '#c9824a', dark = gold ? '#a8741c' : '#9b5a2c', belly = '#f6e3c8', disc = '#fff3e2';
    if (stage === 'ovo') {
      return `<svg viewBox="0 0 200 200" role="img" aria-label="Ovo da corujinha">
        <ellipse cx="100" cy="178" rx="52" ry="9" fill="#000" opacity=".18"/>
        <path d="M100 26c34 0 60 52 60 92 0 34-27 58-60 58s-60-24-60-58c0-40 26-92 60-92z" fill="#fff6e8"/>
        <circle cx="76" cy="82" r="9" fill="#c9824a" opacity=".5"/><circle cx="126" cy="66" r="6" fill="#c9824a" opacity=".5"/><circle cx="132" cy="140" r="10" fill="#c9824a" opacity=".45"/>
        <path d="M52 112l18-10 14 12 16-12 16 12 14-12 18 10" stroke="#9b5a2c" stroke-width="4" fill="none" stroke-linejoin="round"/>
        <circle cx="86" cy="128" r="7" fill="#2a1d14"/><circle cx="114" cy="128" r="7" fill="#2a1d14"/>
        <circle cx="88" cy="126" r="2.4" fill="#fff"/><circle cx="116" cy="126" r="2.4" fill="#fff"/>
        ${mood === 'radiante' ? '<path d="M150 40l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffc23d"/>' : ''}
      </svg>`;
    }
    const small = stage === 'filhote';
    const tufts = small ? '' : `<path d="M52 62l-8-34 30 22z" fill="${dark}"/><path d="M148 62l8-34-30 22z" fill="${dark}"/>`;
    const glasses = ['aprendiz', 'sabia'].includes(stage) ? `<g fill="none" stroke="#3b2a1e" stroke-width="4"><circle cx="78" cy="86" r="21"/><circle cx="122" cy="86" r="21"/><path d="M99 86h2"/></g>` : '';
    const hat = stage === 'exploradora' ? `<path d="M50 70c0-34 22-46 50-46s50 12 50 46h-14c0-20-14-30-36-30S64 50 64 70z" fill="#9aa4ad" stroke="#5e6870" stroke-width="3"/><path d="M100 24v46" stroke="#5e6870" stroke-width="4"/><path d="M100 24c10-14 30-16 40-8-12 0-26 4-40 8z" fill="#8c1f2c"/>` : '';
    const shield = ['aprendiz', 'exploradora'].includes(stage) ? `<g transform="translate(136 120)"><path d="M0 0h30v18c0 14-8 22-15 26C8 40 0 32 0 18z" fill="#8c1f2c" stroke="#d9ad3c" stroke-width="3"/><path d="M15 6v28M6 18h18" stroke="#d9ad3c" stroke-width="3"/></g>` : '';
    const robe = stage === 'sabia' ? `<path d="M52 150c10 22 30 32 48 32s38-10 48-32c-8 10-26 16-48 16s-40-6-48-16z" fill="#2c2a3a" opacity=".9"/>` : '';
    const cap = stage === 'sabia' ? `<path d="M100 26l56 18-56 18-56-18z" fill="#2c2a3a"/><path d="M76 50v12c16 8 32 8 48 0V50" fill="#2c2a3a"/><path d="M152 46v24" stroke="#ffc23d" stroke-width="4"/><circle cx="152" cy="72" r="5" fill="#ffc23d"/>` : '';
    const crown = gold ? `<path d="M64 46l10-24 14 16 12-22 12 22 14-16 10 24z" fill="#ffc23d" stroke="#a8741c" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="36" r="5" fill="#ff6b4a"/>` : '';
    const cape = gold ? `<path d="M48 104c-20 40-14 70 2 74h100c16-4 22-34 2-74z" fill="#8c1f2c" opacity=".95"/><path d="M50 176h100" stroke="#d9ad3c" stroke-width="5"/>` : '';
    const scarf = ['exploradora', 'sabia', 'lendaria'].includes(stage) ? `<path d="M62 122c24 12 52 12 76 0l2 12c-26 12-54 12-80 0z" fill="#8c1f2c"/><path d="M120 128l8 26 10-4-6-24z" fill="#6a1520"/>` : '';
    const book = stage === 'filhote' ? '' : `<g transform="translate(70 138)"><path d="M0 8l30-6 30 6v26l-30-6-30 6z" fill="#fff"/><path d="M30 2v26" stroke="#8c1f2c" stroke-width="3"/><path d="M0 8l30-6 30 6" stroke="#8c1f2c" stroke-width="4" fill="none"/><path d="M6 16h18M6 22h16M36 16h18M36 22h16" stroke="#c7cfc9" stroke-width="2"/></g>`;
    const sparkles = gold || mood === 'radiante' ? `<g fill="#ffc23d"><path d="M28 70l3 7 7 1-6 4 2 7-6-4-6 4 2-7-6-4 7-1z"/><path d="M170 96l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z"/><path d="M160 30l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/></g>` : '';
    const sc = small ? 'translate(100 112) scale(.82) translate(-100 -112)' : '';
    return `<svg viewBox="0 0 200 200" role="img" aria-label="Coruja guardiã, posto ${stage}, ${mood}">
      <ellipse cx="100" cy="186" rx="58" ry="9" fill="#000" opacity=".18"/>
      ${cape}
      <g transform="${sc}">
        ${tufts}
        <path d="M100 40c40 0 62 30 62 70 0 44-26 72-62 72s-62-28-62-72c0-40 22-70 62-70z" fill="${body}"/>
        <path d="M100 98c26 0 40 22 40 46 0 22-16 34-40 34s-40-12-40-34c0-24 14-46 40-46z" fill="${belly}"/>
        <g stroke="${dark}" stroke-width="3" fill="none" opacity=".55"><path d="M84 128q6 6 12 0M104 128q6 6 12 0M92 142q6 6 12 0M80 154q6 6 12 0M108 154q6 6 12 0"/></g>
        <path d="M40 104c-10 22-6 46 10 58 4-20 6-40 4-58z" fill="${dark}"/>
        <path d="M160 104c10 22 6 46-10 58-4-20-6-40-4-58z" fill="${dark}"/>
        <circle cx="78" cy="86" r="26" fill="${disc}"/><circle cx="122" cy="86" r="26" fill="${disc}"/>
        ${eyes(mood, 78, 122, 86, small ? 14 : 12)}
        <path d="M92 104l8 14 8-14z" fill="#ff9a3c"/>
        ${mood === 'radiante' || mood === 'feliz' ? '<circle cx="60" cy="106" r="7" fill="#ff8a80" opacity=".5"/><circle cx="140" cy="106" r="7" fill="#ff8a80" opacity=".5"/>' : ''}
        ${robe}${glasses}${scarf}${hat}${cap}${crown}
        <g fill="#ff9a3c"><path d="M80 180h14l-4 8h-6zM106 180h14l-4 8h-6z"/></g>
        ${book}${shield}
      </g>
      ${sparkles}
      ${mood === 'sonolenta' ? '<g fill="currentColor" font-family="Cinzel,serif" font-weight="700" opacity=".7"><text x="150" y="44" font-size="20">z</text><text x="166" y="28" font-size="14">z</text></g>' : ''}
    </svg>`;
  };

  /* ---------- vilões ---------- */
  CL.villainSVG = function (v, defeated = false, hpPct = 1) {
    const c = defeated ? '#9aa39e' : v.color;
    const eye = cx => defeated
      ? `<path d="M${cx - 7} 77l14 14M${cx + 7} 77l-14 14" stroke="#1b1a24" stroke-width="5" stroke-linecap="round"/>`
      : `<circle cx="${cx}" cy="84" r="11" fill="#fff"/><circle cx="${cx + 2}" cy="86" r="6" fill="#1b1a24"/><path d="M${cx - 13} ${cx < 100 ? 68 : 72}l26 ${cx < 100 ? 6 : -6}" stroke="#1b1a24" stroke-width="5" stroke-linecap="round"/>`;
    const extras = {
      preguica: `<path d="M120 60c26-10 50 10 44 34-6 22-36 24-44 8" fill="#f0c36a" stroke="#b88b2e" stroke-width="4"/><path d="M134 76c8-4 16 2 14 10" stroke="#b88b2e" stroke-width="4" fill="none"/>`,
      distracao: `<path d="M50 52l10-26 10 22 12-24 10 24 12-22 10 24 12-24 8 26" fill="${c}" stroke="#00000033" stroke-width="3"/><rect x="132" y="104" width="30" height="48" rx="6" fill="#263238"/><rect x="136" y="110" width="22" height="32" rx="3" fill="#80deea"/>`,
      procrastina: `<path d="M44 150c10 20 20 0 30 18 10-18 20 0 28-18 10 18 20 0 30 18 10-18 18 0 24-18" fill="${c}"/>`,
      rolagem: `<path d="M66 46l8-20 14 14 12-18 12 18 14-14 8 20z" fill="#ffc23d"/><rect x="38" y="104" width="26" height="42" rx="6" fill="#263238"/><path d="M44 114h14M44 122h14M44 130h10" stroke="#80deea" stroke-width="3"/>`,
      nevoa: `<circle cx="52" cy="70" r="20" fill="${c}" opacity=".7"/><circle cx="150" cy="64" r="16" fill="${c}" opacity=".7"/><circle cx="160" cy="130" r="14" fill="${c}" opacity=".6"/>`,
      cansaco: `<path d="M40 70l-12-10M160 70l12-10" stroke="${c}" stroke-width="10" stroke-linecap="round"/><path d="M76 132q24 -12 48 0" stroke="#1b1a24" stroke-width="5" fill="none"/>`,
      excesso: `<circle cx="40" cy="60" r="18" fill="${c}"/><circle cx="160" cy="60" r="18" fill="${c}"/><circle cx="36" cy="56" r="4" fill="#fff"/><circle cx="164" cy="56" r="4" fill="#fff"/>`
    };
    return `<svg viewBox="0 0 200 200" role="img" aria-label="${v.name}${defeated ? ', derrotado' : ''}">
      <ellipse cx="100" cy="186" rx="58" ry="9" fill="#000" opacity=".18"/>
      <path d="M100 40c46 0 66 40 66 84 0 40-28 58-66 58s-66-18-66-58c0-44 20-84 66-84z" fill="${c}"/>
      ${extras[v.id] || ''}
      ${eye(78)}${eye(122)}
      ${defeated ? '<path d="M78 132q22 -14 44 0" stroke="#1b1a24" stroke-width="5" fill="none" stroke-linecap="round"/>' :
        '<path d="M70 124q30 22 60 0z" fill="#1b1a24"/><path d="M80 126l6 8 6-8 6 8 6-8 6 8 6-8" fill="#fff"/>'}
      ${hpPct < .5 && !defeated ? '<path d="M140 50l-10 18 8 2-6 16" stroke="#fff" stroke-width="4" fill="none"/>' : ''}
    </svg>`;
  };

  /* ---------- velas da vigília ----------
     progress 0..1: a vela vai queimando. out: apagou porque você saiu do app. */
  const WAX = ['#f3e6c8', '#e9d3a6', '#d9b77a', '#efe0d0', '#e8c9b0', '#f2dcc0'];
  CL.candleSVG = function (progress = 1, kind = 0, out = false, done = false) {
    const p = Math.max(0, Math.min(1, progress));
    const wax = WAX[kind % WAX.length];
    const H = done ? 46 : 110 - p * 64, top = 160 - H;
    const flame = out ? `<path d="M100 ${top - 8}c-6-10 8-14 0-26M104 ${top - 14}c6-8-6-12 2-22" stroke="#9a948a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`
      : `<g class="flame"><ellipse cx="100" cy="${top - 30}" rx="26" ry="34" fill="#ffcf66" opacity=".22"/><path d="M100 ${top - 52}c10 16 14 24 14 32a14 14 0 0 1-28 0c0-8 4-16 14-32z" fill="#ffb03a"/><path d="M100 ${top - 34}c5 8 7 12 7 16a7 7 0 0 1-14 0c0-4 2-8 7-16z" fill="#fff3c4"/></g>`;
    return `<svg viewBox="0 0 200 200" role="img" aria-label="${out ? 'Vela apagada' : 'Vela acesa'}">
      <ellipse cx="100" cy="182" rx="56" ry="9" fill="#000" opacity=".2"/>
      <path d="M52 166h96l-8 14H60z" fill="#8f6a14"/><path d="M46 160h108v8H46z" fill="#d9ad3c"/>
      <rect x="82" y="${top}" width="36" height="${H}" rx="6" fill="${wax}"/>
      <path d="M82 ${top + 6}c6 4 8 18 4 22M110 ${top + 4}c-4 6-2 14 2 16" stroke="#fff" stroke-width="4" opacity=".55" fill="none" stroke-linecap="round"/>
      <path d="M100 ${top}v-8" stroke="#3b2a1e" stroke-width="3"/>
      ${flame}
    </svg>`;
  };
  CL.treeSVG = (g, k, w) => CL.candleSVG(g, k, w);

  /* ---------- medalhas, troféus, brasões e selos ---------- */
  const GL = {
    book: 'M-10 -8h9l1 2 1-2h9v16h-9l-1 2-1-2h-9z',
    flame: 'M0 -14c2 6 9 9 9 17a9 9 0 0 1-18 0c0-5 3-8 4-9 0 3 2 4 3 4 0-6-1-8 2-12z',
    candle: 'M-4 -2h8v14h-8zM0 -14c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z',
    sword: 'M8 -12l4 0 0 4-14 14 2 2-3 3-2-2-3 3-2-2 3-3-2-2 3-3 2 2z',
    books: 'M-12 -10h6v20h-6zM-4 -10h6v20h-6zM4 -9l6-2 4 19-6 2z',
    shield: 'M0 -13l11 4v8c0 7-5 12-11 15-6-3-11-8-11-15v-8z',
    hourglass: 'M-8 -12h16M-8 12h16M-6 -12c0 7 12 7 12 12s-12 5-12 12M6 -12c0 7-12 7-12 12s12 5 12 12',
    quill: 'M11 -12C2 -10-4 -2-6 12M11 -12c0 9-6 14-14 14',
    moon: 'M7 4A11 11 0 1 1 -4 -11 8 8 0 0 0 7 4z',
    sun: 'M0 -5a5 5 0 1 1 0 10a5 5 0 1 1 0-10M0 -13v4M0 9v4M-13 0h4M9 0h4M-9 -9l3 3M6 6l3 3M-9 9l3-3M6 -6l3-3',
    crown: 'M-12 -6l6 5 6-9 6 9 6-5-3 14h-18z',
    calendar: 'M-11 -8h22v18h-22zM-11 -2h22M-5 -12v6M5 -12v6',
    star: 'M0 -12l3.5 7.5 8 .8-6 5.4 1.8 8L0 5.5-7.3 9.7l1.8-8-6-5.4 8-.8z'
  };
  const strokeGlyph = g => ['hourglass', 'quill', 'sun', 'calendar', 'sword'].includes(g);
  CL.glyph = (g, color = '#fff', sw = 2.4) => strokeGlyph(g)
    ? `<path d="${GL[g]}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${GL[g] || GL.star}" fill="${color}"/>`;

  CL.medalSVG = function (m, opts = {}) {
    const got = m.got !== false;
    const t = got ? m.tier : { color: '#a7a39a', dark: '#77736b' };
    const legend = m.tierIndex === 3 && got;
    const rib = legend ? ['#4e1d72', '#d9ad3c'] : ['#8c1f2c', '#5e1520'];
    return `<svg viewBox="0 0 120 150" role="img" aria-label="${m.name}${got ? '' : ', bloqueada'}">
      <path d="M38 0h18l14 54H52z" fill="${rib[0]}"/><path d="M64 0h18L68 54H50z" fill="${rib[1]}"/>
      <circle cx="60" cy="96" r="44" fill="${t.dark}"/>
      <circle cx="60" cy="96" r="38" fill="${t.color}"/>
      <circle cx="60" cy="96" r="31" fill="none" stroke="${t.dark}" stroke-width="2" stroke-dasharray="2 4"/>
      ${legend ? '<g fill="#d9ad3c"><circle cx="60" cy="52" r="5"/><circle cx="18" cy="96" r="4"/><circle cx="102" cy="96" r="4"/></g>' : ''}
      <g transform="translate(60 96) scale(1.35)">${CL.glyph(m.glyph, got ? '#fff8e6' : '#e9e6df', 2.2)}</g>
      ${got ? '' : '<g transform="translate(88 126)"><circle r="12" fill="#3a332b"/><path d="M-5 -1h10v8h-10zM-3 -1v-3a3 3 0 0 1 6 0v3" fill="none" stroke="#fff" stroke-width="2"/></g>'}
    </svg>`;
  };
  CL.trophySVG = function (t) {
    const got = t.got !== false;
    const c = got ? '#d9ad3c' : '#a7a39a', d = got ? '#8f6a14' : '#77736b';
    let emblem = '';
    if (t.kind === 'vilao') emblem = `<circle cx="60" cy="58" r="17" fill="${got ? t.villain.color : '#8d887f'}"/><circle cx="54" cy="55" r="4" fill="#fff"/><circle cx="66" cy="55" r="4" fill="#fff"/><path d="M52 64q8 6 16 0" stroke="#1b1a24" stroke-width="2.5" fill="none"/>`;
    else if (t.kind === 'posto') emblem = `<g transform="translate(60 58) scale(.9)">${CL.glyph('shield', '#8c1f2c')}<path d="M0 -6v14M-6 0h12" stroke="${c}" stroke-width="2.5"/></g>`;
    else emblem = `<g transform="translate(60 58) scale(.95)">${CL.glyph(t.glyph || 'star', '#fff8e6', 2.4)}</g>`;
    return `<svg viewBox="0 0 120 150" role="img" aria-label="${t.name}${got ? '' : ', bloqueado'}">
      <path d="M26 22h68v30c0 22-15 38-34 38S26 74 26 52z" fill="${c}"/>
      <path d="M26 30H12c0 18 8 28 18 30M94 30h14c0 18-8 28-18 30" fill="none" stroke="${c}" stroke-width="7"/>
      <path d="M26 22h68v8H26z" fill="${d}"/>
      ${emblem}
      <path d="M52 90h16v16H52z" fill="${d}"/><path d="M36 106h48l6 18H30z" fill="${c}"/><path d="M26 124h68v12H26z" fill="${d}"/>
      ${t.count > 1 ? `<g transform="translate(96 30)"><circle r="14" fill="#8c1f2c"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" font-family="sans-serif">${t.count}×</text></g>` : ''}
    </svg>`;
  };
  /* brasão do posto, com a coruja no centro */
  CL.crestSVG = function (stageIndex = 0, size = 120) {
    const fields = ['#6b5e4f', '#3b5b9a', '#2f6b4f', '#8c1f2c', '#2c2a3a', '#4e1d72'];
    const f = fields[stageIndex % fields.length];
    return `<svg viewBox="0 0 120 140" width="${size}" role="img" aria-label="Brasão do posto">
      <path d="M60 4l50 16v40c0 36-24 62-50 76C34 122 10 96 10 60V20z" fill="${f}" stroke="#d9ad3c" stroke-width="5"/>
      <path d="M60 18l38 12v30c0 28-18 48-38 60-20-12-38-32-38-60V30z" fill="none" stroke="#d9ad3c" stroke-width="1.5" opacity=".7"/>
      <g transform="translate(60 66)"><path d="M0 -26c16 0 24 12 24 28 0 18-10 28-24 28S-24 20-24 2c0-16 8-28 24-28z" fill="#c9824a"/><circle cx="-9" cy="-6" r="9" fill="#fff3e2"/><circle cx="9" cy="-6" r="9" fill="#fff3e2"/><circle cx="-9" cy="-6" r="4" fill="#2a1d14"/><circle cx="9" cy="-6" r="4" fill="#2a1d14"/><path d="M-3 2l3 6 3-6z" fill="#ff9a3c"/></g>
      ${Array.from({ length: stageIndex }, (_, i) => `<g transform="translate(${60 + (i - (stageIndex - 1) / 2) * 14} 124) scale(.55)"><path d="M0 -10l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#d9ad3c"/></g>`).join('')}
    </svg>`;
  };
  /* selo de cera de livro concluído */
  CL.sealSVG = function (b) {
    const letter = (b.title || '?').trim().charAt(0).toUpperCase();
    return `<svg viewBox="0 0 120 120" role="img" aria-label="Selo de ${b.title}">
      <path d="M60 6c10 0 14 8 24 10s16 10 16 20 6 16 4 26-10 14-12 24-10 16-20 16-14 8-24 6-16-8-24-10S8 88 8 78 2 62 4 52s10-14 12-24 10-16 20-16S50 6 60 6z" fill="#8c1f2c"/>
      <circle cx="60" cy="60" r="36" fill="#a8293a"/><circle cx="60" cy="60" r="30" fill="none" stroke="#5e1520" stroke-width="2"/>
      <text x="60" y="74" text-anchor="middle" font-size="40" font-family="Cinzel, Georgia, serif" font-weight="700" fill="#f3d9a4">${letter.replace(/[<&>"]/g, '')}</text>
    </svg>`;
  };
  CL.badgeSVG = (id, got) => { const m = CL.honors && CL.honors.byId(id); return m && m.tier ? CL.medalSVG(m) : CL.medalSVG({ name: id, got, glyph: 'star', tier: { color: '#d9ad3c', dark: '#8f6a14' } }); };

  /* ---------- capa gerada ---------- */
  const PAL = [['#8c1f2c', '#4a0f17'], ['#2f4f3a', '#16281d'], ['#3b5b9a', '#1f2f52'], ['#6b4a8f', '#35234a'], ['#8f6a14', '#4a370a'], ['#5e3a2a', '#2e1c13'], ['#2c2a3a', '#14131c']];
  CL.genCover = function (b) {
    let h = 0; for (const ch of (b.title || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const [a, c] = PAL[h % PAL.length];
    return { a, c };
  };
})(window.CL);
