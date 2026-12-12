(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TimeCircuitArchive=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 // Collectibles are derived from the validated local traveler record.
 // They are narrative rewards only, never payment or access credentials.
 const entries=Object.freeze([
  Object.freeze({era:'1985',code:'TC-X01',title:'The Familiar Signal',artifact:'Flux imprint',color:'#e9a3c8',message:'Temporal signature recognized.\n\nYou have been here before.\nNot in this timeline.\nNot in this lifetime.\n\nBut the circuit remembers.\n\n— B'}),
  Object.freeze({era:'1955',code:'TC-X02',title:'Before the Circuit',artifact:'Analog frequency plate',color:'#e8bb79',message:'The first receiver was built before anyone knew what it was receiving.\n\nSomeone left a frequency on the dial. Someone else answered.\n\nKeep listening.\n\n— B'}),
  Object.freeze({era:'2015',code:'TC-X03',title:'A Future Unwritten',artifact:'Holographic relay',color:'#83e4f0',message:'This future was never guaranteed. Every traveler leaves a small change behind.\n\nA prediction is not a promise.\n\n— B'}),
  Object.freeze({era:'3026',code:'TC-X04',title:'The Last Receiver',artifact:'Orbital memory crystal',color:'#bfa0fa',message:'The city is silent, but the receiver is still awake. It has been holding a message for a thousand years.\n\nFind the transmission that has no date.\n\n— B'}),
  Object.freeze({era:'lost',code:'TC-X00',title:'No Known Origin',artifact:'Fractured chronology seal',color:'#8adfc3',message:'[SOURCE UNRESOLVED]\n\nYou were not supposed to find this.\n\nThe circuit remembers every traveler. But not every traveler remembers the circuit.\n\nFind the missing transmission.\n\n— B'})
 ]);
 function unlocked(record){
  if(!record||!Array.isArray(record.visited)||record.visited[0]!=='1985')return [];
  return record.visited.map(id=>entries.find(e=>e.era===id)).filter(Boolean).filter((e,i,a)=>a.indexOf(e)===i).filter(e=>e.era!=='lost'||['1985','1955','2015','3026'].every(x=>record.visited.includes(x)));
 }
 function artifactSvg(entry){
  const e=entries.find(x=>x===entry);if(!e)return '';
  const c=e.color;
  const shapes={
   '1985':'<circle cx="90" cy="66" r="42" stroke-dasharray="4 5"/><path d="M90 26 49 101H131Z"/><path d="M92 40 77 69H92L84 92 105 61H91Z" fill="currentColor"/>',
   '1955':'<rect x="35" y="35" width="110" height="65" rx="9"/><path d="M45 58H135 M45 67H135 M48 48V58 M60 48V58 M72 48V58 M84 44V58 M96 48V58 M108 48V58 M120 48V58"/><circle cx="90" cy="83" r="9"/><path d="M90 76V83L96 86"/>',
   '2015':'<circle cx="90" cy="66" r="38"/><ellipse cx="90" cy="66" rx="51" ry="19"/><path d="M90 25V107 M50 66H130 M90 38 112 66 90 94 68 66Z"/>',
   '3026':'<ellipse cx="90" cy="66" rx="53" ry="22" transform="rotate(28 90 66)"/><ellipse cx="90" cy="66" rx="53" ry="22" transform="rotate(-28 90 66)"/><path d="M90 29 115 52 107 89 90 103 73 89 65 52Z"/><path d="M90 29V103 M65 52 90 70 115 52"/>',
   'lost':'<circle cx="90" cy="66" r="42" stroke-dasharray="17 7 3 9"/><circle cx="90" cy="66" r="30" stroke-dasharray="5 8"/><path d="M90 33V66L110 77 M52 14 77 45 64 66 102 114 M134 20 110 48 123 62 104 85"/>'
  };
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 132" role="img" aria-label="'+e.artifact+'"><rect width="180" height="132" rx="10" fill="#0c141c"/><g color="'+c+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+shapes[e.era]+'</g><path d="M8 22V8H22 M158 8H172V22 M8 110V124H22 M158 124H172V110" fill="none" stroke="'+c+'" opacity=".6"/></svg>';
 }
 function mount(root,dialog){
  const d=root.document,section=d.createElement('section');section.className='passport-archive';section.hidden=true;
  section.innerHTML='<h3>Recovered archive <span id="archiveCount"></span></h3><div id="archiveChoices" class="archive-choices" role="group" aria-label="Recovered transmissions"></div><article id="archiveRecord" class="archive-record" hidden><div class="archive-code" id="archiveCode"></div><h4 id="archiveTitle"></h4><div id="archiveArtifact" class="archive-artifact"></div><p id="archiveArtifactName" class="archive-artifact-name"></p><p id="archiveMessage" class="archive-message"></p><p class="archive-caption">Recovered fictional transmission · Source classified</p></article>';
  dialog.querySelector('#passportStorage').before(section);
  const $=id=>section.querySelector('#'+id);
  let selected=null,available=[];
  function show(code){
   const entry=available.find(x=>x.code===code);if(!entry)return;
   selected=code;$('archiveRecord').hidden=false;
   $('archiveCode').textContent=entry.code+' / RECOVERED';$('archiveTitle').textContent=entry.title;
   $('archiveArtifact').innerHTML=artifactSvg(entry);$('archiveArtifactName').textContent=entry.artifact;$('archiveMessage').textContent=entry.message;
   for(const b of $('archiveChoices').children)b.setAttribute('aria-pressed',String(b.dataset.code===code));
  }
  function refresh(record){
   const previous=available.map(x=>x.code).join(',');
   available=unlocked(record);section.hidden=!available.length;
   $('archiveCount').textContent=available.length?String(available.length):'';
   if(!available.length){selected=null;$('archiveChoices').replaceChildren();$('archiveRecord').hidden=true;for(const id of ['archiveCode','archiveTitle','archiveArtifact','archiveArtifactName','archiveMessage'])$(id).replaceChildren();return;}
   if(previous!==available.map(x=>x.code).join(',')){
    $('archiveChoices').replaceChildren(...available.map(e=>{const b=d.createElement('button');b.type='button';b.dataset.code=e.code;b.textContent=e.code;b.setAttribute('aria-label','Read '+e.title);b.addEventListener('click',()=>show(e.code));return b;}));
   }
   if(!available.some(x=>x.code===selected)||previous!==available.map(x=>x.code).join(','))selected=available.at(-1).code;
   show(selected);
  }
  return {refresh};
 }
 return {entries,unlocked,artifactSvg,mount};
});
