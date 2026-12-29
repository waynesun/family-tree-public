/* Puts the page together in this browser. Nothing is sent anywhere: there is no server, only files on this device. */
const $=id=>document.getElementById(id),{read,render,photos,quotes,looksRight,all,esc,slug,parts}=self.Family;
let S={texts:[],photos:{},clips:{}},tray=[],books=[],seq=0;
const say=(id,t,bad)=>{const e=$(id);e.textContent=t;e.style.color=bad?'var(--bad)':''};
/* Kept on this device, so closing the page loses nothing */
const db=new Promise(ok=>{try{const r=indexedDB.open('family-page',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch{ok(null)}});
const put=async()=>{const d=await db;if(d)try{d.transaction('s','readwrite').objectStore('s').put(S,'work')}catch{}};
const got=async()=>{const d=await db;return d&&new Promise(ok=>{const r=d.transaction('s').objectStore('s').get('work');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)})};
const url=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
/* Photos are made smaller, which also removes the hidden place and time a phone stores in them */
const shrink=async f=>{const u=URL.createObjectURL(f),i=new Image();i.src=u;try{await i.decode()}catch{URL.revokeObjectURL(u);throw Error(/hei[cf]/i.test(f.name+f.type)?`This browser can’t open “${f.name}”, which is an iPhone photo. Open this page on the iPhone itself, or save the photo as a JPEG first.`:`“${f.name}” could not be opened as a photo.`)}
const k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
return{src:c.toDataURL('image/jpeg',.84),w:c.width,h:c.height}};
/* Cut each quote out of the recording, starting and ending in the quietest nearby moment */
const RATE=16000,quiet=(a,t)=>{const n=RATE*.12|0,i0=Math.max(0,(t-.6)*RATE|0),i1=Math.min(a.length-n,(t+.6)*RATE|0);let best=1/0,at=Math.max(0,Math.min(a.length,t*RATE|0));for(let i=i0;i<i1;i+=320){let e=0;for(let j=i;j<i+n;j++)e+=a[j]*a[j];if(e<best){best=e;at=i+(n>>1)}}return at};
const wav=a=>{const b=new ArrayBuffer(44+a.length*2),v=new DataView(b),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+a.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,a.length*2,true);a.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));return new Blob([b],{type:'audio/wav'})};
const cut=async(f,rec)=>{let buf;try{buf=await new OfflineAudioContext(1,1,RATE).decodeAudioData(await f.arrayBuffer())}catch{throw Error(`“${f.name}” could not be opened as a recording. An MP3, M4A or WAV file works best.`)}
const a=new Float32Array(buf.length);for(let c=0;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);for(let i=0;i<d.length;i++)a[i]+=d[i]/buf.numberOfChannels}
let n=0,out=0;for(const q of wanted()){if(q.rec!==rec)continue;if(q.from>=buf.duration){out++;continue}
const x=a.slice(quiet(a,q.from),quiet(a,Math.min(q.to,buf.duration)));if(x.length<RATE/4){out++;continue}
let p=0;for(const s of x)p=Math.max(p,Math.abs(s));const g=Math.min(8,.9/(p||1)),fade=RATE*.03|0;for(let i=0;i<x.length;i++)x[i]*=g*Math.min(1,i/fade,(x.length-1-i)/fade);
S.clips[q.key]=await url(wav(x));n++}return{n,out}};
const wanted=()=>{const o=new Map();for(const b of books)for(const q of quotes(b))if(q.moment)o.set(q.moment.key,q.moment);return[...o.values()]};
const slots=()=>{const o=new Map();for(const b of books)for(const p of photos(b))if(!o.has(p.id))o.set(p.id,p);return[...o.values()]};
const FONT={'zh-Hant':'TC',zh:'TC','zh-Hans':'SC',ja:'JP',ko:'KR'};
const MODE='<button class="mode" type="button" aria-label="Light or dark"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>';
const native=l=>{try{const n=new Intl.DisplayNames([l],{type:'language'}).of(l);return n[0].toUpperCase()+n.slice(1)}catch{return l}};
let files={};const load=async()=>{for(const f of['look.css','page.js','gate.html'])files[f]??=await(await fetch(new URL(f,document.baseURI))).text()};
/* The finished page: one file with its pictures and voices inside. Each picture is stored once, however many languages use it. */
const build=(draft)=>{const M=[],ref=s=>`data:,m${M.push(s)-1}`,m={photos:{},clips:{}};
const ps=new Set(slots().map(p=>p.id)),cs=new Set(wanted().map(q=>q.key));
for(const k of ps)if(S.photos[k])m.photos[k]={...S.photos[k],src:ref(S.photos[k].src)};for(const k of cs)if(S.clips[k])m.clips[k]=ref(S.clips[k]);
const R=books.map(b=>render(b,m,draft)),L=R.map(r=>r.lang);
const body=R.map(r=>`<main class="book" lang="${esc(r.lang)}" data-title="${esc(r.title)}" hidden><header class="bar"><nav class="tabs">${r.tabs.map(([k,n])=>`<a href="#${k}" data-v="${k}">${esc(n)}</a>`).join('')}</nav><div class="lang">${L.length>1?L.map(l=>`<button type="button" lang="${esc(l)}" data-to="${esc(l)}">${esc(native(l))}</button>`).join(''):''}${MODE}</div></header>\n${r.html}</main>`).join('\n');
const fonts=['Besley:wght@400;600','Geist:wght@400;600',...new Set(L.map(l=>FONT[l]).filter(Boolean).flatMap(f=>[`Noto+Serif+${f}:wght@400;600`,`Noto+Sans+${f}:wght@400;600`]))];
return{title:R[0].title,head:`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts.map(f=>'family='+f).join('&amp;')}&amp;display=swap"><style>${files['look.css']}</style>`,body,
script:`(()=>{const M=${JSON.stringify(M).replace(/</g,'\\u003c')},f=(e,a)=>{const m=/^data:,m(\\d+)$/.exec(e.getAttribute(a));if(m)e.setAttribute(a,M[m[1]])};document.querySelectorAll('img').forEach(e=>f(e,'src'));document.querySelectorAll('[data-a]').forEach(e=>f(e,'data-a'))})();\n${files['page.js']}\nfamilyPage(document.body)`}};
const META='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive,nosnippet,noimageindex"><meta name="referrer" content="no-referrer">';
const plain=p=>`<!DOCTYPE html>\n<html lang="en"><head>${META}<title>${esc(p.title)}</title>${p.head}</head><body>${p.body}<script>${p.script.replace(/<\/script/gi,'<\\/script')}<\/script></body></html>`;
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const lock=async(p,word,hint)=>{const zip=new Uint8Array(await new Response(new Blob([JSON.stringify(p)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(word),'PBKDF2',false,['deriveKey']);
const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},raw,{name:'AES-GCM',length:256},false,['encrypt']);
const box=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,zip)),V={META,HINT:esc(hint),SALT:b64(salt),IV:b64(iv),SEALED:b64(box)};
return files['gate.html'].replace(/@(META|HINT|SALT|IV|SEALED)@/g,(_,k)=>V[k])};
/* Things to look at before sharing */
const look=()=>{const fix=[],mind=[];for(const b of books){const tag=books.length>1?` (${b.langName})`:'';
b.problems.forEach(p=>fix.push(p+tag));if(!b.sections.story?.some(c=>c.items.length))fix.push('There is no story yet'+tag+'.');
for(const q of quotes(b))if(q.at&&!q.moment)fix.push(`The quote ${q.q.slice(0,60)} says it comes from “${q.at}”, but has no minute and second${tag}.`);
for(const i of all(b))if(i.kind==='fact'&&!/^(strong|partial|possible|conflict)/i.test(parts(i.v)[2]||''))fix.push(`This finding has no rating: “${i.v.slice(0,70)}”${tag}.`);
const seen=new Set();for(const i of all(b)){const t=i.v.replace(/\(https?:[^)]*\)|https?:\S+/g,''),y=new Date().getFullYear()-105;let m;
const hit=(w,x)=>{const s=`${w}: “${x}”${i.chapter?`, in “${i.chapter}”`:''}${tag}`;if(!seen.has(s)){seen.add(s);mind.push(s)}};
if(m=/[\w.+-]+@[\w-]+\.\w+/.exec(t))hit('An email address',m[0]);if(m=/\b\d{3}-\d{2}-\d{4}\b|\b[A-Z]{1,2}\d{6,10}\b/.exec(t))hit('What looks like an ID number',m[0]);
else if(m=/\+?\d[\d\s().-]{8,}\d/.exec(t)){if(m[0].replace(/\D/g,'').length>=9&&!/\d{4}\s*[-–]\s*\d{4}/.test(m[0]))hit('A long number, perhaps a phone or ID number',m[0])}
if(m=/\bborn[^.|]{0,20}?(\b(?:\d{1,2} (?!or |and |to )\p{L}+|\p{L}{3,} \d{1,2}),? (\d{4}))/iu.exec(t))if(+m[2]>y)hit('The full birthday of someone who may be living',m[1])}}
if(books.length>1){const n=b=>all(b).filter(i=>i.kind==='photo'||i.kind==='quote').length,c=b=>(b.sections.story||[]).length;for(const b of books.slice(1))if(n(b)!==n(books[0])||c(b)!==c(books[0]))fix.push(`The ${b.langName} file doesn’t match the ${books[0].langName} one: it has a different number of chapters, photos or quotes.`)}
return{fix:[...new Set(fix)],mind}};
let frame;const draw=()=>{
books=S.texts.map(read);$('rest').hidden=!books.length;$('fresh').hidden=!books.length;if(!books.length){$('have').innerHTML='';return}
$('have').innerHTML=books.map((b,i)=>`<li><b>${esc(b.title||'Your family file')}</b>, ${esc(b.langName)} <button class="btn two" type="button" data-drop="${i}">Remove</button></li>`).join('');
const sl=slots();$('photo-step').hidden=!sl.length;$('photo-count').textContent=`${sl.filter(s=>S.photos[s.id]).length} of ${sl.length} added. You can leave any of them out.`;
$('slots').innerHTML=sl.map(s=>{const p=S.photos[s.id];return`<div class="p${p?'':' gap'}" data-slot="${esc(s.id)}">${p?`<img src="${p.src}" alt="" style="width:100%;height:160px;object-fit:cover;border-radius:4px;display:block;margin-bottom:16px">`:''}<b>${esc(s.name)}</b><small>${esc(s.alt)}</small><div class="btns" style="margin:16px 0 0"><label class="btn two">${p?'Change':'Choose photo'}<input type="file" accept="image/*" hidden data-photo="${esc(s.id)}"></label>${p?`<button class="btn two" type="button" data-nophoto="${esc(s.id)}">Remove</button>`:''}</div></div>`}).join('');
$('tray').innerHTML=tray.map((t,i)=>`<div class="p"><img src="${t.src}" alt="" style="width:100%;height:160px;object-fit:cover;border-radius:4px;display:block;margin-bottom:16px"><label class="cap">Which photo is this?<select class="field" data-tray="${i}"><option value="">Choose…</option>${sl.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}<option value="-">Don’t use it</option></select></label></div>`).join('');
const w=wanted(),recs=[...new Set(w.map(q=>q.rec))].sort((a,b)=>a-b);$('voice-step').hidden=!recs.length;
$('recs').innerHTML=recs.map(r=>{const q=w.filter(x=>x.rec===r),n=q.filter(x=>S.clips[x.key]).length;return`<div class="p${n===q.length?'':' gap'}"><b>Recording ${r}</b><small>${n} of ${q.length} ${q.length===1?'quote has':'quotes have'} a voice</small><div class="btns" style="margin:16px 0 0"><label class="btn two">Choose recording<input type="file" accept="audio/*,video/*,.m4a,.mp3,.wav" hidden data-rec="${r}"></label></div></div>`}).join('');
const{fix,mind}=look(),li=a=>a.map(x=>`<li>${esc(x)}</li>`).join('');
$('mind').innerHTML=mind.length?`<p>These may be private. Take them out if the family would not want them seen.</p><ul>${li(mind)}</ul>`:'<p>No phone numbers, email addresses, ID numbers or recent birthdays were found. This is only a quick look, so read the page yourself too.</p>';
$('fix').innerHTML=fix.length?`<p>Your helper can fix these. Copy the message and paste it into your chat.</p><ul>${li(fix)}</ul><div class="btns"><button class="btn two" type="button" id="copyfix">Copy message for your helper</button></div>`:'';
const priv=books[0].sections.private?.flatMap(c=>[...(c.name?[c.name]:[]),...c.items.map(i=>i.v)])||[];
$('priv').innerHTML=priv.length?`<p>Your helper kept these off the page. They stay in your family file, for you to decide. To show one, ask your helper to move it into the story.</p><ul>${li(priv)}</ul>`:'<p>Your helper has not marked anything as private.</p>';
const u=URL.createObjectURL(new Blob([plain(build(true))],{type:'text/html'}));$('view').src=u;if(frame)URL.revokeObjectURL(frame);frame=u};
const addText=t=>{if(!looksRight(t))throw Error('This doesn’t look like a family file. In your chat, ask: “Please give me my family file as a plain text file.” Then bring that here.');
const b=read(t),i=S.texts.findIndex(x=>read(x).lang===b.lang);if(i>=0)S.texts[i]=t;else S.texts.push(t);return b};
const take=async list=>{const run=++seq,msg=[];for(const f of list){try{say('msg',`Opening ${f.name}…`);
if(/^image\//.test(f.type)||/\.(hei[cf]|jpe?g|png|webp|gif)$/i.test(f.name)){const p=await shrink(f),n=slug(f.name.replace(/\.\w+$/,'')),s=slots().find(x=>x.id===n);if(s)S.photos[s.id]=p;else tray.push(p);msg.push(s?`Added the photo “${s.name}”.`:'Added a photo. Tell us which one it is, below.')}
else if(/\.json$/i.test(f.name)){const w=JSON.parse(await f.text());if(w.kind!=='family-page-work'||!Array.isArray(w.texts))throw Error('That file is not saved work from this page.');S={texts:w.texts.map(String),photos:clean(w.photos),clips:Object.fromEntries(Object.entries(w.clips||{}).filter(([,v])=>/^data:audio\/[\w.+-]+;base64,[\w+/=]+$/.test(v)))};tray=[];msg.push('Your saved work is back.')}
else if(/^(audio|video)\//.test(f.type)||/\.(m4a|mp3|wav|aac|ogg)$/i.test(f.name))msg.push('To add a recording, use its own button under “Add the voices”.');
else if(/\.(docx?|pdf|rtf|pages|zip)$/i.test(f.name))throw Error(`“${f.name}” is not a plain text file. In your chat, ask: “Please give me my family file as a plain text file.” Or copy the words and paste them below.`);
else if(/\.html?$/i.test(f.name))throw Error('That is a finished page. To keep working, bring your family file, or the saved work file that ends in “keep this”.');
else msg.push(`Added ${addText(await f.text()).title||'your family file'}.`)}catch(e){say('msg',e.message,true);if(run===seq)draw();await put();return}}
draw();await put();say('msg',msg.at(-1)||'')};
const clean=p=>Object.fromEntries(Object.entries(p||{}).filter(([,v])=>v&&/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v.src)).map(([k,v])=>[k,{src:v.src,w:+v.w||4,h:+v.h||3}]));
const save=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
const fname=()=>(books[0].title||'Our family').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60);
const copy=async(t,btn)=>{const was=btn.textContent;try{await navigator.clipboard.writeText(t);btn.textContent='Copied'}catch{btn.textContent='Copying was blocked'}setTimeout(()=>btn.textContent=was,2500)};
const WORDS='amber anchor apple april autumn basket beach bell berry bird blanket boat bread bridge brook butter candle canyon carpet castle cedar cherry chimney cinnamon clock cloud clover copper coral cotton cousin cradle creek cricket daisy dancer dawn desert dinner dragon drum eagle earth ember engine evening falcon farm feather fern fiddle field forest fountain fox garden ginger glass grain grape gravel hammer harbor harvest hazel heron hill honey horse island ivory ivy jacket jasmine journey juniper kettle kitchen kite ladder lake lantern laurel lemon letter lily linen lion lobster maple marble market meadow melon midnight milk mill mint mirror moon morning mountain needle nest north nutmeg oak ocean olive onion orchard otter oven owl paper parade pearl pebble pepper piano pillow pine planet plum pocket pond poppy porch potato quilt rabbit rain raven ribbon rice river robin rocket rose saddle sail salmon sand scarf school shell silver sister snow song south sparrow spoon spring stone storm summer sunday sugar swan table teapot thimble thunder tiger timber train tulip turtle valley velvet village violet violin walnut water whale wheat willow window winter wool yarn yellow'.split(' ');
$('suggest').onclick=()=>{const r=()=>{const a=new Uint32Array(1),n=Math.floor(2**32/WORDS.length)*WORDS.length;do crypto.getRandomValues(a);while(a[0]>=n);return WORDS[a[0]%WORDS.length]};$('pw').value=[r(),r(),r(),r()].join(' ');say('pwmsg','Write this password down now. Nobody can get it back for you.')};
$('open').onchange=()=>{$('pwbox').hidden=$('open').checked};
$('finish').onclick=async()=>{const b=$('finish'),free=$('open').checked,w=$('pw').value.trim();if(!free&&w.length<8)return say('pwmsg','Please use at least 8 letters, or press “Suggest one”.',true);
b.disabled=true;say('done','Making your page…');try{await load();const p=build(false),h=free?plain(p):await lock(p,w,$('hint').value.trim());save(fname()+'.html',h,'text/html');say('done',`Saved in your downloads as “${fname()}.html”. Open it to see what your family will see.`)}catch(e){say('done','Something went wrong: '+e.message,true)}b.disabled=false};
$('save').onclick=()=>{save(fname()+' - keep this.json',JSON.stringify({kind:'family-page-work',...S}),'application/json');say('done','Your work is saved in your downloads. Keep it private: it includes everything, even the parts you left off the page.')};
$('use').onclick=()=>{try{const b=addText($('paste').value);$('paste').value='';draw();put();say('msg',`Added ${b.title||'your family file'}.`)}catch(e){say('msg',e.message,true)}};
$('fresh').onclick=()=>{$('sure').hidden=false};$('no').onclick=()=>{$('sure').hidden=true};
$('yes').onclick=async()=>{S={texts:[],photos:{},clips:{}};tray=[];$('sure').hidden=true;draw();await put();say('msg','Everything was removed from this device.')};
$('files').onchange=e=>{take([...e.target.files]);e.target.value=''};
$('try').onclick=async()=>{say('msg','Opening the example…');for(const f of['moreau.txt','moreau-french.txt'])addText(await(await fetch('example/'+f)).text());const m=await(await fetch('example/media.json')).json();
for(const[k,v]of Object.entries(m.photos))S.photos[k]={...v,src:await url(await(await fetch('example/'+v.src)).blob())};for(const[k,v]of Object.entries(m.clips))S.clips[k]=await url(await(await fetch('example/'+v)).blob());draw();put();say('msg','This is the example family. Press “Start over” to remove it.')};
document.addEventListener('change',async e=>{const d=e.target.dataset||{};try{
if(d.photo&&e.target.files[0]){S.photos[d.photo]=await shrink(e.target.files[0]);say('photomsg','');draw();put()}
if(d.tray){const t=tray.splice(+d.tray,1)[0];if(e.target.value==='')tray.splice(+d.tray,0,t);else if(e.target.value!=='-')S.photos[e.target.value]=t;draw();put()}
if(d.rec&&e.target.files[0]){say('recmsg','Listening for the quotes. A long recording can take a minute…');const{n,out}=await cut(e.target.files[0],+d.rec);draw();put();say('recmsg',`Added ${n} ${n===1?'voice':'voices'}. Play each one in your page below to check it.${out?` ${out} could not be found, because the recording is shorter than the time given.`:''}`,!!out)}
}catch(x){say(d.rec?'recmsg':'photomsg',x.message,true)}});
document.addEventListener('click',e=>{const d=e.target.dataset||{};if(d.drop){S.texts.splice(+d.drop,1);draw();put()}if(d.nophoto){delete S.photos[d.nophoto];draw();put()}
if(e.target.id==='copyfix')copy('Please fix these things in my family file, then give me the whole file again:\n'+look().fix.map(x=>'- '+x).join('\n'),e.target)});
addEventListener('dragover',e=>{e.preventDefault();$('drop').classList.add('over')});addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').classList.remove('over')});
addEventListener('drop',async e=>{e.preventDefault();$('drop').classList.remove('over');const s=e.target.closest?.('[data-slot]'),f=[...e.dataTransfer.files];if(s&&f.length===1&&/^image\//.test(f[0].type)){try{S.photos[s.dataset.slot]=await shrink(f[0]);draw();put()}catch(x){say('photomsg',x.message,true)}}else if(f.length)take(f)});
load().then(got).then(w=>{if(w?.texts?.length){S=w;draw();say('msg','Welcome back. Your work was kept on this device.')}});
