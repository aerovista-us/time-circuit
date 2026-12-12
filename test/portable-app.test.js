'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('time-circuit-app.js','utf8'),manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8')),worker=fs.readFileSync('sw.js','utf8');
test('single media source and discoverable portable controls',()=>{
 assert.equal((html.match(/<audio\s/g)||[]).length,1);
 for(const id of ['miniPlayer','miniPlay','miniSeek','miniTracks','immersiveToggle','immExit','installHelp'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(app,/const audio=feed\.audio/);assert.doesNotMatch(app,/new Audio\(|createMediaElementSource/);
 assert.match(app,/requestFullscreen/);assert.match(app,/beforeinstallprompt/);
});
test('manifest install artwork exists with actual PNG dimensions',()=>{
 assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
 for(const icon of manifest.icons){const png=fs.readFileSync(icon.src),size=icon.sizes.split('x').map(Number);assert.equal(png.readUInt32BE(16),size[0]);assert.equal(png.readUInt32BE(20),size[1]);}
});
test('worker caches explicit shell assets only and ignores all transaction, audio and range requests',()=>{
 const listeners={},assets=[],responses=[];let network=true;
 const fakeCache={addAll:async reqs=>assets.push(...reqs.map(r=>r.url)),match:async url=>({cached:url})};
 const scope={self:{location:{href:'https://example.test/sw.js'},clients:{claim:async()=>{}},addEventListener:(name,fn)=>listeners[name]=fn},URL,Request,Response,caches:{open:async()=>fakeCache,keys:async()=>[]},fetch:async()=>{if(!network)throw Error('offline');return {ok:true,network:true}}};
 vm.runInNewContext(worker,scope);
 let install;listeners.install({waitUntil:p=>{install=p}});
 return install.then(async()=>{
  assert(assets.length>20);assert(assets.every(x=>!(/store\.json|checkout|\.mp3|\/api\//i.test(x))));for(const asset of assets){const u=new URL(asset);assert(fs.existsSync('.'+u.pathname),u.pathname);}
  const request=(url,method='GET',mode='cors',headers={})=>{let response;listeners.fetch({request:{url,method,mode,headers:new Headers(headers)},respondWith:p=>{response=p}});return response;};
  for(const [url,method,mode,headers] of [['https://example.test/store.json','GET'],['https://api.aerovista.us/api/time-circuit/health','GET'],['https://example.test/?checkout=returned&checkout_ref=secret','GET','navigate'],['https://example.test/RetroFlux.mp3','GET'],['https://example.test/index.html','POST'],['https://example.test/index.html','GET','cors',{range:'bytes=0-1'}]])assert.equal(request(url,method,mode,headers),undefined);
  assert.equal((await request('https://example.test/','GET','navigate')).network,true);network=false;
  assert.equal((await request('https://example.test/','GET','navigate')).cached,'https://example.test/index.html');
 });
});

test('EchoStory promotion is outside cockpit and commerce with secure external attribution',()=>{
 const start=html.indexOf('<aside class="echostory-promo"'),end=html.indexOf('</aside>',start);
 assert(start>html.indexOf('id="immersiveScreen"')&&start<html.indexOf('class="listen-grid discovery-lower layout-lower"'));
 assert(end>start&&end<html.indexOf('id="view-store"'));
 const promo=html.slice(start,end);
 const href=promo.match(/href="([^"]+)"/)[1].replace(/&amp;/g,'&');
 const u=new URL(href);assert.equal(u.origin,'https://echostory.aerovista.us');assert.equal(u.searchParams.get('utm_source'),'time_circuit');assert.equal(u.searchParams.get('utm_medium'),'house_ad');
 assert.match(promo,/target="_blank" rel="noopener noreferrer"/);assert.doesNotMatch(promo,/<(?:audio|iframe|script)\b/i);
 assert.match(worker,/time-circuit-shell-app12/);assert.match(worker,/time-circuit-app\.css\?v=app3/);assert.doesNotMatch(worker,/echostory\.aerovista\.us/);
});

test('approved EchoStory logo is a local image included in the offline shell',()=>{
 const path='images/echostory-campaign-logo.webp';
 const img=fs.readFileSync(path);
 assert.equal(img.toString('ascii',0,4),'RIFF');
 assert.equal(img.toString('ascii',8,12),'WEBP');
 assert.match(html,/src="\.\/images\/echostory-campaign-logo\.webp"/);
 assert.match(worker,/images\/echostory-campaign-logo\.webp/);
});

test('mobile flight deck stylesheet is available offline without expanding commerce cache',()=>{assert.match(worker,/time-circuit-mobile\.css\?v=flight2/);assert.match(html,/time-circuit-mobile\.css\?v=flight2/);});

test('refined header and expandable artwork preserve access',()=>{assert.match(html,/id="tracksToggle"[^>]*aria-label="Open track list"/);assert.match(html,/<details class="tc-card merch-edit">/);assert.match(html,/class="flight-promotions"/);assert.match(html,/id="cockpitTitle" class="visually-hidden"/);});
