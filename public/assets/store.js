(() => {
  const E = window.EVRON;
  const C = E.config;
  const $ = (id) => document.getElementById(id);
  let detailQty = 1;
  let lastOrder = null;
  let liveSettings = E.getSettings();
  // Keep the published NIGHT HAWK price aligned with the current product listing.
  if (!C.BACKEND_ENABLED) liveSettings.price = Number(C.PRODUCT.price || 6999);
  let db = null;
  if (C.BACKEND_ENABLED && window.supabase?.createClient && C.SUPABASE_URL && C.SUPABASE_ANON_KEY) {
    db = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  }
  const money = (v) => E.money(v);
  const currentPrice = () => Number(liveSettings.price || C.PRODUCT.price || 0);
  const currentName = () => liveSettings.productName || C.PRODUCT.name;
  const toast = (text) => {
    const el = $('toast'); if (!el) return;
    el.textContent = text; el.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
  };
  const routeMap = {home:'page-home',product:'page-product',cart:'page-cart',checkout:'page-checkout',success:'page-success',wholesale:'page-wholesale'};
  function route() {
    let key = (location.hash || '#home').replace('#','').split('?')[0];
    if (key === 'admin') { location.href = 'admin.html'; return; }
    const sectionAnchor = ['technology','about','contact'];
    const targetAnchor = sectionAnchor.includes(key) ? key : null;
    if (!routeMap[key]) key = 'home';
    document.querySelectorAll('#storefront .page').forEach(p => p.classList.toggle('active', p.id === routeMap[key]));
    document.querySelectorAll('.nav-link').forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${key}`));
    $('mainNav')?.classList.remove('open'); $('mobileMenu')?.setAttribute('aria-expanded','false');
    if (targetAnchor) { setTimeout(()=>document.getElementById(targetAnchor)?.scrollIntoView({behavior:'smooth',block:'start'}),80); }
    else window.scrollTo({top:0,behavior:'instant'});
    if (key === 'cart') renderCart();
    if (key === 'checkout') renderCheckoutSummary();
    if (key === 'product') updateProductPrice();
  }
  function getCart() { return E.getCart(); }
  function cartQty() { return getCart().reduce((sum,x)=>sum+Number(x.quantity||0),0); }
  function updateCartBadge() { $('cartCount').textContent = cartQty(); }
  function addToCart(quantity=1) {
    const cart = getCart();
    const item = cart.find(x=>x.id===C.PRODUCT.id);
    if (item) item.quantity = Math.min(20,Number(item.quantity)+Number(quantity));
    else cart.push({id:C.PRODUCT.id,quantity:Math.max(1,Math.min(20,Number(quantity))) });
    E.saveCart(cart); updateCartBadge(); toast('NIGHT HAWK sepete eklendi.');
  }
  function updateQuantity(qty) {
    detailQty = Math.max(1,Math.min(20,Number(qty)||1)); $('detailQty').textContent=detailQty;
  }
  function renderCart() {
    const cart=getCart(); const target=$('cartContent');
    if (!cart.length) {
      target.innerHTML=`<div class="empty-state"><div class="empty-icon">⌑</div><h3>Sepetin henüz boş.</h3><p>NIGHT HAWK ile tanışmak için ürün sayfasına göz at.</p><a class="button button-light" href="#product">Ürünü keşfet <span>↗</span></a></div>`; return;
    }
    const qty=cart.reduce((s,x)=>s+x.quantity,0); const total=qty*currentPrice();
    target.innerHTML=`<div class="cart-layout"><div class="cart-items"><article class="cart-item"><div class="cart-thumb"><img src="assets/nighthawk-front.webp" alt="NIGHT HAWK"></div><div><h3 class="cart-item-title">${E.esc(currentName())}</h3><div class="cart-item-sub">Motorize aydınlatma sistemi · NIGHT HAWK</div><div class="cart-item-controls"><div class="small-qty"><button data-cart-action="minus" aria-label="Adedi azalt">−</button><span>${qty}</span><button data-cart-action="plus" aria-label="Adedi artır">+</button></div><button class="remove-link" data-cart-action="remove">Sepetten çıkar</button></div></div><div class="cart-item-price">${money(currentPrice()*qty)}</div></article></div><aside class="cart-summary"><div class="summary-head">SİPARİŞ ÖZETİ</div><div class="summary-line"><span>Ürün adedi</span><b>${qty}</b></div><div class="summary-line"><span>Ara toplam</span><b>${money(total)}</b></div><div class="summary-line"><span>Kargo</span><b>Sipariş öncesi teyit edilir</b></div><div class="summary-total"><span>Toplam</span><b>${money(total)}</b></div><a class="button button-light summary-cta" href="#checkout">Siparişi tamamla <span>↗</span></a><div class="summary-foot"><span>Ödeme yöntemi</span><b>Banka havalesi / EFT</b></div></aside></div>`;
    target.querySelectorAll('[data-cart-action]').forEach(btn=>btn.addEventListener('click',()=>{
      const c=getCart(); if(!c.length)return;
      if(btn.dataset.cartAction==='plus') c[0].quantity=Math.min(20,Number(c[0].quantity)+1);
      if(btn.dataset.cartAction==='minus') c[0].quantity=Math.max(1,Number(c[0].quantity)-1);
      if(btn.dataset.cartAction==='remove') c.length=0;
      E.saveCart(c); updateCartBadge(); renderCart();
    }));
  }
  function renderCheckoutSummary() {
    const cart=getCart(); if(!cart.length){ location.hash='#cart'; return; }
    renderPaymentDetails();
    const qty=cart.reduce((s,x)=>s+x.quantity,0); const total=qty*currentPrice();
    $('checkoutSummary').innerHTML=`<div class="summary-product"><img src="assets/nighthawk-front.webp" alt="NIGHT HAWK"><div class="summary-product-info"><b>${E.esc(currentName())}</b><small>Adet: ${qty}</small><strong>${money(total)}</strong></div></div><div class="summary-line"><span>Ara toplam</span><b>${money(total)}</b></div><div class="summary-line"><span>Kargo</span><b>Sipariş öncesi teyit edilir</b></div>`;
    $('checkoutTotal').textContent=money(total);
  }
  async function createBackendOrder(payload) {
    if (!db) throw new Error('Veritabanı bağlantısı hazır değil. config.js içindeki backend ayarını ve Supabase kurulumunu kontrol et.');
    const {data,error}=await db.functions.invoke('create-order',{body:payload});
    if(error) throw new Error(error.message || 'Sipariş sunucuya gönderilemedi.');
    if(data?.error) throw new Error(data.error);
    return data.order || data;
  }
  function createDemoOrder(payload) {
    const settings=E.getSettings();
    const q=payload.quantity;
    const subtotal=q*Number(settings.price);
    const order={
      id:`local-${Date.now()}`,order_no:E.newOrderNo(),created_at:new Date().toISOString(),order_type:'retail',
      product_id:C.PRODUCT.id,product_name:settings.productName,quantity:q,
      customer_name:payload.customer_name,phone:payload.phone,email:payload.email||'',company:'',
      shipping_address:payload.shipping_address,customer_note:payload.customer_note||'',
      unit_price:Number(settings.price),unit_cost:Number(settings.unitCost),shipping_fee:Number(settings.shippingFee||0),
      shipping_cost:0,packaging_cost:Number(settings.packagingCost||0),discount_total:0,
      subtotal,total:subtotal+Number(settings.shippingFee||0),amount_paid:0,
      payment_method:'bank_transfer',payment_status:'waiting',status:'awaiting_payment',is_test:true
    };
    const orders=E.getOrders(); orders.unshift(order); E.saveOrders(orders);
    return order;
  }
  function renderPaymentDetails(){
    const bank={bankName:liveSettings.bankName||C.BANK_TRANSFER?.bankName||'',accountHolder:liveSettings.accountHolder||C.BANK_TRANSFER?.accountHolder||'',iban:liveSettings.iban||C.BANK_TRANSFER?.iban||''};
    const alert=$('ibanAlert');
    if(bank.iban && bank.accountHolder){
      alert.innerHTML=`<span class="alert-icon">i</span><span><b>${C.TEST_MODE?'TEST HAVALE BİLGİSİ':'HAVALE / EFT BİLGİSİ'}</b><br>${E.esc(bank.bankName||'Banka')} · ${E.esc(bank.accountHolder)}<br><b>${E.esc(bank.iban)}</b>${C.TEST_MODE?'<br>Test modu açık; gerçek ödeme yapma.':''}</span>`;
      alert.style.display='flex';
    }else{
      alert.innerHTML=C.TEST_MODE
        ? '<span class="alert-icon">i</span><span>IBAN bilgileri henüz tanımlanmadı. Test siparişi oluşturabilirsin; gerçek ödeme yapma.</span>'
        : '<span class="alert-icon">i</span><span>IBAN bilgileri henüz tanımlanmadı. Gerçek sipariş alımı için önce yönetim panelinden banka bilgilerini tanımlayın.</span>';
      alert.style.display='flex';
    }
    if(!C.TEST_MODE && (!bank.iban || !bank.accountHolder)){ $('submitOrder').disabled=true; $('submitOrder').title='Önce yönetim panelinden banka bilgilerini tanımlayın.'; }
    else { $('submitOrder').disabled=false; $('submitOrder').title=''; }
  }
  function showSuccess(order) {
    lastOrder=order;
    const orderIsTest=typeof order.is_test==='boolean'?order.is_test:C.TEST_MODE;
    $('successOrderNo').textContent=order.order_no || order.id || 'EVRON';
    $('successText').textContent=orderIsTest ? 'Demo sipariş kaydın bu tarayıcıda oluşturuldu. Gerçek sipariş için canlı sipariş bağlantısı ve IBAN etkinleştirilmelidir.' : 'Sipariş talebin kaydedildi. Havale/EFT bilgisini aşağıda bulabilirsin.';
    const bank={bankName:liveSettings.bankName||C.BANK_TRANSFER?.bankName||'',accountHolder:liveSettings.accountHolder||C.BANK_TRANSFER?.accountHolder||'',iban:liveSettings.iban||C.BANK_TRANSFER?.iban||''};
    const bankBox=$('successBank');
    if(bank.iban && bank.accountHolder){
      bankBox.innerHTML=`<b>${orderIsTest?'TEST BİLGİSİ':'HAVALE / EFT BİLGİSİ'}</b><br>${E.esc(bank.bankName||'Banka')}<br>Hesap sahibi: <b>${E.esc(bank.accountHolder)}</b><br>IBAN: <b>${E.esc(bank.iban)}</b><br>Tutar: <b>${money(order.total)}</b>${orderIsTest?'<br>Test modu açık. Gerçek ödeme yapma.':''}`;
    } else {
      bankBox.innerHTML='<b>IBAN HENÜZ TANIMLANMADI</b><br>Bu test sürümünde yalnızca sipariş akışı denenir. Herhangi bir hesaba ödeme gönderme.';
    }
    $('successBank').style.display='block';
    E.saveCart([]); updateCartBadge(); location.hash='#success';
  }
  async function submitCheckout(event) {
    event.preventDefault(); const form=$('checkoutForm'); const data=new FormData(form);
    if(String(data.get('website')||'').trim()) return;
    if(C.BACKEND_ENABLED){ await loadProductSettings(); if(location.hash==='#checkout')renderCheckoutSummary(); }
    const payload={
      product_id:C.PRODUCT.id,quantity:cartQty(),customer_name:String(data.get('customer_name')||'').trim(),
      phone:String(data.get('phone')||'').trim(),email:String(data.get('email')||'').trim(),
      city:String(data.get('city')||'').trim(),district:String(data.get('district')||'').trim(),
      shipping_address:`${String(data.get('city')||'').trim()} / ${String(data.get('district')||'').trim()} — ${String(data.get('shipping_address')||'').trim()}`,
      customer_note:String(data.get('customer_note')||'').trim(),is_test:Boolean(C.TEST_MODE)
    };
    if(!payload.quantity){location.hash='#cart';return;}
    if(!C.TEST_MODE && !C.BACKEND_ENABLED){ $('checkoutError').textContent='Gerçek sipariş kaydı için merkezi veritabanı bağlantısı etkinleştirilmelidir.'; return; }
    if(!data.get('terms')){ $('checkoutError').textContent='Devam etmek için sipariş koşulunu onaylamalısın.'; return; }
    if(!C.TEST_MODE){
      await loadProductSettings();
      const hasBank=Boolean((liveSettings.iban||C.BANK_TRANSFER?.iban) && (liveSettings.accountHolder||C.BANK_TRANSFER?.accountHolder));
      if(!hasBank){ $('checkoutError').textContent='Sipariş alımı için IBAN ve hesap sahibi bilgileri henüz tanımlanmadı.'; renderPaymentDetails(); return; }
    }
    const btn=$('submitOrder'); btn.disabled=true; btn.innerHTML='Sipariş oluşturuluyor…'; $('checkoutError').textContent='';
    try {
      const order = C.BACKEND_ENABLED ? await createBackendOrder(payload) : createDemoOrder(payload);
      showSuccess(order);
      if(C.BACKEND_ENABLED) toast('Sipariş kaydedildi. Bildirimler sunucu üzerinden gönderildi.');
    } catch(err) {
      $('checkoutError').textContent=err.message || 'Beklenmeyen bir hata oluştu.';
    } finally { btn.disabled=false; btn.innerHTML=C.TEST_MODE?'Test siparişini oluştur <span>↗</span>':'Sipariş talebini oluştur <span>↗</span>'; }
  }
  async function loadProductSettings(){
    if(!db) return;
    try{
      const {data,error}=await db.from('evron_products').select('id,name,unit_price,shipping_fee,packaging_cost').eq('id',C.PRODUCT.id).maybeSingle();
      if(!error && data){liveSettings={...liveSettings,price:Number(data.unit_price),shippingFee:Number(data.shipping_fee||0),packagingCost:Number(data.packaging_cost||0),productName:data.name};updateProductPrice();updateCartBadge();}
      const bankResult=await db.from('evron_public_settings').select('bank_name,account_holder,iban').eq('id',true).maybeSingle();
      if(!bankResult.error && bankResult.data){liveSettings={...liveSettings,bankName:bankResult.data.bank_name||'',accountHolder:bankResult.data.account_holder||'',iban:bankResult.data.iban||''};C.BANK_TRANSFER={bankName:liveSettings.bankName,accountHolder:liveSettings.accountHolder,iban:liveSettings.iban};}
      if(location.hash==='#checkout') renderPaymentDetails();
    }catch(e){console.warn('EVRON product settings not loaded',e);}
  }
  function updateProductPrice(){
    const p=$('productPrice'); if(p)p.textContent=money(currentPrice());
  }
  function init(){
    $('year').textContent=new Date().getFullYear();
    if(!C.TEST_MODE){
      const strip=$('testStrip'); if(strip)strip.innerHTML='<span class="live-dot"></span> EVRON ONLINE STORE <span class="strip-divider">/</span> RESMÎ MAĞAZA <span class="strip-right">BANKA HAVALESİ / EFT</span>';
      const footer=document.querySelector('.footer-bottom span:last-child'); if(footer)footer.textContent='BANKA HAVALESİ / EFT · GÜVENLİ SİPARİŞ KAYDI';
      const checkoutEyebrow=document.querySelector('#page-checkout .eyebrow'); if(checkoutEyebrow)checkoutEyebrow.textContent='SECURE CHECKOUT';
      const safe=$('checkoutSafe'); if(safe)safe.textContent='🔒 Güvenli sipariş kaydı · Kart bilgisi istenmez';
      const terms=$('termsText'); if(terms)terms.textContent='Sipariş bilgilerimin işlenmesini ve havale/EFT ile ödeme akışını kabul ediyorum.';
      $('submitOrder').innerHTML='Sipariş talebini oluştur <span>↗</span>';
    }
    $('mobileMenu').addEventListener('click',()=>{
      const nav=$('mainNav'); const open=!nav.classList.contains('open'); nav.classList.toggle('open',open); $('mobileMenu').setAttribute('aria-expanded',String(open));
    });
    $('cartButton')?.addEventListener('click',()=>location.hash='#cart');
    $('detailQtyMinus')?.addEventListener('click',()=>updateQuantity(detailQty-1));
    $('detailQtyPlus')?.addEventListener('click',()=>updateQuantity(detailQty+1));
    $('addToCart')?.addEventListener('click',()=>{addToCart(detailQty);location.hash='#cart';});
    $('checkoutForm')?.addEventListener('submit',submitCheckout);
    window.addEventListener('hashchange',route);
    updateCartBadge(); updateProductPrice(); route(); loadProductSettings();
  }
  init();
})();
