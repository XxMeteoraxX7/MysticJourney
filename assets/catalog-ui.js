/* Copyright 2026 StealthyPsycho (Vioi). All rights reserved in original contributions. */
// Public guide records are rendered as text. Source data never becomes markup.
const SECTIONS = [
  ['callings', 'Callings', 'calling', 'Meet the seven callings. Compare their starting stats, paths and party roles.'],
  ['disciplines', 'Disciplines', 'discipline', 'Train 13 disciplines to rank 100. Your shared tree earns 60 points by level 300 and another 40 by level 500.'],
  ['spellbook', 'Spellbook', 'ability', 'Look up a technique by calling, level or name. Check its target and mana cost before heading out.'],
  ['equipment', 'Equipment', 'item', 'Find gear for your calling, compare pieces and follow each item to its source.'],
  ['recipes', 'Workshop recipes', 'recipe', 'Find a pattern, check the materials and see which workshop can make it.'],
  ['cities', 'Cities & shops', 'city', 'Find the local services and merchants, then locate the settlement on the Atlas.'],
  ['dungeons', 'Dungeons', 'dungeon', 'Find an entrance and learn what connects each dungeon to the roads outside.'],
  ['people', 'People & services', 'npc', 'Find a merchant, trainer or quest giver and see where to meet them.'],
  ['quests', 'Quest journal', 'quest', 'Check requirements and rewards, then find the person or place where your journey starts.'],
  ['bestiary', 'Bestiary', 'species', 'Read encounter profiles by creature family, affinity, movement and combat tactics.'],
  ['merits', 'Merits & trophies', 'merit', 'Track the milestones behind each personal trophy, from your first hunts to civic service.'],
  ['seasons', 'Seasonal events', 'season', 'Explore the independent Halloween and Christmas celebrations and their returning rewards.'],
  ['controls', 'Controls', 'command', 'Look up field shortcuts, pet orders and the controls available in town.'],
  ['lore', 'World lore', 'lore', 'Explore the settlements, traditions and field notes of the frontier.']
];
export const CHAPTERS = SECTIONS.map(([id, title, kind, description]) => ({id, title, kinds:[kind], description}));
const byChapter = new Map(CHAPTERS.map(c => [c.id, c]));
const chapterOf = new Map(CHAPTERS.map(c => [c.kinds[0], c]));
const ALIASES = {items:'equipment', gear:'equipment', spells:'spellbook', skills:'disciplines', workshop:'recipes', workshops:'recipes', crafting:'recipes', npcs:'people', places:'cities', monsters:'bestiary', seasons:'seasons', seasonal:'seasons', events:'seasons', trophies:'merits', commands:'controls'};
// Release illustrations are requested only by the records that display them.
const FIELD_ART = {
  ranger: ['ranger-kit', 600, 240, 'The Ranger’s starting gear includes a shortbow, Fletched Arrows, a coat and a quiver.'],
  workshop: ['anvil-workshop', 600, 240, 'The Grand Smelter and workshop anvil in Nilessi.'],
  repair: ['repair-preview', 450, 368, 'Repair All lists each piece, its cost and whether you can afford it. This example has enough Iron Ore for two of the three repairs.'],
  actions: ['actions-preview', 436, 405, 'In Character → Actions → Movement & Travel, click a command to open the Atlas, toggle your torch or use the Sensing Stone.'],
  frostbellScreenshot: ['frostbell-watch-screenshot', 1176, 561, 'Frostbell Watch in Loriel. The Frostbell Hare, Hollyback Boar and Old Twelve Bells stand beside the six-piece Christmas set.'],
  encounters: ['frostbell-habitats', 600, 240, 'From left to right, a Tree Hopper, Frostbell Hare and Hollyback Boar.'],
  outfit: ['winter-outfit', 600, 240, 'The Christmas Hat, Santa Suit and Winter Mantle appear above the Frostbell Band, Christmas Boots and Candy Cane Battle Staff.']
};
const RECORD_ART = {
  'calling.ranger': ['ranger'],
  'item.ranger.arrow.fletched': ['ranger'],
  'guide.field.craft': ['workshop'],
  'interface.menu.craft': ['workshop'],
  'guide.field.repair': ['repair'],
  'interface.menu.character': ['actions']
};
function fieldFigure([file, width, height, caption]) {
  const figure = node('figure', 'cat-field-figure');
  const img = document.createElement('img');
  img.width = width;
  img.height = height;
  img.loading = 'lazy';
  img.alt = '';
  img.src = 'assets/art/build561/' + file + '.png';
  figure.append(img, node('figcaption', '', caption));
  return figure;
}
const CALLINGS = ['Barbarian','Ranger','Bard','Cleric','War Priest','Elementalist','Necromancer'];
const SLOTS = ['Armor','Helmets','Shields','Boots','Capes','Rings','Weapons','Ammo / Quivers','Gathering Tools','Consumables','Materials','Quest','Trophy'];
const compareItem = r => r?.kind==='item' && SLOTS.slice(0,9).includes(r.category);
const SINGULAR = {calling:'Calling',discipline:'Discipline',ability:'Spell',item:'Item',recipe:'Recipe',city:'City',dungeon:'Dungeon',npc:'NPC',quest:'Quest',species:'Creature',merit:'Merit',season:'Season',command:'Control',lore:'Lore'};
const RELATION_LABELS = {soldBy:'Sold by',soldIn:'Shop cities',craftedBy:'Workshop recipes',droppedBy:'Dropped by',rewardedBy:'Quest rewards from',usedIn:'Ingredient in',stock:'Items for sale',offers:'Offers',services:'Local services',drops:'Drops',rewards:'Rewards',quests:'Quests',recipes:'Recipes',unlocks:'Unlocks',ingredients:'Ingredients',requires:'Requirements',cities:'Cities',merits:'Merits',people:'People',dungeons:'Dungeons',locations:'Places',issuedBy:'Quest giver',grantedBy:'Granted by',shopStock:'For sale',workshops:'Workshops',soldItems:'For sale',relatedQuests:'Related quests',givenBy:'Quest givers',locatedIn:'Locations',stationsIn:'Crafting locations',usedInQuests:'Needed for quests',unlockedBy:'Unlocked by',residents:'Residents',near:'Nearby places',abilities:'Abilities',callings:'Callings',encounters:'Encounters',equipment:'Equipment',habitats:'Habitats',lore:'Lore',merchants:'Merchants',materials:'Materials',participants:'Participants',places:'Places',produces:'Produces',seasons:'Seasons',supplies:'Supplies'};
const FIELD_NAMES = {
  role:'Party role', affinity:'Affinity', starting_stats:'Starting stats', strengths:'Strengths', limitations:'Limitations',
  weaknesses:'Weaknesses', builds:'Build paths', practice:'Practice', reaction:'Reactions', budget:'Tree budget',
  partner:'Partner discipline', tree:'Skill tree', requirements:'Requirements', reward:'Reward', repeatability:'Repeatability',
  sources:'Where to find supplies',giver:'Quest giver', location:'Location', notes:'Field notes', classes:'Eligible callings', level:'Level', tier:'Tier',
  category:'Category', family:'Family', build_role:'Build role', durability:'Durability', charges:'Charges', power:'Power',
  guard:'Guard', retail_gold:'Shop price', mana:'Mana cost', target:'Target', station:'Workstation', crafting:'Crafting rank',
  fee:'Workshop fee', units:'Yield', unlock:'Unlock', habitat:'Habitat', movement:'Movement', rank:'Encounter rank',
  archetype:'Battle tactic', defense_profile:'Defense profile', hp:'Health', raid_form:'Raid form', modifiers:'Damage received',
  faction:'Faction', services:'Services', region:'Region', layers:'Map layers', layer:'Map layer', goal:'Progress required',
  trophy:'Trophy', shortcut:'Shortcut', source_tags:'Sources', grants:'Learned at', cast_ticks:'Cast time'
};
const FIELDS_BY_KIND = {
  calling:['role','starting_stats','affinity','strengths','limitations','builds','practice','reaction'],
  discipline:['budget','partner','tree'], ability:['classes','category','grants','level','mana','cast_ticks','affinity','target','requirements','budget','partner'],
  item:['category','classes','level','tier','family','build_role','affinity','power','guard','durability','charges','retail_gold','source_tags'],
  recipe:['station','crafting','units','fee','unlock','classes','tier','level'],
  species:['rank','family','level','affinity','archetype','movement','defense_profile','weaknesses','strengths','modifiers','hp','power','guard','habitat','raid_form'],
  quest:['giver','requirements','reward','level','classes','repeatability','location','sources','notes'],
  npc:['services','faction','region'], city:['region','layer'], dungeon:['region','layer'],
  command:['shortcut','category'], merit:['trophy','goal','category'], lore:['region','layer','category','notes'], season:[]
};
const NPER = 24;
const collator = new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
const toList = x => x == null || x === '' ? [] : Array.isArray(x) ? x : [x];
const sorted = arr => [...new Set(arr.filter(x => x != null && x !== ''))].sort((a,b)=>collator.compare(String(a),String(b)));
const norm = x => String(x ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const cleanName = s => String(s).replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');
const pretty = s => String(s) === 'Ammo / Quivers' ? 'Ammo & Quivers' : cleanName(s);
const canonClass = s => String(s).startsWith('Cleric') ? 'Cleric' : s;
const visible = (r,sp) => !!r && !r.staff_only && !r.archived && (sp || !r.spoiler);
const idRoute = r => '#' + (chapterOf.get(r.kind)?.id || 'record') + '/' + encodeURIComponent(r.id);
const idOf = x => typeof x === 'string' ? x : x?.id;
const getKind = r => SINGULAR[r.kind] || 'Record';
const esc = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}
function replaceContent(el,...children) { el.textContent=""; el.append(...children); }
function anchor(text,href,cls) { const el=node('a',cls,text); el.href=href; return el; }
function button(text,cls,fn) { const el=node('button',cls,text); el.type='button'; el.addEventListener('click',fn); return el; }
function labelSection(title) { return node('h3','cat-subtitle',title); }
function pointOf(p) {
  if (!p || ![p.x,p.y,p.z].every(v => Number.isInteger(+v))) return null;
  const x=+p.x,y=+p.y,z=+p.z;
  return x>=1 && x<=250 && y>=1 && y<=250 && z>=1 && z<=10 ? {x,y,z,label:p.label || p.city || ''} : null;
}
const routePoint = p => '#atlas/'+p.z+'/'+p.x+'/'+p.y;
function parse(hash) {
  const raw = String(hash || '').replace(/^#\/?/,'');
  const [path,query=''] = raw.split('?');
  const parts = path.split('/').map(esc);
  return {chapter:ALIASES[parts[0]] || parts[0],parts,params:new URLSearchParams(query)};
}
const searchCache = new WeakMap();
function textIndex(r) {
  let result = searchCache.get(r);
  if (!result) {
    const title=norm(r.name);
    const tags=norm([getKind(r),r.kind,r.category,r.role,r.rank,r.family,r.archetype,r.affinity,r.city,r.region,...toList(r.classes),...toList(r.source_tags)].filter(Boolean).join(' '));
    result={title,tags,all:title+' '+tags+' '+norm(r.description)};
    searchCache.set(r,result);
  }
  return result;
}
function matchScore(r, q, words) {
  const idx=textIndex(r);
  if (!words.every(w=>idx.all.includes(w))) return 0;
  if (idx.title===q) return 100;
  if (idx.title.startsWith(q)) return 80;
  if (idx.title.includes(q)) return 65;
  if (words.every(w=>idx.title.includes(w))) return 50;
  if (words.every(w=>idx.tags.includes(w))) return 30;
  return 10;
}
export function searchGuide(query, records, {showSpoilers=false,limitPerGroup=4}={}) {
  const q=norm(query).trim(), words=q.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const groups=new Map();
  for (const r of records || []) {
    if (!visible(r,showSpoilers) || !chapterOf.has(r.kind)) continue;
    const score=matchScore(r,q,words);
    if (!score) continue;
    if (!groups.has(r.kind)) groups.set(r.kind,[]);
    groups.get(r.kind).push({id:r.id,name:r.name,kind:r.kind,href:idRoute(r),record:r,score});
  }
  return [...groups].map(([kind,matches])=>{
    matches.sort((a,b)=>b.score-a.score || collator.compare(a.name,b.name));
    return {kind,title:chapterOf.get(kind).title,total:matches.length,rows:matches.slice(0,limitPerGroup)};
  }).sort((a,b)=>(b.rows[0]?.score||0)-(a.rows[0]?.score||0) || collator.compare(a.title,b.title));
}
function distinctMark(values) { return [...new Set(values.filter(Boolean))]; }
function mapMarkerIcon() {
  const x=node('span','cat-map-mark','⌖'); x.setAttribute('aria-hidden','true'); return x;
}
function atlasLink(point,txt='Show on Atlas') {
  const link=anchor('',routePoint(point),'cat-atlas-link'); link.append(mapMarkerIcon(),document.createTextNode(txt));
  if (point.label) link.title=point.label+' · '+point.x+', '+point.y+' on layer '+point.z;
  return link;
}

export function createGuideUI({records=[],pins=[],spriteFor=()=>'',emblemFor=()=>'',showSpoilers=()=>false,setSpoilers}={}) {
  const byId=new Map(records.map(r=>[r.id,r]));
  const byKind=new Map();
  for(const r of records) {
    if (!byKind.has(r.kind)) byKind.set(r.kind,[]);
    byKind.get(r.kind).push(r);
  }
  for(const entries of byKind.values()) entries.sort((a,b)=>collator.compare(a.name,b.name));
  const placeNames=new Map((byKind.get('city')||[]).map(r=>[r.name,r]));
  const show=()=>typeof showSpoilers==='function'?!!showSpoilers():!!showSpoilers;
  const open=r=>visible(r,show());
  const found=id=>{const r=byId.get(id);return open(r)?r:null;};
  const noteSecretNames = new Set(records.filter(r=>r.spoiler && ['species','city','dungeon','npc','quest','merit'].includes(r.kind) && r.name.length>=4).map(r=>r.name));
  for (const r of records) if (!r.spoiler) noteSecretNames.delete(r.name);
  function regexEscape(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
  const secretNames=Array.from(noteSecretNames).sort((a,b)=>b.length-a.length).map(regexEscape);
  const secretWords=secretNames.length ? new RegExp('\\b(?:'+secretNames.join('|')+')\\b','gi'):null;
  const textSafe=s=>!show() && secretWords ? String(s).replace(secretWords,'[discovery]') : String(s);
  const seenPlace=name=>!placeNames.has(name) || open(placeNames.get(name));
  const pinIndex=new Map();
  const pinRows=Array.isArray(pins) ? pins : pins.pins || [];
  for(const pin of pinRows) for(const id of distinctMark([pin.recordId,pin.record,pin.record_id,...toList(pin.records)])) {
    if(!pinIndex.has(id)) pinIndex.set(id,[]);pinIndex.get(id).push(pin);
  }
  function points(r) {
    const list=[r.atlas,...toList(r.locations),...(pinIndex.get(r.id)||[])];
    const seen=new Set();
    return list.filter(p=>p && (!p.spoiler || show()) && (!p.city || seenPlace(p.city))).map(pointOf).filter(p=>{
      if (!p || seen.has(routePoint(p))) return false;
      seen.add(routePoint(p));return true;
    });
  }
  function icon(r,large=false) {
    const wrap=node('span','cat-icon'+(large?' is-large':''));
    const path=spriteFor(r);
    if (path) {
      const im=node('img'); im.dataset.sprite=path; if(!path.includes('.bin#'))im.src=path; im.alt=''; im.width=large?80:48;im.height=large?80:48; im.loading=large?'eager':'lazy';im.decoding='async';wrap.append(im);
    } else {
      const symbols={calling:'♜',discipline:'✦',ability:'✧',item:'◆',recipe:'⚒',city:'⌂',dungeon:'▥',npc:'♙',quest:'☷',species:'♞',merit:'✯',season:'❄',command:'⌘',lore:'❖'};
      wrap.classList.add('is-symbol');wrap.textContent=symbols[r.kind]||'◆';
    }
    if(r.kind==='calling' && large && emblemFor(r)) {
      const emblem=node('img','cat-calling-emblem');const ref=emblemFor(r);
      emblem.alt='';emblem.dataset.sprite=ref;if(!ref.includes('.bin#'))emblem.src=ref;
      wrap.append(emblem);
    }
    wrap.setAttribute('aria-hidden','true');return wrap;
  }
  function chips(r) {
    const c=r.kind==='species'?[r.rank,r.family,r.archetype,r.affinity]:
      r.kind==='calling'?[r.affinity]: r.kind==='npc'?[...toList(r.services),seenPlace(r.city)?r.city:'']:
      [r.category,r.level>0?'Lv. '+r.level:'',r.kind==='item'&&r.tier?'Tier '+r.tier:'',r.layer>0?'Layer '+r.layer:''];
    return distinctMark(c).slice(0,4);
  }
  function card(r) {
    const article=node('article','cat-card ck-'+r.kind);
    const link=anchor('',idRoute(r),'cat-card-main');
    const header=node('div','cat-card-head');
    const name=node('h3','cat-card-name',r.name);
    const cap=node('div','cat-card-title');
    if (r.kind==='calling' && r.role) cap.append(node('span','cat-card-role',r.role));
    cap.append(name); header.append(icon(r),cap);link.append(header);
    if (r.description) link.append(node('p','cat-desc',textSafe(r.description)));
    const traits=node('div','cat-badges');
    for (const bit of chips(r)) traits.append(node('span','cat-badge',pretty(bit)));
    if (traits.childNodes.length) link.append(traits);
    article.append(link);
    if (['city','dungeon','quest','npc'].includes(r.kind)) {
      const first=points(r)[0]; if(first) article.append(atlasLink(first));
    }
    return article;
  }
  let dialog=null,routeHash='',lastListHash='';
  const selections=new Map();
  let closeReturn='';
  function teardown() {
    if(dialog){dialog.close();dialog.remove();dialog=null;}
  }
  function spoilerPanel(section,full=false) {
    const box=node('div','cat-notice');
    if(full && section==='bestiary') {
      box.append(node('h2','cat-notice-title','Read the battlefield'));
      box.append(node('p','','Bruisers mark the ground before a heavy swing. Skirmishers step away between strikes. Fliers can cross rough ground until a pin or stun brings them down.'));
      box.append(node('p','','Creature names, encounter locations and drops are discovery spoilers. Reveal them to browse individual profiles.'));
    } else box.append(node('p','','Some discoveries are hidden. Revealing spoilers shows encounter names, rewards and locations throughout the guide.'));
    if (setSpoilers) box.append(button('Show spoilers','cat-soft-button',()=>setSpoilers(true)));
    return box;
  }
  function pageHeader(chapter,subtitle,tools=[]) {
    const bar=node('header','cat-heading'), copy=node('div','cat-heading-copy');
    copy.append(node('h1','cat-h1',chapter),node('p','cat-intro',subtitle));
    bar.append(copy,...tools);return bar;
  }
  function writeFilters(chapter,params) {
    const suffix=params.toString(), target='#'+chapter+(suffix?'?'+suffix:'');
    routeHash=target;lastListHash=target;
    if(location.hash!==target) history.replaceState(history.state,'',target);
  }
  function chapterPage(container,c,params,shouldWrite=true) {
    const source=(byKind.get(c.kinds[0])||[]).filter(open);
    const searchTerms=(r)=>textIndex(r).all;
    const unique = fn => sorted(source.flatMap(r=>toList(fn(r))));
    const cityValues=r=>distinctMark([...toList(r.cities),r.city,...toList(r.regions)].filter(s=>s && seenPlace(s)));
    const layerValues=r=>{
      const exact=distinctMark([...toList(r.layers),r.layer,r.atlas?.z,...toList(r.locations).map(p=>p.z)].filter(x=>Number(x)>0));
      return (exact.length?exact:distinctMark(cityValues(r).map(n=>placeNames.get(n)?.layer))).map(String);
    };
    const fns={
      category:r=>[r.category],calling:r=>toList(r.classes).map(canonClass),
      tier:r=>toList(r.tier).map(String),city:cityValues,layer:layerValues,rank:r=>[r.rank],family:r=>[r.family],
      affinity:r=>[r.affinity],tactic:r=>[r.archetype],role:r=>toList(r.roles),station:r=>[r.station]
    };
    if(!params.has('q') && !params.toString() && selections.has(c.id) && !shouldWrite) params=new URLSearchParams(selections.get(c.id));
    const view=node('section','cat-view');
    const compareType=c.id==='equipment'?'equipment':c.id==='callings'?'callings':'';
    const compare=compareType?[anchor('Compare '+(c.id==='callings'?'callings':'equipment'),'#compare?type='+compareType,'cat-outline-link')]:[];
    view.append(pageHeader(c.title,c.description,compare));
    if(c.id==='recipes'||c.id==='equipment') {
      const service=node('p','cat-service-link');
      service.append(anchor('Repair All at a workshop anvil','#record/guide.field.repair','cat-text-link'));
      view.append(service);
    }
    const controls=node('div','cat-filters');
    const searchWrap=node('label','cat-search-wrap'), search=node('input','cat-search-input');
    search.type='search';search.setAttribute('aria-label','Search '+c.title);search.placeholder='Search '+c.title.toLowerCase()+'…';search.value=params.get('q')||'';
    const magnifier=node('span','cat-search-icon');magnifier.setAttribute('aria-hidden','true');searchWrap.append(magnifier,search);
    const list=node('div','cat-grid'), toolbar=node('div','cat-list-toolbar'),count=node('p','cat-count');
    count.setAttribute('aria-live','polite'); toolbar.append(count);
    const empty=node('div','cat-empty'), more=node('div','cat-more');let limit=NPER;
    const resetFilters=node('button','cat-clear','Clear filters');resetFilters.type='button';
    function remember() {
      selections.set(c.id,params.toString());if(shouldWrite)writeFilters(c.id,params);
    }
    const updaters=[];
    function set(key,value) {
      if(value===''||value==null) params.delete(key);else params.set(key,String(value));
      limit=NPER; remember(); for(const refresh of updaters)refresh();draw();
    }
    resetFilters.addEventListener('click',()=>{for(const key of [...params.keys()])params.delete(key);search.value='';limit=NPER; remember();for (const refresh of updaters)refresh();draw();search.focus();});
    toolbar.append(resetFilters);
    search.addEventListener('input',()=>set('q',search.value.trim()));
    controls.append(searchWrap);
    function chipBar(key,label,vals,all) {
      if(!vals.length)return;
      const row=node('div','cat-chip-row');row.setAttribute('role','group');row.setAttribute('aria-label',label);
      const chips=node('div','cat-chip-scroll');
      for(const value of ['',...vals]) {
        const pill=button(value?pretty(value):all,'cat-chip',()=>set(key,value));
        chips.append(pill);
        const refresh=()=>pill.setAttribute('aria-pressed',String((params.get(key)||'')===value));updaters.push(refresh);refresh();
      }
      row.append(chips);controls.append(row);
    }
    if (['equipment','recipes'].includes(c.id)) {
      const available=unique(fns.category);
      const ordered=[...SLOTS.filter(x=>available.includes(x)),...available.filter(x=>!SLOTS.includes(x))];
      chipBar('category','Equipment categories',ordered,'All categories');
    }
    if(['equipment','recipes','spellbook'].includes(c.id)) {
      const available=unique(fns.calling);chipBar('calling','Eligible calling',CALLINGS.filter(x=>available.includes(x)),'All callings');
    }
    const selectors=node('div','cat-selectors');
    function select(key,label,options,display=pretty) {
      if(options.length<1)return;
      const wrap=node('label','cat-select-label');
      const sel=node('select','cat-select');sel.setAttribute('aria-label',label);
      const all=node('option','',label);all.value='';sel.append(all);
      for (const val of options) {const option=node('option','',display(val));option.value=val;sel.append(option);}
      const refresh=()=>{sel.value=params.get(key)||'';wrap.classList.toggle('is-on',!!sel.value);};
      updaters.push(refresh);refresh();sel.addEventListener('change',()=>set(key,sel.value));wrap.append(sel);selectors.append(wrap);
    }
    if(['quests','lore','controls','people','merits','spellbook'].includes(c.id))select('category','All categories',unique(fns.category));
    if(c.id==='recipes')select('station','All workstations',unique(fns.station));
    if(c.id==='bestiary') {
      select('family','All families',unique(fns.family));select('rank','All ranks',unique(fns.rank));
      select('affinity','All affinities',unique(fns.affinity));select('tactic','All tactics',unique(fns.tactic));
    }
    if(['equipment','recipes'].includes(c.id))select('tier','All tiers',unique(fns.tier),v=>'Tier '+v);
    if(['equipment','recipes','people','dungeons','quests','cities','bestiary','lore'].includes(c.id)) {
      select('city','All cities',unique(cityValues));
      select('layer','All layers',unique(layerValues),v=>'Layer '+v);
    }
    if(source.some(r=>Number(r.level)>0)) {
      const range=node('details','cat-level-range'),summ=node('summary','','Level range'),box=node('div','cat-range-box');range.append(summ,box);
      for(const [key,label] of [['min','Minimum level'],['max','Maximum level']]){
        const wrap=node('label','cat-range-label',key==='min'?'From':'To');
        const input=node('input','cat-num');input.type='number';input.min='0';input.max='500';input.inputMode='numeric';input.placeholder=key==='min'?'0':'500';input.setAttribute('aria-label',label);
        const refresh=()=>{if(document.activeElement!==input)input.value=params.get(key)||'';};updaters.push(refresh);refresh();
        input.addEventListener('input',()=>{const n=input.value===''?'':Math.max(0,Math.min(500,+input.value));set(key,n);});
        wrap.append(input);box.append(wrap);
      }
      updaters.push(()=>{summ.textContent=params.has('min')||params.has('max')?'Lv. '+(params.get('min')||'0')+'–'+(params.get('max')||'500'):'Level range';});
      updaters[updaters.length-1]();selectors.append(range);
    }
    if(selectors.childNodes.length) controls.append(selectors);
    if(!source.length && !show() && (byKind.get(c.kinds[0])||[]).length) {
      view.append(spoilerPanel(c.id,true));container.append(view);return;
    }
    if(source.length>7) view.append(controls);
    view.append(toolbar,list,empty,more);container.append(view);
    function draw(){
      const words=norm(params.get('q')||'').split(/\s+/).filter(Boolean);
      const foundRows=source.filter(r=>{
        if(words.some(w=>!searchTerms(r).includes(w)))return false;
        for(const key of Object.keys(fns)){
          const v=params.get(key);
          if (v && !fns[key](r).includes(v))return false;
        }
        const min=params.get('min'),max=params.get('max');
        return !(min&&Number(r.level||0)<Number(min) || max&&Number(r.level||0)>Number(max));
      });
      const shown=Math.min(limit,foundRows.length);
      const qty=foundRows.length.toLocaleString();
      count.textContent=qty+' '+(foundRows.length===1?'entry':'entries')+(shown<foundRows.length?' · Showing '+shown:'');
      resetFilters.hidden=!params.toString();
      const fragment=document.createDocumentFragment();
      for(const r of foundRows.slice(0,limit))fragment.append(card(r));
      replaceContent(list, fragment);replaceContent(empty);replaceContent(more);
      if(!foundRows.length)empty.append(node('h3','','No matches'),node('p','','Try a different search or clear a filter.'));
      else if(shown<foundRows.length)more.append(button('Show '+Math.min(NPER,foundRows.length-shown)+' more','cat-outline-link',()=>{limit+=NPER;draw();}));
    }
    draw();
  }

  function fieldText(key,value) {
    if (value==null||value==='')return '';
    if(key==='classes'&&toList(value).length===7)return 'All seven callings';
    if(['charges','layer','units'].includes(key)&&value===0)return '';
    if(key==='level' && +value===0) return 'No level requirement';
    if((key==='fee'||key==='retail_gold')&&typeof value==='number')return value.toLocaleString()+' Gold';
    if(key==='cast_ticks' && typeof value==='number')return (value/10).toLocaleString()+' s';
    if(key==='grants' && typeof value==='object')return Object.entries(value).map(([n,l])=>n+' · Lv. '+l).join(' / ');
    if(key==='modifiers' && typeof value==='object')return Object.entries(value).map(([n,f])=>n+' ×'+f).join(' · ');
    if(Array.isArray(value))return value.filter(v=>typeof v==='string'||typeof v==='number').map(v=>textSafe(pretty(v))).join(' · ');
    if(typeof value==='object')return '';
    return textSafe(typeof value==='number'?value.toLocaleString():pretty(value));
  }
  function recordFields(r) {
    const facts=node('dl','cat-facts');
    for(const key of FIELDS_BY_KIND[r.kind]||[]) {
      const value=r[key], valueStr=fieldText(key,value);
      if (!valueStr)continue;
      const section=node('div','cat-fact'),term=node('dt','',FIELD_NAMES[key]||pretty(key)),dd=node('dd');
      if(['builds','tree','notes'].includes(key)&&Array.isArray(value)){
        const ul=node('ul','cat-steps');
        for(const raw of value){const li=node('li');li.textContent=textSafe(raw);ul.append(li);}
        dd.append(ul);section.classList.add('is-wide');
      }else if (key==='classes' && Array.isArray(value) && value.length<7){
        for(const cname of value){
          const record=(byKind.get('calling')||[]).find(c=>canonClass(c.name)===canonClass(cname));
          if(dd.childNodes.length)dd.append(document.createTextNode(' · '));
          dd.append(record&&open(record)?anchor(cname,idRoute(record),'cat-text-link'):document.createTextNode(textSafe(cname)));
        }
      }else dd.textContent=valueStr;
      if(valueStr.length>65)section.classList.add('is-wide');
      section.append(term,dd);facts.append(section);
    }
    return facts;
  }
  function linkedGroup(title,rows) {
    if(!rows.length)return null;
    const section=node('section','cat-related-section');section.append(labelSection(title));
    const list=node('div','cat-related-list');section.append(list);
    let start=0,more;
    function next() {
      if(more)more.remove();
      for (const row of rows.slice(start,start+8)) {
        const r=row.record||row, aux=row.note||'';
        const link=anchor('',idRoute(r),'cat-related-link');
        const text=node('span','',r.name);
        if(aux)text.append(node('span','cat-link-note',aux));
        link.append(text,node('span','cat-chevron','›'));list.append(link);
      }
      start+=8;
      if(start<rows.length){more=button('Show more ('+(rows.length-start)+')','cat-inline-button',next);section.append(more);}
    }
    next();return section;
  }
  function relatedGroups(r){
    const sections=[],seen=new Set();
    function collect(title,entries){
      const ids=new Set();
      const rs=[];
      for(const item of toList(entries)){
        const id=idOf(item),rec=found(id);
        if(!rec||id===r.id||ids.has(id))continue;
        seen.add(id);ids.add(id);rs.push({record:rec,note:typeof item==='object'?item.note:''});
      }
      const result=linkedGroup(title,rs);if(result)sections.push(result);
    }
    if(r.kind==='recipe'){
      collect('Produces',r.product);
      collect('Ingredients',toList(r.inputs).map(row=>({id:idOf(row),note:row.quantity?'×'+row.quantity:''})));
    }
    if(r.kind==='species' && r.loot){
      collect('Loot',r.loot.map(row=>{
        let note=row.minimum&&row.maximum ? (row.minimum===row.maximum?'×'+row.minimum:row.minimum+'–'+row.maximum):'';
        if(row.units==='basis points' && Number.isFinite(+row.chance))note+=(note?' · ':'')+(+row.chance/100)+'%';
        return {id:idOf(row),note};
      }));
    }
    if(r.kind==='npc')collect('Merchant stock',r.stock);
    for (const [key,val] of Object.entries(r.related||{})) {
      const entries=toList(val).filter(v=>!seen.has(idOf(v)));
      collect(RELATION_LABELS[key]||pretty(key),entries);
    }
    for(const [key,label] of [['quests','Quests'],['merits','Merits']])collect(label,toList(r[key]).filter(id=>!seen.has(id)));
    const other=toList(r.links).map(id=>found(id)).filter(rec=>rec&&!seen.has(rec.id));
    const groups=new Map();
    for(const rec of other) {
      const key=chapterOf.get(rec.kind)?.title||'Related entries';
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push(rec.id);
    }
    for(const [name,ids] of groups)collect(name,ids);
    return sections;
  }
  function recordDialog(container,r,returnTo) {
    const d=node('dialog','cat-dialog'),heading=node('div','cat-dialog-heading');
    d.setAttribute('aria-labelledby','cat-detail-title');
    const close=button('Close','cat-dismiss',()=>leave());
    const intro=node('div','cat-dialog-title');
    intro.append(node('span','cat-type',getKind(r)));
    const title=node('h2','',r.name);title.id='cat-detail-title';intro.append(title);
    heading.append(intro,close);
    const body=node('div','cat-dialog-body'), summary=node('div','cat-record-summary');
    summary.append(icon(r,true),node('p','',textSafe(r.description || r.role || getKind(r))));
    body.append(summary);
    const actions=node('div','cat-record-actions');
    const allPoints=points(r),p=allPoints[0];
    if(p)actions.append(atlasLink(p));
    if(r.kind==='calling'||compareItem(r)) {
      const t=r.kind==='calling'?'callings':'equipment';
      actions.append(anchor('Compare '+(t==='callings'?'callings':'equipment'),'#compare?type='+t+'&left='+encodeURIComponent(r.id),'cat-outline-link'));
    }
    if (actions.childNodes.length)body.append(actions);
    let illustrations = RECORD_ART[r.id] || [];
    if (r.id === 'season.christmas') {
      if (show()) illustrations = ['frostbellScreenshot', 'encounters', 'outfit'];
      else if (setSpoilers) body.append(button('Show spoilers and event images', 'cat-soft-button', () => setSpoilers(true)));
    }
    for (const key of illustrations) body.append(fieldFigure(FIELD_ART[key]));
    const facts=recordFields(r);if(facts.childNodes.length)body.append(facts);
    if(allPoints.length>1 || (allPoints.length && ['npc','quest','dungeon','city'].includes(r.kind))) {
      const locations=node('section','cat-related-section'), links=node('div','cat-related-list');
      locations.append(labelSection('Atlas locations'),links);
      for(const pt of allPoints) {
        const text=(pt.label && !noteSecretNames.has(pt.label) || (show()&&pt.label)?pt.label+' · ':'')+'Layer '+pt.z+' · '+pt.x+', '+pt.y;
        links.append(anchor(text,routePoint(pt),'cat-related-link'));
      }
      body.append(locations);
    }
    body.append(...relatedGroups(r));
    const rights = document.querySelector('footer .copyright-note');
    if (rights) body.append(rights.cloneNode(true));
    d.append(heading,body);container.append(d);dialog=d;
    function leave(){location.hash=(returnTo||'#'+chapterOf.get(r.kind).id).slice(1);}
    d.addEventListener('cancel',evt=>{evt.preventDefault();leave();});
    d.addEventListener('click',evt=>{if(evt.target!==d)return;const rect=d.getBoundingClientRect();if(evt.clientX<rect.left||evt.clientX>rect.right||evt.clientY<rect.top||evt.clientY>rect.bottom)leave();});
    d.showModal();close.focus({preventScroll:true});
  }
  function comparePage(container,params,parts) {
    let left=found(params.get('left')||parts[2]),right=found(params.get('right')||parts[3]);
    const requested=params.get('type')||parts[1]||'';
    const kind=requested==='equipment'?'item':requested==='callings'?'calling':(left||right)?.kind==='item'?'item':'calling';
    const comparable=r=>r?.kind===kind && (kind==='calling'||compareItem(r));
    const choices=(byKind.get(kind)||[]).filter(r=>open(r)&&comparable(r));
    if(!comparable(left))left=null;if(!comparable(right))right=null;
    const type=kind==='calling'?'callings':'equipment';
    if(!left && !right && kind==='calling' && !params.has('left') && !params.has('right')){
      left=choices.find(r=>r.name==='Barbarian')||choices[0];
      right=choices.find(r=>r.name==='Ranger')||choices[1];
    }
    function select(side,id){
      const query=new URLSearchParams({type});
      const a=side==='left'?id:left?.id,b=side==='right'?id:right?.id;
      if(a)query.set('left',a);if(b)query.set('right',b);
      location.hash='compare?'+query.toString();
    }
    const view=node('section','cat-view cat-compare');
    view.append(pageHeader('Compare '+type,kind==='calling'?'See how two callings play before you choose your path.':'Choose two pieces and read their stats, requirements and sources side by side.'));
    const switching=node('div','cat-switcher');
    for(const k of ['callings','equipment']){
      const link=anchor(k==='callings'?'Callings':'Equipment','#compare?type='+k,'cat-chip');
      if(k===type)link.setAttribute('aria-current','page');switching.append(link);
    }view.append(switching);
    const pair=node('div','cat-comparison');
    for(const [side,r] of [['left',left],['right',right]]){
      const column=node('div','cat-compare-column');
      const group=node('div','cat-combo'),label=node('label','cat-combo-label',side==='left'?'First '+(kind==='item'?'piece':'calling'):'Second '+(kind==='item'?'piece':'calling'));
      const input=node('input','cat-combo-input');input.type='search';input.placeholder=r?'Change '+(kind==='item'?'piece':'calling')+'…':'Find '+(kind==='item'?'equipment':'a calling')+'…';
      input.autocomplete='off';input.id='cat-pick-'+side;label.htmlFor=input.id;
      const opts=node('ul','cat-combo-options');opts.hidden=true;opts.id='cat-opts-'+side;opts.setAttribute('role','listbox');
      input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls',opts.id);
      let active=-1,suggestions=[];
      function hide(){opts.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}
      function pick(index){if(suggestions[index]) select(side,suggestions[index].id);}
      function suggest(){
        const query=norm(input.value.trim()),words=query.split(/\s+/).filter(Boolean);
        const otherSide=side==='left'?right:left;
        const matched=choices.filter(rec=>rec.id!==otherSide?.id && (!words.length || words.every(w=>norm(rec.name).includes(w))));
        if(query) matched.sort((a,b)=>Number(norm(b.name).startsWith(query))-Number(norm(a.name).startsWith(query))||collator.compare(a.name,b.name));
        suggestions=matched.slice(0,9);active=-1;replaceContent(opts);
        for(const [index,rec] of suggestions.entries()){
          const item=node('li','cat-opt',rec.name);item.id=opts.id+'-'+index;item.setAttribute('role','option');item.setAttribute('aria-selected','false');
          if(kind==='item')item.append(node('small','',pretty(rec.category)+(rec.level?' · Lv. '+rec.level:'')));
          item.addEventListener('pointerdown',e=>e.preventDefault());item.addEventListener('click',()=>pick(index));opts.append(item);
        }
        if(!suggestions.length) opts.append(node('li','cat-no-option','No matches'));
        opts.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
      }
      input.addEventListener('focus',suggest);input.addEventListener('input',suggest);input.addEventListener('blur',hide);
      input.addEventListener('keydown',evt=>{
        if(evt.key==='Escape'){hide();return;}
        if(evt.key==='Enter'&&!opts.hidden){evt.preventDefault();pick(Math.max(0,active));return;}
        if(!['ArrowDown','ArrowUp'].includes(evt.key))return;
        evt.preventDefault();if(opts.hidden)suggest();
        if(!suggestions.length)return;
        const n=suggestions.length;active=active<0?(evt.key==='ArrowDown'?0:n-1):(active+(evt.key==='ArrowDown'?1:-1)+n)%n;
        for(const [i,row] of [...opts.children].entries())row.setAttribute('aria-selected',String(i===active));
        input.setAttribute('aria-activedescendant',opts.children[active].id);opts.children[active].scrollIntoView({block:'nearest'});
      });
      group.append(label,input,opts);column.append(group);
      if(r){
        const chosen=anchor('',idRoute(r),'cat-compare-chosen');chosen.append(icon(r,true),node('strong','',r.name));column.append(chosen);
      }else column.append(node('p','cat-compare-prompt','Choose a piece above.'));
      pair.append(column);
    }
    view.append(pair);
    if(left||right){
      const table=node('table','cat-compare-table');
      const thead=node('thead'),tr=node('tr');tr.append(node('th','','Attribute'),node('th','',left?.name||'First piece'),node('th','',right?.name||'Second piece'));thead.append(tr);table.append(thead);
      const tb=node('tbody');
      const keys=kind==='calling'?FIELDS_BY_KIND.calling:['category','level','tier','classes','power','guard','family','build_role','affinity','durability','charges','retail_gold','source_tags'];
      for(const key of keys){
        const vals=[left,right].map(rec=>rec?fieldText(key,rec[key]):'');
        if(!vals.some(Boolean))continue;
        const row=node('tr'),th=node('th','',FIELD_NAMES[key]||pretty(key));th.scope='row';row.append(th);
        for(const val of vals)row.append(node('td','',val||'—'));
        tb.append(row);
      }
      table.append(tb);view.append(table);
    }
    container.append(view);
  }
  function searchPage(container,value){
    const q=value.trim(),grouped=searchGuide(q,records,{showSpoilers:show(),limitPerGroup:Number.MAX_SAFE_INTEGER});
    const view=node('section','cat-view');
    view.append(pageHeader(q?'Results for “'+q+'”':'Search the guide','Find equipment, people, places and discoveries across the guide.'));
    if(!q){view.append(node('p','cat-notice','Use the search field at the top of the page. Press / to focus it.'));container.append(view);return;}
    if(!grouped.length)view.append(node('p','cat-notice','No results. Try a shorter name or a different spelling.'));
    else {
      const sum=grouped.reduce((acc,g)=>acc+g.total,0);
      view.append(node('p','cat-count',sum.toLocaleString()+' matches in '+grouped.length+' sections'));
      for(const g of grouped){
        const section=node('section','cat-result-section'),header=node('div','cat-result-group');
        header.append(node('h2','',g.title),anchor('View '+g.total+' in '+g.title.toLowerCase(),'#'+chapterOf.get(g.kind).id+'?q='+encodeURIComponent(q),'cat-text-link'));
        section.append(header);
        const list=node('div','cat-grid');
        for(const row of g.rows.slice(0,3))list.append(card(row.record));
        section.append(list);view.append(section);
      }
    }
    container.append(view);
  }
  function render(root,hash=location.hash){
    const previous=routeHash;teardown();
    replaceContent(root);
    const current=typeof hash==='string'?hash:location.hash;
    const {chapter,parts,params}=parse(current);
    routeHash=current;
    if(chapter==='compare'){comparePage(root,params,parts);return;}
    if(chapter==='search'){searchPage(root,parts.slice(1).join('/')||params.get('q')||'');return;}
    if(chapter==='record'||parts[1]){
      const r=byId.get(parts.slice(1).join('/'));
      if(!r || !open(r)) {
        const section=node('section','cat-view');
        section.append(pageHeader(r && !show()?'Undiscovered entry':'Entry unavailable',r && !show()?'This entry is hidden by your spoiler preference.':'The guide could not find a public entry at this address.'));
        if(r&&!show())section.append(spoilerPanel(''));
        section.append(anchor('Return to guide','#home','cat-outline-link'));root.append(section);return;
      }
      const c=chapterOf.get(r.kind);
      const prev=parse(previous),targetChapter=chapterOf.get(r.kind).id;
      if(previous && previous!==current && (prev.chapter==='compare'||prev.chapter==='search'||byChapter.has(prev.chapter)) && !prev.parts[1])closeReturn=previous;
      else if(prev.chapter==='search')closeReturn=previous;
      else if(!previous || !closeReturn)closeReturn='#'+c.id;
      const previousList=parse(lastListHash);
      const backgroundParams=previousList.chapter===targetChapter?previousList.params:new URLSearchParams();
      chapterPage(root,c,backgroundParams,false);recordDialog(root,r,closeReturn);return;
    }
    const c=byChapter.get(chapter);
    if(!c) {
      const box=node('section','cat-view');box.append(pageHeader('Page unavailable','Choose another section to continue exploring.'),anchor('Return home','#home','cat-outline-link'));root.append(box);return;
    }
    closeReturn='';lastListHash=current;
    chapterPage(root,c,params,true);
  }
  return {render,search:(q,opts={})=>searchGuide(q,records,{...opts,showSpoilers:show()}),destroy:()=>{teardown();routeHash='';closeReturn='';},card,chapters:CHAPTERS};
}
