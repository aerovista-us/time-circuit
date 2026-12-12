(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TimeCircuitWorlds=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const ids=['1955','1985','2015','3026','lost'],levels=[.5,1,1.5,2];
 function gain(value,level){return Math.max(0,Math.min(1,(Number.isFinite(value)?value:0)*(levels.includes(level)?level:1)));}
 function assets(id){return ids.includes(id)?['mid','fore'].map(x=>'./images/timelines/worlds/'+id+'-'+x+'.svg'):[];}
 function mount(root,layer){
  const d=root.document,mid=d.createElement('div'),fore=d.createElement('div'),portal=d.createElement('div');
  mid.className='world-mid';fore.className='world-fore';portal.className='world-portal';
  for(const el of [mid,fore,portal])el.setAttribute('aria-hidden','true');
  layer.querySelector('.cinematic-field').before(mid,fore,portal);
  let current=null;
  function update(stage,id){const next=stage==='arrived'&&ids.includes(id)?id:null;if(next===current)return;current=next;const urls=assets(next);[mid,fore].forEach((el,i)=>{el.style.backgroundImage=urls[i]?'url("'+urls[i]+'")':'none';});}
  return {update};
 }
 return {levels,gain,assets,mount};
});
