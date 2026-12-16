const el=id=>document.getElementById(id);
const z=Number(new URLSearchParams(location.search).get('layer'))||3;
const r=await fetch('maps/meridian/atlas.json?v=599').then(r=>r.json());
const layer=r.layers.find(m=>m.z===z)||r.layers[2], level=layer.levels.at(-1);
el('chart-title').textContent='Layer '+layer.z;
el('chart-back').href='index.html#atlas/'+layer.z;
el('overview').src=el('chart-small').href=layer.overview+'?v=599';
el('overview').alt='Layer '+layer.z+', north at the top';
el('chart-small').download='Meridianscar-L'+layer.z+'.webp';
el('chart-status').textContent='Select the preview to save a 1,000 px map.';
el('prepare').disabled=false;
el('prepare').onclick=async()=>{
 el('prepare').disabled=true;
 const canvas=document.createElement('canvas');
 try{
  canvas.width=canvas.height=level.size;
  const ctx=canvas.getContext('2d',{alpha:false}),files=new Map();
  el('chart-status').textContent='Fetching map…';
  for(let i=0;i<level.tiles.length;i++){
   const [ix,start,n]=r.tiles[level.tiles[i]],[file,off]=r.packRanges[ix];
   if(!files.has(file)){
    const res=await fetch(r.packs[file]+'?v=599');if(!res.ok)throw Error('Missing tiles');
    files.set(file,await res.blob())
   }
   const b=files.get(file).slice(off+start,off+start+n,'image/avif');
   const piece=await createImageBitmap(b);
   ctx.drawImage(piece,(i%level.cols)*r.tileSize,Math.floor(i/level.cols)*r.tileSize);piece.close();
   if(i%8===0)el('chart-status').textContent='Drawing map · '+Math.round(100*i/level.tiles.length)+'%'
  }
  el('chart-status').textContent='Saving pixels…';
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!png)throw Error('Canvas memory limit');
  const download=el('chart-file');download.href=URL.createObjectURL(png);download.download='Meridianscar-599-L'+layer.z+'.png';download.hidden=false;
  el('prepare').hidden=true;el('chart-status').textContent='Your full map is ready. The picture below is the smaller preview.';
 }catch(error){
  el('prepare').disabled=false;el('chart-status').textContent='Couldn’t prepare the full map here. Try a desktop browser or save the smaller version below.'
 }finally{canvas.width=canvas.height=1}
};
