const grid=document.getElementById('plansGrid');
const state=document.getElementById('accountState');
document.getElementById('year').textContent=new Date().getFullYear();
const esc=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let me=null;
async function load(){
  try{
    const [plansRes,meRes]=await Promise.all([fetch('/api/subscription/plans'),fetch('/api/me')]);
    if(!plansRes.ok)throw new Error('לא ניתן לטעון את מסלולי המנוי');
    const plans=await plansRes.json();
    me=meRes.ok?await meRes.json():null;
    const sub=me?.subscription||{};
    state.textContent=me?(`מחוברים לחשבון ${me.username}`+(sub.status==='active'&&sub.planId?' · מנוי פעיל: '+sub.planId.toUpperCase():sub.pendingPlanId?' · ממתין להשלמת תשלום: '+sub.pendingPlanId.toUpperCase():'')):'כדי לשמור בחירת מסלול, יש להתחבר לחשבון CLIPS STUDIO.';
    grid.innerHTML=plans.map((p)=>card(p,sub)).join('');
    grid.querySelectorAll('[data-plan]').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.plan,b)));
  }catch(e){state.classList.add('error');state.textContent=e.message;}
}
function card(p,sub){
  const isCurrent=sub.status==='active'&&sub.planId===p.id;
  const isPending=sub.pendingPlanId===p.id&&sub.status!=='active';
  const features=p.features.map(f=>`<li><span class="feature-check">${f.status==='available'?'✓':'◷'}</span><span>${esc(f.name)}</span>${f.status==='soon'?'<b class="feature-soon">בקרוב</b>':''}</li>`).join('');
  const buttonText=isCurrent?'המסלול הפעיל שלך':isPending?'נבחר · ממתין לתשלום':me?'בחירת המסלול':'התחברות לבחירת מסלול';
  return `<article class="plan-card ${p.popular?'featured':''} ${p.id==='pro'?'pro':''}">${p.popular?'<div class="plan-ribbon">הכי פופולרי</div>':''}<div class="plan-kicker">CLIPS STUDIO PLAN</div><div class="plan-name">${esc(p.name)}</div><div class="plan-audience">${esc(p.audience)}</div><p class="plan-desc">${esc(p.description)}</p><div class="price-row"><span class="price-currency">$</span><span class="price">${Number(p.price).toFixed(2)}</span><span class="price-period">לחודש</span></div><button class="plan-select" data-plan="${esc(p.id)}" ${isCurrent||isPending?'disabled':''}>${buttonText}</button><div class="plan-list-title">מה כלול במסלול?</div><ul class="plan-features">${features}</ul><div class="plan-foot">חיוב חודשי · התשלום יופעל לאחר חיבור ספק סליקה ואימות העסקה.</div></article>`;
}
async function choose(planId,button){
  if(!me){window.location.href='/editor';return;}
  button.disabled=true;button.textContent='שומר בחירה...';
  try{
    const r=await fetch('/api/subscription/select',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({planId})});
    const data=await r.json();
    if(!r.ok)throw new Error(data.error||'לא ניתן לשמור את הבחירה');
    state.textContent=data.message||'בחירת המסלול נשמרה.';
    state.classList.remove('error');
    await load();
  }catch(e){state.classList.add('error');state.textContent=e.message;button.disabled=false;button.textContent='נסו שוב';}
}
load();
