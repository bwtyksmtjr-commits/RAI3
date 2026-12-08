(()=> {
const cfg=window.RAI_CONFIG||{},$=id=>document.getElementById(id),money=n=>Number(n||0).toLocaleString('en-US')+' ر.س';
const demoProducts=[
{id:'demo1',name:'ساعة كلاسيكية',price:189,category_name:'الساعات',image:'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700',description:'ساعة أنيقة',stock:10},
{id:'demo2',name:'حقيبة عصرية',price:229,category_name:'الحقائب',image:'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=700',description:'حقيبة يومية',stock:8},
{id:'demo3',name:'عطر فاخر',price:149,category_name:'العطور',image:'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=700',description:'عطر مميز',stock:12},
{id:'demo4',name:'نظارة شمسية',price:99,category_name:'الإكسسوارات',image:'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700',description:'نظارة أنيقة',stock:15},
{id:'demo5',name:'حذاء رياضي',price:279,category_name:'الأحذية',image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700',description:'حذاء مريح',stock:7},
{id:'demo6',name:'سماعات لاسلكية',price:199,category_name:'الإلكترونيات',image:'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700',description:'سماعات لاسلكية',stock:9}
];
let db=null,products=[],categories=[],cart=JSON.parse(localStorage.getItem('rai_cart')||'[]'),favorites=JSON.parse(localStorage.getItem('rai_favorites')||'[]');
const configured=cfg.SUPABASE_URL?.startsWith('https://')&&!cfg.SUPABASE_URL.includes('YOUR-PROJECT')&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes('YOUR_');
if(configured&&window.supabase)db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
async function loadCatalog(){
 if(db){try{let [p,c]=await Promise.all([db.from('products').select('*').eq('active',true).order('created_at',{ascending:false}),db.from('categories').select('*').eq('active',true).order('sort_order')]);if(p.error||c.error)throw(p.error||c.error);products=p.data||[];categories=c.data||[];return}catch(e){console.error(e);}}
 products=JSON.parse(localStorage.getItem('rai_products')||'null')||demoProducts;
 categories=JSON.parse(localStorage.getItem('rai_categories')||'null')||[...new Set(products.map(p=>p.category_name||p.category||'عام'))].map((name,i)=>({id:'local'+i,name,icon:'✦'}));
}
function productCard(p){return `<article class="card product"><img src="${safe(p.image)}" alt="${esc(p.name)}" loading="lazy"><h3>${esc(p.name)}</h3><p class="muted">${esc(p.category_name||p.category||'')}</p><div class="row"><b class="price">${money(p.price)}</b><button class="btn" data-add="${esc(p.id)}">أضف للسلة</button></div><button class="iconbtn" data-fav="${esc(p.id)}" aria-label="إضافة للمفضلة">♡</button></article>`}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),safe=s=>esc(s);
function renderCatalog(){
 const cg=$('categoryGrid'),pg=$('productGrid');if(cg)cg.innerHTML=categories.map(c=>`<a class="card" href="categories.html?category=${encodeURIComponent(c.name)}"><h3>${esc(c.icon||'✦')} ${esc(c.name)}</h3><small class="muted">تصفح القسم ←</small></a>`).join('')||'<p class="empty">لا توجد أقسام حالياً.</p>';
 if(pg){let q=$('searchInput')?.value?.trim().toLowerCase()||'';let list=products.filter(p=>(p.name||'').toLowerCase().includes(q)||(p.category_name||p.category||'').toLowerCase().includes(q));pg.innerHTML=list.map(productCard).join('')||'<p class="empty">لا توجد منتجات حالياً.</p>'}
 const all=$('allProducts');if(all)all.innerHTML=products.map(productCard).join('')||'<p class="empty">لا توجد منتجات حالياً.</p>';
 const cats=$('categoryList');if(cats)cats.innerHTML=categories.map(c=>`<a class="card" href="products.html?category=${encodeURIComponent(c.name)}"><h3>${esc(c.icon||'✦')} ${esc(c.name)}</h3></a>`).join('');
 const fav=$('favoriteGrid');if(fav)fav.innerHTML=products.filter(p=>favorites.includes(String(p.id))).map(productCard).join('')||'<p class="empty">لم تضف منتجات للمفضلة بعد.</p>';
}
function saveCart(){localStorage.setItem('rai_cart',JSON.stringify(cart));renderCart()}
function renderCart(){let count=cart.reduce((s,x)=>s+Number(x.qty||1),0);document.querySelectorAll('[data-cart-count]').forEach(x=>x.textContent=count);let total=cart.reduce((s,x)=>s+Number(x.price)*Number(x.qty||1),0);const lines=$('cartLines');if(lines)lines.innerHTML=cart.map(x=>`<div class="row card"><div><b>${esc(x.name)}</b><small class="muted"> ${money(x.price)} × ${x.qty}</small></div><div><b>${money(x.price*x.qty)}</b><button class="btn danger" data-remove="${esc(x.id)}">حذف</button></div></div>`).join('')||'<p class="empty">السلة فارغة.</p>';if($('cartTotal'))$('cartTotal').textContent=money(total);if($('checkoutTotal'))$('checkoutTotal').textContent=money(total)}
document.addEventListener('click',e=>{let a=e.target.closest('[data-add]');if(a){let p=products.find(x=>String(x.id)===a.dataset.add);if(p){let line=cart.find(x=>String(x.id)===String(p.id));line?line.qty++:cart.push({id:p.id,name:p.name,price:p.price,image:p.image,qty:1});saveCart();alert('تمت إضافة المنتج إلى السلة')}}
let r=e.target.closest('[data-remove]');if(r){cart=cart.filter(x=>String(x.id)!==r.dataset.remove);saveCart()}
let f=e.target.closest('[data-fav]');if(f){let id=f.dataset.fav;favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];localStorage.setItem('rai_favorites',JSON.stringify(favorites));renderCatalog()}
});
if($('searchInput'))$('searchInput').addEventListener('input',renderCatalog);
if($('showAll'))$('showAll').onclick=()=>{$('searchInput').value='';renderCatalog();$('products').scrollIntoView({behavior:'smooth'})};
if($('checkoutForm'))$('checkoutForm').addEventListener('submit',async e=>{e.preventDefault();if(!cart.length){alert('السلة فارغة');return}let f=new FormData(e.currentTarget),order={code:'RAI-'+Date.now().toString().slice(-8),name:f.get('name'),phone:f.get('phone'),city:f.get('city'),address:f.get('address'),national_address:f.get('national_address'),notes:f.get('notes'),items:cart,total:cart.reduce((s,x)=>s+x.price*x.qty,0),status:'بانتظار التأكيد',payment_method:'الدفع عند الاستلام',created_at:new Date().toISOString()};
if(db){let {error}=await db.from('orders').insert(order);if(error){alert('تعذر حفظ الطلب على الخادم: '+error.message);return}}else{let list=JSON.parse(localStorage.getItem('rai_orders')||'[]');list.push(order);localStorage.setItem('rai_orders',JSON.stringify(list));alert('تنبيه: تم حفظ الطلب على هذا الجهاز فقط؛ لم يتم إرساله إلى لوحة الإدارة عبر الإنترنت. اربط Supabase لتفعيل الطلبات المشتركة.')}
localStorage.setItem('rai_last_order',order.code);cart=[];saveCart();$('checkoutResult').innerHTML=`<div class="notice success">تم تسجيل طلبك برقم <b>${esc(order.code)}</b>. ${db?'سيظهر في لوحة الإدارة.':'الحفظ محلي فقط حالياً.'}</div>`;e.currentTarget.reset();});
if($('trackForm'))$('trackForm').onsubmit=async e=>{e.preventDefault();let code=$('trackCode').value.trim(),o=null;if(db){let r=await db.from('orders').select('code,status,created_at,total').eq('code',code).maybeSingle();o=r.data}else o=(JSON.parse(localStorage.getItem('rai_orders')||'[]')).find(x=>x.code===code);$('trackResult').innerHTML=o?`<div class="notice">الطلب: ${esc(o.code)}<br>الحالة: <b>${esc(o.status)}</b><br>الإجمالي: ${money(o.total)}</div>`:'<p class="error">لم يتم العثور على الطلب.</p>'};
if($('contactForm'))$('contactForm').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.currentTarget),m={name:f.get('name'),phone:f.get('phone'),message:f.get('message'),created_at:new Date().toISOString()};if(db){let r=await db.from('messages').insert(m);if(r.error){$('contactResult').textContent='تعذر حفظ الرسالة: '+r.error.message;return}}else{let a=JSON.parse(localStorage.getItem('rai_messages')||'[]');a.push(m);localStorage.setItem('rai_messages',JSON.stringify(a));$('contactResult').textContent='حُفظت الرسالة على هذا الجهاز فقط؛ لن تظهر للإدارة من جهاز آخر حتى تفعيل قاعدة البيانات.';return}$('contactResult').textContent='تم إرسال رسالتك بنجاح.';e.currentTarget.reset()};
(async()=>{await loadCatalog();renderCatalog();renderCart();})();
})();
