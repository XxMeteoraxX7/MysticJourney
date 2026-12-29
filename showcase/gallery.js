(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const captions = JSON.parse(byId('captions').textContent);
  const strip = Array.from(document.querySelectorAll('.strip a'));
  const box = byId('viewer');
  let active = 0, gallery = [], selected = 0, trigger;
  const walk = (n,items) => (n+items.length)%items.length;
  function choose(n) {
    active = walk(n,strip);
    const [key,title,desc] = captions[active];
    byId('feature').href = strip[active].href;
    byId('feature').dataset.key = key;
    byId('feature-image').src = strip[active].href;
    byId('feature-image').alt = title;
    byId('current').textContent = title;
    byId('description').textContent = desc;
    byId('counter').textContent = String(active+1).padStart(2,'0')+' / 09';
    strip.forEach((a,i) => a.setAttribute('aria-current',String(active===i)));
    if (strip[0].parentNode.scrollWidth > strip[0].parentNode.clientWidth) {
      const tray=strip[0].parentNode;
      tray.scrollLeft = strip[active].offsetLeft - (tray.clientWidth-strip[active].offsetWidth)/2;
    }
  }
  function view(n) {
    selected = walk(n,gallery);
    const a=gallery[selected];
    const img=byId('fullsize');
    byId('image-name').textContent = (selected+1)+' / '+gallery.length+'   ·   '+a.textContent;
    img.alt = a.textContent;
    img.src = a.href;
    if (gallery===strip) choose(selected);
  }
  function enlarge(items,n,from) {
    gallery = items;
    trigger = from;
    view(n);
    document.body.classList.add('showing');
    box.showModal();
    box.querySelector('.close').focus();
  }
  choose(0);
  strip.forEach((a,i) => a.addEventListener('click',e=>{
    e.preventDefault();
    if(i===active && box.showModal) enlarge(strip,i,a);
    else choose(i);
  }));
  document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>choose(active+Number(b.dataset.move)));
  if(box.showModal){
    byId('feature').onclick=e=>{e.preventDefault();enlarge(strip,active,byId('feature'))};
    document.querySelectorAll('.collection').forEach(group=>{
      const items=Array.from(group.querySelectorAll('a'));
      items.forEach((a,i)=>a.onclick=e=>{e.preventDefault();enlarge(items,i,a)});
    });
    document.querySelectorAll('[data-browse]').forEach(b=>b.onclick=()=>view(selected+Number(b.dataset.browse)));
    box.querySelector('.close').onclick=()=>box.close();
    box.onclick=e=>{if(e.target===box)box.close()};
    box.onclose=()=>{document.body.classList.remove('showing');trigger.focus({preventScroll:true})};
    document.addEventListener('keydown',e=>{
      if(e.key!=='ArrowRight' && e.key!=='ArrowLeft')return;
      const d=e.key==='ArrowRight'?1:-1;
      if(box.open)view(selected+d);
      else if(e.target.closest('.gallery'))choose(active+d);
      else return;
      e.preventDefault();
    });
    let start;
    box.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
    box.addEventListener('touchend',e=>{
      if(!start||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].screenX-start.screenX;
      const dy=e.changedTouches[0].screenY-start.screenY;
      start=null;
      if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))view(selected+(dx>0?-1:1));
    },{passive:true});
  }

  const video=document.querySelector('video');
  const films=Array.from(document.querySelectorAll('.film'));
  films[0].setAttribute('aria-current','true');
  films.forEach(a=>a.addEventListener('click',e=>{
    if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(a.href!==video.src) {
      video.pause();
      video.poster=a.querySelector('img').src;
      video.src=a.href;
      const name=a.querySelector('span').textContent;
      video.setAttribute('aria-label', name);
      byId('film-title').textContent=name;
      byId('film-summary').textContent=a.dataset.summary;
      byId('film-file').href=a.href;
      films.forEach(item=>item.setAttribute('aria-current',String(item===a)));
    }
    if(!video.paused)video.pause();
    else video.play().catch(()=>{ /* Native controls and MP4 link remain available. */ });
    const r=video.getBoundingClientRect();
    if(r.top<0||r.bottom>window.innerHeight) video.scrollIntoView({block:'center'});
  }));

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
  byId('availability').textContent=count
    ? 'Confirm the recipient on the payment service before sending a donation.'
    : 'Donation links are temporarily unavailable.';
})();
