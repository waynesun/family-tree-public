/* Runs inside every finished family page: views, languages, light and dark, and voice clips. */
function familyPage(box){
const root=document.documentElement,langs=[...box.querySelectorAll('.book')],keep=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const nav=navigator.languages||[navigator.language||'en'],tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'',short=s=>(s||'').toLowerCase().split('-')[0];
let lang,view='story';
/* First visit: the reader's own language if the page has it. A choice made with the buttons wins. */
const saved=keep('family-page-lang'),pick=langs.find(l=>l.lang===saved)||langs.find(l=>/^zh/.test(l.lang)&&/^Asia\/(Taipei|Shanghai|Hong_Kong|Macau)$/.test(tz))||nav.map(n=>langs.find(l=>short(l.lang)===short(n))).find(Boolean)||langs[0];
const show=(focus)=>{for(const l of langs){l.hidden=l!==lang;for(const v of l.querySelectorAll('.view'))v.hidden=v.dataset.v!==view;for(const t of l.querySelectorAll('.tabs a'))t.dataset.v===view?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current');
for(const b of l.querySelectorAll('[data-to]'))b.setAttribute('aria-pressed',b.dataset.to===lang.lang)}
root.lang=lang.lang;root.dir=/^(ar|he|fa|ur)/.test(lang.lang)?'rtl':'ltr';document.title=lang.dataset.title;
if(focus){const h=lang.querySelector('.view:not([hidden]) h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}};
const go=(v)=>{view=[...lang.querySelectorAll('.view')].some(x=>x.dataset.v===v)?v:'story'};
const au=new Audio();let on=null;const stop=()=>{au.pause();on?.setAttribute('aria-pressed','false')};
au.ontimeupdate=()=>{if(on&&au.duration)on.style.setProperty('--p',au.currentTime/au.duration)};au.onended=()=>{on?.setAttribute('aria-pressed','false');on?.style.setProperty('--p',0)};
box.onclick=e=>{const t=e.target.closest('.tabs a'),l=e.target.closest('[data-to]'),m=e.target.closest('.mode'),s=e.target.closest('.say');
if(t){e.preventDefault();stop();go(t.dataset.v);show(true);scrollTo(0,0);if(box===document.body)try{history.pushState(null,'','#'+view)}catch{}}
else if(l){stop();const parts=()=>[...lang.querySelectorAll('.view:not([hidden]) section')],i=parts().findIndex(x=>x.getBoundingClientRect().bottom>80),y=scrollY;lang=langs.find(x=>x.lang===l.dataset.to);go(view);show();keep('family-page-lang',lang.lang);
if(y>200)parts()[i]?.scrollIntoView();lang.querySelector('[data-to][aria-pressed=true]')?.focus({preventScroll:true})}
else if(m){const d=root.dataset.mode==='dark';if(d)delete root.dataset.mode;else root.dataset.mode='dark';keep('family-page-mode',d?'light':'dark')}
else if(s){if(on===s&&!au.paused)return stop();if(on!==s){stop();on?.style.setProperty('--p',0);on=s;au.src=s.dataset.a}s.setAttribute('aria-pressed','true');au.play().catch(()=>s.setAttribute('aria-pressed','false'))}};
if(box===document.body)addEventListener('popstate',()=>{stop();go(location.hash.slice(1));show()});
if(keep('family-page-mode')==='dark')root.dataset.mode='dark';
lang=pick;go(box===document.body?location.hash.slice(1):'story');show()}
