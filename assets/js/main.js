(() => {
  'use strict';
  const site = window.SITE;
  const $ = id => document.getElementById(id);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const modal = $('modal');
  let lang = 'zh';
  let slide = 0, season = 0, photoIndex = 0;
  const pad = number => String(number).padStart(2, '0');
  const tr = (zh, en) => lang === 'zh' ? zh : en;
  const t = item => item[lang];
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${label}${icon('diagonal')}</a>`;
  const img = photo => `<img loading="lazy" decoding="async" src="${esc(photo.src)}" alt="${esc(t(photo.title))}">`;
  const staticText = $$('[data-en]').map(el => ({ el, zh:el.textContent, en:el.dataset.en }));
  const labels = $$('[data-label]').map(el => ({ el, zh:el.getAttribute('aria-label'), en:el.dataset.label }));

  // One rendering keeps all three models in the same light on every screen.
  function heroFrame(p, i) {
    if (!p.lineup) return `<div class="slide slide-${i}"><img src="${esc(p.src)}" alt="" fetchpriority="low"></div>`;
    const players = p.lineup.map(id => {
      return `<button class="player unit-${id}" data-player="${id}" aria-label="Booster ${id}" aria-haspopup="dialog">
        <span>Booster ${id}${icon('plus')}</span>
      </button>`;
    }).join('');
    return `<div class="slide lineup">
      <div class="pitch"><img src="${p.src}" alt="" fetchpriority="high"></div>
      <div class="players"><img src="assets/img/players.webp" alt="" fetchpriority="high">${players}</div>
    </div>`;
  }
  $('heroArt').innerHTML = site.hero.map(heroFrame).join('');
  $('slidePicks').innerHTML = site.hero.map((_,i) => `<button data-slide="${i}"></button>`).join('');
  $$('[data-player]').forEach(el => el.onclick = () => showRobot(site.robots.find(r => r.id === el.dataset.player)));
  const slides = $$('.slide');
  const picks = $$('[data-slide]');
  function showSlide(n) {
    slide = (n + slides.length) % slides.length;
    document.querySelector('.hero').classList.toggle('show-lineup', !!site.hero[slide].lineup);
    slides.forEach((el,i) => {
      el.classList.toggle('selected', i === slide);
      el.inert = i !== slide;
      picks[i].setAttribute('aria-pressed',i === slide);
      picks[i].setAttribute('aria-label', t(site.hero[i].title));
    });
    $('current').textContent = pad(slide+1);
    $('heroDescription').textContent = t(site.hero[slide].title);
  }
  $('heroPrev').onclick = () => showSlide(slide-1);
  $('heroNext').onclick = () => showSlide(slide+1);
  picks.forEach((button,i) => button.onclick = () => showSlide(i));

  // Draw both sides of a laurel from one branch. The rankings are ordinary type.
  function laurel(rank) {
    const leaves = Array.from({length:8}, (_, i) => `
      <g transform="rotate(${-50 - i*13.4} 32 30)">
        <path d="M32 7Q23 6 22 0Q30 1 32 7Z"/>
        <path d="M32 7Q25 7 23 13Q30 12 32 7Z"/>
      </g>`).join('');
    const branch = `<path d="M29 53Q2 46 11 20" stroke="currentColor" fill="none" stroke-width="1"/>${leaves}`;
    return `<span class="laurel rank-${rank}" aria-hidden="true"><svg viewBox="0 0 64 60"><g>${branch}</g><g transform="translate(64 0) scale(-1 1)">${branch}</g></svg><b>${rank}</b></span>`;
  }
  function renderHighlights() {
    $('highlights').innerHTML = site.highlights.map(item => `
      <a class="highlight" href="#honors" data-season="${item.season}">
        ${laurel(item.rank)}
        <span><small>${item.season}　${t(item.event)}</small><strong>${t(item.title)}</strong></span>
      </a>`).join('') + `<a class="more" href="#honors">${tr('全部荣誉','All honors')}${icon('arrow')}</a>`;
    $$('[data-season]').forEach(el => el.onclick = () => showSeason(site.honors.findIndex(s => s.season === el.dataset.season)));
  }
  function renderAbout() {
    const a = site.about, advisor = a.advisor;
    $('aboutTitle').textContent = t(a.headline);
    $('aboutCopy').innerHTML = `<p>${t(a.intro)}</p><p>${t(a.mission)}</p>`;
    $('nameStory').textContent = t(a.origin);
    $('aboutFigure').innerHTML = `<button aria-haspopup="dialog">${img(a.photo)}${icon('expand')}</button>`;
    $('aboutFigure').querySelector('button').onclick = () => openModal('portrait', t(a.photo.title), img(a.photo));
    $('team').innerHTML = `<div><b>${t(advisor.name)}</b><span>${t(advisor.role)}</span></div>
      <p>${t(advisor.intro)}</p>`;
    $('research').innerHTML = a.areas.map((area,i) => `<article><h3><i>${pad(i+1)}</i>${t(area.name)}</h3><p>${t(area.detail)}</p></article>`).join('');
  }
  $('seasons').innerHTML = site.honors.map((s,i) => `<button data-year="${i}">${s.season}</button>`).join('');
  $$('[data-year]').forEach((el,i) => el.onclick = () => showSeason(i));
  function awardMarkup({rank,group}) {
    const name = [null, tr('冠军','Champions'),tr('亚军','Runners-up'),tr('季军','Third place')][rank];
    return `<div class="award" data-rank="${rank}">${t(group) ? `<span>${esc(t(group))}</span>` : ''}
      <strong><svg viewBox="0 0 32 34" aria-hidden="true">
        <path fill="var(--trim)" d="m6 2 7 13 6-5-5-8ZM26 2l-7 13-6-5 5-8Z"/>
        <circle fill="var(--metal)" cx="16" cy="20" r="12"/>
        <circle fill="none" stroke="var(--trim)" stroke-width="1.25" cx="16" cy="20" r="10"/>
        <path fill="var(--trim)" d="m16 13 2.2 4.5 5 .7-3.6 3.4.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.4 5-.7Z"/>
      </svg>${name}</strong></div>`;
  }
  const cover = document.querySelector('.season-cover');
  function selectPhoto(n) {
    const photos = site.honors[season].photos;
    photoIndex = (n + photos.length) % photos.length;
    const p = photos[photoIndex];
    cover.dataset.seasonPhoto = photoIndex;
    cover.innerHTML = img(p) + icon('expand');
    $('seasonCaption').textContent = t(p.title);
    $('seasonIndex').textContent = pad(photoIndex+1)+' / '+pad(photos.length);
    $$('#seasonStrip button').forEach((button,index) => button.setAttribute('aria-pressed',index===photoIndex));
  }
  function showSeason(i) {
    if (season !== i) photoIndex = 0;
    season = i >= 0 ? i : 0;
    const s = site.honors[season];
    $$('[data-year]').forEach((button,n) => button.setAttribute('aria-pressed',n === season));
    $('results').innerHTML = s.entries.map(entry =>
      `<li><div class="event-name">${esc(t(entry.event))}${entry.note ? `<small>${esc(t(entry.note))}</small>` : ''}</div>
        ${entry.awards.length ? `<div class="awards">${entry.awards.map(awardMarkup).join('')}</div>` : ''}</li>`).join('');
    $('seasonStrip').innerHTML = s.photos.map((p,index) =>
      `<button aria-controls="seasonCaption" aria-label="${esc(t(p.title))}" data-thumbnail="${index}"><img src="${esc(p.src)}" loading="lazy" alt=""></button>`).join('');
    $('seasonStrip').hidden = s.photos.length < 2;
    document.querySelector('.season-paging').hidden = s.photos.length < 2;
    selectPhoto(photoIndex);
  }
  $('seasonStrip').onclick = event => {
    const thumb = event.target.closest('[data-thumbnail]');
    if (thumb) selectPhoto(+thumb.dataset.thumbnail);
  };
  $('seasonPrev').onclick = () => selectPhoto(photoIndex-1);
  $('seasonNext').onclick = () => selectPhoto(photoIndex+1);
  cover.onclick = () => showPhoto(photoIndex);
  swipe(cover, step => selectPhoto(photoIndex + step));

  // Robot details are opened directly from the three models in the hero.
  function specs(r) {
    return [[tr('身高','Height'),r.height+' cm'],[tr('约重','Weight (approx.)'),r.mass+' kg'],[tr('自由度','Degrees of freedom'),r.dof]]
      .map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  function showRobot(r) {
    const docs = 'https://docs.booster.tech/zh-CN/docs/product-manual/'+r.id.toLowerCase()+'/getting-started/specifications/';
    openModal('robot','Booster '+r.id,`<div class="robot-info"><img alt="Booster ${r.id}" src="${r.image}">
      <section><h3>Booster ${r.id}</h3><p>${t(r.version)}</p><dl>${specs(r)}</dl>
        <p>${tr('数据为厂商公开的该版本参考规格，队内参赛配置可能有所调整。','Manufacturer reference specifications for this version. Competition configurations may differ.')}</p>
        ${link(docs,tr('加速进化产品手册','Booster specifications (ZH)'))}
        ${link(r.source,tr('图片来源 · ','Image · ')+r.credit)}
      </section></div>`);
  }

  const previewCount = 6;
  const newsMore = $('newsMore');
  const newsFilters = $$('#newsFilters button');
  let category = 'all', expanded = false;
  function filterNews() {
    newsFilters.forEach(button => button.setAttribute('aria-pressed',button.dataset.filter === category));
    let total = 0;
    for (const row of $('newsList').children) {
      const matches = category === 'all' || row.dataset.category === category;
      row.hidden = !matches || (!expanded && total >= previewCount);
      if (matches) total++;
    }
    const shown = expanded ? total : Math.min(total, previewCount);
    $('newsStatus').textContent = tr(`显示 ${shown} 篇，共 ${total} 篇`,`Showing ${shown} of ${total} articles`);
    newsMore.hidden = total <= previewCount;
    newsMore.setAttribute('aria-expanded',expanded);
    newsMore.querySelector('span').textContent = expanded
      ? tr('收起报道','Show fewer')
      : tr(`查看全部 ${total} 篇`,`View all ${total} articles`);
  }
  newsFilters.forEach(button => button.onclick = () => {
    if (category === button.dataset.filter) return;
    category = button.dataset.filter;
    expanded = false;
    filterNews();
  });
  newsMore.onclick = () => {
    expanded = !expanded;
    filterNews();
    if (expanded) {
      const next = $$('#newsList a:not([hidden])')[previewCount];
      next?.focus({preventScroll:true});
    } else {
      newsFilters.find(button => button.dataset.filter === category).focus({preventScroll:true});
      $('news').scrollIntoView({block:'start'});
    }
  };
  function renderLinks() {
    $('newsList').innerHTML = site.news.map(n => `
      <a data-category="${n.category}" href="${esc(n.link)}" target="_blank" rel="noopener">
        <time datetime="${n.date.replaceAll('.','-')}">${n.date}</time>
        <h3>${esc(t(n.title))}</h3>
        <span class="outlet">${esc(t(n.source))}</span>${icon('diagonal')}
      </a>`).join('');
    filterNews();
    const c = site.links;
    $('external').innerHTML = link(c.university,t(site.team.university)) + link(c.college,t(site.team.college)) + link(c.github,'GitHub');
    $('year').textContent = new Date().getFullYear();
  }
  function openModal(type, title, body) {
    modal.dataset.type = type;
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = body;
    if (!modal.open) modal.showModal();
  }
  function showPhoto(n) {
    selectPhoto(n);
    const p = site.honors[season].photos[photoIndex];
    $('imageIndex').textContent = $('seasonIndex').textContent;
    openModal('photo',t(p.title),`<img src="${esc(p.src)}" alt="${esc(t(p.title))}">`);
  }
  $('modalClose').onclick = () => modal.close();
  $('prev').onclick = () => showPhoto(photoIndex-1);
  $('next').onclick = () => showPhoto(photoIndex+1);
  modal.onclick = event => { if (event.target === modal) modal.close(); };
  modal.onclose = () => $('modalBody').replaceChildren();
  modal.onkeydown = event => {
    if (modal.dataset.type !== 'photo') return;
    if (event.key === 'ArrowLeft') showPhoto(photoIndex-1);
    if (event.key === 'ArrowRight') showPhoto(photoIndex+1);
  };
  function swipe(el, handler) {
    let start;
    el.addEventListener('touchstart', e => { start = e.touches.length === 1 && e.touches[0]; },{passive:true});
    el.addEventListener('touchend', e => {
      if (!start || e.touches.length) return;
      const x = e.changedTouches[0].clientX-start.clientX;
      const y = e.changedTouches[0].clientY-start.clientY;
      if (Math.abs(x) > Math.max(52,Math.abs(y)*1.6)) handler(x < 0 ? 1 : -1);
      start = null;
    },{passive:true});
  }
  swipe(document.querySelector('.hero'),step => showSlide(slide+step));
  swipe(modal,step => { if (modal.dataset.type === 'photo') showPhoto(photoIndex+step); });

  const nav = $('nav'), menu = $('menuBtn');
  const navItems = $$('#navLinks a').map(a => ({ a, section:document.querySelector(a.hash) }));
  function setMenu(open) {
    nav.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded',open);
  }
  menu.onclick = () => setMenu(!nav.classList.contains('expanded'));
  document.addEventListener('click',e => {
    const anchor = e.target.closest('a');
    if (!nav.contains(e.target) || anchor) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('expanded')) {
      setMenu(false);
      menu.focus();
    }
  });
  function updateNav() {
    nav.classList.toggle('solid', scrollY > 30);
    let current = navItems[0];
    for (const item of navItems) {
      if (item.section.getBoundingClientRect().top <= Math.max(nav.offsetHeight+10,innerHeight*.23)) current = item;
    }
    if (scrollY + innerHeight >= root.scrollHeight - 3) current = navItems.at(-1);
    for (const item of navItems) {
      if (item === current) item.a.setAttribute('aria-current','location');
      else item.a.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll',updateNav,{passive:true});
  addEventListener('resize',() => { if (innerWidth > 980) setMenu(false); updateNav(); });
  function applyLanguage(code) {
    lang = code === 'en' ? 'en' : 'zh';
    root.lang = tr('zh-CN','en');
    root.dataset.lang = lang;
    document.title = t(site.team.title);
    $('langToggle').setAttribute('aria-label',tr('Switch to English','切换到中文'));
    staticText.forEach(item => { item.el.textContent = t(item); });
    labels.forEach(item => item.el.setAttribute('aria-label',t(item)));
    $('heroTag').textContent = t(site.team.tagline);
    showSlide(slide);
    renderHighlights();
    renderAbout();
    showSeason(season);
    renderLinks();
    updateNav();
  }
  $('langToggle').onclick = () => {
    setMenu(false);
    const active = navItems.find(({a}) => a.hasAttribute('aria-current'))?.section;
    const offset = active?.getBoundingClientRect().top;
    applyLanguage(tr('en','zh'));
    if (active && active.id !== 'top') {
      window.scrollBy({top: active.getBoundingClientRect().top-offset, behavior:'instant'});
    }
    try { localStorage.setItem('caums-lang',lang); } catch {}
  };
  try { lang = localStorage.getItem('caums-lang'); } catch {}
  applyLanguage(lang);
})();
