// Run from the repository root with jsdom. No requests or submissions.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { JSDOM } = require('jsdom');
const base = 'https://www.tunedbykeith.com';
const support = '/link-ecu-support.html', guide = '/knowledge/link-ecu.html';
const read = path => fs.readFileSync('retail' + path, 'utf8');
function page(t, path) {
  const {window} = new JSDOM(read(path.split('?')[0]), {url:base + path, runScripts:'outside-only'});
  t.after(() => window.close());
  return window.document;
}
function entities(d) {
  return [...d.querySelectorAll('script[type="application/ld+json"]')].flatMap(el => {
    const data = JSON.parse(el.textContent);
    return data['@graph'] || data;
  });
}
test('the Link ECU listing distinguishes PCLink help from tuning', t => {
  const d = page(t,support);
  assert.doesNotMatch(read(support), /\bECU\s+ECU\b/i);
  assert.equal(d.querySelectorAll('h1').length,1);
  assert.match(d.querySelector('h1').textContent,/PCLink/);
  assert.match(d.title,/Link ECU.*G4X.*PCLink/);
  assert.notEqual(d.title,page(t,'/link-ecu-tuning.html').title);
  const description=d.querySelector('meta[name=description]').content;
  for (const attr of ['property="og:', 'name="twitter:']) {
    assert.equal(d.querySelector('meta['+attr+'title"]').content,d.title);
    assert.equal(d.querySelector('meta['+attr+'description"]').content,description);
  }
  const graph=entities(d);
  for (const kind of ['WebPage','Service']) {
    const item=graph.find(x=>x['@type']===kind);
    assert.equal(item.url,base+support);
    assert.equal(item.description,description);
    assert.match(item.name,/PCLink/);
    if (kind==='WebPage') assert.equal(item.name,d.title);
    else assert.equal(item.name,item.serviceType);
  }
});
test('software guide links to troubleshooting and back to the right section', t => {
  const d=page(t,guide), s=page(t,support);
  assert.ok(d.querySelector('main a[href="'+support+'"]'));
  const back=s.querySelector('main a[href^="'+guide+'#"]');
  assert.ok(back && d.getElementById(back.hash.slice(1)));
  assert.ok(s.querySelector('main a[href="/common-link-g4x-startup-problems.html"]'));
  assert.ok(read('/llms.txt').includes('('+base+support+')'));
  const map=new JSDOM(read('/sitemap.xml'),{contentType:'text/xml'}).window;
  t.after(()=>map.close());
  for (const doc of [d,s]) {
    assert.equal(doc.querySelector('link[rel=canonical]').href,doc.URL);
    const rows=Array.from(map.document.querySelectorAll('url')).filter(el=>el.querySelector('loc').textContent===doc.URL);
    assert.equal(rows.length,1);
    if(doc===d) assert.equal(rows[0].querySelector('lastmod').textContent.slice(0,10),entities(d).find(x=>x.dateModified).dateModified.slice(0,10));
  }
});
test('a symptom and a calibration project lead to separate editable Link ECU requests', t => {
  const s=page(t,support);
  for(const service of ['diagnostic-support','standalone']) {
    const a=s.querySelector('main a[href^="/shop.html?service='+service+'&"]');
    assert.ok(a,service);
    const url=new URL(a.href);
    assert.equal(url.hash,'#request');
    assert.deepEqual([...url.searchParams],[['service',service],['platform','Link ECU']]);
    const d=page(t,url.pathname+url.search+url.hash);
    d.defaultView.eval(read('/tune-intake.js'));
    const form=d.getElementById('tune-intake');
    assert.equal(form.action,base+'/api/inquiry');
    assert.equal(form.elements.platform.value,'Link ECU');
    assert.equal(form.elements.platform.disabled,false);
    assert.equal(form.elements.tuning_interest.disabled,false);
    assert.match(form.elements.tuning_interest.value, service==='diagnostic-support' ? /ECU & datalog troubleshooting/ : /standalone/i);
    for (const key of ['name','email','vehicle','message']) assert.equal(form.elements[key].value,'');
  }
});

