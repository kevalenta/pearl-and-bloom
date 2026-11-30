const cart=[];
const cartDrawer=document.getElementById('cartDrawer');
const overlay=document.getElementById('overlay');
const cartItems=document.getElementById('cartItems');
const cartTotal=document.getElementById('cartTotal');
const cartCount=document.getElementById('cartCount');

function openCart(){
  if(cartDrawer) cartDrawer.classList.add('open');
  if(overlay) overlay.classList.add('open');
}
function closeCart(){
  if(cartDrawer) cartDrawer.classList.remove('open');
  if(overlay) overlay.classList.remove('open');
}

const cartOpen=document.getElementById('cartOpen');
const cartClose=document.getElementById('cartClose');
if(cartOpen) cartOpen.addEventListener('click',openCart);
if(cartClose) cartClose.addEventListener('click',closeCart);
if(overlay) overlay.addEventListener('click',closeCart);

function renderCart(){
  if(cartCount) cartCount.textContent=cart.length;
  if(!cartItems || !cartTotal) return;
  if(!cart.length){
    cartItems.innerHTML='<p>Your cart is empty.</p>';
    cartTotal.textContent='$0.00';
    return;
  }
  cartItems.innerHTML=cart.map((x,i)=>`<div class="cart-row"><span>${x.name}</span><span>$${x.price.toFixed(2)} <button onclick="removeItem(${i})">×</button></span></div>`).join('');
  cartTotal.textContent='$'+cart.reduce((a,b)=>a+b.price,0).toFixed(2);
}
window.removeItem=i=>{cart.splice(i,1);renderCart();};

// ---- Products: loaded from the shop database (managed on the admin page) ----
function escapeHtml(t){return String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function productCard(p){
  const photo=p.photo?`<img class="main" src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" loading="lazy">`:'<div class="no-photo">🌸</div>';
  // optional second photo: a small thumbnail in the bottom-left corner
  const photo2=p.photo2?`<img class="photo-alt" src="${escapeHtml(p.photo2)}" alt="" loading="lazy">`:'';
  const photos=[p.photo,p.photo2].filter(Boolean);
  const zoom=photos.length?` data-photos="${escapeHtml(JSON.stringify(photos))}" title="Tap to see it bigger"`:'';
  const low=!p.sold_out && p.stock!==null && p.stock!==undefined && p.stock<=3;
  const soldOut=p.sold_out?'<span class="product-badge sold-out">Sold out</span>':(low?`<span class="product-badge low">Only ${p.stock} left</span>`:'');
  const btn=p.sold_out
    ?`<button class="add-btn" disabled>Sold out</button>`
    :`<button class="add-btn" data-product="${escapeHtml(p.name)}" data-price="${Number(p.price).toFixed(2)}" data-stock="${p.stock??''}">🛒 Add to Cart</button>`;
  const desc=p.description?`<p class="product-desc">${escapeHtml(p.description)}</p>`:'';
  return `<article class="product-card" data-category="${escapeHtml(p.category)}" data-name="${escapeHtml((p.name+' '+(p.keywords||'')).toLowerCase())}">
    <div class="product-photo real-photo"${zoom}>${soldOut}<button class="fav-btn" aria-label="Favorite">♡</button>${photo}${photo2}</div>
    <div class="product-body"><h3>${escapeHtml(p.name)}</h3>${desc}<p class="product-price">$${Number(p.price).toFixed(2)}</p>${btn}</div>
  </article>`;
}
function wireProductButtons(){
  document.querySelectorAll('.add-btn[data-product]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const name=btn.dataset.product;
      const stock=btn.dataset.stock===''?null:Number(btn.dataset.stock);
      const inCart=cart.filter(x=>x.name===name).length;
      if(stock!==null && inCart>=stock){
        alert(stock===0?`Sorry, ${name} is sold out. 🌸`:`Only ${stock} of ${name} left, and you already have ${inCart} in your cart. 🌸`);
        return;
      }
      cart.push({name,price:Number(btn.dataset.price)});
      renderCart();
      openCart();
    });
  });
  document.querySelectorAll('.fav-btn').forEach(btn=>{
    btn.addEventListener('click',e=>{
      e.stopPropagation();
      btn.classList.toggle('saved');
      btn.textContent=btn.classList.contains('saved')?'♥':'♡';
    });
  });
  document.querySelectorAll('.real-photo[data-photos]').forEach(box=>{
    box.addEventListener('click',()=>openPhotoView(JSON.parse(box.dataset.photos),box.querySelector('img.main')?.alt||''));
  });
}

