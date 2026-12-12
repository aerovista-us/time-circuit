'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {destinations,createSelector,scenery}=require('../time-circuit-destinations.js');
test('first arrival is deterministic and ordinary destinations are visited without repeats',()=>{const s=createSelector(()=>.6);assert.equal(s.next().id,'1985');assert.equal(new Set([s.next().id,s.next().id,s.next().id,'1985']).size,4);});
test('rare anomaly only follows the four ordinary destinations; no consecutive repeat',()=>{const s=createSelector(()=>0);assert.deepEqual(Array.from({length:5},()=>s.next().id),['1985','1955','2015','3026','lost']);assert.notEqual(s.next().id,'lost');});
test('normal repeats exclude last destination and invalid randomness remains bounded',()=>{for(const val of [NaN,-1,4,.99]){const s=createSelector(()=>val);let last;for(let i=0;i<40;i++){const d=s.next();assert(destinations.includes(d));assert.notEqual(d.id,last);last=d.id;}}});
test('four alternate vector environments are distinct, self contained and cached',()=>{const scenes=['1955','2015','3026','lost'].map(scenery);assert.equal(new Set(scenes).size,4);for(const s of scenes){assert.match(s,/<rect width="1000"/);assert.doesNotMatch(s,/<script|https?:|<image|onload=/);}assert.equal(scenery('unknown'),'');assert.match(fs.readFileSync('sw.js','utf8'),/time-circuit-destinations.js\?v=1/);});
