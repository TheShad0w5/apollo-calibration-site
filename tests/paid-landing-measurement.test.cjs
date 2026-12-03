'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM}=require('C:/Users/TheSh/Documents/Codex/2026-09-28/let/work/admin-unified/test-tools/node_modules/jsdom/lib/api.js');
const script=fs.readFileSync('retail/site-journeys.js','utf8');
const paidPages=['subaru-wrx-sti-tuning.html','2022-plus-wrx-etuning.html','2015-2021-wrx-etuning.html','ej-wrx-sti-etuning.html'];
for(const file of paidPages){
 for(const [query,visible] of [['?utm_source=google&utm_medium=cpc',true],['?utm_source=chatgpt&utm_medium=paid',true],['?utm_source=google&utm_medium=organic',false],['',false]]){
  const dom=new JSDOM(fs.readFileSync('retail/'+file,'utf8'),{url:'https://www.tunedbykeith.com/'+file+query,runScripts:'outside-only'});
  dom.window.eval(script);
  assert.equal(dom.window.document.getElementById('inquiry-form').closest('details.journey-details').open,visible,file+' paid inquiry visibility');
  assert.equal(dom.window.document.querySelectorAll('script[src*="googletagmanager.com"]').length,0,'Showing a form must not enable measurement');
  dom.window.close();
 }
}
console.log('PASS: paid inquiry visibility across four Subaru pages; organic layout and consent preserved.');
const contact=fs.readFileSync('retail/ask-keith.js','utf8');
const loader=contact.slice(contact.indexOf('// Load optional measurement and the inquiry return flow.'),contact.indexOf('// Carry a known build reference'));
for(const file of [...paidPages,'inquiry-received.html']){
 const dom=new JSDOM(fs.readFileSync('retail/'+file,'utf8'),{url:'https://www.tunedbykeith.com/'+file,runScripts:'outside-only'});
 const d=dom.window.document,scripts=[...d.scripts];
 const measure=scripts.find(n=>n.getAttribute('src')?.startsWith('/site-measurement.js'));
 const contactScript=scripts.find(n=>n.getAttribute('src')?.startsWith('/ask-keith.js'));
 assert(measure?.defer&&scripts.indexOf(measure)<scripts.indexOf(contactScript),file+' independent measurement loader');
 dom.window.eval(loader);
 assert.equal(d.querySelectorAll('script[src^="/site-measurement.js"]').length,1,file+' duplicate measurement loader');
 dom.window.eval(fs.readFileSync('retail/site-measurement.js','utf8'));
 assert.equal(d.querySelectorAll('script[src*="googletagmanager.com"]').length,0,'No Google tag before consent');
 d.querySelector('#tbk-analytics-choice [data-choice="ads"]').click();
 assert.equal(d.querySelectorAll('script[src*="googletagmanager.com"]').length,1,'Consent initializes one Google tag');
 assert(dom.window.dataLayer.some(args=>args[0]==='config'&&args[1]==='G-NTVQD1HRNV'),'GA4 configured after consent');
 assert(dom.window.dataLayer.some(args=>args[0]==='config'&&args[1]==='AW-18533496599'),'Google Ads configured after consent');
 dom.window.close();
}
const fallback=new JSDOM('<!doctype html><head></head><body></body>',{url:'https://www.tunedbykeith.com/shop.html',runScripts:'outside-only'});
fallback.window.eval(loader);fallback.window.eval(loader);
assert.equal(fallback.window.document.querySelectorAll('script[src^="/site-measurement.js"]').length,1,'Other pages retain a single fallback loader');
fallback.window.close();
console.log('PASS: consent-gated measurement initializes once; other pages retain their fallback.');

