/* Copyright 2026 StealthyPsycho (Vioi). All rights reserved in original contributions. */
// Coordinates in the Atlas are 1-based and north-positive. The tile pyramid is north-up.
const MAP_GROUPS = {
  bosses: ['Bosses', '♛'],
  boards: ['Rumor Boards', '▤'],
  scouts: ['Field Scouts', '⚑'],
  expanses: ['Field sites', '✦'],
  cities: ['Cities & waystones', '◆'],
  dungeons: ['Dungeons', '▲'],
  people: ['NPCs, traders & trainers', '●'],
  workshops: ['Workshops', '✚'],
  quests: ['Quests & landmarks', '!'],
  fish: ['Fishing waters', '≈'],
  routes: ['Crossings & refuges', '↔'],
  gathering: ['Gathering patches', '✧']
};
const LAYER_NAMES = [
  '', 'Reedwick & Tavel', 'Dustwood & Ecaria', 'Loriel & Nilessi', 'Arkelena & Cinderford',
  'Frostmere', 'Starfall Reach', 'Watchfire & Bellglass', 'Rimeglass & Meridianscar',
  'Meridian lower galleries', 'Meridian deep vaults', 'Tutorial Island'
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(label, className, title) {
  const node = element('button', className, label);
  node.type = 'button';
  if (title) {
    node.title = title;
    node.setAttribute('aria-label', title);
  }
  return node;
}
function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
function isSpoiler(value) { return value === true || value === 1 || value === '1'; }

function readPosition(route) {
  const supplied = Array.isArray(route) ? route.join('/') : String(route || '');
  const text = supplied.replace(/^#?\/?atlas\/?/, '').replace(/^\//, '');
  const parts = text.split('?');
  const segments = parts[0].split('/');
  const zoom = Number(new URLSearchParams(parts[1]).get('zoom')) / 100;
  let pin = segments[3] || '';
  try { pin = decodeURIComponent(pin); } catch (_) { pin = ''; }
  return {
    z: Number(segments[0]) || 3, x: Number(segments[1]) || null,
    y: Number(segments[2]) || null, pin, scale: zoom > 0 ? zoom : null,
    bare: !text
  };
}

// Match the tile byte ranges to the same release even on a return visit.
function forRelease(url) {
  return url + (url.includes('?') ? '&' : '?') + 'v=599';
}
async function json(url) {
  const res = await fetch(forRelease(url));
  if (!res.ok) throw new Error('Could not load ' + url);
  return res.json();
}

// Decode only visible tiles. Keep a small LRU of downloaded packs and share in-flight requests.
function tileSource(manifest) {
  const cache = new Map(), pending = new Map(), queue = [];
  let running = 0, stopped = false;
  // Keep small requests while allowing static hosts that only return complete files.
  const probes = new Map(), complete = new Map(), ranged = new Set();
  const tileType = manifest.format?.startsWith('webp') ? 'image/webp' : 'image/avif';
  async function readPack(entry) {
    const part = manifest.packRanges?.[entry.index];
    const [file, start, length] = part || [entry.index, 0, 0];
    const url = forRelease(manifest.packs[file]);
    const signal = entry.abort.signal;
    if (!part) {
      const res = await fetch(url, {signal});
      if (!res.ok) throw new Error('Map unavailable');
      return res.blob();
    }
    if (probes.has(file)) await probes.get(file);
    if (stopped) return null;
    const end = start + length;
    const slice = blob => {
      if (end > blob.size) throw new Error('Short map download');
      // Detach small cache entries from the large backing file.
      return blob.slice(start,end).arrayBuffer().then(bytes => new Blob([bytes]));
    };
    if (complete.has(file)) return slice(complete.get(file));
    const read = async () => {
      const res = await fetch(url, {signal, headers:{Range:'bytes='+start+'-'+(end-1)}});
      if (res.status === 206) {
        const range = res.headers.get('Content-Range') || '';
        if (!range.startsWith('bytes '+start+'-'+(end-1)+'/')) throw new Error('Map range mismatch');
        const blob = await res.blob();
        if (blob.size !== length) throw new Error('Incomplete map tile');
        ranged.add(file);
        return blob;
      }
      if (res.status !== 200) throw new Error('Map unavailable');
      const blob = await res.blob();
      if (blob.size > length && !stopped) {
        complete.set(file,blob);
        if (complete.size > 3) complete.delete(complete.keys().next().value);
      }
      return slice(blob);
    };
    if (ranged.has(file)) return read();
    const test = read();
    probes.set(file,test);
    try { return await test; } finally { probes.delete(file); }
  }
  function pump() {
    while (!stopped && running < 5 && queue.length) {
      const entry = queue.shift();
      if (!entry.views.some(needed => needed())) {
        pending.delete(entry.index); entry.resolve(null); continue;
      }
      running++;
      entry.abort = new AbortController();
      readPack(entry).then(blob => {
        if (!stopped) {
          cache.set(entry.index, blob);
          if (cache.size > 16) cache.delete(cache.keys().next().value);
        }
        entry.resolve(blob);
      }, entry.reject).finally(() => { pending.delete(entry.index); running--; pump(); });
    }
  }
  function getPack(index, needed) {
    if (cache.has(index)) {
      const blob=cache.get(index); cache.delete(index); cache.set(index,blob);
      return Promise.resolve(blob);
    }
    let entry=pending.get(index);
    if (entry) { entry.views.push(needed); return entry.promise; }
    entry={index,views:[needed]};
    entry.promise = new Promise((resolve,reject) => {entry.resolve=resolve;entry.reject=reject;});
    pending.set(index,entry);queue.push(entry);pump();return entry.promise;
  }
  return {
    async tileUrl(id, needed) {
      const [index, start, length] = manifest.tiles[id];
      const blob = await getPack(index, needed);
      return blob && needed() && !stopped ? URL.createObjectURL(blob.slice(start,start+length,tileType)) : null;
    },
    close() {
      stopped=true;cache.clear();complete.clear();ranged.clear();probes.clear();
      for (const entry of pending.values()) {
        if (entry.abort) entry.abort.abort(); else entry.resolve(null);
      }
      pending.clear();queue.length=0;
    }
  };
}

/** Mount into an otherwise empty container. Call the returned function when changing views. */
export function mountAtlas(root, options = {}) {
  const el = element('section', 'mj-atlas');
  root.append(el);
  const busy = element('p', 'ma-loading', 'Loading the Atlas…');
  el.append(busy);
  let dead = false;
  let cleanup = () => {};
  const manifest = options.manifest || json('maps/meridian/atlas.json');
  const pins = options.pins || json('data/pins.json');
  Promise.all([manifest, pins]).then(([map, data]) => {
    if (dead) return;
    clear(el);
    cleanup = startAtlas(el, map, Array.isArray(data) ? data : data.pins, options);
  }).catch(() => {
    if (dead) return;
    clear(el);
    const msg = element('p', 'ma-loading', 'The Atlas could not load. Check your connection and try again.');
    const retry = button('Reload Atlas', 'ma-button');
    retry.addEventListener('click', () => location.reload());
    el.append(msg, retry);
  });
  return () => { dead = true; cleanup(); el.remove(); };
}

function startAtlas(el, manifest, inputPins, options) {
  const route = readPosition(options.route);
  // Archived board, field and tutorial links follow the pin, even when its tile has changed.
  if (route.pin) {
    const linked = inputPins.find(p => p.id === route.pin || p.aliases?.includes(route.pin));
    if (linked && (options.showSpoilers || !isSpoiler(linked.spoiler))) {
      Object.assign(route, {z:linked.z, x:linked.x, y:linked.y, pin:linked.id});
    }
  }
  const world = manifest.worldTiles;
  const native = manifest.nativeTile;
  const extent = world * native;
  const tileCenter = (x, y) => [(x - 0.5) * native, (world + 0.5 - y) * native];
  const coord = (px, py) => [clamp(1 + Math.floor(px / native), 1, world), clamp(world - Math.floor(py / native), 1, world)];
  const layers = new Map(manifest.layers.map(layer => [Number(layer.z), layer]));
  let recordNames;
  function getRecordNames() {
    if (!recordNames) recordNames = Promise.resolve(options.records || json('data/catalog.json')).then(data => {
      const rows = data instanceof Map ? Array.from(data.values()) : (Array.isArray(data) ? data : data.records);
      return new Map((rows || []).filter(r => options.showSpoilers || !isSpoiler(r.spoiler)).map(r => [r.id,r.name]));
    });
    return recordNames;
  }
  const allPins = inputPins || [];
  const visiblePins = allPins.filter(p => MAP_GROUPS[p.group] &&
    (options.showSpoilers || !isSpoiler(p.spoiler)) && layers.has(Number(p.z)) &&
    Number.isInteger(+p.x) && Number.isInteger(+p.y) && p.x >= 1 && p.x <= world && p.y >= 1 && p.y <= world
  ).map(p => Object.assign({}, p, {z: +p.z, x: +p.x, y: +p.y, uv: tileCenter(p.x, p.y)}));
  const allowedGroups = new Set(Object.keys(MAP_GROUPS));
  const mapState = { z: layers.has(route.z) ? route.z : 3, cx: extent / 2, cy: extent / 2, scale: 0 };
  let layerPins = [], filteredPins = [], currentLayer, chosen = null, target = null;
  let w = 0, h = 0, query = '', limit = 18, frame = 0, linkTimer = 0, tileLevel = null;
  let resizeObserver, dead = false;
  const source = tileSource(manifest);
  const tileNodes = new Map(), pinNodes = new Map(), pointers = new Map();
  let gesture = null, moved = false;

  const header = element('div', 'ma-heading');
  const intro = element('div');
  intro.append(element('h1', '', 'World Atlas'), element('p', '', 'Choose a layer, drag to explore and zoom in for a closer look. Select a pin to share the spot.'));
  const pickerLabel = element('label', 'ma-layer', 'Map layer');
  const picker = element('select', 'ma-control');
  picker.setAttribute('aria-label', 'Map layer');
  for (const layer of layers.values()) {
    const name = layer.z >= 7 && layer.z <= 10 && !options.showSpoilers ? 'Meridian' : (layer.name || LAYER_NAMES[layer.z]);
    const opt = element('option', '', 'Layer ' + layer.z + ' · ' + name);
    opt.value = layer.z; picker.append(opt);
  }
  pickerLabel.append(picker); header.append(intro, pickerLabel);
  const layout = element('div', 'ma-layout');
  const main = element('div', 'ma-main');
  const wrap = element('div', 'ma-map-wrap');
  const stage = element('div', 'ma-stage');
  stage.tabIndex = 0; stage.setAttribute('role', 'region'); stage.setAttribute('aria-label', 'Interactive map. Use arrow keys to pan, plus and minus to zoom, or Home to fit the layer.');
  const terrain = element('div', 'ma-terrain');
  const cover = element('img', 'ma-overview'); cover.alt = ''; cover.draggable = false; cover.decoding = 'async';
  const tileBox = element('div', 'ma-tiles');
  terrain.append(cover, tileBox);
  const pinBox = element('div', 'ma-pins');
  const targetMark = element('span', 'ma-target'); targetMark.hidden = true; targetMark.setAttribute('aria-hidden', 'true');
  stage.append(terrain, pinBox, targetMark);
  const controls = element('div', 'ma-zoom');
  const plus = button('+', 'ma-tool', 'Zoom in');
  const minus = button('−', 'ma-tool', 'Zoom out');
  const fit = button('⛶', 'ma-tool ma-fit', 'Fit whole layer');
  controls.append(plus, minus, fit);
  const location = element('output', 'ma-coordinate');
  location.setAttribute('aria-live', 'off'); location.setAttribute('aria-label', 'Map coordinates');
  const details = element('div', 'ma-details'); details.hidden = true;
  details.setAttribute('aria-label', 'Map selection');
  wrap.append(stage, controls, location, details);
  const downloads = element('div', 'ma-footer');
  const full = element('a', 'ma-download', 'View / download full 8000 × 8000 PNG');
  full.target = '_blank'; full.rel = 'noopener';
  const overview = element('a', 'ma-sub-link', '1000 × 1000 overview');
  overview.target = '_blank'; overview.rel = 'noopener';
  const share = button('Copy map link', 'ma-linkbutton');
  const sr = element('span', 'ma-sr-only'); sr.setAttribute('role','status');
  const retryTiles = button('Retry map tiles', 'ma-linkbutton'); retryTiles.hidden=true;
  retryTiles.addEventListener('click',()=>{retryTiles.hidden=true;dropTiles();requestPaint();});
  downloads.append(full, overview, share, retryTiles, sr);
  main.append(wrap, downloads);
  const sidebar = element('aside', 'ma-sidebar');
  const groups = element('fieldset', 'ma-groupbox');
  groups.append(element('legend', '', 'Map pins'));
  const chips = element('div', 'ma-chips');
  for (const [key, fields] of Object.entries(MAP_GROUPS)) {
    const toggle = button('', 'ma-chip', fields[0]);
    toggle.dataset.group = key; toggle.setAttribute('aria-pressed', 'true');
    const glyph = element('span', 'ma-sigil', fields[1]); glyph.setAttribute('aria-hidden','true');
    toggle.append(glyph, document.createTextNode(fields[0]));
    toggle.addEventListener('click', () => {
      if (allowedGroups.has(key)) allowedGroups.delete(key); else allowedGroups.add(key);
      toggle.setAttribute('aria-pressed', String(allowedGroups.has(key)));
      if (chosen && !allowedGroups.has(chosen.group)) closeDetails();
      rebuildFiltered();
    });
    chips.append(toggle);
  }
  groups.append(chips);
  const searchLabel = element('label', 'ma-search-label', 'Places on this layer');
  const search = element('input', 'ma-control');
  search.type = 'search'; search.placeholder = 'Find a place…'; search.autocomplete = 'off';
  searchLabel.append(search);
  const count = element('p', 'ma-count'); count.setAttribute('aria-live', 'polite');
  const index = element('div', 'ma-index');
  const more = button('Show more places', 'ma-more');
  sidebar.append(groups, searchLabel, count, index, more);
  const find=element('a','ma-detail-link','Passes and tunnels →');find.href='#roads';intro.append(find);
  const reveal=button('Show hidden discoveries','ma-linkbutton');
  reveal.onclick=()=>options.reveal();if(!options.showSpoilers)intro.append(reveal);
  const clean=button('Hide all pins','ma-linkbutton');
  clean.addEventListener('click',()=>{
    const off=allowedGroups.size>0;
    for(const [k,chip] of [...chips.querySelectorAll('.ma-chip')].map(n=>[n.dataset.group,n])){
     if(off)allowedGroups.delete(k);else allowedGroups.add(k);
     chip.setAttribute('aria-pressed',String(!off));
    }
    clean.textContent=off?'Show all pins':'Hide all pins';closeDetails();rebuildFiltered();
  });groups.append(clean); chips.addEventListener('click',()=>{clean.textContent=allowedGroups.size?'Hide all pins':'Show all pins';});
  layout.append(main, sidebar); el.append(header, layout);

  function getMinScale() { return Math.max(.015, Math.min(w, h) / extent); }
  function constrain() {
    mapState.scale = clamp(mapState.scale || getMinScale(), getMinScale(), 3);
    const halfW = Math.min(extent / 2, w / (2 * mapState.scale));
    const halfH = Math.min(extent / 2, h / (2 * mapState.scale));
    mapState.cx = clamp(mapState.cx, halfW, extent - halfW);
    mapState.cy = clamp(mapState.cy, halfH, extent - halfH);
  }
  function tileInView(px,py) {return px>=0 && py>=0 && px<extent && py<extent;}
  function mapAt(x, y) {
    return [mapState.cx + (x - w / 2) / mapState.scale, mapState.cy + (y - h / 2) / mapState.scale];
  }
  function screenAt(px, py) {
    return [(px - mapState.cx) * mapState.scale + w / 2, (py - mapState.cy) * mapState.scale + h / 2];
  }
  function showCoord(px, py) {
    const xy = coord(px, py);
    const text = tileInView(px,py) ? 'x ' + xy[0] + ' · y ' + xy[1] + ' · z ' + mapState.z : 'Outside layer '+mapState.z;
    if (location.textContent !== text) location.textContent = text;
  }
  function currentHref() {
    const xy = chosen ? [chosen.x, chosen.y] : target ? coord(...target) : coord(mapState.cx, mapState.cy);
    const pin = chosen ? '/' + encodeURIComponent(chosen.id) : '';
    return '#atlas/' + [mapState.z, ...xy].join('/') + pin + '?zoom=' + Math.round(mapState.scale * 1000) / 10;
  }
  function writeRoute() {
    window.clearTimeout(linkTimer);
    if (dead || !/^#\/?atlas(?:[/?]|$)/.test(window.location.hash)) return;
    history.replaceState(history.state, '', currentHref());
  }
  function laterRoute() {
    window.clearTimeout(linkTimer);
    linkTimer = window.setTimeout(writeRoute, 180);
  }
  function resize() {
    const bounds = stage.getBoundingClientRect();
    if (!(bounds.width && bounds.height)) return;
    const fitBefore = mapState.scale <= getMinScale() + .0001;
    w = bounds.width; h = bounds.height;
    if (fitBefore) mapState.scale = getMinScale();
    constrain(); requestPaint();
  }
  function requestPaint() {
    if (!frame && !dead) frame = window.requestAnimationFrame(paint);
  }
  function paint() {
    frame = 0;
    if (!w || !h || !currentLayer) return;
    const [left, top] = screenAt(0, 0);
    terrain.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + mapState.scale + ')';
    drawTiles(); drawPins();
    if (target) {
      const [tx, ty] = screenAt(...target); targetMark.style.left = tx + 'px'; targetMark.style.top = ty + 'px';
    }
    targetMark.hidden = !target;
    plus.disabled = mapState.scale > 2.999; minus.disabled = mapState.scale <= getMinScale() + .00001;
    showCoord(...(target || [mapState.cx,mapState.cy]));
  }

  function dropTile(key, tile) {
    tile.remove();
    if (tile.dataset.objectUrl) URL.revokeObjectURL(tile.dataset.objectUrl);
    tileNodes.delete(key);
  }
  function dropTiles() { for (const [key,tile] of tileNodes) dropTile(key,tile); }
  function drawTiles() {
    const levels = currentLayer.levels;
    const desired = mapState.scale * extent * Math.min(2, window.devicePixelRatio || 1);
    const level = levels.find(l => l.size >= desired) || levels[levels.length - 1];
    if (tileLevel !== level) {
      tileLevel = level; dropTiles();
      tileBox.style.width = level.size + 'px'; tileBox.style.height = level.size + 'px';
      tileBox.style.transform = 'scale(' + (extent / level.size) + ')';
    }
    const nativePerTile = manifest.tileSize * extent / level.size;
    const nw = mapAt(0,0), se = mapAt(w,h);
    const x1 = clamp(Math.floor(nw[0] / nativePerTile), 0, level.cols-1), x2 = clamp(Math.floor(se[0] / nativePerTile),0,level.cols-1);
    const y1 = clamp(Math.floor(nw[1] / nativePerTile), 0, level.rows-1), y2 = clamp(Math.floor(se[1] / nativePerTile),0,level.rows-1);
    const wanted = new Set();
    for (let row=y1; row<=y2; row++) for (let col=x1; col<=x2; col++) {
      const key = row*level.cols+col; wanted.add(key);
      if (tileNodes.has(key)) continue;
      const tile = element('img', 'ma-tile');
      tile.alt = ''; tile.draggable = false; tile.decoding='async';
      tile.style.left = col*manifest.tileSize+'px'; tile.style.top = row*manifest.tileSize+'px';
      tile.width = Math.min(manifest.tileSize, level.size-col*manifest.tileSize);
      tile.height = Math.min(manifest.tileSize, level.size-row*manifest.tileSize);
      tileNodes.set(key,tile); tileBox.append(tile);
      const needed = () => !dead && tileNodes.get(key) === tile;
      source.tileUrl(level.tiles[key],needed).then(url => {
        if (!url) return;
        if (!needed()) { URL.revokeObjectURL(url); return; }
        tile.dataset.objectUrl=url; tile.src=url;
      }).catch(() => { if(needed()) retryTiles.hidden=false; });
    }
    for (const [key, node] of tileNodes) if (!wanted.has(key)) dropTile(key,node);
  }

  function drawPins() {
    const buckets = new Map();
    for (const p of filteredPins) {
      const [x,y] = screenAt(...p.uv);
      if (x < -16 || y < -16 || x > w+16 || y > h+16) continue;
      const k = mapState.scale >= .8 ? p.x+':'+p.y : Math.floor(p.uv[0]*mapState.scale/33)+':'+Math.floor(p.uv[1]*mapState.scale/33);
      let bucket = buckets.get(k);
      if (!bucket) { bucket={x:0,y:0,items:[]}; buckets.set(k,bucket); }
      bucket.x+=x; bucket.y+=y; bucket.items.push(p);
    }
    const wanted = new Set();
    for (const bucket of buckets.values()) {
      const ps = bucket.items, p = ps[0], many = ps.length > 1;
      const key=ps.map(p => p.id).join('|'); wanted.add(key);
      let node = pinNodes.get(key);
      if (!node) {
        node = button(many ? String(ps.length) : MAP_GROUPS[p.group][1], 'ma-pin', many ? ps.length+' places · '+ps.slice(0,3).map(p=>p.name).join(', ') : p.name);
        node.dataset.group = many ? 'cluster' : p.group;
        node.addEventListener('click', e => {
          e.stopPropagation();
          if (!many) { selectPin(p); return; }
          const sameTile = ps.every(q => q.x === p.x && q.y === p.y);
          if (sameTile) { showShared(ps); return; }
          closeDetails();
          const us=ps.map(q=>q.uv[0]), vs=ps.map(q=>q.uv[1]);
          const x0=Math.min(...us), x1=Math.max(...us), y0=Math.min(...vs), y1=Math.max(...vs);
          mapState.cx=(x0+x1)/2; mapState.cy=(y0+y1)/2;
          mapState.scale=Math.min(3,Math.max(mapState.scale*1.7, Math.min(w/(x1-x0+160),h/(y1-y0+160))));
          constrain(); requestPaint(); laterRoute();
        });
        pinBox.append(node); pinNodes.set(key,node);
      }
      node.style.left = bucket.x/ps.length+'px'; node.style.top = bucket.y/ps.length+'px';
      node.classList.toggle('ma-selected', !!chosen && ps.includes(chosen));
    }
    for (const [key,node] of pinNodes) if (!wanted.has(key)) {node.remove();pinNodes.delete(key);}
  }

  function closeDetails() { details.hidden = true; clear(details); chosen = null; target = null; requestPaint(); }
  function prepareDetails(title, meta) {
    clear(details); details.hidden = false;
    const head=element('div','ma-detail-head');
    const close=button('×','ma-dismiss','Close map selection');
    close.addEventListener('click', () => {closeDetails(); stage.focus({preventScroll:true});laterRoute();});
    head.append(element('strong','',title),close); details.append(head, element('div','ma-detail-meta',meta));
  }
  function showShared(ps) {
    chosen=null; target=ps[0].uv;
    prepareDetails('Places at this tile', 'x '+ps[0].x+' · y '+ps[0].y+' · layer '+ps[0].z);
    const entries=element('div','ma-shared');
    for(const p of ps) {
      const b=button(p.name,'ma-detail-link'); b.addEventListener('click',()=>selectPin(p));entries.append(b);
    }
    details.append(entries); requestPaint();
  }
  function selectPin(p, center = true) {
    chosen=p;target=p.uv;
    prepareDetails(p.name, MAP_GROUPS[p.group][0]+' · x '+p.x+' · y '+p.y+' · layer '+p.z);
    function recordLink(id,label) {
      const entry=element('a','ma-detail-link',label);
      entry.href='#record/'+encodeURIComponent(id); return entry;
    }
    if(p.note)details.append(element('p','ma-story',p.note));
    if(p.landing){
      const [x,y,z]=p.landing;
      const jump=element('a','ma-detail-link','See the far side · Layer '+z+' →');
      jump.href='#atlas/'+[z,x,y].join('/')+'?zoom=85';details.append(jump);
    }
    if(p.twin){
      const far=visiblePins.find(v=>v.id===p.twin);
      if(far){
        const jumper=element('a','ma-detail-link','Far side · '+p.toward+' →');
        jumper.href='#atlas/'+[far.z,far.x,far.y,far.id].join('/')+'?zoom=85';details.append(jumper);
        const paths=element('details','ma-lanes');paths.append(element('summary','','See all three paths'));
        p.lanes.forEach(l=>paths.append(element('div','',l.step.slice(0,2).join(', ')+' → '+l.arrive.slice(0,2).join(', ')+' · Layer '+l.arrive[2])));
        details.append(paths);
      }else{
        const btn=button('Reveal the far side','ma-linkbutton');btn.onclick=()=>options.reveal();details.append(btn);
      }
    }
    if (p.records && p.records.length > 1) {
      const list=element('div','ma-shared'); details.append(list);
      if (p.recordId) list.append(recordLink(p.recordId,'Open guide entry →'));
      const labels = p.recordNames ? Promise.resolve(new Map(Object.entries(p.recordNames))) : getRecordNames();
      labels.then(names => {
        if (dead || chosen !== p || !list.isConnected) return;
        clear(list);
        for (const id of p.records) if(names.has(id)) list.append(recordLink(id,names.get(id)+' →'));
      }).catch(()=>{});
    } else if (p.recordId) details.append(recordLink(p.recordId,'Open guide entry →'));
    if (center) {
      mapState.cx=p.uv[0];mapState.cy=p.uv[1];mapState.scale=Math.max(mapState.scale,.85);
      constrain(); laterRoute();
    }
    requestPaint();
  }
  function rebuildFiltered() {
    filteredPins=layerPins.filter(p => allowedGroups.has(p.group) &&
      (!query || (p.name+' '+(p.note||'')).toLowerCase().includes(query) || MAP_GROUPS[p.group][0].toLowerCase().includes(query)));
    renderList();requestPaint();
  }
  function renderList() {
    clear(index);
    const sorted = filteredPins.slice().sort((a,b)=>a.name.localeCompare(b.name)||a.x-b.x||a.y-b.y);
    for(const p of sorted.slice(0,limit)) {
      const row=button('','ma-index-row');row.dataset.group=p.group;
      const glyph=element('span','ma-sigil',MAP_GROUPS[p.group][1]);glyph.setAttribute('aria-hidden','true');
      row.append(glyph,element('span','ma-index-name',p.name),element('small','',p.x+', '+p.y));
      row.addEventListener('click',()=>selectPin(p)); index.append(row);
    }
    const allHidden = !layerPins.length && !options.showSpoilers && allPins.some(p=>+p.z===mapState.z && isSpoiler(p.spoiler));
    count.textContent=filteredPins.length ? (filteredPins.length+' '+(filteredPins.length===1?'place':'places')) :
      allHidden ? 'Enable Show spoilers to see the places on this layer.' : 'No matching places. Try another filter.';
    more.hidden = sorted.length<=limit;
  }
  function setLayer(z) {
    const layer=layers.get(Number(z)); if(!layer) return;
    mapState.z=Number(z);currentLayer=layer;picker.value=String(z);
    cover.src=forRelease(layer.overview);cover.style.width=extent+'px';cover.style.height=extent+'px';
    terrain.style.width=extent+'px';terrain.style.height=extent+'px';
    full.href=forRelease(layer.full);overview.href=forRelease(layer.overview);
    for (const link of [full,overview]) link.setAttribute('aria-label',link.textContent+' for layer '+z);
    closeDetails();mapState.cx=mapState.cy=extent/2; mapState.scale=getMinScale();
    tileLevel=null;dropTiles();retryTiles.hidden=true;clear(pinBox);pinNodes.clear();
    layerPins=visiblePins.filter(p=>p.z===mapState.z);
    limit=18;query='';search.value='';rebuildFiltered();
  }
  function zoomAt(factor, sx=w/2, sy=h/2) {
    const p=mapAt(sx,sy);
    mapState.scale=clamp(mapState.scale*factor,getMinScale(),3);
    mapState.cx=p[0]-(sx-w/2)/mapState.scale;mapState.cy=p[1]-(sy-h/2)/mapState.scale;
    constrain();requestPaint();laterRoute();
  }
  function fitLayer() {
    closeDetails();mapState.scale=getMinScale();mapState.cx=mapState.cy=extent/2;
    constrain();requestPaint();laterRoute();
  }
  function local(e) {const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
  function startGesture() {
    const pts=Array.from(pointers.values());
    if(!pts.length) {gesture=null;return;}
    const a=pts[0], b=pts[1]||a;
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    gesture={mid,anchor:mapAt(...mid),scale:mapState.scale,distance:Math.hypot(a[0]-b[0],a[1]-b[1])};
  }
  stage.addEventListener('click',e=>{
    if (moved && e.detail) { e.preventDefault();e.stopImmediatePropagation(); }
  },true);
  stage.addEventListener('pointerdown',e=>{
    if (e.button!==0) return;
    const pin=e.target.closest('.ma-pin');
    if (!pin) {e.preventDefault(); stage.focus({preventScroll:true});}
    pointers.set(e.pointerId,local(e));(pin||stage).setPointerCapture(e.pointerId);
    if(pointers.size===1)moved=false;
    startGesture();
  });
  stage.addEventListener('pointermove',e=>{
    const point=local(e);
    if(!pointers.has(e.pointerId)) { if(e.pointerType==='mouse') showCoord(...mapAt(...point)); return; }
    pointers.set(e.pointerId,point);
    if(!gesture) return;
    const pts=Array.from(pointers.values()), a=pts[0], b=pts[1]||a;
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if (!moved && (pts.length>1 || Math.hypot(mid[0]-gesture.mid[0],mid[1]-gesture.mid[1])>3)) {
      moved=true;stage.classList.add('ma-dragging');closeDetails();
    }
    if (!moved) return;
    const dist=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(pts.length>1 && gesture.distance>1) mapState.scale=clamp(gesture.scale*dist/gesture.distance,getMinScale(),3);
    mapState.cx=gesture.anchor[0]-(mid[0]-w/2)/mapState.scale;
    mapState.cy=gesture.anchor[1]-(mid[1]-h/2)/mapState.scale;
    constrain();requestPaint();
  });
  function endPointer(e) {
    if(!pointers.delete(e.pointerId))return;
    startGesture();if(!pointers.size){stage.classList.remove('ma-dragging');if(moved)laterRoute();}
  }
  stage.addEventListener('pointerup',endPointer);stage.addEventListener('pointercancel',endPointer);
  stage.addEventListener('lostpointercapture',endPointer);
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1);
    zoomAt(Math.exp(-clamp(d,-180,180)*.0025),...local(e));
  },{passive:false});
  stage.addEventListener('click',e=>{
    if(moved || !e.detail || e.target.closest('button')) return;
    const worldPos=mapAt(...local(e));
    if(!tileInView(...worldPos)) {closeDetails();laterRoute();return;}
    const xy=coord(...worldPos);
    const matches=filteredPins.filter(p=>p.x===xy[0] && p.y===xy[1]);
    if(matches.length>1) showShared(matches);
    else if(matches.length) selectPin(matches[0],false);
    else {
      chosen=null;target=tileCenter(...xy);
      prepareDetails('Marked tile','x '+xy[0]+' · y '+xy[1]+' · layer '+mapState.z);
      requestPaint();
    }
    laterRoute();
  });
  stage.addEventListener('dblclick',e=>{
    if(!e.target.closest('button')){closeDetails();zoomAt(2,...local(e));}
  });
  stage.addEventListener('keydown',e=>{
    if(e.target!==stage) return;
    if (['+','=','-','_','Home','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) e.preventDefault(); else return;
    if(e.key==='+'||e.key==='='){zoomAt(1.5);return;}
    if(e.key==='-'||e.key==='_'){zoomAt(1/1.5);return;}
    if(e.key==='Home'){fitLayer();return;}
    if(e.key==='Escape'){closeDetails();laterRoute();return;}
    const step=(e.shiftKey?128:48)/mapState.scale;
    closeDetails();
    if(e.key==='ArrowLeft') mapState.cx-=step;
    if(e.key==='ArrowRight') mapState.cx+=step;
    if(e.key==='ArrowUp') mapState.cy-=step;
    if(e.key==='ArrowDown') mapState.cy+=step;
    constrain();requestPaint();laterRoute();
  });

  plus.addEventListener('click',()=>zoomAt(1.6));minus.addEventListener('click',()=>zoomAt(1/1.6));fit.addEventListener('click',fitLayer);
  picker.addEventListener('change',()=>{setLayer(+picker.value);laterRoute();});
  search.addEventListener('input',()=>{query=search.value.trim().toLowerCase();limit=18;rebuildFiltered();});
  more.addEventListener('click',()=>{limit+=30;renderList();});
  share.addEventListener('click',async()=>{
    const link=new URL(currentHref(),window.location.href).href;
    try {
      await navigator.clipboard.writeText(link);
      sr.textContent='Map link copied';share.textContent='Link copied';
      setTimeout(()=>{if(!dead)share.textContent='Copy map link';},1800);
    } catch (_) {
      prepareDetails('Share this map view','Copy this address');
      const field=element('input','ma-control');field.readOnly=true;field.value=link;
      details.append(field);field.focus();field.select();
    }
  });
  resize();setLayer(mapState.z);
  const linkedPin = route.pin ? layerPins.find(p=>(p.id===route.pin||(p.aliases||[]).includes(route.pin))) : null;
  // A gallery link may center the terrain without revealing a hidden pin or its details.
  if(route.pin && !linkedPin) {
    sr.textContent='Location is unavailable with the current guide settings.';
    if(route.pin && allPins.some(p=>(p.id===route.pin||(p.aliases||[]).includes(route.pin))&&isSpoiler(p.spoiler)) && !options.showSpoilers){
      prepareDetails('A hidden discovery','Enable spoilers to open this shared map pin.');
      const unlock=button('Reveal this location','ma-linkbutton');
      unlock.addEventListener('click',()=>options.reveal());details.append(unlock);
    }
  } else if(route.x && route.y && route.x<=world && route.y<=world && route.x>=1 && route.y>=1){
    [mapState.cx,mapState.cy]=tileCenter(route.x,route.y);
    target=[mapState.cx,mapState.cy];
    mapState.scale=route.scale||.85;
    if(linkedPin) selectPin(linkedPin,false);
  } else if (route.bare) {
    const loriel=layerPins.find(p=>p.group==='cities'&&/loriel.*waystone|waystone.*loriel/i.test(p.name));
    if(loriel){[mapState.cx,mapState.cy]=loriel.uv;mapState.scale=.66;}
  }
  constrain();requestPaint();
  if(window.ResizeObserver){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);}
  window.addEventListener('resize',resize);
  return () => {
    dead=true;window.clearTimeout(linkTimer);window.cancelAnimationFrame(frame);source.close();dropTiles();
    if(resizeObserver) resizeObserver.disconnect();window.removeEventListener('resize',resize);
  };
}