// ----- big photo view: click a product photo, hover (or drag on a phone) to zoom in
let photoView=null;
function openPhotoView(photos,name){
  if(!photoView){
    photoView=document.createElement('div');
    photoView.className='photo-view';
    photoView.innerHTML=`<div class="photo-view-box">
      <button class="photo-view-close" aria-label="Close">✕</button>
      <div class="photo-view-stage"><img alt=""></div>
      <div class="photo-view-thumbs"></div>
      <p class="photo-view-hint">Move your mouse over the photo to zoom in · drag on a phone</p>
    </div>`;
    document.body.appendChild(photoView);
    const stage=photoView.querySelector('.photo-view-stage'),img=stage.querySelector('img');
    const close=()=>{photoView.classList.remove('open');document.body.style.overflow='';};
    photoView.querySelector('.photo-view-close').addEventListener('click',close);
    photoView.addEventListener('click',e=>{if(e.target===photoView) close();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape') close();});
    // zoom follows the pointer: the point under the cursor stays under the cursor
    const zoomAt=(x,y)=>{
      const r=stage.getBoundingClientRect();
      const px=Math.max(0,Math.min(100,(x-r.left)/r.width*100)),py=Math.max(0,Math.min(100,(y-r.top)/r.height*100));
      img.style.transformOrigin=`${px}% ${py}%`; img.style.transform='scale(2.5)';
    };
    stage.addEventListener('mousemove',e=>zoomAt(e.clientX,e.clientY));
    stage.addEventListener('mouseleave',()=>{img.style.transform='';});
    stage.addEventListener('touchstart',e=>{zoomAt(e.touches[0].clientX,e.touches[0].clientY);},{passive:true});
    stage.addEventListener('touchmove',e=>{e.preventDefault();zoomAt(e.touches[0].clientX,e.touches[0].clientY);},{passive:false});
    stage.addEventListener('touchend',()=>{img.style.transform='';});
  }
  const img=photoView.querySelector('.photo-view-stage img'),thumbs=photoView.querySelector('.photo-view-thumbs');
  const show=i=>{img.src=photos[i];img.alt=name;img.style.transform='';thumbs.querySelectorAll('img').forEach((t,j)=>t.classList.toggle('on',i===j));};
  thumbs.innerHTML=photos.length>1?photos.map(p=>`<img src="${escapeHtml(p)}" alt="">`).join(''):'';
  thumbs.querySelectorAll('img').forEach((t,i)=>t.addEventListener('click',()=>show(i)));
  show(0);
  photoView.classList.add('open'); document.body.style.overflow='hidden';
}
async function loadProducts(){
  const grid=document.getElementById('productGrid');
  if(!grid) return;
  try{
    const res=await fetch('/api/products');
    const products=await res.json();
    grid.innerHTML=products.length?products.map(productCard).join(''):'<p class="grid-note">New goodies coming soon! ♡</p>';
  }catch(err){
    grid.innerHTML='<p class="grid-note">Could not load the shop right now. Please refresh.</p>';
  }
  wireProductButtons();
  // re-apply whatever filter/search is active
  const active=document.querySelector('.filter.active');
  if(active && active.dataset.filter!=='all') active.click();
}
loadProducts();

const customForm=document.getElementById('customForm');
if(customForm){
  customForm.addEventListener('submit',e=>{
    e.preventDefault();
    const item=document.getElementById('customItem')?.value || 'Bracelet';
    const colors=document.getElementById('customColors')?.value || '';
    const textValue=(document.getElementById('customText')?.value || '').trim();
    const charms=document.getElementById('customCharms')?.value || '';
    const base={Bracelet:10,Necklace:16,Keychain:8}[item] || 0;
    cart.push({name:`Custom ${item} — ${colors}${charms?' — Charms: '+charms:''}${textValue?' — '+textValue:''}`,price:base+(textValue?1:0)});
    renderCart();
    openCart();
    e.target.reset();
  });
}

const searchInput=document.getElementById('searchInput');
if(searchInput){
  searchInput.addEventListener('input',e=>{
    const q=e.target.value.toLowerCase();
    document.querySelectorAll('.product-card').forEach(card=>{
      card.style.display=(card.dataset.name || '').toLowerCase().includes(q)?'block':'none';
    });
  });
}

document.querySelectorAll('.filter').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.filter').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const f=btn.dataset.filter;
    let visibleCount=0;
    document.querySelectorAll('.product-card').forEach(card=>{
      const show=(f==='all'||card.dataset.category===f);
      card.style.display=show?'block':'none';
      if(show) visibleCount++;
    });
    let msg=document.getElementById('comingSoonMessage');
    if(!msg){
      msg=document.createElement('div');
      msg.id='comingSoonMessage';
      msg.style.cssText='display:none;grid-column:1/-1;text-align:center;padding:55px 20px;font-size:28px;font-weight:700;color:#8b6f87;background:#fff7fb;border-radius:24px;border:2px dashed #f2c9dc;';
      msg.innerHTML='Coming soon! ♡<div style="font-size:15px;font-weight:400;margin-top:8px;color:#9b8998">New Pearl &amp; Bloom goodies are on the way.</div>';
      document.getElementById('productGrid').appendChild(msg);
    }
    msg.style.display=(f!=='all' && visibleCount===0)?'block':'none';
  });
});

