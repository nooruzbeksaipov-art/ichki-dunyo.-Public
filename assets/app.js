{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Шилтемени көчүрүү */
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Көчүрүлдү'}catch(e){b.textContent=b.dataset.copy}
}));

/* Дем алуу таймери */
const pb=$('pbtn');
if(pb){
 const orb=$('orb'),cue=$('cue'),pt=$('ptime'),pd=$('pdur');let T=null;
 const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
 const stop=()=>{clearInterval(T);T=null;pb.textContent='Баштоо';cue.textContent='Даяр';orb.style.transition='transform 1s';orb.style.transform='scale(.55)';pt.textContent=fmt(+pd.value)};
 pd.addEventListener('change',()=>{if(!T)pt.textContent=fmt(+pd.value)});
 pb.addEventListener('click',()=>{
  if(T){stop();return}
  let left=+pd.value,ph=0,tick=0;pb.textContent='Токтотуу';
  const phase=()=>{const inh=ph===0;cue.textContent=inh?'Дем алыңыз':'Дем чыгарыңыз';orb.style.transition=`transform ${inh?4:6}s ease-in-out`;orb.style.transform=inh?'scale(1)':'scale(.55)'};
  phase();
  T=setInterval(()=>{left--;tick++;pt.textContent=fmt(left);
   if((ph===0&&tick>=4)||(ph===1&&tick>=6)){ph=1-ph;tick=0;phase()}
   if(left<=0){stop();cue.textContent='Бүттү'}},1000);
 });
}
const st=$('steps');
if(st){
 st.addEventListener('click',e=>{const b=e.target.closest('button');if(b)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true')});
 $('sreset').addEventListener('click',()=>st.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false')));
}

/* Издөө */
const sres=$('sres');
if(sres){
 const q=(new URLSearchParams(location.search).get('q')||'').trim();
 document.querySelectorAll('.srch input').forEach(i=>i.value=q);
 if(q){
  $('sinfo').textContent='Изделүүдө…';
  fetch('/search.json').then(r=>r.json()).then(list=>{
   const ql=q.toLowerCase();
   const res=list.map(a=>{const s=(a.t.toLowerCase().includes(ql)?10:0)+(a.l.toLowerCase().includes(ql)?4:0)+(a.b.split(ql).length-1);return [s,a]}).filter(x=>x[0]>0).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
   $('sinfo').textContent=`«${q}» боюнча ${res.length} макала табылды.`;
   sres.innerHTML=res.map(a=>`<a class="item" href="${esc(a.u)}" style="--c:${esc(a.k)}"><h3>${esc(a.t)}</h3><span class="tag">${esc(a.c)} · ${esc(a.m)} мүн</span><p>${esc(a.l)}</p></a>`).join('');
  }).catch(()=>{$('sinfo').textContent='Издөө азыр иштебей жатат. Кийинчерээк аракет кылыңыз.'});
 }
}
}
