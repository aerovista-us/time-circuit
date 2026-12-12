(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TimeCircuitCinematic=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const eras=Object.freeze({
 '1985':{color:'#ff8fd5',name:'Neon corridor',condition:'STABLE',hash:'85-NX-04'},
 '1955':{color:'#ffd291',name:'Analog relay',condition:'ANALOG LOCK',hash:'55-AM-17'},
 '2015':{color:'#8cf5ff',name:'Holographic sector',condition:'SYNCHRONIZED',hash:'15-HL-32'},
 '3026':{color:'#c8aaff',name:'Orbital sector',condition:'STABLE',hash:'26-OR-09'},
 'lost':{color:'#a8e6c9',name:'Unresolved sector',condition:'ANOMALOUS',hash:'XX-NULL'}
 });
 function metadata(id){return Object.hasOwn(eras,id)?eras[id]:null;}
 function mount(root,layer,viz,feed){
  const engine=root.TimeCircuitAtmosphere,worlds=root.TimeCircuitWorlds;
  const d=root.document,canvas=d.createElement('canvas'),background=d.createElement('div'),hud=d.createElement('div');
  canvas.className='cinematic-field';canvas.setAttribute('aria-hidden','true');
  background.className='cinematic-background';background.setAttribute('aria-hidden','true');
  hud.className='cinematic-telemetry';hud.hidden=true;hud.innerHTML='<span class="cinematic-sector"></span><span class="cinematic-hash"></span><span class="cinematic-condition"></span>';
  layer.prepend(background,canvas);const world=worlds?.mount(root,layer);layer.querySelector('.jump-message').insertBefore(hud,layer.querySelector('#jumpReturn'));
  const ctx=canvas.getContext('2d'),reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
  let quality='auto';try{const saved=root.localStorage.getItem('tc_cinematic_quality');if(engine?.modes.includes(saved))quality=saved;}catch{}
  const qualityButton=d.createElement('button');qualityButton.type='button';qualityButton.id='cinematicQuality';qualityButton.hidden=true;qualityButton.className='cinematic-quality';qualityButton.setAttribute('aria-label','Cinematic quality');
  const labels={auto:'Auto',eco:'Eco',cinema:'Cinema'};
  function setQuality(persist=false){qualityButton.textContent='FX: '+labels[quality];qualityButton.setAttribute('aria-label','Cinematic quality: '+labels[quality]+'. Activate to change.');layer.dataset.quality=quality;if(persist)try{root.localStorage.setItem('tc_cinematic_quality',quality);}catch{}}
  qualityButton.addEventListener('click',()=>{quality=engine.modes[(engine.modes.indexOf(quality)+1)%engine.modes.length];setQuality(true);previous=-Infinity;});
  layer.querySelector('.jump-message').append(qualityButton);setQuality();
  let sensitivity=1;try{const saved=Number(root.localStorage.getItem('tc_cinematic_sensitivity'));if(worlds?.levels.includes(saved))sensitivity=saved;}catch{}
  const gainButton=d.createElement('button');gainButton.type='button';gainButton.id='cinematicGain';gainButton.hidden=true;gainButton.className='cinematic-quality';
  function setGain(persist=false){gainButton.textContent='Gain: '+sensitivity+'×';gainButton.setAttribute('aria-label','Visual sensitivity '+sensitivity+' times. Activate to change.');if(persist)try{root.localStorage.setItem('tc_cinematic_sensitivity',String(sensitivity));}catch{}}
  gainButton.addEventListener('click',()=>{sensitivity=worlds.levels[(worlds.levels.indexOf(sensitivity)+1)%worlds.levels.length];setGain(true);previous=-Infinity;});
  layer.querySelector('.jump-message').append(gainButton);setGain();
  let budget=engine?.profile(quality,root.innerWidth,reduce.matches);
  let phase='idle',id=null,raf=0,epoch=0,previous=0,progress=0,w=0,h=0,bins=null,wave=null,energy=0;
  const stars=Array.from({length:144},(_,i)=>({angle:i*2.399963,depth:(i*37%101)/101,speed:.16+(i%7)*.023}));
  const color=()=>metadata(id)?.color||'#88e8ff';
  const clear=()=>{if(raf)root.cancelAnimationFrame(raf);raf=0;};
  let inView=true,asleep=false;
  function canDraw(){return !layer.hidden&&!d.hidden&&inView&&!d.getElementById('travelerPassport')?.open;}
  function sleep(){clear();if(!asleep){asleep=true;layer.classList.add('cinematic-suspended');}}
  function wake(){if(!canDraw()){sleep();return;}if(asleep){asleep=false;layer.classList.remove('cinematic-suspended');previous=-Infinity;}if(reduce.matches){draw(root.performance.now());}else if(!raf)raf=root.requestAnimationFrame(draw);}
  if(root.IntersectionObserver)new root.IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(!inView)sleep();else if(!layer.hidden)wake();}).observe(viz);
  function size(){const r=layer.getBoundingClientRect(),ratio=Math.min(root.devicePixelRatio||1,budget?.ratio||1.5,(budget?.width||1000)/Math.max(r.width,1),(budget?.height||600)/Math.max(r.height,1));w=Math.max(1,Math.round(r.width*ratio));h=Math.max(1,Math.round(r.height*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}}
  function draw(now){
   raf=0;if(phase==='idle'||!ctx)return;if(!canDraw()){sleep();return;}
   const bounds=layer.getBoundingClientRect();if(bounds.bottom<=0||bounds.top>=root.innerHeight||bounds.right<=0||bounds.left>=root.innerWidth){sleep();return;}
   budget=engine?.profile(quality,root.innerWidth,reduce.matches);
   if(now-previous<(budget?.interval||32)){if(!reduce.matches)raf=root.requestAnimationFrame(draw);return;}previous=now;
   size();ctx.clearRect(0,0,w,h);
   const a=feed.analyser;if(a&&!feed.audio.paused){if(!bins||bins.length!==a.frequencyBinCount)bins=new Uint8Array(a.frequencyBinCount);a.getByteFrequencyData(bins);let sum=0,n=Math.min(24,bins.length);for(let i=1;i<n;i++)sum+=bins[i];energy=sum/(Math.max(1,n-1)*255);}else energy=0;
   energy=worlds?worlds.gain(energy,sensitivity):energy;
   const t=reduce.matches?0:(now-epoch)/1000,cx=w*.5,cy=h*.48,scale=Math.min(w,h),tint=color();
   ctx.lineCap='round';
   if(phase==='charge'||phase==='breach'){
    if(engine&&budget)engine.tunnel(ctx,w,h,t,energy,progress,phase,budget,stars);
   }else if(phase==='arrived'){
    if(engine&&budget)engine.atmosphere(ctx,id,w,h,t,energy,stars,budget);
    // Existing scene selector remains meaningful inside the destination.
    const mode=viz.dataset.scene;
    ctx.strokeStyle=tint;ctx.globalAlpha=.82;ctx.lineWidth=Math.max(1,w/500);
    if(mode==='waveform'){
     if(a){if(!wave||wave.length!==a.fftSize)wave=new Uint8Array(a.fftSize);a.getByteTimeDomainData(wave);}
     ctx.beginPath();for(let i=0;i<128;i++){const sample=feed.audio.paused||!wave?0:Math.max(-1,Math.min(1,(wave[Math.floor(i*(wave.length-1)/127)]-128)/128*sensitivity));const x=w*(.035+.93*i/127),y=h*.32+sample*h*.15;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
    }else if(mode==='flux'){
     const radius=scale*(.105+energy*.07),x=w*.5,y=h*.30;
     ctx.globalAlpha=.55+energy*.35;ctx.beginPath();ctx.arc(x,y,radius*1.16,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(x,y-radius);ctx.lineTo(x-radius*.87,y+radius*.5);ctx.lineTo(x+radius*.87,y+radius*.5);ctx.closePath();ctx.stroke();
     ctx.beginPath();ctx.moveTo(x+radius*.1,y-radius*.7);ctx.lineTo(x-radius*.23,y+radius*.02);ctx.lineTo(x+radius*.16,y-radius*.1);ctx.lineTo(x-radius*.07,y+radius*.64);ctx.stroke();
    }else{
     ctx.beginPath();const count=56;for(let i=0;i<count;i++){const v=feed.audio.paused||!bins?0:bins[Math.min(bins.length-1,Math.floor(Math.pow(i/(count-1),2)*bins.length*.35))]/255;const x=w*(.035+.93*i/(count-1)),y=h*.93-(worlds?worlds.gain(v,sensitivity):v)*h*.12;ctx.moveTo(x,h*.93);ctx.lineTo(x,y);}ctx.stroke();
    }
    for(let i=0;i<26;i++){const s=stars[i],x=((s.depth+t*.012)%1)*w,y=(Math.sin(s.angle)*.37+.5)*h;ctx.globalAlpha=.16+energy*.25;ctx.fillStyle=tint;ctx.beginPath();ctx.arc(x,y,1.1+energy,0,Math.PI*2);ctx.fill();}
   }
   ctx.globalAlpha=1;if(!reduce.matches)raf=root.requestAnimationFrame(draw);
  }
  function update(stage,destination,amount){
   progress=amount||0;
   if(stage===phase&&destination===id){if(!layer.hidden&&stage!=='idle'){wake();if(stage==='arrived'&&root.performance.now()-epoch>=850&&layer.querySelector('#jumpStatus').textContent!=='DESTINATION LOCATED')layer.querySelector('#jumpStatus').textContent='DESTINATION LOCATED';}return;}
   clear();const was=phase;phase=stage;id=destination;epoch=root.performance.now();previous=-Infinity;
   hud.hidden=stage!=='arrived';qualityButton.hidden=stage!=='arrived';gainButton.hidden=stage!=='arrived';world?.update(stage,id);background.style.backgroundImage=metadata(id)?'url("./images/timelines/'+id+'.svg")':'none';
   layer.style.setProperty('--era-accent',color());
   if(stage==='arrived')layer.querySelector('#jumpStatus').textContent='DESTINATION RECEIVED';
   if(metadata(id)){const m=metadata(id);hud.children[0].textContent=m.name;hud.children[1].textContent=m.hash;hud.children[2].textContent=m.condition;}
   if(was==='arrived'&&stage==='idle'&&!reduce.matches){viz.classList.remove('cinematic-return');void viz.offsetWidth;viz.classList.add('cinematic-return');}
   if(stage==='idle'||stage==='sync'){sleep();canvas.width=1;canvas.height=1;w=h=1;return;}
   wake();
  }
  d.addEventListener('visibilitychange',()=>{if(d.hidden)sleep();else if(!layer.hidden)wake();});
  reduce.addEventListener?.('change',()=>{clear();previous=-Infinity;if(!layer.hidden)wake();});
  viz.addEventListener('animationend',e=>{if(e.animationName==='cinematic-return')viz.classList.remove('cinematic-return');});
  return {update};
 }
 return {metadata,mount};
});
