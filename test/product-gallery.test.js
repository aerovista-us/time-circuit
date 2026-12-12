'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const manifest=JSON.parse(fs.readFileSync('store.json','utf8'));
const source=fs.readFileSync('future-past-store.js','utf8').replace("  if(document.readyState==='loading')","  globalThis.harness={productImages,galleryMarkup};\n  if(document.readyState==='loading')");
const context={document:{readyState:'loading',addEventListener(){}}};vm.createContext(context);vm.runInContext(source,context);
test('five canonical hoodies each have two distinct correct images',()=>{
 const expected=[['marty-approved.webp','marty.png'],['biff.png','biff.png'],['flux.png','flux.png'],['paradox.png','chick.png'],['doc.png','doc.png']];
 assert.equal(manifest.products.length,5);
 manifest.products.forEach((p,i)=>{const images=Array.from(context.harness.productImages(p));assert.equal(images.length,2);assert.notEqual(images[0],images[1]);assert.equal(images[0],'./images/products/'+expected[i][0]);assert.equal(images[1],'./images/'+expected[i][1]);images.forEach(f=>assert(fs.existsSync(f),f));const html=context.harness.galleryMarkup(images,p.name);assert.match(html,/Show Hoodie/);assert.match(html,/Show Design detail/);});
 const bytes=fs.readFileSync('images/products/marty-approved.webp');
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),'bf03ceb864222b2fa6b9ecc4ec8bdcfc1018b002dc51634b6e201f64204742cc');
});
test('unknown catalog products do not inherit another hoodie gallery',()=>{assert.deepEqual(Array.from(context.harness.productImages({id:'avp_unknown',name:'Eighty-Eight Rebel',image:'./example.png'})),['./example.png']);});
