/* Offline interface only: never cache catalog, checkout, payment, audio, or API data. */
'use strict';
const CACHE='time-circuit-shell-app17';
const ROOT=new URL('./',self.location.href);
const SHELL='index.html';
const ASSETS=[
 'index.html','favicon.svg','manifest.webmanifest','icons/tc-192.png','icons/tc-512.png','icons/tc-maskable.png',
 'time-circuit.css','time-circuit-80s.css','time-circuit-visualizer-v2.css','time-circuit-theme-system.css',
 'time-circuit-discovery.css','time-circuit-tempo.css?v=cockpit1','time-circuit-layout.css?v=drawer1','time-circuit-app.css?v=app3','time-circuit-mobile.css?v=flight2','time-circuit-studio.css?v=studio1','time-circuit-transition.css?v=2','time-circuit-destinations.js?v=3','time-circuit-archive.js?v=1','time-circuit-archive.css?v=1','time-circuit-origin.js?v=2','time-circuit-origin.css?v=1','time-circuit-passport.js?v=3','time-circuit-passport.css?v=1','time-circuit-transition.js?v=5','time-circuit-atmosphere.js?v=1','time-circuit-cinematic.js?v=4','time-circuit-worlds.js?v=1','time-circuit-worlds.css?v=2','images/timelines/worlds/1955-fore.svg','images/timelines/worlds/1955-mid.svg','images/timelines/worlds/1985-fore.svg','images/timelines/worlds/1985-mid.svg','images/timelines/worlds/2015-fore.svg','images/timelines/worlds/2015-mid.svg','images/timelines/worlds/3026-fore.svg','images/timelines/worlds/3026-mid.svg','images/timelines/worlds/byte.svg','images/timelines/worlds/lost-fore.svg','images/timelines/worlds/lost-mid.svg','time-circuit-cinematic.css?v=2','images/timelines/1985.svg','images/timelines/1955.svg','images/timelines/2015.svg','images/timelines/3026.svg','images/timelines/lost.svg','images/timelines/origin.svg',
 'time-circuit-tempo-data.js','time-circuit-tempo.js?v=transition1','time-circuit.js?v=studio2',
 'time-circuit-visual-upgrade.js?v=studio2','time-circuit-theme-system.js','future-past-store.js?v=gallery1','time-circuit-app.js?v=app1',
 'images/echostory-campaign-logo.webp','images/flux.png','images/marty.png','images/biff.png','images/chick.png','images/doc.png','images/www.png','kids.will.love.it.png',
 'images/products/marty-approved.webp','images/products/biff.png','images/products/flux.png','images/products/paradox.png','images/products/doc.png'
];
const urls=new Set(ASSETS.map(p=>new URL(p,ROOT).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...urls].map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})))));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('time-circuit-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==ROOT.origin||req.headers.has('range'))return;
 // Allow only root/index navigations without transaction or other query parameters.
 const ordinaryPage=req.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL(SHELL,ROOT).pathname)&&!url.search;
 if(!ordinaryPage&&!urls.has(url.href))return;
 if(url.pathname.endsWith('/store.json')||url.searchParams.has('checkout')||url.searchParams.has('checkout_ref'))return;
 event.respondWith((async()=>{
   try{const response=await fetch(req,{cache:'no-cache'});if(response.ok)return response;return response;}
   catch{
     const cache=await caches.open(CACHE);
     const saved=await cache.match(ordinaryPage?new URL(SHELL,ROOT).href:req.url);
     return saved||new Response('Time Circuit is offline. Reconnect and retry.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
   }
 })());
});
