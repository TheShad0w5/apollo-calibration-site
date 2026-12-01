const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM}=require('C:/Users/TheSh/Documents/Codex/2026-09-28/let/work/admin-unified/test-tools/node_modules/jsdom/lib/api.js');
const html=fs.readFileSync('retail/prepare-for-tuning-consultation.html','utf8'),script=fs.readFileSync('retail/welcome-walkthrough.js','utf8');
const dom=new JSDOM(html,{url:'https://www.tunedbykeith.com/prepare-for-tuning-consultation.html',runScripts:'outside-only'}),d=dom.window.document;dom.window.eval(script);
const buttons=[...d.querySelectorAll('[data-welcome-family]')];assert.equal(buttons.length,2);
for(const [family,tag]of [['fa20dit','FA20'],['ej','EJ'],['fa20dit','FA20']]){d.querySelector('[data-welcome-family="'+family+'"]').click();assert(d.querySelector('#welcome-example-subject').textContent.includes(tag));assert(d.querySelector('#welcome-example-guide').href.endsWith('/Tuned_By_Keith_'+tag+'_Remote_Tuning_Guide.pdf'));assert(d.querySelector('#welcome-example-message').textContent.includes('Tuned_By_Keith_'+tag+'_Remote_Tuning_Guide.pdf'));assert.equal(buttons.filter(b=>b.getAttribute('aria-pressed')==='true').length,1);}
assert(d.querySelector('#welcome-example-engine-note').textContent.includes('closed-loop'));
assert(!/\/order#[a-f0-9]{64}/.test(html));assert(d.querySelector('#welcome-guides').textContent.includes('Example screens'));assert(d.querySelector('#welcome-guides').textContent.includes('initial calibration is revision 1'));
const home=fs.readFileSync('retail/index.html','utf8');assert(home.includes('href="/prepare-for-tuning-consultation.html#welcome-guides"'));
const ids=[...d.querySelectorAll('[id]')].map(n=>n.id);assert.equal(ids.length,new Set(ids).size);dom.window.close();console.log('PASS: EJ/FA20 welcome example switching, matching PDF links, no private customer links, homepage handoff and unique IDs.');
