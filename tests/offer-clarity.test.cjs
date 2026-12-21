'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const prep=fs.readFileSync('retail/prepare-for-tuning-consultation.html','utf8');
assert.ok(!prep.includes('Custom e-tunes include up to eight'));
assert.ok(!prep.includes('understand eight revisions'));
assert.match(prep,/Accessport single-fuel tunes include up to eight revisions; Accessport flex-fuel tunes include up to twelve/);
assert.match(prep,/initial calibration counts as revision 1 within the included allowance/);
const landing=fs.readFileSync('retail/subaru-wrx-sti-tuning.html','utf8');
assert.match(landing,/href="\/checkout\?service=ap-single#setup"/);
assert.match(landing,/href="#subaru-accessport-options">Compare &amp; order a tune/);
for(const anchor of ["inquiry-form","subaru-accessport-options"])assert.ok(landing.includes('id="'+anchor+'"'));
assert.match(landing,/href="#inquiry-form">Ask Keith about my setup/);
assert.match(landing,/<div class="hero-actions"><a class="button" href="#inquiry-form">/);
console.log('Offer scope and buyer/requirements/inquiry routes passed');

const shop=fs.readFileSync('retail/shop.html','utf8');
const {JSDOM}=require('jsdom');
const document=new JSDOM(shop).window.document;
assert.match(shop,/Standalone ECU tuning/);
assert.match(shop,/four one-hour live sessions/);
assert.equal(document.querySelectorAll("a.package-example").length,3);
assert.match(shop,/\$500/);
assert.match(shop,/project review/i);
assert.doesNotMatch(shop,/data-checkout-service="standalone-/);
assert.match(shop,/From \$150/);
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
