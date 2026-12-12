(() => {
  'use strict';

  const MANIFEST_URL = './store.json';
  const CART_KEY = 'time_circuit_future_past_cart_v1';
  const previewDesigns = [
    { id:'rebel', name:'Eighty-Eight Rebel', images:['./images/products/marty-approved.webp','./images/marty.png'], note:"Future's Past hoodie design // TC-01" },
    { id:'bruiser', name:'Full Cab Bruiser', images:['./images/products/biff.png','./images/biff.png'], note:"Future's Past hoodie design // TC-02" },
    { id:'professor', name:'Flux Professor', images:['./images/products/flux.png','./images/flux.png'], note:"Future's Past hoodie design // TC-03" },
    { id:'queen', name:'Paradox Queen', images:['./images/products/paradox.png','./images/chick.png'], note:"Future's Past hoodie design // TC-04" },
    { id:'doc', name:'Circuit Professor', images:['./images/products/doc.png','./images/doc.png'], note:"Future's Past hoodie design // archive variant" },
    { id:'roads', name:"Where We're Going", images:['./images/www.png'], note:"Future's Past hoodie design // archive variant" }
  ];

  // Presentation-only overrides keyed by approved canonical product IDs.
  const galleryDesignIds = Object.freeze({
    avp_c8fb4550893f443f994d759320e61bee:'rebel',
    avp_52448bdde58f457183d8349a4a107f2f:'bruiser',
    avp_c96e26288fea4518bcd71891c3b044a7:'professor',
    avp_a5b527c86acc49699e6be7d2def8e737:'queen',
    avp_1b4188287b7b4e67b3aa56f2d2a42723:'doc'
  });
  const printArtwork = new Set(previewDesigns.filter(d=>d.images.length>1).map(d=>d.images[1]));
  const galleryLabel = (src,index) => printArtwork.has(src) ? 'Design detail' : index===0 ? 'Hoodie' : 'Image '+(index+1);

  const normalize = value => String(value ?? '').replace(/[’‘]/g,"'").trim().toLowerCase();
  const values = value => Array.isArray(value) ? value.map(normalize) : [normalize(value)];
  const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
  const futurePastTokens = ["future's past",'futures past','future past','futures-past','future-past'];
  const productIdPattern = /^avp_[a-z0-9_-]+$/i;
  const variantIdPattern = /^avv_[a-z0-9_-]+$/i;
  const forbiddenProviderKey = /^(?:square|provider|variation_id)/i;
  const state = { products:[], currency:'USD', cart:[], catalogVersion:null, checkoutEnabled:false, quote:null, key:null, busy:false, paymentPending:false };
  const $ = id => document.getElementById(id);

  function hasProviderIdentity(value){
    if(!value || typeof value!=='object') return false;
    if(Array.isArray(value)) return value.some(hasProviderIdentity);
    return Object.entries(value).some(([key,child])=>forbiddenProviderKey.test(key)||hasProviderIdentity(child));
  }

  function isFuturePastHoodie(product){
    const category=normalize([product.category,product.productType,product.type,product.name,product.title].join(' '));
    const hoodie=category.includes('hoodie')||values(product.tags).some(tag=>tag.includes('hoodie'));
    if(!hoodie) return false;
    const identityText=[product.id,product.name,product.title,product.collection,product.presentation?.title,product.presentation?.badge,...(Array.isArray(product.tags)?product.tags:[])].map(normalize).join(' ');
    return futurePastTokens.some(token=>identityText.includes(token));
  }

  function hasCanonicalIdentity(product){
    if(!productIdPattern.test(String(product.id||''))) return false;
    const variants=Array.isArray(product.variants)?product.variants:[];
    return variants.length>0 && variants.every(variant=>variantIdPattern.test(String(variant.id||'')));
  }

  function catalogProducts(payload){
    if(Array.isArray(payload)) return payload;
    if(Array.isArray(payload?.products)) return payload.products;
    if(Array.isArray(payload?.catalog?.products)) return payload.catalog.products;
    return [];
  }

  function numericPrice(value){
    if(value===null||value===undefined||String(value).trim()==='')return null;
    const amount=Number(value);return Number.isFinite(amount)?amount:null;
  }

  function money(value,currency=state.currency){
    const amount=numericPrice(value);if(amount===null) return null;
    try{return new Intl.NumberFormat('en-US',{style:'currency',currency:currency||'USD'}).format(amount);}catch{return `$${amount.toFixed(2)}`;}
  }

  function productPrice(product){
    const prices=[product.price,...(product.variants||[]).map(variant=>variant.price)].map(numericPrice).filter(value=>value!==null);
    if(!prices.length) return 'Verified at checkout';
    const min=Math.min(...prices),max=Math.max(...prices),label=money(min);
    return min===max?label:`${label}+`;
  }

  function variantLabel(variant){
    const parts=[];
    for(const value of [variant.name,variant.title,variant.size,variant.color]){
      const text=String(value||'').trim();if(text&&!parts.includes(text))parts.push(text);
    }
    return parts.join(' / ')||'Standard';
  }

  function productTitle(product){return (product.presentation?.title||product.name||product.title||"Future's Past Hoodie").replace(/^Future's Past\s*[—–-]\s*/i,'');}
  function productDescription(product){return product.presentation?.description||product.description||"Future's Past hoodie // Time Circuit capsule";}

  function productImages(product){
    const design=Object.hasOwn(galleryDesignIds,product.id)?previewDesigns.find(d=>d.id===galleryDesignIds[product.id]):null;
    const supplied=[product.image,...(Array.isArray(product.images)?product.images:[])].filter(Boolean);
    return [...new Set(design?design.images:supplied)];
  }

  function productImage(product){return productImages(product)[0]||'./images/flux.png';}

  function galleryMarkup(images,title){
    const list=[...new Set((images||[]).filter(Boolean))];
    const safeTitle=escapeHtml(title);
    if(!list.length)return '<div class="product-art"><img src="./images/flux.png" alt=""></div>';
    const thumbs=list.length>1?`<div class="product-thumbs" aria-label="${safeTitle} product images">${list.map((src,index)=>`<button class="product-thumb${index===0?' active':''}" type="button" data-gallery-image="${escapeHtml(src)}" aria-pressed="${index===0?'true':'false'}" aria-label="Show ${galleryLabel(src,index)}"><img src="${escapeHtml(src)}" alt="" loading="lazy"><span>${galleryLabel(src,index)}</span></button>`).join('')}</div>`:'';
    return `<div class="product-gallery"><div class="product-art"><img data-gallery-main src="${escapeHtml(list[0])}" alt="${safeTitle}" loading="lazy"></div>${thumbs}</div>`;
  }

  function injectGalleryStyles(){
    if(document.getElementById('tcProductGalleryStyles'))return;
    const style=document.createElement('style');style.id='tcProductGalleryStyles';
    style.textContent='.product-gallery{display:grid;background:#101116;min-width:0}.product-gallery .product-art{background:#15161c!important;aspect-ratio:1/1!important;min-width:0}.product-gallery .product-art img{opacity:1;filter:none;object-fit:contain;max-height:100%;min-width:0}.product-thumbs{display:flex;gap:8px;padding:8px 12px 12px;background:#101116}.product-thumb{display:flex;align-items:center;gap:7px;min-height:52px;padding:4px 8px;border:1px solid #ffffff28;border-radius:8px;background:#191b22;color:#ddd;font:650 11px/1.2 system-ui,sans-serif;cursor:pointer;flex:1;min-width:0}.product-thumb img{width:38px;height:38px;object-fit:contain;flex-shrink:0}.product-thumb:hover,.product-thumb.active{border-color:#ffce72;color:#ffe3b0;background:#2b2630}.product-thumb:focus-visible{outline:2px solid #ffce72;outline-offset:2px}.product-card :is(button,select){scroll-margin-bottom:120px}@media(max-width:350px){.product-thumb{padding:4px;gap:4px;font-size:10px}.product-thumb img{width:32px;height:32px}}';
    document.head.appendChild(style);
  }

  function bindGalleries(root){
    root.querySelectorAll('.product-card').forEach(card=>{
      const main=card.querySelector('[data-gallery-main]');
      if(!main)return;
      card.querySelectorAll('[data-gallery-image]').forEach(button=>button.addEventListener('click',()=>{
        main.src=button.dataset.galleryImage;
        main.alt=card.querySelector('h2')?.textContent+' — '+galleryLabel(button.dataset.galleryImage,0);
        card.querySelectorAll('[data-gallery-image]').forEach(other=>{
          const active=other===button;other.classList.toggle('active',active);other.setAttribute('aria-pressed',String(active));
        });
      }));
    });
  }

  function renderPreview(){
    const root=$('futurePastStore');if(!root)return;
    root.innerHTML=previewDesigns.map(item=>`<article class="product-card preview">
      ${galleryMarkup(item.images,`${item.name} Future's Past hoodie`)}
      <div class="product-info">
        <div class="product-top"><div><p class="eyebrow">FUTURE'S PAST / DESIGN PREVIEW</p><h2>${escapeHtml(item.name)}</h2></div><p class="price">Preview</p></div>
        <p>${escapeHtml(item.note)}</p>
        <div class="variant-picker"><span>Size</span><select disabled aria-label="Size unavailable"><option>Catalog pending</option></select></div>
        <button class="product-action" type="button" disabled>Catalog activation pending</button>
      </div>
    </article>`).join('');
    bindGalleries(root);
    const count=$('futurePastCount');if(count)count.textContent='06 DESIGNS';
  }

  function renderLive(){
    const root=$('futurePastStore');if(!root)return;
    root.innerHTML=state.products.map((product,index)=>{
      const variants=product.variants||[],title=productTitle(product);
      return `<article class="product-card live" data-product-index="${index}">
        ${galleryMarkup(productImages(product),title)}
        <div class="product-info">
          <div class="product-top"><div><p class="eyebrow">FUTURE'S PAST / HOODIE</p><h2>${escapeHtml(title)}</h2></div><p class="price">${escapeHtml(productPrice(product))}</p></div>
          <p>${escapeHtml(productDescription(product))}</p>
          <label class="variant-picker"><span>Size</span><select data-variant-select aria-label="Choose ${escapeHtml(title)} variant">${variants.map((variant,variantIndex)=>`<option value="${variantIndex}">${escapeHtml(variantLabel(variant))}${numericPrice(variant.price)!==null?` — ${escapeHtml(money(variant.price)||'')}`:''}</option>`).join('')}</select></label>
          <button class="product-action" type="button" data-add-to-bag>Add to Bag</button>
        </div>
      </article>`;
    }).join('');

    bindGalleries(root);
    root.querySelectorAll('[data-product-index]').forEach(card=>{
      const product=state.products[Number(card.dataset.productIndex)],select=card.querySelector('[data-variant-select]');
      card.querySelector('[data-add-to-bag]')?.addEventListener('click',()=>{
        const variant=product?.variants?.[Number(select?.value||0)];
        if(!variant||!variantIdPattern.test(String(variant.id||'')))return;
        addToBag(product,variant);
      });
    });
    const count=$('futurePastCount');if(count)count.textContent=`${state.products.length} DESIGNS`;
  }

  function loadCart(){
    try{
      const saved=JSON.parse(localStorage.getItem(CART_KEY)||'[]');
      state.cart=Array.isArray(saved)?saved.filter(line=>productIdPattern.test(String(line.productId||''))&&variantIdPattern.test(String(line.variantId||''))):[];
    }catch{state.cart=[];}
  }

  function saveCart(){state.quote=null;state.key=null;const status=$('checkoutStatus');if(status)status.textContent=state.checkoutEnabled?'Review your updated bag to obtain a new Commerce quote.':'Checkout availability is being verified. Your bag is saved.';try{localStorage.setItem(CART_KEY,JSON.stringify(state.cart));}catch{}renderCart();}

  function addToBag(product,variant){
    const productId=String(product.id||''),variantId=String(variant.id||'');
    if(!productIdPattern.test(productId)||!variantIdPattern.test(variantId))return;
    const existing=state.cart.find(line=>line.productId===productId&&line.variantId===variantId);
    if(existing){if(existing.quantity>=25)return;existing.quantity+=1;}
    else {
      const variantPrice=numericPrice(variant.price),fallbackPrice=numericPrice(product.price);
      state.cart.push({productId,variantId,title:productTitle(product),variantLabel:variantLabel(variant),image:productImage(product),price:variantPrice??fallbackPrice,quantity:1});
    }
    saveCart();openCart();
  }

  function removeCartLine(index){state.cart.splice(index,1);saveCart();}

  function renderCart(){
    const items=$('cartItems'),empty=$('cartEmpty'),summary=$('cartSummary'),subtotal=$('cartSubtotal'),count=$('bagCount');if(!items||!empty||!summary||!subtotal||!count)return;
    count.textContent=String(state.cart.reduce((sum,line)=>sum+(Number(line.quantity)||0),0));
    items.innerHTML=state.cart.map((line,index)=>`<div class="cart-line"><img src="${escapeHtml(state.products.find(p=>p.id===line.productId)?productImage(state.products.find(p=>p.id===line.productId)):line.image)}" alt=""><div><strong>${escapeHtml(line.title)}</strong><span>${escapeHtml(line.variantLabel)} · Qty ${Number(line.quantity)||1}</span></div><button class="cart-remove" type="button" data-remove-cart="${index}" aria-label="Remove ${escapeHtml(line.title)}">×</button></div>`).join('');
    items.querySelectorAll('[data-remove-cart]').forEach(button=>button.addEventListener('click',()=>removeCartLine(Number(button.dataset.removeCart))));
    const hasItems=state.cart.length>0;empty.hidden=hasItems;summary.hidden=!hasItems;
    const checkout=$('checkoutButton');if(checkout){checkout.disabled=!hasItems||!state.checkoutEnabled||state.busy||state.paymentPending;checkout.textContent=state.paymentPending?'Payment verification pending':state.busy?'Contacting Commerce…':!state.checkoutEnabled?'Checkout temporarily unavailable':state.quote?'Continue to secure payment':'Review checkout';}
    if(!hasItems){subtotal.textContent='—';return;}
    const allPriced=state.cart.every(line=>numericPrice(line.price)!==null);
    subtotal.textContent=allPriced?money(state.cart.reduce((sum,line)=>sum+numericPrice(line.price)*Number(line.quantity||1),0)):'Verified at checkout';
  }

  function openCart(){const drawer=$('cartDrawer');if(drawer){drawer.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';}}
  function closeCart(){const drawer=$('cartDrawer');if(drawer){drawer.setAttribute('aria-hidden','true');document.body.style.overflow='';}}

  const API_ORIGIN='https://api.aerovista.us';
  const STORE_ID='time-circuit';
  function canonicalItems(){
    if(!state.catalogVersion||state.currency!=='USD'||state.cart.length<1||state.cart.length>50)throw new Error('Invalid or unavailable cart.');
    return state.cart.map((line,index)=>{
      const product=state.products.find(p=>p.id===line.productId);
      const variant=product?.variants?.find(v=>v.id===line.variantId);
      if(!variant||!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>25)throw new Error('A bag item is no longer available. Remove it and select it again.');
      return {lineId:'line_'+(index+1),productId:line.productId,variantId:line.variantId,quantity:line.quantity};
    });
  }
  async function commerce(path,body,key){
    const headers={'Content-Type':'application/json'};
    if(key)headers['Idempotency-Key']=key;
    const response=await fetch(API_ORIGIN+path,{method:'POST',headers,body:JSON.stringify(body),credentials:'omit',redirect:'error',signal:AbortSignal.timeout(45000)});
    if(!response.ok){if(response.status===409){state.quote=null;state.key=null;throw new Error('The quote changed or expired. Review your bag again.');}throw new Error('Commerce is unavailable or rejected the cart. Your bag is retained.');}
    return response.json();
  }
  function quoteTotal(quote){
    const total=quote?.totals?.total;
    if(!Number.isSafeInteger(total?.amount)||total.amount<0||total.currency!=='USD')throw new Error('Invalid Commerce total.');
    return money(total.amount/100,'USD');
  }
  async function checkout(){
    if(!state.checkoutEnabled||state.busy||state.paymentPending)return;
    const status=$('checkoutStatus');
    const show=message=>{if(status)status.textContent=message;};
    state.busy=true;renderCart();
    const snapshot=JSON.stringify(state.cart);
    try{
      const items=canonicalItems();
      if(!state.quote||Date.parse(state.quote.expiresAt)<=Date.now()){
        state.quote=null;state.key=null;
        const quote=await commerce('/api/time-circuit/cart/quote',{storeId:STORE_ID,currency:'USD',catalogVersion:state.catalogVersion,items});
        if(snapshot!==JSON.stringify(state.cart))throw new Error('Your bag changed. Review checkout again.');
        if(quote.storeId!==STORE_ID||quote.currency!=='USD'||quote.catalogVersion!==state.catalogVersion||quote.checkoutEligible!==true||typeof quote.quoteId!=='string'||!Number.isFinite(Date.parse(quote.expiresAt))||Date.parse(quote.expiresAt)<=Date.now()||!Array.isArray(quote.items)||quote.items.length!==items.length||!items.every(item=>quote.items.some(q=>q.lineId===item.lineId&&q.productId===item.productId&&q.variantId===item.variantId&&q.quantity===item.quantity&&q.availability==='available')))throw new Error('Commerce could not verify all bag items. Refresh the catalog and try again.');
        const total=quoteTotal(quote);
        state.quote=quote;state.key=crypto.randomUUID();
        show('Commerce quote: '+total+'. '+(quote.shippingStatus==='final'&&quote.taxStatus==='final'?'Shipping and tax included.':'Shipping and tax may change at secure checkout.')+' Review this amount, then continue to payment.');
        return;
      }
      const quote=state.quote;
      const base='https://time-circuit.aerovista.us/';
      const session=await commerce('/api/time-circuit/checkout/session',{storeId:STORE_ID,quoteId:quote.quoteId,successUrl:base+'?checkout=returned',cancelUrl:base+'?checkout=cancelled'},state.key);
      if(snapshot!==JSON.stringify(state.cart))throw new Error('Your bag changed. Review checkout again.');
      const url=new URL(session.checkoutUrl);
      if(session.storeId!==STORE_ID||session.quoteId!==quote.quoteId||session.status!=='created'||typeof session.sessionId!=='string'||!Number.isFinite(Date.parse(session.expiresAt))||Date.parse(session.expiresAt)<=Date.now()||url.protocol!=='https:'||url.username||url.password||url.port||!['square.link','checkout.square.site','checkout.squareupsandbox.com','squareup.com'].includes(url.hostname))throw new Error('Payment destination could not be verified.');
      show('Opening secure payment. Your bag remains saved until payment is verified.');
      try{localStorage.setItem('tc_pending_'+session.sessionId,snapshot);}catch{}
      window.location.assign(url.href);
    }catch(error){show(error.message||'Checkout unavailable. Your bag is saved.');}
    finally{state.busy=false;renderCart();}
  }

  async function checkReturn(statusElement){
    const params=new URLSearchParams(window.location.search), returned=params.get('checkout'), ref=params.get('checkout_ref');
    if(returned==='cancelled'){openCart();if(statusElement)statusElement.textContent='Checkout cancelled. Your bag is retained.';return;}
    if(returned!=='returned')return;
    const status=$('checkoutStatus');
    const show=message=>{if(statusElement)statusElement.textContent=message;if(status)status.textContent=message;};
    if(!/^tc_[a-f0-9]{32}$/.test(ref||'')){show('Payment could not be verified. Retain your receipt.');return;}
    state.paymentPending=true;openCart();renderCart();
    show('Verifying your payment with Commerce…');
    try{
      const response=await fetch(API_ORIGIN+'/api/time-circuit/checkout/status/'+ref,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(30000)});
      if(!response.ok)throw new Error('verification unavailable');
      const result=await response.json();
      if(result.status==='confirmed'){
        state.paymentPending=false;
        try{const pending=localStorage.getItem('tc_pending_'+ref);if(pending&&pending===JSON.stringify(state.cart)){state.cart=[];saveCart();}localStorage.removeItem('tc_pending_'+ref);}catch{}
        renderCart();show('Payment confirmed. Square will email your receipt. Your order will proceed to fulfillment.');
      }else show('Payment is not yet confirmed. Your bag is retained. Refresh this page to check again; do not pay twice.');
    }catch{show('Payment verification is temporarily unavailable. Retain your receipt and refresh this page; do not pay twice.');}
  }

  function bindCart(){
    $('checkoutButton')?.addEventListener('click',checkout);
    $('browseFromBag')?.addEventListener('click',()=>{closeCart();document.querySelector('[data-view="store"]')?.click();});
    $('bagButton')?.addEventListener('click',openCart);$('cartClose')?.addEventListener('click',closeCart);$('cartScrim')?.addEventListener('click',closeCart);
    document.addEventListener('keydown',event=>{if(event.key==='Escape')closeCart();});
  }

  async function sync(){
    injectGalleryStyles();
    const status=$('futurePastStoreStatus');renderPreview();loadCart();renderCart();bindCart();
    if(status)status.textContent='Checking current collection availability…';
    try{
      const response=await fetch(MANIFEST_URL,{cache:'no-store'});if(!response.ok)throw new Error(`manifest ${response.status}`);
      const payload=await response.json();
      if(normalize(payload.destinationId)!=='time-circuit')throw new Error('wrong destination manifest');
      if(hasProviderIdentity(payload))throw new Error('provider identity rejected from browser manifest');
      const allProducts=catalogProducts(payload),products=allProducts.filter(product=>isFuturePastHoodie(product)&&hasCanonicalIdentity(product)),rejected=allProducts.length-products.length;
      state.currency=String(payload.currency||'USD');state.products=products;
      state.catalogVersion=typeof payload.catalogVersion==='string'&&payload.catalogVersion?payload.catalogVersion:null;
      state.checkoutEnabled=false;
      if(payload.checkoutEnabled===true&&payload.commerceStoreId==='time-circuit'&&!!state.catalogVersion&&state.currency==='USD'&&products.length>0){try{const health=await fetch(API_ORIGIN+'/api/time-circuit/health',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(7000)});const h=await health.json();state.checkoutEnabled=health.ok&&h.checkoutEnabled===true&&h.storeId===STORE_ID&&h.catalogVersion===state.catalogVersion;}catch{}}

      renderCart();
      if(!products.length){if(status)status.textContent='Collection preview · shopping temporarily unavailable';return;}
      renderLive();
      const version=payload.catalogVersion?` · ${payload.catalogVersion}`:'',rejectedNote=rejected?` · ${rejected} out-of-scope rejected`:'';
      if(status)status.textContent=state.checkoutEnabled?`${products.length} designs available · Secure checkout ready`:'Collection available to browse · Checkout temporarily unavailable';
      await checkReturn(status);
    }catch(error){
      console.info("Future's Past manifest unavailable; preview-only safety mode.",error);
      if(status)status.textContent='Collection preview · shopping temporarily unavailable';
    }
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync);else sync();
})();
