const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('C:/Users/TheSh/Documents/Codex/2026-09-28/let/work/admin-unified/test-tools/node_modules/jsdom/lib/api.js');
const root=path.resolve(__dirname,'../retail'),shop=fs.readFileSync(path.join(root,'shop.html'),'utf8'),script=fs.readFileSync(path.join(root,'tune-intake.js'),'utf8');
for(const [name,platform]of [['common-link-g4x-startup-problems.html','Link ECU'],['common-emtron-trigger-setup-mistakes.html','Emtron'],['motec-ref-sync-troubleshooting.html','MoTeC']]){
 const source=new JSDOM(fs.readFileSync(path.join(root,name),'utf8'),{url:'https://www.tunedbykeith.com/'+name});
 const cta=source.window.document.querySelector('.cta'),link=cta.querySelector('.btn-primary'),url=new URL(link.href);
 assert.equal(url.pathname,'/shop.html');assert.equal(url.hash,'#request');assert.equal(url.searchParams.get('service'),'diagnostic-support');assert.equal(url.searchParams.get('platform'),platform);assert.equal(url.searchParams.size,2);
 assert(cta.querySelector('a[href="mailto:keith@tunedbykeith.com"]'));assert(cta.textContent.includes('No payment is required to ask'));
 const target=new JSDOM(shop,{url:url.href,runScripts:'outside-only'});target.window.eval(script);
 const form=target.window.document.querySelector('#tune-intake');assert.equal(form.elements.platform.value,platform);assert.match(form.elements.tuning_interest.value,/ECU & datalog troubleshooting/);assert.equal(form.action,'https://formsubmit.co/keith@tunedbykeith.com');
 for(const key of ['name','email','vehicle','message'])assert.equal(form.elements[key].value,'');
 const context=target.window.document.querySelector('#inquiry-service-context');assert.equal(context.hidden,false);assert.match(context.textContent,/before payment/);
 source.window.close();target.window.close();
}
console.log('PASS: three diagnostic article handoffs select the correct quoted service and ECU, preserve the original form and blank personal fields, and retain direct email. No form submitted.');
