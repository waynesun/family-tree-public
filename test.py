"""Go through the whole site as a visitor would. Run: uv run --with playwright python test.py [folder for screenshots]"""
import http.server,json,os,re,sys,tempfile,threading
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.stdout.reconfigure(encoding='utf-8')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/';bad=[];shots=sys.argv[1] if len(sys.argv)>1 else None;tmp=tempfile.mkdtemp()
def ok(name,x,info=''):
    print('ok ' if x else 'BAD',name,'' if x else info)
    if not x:bad.append(name)
with sync_playwright() as p:
    for c in('chrome','msedge',None):
        try:b=p.chromium.launch(channel=c);break
        except Exception:pass
    def page(w=1280,**k):
        x=b.new_context(viewport={'width':w,'height':900},accept_downloads=True,**{'locale':'en-US','timezone_id':'America/New_York',**k});g=x.new_page()
        g.on('pageerror',lambda e:ok('script error',False,str(e)[:300]));g.on('response',lambda r:ok('missing file',False,r.url) if r.status>=400 and 'favicon' not in r.url else None);return g
    snap=lambda g,n,full=True:shots and g.screenshot(path=f'{shots}/{n}.png',full_page=full)
    wide=lambda g:g.evaluate('document.documentElement.scrollWidth-innerWidth')
    # Every page at phone and computer width
    for w in(320,390,1280):
        g=page(w)
        for u in('','method.html','make.html','example/'):
            g.goto(U+u);g.wait_for_timeout(500);ok(f'{u or "start"} fits {w}',wide(g)<=0,wide(g))
            if w!=320:snap(g,f'{(u or "start").strip("/").split(".")[0]}-{w}')
        g.context.close()
    # The starting message can be copied
    g=page();g.context.grant_permissions(['clipboard-read','clipboard-write']);g.goto(U);g.wait_for_function("document.getElementById('msg').textContent.length>5000");g.click('#copy');g.wait_for_timeout(200)
    same=lambda s:s.replace('\r\n','\n').strip()
    ok('message copied whole',same(g.evaluate('navigator.clipboard.readText()'))==same(open('starter.txt',encoding='utf8').read()));g.context.close()
    # The example opens in the reader's language and every view shows
    g=page(locale='fr-CA');g.goto(U+'example/');g.wait_for_selector('main:not([hidden]) h1');ok('French reader gets French',g.evaluate('document.documentElement.lang')=='fr');snap(g,'example-fr')
    g.click('main:not([hidden]) [data-to=en]');ok('switches to English',g.evaluate('document.documentElement.lang')=='en')
    ok('dates stand alone',g.locator('main:not([hidden]) .when').first.inner_text()=='1908',g.locator('main:not([hidden]) .when').first.inner_text())
    for v in('roots','places','museum','findings'):
        g.click(f'main:not([hidden]) .tabs [data-v={v}]');ok(f'{v} shows',g.locator(f'main:not([hidden]) .view[data-v={v}]').is_visible());snap(g,'example-'+v)
    ok('nothing private in the example page',"Armand left the mill" not in g.content());g.context.close()
    # A first-time user: a file mangled the way chat apps do it, then photos, a recording, a password, and opening the result
    en=open('example/moreau.txt',encoding='utf8').read()
    mess='Here is your family file!\n```text\n'+re.sub(r'(?m)^(Chapter|Photo|Section):',r'**\1:**',en)+'\n```\nLet me know what you think.'
    g=page();g.goto(U+'make.html');g.wait_for_timeout(300)
    g.click('summary');g.fill('#paste','hello');g.click('#use');ok('a wrong file gets a kind answer','plain text file' in g.inner_text('#msg'))
    g.fill('#paste',mess);g.click('#use');g.wait_for_selector('#slots .p');ok('four photo places, minus the repeat',g.locator('#slots .p').count()==3,g.locator('#slots .p').count())
    ok('private notes are listed',g.locator('#priv li').count()==2);ok('nothing to fix',not g.inner_text('#fix'),g.inner_text('#fix'))
    for i,f in enumerate(('mills','street','river')):g.locator('#slots input').nth(i).set_input_files(f'example/{f}.jpg');g.wait_for_function('n=>document.querySelectorAll("#slots img").length===n',arg=i+1)
    g.locator('#recs input').set_input_files('example/recording-1.mp3');g.wait_for_function("/Added/.test(document.getElementById('recmsg').textContent)",timeout=30000);ok('five voices cut',g.inner_text('#recmsg').startswith('Added 5'),g.inner_text('#recmsg'))
    g.wait_for_timeout(500);snap(g,'make-full');f=g.frame_locator('#view');ok('preview shows the story',f.locator('h1').first.inner_text()=='The Moreau family');ok('preview has voices',f.locator('.say').count()==5)
    with g.expect_download() as d:g.click('#save')
    work=tmp+'/work.json';d.value.save_as(work)
    g.fill('#pw','short');g.click('#finish');ok('short password refused','8' in g.inner_text('#pwmsg'))
    g.click('#suggest');word=g.input_value('#pw');ok('suggests four words',len(word.split())==4);g.fill('#hint','Text Jeanne. <b>x</b>')
    with g.expect_download() as d:g.click('#finish')
    out=tmp+'/page.html';d.value.save_as(out);raw=open(out,encoding='utf8').read()
    ok('locked file shows nothing',not re.search('Moreau|Rosalie|Lowell|data:image|'+re.escape(word),raw));print('   locked page size, KB:',len(raw)//1024)
    g.reload();g.wait_for_selector('#slots img');ok('work kept after closing',g.locator('#slots img').count()==3)
    g.click('#fresh');g.click('#yes');g.wait_for_function("document.getElementById('rest').hidden");g.reload();g.wait_for_timeout(400);ok('start over removes everything',g.locator('#slots img').count()==0)
    g.set_input_files('#files',work);g.wait_for_selector('#slots img');ok('saved work comes back',g.locator('#slots img').count()==3 and '5 of 5' in g.inner_text('#recs'))
    g.set_input_files('#files','example/moreau-french.txt');g.wait_for_function("document.querySelectorAll('#have li').length===2");ok('French lines up with English',not g.inner_text('#fix'),g.inner_text('#fix'))
    g.check('#open')
    with g.expect_download() as d:g.click('#finish')
    two=tmp+'/two.html';d.value.save_as(two);t=open(two,encoding='utf8').read();ok('private notes not in the shared file','Armand left the mill' not in t and 'départ d’Armand' not in t);ok('photos stored once',t.count('data:image/jpeg')==3,t.count('data:image/jpeg'));g.context.close()
    # The finished files, opened straight from disk
    g=page(390);g.goto('file:///'+out.replace('\\','/'));snap(g,'gate-390');g.fill('#pw','wrong words here');g.click('button');g.wait_for_function("document.getElementById('note').textContent");ok('wrong password refused',g.locator('h1').count()==0 and 'didn’t work' in g.inner_text('#note'))
    ok('the hint is only text',g.locator('#hint b').count()==0);g.fill('#pw',word);g.click('button');g.wait_for_selector('main h1');ok('opens with the password',g.locator('main .say').count()==5)
    ok('photos show',g.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().then(()=>1,()=>0)})).then(a=>a.length===4&&a.every(Boolean))"))
    g.locator('.say').first.click();g.wait_for_timeout(900);ok('a voice plays',g.locator('.say').first.get_attribute('aria-pressed')=='true' and float(g.evaluate("getComputedStyle(document.querySelector('.say')).getPropertyValue('--p')"))>0)
    ok('finished page fits a phone',wide(g)<=0);snap(g,'finished-390');g.context.close()
    g=page(locale='fr-FR');g.goto('file:///'+two.replace('\\','/'));g.wait_for_selector('main:not([hidden]) h1');ok('two-language file opens in French',g.locator('main:not([hidden]) h1').first.inner_text()=='La famille Moreau');g.context.close()
    # Text from a chat can't run code; private-looking details are pointed out; other scripts work
    g=page();g.goto(U);g.add_script_tag(url='read.js')
    r=g.evaluate("""()=>{const d=Family.read('Family page: X\\nLanguage: Traditional Chinese\\nSection: Story\\nTitle: 林家\\n<img src=x onerror=alert(1)> [a](javascript:alert(1)) [b](https://e.org/"onx)\\n\\nChapter：渡海\\n他說\\n要走。\\nQuote: 「走吧」 | 女兒 | 錄音 2，1:02:03 到 1:02:09');return{lang:d.lang,h:Family.render(d,{photos:{},clips:{}}).html,q:Family.quotes(d)[0].moment}}""")
    ok('no code gets through','<img' not in r['h'] and 'href="javascript' not in r['h'] and '"onx' not in r['h'],r['h']);ok('Chinese is read',r['lang']=='zh-Hant' and '他說要走。' in r['h'] and r['q']=={'rec':2,'from':3723,'to':3729,'key':'2@3723-3729'},r)
    g.context.close();g=page();g.goto(U+'make.html');g.wait_for_timeout(300);g.click('summary')
    g.fill('#paste','Family page: T\nSection: Story\nTitle: T\nCall 617-555-0123 or a@b.org. Ana was born May 4, 1990 in Lima. In 1908-1910 they moved. Ines was born 1931 or 1932.\n\nQuote: hi | Ana | Recording 1\nSection: Odd\nx');g.click('#use');m=g.inner_text('#mind');ok('private details pointed out',g.locator('#mind li').count()==3,m);ok('problems explained',g.locator('#fix li').count()==2,g.inner_text('#fix'))
    b.close()
print('PASS' if not bad else f'FAIL: {len(bad)}');sys.exit(bool(bad))
