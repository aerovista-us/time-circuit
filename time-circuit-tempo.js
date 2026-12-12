/* Tempo Circuit — source tempo estimate × media playback rate; never signal energy. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TimeCircuitTempo=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const MIN_RATE=.45,MAX_RATE=2;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const positive=n=>Number.isFinite(n)&&n>0;
  function baseAt(profile,seconds){
    if(!profile||!positive(profile.referenceBpm))return null;
    const ref=profile.referenceBpm;
    const points=(profile.segments||[]).filter(p=>positive(p[1])&&p[2]>=.18&&
      (profile.variable||Math.abs(p[1]/ref-1)<.065));
    if(!points.length)return ref;
    const t=Number.isFinite(seconds)?seconds:0;
    if(t<=points[0][0])return points[0][1];
    if(t>=points[points.length-1][0])return points[points.length-1][1];
    let i=1;while(points[i][0]<t)i++;
    const a=points[i-1],b=points[i],mix=(t-a[0])/(b[0]-a[0]);
    return a[1]+(b[1]-a[1])*mix;
  }
  function rateFor(base,target){return positive(base)&&positive(target)?clamp(target/base,MIN_RATE,MAX_RATE):1;}
  function effectiveBpm(base,rate){return positive(base)&&positive(rate)?base*rate:null;}
  function limits(base){return positive(base)?{min:Math.ceil(base*MIN_RATE),max:Math.floor(base*MAX_RATE)}:{min:1,max:240};}
  function formatBpm(bpm){return positive(bpm)?bpm.toFixed(1).replace(/\.0$/,''):'—';}
  function valueToAngle(value,bounds){return -135+270*clamp((value-bounds.min)/Math.max(1,bounds.max-bounds.min),0,1);}
  function angleToValue(angle,bounds){return Math.round(bounds.min+(clamp(angle,-135,135)+135)/270*(bounds.max-bounds.min));}
  function pointerAngle(x,y,rect){return Math.atan2(x-(rect.left+rect.width/2),-(y-(rect.top+rect.height/2)))*180/Math.PI;}
  function pitchProperty(audio){return ['preservesPitch','webkitPreservesPitch','mozPreservesPitch'].find(k=>k in audio)||null;}
  function createController({audio,profiles,document}){
    const $=id=>document.getElementById(id), nodes={
      panel:$('tempoCircuit'), clock:$('tempoBpm'), dial:$('tempoDial'), input:$('tempoTarget'), reset:$('tempoReset'),
      rate:$('tempoRate'),ticks:$('tempoTicks'),dialValue:$('tempoDialValue'),minLabel:$('tempoMinLabel'),maxLabel:$('tempoMaxLabel'),
      source:$('tempoSource'),state:$('tempoState'),dest:$('dest'),badge:$('badgeBpm'),knob:$('tempoKnob')
    };
    const pitch=pitchProperty(audio);
    let profile=null,track=null,target=null,applying=false,editing=false,lastState=null;
    function nativeBpm(){return baseAt(profile,audio.currentTime);}
    function snapshot(){
      const source=nativeBpm(),rate=Number(audio.playbackRate)||1,actual=effectiveBpm(source,rate);
      return Object.freeze({sourceBpm:source,effectiveBpm:actual,targetBpm:target,playbackRate:rate,
        pitchPreserved:!!pitch&&audio[pitch]===true,limited:target!==null&&positive(source)&&Math.abs(target-actual)>.55,
        playing:!audio.paused&&!audio.ended,track:track?.number||null,estimated:true});
    }
    if(nodes.ticks&&document.createElementNS){
      for(let i=0;i<=30;i++){
        const line=document.createElementNS('http://www.w3.org/2000/svg','line');
        const major=i%5===0;line.setAttribute('x1','90');line.setAttribute('x2','90');line.setAttribute('y1',major?'8':'10');line.setAttribute('y2',major?'20':'16');line.setAttribute('transform','rotate('+(-135+i*9)+' 90 90)');line.setAttribute('class',major?'dial-tick major':'dial-tick');nodes.ticks.appendChild(line);
      }
    }
    function render(){
      const s=snapshot(),bounds=limits(s.sourceBpm),bpm=s.effectiveBpm;
      const value=target??(positive(bpm)?Math.round(bpm):bounds.min);
      if(nodes.clock)nodes.clock.textContent=formatBpm(bpm);
      if(nodes.dest)nodes.dest.textContent=formatBpm(bpm);
      if(nodes.badge)nodes.badge.textContent=positive(bpm)?'≈ '+formatBpm(bpm)+' BPM':'BPM unavailable';
      if(nodes.rate)nodes.rate.textContent=s.playbackRate.toFixed(2)+'×';
      if(nodes.source)nodes.source.textContent=positive(s.sourceBpm)?'Source ≈ '+formatBpm(s.sourceBpm)+' BPM':'Source tempo unavailable';
      if(nodes.state)nodes.state.textContent=!pitch?'Pitch-safe tempo control unavailable in this browser':!positive(s.sourceBpm)?'Tempo estimate unavailable':s.limited?'Target outside pitch-safe speed range':target===null?'Native tempo · pitch preserved':'Target '+target+' BPM · pitch preserved';
      for(const el of [nodes.dial,nodes.input,nodes.reset])if(el)el.disabled=!pitch||!positive(s.sourceBpm);
      if(nodes.dial){nodes.dial.min=String(bounds.min);nodes.dial.max=String(bounds.max);nodes.dial.value=String(clamp(value,bounds.min,bounds.max));nodes.dial.setAttribute('aria-valuetext',nodes.dial.value+' BPM');}
      if(nodes.input&&!editing){nodes.input.min=String(bounds.min);nodes.input.max=String(bounds.max);nodes.input.value=positive(s.sourceBpm)?String(value):'';}
      if(nodes.knob){
        const enabled=!!pitch&&positive(s.sourceBpm),dialValue=clamp(value,bounds.min,bounds.max);
        nodes.knob.style.setProperty('--tempo-angle',valueToAngle(dialValue,bounds)+'deg');
        nodes.knob.setAttribute('aria-disabled',String(!enabled));
        nodes.knob.setAttribute('aria-valuemin',String(bounds.min));nodes.knob.setAttribute('aria-valuemax',String(bounds.max));
        nodes.knob.setAttribute('aria-valuenow',String(dialValue));nodes.knob.setAttribute('aria-valuetext',enabled?String(dialValue)+' BPM':'Tempo unavailable');
        if(nodes.dialValue)nodes.dialValue.textContent=positive(s.sourceBpm)?String(value):'—';
        if(nodes.minLabel)nodes.minLabel.textContent=positive(s.sourceBpm)?String(bounds.min):'—';
        if(nodes.maxLabel)nodes.maxLabel.textContent=positive(s.sourceBpm)?String(bounds.max):'—';
      }
      if(nodes.panel){nodes.panel.dataset.tempoMode=target===null?'native':'target';nodes.panel.dataset.tempoLimited=String(s.limited);}
      lastState=s;
      return s;
    }
    function apply(){
      if(applying)return;
      applying=true;
      try{
        if(pitch)audio[pitch]=true;
        const wanted=pitch&&target!==null?rateFor(nativeBpm(),target):1;
        if(Math.abs(audio.playbackRate-wanted)>.001)audio.playbackRate=wanted;
      }catch{target=null;try{audio.playbackRate=1;}catch{}}
      finally{applying=false;}
      return render();
    }
    function setTarget(value){
      const n=Number(value),base=nativeBpm();if(!pitch||!positive(base)||!positive(n))return render();
      const b=limits(base),previous=target;target=clamp(Math.round(n),b.min,b.max);const result=apply();if(previous!==target)document.dispatchEvent?.(new Event('tc-tempochange'));return result;
    }
    function reset(){const previous=target;target=null;const result=apply();if(previous!==null)document.dispatchEvent?.(new Event('tc-tempochange'));return result;}
    function setTrack(next){
      track=next;const key=String(next?.src||'').replace(/^\.\//,'');profile=profiles?.[key]||null;
      target=null;editing=false;try{audio.defaultPlaybackRate=1;}catch{}return apply();
    }
    nodes.dial?.addEventListener('input',e=>setTarget(e.target.value));
    // True 270-degree rotary sweep; keyboard and exact input remain available.
    if(nodes.knob){
      let drag=null;
      const enabled=()=>!!pitch&&positive(nativeBpm());
      const currentValue=()=>target??Math.round(snapshot().effectiveBpm||0);
      function turn(e,initial=false){
        const angle=pointerAngle(e.clientX,e.clientY,nodes.knob.getBoundingClientRect());
        // In the lower dead zone, retain the nearest endpoint rather than wrapping.
        if(Math.abs(angle)>135&&!initial){setTarget(drag.last<0?limits(nativeBpm()).min:limits(nativeBpm()).max);return;}
        drag.last=clamp(angle,-135,135);
        setTarget(angleToValue(drag.last,limits(nativeBpm())));
      }
      nodes.knob.addEventListener('pointerdown',e=>{
        if(e.button!==0||!enabled())return;
        const r=nodes.knob.getBoundingClientRect(),distance=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
        if(distance<r.width*.14)return;
        e.preventDefault();nodes.knob.focus({preventScroll:true});drag={id:e.pointerId,last:valueToAngle(currentValue(),limits(nativeBpm()))};
        nodes.knob.setPointerCapture(e.pointerId);turn(e,true);
      });
      nodes.knob.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId)turn(e);});
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])nodes.knob.addEventListener(ev,()=>{drag=null;});
      nodes.knob.addEventListener('keydown',e=>{
        if(!enabled())return;
        const step=e.shiftKey?5:1,base=nativeBpm(),bounds=limits(base);
        let value=currentValue();
        if(['ArrowUp','ArrowRight'].includes(e.key))value+=step;
        else if(['ArrowDown','ArrowLeft'].includes(e.key))value-=step;
        else if(e.key==='Home')value=bounds.min;else if(e.key==='End')value=bounds.max;else if(e.key==='PageUp')value+=10;else if(e.key==='PageDown')value-=10;else return;
        e.preventDefault();setTarget(value);
      });
      nodes.knob.addEventListener('wheel',e=>{
        if(!enabled()||document.activeElement!==nodes.knob||!e.deltaY)return;
        e.preventDefault();setTarget(currentValue()+(e.deltaY<0?1:-1)*(e.shiftKey?5:1));
      },{passive:false});
    }
    nodes.input?.addEventListener('focus',()=>{editing=true;});
    nodes.input?.addEventListener('change',e=>{editing=false;setTarget(e.target.value);});
    nodes.input?.addEventListener('blur',()=>{editing=false;render();});
    nodes.input?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nodes.input.blur();}});
    nodes.reset?.addEventListener('click',reset);
    for(const ev of ['timeupdate','seeking','seeked','loadedmetadata','play','pause','ended','ratechange'])audio.addEventListener(ev,()=>{if(!applying)apply();});
    render();
    return Object.freeze({setTrack,setTarget,reset,get state(){return lastState||snapshot();}});
  }
  return {MIN_RATE,MAX_RATE,baseAt,rateFor,effectiveBpm,limits,formatBpm,valueToAngle,angleToValue,pointerAngle,pitchProperty,createController};
});
