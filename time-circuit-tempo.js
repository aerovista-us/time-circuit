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
  function pitchProperty(audio){return ['preservesPitch','webkitPreservesPitch','mozPreservesPitch'].find(k=>k in audio)||null;}
  function createController({audio,profiles,document}){
    const $=id=>document.getElementById(id), nodes={
      panel:$('tempoCircuit'), clock:$('tempoBpm'), dial:$('tempoDial'), input:$('tempoTarget'), reset:$('tempoReset'),
      minus:$('tempoMinus'),plus:$('tempoPlus'),eightyEight:$('tempo88'),rate:$('tempoRate'),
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
    function render(){
      const s=snapshot(),bounds=limits(s.sourceBpm),bpm=s.effectiveBpm;
      const value=target??(positive(bpm)?Math.round(bpm):bounds.min);
      if(nodes.clock)nodes.clock.textContent=formatBpm(bpm);
      if(nodes.dest)nodes.dest.textContent=formatBpm(bpm);
      if(nodes.badge)nodes.badge.textContent=positive(bpm)?'≈ '+formatBpm(bpm)+' BPM':'BPM unavailable';
      if(nodes.rate)nodes.rate.textContent=s.playbackRate.toFixed(2)+'×';
      if(nodes.source)nodes.source.textContent=positive(s.sourceBpm)?'Source ≈ '+formatBpm(s.sourceBpm)+' BPM':'Source tempo unavailable';
      if(nodes.state)nodes.state.textContent=!pitch?'Pitch-safe tempo control unavailable in this browser':!positive(s.sourceBpm)?'Tempo estimate unavailable':s.limited?'Target outside pitch-safe speed range':target===null?'Native tempo · pitch preserved':'Target '+target+' BPM · pitch preserved';
      for(const el of [nodes.dial,nodes.input,nodes.minus,nodes.plus,nodes.eightyEight,nodes.reset])if(el)el.disabled=!pitch||!positive(s.sourceBpm);
      if(nodes.dial){nodes.dial.min=String(bounds.min);nodes.dial.max=String(bounds.max);nodes.dial.value=String(clamp(value,bounds.min,bounds.max));nodes.dial.setAttribute('aria-valuetext',nodes.dial.value+' BPM');}
      if(nodes.input&&!editing){nodes.input.min=String(bounds.min);nodes.input.max=String(bounds.max);nodes.input.value=positive(s.sourceBpm)?String(value):'';}
      if(nodes.eightyEight)nodes.eightyEight.disabled=!pitch||!positive(s.sourceBpm)||88<bounds.min||88>bounds.max;
      if(nodes.knob){const pos=clamp((value-bounds.min)/Math.max(1,bounds.max-bounds.min),0,1);nodes.knob.style.setProperty('--tempo-angle',(-135+pos*270)+'deg');}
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
      const b=limits(base);target=clamp(Math.round(n),b.min,b.max);return apply();
    }
    function reset(){target=null;return apply();}
    function setTrack(next){
      track=next;const key=String(next?.src||'').replace(/^\.\//,'');profile=profiles?.[key]||null;
      target=null;editing=false;try{audio.defaultPlaybackRate=1;}catch{}return apply();
    }
    nodes.dial?.addEventListener('input',e=>setTarget(e.target.value));
    // Drag the rotary knob vertically or horizontally for coarse adjustment;
    // the adjacent native slider and numeric input offer keyboard equivalents.
    if(nodes.knob){
      let drag=null;
      nodes.knob.addEventListener('pointerdown',e=>{
        if(e.button!==0||!pitch||!positive(nativeBpm()))return;
        e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,value:target??Math.round(snapshot().effectiveBpm)};
        nodes.knob.setPointerCapture(e.pointerId);
      });
      nodes.knob.addEventListener('pointermove',e=>{
        if(!drag||drag.id!==e.pointerId)return;
        setTarget(drag.value+Math.round((e.clientX-drag.x+drag.y-e.clientY)/2));
      });
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])nodes.knob.addEventListener(ev,()=>{drag=null;});
    }
    nodes.input?.addEventListener('focus',()=>{editing=true;});
    nodes.input?.addEventListener('change',e=>{editing=false;setTarget(e.target.value);});
    nodes.input?.addEventListener('blur',()=>{editing=false;render();});
    nodes.input?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nodes.input.blur();}});
    nodes.minus?.addEventListener('click',()=>setTarget((target??Math.round(snapshot().effectiveBpm||0))-1));
    nodes.plus?.addEventListener('click',()=>setTarget((target??Math.round(snapshot().effectiveBpm||0))+1));
    nodes.eightyEight?.addEventListener('click',()=>setTarget(88));
    nodes.reset?.addEventListener('click',reset);
    for(const ev of ['timeupdate','seeking','seeked','loadedmetadata','play','pause','ended','ratechange'])audio.addEventListener(ev,()=>{if(!applying)apply();});
    render();
    return Object.freeze({setTrack,setTarget,reset,get state(){return lastState||snapshot();}});
  }
  return {MIN_RATE,MAX_RATE,baseAt,rateFor,effectiveBpm,limits,formatBpm,pitchProperty,createController};
});
