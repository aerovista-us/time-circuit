(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TimeCircuitDestinations=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const destinations=Object.freeze([
  Object.freeze({id:'1985',title:'1985',subtitle:'The Original Signal'}),
  Object.freeze({id:'1955',title:'1955',subtitle:'Analog Origins'}),
  Object.freeze({id:'2015',title:'2015',subtitle:'The Future That Was'}),
  Object.freeze({id:'3026',title:'3026',subtitle:'Beyond the Circuit'}),
  Object.freeze({id:'lost',title:'????',subtitle:'The Lost Timeline'})
 ]);
 const normal=destinations.slice(0,4),MAX_MISSES=12;
 // Durable discovery seed is optional; a new traveler still begins in 1985.
 function createSelector(random=Math.random,seed=null){
  const visited=new Set(Array.isArray(seed?.visited)?seed.visited.filter(id=>destinations.some(d=>d.id===id)):[]);let previous=visited.has(seed?.last)?seed.last:null;
  // Before first anomaly, the four ordinary visits are guaranteed unique.
  // Any subsequent ordinary visit is one unsuccessful eligible attempt.
  let misses=normal.every(x=>visited.has(x.id))&&!visited.has('lost')&&Number.isSafeInteger(seed?.jumps)?Math.max(0,Math.min(MAX_MISSES,seed.jumps-4)):0;
  function pick(){
   const raw=Number(random());return Number.isFinite(raw)?Math.max(0,Math.min(.999999,raw)):.5;
  }
  function next(){
   let choice;
   const remaining=normal.filter(x=>!visited.has(x.id));
   if(!previous)choice=normal[0];
   else if(remaining.length)choice=remaining[Math.floor(pick()*remaining.length)];
   else if(previous!=='lost'&&((!visited.has('lost')&&misses>=MAX_MISSES)||pick()<.05))choice=destinations[4];
   else{const pool=normal.filter(x=>x.id!==previous);choice=pool[Math.floor(pick()*pool.length)];}
   if(!visited.has('lost')&&normal.every(x=>visited.has(x.id))&&choice.id!=='lost')misses=Math.min(MAX_MISSES,misses+1);
   visited.add(choice.id);previous=choice.id;return choice;
  }
  return {next};
 }
 const sky=(a,b,c)=>'<defs><linearGradient id="eraSky" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset=".65" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient></defs><rect width="1000" height="420" fill="url(#eraSky)"/>';
 const grid=(color)=>'<g stroke="'+color+'" opacity=".48" fill="none">'+Array.from({length:19},(_,i)=>'<path d="M500 260 L'+(i*95-355)+' 420"/>').join('')+Array.from({length:9},(_,i)=>'<path d="M0 '+(260+i*i*2.5)+' H1000"/>').join('')+'</g>';
 const stars=(color)=>'<g fill="'+color+'">'+Array.from({length:44},(_,i)=>'<circle cx="'+(i*83%1000)+'" cy="'+(i*47%240)+'" r="'+(i%3===0?1.8:.9)+'" opacity="'+(.35+i%5*.12)+'"/>').join('')+'</g>';
 const eq=(color)=>'<g class="era-eq" stroke="'+color+'" stroke-width="4" stroke-linecap="round">'+Array.from({length:30},(_,i)=>'<path d="M'+(40+i*30)+' 390 v-'+(9+i*7%38)+'"/>').join('')+'</g>';
 function scenery(id){
  if(id==='1955')return sky('#100d0a','#5b3421','#b98d57')+'<circle cx="735" cy="120" r="74" fill="#edc18d" opacity=".8"/><path d="M0 280 Q160 210 290 260 T570 240 T1000 270 V420 H0Z" fill="#251d1b"/><path d="M0 330 H1000 V420 H0Z" fill="#151211"/><path d="M325 330 L440 276 H610 L790 330Z" fill="#382b23"/><g transform="translate(310 140)"><rect x="0" y="35" width="355" height="150" rx="21" fill="#392920" stroke="#c09560" stroke-width="4"/><rect x="17" y="53" width="223" height="54" rx="6" fill="#100e0c" stroke="#e0b47a"/><path d="M30 85 H228" stroke="#ffcc78" stroke-width="2"/><g stroke="#bf9466">'+Array.from({length:18},(_,i)=>'<path d="M'+(31+i*11)+' 75 v16"/>').join('')+'</g><path class="era-needle" d="M120 61 V99" stroke="#ffe1a0" stroke-width="4"/><circle cx="287" cy="91" r="25" fill="#171310" stroke="#c09560" stroke-width="3"/><g stroke="#8d6544">'+Array.from({length:13},(_,i)=>'<path d="M27 '+(118+i*4)+' H323"/>').join('')+'</g></g><g class="era-tubes" stroke="#eeb67b" fill="#a75c2c" opacity=".8"><rect x="190" y="181" width="37" height="94" rx="16"/><rect x="773" y="181" width="37" height="94" rx="16"/></g>'+eq('#e9b778');
  if(id==='2015')return sky('#091327','#234b70','#6cb2c7')+'<g fill="#162c43" stroke="#83deea" stroke-width="1.3">'+Array.from({length:18},(_,i)=>{const h=42+i*61%140;return '<rect x="'+(i*60-20)+'" y="'+(270-h)+'" width="45" height="'+h+'" rx="3"/>';}).join('')+'</g><g class="era-float" fill="#243d5c" stroke="#aaf3ff" stroke-width="2"><path d="M130 132 h120 l18 11 -18 11 H130 l-18 -11Z"/><path d="M688 98 h118 l18 11 -18 11 H688 l-18 -11Z"/><path d="M362 196 h88 l13 9 -13 9 H362 l-13 -9Z"/></g><path d="M0 270 H1000 V420 H0Z" fill="#0a1c2d"/>'+grid('#6be4e8')+'<g class="era-hologram" stroke="#c8ffff" fill="none" opacity=".85"><circle cx="500" cy="171" r="83"/><ellipse cx="500" cy="171" rx="104" ry="39"/><path d="M500 85 V256 M417 171 H583"/></g>'+eq('#9bfff7');
  if(id==='3026')return sky('#030515','#30254f','#673e90')+stars('#c6c2ff')+'<circle cx="705" cy="100" r="66" fill="#9f8fc6" opacity=".72"/><ellipse cx="705" cy="100" rx="112" ry="22" transform="rotate(-24 705 100)" fill="none" stroke="#d9beef" stroke-width="5" opacity=".72"/><g fill="#120d29" stroke="#af89ef" stroke-width="1.6">'+Array.from({length:14},(_,i)=>{const x=i*80-30,h=50+i*71%190;return '<path d="M'+x+' 284 L'+(x+18)+' '+(284-h)+' L'+(x+47)+' '+(284-h-25)+' L'+(x+62)+' 284Z"/>';}).join('')+'</g><g class="era-orbits" fill="none" stroke="#baebff" opacity=".7"><ellipse cx="500" cy="173" rx="145" ry="63" transform="rotate(22 500 173)"/><ellipse cx="500" cy="173" rx="145" ry="63" transform="rotate(-22 500 173)"/><circle cx="500" cy="173" r="47" stroke-width="3"/></g><path d="M0 284 H1000 V420 H0Z" fill="#080719"/>'+grid('#9272e1')+eq('#c9b3ff');
  if(id==='lost')return sky('#03080a','#142c2b','#273535')+stars('#b8f3d5')+'<g class="era-fractures" stroke="#9ce3cb" fill="none" opacity=".72"><path d="M90 0 L355 158 L270 237 L465 420 M830 0 L640 142 L722 218 L580 420 M0 190 L290 191 L407 126 M1000 240 L728 241 L597 186" stroke-width="2"/><circle cx="500" cy="177" r="104" stroke-dasharray="28 14 4 10"/><circle cx="500" cy="177" r="77" stroke-dasharray="6 8"/><path d="M500 105 V183 L553 206" stroke-width="4"/></g><g fill="#b8f3d5" font-family="monospace" font-size="15" opacity=".7"><text x="32" y="56">[SIGNAL UNRESOLVED]</text><text x="735" y="345">CRC: UNKNOWN</text></g>'+eq('#87c6b2');
  return '';
 }
 return {destinations,createSelector,scenery};
});
