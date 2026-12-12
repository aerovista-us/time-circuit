(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else api.mount(root);
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const TARGET=88, BEAT=60/TARGET, COOLDOWN=30000;
  function createJourney(){
    let phase='idle',beats=0,last=null,armed=true,cooldownUntil=0;
    const state=()=>({phase,beats,armed,cooldownUntil});
    function interrupt(){if(phase!=='arrived'){phase='idle';beats=0;last=null;}return state();}
    function exit(now){if(phase==='arrived'){armed=false;cooldownUntil=now+COOLDOWN;}phase='idle';beats=0;last=null;return state();}
    function step(s){
      if(phase==='arrived')return state();
      if(s.target!==TARGET){armed=true;return interrupt();}
      const valid=s.eligible&&s.pitch&&Number.isFinite(s.effective)&&Math.abs(s.effective-TARGET)<=.25&&Number.isFinite(s.rate)&&s.rate>=.45&&s.rate<=2&&Number.isFinite(s.media)&&Number.isFinite(s.now)&&s.track;
      if(!valid||!armed||s.now<cooldownUntil)return interrupt();
      if(!last||last.track!==s.track){interrupt();last=s;phase='sync';return state();}
      const wall=(s.now-last.now)/1000,media=s.media-last.media;
      if(wall<=0||wall>.5||media<=0||media>wall*Math.max(s.rate,last.rate)+.18){interrupt();last=s;phase='sync';return state();}
      beats+=Math.min(wall,media/s.rate)/BEAT;
      last=s;
      phase=beats>=16?'arrived':beats>=12?'breach':beats>=8?'charge':'sync';
      if(phase==='arrived'){armed=false;last=null;}
      return state();
    }
    return {step,interrupt,exit,state};
  }
  function mount(root){
    const d=root.document,feed=root.TimeCircuitFeed,viz=d?.getElementById('viz');
    if(!feed||!viz)return;
    const audio=feed.audio,machine=createJourney(),layer=d.createElement('div');
    let selector=root.TimeCircuitDestinations?.createSelector(Math.random,root.TimeCircuitPassport?.record());
    layer.id='circuitTransition';layer.hidden=true;layer.className='circuit-transition';
    // Original vector scenery, no external media and no additional audio.
    layer.innerHTML='<svg class="transition-art" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="jumpSky" x2="0" y2="1"><stop stop-color="#080c26"/><stop offset=".67" stop-color="#552051"/><stop offset="1" stop-color="#f1846b"/></linearGradient><linearGradient id="jumpSun" x2="0" y2="1"><stop stop-color="#ffd88d"/><stop offset="1" stop-color="#f75b91"/></linearGradient><radialGradient id="jumpTunnel"><stop stop-color="#8ce6f1"/><stop offset=".14" stop-color="#3a4177"/><stop offset=".55" stop-color="#251738"/><stop offset="1" stop-color="#08091b"/></radialGradient></defs><g class="jump-charge"><circle cx="500" cy="190" r="105" fill="none" stroke="#89eaff" stroke-width="2" stroke-dasharray="12 9"/><path d="M500 77 L376 275 H624Z M352 93 L430 147 L402 166 L462 204 M652 95 L586 145 L611 164 L547 216" fill="none" stroke="#9ad8ff" stroke-width="4" stroke-linejoin="round"/></g><g class="jump-tunnel"><rect width="1000" height="420" fill="url(#jumpTunnel)"/><g class="jump-rings" fill="none" stroke-width="3"></g></g><g class="jump-arrival"><rect width="1000" height="420" fill="url(#jumpSky)"/><circle cx="500" cy="164" r="112" fill="url(#jumpSun)"/><g stroke="#4c2454" stroke-width="5"><path d="M388 173 H612 M388 190 H612 M388 209 H612 M388 230 H612 M388 251 H612"/></g><g class="jump-buildings" fill="#111329" stroke="#b65ab7" stroke-width="1.3"></g><path d="M0 282 H1000 V420 H0Z" fill="#0c1026"/><g class="jump-grid" stroke="#a44db1" stroke-width="1.7" opacity=".65"></g><path d="M465 282 L200 420 H800 L535 282Z" fill="#171a31" stroke="#66d9ef" stroke-width="2"/><path class="jump-lane" d="M500 286 V420" stroke="#ffcfa3" stroke-width="3" stroke-dasharray="12 15"/><g class="jump-eq" stroke="#88e7ec" stroke-width="3"></g></g></svg><div class="jump-message"><span id="jumpStatus" role="status" aria-live="polite"></span><strong id="jumpTitle"></strong><span id="jumpSubtitle"></span><button type="button" id="jumpReturn" hidden>Return to circuit</button></div>';
    viz.appendChild(layer);
    const cinematic=root.TimeCircuitCinematic?.mount(root,layer,viz,feed);
    const era=layer.querySelector('.jump-arrival').cloneNode(false);era.setAttribute('class','jump-arrival era-arrival');layer.querySelector('.transition-art').appendChild(era);
    const svgNS='http://www.w3.org/2000/svg';
    function element(tag,attrs,parent){const el=d.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));parent.appendChild(el);return el;}
    for(let i=0;i<13;i++)element('ellipse',{cx:500,cy:190,rx:20+i*46,ry:9+i*22,stroke:i%2?'#e276cc':'#77d5ff',opacity:.8-i*.043},layer.querySelector('.jump-rings'));
    for(let i=0;i<28;i++){const h=26+(i*53%94);element('rect',{x:i*37-10,y:282-h,width:29+(i%3)*3,height:h},layer.querySelector('.jump-buildings'));}
    for(let i=0;i<17;i++)element('path',{d:'M500 282 L'+(i*90-220)+' 420'},layer.querySelector('.jump-grid'));
    for(let i=0;i<7;i++)element('path',{d:'M0 '+(282+i*i*3.8)+' H1000'},layer.querySelector('.jump-grid'));
    for(let i=0;i<24;i++)element('path',{d:'M'+(30+i*15)+' 395 v-'+(5+i%5*7)},layer.querySelector('.jump-eq'));
    const status=layer.querySelector('#jumpStatus'),title=layer.querySelector('#jumpTitle'),subtitle=layer.querySelector('#jumpSubtitle'),back=layer.querySelector('#jumpReturn');
    let rendered='idle',wasBuffering=false;
    function render(s){
      const show=['charge','breach','arrived'].includes(s.phase);
      if(s.phase!==rendered){
        const focusReturn=layer.contains(d.activeElement);
        rendered=s.phase;layer.hidden=!show;layer.dataset.stage=s.phase;viz.classList.toggle('transition-arrived',s.phase==='arrived');
        back.hidden=s.phase!=='arrived';
        if(s.phase==='charge'){status.textContent='FLUX SYNCHRONIZING';title.textContent='Circuit charging';subtitle.textContent='Temporal resonance detected';}
        else if(s.phase==='breach'){status.textContent='TEMPORAL BREACH';title.textContent='Crossing the circuit';subtitle.textContent='Destination recalculating…';}
        else if(s.phase==='arrived'){
          const destination=selector?.next()||{id:'1985',title:'1985',subtitle:'The Original Signal'};
          layer.dataset.destination=destination.id;
          root.TimeCircuitPassport?.arrive(destination.id);
          era.innerHTML=destination.id==='1985'?'':root.TimeCircuitDestinations.scenery(destination.id);
          status.textContent='DESTINATION LOCATED';title.textContent=destination.title;subtitle.textContent=destination.subtitle;
        }
        else{delete layer.dataset.destination;era.innerHTML='';status.textContent='';title.textContent='';subtitle.textContent='';if(focusReturn)d.getElementById('vizScene')?.focus({preventScroll:true});}
      }
      const progress=Math.min(1,Math.max(0,(s.beats-8)/8));
      if(show)layer.style.setProperty('--jump-charge',String(progress));
      cinematic?.update(s.phase,layer.dataset.destination,progress);
    }
    function visible(){
      const r=viz.getBoundingClientRect();
      const w=Math.max(0,Math.min(r.right,root.innerWidth)-Math.max(r.left,0));
      const h=Math.max(0,Math.min(r.bottom,root.innerHeight)-Math.max(r.top,0));
      return r.width>0&&r.height>0&&w*h>=r.width*r.height*.3;
    }
    function eligible(){
      return !d.hidden&&!d.getElementById('travelerPassport')?.open&&d.getElementById('view-listen')?.classList.contains('active')&&visible()&&!audio.paused&&!audio.ended&&!audio.seeking&&!wasBuffering&&audio.readyState>=3&&['trackDrawer','cartDrawer'].every(id=>d.getElementById(id)?.getAttribute('aria-hidden')!=='false');
    }
    function tick(){
      const t=feed.tempo||{};
      render(machine.step({now:root.performance.now(),media:audio.currentTime,rate:audio.playbackRate,track:t.track,target:t.targetBpm,effective:t.effectiveBpm,pitch:t.pitchPreserved&&!t.limited,eligible:eligible()}));
    }
    const interrupt=()=>render(machine.interrupt());
    const exit=()=>render(machine.exit(root.performance.now()));
    for(const ev of ['pause','ended','seeking','emptied','error'])audio.addEventListener(ev,interrupt);
    audio.addEventListener('waiting',()=>{wasBuffering=true;interrupt();});
    audio.addEventListener('stalled',()=>{if(audio.readyState<3){wasBuffering=true;interrupt();}});
    for(const ev of ['playing','canplay','seeked'])audio.addEventListener(ev,()=>{wasBuffering=false;});
    d.addEventListener('visibilitychange',interrupt);
    for(const ev of ['tc-travelerclear','tc-travelersync'])d.addEventListener(ev,()=>{exit();selector=root.TimeCircuitDestinations?.createSelector(Math.random,root.TimeCircuitPassport?.record());});
    d.addEventListener('tc-trackchange',()=>{wasBuffering=false;exit();});
    d.addEventListener('tc-viewchange',exit);
    d.addEventListener('input',e=>{if(['tempoDial','tempoTarget'].includes(e.target.id)&&e.target.value!=='88')interrupt();});
    d.addEventListener('tc-tempochange',()=>{if(feed.tempo?.targetBpm!==TARGET){interrupt();tick();}});
    if(root.MutationObserver)for(const id of ['trackDrawer','cartDrawer']){const drawer=d.getElementById(id);if(drawer)new root.MutationObserver(()=>{if(drawer.getAttribute('aria-hidden')==='false')interrupt();}).observe(drawer,{attributes:true,attributeFilter:['aria-hidden']});}
    back.addEventListener('click',exit);
    root.setInterval(tick,100);
  }
  return {createJourney,mount,TARGET,BEAT,COOLDOWN};
});
