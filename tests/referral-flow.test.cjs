'use strict';
// Exercise the published page markup with no network, real tokens or customer data.
const fs = require('node:fs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM, VirtualConsole} = require('jsdom');
const read = file => fs.readFileSync('retail/' + file, 'utf8');
const origin = 'https://www.tunedbykeith.com';
const campaign = '?utm_source=facebook&utm_medium=organic_social&utm_campaign=tbk_referrals&utm_content=launch';
const query = campaign + '&code=TBK-NOT-A-REAL-CODE&email=privacy%40example.invalid';
const paths = ['/existing-order.html#find-order', '/shop.html#new-tunes'];
function launch(t, mode, path = '/referrals.html', search = query) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', error => errors.push(error.message));
  const {window:w} = new JSDOM(read('referrals.html'), {
    url: origin + path + search, runScripts:'outside-only', virtualConsole:vc
  });
  t.after(() => {w.close(); assert.deepEqual(errors, []);});
  const d = w.document;
  const entry = [...d.scripts].map(s=>s.getAttribute('src')||'');
  const direct = entry.findIndex(p=>p.startsWith('/site-measurement.js'));
  const ask = entry.findIndex(p=>p.startsWith('/ask-keith.js'));
  assert(ask >= 0);
  if (mode==='owner') w.localStorage.setItem('tbk-owner-exclude-v1','1');
  if (mode==='test') w.sessionStorage.setItem('tbk-measurement-test','1');
  if (mode==='privacy') Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
  if (mode==='dnt') Object.defineProperty(w.navigator,'doNotTrack',{value:'1'});
  const events = [], requests = [];
  w.fetch = (...args) => { requests.push(args[0]); throw Error('Network disabled'); };
  w.dataLayer = [];
  w.dataLayer.push = function(...commands) {
    for(const cmd of commands) if(cmd[0]==='event') events.push([cmd[1],cmd[2]]);
    return Array.prototype.push.apply(this,commands);
  };
  // Follow the explicit loader and the real fallback in document order, exactly once.
  const measurement=read('site-measurement.js');
  if(direct !== -1) {
    assert(direct<ask && d.scripts[direct].defer);
    w.eval(measurement);
  }
  w.eval(read('ask-keith.js'));
  assert.equal(d.querySelectorAll('script[src^="/site-measurement.js"]').length,1);
  if(direct===-1) w.eval(measurement);
  assert.equal(d.querySelectorAll('script[src*="googletagmanager.com"]').length,0);
  if(['yes','ads','no'].includes(mode)) d.querySelector('#tbk-analytics-choice [data-choice="'+mode+'"]').click();
  const links = [...d.querySelectorAll('#referrals a[href]')];
  const click = (link, options={}) => {
    // Prevent jsdom's page navigation only after the site's document listener has run.
    let intercepted;
    w.addEventListener('click', e=>{intercepted=e.defaultPrevented; e.preventDefault();},{once:true});
    const ev = new w.MouseEvent('click', {bubbles:true,cancelable:true,button:0,...options});
    link.dispatchEvent(ev);
    assert.equal(intercepted, false);
  };
  t.after(()=>{
    assert.deepEqual(requests,[]);
    assert(!events.some(([name])=>['conversion','begin_checkout','purchase','inquiry_confirmation','qualify_lead'].includes(name)));
    assert(!/TBK-NOT-A-REAL-CODE|example\.invalid|#find-order|#new-tunes/.test(JSON.stringify(events)));
  });
  return {w,d,links,click,events,nav:()=>events.filter(([name])=>name.includes('referral_'))};
}
for(const [source,content] of [['facebook','launch'],['instagram','story'],['youtube','community']]) {
  test(source+' retains the reviewed campaign and separates the two public referral choices',t=>{
    const {w,d,links,click,nav,events}=launch(t,'yes','/referrals.html',query.replace('facebook',source).replace('launch',content));
    assert.equal(events.filter(([name])=>name==='page_view').length,1);
    assert.equal(d.querySelectorAll('script[src*="googletagmanager.com"]').length,1);
    const cfg=w.dataLayer.find(a=>a[0]==='config' && a[1].startsWith('G-'));
    assert.equal(cfg[2].campaign_source,source);
    assert.equal(cfg[2].campaign_content,content);
    assert.equal(cfg[2].campaign_medium,'organic_social');
    assert.deepEqual(links.map(a=>a.getAttribute('href')),[...paths,paths[1]]);
    assert.equal(nav().length,0);
    for (const a of links) click(a);
    assert.deepEqual(nav().map(([name])=>name),['referral_order_click','referral_tunes_click','referral_tunes_click']);
    for(const [,params] of nav()){
      assert.equal(params.send_to,cfg[1]);
      assert.equal(params.promotion_campaign,'tbk_referrals');
      assert.equal(params.page_location,origin+'/referrals.html');
    }
    assert.deepEqual(links.map(a=>a.getAttribute('href')),[...paths,paths[1]]);
  });
}
for(const mode of ['no','unset','owner','test','privacy','dnt']) {
  test('no referral reporting for '+mode,t=>{
    const {links,click,nav,w}=launch(t,mode);
    if(!['unset','no'].includes(mode)){
      w.localStorage.setItem('tbk-analytics-choice','yes');
      w.document.querySelector('#tbk-analytics-choice [data-choice="ads"]')?.click();
    }
    for(const link of links)click(link);
    assert.deepEqual(nav(),[]);
  });
}
test('a withdrawal takes effect immediately',t=>{
  const {w,links,click,nav}=launch(t,'ads');
  click(links[0]); assert.equal(nav().length,1);
  w.localStorage.setItem('tbk-analytics-choice','no');
  click(links[1]); assert.equal(nav().length,1);
});
test('ignore unrelated, cancelled, external, modified and private destinations',t=>{
  const {d,links,click,nav}=launch(t,'yes');
  const link=links[0];
  click(link,{button:2});
  link.addEventListener('click',e=>e.preventDefault(),{once:true});
  link.click();
  for(const href of ['/shop.html#request','/shop.html?code=private#new-tunes','https://example.org/shop.html#new-tunes','/existing-order.html#private']){
    link.href=href;click(link);
  }
  link.href=paths[0];link.download='example';click(link);
  link.removeAttribute('download');d.body.append(link);click(link);
  assert.deepEqual(nav(),[]);
});
test('identical destinations outside the guide do not count as a referral',t=>{
  const {links,click,nav}=launch(t,'yes','/shop.html');
  click(links[1]);assert.deepEqual(nav(),[]);
});
test('existing referral destinations resolve to their correct public sections',()=>{
  for(const path of paths){
    const url = new URL(path,origin);
    const d=new JSDOM(read(url.pathname.slice(1))).window.document;
    assert.equal(d.querySelectorAll(url.hash).length,1);
    d.defaultView.close();
  }
});
