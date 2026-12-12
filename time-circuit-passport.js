(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TimeCircuitPassport=api.mount(root);
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const KEY='tc_traveler_v1',VERSION=1,MAX=1000000,IDS=['1985','1955','2015','3026','lost'];
 function validate(value){
  if(!value||value.version!==VERSION||typeof value.id!=='string'||!/^TC-[A-F0-9]{12}$/.test(value.id)||!Number.isSafeInteger(value.jumps)||value.jumps<1||value.jumps>MAX||!Array.isArray(value.visited)||value.visited.length<1||value.visited.length>5)return null;
  const visited=[...new Set(value.visited)];
  if(visited.length!==value.visited.length||visited.some(x=>!IDS.includes(x))||visited.length>value.jumps||visited[0]!=='1985'||!visited.includes(value.last)||(visited.includes('lost')&&!IDS.slice(0,4).every(x=>visited.includes(x))))return null;
  return {version:VERSION,id:value.id,jumps:value.jumps,visited,last:value.last,...(value.originComplete===true&&IDS.every(x=>visited.includes(x))?{originComplete:true}:{})};
 }
 function achievements(record){
  if(!record)return [];
  const result=['First Traveler'];
  if(IDS.slice(0,4).every(x=>record.visited.includes(x)))result.push('Chrononaut');
  if(record.visited.includes('lost'))result.push('Paradox Survivor');
  if(IDS.every(x=>record.visited.includes(x)))result.push('Master of Time');
  if(record.originComplete===true&&IDS.every(x=>record.visited.includes(x)))result.push('Origin Witness');
  return result;
 }
 function createLedger(storage,idFactory){
  let record=null,persistent=true;
  try{const raw=storage.getItem(KEY);if(raw)record=validate(JSON.parse(raw));}catch{persistent=false;}
  const snapshot=()=>record?{...record,visited:[...record.visited]}:null;
  function sync(raw){try{record=raw===null?null:validate(JSON.parse(raw));}catch{record=null;}return snapshot();}
  function save(){try{storage.setItem(KEY,JSON.stringify(record));persistent=true;}catch{persistent=false;}}
  function arrive(id){
   if(!IDS.includes(id))return snapshot();
   // Read latest valid local record before recording a completed arrival.
   try{const current=validate(JSON.parse(storage.getItem(KEY)||'null'));if(current&&(!record||current.jumps>=record.jumps))record=current;}catch{}
   if(!record){if(id!=='1985')return null;record={version:VERSION,id:idFactory(),jumps:0,visited:[],last:id};}
   if(id==='lost'&&!IDS.slice(0,4).every(x=>record.visited.includes(x)))return snapshot();
   record={...record,jumps:Math.min(MAX,record.jumps+1),visited:[...new Set([...record.visited,id])],last:id};save();return snapshot();
  }
  function completeOrigin(){if(!record||!IDS.every(x=>record.visited.includes(x)))return snapshot();if(!record.originComplete){record={...record,originComplete:true};save();}return snapshot();}
  function clear(){try{storage.removeItem(KEY);record=null;persistent=true;return true;}catch{persistent=false;return false;}}
  return {snapshot,arrive,completeOrigin,clear,sync,isPersistent:()=>persistent};
 }
 function mount(root){
  const d=root.document,feed=root.TimeCircuitFeed,definitions=root.TimeCircuitDestinations;
  if(!d||!feed||!definitions)return null;
  let storage;try{storage=root.localStorage;}catch{storage={getItem(){throw Error('unavailable')},setItem(){throw Error('unavailable')},removeItem(){throw Error('unavailable')}};}
  const ledger=createLedger(storage,()=>{const b=new Uint8Array(6);if(root.crypto?.getRandomValues)root.crypto.getRandomValues(b);else for(let i=0;i<b.length;i++)b[i]=Math.floor(Math.random()*256);return 'TC-'+Array.from(b,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();});
  const trigger=d.createElement('button');trigger.type='button';trigger.id='passportTrigger';trigger.className='passport-trigger';trigger.hidden=true;trigger.textContent='Traveler record';trigger.setAttribute('aria-haspopup','dialog');
  const group=d.querySelector('.flight-details');(group||d.querySelector('.flight-promotions'))?.before(trigger);
  const dialog=d.createElement('dialog');dialog.id='travelerPassport';dialog.className='traveler-passport';dialog.setAttribute('aria-labelledby','passportTitle');
  dialog.innerHTML='<div class="passport-head"><div><p class="passport-kicker">TIME CIRCUIT / TRAVEL RECORD</p><h2 id="passportTitle">Temporal Passport</h2></div><button type="button" id="passportClose" aria-label="Close traveler record">×</button></div><div class="passport-stats"><div><span>Traveler ID</span><strong id="passportId"></strong></div><div><span>Classification</span><strong id="passportRank"></strong></div><div><span>Successful jumps</span><strong id="passportCount"></strong></div><div><span>Known destinations</span><strong id="passportKnown"></strong></div></div><h3>Recorded destinations</h3><ul id="passportPlaces"></ul><h3>Achievements</h3><ul id="passportBadges"></ul><p id="passportStorage" role="status"></p><details class="passport-settings"><summary>Manage local record</summary><p>This record stays in this browser. Clearing it removes discoveries, achievements, recovered transmissions and the final encounter, not purchases or other preferences.</p><button type="button" id="passportClear">Clear traveler record</button><div id="passportConfirm" hidden><p>Clear all local traveler discoveries?</p><button type="button" id="passportClearYes">Clear record</button><button type="button" id="passportClearNo">Keep record</button></div></details>';
  d.body.append(dialog);
  const archive=root.TimeCircuitArchive?.mount(root,dialog);
  const origin=root.TimeCircuitOrigin?.mount(root,dialog,()=>{const r=ledger.completeOrigin();refresh();return r;});
  const $=id=>d.getElementById(id);
  let opener=null;
  function item(text,kind){const li=d.createElement('li');li.textContent=text;li.className=kind;return li;}
  function refresh(){
   const r=ledger.snapshot();trigger.hidden=!r;archive?.refresh(r);origin?.refresh(r);
   if(!r){for(const id of ['passportId','passportCount','passportKnown','passportRank','passportPlaces','passportBadges','passportStorage'])$(id).replaceChildren();if(dialog.open)dialog.close();return;}
   $('passportId').textContent=r.id;$('passportCount').textContent=String(r.jumps);$('passportKnown').textContent=r.visited.length+' / ?';
   const badges=achievements(r);$('passportRank').textContent=badges.at(-1);
   $('passportPlaces').replaceChildren(...definitions.destinations.map(dest=>item(r.visited.includes(dest.id)?dest.title+' — '+dest.subtitle:'Unresolved destination',r.visited.includes(dest.id)?'discovered':'undiscovered')));
   $('passportBadges').replaceChildren(...badges.map(x=>item(x,'earned')));
   $('passportStorage').textContent=ledger.isPersistent()?'Stored locally on this device. No account required.':'Local storage unavailable; this record may be lost when the page closes.';
  }
  function open(from){if(!ledger.snapshot()||dialog.open)return;opener=from;refresh();$('passportConfirm').hidden=true;dialog.querySelector('details').open=false;dialog.showModal();$('passportClose').focus();}
  trigger.addEventListener('click',()=>open(trigger));
  $('passportClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{if(opener&&!opener.hidden&&opener.isConnected)opener.focus({preventScroll:true});else d.getElementById('vizScene')?.focus({preventScroll:true});});
  $('passportClear').addEventListener('click',()=>{$('passportConfirm').hidden=false;$('passportClearNo').focus();});
  $('passportClearNo').addEventListener('click',()=>{$('passportConfirm').hidden=true;$('passportClear').focus();});
  $('passportClearYes').addEventListener('click',()=>{if(ledger.clear()){refresh();d.dispatchEvent(new Event('tc-travelerclear'));}else $('passportStorage').textContent='Could not clear browser storage. Your record has been retained.';});
  root.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){ledger.sync(e.key===null?null:e.newValue);refresh();d.dispatchEvent(new Event('tc-travelersync'));}});
  refresh();
  return {record:ledger.snapshot,arrive:id=>{const r=ledger.arrive(id);refresh();return r;},open};
 }
 return {KEY,validate,achievements,createLedger,mount};
});
