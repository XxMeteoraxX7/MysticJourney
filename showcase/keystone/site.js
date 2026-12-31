/* Each page is a separate document. Existing bookmarks keep their public destinations. */
(() => {
  'use strict';
  const all = (sel, node = document) => Array.from(node.querySelectorAll(sel));
  const one = (sel, node = document) => node.querySelector(sel);
  const menu = one('.menu-toggle');
  const nav = one('#primary');
  function toggleMenu(show) {
    nav.classList.toggle('open',show);
    menu.setAttribute('aria-expanded', String(show));
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.bar-inner')) toggleMenu(false);
  });
  matchMedia('(min-width: 961px)').addEventListener('change', () => toggleMenu(false));

  const panes = all('[data-pane]');
  const video = one('video');
  function section(moveFocus) {
    if (!panes.length) return;
    const slug = location.hash.slice(1).split(':~:')[0];
    if (slug === 'main' || slug === 'top') return;
    const current = panes.find(p => p.id === slug) || panes[0];
    for (const p of panes) {
      p.classList.toggle('active',p === current);
      p.hidden = p !== current;
    }
    for (const a of all('[data-to]')) {
      if (a.dataset.to === current.id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    if (video && !current.contains(video)) video.pause();
    if (moveFocus) {
      const link = one('[data-to="' + current.id + '"]');
      link.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  function readRoute() {
    if (panes.length && !['#main','#top'].includes(location.hash)) {
      section(false);
      window.scrollTo(0,0);
    }
  }
  section(false);
  window.addEventListener('pageshow', e => { if (!e.persisted) readRoute(); });
  window.addEventListener('hashchange', () => section(true));
  // An active section link should keep its own controls in view.
  all('[data-to]').forEach(a => a.onclick = e => {
    if (a.hash === location.hash) { e.preventDefault(); window.scrollTo(0,0); }
  });
  const setActive = (nodes,chosen) => nodes.forEach(b => b.setAttribute('aria-pressed',String(b===chosen)));
  const zoom = one('#enlarged');
  const large = one('img',zoom);
  const phone = matchMedia('(max-width: 720px)');
  function prepareFrame(fig) {
    const exhibit = fig.closest('.exhibit');
    const picture = one('picture',fig);
    const img = one('img',fig);
    const link = one('.frame',fig);
    const viewport = all('[data-mode]', fig);
    const options = exhibit ? all('[data-key]',exhibit) : [];
    const classes = exhibit ? all('[data-class]',exhibit) : [];
    // The latest tour has five distinct original views, with no synthetic viewport pairs.
    const originalTour = options[0]?.dataset.file;
    const initial = () => originalTour && phone.matches ? options.find(b=>b.dataset.key==='touch-landscape') : options[0];
    let shot = initial(), hero = 'vanguard', override;
    function draw() {
      const mode = override || (phone.matches ? 'touch' : 'desktop');
      let key = shot ? shot.dataset.key : fig.dataset.shot;
      const version = shot ? shot.dataset.version : fig.dataset.version;
      const label = shot ? shot.textContent.replace(/^\d · /,'') : one('.frame-id b',fig).textContent;
      if (classes.length) {
        const specific = ['vanguard-class','vanguard-colors'].includes(key);
        one('.classes',exhibit).hidden = !specific;
        if (specific) key = key.replace('vanguard',hero);
      }
      const file = shot?.dataset.file || 'showcase/keystone/frames/' + key + '-' + mode + '.webp';
      const alt = shot ? shot.dataset.caption : img.alt;
      if (shot) {
        setActive(options,shot);
        one('.caption',exhibit).textContent = alt;
      }
      setActive(viewport,viewport.find(b => b.dataset.mode === mode));
      const narrow = originalTour ? key === 'touch-landscape' : mode === 'touch';
      img.width = narrow ? (originalTour ? 1830 : 1600) : 1440;
      img.height = narrow ? (originalTour ? 824 : 720) : 900;
      img.alt = alt;
      link.href = file;
      link.setAttribute('aria-label','Enlarge ' + label);
      if (img.getAttribute('src') !== file) img.src = file;
      one('.frame-id span',fig).textContent = version;
      one('.frame-id b',fig).textContent = label;
      fig.dataset.current = key;
    }
    function enlarge(e) {
      if (!zoom.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      large.src = link.href;
      large.alt = img.alt;
      one('span',zoom).textContent = one('.frame-id span',fig).textContent + ' · ' + one('.frame-id b',fig).textContent;
      one('a',zoom).href = link.href;
      zoom.showModal();
    }
    link.addEventListener('click',enlarge);
    one('.expand',fig).addEventListener('click',enlarge);
    viewport.forEach(b => b.onclick = () => { override = b.dataset.mode; draw(); });
    options.forEach(b => b.onclick = () => { shot = b; if (originalTour) override = "chosen"; draw(); });
    classes.forEach(b => b.onclick = () => { hero=b.dataset.class; setActive(classes,b); draw(); });
    phone.addEventListener('change', () => { if (!override) { if (originalTour) shot = initial(); draw(); } });
    // The picture element supplies the right first paint even before scripting.
    draw();
    one('source',picture).remove();
  }
  all('.capture').forEach(prepareFrame);
  one('button',zoom).onclick = () => zoom.close();
  zoom.addEventListener('click', e => { if (e.target === zoom) zoom.close(); });
  zoom.addEventListener('close', () => large.removeAttribute('src'));

  if (video) {
    const films = all('.film');
    films[0].setAttribute('aria-current','true');
    films.forEach(item => item.onclick = e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (video.src !== item.href) {
        video.pause();
        video.poster = one('img',item).src;
        video.src = item.href;
        const title = one('span',item).textContent;
        video.setAttribute('aria-label',title);
        one('#film-title').textContent = title;
        one('#film-summary').textContent = item.dataset.summary;
        one('#film-file').href = item.href;
        films.forEach(a => a.setAttribute('aria-current',String(a === item)));
      }
      if (video.paused) video.play().catch(() => { /* The native controls and MP4 link stay available. */ });
      else video.pause();
      if (video.getBoundingClientRect().top < 80) video.scrollIntoView({block:'center'});
    });
  }
  if (one('#options')) {
    const services = {
      cashApp: /^https:\/\/cash\.app\/(\$[A-Za-z0-9]{1,20})$/,
      payPal: /^https:\/\/(?:www\.)?paypal\.me\/([A-Za-z0-9]{1,20})$/,
      venmo: /^https:\/\/venmo\.com\/code\?user_id=[1-9][0-9]{0,19}&created=[0-9]{10}$/
    };
    let count=0;
    document.querySelectorAll('[data-option]').forEach(row=>{
      const key=row.dataset.option;
      const link=(window.creationRecipients||{})[key];
      const rule=services[key];
      if(typeof link!=='string'||!(rule instanceof RegExp))return;
      const match=rule.exec(link);
      if(!match||match[0]!==link)return;
      const go=document.createElement('a');
      go.href=link;
      go.target='_blank';
      go.rel='noopener noreferrer';
      const provider=row.firstChild.textContent.trim();
      go.textContent=provider;
      const label=document.createElement('small');
      label.textContent=match[1]||'Open profile';
      go.setAttribute('aria-label',provider+' · '+label.textContent+' (opens in a new tab)');
      go.appendChild(label);
      row.replaceWith(go);
      count++;
    });
    one('#availability').textContent=count
      ? 'Confirm the recipient on the payment service before sending a donation.'
      : 'Donation links are temporarily unavailable.';
  }
})();
