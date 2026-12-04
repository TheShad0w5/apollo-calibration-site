'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const prep=fs.readFileSync('retail/prepare-for-tuning-consultation.html','utf8');
assert.ok(!prep.includes('Custom e-tunes include up to eight'));
assert.ok(!prep.includes('understand eight revisions'));
assert.match(prep,/Accessport single-fuel tunes include up to eight revisions; Accessport flex-fuel tunes include up to twelve/);
assert.match(prep,/initial calibration counts as revision 1 within the included allowance/);
const landing=fs.readFileSync('retail/subaru-wrx-sti-tuning.html','utf8');
assert.match(landing,/href="\/checkout\?service=ap-single#setup"/);
assert.match(landing,/href="#generation">Find My WRX or STI Tune/);
assert.match(landing,/href="#inquiry-form">Ask Keith about my setup/);
assert.match(landing,/<div class="hero-actions"><a class="button" href="#generation">/);
console.log('Offer scope and buyer/requirements/inquiry routes passed');

const shop=fs.readFileSync('retail/shop.html','utf8');
const {JSDOM}=require('C:/Users/TheSh/Documents/Codex/2026-09-28/let/work/admin-unified/test-tools/node_modules/jsdom/lib/api.js');
const document=new JSDOM(shop).window.document;
for(const [scope,title,price] of [['single','Single fuel','$750'],['flex','Flex fuel','$1,000'],['startup','Startup map','$150'],['setup','Setup & first start','$350']]){
 const link=document.querySelector('#standalone-project a[href*="standalone_scope='+scope+'#request"]'),card=link.closest('article');
 assert.equal(card.querySelector('h4').textContent,title);
 assert.equal(card.querySelector('.service-price').textContent,price+' USD');
 assert(card.parentElement.classList.contains('pricing-card-grid'));
}
for (const scope of ['single','flex','retune','startup','setup']) assert.ok(shop.includes('service=standalone-project&amp;standalone_scope='+scope+'#request'));
assert.match(shop,/before you pay/);
assert.match(shop,/full standalone tune booked within 30 days on the same setup/);
assert.doesNotMatch(shop,/data-checkout-service="standalone-/);
assert.match(shop,/From \$150/);
assert.match(shop,/USD starting price/);
assert.match(fs.readFileSync('retail/terms.html','utf8'),/four one-hour live tuning sessions/);
console.log('Standalone live-session scope and feature pricing passed');

assert.doesNotMatch(shop,/\$150 (each|per feature)/);
assert.doesNotMatch(fs.readFileSync('retail/race-features.js','utf8'),/count\s*\*\s*150/);

// Current package anchors must reach the shop; retired EcuTek routes stay paused.
const vm=require('node:vm'),intake=fs.readFileSync('retail/tune-intake.js','utf8');
for(const hash of ['#shop-ecutek',...['20','24'].flatMap(g=>['na','boosted-single','boosted-flex'].map(p=>'#ecutek-fa'+g+'-'+p)),'#ecutek-retired']){
 const dom=new JSDOM(shop),redirects=[];
 vm.runInNewContext(intake,{document:dom.window.document,location:{search:'?tbk_test=1',hash,origin:'https://www.tunedbykeith.com',replace:url=>redirects.push(url)},URL,URLSearchParams,Event:dom.window.Event});
 assert.equal(redirects.length,hash==='#ecutek-retired'?1:0,hash);
 if(redirects.length)assert.equal(redirects[0],'https://www.tunedbykeith.com/service-unavailable.html?tbk_test=1');
 dom.window.close();
}
console.log('Seven current EcuTek anchors remain usable; retired routes stay blocked.');
