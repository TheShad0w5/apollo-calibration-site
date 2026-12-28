'use strict';
// Real guides, loader and delegated click handling. No external resources or navigation.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const read = path => fs.readFileSync('retail' + path, 'utf8');
const worker = 'https://tbk-store-production.keith-787.workers.dev';
const paths = ['EJ','FA20'].map(family => '/guides/Tuned_By_Keith_' + family + '_Remote_Tuning_Guide.pdf');
const legacy = ['subaru-etuning-process','subaru-datalogging-guide','vehicle-tuning-readiness-checklist']
  .map(name => '/downloads/' + name + '.pdf');
const pages = ['/downloads/', '/prepare-for-tuning-consultation.html'];

function openPage(t, page=pages[0], mode='yes') {
  const {window:w} = new JSDOM(read(page.endsWith('/') ? page+'index.html' : page), {
    url:'https://www.tunedbykeith.com'+page+(mode==='qa'?'?utm_source=qa&utm_medium=test':'?private=never-send'),
    runScripts:'outside-only'
  });
  const d=w.document, requests=[];
  w.fetch=(...args)=>{requests.push(args[0]);throw Error('Network disabled');};
  t.after(()=>{w.close();assert.deepEqual(requests,[]);});
  if (mode==='owner') w.localStorage.setItem('tbk-owner-exclude-v1','1');
  if (mode==='test') w.sessionStorage.setItem('tbk-measurement-test','1');
  if (mode==='privacy') Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
  if (mode==='dnt') Object.defineProperty(w.navigator,'doNotTrack',{value:'1'});
  if (['owner','test','qa','privacy','dnt'].includes(mode)) w.localStorage.setItem('tbk-analytics-choice','yes');
  w.eval(read('/ask-keith.js'));
  assert.equal(d.querySelectorAll('script[src^="/site-measurement.js"]').length,1);
  w.eval(read('/site-measurement.js'));
  if (['yes','ads','no'].includes(mode)) d.querySelector('#tbk-analytics-choice [data-choice="'+mode+'"]').click();
  function click(a, canceled=false) {
    const href=a.href, start=w.dataLayer.length;
    if(canceled) a.addEventListener('click',e=>e.preventDefault(),{once:true});
    let prevented;
    // Suppress jsdom navigation after the site's delegated listener has run.
    w.addEventListener('click',e=>{prevented=e.defaultPrevented;e.preventDefault();},{once:true});
    a.click();
    assert.equal(prevented,canceled);
    assert.equal(a.href,href);
    const events=w.dataLayer.slice(start).filter(c=>c[0]==='event');
    assert.doesNotMatch(JSON.stringify(events),/never-send|workers\.dev|download=1/);
    return Array.from(events,c=>[c[1],c[2].guide_path,c[2].send_to]);
  }
  return {w,d,click};
}

for(const page of pages) test(page+' reports both guide downloads once to GA4 only',t=>{
  const {w,d,click}=openPage(t,page,page===pages[0]?'yes':'ads');
  const ga=w.dataLayer.find(c=>c[0]==='config' && c[1].startsWith('G-'))[1];
  const links=[...d.querySelectorAll('main a[download][href*="/guides/"]')];
  assert.deepEqual(links.map(a=>a.href).sort(),paths.map(p=>worker+p+'?download=1').sort());
  for(const a of links) assert.deepEqual(click(a),[['guide_download',a.pathname,ga]]);
});

test('legacy PDFs keep their three paths, exclude canceled clicks and only target GA4',t=>{
  const {w,d,click}=openPage(t,pages[0],'ads');
  const ga=w.dataLayer.find(c=>c[0]==='config' && c[1].startsWith('G-'))[1];
  for(const path of legacy){
    const a=d.querySelector('main a[href="'+path+'"]');
    assert.deepEqual(click(a,true),[]);
    assert.deepEqual(click(a),[['guide_download',path,ga]]);
  }
});

test('ignore previews, cancellations, unexpected hosts, paths and parameters',t=>{
  const {d,click}=openPage(t,pages[1]);
  assert.deepEqual(click(d.querySelector('#welcome-example-guide')),[]);
  const link=d.querySelector('main a[download][href*="/guides/"]');
  assert.deepEqual(click(link,true),[]);
  for(const path of paths){
    const url=worker+path;
    for(const href of [url,url+'?download=0',url+'?download=1&private=never-send',url+'?download=1#preview',
      'https://other.invalid'+path+'?download=1',path+'?download=1',url.replace('https:','http:')+'?download=1',
      url.replace('_Remote','_Other')+'?download=1']){
      link.href=href;
      assert.deepEqual(click(link),[],href);
    }
  }
});

test('no measurement without consent, for excluded visits or after withdrawal',t=>{
  for(const mode of ['unset','no','owner','test','qa','privacy','dnt','ads']){
    const {d,click}=openPage(t,pages[0],mode);
    if(mode==='ads') d.querySelector('#tbk-analytics-choice [data-choice="no"]').click();
    for(const a of d.querySelectorAll('main a[href*=".pdf"]')) assert.deepEqual(click(a),[],mode);
  }
});