renderCart();

// ---- Customer reviews ----
const reviewForm=document.getElementById('reviewForm');
if(reviewForm){
  const reviewGrid=document.getElementById('reviewGrid');
  const reviewRating=document.getElementById('reviewRating');
  const reviewComment=document.getElementById('reviewComment');
  const reviewStatus=document.getElementById('reviewStatus');
  const postButton=reviewForm.querySelector('button[type="submit"]');
  let pendingReview;

  function showReview(review){
    const id=String(review.id);
    const next=Array.from(reviewGrid.children).find(card=>!card.dataset.reviewId || Number(card.dataset.reviewId)<=review.id);
    if(next?.dataset.reviewId===id) return;

    const card=document.createElement('blockquote');
    card.dataset.reviewId=id;
    const stars=document.createElement('span');
    stars.className='review-stars-display';
    stars.setAttribute('role','img');
    stars.setAttribute('aria-label',`${review.rating} out of 5 stars`);
    stars.textContent='★'.repeat(review.rating)+'☆'.repeat(5-review.rating);
    const comment=document.createElement('p');
    comment.className='review-comment';
    comment.textContent=review.comment;
    card.append(stars,comment);
    reviewGrid.insertBefore(card,next || null);
  }

  fetch('/api/reviews').then(async response=>{
    if(!response.ok) return;
    const {reviews}=await response.json();
    reviews.forEach(showReview);
  }).catch(()=>{});

  reviewForm.addEventListener('submit',async event=>{
    event.preventDefault();
    if(postButton.disabled) return;
    const rating=Number(new FormData(reviewForm).get('rating'));
    const comment=reviewComment.value.trim();
    if(!comment){
      reviewStatus.textContent='Please write a review before posting.';
      reviewComment.focus();
      return;
    }
    if(pendingReview?.rating!==rating || pendingReview.comment!==comment){
      pendingReview={submissionId:crypto.randomUUID(),rating,comment};
    }

    postButton.disabled=true;
    reviewRating.disabled=true;
    reviewComment.readOnly=true;
    reviewStatus.textContent='Posting your review…';
    try{
      const response=await fetch('/api/reviews',{
        method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(pendingReview)
      });
      const data=await response.json();
      if(!response.ok){
        reviewStatus.textContent=data.error || 'Could not post your review. Please try again.';
        return;
      }
      showReview(data.review);
      pendingReview=undefined;
      reviewForm.reset();
      reviewStatus.textContent='Thank you! Your review has been posted.';
    }catch{
      reviewStatus.textContent='Could not post your review. Please try again.';
    }finally{
      postButton.disabled=false;
      reviewRating.disabled=false;
      reviewComment.readOnly=false;
    }
  });
}

