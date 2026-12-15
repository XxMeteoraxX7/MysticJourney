// Draw the approved pixel frames at their native resolution. Motion runs only when visible.
const $=id=>document.getElementById(id);
async function load(path){const r=await fetch('../assets/field/'+path);if(!r.ok)throw Error(path);return r.json()}
const picture=async data=>{
 const img=new Image();img.src=data.startsWith('../')?data:'data:image/png;base64,'+data;await img.decode();return img
};
function option(id,text,key){$(id).add(new Option(text,key))}
function paint(name){const ctx=$(name).getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,32,32);return ctx}
function tile(ctx,src,n){
 if(!src || n==null)return;
 const across=src.naturalWidth/32;
 ctx.drawImage(src,(n%across)*32,Math.floor(n/across)*32,32,32,0,0,32,32)
}
function mirror(sheet,looks){
 const shades=[36,84,128,161,220],cache=new Map();
 function mask(n,color){
  const ix=looks.ink.cells[n];
  if(ix===undefined)return null;
  const key=ix+color;
  if(cache.has(key))return cache.get(key);
  const base=color.match(/[0-9a-f]{2}/gi).map(ch=>parseInt(ch,16));
  const ramp=shades.map(x=>{
   const light=x>128, alpha=Math.round(255*(light?(x-128)*.45/127:1-x/128))/255;
   return base.map(v=>Math.round(v*(1-alpha)+(light?255:0)*alpha))
  });
  const c=document.createElement('canvas');c.width=c.height=32;
  const ctx=c.getContext('2d'),buf=ctx.createImageData(32,32),run=atob(looks.ink.spans[ix]);
  for(let i=0;i<run.length;i+=4){
   const word=run.charCodeAt(i)+(run.charCodeAt(i+1)<<8),first=word&1023;
   const rgba=[...ramp[word>>10],run.charCodeAt(i+3)];
   for(let j=0;j<run.charCodeAt(i+2);j++)buf.data.set(rgba,(first+j)*4)
  }
  ctx.putImageData(buf,0,0);
  if(cache.size>256)cache.clear();
  cache.set(key,c);return c;
 }
 return (frame,dir,walk)=>{
  const ctx=paint('portrait'),hair=$('hair').value,body=$('body').value+['Fair','','Olive','Golden','Rich','Black'][$('skin').selectedIndex];
  function layer(name,color){
   let rec=looks.slots[name];if(!rec)return;
   if(!walk&&rec[3])rec=rec[3];
   const n=rec[0]+dir%rec[2]*rec[1]+frame%rec[1];
   if(!color){tile(ctx,sheet,n);return}
   const cut=mask(n,color);if(cut)ctx.drawImage(cut,0,0)
  }
  layer('shadow');layer('nape'+hair,$('tint').value);layer('backLine'+hair);
  layer('body'+body);layer('cloth'+body,'#2f9c98');layer('eye'+body,'#298cb4');layer('hair'+hair,$('tint').value);layer('line'+hair);
 }
}
let showing=false,ready=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,timer;
async function start(){
 const [d,looks,sheet]=await Promise.all([load('finishes.json'),load('looks.json'),picture('../assets/field/looks.png')]);
 const drawMirror=mirror(sheet,looks), art={},light={},bodies=[],icons=[],spark=await picture(d.spark);
 d.tones.forEach((v,i)=>option('skin',v,i));$('skin').selectedIndex=2;
 option('hair','Bald','bald');
 const titles={boxbraids:'Box braids',topbun:'Top bun',highfade:'High fade',sidecut:'Side cut',ponycurl:'Pony curl',tailpart:'Tail part'};
 for(const k of Object.keys(looks.slots).filter(k=>/^hair[a-z]+$/.test(k))){
  const x=k.slice(4);option('hair',titles[x]||x[0].toUpperCase()+x.slice(1),x)
 }
 $('hair').value='braid';d.sets.slice(0,-1).forEach((s,i)=>option('kit',s.name,i));
 let effect='fire',tick=0,revision=0;
 const cards=[];
 d.order.forEach((id,i)=>{
  const b=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=32;
  b.type='button';b.dataset.gem=id;b.title=d.gems[id][0];b.setAttribute('aria-label',b.title);c.setAttribute('aria-hidden','true');
  const label=document.createElement('span');
  label.textContent=({t1:'+1',t2:'+2',t3:'+3–10',speed:'Fleet',yield:'Ore',cold:'Cold iron',silver:'Silver',cast:'Quick',hp:'Vitality',mp:'Insight',crit:'Precision'})[id]||b.title;
  label.setAttribute('aria-hidden','true');
  b.append(c,label);cards.push(c.getContext('2d'));$('glints').append(b);
  b.onclick=()=>{effect=id;update()}
 });
 const selected=()=>['speed','yield'].includes(effect)?d.sets.length-1:+$('kit').value;
 const skin=()=>$('skin').selectedIndex+6*$('body').selectedIndex;
 let active;
 function draw(){
  if(!active)return;
  const {set,k,slot,face,hand}=active,p=paint('dressed'), bag=paint('emblem');
  const dir=$('direction').selectedIndex,motion=hand?8:+$('motion').value;
  const offset=d.tracks.slice(0,motion).reduce((acc,v)=>acc+v[2],0);
  const pos=4*(offset+tick%d.tracks[motion][2])+dir;
  const fx=motion?pos+20:tick*4+dir;
  const gear=(s,back=false)=>tile(p,art[set.ids[s]],pos+(back?196:0));
  drawMirror(tick,dir,motion===1);
  gear('shield');gear('weapon');tile(p,light[set.group+k+'b'],fx);tile(p,bodies[face][0],pos);
  ['shoes','armor','cape','ring'].forEach(s=>gear(s));
  tile(p,bodies[face][1],pos);gear('helmet');gear('shield',true);gear('weapon',true);tile(p,light[set.group+k+'f'],fx);
  tile(bag,icons[slot],0);tile(bag,spark,d.order.indexOf(k)*6+tick);
  cards.forEach((c,i)=>{c.clearRect(0,0,32,32);tile(c,spark,i*6+tick)})
 }
 const promises=new Map();
 function need(map,id,raw){
  if(map[id])return;
  if(!promises.has(raw))promises.set(raw,picture(raw));
  return promises.get(raw).then(im=>{map[id]=im})
 }
 async function update(){
  $('dressing').setAttribute('aria-busy','true');
  const seq=++revision,k=effect,slot=selected(),set=d.sets[slot],face=skin(),hand=slot===d.sets.length-1;
  $('kit').disabled=$('motion').disabled=hand;
  const jobs=Object.values(set.ids).map(id=>need(art,id,d.art[id]));
  if(!bodies[face])bodies[face]=[];
  d.body[face].forEach((v,i)=>jobs.push(need(bodies[face],i,v)));
  for(const side of ['b','f'])jobs.push(need(light,set.group+k+side,d.fx[set.group][k+side]));
  jobs.push(need(icons,slot,set.icon));await Promise.all(jobs);
  if(revision!==seq)return;
  active={set,k,slot,face,hand};tick=0;
  $('dressing').setAttribute('aria-busy','false');
  $('dressed').setAttribute('aria-label',set.name+' · '+d.gems[k][0]);
  for(const b of $('glints').children)b.setAttribute('aria-pressed',String(b.dataset.gem===k));
  $('effect-name').textContent=d.gems[k][0]+(hand?' · Pickaxe':'');
  $('effect-name').style.color=d.gems[k][4];
  $('effect-tip').textContent=d.gems[k][3]+'.'+(hand?' Pick another finish to return to your outfit.':'');
  draw()
 }
 function refresh(){
  clearInterval(timer);$('playback').textContent=playing?'Pause':'Play';
  if(showing&&playing&&!document.hidden)timer=setInterval(()=>{tick=(tick+1)%6;draw()},125)
 }
 for(const id of ['body','skin','kit','motion','direction','hair','tint'])$(id).addEventListener('input',update);
 $('playback').onclick=()=>{playing=!playing;refresh()};
 document.addEventListener('visibilitychange',refresh);
 await update();$('preview-controls').hidden=false;$('wait-art').hidden=true;
 new IntersectionObserver(entries=>{showing=entries[0].isIntersecting;refresh()}).observe($('preview-controls'));refresh()
}
const lazy=new IntersectionObserver(entries=>{
 if(!entries[0].isIntersecting||ready)return;
 ready=true;lazy.disconnect();start().catch(err=>{$('wait-art').textContent='Could not load the outfits. Reload to try again.';console.error(err)})
},{rootMargin:'600px'});
lazy.observe($('dressing'));
