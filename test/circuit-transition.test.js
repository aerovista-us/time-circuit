'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {createJourney,BEAT}=require('../time-circuit-transition.js');
function run(){
 const m=createJourney();let now=0,media=0;
 const defaults={target:88,effective:88,pitch:true,eligible:true,rate:.8,track:'TC-00'};
 const tick=(overrides={},ms=100)=>{now+=ms;media+=ms/1000*(overrides.rate??defaults.rate);return m.step({...defaults,now,media,...overrides});};
 const until=(beats,overrides={})=>{let s;for(let i=0;i<Math.ceil(beats*BEAT*10)+1;i++)s=tick(overrides);return s;};
 return {m,tick,until,get now(){return now}};
}
test('native tempo alone cannot activate; actual target and effective tempo required',()=>{for(const overrides of [{target:null},{target:87},{effective:87.5},{effective:NaN},{pitch:false},{eligible:false},{rate:2.2}]){const r=run();assert.equal(r.until(20,overrides).phase,'idle');}});
test('continuous advancing media progresses through synchronization, charge, breach and arrival',()=>{const r=run();assert.equal(r.until(7).phase,'sync');assert.equal(r.until(2).phase,'charge');assert.equal(r.until(4).phase,'breach');assert.equal(r.until(4).phase,'arrived');});
test('cancellation clears all partial progress for pause, seek, buffer, view, target and track change',()=>{for(const overrides of [{eligible:false},{target:89},{track:'TC-01'},{media:200}]){const r=run();assert.equal(r.until(9).phase,'charge');assert(r.tick(overrides).beats===0);assert.notEqual(r.until(7).phase,'arrived');}const r=run();r.until(10);r.m.interrupt();assert.equal(r.m.state().phase,'idle');assert.equal(r.until(7).phase,'sync');});
test('large clock gaps, stalled media, backwards media and seeks cannot earn progress',()=>{const r=run();r.until(10);assert.equal(r.tick({},1500).beats,0);assert.equal(r.tick({media:0}).beats,0);assert.equal(r.tick({media:0}).beats,0);assert.equal(r.tick({media:200}).beats,0);});
test('arrival remains on pause, return requires leaving target and cooldown',()=>{const r=run();assert.equal(r.until(17).phase,'arrived');assert.equal(r.tick({eligible:false}).phase,'arrived');r.m.exit(r.now);assert.equal(r.until(60).phase,'idle');r.tick({target:89});assert.equal(r.until(17).phase,'arrived');});
test('rearming before cooldown does not grant credit',()=>{const r=run();r.until(17);r.m.exit(r.now);r.tick({target:89});assert.equal(r.until(20).phase,'idle');r.tick({},30001);assert.equal(r.until(17).phase,'arrived');});
test('single audio, hidden overlay, accessible return, reduced motion and shell assets',()=>{const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('time-circuit-transition.js','utf8'),css=fs.readFileSync('time-circuit-transition.css','utf8'),sw=fs.readFileSync('sw.js','utf8');assert.equal((html.match(/<audio\s/g)||[]).length,1);assert.doesNotMatch(html,/id="jumpReturn"|id="tempo88"/);assert.match(js,/layer.hidden=true/);assert.match(js,/id="jumpReturn" hidden/);assert.doesNotMatch(js,/new Audio\(|requestFullscreen\(|localStorage|\.play\(/);assert.match(css,/prefers-reduced-motion/);assert.match(sw,/time-circuit-transition.js\?v=1/);assert.match(sw,/time-circuit-transition.css\?v=1/);});
