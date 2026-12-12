'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {profile,project,modes}=require('../time-circuit-atmosphere.js');
test('quality budgets adapt to display and always honor reduced motion',()=>{assert.equal(profile('auto',390).width,768);assert.equal(profile('auto',1920).width,1920);assert.equal(profile('auto',1024).width,1280);assert.equal(profile('cinema',1920,true).width,768);assert.equal(profile('eco',1920).particles,42);assert.equal(profile('cinema',390).particles,144);assert.equal(modes.length,3);});
test('perspective objects grow toward viewer and near plane is finite',()=>{const far=project(0,1,1920,1080),near=project(0,.1,1920,1080);assert(near[0]>far[0]);assert(project(2,0,1920,1080).every(Number.isFinite));});
test('quality settings remain hidden before arrival and assets are offline-ready',()=>{const js=fs.readFileSync('time-circuit-cinematic.js','utf8'),sw=fs.readFileSync('sw.js','utf8');assert.match(js,/qualityButton.hidden=true/);assert.match(js,/qualityButton.hidden=stage!==\'arrived\'/);assert.match(sw,/time-circuit-atmosphere.js\?v=1/);assert.doesNotMatch(js,/new Audio\(|createMediaElementSource/);});
