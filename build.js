// Сайтты курат: content/ → dist/. Көз карандылыгы жок: `node build.js`
const fs=require('fs'),path=require('path');
const R=__dirname,OUT=path.join(R,'dist');
const rd=p=>JSON.parse(fs.readFileSync(path.join(R,p),'utf8'));
const SITE=rd('content/settings/site.json'),TOPICS=rd('content/settings/topics.json').items;
const MYTHS=rd('content/settings/myths.json').items,GLOSS=rd('content/settings/glossary.json').items,FAQ=rd('content/settings/faq.json').items;
const BASE=(process.env.URL||SITE.url||'https://ichkidunyo.netlify.app').replace(/\/$/,'');
const REPO=(process.env.REPOSITORY_URL||'').replace(/^https:\/\/github\.com\//,'').replace(/\.git$/,'');
const NAME=SITE.name||'Ички дүйнө';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=v=>(Array.isArray(v)?v:[]).map(x=>typeof x==='string'?x:(x&&(x.item||x.text||Object.values(x)[0]))||'').map(s=>String(s).trim()).filter(Boolean);
const tp=id=>TOPICS.find(t=>t.id===id)||TOPICS[0];

/* Markdown → HTML (escape алгач) */
function inl(s){
 return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g,'$1<i>$2</i>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+|\/[^)\s]*)\)/g,(m,t,u)=>`<a href="${u}"${u.startsWith('http')?' rel="noopener"':''}>${t}</a>`);
}
function md(src){
 const out=[];let p=[],list=null,q=[];
 const fp=()=>{if(p.length){out.push('<p>'+p.map(inl).join('<br>')+'</p>');p=[]}};
 const fl=()=>{if(list){out.push(`<${list.t}>`+list.items.map(x=>'<li>'+inl(x)+'</li>').join('')+`</${list.t}>`);list=null}};
 const fq=()=>{if(q.length){out.push('<div class="tip">'+q.map(inl).join(' ')+'</div>');q=[]}};
 for(const raw of String(src||'').replace(/\r/g,'').split('\n')){
  const l=raw.trim();let m;
  if(!l){fp();fl();fq();continue}
  if((m=l.match(/^(#{1,4})\s+(.*)$/))){fp();fl();fq();const n=Math.min(4,Math.max(2,m[1].length));out.push(`<h${n}>${inl(m[2])}</h${n}>`)}
  else if((m=l.match(/^[-*]\s+(.*)$/))){fp();fq();if(!list||list.t!=='ul'){fl();list={t:'ul',items:[]}}list.items.push(m[1])}
  else if((m=l.match(/^\d+[.)]\s+(.*)$/))){fp();fq();if(!list||list.t!=='ol'){fl();list={t:'ol',items:[]}}list.items.push(m[1])}
  else if(l.startsWith('>')){fp();fl();q.push(l.replace(/^>\s?/,''))}
  else{fl();fq();p.push(l)}
 }
 fp();fl();fq();return out.join('\n');
}

/* Макалалар */
const ARTS=fs.readdirSync(path.join(R,'content/articles')).filter(f=>f.endsWith('.json')).map(f=>{
 const a=rd('content/articles/'+f);const slug=f.replace(/\.json$/,'');
 const words=String((a.lead||'')+' '+(a.body||'')).split(/\s+/).length;
 return {slug,title:String(a.title||slug),topic:String(a.topic||TOPICS[0].id),lead:String(a.lead||''),key:arr(a.key),body:String(a.body||''),sources:arr(a.sources),author:String(a.author||''),date:String(a.date||'').slice(0,10),updated:String(a.updated||a.date||'').slice(0,10),draft:!!a.draft,min:Math.max(2,Math.round(words/150))};
}).filter(a=>!a.draft).sort((x,y)=>x.slug.localeCompare(y.slug));
/* тема ичиндеги тартип: content/settings/topics.json'дагы тартип, андан кийин дата */
const byTopic=id=>ARTS.filter(a=>a.topic===id).sort((x,y)=>(x.date||'').localeCompare(y.date||'')||x.title.localeCompare(y.title,'ky'));
const url=a=>`/makala/${a.slug}/`;

/* Шаблон */
const NAV=[['/temalar/','Темалар'],['/konugular/','Көнүгүүлөр'],['/suroo-joop/','Суроо-жооп'],['/izdoo/','Издөө']];
function page({title,desc,path:p,body,hero='',type='website',ld=null,noindex=false}){
 const full=title?`${title} — ${NAME}`:`${NAME} — психология кыргызча`;
 const can=BASE+p;
 return `<!DOCTYPE html>
<html lang="ky">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(can)}">
${noindex?'<meta name="robots" content="noindex">':''}
<meta property="og:title" content="${esc(title||NAME)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${esc(can)}">
<meta property="og:site_name" content="${esc(NAME)}">
<meta property="og:locale" content="ky_KG">
<meta property="og:image" content="${BASE}/assets/og.png">
${SITE.googleVerification?`<meta name="google-site-verification" content="${esc(SITE.googleVerification)}">`:''}
${SITE.yandexVerification?`<meta name="yandex-verification" content="${esc(SITE.yandexVerification)}">`:''}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/icon-96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="/assets/icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@600;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css">
${ld?`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>`:''}
</head>
<body>
<a class="skip" href="#main">Негизги мазмунга өтүү</a>
<header><div class="w">
<nav><a class="logo" href="/">${esc(NAME)}</a>${NAV.map(n=>`<a href="${n[0]}"${p.startsWith(n[0])?' aria-current="page"':''}>${n[1]}</a>`).join('')}<a class="add" href="/sunush/">Макала сунуштоо</a></nav>
${hero}
</div></header>
<main class="w" id="main">${body}</main>
<footer><div class="w">
<p><b>Эскертүү.</b> Бул сайттагы маалымат таанып-билүү үчүн берилет жана адистин кеңешин алмаштырбайт.</p>
<nav class="fnav"><a href="/biz-jonundo/">Биз жөнүндө</a><a href="/mifter/">Мифтер жана фактылар</a><a href="/sozduk/">Сөздүк</a><a href="/suroo-joop/">Суроо-жооп</a><a href="/sunush/">Макала сунуштоо</a></nav>
<p class="small">© ${new Date().getFullYear()} ${esc(NAME)}</p>
</div></footer>
<script src="/assets/app.js" defer></script>
</body>
</html>`;
}
const NOTE='<p class="note">Бул макала жалпы маалымат берет. Жагдайыңыз узакка созулса же жашооңузга тоскоол болсо, адиске кайрылыңыз.</p>';
const SRCH=`<form class="srch" role="search" action="/izdoo/" method="get"><input name="q" type="search" placeholder="Издөө: уйку, ачуу, бала, адат…" aria-label="Сайттан издөө"><button class="btn a" type="submit">Издөө</button></form>`;
const ph=(h,p)=>`<div class="ph"><h1>${h}</h1>${p?`<p>${p}</p>`:''}${SRCH}</div>`;
const card=a=>{const t=tp(a.topic);return `<a class="item" href="${url(a)}" style="--c:${esc(t.color)}"><h3>${esc(a.title)}</h3><span class="tag">${esc(t.short)} · ${a.min} мүн</span><p>${esc(a.lead)}</p></a>`};
const topicCards=()=>`<div class="topics">${TOPICS.map(t=>`<a class="topic" href="/tema/${esc(t.id)}/" style="--c:${esc(t.color)}"><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p><span>${byTopic(t.id).length} макала →</span></a>`).join('')}</div>`;
const pick=slugs=>slugs.map(s=>ARTS.find(a=>a.slug===s)).filter(Boolean);
const findT=t=>ARTS.find(a=>a.title.startsWith(t));

const HERO_SVG=`<svg viewBox="0 0 420 380" role="img" aria-label="Адамдын баш сүлөтү, ичинде психологиянын темалары"><circle cx="236" cy="190" r="172" fill="#fff" opacity=".06"/><path d="M150 360C150 320 140 300 120 285C95 266 88 240 98 225L84 205C80 198 84 192 92 190L104 186C98 160 102 120 128 88C160 48 215 30 266 40C330 52 372 108 368 170C365 222 336 254 314 272C302 282 300 300 304 360Z" fill="#fff" opacity=".12"/><path d="M200 120C240 110 260 140 296 132M210 222C240 240 270 210 300 226M200 120C190 170 205 190 210 222M296 132C315 170 310 200 300 226" stroke="#fff" stroke-width="2.5" fill="none" opacity=".35" stroke-dasharray="4 6"/><g font-family="Inter,sans-serif" font-size="14.5" font-weight="700" text-anchor="middle"><circle cx="200" cy="120" r="46" fill="#ff6b4a"/><text x="200" y="125" fill="#1a0d08">Стресс</text><circle cx="296" cy="132" r="42" fill="#2f7de1"/><text x="296" y="137" fill="#fff">Мамиле</text><circle cx="210" cy="222" r="40" fill="#e0a100"/><text x="210" y="227" fill="#1a0d08">Бала</text><circle cx="300" cy="226" r="46" fill="#14a37f"/><text x="300" y="231" fill="#fff">Өнүгүү</text></g></svg>`;

/* Чыгаруу */
fs.rmSync(OUT,{recursive:true,force:true});
const files=[];
function emit(p,html,prio){const dir=path.join(OUT,p);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),html);if(prio!==null)files.push([p,prio])}

// Башкы бет
const popular=[findT('Тез тынчтануу'),findT('Истерика'),findT('Ата-эне чет өлкөдө'),findT('Депрессия:'),findT('Кийинкиге калтыруу')].filter(Boolean);
emit('/',page({title:'',path:'/',desc:`${SITE.tagline}. Стресс, мамилелер, бала тарбиясы, депрессия, миграция жана өзүн-өзү өнүктүрүү боюнча ${ARTS.length} макала.`,
 ld:{'@context':'https://schema.org','@type':'WebSite',name:NAME,alternateName:['Ички дүйнө — психология кыргызча','Ichki duino'],url:BASE+'/',inLanguage:'ky',potentialAction:{'@type':'SearchAction',target:BASE+'/izdoo/?q={q}','query-input':'required name=q'}},
 hero:`<div class="hero"><div><h1>${esc(SITE.tagline)}</h1><p>Стресс, мамилелер, бала тарбиясы, депрессия, миграция жана өзүн-өзү өнүктүрүү боюнча ${ARTS.length} макала. Ар бири илимий изилдөөлөргө таянат жана бүгүн эле колдоно турган кеңештерди берет.</p>${SRCH}</div>${HERO_SVG}</div>`,
 body:`<section id="temalar"><h2>Темалар</h2>${topicCards()}</section>
 <section style="padding-top:0"><div class="quick"><a href="/konugular/"><b>Көнүгүүлөр</b>Дем алуу таймери, «5-4-3-2-1» ыкмасы жана башка тез тынчтануу куралдары.</a><a href="/mifter/"><b>Мифтер жана фактылар</b>«Мээнин 10%ы», «21 күн», «ачууну чыгарып салуу» — илим эмне дейт?</a><a href="/suroo-joop/"><b>Суроо-жооп</b>Психологго баруу уят эмеспи? Онлайн психолог натыйжалуубу? Көп берилүүчү суроолор.</a></div></section>
 <section><h2>Окурмандар көп окуган</h2><div class="list">${popular.map(card).join('')}</div></section>
 <section class="band"><h2>Билимиңиз менен бөлүшүңүз</h2><p>Психолог, студент же жөн гана бул тема кызыктырган адамсызбы? Макала сунуштаңыз — ал каралып чыккандан кийин сайтка жарыяланат.</p><a class="btn a" href="/sunush/">Макала сунуштоо</a></section>`}),'1.0');

emit('/temalar/',page({title:'Бардык темалар',path:'/temalar/',desc:'Психология боюнча бардык темалар: стресс, мамилелер, бала, депрессия, миграция, буллинг, өспүрүмдөр, улгайган ата-эне, жумуш жана санариптик гигиена.',hero:ph('Бардык темалар',''),body:`<section>${topicCards()}</section>`}),'0.8');

for(const t of TOPICS){
 const A=byTopic(t.id);
 emit(`/tema/${t.id}/`,page({title:t.name,path:`/tema/${t.id}/`,desc:t.desc,hero:ph(esc(t.name),esc(t.desc)),
  body:`<p class="crumb"><a href="/">Башкы бет</a> / <a href="/temalar/">Темалар</a> / ${esc(t.name)}</p><section class="tight"><div class="list">${A.map(card).join('')||'<p class="empty">Бул темада азырынча макала жок.</p>'}</div></section>${NOTE}`}),'0.8');
}

for(const a of ARTS){
 const t=tp(a.topic),same=byTopic(a.topic),i=same.findIndex(x=>x.slug===a.slug),prev=same[i-1],next=same[i+1];
 const ld={'@context':'https://schema.org','@type':'Article',headline:a.title,description:a.lead,inLanguage:'ky',mainEntityOfPage:BASE+url(a),
  author:a.author?{'@type':'Person',name:a.author}:{'@type':'Organization',name:NAME},publisher:{'@type':'Organization',name:NAME},
  ...(a.date?{datePublished:a.date}:{}),...(a.updated?{dateModified:a.updated}:{}),citation:a.sources};
 emit(url(a),page({title:a.title,desc:a.lead,path:url(a),type:'article',ld,
  body:`<p class="crumb"><a href="/">Башкы бет</a> / <a href="/tema/${esc(t.id)}/">${esc(t.name)}</a></p>
  <div class="art"><article><h1>${esc(a.title)}</h1><p class="meta" style="color:${esc(t.color)}">${esc(t.name)} · ${a.min} мүнөт окуу${a.author?' · Автор: '+esc(a.author):''}</p><p class="lead">${esc(a.lead)}</p>
  ${a.key.length?`<div class="key"><b>Кыскача</b><ul>${a.key.map(k=>`<li>${esc(k)}</li>`).join('')}</ul></div>`:''}
  ${md(a.body)}${NOTE}
  ${a.sources.length?`<h2>Булактар</h2><ul class="src">${a.sources.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
  <div class="share"><span>Бөлүшүү:</span><a href="https://t.me/share/url?url=${encodeURIComponent(BASE+url(a))}&text=${encodeURIComponent(a.title)}" rel="noopener">Telegram</a><a href="https://wa.me/?text=${encodeURIComponent(a.title+' '+BASE+url(a))}" rel="noopener">WhatsApp</a><a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(BASE+url(a))}" rel="noopener">Facebook</a><button class="btn s sm" data-copy="${esc(BASE+url(a))}">Шилтемени көчүрүү</button></div>
  <div class="pn">${prev?`<a class="btn s" href="${url(prev)}">← ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a class="btn s" href="${url(next)}">${esc(next.title)} →</a>`:''}</div></article>
  <aside><div class="box"><h3>Ушул темада</h3>${same.filter(x=>x.slug!==a.slug).map(x=>`<a href="${url(x)}">${esc(x.title)}</a>`).join('')||'<p class="empty">Башка макала жок.</p>'}<div class="btns"><a class="btn s sm" href="/konugular/">Көнүгүүлөр</a><a class="btn s sm" href="/suroo-joop/">Суроо-жооп</a></div></div></aside></div>`}),'0.7');
}

emit('/konugular/',page({title:'Көнүгүүлөр: дем алуу таймери жана тынчтануу ыкмалары',path:'/konugular/',desc:'Жай дем алуу таймери, «5-4-3-2-1» ыкмасы жана башка тез тынчтануу көнүгүүлөрү кыргызча.',hero:ph('Көнүгүүлөр','Ушул жерде эле жасай турган жөнөкөй ыкмалар. Алар күнүмдүк өзүн-өзү жөнгө салуу үчүн, дарылоо үчүн эмес.'),
 body:`<section><div class="grid2"><div><h2>Жай дем алуу</h2><p>4 санап дем алыңыз, 6 санап дем чыгарыңыз. Тегерек чоңойгондо — дем алыңыз, кичирейгенде — чыгарыңыз. 3–5 мүнөт жетиштүү.</p>
 <div class="pacer"><div class="orb" id="orb"><span id="cue">Даяр</span></div><p id="ptime" aria-live="polite">3:00</p><select id="pdur" aria-label="Узактыгы"><option value="60">1 мүнөт</option><option value="180" selected>3 мүнөт</option><option value="300">5 мүнөт</option></select><button class="btn a" id="pbtn" type="button">Баштоо</button></div></div>
 <div><h2>«5-4-3-2-1»: азыркы учурга кайтуу</h2><p>Ойлор айланып, коркуу күчөгөндө ар бир кадамды аткарып, басыңыз.</p><div class="steps" id="steps">${[[5,'нерсени көрүңүз жана атаңыз'],[4,'нерсени колуңуз менен сезиңиз'],[3,'үндү угуңуз'],[2,'жытты сезиңиз'],[1,'даамды байкаңыз']].map(s=>`<button type="button" aria-pressed="false"><b>${s[0]}</b>${s[1]}</button>`).join('')}</div><div class="btns"><button class="btn s" id="sreset" type="button">Кайра баштоо</button></div></div></div></section>
 <section class="band"><h2>Дагы ыкмалар</h2><div class="list">${[findT('Тез тынчтануу'),findT('Ойлор бизди'),findT('Өзүнө боорукер'),findT('Угуу өнөрү'),findT('Максат коюу')].filter(Boolean).map(card).join('')}</div></section>${NOTE}`}),'0.7');

emit('/mifter/',page({title:'Психология тууралуу мифтер жана фактылар',path:'/mifter/',desc:'Мээнин 10%ы, окуу стилдери, «21 күн», ачууну чыгарып салуу — психология тууралуу кеңири тараган мифтер жана илимий фактылар.',hero:ph('Мифтер жана фактылар','Психология тууралуу кеңири тараган, бирок илим тастыктабаган ишенимдер.'),
 body:`<section class="narrow">${MYTHS.map(m=>`<div class="myth"><div class="m">${esc(m.myth)}</div><p class="f"><b>Факт:</b> ${esc(m.fact)}</p></div>`).join('')}</section>`}),'0.6');

emit('/sozduk/',page({title:'Психологиялык терминдердин сөздүгү',path:'/sozduk/',desc:'Психологиялык терминдердин кыргызча жөнөкөй түшүндүрмөсү: стресс, тынчсыздануу, депрессия, эмпатия, КЖТ жана башкалар.',hero:ph('Сөздүк','Сайтта колдонулган психологиялык терминдердин жөнөкөй түшүндүрмөсү.'),
 body:`<section class="narrow"><dl>${GLOSS.slice().sort((x,y)=>x.term.localeCompare(y.term,'ky')).map(g=>`<dt id="${esc(g.term.toLowerCase().replace(/\s+/g,'-').replace(/[()]/g,''))}">${esc(g.term)}</dt><dd>${esc(g.def)}</dd>`).join('')}</dl></section>`}),'0.5');

emit('/suroo-joop/',page({title:'Суроо-жооп: психологго баруу, баалар, онлайн терапия',path:'/suroo-joop/',desc:'Психологго баруу тууралуу көп берилүүчү суроолор: уят эмеспи, айырмасы эмнеде, канча убакыт, онлайн натыйжалуубу, акча жок болсо эмне кылуу керек.',
 ld:{'@context':'https://schema.org','@type':'FAQPage',inLanguage:'ky',mainEntity:FAQ.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))},
 hero:ph('Суроо-жооп','Окурмандар көп берген суроолорго жалпы жооптор.'),
 body:`<section class="narrow">${FAQ.map(f=>`<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}<p class="empty">Сиздин сурооңуз жокпу? <a href="/sunush/">Бизге жазыңыз</a> — жалпы жооптор ушул бөлүмгө кошулат.</p></section>${NOTE}`}),'0.7');

emit('/biz-jonundo/',page({title:'Биз жөнүндө',path:'/biz-jonundo/',desc:`${NAME} — психология боюнча ишенимдүү маалыматты кыргыз тилинде бир жерге топтогон сайт. Макалалар кантип жазылат.`,hero:ph('Биз жөнүндө','Психология боюнча ишенимдүү маалыматты кыргыз тилинде бир жерге топтоо.'),
 body:`<article class="narrow pt"><h2>Максатыбыз</h2><p>Интернетте психология тууралуу маалымат көп, бирок кыргыз тилинде жана илимий так жазылганы аз. Бул сайт стресс, мамилелер, бала тарбиясы, депрессия, миграция жана өзүн-өзү өнүктүрүү тууралуу билимди жөнөкөй тилде жеткирүүнү максат кылат.</p>
 <h2>Макалалар кантип жазылат</h2><ul><li>Ар бир макала рецензияланган илимий изилдөөлөргө, мета-анализдерге, эл аралык уюмдардын (ДСУ, ЮНИСЕФ) сунуштарына жана таанылган окуу китептерине (мисалы, ачык жеткиликтүү OpenStax «Psychology 2e») таянат. Булактар ар бир макаланын аягында көрсөтүлөт.</li><li>Илимде талаш-тартыш болсо, аны ачык жазабыз.</li><li>Диагноз койбойбуз жана дарылоо боюнча кеңеш бербейбиз.</li><li>Окурмандар сунуштаган макалалар каралып чыккандан кийин гана жарыяланат.</li></ul>
 <h2>Ката тапсаңызбы?</h2><p>${SITE.contact?`Бизге жазыңыз: <b>${esc(SITE.contact)}</b>`:'<a href="/sunush/">Сунуштоо формасы</a> аркылуу жазыңыз.'}</p>${NOTE}</article>`}),'0.4');

emit('/sunush/',page({title:'Макала же суроо сунуштоо',path:'/sunush/',desc:'Психология боюнча макала, суроо же ката тууралуу кабар жөнөтүңүз.',hero:ph('Макала же суроо сунуштоо','Макала, суроо же байкаган катаңызды жөнөтүңүз. Ар бир кат каралып чыгат.'),
 body:`<section><form class="form" name="sunush" method="POST" action="/sunush/rahmat/" data-netlify="true" netlify-honeypot="bot-field">
 <input type="hidden" name="form-name" value="sunush"><p hidden><label>Толтурбаңыз: <input name="bot-field"></label></p>
 <label>Эмне жөнөтөсүз?<select name="turu"><option>Макала</option><option>Суроо (суроо-жооп бөлүмү үчүн)</option><option>Ката же сунуш</option></select></label>
 <div class="row2"><label>Аталышы же суроо<input name="atalyshy" maxlength="200" required></label><label>Тема<select name="tema">${TOPICS.map(t=>`<option>${esc(t.name)}</option>`).join('')}</select></label></div>
 <div class="row2"><label>Атыңыз<input name="aty" maxlength="80" placeholder="Айгүл, психолог"></label><label>Байланыш (каалаганда)<small>Почта же телефон — жооп берүү үчүн гана.</small><input name="baylanysh" maxlength="120"></label></div>
 <label>Текст<small>Абзацтарды бош сап менен бөлүңүз. Мүмкүн болсо, булактарды көрсөтүңүз.</small><textarea name="tekst" class="tall" maxlength="30000" required></textarea></label>
 <div class="note nm"><b>Эрежелер</b>Макала маалыматтык мүнөздө болушу керек. Диагноз коюуга, дары-дармек же дарылоо боюнча кеңеш берүүгө болбойт. Башка адамдардын жеке маалыматын жазбаңыз.</div>
 <label class="chk"><input type="checkbox" required> Жөнөткөн маалыматым эрежелерге туура келерин ырастайм.</label>
 <div><button class="btn a" type="submit">Жөнөтүү</button></div></form></section>`}),'0.3');
emit('/sunush/rahmat/',page({title:'Рахмат',path:'/sunush/rahmat/',desc:'Катыңыз жөнөтүлдү.',noindex:true,hero:ph('Рахмат!',''),body:`<section class="narrow"><p>Катыңыз жөнөтүлдү. Ал каралып чыккандан кийин, макала же жооп сайтка жарыяланат.</p><a class="btn s" href="/">Башкы бетке</a></section>`}),null);

emit('/izdoo/',page({title:'Издөө',path:'/izdoo/',desc:'Сайттан макала издөө.',noindex:true,hero:ph('Издөө',''),body:`<section class="tight"><p class="empty" id="sinfo">Издөө үчүн сөз жазыңыз.</p><div class="list" id="sres"></div></section>`}),null);

// 404
fs.writeFileSync(path.join(OUT,'404.html'),page({title:'Барак табылган жок',path:'/404',desc:'Барак табылган жок.',noindex:true,hero:ph('Барак табылган жок',''),body:`<section class="narrow"><p>Мындай барак жок же ал жылдырылган. Издөөнү колдонуңуз же <a href="/">башкы бетке</a> кайтыңыз.</p></section>`}));

// Издөө индекси
fs.writeFileSync(path.join(OUT,'search.json'),JSON.stringify(ARTS.map(a=>({u:url(a),t:a.title,l:a.lead,c:tp(a.topic).short,k:tp(a.topic).color,m:a.min,b:a.body.replace(/[#*>\-]/g,' ').replace(/\s+/g,' ').toLowerCase()}))));

// sitemap, robots
fs.writeFileSync(path.join(OUT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map(([p,pr])=>{const a=ARTS.find(x=>url(x)===p);return `<url><loc>${BASE}${p}</loc>${a&&a.updated?`<lastmod>${a.updated}</lastmod>`:''}<priority>${pr}</priority></url>`}).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT,'robots.txt'),`User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${BASE}/sitemap.xml\n`);

// assets жана admin көчүрүү
const cp=(a,b)=>fs.cpSync(path.join(R,a),path.join(OUT,b),{recursive:true});
cp('assets','assets');cp('admin','admin');
fs.copyFileSync(path.join(R,'assets/favicon.ico'),path.join(OUT,'favicon.ico'));
fs.writeFileSync(path.join(OUT,'site.webmanifest'),JSON.stringify({name:NAME,short_name:NAME,lang:'ky',start_url:'/',display:'standalone',background_color:'#ffffff',theme_color:'#1e3a8a',icons:[{src:'/assets/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/assets/icon-512.png',sizes:'512x512',type:'image/png'}]}));
// CMS конфигурациясы: репозиторий Netlify'дан автоматтык алынат
const cfgPath=path.join(OUT,'admin/config.yml');
fs.writeFileSync(cfgPath,fs.readFileSync(cfgPath,'utf8').replace('REPO_PLACEHOLDER',REPO||'GITHUB_USER/REPO').replaceAll('SITE_URL_PLACEHOLDER',BASE));
console.log(`Даяр: ${ARTS.length} макала, ${files.length} барак → dist/ (${BASE})${REPO?'':' — REPOSITORY_URL жок, admin/config.yml ичиндеги репо колго жазылышы керек'}`);
