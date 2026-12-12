(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TimeCircuitOrigin=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const fragments=Object.freeze([
  Object.freeze({id:'TC-X02',label:'1955',text:'THE CIRCUIT'}),
  Object.freeze({id:'TC-X01',label:'1985',text:'WAS'}),
  Object.freeze({id:'TC-X03',label:'2015',text:'BUILT'}),
  Object.freeze({id:'TC-X04',label:'3026',text:'TO FIND'}),
  Object.freeze({id:'TC-X00',label:'Undated',text:'YOU'})
 ]);
 const eras=['1985','1955','2015','3026','lost'];
 function eligible(record){return !!record&&Array.isArray(record.visited)&&eras.every(x=>record.visited.includes(x));}
 function decode(record,order){return eligible(record)&&Array.isArray(order)&&order.length===fragments.length&&fragments.every((f,i)=>order[i]===f.id);}
 function mount(root,dialog,complete){
  const d=root.document,section=d.createElement('section');section.className='origin-chapter';section.hidden=true;
  section.innerHTML='<h3>Unresolved signal</h3><p id="originClue">Recovered fragments carry a timestamp. Read the oldest signal first, and the signal without a date last.</p><div id="originFragments" role="group" aria-label="Arrange recovered fragments"></div><ol id="originSequence" aria-label="Selected fragment sequence"></ol><div class="origin-actions"><button type="button" id="originReset">Reset sequence</button><button type="button" id="originDecode" disabled>Decode signal</button></div><p id="originStatus" role="status" aria-live="polite"></p><button type="button" id="originFollow" hidden>Follow the signal</button><article id="originEncounter" hidden><div class="origin-scene"><svg viewBox="0 0 480 240" role="img" aria-label="A luminous temporal portal and suspended clock at the Origin"><defs><radialGradient id="originGlow"><stop stop-color="#89eee0"/><stop offset=".2" stop-color="#304e5a"/><stop offset="1" stop-color="#080d1b"/></radialGradient></defs><rect width="480" height="240" fill="url(#originGlow)"/><g class="origin-orbit" fill="none" stroke="#9ce5d9" opacity=".75"><ellipse cx="240" cy="120" rx="172" ry="64" transform="rotate(22 240 120)"/><ellipse cx="240" cy="120" rx="172" ry="64" transform="rotate(-22 240 120)"/><circle cx="240" cy="120" r="91" stroke-dasharray="3 9"/></g><circle cx="240" cy="120" r="54" fill="#0b1824" stroke="#e8c78c" stroke-width="2"/><path d="M240 76V120 M240 120V92" fill="none" stroke="#f1d7a5" stroke-width="3"/><circle cx="240" cy="120" r="4" fill="#f1d7a5"/><text x="240" y="190" text-anchor="middle" fill="#ccf6ed" font-size="18" font-family="monospace">00:00</text></svg><img class="origin-operator" src="./images/timelines/worlds/byte.svg" alt="Illustrated holographic portrait of Byte, the fictional circuit operator" loading="lazy"></div><p class="origin-kicker">00:00 / THE ORIGIN</p><h4 id="originTitle" tabindex="-1">Operator B</h4><p class="origin-message">My name is Byte. I was the voice behind the receiver.\n\nI sent a signal through every era, hoping someone would hear it. You did.\n\nThe circuit was not built to escape time. It was built to find a listener who would follow the signal all the way home.\n\nYou are that listener.\n\n— Byte</p><button type="button" id="originComplete">Acknowledge transmission</button><button type="button" id="originBack">Return to archive</button></article>';
  dialog.querySelector('#passportStorage').before(section);
  const $=id=>section.querySelector('#'+id);
  const parts=$('originFragments'),sequence=$('originSequence'),status=$('originStatus'),follow=$('originFollow'),encounter=$('originEncounter');
  let record=null,order=[],solved=false,identity=null;
  // Fixed scrambled presentation; chronological order is inferred from the recovered timestamps.
  for(const i of [2,0,4,1,3]){
   const f=fragments[i],b=d.createElement('button');b.type='button';b.dataset.fragment=f.id;b.textContent=f.label+' / '+f.text;b.addEventListener('click',()=>{if(!eligible(record)||solved||order.includes(f.id))return;order.push(f.id);status.textContent='';renderOrder();});parts.append(b);
  }
  function renderOrder(){
   sequence.replaceChildren(...order.map(id=>{const li=d.createElement('li');li.textContent=fragments.find(f=>f.id===id).text;return li;}));
   for(const b of parts.children)b.disabled=solved||order.includes(b.dataset.fragment);
   $('originDecode').disabled=solved||order.length!==5;$('originReset').disabled=solved;
  }
  function reset(){order=[];solved=false;status.textContent='';follow.hidden=true;encounter.hidden=true;renderOrder();}
  function refresh(next){
   if(record?.originComplete&&!next?.originComplete)reset();
   const valid=eligible(next);const key=valid?next.id:null;
   if(key!==identity||!valid){reset();identity=key;}
   record=valid?next:null;section.hidden=!valid;
   if(!valid)return;
   if(record.originComplete){solved=true;status.textContent='Origin transmission acknowledged.';follow.textContent='Revisit the Origin';follow.hidden=false;}
   else if(!solved){follow.textContent='Follow the signal';}
   $('originComplete').hidden=!!record.originComplete;
   renderOrder();
  }
  $('originReset').addEventListener('click',()=>{if(!solved)reset();});
  $('originDecode').addEventListener('click',()=>{
   if(!decode(record,order)){status.textContent='Sequence unresolved. Reset and try the timestamps again.';return;}
   solved=true;status.textContent=fragments.map(f=>f.text).join(' ')+'.';follow.hidden=false;renderOrder();follow.focus();
  });
  follow.addEventListener('click',()=>{if(!eligible(record)||!solved)return;encounter.hidden=false;$('originTitle').focus();});
  $('originComplete').addEventListener('click',()=>{if(!eligible(record)||!solved||encounter.hidden)return;const r=complete();if(!r?.originComplete){status.textContent='Unable to save the encounter.';return;}status.textContent='Origin transmission acknowledged.';$('originBack').focus();});
  $('originBack').addEventListener('click',()=>{encounter.hidden=true;follow.focus();});
  dialog.addEventListener('close',()=>{encounter.hidden=true;});
  return {refresh};
 }
 return {eligible,decode,fragments,mount};
});
