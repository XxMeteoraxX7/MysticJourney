/* Copyright 2026 StealthyPsycho (Vioi). All rights reserved in original contributions. */
const el = id => document.getElementById(id);
const guideTitle = document.title;
const view = el('route-view'), home = el('home'), input = el('global-search'), pop = el('search-pop');
const navButtons = [el('mobile-nav'),el('all-sections')];
let spoils = false, renderVersion = 0, searchVersion = 0, routeCleanup = null, ui, records;
try { spoils = localStorage.getItem('mj.guide.spoilers') === 'yes'; } catch {}
const resources = new Map();
function cached(key, get) {
  if (!resources.has(key)) resources.set(key, Promise.resolve().then(get).catch(error => {
    resources.delete(key); throw error;
  }));
  return resources.get(key);
}
function json(path) {
  return cached(path,async () => {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Resource unavailable');
    return response.json();
  });
}
function style(path) {
  return cached(path,() => new Promise((resolve,reject) => {
    const link = document.createElement('link');
    link.rel='stylesheet'; link.href=path; link.onload=resolve;
    link.onerror=() => {link.remove();reject(new Error('Styles unavailable'));}; document.head.append(link);
  }));
}
function catalogModule() { return cached('guide:module',()=>import('./catalog-ui.js?v=599')); }
function getUI() {
  return cached('guide:ui',async () => {
    const [module,data,pins,icons] = await Promise.all([catalogModule(),json('data/catalog.json?v=599'),json('data/pins.json?v=599'),json('assets/sprites/index.json?v=599'),style('assets/catalog-ui.css')]);
    records=data.records;
    ui=module.createGuideUI({records,pins:pins.pins,sceneFor:r=>icons.scenes[r.id] || '',spriteFor:r=>icons.records[r.id] || icons.records[r.product] || '',emblemFor:r=>icons.emblems[r.id] || '',showSpoilers:()=>spoils,setSpoilers});
    return ui;
  });
}
function replace(node,...children) { node.textContent=''; node.append(...children); }
function newNode(tag,text) { const n=document.createElement(tag); n.textContent=text; return n; }
function closeMenu(){
  el('chapter-menu').hidden=true;
  for(const button of navButtons)button.setAttribute('aria-expanded','false');
}
for(const button of navButtons) button.addEventListener('click',()=>{
  const open=el('chapter-menu').hidden;
  closeSearch(); el('chapter-menu').hidden=!open;
  for (const toggle of navButtons)toggle.setAttribute('aria-expanded',String(open));
});
function closeSearch(){
  searchVersion++; pop.hidden=true;replace(pop);input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
}
document.addEventListener('pointerdown',e=>{
  if (!e.target.closest('.search-box')) closeSearch();
  if (!e.target.closest('.chapter-menu,#all-sections,#mobile-nav')) closeMenu();
});
function setSpoilers(value){
  spoils=!!value;el('spoilers').setAttribute('aria-checked',String(spoils));
  try{localStorage.setItem('mj.guide.spoilers',spoils?'yes':'no');}catch{}
  closeSearch();
  if (lastSection!=='reviews' && lastSection!=='feedback') void render(true);
}
el('spoilers').setAttribute('aria-checked',String(spoils));
el('spoilers').addEventListener('click',()=>setSpoilers(!spoils));
const links = () => Array.from(pop.querySelectorAll('a'));
let active = -1;
function highlight(idx) {
  const options = links(); active=idx;
  options.forEach((a,i)=>a.setAttribute('aria-selected',String(i===active)));
  if (options[idx]){input.setAttribute('aria-activedescendant',options[idx].id);options[idx].scrollIntoView({block:'nearest'});}
  else input.removeAttribute('aria-activedescendant');
}
function addResult(label,href) {
  const a=newNode('a',label);a.href=href;a.id='sg-'+pop.querySelectorAll('a').length;a.setAttribute('role','option');
  a.addEventListener('click',()=>{closeSearch();input.blur();});pop.append(a);
}
async function search() {
  const q=input.value.trim(); closeSearch(); if (!q) return;
  const version=searchVersion;
  try {
    const [module,data] = await Promise.all([catalogModule(),records?Promise.resolve({records}):json('data/search.json?v=599')]);
    if(version!==searchVersion || document.activeElement!==input)return;
    const groups=module.searchGuide(q,data.records,{showSpoilers:spoils,limitPerGroup:3}); active=-1;
    for (const group of groups.slice(0,7)){pop.append(newNode('h3',group.title));for (const r of group.rows)addResult(r.name,r.href);}
    if(groups.length) addResult('See all results for “'+q+'”','#search/'+encodeURIComponent(q));
    else pop.append(newNode('p','No matches. Try a different name or enable spoilers.'));
    pop.setAttribute('role','listbox');pop.hidden=false;input.setAttribute('aria-expanded','true');
  } catch { if(version===searchVersion){pop.append(newNode('p','Search could not load. Type again to retry.'));pop.hidden=false;} }
}
let timer;
input.addEventListener('input',()=>{clearTimeout(timer);searchVersion++;timer=setTimeout(search,60);});
input.addEventListener('focus',()=>{closeMenu();if(input.value.trim())void search();});
input.addEventListener('keydown',e=>{
  const opts=links();
  if(e.key==='Escape'){e.preventDefault();closeSearch();input.blur();}
  else if((e.key==='ArrowDown'||e.key==='ArrowUp') && opts.length){
    e.preventDefault();highlight((active + (e.key==='ArrowDown'?1:-1) + opts.length)%opts.length);
  }else if(e.key==='Enter' && input.value.trim()){
    e.preventDefault();const target=opts[active]?.hash || '#search/'+encodeURIComponent(input.value.trim());closeSearch();input.blur();location.hash=target;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!el('chapter-menu').hidden){closeMenu();(matchMedia('(max-width:700px)').matches?navButtons[0]:navButtons[1]).focus();}return;}
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,select,textarea,[contenteditable="true"]')){
    e.preventDefault();const dialog=document.querySelector('dialog[open]');if(!dialog){input.focus();input.select();}
  }
});
el('chapter-menu').addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();el('main-content').focus();el('main-content').scrollIntoView();});
const titles={home:'Home',atlas:'World Atlas',callings:'Callings',disciplines:'Disciplines',spellbook:'Spellbook',equipment:'Equipment',recipes:'Workshop recipes',people:'People & services',cities:'Cities & shops',dungeons:'Dungeons',quests:'Quest journal',bestiary:'Bestiary',merits:'Merits & trophies',seasons:'Seasons',controls:'Controls',lore:'World lore',compare:'Comparison',search:'Search',record:'Record',reviews:'Player reviews',feedback:'Change requests & bug reports'};
const kindSection={ability:'spellbook',calling:'callings',city:'cities',dungeon:'dungeons',quest:'quests',item:'equipment',recipe:'recipes',species:'bestiary',merit:'merits',season:'seasons',npc:'people',command:'controls',discipline:'disciplines',lore:'lore'};
let lastSection='',lastHash='';
async function render(force=false){
  const pass=++renderVersion, hash=location.hash||'#home', path=hash.replace(/^#\/?/,'').split('?')[0], parts=path.split('/'), section=parts[0]||'home';
  if (section==='atlas' && /^(city|dungeon|npc)\./.test(parts[1]||'')) { location.replace('#record/'+parts[1]); return; }
  if(!force && lastHash===hash && section!=='atlas')return;lastHash=hash;
  const previous=lastSection; lastSection=section; closeMenu(); closeSearch();
  if(routeCleanup){routeCleanup();routeCleanup=null;}
  const community=section==='reviews'||section==='feedback';
  if(ui && (section==='home'||section==='atlas'||community))ui.destroy();
  const isHome=section==='home';home.hidden=!isHome;view.hidden=isHome;
  function mark(name,title){
    document.title = name === 'home' ? guideTitle : (title || titles[name] || 'Guide') + ' · ' + guideTitle;
    for(const a of document.querySelectorAll('[data-nav],[data-community-nav]')){if (a.dataset.nav===name || (community && a.hasAttribute('data-community-nav')))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  }
  mark(section);
  if(!force && (previous!==section || el('page-'+section)))window.scrollTo(0,0);
  if(isHome){replace(view);return;}
  home.querySelectorAll('video').forEach(video => video.pause());
  const page=el('page-'+section);
  if(page && page.tagName==='TEMPLATE'){
    if(ui)ui.destroy();
    replace(view,page.content.cloneNode(true));
    mark(section,page.dataset.title);
    for (const nd of view.querySelectorAll('[data-secret]'))nd.hidden=!spoils;
    for (const nd of view.querySelectorAll('[data-hint]'))nd.hidden=spoils;
    for (const nd of view.querySelectorAll('[data-enable]'))nd.addEventListener('click',()=>setSpoilers(true));
    for (const nd of view.querySelectorAll('.book-tab'))if(nd.hash==='#'+section)nd.setAttribute('aria-current','page');
    const level=el('level');
    if(level){
      const update=()=>{
       const l=Number(level.value),n=x=>x.toLocaleString('en-US');
       el('level-value').textContent='Level '+l;
       el('xp').textContent=n(15*l*(l-1));
       el('next-xp').textContent=l===500?'Final level':n(l*30)+(l===300?' after the Watch':' XP');
       el('tree-total').textContent=Math.floor(l/5);
      };
      level.oninput=update;
      for(const btn of view.querySelectorAll('[data-level]'))btn.onclick=()=>{level.value=btn.dataset.level;update()};
      update();
    }
    return;
  }
  if(!view.firstChild || community || previous==='reviews' || previous==='feedback' || section==='atlas'||previous==='atlas'){const p=newNode('p','Loading…');p.className='loading';replace(view,p);}
  try{
    if(community){
      const [module] = await Promise.all([import('./feedback.js?v=meridianscar'),style('assets/feedback.css')]);
      if(pass!==renderVersion)return;
      replace(view);routeCleanup=module.mountFeedback(view,section);return;
    }
    if(section==='atlas'){
      const [module,pins]=await Promise.all([import('./atlas.js?v=599'),json('data/pins.json?v=599'),style('assets/atlas.css?v=599')]);
      if(pass!==renderVersion)return;replace(view);routeCleanup=module.mountAtlas(view,{route:hash,pins:pins.pins,records,showSpoilers:spoils,reveal:()=>setSpoilers(true),navigate:href=>{location.hash=href;}});return;
    }
    const browser=await getUI();if(pass!==renderVersion)return;
    browser.render(view,hash);
    if(parts[1]){
      let id;try{id=decodeURIComponent(parts[1]);}catch{}
      const selected=records.find(r=>r.id===id);
      if(selected && (!selected.spoiler || spoils))mark(kindSection[selected.kind],selected.name);
    }
  }catch(error){
    if(pass!==renderVersion)return;
    const p=newNode('p','This section could not load. Check your connection and try again.');
    const retry=newNode('button','Try again');retry.addEventListener('click',()=>render(true),{once:true});replace(view,p,retry);
    console.error(error);
  }
}
window.addEventListener('hashchange',()=>render());void render();

const shot=el('shot');
for(const link of document.querySelectorAll('[data-still]'))link.addEventListener('click',event=>{
 if(!shot.showModal||event.ctrlKey||event.metaKey||event.shiftKey)return;
 event.preventDefault();
 home.querySelectorAll('video').forEach(video => video.pause());
 const src=link.querySelector('img');
 shot.querySelector('img').src=src.src;shot.querySelector('img').alt=src.alt;
 shot.querySelector('p').textContent=src.alt+' · Meridianscar Online · Build 584';shot.showModal();
});
shot.querySelector('button').onclick=()=>shot.close();
shot.addEventListener('click',e=>{if(e.target===shot)shot.close()});
