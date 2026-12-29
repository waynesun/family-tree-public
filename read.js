/* Reads the family file (plain text with labels) and turns it into the page. The labels are explained in starter.txt.
   It is forgiving on purpose: chat apps add stars, hashes, fences and odd punctuation. */
(()=>{
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const line=s=>esc(s).replace(/\[([^\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/g,(m,t,u)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')
.replace(/(^|[\s(])(https?:\/\/[^\s<]+[^\s<.,;)])/g,'$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
const LABELS=['Family page','Language','Words','Updated','Section','Title','Chapter','When','Where','On record','Quote','Photo','Note','Generation','Person','Missing','Fact','Search'];
const RE=new RegExp('^[\\s*_#>•-]*('+LABELS.join('|')+')\\s*[*_]*\\s*[:：]\\s*[*_]*\\s*(.*)$','i');
const WORDS=['Story','Roots','Places','Museum','Findings','The family','Still to find','Open the map','On record','Dashed boxes are people still to be found or confirmed.'];
const SECTIONS=['story','family','still to find','roots','places','museum','findings','private'];
const CODES={english:'en',spanish:'es',español:'es',french:'fr',français:'fr',portuguese:'pt',italian:'it',german:'de',dutch:'nl',polish:'pl',russian:'ru',ukrainian:'uk',greek:'el',turkish:'tr',arabic:'ar',hebrew:'he',persian:'fa',hindi:'hi',bengali:'bn',punjabi:'pa',urdu:'ur',tamil:'ta',vietnamese:'vi',thai:'th',tagalog:'tl',filipino:'fil',indonesian:'id',malay:'ms',japanese:'ja',korean:'ko',swahili:'sw',irish:'ga',welsh:'cy',swedish:'sv',norwegian:'no',danish:'da',finnish:'fi',czech:'cs',hungarian:'hu',romanian:'ro'};
const code=s=>{const l=s.toLowerCase(),m=/\(([a-z]{2,3}(?:-[a-z0-9]+)*)\)/i.exec(s);
if(m)return m[1];if(/simplified|简体/.test(l))return'zh-Hans';if(/chinese|中文|繁體/.test(l))return'zh-Hant';for(const k in CODES)if(l.includes(k))return CODES[k];return'en'};
const parts=s=>s.split(/\s*[|｜]\s*/).map(x=>x.trim());
const secs=t=>[...t.matchAll(/(?:(\d+)\s*[:：]\s*)?(\d+)\s*[:：]\s*(\d\d)/g)].map(m=>(+m[1]||0)*3600+ +m[2]*60+ +m[3]);
/* "Recording 2, 1:10 to 1:19", in any language */
const moment=s=>{if(!s)return null;const t=secs(s),n=/\d+/.exec(s.replace(/\d+\s*[:：]\s*\d\d([:：]\d\d)?/g,''));return t.length&&n?{rec:+n[0],from:t[0],to:t[1]>t[0]?t[1]:t[0]+10,key:`${+n[0]}@${t[0]}-${t[1]>t[0]?t[1]:t[0]+10}`}:null};
const slug=s=>s.toLowerCase().normalize('NFC').replace(/[\s_-]+/g,' ').trim();
const read=text=>{
/* If the chat wrapped the file in a code block, whatever it said before and after is not part of the file */
const inside=/^```[^\n]*\n([\s\S]*?)^```/m.exec(text.replace(/\r/g,''))?.[1];if(inside&&looksRight(inside))text=inside;
const doc={title:'',lang:'en',langName:'English',words:[...WORDS],updated:'',sections:{},order:[],problems:[]};let sec=null,ch=null,last=null;
const chapter=name=>{ch={name,items:[]};sec.push(ch);last=null};
const add=(kind,v)=>{if(!sec){if(kind==='text')return;section('Story')}if(!ch)chapter('');last={kind,v};ch.items.push(last)};
const section=v=>{let k=v.toLowerCase().replace(/[*_#]/g,'').trim();k=SECTIONS.find(x=>k===x||k.startsWith(x))||({'the family':'family','family tree':'family','sources':'findings','missing':'still to find'})[k];
if(!k){doc.problems.push(`There is a section called “${v}” that the page doesn’t know. It was kept private.`);k='private'}sec=doc.sections[k]??=[];ch=null;last=null};
let blank=true;
for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
const s=raw.replace(/[\u200B\u2060]/g,'').trim();if(/^(```|~~~|[-=_*]{3,}$)/.test(s))continue;if(!s){blank=true;continue}
const m=RE.exec(s);
if(m){const k=m[1].toLowerCase(),v=m[2].trim();blank=false;
if(k==='family page')doc.title=v.replace(/\*+$/,'');else if(k==='language'){doc.lang=code(v);doc.langName=v}else if(k==='updated')doc.updated=v;
else if(k==='words')parts(v).forEach((w,i)=>{if(w&&i<WORDS.length)doc.words[i]=w});
else if(k==='section')section(v);
else if(k==='chapter'||k==='title'){if(!sec)section('Story');chapter(v.replace(/\*+$/,''));ch.top=k==='title'}
else add(k,v);continue}
if(/^[-•*]\s+/.test(s)){add('item',s.replace(/^[-•*]\s+/,''));blank=false;continue}
const h=/^#{1,4}\s+(.*)$/.exec(s);if(h){if(sec)chapter(h[1]);blank=false;continue}
/* A long line may be wrapped, but dates, places and names are short: what follows them is a new paragraph */
if(!blank&&last&&!/^(when|where|generation|person|missing)$/.test(last.kind)){const cjk=/[\u3000-\u9fff\uac00-\ud7af]$/.test(last.v);last.v+=(cjk?'':' ')+s}else add('text',s);blank=false}
if(!doc.title)doc.title=doc.sections.story?.find(c=>c.top)?.name||'';
return doc};
const looksRight=t=>/^[\s*_#>`-]*(family page|section)\s*[*_]*\s*[:：]/im.test(t);
const all=doc=>Object.entries(doc.sections).filter(([k])=>k!=='private').flatMap(([k,cs])=>cs.flatMap(c=>c.items.map(i=>({...i,section:k,chapter:c.name}))));
const photos=doc=>{const o=new Map();for(const i of all(doc))if(i.kind==='photo'){const[n,alt='',cap='']=parts(i.v),id=slug(n);if(id&&!o.has(id))o.set(id,{id,name:n,alt,cap,chapter:i.chapter})}return[...o.values()]};
const quotes=doc=>all(doc).filter(i=>i.kind==='quote').map(i=>{const[q,who='',at='',orig='']=parts(i.v);return{q,who,at,orig,moment:moment(at),chapter:i.chapter}});
const ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5l11 7-11 7z"/><path class="pa" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
/* media: {photos:{id:{src,w,h}}, clips:{key:src}}. draft shows a dashed box where a photo is still wanted. */
const render=(doc,media,draft)=>{
const W=doc.words,said=o=>o?`<span class="orig">${line(o)}</span>`:'';
const fig=v=>{const[n,alt='',cap='']=parts(v),p=media.photos[slug(n)];
if(p)return`<figure><img src="${p.src}" width="${p.w}" height="${p.h}" loading="lazy" alt="${esc(alt||n)}">${cap?`<figcaption>${line(cap)}</figcaption>`:''}</figure>`;
return draft?`<div class="p gap"><b>Photo wanted: ${esc(n)}</b><small>${esc(alt)}</small></div>`:''};
const quote=v=>{const[q,who='',at='',orig='']=parts(v),m=moment(at),src=m&&media.clips[m.key],foot=[who,at].filter(Boolean).map(line).join('. ');
return src?`<div class="says"><button class="say" type="button" aria-pressed="false" data-a="${src}">${ICON}<span>${line(q)}${said(orig)}<span class="cap">${foot}</span></span></button></div>`
:`<blockquote><p>${line(q)}${orig?'<br>'+said(orig):''}</p>${foot?`<footer>${foot}</footer>`:''}</blockquote>`};
const body=(items)=>{const left=[],right=[];let list=null;
const to=(tag,cls,html)=>{if(list?.key!==tag+cls){list={key:tag+cls,at:left.length,rows:[],tag,cls};left.push('')}list.rows.push(html);left[list.at]=`<${tag}${cls?` class="${cls}"`:''}>${list.rows.join('')}</${tag}>`};
for(const{kind,v}of items){
if(kind==='item'){to('ul','',`<li>${line(v)}</li>`);continue}
if(kind==='note'){to('ol','notes',`<li>${line(v)}</li>`);continue}
if(kind==='fact'){const[a,b='',r='',n='']=parts(v),[rk,rt]=r.split('=').map(x=>x.trim()),c=/^(strong|partial|possible|conflict)/i.exec(rk)?.[1].toLowerCase()||'';to('ul','facts',`<li><span>${line(a)}</span><small>${line(b)}${n?'<br>'+line(n):''}</small><small class="${c}">${esc(rt||rk)}</small></li>`);continue}
if(kind==='search'){const[a,b='',d='']=parts(v);to('ul','facts',`<li><small>${line(a)}</small><small>${line(b)}</small><small>${line(d)}</small></li>`);continue}
list=null;
if(kind==='photo'){const f=fig(v);if(f)right.push(f)}else if(kind==='quote')left.push(quote(v));
else if(kind==='when')left.push(`<p class="when">${line(v)}</p>`);
else if(kind==='where'){const[a,q]=parts(v),plain=(q||a).replace(/\[([^\]]+)\]\([^)]*\)/g,'$1');left.push(`<p class="at">${line(a)} <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(plain)}" target="_blank" rel="noopener noreferrer">${esc(W[7])}</a></p>`)}
else if(kind==='on record')left.push(`<p class="rec"><b>${esc(W[8])}</b> ${line(v)}</p>`);
else if(kind==='text')left.push(`<p>${line(v)}</p>`)}
return{left:left.join('\n'),right:right.join('\n')}};
const chapters=(cs,first,small)=>cs.map((c,i)=>{const b=body(c.items),t=first&&i===0,h=t?'h1':small?'h3':'h2',name=c.name||(t?doc.title:'');
if(!b.left&&!b.right&&!name)return'';
return`<section class="${t?'open':'ch'}${b.right?'':' solo'}"${small?' style="margin-bottom:48px"':''}><div>${name?`<${h}>${line(name)}</${h}>`:''}\n${b.left}</div>${b.right?`<div class="pics">${b.right}</div>`:''}</section>`}).join('\n');
const tree=cs=>{const g=[];for(const c of cs)for(const{kind,v}of c.items){if(kind==='generation')g.push({name:v,p:[]});else if(kind==='person'||kind==='missing'){if(!g.length)g.push({name:'',p:[]});const[n,d='']=parts(v);g.at(-1).p.push(`<div class="p${kind==='missing'?' gap':''}"><b>${line(n)}</b><small>${line(d)}</small></div>`)}}
return g.length?`<section style="margin-bottom:112px"><h2>${esc(W[5])}</h2>${cs.some(c=>c.items.some(i=>i.kind==='missing'))?`<p class="mute">${esc(W[9])}</p>`:''}<div class="tree">${g.map(x=>`${x.name?`<p class="gen">${line(x.name)}</p>`:''}<div class="row">${x.p.join('')}</div>`).join('<div class="link"></div>')}</div></section>`:''};
const S=doc.sections,has=c=>c?.some(x=>x.items.length),views=[];
const top=cs=>cs[0]?.items.length||cs[0]?.name?cs:cs.slice(1);
const titled=(k,i)=>has(S[k])&&views.push([k,W[i],chapters(top(S[k]).map((c,j)=>j===0&&!c.name&&k!=='story'?{...c,name:W[i]}:c),true,false)]);
const findings=()=>{if(!has(S.findings))return;const cs=top(S.findings),h=cs[0].top||!cs[0].name;views.push(['findings',W[4],(h?chapters([{...cs[0],name:cs[0].name||W[4]}],true):`<h1>${esc(W[4])}</h1>`)+chapters(cs.slice(h?1:0),false,true)])};
views.push(['story',W[0],(has(S.story)?chapters(top(S.story),true,false):`<h1>${esc(doc.title)}</h1>`)+(S.family?tree(S.family):'')+(has(S['still to find'])?`<section><h2>${esc(W[6])}</h2>${chapters(S['still to find'],false,true)}</section>`:'')+(doc.updated?`<p class="mute">${esc(doc.updated)}</p>`:'')]);
titled('roots',1);titled('places',2);titled('museum',3);findings();
return{lang:doc.lang,title:doc.title,tabs:views.map(([k,n])=>[k,n]),html:views.map(([k,,h])=>`<section class="view" data-v="${k}"${k==='story'?'':' hidden'}>${h}</section>`).join('\n')}};
self.Family={read,render,photos,quotes,looksRight,all,esc,slug,parts,secs};
})();