function intake(t,query){
  const doc=page(t,'/shop.html?'+query+'#request');
  const w=doc.defaultView;
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  for (const script of doc.querySelectorAll('script[src]')) {
    const path=new URL(script.src).pathname;
    if(['/ask-keith.js','/tune-intake.js','/subaru-packages.js','/finder-handoff.js','/race-features.js','/site-journeys.js',
        '/tuning-inquiry.js','/setup-review.js'].includes(path)) w.eval(read(path));
  }
  return doc.getElementById('tune-intake');
}
test('quoted ECU work shows the form before shopping and preserves user edits', t => {
  for(const kind of ['Link ECU','Emtron','MoTeC','Haltech','MaxxECU','Standalone ECU / other']){
    for(const service of ['standalone','diagnostic-support']){
      const form=intake(t,new URLSearchParams({service,platform:kind}));
      const {platform,tuning_interest:interest,message}=form.elements;
      assert.equal(platform.value,kind);
      const box=form.querySelector('.inquiry-purchase-path');
      assert.ok(box && box.querySelector('a[href="/shop.html#service-menu"]'));
      assert.equal(form.lastElementChild,box);
      assert.match(form.ownerDocument.querySelector('#request > div > h2').textContent,
        service==='standalone'?/quote/i:/symptoms|problem/i);
      const original=interest.value;
      message.value='Test text';
      platform.value=kind==='Link ECU'?'MoTeC':'Link ECU';
      platform.dispatchEvent(new form.ownerDocument.defaultView.Event('change',{bubbles:true}));
      assert.notEqual(form.lastElementChild,box);
      assert.equal(interest.value,original);
      assert.equal(message.value,'Test text');
    }
  }
});
test('general, conflicting and build routes retain their own form layout',t=>{
  const pair='platform=Link%20ECU&service=diagnostic-support';
  for(const query of ['service=diagnostic-support&platform=',pair+'&service=standalone',
    'service=diagnostic-support&finder=1','service=standalone-project&platform=Atlas',
    'service=standalone-project&standalone_scope=flex','service=cobb&vehicle=BMW&vehicle=Toyota',
    'service=cobb&vehicle=unknown','service=standalone-project&platform=Link%20ECU&platform=Link%20ECU',
    'service=diagnostic-support&build=link-wrx','service=diagnostic-support&vehicle=Subaru',
    pair+'&platform=Emtron',pair+'&build=link-wrx',pair+'&equipment=check',
    'platform=Atlas&service=standalone','service=ap-single&platform=Link%20ECU']){
    const form=intake(t,query);
    assert.notEqual(form.lastElementChild,form.querySelector('.inquiry-purchase-path'),query);
  }
});
test('direct review links from public pages show the inquiry first and never imply payment', t => {
  const urls=new Set();
  for(const m of read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)){
    const route=new URL(m[1]).pathname;
    const html=read(route.endsWith('/') ? route+'index.html':route);
    for(const link of html.matchAll(/href="\/shop\.html\?([^"]+)#request"/g)){
      const query=new URLSearchParams(link[1].replaceAll('&amp;','&'));
      if(!query.has('build') && ['diagnostic-support','standalone-project','road','trackside-support','porsche','cobb'].includes(query.get('service'))) urls.add(query.toString());
    }
  }
  assert.ok(urls.size>=18);
  for(const query of urls) {
    const params=new URLSearchParams(query), sku=params.get('service'),form=intake(t,query);
    const doc=form.ownerDocument;
    const title=doc.querySelector('#request > div > h2');
    assert.match(title.previousElementSibling.textContent,/NO PAYMENT REQUIRED/,query);
    assert.ok(form.lastElementChild.matches('.inquiry-purchase-path'),query);
    const fields=form.elements;
    assert.equal(fields.platform.value,params.get('platform')||(sku==='cobb'?'COBB Accessport':''),query);
    assert.equal(fields.tuning_interest.disabled,false);
    assert.ok(fields.tuning_interest.value,query);
    assert.equal(form.querySelector('input[name=service]:enabled'),null);
    if(sku==='standalone-project') assert.equal(form.querySelector('.inquiry-details').open,true);
    for(const name of ['name','email','vehicle','message']) assert.equal(fields[name].value,'');
    fields.message.value='Keep this message';
    fields.tuning_interest.value='Help choosing';
    fields.tuning_interest.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));
    assert.equal(fields.message.value,'Keep this message');
    assert.doesNotMatch(title.previousElementSibling.textContent,/NO PAYMENT REQUIRED/);
  }
});
