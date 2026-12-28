// Exercises actual public forms and scripts offline. No submissions or requests.
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const site = 'https://www.tunedbykeith.com';
const read = p => fs.readFileSync('retail'+p+(p.endsWith('/')?'index.html':''),'utf8');
const key = 'tbk-campaign-attribution';
const ad = '?utm_source=google&utm_medium=cpc&utm_campaign=offer&utm_content=ad1&ads_device=m&gclid=FIXTURE';
const stored = w => JSON.parse(w.sessionStorage.getItem(key)||'{}');
function copy(from,to) {
  to.sessionStorage.clear();
  for (const k of Object.keys(from.sessionStorage)) to.sessionStorage.setItem(k,from.sessionStorage.getItem(k));
}
function visit(t,path,prev,opt={}) {
  const url=new URL(path,site);
  const {window:w}=new JSDOM(read(url.pathname),{url:url.href,runScripts:'outside-only'});
  t.after(()=>w.close());
  if(prev)copy(prev,w);
  if(opt.back)w.performance.getEntriesByType=()=>[{type:'back_forward'}];
  if(opt.privacy)Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
  w.localStorage.setItem('tbk-analytics-choice',opt.no?'no':'yes');
  w.localStorage.setItem('tbk-ad-measurement-choice',opt.basic?'no':'yes');
  w.eval(read('/site-measurement.js'));
  w.eval(read('/ask-keith.js'));
  return w;
}
function fields(w) {
  const form=w.document.querySelector('form[data-workspace-inquiry]');
  const formData=new w.FormData(form);
  // jsdom needs an explicit formdata event.
  form.dispatchEvent(Object.assign(new w.Event('formdata'),{formData}));
  return Object.fromEntries(formData);
}
function checkout(w) {
  const a=w.document.querySelector('a[data-checkout-service="ap-single"]');
  w.addEventListener('click',e=>e.preventDefault(),{once:true});
  a.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true}));
  const url=new URL(a.href);
  assert.equal(url.pathname,'/checkout');
  assert.equal(url.searchParams.get('service'),'ap-single');
  assert.equal(url.hash,'#setup');
  return Object.fromEntries(url.searchParams);
}
test('each linked project carries its own build and make into the inquiry',t=>{
  const brands={'mary-q60':'infiniti','thomas-gr86':'toyota','jaycee-focus-rs':'ford',
    'rocket-bunny-frs':'scion','911-cobb':'porsche','964-kinsler':'porsche','macan-cobb':'porsche'};
  const links=new Map(), failures=[];
  for(const m of read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)){
    for(const a of read(new URL(m[1]).pathname).matchAll(/<a\b[^>]*href="([^"]*[?&](?:amp;)?build=[^"]*)"/gi)){
      const url=new URL(a[1].replaceAll('&amp;','&'),site);
      if(url.origin===site && ['#request','#inquiry-form'].includes(url.hash))links.set(url.href,url.searchParams.get('build'));
    }
  }
  assert(new Set(links.values()).size>=23);
  for(const [url,id] of links){
    const w=visit(t,url);
    const data=fields(w);
    if(!data.build_source||data.attribution_build!==id||data.attribution_vehicle!==(brands[id]||'subaru'))failures.push(id);
    w.close();
  }
  assert.deepEqual(failures,[]);
});
test('a second STI replaces a previous STI without losing the original campaign',t=>{
  const first=visit(t,'/chris-2020-sti-flex-fuel.html'+ad);
  const next=visit(t,'/corey-2005-sti-haltech-build.html',first);
  assert.equal(stored(next).build,'corey-sti');
  const shop=visit(t,next.document.querySelector('main a[href*="build=corey-sti"]').href,next);
  const data=fields(shop),out=checkout(shop);
  assert.match(data.build_source,/Corey/);
  assert.equal(data.attribution_build,'corey-sti');assert.equal(out.build,'corey-sti');
  assert.equal(out.vehicle,'subaru');assert.equal(out.utm_content,'ad1');
  assert.equal(data.utm_campaign,'offer');assert(!JSON.stringify(out).includes('FIXTURE'));
});
test('the existing-order page is neutral',t=>{
  const gr=visit(t,'/thomas-2024-gr86-hks-turbo.html');
  const shop=visit(t,'/shop.html',visit(t,'/existing-order.html',gr));
  assert.equal(fields(shop).attribution_vehicle,'toyota');
  assert.equal(checkout(shop).build,'thomas-gr86');
  assert.deepEqual(stored(visit(t,'/existing-order.html')),{});
});
test('a different make clears stale project context and unknown IDs cannot propagate',t=>{
  const s=visit(t,'/armando-wrx-dyno-video.html'+ad);
  assert.equal(stored(s).build,'armando-wrx');
  const p=visit(t,'/porsche-tuning.html',s);
  assert.equal(stored(p).vehicle,'porsche');assert.equal(stored(p).build,undefined);
  p.sessionStorage.setItem(key,JSON.stringify({build:'UNKNOWN',vehicle:'UNKNOWN'}));
  const shop=visit(t,'/shop.html?build=UNKNOWN',p);
  assert.equal(fields(shop).attribution_build,undefined);
  assert.equal(checkout(shop).vehicle,undefined);
});
for(const back of [true,false])test((back?'back navigation':'cached restore')+' keeps newer campaign and device together',t=>{
  let old=visit(t,'/shop.html'+ad);
  const newer=visit(t,'/shop.html'+ad.replace('ad1','ad2').replace('device=m','device=c'),old);
  if(back)old=visit(t,'/shop.html'+ad,newer,{back:true});
  else{
    copy(newer,old);
    old.dispatchEvent(new old.PageTransitionEvent('pageshow',{persisted:true}));
  }
  const data=fields(old),out=checkout(old);
  assert.equal(data.utm_content,'ad2');assert.equal(data.ads_device,'c');
  assert.equal(out.utm_content,'ad2');assert.equal(stored(old).content,'ad2');
  assert(!JSON.stringify([...old.dataLayer].at(-1)).includes('FIXTURE'));
  old.localStorage.setItem('tbk-analytics-choice','no');
  old.dispatchEvent(new old.PageTransitionEvent('pageshow',{persisted:true}));
  assert.equal(fields(old).utm_content,undefined);assert.equal(checkout(old).utm_content,undefined);
});
test('a new source clears old creative and ad details',t=>{
  const old=visit(t,'/shop.html'+ad);
  const data=fields(visit(t,'/shop.html?utm_source=bing&utm_medium=organic',old));
  assert.equal(data.utm_source,'bing');assert.equal(data.utm_content,undefined);
  assert.equal(data.ads_device,undefined);
});
test('consent, owner and privacy exclusions remain effective',t=>{
  for(const opt of [{no:true},{privacy:true},{extra:'&tbk_owner=1'},{extra:'&tbk_test=1'}]){
    const w=visit(t,'/shop.html'+ad+'&build=corey-sti'+(opt.extra||''),null,opt);
    const data=fields(w),out=checkout(w);
    assert.equal(data.attribution_build,undefined);assert.equal(data.utm_content,undefined);
    assert.equal(out.build,undefined);assert.equal(out.utm_content,undefined);
  }
  assert.equal(fields(visit(t,'/shop.html'+ad,null,{basic:true})).ads_device,undefined);
});
