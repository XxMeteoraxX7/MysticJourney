// Each entry in media.json has one stable id. New entries can be appended in any group.
const el=id=>document.getElementById(id);
function node(tag,text,cls){
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
const src=x=>'../'+x;
const link=x=>'../index.html#atlas/'+x.location.join('/')+'?zoom=96';
const where=x=>x.location?'Layer '+x.location[0]+'  ·  '+x.location[1]+', '+x.location[2]:'Archive';
function film(item){
 const box=node('article'), v=node('video'), text=node('div');
 v.setAttribute('aria-label',item.title);v.playsInline=true;v.controls=true;v.preload='metadata';
 v.poster=src(item.poster);v.src=src(item.src);
 v.onplay=()=>document.querySelectorAll('video').forEach(o=>{if(o!==v)o.pause()});
 text.append(node('div','Gameplay film   ·   '+item.duration,'caption-code'),node('h2',item.title),node('p',item.caption));
 const direct=node('a','Open video ↗');direct.href=v.src;text.append(direct);
 box.append(v,text);el('movies').append(box);
}
const album=el('photo');let slide=0, list=[];
function show(pictures,idx){
 document.querySelectorAll('video').forEach(video=>video.pause());
 list=pictures;slide=(idx+list.length)%list.length;
 const item=list[slide];
 el('position').textContent=(slide+1)+' of '+list.length;
 el('full-photo').src=src(item.src);el('full-photo').alt=item.alt||item.title;
 el('address').textContent=where(item);el('photo-name').textContent=item.title;el('photo-text').textContent=item.caption;
 el('locator').hidden=!item.location;
 if(item.location)el('locator').href=link(item);else el('locator').removeAttribute('href');
 if(!album.open)album.showModal();
}
el('exit-photo').onclick=()=>album.close();
el('following').onclick=()=>show(list,slide+1);
el('previous').onclick=()=>show(list,slide-1);
album.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(list,slide+(e.key==='ArrowLeft'?-1:1))}
});
album.addEventListener('click',e=>{if(e.target===album)album.close()});
function display(grid,rows){
 grid.replaceChildren();
 rows.forEach((item,i)=>{
  const fig=node('figure'), zoom=node('button'), shot=node('img'), caption=node('figcaption');
  zoom.setAttribute('aria-label','Enlarge '+item.title);zoom.onclick=()=>show(rows,i);
  shot.src=src(item.src);shot.width=item.width;shot.height=item.height;shot.loading='lazy';shot.alt=item.alt||item.title;
  zoom.append(shot,node('span','⤢','expand'));
  const title=node('strong',item.title);
  if(item.location){
   const loc=node('a',where(item)+' ↗');loc.href=link(item);loc.setAttribute('aria-label',item.title+' in the Atlas, '+where(item));caption.append(loc);
  }
  caption.append(title);fig.append(zoom,caption);grid.append(fig);
 });
}
async function init(){
 const r=await fetch('media.json?v=599-run');if(!r.ok)throw Error('Album unavailable');
 const items=await r.json(), scenes=items.filter(o=>o.group==='Landscapes');
 // The featured film is in the HTML so it works before the album has loaded.
 items.filter(o=>o.group==='Films' && !el(o.id)).forEach(film);
 const recent=items.filter(o=>o.group==='Living World');
 const filters=[['All',()=>true],['Landmarks',o=>o.category==='living_world_landmark'],['Hunts',o=>o.summoned],['People',o=>/wanderer|homesteader|hero/.test(o.category)],['Places',o=>/town|dungeon|shrine|cache/.test(o.category)]];
 const selectLiving=(name,test)=>{
  for(const b of el('living-filter').children)b.setAttribute('aria-pressed',String(b.textContent===name));
  const rows=recent.filter(test);
  el('living-count').textContent=rows.length+' views';
  display(el('living-grid'),rows);
 };
 for(const [name,test] of filters){
  const b=node('button',name); b.type='button';b.onclick=()=>selectLiving(name,test);el('living-filter').append(b);
 }
 selectLiving(...filters[0]);
 display(el('memories'),items.filter(o=>o.group==='Archive'));
 display(el('old-fields'),items.filter(o=>o.group==='Earlier landscapes'));
 display(el('originals'),items.filter(o=>o.group==='Classic'));
 const choose=z=>{
  const rows=z?scenes.filter(e=>e.location[0]===z):scenes;
  for(const button of el('filter').children)button.setAttribute('aria-pressed',String(button.value===String(z)));
  el('amount').textContent=rows.length+(rows.length===1?' view':' views');display(el('landscapes'),rows);
 };
 for(const z of [0,...Array.from(new Set(scenes.map(o=>o.location[0]))).sort((a,b)=>a-b)]){
  const b=node('button',z?String(z):'All layers');b.value=z;b.setAttribute('aria-label',z?'Layer '+z:'All layers');b.onclick=()=>choose(z);el('filter').append(b);
 }
 choose(0);el('load-status').hidden=true;
 for(const [id,name,png] of await (await fetch('../assets/field/faces.json')).json()){
  const a=node('a'), img=node('img');a.href='../index.html#record/'+id;img.src=png;img.alt='';img.width=img.height=96;
  a.append(img,node('span',name));el('portraits').append(a);
 }
 const target=el(location.hash.slice(1));
 if(target)target.scrollIntoView();
}
init().catch(e=>{el('load-status').hidden=false;el('load-status').textContent='The album could not open. Check your connection and reload.';console.error(e)});
