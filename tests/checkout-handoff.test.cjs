const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','future-past-store.js'),'utf8').replace("  if(document.readyState==='loading')","  globalThis.harness={state,canonicalItems,quoteTotal,checkout};\n  if(document.readyState==='loading')");
function harness(){
  const requests=[], redirects=[], responses=[], status={textContent:''};
  const c={document:{readyState:'loading',addEventListener(){},getElementById(id){return id==='checkoutStatus'?status:null}},URL,URLSearchParams,AbortSignal,crypto:require('node:crypto').webcrypto,window:{location:{assign(url){redirects.push(url)}}},fetch:async(url,options)=>{requests.push({url,body:JSON.parse(options.body),headers:options.headers});const response=responses.shift();return {ok:!!response,json:async()=>response};}};
  vm.createContext(c);vm.runInContext(source,c);
  const h=c.harness;Object.assign(h.state,{catalogVersion:'test-version',checkoutEnabled:true,products:[{id:'avp_test',variants:[{id:'avv_test'}]}],cart:[{productId:'avp_test',variantId:'avv_test',quantity:1,price:1}]});
  const expiresAt=new Date(Date.now()+60000).toISOString();
  const quote={storeId:'time-circuit',currency:'USD',catalogVersion:'test-version',checkoutEligible:true,quoteId:'quote_test',expiresAt,items:[{lineId:'line_1',productId:'avp_test',variantId:'avv_test',quantity:1,availability:'available'}],totals:{total:{amount:4899,currency:'USD'}},shippingStatus:'not-calculated',taxStatus:'not-calculated'};
  const session={storeId:'time-circuit',quoteId:'quote_test',status:'created',sessionId:'session_test',expiresAt,checkoutUrl:'https://square.link/u/test'};
  return {h,requests,redirects,responses,quote,session,status};
}
test('disabled checkout does not contact Commerce',async()=>{const x=harness();x.h.state.checkoutEnabled=false;await x.h.checkout();assert.equal(x.requests.length,0)});
test('canonical identity and quantity enforced; no client price submitted',()=>{const x=harness();assert.equal(x.h.canonicalItems()[0].quantity,1);assert.equal(Object.hasOwn(x.h.canonicalItems()[0],'price'),false);x.h.state.cart[0].quantity=26;assert.throws(()=>x.h.canonicalItems());x.h.state.cart[0].quantity=1;x.h.state.cart[0].variantId='avv_wrong';assert.throws(()=>x.h.canonicalItems())});
test('authoritative quote is reviewed before payment redirect',async()=>{const x=harness();x.responses.push(x.quote,x.session);await x.h.checkout();assert.equal(x.requests.length,1);assert.equal(x.redirects.length,0);assert.match(x.status.textContent,/\$48\.99/);await x.h.checkout();assert.equal(x.requests.length,2);assert.equal(x.requests[1].body.quoteId,'quote_test');assert.ok(x.requests[1].headers['Idempotency-Key']);assert.equal(x.redirects[0],'https://square.link/u/test');assert.equal(x.h.state.cart.length,1)});
test('failed handoff preserves cart and reuses idempotency key',async()=>{const x=harness();x.responses.push(x.quote,null,x.session);await x.h.checkout();await x.h.checkout();await x.h.checkout();assert.equal(x.requests[1].headers['Idempotency-Key'],x.requests[2].headers['Idempotency-Key']);assert.equal(x.redirects.length,1);assert.equal(x.h.state.cart.length,1)});
test('untrusted hosted payment destination is rejected',async()=>{const x=harness();x.responses.push(x.quote,{...x.session,checkoutUrl:'https://example.org/checkout'});await x.h.checkout();await x.h.checkout();assert.equal(x.redirects.length,0);assert.equal(x.h.state.cart.length,1)});
test('quote with mismatched variant is rejected',async()=>{const x=harness();x.responses.push({...x.quote,items:[{...x.quote.items[0],variantId:'avv_wrong'}]});await x.h.checkout();assert.equal(x.h.state.quote,null);assert.equal(x.redirects.length,0)});
test('negative authoritative totals are rejected',()=>{const x=harness();assert.throws(()=>x.h.quoteTotal({totals:{total:{amount:-1,currency:'USD'}}}))});
