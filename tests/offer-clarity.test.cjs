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
assert.match(shop,/Standalone tuning starts at \$500\. A project review is required to confirm scope and pricing before booking/);
assert.doesNotMatch(shop,/data-checkout-service="standalone-/);
assert.match(shop,/From \$150/);
assert.match(shop,/USD starting price/);
assert.match(fs.readFileSync('retail/terms.html','utf8'),/four one-hour live tuning sessions/);
console.log('Standalone live-session scope and feature pricing passed');

assert.doesNotMatch(shop,/\$150 (each|per feature)/);
assert.doesNotMatch(fs.readFileSync('retail/race-features.js','utf8'),/count\s*\*\s*150/);