const selectedColors=[];
document.querySelectorAll('.color-dot').forEach(dot=>{
  dot.addEventListener('click',()=>{
    const color=dot.dataset.color;
    dot.classList.toggle('selected');
    if(dot.classList.contains('selected')) selectedColors.push(color);
    else {
      const i=selectedColors.indexOf(color);
      if(i>-1) selectedColors.splice(i,1);
    }
    document.getElementById('customColors').value=selectedColors.join(', ');
  });
});
const giftCheck=document.getElementById('giftCheck');
const giftWrap=document.getElementById('giftMessageWrap');
if(giftCheck) giftCheck.addEventListener('change',()=>giftWrap.style.display=giftCheck.checked?'grid':'none');

const selectedCharms=[];
document.querySelectorAll('.charm-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const charm=btn.dataset.charm;
    btn.classList.toggle('selected');
    if(btn.classList.contains('selected')) selectedCharms.push(charm);
    else{
      const i=selectedCharms.indexOf(charm);
      if(i>-1) selectedCharms.splice(i,1);
    }
    document.getElementById('customCharms').value=selectedCharms.join(', ');
  });
});

(function(){
 // ---- Checkout: send the order to our own backend (/api/order) ----
 const checkout=document.getElementById('checkoutBtn');
 const checkoutOverlay=document.getElementById('checkoutOverlay');
 const checkoutForm=document.getElementById('orderCheckoutForm');
 const checkoutSummary=document.getElementById('checkoutSummary');
 const cancelCheckout=document.getElementById('cancelCheckout');
 const placeOrderBtn=document.getElementById('placeOrderBtn');
 const checkoutError=document.getElementById('checkoutError');
 const confirmBox=document.getElementById('orderConfirmOverlay');
 const numberBox=document.getElementById('newOrderNumber');
 const payBox=document.getElementById('payBox');
 const done=document.getElementById('closeOrderConfirm');

 // Fill these in when the Venmo QR is ready: image goes in img/venmo-qr.png
 const VENMO_HANDLE='@Melissa-Valenta-1';
 const VENMO_QR='img/venmo-qr.png';

 // The three ways an order can get to you. The same list lives in src/index.js,
 // and the price the customer really pays is the one the server looks up there.
 const SHIPPING={
   local:{label:'Free local delivery (Palmas Del Mar)',price:0},
   first:{label:'First Class Mail (not trackable)',price:2},
   ground:{label:'USPS Ground Advantage (trackable)',price:7}
 };
 const shippingInputs=document.querySelectorAll('#shippingChoices input[name="shipping"]');

 function pickedShipping(){
   const chosen=document.querySelector('#shippingChoices input[name="shipping"]:checked');
   return chosen?chosen.value:'';
 }
 function subtotal(){return cart.reduce((a,b)=>a+b.price,0);}
 function shippingCost(){return SHIPPING[pickedShipping()]?SHIPPING[pickedShipping()].price:0;}
 function orderTotal(){return subtotal()+shippingCost();}
 function showError(msg){checkoutError.textContent=msg;checkoutError.style.display='block';}

 function renderSummary(){
   const key=pickedShipping();
   const ship=key?`${SHIPPING[key].label} — $${SHIPPING[key].price.toFixed(2)}`:'Pick one above';
   checkoutSummary.innerHTML='<strong>Order:</strong><br>'
     +cart.map(x=>`${x.name} — $${x.price.toFixed(2)}`).join('<br>')
     +`<br><br>Subtotal: $${subtotal().toFixed(2)}<br>Shipping: ${ship}`
     +`<br><br><strong>Total: $${orderTotal().toFixed(2)}</strong>`;
 }
 shippingInputs.forEach(input=>input.addEventListener('change',renderSummary));

 function showCheckout(){
   if(!cart.length){alert('Your cart is empty! 🌸');return;}
   renderSummary();
   checkoutError.style.display='none';
   checkoutOverlay.classList.add('open');
   checkoutOverlay.setAttribute('aria-hidden','false');
 }
 function hideCheckout(){checkoutOverlay.classList.remove('open');checkoutOverlay.setAttribute('aria-hidden','true');}
 if(checkout) checkout.addEventListener('click',showCheckout);
 if(cancelCheckout) cancelCheckout.addEventListener('click',hideCheckout);
 if(checkoutOverlay) checkoutOverlay.addEventListener('click',e=>{if(e.target===checkoutOverlay)hideCheckout();});

 function showConfirmation(number,total){
   numberBox.textContent=number;
   if(VENMO_HANDLE){
     const payUrl=`https://venmo.com/${VENMO_HANDLE.replace('@','')}?txn=pay&amount=${total.toFixed(2)}&note=${encodeURIComponent(number)}`;
     payBox.innerHTML=`<p><strong>Total: $${total.toFixed(2)}</strong></p><p>Pay with Venmo to <strong>${VENMO_HANDLE}</strong> and put <strong>${number}</strong> in the note.</p><p><a class="primary venmo-btn" href="${payUrl}" target="_blank" rel="noopener">Open Venmo to pay</a></p><img src="${VENMO_QR}" alt="Venmo QR code for ${VENMO_HANDLE}" class="venmo-qr">`;
   } else {
     payBox.innerHTML=`<p><strong>Total: $${total.toFixed(2)}</strong></p><p>We'll email you about payment and shipping. 💕</p>`;
   }
   hideCheckout();
   confirmBox.classList.add('open');
 }

 if(checkoutForm){
   checkoutForm.addEventListener('submit',async function(e){
     e.preventDefault();
     if(!cart.length){hideCheckout();alert('Your cart is empty! 🌸');return;}
     const val=id=>document.getElementById(id).value.trim();
     const order={
       customer:val('orderName'), email:val('orderEmail'), phone:val('orderPhone'),
       address:val('orderAddress'), city:val('orderCity'), state:val('orderState'), zip:val('orderZip'),
       notes:val('orderNotes'), website:val('orderWebsite'),
       shipping:pickedShipping(),
       items:cart.map(x=>({name:x.name,price:x.price}))
     };
     if(!order.customer||!order.email.includes('@')||!order.address||!order.city||!order.state||!order.zip){
       showError('Please fill in every shipping field.');return;
     }
     if(!order.shipping){
       showError('Please pick a shipping option.');return;
     }
     placeOrderBtn.disabled=true; placeOrderBtn.textContent='Sending...';
     checkoutError.style.display='none';
     try{
       const res=await fetch('/api/order',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(order)});
       const data=await res.json();
       if(!res.ok||!data.ok){ if(data.stock) loadProducts(); throw new Error(data.error||'Something went wrong.'); }
       showConfirmation(data.number,data.total);
       loadProducts();
       checkoutForm.reset();
       renderSummary();
     }catch(err){
       showError(err.message||"We couldn't send the order. Please try again.");
     }finally{
       placeOrderBtn.disabled=false; placeOrderBtn.textContent='Place order';
     }
   });
 }
 if(done) done.addEventListener('click',function(){
   confirmBox.classList.remove('open');
   cart.length=0; renderCart(); closeCart();
 });

 // ---- Track an order ----
 const trackForm=document.getElementById('trackForm');
 const trackResult=document.getElementById('trackResult');
 if(trackForm){
   trackForm.addEventListener('submit',async function(e){
     e.preventDefault();
     const number=document.getElementById('trackNumber').value.trim();
     const email=document.getElementById('trackEmail').value.trim();
     trackResult.hidden=false; trackResult.textContent='Looking...';
     try{
       const res=await fetch(`/api/order?number=${encodeURIComponent(number)}&email=${encodeURIComponent(email)}`);
       const data=await res.json();
       if(!res.ok) throw new Error(data.error||'Not found.');
       const when=new Date(data.placed).toLocaleDateString();
       const labels={new:'Received 🌸',paid:'Paid 💕',shipped:'Shipped 📬',done:'Delivered ✨'};
       const shipLine=data.shipping?`<br>Shipping: ${data.shipping} — $${data.shippingCost.toFixed(2)}`:'';
       trackResult.innerHTML=`<strong>${data.number}</strong> · placed ${when}<br>Status: <strong>${labels[data.status]||data.status}</strong><br>`+data.items.map(i=>`${i.name} — $${i.price.toFixed(2)}`).join('<br>')+shipLine+`<br><strong>Total: $${data.total.toFixed(2)}</strong>`;
     }catch(err){
       trackResult.textContent=err.message||'Something went wrong.';
     }
   });
 }
})();
