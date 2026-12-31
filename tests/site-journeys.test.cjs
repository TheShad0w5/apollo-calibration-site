const fs=require('fs'),path=require('path'),assert=require('assert/strict');const {JSDOM}=require('jsdom');
// The Dec 30 fixture review changed four Subaru question placeholders and
// 21 schema digests only. These cover five Subaru service/guide descriptions,
// three support breadcrumbs, eleven article dates and two EcuTek offer lists.
// Keep the exact digests and verify each changed block before updating it.
const {createHash}=require('crypto');const records=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/site-journeys-baseline.json'),'utf8')).records,script=fs.readFileSync('retail/site-journeys.js','utf8');let checked=0;
const digest=s=>createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
for(const row of records){
 const after=fs.readFileSync(path.join('retail',row.file),'utf8'),extract=(s,re)=>[...s.matchAll(re)].map(m=>m[0]);
 assert.deepEqual(extract(after,/<form\b[\s\S]*?<\/form>/g).map(digest),row.forms,row.file+' inquiry form changed');
 assert.deepEqual(extract(after,/<script[^>]*type="application\/ld\+json"[\s\S]*?<\/script>/g).map(digest),row.structuredData,row.file+' structured data changed');
 assert.deepEqual(extract(after,/<a\b[^>]*href="[^\"]*checkout[^\"]*"[^>]*>/g).sort(),row.checkoutLinks,row.file+' checkout routes changed');
 const next=new JSDOM(after),d=next.window.document;for(const id of row.ids)assert(d.getElementById(id),row.file+' removed anchor '+id);
 const ids=[...d.querySelectorAll('[id]')].map(n=>n.id);assert(ids.length-new Set(ids).size<=row.ids.length-new Set(row.ids).size,row.file+' introduced duplicate IDs');
 for(const a of d.querySelectorAll('a[href^="#"]')){const id=a.getAttribute('href').slice(1);if(id)assert(d.getElementById(id),row.file+' broken fragment '+id);}
 assert.equal(d.querySelectorAll('.journey-details[open]').length,0,row.file+' defaults expanded');assert.equal(d.querySelectorAll('.journey-footer-primary').length,1,row.file+' footer route missing');assert(d.querySelector('.journey-footer-primary a[href="/existing-order.html"]'));next.window.close();checked++;
}
for(const [file,hash]of [['shop.html','retunes'],['shop.html','shop-ecutek'],['2015-2021-wrx-etuning.html','inquiry-form'],['subaru-wrx-sti-tuning.html','inquiry-form'],['tuning-knowledge.html','logs'],['accessport-flashing-datalogging-guide.html','fa20']]){
 const dom=new JSDOM(fs.readFileSync('retail/'+file,'utf8'),{url:'https://www.tunedbykeith.com/'+file+'#'+hash,runScripts:'outside-only',pretendToBeVisual:true});dom.window.HTMLElement.prototype.scrollIntoView=()=>{};dom.window.eval(script);const target=dom.window.document.getElementById(hash);assert(target);let node=target,details=0;while(node){if(node.tagName==='DETAILS'){assert(node.open,file+' hidden target '+hash);details++;}node=node.parentElement;}assert(details>0,file+' expected grouped target');dom.window.close();
}
console.log('PASS: '+checked+' edited pages preserve forms, checkout links, structured data and anchors; footer order access and six deep-link flows verified.');
{
 const code=fs.readFileSync('retail/service-finder.js','utf8');for(const [vehicle,platform,fuel,price]of [['ej','ap','single',400],['brz-fa20','ecutek','flex',750],['brz-fa24','ecutek','flex',1500]]){const dom=new JSDOM(fs.readFileSync('retail/index.html','utf8'),{url:'https://www.tunedbykeith.com/',runScripts:'outside-only',pretendToBeVisual:true}),d=dom.window.document;dom.window.matchMedia=()=>({matches:true});dom.window.HTMLElement.prototype.scrollIntoView=()=>{};dom.window.eval(code);const form=d.getElementById('service-finder');for(const[k,v]of Object.entries({job:'new',vehicle,platform,fuel}))form.elements[k].value=v;form.dispatchEvent(new dom.window.Event('submit',{cancelable:true}));const result=d.getElementById('finder-result');assert(!result.hidden);assert(result.textContent.includes('$'+price));assert(result.textContent.trim().split(/\s+/).length<110,'Result is too long to scan');assert(!result.textContent.includes('Cinderelli'));if(vehicle==='ej')assert.equal(result.querySelector('a').getAttribute('href'),'/checkout?service=ap-single#setup');else {const packageId=vehicle.replace('brz-','')+'-packages',target=new URL(result.querySelector('a').href);assert.equal(target.pathname,'/ecutek-brz-tuning.html');assert.equal(target.hash,'#'+packageId);const destination=new JSDOM(fs.readFileSync('retail/ecutek-brz-tuning.html','utf8'));assert(destination.window.document.getElementById(packageId),'Missing generation package target');destination.window.close();}dom.window.close();}
 for(const file of ['subaru-wrx-sti-tuning.html','ej-wrx-sti-etuning.html','2015-2021-wrx-etuning.html','2022-plus-wrx-etuning.html']){
  const dom=new JSDOM(fs.readFileSync('retail/'+file,'utf8')),d=dom.window.document;
  // The general Subaru page offers help choosing first, generation pages
  // put the matching packages first. Both actions must stay reachable.
  const expected=file==='subaru-wrx-sti-tuning.html'
   ? ['#inquiry-form','#subaru-accessport-options']
   : ['#order-options','#inquiry-form'];
  const links=[...d.querySelector('.hero-actions').querySelectorAll('a')];
  assert.deepEqual(links.slice(0,2).map(a=>a.getAttribute('href')),expected,file);
  for(const target of expected)assert.ok(d.querySelector(target),file+' missing '+target);
  dom.window.close();
 }
 console.log('PASS: compact finder output, FA20 / FA24 EcuTek prices and both Subaru setup and purchase routes.');
}
{
 const dom=new JSDOM(fs.readFileSync('retail/knowledge-base.html','utf8'),{url:'https://www.tunedbykeith.com/knowledge-base.html',runScripts:'outside-only'}),d=dom.window.document;for(const s of d.querySelectorAll('script:not([src])'))if(s.textContent.includes('library-search'))dom.window.eval(s.textContent);dom.window.eval(script);const search=d.getElementById('library-search');search.value='boost';search.dispatchEvent(new dom.window.Event('input'));const groups=[...d.querySelectorAll('.resource-group')];assert.equal(groups.filter(n=>!n.closest('details').hidden).length,1);assert(d.getElementById('library-topic-2').closest('details').open);assert(d.getElementById('library-ecutek').closest('details').hidden);d.getElementById('library-search-clear').click();assert.equal(search.value,'');assert(groups.every(n=>!n.closest('details').hidden&&!n.closest('details').open));dom.window.close();console.log('PASS: actual library search reveals only matching groups; Clear search restores all collapsed categories.');
}
