(() => {
  'use strict';
  const $=id=>document.getElementById(id),feed=window.TimeCircuitFeed;
  if(!feed)return;
  const audio=feed.audio,mini=$('miniPlayer'),screen=$('immersiveScreen'),transport=$('immersiveTransport');
  let immersive=false,priorFocus=null,priorOverflow='',fullscreenPending=false,drawerVisible=false;
  const fmt=t=>Number.isFinite(t)?Math.floor(Math.max(0,t)/60)+':'+String(Math.floor(Math.max(0,t)%60)).padStart(2,'0'):'0:00';
  const click=id=>$(id).click();
  function syncMini(){
    const t=feed.current;
    if(t){
      $('miniTitle').textContent=t.title;$('miniLane').textContent=t.number;$('immTitle').textContent=t.title;
      if($('miniArt').getAttribute('src')!==t.art)$('miniArt').setAttribute('src',t.art);
    }
    const playing=!audio.paused&&!audio.ended;
    for(const id of ['miniPlay','immPlay']){$(id).textContent=playing?'Pause':'Play';$(id).setAttribute('aria-label',playing?'Pause':'Play');}
    $('miniTime').textContent=fmt(audio.currentTime);$('miniDuration').textContent=fmt(audio.duration);
    $('miniSeek').disabled=!Number.isFinite(audio.duration)||audio.duration<=0;
    if(document.activeElement!==$('miniSeek'))$('miniSeek').value=Number.isFinite(audio.duration)&&audio.duration>0?String(audio.currentTime/audio.duration*1000):'0';
    const bpm=feed.tempo?.effectiveBpm;
    $('immBpm').textContent=Number.isFinite(bpm)?(Math.round(bpm*10)/10)+' BPM':'— BPM';
  }
  function updateVisibility(){
    drawerVisible=['trackDrawer','cartDrawer'].some(id=>$(id).getAttribute('aria-hidden')==='false');
    const play=$('btnPlay').getBoundingClientRect(),nav=document.querySelector('.section-nav').getBoundingClientRect();
    const visible=document.querySelector('#view-listen').classList.contains('active')&&play.width>0&&play.top>=Math.max(0,nav.bottom)&&play.bottom<=innerHeight;
    const show=!immersive&&!visible;
    mini.hidden=!show;mini.inert=drawerVisible;document.body.classList.toggle('has-mini-player',show);
  }
  for(const ev of ['play','pause','ended','timeupdate','loadedmetadata','durationchange','ratechange','emptied'])audio.addEventListener(ev,syncMini);
  document.addEventListener('tc-trackchange',syncMini);
  document.addEventListener('tc-viewchange',()=>{if(immersive)exitImmersive();updateVisibility();});
  window.addEventListener('scroll',updateVisibility,{passive:true});window.addEventListener('resize',updateVisibility);
  const observer=new MutationObserver(updateVisibility);
  for(const id of ['trackDrawer','cartDrawer'])observer.observe($(id),{attributes:true,attributeFilter:['aria-hidden']});
  for(const [from,to] of [['miniPlay','btnPlay'],['miniPrev','btnPrev'],['miniNext','btnNext'],['immPlay','btnPlay'],['immPrev','btnPrev'],['immNext','btnNext']])$(from).addEventListener('click',()=>click(to));
  $('miniSeek').addEventListener('input',()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number($('miniSeek').value)/1000*audio.duration;});
  function goToCockpit(){if(!document.querySelector('#view-listen').classList.contains('active'))document.querySelector('[data-view="listen"]').click();document.querySelector('.cockpit').scrollIntoView({block:'start',behavior:'instant'});}
  $('miniExpand').addEventListener('click',goToCockpit);
  function finishExit(){
    if(!immersive)return;
    immersive=false;document.body.classList.remove('immersive-mode');screen.classList.remove('immersive-active');transport.hidden=true;
    $('immersiveToggle').setAttribute('aria-pressed','false');$('immersiveToggle').setAttribute('aria-label','Enter immersive mode');
    document.body.style.overflow=priorOverflow;updateVisibility();
    const target=priorFocus;priorFocus=null;
    if(target?.getClientRects().length)target.focus({preventScroll:true});else $('immersiveToggle').focus({preventScroll:true});
  }
  async function enterImmersive(trigger){
    if(immersive||fullscreenPending)return;
    priorFocus=trigger;goToCockpit();priorOverflow=document.body.style.overflow;
    immersive=true;document.body.classList.add('immersive-mode');document.body.style.overflow='hidden';screen.classList.add('immersive-active');transport.hidden=false;
    $('immersiveToggle').setAttribute('aria-pressed','true');$('immersiveToggle').setAttribute('aria-label','Exit immersive mode');
    syncMini();updateVisibility();$('immExit').focus({preventScroll:true});
    if(screen.requestFullscreen){fullscreenPending=true;try{await screen.requestFullscreen();}catch{}finally{fullscreenPending=false;if(!immersive&&document.fullscreenElement===screen)document.exitFullscreen().catch(()=>{});}}
  }
  function exitImmersive(){
    if(!immersive)return;
    if(document.fullscreenElement===screen&&document.exitFullscreen){document.exitFullscreen().catch(()=>{}).finally(finishExit);}else finishExit();
  }
  $('immersiveToggle').addEventListener('click',()=>immersive?exitImmersive():enterImmersive($('immersiveToggle')));
  $('miniImmersive').addEventListener('click',()=>enterImmersive($('miniImmersive')));
  $('immExit').addEventListener('click',exitImmersive);
  document.addEventListener('fullscreenchange',()=>{if(immersive&&!fullscreenPending&&document.fullscreenElement!==screen)finishExit();});
  document.addEventListener('keydown',e=>{
    if(!immersive)return;
    if(e.key==='Escape'){e.preventDefault();exitImmersive();return;}
    if(e.key==='Tab'){const nodes=[...screen.querySelectorAll('button:not([hidden])')].filter(b=>b.getClientRects().length);if(!nodes.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&(document.activeElement===first||!screen.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!screen.contains(document.activeElement))){e.preventDefault();first.focus();}}
  });
  syncMini();updateVisibility();

  let installEvent=null,noticeTimer;
  const install=$('installApp'),help=$('installHelp'),notice=$('appNotice');
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  function say(message){clearTimeout(noticeTimer);notice.textContent=message;notice.hidden=false;noticeTimer=setTimeout(()=>{notice.hidden=true;},9000);}
  function installState(){install.hidden=!installEvent||standalone();help.hidden=standalone();}
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installState();});
  window.addEventListener('appinstalled',()=>{installEvent=null;installState();say('Time Circuit installed.');});
  async function requestInstall(){
    if(standalone())return;
    if(installEvent){const e=installEvent;installEvent=null;installState();try{await e.prompt();await e.userChoice;}catch{say('Use your browser menu to install Time Circuit.');}}
    else say('Install from your browser menu. On iPhone or iPad: Share → Add to Home Screen.');
  }
  install.addEventListener('click',requestInstall);help.addEventListener('click',requestInstall);installState();
  window.addEventListener('offline',()=>say('Offline: the app interface remains available. Streaming and shopping require a connection.'));
  window.addEventListener('online',()=>say('Connection restored.'));
  if(!navigator.onLine)say('Offline: reconnect to stream music or shop.');
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
      if(reg.waiting)say('A Time Circuit update is ready. Close all app windows and reopen to update.');
      reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)say('Update ready. Close all app windows and reopen when convenient.');});});
    }).catch(err=>console.warn('Offline app setup unavailable:',err));
  }
})();